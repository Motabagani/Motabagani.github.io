/* ============================================================================
   PORTAL LOGIC — everything derived from the student's requests, kept as pure
   functions so the context stays a thin store and the pages stay presentational.

     validateRequest   what is still missing on a form
     buildInbox        صندوق الوارد — what needs you, and what changed
     buildTimeline     الخط الزمني — the scholarship so far, and what is next
     buildStatement    كشف الحساب — allowances, compensations, deductions
     instantAnswers    what the record already answers, before asking a person
   ========================================================================== */
import { bankErrors, bankFields } from "../data/bank.js";
import { count, num } from "./num.js";
import { svcById, visibleFields, visibleFiles, optionsOf, STAGE, HOLDER, EXCEL_TIERS } from "../data/catalog.js";
import { PHASES } from "../phases/registry.js";
import { PHASE_PAGE } from "./paths.js";
import { parseIso, isoOf, isoToDmy } from "./dates.js";
import { daysBetween } from "./hijri.js";
import { rangesOverlap } from "../data/semester.js";
import { cLabel } from "../data/countries.js";
import { UNIS, MAJORS } from "../data/domain.js";
import { aptByCode, cityLabel } from "../data/airports.js";

const B2 = (ar, en) => ({ ar, en });

/* Safeer's guides disagree (48h in one, 84 in another); the live portal says 72. */
export const DRAFT_TTL_H = 72;
export const draftHoursLeft = (d) => Math.max(0, Math.ceil(DRAFT_TTL_H - (Date.now() - d.at) / 3600000));
export const liveDrafts = (drafts) => (drafts || []).filter((d) => draftHoursLeft(d) > 0);

/* The form rules live in requestForm.js (shared with the native app). */
export { validateRequest, displayValue, todayIso, isoFromMs } from "./requestForm.js";
import { todayIso, isoFromMs } from "./requestForm.js";

const empty = (v) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);

/* ---- validation ----------------------------------------------------------- */
/* Study stages live in stages.js (shared with the native app). */
export { STAGE_STATUS, stagesOf, currentStage } from "./stages.js";

export function requestView(req, lang) {
  const svc = svcById(req.svc);
  const finished = req.status === "approved" || req.status === "closed";
  const dead = req.status === "cancelled";
  const stageKey = req.flow[Math.min(req.stage, req.flow.length - 1)];
  const typeField = svc && (svc.fields || []).find((f) => f.k === "type" || f.k === "kind");
  const typeLabel = typeField && req.values[typeField.k]
    ? (optionsOf(typeField, req.values).find((x) => x.v === req.values[typeField.k]) || {})[lang] : "";
  return {
    svc, finished, dead, stageKey,
    title: svc ? svc.name[lang] : req.svc,
    typeLabel: typeLabel || "",
    holder: !finished && !dead && HOLDER[stageKey] ? HOLDER[stageKey][lang] : "",
    steps: req.flow.map((k, i) => ({
      k, label: STAGE[k][lang],
      state: dead ? (i < req.stage ? "done" : "off") : (finished || i < req.stage) ? "done" : i === req.stage ? "cur" : "todo",
    })),
  };
}

/* ---- conversations --------------------------------------------------------
   Who answers what. The student picks what it's about; routing is our job. */
export const TOPICS = [
  { k: "req",    icon: "clock",  name: B2("طلب قدّمته", "A request I made"),        who: B2("مشرفك الدراسي", "your academic advisor") },
  { k: "money",  icon: "wallet", name: B2("المخصص والمالية", "Allowance & money"),  who: B2("الشؤون المالية", "the finance office") },
  { k: "study",  icon: "cap",    name: B2("الدراسة", "My study"),                   who: B2("مشرفك الدراسي", "your academic advisor") },
  { k: "travel", icon: "plane",  name: B2("السفر والتذاكر", "Travel & tickets"),    who: B2("قسم التذاكر", "the ticketing desk") },
  { k: "family", icon: "users",  name: B2("المرافقون", "Companions"),               who: B2("شؤون المرافقين", "the companions office") },
  { k: "tech",   icon: "info",   name: B2("مشكلة تقنية", "A technical problem"),    who: B2("الدعم الفني", "technical support") },
  { k: "other",  icon: "chat",   name: B2("شيء آخر", "Something else"),             who: B2("مشرفك الدراسي", "your academic advisor") },
];
export const topicOf = (k) => TOPICS.find((x) => x.k === k) || TOPICS[TOPICS.length - 1];
export const threadUnread = (th) => { const last = th.msgs[th.msgs.length - 1]; return !!last && last.from === "sup" && (th.seenAt || 0) < last.at; };

