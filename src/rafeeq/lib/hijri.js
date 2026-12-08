import { parseIso } from "./dates.js";
import { num, count } from "./num.js";

/* Safeer makes the student type every date twice — once Gregorian, once Hijri.
   Here the student picks one date and the Umm al-Qura equivalent is worked out
   for them, so the two can never disagree. */
let fmt = null;
function formatter() {
  if (fmt !== null) return fmt;
  try {
    fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "2-digit", month: "2-digit", year: "numeric" });
  } catch { fmt = false; }
  return fmt;
}

export function hijriOf(iso) {
  const p = parseIso(iso);
  const f = formatter();
  if (!p || !f) return "";
  try {
    const parts = f.formatToParts(new Date(p.y, p.m, p.d));
    const get = (k) => (parts.find((x) => x.type === k) || {}).value || "";
    return `${get("day")}/${get("month")}/${get("year").replace(/\D/g, "")}`;
  } catch { return ""; }
}

/* "05/08/1447 هـ" — digits follow the interface language. */
export const hijriLabel = (iso, lang) => {
  const h = hijriOf(iso);
  return h ? `${num(h, lang)} ${lang === "ar" ? "هـ" : "AH"}` : "";
};

/* Whole days between two ISO dates, inclusive of neither end. */
export function daysBetween(a, b) {
  const pa = parseIso(a), pb = parseIso(b);
  if (!pa || !pb) return null;
  return Math.round((new Date(pb.y, pb.m, pb.d) - new Date(pa.y, pa.m, pa.d)) / 86400000);
}

/* A span in plain words: "3 months, 12 days". */
export function spanLabel(a, b, lang) {
  const d = daysBetween(a, b);
  if (d === null || d < 0) return "";
  const y = Math.floor(d / 365), m = Math.floor((d % 365) / 30), dd = (d % 365) % 30;
  const ar = lang === "ar";
  const bits = [];
  if (y) bits.push(ar ? count(y, "year", lang) : `${y} yr`);
  if (m) bits.push(ar ? count(m, "month", lang) : `${m} mo`);
  if (dd || !bits.length) bits.push(ar ? count(dd, "day", lang) : `${dd} d`);
  return bits.join(ar ? " و" : ", ");
}
