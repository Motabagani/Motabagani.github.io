/* ============================================================================
   OUTCOMES — what an approved request does to the student's record.

   A request is not finished when someone clicks "approve"; it is finished when
   the thing it asked for is true. This file is the single place that says what
   becomes true, for every service:

     user      fields to change on the student's profile (major, university…)
     rec       the scholarship record: status, allowance, dates, reports, plan
     deps      the companions list
     issue     documents to issue into Files
     voidDocs  documents that stop being valid ("all" or a list of refs)
     close     true → every other open request is withdrawn (the scholarship
               they belonged to no longer exists)
     notes     the same changes in plain words, shown on the request itself

   Pure: given the request and the current state it returns a description; the
   context applies it. Nothing here touches storage.
   ========================================================================== */
import { fgOpensOn } from "../data/semester.js";
import { gradeDone, gradeTypeOf } from "../data/grades.js";
import { bankTail } from "../data/bank.js";
import { count, num } from "./num.js";
import { svcById, optionsOf, transferNeedsVisa, excelTier, EXCEL_TIERS } from "../data/catalog.js";
import { UNIS, MAJORS, COUNTRY } from "../data/domain.js";
import { COUNTRY_AR } from "../data/countries.js";
import { isoToDmy } from "./dates.js";
import { daysBetween } from "./hijri.js";
import { stagesOf } from "./stages.js";

/* Academic warnings and dismissal (مفصول). A term report whose semester GPA
   falls under WARN_BELOW of its scale records a warning; DISMISS_AT warnings
   still active (not lifted) end the scholarship as dismissed. Both numbers are
   the demo's own rule, not taken from Safeer. */
export const WARN_BELOW = 0.5;
export const DISMISS_AT = 3;
const lowGpa = (gpa, scale) => { const g = Number(gpa), m = Number(scale) || 4; return g >= 0 && String(gpa).trim() !== "" && m > 0 && g / m < WARN_BELOW; };
const activeWarnings = (list) => (list || []).filter((w) => !w.lifted);

const B = (ar, en) => ({ ar, en });
const STAGE_NAME = {
  lang: B("اللغة", "Language"), ug: B("بكالوريوس", "Bachelor's"), ms: B("ماجستير", "Master's"),
  phd: B("دكتوراه", "Doctorate"), fellow: B("زمالة", "Fellowship"),
};
const uniOf = (v) => { const u = UNIS.find((x) => x.en === v); return u ? { ar: u.ar, en: u.en } : { ar: v, en: v }; };
const majorOf = (v) => { const m = MAJORS.find((x) => x.en === v); return m ? { ar: m.ar, en: m.en } : { ar: v, en: v }; };
const countryOf = (v) => {
  const known = Object.values(COUNTRY).find((c) => c.en === v);
  return known ? { ar: known.ar, en: known.en } : { ar: COUNTRY_AR[v] || v, en: v };
};
const d = (iso) => isoToDmy(iso);
const optLabel = (svc, key, v) => {
  const f = (svc.fields || []).find((x) => x.k === key);
  const o = f && optionsOf(f, v).find((x) => x.v === v[key]);
  return o ? B(o.ar, o.en) : B("", "");
};
const names = (ids, deps) => (ids || []).map((id) => (deps.find((x) => String(x.id) === String(id)) || {}).name).filter(Boolean);

/* Where the student studies, if the request moved them. */
function placePatch(v, keys = {}) {
  const out = {};
  const uni = v[keys.uni || "uni"], major = v[keys.major || "major"], country = v[keys.country || "country"];
  if (uni) out.university = uniOf(uni);
  if (major) out.major = majorOf(major);
  if (country) out.country = countryOf(country);
  return out;
}

/* Every change of university goes through here, so the stages always agree
   with where the student is. The stage being left gets `leave` ("incomplete"
   after a transfer, "complete" after a finished degree). Moving to the
   university you are already at opens no new stage: the current one is
   updated in place (major, degree). */
function moveStage(user, r, { uni, major, degree, from, to, leave = "incomplete", force = false }) {
  const list = stagesOf(user, r);
  const cur = list.find((s) => s.status === "current");
  const same = cur && uni && cur.uni && cur.uni.en === uni.en;
  if (!uni || (same && !force)) {
    return list.map((s) => (s.status === "current"
      ? { ...s, ...(major ? { major } : {}), ...(degree ? { degree } : {}) } : s));
  }
  return [
    ...list.map((s) => (s.status === "current" ? { ...s, status: leave, to: to || s.to } : s)),
    { uni, degree: degree || (cur && cur.degree) || user.degree || null, major: major || (cur && cur.major) || user.major || null,
      status: "current", from: from || "", to: "" },
  ];
}
const stageNote = (user, rec, uni, leave, note) => {
  const cur = stagesOf(user, rec).find((s) => s.status === "current");
  if (!cur || !uni || cur.uni.en === uni.en) return;
  const tag = leave === "complete" ? ["«مكتملة»", "complete"] : ["«غير مكتملة»", "incomplete"];
  note(`أصبحت مرحلتك في ${cur.uni.ar} ${tag[0]}، ومرحلتك الحالية الآن ${uni.ar}.`,
       `Your stage at ${cur.uni.en} is now marked ${tag[1]}; your current stage is ${uni.en}.`);
};

