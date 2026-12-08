// Small shared pieces for the portal pages (services, requests, inbox,
// timeline, statement) so each page stays about its own content.

import { goTo, goBack, backLabel } from "../lib/nav.js";
import { Icon, IC } from "./Icon.jsx";
import { Pill } from "./atoms.jsx";
import { num } from "../lib/num.js";
import { uniTz, clockAt, tzAbbr, SAUDI_TZ } from "../lib/clock.js";
import { useRafeeq } from "../RafeeqContext.jsx";

/* Page copy that lives next to the page it belongs to: tx("عربي", "English"). */
export const useTx = () => { const { lang } = useRafeeq(); return (ar, en) => (lang === "ar" ? ar : en); };
export const useGo = () => { const { lang } = useRafeeq(); return (p, opts) => goTo(lang, p, opts); };

/* Back goes to wherever you came from. `to` is only the fallback for when
   there is no trail (a deep link or a refresh). */
export function Back({ to = "" }) {
  const { t, lang } = useRafeeq();
  return (
    <button type="button" className="rq-btn rq-ghost rp-back" onClick={() => goBack(lang, to)}>
      <Icon d={IC.back} dir size={15} />{backLabel(lang, t, to)}
    </button>
  );
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="rp-head">
      <div className="tx">
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="rp-head-act">{children}</div>}
    </div>
  );
}

/* The approval stages a request moves through. `steps` come from
   requestView(): [{ k, label, state: done | cur | todo | off }]. */
export function Life({ steps, lang, compact }) {
  return (
    <ol className={"rp-life" + (compact ? " compact" : "")}>
      {steps.map((s, i) => (
        <li key={s.k + i} className={"rp-life-s is-" + s.state} aria-current={s.state === "cur" ? "step" : undefined}>
          <span className="dot">{s.state === "done" ? <Icon d={IC.check} size={13} /> : num(i + 1, lang)}</span>
          <span className="lb">{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

const TONE = { approved: "green", closed: "green", review: "amber", cancelled: "gray", draft: "gray", rejected: "red" };
export function StatusPill({ status }) {
  const tx = useTx();
  const label = {
    approved: tx("معتمد", "Approved"), closed: tx("مغلق، تم الرد", "Closed, answered"),
    review: tx("قيد الإجراء", "In progress"), cancelled: tx("مسحوب", "Withdrawn"), draft: tx("مسودة", "Draft"),
    rejected: tx("مرفوض", "Rejected"),
  }[status] || status;
  return <Pill tone={TONE[status] || "gray"}>{label}</Pill>;
}

export function Empty({ icon = "inbox", title, body, children }) {
  return (
    <div className="rp-empty">
      <span className="ic"><Icon d={IC[icon]} size={22} /></span>
      <div className="tt">{title}</div>
      {body && <p>{body}</p>}
      {children}
    </div>
  );
}

/* A moment in both clocks: the university's local time and Saudi time. */
export function DualTime({ at, date = true, className = "" }) {
  const { lang, user } = useRafeeq();
  if (!at) return null;
  const ar = lang === "ar";
  const tz = uniTz(user && user.university, user && user.country);
  const abbr = tzAbbr(at, tz);
  return (
    <span className={"rq-dualtime " + className}>
      <span>{clockAt(at, tz, lang, date)} <em>{ar ? "بتوقيت الجامعة" : "university time"}{abbr ? ` (${abbr})` : ""}</em></span>
      <span>{clockAt(at, SAUDI_TZ, lang, date)} <em>{ar ? "بتوقيت السعودية" : "Saudi time"}</em></span>
    </span>
  );
}

/* "3 minutes ago" for request history; falls back to the date after a day. */
export function ago(ms, lang) {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  const ar = lang === "ar";
  if (s < 60) return ar ? "الآن" : "just now";
  const m = Math.round(s / 60);
  if (m < 60) return ar ? `قبل ${num(m, lang)} د` : `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return ar ? `قبل ${num(h, lang)} س` : `${h} h ago`;
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return num(`${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`, lang);
}
