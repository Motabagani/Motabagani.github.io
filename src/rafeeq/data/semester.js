export const SEM_SYSTEMS = [
  { k: "semester",  ar: "فصلي (سمستر)",   en: "Semester" },
  { k: "trimester", ar: "ثلاثي (ترمستر)",  en: "Trimester" },
  { k: "quarter",   ar: "ربعي (كوارتر)",   en: "Quarter" },
  { k: "yearly",    ar: "سنوي",            en: "Yearly" },
];
export const TERM_ORDINALS = [
  { k: "1", ar: "الفصل الأول",  en: "1st term" },
  { k: "2", ar: "الفصل الثاني", en: "2nd term" },
  { k: "3", ar: "الفصل الثالث", en: "3rd term" },
  { k: "4", ar: "الفصل الرابع", en: "4th term" },
];

export const semValidate = d => {
  const e = [];
  if (!d.semStart) e.push("semStart");
  if (!d.semEnd || (d.semStart && d.semEnd <= d.semStart)) e.push("semEnd");
  return e;
};
/* The academic year comes off the start date — nobody types it. */
export const semYearOf = d => ((d && d.semStart) || "").slice(0, 4) || String((d && d.semYear) || "");

/* Safeer's course registration (تفاصيل نظام الدراسة > تسجيل المواد): a period
   (which year, or which semester, of the stage), whether it is the graduation
   period, its start and end dates, then its courses. The period is a year in an
   annual system and a semester otherwise. */
const ORD_M = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر"];
const ORD_F = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة"];
const ORD_EN = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th"];
export const periodUnit = (system) => (system === "annual" ? "year" : "semester");
/* Semesters are numbered within the academic year, 1st to 4th (quarters
   have four); the year itself comes from the dates. Annual systems number
   their years against the approved count. */
export function periodOptions(system, count) {
  const year = periodUnit(system) === "year";
  const n = year ? Math.min(Math.max(Number(count) || 4, 1), 10) : 4;
  return Array.from({ length: n }, (_, i) => ({
    k: String(i + 1),
    ar: year ? `السنة ${ORD_F[i]}` : `الفصل ${ORD_M[i]}`,
    en: `${ORD_EN[i]} ${year ? "year" : "semester"}`,
  }));
}
/* The academic year a period falls in, from its dates: a start from August
   on belongs to that year and the next (2026–2027); earlier in the calendar
   year, to the one before and that one (2025–2026). */
export const academicYearOf = (startIso, lang) => {
  const s = String(startIso || "");
  if (!/^\d{4}-\d{2}/.test(s)) return "";
  const y = Number(s.slice(0, 4)), m = Number(s.slice(5, 7));
  const a = m >= 8 ? y : y - 1;
  const txt = `${a}-${a + 1}`;
  return lang === "ar" ? txt.replace(/[0-9]/g, (x) => "٠١٢٣٤٥٦٧٨٩"[+x]) : txt;
};
export const periodLabel = (d, lang) => {
  const st = (d && d.stage) || {};
  /* Older files may hold a 5th-8th semester; still name them. */
  const k = Number(d && d.semTerm);
  if (!(k >= 1 && k <= 10)) return "";
  const yr = periodUnit(st.system) === "year";
  const o = { ar: yr ? `السنة ${ORD_F[k - 1]}` : `الفصل ${ORD_M[k - 1]}`, en: `${ORD_EN[k - 1]} ${yr ? "year" : "semester"}` };
  const y = academicYearOf(d && d.semStart, lang);
  return y ? `${o[lang]}${lang === "ar" ? "، " : ", "}${y}` : o[lang];
};
/* A period is "there" once it has its number and its dates. */
export const hasSemester = (d) => !!(d && d.semStart);
export const semConfirmValidate = (d) => {
  const e = [];
  if (!d.semTerm) e.push("semTerm");
  if (!d.semGrad) e.push("semGrad");
  if (!d.semStart) e.push("semStart");
  if (!d.semEnd || (d.semStart && d.semEnd <= d.semStart)) e.push("semEnd");
  if (!e.length && !d.semConfirmed) e.push("semConfirm");
  return e;
};

/* A tuition guarantee (FG) is issued for a semester that starts within three
   months; further out, it has to be requested later. Returns the first day it
   can be asked for, or "" when it can be asked for now. */
export function fgOpensOn(startIso, todayIso) {
  if (!startIso) return "";
  const d = new Date(startIso + "T00:00:00");
  d.setMonth(d.getMonth() - 3);
  const opens = d.toISOString().slice(0, 10);
  return opens > todayIso ? opens : "";
}

/* ---- dates that must not clash --------------------------------------------
   Two ranges clash if they share a day: a semester ending on the 15th and the
   next starting on the 15th overlap. Dates are ISO strings, so they compare
   as text. */
export const rangesOverlap = (a, b) => !!(a && b && a.from && a.to && b.from && b.to) && a.from <= b.to && b.from <= a.to;
/* The first range in `others` that clashes with `range`, or null. */
export const clashWith = (range, others) => (others || []).find((o) => rangesOverlap(range, o)) || null;
/* Is `range` inside `outer` (both ends)? An outer range with a missing end
   doesn't limit that side. */
export const insideRange = (range, outer) => !outer
  || ((!outer.from || !range.from || range.from >= outer.from) && (!outer.to || !range.to || range.to <= outer.to));
