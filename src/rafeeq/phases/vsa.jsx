import { Icon, IC } from "../ui/Icon.jsx";
import { Field, Pill } from "../ui/atoms.jsx";
import { DateField } from "../ui/DateField.jsx";
import {Combo, AirportPicker, optCountries, optDocTypes, Select} from "../ui/Combo.jsx";
import { VisaGuide } from "../ui/VisaGuide.jsx";
import {DocSlot, DocChooser, ExtraDocs} from "../ui/DocSlot.jsx";
import { num } from "../lib/num.js";
import { isoToDmy } from "../lib/dates.js";
import { ticketRef, makeRef } from "../lib/refs.js";
import { reviewRoute } from "../lib/route.js";
import { moiPassport } from "../lib/passport.js";
import { saudiaMailBody, SAUDIA_MAIL } from "../lib/mail.js";
import { aptLabel } from "../data/airports.js";
import { TICKET_KINDS } from "../data/tickets.js";
import { DOC_TYPES } from "../data/documents.js";
import { putAttachment, fileName } from "../storage/attachments.js";
import { hijriLabel } from "../lib/hijri.js";
import { COUNTRIES, cLabel } from "../data/countries.js";

/* Safeer's visa classification, and what each one is numbered as. "None" means
   the person holds the study country's passport and needs no visa. */
export const VISA_CLASSES = ["visa", "permit", "residence", "none"];
const clsOf = (v) => v.cls || (v.mode === "none" ? "none" : "visa");
/* The issuing country starts as the study country: that is who issues it. */
const studyIssue = (user) => {
  const en = user && user.country && user.country.en;
  return en && COUNTRIES.includes(en) ? en : "";
};
/* No visa is needed on the study country's own passport, so the second
   passport's country starts as the study country too. */
const altOf = (v, user) => v.altCountry || studyIssue(user);

