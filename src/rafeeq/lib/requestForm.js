/* ============================================================================
   REQUEST FORM RULES — what a service form is missing, how a filled value
   reads back, and the wording of each error. Pure functions with no browser or
   JSX imports, so the website and the native app (rafeeq-app) run the very
   same checks on the very same catalogue (data/catalog.js).
   ========================================================================== */
import { bankErrors } from "../data/bank.js";
import { visibleFields, visibleFiles, optionsOf } from "../data/catalog.js";
import { isoOf, isoToDmy } from "./dates.js";
import { daysBetween } from "./hijri.js";
import { rangesOverlap } from "../data/semester.js";
import { cLabel } from "../data/countries.js";
import { UNIS, MAJORS } from "../data/domain.js";
import { aptByCode, cityLabel } from "../data/airports.js";
import { count } from "./num.js";

const B2 = (ar, en) => ({ ar, en });
const empty = (v) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);

export const todayIso = () => { const n = new Date(); return isoOf(n.getFullYear(), n.getMonth(), n.getDate()); };
export const isoFromMs = (ms) => { const n = new Date(ms); return isoOf(n.getFullYear(), n.getMonth(), n.getDate()); };

const ERR = {
  req:    ["هذا الحقل مطلوب", "This is required"],
  rows:   ["أكمل بيانات كل صف أو احذفه", "Complete each row, or remove it"],
  order:  ["يجب أن يكون بعد تاريخ البداية", "Must be after the start date"],
  span:   ["المدة تتجاوز الحد المسموح", "That is longer than allowed"],
  future: ["اختر تاريخًا قادمًا", "Choose a date in the future"],
  past:   ["اختر تاريخًا سابقًا", "Choose a date in the past"],
  num:    ["أدخل رقمًا صحيحًا", "Enter a valid number"],
  max:    ["أعلى من مقياس المعدل", "Higher than the GPA scale"],
  format: ["الصيغة غير صحيحة، راجع الرقم", "That doesn't look right, check it"],
};
export const errText = (code, lang) => (code && typeof code === "object" && code.msg
  ? code.msg[lang === "ar" ? "ar" : "en"]
  : (ERR[code] || ERR.req)[lang === "ar" ? 0 : 1]);

export function validateRequest(svc, values, files, ctx) {
  const errs = {};
  const today = todayIso();
  visibleFields(svc, values).forEach((f) => {
    if (["sec", "info", "calc", "stage", "semesters", "note"].includes(f.type)) return;
    const v = values[f.k];
    if (f.type === "bank") {
      const e = bankErrors(values.country, values);
      if (Object.keys(e).length) errs[f.k] = e;
      return;
    }
    if (f.type === "grades") {
      const rows = v || [];
      if (!rows.length) errs[f.k] = "req";
      else if (rows.some((r) => !String(r.grade || "").trim())) errs[f.k] = "rows";
      return;
    }
    if (f.type === "list") {
      const rows = (v || []).filter((r) => (f.cols || []).some((c) => !empty(r[c.k])));
      if (rows.length < (f.min || 0)) { errs[f.k] = "req"; return; }
      if (rows.some((r) => (f.cols || []).some((c) => !c.opt && empty(r[c.k])))) errs[f.k] = "rows";
      return;
    }
    if (empty(v)) { if (!f.opt) errs[f.k] = "req"; return; }
    if (f.type === "date") {
      if (f.future && v < today) errs[f.k] = "future";
      if (f.past && v > today) errs[f.k] = "past";
      if (f.after && values[f.after] && v < values[f.after]) errs[f.k] = "order";
      const cap = f.maxSpan && f.maxSpan(values);
      if (cap && f.after && values[f.after] && daysBetween(values[f.after], v) > cap) errs[f.k] = "span";
    }
    if ((f.type === "num" || f.type === "money") && !(Number(v) >= 0)) errs[f.k] = "num";
    else if (f.maxOf && f.maxOf(values) > 0 && Number(v) > f.maxOf(values)) errs[f.k] = "max";
  });
  visibleFiles(svc, values).forEach((f) => { if (!f.opt && !(files || {})[f.k]) errs["file:" + f.k] = "req"; });
  if (ctx) {
    /* Service-specific date rules (a study plan's stage has to hold its semesters). */
    const more = svc.check ? svc.check(values, ctx) : null;
    Object.entries(more || {}).forEach(([k, e]) => { if (!errs[k]) errs[k] = e; });
    /* A period that overlaps one already asked for (in progress or approved). */
    const o = svc.overlap;
    if (o && (!o.when || o.when(values))) {
      const span = (x) => ({ from: x[o.from] || "", to: x[o.to] || x[o.from] || "" });
      const mine = span(values);
      const hit = mine.from && (ctx.reqs || []).find((r) => r.svc === svc.id && ["review", "approved"].includes(r.status)
        && (!o.when || o.when(r.values || {})) && (!o.same || o.same(values, r.values || {})) && rangesOverlap(mine, span(r.values || {})));
      if (hit && !errs[o.to] && !errs[o.from]) {
        const h = span(hit.values);
        errs[values[o.to] ? o.to : o.from] = { msg: B2(
          `تتداخل هذه الفترة مع طلبك ${hit.ref} (${isoToDmy(h.from)} إلى ${isoToDmy(h.to)}). اختر أيامًا لم تُطلب من قبل.`,
          `This period overlaps your request ${hit.ref} (${isoToDmy(h.from)} to ${isoToDmy(h.to)}). Choose days you haven't already asked for.`) };
      }
    }
  }
  return errs;
}