/* Before a question goes to a person: what the record already answers.
   Most "inquiries" are "where is my request?" and "when am I paid?" — both are
   things the portal knows. Each answer is live data, not canned text. */
export function instantAnswers(topic, { reqs, statement, scholarship, lang, about, studying }) {
  const ar = lang === "ar";
  const out = [];
  const open = (reqs || []).filter((r) => r.status === "review");
  if (about) {
    const r = (reqs || []).find((x) => x.id === about);
    if (r) {
      const v = requestView(r, lang);
      out.push({ icon: "clock", path: `requests/${r.id}`, cta: ar ? "افتح الطلب" : "Open the request",
        title: `${v.title} (${r.ref})`,
        body: r.status === "review" ? (ar ? `الآن عند ${v.holder}. لا ينقصه شيء من جهتك.` : `Now with ${v.holder}. Nothing is missing on your side.`)
          : r.status === "approved" ? (ar ? "اعتُمد واكتمل." : "Approved and complete.") : (ar ? "مسحوب." : "Withdrawn.") });
    }
    return out;
  }
  if (topic === "req") {
    if (!open.length) out.push({ icon: "check", title: ar ? "لا طلبات مفتوحة لك حاليًا" : "You have no open requests", body: ar ? "كل ما أرسلتَه اكتمل أو سُحب." : "Everything you sent is complete or withdrawn.", path: "requests", cta: ar ? "طلباتي" : "My requests" });
    open.slice(0, 3).forEach((r) => {
      const v = requestView(r, lang);
      out.push({ icon: "clock", title: `${v.title} (${r.ref})`, body: ar ? `الآن عند ${v.holder}.` : `Now with ${v.holder}.`, path: `requests/${r.id}`, cta: ar ? "افتح" : "Open" });
    });
  }
  if (topic === "money") {
    if (!studying) out.push({ icon: "wallet", title: ar ? "يبدأ مخصصك بعد مباشرة الدراسة" : "Your allowance starts once you commence", body: ar ? "أول دفعة تُصرف بعد اعتماد مباشرتك." : "Your first payment follows the approval of your commencement.", path: "", cta: ar ? "رحلتي" : "My journey" });
    else if (statement.next) out.push({ icon: "wallet", title: ar ? `دفعتك القادمة في ${isoToDmy(statement.next.date)}` : `Your next payment is on ${isoToDmy(statement.next.date)}`,
      body: `${statement.next.sar.toLocaleString("en-US", { minimumFractionDigits: 2 })} SAR`, path: "statement", cta: ar ? "كشف الحساب" : "Statement" });
    else out.push({ icon: "alert", title: ar ? "لا دفعة قادمة مجدولة" : "No payment is scheduled", body: statement.why, path: "statement", cta: ar ? "كشف الحساب" : "Statement" });
  }
  if (topic === "travel") {
    const tk = open.find((r) => r.svc === "ticket");
    if (tk) {
      const v = requestView(tk, lang);
      out.push({ icon: "plane", title: `${v.title} (${tk.ref})`, body: v.stageKey === "airline" ? (ar ? "اعتُمدت. أرسل بياناتها بالبريد إلى الخطوط السعودية." : "Approved. Email the details to Saudia.") : (ar ? `الآن عند ${v.holder}.` : `Now with ${v.holder}.`), path: `requests/${tk.id}`, cta: ar ? "افتح" : "Open" });
    } else out.push({ icon: "plane", title: ar ? "لا طلب تذكرة مفتوح" : "No open ticket request", body: ar ? "اطلب تذكرتك واحجزها في طلب واحد." : "Request and book your ticket in one go.", path: "services/ticket", cta: ar ? "طلب تذكرة" : "Request a ticket" });
  }
  if (topic === "study" && scholarship.cgpa) out.push({ icon: "cap", title: ar ? `معدلك التراكمي المسجّل: ${scholarship.cgpa}` : `Your recorded cumulative GPA: ${scholarship.cgpa}`, body: ar ? "من آخر تقرير دراسي معتمد." : "From your last approved report.", path: "services/reports", cta: ar ? "التقارير" : "Reports" });
  if (topic === "family") out.push({ icon: "users", title: ar ? "إضافة مرافق أو تعديله طلب مستقل" : "Adding or editing a companion is its own request", body: ar ? "لا يحتاج سؤالًا، افتح خدمة «المرافقون»." : "No need to ask. Open the Companions service.", path: "services/companions", cta: ar ? "المرافقون" : "Companions" });
  return out;
}