const _VSA_STEPS = [
  {
    titleKey: "p2.s1.title", subKey: "p2.s1.sub",
    validate: (d, ctx) => {
      const people = ["self", ...(ctx.dependents || []).map(x => "dep" + x.id)];
      const errs = [];
      people.forEach(pid => {
        const v = (d.visas || {})[pid] || {};
        if (clsOf(v) !== "none") {
          if (!(v.issue || studyIssue(ctx.user))) errs.push("issue-" + pid);
          if (!v.issued) errs.push("vissued-" + pid);
          if (!v.file) errs.push("vfile-" + pid);
          if (v.issued && v.expiry && v.expiry <= v.issued) errs.push("vexp-" + pid);
          if (!v.type || (v.type === "__other" && !v.typeOther)) errs.push("vtype-" + pid);
          if (!v.visaNo) errs.push("visano-" + pid);
          if (!v.expiry) errs.push("vexp-" + pid);
        } else {
          if (!altOf(v, ctx.user)) errs.push("altc-" + pid);
          if (!v.passport2) errs.push("pp2-" + pid);
          if (!v.file2) errs.push("pp2file-" + pid);
        }
      });
      return errs;
    },
    render: ({ t, lang, user, data, setData, errors, ctx }) => {
      const people = [
        { pid: "self", label: t("p2.s1.you") + ": " + ctx.userName, defType: "F1" },
        ...(ctx.dependents || []).map(x => ({ pid: "dep" + x.id, label: x.name || t("p1.s4.title"), defType: "F2" })),
      ];
      const visas = data.visas || {};
      const upd = (pid, patch) => setData({ ...data, visas: { ...visas, [pid]: { ...(visas[pid] || {}), ...patch } } });
      return (
        <>
        <VisaGuide user={user} lang={lang} />
        <div className="rq-list">
          {people.map(p => {
            const v = visas[p.pid] || {};
            const cls = clsOf(v);
            /* The type must belong to this classification and this country. */
            const typeOk = (c, k, t0) => !t0 || t0 === "__other" || optDocTypes("en", c, k).some(o => o.v === t0);
            const mode = cls === "none" ? "none" : "needs";
            const issue = v.issue || studyIssue(user);
            const noLabel = { visa: "p2.s1.visano", permit: "p2.s1.permitno", residence: "p2.s1.resno" }[cls] || "p2.s1.visano";
            return (
              <div className="rq-item" key={p.pid} style={{ display: "block" }}>
                <div className="t" style={{ marginBlockEnd: 10 }}>{p.label}</div>
                <div className="rq-field">
                  <label>{t("p2.s1.cls")}<span className="req"> *</span></label>
                  <div className="rq-radios" role="radiogroup" aria-label={t("p2.s1.cls")}>
                    {VISA_CLASSES.map(k => (
                      <label key={k} className={"rq-radio" + (cls === k ? " on" : "")}>
                        <input type="radio" name={"cls-" + p.pid} checked={cls === k}
                          onChange={() => upd(p.pid, { cls: k, mode: k === "none" ? "none" : "needs", ...(k === "none" && !v.altCountry ? { altCountry: studyIssue(user) } : {}), ...(typeOk(issue, k, v.type) ? {} : { type: "", typeOther: "" }) })} />
                        <span>{t("p2.s1.cls." + k)}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="rq-rec" style={{ marginBlockEnd: 12 }}>
                  <div><div className="k">{t("p2.s1.passport")}</div>
                    <div className="v mono" dir="ltr">{moiPassport(p.pid)}</div></div>
                  <div><div className="k">{t("p1.s2.src")}</div>
                    <div className="v">{t("p2.s1.src.moi")}</div></div>
                </div>
                {mode === "needs" ? (
                  <>
                    <Field label={t("p2.s1.issue." + cls)} required
                      error={errors.includes("issue-" + p.pid)} hint={t("err.required")}>
                      <Combo options={optCountries(lang)} value={issue}
                        placeholder={t("p2.s1.country.ph")} emptyText={t("list.nomatch")}
                        invalid={errors.includes("issue-" + p.pid)}
                        onPick={c => {
                          /* A type from another country no longer applies. */
                          upd(p.pid, typeOk(c, cls, v.type) ? { issue: c } : { issue: c, type: "", typeOther: "" });
                        }} />
                    </Field>
                    <Field label={t("p2.s1.type." + cls)} required
                      error={errors.includes("vtype-" + p.pid)} hint={t("err.required")}>
                      <Combo options={issue ? optDocTypes(lang, issue, cls).concat([{ v: "__other", label: t("p2.s1.visatype.other"), hay: "other أخرى" }]) : []}
                        disabled={!issue}
                        value={v.type || ""} placeholder={t(issue ? "p2.s1.typeph." + cls : "p2.s1.visatype.first")} emptyText={t("list.nomatch")}
                        invalid={errors.includes("vtype-" + p.pid)}
                        onPick={x => upd(p.pid, { type: x })} />
                    </Field>
                    {v.type === "__other" && (
                      <Field label={t("p2.s1.visatype.other")} required
                        error={errors.includes("vtype-" + p.pid)} hint={t("err.required")}>
                        <input value={v.typeOther || ""} onChange={e => upd(p.pid, { typeOther: e.target.value })}
                          placeholder={t("p2.s1.visatype.other.ph")} />
                      </Field>
                    )}
                    <div className="rq-row2">
                      <Field label={t(noLabel)} required
                        error={errors.includes("visano-" + p.pid)} hint={t("err.required")}>
                        <input value={v.visaNo || ""} onChange={e => upd(p.pid, { visaNo: e.target.value.replace(/[^0-9A-Za-z-]/g, "") })}
                          placeholder={t("p2.s1.visano.ph")} dir="ltr" style={{ textAlign: "start" }} />
                      </Field>
                      <div />
                    </div>
                    {/* Issue and expiry, each shown in both calendars as Safeer asks. */}
                    <div className="rq-row2">
                      <Field label={t("p2.s1.issued")} required
                        error={errors.includes("vissued-" + p.pid)} hint={t("err.required")}>
                        <DateField value={v.issued || ""} lang={lang} invalid={errors.includes("vissued-" + p.pid)}
                          onChange={x => upd(p.pid, { issued: x })} />
                        {v.issued && <span className="rp-hijri">{hijriLabel(v.issued, lang)}</span>}
                      </Field>
                      <Field label={t("p2.s1.expiry")} required
                        error={errors.includes("vexp-" + p.pid)} hint={t(v.issued && v.expiry && v.expiry <= v.issued ? "p2.s1.expiry.order" : "err.required")}>
                        <DateField value={v.expiry || ""} lang={lang} min={v.issued || undefined} invalid={errors.includes("vexp-" + p.pid)}
                          onChange={x => upd(p.pid, { expiry: x })} />
                        {v.expiry && <span className="rp-hijri">{hijriLabel(v.expiry, lang)}</span>}
                      </Field>
                    </div>
                    <DocSlot lang={lang} label={t("p2.s1.attach." + cls)} required error={errors.includes("vfile-" + p.pid)}
                      value={v.file || null} onChange={(nv) => upd(p.pid, { file: nv })}
                      uploads={ctx.userDocuments || []} hint={t("p2.s1.attach.d")} />
                  </>
                ) : (
                  <>
                    <p className="rq-callout">{t("p2.s1.alt.note")}</p>
                    <div className="rq-row2">
                      <Field label={t("p2.s1.alt.country")} required
                        error={errors.includes("altc-" + p.pid)} hint={t("err.required")}>
                        <Combo options={optCountries(lang)} value={altOf(v, user)}
                          placeholder={t("p2.s1.country.ph")} emptyText={t("list.nomatch")}
                          invalid={errors.includes("altc-" + p.pid)}
                          onPick={c => upd(p.pid, { altCountry: c })} />
                      </Field>
                      <Field label={t("p2.s1.passport2")} required
                        error={errors.includes("pp2-" + p.pid)} hint={t("err.required")}>
                        <input value={v.passport2 || ""} onChange={e => upd(p.pid, { passport2: e.target.value })}
                          placeholder={t("p2.s1.passport.ph")} dir="ltr" style={{ textAlign: "start" }} />
                      </Field>
                    </div>
                    <DocSlot lang={lang} label={t("p2.s1.attach.pp2")} required error={errors.includes("pp2file-" + p.pid)}
                      value={v.file2 || null} onChange={(nv) => upd(p.pid, { file2: nv })}
                      uploads={ctx.userDocuments || []} hint={t("p2.s1.attach.d")} />
                  </>
                )}
              </div>
            );
          })}
          <ExtraDocs lang={lang} items={data.moreDocs} onChange={(v) => setData({ ...data, moreDocs: v })}
            uploads={ctx.userDocuments || []} />
          <p className="rq-stub-note">{t("p2.s1.moi.note")}</p>
        </div>
        </>
      );
    },
  },
  {
    titleKey: "p2.s2.title", subKey: "p2.s2.sub",
    validate: d => (d.flightConfirmed ? [] : ["flight"]),
    errToast: "err.flightfirst",
    render: ({ t, lang, user, data, setData, ctx }) => {
      const stage = data.flightStage || "form"; // form → issued
      const deps = ctx.dependents || [];
      const kind = data.ticketKind || "initial";
      const depNow = data.depNow || {};
      const files = data.reqFiles || [];
      /* Auto-issue only clears when BOTH checks pass: the airport must serve the
         university, and the arrival must land before the term begins. Anything
         else goes to a human, and no OTB exists until they approve it. */
      const dateFits = !ctx.semStart || !data.date || data.date <= ctx.semStart;
      const request = () => {
        if (!data.from || !data.to || !data.date) { setData({ ...data, flightErr: true }); return; }
        return ctx.runTask(t("busy.ticket"), async () => {
        const rev = reviewRoute(data.to, user, lang);
        const auto = rev.ok && dateFits;
        setData({ ...data, flightErr: false, flightStage: "issued",
          flightConfirmed: auto, routeOk: rev.ok, routeReason: rev.reason, dateOk: dateFits,
          reqNo: ticketRef(kind, data.date), flightNo: "SV 21",
          otb: auto ? "OTB-" + Math.floor(100000 + Math.random() * 899999) : "" }); }, 1400);
      };
      const approveTicket = () => setData({ ...data, flightConfirmed: true,
        otb: "OTB-" + Math.floor(100000 + Math.random() * 899999) });
      const locked = stage !== "form";
      return (
        <>
          <Field label={t("p2.s2.kind")}>
            <Select lang={lang} value={kind} disabled={locked} options={TICKET_KINDS.map(k => ({ v: k.k, label: k[lang] }))}
              onChange={x => setData({ ...data, ticketKind: x })} />
          </Field>

          <div className="rq-row2">
            <Field label={t("p2.s2.from")} required error={!!data.flightErr && !data.from} hint={t("err.required")}>
              <AirportPicker value={data.from} lang={lang} disabled={locked}
                invalid={!!data.flightErr && !data.from} placeholder={t("p2.s2.apt.ph")}
                emptyText={t("list.nomatch")}
                onPick={a => setData({ ...data, from: a.i, fromLabel: aptLabel(a) })} />
            </Field>
            <Field label={t("p2.s2.to")} required error={!!data.flightErr && !data.to} hint={t("err.required")}>
              <AirportPicker value={data.to} lang={lang} disabled={locked}
                invalid={!!data.flightErr && !data.to} placeholder={t("p2.s2.apt.ph")}
                emptyText={t("list.nomatch")}
                onPick={a => setData({ ...data, to: a.i, toLabel: aptLabel(a), toCountry: a.k })} />
            </Field>
          </div>
          <Field label={t("p2.s2.date")} required error={!!data.flightErr && !data.date} hint={t("err.required")}>
            <DateField value={data.date || ""} lang={lang} disabled={locked}
              invalid={!!data.flightErr && !data.date}
              onChange={v => setData({ ...data, date: v })} />
          </Field>
          {ctx.semStart && (dateFits
            ? <p className="rq-stub-note">{t("p2.s2.semref", { d: isoToDmy(ctx.semStart), s: ctx.semLabel })}</p>
            : <p className="rq-callout rq-warn">{t("p2.s2.late", { d: isoToDmy(ctx.semStart) })}</p>)}

          {/* Travellers — you are always on the booking; dependents are opt-in */}
          <div className="rq-field"><label>{t("p2.s2.travellers")}</label></div>
          <div className="rq-list">
            <div className="rq-item">
              <Icon d={IC.user} size={17} />
              <div className="ib2"><div className="t">{ctx.userName}</div>
                <div className="d">{t("p2.s2.trav.self")}</div></div>
              <Pill tone="green">{t("p2.s2.trav.included")}</Pill>
            </div>
            {deps.map(dp => (
              <div className="rq-item" key={dp.id}>
                <Icon d={IC.user} size={17} />
                <div className="ib2"><div className="t">{dp.name}</div>
                  <div className="d">{t(depNow[dp.id] ? "p2.s2.trav.now.d" : "p2.s2.trav.later.d")}</div></div>
                <div style={{ maxWidth: 210 }}><Select lang={lang} value={depNow[dp.id] ? "now" : "later"} disabled={locked}
                  options={[{ v: "now", label: t("p2.s2.trav.now") }, { v: "later", label: t("p2.s2.trav.later") }]}
                  onChange={x => setData({ ...data, depNow: { ...depNow, [dp.id]: x === "now" } })} /></div>
              </div>
            ))}
          </div>
          {!deps.length && <p className="rq-stub-note">{t("p2.s2.trav.none")}</p>}

          {/* Optional supporting documents */}
          <div className="rq-field" style={{ marginBlockStart: 14 }}><label>{t("p2.s2.docs")}</label></div>
          <div className="rq-list">
            {files.map((f, n) => (
              <div className="rq-item" key={n}>
                <Icon d={IC.doc} size={17} />
                <div className="ib2"><div className="t" dir="auto">{fileName(f)}</div>{f && f.from && <div className="d">{(lang === "ar" ? "من مستنداتك: " : "From your documents: ") + f.from}</div>}</div>
                {!locked && (
                  <button type="button" className="rq-iconbtn danger" aria-label={t("sem.course.remove")}
                    onClick={() => setData({ ...data, reqFiles: files.filter((_, k) => k !== n) })}>
                    <Icon d='<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>' size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>
          {!locked && (
            <label className="rq-btn rq-ghost" style={{ marginBlockStart: 10, padding: "8px 14px", fontSize: 13.5 }}>
              <Icon d={IC.paperclip} size={15} />{t("p2.s2.docs.add")}
              <input type="file" accept=".pdf,image/*" multiple style={{ display: "none" }}
                onChange={async e => { const added = await Promise.all(Array.from(e.target.files).map(putAttachment)); setData({ ...data, reqFiles: [...files, ...added] }); }} />
            </label>
          )}
          {!locked && (
            <div style={{ marginBlockStart: 8 }}>
              <DocChooser lang={lang} uploads={ctx.userDocuments || []} onPick={(nv) => setData({ ...data, reqFiles: [...files, nv] })} />
            </div>
          )}
          {!files.length && <p className="rq-stub-note">{t("p2.s2.docs.hint")}</p>}

          {stage === "form" && (
            <button type="button" className="rq-btn rq-primary" style={{ marginBlockStart: 16 }} onClick={request}>
              <Icon d={IC.plane} />{t("p2.s2.request")}
            </button>
          )}

          {stage === "issued" && (
            <div className="rq-item" style={{ display: "block", marginBlockStart: 14 }}>
              <div className="rq-reqno">
                <span className="k">{t("ref.no")}</span>
                <b className="mono" dir="ltr">{data.reqNo}</b>
                <Pill tone={data.flightConfirmed ? "green" : "amber"}>
                  {t(data.flightConfirmed ? "status.approved" : "status.review")}
                </Pill>
              </div>

              {/* Checks the automatic issuer ran */}
              <div className="rq-checks">
                <div className={"ck" + (data.routeOk ? " ok" : "")}>
                  <Icon d={data.routeOk ? IC.check : IC.clock} size={15} />
                  <span>{data.routeReason}</span>
                </div>
                <div className={"ck" + (data.dateOk ? " ok" : "")}>
                  <Icon d={data.dateOk ? IC.check : IC.clock} size={15} />
                  <span>{data.dateOk ? t("p2.s2.chk.date.ok") : t("p2.s2.chk.date.no", { d: isoToDmy(ctx.semStart) })}</span>
                </div>
              </div>

              {!data.flightConfirmed ? (
                <>
                  <div className="t" style={{ color: "var(--amber)", display: "flex", gap: 8, alignItems: "center", marginBlockStart: 12 }}>
                    <Icon d={IC.clock} />{t("p2.s2.manual.title")}
                  </div>
                  <div className="d" style={{ marginBlockStart: 6 }}>{t("p2.s2.manual.body")}</div>
                  <button type="button" className="rq-btn rq-ghost" style={{ marginBlockStart: 12 }} onClick={approveTicket}>
                    <Icon d={IC.seal} size={15} />{t("p2.s2.manual.sim")}
                  </button>
                </>
              ) : (
                <>
                  <div className="t" style={{ color: "var(--accent)", display: "flex", gap: 8, alignItems: "center", marginBlockStart: 12 }}>
                    <Icon d={IC.check} />{t(data.routeOk && data.dateOk ? "p2.s2.route.ok" : "p2.s2.route.okManual", { otb: data.otb })}
                  </div>
                  <div className="d" style={{ marginBlock: "8px 12px" }}>
                    {t("p2.s2.itinerary")}: {t("p2.s2.flightno")} <span className="mono" dir="ltr">{data.flightNo}, {data.from} → {data.to}</span>
                  </div>
                  <div className="rq-mailcard">
                    <div className="mh">
                      <Icon d={IC.doc} size={16} />
                      <div><div className="t">{t("p2.s2.mail.title")}</div>
                        <div className="d">{t("p2.s2.mail.sub", { mail: SAUDIA_MAIL })}</div></div>
                    </div>
                    <pre className="mb" dir="ltr">{saudiaMailBody(user, data, ctx, lang)}</pre>
                    <div className="ma">
                      <button type="button" className="rq-btn rq-ghost" onClick={() => {
                        const txt = saudiaMailBody(user, data, ctx, lang);
                        if (typeof navigator !== "undefined" && navigator.clipboard) navigator.clipboard.writeText(txt);
                        setData({ ...data, mailCopied: true });
                      }}>
                        <Icon d={IC.doc} size={15} />{data.mailCopied ? t("p2.s2.mail.copied") : t("p2.s2.mail.copy")}
                      </button>
                      <a className="rq-btn rq-ghost" href={"mailto:" + SAUDIA_MAIL + "?subject=" + encodeURIComponent((data.reqNo || "") + ", OTB " + (data.otb || "")) + "&body=" + encodeURIComponent(saudiaMailBody(user, data, ctx, lang))}>
                        <Icon d={IC.plane} size={15} />{t("p2.s2.mail.open")}
                      </a>
                    </div>
                    <ul className="mi">
                      <li>{t("p2.s2.mail.i1")}</li>
                      <li>{t("p2.s2.mail.i2")}</li>
                      <li>{t("p2.s2.mail.i3")}</li>
                    </ul>
                  </div>
                  <p className="rq-stub-note" style={{ marginBlockStart: 12 }}>{t("p2.s2.done")}</p>
                </>
              )}
            </div>
          )}
        </>
      );
    },
  },
];

// ── Travel, as two clear steps instead of Safeer's two separate ticket
//    requests: first you REQUEST the ticket, then Saudia ISSUES it and the
//    ministry is notified automatically. One guided phase, far less confusing.

/* What the ticket request is missing: both airports (and not the same one)
   and a date. Shared with the app's travel step. */
const ptErrs = (d) => {
  const e = [];
  if (!d.from) e.push("from");
  if (!d.to) e.push("to");
  else if (d.to === d.from) e.push("same");
  if (!d.date) e.push("date");
  return e;
};

const PT_REQUEST = {
  titleKey: "pt.req.title", subKey: "pt.req.sub",
  validate: (d) => {
    // The request has its own approval: you can't move to "issue" until the
    // mission has approved your ticket request.
    if ((d.reqStage || "form") === "approved") return [];
    const e = ptErrs(d);
    return e.length ? e : ["reqpending"];
  },
  errToast: "err.reqpending",
  render: ({ t, lang, data, setData, errors, ctx }) => {
    const kind = "initial"; // the first trip out; annual and emergency tickets are services
    const deps = ctx.dependents || [];
    const depNow = data.depNow || {};
    const files = data.reqFiles || [];
    const dateFits = !ctx.semStart || !data.date || data.date <= ctx.semStart;
    const stage = data.reqStage || "form";     // form → review → approved
    const locked = stage !== "form";
    const fieldErr = (k) => errors.includes(k) || (!!data.reqErr && ptErrs(data).includes(k));
    const submitReq = () => {
      if (ptErrs(data).length) { setData({ ...data, reqErr: true }); return; }
      setData({ ...data, reqErr: false, reqStage: "review", ticketKind: kind, ticketReqRef: ticketRef(kind, data.date) });
    };
    const approveReq = () => setData({ ...data, reqStage: "approved" });
    return (
      <>
        <div className="rq-row2">
          <Field label={t("p2.s2.from")} required error={fieldErr("from")} hint={t("err.required")}>
            <AirportPicker value={data.from} lang={lang} disabled={locked} invalid={fieldErr("from")} placeholder={t("p2.s2.apt.ph")} emptyText={t("list.nomatch")}
              onPick={(a) => setData({ ...data, from: a.i, fromLabel: aptLabel(a) })} />
          </Field>
          <Field label={t("p2.s2.to")} required error={fieldErr("to") || fieldErr("same")} hint={t(fieldErr("same") ? "p2.s2.same" : "err.required")}>
            <AirportPicker value={data.to} lang={lang} disabled={locked} invalid={fieldErr("to") || fieldErr("same")} placeholder={t("p2.s2.apt.ph")} emptyText={t("list.nomatch")}
              onPick={(a) => setData({ ...data, to: a.i, toLabel: aptLabel(a), toCountry: a.k })} />
          </Field>
        </div>
        <Field label={t("p2.s2.date")} required error={fieldErr("date")} hint={t("err.required")}>
          <DateField value={data.date || ""} lang={lang} disabled={locked} invalid={fieldErr("date")} onChange={(v) => setData({ ...data, date: v })} />
        </Field>
        {ctx.semStart && (dateFits
          ? <p className="rq-stub-note">{t("p2.s2.termstart", { d: isoToDmy(ctx.semStart) })}</p>
          : <p className="rq-callout rq-warn">{t("p2.s2.late", { d: isoToDmy(ctx.semStart) })}</p>)}

        <div className="rq-field"><label>{t("p2.s2.travellers")}</label></div>
        <div className="rq-list">
          <div className="rq-item">
            <Icon d={IC.user} size={17} />
            <div className="ib2"><div className="t">{ctx.userName}</div></div>
            <Pill tone="green">{t("p2.s2.trav.included")}</Pill>
          </div>
          {deps.map((dp) => (
            <div className="rq-item" key={dp.id}>
              <Icon d={IC.user} size={17} />
              <div className="ib2"><div className="t">{dp.name}</div></div>
              <div style={{ maxWidth: 210 }}><Select lang={lang} value={depNow[dp.id] ? "now" : "later"} disabled={locked}
                options={[{ v: "now", label: t("p2.s2.trav.now") }, { v: "later", label: t("p2.s2.trav.later") }]}
                onChange={(x) => setData({ ...data, depNow: { ...depNow, [dp.id]: x === "now" } })} /></div>
            </div>
          ))}
        </div>

        <div className="rq-field" style={{ marginBlockStart: 14 }}><label>{t("p2.s2.docs")}</label></div>
        <div className="rq-list">
          {files.map((f, n) => (
            <div className="rq-item" key={n}>
              <Icon d={IC.doc} size={17} />
              <div className="ib2"><div className="t" dir="auto">{fileName(f)}</div>{f && f.from && <div className="d">{(lang === "ar" ? "من مستنداتك: " : "From your documents: ") + f.from}</div>}</div>
              <button type="button" className="rq-iconbtn danger" aria-label={t("sem.course.remove")}
                onClick={() => setData({ ...data, reqFiles: files.filter((_, k) => k !== n) })}>
                <Icon d='<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>' size={15} />
              </button>
            </div>
          ))}
        </div>
        {!locked && (
          <label className="rq-btn rq-ghost" style={{ marginBlockStart: 10, padding: "8px 14px", fontSize: 13.5 }}>
            <Icon d={IC.paperclip} size={15} />{t("p2.s2.docs.add")}
            <input type="file" accept=".pdf,image/*" multiple style={{ display: "none" }}
              onChange={async (e) => { const added = await Promise.all(Array.from(e.target.files).map(putAttachment)); setData({ ...data, reqFiles: [...files, ...added] }); }} />
          </label>
        )}
        {!locked && (
          <div style={{ marginBlockStart: 8 }}>
            <DocChooser lang={lang} uploads={ctx.userDocuments || []} onPick={(nv) => setData({ ...data, reqFiles: [...files, nv] })} />
          </div>
        )}

        {stage === "form" && (
          <button type="button" className="rq-btn rq-primary" style={{ marginBlockStart: 16 }} onClick={submitReq}>
            <Icon d={IC.plane} />{t("pt.req.submit")}
          </button>
        )}
        {stage !== "form" && (
          <div className="rq-item" style={{ display: "block", marginBlockStart: 16 }}>
            <div className="rq-reqno">
              <span className="k">{t("ref.no")}</span>
              <b className="mono" dir="ltr">{data.ticketReqRef}</b>
              <Pill tone={stage === "approved" ? "green" : "amber"}>{t(stage === "approved" ? "status.approved" : "status.review")}</Pill>
            </div>
            {stage === "review" ? (
              <>
                <div className="t" style={{ color: "var(--amber)", display: "flex", gap: 8, alignItems: "center", marginBlockStart: 12 }}>
                  <Icon d={IC.clock} />{t("pt.req.review.title")}
                </div>
                <button type="button" className="rq-btn rq-ghost" style={{ marginBlockStart: 12 }} onClick={approveReq}>
                  <Icon d={IC.seal} size={15} />{t("pt.req.sim")}
                </button>
              </>
            ) : (
              <>
                <div className="t" style={{ color: "var(--accent)", display: "flex", gap: 8, alignItems: "center", marginBlockStart: 12 }}>
                  <Icon d={IC.check} />{t("pt.req.approved.title")}
                </div>
              </>
            )}
          </div>
        )}
      </>
    );
  },
};

const PT_ISSUE = {
  titleKey: "pt.issue.title", subKey: "pt.issue.sub",
  validate: (d) => (d.flightConfirmed ? [] : ["flight"]),
  errToast: "err.ticketissue",
  render: ({ t, lang, user, data, setData, ctx }) => {
    const dateFits = !ctx.semStart || !data.date || data.date <= ctx.semStart;
    const issue = () => {
      if (ptErrs(data).length) return;
      return ctx.runTask(t("busy.ticket"), async () => {
        const rev = reviewRoute(data.to, user, lang);
        // The mission already approved the request in the previous step, so
        // issuance needs no second approval — Saudia issues the OTB directly.
        setData({ ...data, flightStage: "issued", flightConfirmed: true, routeOk: rev.ok, routeReason: rev.reason, dateOk: dateFits,
          reqNo: ticketRef(data.ticketKind || "initial", data.date), flightNo: "SV 21",
          otb: "OTB-" + Math.floor(100000 + Math.random() * 899999) });
      }, 1400);
    };
    const approveTicket = () => setData({ ...data, flightConfirmed: true, otb: "OTB-" + Math.floor(100000 + Math.random() * 899999) });
    const issued = data.flightStage === "issued";

    if (!issued) {
      return (
        <>
          <div className="rq-rec">
            <div><div className="k">{t("p2.s2.from")}</div><div className="v">{data.fromLabel || data.from || "—"}</div></div>
            <div><div className="k">{t("p2.s2.to")}</div><div className="v">{data.toLabel || data.to || "—"}</div></div>
            <div><div className="k">{t("p2.s2.date")}</div><div className="v">{data.date ? isoToDmy(data.date) : "—"}</div></div>
          </div>
          <button type="button" className="rq-btn rq-primary" style={{ marginBlockStart: 14 }} onClick={issue}>
            <Icon d={IC.plane} />{t("pt.issue.cta")}
          </button>
        </>
      );
    }

    return (
      <div className="rq-item" style={{ display: "block" }}>
        <div className="rq-reqno">
          <span className="k">{t("ref.no")}</span>
          <b className="mono" dir="ltr">{data.reqNo}</b>
          <Pill tone={data.flightConfirmed ? "green" : "amber"}>{t(data.flightConfirmed ? "status.approved" : "status.review")}</Pill>
        </div>
        <div className="rq-checks">
          <div className={"ck" + (data.routeOk ? " ok" : "")}>
            <Icon d={data.routeOk ? IC.check : IC.clock} size={15} /><span>{data.routeReason}</span>
          </div>
          <div className={"ck" + (data.dateOk ? " ok" : "")}>
            <Icon d={data.dateOk ? IC.check : IC.clock} size={15} />
            <span>{data.dateOk ? t("p2.s2.chk.date.ok") : t("p2.s2.chk.date.no", { d: isoToDmy(ctx.semStart) })}</span>
          </div>
        </div>
        {!data.flightConfirmed ? (
          <>
            <div className="t" style={{ color: "var(--amber)", display: "flex", gap: 8, alignItems: "center", marginBlockStart: 12 }}>
              <Icon d={IC.clock} />{t("p2.s2.manual.title")}
            </div>
            <div className="d" style={{ marginBlockStart: 6 }}>{t("p2.s2.manual.body")}</div>
            <button type="button" className="rq-btn rq-ghost" style={{ marginBlockStart: 12 }} onClick={approveTicket}>
              <Icon d={IC.seal} size={15} />{t("p2.s2.manual.sim")}
            </button>
          </>
        ) : (
          <>
            <div className="t" style={{ color: "var(--accent)", display: "flex", gap: 8, alignItems: "center", marginBlockStart: 12 }}>
              <Icon d={IC.check} />{t(data.routeOk && data.dateOk ? "p2.s2.route.ok" : "p2.s2.route.okManual", { otb: data.otb })}
            </div>
            <p className="rq-moe"><Icon d={IC.seal} size={14} />{t("pt.issue.moe")}</p>
            <div className="d" style={{ marginBlock: "8px 12px" }}>
              {t("p2.s2.itinerary")}: {t("p2.s2.flightno")} <span className="mono" dir="ltr">{data.flightNo}, {data.from} → {data.to}</span>
            </div>
            <div className="rq-mailcard">
              <div className="mh">
                <Icon d={IC.doc} size={16} />
                <div><div className="t">{t("p2.s2.mail.title")}</div>
                  <div className="d">{t("p2.s2.mail.sub", { mail: SAUDIA_MAIL })}</div></div>
              </div>
              <pre className="mb" dir="ltr">{saudiaMailBody(user, data, ctx, lang)}</pre>
              <div className="ma">
                <button type="button" className="rq-btn rq-ghost" onClick={() => {
                  const txt = saudiaMailBody(user, data, ctx, lang);
                  if (typeof navigator !== "undefined" && navigator.clipboard) navigator.clipboard.writeText(txt);
                  setData({ ...data, mailCopied: true });
                }}>
                  <Icon d={IC.doc} size={15} />{data.mailCopied ? t("p2.s2.mail.copied") : t("p2.s2.mail.copy")}
                </button>
                <a className="rq-btn rq-ghost" href={"mailto:" + SAUDIA_MAIL + "?subject=" + encodeURIComponent((data.reqNo || "") + ", OTB " + (data.otb || "")) + "&body=" + encodeURIComponent(saudiaMailBody(user, data, ctx, lang))}>
                  <Icon d={IC.plane} size={15} />{t("p2.s2.mail.open")}
                </a>
              </div>
            </div>
            <p className="rq-stub-note" style={{ marginBlockStart: 12 }}>{t("p2.s2.done")}</p>
          </>
        )}
      </div>
    );
  },
};

// The visa step is kept for reference but no longer mounted (Safeer has no visa
// stage). Travel is the two-step request → issue flow.
export const P2_STEPS = [_VSA_STEPS[0]];
export const PT_STEPS = [PT_REQUEST, PT_ISSUE];
