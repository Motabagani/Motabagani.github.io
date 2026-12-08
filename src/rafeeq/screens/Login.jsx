import { useMemo, useState } from "react";
import { Icon, IC } from "../ui/Icon.jsx";
import { Mark } from "../ui/Mark.jsx";
import { Combo } from "../ui/Combo.jsx";
import { optUnis } from "../ui/FormFields.jsx";
import { newApplicant } from "../data/user.js";

/* The door. A new experience needs only a name (in Arabic and English) and a university; the rest of
   the file (ID, award, record, passport) is drawn for you. "I'm feeling lucky"
   draws the university too, and a name pair as well unless both names are filled. */
export function Login({ t, lang, setLang, theme, toggleTheme, onStart }) {
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [uni, setUni] = useState("");
  const [err, setErr] = useState({});
  const unis = useMemo(() => optUnis(lang), [lang]);

  const start = () => {
    const e = {
      ar: !/[\u0600-\u06FF]/.test(nameAr),
      en: !/[A-Za-z]/.test(nameEn),
      uni: !uni,
    };
    setErr(e);
    if (e.ar || e.en || e.uni) return;
    onStart(newApplicant({ nameAr, nameEn, university: uni }));
  };
  const lucky = () => onStart(newApplicant({ nameAr, nameEn }));
  const named = nameAr.trim() && nameEn.trim();

  return (
    <div className="rq-auth">
      <div className="langsw">
        <button type="button" className="rq-btn rq-ghost" style={{ padding: "8px 14px" }} onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
          <Icon d={IC.globe} size={16} />{lang === "ar" ? "English" : "العربية"}
        </button>
        <button type="button" className="rq-btn rq-ghost" style={{ padding: "8px 12px" }} aria-label={t("chrome.theme")} onClick={toggleTheme}>
          <Icon d={theme !== "light" ? IC.sun : IC.moon} size={16} />
        </button>
      </div>
      <div className="rq-card rq-auth-card rq-rise">
        <div className="rq-auth-brand">
          <Mark size={52} theme={theme} />
          <h1>{t("brand.name")}</h1>
          <div className="tg">{t("brand.tag")}</div>
        </div>
        <h2 className="rq-door-h">{t("login.title")}</h2>
        <p className="rq-door-sub">{t("login.sub")}</p>

        <label className="rq-f">{t("login.name.ar")}
          <input className={err.ar ? "err" : ""} value={nameAr} autoComplete="off" spellCheck={false}
            dir="rtl" lang="ar" placeholder={t("login.name.ar.ph")}
            onChange={(e) => { setNameAr(e.target.value); setErr((x) => ({ ...x, ar: false })); }}
            onKeyDown={(e) => e.key === "Enter" && start()} />
          {err.ar && <span className="rq-fe">{t("login.err.ar")}</span>}
        </label>
        <label className="rq-f">{t("login.name.en")}
          <input className={err.en ? "err" : ""} value={nameEn} autoComplete="off" spellCheck={false}
            dir="ltr" lang="en" placeholder={t("login.name.en.ph")}
            onChange={(e) => { setNameEn(e.target.value); setErr((x) => ({ ...x, en: false })); }}
            onKeyDown={(e) => e.key === "Enter" && start()} />
          {err.en && <span className="rq-fe">{t("login.err.en")}</span>}
        </label>

        <div className="rq-f">
          <span>{t("login.uni")}</span>
          <Combo options={unis} value={uni} invalid={!!err.uni}
            onPick={(v) => { setUni(v); setErr((x) => ({ ...x, uni: false })); }}
            placeholder={t("login.uni.ph")} emptyText={t("login.uni.none")} />
          {err.uni && <span className="rq-fe">{t("login.err.uni")}</span>}
        </div>

        <button type="button" className="rq-btn rq-primary" style={{ width: "100%" }} onClick={start}>
          {t("login.btn")}<Icon d={IC.next} dir />
        </button>
        <div className="rq-divider">{t("login.or")}</div>
        <button type="button" className="rq-btn rq-ghost" style={{ width: "100%" }} onClick={lucky}>
          <Icon d={IC.swap} size={16} />{t("login.lucky")}
        </button>
        <p className="rq-door-note">{t(named ? "login.lucky.note" : "login.lucky.note.anon")}</p>
        <p className="rq-disc">{t("brand.disclaimer")}</p>
      </div>
    </div>
  );
}
