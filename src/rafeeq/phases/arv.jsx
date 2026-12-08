import { Icon, IC } from "../ui/Icon.jsx";
import { Field, Pill } from "../ui/atoms.jsx";
import {Combo, Select} from "../ui/Combo.jsx";
import { DateField } from "../ui/DateField.jsx";
import { StageInfo, SemesterSetup, SafeerCourses, stageValidate, stageComplete } from "./semesterFields.jsx";
import { START_DOCS_STEP } from "./startDocs.jsx";
import { num, digitsOnly, toLatinDigits } from "../lib/num.js";
import { makeRef } from "../lib/refs.js";
import { semConfirmValidate } from "../data/semester.js";
import { BANK_COUNTRIES, bankFields, bankErrors, bankCountryOf } from "../data/bank.js";
import { COUNTRY } from "../data/domain.js";

/* The study country's key (US, UK…) from the student's record. */
const countryKeyOf = (u) => (Object.entries(COUNTRY).find(([, c]) => u && u.country && c.en === u.country.en) || ["US"])[0];
/* Bank details as entered; older files kept the name, routing and account flat. */
const bankValues = (d) => d.bankInfo || { bank: d.bankName || "", aba: d.routing || "", acct: d.acct || "", iban: d.iban || "" };
import { DOC_TYPES } from "../data/documents.js";