/* ---- a transfer that waits ------------------------------------------------
   An approved change of university does not move the student at once. The
   new university waits as an "upcoming" stage while the old one stays
   current, until every step is done:
     1. every semester registered at the old university has an approved
        academic report;
     2. a new visa is on the profile (only when the move changes country);
     3. a travel ticket to the new university is approved (every transfer);
     4. a first semester is registered at the new university.
   Then the old stage closes as incomplete and the new one becomes current
   (and the profile's university, and country, follow). */
export function transferReady({ stages, registered, reported, transfer }) {
  const oldIdx = (stages || []).findIndex((s) => s.status === "current");
  const newIdx = (stages || []).findIndex((s) => s.status === "pending");
  if (oldIdx < 0 || newIdx < 0) return { pending: false };
  const t = transfer || {};
  const left = (registered || []).filter((x) => x.si === oldIdx && !reported.has(x.key));
  const scheduled = (registered || []).some((x) => x.si === newIdx);
  const finished = left.length === 0;
  const needVisa = transferNeedsVisa(t);
  const visa = !!t.visaRef, ticket = !!t.ticketRef;
  /* The ticket is optional (user, 2026-11-21): a student may travel on their
     own, so it never holds the transfer back or counts as a required step. */
  const steps = [finished, ...(needVisa ? [visa] : []), scheduled];
  return { pending: true, finished, scheduled, needVisa, visa, ticket,
    country: (t.patch && t.patch.country) || null,
    done: steps.filter(Boolean).length, total: steps.length, ready: steps.every(Boolean),
    left, from: stages[oldIdx], to: stages[newIdx] };
}
/* Mark a transfer step done (a visa or a ticket) and settle the transfer if
   that was the last thing it waited for. Works on top of whatever this
   outcome already does to the record and the profile. */
function advanceTransfer(state, out, note, mark, reported, moreRegistered = []) {
  const t = state.rec && state.rec.transfer;
  if (!t) return;
  const next = { ...t, ...mark };
  const done = reported || new Set((state.rec.reports || []).map((x) => x.termKey).filter(Boolean));
  const tr = transferReady({ stages: stagesOf(state.user || {}, state.rec), registered: [...(state.registered || []), ...moreRegistered], reported: done, transfer: next });
  const prev = out.rec || ((r) => r);
  if (tr.ready) {
    out.rec = (r) => settleStages(prev(r), next);
    out.user = { ...(out.user || {}), ...next.patch };
    settledNote(tr.from, tr.to, note);
  } else if (Object.keys(mark).length) {
    out.rec = (r) => { const x = prev(r); return x.transfer ? { ...x, transfer: { ...x.transfer, ...mark } } : x; };
  }
}
export const settleStages = (r, transfer) => ({
  ...r,
  stages: (r.stages || []).map((s) => (s.status === "current" ? { ...s, status: "incomplete", to: (transfer && transfer.endCur) || s.to }
    : s.status === "pending" ? { ...s, status: "current" } : s)),
  transfer: null,
});
const settledNote = (from, to, note) => note(
  `اكتمل انتقالك: أصبحت مرحلتك في ${from.uni.ar} «غير مكتملة»، ومرحلتك الحالية الآن ${to.uni.ar}.`,
  `Your transfer is complete: your stage at ${from.uni.en} is now incomplete, and your current stage is ${to.uni.en}.`);

/* Approving a change of university: the new one waits, the old stays current. */
function deferTransfer(req, v, state, patch, out, note) {
  const user = state.user || {};
  const list = stagesOf(user, state.rec).filter((s) => s.status !== "pending");
  const cur = list.find((s) => s.status === "current");
  if (!cur || cur.uni.en === patch.university.en) return false;
  const needVisa = !!(patch.country && (!user.country || patch.country.en !== user.country.en));
  out.rec = (r) => {
    const base = stagesOf(user, r).filter((s) => s.status !== "pending");
    const c = base.find((s) => s.status === "current") || cur;
    return { ...r, stages: [...base, { uni: patch.university, degree: c.degree || user.degree || null,
      major: patch.major || c.major || user.major || null, status: "pending", from: v.startNew || v.admit || "", to: "" }],
      transfer: { ref: req.ref, patch, needVisa, endCur: v.endCur || "", startNew: v.startNew || v.admit || "" } };
  };
  const AR = ["١", "٢", "٣", "٤"];
  const steps = [
    B(`يُعتمد تقريرك الدراسي للفصل الحالي في ${cur.uni.ar}.`, `The academic report for your current semester at ${cur.uni.en} is approved.`),
    ...(needVisa ? [B(`تحدّث بيانات تأشيرتك لـ${patch.country.ar} من «تحديث الملف الشخصي: بيانات التأشيرة».`, `You update your visa data for ${patch.country.en} (Update profile: visa data).`)] : []),
    B(`تسجّل فصلك الأول في ${patch.university.ar} من «الخطة الدراسية».`, `You register your first semester at ${patch.university.en} in Study plan.`),
  ];
  note(`اعتُمد انتقالك إلى ${patch.university.ar}. تبقى مرحلتك الحالية في ${cur.uni.ar} حتى تُكمل هذه الخطوات:`,
       `Your transfer to ${patch.university.en} is approved. Your stage at ${cur.uni.en} stays current until these steps are done:`);
  steps.forEach((x, i) => note(`${AR[i]}. ${x.ar}`, `${i + 1}. ${x.en}`));
  note(`عندها تصبح ${patch.university.ar} مرحلتك الحالية وتُحدَّث بياناتك.`, `Then ${patch.university.en} becomes your current stage and your details update.`);
  note("إن احتجت تذكرة سفر إلى جامعتك الجديدة فاطلبها من «تذاكر السفر» (اختياري).", "If you need a travel ticket to your new university, request it from Travel tickets (optional).");
  return true;
}

