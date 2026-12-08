// A new request for any service in the catalogue. Safeer opens every service
// with a wall of terms, then a form that asks for things it already knows.
// Here: what the service does and what to have ready, one form that only shows
// the fields the chosen request type needs, and a single declaration at the end.

import { ExtraDocs, extraDocsFilled } from "../ui/DocSlot.jsx";
import { useState, useEffect, useMemo, useRef } from "react";
import { Icon, IC } from "../ui/Icon.jsx";
import { HoldButton } from "../ui/HoldButton.jsx";
import { Back, PageHead, Life, Empty, useTx, useGo } from "../ui/portal.jsx";
import { FormField, FileSlot } from "../ui/FormFields.jsx";
import { svcById, flowOf, visibleFields, visibleFiles, STAGE, TERMS, THEN } from "../data/catalog.js";
import { validateRequest, requestView, DRAFT_TTL_H, draftHoursLeft } from "../lib/portal.js";
import { StatusPill } from "../ui/portal.jsx";
import { num, count } from "../lib/num.js";
import { goBack } from "../lib/nav.js";
import { setNavGuard } from "../../lib/router";
import { useRafeeq } from "../RafeeqContext.jsx";

export default function ServicePage({ id, draftId }) {
  const {
    lang, user, gates, svcLock, dependents, svcReqs, drafts,
    saveDraft, deleteDraft, createRequest, toast, requestBlock, stages, semesters, currentPlan, openTerms, scholarship, userDocuments, transferProgress,
  } = useRafeeq();
  const tx = useTx();
  const go = useGo();
  const svc = svcById(id);
  /* One draft per service: opening the service picks its draft back up. */
  const draft = (draftId ? drafts.find((d) => d.id === draftId) : null) || drafts.find((d) => d.svc === id) || null;

  /* The study stage is the current university: filled in up front, so opening
     a form doesn't count as an edit, and an older draft picks up a transfer. */
  const withStage = (vals) => {
    if (!svc || !(svc.fields || []).some((f) => f.type === "stage")) return vals;
    const cur = (stages || []).find((s) => s.status === "current");
    return cur ? { ...vals, stage: { ar: cur.uni.ar, en: cur.uni.en, deg: cur.degree ? cur.degree.en : "" } } : vals;
  };
  /* What is already on file fills the form; a saved draft keeps what the
     student typed, and only its empty fields are filled from the file. */
  const fresh = () => withStage({ ...((svc && svc.init) ? svc.init(user) : {}), ...((svc && svc.prefill) ? svc.prefill({ currentPlan, openTerms, transfer: transferProgress }) : {}) });
  const [values, setValues] = useState(() => {
    const filled = { ...((svc && svc.init) ? svc.init(user) : {}), ...((svc && svc.prefill) ? svc.prefill({ currentPlan, openTerms, transfer: transferProgress }) : {}) };
    if (!draft) return withStage(filled);
    const kept = Object.fromEntries(Object.entries(draft.values || {}).filter(([, v]) => v !== "" && v !== null && v !== undefined));
    return withStage({ ...filled, ...kept });
  });
  const [files, setFiles] = useState(() => (draft ? draft.files || {} : {}));
  const [errs, setErrs] = useState({});
  const [agree, setAgree] = useState(false);
  const [did, setDid] = useState(draft ? draft.id : null);
  const [dirty, setDirty] = useState(false);
  /* Opening a service that has an unsent draft asks first: carry on with
     it, or start over. (A link straight to the draft skips the question.) */
  const [choice, setChoice] = useState(() => (draft && !draftId ? "ask" : "go"));
  const startedFromDraft = useRef(!!draft);
  /* Opened by a refresh, the form can render before the saved record has
     loaded; an untouched form refills once what's on file arrives. */
  const planKey = currentPlan ? currentPlan.ref || "plan" : "";
  useEffect(() => {
    if (!dirty && !draft && planKey) setValues(fresh());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey]);

  /* Leaving with unsent changes asks first, inside Rafeeq: save them as a
     draft, or discard them (or stay). Closing or refreshing the tab can't be
     asked about, so the changes are kept as a draft quietly instead. */
  const sent = useRef(false);
  const latest = useRef({});
  latest.current = { values, files, did, dirty };
  const [leaving, setLeaving] = useState(null);
  useEffect(() => {
    if (!dirty || !svc || svc.route) return undefined;
    const off = setNavGuard((retry) => {
      if (sent.current) return false;
      setLeaving(() => retry);
      return true;
    });
    const onHide = () => { const l = latest.current; if (l.dirty && !sent.current) saveDraft(svc.id, { values: l.values, files: l.files }, l.did); };
    window.addEventListener("pagehide", onHide);
    return () => { off(); window.removeEventListener("pagehide", onHide); };
  }, [dirty]); // eslint-disable-line react-hooks/exhaustive-deps
  const leave = (how) => {
    const retry = leaving;
    setLeaving(null);
    if (how === "stay" || !retry) return;
    if (how === "save") {
      saveDraft(svc.id, { values, files }, did);
      toast(tx(`حُفظت المسودة، وتبقى ${count(DRAFT_TTL_H, "hour", "ar")}`, `Draft saved, kept for ${count(DRAFT_TTL_H, "hour", "en")}`));
    }
    sent.current = true;
    retry();
  };

  /* Services that are really pages (profile, statement, timeline) live elsewhere. */
  useEffect(() => { if (svc && svc.route) go(svc.route); }, [svc]); // eslint-disable-line

  const fields = useMemo(() => (svc ? visibleFields(svc, values) : []), [svc, values]);
  const fileDefs = useMemo(() => (svc ? visibleFiles(svc, values) : []), [svc, values]);

  if (!svc || svc.route) {
    return (
      <div className="rq-rise">
        <Back to="services" />
        {!svc && <Empty icon="search" title={tx("لم نجد هذه الخدمة", "We couldn't find that service")} />}
      </div>
    );
  }

  const lock = svcLock(svc);
  if (lock) {
    return (
      <div className="rq-rise">
        <Back to="services" />
        <PageHead title={svc.name[lang]} sub={svc.desc[lang]} />
        <Empty icon="lock" title={lock}
          body={tx("تُفتح الخدمات تدريجيًا مع تقدّمك في رحلة الالتحاق.", "Services open as you move through your journey.")}>
          <button type="button" className="rq-btn rq-primary" onClick={() => go("")}>{tx("العودة لرحلتي", "Back to my journey")}</button>
        </Empty>
      </div>
    );
  }

  /* No two open requests for the same thing. */
  const block = requestBlock(svc, values);
  const busyTypes = svcReqs.filter((r) => r.svc === svc.id && r.status === "review").map((r) => r.values.type).filter(Boolean);
  const ctx = {
    user, gates, dependents, reqs: svcReqs, svc, busyTypes, stages, semesters, currentPlan, openTerms, reportRows: (scholarship && scholarship.reports) || [], transferProgress,
    titleOf: (r) => requestView(r, lang).title,
  };
  const setValue = (k, v) => {
    setValues((cur) => ({ ...cur, [k]: v }));
    setDirty(true);
    if (errs[k]) setErrs((e) => { const n = { ...e }; delete n[k]; return n; });
  };
  const setFile = (k, v) => {
    setFiles((cur) => { const n = { ...cur }; if (v) n[k] = v; else delete n[k]; return n; });
    setDirty(true);
    if (errs["file:" + k]) setErrs((e) => { const n = { ...e }; delete n["file:" + k]; return n; });
  };

  /* A preview of the road ahead — the stages this exact request will go through. */
  const preview = flowOf(svc, values).map((k, i) => ({ k, label: STAGE[k][lang], state: i === 0 ? "cur" : "todo" }));

  const onSave = () => {
    const nid = saveDraft(svc.id, { values, files }, did);
    setDid(nid); setDirty(false);
    toast(tx(`حُفظت المسودة، وتبقى ${count(DRAFT_TTL_H, "hour", "ar")}`, `Draft saved, kept for ${count(DRAFT_TTL_H, "hour", "en")}`));
  };
  const onDiscard = () => { sent.current = true; if (did) deleteDraft(did); goBack(lang, "services"); };
  const startOver = () => {
    if (draft) deleteDraft(draft.id);
    setValues(fresh()); setFiles({}); setDid(null); setDirty(false); setErrs({});
    startedFromDraft.current = false;
    setChoice("go");
  };
  const onSubmit = async () => {
    if (block) { toast(tx("لديك طلب مماثل قيد الإجراء", "You already have this request in progress")); return; }
    if (svc.unchanged && svc.unchanged(values, { currentPlan, user })) {
      toast(tx("لم يتغيّر شيء بعد. عدّل ما يلزم ثم أرسل.", "Nothing has changed yet. Change what's needed, then send."));
      return;
    }
    const e = validateRequest(svc, values, files, ctx);
    if (!agree) e._agree = "req";
    setErrs(e);
    const first = Object.keys(e)[0];
    if (first) {
      toast(tx("أكمل الحقول المظلّلة", "Complete the highlighted fields"));
      const el = document.querySelector(`[data-field="${first}"]`);
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    sent.current = true;
    const req = await createRequest(svc.id, { values, files: { ...files, more: extraDocsFilled(files.more) } }, did);
    if (!req) return;
    try { sessionStorage.setItem("rafeeq.justSent", req.id); } catch { /* private mode */ }
    go("requests/" + req.id, { replace: true });
  };

  const needed = fileDefs.filter((f) => !f.opt);

  if (choice === "ask" && draft) {
    const when = new Date(draft.touched || draft.at);
    const stamp = when.toLocaleString(lang === "ar" ? "ar-SA-u-ca-gregory-nu-arab" : "en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    return (
      <div className="rq-rise rp-page">
        <Back to="services" />
        <PageHead title={svc.name[lang]} sub={svc.desc[lang]} />
        <section className="rq-card rp-draftask">
          <span className="ic"><Icon d={IC.edit} size={20} /></span>
          <div>
            <h2 className="rp-h2">{tx("لديك مسودة لم تُرسل لهذا الطلب", "You have an unsent draft of this request")}</h2>
            <p>{tx(`آخر تعديل عليها ${stamp}. تُحذف خلال ${count(draftHoursLeft(draft), "hour", "ar", { obl: true })} إن لم تُرسلها.`,
              `Last changed ${stamp}. It is removed in ${count(draftHoursLeft(draft), "hour", "en")} unless you submit it.`)}</p>
            <div className="rp-draftask-acts">
              <button type="button" className="rq-btn rq-primary" onClick={() => setChoice("go")}>{tx("أكمل المسودة", "Continue the draft")}</button>
              <button type="button" className="rq-btn rq-ghost" onClick={startOver}>{tx("ابدأ من جديد", "Start over")}</button>
            </div>
            <p className="rp-help">{tx("البدء من جديد يحذف المسودة.", "Starting over deletes the draft.")}</p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="rq-rise rp-page">
      {leaving && (
        <div className="rq-xlg" role="dialog" aria-modal="true" aria-label={tx("تغادر دون إرسال؟", "Leave without sending?")} onClick={() => leave("stay")}>
          <div className="rq-xlg-card" onClick={(e) => e.stopPropagation()}>
            <div className="rq-xlg-brand"><Icon d={IC.edit} size={30} /></div>
            <h2>{tx("تغادر دون إرسال الطلب؟", "Leave without sending this request?")}</h2>
            <p>{tx("في هذا الطلب تعديلات لم تُرسل بعد. احفظها مسودة لتكملها لاحقًا، أو تجاهلها.",
              "This request has changes that haven't been sent. Save them as a draft to finish later, or discard them.")}</p>
            <div className="rq-xlg-acts">
              <button type="button" className="rq-btn rq-ghost" onClick={() => leave("stay")}>{tx("البقاء هنا", "Stay")}</button>
              <button type="button" className="rq-btn rq-ghost" onClick={() => leave("discard")}>{tx("تجاهل التعديلات", "Discard")}</button>
              <button type="button" className="rq-btn rq-primary" onClick={() => leave("save")}>{tx("حفظ مسودة", "Save as draft")}</button>
            </div>
          </div>
        </div>
      )}
      <Back to="services" />
      <PageHead title={svc.name[lang]} sub={svc.desc[lang]} />

      {draft && startedFromDraft.current && (
        <div className="rq-note" style={{ marginBlockEnd: 14 }}>
          <Icon d={IC.clock} size={16} />
          <span>{tx(`تكمل مسودة محفوظة، تُحذف خلال ${count(draftHoursLeft(draft), "hour", "ar", { obl: true })} إن لم تُرسل.`,
            `You're continuing a saved draft. It is removed in ${count(draftHoursLeft(draft), "hour", "en")} unless submitted.`)}</span>
        </div>
      )}

      {svc.warn && (
        <div className="rp-warn" role="note"><Icon d={IC.alert} size={18} /><span>{svc.warn[lang]}</span></div>
      )}

      {/* what this does, what to have ready, and the road ahead */}
      <section className="rp-brief">
        <div className="rp-brief-main">
          <div className="k">{tx("ماذا يفعل هذا الطلب", "What this request does")}</div>
          <ul>{(svc.what || [svc.desc]).map((w, i) => <li key={i}>{w[lang]}</li>)}</ul>
          {needed.length > 0 && (
            <>
              <div className="k" style={{ marginBlockStart: 12 }}>{tx("جهّز قبل أن تبدأ", "Have these ready")}</div>
              <ul className="need">{needed.map((f) => <li key={f.k}><Icon d={IC.paperclip} size={13} />{f.label[lang]}</li>)}</ul>
            </>
          )}
          {THEN[svc.id] && (
            <p className="rp-then"><Icon d={IC.check} size={14} /><span><b>{tx("عند الاعتماد: ", "On approval: ")}</b>{THEN[svc.id][lang]}</span></p>
          )}
        </div>
        <div className="rp-brief-side">
          <div className="k">{tx("مراحل الطلب بعد الإرسال", "Where it goes after you submit")}</div>
          <Life steps={preview} lang={lang} compact />
        </div>
      </section>

      {block && block.kind === "dup" && (
        <div className="rp-block" role="alert">
          <Icon d={IC.clock} size={20} />
          <div className="tx">
            <b>{tx("لديك طلب مماثل قيد الإجراء", "You already have this request in progress")}</b>
            <span>{tx(`لا يمكن تقديم طلبين من النوع نفسه في وقت واحد. تابِع الطلب ${block.req.ref} أو اسحبه أولًا.`,
              `Two requests of the same kind can't be open at once. Follow ${block.req.ref}, or withdraw it first.`)}</span>
          </div>
          <StatusPill status="review" />
          <button type="button" className="rq-btn rq-primary rp-sm" onClick={() => go("requests/" + block.req.id)}>{tx("افتح الطلب", "Open the request")}</button>
        </div>
      )}
      {block && block.kind === "done" && (
        <div className="rp-block" role="alert">
          <Icon d={IC.check} size={20} />
          <div className="tx"><b>{tx("هذا منجز مسبقًا", "This is already done")}</b><span>{block.why}</span></div>
          <button type="button" className="rq-btn rq-primary rp-sm" onClick={() => go(block.path)}>{tx("اذهب إليه", "Take me there")}</button>
        </div>
      )}

      {svc.tips && (
        <section className="rp-tips">
          <div className="k">{tx("قد تجد الجواب دون استفسار", "You may not need to ask")}</div>
          <div className="row">
            <button type="button" onClick={() => go("requests")}><Icon d={IC.clock} size={15} />{tx("أين وصل طلبي؟", "Where is my request?")}</button>
            <button type="button" onClick={() => go("statement")}><Icon d={IC.wallet} size={15} />{tx("متى تُصرف مكافأتي؟", "When is my allowance paid?")}</button>
            <button type="button" onClick={() => go("inbox")}><Icon d={IC.inbox} size={15} />{tx("هل وصلني رد؟", "Did I get a reply?")}</button>
          </div>
        </section>
      )}

      <section className="rq-card rp-form">
        <div className="rp-grid">
          {fields.map((f, i) => (
            <FormField key={f.k || "s" + i} f={f} values={values} setValue={setValue} err={errs[f.k]} lang={lang} ctx={ctx} />
          ))}
        </div>
      </section>

      {/* Every request can carry as many additional documents as needed. */}
      <section className="rq-card rp-form">
        <h2 className="rp-h2">{tx("المرفقات", "Attachments")}</h2>
        <div className="rp-files">
          {fileDefs.map((f) => (
            <FileSlot key={f.k} f={f} value={files[f.k]} onChange={(v) => setFile(f.k, v)} err={errs["file:" + f.k]} lang={lang} uploads={userDocuments} />
          ))}
          <ExtraDocs lang={lang} items={files.more} onChange={(v) => setFile("more", v)} uploads={userDocuments} />
        </div>
      </section>

      <section className={"rp-declare" + (errs._agree ? " err" : "")} data-field="_agree">
        <label className={"rq-agree" + (agree ? " on" : "")}>
          <input type="checkbox" checked={agree}
            onChange={(e) => { setAgree(e.target.checked); if (errs._agree) setErrs((x) => { const n = { ...x }; delete n._agree; return n; }); }} />
          <span>{tx("أقرّ بأن البيانات التي أدخلتها صحيحة، وألتزم بأنظمة الابتعاث وتعليمات الملحقية الثقافية.",
            "I confirm the details I entered are true, and that I will follow the scholarship regulations and the Cultural Mission's instructions.")}</span>
        </label>
        <details className="rp-terms">
          <summary>{tx("نص الشروط والأحكام كاملًا", "Read the full terms")}</summary>
          <ol>{TERMS.map((x, i) => <li key={i}>{x[lang]}</li>)}</ol>
        </details>
      </section>

      <div className="rq-actbar">
        {did
          ? <HoldButton icon="trash" label={tx("اضغط مطوّلًا لحذف المسودة", "Hold to delete draft")} onConfirm={onDiscard} />
          : <button type="button" className="rq-btn rq-ghost" onClick={onDiscard}><Icon d={IC.x} size={15} />{tx("إلغاء", "Cancel")}</button>}
        <div className="sp" />
        <button type="button" className="rq-btn rq-ghost" disabled={!dirty} onClick={onSave}>{tx("حفظ كمسودة", "Save draft")}</button>
        {/* Withdrawing, cancelling a decision or ending study can't be taken
            back, so those are held; every other request is a tap. */}
        {svc.danger
          ? <HoldButton variant="solid" icon="flag" label={tx("اضغط مطوّلًا للإرسال", "Hold to submit")} disabled={!!block} onConfirm={onSubmit} />
          : <button type="button" className="rq-btn rq-primary" disabled={!!block} onClick={onSubmit}>
              <Icon d={IC.send} dir size={15} />{tx("إرسال الطلب", "Submit request")}
            </button>}
      </div>
    </div>
  );
}
