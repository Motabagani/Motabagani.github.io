import { useEffect, useRef, useState } from "react";
import { transferSteps } from "../lib/transferSteps.js";
import { flushSync } from "react-dom";
import { Icon, IC } from "../ui/Icon.jsx";
import { Pill } from "../ui/atoms.jsx";
import { num, count } from "../lib/num.js";
import { PHASES } from "../phases/registry.js";
import { SERVICES, gateOk } from "../data/catalog.js";
import { Dashboard } from "./Dashboard.jsx";
import { uniLogo, flagSrc, cityBg, cityFocus, CAMPUS_CREDITS } from "../lib/logos.js";
import { useGo } from "../ui/portal.jsx";
import { ScholarshipList } from "../components/ScholarshipList.jsx";
import { splitScholarships } from "../lib/stages.js";
import { useRafeeq } from "../RafeeqContext.jsx";

// The tile's whole square is coloured by status: current (light green),
// submitted/under-review (amber), rejected (red), approved (deep green),
// locked/not-started (neutral outline).
function stepState(st) {
  if (st === "approved") return "approved";
  if (st === "rejected") return "rejected";
  if (st === "submitted") return "submitted";
  if (st === "locked") return "locked";
  return "current";
}
/* Catalogue services that belong at a step of the journey — a letter while you
   gather documents, a ticket when it's time to travel. They hang off the step
   without being merged into it. */
/* True once the home has been shown with an open file during this page load.
   A file that closes while the student is here keeps the closing notice until
   the next load; a file that was already closed when the page loaded opens on
   the history view instead. */
const loadState = { sawOpenFile: false };

const servicesAt = (pid) => SERVICES.filter((s) => (s.stops || []).includes(pid));

