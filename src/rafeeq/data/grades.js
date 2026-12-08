/* Course grades in an academic report.

   The student says first how the university grades (letters, or numbers out
   of 100 / 20 / 10), then picks each course's grade from a list that also
   holds the outcomes that aren't a mark: pass, fail, withdrawal, late drop,
   incomplete… `done` says whether the course's credits count as completed. */
const B = (ar, en) => ({ ar, en });

export const GRADE_TYPES = [
  { v: "letter", ...B("حرفية (A، B، C…)", "Letters (A, B, C…)") },
  { v: "numeric", ...B("رقمية", "Numbers") },
];
export const GRADE_MAX = [
  { v: "100", ...B("من ١٠٠", "Out of 100") },
  { v: "20", ...B("من ٢٠", "Out of 20") },
  { v: "10", ...B("من ١٠", "Out of 10") },
];

const LETTERS = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F"];

/* Outcomes that aren't a mark, in both grading systems. */
export const SPECIAL = [
  { v: "P",  ...B("ناجح (Pass)", "Pass"), done: true },
  { v: "NP", ...B("راسب (Fail)", "Fail (no pass)"), done: false },
  { v: "S",  ...B("مُرضٍ", "Satisfactory"), done: true },
  { v: "U",  ...B("غير مُرضٍ", "Unsatisfactory"), done: false },
  { v: "I",  ...B("غير مكتمل", "Incomplete"), done: false },
  { v: "IP", ...B("قيد الدراسة", "In progress"), done: false },
  { v: "W",  ...B("انسحاب", "Withdrawal"), done: false },
  { v: "LW", ...B("انسحاب متأخر", "Late withdrawal"), done: false },
  { v: "WF", ...B("انسحاب مع رسوب", "Withdrawn failing"), done: false },
  { v: "DR", ...B("حذف المادة", "Dropped"), done: false },
  { v: "LD", ...B("حذف متأخر", "Late drop"), done: false },
  { v: "AU", ...B("مستمع", "Audit"), done: false },
  { v: "TR", ...B("ساعات معادلة", "Transfer credit"), done: true },
  { v: "NR", ...B("لم تُرصد بعد", "Not reported yet"), done: false },
];

const fmt = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1));

/* The choices for one course's grade, as Select options. */
export function gradeOptions(type, max, lang) {
  const ar = lang === "ar";
  const special = SPECIAL.map((s) => ({ v: s.v, label: `${s.v}: ${s[lang]}`, group: ar ? "حالات أخرى" : "Other outcomes" }));
  if (type === "numeric") {
    const m = Number(max) || 100;
    const step = m === 100 ? 1 : 0.5;
    const marks = [];
    for (let x = m; x >= 0; x -= step) marks.push({ v: fmt(x), label: `${fmt(x)} / ${m}`, group: ar ? "الدرجة" : "Mark" });
    return [...marks, ...special];
  }
  return [...LETTERS.map((g) => ({ v: g, label: g, group: ar ? "التقدير" : "Letter grade" })), ...special];
}

/* Do this course's credits count as completed? Letters pass unless F;
   numbers pass at half the maximum or more. */
export function gradeDone(grade, type, max) {
  const g = String(grade || "").trim().toUpperCase();
  if (!g) return false;
  const sp = SPECIAL.find((s) => s.v === g);
  if (sp) return sp.done;
  if (g === "F" || g === "FAIL") return false;
  if (type === "numeric" || /^\d+(\.\d+)?$/.test(g)) return Number(g) >= (Number(max) || 100) / 2;
  return true;
}

/* An older report has no grade type: numbers mean numeric. */
export const gradeTypeOf = (values) => values.gtype
  || ((values.grades || []).some((c) => /^\d+(\.\d+)?$/.test(String(c.grade || ""))) ? "numeric" : "letter");
