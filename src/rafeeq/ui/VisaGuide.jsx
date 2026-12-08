import { Icon, IC } from "./Icon.jsx";
import { guideFor, VISA_COMMON } from "../data/visaGuides.js";

/* How to get the student visa for the country this student is going to.
   Folded by default so it never crowds the form; opens on the steps in order,
   then what to bring, family, what to do on arrival, and the official links. */
export function VisaGuide({ user, lang, open = false }) {
  const ar = lang === "ar";
  const g = guideFor(user && user.country);
  if (!g) return null;
  const L = (x) => (x ? x[lang] || x.en : "");
  const country = user.country[lang] || user.country.en;
  return (
    <details className="rq-visahelp rq-vg" open={open}>
      <summary>
        <Icon d={IC.doc} size={15} />
        <span>{ar ? `كيف تحصل على ${L(g.visa)} في ${country}` : `How to get your ${L(g.visa)} for ${country}`}</span>
      </summary>
      <p className="rq-vh-sub"><b>{ar ? "أين تقدّم: " : "Where you apply: "}</b>{L(g.where)}</p>

      <h4 className="rq-vg-h">{ar ? "الخطوات بالترتيب" : "Steps, in order"}</h4>
      <ol className="rq-vh-list">
        {g.steps.map((s, i) => <li key={i}>{L(s)}</li>)}
      </ol>

      <h4 className="rq-vg-h">{ar ? "ما تحضره" : "What to bring"}</h4>
      <ul className="rq-vh-list rq-vg-ul">
        {VISA_COMMON.map((s, i) => <li key={"c" + i}>{L(s)}</li>)}
        {g.bring.map((s, i) => <li key={i}>{L(s)}</li>)}
      </ul>

      <h4 className="rq-vg-h">{ar ? "المرافقون" : "Family"}</h4>
      <p className="rq-vg-p">{L(g.family)}</p>

      <h4 className="rq-vg-h">{ar ? "بعد وصولك" : "Once you arrive"}</h4>
      <ul className="rq-vh-list rq-vg-ul">
        {g.arrive.map((s, i) => <li key={i}>{L(s)}</li>)}
      </ul>

      <div className="rq-visa-links">
        {g.links.map((l) => (
          <a key={l.url} className="rq-btn rq-ghost" href={l.url} target="_blank" rel="noopener noreferrer">
            <Icon d={IC.globe} size={15} />{L(l.label)}
          </a>
        ))}
      </div>
      <p className="rq-vh-foot">{ar
        ? "تتغيّر الأنظمة والرسوم؛ راجع الصفحة الرسمية قبل التقديم. بعد صدور التأشيرة أدخل بياناتها في خطوة التأشيرة."
        : "Rules and fees change; check the official page before you apply. Once the visa is issued, enter its details in the visa step."}</p>
    </details>
  );
}
