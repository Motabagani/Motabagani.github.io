// A Rafeeq-themed version of the portfolio's ExternalLinkGuard: a site-wide
// interstitial shown before the student leaves for a third-party site (the
// visa/government links). The portfolio's own guard never runs here because the
// app early-returns before mounting it, so Rafeeq carries its own — same
// behaviour, Rafeeq's look. Mounted once inside the .rafeeq shell so it inherits
// the theme tokens. Add data-no-guard to an anchor to opt out.

import { useEffect, useState } from "react";
import { Mark } from "../ui/Mark.jsx";
import { useRafeeq } from "../RafeeqContext.jsx";

function isExternalHttp(a) {
  if (!a || !a.getAttribute) return false;
  if (a.hasAttribute("data-no-guard")) return false;
  let url;
  try { url = new URL(a.getAttribute("href") || "", window.location.href); } catch { return false; }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false; // skip mailto:, tel:
  return url.host !== window.location.host;
}

export function ExternalLinkGuard() {
  const { t, theme } = useRafeeq();
  const [target, setTarget] = useState(null);

  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest("a");
      if (!isExternalHttp(a)) return;
      e.preventDefault();
      setTarget(a.href);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!target) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setTarget(null); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [target]);

  if (!target) return null;

  let host = target;
  try { host = new URL(target).host.replace(/^www\./, ""); } catch { /* keep raw */ }

  const proceed = () => {
    const url = target;
    setTarget(null);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="rq-xlg" role="dialog" aria-modal="true" aria-label={t("xlg.title")} onClick={() => setTarget(null)}>
      <div className="rq-xlg-card" onClick={(e) => e.stopPropagation()}>
        <div className="rq-xlg-brand"><Mark size={42} theme={theme} /></div>
        <h2>{t("xlg.title")}</h2>
        <p>{t("xlg.body")}</p>
        <span className="rq-xlg-dest">{t("xlg.dest")}: <b dir="ltr">{host}</b></span>
        <div className="rq-xlg-acts">
          <button type="button" className="rq-btn rq-ghost" onClick={() => setTarget(null)}>{t("xlg.cancel")}</button>
          <button type="button" className="rq-btn rq-primary" onClick={proceed}>{t("xlg.cont")}</button>
        </div>
      </div>
    </div>
  );
}