/* The demo's stand-in for a person replying: grounded in the record, so the
   answer is about *this* student's request, not a template. */
export function supervisorReply(thread, { reqs, statement, scholarship }) {
  const r = thread.about ? (reqs || []).find((x) => x.id === thread.about) : null;
  if (r) {
    const va = requestView(r, "ar"), ve = requestView(r, "en");
    if (r.status === "review") return B2(`راجعتُ طلبك ${r.ref} (${va.title}). هو الآن عند ${va.holder} ولا ينقصه شيء من جهتك. سأتابعه وأخبرك هنا إن احتاج أي مستند.`,
      `I've looked at your request ${r.ref} (${ve.title}). It's with ${ve.holder} and nothing is missing on your side. I'll keep an eye on it and tell you here if a document is needed.`);
    if (r.status === "approved") return B2(`طلبك ${r.ref} اعتُمد واكتمل. إن كان هناك ما لم يتضح في نتيجته فاكتب لي تفاصيله.`, `Your request ${r.ref} is approved and complete. If anything about the outcome is unclear, tell me what.`);
    return B2(`طلبك ${r.ref} مسحوب. إن أردت تقديمه من جديد فافتح الخدمة نفسها وسأتابعه.`, `Your request ${r.ref} was withdrawn. If you'd like to file it again, open the same service and I'll follow it.`);
  }
  switch (thread.topic) {
    case "money": return statement.next
      ? B2(`دفعتك القادمة مجدولة في ${isoToDmy(statement.next.date)}. إن كان سؤالك عن مبلغ ناقص فأرسل لي الشهر المقصود وسأراجعه مع الإدارة المالية.`, `Your next payment is scheduled for ${isoToDmy(statement.next.date)}. If this is about a shortfall, tell me which month and I'll check it with finance.`)
      : B2("لا دفعة مجدولة لك حاليًا. إن رأيت أن هذا غير صحيح فاكتب لي السبب وسأراجعه.", "No payment is scheduled for you right now. If you think that's wrong, tell me why and I'll look into it.");
    case "travel": return B2("التذاكر تُطلب وتُحجز من خدمة «تذاكر السفر» في طلب واحد. إن كان سؤالك عن استحقاقك لتذكرة بعينها فاذكر نوعها وتاريخ السفر.", "Tickets are requested and booked in one request under Travel tickets. If you're asking about entitlement to a particular one, tell me the type and the travel date.");
    case "tech": return B2("شكرًا على البلاغ. نقلتُه للفريق التقني. إن أمكن، أرسل وصفًا للخطوات ونوع المتصفح ليسهل تتبّع المشكلة.", "Thanks for reporting this. I've passed it to the technical team. If you can, describe the steps and your browser so it's easier to trace.");
    case "family": return B2("إضافة المرافق أو تعديل بياناته تتم من خدمة «المرافقون» مع صورة الجواز. إن كانت حالتك خاصة فاشرحها لي هنا.", "Adding a companion or editing their details is done through Companions with a passport copy. If your situation is unusual, explain it to me here.");
    case "study": return scholarship.cgpa
      ? B2(`آخر معدل تراكمي مسجّل لك ${scholarship.cgpa}. أخبرني بما تحتاجه تحديدًا وسأوجّهك للإجراء المناسب.`, `Your last recorded cumulative GPA is ${scholarship.cgpa}. Tell me exactly what you need and I'll point you to the right step.`)
      : B2("أخبرني بما تحتاجه تحديدًا وسأوجّهك للإجراء المناسب، كثير من أمور الدراسة له خدمة مباشرة.", "Tell me exactly what you need and I'll point you to the right step. Most study matters have a direct service.");
    default: return B2("وصلتني رسالتك. سأراجعها وأعود إليك هنا في المحادثة نفسها.", "I have your message. I'll look into it and come back to you here in this conversation.");
  }
}

