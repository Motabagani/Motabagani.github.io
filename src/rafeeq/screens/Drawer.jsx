import { Icon, IC } from "../ui/Icon.jsx";
import { HoldButton } from "../ui/HoldButton.jsx";
import { Mark } from "../ui/Mark.jsx";
import { useEffect } from "react";
import { num } from "../lib/num.js";

/* The whole portal in one menu. Safeer's sidebar lists 37 services under
   department names; here the menu is the six places a student actually goes,
   and the services live one tap away in a searchable catalogue. */
export function Drawer({ t, lang, setLang, theme, themePick, setTheme, onClose, go, unread, openReqs, draftCount, docCount, newReplies, onReset, onSkip }) {
  const ar = lang === "ar";
  /* Escape closes the menu, as the scrim does. */
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const Item = ({ to, icon, label, badge, tone }) => (
    <button type="button" className="rq-ditem" onClick={() => { go(to); onClose(); }}>
      <Icon d={IC[icon]} />{label}
      {badge > 0 && <span className={"rp-badge" + (tone ? " " + tone : "")}>{num(badge, lang)}</span>}
    </button>
  );
  return (
    <>
      <div className="rq-scrim" onClick={onClose} />
      <nav className="rq-drawer" aria-label={t("chrome.menu")}>
        <div className="dh"><Mark size={30} theme={theme} /><b style={{ fontSize: 18 }}>{t("brand.name")}</b>
          <button type="button" className="rq-dclose" onClick={onClose} aria-label={t("chrome.close")}><Icon d={IC.x} size={18} /></button></div>

        <Item to="" icon="home2" label={t("chrome.home")} />
        <Item to="inbox" icon="inbox" label={ar ? "صندوق الوارد" : "Inbox"} badge={unread} tone="hot" />
        <Item to="requests" icon="clock" label={t("req.title")} badge={openReqs} />
        {draftCount > 0 && <Item to="drafts" icon="edit" label={ar ? "المسودات" : "Drafts"} badge={draftCount} />}
        <Item to="services" icon="seal" label={t("svc.title")} />
        <Item to="messages" icon="chat" label={ar ? "المحادثات" : "Conversations"} badge={newReplies} tone="hot" />

        <div className="rq-dlabel">{ar ? "بعثتي" : "My scholarship"}</div>
        <Item to="scholarships" icon="cap" label={ar ? "بعثاتي" : "My scholarships"} />
        <Item to="timeline" icon="route" label={ar ? "الخط الزمني" : "Timeline"} />
        <Item to="statement" icon="wallet" label={ar ? "كشف الحساب" : "Account statement"} />
        <Item to="files" icon="doc" label={t("files.title")} badge={docCount} />
        <Item to="profile" icon="user" label={t("profile.title")} />

        <div className="rq-dlabel">{t("chrome.language")}</div>
        <div className="rq-seg">
          <button type="button" className={lang === "ar" ? "on" : ""} onClick={() => setLang("ar")}>العربية</button>
          <button type="button" className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>English</button>
        </div>
        <div className="rq-dlabel">{t("chrome.theme")}</div>
        <div className="rq-seg rq-seg-4">
          {["auto", "light", "dark", "black"].map((k) => (
            <button type="button" key={k} className={themePick === k ? "on" : ""} onClick={() => setTheme(k)}>{t("chrome.theme." + k)}</button>
          ))}
        </div>
        <div style={{ marginBlockStart: "auto", paddingBlockStart: 14, borderBlockStart: "1px solid var(--line-soft)" }}>
          <HoldButton icon="reset" label={ar ? "اضغط مطوّلًا لإعادة ضبط العرض" : "Hold to reset demo"} onConfirm={onReset} className="rq-hold--wide" />
          {/* Straight to the portal: every onboarding step marked done. Shown until onboarding is finished. */}
          {onSkip && <button type="button" className="rq-ditem" onClick={onSkip}><Icon d={IC.next} dir />{ar ? "تجاوز التهيئة" : "Skip onboarding"}</button>}
        </div>
      </nav>
    </>
  );
}
