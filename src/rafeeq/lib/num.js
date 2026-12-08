/* Arabic-Indic digit rendering. */
const AR_DIGITS = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
export const num = (n, lang) => lang === "ar" ? String(n).replace(/[0-9]/g, d => AR_DIGITS[+d]) : String(n);

/* The inverse: fold Arabic-Indic (٠-٩) and Persian (۰-۹) digits back to ASCII.
   Arabic keyboards produce these, and every validator, mask and stored value
   expects 0-9 — without this, typing ٢٢١١ into a numeric field matches \D and
   gets silently deleted. Call it before any digit filtering. */
export const toLatinDigits = (s) => String(s == null ? "" : s)
  .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
  .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0));

/* Convenience for the common "digits only" input: normalise, then strip. */
export const digitsOnly = (s, max) => {
  const out = toLatinDigits(s).replace(/\D/g, "");
  return max ? out.slice(0, max) : out;
};

/* Counting, the Arabic way: 1 and 2 take no digit (مادة واحدة، مادتان);
   3 to 10 take the plural (٣ مواد); 11 to 99 the singular (١١ مادة, with
   tanween where the noun takes it: ١١ يومًا); 100, 200… the plain singular
   (١٠٠ يوم), and 103, 111… follow their last two digits. `obl` gives the
   dual after a preposition or in idafa (خلال ساعتين). English: 1 course, 2 courses. */
const NOUNS = {
  course:    { one: "مادة واحدة", two: "مادتان", two2: "مادتين", few: "مواد", many: "مادة", en: ["course", "courses"] },
  hour:      { one: "ساعة واحدة", two: "ساعتان", two2: "ساعتين", few: "ساعات", many: "ساعة", en: ["hour", "hours"] },
  term:      { one: "فصل واحد", two: "فصلان", two2: "فصلين", few: "فصول", many: "فصلًا", gen: "فصل", en: ["term", "terms"] },
  step:      { one: "خطوة واحدة", two: "خطوتان", two2: "خطوتين", few: "خطوات", many: "خطوة", en: ["step", "steps"] },
  payment:   { one: "عملية واحدة", two: "عمليتان", two2: "عمليتين", few: "عمليات", many: "عملية", en: ["payment", "payments"] },
  day:       { one: "يوم واحد", two: "يومان", two2: "يومين", few: "أيام", many: "يومًا", gen: "يوم", en: ["day", "days"] },
  month:     { one: "شهر واحد", two: "شهران", two2: "شهرين", few: "أشهر", many: "شهرًا", gen: "شهر", en: ["month", "months"] },
  year:      { one: "سنة واحدة", two: "سنتان", two2: "سنتين", few: "سنوات", many: "سنة", en: ["year", "years"] },
  companion: { one: "مرافق واحد", two: "مرافقان", two2: "مرافقَين", few: "مرافقين", many: "مرافقًا", gen: "مرافق", en: ["companion", "companions"] },
  service:   { one: "خدمة واحدة", two: "خدمتان", two2: "خدمتين", few: "خدمات", many: "خدمة", en: ["service", "services"] },
  document:  { one: "وثيقة واحدة", two: "وثيقتان", two2: "وثيقتين", few: "وثائق", many: "وثيقة", en: ["document", "documents"] },
};
NOUNS.credit = { ...NOUNS.hour, en: ["credit", "credits"] };
export function count(n, noun, lang, opts = {}) {
  const x = NOUNS[noun];
  const v = Math.max(0, Math.round(Number(n) || 0));
  if (lang !== "ar") return `${v} ${x.en[v === 1 ? 0 : 1]}`;
  if (v === 1) return x.one;
  if (v === 2) return opts.obl ? x.two2 : x.two;
  const r = v % 100;
  const word = r >= 3 && r <= 10 ? x.few : r >= 11 ? x.many : (x.gen || x.many);
  return `${num(v, "ar")} ${word}`;
}