export const P3_STEPS = [
  {
    titleKey: "p3.s1.title", subKey: "p3.s1.sub",
    validate: d => { const e = []; if (!d.addr) e.push("addr"); if (!d.phone) e.push("phone"); return e; },
    render: ({ t, data, setData, errors }) => (
      <>
        <Field label={t("p3.s1.addr")} required error={errors.includes("addr")} hint={t("err.required")}>
          <input value={data.addr || ""} onChange={e => setData({ ...data, addr: e.target.value })} placeholder={t("p3.s1.addr.ph")} />
        </Field>
        <Field label={t("p3.s1.phone")} required error={errors.includes("phone")} hint={t("err.required")}>
          <input value={data.phone || ""} onChange={e => setData({ ...data, phone: e.target.value })} placeholder="+1 …" dir="ltr" style={{ textAlign: "start" }} inputMode="tel" />
        </Field>
        <div className="rq-row2">
          <Field label={t("p3.s1.emname")}>
            <input value={data.emName || ""} onChange={e => setData({ ...data, emName: e.target.value })} />
          </Field>
          <Field label={t("p3.s1.emphone")}>
            <input value={data.emPhone || ""} onChange={e => setData({ ...data, emPhone: e.target.value })} dir="ltr" style={{ textAlign: "start" }} inputMode="tel" />
          </Field>
        </div>
      </>
    ),
  },
  {
    titleKey: "p3.s2.title", subKey: "p3.s2.sub",
    /* The details a transfer into the account's country needs (data/bank.js):
       ABA + account type in the US, sort code + IBAN in the UK, institution +
       transit in Canada, CNAPS in China, bank/branch codes in Singapore and
       Japan, IBAN in Switzerland, France and Saudi Arabia, SWIFT/BIC abroad. */
    validate: (d, ctx) => {
      const cc = d.bankCountry || bankCountryOf(countryKeyOf(ctx && ctx.user));
      return Object.keys(bankErrors(cc, bankValues(d))).map((k) => "bank_" + k);
    },
    errToast: "err.bank",
    render: ({ t, lang, user, data, setData, errors }) => {
      const cc = data.bankCountry || bankCountryOf(countryKeyOf(user));
      const vals = bankValues(data);
      const errs = bankErrors(cc, vals);
      const setVal = (k, v) => setData({ ...data, bankCountry: cc, bankInfo: { ...vals, [k]: v } });
      const fields = bankFields(cc);
      return (
        <>
          <Field label={t("p3.s2.country")}>
            {/* value = stable ISO code; label = translated (handoff rule 4) */}
            <Combo value={cc} placeholder={t("p2.s1.country.ph")} emptyText={t("list.nomatch")}
              options={BANK_COUNTRIES.map(c => ({ v: c.code, label: lang === "ar" ? c.ar : c.en,
                sub: lang === "ar" ? c.en : c.ar, hay: (c.en + " " + c.ar + " " + c.code).toLowerCase() }))}
              onPick={code => setData({ ...data, bankCountry: code, bankInfo: vals })} />
          </Field>
          <div className="rq-row2 rq-bankgrid">
            {fields.map((f) => {
              const bad = errors.includes("bank_" + f.k);
              const ph = f.ph ? (typeof f.ph === "string" ? f.ph : f.ph[lang]) : undefined;
              return (
                <Field key={f.k} label={f.label[lang]} required error={bad}
                  hint={bad && errs[f.k] === "format" ? (lang === "ar" ? "الصيغة غير صحيحة، راجع الرقم" : "That doesn't look right, check it") : t("err.required")}>
                  {f.kind === "select" ? (
                    <Select lang={lang} value={vals[f.k] || ""} invalid={bad} options={(f.opts || []).map((o) => ({ v: o.v, label: o[lang] }))}
                      onChange={x => setVal(f.k, x)} />
                  ) : (
                    <input value={vals[f.k] || ""} placeholder={ph} inputMode={f.numeric ? "numeric" : undefined}
                      dir={f.ltr ? "ltr" : undefined} style={f.ltr ? { textAlign: "start" } : undefined}
                      onChange={e => setVal(f.k, f.numeric ? digitsOnly(e.target.value, 34) : e.target.value)} />
                  )}
                </Field>
              );
            })}
          </div>
        </>
      );
    },
  },
  {
    titleKey: "p3.s3.title", subKey: "p3.s3.sub",
    /* Stage data first, then the semester is confirmed, only then courses. */
    validate: d => {
      const st = stageValidate(d);
      if (st.length) return st;
      const e = semConfirmValidate(d);
      if (!e.length && (!(d.courses || []).length || (d.courses || []).some(c => !c.name || !c.code || !c.credits))) e.push("courses");
      return e;
    },
    render: ({ t, lang, user, data, setData, errors, ctx }) => {
      return (
        <>
          <StageInfo lang={lang} data={data} setData={setData} errors={errors} />
          {!stageComplete(data.stage)
            ? <p className="rq-stub-note">{lang === "ar" ? "أكمل بيانات المرحلة أولًا، ثم سجّل موادك." : "Complete the stage data first, then register your courses."}</p>
            : <section className="rq-sem-card">
            <div className="rq-sem-h">
              <Icon d={IC.cal} size={17} />
              <b>{lang === "ar" ? "تسجيل المواد" : "Course registration"}</b>
            </div>
            <SemesterSetup lang={lang} data={data} setData={setData} errors={errors} />
            {data.semConfirmed && (
              <div className="rq-sem-courses">
                <SafeerCourses lang={lang} data={data} setData={setData} errors={errors} />
              </div>
            )}
          </section>}
        </>
      );
    },
  },
  START_DOCS_STEP,
  {
    titleKey: "p3.s4.title", subKey: "p3.s4.sub",
    /* Same rule as the academic phase: request now, issued only when the whole
       phase is approved — the schedule confirmed on arrival is what it covers. */
    validate: d => (d.fgRequested ? [] : ["fg"]),
    errToast: "err.requestfg",
    render: ({ t, data, setData, ctx }) => {
      const requested = !!data.fgRequested;
      const issued = ctx.fgIssued(data.fgRef);
      return (
        <>
          <div className="rq-item" style={{ marginBlockEnd: 12 }}>
            <Icon d={IC.cap} size={20} />
            <div className="ib2"><div className="t">{t("p3.s4.fg.title")}</div><div className="d">{t("p3.s4.fg.body")}</div></div>
          </div>
          {!requested && (
            <button type="button" className="rq-btn rq-primary" style={{ marginBlockStart: 12 }}
              onClick={() => setData({ ...data, fgRequested: true, fgRef: makeRef(DOC_TYPES.fgAcademic.code) })}>
              <Icon d={IC.seal} size={15} />{t("pa.s3.request")}
            </button>
          )}
          {requested && (
            <div className="rq-item" style={{ display: "block", marginBlockStart: 12 }}>
              <div className="rq-reqno">
                <span className="k">{t("ref.no")}</span>
                <b className="mono" dir="ltr">{data.fgRef}</b>
                <Pill tone={issued ? "green" : "amber"}>{t(issued ? "status.approved" : "status.review")}</Pill>
              </div>
              <div className="t">{t(issued ? "pa.s3.issued.title" : "pa.s3.pending.title")}</div>
              <div className="d" style={{ marginBlockStart: 5 }}>{t(issued ? "pa.s3.issued.body" : "pa.s3.pending.body")}</div>
              {issued && (
                <button type="button" className="rq-btn rq-ghost" style={{ marginBlockStart: 12 }} onClick={ctx.openFiles}>
                  <Icon d={IC.doc} size={15} />{t("files.open")}
                </button>
              )}
            </div>
          )}
        </>
      );
    },
  },
];
