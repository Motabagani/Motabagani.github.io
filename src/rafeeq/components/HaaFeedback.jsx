import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { navigate } from "../../lib/router";
import { sendMessage } from "../../api";
import { useRafeeq } from "../RafeeqContext.jsx";

/* Haa, inside Rafeeq.
   The exact same greeter as the main site — same purple bubble, same standing
   figure with the waving arm, same `.haa` styles from App.css — carried into the
   simulator with a concept-specific message. Feedback goes to the same backend
   and gets a trackable F- ticket, so there is one inbox and one /track. The page
   field records that it came from Rafeeq. Greets once per session, then rests as
   the face chip in the corner. */

const LAYER_BODY = encodeURI("/images/body and legs.png");
const LAYER_FACE = encodeURI("/images/face.png");
const LAYER_ARM_STILL = encodeURI("/images/Hand left of haa.png");
const LAYER_ARM_WAVE = encodeURI("/images/hand right of haa.png");
const CHIP_FACE = "/images/haaidle.png";
const SEEN_KEY = "rafeeq-haa-greeted";

export function HaaFeedback() {
  const { lang, theme } = useRafeeq();
  const ar = lang === "ar";

  // hidden | greeting | feedback | sending | thanks | minimized
  const [stage, setStage] = useState(() => {
    try { return sessionStorage.getItem(SEEN_KEY) === "1" ? "minimized" : "hidden"; }
    catch { return "hidden"; }
  });
  const [note, setNote] = useState("");
  const [ticket, setTicket] = useState("");
  const [localDate, setLocalDate] = useState("");
  const [error, setError] = useState("");
  const [hp, setHp] = useState(""); // honeypot — must stay empty
  const areaRef = useRef(null);

  const t = ar
    ? {
        hello: "هلا، أنا هاء",
        line: "رفيق تصوّرٌ مستقل لإعادة تخيّل رحلة الابتعاث، وليس موقعًا رسميًّا. جرّبته؟ قل لي وش نفعك ووش تغيّره.",
        feedback: "عندي ملاحظة",
        dismiss: "شكراً، أتصفّح فقط",
        prompt: "وش رأيك في رفيق؟ أي شيء لاحظته أو تتمنى تغييره.",
        placeholder: "اكتب ملاحظتك هنا…",
        send: "أرسل",
        sending: "جارٍ الإرسال…",
        back: "رجوع",
        thanks: "شكراً لك! وصلت ملاحظتك.",
        errNet: "تعذّر الإرسال. تحقق من اتصالك وحاول مرة أخرى.",
        errShort: "اكتب شوي أكثر.",
        errRate: "رسائل كثيرة الحين. حاول بعد شوي.",
        errGen: "صار خطأ ما. حاول مرة أخرى.",
        close: "إغلاق",
        aria: "هاء: ترحيب وملاحظات",
        reopen: "افتح «هاء»",
      }
    : {
        hello: "Hala, I'm Haa.",
        line: "Rafeeq is an independent concept that reimagines the scholarship journey. It isn't an official site. Trying it out? Tell me what works and what you'd change.",
        feedback: "I have feedback",
        dismiss: "No thanks, just looking",
        prompt: "What do you think of Rafeeq? Anything you noticed or would change?",
        placeholder: "Type your feedback here…",
        send: "Send",
        sending: "Sending…",
        back: "Back",
        thanks: "Thank you! Your feedback's been received.",
        errNet: "Couldn't send. Check your connection and try again.",
        errShort: "Please write a little more.",
        errRate: "Too many messages just now. Try again in a bit.",
        errGen: "Something went wrong. Please try again.",
        close: "Close",
        aria: "Haa: greeting and feedback",
        reopen: "Open Haa",
      };

  // Greet once per session, a moment after the app settles.
  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem(SEEN_KEY) === "1"; } catch { /* storage blocked */ }
    if (seen) return undefined;
    const id = setTimeout(() => setStage("greeting"), 2600);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (stage === "feedback" && areaRef.current) areaRef.current.focus();
  }, [stage]);

  const remember = () => { try { sessionStorage.setItem(SEEN_KEY, "1"); } catch { /* ignore */ } };
  const close = () => { remember(); setStage("minimized"); };
  const reopen = () => { setError(""); setStage("greeting"); };

  const send = async () => {
    if (!note.trim()) return;
    setError("");
    setStage("sending");
    const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, viewer's local date
    try {
      const data = await sendMessage({
        type: "feedback",
        message: note.trim(),
        page: window.location.pathname + window.location.search,
        lang,
        localDate: today,
        website: hp, // honeypot
      });
      const tk = (data && data.ticket) || "";
      setTicket(tk);
      setLocalDate(today);
      if (tk) { try { sessionStorage.setItem("trk:" + tk, today); } catch { /* ignore */ } }
      setStage("thanks");
      remember();
    } catch (e) {
      const msg = e.message === "network" ? t.errNet
        : e.code === "message" ? t.errShort
        : e.code === "rate" ? t.errRate
        : t.errGen;
      setError(msg);
      setStage("feedback");
    }
  };

  // Esc shrinks to the chip, like any transient popover.
  useEffect(() => {
    if (stage === "hidden") return undefined;
    const onKey = (e) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage]);

  // Rendered to <body>, outside the .rafeeq theme scope, so Haa keeps the main
  // site's own colours (--ink / --accent / --bg) instead of Rafeeq's green ones —
  // identical to the greeter on the home page. Context still works: the portal
  // only moves the DOM, not the React tree position.
  const toBody = (node) => (typeof document !== "undefined" ? createPortal(node, document.body) : null);

  if (stage === "hidden") return null;

  if (stage === "minimized") {
    return toBody(
      <button className="haa-mini" data-haa-theme={theme} onClick={reopen} aria-label={t.reopen} title={t.reopen}>
        <img src={CHIP_FACE} alt="" />
      </button>
    );
  }

  return toBody(
    <div className="haa" data-haa-theme={theme} role="dialog" aria-label={t.aria}>
      <div className="haa-bubble">
        <button className="haa-x" onClick={close} aria-label={t.close}>×</button>

        {stage === "greeting" && (
          <>
            <p className="haa-hello">{t.hello}</p>
            <p className="haa-line">{t.line}</p>
            <div className="haa-actions">
              <button className="haa-btn haa-btn--primary" onClick={() => setStage("feedback")}>{t.feedback}</button>
              <button className="haa-btn" onClick={close}>{t.dismiss}</button>
            </div>
          </>
        )}

        {(stage === "feedback" || stage === "sending") && (
          <>
            <p className="haa-line">{t.prompt}</p>
            <textarea
              ref={areaRef}
              className="haa-area"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.placeholder}
              rows={4}
              disabled={stage === "sending"}
            />
            {/* Honeypot: hidden from people, tempting to bots. */}
            <input className="haa-hp" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true"
              value={hp} onChange={(e) => setHp(e.target.value)} />
            {error && <p className="haa-error" role="alert">{error}</p>}
            <div className="haa-actions">
              <button className="haa-btn" onClick={() => setStage("greeting")} disabled={stage === "sending"}>{t.back}</button>
              <button className="haa-btn haa-btn--primary" onClick={send} disabled={!note.trim() || stage === "sending"}>
                {stage === "sending" ? t.sending : t.send}
              </button>
            </div>
          </>
        )}

        {stage === "thanks" && (
          <>
            <p className="haa-hello">{t.thanks}</p>
            {ticket && (
              <div className="haa-ticket">
                <p style={{ margin: "0 0 6px" }}>
                  {ar ? "رقم تذكرتك: " : "Your ticket: "}<strong>{ticket}</strong>
                  {localDate && <><br />{ar ? "أُرسلت بتاريخك: " : "Submitted (your date): "}<strong dir="ltr">{localDate}</strong></>}
                </p>
                <p style={{ margin: "0 0 10px", fontSize: 12.5, opacity: 0.85 }}>
                  {ar ? "احتفظ برقم التذكرة والتاريخ لتتبّع ملاحظتك لاحقًا." : "Keep your ticket and date to track it later."}
                </p>
              </div>
            )}
            <div className="haa-actions" style={ar ? { flexDirection: "row-reverse" } : undefined}>
              {ticket && (
                <button className="haa-btn haa-btn--primary"
                  onClick={() => { remember(); setStage("minimized"); navigate(`/${lang}/track/status?id=${encodeURIComponent(ticket)}`); }}>
                  {ar ? "تتبّع ملاحظتي" : "Track my feedback"}
                </button>
              )}
              <button className="haa-btn" onClick={close}>{t.close}</button>
            </div>
          </>
        )}
      </div>

      <div className="haa-figure" aria-hidden="true">
        <img className="haa-body" src={LAYER_BODY} alt="" />
        <img className="haa-face" src={LAYER_FACE} alt="" />
        <img className="haa-arm-still" src={LAYER_ARM_STILL} alt="" />
        <img className="haa-arm-wave" src={LAYER_ARM_WAVE} alt="" />
      </div>
    </div>
  );
}
