import { AWARD_SAR, assignAward } from "./domain.js";
import { hijriOf } from "../lib/hijri.js";

/* Demo scholarship holder — replaced by the signed-in user at runtime. */
export const DEMO_USER = {
  national_id: "1102345678",
  password: "demo1234",
  name: { ar: "فيصل الحربي", en: "Faisal Alharbi" },
  first: { ar: "فيصل", en: "Faisal" },
  award_sar: AWARD_SAR,
  currency: "USD",
  program: { ar: "برنامج خادم الحرمين الشريفين للابتعاث، مسار إمداد", en: "Custodian of the Two Holy Mosques Scholarship Program, Imdad path" },
  university: { ar: "جامعة نيويورك", en: "New York University" },
  country: { ar: "الولايات المتحدة الأمريكية", en: "United States", flag: "🇺🇸" },
  degree: { ar: "بكالوريوس، علوم الحاسب والاقتصاد", en: "Bachelor's, Computer Science & Economics" },
  major: { ar: "علوم الحاسب والاقتصاد", en: "Computer Science & Economics" },
  startTerm: { ar: "خريف ٢٠٢٦", en: "Fall 2026" },
  external: { nafathVerified: true, qiyas: null, highSchool: null },
  // ---- Editable contact + status (the student's own data) ----
  email: "",
  phone: "",
  maritalStatus: "single",
  emergency: { name: "", phone: "", relation: "father" },
  // ---- Read-only record, from Nafath + the ministry file (matches Safeer's
  //      "تحديث الملف الشخصي" sections). ----
  record: {
    nameAr: { first: "فيصل", father: "عبدالله", grand: "سعيد", family: "الحربي" },
    nameEn: { first: "FAISAL", father: "ABDULLAH", grand: "SAEED", family: "ALHARBI" },
    idIssuer: { ar: "الرياض", en: "Riyadh" },
    gender: { ar: "ذكر", en: "Male" },
    birthPlace: { ar: "الرياض", en: "Riyadh" },
    birthDate: { g: "19/09/2004", h: "05/08/1425" },
    idIssue: { g: "20/12/2023", h: "07/06/1445" },
    idExpiry: { g: "24/10/2028", h: "06/06/1450" },
    insurance: false,
    onDuty: false,
    passport: {
      place: { ar: "بوابة الوزارة، السعودية", en: "Ministry portal, Saudi Arabia" },
      issue: { g: "04/04/2022", h: "03/09/1443" },
      expiry: { g: "04/04/2027", h: "27/10/1448" },
    },
    saudiAddress: { ar: "الرياض، حي النرجس", en: "Riyadh, Al Narjis District" },
  },
};
/* ---- Ported reference data (countries, visa classes, airports) ---- */