/* ---- inbox ---------------------------------------------------------------- */
export function buildInbox({ t, lang, statuses, svc, closed }) {
  const ar = lang === "ar";
  const items = [];
  const read = svc.read || {};

  /* 1 · the journey step that is waiting on the student */
  const cur = closed ? null : PHASES.find((p) => statuses[p.id] === "in_progress");
  const waiting = closed ? null : PHASES.find((p) => statuses[p.id] === "submitted");
  if (cur) items.push({
    id: "task:" + cur.id, kind: "task", icon: "flag",
    title: ar ? `خطوتك التالية: ${t(cur.nameKey)}` : `Your next step: ${t(cur.nameKey)}`,
    path: PHASE_PAGE[cur.id], cta: ar ? "ابدأ" : "Open", pin: 3,
  });
  if (waiting) items.push({
    id: "wait:" + waiting.id, kind: "wait", icon: "clock",
    title: ar ? `${t(waiting.nameKey)}: قيد الاعتماد` : `${t(waiting.nameKey)}: awaiting approval`,
    path: PHASE_PAGE[waiting.id], cta: ar ? "عرض" : "View", pin: 1,
  });

  /* 2 · drafts that will expire */
  liveDrafts(svc.drafts).forEach((d) => {
    const s = svcById(d.svc); if (!s) return;
    const h = draftHoursLeft(d);
    items.push({
      id: "draft:" + d.id, kind: "draft", icon: "edit", at: d.at,
      title: ar ? `مسودة لم تُرسل: ${s.name.ar}` : `Unsent draft: ${s.name.en}`,
      body: ar ? `تُحذف خلال ${count(h, "hour", "ar", { obl: true })}` : `Removed in ${count(h, "hour", "en")}`,
      path: s.route || `services/${d.svc}/${d.id}`, cta: ar ? "أكمل" : "Continue", pin: 2, urgent: h <= 24,
    });
  });

  /* 3 · requests that moved, were approved, or need the student again */
  (svc.reqs || []).forEach((r) => {
    const v = requestView(r, lang);
    const last = r.hist[r.hist.length - 1];
    if (!last || last.k === "submitted" || last.k === "note" || last.k === "cancelled") return;
    const id = `upd:${r.id}:${r.hist.length}`;
    let title, body, icon = "bell", pin = 0, cta = ar ? "عرض الطلب" : "View request";
    if (last.k === "approved") { title = ar ? `اعتُمد طلبك: ${v.title}` : `Approved: ${v.title}`; body = (r.outcome && r.outcome[0]) ? r.outcome[0][lang] : (ar ? "اكتمل الطلب." : "The request is complete."); icon = "check"; }
    else if (last.k === "autoclosed") { title = ar ? `أُغلق تلقائيًا: ${v.title}` : `Closed automatically: ${v.title}`; body = ar ? "أُغلق لأن ملف بعثتك أُغلق." : "It was closed because your scholarship file closed."; icon = "x"; }
    else if (v.stageKey === "airline") { title = ar ? "أرسل بيانات تذكرتك إلى الخطوط السعودية" : "Email your ticket details to Saudia"; body = null; icon = "plane"; pin = 2; cta = ar ? "افتح الطلب" : "Open request"; }
    else { title = ar ? `تحرّك طلبك: ${v.title}` : `Your request moved: ${v.title}`; body = ar ? `الآن عند ${v.holder}.` : `Now with ${v.holder}.`; }
    items.push({ id, kind: "update", icon, title, body, at: last.at, path: `requests/${r.id}`, cta, ref: r.ref, pin });
  });

  /* 4 · replies in a conversation the student hasn't read yet */
  (svc.threads || []).forEach((th) => {
    if (!threadUnread(th)) return;
    const last = th.msgs[th.msgs.length - 1];
    items.push({
      id: `msg:${th.id}:${th.msgs.length}`, kind: "update", icon: "chat", at: last.at, pin: 2,
      title: ar ? `رد من ${topicOf(th.topic).who.ar}` : `A reply from ${topicOf(th.topic).who.en}`,
      body: typeof last.text === "string" ? last.text : last.text[lang], path: `messages/${th.id}`, cta: ar ? "افتح المحادثة" : "Open conversation",
    });
  });

  /* 5 · confirmed appointments that haven't happened yet */
  ((svc.rec || {}).appts || []).filter((a) => a.date >= todayIso()).forEach((a) => {
    items.push({
      id: "appt:" + a.ref, kind: "task", icon: "cal", pin: 1,
      title: ar ? `موعدك مع الملحقية: ${isoToDmy(a.date)} الساعة ${a.slot}` : `Your appointment with the mission: ${isoToDmy(a.date)} at ${a.slot}`,
      body: a.mode === "remote" ? (ar ? "عن بُعد" : "Remote") : (ar ? "حضوريًا" : "In person"),
    });
  });

  return items
    .map((x) => ({ ...x, unread: !read[x.id] }))
    .sort((a, b) => (b.pin || 0) - (a.pin || 0) || (b.at || 0) - (a.at || 0));
}

