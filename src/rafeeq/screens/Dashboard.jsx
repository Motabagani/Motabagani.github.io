// The home once the student has commenced study. A set of widgets, each
// answering one thing they open the portal for: is anything waiting on me,
// when am I paid, how is my study going, where are my requests. The student
// chooses which widgets show and in what order, and which services are pinned;
// the layout is kept with their file.

import { Select } from "../ui/Combo.jsx";
import { useState } from "react";
import { Icon, IC } from "../ui/Icon.jsx";
import { StatusPill, useTx, useGo } from "../ui/portal.jsx";
import { svcById, SERVICES } from "../data/catalog.js";
import { PHASE_PAGE } from "../lib/paths.js";
import { money } from "../lib/money.js";
import { isoToDmy } from "../lib/dates.js";
import { hijriLabel } from "../lib/hijri.js";
import { num } from "../lib/num.js";
import { TOPICS } from "../lib/portal.js";
import { useRafeeq } from "../RafeeqContext.jsx";
import { useDragSort } from "../ui/useDragSort.js";

const DEFAULT_QUICK = ["reports", "ticket", "definition", "compensation", "inquiry"];
const END_WHY = {
  grad: ["تخرّجت، مبارك!", "You graduated, congratulations!"],
  early: ["إنهاء مبكر", "Left early"], gap: ["سنة انقطاع", "Gap year"], dismissed: ["فُصلت من البعثة", "Dismissed from the scholarship"], health: ["ظروف صحية", "Health"], family: ["ظروف أسرية", "Family circumstances"],
  job: ["الحصول على وظيفة", "Took up a job"], other: ["", ""],
};

/* Every widget the home can show. `wide` ones take the full row. */
const B = (ar, en) => ({ ar, en });
export const WIDGETS = [
  { id: "needs",    wide: true,  icon: "bell",   name: B("يحتاج منك", "Needs you") },
  { id: "pay",      wide: false, icon: "wallet", name: B("الدفعة القادمة", "Next payment") },
  { id: "study",    wide: false, icon: "cap",    name: B("دراستي", "My study") },
  { id: "quick",    wide: true,  icon: "star",   name: B("خدماتك", "Your services") },
  { id: "requests", wide: true,  icon: "inbox",  name: B("طلباتي", "My requests") },
  { id: "messages", wide: false, icon: "chat",   name: B("المحادثات", "Conversations") },
  { id: "files",    wide: false, icon: "doc",    name: B("مستنداتي", "My documents") },
  { id: "timeline", wide: true,  icon: "route",  name: B("الخط الزمني", "Timeline") },
  { id: "links",    wide: true,  icon: "next",   name: B("اختصارات", "Shortcuts") },
];
const DEFAULT_LAYOUT = { order: WIDGETS.map((w) => w.id), hidden: ["timeline"] };
/* A saved layout, with any widget added since it was saved placed at the end. */
const normalise = (l) => {
  const base = l && Array.isArray(l.order) ? l : DEFAULT_LAYOUT;
  const known = base.order.filter((id) => WIDGETS.some((w) => w.id === id));
  return { order: [...known, ...WIDGETS.map((w) => w.id).filter((id) => !known.includes(id))], hidden: base.hidden || [] };
};