export function outcomeOf(req, state) {
  const svc = svcById(req.svc);
  const v = req.values || {};
  const deps = state.deps || [];
  const out = { user: null, rec: null, deps: null, issue: [], voidDocs: null, close: false, notes: [] };
  const note = (ar, en) => out.notes.push(B(ar, en));
  if (!svc) return out;

  switch (req.svc) {
    /* ------------------------------ account ------------------------------ */
    case "profile":
      out.user = { email: v.email || "", phone: v.phone || "", maritalStatus: v.maritalStatus || "single",
        emergency: { name: v.emName || "", phone: v.emPhone || "", relation: v.emRelation || "father" } };
      note("حُدّثت بيانات التواصل والحالة الاجتماعية في ملفك.", "Your contact details and marital status were updated on your record.");
      break;
    case "bank": {
      const tail = bankTail(v);
      out.user = { bank: { country: v.country, name: v.bank, holder: v.holder, tail } };
      note(`مخصصاتك القادمة تُودَع في حساب ${v.bank} المنتهي بـ ${tail}.`, `Your next payments go to the ${v.bank} account ending ${tail}.`);
      break;
    }
    case "extra":
      out.user = v.type === "military" ? { military: { rank: v.rank, sector: v.sector } } : { disability: { type: v.dtype, since: v.since || "" } };
      note("حُدّثت بياناتك الإضافية، وتُراجَع بدلاتك وفقها.", "Your additional data was updated; your allowances are reviewed against it.");
      break;

    /* ------------------------------ letters ------------------------------ */
    case "definition": {
      const t = optLabel(svc, "kind", v);
      out.issue.push(["letter", { ref: req.ref, title: t, to: v.to || "", purpose: v.reason || "" }]);
      note(`صدر «${t.ar}» وأُضيف إلى ملفاتك.`, `“${t.en}” was issued and added to your files.`);
      break;
    }

    /* ------------------------------- travel ------------------------------ */
    case "ticket": {
      const t = optLabel(svc, "type", v);
      out.rec = (r) => ({ ...r, trips: [...(r.trips || []), { ref: req.ref, type: v.type, from: v.from, to: v.to, date: v.date, back: v.back || "" }] });
      note(`صدر أمر الإركاب لتذكرة «${t.ar}»: ${v.from} ← ${v.to} بتاريخ ${d(v.date)}.`, `Boarding order issued for your “${t.en}” ticket: ${v.from} → ${v.to} on ${d(v.date)}.`);
      if (v.type === "annual") note("استُخدمت تذكرتك السنوية لهذا العام.", "Your annual ticket for this year has been used.");
      if (v.type === "transfer") advanceTransfer(state, out, note, { ticketRef: req.ref });
      break;
    }
    /* Visa data, filed after onboarding (Update profile, visa subsection). */
    case "visadata": {
      const cls = v.vcls || "visa";
      out.user = { visa: { cls, country: cls === "none" ? "" : (v.vcountry || ""), type: v.vtype || "", number: v.vno || "",
        issued: v.vissued || "", expiry: v.vexpiry || "", ref: req.ref } };
      note("سُجّلت بيانات تأشيرتك الجديدة في ملفك الشخصي.", "Your new visa data was recorded on your profile.");
      advanceTransfer(state, out, note, { visaRef: req.ref });
      break;
    }

    /* -------------------------------- money ------------------------------ */
    case "guarantee":
      if (v.type === "edu" && v.tstart && fgOpensOn(v.tstart, state.today || "")) {
        /* The reviewer's call: a semester more than three months away is too
           early for a tuition guarantee. */
        const later = fgOpensOn(v.tstart, state.today || "");
        out.reject = true;
        note(`رُفض الطلب: يبدأ الفصل ${v.term ? "«" + v.term + "» " : ""}بعد أكثر من ثلاثة أشهر. يمكنك طلب الضمان التعليمي مجددًا ابتداءً من ${d(later)}.`,
             `Rejected: the semester ${v.term ? "“" + v.term + "” " : ""}starts more than three months from now. You can request the tuition guarantee again from ${d(later)}.`);
      } else if (v.type === "edu") {
        out.issue.push(["fgAcademic", { ref: req.ref, term: v.term || "" }]);
        note(`صدر الضمان المالي التعليمي لفصل ${v.term} وأُضيف إلى ملفاتك.`, `The tuition guarantee for ${v.term} was issued and added to your files.`);
      } else if (v.type === "admission") {
        out.issue.push(["fgAdmission", {}]);
        note("صدر ضمان القبول وأُضيف إلى ملفاتك.", "The admission guarantee was issued and added to your files.");
      } else if (v.type === "health" || v.type === "patent") {
        const t = optLabel(svc, "type", v);
        out.issue.push(["letter", { ref: req.ref, title: t, to: v.hospital || v.poffice || "", purpose: "" }]);
        note(`صدر «${t.ar}» وأُضيف إلى ملفاتك.`, `“${t.en}” was issued and added to your files.`);
      } else {
        const target = (state.reqs || []).find((r) => r.id === v.target);
        if (target) out.voidDocs = [target.ref];
        note(v.type === "end" ? "أُنهي الضمان المحدد ولم يعد ساريًا." : "أُلغي الضمان المحدد ولم يعد ساريًا.",
             v.type === "end" ? "The chosen guarantee was ended and is no longer valid." : "The chosen guarantee was cancelled and is no longer valid.");
      }
      break;
    case "compensation":
      if (v.type === "allowance" && v.akind === "excel" && v.xterm) {
        out.rec = (r) => ({ ...r, reports: (r.reports || []).map((x) => (x.ref === v.xterm ? { ...x, excelClaimed: req.ref } : x)) });
        const tier = EXCEL_TIERS[v.xtier] || EXCEL_TIERS.high;
        note(`صُرفت مكافأة التفوق عن ${v.xlabel || "الفصل"}: ${tier.sar.toLocaleString("en")} ريال، وأُضيفت إلى كشف حسابك.`,
             `The academic excellence reward for ${v.xlabel || "the semester"} was paid: SAR ${tier.sar.toLocaleString("en")}, added to your statement.`);
      } else {
        note("أُضيف مبلغ التعويض إلى كشف حسابك.", "The compensation was added to your statement.");
      }
      break;
    case "differences": {
      const days = Math.max(0, daysBetween(v.from, v.to) || 0);
      note(`حُسبت فروقات ${count(days, "day", "ar", { obl: true })} وأُضيفت إلى كشف حسابك.`, `Back pay for ${count(days, "day", "en")} was worked out and added to your statement.`);
      break;
    }
    case "allocation":
      if (v.type === "stop") {
        out.rec = (r) => ({ ...r, allowance: { state: "stopped", from: v.from, why: "request" } });
        note(`أُوقف صرف مخصصك اعتبارًا من ${d(v.from)}.`, `Your allowance is stopped from ${d(v.from)}.`);
      } else if (v.type === "resume") {
        out.rec = (r) => ({ ...r, allowance: { state: "active", from: v.from } });
        note(`أُعيد صرف مخصصك اعتبارًا من ${d(v.from)}.`, `Your allowance resumes from ${d(v.from)}.`);
      } else {
        out.rec = (r) => ({ ...r, allowance: { state: "active", from: v.from, until: v.to } });
        note(`مُدّد صرف مخصصك حتى ${d(v.to)}.`, `Your allowance is extended until ${d(v.to)}.`);
      }
      break;

    /* -------------------------------- study ------------------------------ */
    case "reports": {
      /* Grades for the registered courses; hours come from their credits. */
      const gtype = gradeTypeOf(v), gmax = v.gmax || "100";
      const graded = (v.grades || []).filter((c) => c && c.name);
      const cr = (c) => parseInt(c.credits, 10) || 0;
      const hreg = String(graded.reduce((n, c) => n + cr(c), 0));
      const hdone = String(graded.filter((c) => gradeDone(c.grade, gtype, gmax)).reduce((n, c) => n + cr(c), 0));
      const target = (state.reqs || []).find((r) => r.id === v.target);
      const old = target ? ((state.rec || {}).reports || []).find((x) => x.ref === target.ref) : null;
      const termKey = v.type === "edit" ? (old && old.termKey) || (target && target.values.term) || "" : v.term;
      const term = v.type === "edit" ? (old && old.term) || (target && (target.values.termName || target.values.term)) || "" : (v.termName || v.term);
      const tier = excelTier(v.gpa, v.scale);
      const row = { ref: req.ref, termKey, term, gpa: v.gpa, cgpa: v.cgpa, scale: v.scale || "", gtype, gmax: gtype === "numeric" ? gmax : "", hreg, hdone, stage: v.stage || null, courses: graded, ...(tier ? { excel: tier } : {}) };
      const next = (v.nextCourses || []).filter((c) => c && c.name).map((c) => ({ name: c.name, code: c.code || "", credits: c.hours || "" }));
      out.rec = (r) => {
        const list = (r.reports || []).filter((x) => !(v.type === "edit" && target && x.ref === target.ref));
        const terms = v.type !== "edit" && next.length
          ? [...(r.terms || []), { key: req.ref, term: v.nextTerm || (v.termName ? "" : ""), stage: v.stage || null, courses: next }]
          : (r.terms || []);
        return { ...r, reports: [...list, row], cgpa: v.cgpa, cgpaScale: v.scale || "", terms };
      };
      note(v.type === "edit" ? `صُحّح تقرير ${term} في ملفك.` : `سُجّل تقرير ${term} في ملفك: أُنجز ${num(hdone, "ar")} من ${count(hreg, "hour", "ar", { obl: true })}.`,
           v.type === "edit" ? `Your ${term} report was corrected.` : `Your ${term} report was recorded: ${hdone} of ${count(hreg, "hour", "en")} completed.`);
      note(`معدلك التراكمي الآن ${v.cgpa}${v.scale ? " من " + v.scale : ""}.`, `Your cumulative GPA is now ${v.cgpa}${v.scale ? " out of " + v.scale : ""}.`);
      if (tier) note(`معدلك الفصلي ${v.gpa} من ${v.scale || 4} يؤهلك لمكافأة التفوق (${EXCEL_TIERS[tier].ar}). اطلبها من «تعويض»: بدلات، ثم «مكافأة تفوق».`,
                     `Your semester GPA of ${v.gpa} out of ${v.scale || 4} earns the academic excellence reward (${EXCEL_TIERS[tier].en}). Claim it in Compensation: Allowances, then “Academic excellence reward”.`);
      /* This report may be the last thing a waiting transfer needed. */
      if (v.type !== "edit" && state.rec && state.rec.transfer) {
        const reported = new Set([...(state.rec.reports || []).map((x) => x.termKey).filter(Boolean), termKey]);
        advanceTransfer(state, out, note, {}, reported);
      }
      /* A low semester GPA records a warning for that term (one per term, so a
         corrected report updates or clears it rather than adding another). */
      {
        const prev = (state.rec || {}).warnings || [];
        const had = prev.find((w) => w.termKey === termKey);
        const low = lowGpa(v.gpa, v.scale);
        let warnings = prev;
        if (low && !had) warnings = [...prev, { termKey, term, ref: req.ref, date: state.today, gpa: v.gpa, scale: v.scale || "" }];
        else if (low && had) warnings = prev.map((w) => (w === had ? { ...w, gpa: v.gpa, scale: v.scale || "" } : w));
        else if (!low && had && !had.lifted) warnings = prev.filter((w) => w !== had);
        if (warnings !== prev) {
          const active = activeWarnings(warnings).length;
          const dismiss = active >= DISMISS_AT;
          const base = out.rec;
          out.rec = (r) => {
            const x = { ...(base ? base(r) : r), warnings };
            return dismiss
              ? { ...x, transfer: null, stages: (x.stages || []).filter((st) => st.status !== "pending"), status: "ended", endReason: "dismissed", endedAt: state.today, allowance: { state: "stopped", from: state.today, why: "ended" } }
              : x;
          };
          if (low && !had) {
            const m = Number(v.scale) || 4;
            note(`رُصد عليك إنذار دراسي: معدلك الفصلي ${v.gpa} من ${m} دون الحد الأدنى ${m * WARN_BELOW}. الإنذارات الفعّالة: ${num(active, "ar")} من ${num(DISMISS_AT, "ar")}.`,
                 `An academic warning was recorded: your semester GPA of ${v.gpa} out of ${m} is below the minimum of ${m * WARN_BELOW}. Active warnings: ${active} of ${DISMISS_AT}.`);
          } else if (!low && had) {
            note("أُزيل الإنذار الدراسي لهذا الفصل بعد تصحيح المعدل.", "The academic warning for this term was removed after the GPA was corrected.");
          }
          if (dismiss) {
            out.close = true;
            note(`فُصلت من البعثة لبلوغ ${num(DISMISS_AT, "ar")} إنذارات دراسية فعّالة، وأُغلق ملفك.`, `You were dismissed from the scholarship after ${DISMISS_AT} active academic warnings, and your file was closed.`);
            note("توقّف صرف المخصص من اليوم، وسُحبت طلباتك المفتوحة.", "Your allowance stopped from today, and your open requests were withdrawn.");
          } else if (low && !had) {
            note("يمكنك طلب إلغائه من «إلغاء إنذار دراسي».", "You can ask for it to be lifted through “Lift an academic warning”.");
          }
        }
      }
      if (v.type !== "edit" && next.length) note(`سُجّلت ${count(next.length, "course", "ar")} للفصل القادم${v.nextTerm ? " (" + v.nextTerm + ")" : ""}.`, `${count(next.length, "course", "en")} registered for next term${v.nextTerm ? " (" + v.nextTerm + ")" : ""}.`);
      break;
    }
    case "courses":
      note("أُضيفت المواد إلى سجلك الدراسي.", "The courses were added to your academic record.");
      break;
    case "scitrip":
    case "tutoring":
      note("اعتُمد الطلب. يمكنك الآن طلب البدل من خدمة «تعويض» بربطه بهذا الطلب.", "Approved. You can now claim the allowance through Compensation by linking this request.");
      break;
    case "change": {
      const patch = {};
      if (["major", "both", "country"].includes(v.type) && v.major) patch.major = majorOf(v.major);
      if (["uni", "both", "country"].includes(v.type) && v.uni) patch.university = uniOf(v.uni);
      if (v.type === "country" && v.country) patch.country = countryOf(v.country);
      if (v.type === "lang") out.rec = (r) => ({ ...r, institute: v.institute });
      /* A new university waits until you finish at the old one; a major-only
         change (or the same university) applies at once to the current stage. */
      if (patch.university && deferTransfer(req, v, state, patch, out, note)) break;
      if (Object.keys(patch).length) out.user = patch;
      if (patch.university || patch.major) {
        const user = state.user || {};
        out.rec = (r) => ({ ...r, stages: moveStage(user, r, { uni: patch.university, major: patch.major, from: v.startNew, to: v.endCur }) });
      }
      if (patch.major) note(`تخصصك الآن: ${patch.major.ar}.`, `Your major is now ${patch.major.en}.`);
      if (patch.country) note(`دولة دراستك الآن: ${patch.country.ar}، ويُراجَع مخصصك وفق الدولة الجديدة.`, `Your country of study is now ${patch.country.en}; your allowance is reviewed for the new country.`);
      if (v.type === "lang") note(`معهد اللغة الآن: ${v.institute}.`, `Your language institute is now ${v.institute}.`);
      note(`يبدأ العمل بالتغيير من ${d(v.startNew)}.`, `The change takes effect from ${d(v.startNew)}.`);
      break;
    }
    case "repeat":
      out.rec = (r) => ({ ...r, repeat: { from: v.from, to: v.to }, ...(v.grad === "yes" && v.gradDate ? { endDate: v.gradDate } : {}) });
      note(`سُجّلت إعادة السنة من ${d(v.from)} إلى ${d(v.to)}.`, `The repeat year from ${d(v.from)} to ${d(v.to)} was recorded.`);
      if (v.grad === "yes" && v.gradDate) note(`نهاية بعثتك الآن ${d(v.gradDate)}.`, `Your scholarship now ends on ${d(v.gradDate)}.`);
      break;
    case "warning":
      /* The form names the warning by its date; failing a match, the oldest
         active one is lifted. Lifted warnings no longer count towards dismissal. */
      out.rec = (r) => {
        const act = activeWarnings(r.warnings);
        const hit = act.find((w) => w.date === v.wdate) || act[0];
        return { ...r, warningsLifted: [...(r.warningsLifted || []), { ref: req.ref, date: v.wdate }],
          warnings: (r.warnings || []).map((w) => (w === hit ? { ...w, lifted: req.ref } : w)) };
      };
      note("أصبحت حالة الإنذار «غير فعّال».", "The warning is now inactive.");
      break;
    case "studyplan": {
      /* One plan per stage, and the stage is the current university (and degree). */
      const stage = v.stage || null;
      const key = (x) => (x && x.stage ? x.stage.en + "|" + (x.stage.deg || "") : "");
      const mine = stage ? stage.en + "|" + (stage.deg || "") : "";
      const row = { ref: req.ref, stage, system: v.system, from: v.from, to: v.to, hours: v.hours, years: v.years || "" };
      /* Semester changes held in the request apply now, on approval. */
      const edits = v.semEdits || {}, added = (v.newTerms || []).filter((t) => t && t.term);
      out.rec = (r) => {
        const terms = (r.terms || []).map((tm) => (edits["term:" + tm.key] ? { ...tm, ...edits["term:" + tm.key] } : tm));
        return { ...r, plan: [...(r.plan || []).filter((x) => key(x) !== mine), row],
          ...(edits.first ? { firstTerm: edits.first } : {}),
          terms: [...terms, ...added.map((t) => ({ key: t.key, term: t.term, stage: t.stage, from: t.from, to: t.to, courses: t.courses || [] }))] };
      };
      const nEd = Object.keys(edits).length;
      if (nEd) note(`طُبّقت تعديلات ${nEd === 1 ? "فصل واحد" : nEd === 2 ? "فصلين" : count(nEd, "term", "ar")} في سجلك.`, `Changes to ${count(nEd, "term", "en")} were applied to your record.`);
      added.forEach((t) => note(`سُجّل ${t.term} في ${t.stage ? t.stage.ar : ""}: ${count((t.courses || []).length, "course", "ar")}.`,
        `${t.term} was registered at ${t.stage ? t.stage.en : ""}: ${count((t.courses || []).length, "course", "en")}.`));
      /* A tuition guarantee asked for with a new semester: issued if the
         semester starts within three months, declined otherwise (the plan
         itself is still approved), to be requested later. */
      added.filter((t) => t.fg === "yes").forEach((t) => {
        const later = fgOpensOn(t.from, state.today || "");
        if (later) {
          note(`لم يُصدر الضمان المالي لـ${t.term}: يبدأ الفصل بعد أكثر من ثلاثة أشهر. اطلبه من «الضمان المالي» ابتداءً من ${d(later)}.`,
               `The financial guarantee for ${t.term} was declined: the semester starts more than three months from now. Request it from Financial guarantee from ${d(later)}.`);
        } else {
          out.issue.push(["fgAcademic", { ref: req.ref, term: t.term }]);
          note(`صدر الضمان المالي التعليمي لـ${t.term} وأُضيف إلى ملفاتك.`, `The tuition guarantee for ${t.term} was issued and added to your files.`);
        }
      });
      if (added.length && state.rec && state.rec.transfer) {
        const list = stagesOf(state.user || {}, state.rec);
        const ix = (st) => list.findIndex((s) => st && s.uni.en === st.en && (s.status === "pending" || s.status === "current"));
        advanceTransfer(state, out, note, {}, null, added.map((t) => ({ key: t.key, si: ix(t.stage) })));
      }
      const s = stage || B("", "");
      const was = state.plan || null;
      if (v.type === "edit" && was) {
        const sys = (k) => optLabel(svc, "system", { system: k });
        const fmt = { system: (x) => sys(x), from: (x) => B(d(x), d(x)), to: (x) => B(d(x), d(x)), hours: (x) => B(String(x), String(x)), years: (x) => B(String(x || "—"), String(x || "—")) };
        const name = { system: B("نظام الدراسة", "Study system"), from: B("بداية المرحلة", "Stage start"), to: B("نهاية المرحلة", "Stage end"), hours: B("إجمالي الساعات", "Total hours"), years: B("السنوات المعتمدة", "Approved years") };
        let changed = 0;
        Object.keys(fmt).forEach((k) => {
          if (String(v[k] || "") === String(was[k] || "")) return;
          changed++;
          const a = fmt[k](was[k]), b = fmt[k](v[k]);
          note(`${name[k].ar}: ${a.ar} إلى ${b.ar}`, `${name[k].en}: ${a.en} to ${b.en}`);
        });
        /* Only semesters changed: the notes above already say so. */
        if (changed || (!nEd && !added.length))
          note(`اعتمد مشرفك الدراسي تعديل خطتك في ${s.ar}.`, `Your academic advisor approved the change to your plan at ${s.en}.`);
      } else {
        note(`اعتمد مشرفك الدراسي خطة مرحلتك في ${s.ar}.`, `Your academic advisor approved the plan for your stage at ${s.en}.`);
      }
      break;
    }

    /* ------------------------------ scholarship -------------------------- */
    case "companions":
      if (v.type === "add") {
        const people = (v.people || []).filter((p) => p.name);
        out.deps = (list) => [...list, ...people.map((p, i) => ({ id: Date.now() + i, name: p.name, relation: p.relation || "spouse", dob: "" }))];
        note(`أُضيف ${count(people.length, "companion", "ar")} إلى ملفك: ${people.map((p) => p.name).join("، ")}.`, `${count(people.length, "companion", "en")} added to your file: ${people.map((p) => p.name).join(", ")}.`);
        note("يظهرون الآن في الخطابات والتذاكر، ويُراجَع مخصصك وفقهم.", "They now appear in letters and tickets, and your allowance is reviewed for them.");
      } else if (v.type === "end") {
        const gone = names(v.who, deps);
        out.deps = (list) => list.filter((x) => !(v.who || []).includes(String(x.id)));
        note(`أُنهيت العلاقة مع: ${gone.join("، ")} وأُزيلوا من سجل مرافقيك.`, `Relationship ended with ${gone.join(", ")}; they were removed from your companions.`);
      } else if (v.type === "open") {
        const who = names(v.who, deps);
        out.deps = (list) => list.map((x) => ((v.who || []).includes(String(x.id)) ? { ...x, studying: true, institute: v.institute } : x));
        note(`فُتح ملف دراسي للمرافق: ${who.join("، ")} في ${v.institute}.`, `A study file was opened for ${who.join(", ")} at ${v.institute}.`);
      } else {
        out.deps = (list) => [...list.filter((x) => x.relation !== "mahram"), { id: Date.now(), name: v.mname, relation: "mahram", dob: "" }];
        note(`محرمك المسجّل الآن: ${v.mname}.`, `Your registered mahram is now ${v.mname}.`);
      }
      break;
    case "validity":
      out.rec = (r) => ({ ...r, validUntil: v.to });
      if (v.changed === "yes") {
        const place = placePatch(v);
        const user = state.user || {};
        if (place.university && deferTransfer(req, v, state, place, out, note)) {
          const inner = out.rec;
          out.rec = (r) => ({ ...inner(r), validUntil: v.to });
        } else {
          out.user = place;
          out.rec = (r) => ({ ...r, validUntil: v.to, stages: moveStage(user, r, { uni: place.university, major: place.major, from: v.admit }) });
        }
      }
      note(`قرار ابتعاثك ساري حتى ${d(v.to)}.`, `Your scholarship decision is now valid until ${d(v.to)}.`);
      if (v.changed === "yes") note("حُدّثت جهة الدراسة في القرار.", "The place of study on the decision was updated.");
      break;
    case "timing":
      if (v.type === "defer") {
        out.rec = (r) => ({ ...r, deferred: { from: v.from, to: v.to }, allowance: { state: "stopped", from: v.from, until: v.to, why: "defer" } });
        note(`أُجّلت بعثتك من ${d(v.from)} إلى ${d(v.to)}.`, `Your scholarship is deferred from ${d(v.from)} to ${d(v.to)}.`);
        note("يتوقف صرف المخصص خلال فترة التأجيل ويُستأنف بعدها.", "Your allowance is paused during the deferral and resumes after it.");
      } else if (v.type === "start") {
        out.rec = (r) => ({ ...r, startDate: v.from });
        note(`بداية بعثتك الآن ${d(v.from)}.`, `Your scholarship now starts on ${d(v.from)}.`);
      } else {
        out.rec = (r) => ({ ...r, endDate: v.to });
        note(`نهاية بعثتك الآن ${d(v.to)}.`, `Your scholarship now ends on ${d(v.to)}.`);
      }
      break;
    case "upgrade": {
      const s = STAGE_NAME[v.stage] || B("", "");
      const place = placePatch(v);
      out.user = { degree: s, ...place };
      /* The finished degree stays on file as a complete stage; the new degree
         (at the new university, or the same one) is the current stage. */
      const user = state.user || {};
      out.rec = (r) => ({ ...r, endDate: v.to, stages: moveStage(user, r, {
        uni: place.university || (stagesOf(user, r).find((x) => x.status === "current") || {}).uni || user.university,
        major: place.major, degree: s, from: v.from, to: v.from, leave: "complete", force: true,
      }) });
      note(`رُقّيت بعثتك إلى مرحلة ${s.ar}.`, `Your scholarship was upgraded to ${s.en}.`);
      {
        const cur = stagesOf(state.user || {}, state.rec).find((x) => x.status === "current");
        const at = place.university || (cur && cur.uni);
        if (cur && at) note(`أصبحت مرحلتك في ${cur.uni.ar} «مكتملة»، ومرحلتك الحالية الآن ${s.ar} في ${at.ar}.`,
                            `Your stage at ${cur.uni.en} is now marked complete; your current stage is ${s.en} at ${at.en}.`);
      }
      note(`نهاية بعثتك الآن ${d(v.to)}.`, `Your scholarship now ends on ${d(v.to)}.`);
      break;
    }
    case "reopen": {
      const place = placePatch(v);
      out.user = place;
      const user = state.user || {};
      /* The ended scholarship stays on record as incomplete, even when the
         student returns to the same university (a gap year): the restored one
         is a new entry, so My scholarships shows both. */
      out.rec = (r) => {
        const cur = stagesOf(user, r).find((x) => x.status === "current");
        const left = moveStage(user, r, { uni: place.university || (cur && cur.uni), major: place.major, from: v.admit, to: r.endedAt, force: true });
        const stages = left.map((x) => (x.status === "incomplete" && cur && x.uni === cur.uni && x.from === cur.from && !x.why ? { ...x, why: r.endReason || "" } : x));
        return { ...r, status: "active", endedAt: "", endReason: "", allowance: { state: "active" }, stages };
      };
      stageNote(user, state.rec, place.university, "incomplete", note);
      note("أُعيدت عضويتك في البعثة وفُتح ملفك من جديد.", "Your membership was restored and your file reopened.");
      note("استُؤنف صرف المخصص وعادت خدمات الدراسة.", "Your allowance resumes and the study services are open again.");
      break;
    }
    case "separate": {
      const gone = names(v.who, deps);
      out.deps = (list) => list.filter((x) => !(v.who || []).includes(String(x.id)));
      note(`فُصلت بعثة ${gone.join("، ")} عن بعثتك وأُزيلوا من سجل مرافقيك.`, `${gone.join(", ")}'s scholarship was separated from yours; they were removed from your companions.`);
      break;
    }
    case "endstudy":
      out.rec = (r) => ({ ...r, transfer: null, stages: (r.stages || []).filter((x) => x.status !== "pending"), status: "ended", endedAt: v.date, endReason: v.why, allowance: { state: "stopped", from: v.date, why: "ended" } });
      out.close = true;
      note(`أُغلقت بعثتك بتاريخ ${d(v.date)}.`, `Your scholarship closed on ${d(v.date)}.`);
      note("توقّف صرف المخصص من هذا التاريخ، وسُحبت طلباتك المفتوحة.", "Your allowance stopped from that date, and your open requests were withdrawn.");
      note(v.why === "grad"
        ? "ما زال متاحًا لك: تذكرة العودة، التعويضات والفروقات، الخطابات وكشف الحساب."
        : "ما زال متاحًا لك: تذكرة العودة، التعويضات، الخطابات، وطلب «إعادة لعضوية البعثة» إن رغبت في العودة.",
        v.why === "grad"
        ? "Still open to you: your return ticket, compensation and back pay, letters and your statement."
        : "Still open to you: your return ticket, compensation, letters, and “Restore membership” should you wish to come back.");
      break;
    case "cancelNomination":
      out.rec = (r) => ({ ...r, transfer: null, stages: (r.stages || []).filter((x) => x.status !== "pending"), status: "withdrawn", endedAt: state.today, allowance: { state: "stopped", why: "closed" } });
      out.voidDocs = "all"; out.close = true;
      note("سُحب ترشيحك وأُغلق ملفك.", "Your nomination was withdrawn and your file closed.");
      note("أُلغيت رحلة الالتحاق وكل ما صدر لك، وسُحبت طلباتك المفتوحة.", "The journey and everything issued to you were cancelled, and your open requests withdrawn.");
      break;
    case "cancelDecision":
      out.rec = (r) => ({ ...r, transfer: null, stages: (r.stages || []).filter((x) => x.status !== "pending"), status: "cancelled", endedAt: state.today, allowance: { state: "stopped", why: "closed" } });
      out.voidDocs = "all"; out.close = true;
      note("أُلغي قرار ابتعاثك وأُغلق ملفك.", "Your scholarship decision was cancelled and your file closed.");
      note("لم تعد الضمانات والخطابات والتذاكر الصادرة بناءً عليه سارية، وسُحبت طلباتك المفتوحة.", "The guarantees, letters and tickets issued under it are no longer valid, and your open requests were withdrawn.");
      break;

    /* -------------------------------- help ------------------------------- */
    case "appointment":
      out.rec = (r) => ({ ...r, appts: [...(r.appts || []), { ref: req.ref, date: v.date, slot: v.slot, mode: v.mode, topic: v.topic }] });
      note(`تأكّد موعدك يوم ${d(v.date)} الساعة ${v.slot} (${v.mode === "remote" ? "عن بُعد" : "حضوريًا"}).`, `Your appointment is confirmed for ${d(v.date)} at ${v.slot} (${v.mode === "remote" ? "remote" : "in person"}).`);
      break;
    default:
      break;
  }
  return out;
}
