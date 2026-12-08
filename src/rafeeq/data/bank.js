/* Bank details, by the country the account is in.

   The allowance is sent from Saudi Arabia as an international transfer, so
   each country asks for what a transfer into it needs: the local routing
   details (ABA, sort code, transit, BSB-style codes, CNAPS…) and the bank's
   SWIFT/BIC, or an IBAN where the country uses one. Every study country is
   here, plus Saudi Arabia for a home account. One schema drives both the
   start-of-study step and the "Update bank details" service. */
import { toLatinDigits } from "../lib/num.js";

const B = (ar, en) => ({ ar, en });
const digits = (v) => toLatinDigits(v).replace(/\D/g, "");
const compact = (v) => toLatinDigits(v).replace(/[\s-]/g, "").toUpperCase();

/* IBAN: country prefix, length, and the mod-97 check every IBAN carries. */
export function ibanOk(v, cc, len) {
  const s = compact(v);
  if (!new RegExp(`^${cc}\\d{2}[A-Z0-9]+$`).test(s) || s.length !== len) return false;
  const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (ch) => String(ch.charCodeAt(0) - 55));
  let m = 0;
  for (const d of r) m = (m * 10 + Number(d)) % 97;
  return m === 1;
}
const bicOk = (v) => /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(compact(v));

/* The field library. `len` = exact digits, `min`/`max` = digit range. */
const LIB = {
  bank:       { label: B("اسم البنك", "Bank name") },
  branch:     { label: B("اسم الفرع", "Branch name") },
  holder:     { label: B("اسم صاحب الحساب كما في البنك", "Account holder, as the bank has it"), ltr: true },
  holderKana: { label: B("اسم صاحب الحساب بالكاتاكانا", "Account holder in katakana"), ph: "ヤマダ タロウ",
                check: (v) => /^[゠-ヿ･-ﾟ\s・ー]+$/.test(v) },
  aba:        { label: B("رقم التوجيه ABA", "ABA routing number"), len: 9, ph: B("٩ أرقام", "9 digits") },
  sort:       { label: B("رمز الفرع (Sort code)", "Sort code"), len: 6, ph: "12-34-56" },
  inst:       { label: B("رقم المؤسسة", "Institution number"), len: 3, ph: B("٣ أرقام", "3 digits") },
  transit:    { label: B("رقم الفرع (Transit)", "Transit number"), len: 5, ph: B("٥ أرقام", "5 digits") },
  cnaps:      { label: B("رمز CNAPS للفرع", "CNAPS code"), len: 12, ph: B("١٢ رقمًا", "12 digits") },
  bankCode:   { label: B("رمز البنك", "Bank code") },
  branchCode: { label: B("رمز الفرع", "Branch code") },
  acct:       { label: B("رقم الحساب", "Account number") },
  acctType:   { label: B("نوع الحساب", "Account type"), kind: "select" },
  iban:       { label: B("رقم الآيبان IBAN", "IBAN") },
  bic:        { label: B("رمز السويفت SWIFT / BIC", "SWIFT / BIC code"), ph: "CHASUS33", check: bicOk },
};
const US_TYPES = [{ v: "checking", ar: "جاري (Checking)", en: "Checking" }, { v: "savings", ar: "توفير (Savings)", en: "Savings" }];
const JP_TYPES = [{ v: "futsu", ar: "عادي (普通)", en: "Ordinary (普通)" }, { v: "toza", ar: "جاري (当座)", en: "Current (当座)" }];

