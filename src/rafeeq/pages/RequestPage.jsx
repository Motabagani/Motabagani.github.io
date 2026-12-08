// One request, end to end: where it is, who has it, what you sent, what came
// back. Safeer shows a two-word status badge; the thing a student actually
// wants to know — "who is holding this, and is anything needed from me?" — is
// the headline here.

import { bankFields } from "../data/bank.js";
import { useState, useEffect } from "react";
import { Icon, IC } from "../ui/Icon.jsx";
import { HoldButton } from "../ui/HoldButton.jsx";
import { Back, Life, StatusPill, Empty, useTx, useGo, ago, DualTime } from "../ui/portal.jsx";
import { visibleFields, visibleFiles, STAGE, HOLDER } from "../data/catalog.js";
import { requestView, displayValue, isoFromMs } from "../lib/portal.js";
import { isoToDmy } from "../lib/dates.js";
import { hijriLabel } from "../lib/hijri.js";
import { num } from "../lib/num.js";
import { fileName, fileKey } from "../storage/attachments.js";
import { docTitle } from "../data/documents.js";
import { useRafeeq } from "../RafeeqContext.jsx";
import { SAUDIA_MAIL, ticketMailBody, otbOf } from "../lib/mail.js";

export default function RequestPage({ id }) {
  const {
    lang, t, user, svcReqs, dependents, docs, advanceRequest, withdrawRequest, addRequestNote,
    openAttachment, openDocumentFile, markRead, inbox,
  } = useRafeeq();
  const tx = useTx();
  const go = useGo();
  const req = svcReqs.find((r) => r.id === id);
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [fresh] = useState(() => {
    try {
      const hit = sessionStorage.getItem("rafeeq.justSent") === id;
      if (hit) sessionStorage.removeItem("rafeeq.justSent");
      return hit;
    } catch { return false; }
  });

  /* Opening a request clears its inbox updates. */
  useEffect(() => {
    const mine = inbox.filter((x) => x.unread && x.path === "requests/" + id).map((x) => x.id);
    if (mine.length) markRead(mine);
  }, [id, inbox]); // eslint-disable-line

  if (!req) {
    return (
      <div className="rq-rise">
        <Back to="requests" />
        <Empty icon="search" title={tx("لم نجد هذا الطلب", "We couldn't find that request")}
          body={tx("ربما سُحب أو أُعيد ضبط العرض التجريبي.", "It may have been withdrawn, or the demo was reset.")} />
      </div>
    );
  }

  const v = requestView(req, lang);
  const svc = v.svc;
  const ctx = { dependents, reqs: svcReqs };
  const rows = visibleFields(svc, req.values)
    .filter((f) => !["sec", "info", "calc"].includes(f.type))
    /* A bank field is several details; list each one on its own row. */
    .flatMap((f) => (f.type === "bank"
      ? bankFields(req.values.country).map((b) => [{ ...b, type: b.kind || "text" }, b.kind === "select"
          ? ((b.opts || []).find((o) => o.v === req.values[b.k]) || {})[lang] || ""
          : String(req.values[b.k] || "")])
      : [[f, displayValue(f, req.values, lang, ctx)]]))
    .filter(([, val]) => val);
  /* The named slots, then any additional documents sent with it. */
  const atts = [
    ...visibleFiles(svc, req.values).filter((f) => req.files[f.k] && !Array.isArray(req.files[f.k])).map((f) => ({ k: f.k, label: f.label[lang], file: req.files[f.k] })),
    ...(Array.isArray(req.files.more) ? req.files.more : []).filter((x) => x && x.file)
      .map((x, i) => ({ k: "more" + i, label: x.title || tx("مستند إضافي", "Additional document"), file: x.file })),
  ];
  const issued = docs.filter((d) => d.ref === req.ref);
  const sentIso = isoFromMs(req.at);
  const atAirline = req.status === "review" && v.stageKey === "airline";
  /* Saudia issues the ticket by email: the student sends the approved
     request to Saudia's student care, and the ticket comes back on that thread. */
  const mailBody = atAirline ? ticketMailBody(user, req,
    ((svc.fields.find((f) => f.k === "type") || { opts: [] }).opts.find((o) => o.v === req.values.type) || {}).en,
    (dependents || []).filter((d) => (Array.isArray(req.values.who) ? req.values.who : []).some((w) => String(w) === String(d.id) || (w && String(w.id) === String(d.id))))) : "";

  const histLabel = (h) => {
    if (h.k === "submitted") return tx("أرسلتَ الطلب", "You submitted the request");
    if (h.k === "stage") return tx(`انتقل إلى مرحلة «${STAGE[h.stage].ar}»`, `Moved to “${STAGE[h.stage].en}”`);
    if (h.k === "approved") return tx("اعتُمد الطلب", "The request was approved");
    if (h.k === "rejected") return tx("رُفض الطلب", "The request was rejected");
    if (h.k === "closed") return tx("تم الرد وأُغلق الطلب", "Answered and closed");
    if (h.k === "cancelled") return tx("سحبتَ الطلب", "You withdrew the request");
    if (h.k === "autoclosed") return tx(`أُغلق تلقائيًا بعد اعتماد ${h.by}`, `Closed automatically after ${h.by} was approved`);
    if (h.k === "note") return tx("أضفتَ ملاحظة", "You added a note");
    return h.k;
  };
  const histBy = (h) => (h.k === "stage" && HOLDER[h.stage] ? HOLDER[h.stage][lang] : "");

  return (
    <div className="rq-rise rp-page">
      <Back to="requests" />

      {fresh && (
        <div className="rq-done" role="status">
          <span className="ic"><Icon d={IC.check} size={20} /></span>
          <div className="tx">
            <div className="tt">{tx("استلمنا طلبك", "We have your request")}</div>
            <div className="bd">{tx("ستجد كل تحديث عليه في صندوق الوارد، لا حاجة للمتابعة يدويًا.", "Every update will appear in your inbox, so there's no need to keep checking.")}</div>
          </div>
        </div>
      )}

      <header className="rp-reqhead">
        <div className="tx">
          <h1>{v.title}</h1>
          <div className="meta">
            {v.typeLabel && <span>{v.typeLabel}</span>}
            <span className="mono" dir="ltr">{req.ref}</span>
            <span>{tx("أُرسل", "Sent")} {num(isoToDmy(sentIso), lang)}</span>
            <span className="hj">{hijriLabel(sentIso, lang)}</span>
          </div>
          <DualTime at={req.at} className="rp-meta-time" />
        </div>
        <StatusPill status={req.status} />
      </header>

      <section className="rq-card rp-now">
        <Life steps={v.steps} lang={lang} />
        {req.status === "review" && !atAirline && (
          <p className="rp-holder"><Icon d={IC.clock} size={16} />
            <span>{tx("الآن عند ", "Now with ")}<b>{v.holder}</b>{tx(". لا يلزمك شيء حاليًا.", ". Nothing is needed from you right now.")}</span></p>
        )}
        {atAirline && (
          <div className="rp-airline">
            <p className="rp-holder"><Icon d={IC.plane} size={16} />
              <span>{tx(`اعتُمدت تذكرتك وصدر أمر الإركاب ${otbOf(req.ref)}. الخطوة الأخيرة عندك: أرسل بياناتها بالبريد إلى الخطوط السعودية لتُصدر التذكرة.`, `Your ticket is approved and boarding order ${otbOf(req.ref)} is issued. The last step is yours: email the details to Saudia so they issue the ticket.`)}</span></p>
            <div className="rq-mailcard">
              <div className="mh">
                <Icon d={IC.doc} size={16} />
                <div><div className="t">{t("p2.s2.mail.title")}</div>
                  <div className="d">{t("p2.s2.mail.sub", { mail: SAUDIA_MAIL })}</div></div>
              </div>
              <pre className="mb" dir="ltr">{mailBody}</pre>
              <div className="ma">
                <button type="button" className="rq-btn rq-ghost" onClick={() => {
                  if (typeof navigator !== "undefined" && navigator.clipboard) navigator.clipboard.writeText(mailBody);
                  setCopied(true);
                }}>
                  <Icon d={IC.doc} size={15} />{copied ? t("p2.s2.mail.copied") : t("p2.s2.mail.copy")}
                </button>
                <a className="rq-btn rq-ghost" href={"mailto:" + SAUDIA_MAIL + "?subject=" + encodeURIComponent(req.ref + ", " + otbOf(req.ref)) + "&body=" + encodeURIComponent(mailBody)}>
                  <Icon d={IC.plane} size={15} />{t("p2.s2.mail.open")}
                </a>
              </div>
              <ul className="mi">
                <li>{t("p2.s2.mail.i1")}</li>
                <li>{t("p2.s2.mail.i2")}</li>
                <li>{t("p2.s2.mail.i3")}</li>
              </ul>
            </div>
            <div className="row">
              <button type="button" className="rq-btn rq-primary" onClick={() => advanceRequest(req.id)}>
                <Icon d={IC.check} size={15} />{tx("أرسلتُ البريد", "I've sent the email")}
              </button>
            </div>
          </div>
        )}
        {req.status === "approved" && (
          <p className="rp-holder ok"><Icon d={IC.check} size={16} /><span>{tx("اكتمل الطلب واعتُمد.", "The request is complete and approved.")}</span></p>
        )}
        {req.status === "cancelled" && (
          <p className="rp-holder"><Icon d={IC.x} size={16} /><span>{tx("سُحب هذا الطلب ولن يُراجَع.", "This request was withdrawn and will not be reviewed.")}</span></p>
        )}
      </section>

      {req.outcome && req.outcome.length > 0 && (
        <section className="rq-card rp-changed">
          <h2 className="rp-h2">{req.status === "rejected" ? tx("سبب الرفض", "Why it was rejected") : tx("ما الذي تغيّر في ملفك", "What changed on your record")}</h2>
          <ul>{req.outcome.map((o, i) => <li key={i}><Icon d={req.status === "rejected" ? IC.x : IC.check} size={14} /><span>{o[lang]}</span></li>)}</ul>
        </section>
      )}

      {req.reply && (
        <section className="rq-card rp-reply">
          <div className="k"><Icon d={IC.chat} size={15} />{tx("رد الموظف المختص", "The officer's reply")}</div>
          <p>{req.reply[lang]}</p>
        </section>
      )}

      {issued.length > 0 && (
        <section className="rq-card rp-form" style={{ borderColor: "var(--accent)" }}>
          <h2 className="rp-h2">{tx("صدر بناءً على هذا الطلب", "Issued from this request")}</h2>
          <div className="rq-list" style={{ marginBlockEnd: 0 }}>
            {issued.map((doc) => (
              <div className="rq-item" key={doc.ref + doc.kind}>
                <Icon d={IC.doc} size={17} />
                <div className="ib2"><div className="t">{docTitle(doc, lang)}</div><div className="d mono" dir="ltr">{doc.ref}</div></div>
                {doc.pending ? (
                  <div className="rq-file-acts">
                    <span className="rq-issuer-tag">{tx("بانتظار التحقق", "Waiting for verification")}</span>
                    <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => openDocumentFile(doc, "view")}>{tx("حاول مجددًا", "Try again")}</button>
                  </div>
                ) : (
                  <div className="rq-file-acts">
                    <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => openDocumentFile(doc, "view")}><Icon d={IC.doc} size={14} />{t("files.viewpdf")}</button>
                    <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => openDocumentFile(doc, "download")}><Icon d={IC.dl} size={14} />{t("files.download")}</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="rp-two">
        <section className="rq-card rp-form">
          <h2 className="rp-h2">{tx("ما أرسلتَه", "What you sent")}</h2>
          <dl className="rp-dl">
            {rows.map(([f, val]) => (
              <div key={f.k}>
                <dt>{f.label[lang]}</dt>
                <dd dir={f.ltr || f.type === "date" || f.type === "num" || f.type === "money" ? "ltr" : undefined}
                  style={{ whiteSpace: f.type === "area" || f.type === "list" ? "pre-line" : undefined }}>
                  {["date", "num", "money"].includes(f.type) ? num(val, lang) : val}
                  {f.type === "date" && <small className="hj">{hijriLabel(req.values[f.k], lang)}</small>}
                </dd>
              </div>
            ))}
          </dl>
          {atts.length > 0 && (
            <>
              <h3 className="rp-sec" style={{ marginBlockStart: 16 }}>{tx("المرفقات", "Attachments")}</h3>
              <div className="rp-atts">
                {atts.map((f) => (
                  <button type="button" key={f.k} className="rp-att" onClick={() => openAttachment(fileKey(f.file), "view")}>
                    <Icon d={IC.paperclip} size={14} />
                    <span className="t">{f.label}</span>
                    <span className="d mono" dir="ltr">{fileName(f.file)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="rq-card rp-form">
          <h2 className="rp-h2">{tx("سجل الطلب", "Activity")}</h2>
          <ol className="rp-hist">
            {[...req.hist].reverse().map((h, i) => (
              <li key={i} className={"is-" + h.k}>
                <span className="dot" />
                <div className="tx">
                  <div className="l">{histLabel(h)}</div>
                  {histBy(h) && <div className="e">{histBy(h)}</div>}
                  {h.text && <div className="n">{h.text}</div>}
                  <DualTime at={h.at} className="rp-hist-time" />
                </div>
                <time>{ago(h.at, lang)}</time>
              </li>
            ))}
          </ol>
          {req.status === "review" && (
            <form className="rp-note" onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; addRequestNote(req.id, note.trim()); setNote(""); }}>
              <label htmlFor="rq-note">{tx("أضف ملاحظة للمراجِع", "Add a note for the reviewer")}</label>
              <div className="row">
                <input id="rq-note" value={note} onChange={(e) => setNote(e.target.value)}
                  placeholder={tx("مثال: أرفقتُ النسخة المحدّثة من الكشف", "e.g. I attached the updated transcript")} />
                <button type="submit" className="rq-btn rq-ghost rp-sm" disabled={!note.trim()}>{tx("إضافة", "Add")}</button>
              </div>
            </form>
          )}
        </section>
      </div>

      <div className="rp-reqacts">
        <button type="button" className="rq-btn rq-ghost" onClick={() => go("messages/new/req/" + req.id)}>
          <Icon d={IC.chat} size={15} />{tx("اسأل عن هذا الطلب", "Ask about this request")}
        </button>
        {req.status !== "review" && (
          <button type="button" className="rq-btn rq-ghost" onClick={() => go(svc.route || "services/" + svc.id)}>
            <Icon d={IC.plus} size={15} />{tx("طلب جديد من الخدمة نفسها", "New request for this service")}
          </button>
        )}
        {req.status === "review" && (
          <HoldButton icon="x" label={tx("اضغط مطوّلًا لسحب الطلب", "Hold to withdraw")} onConfirm={() => withdrawRequest(req.id)} />
        )}
      </div>

      {req.status === "review" && !atAirline && (
        <div className="rp-demo">
          <div>
            <b>{tx("عرض تجريبي", "Demo control")}</b>
            <span>{tx("لا يوجد مراجِع حقيقي هنا، حرّك الطلب للمرحلة التالية لترى ما يحدث.", "There is no real reviewer here. Move the request on to see what happens next.")}</span>
          </div>
          <button type="button" className="rq-btn rq-ghost" onClick={() => advanceRequest(req.id)}>
            <Icon d={IC.seal} size={15} />{tx("محاكاة المراجِع", "Simulate the reviewer")}
          </button>
        </div>
      )}
    </div>
  );
}