export function Home({ t, lang, user, statuses, refs, phaseProgress, onOpenPhase, docCount, openFiles, allDone, openServices, openCount = 0 }) {
  const { svcLock, gates, scholarship, transferProgress, stages } = useRafeeq();
  /* An approved transfer that hasn't settled yet: both universities, side by side. */
  const xfer = transferProgress && transferProgress.pending ? transferProgress : null;
  const go = useGo();
  const ar = lang === "ar";

  // Which step is expanded ("risen up"); null = overview row.
  const [open, setOpen] = useState(null);

  // Toggle with a View Transition so the tiles physically morph between the
  // overview and the expanded layout (PlayStation-style swap). Each tile keeps a
  // stable view-transition-name so the browser animates it moving/scaling.
  const vtBusy = useRef(false);
  const toggle = (id) => {
    const run = () => flushSync(() => setOpen((o) => (o === id ? null : id)));
    if (typeof document !== "undefined" && document.startViewTransition) {
      if (vtBusy.current) return; // let the current swap finish first
      vtBusy.current = true;
      try {
        const vt = document.startViewTransition(run);
        if (vt.ready) vt.ready.catch(() => {});
        (vt.finished || Promise.resolve()).catch(() => {}).finally(() => { vtBusy.current = false; });
      } catch { vtBusy.current = false; run(); }
    } else run();
  };

  // Console-style arrow navigation — works immediately (no need to Tab in first).
  // The first arrow focuses the current step; then arrows move the selection
  // (mirrored in RTL), Enter/Space opens it via the native button.
  useEffect(() => {
    const nav = ["ArrowLeft", "ArrowRight", "Home", "End"];
    const onKey = (e) => {
      if (!nav.includes(e.key) || e.metaKey || e.ctrlKey || e.altKey) return;
      const ae = document.activeElement;
      if (ae && /^(input|textarea|select)$/i.test(ae.tagName)) return;
      const box = document.querySelector(".rq-steps, .rq-steps--open");
      if (!box) return;
      const tiles = [...box.querySelectorAll(".rq-step")];
      if (!tiles.length) return;
      const idx = tiles.indexOf(ae);
      e.preventDefault();
      if (idx < 0) { // nothing selected yet → land on the current step
        const cur = tiles.findIndex((x) => x.classList.contains("is-current"));
        tiles[cur < 0 ? 0 : cur].focus();
        return;
      }
      const rtl = lang === "ar";
      let n = idx;
      if (e.key === "Home") n = 0;
      else if (e.key === "End") n = tiles.length - 1;
      else {
        const d = e.key === "ArrowRight" ? (rtl ? -1 : 1) : (rtl ? 1 : -1);
        n = (idx + d + tiles.length) % tiles.length;
      }
      if (tiles[n]) tiles[n].focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lang]);

  const Tile = ({ ph, i, state, big }) => (
    <button
      type="button"
      className={`rq-step is-${state}${big ? " rq-step--big" : ""}`}
      style={{ viewTransitionName: `rqstep-${ph.id}` }}
      aria-label={t(ph.nameKey)}
      aria-expanded={open === ph.id}
      onClick={() => toggle(ph.id)}
    >
      <span className="rq-step-n">{num(i + 1, lang)}</span>
      {state === "approved" && <span className="rq-step-chk"><Icon d={IC.check} size={15} /></span>}
    </button>
  );

  // Optional stages (e.g. academic registration) sit out of the numbered
  // sequence — rendered as their own cards below the journey — so the main
  // path stays a clean, linear count.
  const mainPhases = PHASES.filter((p) => !p.optional);
  const optionalPhases = PHASES.filter((p) => p.optional);
  const expanded = open ? mainPhases.find((p) => p.id === open) : null;
  const expandedIdx = expanded ? mainPhases.indexOf(expanded) : -1;

  // The detail panel beside the risen tile: the step itself, then the services
  // that belong at this point in the journey.
  const Detail = ({ ph, state }) => {
    const submitted = state === "submitted" || state === "approved";
    const related = servicesAt(ph.id);
    return (
      <div className="rq-step-detail">
        <div className="rq-step-head">
          <h3>{t(ph.nameKey)}</h3>
          {ph.optional && <Pill tone="gray">{t("home.optional")}</Pill>}
        </div>
        <div className="rq-step-where">{t(ph.whereKey)}</div>
        {refs[ph.id] && (
          <div className="rq-ref"><span>{t("ref.no")}</span><b className="mono" dir="ltr">{refs[ph.id]}</b></div>
        )}
        {state === "current" && (
          <div className="rq-progress"><i style={{ width: (phaseProgress[ph.id] || 0) + "%" }} /></div>
        )}
        {state === "locked"
          ? <div className="rq-step-locked">{t("home.locked")}</div>
          : (
            <button
              type="button"
              className={"rq-btn " + (submitted ? "rq-ghost" : "rq-primary")}
              onClick={() => onOpenPhase(ph.id)}
            >
              {submitted ? t("home.track") : (phaseProgress[ph.id] > 0 ? t("home.continue") : t("home.start"))}
              <Icon d={IC.next} dir size={15} />
            </button>
          )}
        {related.length > 0 && (
          <div className="rq-step-svcs">
            <div className="k">{ar ? "خدمات مرتبطة بهذه الخطوة" : "Services that go with this step"}</div>
            <div className="rq-fsvcs">
              {related.map((s) => {
                const lock = svcLock(s);
                return (
                  <button type="button" key={s.id} className={"rq-fsvc" + (lock ? " locked" : "")}
                    disabled={!!lock} onClick={() => go("services/" + s.id)}>
                    <span className="si"><Icon d={lock ? IC.lock : IC[s.icon] || IC.doc} size={17} /></span>
                    <span className="st"><b>{s.name[lang]}</b><small>{lock || s.desc[lang]}</small></span>
                    {!lock && <Icon d={IC.next} dir size={14} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  /* A withdrawn nomination or cancelled decision closes the file: there is no
     journey left to show, only what happened and how to get help. */
  const closed = gates.closed;
  useEffect(() => { if (!closed) loadState.sawOpenFile = true; }, [closed]);
  const history = closed && !loadState.sawOpenFile;

  /* A former scholar's history: where they studied under this scholarship and
     how each place ended, then the way to a new programme. Graduating closes
     the last university as complete; an
     early end leaves it incomplete; a withdrawal or cancelled decision (both
     before study) shows as such. Universities left by a transfer keep the
     status the transfer gave them. Past decisions and applying are still to be
     decided, so those two are left empty for now. */
  const historyView = () => {
    const { past } = splitScholarships(stages, gates, scholarship);
    return (
      <div className="rp-history">
        <section>
          <h2 className="rp-label">{ar ? "قرارات الابتعاث السابقة" : "Past scholarship decisions"}</h2>
          <div className="rp-history-box" />
        </section>
        <section>
          <h2 className="rp-label">{ar ? "دراستك السابقة" : "Past studies"}</h2>
          <ScholarshipList items={past} lang={lang}
            action={gateOk("ended", gates) ? { at: 0, label: ar ? "إعادة لعضوية البعثة" : "Restore membership", onClick: () => go("services/reopen") } : null} />
        </section>
        {/* Applying afresh is for those whose scholarship is over for good
            (graduated, withdrawn, cancelled). One that ended during study is
            restored instead. */}
        {!gateOk("ended", gates) && (
          <section>
            <h2 className="rp-label">{ar ? "برامج ابتعاث جديدة" : "New scholarship programmes"}</h2>
            <button type="button" className="rq-btn rq-primary" disabled>{ar ? "التقديم على برنامج ابتعاث" : "Apply to a scholarship programme"}</button>
          </section>
        )}
      </div>
    );
  };

  return (
    <div className="rq-rise rq-home-root">
      <div className="rq-herobleed" style={{ "--city": `url(${cityBg(user.university, user.country)})`, "--cityPos": cityFocus(user.university) }}>
        <div className="rq-hello">
        <h1 className="rq-hello__h">{t("home.hello", { name: user.first[lang] })}</h1>
        <div className="rq-hello__chips">
          <span className="rq-chip-g">
            <img className="rq-chip-logo rq-sch-logo" src="/images/scholarship-white.png" alt=""
              onError={(e) => { e.currentTarget.style.display = "none"; }} />
            {user.program[lang]}
          </span>
          <div className="rq-chip-row">
            <span className="rq-chip-g">
              {uniLogo(user.university) && <img className={"rq-chip-logo" + (uniLogo(user.university).startsWith("/images/") ? "" : " rq-logo-fav")} src={uniLogo(user.university)} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
              {user.university[lang]}
            </span>
            {user.country && <span className="rq-chip-g">
              {flagSrc(user.country) && <img className="rq-chip-logo rq-flag" src={flagSrc(user.country)} alt=""
                onError={(e) => { e.currentTarget.style.display = "none"; }} />}
              {user.country[lang]}
            </span>}
          </div>
          <span className="rq-chip-g">{user.degree[lang]}</span>
        </div>
        {xfer && (
          <section className="rq-xfer" aria-label={ar ? "انتقال جامعي قيد الإكمال" : "Transfer in progress"}>
            <div className="rq-xfer-h">
              <Icon d={IC.swap} size={16} />
              <b>{ar ? "انتقال جامعي معتمد" : "Approved transfer"}</b>
              <span>{ar ? `أُنجز ${num(xfer.done, lang)} من ${count(xfer.total, "step", lang, { obl: true })}` : `${xfer.done} of ${count(xfer.total, "step", lang)} done`}</span>
            </div>
            <div className="rq-xfer-pair">
              {[[xfer.from, ar ? "الحالية" : "Current"], [xfer.to, ar ? "القادمة" : "Upcoming"]].map(([st, tag], i) => (
                <div key={i} className={"rq-xfer-uni" + (i ? " next" : " now")} style={{ "--pic": `url(${cityBg(st.uni, user.country)})`, "--picPos": cityFocus(st.uni) }}>
                  <span className="tag">{tag}</span>
                  <span className="nm">
                    {uniLogo(st.uni) && <img className={"rq-chip-logo" + (uniLogo(st.uni).startsWith("/images/") ? "" : " rq-logo-fav")} src={uniLogo(st.uni)} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
                    {st.uni[lang]}
                  </span>
                </div>
              ))}
              <span className="rq-xfer-arrow" aria-hidden="true"><Icon d={IC.next} dir size={18} /></span>
            </div>
            <ul className="rq-xfer-steps">
              {transferSteps(xfer, lang).map((st) => (
                <li key={st.k} className={st.ok ? "ok" : st.opt ? "opt" : ""}>
                  <Icon d={st.ok ? IC.check : st.opt ? IC.plus : IC.clock} size={14} />
                  <span>{st.text}{st.opt && !st.ok && <em className="rq-opt-tag">{ar ? "اختياري" : "Optional"}</em>}</span>
                  {!st.ok && !st.locked && <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => go(st.path)}>{st.btn}</button>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      </div>

      {history ? historyView() : closed ? (
        <div className="rp-closed">
          <span className="ic"><Icon d={IC.flag} size={22} /></span>
          <h2>{scholarship.status === "withdrawn"
            ? (ar ? "سُحب ترشيحك وأُغلق ملفك" : "Your nomination was withdrawn and your file is closed")
            : (ar ? "أُلغي قرار ابتعاثك وأُغلق ملفك" : "Your scholarship decision was cancelled and your file is closed")}</h2>
          <p>{ar
            ? "أُلغيت رحلة الالتحاق وكل ما صدر بناءً عليها من خطابات وضمانات وتذاكر. طلباتك السابقة ما زالت محفوظة للاطلاع. للابتعاث من جديد يلزم تقديم طلب جديد."
            : "The journey and everything issued under it (letters, guarantees, tickets) have been cancelled. Your past requests are kept for reference. To take up a scholarship again you would need to apply afresh."}</p>
          <div className="row">
            <button type="button" className="rq-btn rq-primary" onClick={() => go("messages")}><Icon d={IC.chat} size={15} />{ar ? "تحدّث مع مشرفك" : "Talk to your advisor"}</button>
            <button type="button" className="rq-btn rq-ghost" onClick={() => go("requests")}>{ar ? "طلباتي السابقة" : "My past requests"}</button>
          </div>
        </div>
      ) : (<>
      {!gates.ended && <div className="rq-hello__subs">
        {allDone ? (
          <p className="s2">{t("dash.welcome")}</p>
        ) : (
          <>
            <p className="s1">{t("home.hello.s1")}</p>
            <p className="s2">{t("home.hello.s2")}</p>
          </>
        )}
      </div>}

      {/* After onboarding the dashboard has its own documents widget. */}
      {!!docCount && !allDone && (
        <div className="rq-card rq-phase rq-rise" style={{ marginBlockStart: 16, borderColor: "var(--accent)", display: "flex", gap: 16, alignItems: "center", padding: "18px 20px" }}>
          <div className="pnum" style={{ background: "var(--accent-soft)", color: "var(--accent)", width: 52, height: 52, borderRadius: 16, display: "grid", placeItems: "center" }}><Icon d={IC.seal} size={23} /></div>
          <div className="pb" style={{ flex: 1 }}>
            <h3>{t("files.title")}</h3>
            <div className="pw">{lang === "ar" ? `صدرت لك ${count(docCount, "document", lang)}` : `${count(docCount, "document", lang)} issued to you`}</div>
          </div>
          <button type="button" className="rq-btn rq-ghost" onClick={openFiles}>{t("files.open")}</button>
        </div>
      )}

      {/* Once orientation is complete, the journey gives way to the dashboard. */}
      {gates.ended && historyView()}
      {allDone ? <Dashboard /> : (<>
      {/* An ended scholarship has no journey left to walk. */}
      {gates.ended ? null : expanded ? (
        <div className="rq-steps rq-steps--open" style={{ marginBlockStart: 30 }}>
          <div className="rq-step-expanded rq-rise" key={expanded.id}>
            <Tile ph={expanded} i={expandedIdx} state={stepState(statuses[expanded.id])} big />
            <Detail ph={expanded} state={stepState(statuses[expanded.id])} />
          </div>
          <div className="rq-steps-row">
            {mainPhases.map((ph, i) => (ph.id === expanded.id ? null : (
              <Tile key={ph.id} ph={ph} i={i} state={stepState(statuses[ph.id])} />
            )))}
          </div>
        </div>
      ) : (
        <div className="rq-steps" style={{ marginBlockStart: 30, "--step-cols": mainPhases.length }}>
          {mainPhases.map((ph, i) => {
            const state = stepState(statuses[ph.id]);
            return (
              <div className="rq-step-cell" key={ph.id}>
                <Tile ph={ph} i={i} state={state} />
                <span className="rq-step-label">{t(ph.nameKey)}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* The requests menu sits beside the guided journey — not inside it. */}
      <button type="button" className="rp-beside" onClick={openServices}>
        <span className="ic"><Icon d={IC.seal} size={20} /></span>
        <span className="tx">
          <span className="t">{ar ? "الخدمات" : "Services"}</span>
          <span className="d">{ar ? `${num(openCount, lang)} متاحة لك الآن` : `${openCount} open to you now`}</span>
        </span>
        <Icon d={IC.next} dir size={16} />
      </button>

      {/* Optional stages — out of the numbered sequence, offered below it. */}
      {!gates.ended && optionalPhases.map((ph) => {
        const st = stepState(statuses[ph.id]);
        const locked = st === "locked";
        const approved = st === "approved";
        return (
          <button type="button" key={ph.id} className={"rq-opt-card" + (locked ? " locked" : "")}
            disabled={locked} onClick={() => onOpenPhase(ph.id)}>
            <span className="oc-ic"><Icon d={ph.icon} size={20} /></span>
            <span className="oc-tx">
              <span className="oc-hd">
                {t(ph.nameKey)}
                <Pill tone={approved ? "green" : "gray"}>{approved ? t("phase.status.approved") : t("home.optional")}</Pill>
              </span>
              <span className="oc-dt">{t(ph.whereKey)}</span>
            </span>
            <Icon d={locked ? IC.lock : IC.next} dir={!locked} size={16} />
          </button>
        );
      })}
      </>)}
      </>)}

      <p className="rq-disc" style={{ marginBlockStart: 30 }}>{t("brand.disclaimer")}</p>
      {/* The campus photo's credit, as fine print rather than on the picture. */}
      {CAMPUS_CREDITS[user.university.en] && (
        <p className="rq-disc rq-photo-credit">{lang === "ar" ? "صورة الحرم الجامعي: " : "Campus photo: "}<bdi dir="ltr">{CAMPUS_CREDITS[user.university.en]}</bdi></p>
      )}
    </div>
  );
}