/* A field's stored value, as a person would read it. */
export function displayValue(f, values, lang, ctx) {
  const v = values[f.k];
  /* The semesters this request registers or edits (held in newTerms / semEdits). */
  if (f.type === "semesters") {
    const ar = lang === "ar";
    const rows = (values.newTerms || []).filter((t) => t && t.term).map((t) => {
      const at = t.stage ? (ar ? t.stage.ar : t.stage.en) : "";
      return `${t.term}${at ? (ar ? "، " : ", ") + at : ""}: ${count((t.courses || []).length, "course", lang)}`;
    });
    const nEd = Object.keys(values.semEdits || {}).length;
    if (nEd) rows.push(ar ? `تعديل ${count(nEd, "term", "ar")}` : `Changes to ${count(nEd, "term", "en")}`);
    return rows.join("\n");
  }
  if (empty(v)) return "";
  const pick = (list, val) => { const x = list.find((y) => y.v === val); return x ? x[lang] : String(val); };
  switch (f.type) {
    case "cards": case "select": case "radio": return pick(optionsOf(f, values), v);
    case "excel": return values.xlabel || String(v);
    case "companions": return (v || []).map((id) => (id === "self" ? (lang === "ar" ? "أنا" : "Me") : ((ctx.dependents || []).find((d) => String(d.id) === String(id)) || {}).name || "")).filter(Boolean).join(lang === "ar" ? "، " : ", ");
    case "reqlink": { const r = (ctx.reqs || []).find((x) => x.id === v); return r ? r.ref : ""; }
    case "money": return Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 });
    case "date": return isoToDmy(v);
    case "regterm": return values.termName || String(v);
    case "grades": return (v || []).map((c) => `${c.name}${c.code ? " (" + c.code + ")" : ""}: ${c.grade || "—"}`).join("\n");
    case "stage": return v && typeof v === "object" ? (v[lang] || v.en || "") : String(v);
    case "country": return cLabel(v, lang);
    case "uni": { const u = UNIS.find((x) => x.en === v); return u ? u[lang] : String(v); }
    case "major": { const m = MAJORS.find((x) => x.en === v); return m ? m[lang] : String(v); }
    case "airport": { const a = aptByCode(v); return a ? `${cityLabel(a, lang)} (${a.i})` : String(v); }
    case "list": return (v || []).map((r) => (f.cols || []).map((c) => {
      if (c.type === "select") { const o = (c.opts || []).find((y) => y.v === r[c.k]); return o ? o[lang] : ""; }
      return r[c.k];
    }).filter(Boolean).join(", ")).join("\n");
    default: return String(v);
  }
}
