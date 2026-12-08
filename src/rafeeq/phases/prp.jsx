import { Icon, IC } from "../ui/Icon.jsx";
import { Field, Pill } from "../ui/atoms.jsx";
import { DateField } from "../ui/DateField.jsx";
import {Combo, optCountries, Select} from "../ui/Combo.jsx";
import { num } from "../lib/num.js";
import { isoOf } from "../lib/dates.js";
import { awardSAR, awardLocal, awardBoth, money } from "../lib/money.js";
import { cLabel } from "../data/countries.js";
import { priorLevels, moeHistory } from "../data/academic.js";
import { putAttachment, fileName } from "../storage/attachments.js";
import {DocSlot, ExtraDocs} from "../ui/DocSlot.jsx";

export const P1_STEPS = [
  {
    titleKey: "p1.s1.title", subKey: "p1.s1.sub",
    validate: d => (d.confirmed ? [] : ["confirm"]),
    errToast: "err.confirmfirst",
    render: ({ t, lang, user, data, setData }) => (
      <>
        <div className="rq-rec">
          <div><div className="k">{t("p1.s1.field.name")}</div><div className="v">{user.name[lang]}</div></div>
          <div><div className="k">{t("p1.s1.field.program")}</div><div className="v">{user.program[lang]}</div></div>
          <div><div className="k">{t("p1.s1.field.uni")}</div><div className="v">{user.university[lang]}</div></div>
          <div><div className="k">{t("p1.s1.field.degree")}</div><div className="v">{[user.degree && user.degree[lang], user.major && user.major[lang]].filter(Boolean).join(lang === "ar" ? "، " : ", ")}</div></div>
          <div><div className="k">{t("p1.s1.field.term")}</div><div className="v">{user.startTerm[lang]}</div></div>
          <div><div className="k">{t("p1.s1.field.stipend")}</div><div className="v mono" dir="ltr">{awardBoth(user)}</div></div>
        </div>
        <label className={"rq-agree" + (data.confirmed ? " on" : "")}>
          <input type="checkbox" checked={!!data.confirmed} onChange={e => setData({ ...data, confirmed: e.target.checked })} />
          {t("p1.s1.confirm")}
        </label>
      </>
    ),
  },
  {
    titleKey: "p1.s2.title", subKey: "p1.s2.sub",
    /* Only the latest qualification needs its certificate; the earlier ones
       are on the ministry record already. */
    validate: (d, ctx) => {
      const latest = priorLevels(ctx.user).slice(-1)[0];
      return latest && !((d.qualDocs || {})[latest]) ? ["qd-" + latest] : [];
    },
    errToast: "err.docrequired",
    render: ({ t, lang, user, data, setData, errors, ctx }) => {
      const levels = priorLevels(user);
      const latest = levels[levels.length - 1];
      const hist = moeHistory(levels);
      const docs = data.qualDocs || {};
      const hsType = hist.hs.type.k;
      const setDoc = (lv, name) => setData({ ...data, qualDocs: { ...docs, [lv]: name } });
      const row = (k, v, mono) => (
        <div><div className="k">{k}</div>
          <div className={"v" + (mono ? " mono" : "")} dir={mono ? "ltr" : undefined}>{v}</div></div>
      );
      return (
        <>
          {levels.map(lv => {
            const rec = hist[lv];
            const outside = lv === "hs" && hsType === "out";
            const instName = lv === "hs" ? rec.inst[lang] : rec.inst[lang];
            return (
              <div key={lv} style={{ marginBlockEnd: 20 }}>
                <div className="rq-field" style={{ marginBlockEnd: 8 }}>
                  <label>{t("p1.s2.lvl." + lv)}</label>
                </div>

                <div className="rq-rec">
                  {lv === "hs" && row(t("p1.s2.hstype"), rec.type[lang])}
                  {row(t("p1.s2.inst"), instName)}
                  {outside && row(t("p1.s2.hscountry"), cLabel(rec.country, lang))}
                  {lv !== "hs" && row(t("p1.s2.major"), rec.major[lang])}
                  {row(t("p1.s2.year"), num(rec.year, lang))}
                  {row(t("p1.s2.gpa"), rec.gpa + " / " + rec.scale, true)}
                </div>

                {lv !== latest ? (
                  <div className="rq-item">
                    <Icon d={IC.check} size={17} />
                    <div className="ib2">
                      <div className="t">{lang === "ar" ? "لا يلزم رفع مستند" : "No upload needed"}</div>
                      <div className="d">{lang === "ar" ? "مؤهلك الأحدث يكفي؛ هذا المؤهل مسجّل لدى الوزارة." : "Your latest qualification is enough; this one is already on the ministry record."}</div>
                    </div>
                  </div>
                ) : (
                <DocSlot lang={lang} label={t("p1.s2.doc.of", { lvl: t("p1.s2.lvl." + lv) })} required
                  error={errors.includes("qd-" + lv)} value={docs[lv] || null} onChange={(nv) => setDoc(lv, nv)}
                  uploads={(ctx && ctx.userDocuments) || []} hint={t("p1.s2.doc.ph")} />
                )}
              </div>
            );
          })}
          <ExtraDocs lang={lang} items={data.moreDocs} onChange={(v) => setData({ ...data, moreDocs: v })}
            uploads={(ctx && ctx.userDocuments) || []} />
          <p className="rq-stub-note">{t("p1.s2.moe")}</p>
        </>
      );
    },
  },
  {
    titleKey: "p1.s3.title", subKey: "p1.s3.sub",
    validate: d => (d.terms ? [] : ["terms"]),
    errToast: "err.agreefirst",
    render: ({ t, data, setData }) => (
      <>
        <div className="rq-terms">
          <h4>{t("p1.s3.t1h")}</h4><p>{t("p1.s3.t1")}</p>
          <h4>{t("p1.s3.t2h")}</h4><p>{t("p1.s3.t2")}</p>
          <h4>{t("p1.s3.t3h")}</h4><p>{t("p1.s3.t3")}</p>
          <h4>{t("p1.s3.t4h")}</h4><p>{t("p1.s3.t4")}</p>
        </div>
        <label className={"rq-agree" + (data.terms ? " on" : "")}>
          <input type="checkbox" checked={!!data.terms} onChange={e => setData({ ...data, terms: e.target.checked })} />
          {t("p1.s3.agree")}
        </label>
      </>
    ),
  },
  {
    titleKey: "p1.s4.title", subKey: "p1.s4.sub",
    validate: d => (d.dependents || []).some(x => !x.name) ? ["depname"] : [],
    render: ({ t, lang, data, setData }) => {
      const deps = data.dependents || [];
      const upd = (i, patch) => setData({ ...data, dependents: deps.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
      return (
        <>
          {deps.length === 0 && <div className="rq-empty">{t("p1.s4.none")}</div>}
          <div className="rq-list">
            {deps.map((dep, i) => (
              <div className="rq-item" key={dep.id} style={{ alignItems: "flex-end" }}>
                <div className="ib2">
                  <Field label={t("p1.s4.name")} required>
                    <input value={dep.name} onChange={e => upd(i, { name: e.target.value })} placeholder={t("p1.s4.name.ph")} />
                  </Field>
                </div>
                <div style={{ minWidth: 130 }}>
                  <Field label={t("p1.s4.relation")}>
                    <Select lang={lang} value={dep.relation} onChange={x => upd(i, { relation: x })}
                      options={[{ v: "spouse", label: t("p1.s4.rel.spouse") }, { v: "child", label: t("p1.s4.rel.child") }]} />
                  </Field>
                </div>
                <div style={{ minWidth: 150 }}>
                  <Field label={t("p1.s4.dob")}>
                    <DateField value={dep.dob || ""} lang={lang} max={isoOf(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())}
                      onChange={v => upd(i, { dob: v })} />
                  </Field>
                </div>
                <button type="button" className="rq-x" style={{ marginBlockEnd: 16 }} onClick={() => setData({ ...data, dependents: deps.filter((_, j) => j !== i) })}>
                  {t("p1.s4.remove")}
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="rq-btn rq-ghost" onClick={() => setData({ ...data, dependents: [...deps, { id: Date.now(), name: "", relation: "spouse", dob: "" }] })}>
            <Icon d={IC.plus} />{t("p1.s4.add")}
          </button>
        </>
      );
    },
  },
];