/* ---- A new experience ----
   The door asks for a name and, optionally, a university. Everything else on
   the file (ID, award, personal record, passport) is drawn here, so each start
   is a different student with clean state of their own. */
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const pad = (n) => String(n).padStart(2, "0");
const isoAt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (min, max) => new Date(Date.now() - (min + Math.random() * (max - min)) * 86400000);
const plusYears = (d, y) => { const x = new Date(d); x.setFullYear(x.getFullYear() + y); return x; };
const both = (d) => ({ g: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`, h: hijriOf(isoAt(d)) });

/* Paired names for "I'm feeling lucky" when the name box is left empty. */
const LUCKY_NAMES = [
  { ar: ["سارة", "خالد", "محمد", "العتيبي"], en: ["SARAH", "KHALID", "MOHAMMED", "ALOTAIBI"], g: "f" },
  { ar: ["عبدالعزيز", "فهد", "سليمان", "القحطاني"], en: ["ABDULAZIZ", "FAHAD", "SULAIMAN", "ALQAHTANI"], g: "m" },
  { ar: ["نورة", "عبدالله", "إبراهيم", "الشهري"], en: ["NOURA", "ABDULLAH", "IBRAHIM", "ALSHEHRI"], g: "f" },
  { ar: ["يوسف", "أحمد", "علي", "الزهراني"], en: ["YOUSEF", "AHMED", "ALI", "ALZAHRANI"], g: "m" },
  { ar: ["ريم", "سعود", "ناصر", "الدوسري"], en: ["REEM", "SAUD", "NASSER", "ALDOSARI"], g: "f" },
  { ar: ["مازن", "ماجد", "حمد", "الغامدي"], en: ["MAZEN", "MAJED", "HAMAD", "ALGHAMDI"], g: "m" },
  { ar: ["لمى", "عمر", "صالح", "المالكي"], en: ["LAMA", "OMAR", "SALEH", "ALMALKI"], g: "f" },
  { ar: ["راكان", "بندر", "عبدالرحمن", "الشمري"], en: ["RAKAN", "BANDAR", "ABDULRAHMAN", "ALSHAMMARI"], g: "m" },
];
const CITIES = [
  { ar: "الرياض", en: "Riyadh", d: [["النرجس", "Al Narjis"], ["الملقا", "Al Malqa"], ["السليمانية", "Al Sulimaniyah"]] },
  { ar: "جدة", en: "Jeddah", d: [["الروضة", "Al Rawdah"], ["الشاطئ", "Al Shati"], ["أبحر", "Obhur"]] },
  { ar: "الدمام", en: "Dammam", d: [["الفيصلية", "Al Faisaliyah"], ["الشاطئ", "Al Shati"]] },
  { ar: "الخبر", en: "Khobar", d: [["العقربية", "Al Aqrabiyah"], ["الراكة", "Al Rakah"]] },
  { ar: "مكة المكرمة", en: "Makkah", d: [["العزيزية", "Al Aziziyah"], ["الشوقية", "Al Shawqiyah"]] },
  { ar: "المدينة المنورة", en: "Madinah", d: [["قباء", "Quba"], ["العزيزية", "Al Aziziyah"]] },
  { ar: "أبها", en: "Abha", d: [["المنسك", "Al Mansak"], ["الخالدية", "Al Khalidiyah"]] },
  { ar: "بريدة", en: "Buraydah", d: [["الريان", "Al Rayyan"], ["الصفراء", "Al Safra"]] },
  { ar: "تبوك", en: "Tabuk", d: [["المروج", "Al Muruj"], ["السليمانية", "Al Sulimaniyah"]] },
];

/* Split a typed full name into Safeer's four parts: first, father, grandfather,
   family. Short names leave the middle parts empty rather than inventing them. */
function partsOf(full) {
  const w = full.trim().split(/\s+/).filter(Boolean);
  if (w.length <= 1) return { first: w[0] || "", father: "", grand: "", family: "" };
  return { first: w[0], father: w.length > 2 ? w[1] : "", grand: w.length > 3 ? w.slice(2, -1).join(" ") : "", family: w[w.length - 1] };
}
const upperLatin = (p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, /[A-Za-z]/.test(v) ? v.toUpperCase() : v]));

export function newApplicant({ nameAr: typedAr, nameEn: typedEn, university } = {}) {
  const ta = (typedAr || "").trim(), te = (typedEn || "").trim();
  /* Both names, or a drawn pair: half a name would leave the file in one language. */
  const lucky = ta && te ? null : pick(LUCKY_NAMES);
  const join = (a) => a.filter(Boolean).join(" ");
  const title = (w) => w[0] + w.slice(1).toLowerCase();
  const full = lucky ? { ar: join(lucky.ar), en: join(lucky.en.map(title)) } : { ar: ta, en: te };
  const nameAr = lucky ? { first: lucky.ar[0], father: lucky.ar[1], grand: lucky.ar[2], family: lucky.ar[3] } : partsOf(ta);
  const nameEn = lucky ? { first: lucky.en[0], father: lucky.en[1], grand: lucky.en[2], family: lucky.en[3] } : upperLatin(partsOf(te));
  const female = lucky ? lucky.g === "f" : Math.random() < 0.5;

  const born = daysAgo(18 * 365, 24 * 365);
  const idIssue = daysAgo(60, 3 * 365);
  const passIssue = daysAgo(30, 3.5 * 365);
  const city = pick(CITIES), home = pick(CITIES), district = pick(home.d);
  const { password, ...base } = DEMO_USER;
  const award = assignAward(university);

  return {
    ...base,
    /* A new national ID every time: progress is stored under it, so a reused
       one would hand this person somebody else's file. */
    national_id: "1" + String(Math.floor(Math.random() * 1e9)).padStart(9, "0"),
    name: full,
    first: { ar: nameAr.first || full.ar, en: full.en.split(" ")[0] || full.en },
    ...award,
    external: { nafathVerified: true, qiyas: null, highSchool: null },
    email: "", phone: "", maritalStatus: "single",
    emergency: { name: "", phone: "", relation: "father" },
    record: {
      nameAr, nameEn,
      idIssuer: { ar: city.ar, en: city.en },
      gender: female ? { ar: "أنثى", en: "Female" } : { ar: "ذكر", en: "Male" },
      birthPlace: { ar: city.ar, en: city.en },
      birthDate: both(born),
      idIssue: both(idIssue),
      idExpiry: both(plusYears(idIssue, 5)),
      insurance: false,
      onDuty: false,
      passport: {
        place: { ar: "بوابة الوزارة، السعودية", en: "Ministry portal, Saudi Arabia" },
        issue: both(passIssue),
        expiry: both(plusYears(passIssue, 5)),
      },
      saudiAddress: { ar: `${home.ar}، حي ${district[0]}`, en: `${home.en}, ${district[1]}` },
    },
  };
}