export const BANK_COUNTRIES = [
  { code: "US", ar: "الولايات المتحدة", en: "United States", fields: [
    { k: "bank" }, { k: "holder" }, { k: "aba" }, { k: "acct", min: 4, max: 17 }, { k: "acctType", opts: US_TYPES }, { k: "bic" }] },
  { code: "GB", ar: "المملكة المتحدة", en: "United Kingdom", fields: [
    { k: "bank" }, { k: "holder" }, { k: "sort" }, { k: "acct", len: 8, ph: B("٨ أرقام", "8 digits") },
    { k: "iban", cc: "GB", ilen: 22, ph: "GB29 NWBK 6016 1331 9268 19" }, { k: "bic", ph: "NWBKGB2L" }] },
  { code: "CA", ar: "كندا", en: "Canada", fields: [
    { k: "bank" }, { k: "holder" }, { k: "inst" }, { k: "transit" }, { k: "acct", min: 7, max: 12 }, { k: "bic", ph: "ROYCCAT2" }] },
  { code: "CN", ar: "الصين", en: "China", fields: [
    { k: "bank" }, { k: "branch" }, { k: "holder" }, { k: "acct", min: 12, max: 19 }, { k: "cnaps" }, { k: "bic", ph: "BKCHCNBJ" }] },
  { code: "CH", ar: "سويسرا", en: "Switzerland", fields: [
    { k: "bank" }, { k: "holder" }, { k: "iban", cc: "CH", ilen: 21, ph: "CH93 0076 2011 6238 5295 7" }, { k: "bic", ph: "UBSWCHZH80A" }] },
  { code: "FR", ar: "فرنسا", en: "France", fields: [
    { k: "bank" }, { k: "holder" }, { k: "iban", cc: "FR", ilen: 27, ph: "FR14 2004 1010 0505 0001 3M02 606" }, { k: "bic", ph: "BNPAFRPP" }] },
  { code: "SG", ar: "سنغافورة", en: "Singapore", fields: [
    { k: "bank" }, { k: "holder" }, { k: "bankCode", len: 4, ph: B("٤ أرقام", "4 digits") }, { k: "branchCode", len: 3, ph: B("٣ أرقام", "3 digits") },
    { k: "acct", min: 7, max: 14 }, { k: "bic", ph: "DBSSSGSG" }] },
  { code: "JP", ar: "اليابان", en: "Japan", fields: [
    { k: "bank" }, { k: "holder" }, { k: "holderKana" }, { k: "bankCode", len: 4, ph: B("٤ أرقام", "4 digits") },
    { k: "branchCode", len: 3, ph: B("٣ أرقام", "3 digits") }, { k: "acctType", opts: JP_TYPES }, { k: "acct", len: 7, ph: B("٧ أرقام", "7 digits") },
    { k: "bic", ph: "BOTKJPJT" }] },
  { code: "SA", ar: "المملكة العربية السعودية", en: "Saudi Arabia", fields: [
    { k: "bank" }, { k: "holder" }, { k: "iban", cc: "SA", ilen: 24, ph: "SA03 8000 0000 6080 1016 7519" }] },
];

/* The study country's code → the bank list's code (the UK is GB here). */
const STUDY_TO_BANK = { UK: "GB" };
export const bankCountryOf = (code) => {
  const c = STUDY_TO_BANK[code] || code;
  return BANK_COUNTRIES.some((x) => x.code === c) ? c : "US";
};

/* The fields for a country, with labels, placeholders and checks resolved. */
export function bankFields(code) {
  const c = BANK_COUNTRIES.find((x) => x.code === code) || BANK_COUNTRIES[0];
  return c.fields.map((f) => {
    const base = { ...LIB[f.k], ...f };
    const numeric = ["aba", "sort", "inst", "transit", "cnaps", "bankCode", "branchCode", "acct"].includes(f.k);
    let check = base.check;
    if (numeric) {
      check = (v) => {
        const d = digits(v);
        if (base.len) return d.length === base.len;
        return d.length >= (base.min || 1) && d.length <= (base.max || 34);
      };
    }
    if (f.k === "iban") check = (v) => ibanOk(v, f.cc, f.ilen);
    const ph = !base.ph ? "" : typeof base.ph === "string" ? base.ph : base.ph;
    const range = numeric && !base.len && base.min ? B(`من ${base.min} إلى ${base.max} رقمًا`, `${base.min} to ${base.max} digits`) : null;
    return { ...base, numeric, ltr: base.ltr || numeric || ["iban", "bic", "holder"].includes(f.k), check, ph: ph || range || "" };
  });
}

/* Which fields are missing or malformed. */
export function bankErrors(code, values) {
  const out = {};
  bankFields(code).forEach((f) => {
    const v = String((values || {})[f.k] || "").trim();
    if (!v) out[f.k] = "req";
    else if (f.check && !f.check(v)) out[f.k] = "format";
  });
  return out;
}

/* The last four of whatever identifies the account, for the statement. */
export const bankTail = (values) => {
  const s = compact((values || {}).iban || (values || {}).acct || "");
  return s.slice(-4);
};