/* ---- timeline ------------------------------------------------------------- */
const MILESTONE = {
  p1:  { icon: "check", ar: "تأكيد الترشيح", en: "Nomination confirmed" },
  dec: { icon: "seal",  ar: "صدور قرار الابتعاث", en: "Scholarship decision issued" },
  ltr: { icon: "doc",   ar: "صدور الخطابات والضمان المالي", en: "Letters and financial guarantee issued" },
  p2:  { icon: "globe", ar: "تحديث بيانات التأشيرة", en: "Visa details recorded" },
  pt:  { icon: "plane", ar: "السفر إلى مقر البعثة", en: "Travel to the place of study" },
  p3:  { icon: "cap",   ar: "مباشرة الدراسة", en: "Study commenced" },
};
const CLOSING = {
  endstudy: B2("إنهاء الدراسة", "Study ended"),
  cancelNomination: B2("سحب الترشيح وإغلاق الملف", "Nomination withdrawn, file closed"),
  cancelDecision: B2("إلغاء قرار الابتعاث وإغلاق الملف", "Decision cancelled, file closed"),
};
export function buildTimeline({ lang, statuses, svc, user }) {
  const stamps = svc.stamps || {};
  const status = (svc.rec || {}).status || "active";
  const over = status !== "active";
  const out = [];
  let seenNow = false;
  PHASES.forEach((p) => {
    const m = MILESTONE[p.id]; if (!m) return;
    const st = statuses[p.id];
    const state = st === "approved" ? "done" : (!seenNow ? "now" : "next");
    if (state === "now") seenNow = true;
    /* a closed or ended scholarship has no "next" */
    if (over && state !== "done") return;
    out.push({ id: p.id, title: m[lang], icon: m.icon, date: stamps[p.id] || "", state,
      sub: p.id === "dec" ? user.program[lang] : p.id === "p3" ? user.university[lang] : "" });
  });
  /* approved requests that change the shape of the scholarship */
  const extra = (svc.reqs || [])
    .filter((r) => r.status === "approved" && svcById(r.svc) && (svcById(r.svc).tl || CLOSING[r.svc]))
    .map((r) => {
      const s = svcById(r.svc), v = requestView(r, lang);
      const done = r.hist.find((h) => h.k === "approved");
      return { id: r.id, title: (CLOSING[r.svc] || s.tl)[lang], sub: [v.typeLabel, r.ref].filter(Boolean).join(", "), icon: s.icon,
        date: done ? isoFromMs(done.at) : "", at: done ? done.at : 0, state: "done", path: `requests/${r.id}`, end: !!CLOSING[r.svc] };
    })
    .sort((a, b) => a.at - b.at);
  return [...out.filter((e) => e.state === "done"), ...extra, ...out.filter((e) => e.state !== "done")];
}

