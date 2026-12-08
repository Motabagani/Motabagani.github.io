// One row per scholarship the student has held: where, what, when, and how it
// ended. Used by the home of a former scholar and by the My scholarships page.

import { uniLogo } from "../lib/logos.js";
import { isoToDmy } from "../lib/dates.js";
import { num } from "../lib/num.js";
import { STAGE_STATUS } from "../lib/stages.js";

/* `action` puts a button inside one row's card, e.g. restoring the scholarship
   that ended during study. */
export function ScholarshipList({ items, lang, action }) {
  const ar = lang === "ar";
  const showDate = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? num(isoToDmy(d), lang) : d);
  const sep = ar ? "، " : ", ";
  return (
    <ul className="rp-history-list">
      {items.map((st, i) => {
        const logo = uniLogo(st.uni);
        const when = st.from && st.to ? `${showDate(st.from)}${ar ? " إلى " : " to "}${showDate(st.to)}`
          : st.from ? (ar ? `منذ ${showDate(st.from)}` : `since ${showDate(st.from)}`)
          : st.to ? (ar ? `حتى ${showDate(st.to)}` : `until ${showDate(st.to)}`) : "";
        const what = [st.degree && st.degree[lang], st.major && st.major[lang], when].filter(Boolean).join(sep);
        return (
          <li key={i}>
            {logo && <img className={"rq-chip-logo" + (logo.startsWith("/images/") ? "" : " rq-logo-fav")} src={logo} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
            <div className="tx">
              <b>{st.uni[lang]}</b>
              {what && <span>{what}</span>}
            </div>
            <span className={"st " + st.status}>{(STAGE_STATUS[st.status] || STAGE_STATUS.incomplete)[lang]}</span>
            {action && action.at === i && (
              <button type="button" className="rq-btn rq-ghost rp-history-act" onClick={action.onClick}>{action.label}</button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