export function Dashboard() {
  const {
    lang, user, requests, inbox, unread, statement, favs, svcLock, markRead, gates, scholarship,
    stages, semesters, currentPlan, threads, docs, userDocuments, timeline,
    homeLayout, setHomeLayout, setFavs,
  } = useRafeeq();
  const tx = useTx();
  const go = useGo();
  const ar = lang === "ar";
  const L = (o) => (o ? o[lang] || o.en : "");
  const [editing, setEditing] = useState(false);
  const layout = normalise(homeLayout);

  const needs = inbox.filter((x) => (x.pin || 0) >= 2 || (x.unread && x.kind === "update")).slice(0, 3);
  const open = requests.filter((r) => r.status === "review");
  const recent = (open.length ? open : requests).slice(0, 6);
  const quickIds = favs.length ? favs : DEFAULT_QUICK;
  const quick = quickIds.map(svcById).filter((s) => s && !svcLock(s)).slice(0, 8);
  const next = statement.next;
  const cur = user.currency || "USD";

  const openReq = (r) => {
    if (r.kind === "svc") go("requests/" + r.id);
    else if (r.kind === "ticket") go("travel");
    else go(PHASE_PAGE[r.target] || "requests");
  };

  /* ---- the widgets -------------------------------------------------------- */
  const stage = (stages || []).find((s) => s.status === "current");
  const lastSem = (semesters || []).slice(-1)[0];
  const doneHours = (semesters || []).reduce((n, s) => n + (Number(s.hdone) || 0), 0);
  const openThreads = (threads || []).filter((x) => x.status === "open");
  const lastThread = [...(threads || [])].sort((a, b) => (b.touched || 0) - (a.touched || 0))[0];
  const tl = timeline || [];
  const tlShow = [...tl.filter((e) => e.state === "done").slice(-3), ...tl.filter((e) => e.state !== "done").slice(0, 1)];

  const render = {
    needs: () => (
      <section className="rq-card rp-needs">
        <div className="hd">
          <h2>{tx("يحتاج منك", "Needs you")}</h2>
          <button type="button" className="lnk" onClick={() => go("inbox")}>
            {tx("صندوق الوارد", "Inbox")}{unread > 0 && <span className="rp-badge hot">{num(unread, lang)}</span>}
          </button>
        </div>
        {needs.length ? (
          <ul>
            {needs.map((x) => (
              <li key={x.id}>
                <span className={"ic" + (x.urgent ? " urgent" : "")}><Icon d={IC[x.icon] || IC.bell} size={16} /></span>
                <div className="tx"><div className="t">{x.title}</div></div>
                {x.path && <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => { markRead(x.id); go(x.path); }}>{x.cta}</button>}
              </li>
            ))}
          </ul>
        ) : (
          <div className="calm"><Icon d={IC.check} size={18} /><span>{tx("لا شيء ينتظرك", "Nothing waiting on you")}</span></div>
        )}
      </section>
    ),
    pay: () => (next ? (
      <section className="rq-card rp-pay">
        <div className="k">{tx("الدفعة القادمة", "Next payment")}</div>
        <div className="amt mono" dir="ltr">{money(next.sar, "SAR")}</div>
        <div className="fx mono" dir="ltr">≈ {money(next.fx, cur)}</div>
        <div className="when"><Icon d={IC.cal} size={14} />
          <span dir="ltr">{num(isoToDmy(next.date), lang)}</span><span className="hj">{hijriLabel(next.date, lang)}</span>
        </div>
        <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => go("statement")}>{tx("كشف الحساب", "Account statement")}</button>
      </section>
    ) : (
      <section className="rq-card rp-pay off">
        <div className="k">{tx("الدفعة القادمة", "Next payment")}</div>
        <div className="amt sm">{tx("لا دفعة مجدولة", "None scheduled")}</div>
        <div className="fx">{statement.why}</div>
        <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => go("statement")}>{tx("كشف الحساب", "Account statement")}</button>
      </section>
    )),
    study: () => (
      <section className="rq-card rp-wg">
        <div className="k">{tx("دراستي", "My study")}</div>
        <div className="big">{stage ? L(stage.uni) : L(user.university)}</div>
        <div className="sub">{[stage && L(stage.degree), stage && L(stage.major)].filter(Boolean).join(ar ? "، " : ", ")}</div>
        <dl className="rp-wg-facts">
          {lastSem && <div><dt>{tx("آخر فصل", "Latest term")}</dt><dd>{lastSem.term}</dd></div>}
          <div><dt>{tx("المعدل التراكمي", "Cumulative GPA")}</dt><dd className="mono">{scholarship.cgpa ? num(String(scholarship.cgpa), lang) + (scholarship.cgpaScale ? (ar ? " من " : " / ") + num(String(scholarship.cgpaScale), lang) : "") : "—"}</dd></div>
          {currentPlan && currentPlan.hours && <div><dt>{tx("الساعات", "Hours")}</dt><dd className="mono">{num(String(doneHours), lang)} / {num(String(currentPlan.hours), lang)}</dd></div>}
        </dl>
        <div className="acts">
          <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => go("services/studyplan")}>{tx("الخطة الدراسية", "Study plan")}</button>
          <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => go("services/reports")}>{tx("تقرير دراسي", "Academic report")}</button>
        </div>
      </section>
    ),
    quick: () => (
      <section className="rp-wg-plain">
        <div className="rq-dash-label">{favs.length ? tx("خدماتك المفضلة", "Your favourite services") : tx("الأكثر استخدامًا", "Most used")}</div>
        <div className="rq-dash-quick">
          {quick.map((s) => (
            <button type="button" className="rq-dash-qa" key={s.id} onClick={() => go(s.route || "services/" + s.id)}>
              <span className="ic"><Icon d={IC[s.icon] || IC.doc} size={20} /></span>
              <span className="nm">{s.name[lang]}</span>
            </button>
          ))}
          <button type="button" className="rq-dash-qa" onClick={() => go("services")}>
            <span className="ic"><Icon d={IC.search} size={20} /></span>
            <span className="nm">{tx("كل الخدمات", "All services")}</span>
          </button>
        </div>
      </section>
    ),
    requests: () => (
      <section className="rp-wg-plain">
        <div className="rq-dash-label rp-between">
          <span>{open.length ? tx("طلبات قيد الإجراء", "Requests in progress") : tx("آخر طلباتك", "Your recent requests")}</span>
          <button type="button" className="lnk" onClick={() => go("requests")}>{tx("عرض الكل", "View all")}</button>
        </div>
        {recent.length ? (
          <div className="rp-rows">
            {recent.map((r) => (
              <button type="button" className="rp-row" key={r.id} onClick={() => openReq(r)}>
                <span className={"ic s-" + r.status}><Icon d={r.status === "review" ? IC.clock : r.status === "cancelled" ? IC.x : IC.check} size={16} /></span>
                <span className="tx">
                  <span className="t">{r.title}{r.sub && <em>{ar ? "، " : ", "}{r.sub}</em>}</span>
                  <span className="d">
                    {r.ref && <b className="mono" dir="ltr">{r.ref}</b>}
                    {r.holder && <span className="hold">{tx("عند ", "with ")}{r.holder}</span>}
                  </span>
                </span>
                <StatusPill status={r.status} />
                <Icon d={IC.next} dir size={15} />
              </button>
            ))}
          </div>
        ) : (
          <div className="rq-card rq-dash-empty"><Icon d={IC.check} size={18} /><div>{tx("لا طلبات نشطة", "No active requests")}</div></div>
        )}
      </section>
    ),
    messages: () => {
      const topic = lastThread && TOPICS.find((x) => x.k === lastThread.topic);
      const last = lastThread && lastThread.msgs[lastThread.msgs.length - 1];
      return (
        <section className="rq-card rp-wg">
          <div className="k">{tx("المحادثات", "Conversations")}</div>
          <div className="big">{openThreads.length ? (ar ? `${num(openThreads.length, lang)} مفتوحة` : `${openThreads.length} open`) : tx("لا محادثات مفتوحة", "None open")}</div>
          {lastThread && <div className="sub">{topic ? L(topic.name) : ""}{last ? (ar ? "، " : ": ") + last.text.slice(0, 70) : ""}</div>}
          <div className="acts">
            <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => go("messages")}>{tx("المحادثات", "Conversations")}</button>
            <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => go("messages/new")}>{tx("اسأل مشرفك", "Ask your advisor")}</button>
          </div>
        </section>
      );
    },
    files: () => (
      <section className="rq-card rp-wg">
        <div className="k">{tx("مستنداتي", "My documents")}</div>
        <div className="big">{ar ? `${num((docs || []).length, lang)} صادرة، ${num((userDocuments || []).length, lang)} مرفوعة` : `${(docs || []).length} issued, ${(userDocuments || []).length} uploaded`}</div>
        <div className="acts">
          <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => go("files")}>{tx("فتح ملفاتي", "Open my files")}</button>
        </div>
      </section>
    ),
    timeline: () => (
      <section className="rq-card rp-wg">
        <div className="rp-between" style={{ display: "flex" }}>
          <div className="k">{tx("الخط الزمني", "Timeline")}</div>
          <button type="button" className="lnk" onClick={() => go("timeline")}>{tx("عرض الكل", "View all")}</button>
        </div>
        <ol className="rp-wg-tl">
          {tlShow.map((e) => (
            <li key={e.id} className={e.state}>
              <span className="dot"><Icon d={IC[e.icon] || IC.check} size={13} /></span>
              <span className="t">{e.title}</span>
              {e.date && <span className="d" dir="ltr">{num(isoToDmy(e.date), lang)}</span>}
            </li>
          ))}
        </ol>
      </section>
    ),
    links: () => (
      <div className="rp-also">
        <button type="button" onClick={() => go("timeline")}><Icon d={IC.route} size={15} />{tx("الخط الزمني", "Timeline")}</button>
        <button type="button" onClick={() => go("files")}><Icon d={IC.doc} size={15} />{tx("ملفاتي", "My files")}</button>
        <button type="button" onClick={() => go("profile")}><Icon d={IC.user} size={15} />{tx("ملفي الشخصي", "My profile")}</button>
      </div>
    ),
  };

  /* ---- customising -------------------------------------------------------- */
  const save = (patch) => setHomeLayout({ ...layout, ...patch });
  const move = (id, d) => {
    const o = [...layout.order];
    const i = o.indexOf(id), j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    save({ order: o });
  };
  const toggle = (id) => save({ hidden: layout.hidden.includes(id) ? layout.hidden.filter((x) => x !== id) : [...layout.hidden, id] });
  /* Pinned services: the defaults are copied in on the first edit, so adding
     one doesn't silently drop the rest. */
  const pinned = favs.length ? favs : DEFAULT_QUICK;
  const unpin = (id) => setFavs(pinned.filter((x) => x !== id));
  const pin = (id) => { if (id && !pinned.includes(id)) setFavs([...pinned, id]); };
  /* Pinned services keep the order the student gives them. */
  const movePin = (id, d) => {
    const o = [...pinned];
    const i = o.indexOf(id), j = i + d;
    if (i < 0 || j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    setFavs(o);
  };
  const pinnable = SERVICES.filter((s) => !pinned.includes(s.id) && !svcLock(s));
  /* Both lists can also be dragged into order by their handle. */
  const secDrag = useDragSort(layout.order, (o) => save({ order: o }));
  const pinIds = pinned.filter((id) => svcById(id));
  const pinDrag = useDragSort(pinIds, (o) => setFavs(o));
  const Grip = ({ d, id, name }) => (
    <span className="rp-grip" onPointerDown={d.grab(id)} onMouseDown={(e) => e.preventDefault()} aria-hidden="true" title={tx(`اسحب لترتيب «${name}»`, `Drag to reorder ${name}`)}>
      <Icon d={IC.grip} size={15} />
    </span>
  );

  const Customiser = () => (
    <section className="rq-card rp-cust">
      <div className="hd">
        <h2>{tx("خصّص صفحتك", "Customise your home")}</h2>
        <button type="button" className="rq-btn rq-primary rp-sm" onClick={() => setEditing(false)}><Icon d={IC.check} size={14} />{tx("تم", "Done")}</button>
      </div>
      <p className="rq-sec-s" style={{ marginBlockStart: 0 }}>{tx("اختر ما يظهر، واسحب أي عنصر من مقبضه لترتيبه. يُحفظ في ملفك.", "Choose what shows, and drag any item by its handle to reorder it. It's kept with your file.")}</p>
      <ol className="rp-cust-list" ref={secDrag.listRef}>
        {secDrag.order.map((id, i) => {
          const w = WIDGETS.find((x) => x.id === id);
          const on = !layout.hidden.includes(id);
          return (
            <li key={id} data-id={id} className={(on ? "" : "off") + (secDrag.dragging === id ? " drag" : "")}>
              {Grip({ d: secDrag, id, name: L(w.name) })}
              <label className="rp-cust-on">
                <input type="checkbox" checked={on} onChange={() => toggle(id)} />
                <Icon d={IC[w.icon] || IC.doc} size={15} />
                <span>{L(w.name)}</span>
              </label>
              <div className="rp-cust-mv">
                <button type="button" aria-label={tx("للأعلى", "Move up")} disabled={i === 0} onClick={() => move(id, -1)}><Icon d={IC.down} size={14} /></button>
                <button type="button" aria-label={tx("للأسفل", "Move down")} disabled={i === layout.order.length - 1} onClick={() => move(id, 1)}><Icon d={IC.down} size={14} /></button>
              </div>
            </li>
          );
        })}
      </ol>
      <h3 className="rp-cust-h">{tx("خدماتك المثبّتة", "Your pinned services")}</h3>
      <ol className="rp-cust-list rp-cust-pinlist" ref={pinDrag.listRef}>
        {pinDrag.order.map(svcById).filter(Boolean).map((s, i, arr) => (
          <li key={s.id} data-id={s.id} className={pinDrag.dragging === s.id ? "drag" : ""}>
            {Grip({ d: pinDrag, id: s.id, name: s.name[lang] })}
            <span className="rp-cust-on"><Icon d={IC[s.icon] || IC.doc} size={15} /><span>{s.name[lang]}</span></span>
            <div className="rp-cust-mv">
              <button type="button" aria-label={tx("للأعلى", "Move up")} disabled={i === 0} onClick={() => movePin(s.id, -1)}><Icon d={IC.down} size={14} /></button>
              <button type="button" aria-label={tx("للأسفل", "Move down")} disabled={i === arr.length - 1} onClick={() => movePin(s.id, 1)}><Icon d={IC.down} size={14} /></button>
              <button type="button" className="rm" aria-label={tx("إزالة", "Remove")} onClick={() => unpin(s.id)}><Icon d={IC.x} size={13} /></button>
            </div>
          </li>
        ))}
      </ol>
      <div className="rp-cust-pins" style={{ marginBlockStart: 8 }}>
        <Select lang={lang} value="" onChange={pin} ariaLabel={tx("أضف خدمة", "Add a service")} placeholder={tx("أضف خدمة أو ابحث عنها…", "Add a service, or search for one…")}
          options={pinnable.map((s) => ({ v: s.id, label: s.name[lang] }))} />
      </div>
      <button type="button" className="lnk" style={{ marginBlockStart: 12 }} onClick={() => { setHomeLayout(null); setFavs([]); }}>
        {tx("استعادة الترتيب الافتراضي", "Reset to the default")}
      </button>
    </section>
  );

  const shown = layout.order.filter((id) => !layout.hidden.includes(id));

  return (
    <div className="rq-dash rq-rise">
      {gates.ended && (
        <div className="rp-state">
          <Icon d={IC.flag} size={18} />
          <div>
            <b>{tx("انتهت بعثتك", "Your scholarship has ended")}{scholarship.endedAt ? (ar ? "، " : ", ") + num(isoToDmy(scholarship.endedAt), lang) : ""}
              {(END_WHY[scholarship.endReason] || [])[0] ? (ar ? "، " : ", ") + END_WHY[scholarship.endReason][ar ? 0 : 1] : ""}</b>
            <span>{tx("توقّف صرف المخصص وأُغلقت خدمات الدراسة. بقي لك: تذكرة العودة، التعويضات والفروقات، الخطابات وكشف الحساب", "Your allowance has stopped and the study services are closed. Still open: your return ticket, compensation and back pay, letters and your statement")}
              {scholarship.endReason !== "grad" ? tx("، وطلب «إعادة لعضوية البعثة» إن رغبت في العودة.", ", and “Restore membership” should you wish to return.") : "."}</span>
          </div>
        </div>
      )}
      <div className="rp-dash-bar">
        <button type="button" className="rq-btn rq-ghost rp-sm" aria-pressed={editing} onClick={() => setEditing((x) => !x)}>
          <Icon d={IC.edit} size={14} />{editing ? tx("إغلاق التخصيص", "Close customising") : tx("تخصيص", "Customise")}
        </button>
      </div>
      {editing && Customiser()}
      <div className="rp-wgrid">
        {(() => {
          /* Pair half-width widgets two to a row; one left without a partner
             takes the whole row rather than leaving a gap beside it. */
          const cells = [];
          let open = null;
          shown.forEach((id) => {
            const w = WIDGETS.find((x) => x.id === id);
            if (w.wide) { if (open) { open.wide = true; open = null; } cells.push({ id, wide: true }); return; }
            if (open) { cells.push({ id, wide: false }); open = null; }
            else { open = { id, wide: false }; cells.push(open); }
          });
          if (open) open.wide = true;
          return cells.map((c) => <div key={c.id} className={"rp-wcell" + (c.wide ? " wide" : "")}>{render[c.id]()}</div>);
        })()}
      </div>
      {!shown.length && (
        <div className="rq-card rq-dash-empty"><Icon d={IC.info} size={18} /><div>{tx("أخفيت كل شيء. افتح «تخصيص» لإظهار ما تريد.", "You've hidden everything. Open Customise to bring things back.")}</div></div>
      )}
    </div>
  );
}
