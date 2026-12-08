// The Safeer-matched onboarding stages that live between the student's file and
// their flight: the official letters (تعريف), the admission financial guarantee,
// and the formal scholarship decision (قرار الابتعاث). Each is a short, honest
// review step — the heavy data was already gathered in the file phase, so here
// the student chooses, understands why it matters, and submits.

import { Icon, IC } from "../ui/Icon.jsx";
import { Pill } from "../ui/atoms.jsx";
import { VisaGuide } from "../ui/VisaGuide.jsx";

/* ---- Letters (تعريف) ------------------------------------------------------
   The five letter types Safeer issues to a nominated student. The two visa
   letters are selected by default because the student will need them at the
   embassy; the rest are opt-in. Guidance on actually starting the visa lives
   here, since these letters are its inputs. */
export const LETTER_STEPS = [
  {
    titleKey: "ltr.s1.title", subKey: "ltr.s1.sub",
    validate: (d) => {
      const L = d.letters || { embassy: true, police: true };
      return (L.embassy || L.police) ? [] : ["need"];
    },
    errToast: "ltr.err",
    render: ({ t, lang, user, data, setData }) => {
      const L = data.letters || { embassy: true, police: true };
      const toggle = (k) => setData({ ...data, letters: { ...L, [k]: !L[k] } });
      const items = [
        { k: "embassy", tag: "ltr.tag.visa" },
        { k: "police", tag: "ltr.tag.visa" },
        { k: "hospital", tag: "ltr.tag.opt" },
        { k: "fingerprint", tag: "ltr.tag.opt" },
        { k: "companion", tag: "ltr.tag.comp" },
      ];
      return (
        <>
          <p className="rq-stub-note">{t("ltr.intro")}</p>
          <div className="rq-list">
            {items.map((it) => {
              const on = !!L[it.k];
              return (
                <label className={"rq-pick" + (on ? " on" : "")} key={it.k}>
                  <input type="checkbox" checked={on} onChange={() => toggle(it.k)} />
                  <span className="rq-pick-box"><Icon d={IC.check} size={13} /></span>
                  <span className="ib2">
                    <span className="t">{t("ltr." + it.k)}</span>
                    <span className="d">{t(it.tag)}</span>
                  </span>
                </label>
              );
            })}
          </div>
          <VisaGuide user={user} lang={lang} />
        </>
      );
    },
  },
];

/* ---- Financial guarantee (الضمان المالي بغرض القبول) ---------------------- */
export const GUARANTEE_STEPS = [
  {
    titleKey: "fin.s1.title", subKey: "fin.s1.sub",
    validate: (d) => (d.ack ? [] : ["ack"]),
    errToast: "fin.err",
    render: ({ t, lang, user, data, setData }) => (
      <>
        <div className="rq-rec">
          <div><div className="k">{t("fin.type")}</div><div className="v">{t("fin.type.v")}</div></div>
          <div><div className="k">{t("fin.jiha")}</div><div className="v">{user.university[lang]}</div></div>
          <div><div className="k">{t("fin.degree")}</div><div className="v">{user.degree[lang]}</div></div>
        </div>
        <div className="rq-why">
          <div className="rq-why-h"><Icon d={IC.seal} size={16} />{t("fin.why.h")}</div>
          <p>{t("fin.why")}</p>
        </div>
        <label className={"rq-agree" + (data.ack ? " on" : "")}>
          <input type="checkbox" checked={!!data.ack} onChange={(e) => setData({ ...data, ack: e.target.checked })} />
          {t("fin.ack")}
        </label>
      </>
    ),
  },
];

/* ---- Scholarship decision (قرار الابتعاث) --------------------------------- */
export const DECISION_STEPS = [
  {
    titleKey: "dec.s1.title", subKey: "dec.s1.sub",
    validate: (d) => (d.confirm ? [] : ["confirm"]),
    errToast: "dec.err",
    render: ({ t, lang, user, data, setData, ctx }) => {
      const deps = ctx.dependents || [];
      return (
        <>
          <div className="rq-rec">
            <div><div className="k">{t("dec.program")}</div><div className="v">{user.program[lang]}</div></div>
            <div><div className="k">{t("dec.uni")}</div><div className="v">{user.university[lang]}</div></div>
            {user.country && <div><div className="k">{t("dec.country")}</div><div className="v">{user.country[lang]}</div></div>}
            <div><div className="k">{t("dec.degree")}</div><div className="v">{user.degree[lang]}</div></div>
            <div><div className="k">{t("dec.term")}</div><div className="v">{user.startTerm[lang]}</div></div>
          </div>

          <div className="rq-field" style={{ marginBlockStart: 14 }}><label>{t("dec.companions")}</label></div>
          {deps.length ? (
            <div className="rq-list">
              {deps.map((dp) => (
                <div className="rq-item" key={dp.id}>
                  <Icon d={IC.user} size={17} />
                  <div className="ib2"><div className="t">{dp.name}</div>
                    <div className="d">{t("dec.rel." + (dp.relation || "spouse"))}</div></div>
                  <Pill tone="green">{t("dec.included")}</Pill>
                </div>
              ))}
            </div>
          ) : <p className="rq-stub-note">{t("dec.nocompanions")}</p>}

          <label className={"rq-agree" + (data.confirm ? " on" : "")} style={{ marginBlockStart: 14 }}>
            <input type="checkbox" checked={!!data.confirm} onChange={(e) => setData({ ...data, confirm: e.target.checked })} />
            {t("dec.confirm")}
          </label>
        </>
      );
    },
  },
];