/* ---- account statement ---------------------------------------------------- */
/* The allowance is paid by Gregorian month (on the 25th), so each payment
   is named by its Gregorian month: «مكافأة شهر نوفمبر ٢٠٢٦». */
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const payMonth = (d, lang) => (lang === "ar"
  ? `${AR_MONTHS[d.getMonth()]} ${num(d.getFullYear(), "ar")}`
  : `${EN_MONTHS[d.getMonth()]} ${d.getFullYear()}`);
/* What a monthly payment is made of, as Safeer's payment slip lists it: the
   monthly allowance plus the books, clothing and reports allowances, each a
   twelfth of its yearly amount. The allowance is whatever is left of the award. */
const ALLOWANCE_PARTS = [
  { k: "books", sar: 177.08, ar: "بدل كتب للطلاب المبتعثين", en: "Books allowance for scholarship students" },
  { k: "clothes", sar: 416.67, ar: "بدل ملابس للطلاب المبتعثين", en: "Clothing allowance for scholarship students" },
  { k: "reports", sar: 312.5, ar: "بدل تقارير للطلاب المبتعثين", en: "Reports allowance for scholarship students" },
];
const r2 = (n) => Math.round(n * 100) / 100;
/* A transfer reference that stays the same for the same payment. */
const transferNo = (user, iso) => {
  let h = 7;
  for (const ch of String(user.national_id || "") + iso) h = (h * 31 + ch.charCodeAt(0)) % 1e7;
  return "TT" + iso.replace(/-/g, "").slice(2) + String(h).padStart(7, "0");
};
/* The slip behind one payment: who it went to, how, and its lines. */
function paySlip({ user, lang, rate, iso, sar, fx, days, lines }) {
  const parts = lines.map((l) => ({ ...l, who: user.name[lang], days, fx: l.fx != null ? l.fx : r2(l.sar * rate) }));
  return {
    method: B2("تحويل بنكي", "Bank transfer")[lang],
    ref: transferNo(user, iso),
    days,
    mission: user.country ? (user.country[lang] || user.country.en) : "",
    dedTotal: 0, dedNote: "",
    gross: sar, grossFx: parts.every((l) => l.fx != null) ? r2(parts.reduce((t, l) => t + l.fx, 0)) : fx,
    lines: parts,
  };
}
export function buildStatement({ lang, svc, user, studying, rate }) {
  const ar = lang === "ar";
  const rec = svc.rec || {};
  const al = rec.allowance || { state: "active" };
  const today = todayIso();
  /* Payments stop from a date (a requested stop, a deferral, the end of the
     scholarship) and — for a deferral — resume on one. */
  const stoppedFrom = al.state === "stopped" ? (al.from || today) : null;
  const resumesOn = al.state === "stopped" && al.why === "defer" ? al.until : null;
  const offOn = (iso) => !!stoppedFrom && iso >= stoppedFrom && !(resumesOn && iso >= resumesOn);
  const paid = [];
  let next = null;
  if (studying) {
    const start = parseIso((svc.stamps || {}).p3) || parseIso(today);
    const now = new Date();
    const cursor = new Date(start.y, start.m, 1);
    /* one row per month from the month of commencing up to this month */
    while (cursor <= now) {
      const iso = isoOf(cursor.getFullYear(), cursor.getMonth(), 25);
      if (!offOn(iso)) {
        const mon = (ar ? AR_MONTHS : EN_MONTHS)[cursor.getMonth()];
        const base = r2(user.award_sar - ALLOWANCE_PARTS.reduce((t, x) => t + x.sar, 0));
        const lines = [
          { what: ar ? `المخصص الشهري للطلاب المبتعثين - ${mon}` : `Monthly allowance for scholarship students - ${mon}`, sar: base },
          ...ALLOWANCE_PARTS.map((x) => ({ what: `${x[lang]} - ${mon}`, sar: x.sar })),
        ];
        const slip = paySlip({ user, lang, rate, iso, sar: user.award_sar, days: 30, lines });
        paid.push({
          id: "st:" + iso, kind: "stipend", date: iso,
          title: ar ? `مكافأة شهر ${payMonth(cursor, "ar")}` : `Monthly allowance for ${payMonth(cursor, "en")}`,
          who: user.name[lang], sar: user.award_sar, fx: slip.grossFx, state: "paid", slip,
        });
      }
      cursor.setMonth(cursor.getMonth() + 1);
    }
    const nextIso = isoOf(cursor.getFullYear(), cursor.getMonth(), 25);
    const pastExtension = al.state === "active" && al.until && nextIso > al.until;
    /* Same sum as the slip: each line converted and rounded, then added up. */
    const partsFx = [user.award_sar - ALLOWANCE_PARTS.reduce((t, x) => t + x.sar, 0), ...ALLOWANCE_PARTS.map((x) => x.sar)]
      .reduce((t, v) => t + r2(r2(v) * rate), 0);
    if (!offOn(nextIso) && !pastExtension) next = { date: nextIso, sar: user.award_sar, fx: r2(partsFx),
      title: ar ? `مكافأة شهر ${payMonth(cursor, "ar")}` : `Monthly allowance for ${payMonth(cursor, "en")}` };
  }
  let why = "";
  if (studying && !next) {
    const W = {
      ended: B2("انتهت بعثتك، توقّف صرف المخصص.", "Your scholarship has ended, so the allowance has stopped."),
      closed: B2("أُغلق ملف بعثتك.", "Your scholarship file is closed."),
      defer: B2(`بعثتك مؤجّلة، يُستأنف الصرف في ${isoToDmy(resumesOn || "")}.`, `Your scholarship is deferred. Payments resume on ${isoToDmy(resumesOn || "")}.`),
      request: B2("الصرف موقوف بناءً على طلبك. اطلب «إعادة صرف» لاستئنافه.", "Payments are stopped at your request. Ask to resume them when ready."),
    };
    why = (W[al.why] || B2(`انتهت فترة الصرف الممدَّدة في ${isoToDmy(al.until || "")}.`, `Your extended payment period ended on ${isoToDmy(al.until || "")}.`))[lang];
  }
  /* approved compensation / back-pay requests land in the same list */
  (svc.reqs || []).filter((r) => r.status === "approved" && ["compensation", "differences"].includes(r.svc)).forEach((r) => {
    const done = r.hist.find((h) => h.k === "approved");
    /* back pay = the daily rate × the days claimed; an invoice is its own amount */
    const isDiff = r.svc === "differences";
    const days = isDiff ? Math.max(0, daysBetween(r.values.from, r.values.to) || 0) : 0;
    const sar = isDiff ? Math.round((user.award_sar / 30) * days * 100) / 100 : null;
    const excel = r.svc === "compensation" && r.values.akind === "excel" ? (EXCEL_TIERS[r.values.xtier] || EXCEL_TIERS.high) : null;
    const amt = isDiff || excel ? null : (Number(r.values.amount) || null);
    const row = {
      id: "st:" + r.id, kind: r.svc, date: done ? isoFromMs(done.at) : "",
      title: svcById(r.svc).name[lang] + " (" + r.ref + ")",
      ...(excel ? { title: (lang === "ar" ? "مكافأة تفوق (" : "Academic excellence reward (") + r.ref + ")" } : {}),
      who: user.name[lang], sar: excel ? excel.sar : sar, fx: excel ? excel.sar * rate : isDiff ? sar * rate : amt, fxCur: isDiff || excel ? null : (r.values.cur || null),
      state: "paid", path: `requests/${r.id}`,
    };
    /* An invoice paid in its own currency has no riyal line to split. */
    if (row.sar != null) row.slip = paySlip({ user, lang, rate, iso: row.date || r.ref, sar: row.sar, days: isDiff ? days : null,
      lines: [{ what: row.title, sar: row.sar, fx: row.fx != null ? r2(row.fx) : null }] });
    paid.push(row);
  });
  paid.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  return { paid, next, deductions: [], why, bank: user.bank || null, until: al.state === "active" ? (al.until || "") : "" };
}
