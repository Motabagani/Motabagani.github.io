import { BANK_COUNTRIES, bankCountryOf } from "./bank.js";
import { COUNTRY, UNIS } from "./domain.js";
import { GRADE_TYPES, GRADE_MAX } from "./grades.js";
import { insideRange } from "./semester.js";
import { isoToDmy } from "../lib/dates.js";
/* ============================================================================
   SERVICE CATALOGUE — every request a student can make once nominated.

   Source: the Safeer2 student guide ("دليل المستخدم – بوابة الطالب"), from
   "الإجراءات بعد ترشيحك" onward. Each Safeer service is described here as data
   — its request types, fields, attachments and approval stages — and one form
   engine renders them all, so a service is a few lines, not a screen.

   What changed against Safeer, deliberately:
     · grouped by what the student is trying to do, not by ministry department
     · the five "change …" services are one flow; ticket request + booking too
     · the wall of terms is a three-line "what this does" and one declaration
     · one date per field — the Hijri equivalent is worked out, not retyped
   ========================================================================== */

const B = (ar, en) => ({ ar, en });
const o = (v, ar, en, x) => ({ v, ar, en, ...(x || {}) });
const F = (k, type, ar, en, x) => ({ k, type, label: B(ar, en), ...(x || {}) });

/* The universities a "uni" field lists. A field with `inCountry` lists only
   those in that country, never the one the student is at now; "" means the
   country isn't chosen yet (nothing to list). Without it, every university. */
export function unisFor(f, values, user) {
  if (!f || !f.inCountry) return UNIS;
  const ctry = f.inCountry(values || {}, user || {});
  if (!ctry) return [];
  const code = Object.keys(COUNTRY).find((k) => COUNTRY[k].en === ctry);
  const here = user && user.university && user.university.en;
  return code ? UNIS.filter((u) => u.c === code && u.en !== here) : [];
}
const sec = (ar, en, x) => ({ type: "sec", label: B(ar, en), ...(x || {}) });
const file = (k, ar, en, opt) => ({ k, label: B(ar, en), opt: !!opt });
/* The study-system part of a plan, and whether an edit touched it. */
const PLAN_KEYS = ["system", "from", "to", "hours", "years"];
const planChanged = (v, base) => !base || PLAN_KEYS.some((k) => String(v[k] || "") !== String(base[k] || ""));

/* ---- approval stages (the guide's own vocabulary) ------------------------ */
export const STAGE = {
  submit:  B("التقديم", "Submission"),
  review:  B("التقييم", "Evaluation"),
  audit:   B("التدقيق", "Audit"),
  approve: B("الاعتماد", "Approval"),
  finance: B("اعتماد الإدارة المالية", "Finance approval"),
  airline: B("الحجز لدى الخطوط السعودية", "Booking with Saudia"),
  reply:   B("الرد", "Reply"),
};
/* Who is holding the request at each stage — Safeer shows this as a tiny badge;
   here it is the headline of the request ("now with …"). */
export const HOLDER = {
  review:  B("المشرف الدراسي في الملحقية الثقافية", "your academic advisor at the Cultural Mission"),
  audit:   B("إدارة التدقيق في الملحقية الثقافية", "the Cultural Mission's audit office"),
  approve: B("الملحقية الثقافية", "the Cultural Mission"),
  finance: B("الإدارة المالية", "the finance department"),
  airline: B("الخطوط السعودية", "Saudia"),
  reply:   B("الموظف المختص", "the responsible officer"),
};
export const FLOW = {
  two:    ["submit", "approve"],
  evalOnly: ["submit", "review"],
  three:  ["submit", "review", "approve"],
  audit:  ["submit", "review", "audit", "approve"],
  fin:    ["submit", "review", "approve", "finance"],
  full:   ["submit", "review", "audit", "approve", "finance"],
  ticket: ["submit", "review", "approve", "airline"],
  ask:    ["submit", "reply"],
};

/* ---- shared option lists -------------------------------------------------- */
const STAGES = [
  o("lang", "اللغة", "Language"),
  o("ug", "بكالوريوس", "Bachelor's"),
  o("ms", "ماجستير", "Master's"),
  o("phd", "دكتوراه", "Doctorate"),
  o("fellow", "زمالة", "Fellowship"),
];
const DEGREE_KIND = [
  o("degree", "الدرجة العلمية فقط", "Degree only"),
  o("both", "درجة علمية ولغة", "Degree with language"),
];
const STUDY_SYSTEM = [
  o("annual", "نظام سنوي", "Annual"),
  o("credit", "ساعات معتمدة", "Credit hours"),
  o("semester", "فصلي", "Semester"),
  o("trimester", "ثلاثي", "Trimester"),
  o("quarter", "ربعي", "Quarter"),
  o("courses", "مواد فقط", "Coursework only"),
  o("research", "بحث فقط", "Research only"),
  o("mixed", "مواد وبحث", "Coursework and research"),
];
const CURRENCIES = [o("USD", "دولار أمريكي", "USD"), o("GBP", "جنيه إسترليني", "GBP"), o("EUR", "يورو", "EUR"), o("CAD", "دولار كندي", "CAD"), o("SAR", "ريال سعودي", "SAR")];
const COURSE_COLS = [
  F("name", "text", "اسم المادة", "Course", { w: 3 }),
  F("code", "text", "الرمز", "Code", { w: 2, ltr: true }),
  F("hours", "num", "الساعات", "Hours", { w: 1 }),
];

/* The institution block Safeer repeats on a dozen forms. `p` prefixes the keys
   so two blocks can live on one form. */
const inst = (p, x = {}) => [
  sec("المؤسسة التعليمية", "Institution"),
  ...(x.noCountry ? [] : [F(p + "country", "country", "الدولة", "Country")]),
  F(p + "city", "text", "المدينة", "City"),
  ...(x.noUni ? [] : [F(p + "uni", "uni", x.lang ? "معهد اللغة" : "المؤسسة التعليمية", x.lang ? "Language institute" : "Institution")]),
  ...(x.noMajor ? [] : [F(p + "major", "major", "التخصص", "Major")]),
  F(p + "admit", "date", "تاريخ القبول الأكاديمي", "Academic admission date"),
];

/* The declaration every Safeer form opens with, kept verbatim but folded away. */
export const TERMS = [
  B("التقيّد بجميع الأنظمة وتنفيذ جميع التعليمات التي تصدر من جهة الابتعاث ومن الملحقية الثقافية.",
    "I will abide by all regulations and follow every instruction issued by the sponsoring body and the Cultural Mission."),
  B("أقرّ بمعرفتي بأن للوزارة كامل الحق في إنهاء البعثة أو اتخاذ أي إجراء تقرّره الجهة المختصة في حال ارتكابي أي مخالفة تُعدّ من حالات سوء السلوك المصنّفة لدى الوزارة.",
    "I understand the Ministry may end the scholarship, or take any action the competent body decides, should I commit a classified misconduct violation."),
  B("معرفة أنظمة الدولة المبتعث لها وعدم مخالفة أنظمة وقوانين دولة الدراسة والجامعة التي أدرس بها، والوفاء بجميع الالتزامات المالية الخاصة في دولة الدراسة.",
    "I will know and respect the laws of my country of study and my university, and meet my own financial obligations there."),
  B("أقرّ بأن جميع البيانات التي دوّنتها في هذا الطلب صحيحة وأتحمّل مسؤولية ما يترتب على ذلك.",
    "Everything I have entered in this request is true, and I am responsible for the consequences if it is not."),
];

/* ---- groups: what the student is trying to do ----------------------------- */
export const GROUPS = [
  { key: "account", icon: "user",   name: B("حسابي", "My account") },
  { key: "letters", icon: "doc",    name: B("الخطابات", "Letters") },
  { key: "travel",  icon: "plane",  name: B("السفر", "Travel") },
  { key: "money",   icon: "wallet", name: B("المالية", "Money") },
  { key: "study",   icon: "cap",    name: B("دراستي", "My study") },
  { key: "mission", icon: "route",  name: B("بعثتي", "My scholarship") },
  { key: "help",    icon: "chat",   name: B("المساعدة", "Help") },
];

/* ---- the services ---------------------------------------------------------
   gate: always | early (after acceptance) | decision (after قرار الابتعاث)
         | nominee (accepted, decision not yet issued)
         | predep (decision issued, not yet commenced) | study (commenced)   */
/* Does a waiting transfer need a new visa? Only when it changes country.
   (Transfers approved before this was recorded: a country in the patch.) */
export const transferNeedsVisa = (t) => !!(t && (t.needVisa !== undefined ? t.needVisa : (t.patch && t.patch.country)));
const XFER_WAIT = B("لديك انتقال جامعي معتمد لم يكتمل بعد. أكمل خطواته أولًا، وتجدها في صفحتك الرئيسية: تقرير فصلك الحالي، والتأشيرة الجديدة إن تغيّرت الدولة، وتسجيل فصلك الأول في الجامعة الجديدة. تذكرة السفر اختيارية.",
  "You have an approved transfer that isn't complete yet. Finish its steps first (they're on your home page): your current semester's report, a new visa if the country changes, and your first semester at the new university. A travel ticket is optional.");

/* مكافأة التفوق: a semester GPA of 3.00 to 3.99 out of 4 earns the reward,
   and a perfect 4.00 out of 4 the higher one. Other scales count by the same
   share of the maximum (3.75 of 5, 75 of 100, 15 of 20, 7.5 of 10).
   The SAR amounts are placeholders until the real figures are confirmed. */
export const EXCEL_TIERS = {
  high: { ar: "من ٣٫٠٠ إلى ٣٫٩٩ من ٤ أو ما يعادله", en: "3.00 to 3.99 out of 4, or equivalent", sar: 2500 },
  top:  { ar: "٤٫٠٠ من ٤ أو ما يعادله", en: "4.00 out of 4, or equivalent", sar: 5000 },
};
export function excelTier(gpa, scale) {
  const g = Number(gpa), m = Number(scale) || 4;
  if (!(g > 0) || !(m > 0)) return null;
  const share = g / m;
  return share >= 1 - 1e-9 ? "top" : share >= 0.75 - 1e-9 ? "high" : null;
}
const isExcel = (v) => v.type === "allowance" && v.akind === "excel";

export const SERVICES = [
  /* ============================ حسابي ==================================== */
  {
    /* The Profile page shows what's on file; this is the request that changes
       the student's own details (contact, marital status, emergency contact). */
    id: "profile", code: "PI", group: "account", icon: "user", gate: "always", flow: "two",
    /* Visa data is a section of the profile update, numbered as its own subsection. */
    codeOf: (v) => (v.type === "visa" ? "PIV" : "PI"),
    stops: ["p1"],
    name: B("تحديث الملف الشخصي", "Update profile"),
    desc: B("راجِع بياناتك وحدِّث بريدك وجوّالك وحالتك الاجتماعية", "Review your record and update your contact details"),
    /* Edited on its own page; listed here so the request can show what was sent. */
    fields: [
      /* Only older visa-data requests (filed from the visa step) show a type. */
      F("type", "select", "نوع الطلب", "Request", { when: (v) => v.type === "visa", opts: [o("personal", "تحديث البيانات الشخصية", "Personal data update"), o("visa", "بيانات التأشيرة", "Visa data")] }),
      F("vcls", "select", "تصنيف التأشيرة", "Visa classification", { when: (v) => v.type === "visa", opts: [
        o("visa", "تأشيرة", "Visa"), o("permit", "تصريح", "Permit"), o("residence", "إقامة", "Residence"), o("none", "لا يتطلب تأشيرة", "No visa required")] }),
      F("vcountry", "country", "الدولة المُصدِرة", "Issuing country", { when: (v) => v.type === "visa" && v.vcls !== "none" }),
      F("vtype", "text", "نوع التأشيرة", "Visa type", { when: (v) => v.type === "visa" && v.vcls !== "none" }),
      F("vno", "text", "الرقم", "Number", { ltr: true, when: (v) => v.type === "visa" && v.vcls !== "none" }),
      F("vissued", "date", "تاريخ الإصدار", "Issue date", { when: (v) => v.type === "visa" && v.vcls !== "none" }),
      F("vexpiry", "date", "تاريخ الانتهاء", "Expiry date", { when: (v) => v.type === "visa" && v.vcls !== "none" }),
      F("vpeople", "text", "المرافقون المشمولون", "Dependants included", { opt: true, when: (v) => v.type === "visa" && !!v.vpeople }),
      F("maritalStatus", "select", "الحالة الاجتماعية", "Marital status", { when: (v) => v.type !== "visa", opts: [
        o("single", "أعزب", "Single"), o("married", "متزوج", "Married"), o("divorced", "مطلّق", "Divorced"), o("widowed", "أرمل", "Widowed")] }),
      F("email", "text", "البريد الإلكتروني", "Email", { ltr: true, when: (v) => v.type !== "visa" }),
      F("phone", "text", "رقم الجوال", "Mobile", { ltr: true, when: (v) => v.type !== "visa" }),
      F("emName", "text", "جهة الاتصال للطوارئ", "Emergency contact", { opt: true, when: (v) => v.type !== "visa" }),
      F("emRelation", "select", "صلة القرابة", "Relationship", { opt: true, when: (v) => v.type !== "visa", opts: [
        o("father", "الأب", "Father"), o("mother", "الأم", "Mother"), o("sibling", "أخ / أخت", "Sibling"), o("spouse", "الزوج / الزوجة", "Spouse"), o("other", "أخرى", "Other")] }),
      F("emPhone", "text", "جوال جهة الاتصال", "Contact mobile", { ltr: true, opt: true, when: (v) => v.type !== "visa" }),
    ],
    /* Opens on what's on file; a request that changes nothing isn't sent. */
    init: (u) => ({ type: "personal", email: u.email || "", phone: u.phone || "", maritalStatus: u.maritalStatus || "single",
      emName: (u.emergency && u.emergency.name) || "", emRelation: (u.emergency && u.emergency.relation) || "", emPhone: (u.emergency && u.emergency.phone) || "" }),
    unchanged: (v, c) => !!c.user && v.type !== "visa"
      && ["email", "phone", "maritalStatus"].every((k) => String(v[k] || "") === String(c.user[k] || ""))
      && [["emName", "name"], ["emRelation", "relation"], ["emPhone", "phone"]].every(([k, e]) => String(v[k] || "") === String((c.user.emergency || {})[e] || "")),
  },
  {
    /* Visa data after onboarding: a new visa, a renewal, or the visa for a
       new country after a transfer. Numbered as Update profile's visa
       subsection (PIV), like the visa step. */
    id: "visadata", code: "PIV", group: "account", icon: "flag", gate: "study", flow: "two",
    name: B("تحديث الملف الشخصي: بيانات التأشيرة", "Update profile: visa data"),
    desc: B("تأشيرة جديدة أو مجددة، أو تأشيرة دولة دراستك الجديدة بعد الانتقال", "A new or renewed visa, or the visa for your new country after a transfer"),
    what: [
      B("تُسجَّل بيانات التأشيرة في ملفك الشخصي بعد مراجعتها.", "Once reviewed, the visa data is recorded on your profile."),
      B("إن كان لديك انتقال إلى دولة أخرى، فهذه إحدى خطواته.", "If you're transferring to another country, this is one of its steps."),
    ],
    fields: [
      F("vcls", "select", "تصنيف التأشيرة", "Visa classification", { opts: [
        o("visa", "تأشيرة", "Visa"), o("permit", "تصريح", "Permit"), o("residence", "إقامة", "Residence"), o("none", "لا يتطلب تأشيرة", "No visa required")] }),
      F("vcountry", "country", "الدولة المُصدِرة", "Issuing country", { when: (v) => v.vcls !== "none" }),
      F("vtype", "text", "نوع التأشيرة", "Visa type", { when: (v) => v.vcls !== "none" }),
      F("vno", "text", "الرقم", "Number", { ltr: true, when: (v) => v.vcls !== "none" }),
      F("vissued", "date", "تاريخ الإصدار", "Issue date", { when: (v) => v.vcls !== "none" }),
      F("vexpiry", "date", "تاريخ الانتهاء", "Expiry date", { after: "vissued", when: (v) => v.vcls !== "none" }),
    ],
    files: [file("copy", "صورة التأشيرة (أو جواز بلد الدراسة)", "Copy of the visa (or of the study country's passport)")],
    init: () => ({ vcls: "visa" }),
    prefill: ({ transfer }) => (transfer && transfer.pending && transfer.needVisa && transfer.country ? { vcountry: transfer.country.en } : {}),
  },
  {
    id: "bank", afterEnd: true, code: "PI", group: "account", icon: "bank", gate: "early", flow: "two", stops: ["p3"],
    name: B("تحديث البيانات البنكية", "Update bank details"),
    desc: B("الحساب الذي تُودَع فيه مخصصاتك", "The account your allowance is paid into"),
    what: [
      B("تُحوَّل مكافأتك الشهرية إلى هذا الحساب بعد اعتماده.", "Your monthly allowance is paid into this account once it is approved."),
      B("يجب أن يكون الحساب باسمك أنت.", "The account must be in your own name."),
    ],
    fields: [
      F("country", "select", "دولة البنك", "Bank country", { opts: BANK_COUNTRIES.map((c) => o(c.code, c.ar, c.en)) }),
      /* What the chosen country needs: ABA + account type (US), sort code +
         IBAN (UK), institution + transit (Canada), CNAPS (China), bank and
         branch codes (Singapore, Japan), IBAN (Switzerland, France, Saudi)… */
      F("details", "bank", "بيانات الحساب", "Account details", { span: 2 }),
    ],
    files: [file("proof", "شهادة أو وثيقة بنكية توضّح بيانات الحساب", "Bank letter or statement showing the account details")],
    init: (u) => ({ country: bankCountryOf((Object.entries(COUNTRY).find(([, c]) => u.country && c.en === u.country.en) || ["US"])[0]),
      holder: u.name && u.name.en ? u.name.en.toUpperCase() : "" }),
  },
  {
    id: "extra", code: "PI", group: "account", icon: "seal", gate: "early", flow: "two",
    name: B("تحديث البيانات الإضافية", "Update additional data"),
    desc: B("الرتبة العسكرية أو بيانات الإعاقة", "Military rank or disability information"),
    what: [B("تُستخدم هذه البيانات لتحديد البدلات المستحقة لك.", "These details decide which allowances you are entitled to.")],
    fields: [
      F("type", "cards", "نوع التحديث", "What to update", { opts: [
        o("military", "الرتبة العسكرية", "Military rank", { d: B("إن كنت مبتعثًا عسكريًا", "If you are a military scholar") }),
        o("disability", "بيانات الإعاقة", "Disability information", { d: B("لتحديد الاحتياجات والبدلات", "For support and allowances") }),
      ] }),
      F("rank", "text", "الرتبة", "Rank", { when: (v) => v.type === "military" }),
      F("sector", "text", "القطاع", "Sector", { when: (v) => v.type === "military" }),
      F("dtype", "text", "نوع الإعاقة", "Type of disability", { when: (v) => v.type === "disability" }),
      F("since", "date", "تاريخ التشخيص", "Date of diagnosis", { when: (v) => v.type === "disability", opt: true }),
    ],
    files: [file("proof", "مستند رسمي يثبت البيانات", "An official document supporting the details")],
  },

  /* ============================ الخطابات ================================= */
  {
    id: "definition", afterEnd: true, code: "D", group: "letters", icon: "doc", gate: "early", flow: "evalOnly", effect: "letter",
    stops: ["ltr", "p2"],
    name: B("خطاب تعريف", "Definition letter"),
    desc: B("خطاب رسمي للسفارة أو البنك أو السكن أو أي جهة", "An official letter for an embassy, bank, landlord or any other body"),
    what: [
      B("يصدر الخطاب باسمك موجّهًا للجهة التي تحددها، ويصل إلى ملفاتك فور اعتماده.", "The letter is issued in your name, addressed to the body you choose, and lands in your files once approved."),
      B("يمكن تضمين مرافقيك في الخطاب نفسه.", "Your companions can be included in the same letter."),
    ],
    fields: [
      F("kind", "select", "نوع التعريف", "Letter type", { opts: [
        o("embassy", "خطاب للسفارة", "Embassy letter"),
        o("police", "خطاب الأدلة الجنائية", "Criminal-records letter"),
        o("hospital", "خطاب للمستشفى", "Hospital letter"),
        o("fingerprint", "خطاب تقرير البصمة الأمنية", "Security-fingerprint letter"),
        o("compwork", "خطاب إفادة عمل المرافق", "Companion employment letter"),
        o("visa", "تجديد تأشيرة", "Visa renewal", { gate: "started" }),
        o("general", "عام", "General", { gate: "started" }),
        o("ksa", "تعريف لجهة داخل السعودية", "For a body inside Saudi Arabia", { gate: "started" }),
        o("honor", "تعريف امتياز", "Honours letter", { gate: "started" }),
        o("custom", "مخصّص", "Custom", { gate: "started" }),
      ] }),
      F("lang", "select", "لغة الخطاب", "Letter language", { opts: [o("en", "الإنجليزية", "English"), o("ar", "العربية", "Arabic"), o("fr", "الفرنسية", "French")] }),
      F("to", "text", "الجهة المقدَّم لها التعريف", "Addressed to", { span: 2, ph: B("مثال: سفارة الولايات المتحدة، الرياض", "e.g. Embassy of the United States, Riyadh") }),
      F("reason", "area", "السبب", "Reason", { span: 2 }),
      F("with", "companions", "تضمين المرافقين", "Include companions", { opt: true, span: 2 }),
    ],
    init: () => ({ lang: "en" }),
    dupBy: ["kind", "to"],
  },

  /* ============================== السفر ================================== */
  {
    id: "ticket", afterEnd: true, endOnly: true, code: "TR", group: "travel", icon: "plane", gate: "early", flow: "ticket", stops: ["pt"],
    name: B("تذاكر السفر", "Travel tickets"),
    desc: B("طلب التذكرة وحجزها في طلب واحد", "Request and book your ticket in one go"),
    what: [
      B("تختار نوع التذكرة وتواريخ السفر، وتراجعها الملحقية.", "You choose the ticket type and travel dates; the mission reviews them."),
      B("بعد الاعتماد يصدر أمر الإركاب، وترسل بياناته بالبريد إلى الخطوط السعودية لتُصدر تذكرتك.", "Once approved, a boarding order is issued and you email its details to Saudia, who issue your ticket."),
    ],
    fields: [
      F("type", "cards", "نوع التذكرة", "Ticket type", { opts: [
        o("annual", "سنوية", "Annual", { d: B("تذكرة الإجازة السنوية", "Your yearly home leave"), gate: "study" }),
        o("initial", "ذهاب لمقر البعثة", "To the place of study", { d: B("رحلتك الأولى", "Your first trip out") }),
        o("social", "شؤون اجتماعية", "Family circumstances", { d: B("ظرف عائلي طارئ", "A family emergency") }),
        o("end", "إنهاء دراسة", "End of study", { d: B("العودة النهائية", "Your final return"), gate: "started", afterEnd: true }),
        o("comp", "مغادرة مرافق", "Companion departure", { d: B("سفر أحد مرافقيك", "A companion travelling"), gate: "study" }),
        o("transfer", "انتقال للجامعة الجديدة", "Moving to your new university", { d: B("بعد اعتماد انتقالك", "After your transfer is approved"), gate: "study" }),
      ] }),
      F("trip", "radio", "الرحلة", "Trip", { opts: [o("one", "ذهاب فقط", "One way"), o("round", "ذهاب وعودة", "Return")] }),
      F("who", "companions", "المسافرون معك", "Travelling with you", { opt: true }),
      sec("بيانات الذهاب", "Outbound"),
      F("from", "airport", "مدينة المغادرة", "Departure city"),
      F("to", "airport", "مدينة الوصول", "Arrival city"),
      F("date", "date", "تاريخ السفر", "Travel date", { future: true }),
      F("back", "date", "تاريخ العودة", "Return date", { when: (v) => v.trip === "round", after: "date" }),
      F("phone", "text", "رقم التواصل", "Contact number", { ltr: true }),
    ],
    init: (u) => ({ trip: "round", phone: u.phone || "" }),
    /* A waiting transfer that still needs its ticket: start on that type. */
    prefill: ({ transfer }) => (transfer && transfer.pending && !transfer.ticket ? { type: "transfer", trip: "one" } : {}),
    block: (v, st) => {
      if (v.type === "initial" && (st.statuses.pt === "approved" || (st.data.pt || {}).reqNo)) {
        return { why: B("تذكرة الذهاب لمقر البعثة تُطلب من خطوة «السفر» في رحلتك، وقد طلبتَها هناك.", "Your first ticket is requested in the Travel step of your journey, and you already requested it there."), path: "travel" };
      }
      if (v.type !== "transfer") return null;
      const t = st.transfer;
      if (!t) return { why: B("تذكرة الانتقال تُطلب بعد اعتماد انتقالك إلى جامعة أخرى، ولا يوجد لديك انتقال معتمد.", "A transfer ticket is requested once a move to another university is approved, and you don't have one."), path: "services/change" };
      if (t.ticketRef) return { why: B("طلبتَ تذكرة انتقالك واعتُمدت.", "Your transfer ticket has already been approved."), path: "" };
      if (transferNeedsVisa(t) && !t.visaRef) return { why: B("انتقالك إلى دولة أخرى: حدّث بيانات تأشيرتك الجديدة أولًا، ثم اطلب التذكرة.", "Your transfer is to another country: update your new visa data first, then request the ticket."), path: "services/visadata" };
      return null;
    },
  },

  /* ============================== المالية ================================ */
  {
    id: "statement", afterEnd: true, group: "money", icon: "wallet", gate: "early", route: "statement", view: true,
    name: B("كشف الحساب", "Account statement"),
    desc: B("مخصصاتك وتعويضاتك وحسمياتك", "Your allowances, compensations and deductions"),
  },
  {
    id: "guarantee", code: "FG", group: "money", icon: "seal", gate: "early", flow: "two", effect: "fg", stops: ["ltr", "p3"],
    name: B("الضمان المالي", "Financial guarantee"),
    desc: B("إشعار الجامعة أو المستشفى بأن الملحقية تسدّد عنك", "Tells a university or hospital the mission will pay on your behalf"),
    what: [
      B("يُشعَر المستفيد بأن الملحقية الثقافية ستسدّد الرسوم المستحقة عنك.", "The recipient is told the Cultural Mission will settle the fees due on your behalf."),
      B("الضمان التعليمي متاح قبل المباشرة، أصدِره مبكرًا لتكون مباشرتك أسرع.", "The tuition guarantee is available before you commence. Get it early so commencing is quicker."),
    ],
    fields: [
      F("type", "cards", "نوع الضمان", "Guarantee type", { opts: [
        o("edu", "ضمان مالي تعليمي", "Tuition guarantee", { d: B("رسوم فصلك الدراسي", "Your term's tuition") }),
        o("admission", "بغرض القبول", "For admission", { d: B("للقبول والتسجيل والتأشيرة", "For admission, registration and the visa") }),
        o("health", "ضمان مالي صحي", "Medical guarantee", { d: B("علاج لك أو لمرافق", "Treatment for you or a companion"), gate: "study" }),
        o("patent", "تسجيل براءة اختراع", "Patent registration", { d: B("رسوم تسجيل البراءة", "Patent filing fees"), gate: "study" }),
        o("end", "إنهاء ضمان مالي", "End a guarantee", { d: B("انتهت الحاجة إليه", "It is no longer needed"), gate: "study" }),
        o("cancel", "إلغاء ضمان مالي", "Cancel a guarantee", { d: B("صدر بالخطأ", "It was issued in error"), gate: "study" }),
      ] }),
      /* tuition */
      F("stage", "select", "المرحلة الدراسية", "Study stage", { opts: STAGES, when: (v) => v.type === "edu" }),
      F("term", "text", "الفصل الدراسي", "Term", { when: (v) => v.type === "edu", ph: B("مثال: الفصل الأول ٢٠٢٦-٢٠٢٧", "e.g. 1st semester 2026-2027") }),
      F("tstart", "date", "بداية الفصل", "Semester starts", { when: (v) => v.type === "edu" }),
      F("courses", "list", "المواد المسجّلة", "Registered courses", { cols: COURSE_COLS, when: (v) => v.type === "edu", span: 2, min: 1,
        help: B("يُراجَع الضمان مقابل موادك المسجّلة، أضِف ما سجّلته فعلًا.", "The guarantee is checked against your registration, so list what you actually registered for.") }),
      /* admission */
      F("admInfo", "info", "", "", { when: (v) => v.type === "admission", span: 2, rows: (u, l) => [
        [B("الدولة", "Country")[l], u.country ? u.country[l] : "—"],
        [B("جهة الضمان", "Guaranteed to")[l], u.university[l]],
        [B("الدرجة العلمية", "Degree")[l], u.degree[l]],
        [B("نوع الضمان", "Coverage")[l], B("مرحلة دراسية فقط", "Study stage only")[l]],
      ] }),
      /* medical */
      F("hospital", "text", "اسم المستشفى أو العيادة", "Hospital or clinic", { when: (v) => v.type === "health" }),
      F("haddr", "text", "العنوان", "Address", { when: (v) => v.type === "health" }),
      F("treat", "select", "نوع العلاج", "Treatment", { when: (v) => v.type === "health", opts: [
        o("general", "علاج عام", "General"), o("dental", "أسنان", "Dental"), o("eye", "عيون", "Eye care"),
        o("maternity", "ولادة", "Maternity"), o("mental", "علاج نفسي", "Mental health"), o("other", "أخرى", "Other")] }),
      F("cost", "money", "تكلفة العلاج", "Treatment cost", { when: (v) => v.type === "health" }),
      F("days", "num", "مدة العلاج بالأيام", "Treatment length, in days", { when: (v) => v.type === "health" }),
      F("patient", "companions", "العلاج لمن؟", "Who is the treatment for?", { when: (v) => v.type === "health", self: true, span: 2 }),
      /* patent */
      F("ptitle", "text", "عنوان البراءة", "Patent title", { when: (v) => v.type === "patent", span: 2 }),
      F("poffice", "text", "جهة التسجيل", "Filing office", { when: (v) => v.type === "patent" }),
      F("pfee", "money", "رسوم التسجيل", "Filing fee", { when: (v) => v.type === "patent" }),
      /* end / cancel */
      F("target", "reqlink", "الضمان المعني", "Which guarantee", { svcs: ["guarantee"], when: (v) => v.type === "end" || v.type === "cancel", span: 2 }),
      F("why", "area", "السبب", "Reason", { when: (v) => v.type === "end" || v.type === "cancel", span: 2 }),
    ],
    files: [
      { ...file("reg", "إثبات تسجيل المقررات", "Proof of course registration"), when: (v) => v.type === "edu" },
      { ...file("plan", "خطة العلاج والتقارير الطبية", "Treatment plan and medical reports"), when: (v) => v.type === "health" },
    ],
    init: () => ({ type: "edu" }),
    dupBy: ["type", "term", "target"],
    block: (v, st) => (v.type === "admission" && st.docs.some((d) => d.kind === "fgAdmission" && !d.void)
      ? { why: B("صدر لك ضمان القبول مسبقًا، تجده في ملفاتك.", "Your admission guarantee has already been issued. It is in your files."), path: "files" }
      : null),
  },
  {
    id: "compensation", afterEnd: true, code: "CR", group: "money", icon: "wallet", gate: "study", flow: "fin", effect: "money",
    name: B("تعويض", "Compensation"),
    desc: B("استرداد مصروف تحمّلتَه أو بدل لم يصلك", "Get back an expense you covered or an allowance you did not receive"),
    what: [
      B("للمصروفات التي تحمّلتَها وتستحق التعويض ضمن البنود المالية لبعثتك.", "For expenses you paid that are covered by your scholarship's financial terms."),
      B("بدلات الرحلات العلمية والمؤتمرات والدروس الخصوصية تحتاج طلبًا معتمدًا مرتبطًا بها.", "Allowances for scientific trips, conferences and tutoring need the approved request they relate to."),
    ],
    fields: [
      F("type", "cards", "نوع التعويض", "Compensation type", { opts: [
        o("invoice", "فواتير", "Invoices", { d: B("دفعتَ فاتورة وتطلب استردادها", "You paid a bill and want it back") }),
        o("allowance", "بدلات", "Allowances", { d: B("بدل مستحق لم يُصرف", "An allowance that is due") }),
      ] }),
      F("ikind", "select", "نوع الفاتورة", "Invoice type", { when: (v) => v.type === "invoice", opts: [
        o("tuition", "تعويض رسوم دراسية", "Tuition fees"), o("exam", "تعويض رسوم اختبارات", "Exam fees"),
        o("visa", "تعويض رسوم التأشيرة", "Visa fees"), o("ticket", "تعويض تذاكر سفر", "Travel tickets"),
        o("medical", "مصاريف علاج", "Medical expenses"), o("conf", "تعويض تسجيل حضور المؤتمر", "Conference registration"),
        o("books", "تعويض شراء كتب دراسية للعسكريين", "Textbooks (military scholars)")] }),
      F("ino", "text", "رقم الفاتورة", "Invoice number", { when: (v) => v.type === "invoice", ltr: true }),
      F("issuer", "text", "الجهة المصدِرة", "Issued by", { when: (v) => v.type === "invoice" }),
      F("amount", "money", "المبلغ", "Amount", { when: (v) => v.type === "invoice" }),
      F("cur", "select", "العملة", "Currency", { when: (v) => v.type === "invoice", opts: CURRENCIES }),
      F("idate", "date", "تاريخ الفاتورة", "Invoice date", { when: (v) => v.type === "invoice", past: true }),
      F("akind", "select", "نوع البدل", "Allowance", { when: (v) => v.type === "allowance", opts: [
        o("trip", "رحلات علمية", "Scientific trips"), o("conf", "حضور ندوات ومؤتمرات", "Seminars and conferences"),
        o("tutor", "دروس خصوصية", "Private tutoring"), o("grad", "بدل مكافأة تخرج", "Graduation award"),
        o("thesis", "بدل طباعة رسائل دراسات عليا", "Thesis printing"), o("ship", "بدل نقل عفش", "Shipping allowance"),
        o("excel", "مكافأة تفوق", "Academic excellence reward"), o("refs", "بدل مراجع وأدوات علمية", "Books and equipment"),
        o("uniform", "بدل ملابس للعسكريين", "Uniform (military scholars)")] }),
      F("linked", "reqlink", "رقم الطلب المرتبط", "Related request", { svcs: ["scitrip", "tutoring"], span: 2,
        when: (v) => v.type === "allowance" && ["trip", "conf", "tutor"].includes(v.akind),
        help: B("يجب أن يكون هناك طلب معتمد مرتبط بهذا البدل.", "This allowance needs an approved request behind it.") }),
      F("xterm", "excel", "الفصل المستحق للمكافأة", "The semester that earned it", { span: 2, when: isExcel,
        help: B("تظهر هنا الفصول التي اعتُمد تقريرها بمعدل فصلي يستحق المكافأة ولم تُطلب بعد.", "Semesters whose approved report has a GPA that earns the reward, and that you haven't claimed yet.") }),
      F("pfrom", "date", "بداية الفترة", "Period start", { when: (v) => v.type === "allowance" && !isExcel(v) }),
      F("pto", "date", "نهاية الفترة", "Period end", { when: (v) => v.type === "allowance" && !isExcel(v), after: "pfrom" }),
    ],
    /* The same allowance can't be claimed twice for the same days. */
    overlap: { from: "pfrom", to: "pto", when: (v) => v.type === "allowance" && !isExcel(v), same: (a, b) => a.akind === b.akind },
    files: [
      { ...file("invoice", "الفاتورة أو المستند", "The invoice or supporting document"), when: (v) => !isExcel(v) },
      { ...file("paid", "إثبات السداد", "Proof of payment", true), when: (v) => !isExcel(v) },
    ],
    init: () => ({ cur: "USD" }),
    dupBy: ["type", "ino", "akind", "linked", "xterm"],
  },
  {
    id: "allocation", code: "FAM", group: "money", icon: "wallet", gate: "study", flow: "full",
    name: B("تعديل المخصص المالي", "Adjust my allowance"),
    desc: B("إيقاف الصرف أو إعادته أو تمديده", "Stop, resume or extend your payments"),
    what: [
      B("حالة الصرف مرتبطة بحالتك الدراسية؛ بعض التغييرات تتم تلقائيًا عند تغيّر بياناتك.", "Payment status follows your study status; some changes happen automatically when your record changes."),
      B("تمديد الصرف بحدّ أقصى ستة أشهر.", "An extension can cover six months at most."),
    ],
    fields: [
      F("type", "cards", "نوع الطلب", "Request", { opts: [
        o("extend", "تمديد صرف", "Extend payments", { d: B("حتى ٦ أشهر", "Up to 6 months") }),
        o("resume", "إعادة صرف", "Resume payments", { d: B("إلغاء إيقاف سابق", "Lift an earlier stop") }),
        o("stop", "إيقاف صرف", "Stop payments", { d: B("بتاريخ سابق أو قادم", "From a past or future date") }),
      ] }),
      F("stage", "select", "المرحلة المتأثرة", "Stage affected", { opts: STAGES }),
      F("from", "date", "من تاريخ", "From"),
      F("to", "date", "إلى تاريخ", "To", { when: (v) => v.type !== "resume", after: "from", maxSpan: (v) => (v.type === "extend" ? 184 : null) }),
      F("span", "calc", "المدة", "Length", { a: "from", b: "to", when: (v) => v.type !== "resume" }),
      F("why", "area", "السبب", "Reason", { span: 2 }),
    ],
    overlap: { from: "from", to: "to", when: (v) => v.type !== "resume", same: (a, b) => a.type === b.type },
    files: [file("extra", "مسوّغات إضافية", "Supporting documents")],
    init: () => ({ type: "extend" }),
  },
  {
    id: "differences", afterEnd: true, code: "DF", group: "money", icon: "wallet", gate: "study", flow: "fin", effect: "money",
    name: B("صرف فروقات", "Back payments"),
    desc: B("فترة لم تستلم فيها مخصصاتك", "A period your allowance was not paid"),
    what: [
      B("تُحسب مخصصات الفترة التي لم تستلمها (لك أو لمرافقيك) وتُدرج ضمن فروقاتك.", "The allowance for the unpaid period (yours or your companions') is worked out and added to your back pay."),
    ],
    fields: [
      F("why", "select", "سبب الفروقات", "Reason", { span: 2, opts: [
        o("start", "مباشرة دراسة", "Commencing study"), o("extend", "تمديد بعثة", "Scholarship extension"),
        o("payext", "تمديد صرف", "Payment extension"), o("resume", "إعادة صرف", "Payments resumed"),
        o("dates", "تعديل بداية ونهاية البعثة", "Scholarship dates changed"), o("move", "انتقال من دولة", "Change of country"),
        o("comp", "إضافة أو تعديل بيانات مرافق", "Companion added or edited"), o("attach", "إلحاق مرافق", "Companion enrolled"),
        o("rel", "إنهاء علاقة", "Relationship ended"), o("bank", "تحديث البيانات البنكية", "Bank details updated"),
        o("mil", "تحديث بيانات العسكريين", "Military data updated"), o("dis", "تحديث بيانات الإعاقة", "Disability data updated"),
        o("end", "إنهاء دراسة", "End of study")] }),
      F("linked", "reqlink", "الطلب المرتبط", "Related request", { svcs: null, opt: true, span: 2 }),
      F("from", "date", "بداية صرف الفروقات", "From"),
      F("to", "date", "نهاية صرف الفروقات", "To", { after: "from" }),
      F("span", "calc", "عدد الأيام", "Length", { a: "from", b: "to" }),
    ],
    /* Back pay for the same reason can't cover the same days twice. */
    overlap: { from: "from", to: "to", same: (a, b) => a.type === b.type },
    files: [file("extra", "مسوّغات تدعم الطلب", "Documents supporting the request")],
  },

  /* ============================== دراستي ================================= */
  {
    id: "reports", code: "AR", group: "study", icon: "cap", gate: "study", flow: "three",
    name: B("التقارير الدراسية", "Academic reports"),
    desc: B("درجاتك في مواد كل فصل، وبوابة مكافأة التميز", "Your grades for each term's courses, and the way into the excellence award"),
    what: [
      B("تختار الفصل، فتظهر مواده المسجّلة؛ تُدخل درجتك في كل مادة ومعدلك الفصلي والتراكمي، وترفق كشف الدرجات.", "Pick the term and its registered courses appear; enter your grade in each, your term and cumulative GPA, and attach the transcript."),
      B("تُحسب الساعات من المواد تلقائيًا.", "Hours are worked out from the courses."),
      B("التقرير المعتمد هو ما تُبنى عليه مكافأة التميز واستمرار الصرف.", "The approved report is what the excellence award and continued payment are based on."),
    ],
    fields: [
      F("type", "cards", "نوع الطلب", "Request", { opts: [
        o("add", "إضافة تقرير دراسي", "Add a report", { d: B("فصل جديد", "A new term") }),
        o("edit", "تعديل تقرير دراسي", "Correct a report", { d: B("تقرير أُدخل خطأ", "One entered incorrectly") }),
      ] }),
      F("target", "reqlink", "التقرير المراد تعديله", "Report to correct", { svcs: ["reports"], when: (v) => v.type === "edit", span: 2 }),
      F("stage", "stage", "المرحلة الدراسية", "Study stage", { span: 2 }),
      F("term", "regterm", "الفصل الدراسي", "Term", { span: 2, when: (v) => v.type !== "edit" }),
      /* How the university grades comes first: its GPA scale, and whether
         course grades are letters or numbers (out of what). */
      F("scale", "select", "مقياس المعدل", "GPA scale", { opts: [o("4", "من ٤", "Out of 4"), o("5", "من ٥", "Out of 5"), o("10", "من ١٠", "Out of 10"), o("20", "من ٢٠", "Out of 20"), o("100", "من ١٠٠", "Out of 100")] }),
      F("gtype", "select", "نوع الدرجات", "Grade type", { opts: GRADE_TYPES.map((x) => o(x.v, x.ar, x.en)) }),
      F("gmax", "select", "الدرجات من", "Grades out of", { when: (v) => v.gtype === "numeric", opts: GRADE_MAX.map((x) => o(x.v, x.ar, x.en)) }),
      F("grades", "grades", "المواد المسجّلة ودرجاتك", "Your registered courses and grades", { span: 2 }),
      F("gpa", "num", "المعدل الفصلي", "Term GPA", { step: "0.01", maxOf: (v) => Number(v.scale) || 0 }),
      F("cgpa", "num", "المعدل التراكمي", "Cumulative GPA", { step: "0.01", maxOf: (v) => Number(v.scale) || 0 }),
      F("why", "area", "سبب التعديل", "Reason for the correction", { when: (v) => v.type === "edit", span: 2 }),
    ],
    files: [file("transcript", "كشف الدرجات", "Transcript")],
    init: () => ({ type: "add" }),
    /* The only waiting term is picked for you, with its courses ready to grade. */
    prefill: (c) => {
      const t = (c.openTerms || [])[0];
      return t && (c.openTerms || []).length === 1
        ? { type: "add", term: t.key, termName: t.term, grades: t.courses.map((x) => ({ name: x.name, code: x.code, credits: x.credits, grade: "" })) }
        : { type: "add" };
    },
    dupBy: ["type", "term", "target"],
  },
  {
    id: "courses", code: "C", group: "study", icon: "cap", gate: "study", flow: "three",
    name: B("دراسة مواد ودورات", "Extra courses & training"),
    desc: B("مواد في جامعة أخرى أو عبر الإنترنت أو دورة تدريبية", "Courses at another university, online, or a training course"),
    what: [B("لرفع مستواك في بعض المواد أو تعويض نقص أكاديمي ضروري في برنامجك.", "To strengthen a subject or make up a gap your programme requires.")],
    fields: [
      F("type", "cards", "نوع الدراسة", "Kind of study", { opts: [
        o("other", "مواد في جامعة أخرى", "Courses at another university"),
        o("online", "مواد عبر الإنترنت", "Online courses"),
        o("training", "دورات تدريبية", "Training courses"),
      ] }),
      ...inst("", { noMajor: true }),
      F("from", "date", "بداية الدراسة", "Start"),
      F("to", "date", "نهاية الدراسة", "End", { after: "from" }),
      F("courses", "list", "المواد أو الدورات", "Courses", { span: 2, min: 1, cols: COURSE_COLS }),
    ],
    files: [file("admit", "القبول أو إثبات التسجيل", "Admission or proof of registration"), file("extra", "مسوّغات إضافية", "Supporting documents", true)],
    init: (u) => ({ type: "other", country: u.country ? u.country.en : "" }),
  },
  {
    id: "scitrip", code: "SM", group: "study", icon: "globe", gate: "study", flow: "three",
    name: B("تنقلات علمية", "Scientific travel"),
    desc: B("رحلة علمية أو حضور ندوة أو مؤتمر", "A research trip, seminar or conference"),
    what: [
      B("لطلاب الدراسات العليا: حضور رحلة علمية أو مؤتمر مرتبط ببرنامجك.", "For graduate students: a research trip or conference tied to your programme."),
      B("بعد الاعتماد يمكنك طلب البدل من خدمة التعويض.", "Once approved you can claim the allowance through Compensation."),
    ],
    fields: [
      F("type", "cards", "نوع التنقل", "Kind", { opts: [o("trip", "رحلة علمية", "Scientific trip"), o("conf", "حضور ندوة أو مؤتمر", "Seminar or conference")] }),
      F("nameAr", "text", "الاسم بالعربية", "Name (Arabic)"),
      F("nameEn", "text", "الاسم بالإنجليزية", "Name (English)", { ltr: true }),
      F("why", "area", "سبب المشاركة", "Why you are going", { span: 2 }),
      F("from", "date", "تاريخ البداية", "Start"),
      F("to", "date", "تاريخ الانتهاء", "End", { after: "from" }),
      F("span", "calc", "المدة", "Length", { a: "from", b: "to" }),
      F("fee", "money", "رسوم التسجيل", "Registration fee", { opt: true }),
      sec("المكان والمنظِّم", "Venue and organiser"),
      F("country", "country", "الدولة", "Country"),
      F("city", "text", "المدينة", "City"),
      F("orgKind", "select", "الجهة المنظمة", "Organiser type", { opts: [
        o("uni", "جامعة", "University"), o("soc", "جمعية علمية", "Learned society"), o("gov", "جهة حكومية", "Government body"), o("other", "أخرى", "Other")] }),
      F("org", "text", "اسم الجهة المنظمة", "Organiser"),
    ],
    /* You can't be on two trips at once. */
    overlap: { from: "from", to: "to" },
    files: [file("invite", "خطاب الدعوة أو القبول", "Invitation or acceptance letter"), file("advisor", "موافقة المشرف الأكاديمي", "Academic advisor's approval")],
    init: () => ({ type: "conf" }),
  },
  {
    id: "tutoring", code: "PL", group: "study", icon: "cap", gate: "study", flow: "three",
    name: B("دروس خصوصية", "Private tutoring"),
    desc: B("دعم في مادة مسجّلة هذا الفصل", "Help with a course you are registered for"),
    what: [B("لمادة مسجّلة في مرحلتك الحالية، مع مدرّس خصوصي أو مؤسسة تعليمية.", "For a course in your current stage, with a private tutor or an institution.")],
    fields: [
      F("course", "text", "المادة", "Course", { span: 2 }),
      F("from", "date", "بداية الدروس", "Start"),
      F("to", "date", "نهاية الدروس", "End", { after: "from" }),
      F("by", "radio", "مقدِّم الدروس", "Provided by", { span: 2, opts: [o("tutor", "مدرّس خصوصي", "A private tutor"), o("inst", "مؤسسة تعليمية", "An institution")] }),
      F("tname", "text", "اسم المدرّس", "Tutor's name", { when: (v) => v.by === "tutor" }),
      F("tphone", "text", "هاتف المدرّس", "Tutor's phone", { when: (v) => v.by === "tutor", ltr: true }),
      F("taddr", "text", "عنوان المدرّس", "Tutor's address", { when: (v) => v.by === "tutor", span: 2 }),
      F("city", "text", "المدينة", "City", { when: (v) => v.by === "inst" }),
      F("iname", "text", "المؤسسة التعليمية", "Institution", { when: (v) => v.by === "inst" }),
    ],
    overlap: { from: "from", to: "to" },
    files: [file("advisor", "توصية المشرف الأكاديمي", "Academic advisor's recommendation"), file("quote", "عرض السعر", "Price quote", true)],
    init: () => ({ by: "tutor" }),
  },
  {
    id: "change", code: "CS", group: "study", icon: "swap", gate: "study", flow: "three", tl: B("تغيير في الدراسة", "Study change"),
    block: (v, st) => (st.transfer && ["uni", "both", "country"].includes(v.type) ? { why: XFER_WAIT, path: "" } : null),
    codeOf: (v) => ({ major: "CS", uni: "CU", both: "CSU", lang: "CL", country: "CC" }[v.type] || "CS"),
    flowOf: (v) => (v.type === "country" ? "fin" : "three"),
    name: B("تغيير في دراستي", "Change my study"),
    desc: B("التخصص أو الجامعة أو معهد اللغة أو الدولة", "Your major, university, language institute or country"),
    what: [
      B("خمس خدمات في سفير، هنا طلب واحد: اختر ما الذي سيتغيّر.", "Five separate services on Safeer; one request here. Choose what is changing."),
      B("الانتقال لدولة أخرى قد يؤثر على توقيتات بعثتك وحالة الصرف، ويمرّ على الإدارة المالية.", "Moving country can affect your scholarship dates and payments, and also goes through finance."),
    ],
    fields: [
      F("type", "cards", "ما الذي سيتغيّر؟", "What is changing?", { opts: [
        o("major", "التخصص", "Major", { d: B("داخل الجامعة نفسها", "Within the same university") }),
        o("uni", "المؤسسة التعليمية", "University", { d: B("التخصص نفسه، الدولة نفسها", "Same major, same country") }),
        o("both", "المؤسسة والتخصص", "University and major", { d: B("داخل الدولة نفسها", "Within the same country") }),
        o("lang", "معهد اللغة", "Language institute", { d: B("داخل الدولة نفسها", "Within the same country") }),
        o("country", "دولة الدراسة", "Country", { d: B("إلى دولة ابتعاث أخرى", "To another approved country") }),
      ] }),
      F("cur", "info", "", "", { span: 2, rows: (u, l) => [
        [B("الجامعة الحالية", "Current university")[l], u.university[l]],
        [B("التخصص الحالي", "Current major")[l], u.major ? (u.major[l] || "") : "—"],
        [B("الدولة الحالية", "Current country")[l], u.country ? u.country[l] : "—"],
      ] }),
      F("endCur", "date", "نهاية الدراسة في الوضع الحالي", "Last day in the current arrangement"),
      F("startNew", "date", "بداية الدراسة وفق القبول الجديد", "Start under the new admission", { after: "endCur" }),
      sec("الوجهة الجديدة", "Where you are moving to"),
      F("country", "country", "الدولة الجديدة", "New country", { when: (v) => v.type === "country" }),
      /* Only universities where the move goes: the current country, or the
         new one for a change of country. */
      F("uni", "uni", "المؤسسة التعليمية الجديدة", "New university", { when: (v) => ["uni", "both", "country"].includes(v.type),
        inCountry: (v, u) => (v.type === "country" ? v.country || "" : (u.country && u.country.en) || "") }),
      F("institute", "text", "معهد اللغة الجديد", "New language institute", { when: (v) => v.type === "lang" }),
      F("major", "major", "التخصص الجديد", "New major", { when: (v) => ["major", "both", "country"].includes(v.type) }),
      F("admit", "date", "تاريخ القبول الأكاديمي", "Academic admission date"),
      F("why", "area", "سبب التغيير", "Why the change", { span: 2 }),
    ],
    files: [
      file("admit", "القبول الأكاديمي", "Academic admission"),
      file("transcript", "كشف درجات حديث ومعتمد من المؤسسة التعليمية", "A recent transcript certified by the institution"),
    ],
    init: () => ({ type: "major" }),
  },
  {
    id: "repeat", code: "ASR", group: "study", icon: "refresh", gate: "study", flow: "three",
    name: B("إعادة سنة دراسية", "Repeat a year"),
    desc: B("للجامعات ذات النظام السنوي عند الرسوب في مادة", "For annual-system universities, after failing a course"),
    what: [B("يُعرض آخر تقرير دراسي معتمد لك، وتحدد بداية ونهاية السنة المعادة.", "Your last approved report is shown, and you set the start and end of the repeated year.")],
    fields: [
      F("from", "date", "بداية إعادة السنة", "Repeat year starts"),
      F("to", "date", "نهاية إعادة السنة", "Repeat year ends", { after: "from" }),
      F("why", "area", "مبررات الإعادة", "Why you need to repeat", { span: 2 }),
      F("grad", "radio", "هل السنة المعادة سنة التخرج؟", "Is it your graduating year?", { opts: [o("yes", "نعم", "Yes"), o("no", "لا", "No")] }),
      F("gradDate", "date", "التاريخ المتوقع للتخرج", "Expected graduation", { when: (v) => v.grad === "yes" }),
    ],
    files: [file("transcript", "كشف الدرجات", "Transcript")],
    init: () => ({ grad: "no" }),
  },
  {
    id: "warning", code: "CAW", group: "study", icon: "alert", gate: "study", flow: "three",
    name: B("إلغاء إنذار دراسي", "Lift an academic warning"),
    desc: B("طلب رفع إنذار مسجّل عليك", "Ask for a warning on your record to be lifted"),
    what: [B("تحدد الإنذار وتشرح ما تغيّر، فتصبح حالته «غير فعّال» عند الاعتماد.", "Identify the warning and explain what has changed; on approval it becomes inactive.")],
    fields: [
      F("wdate", "date", "تاريخ الإنذار", "Date of the warning", { past: true }),
      F("wstage", "select", "المرحلة الدراسية", "Study stage", { opts: STAGES }),
      F("wreason", "text", "سبب الإنذار", "What the warning was for", { span: 2 }),
      F("why", "area", "سبب طلب الإلغاء", "Why it should be lifted", { span: 2 }),
    ],
    files: [file("transcript", "كشف درجات حديث", "A recent transcript")],
  },
  {
    id: "studyplan", code: "ST", group: "study", icon: "route", gate: "study", flow: "evalOnly", tl: B("تحديث الخطة الدراسية", "Study plan updated"),
    name: B("الخطة الدراسية", "Study plan"),
    desc: B("خطة مرحلتك الحالية، وأي تعديل عليها يعتمده مشرفك", "The plan for your current stage; any change is approved by your advisor"),
    what: [
      B("خطتك تُعبّأ عند مباشرة الدراسة، وتراها هنا كما سُجّلت.", "Your plan is filled in when you start studying, and shows here as it was recorded."),
      B("أي تعديل يُرسل إلى مشرفك الدراسي، وتبقى خطتك كما هي حتى يعتمده.", "Any change goes to your academic advisor; your plan stays as it is until they approve it."),
      B("خطتك هي ما تُبنى عليه الضمانات والتقارير.", "Guarantees and reports are built on your plan."),
    ],
    fields: [
      F("stage", "stage", "المرحلة الدراسية", "Study stage", { span: 2 }),
      F("history", "semesters", "فصولك السابقة", "Your semesters so far", { span: 2 }),
      F("plannote", "note", "", "", { span: 2, text: (c, l) => (c.currentPlan
        ? (c.currentPlan.source === "start"
          ? B("هذه خطتك من بيانات المرحلة الأكاديمية التي أدخلتها عند المباشرة. عدّل ما يلزم فقط؛ يصل التعديل إلى مشرفك الدراسي ولا يُطبَّق قبل اعتماده.", "This is your plan from the academic stage data you entered at start-study. Change only what needs changing; the change goes to your academic advisor and applies once they approve it.")
          : B("هذه خطتك المعتمدة حاليًا. عدّل ما يلزم فقط؛ يصل التعديل إلى مشرفك الدراسي ولا يُطبَّق قبل اعتماده.", "This is your currently approved plan. Change only what needs changing; the change goes to your academic advisor and applies once they approve it."))
        : B("لا توجد خطة مسجّلة لمرحلتك الحالية بعد. سجّلها هنا ليعتمدها مشرفك الدراسي.", "There is no plan on file for your current stage yet. Record it here for your academic advisor to approve."))[l] }),
      F("system", "select", "نظام الدراسة", "Study system", { opts: STUDY_SYSTEM }),
      F("from", "date", "بداية المرحلة", "Stage starts"),
      F("to", "date", "نهاية المرحلة", "Stage ends", { after: "from" }),
      F("hours", "num", "إجمالي ساعات المرحلة", "Total hours in the stage"),
      F("years", "num", "عدد السنوات المعتمدة", "Approved years", { opt: true }),
      /* Asked only when the stage data itself changes, not for semester edits. */
      F("why", "area", "سبب التعديل", "Why it is changing", { span: 2, when: (v) => v.type === "edit" && planChanged(v, v.base) }),
    ],
    files: [
      { ...file("admit", "القبول الأكاديمي", "Academic admission"), when: (v) => v.type !== "edit" },
      file("plan", "الخطة الدراسية المعتمدة من الجامعة", "The plan certified by the university", true),
      /* Registering a semester or changing its courses needs the university's
         proof of registration: the schedule listing the registered courses. */
      { ...file("courseReg", "تأكيد تسجيل المواد", "Course registration confirmation"),
        hint: B("الجدول الدراسي من الجامعة يُظهر المواد المسجّلة", "Your university schedule showing the courses you're registered in"),
        when: (v) => (v.newTerms || []).length > 0 || Object.keys(v.semEdits || {}).length > 0 },
    ],
    init: () => ({ type: "add" }),
    /* Opens on the plan already on file, so the student changes, not retypes. */
    prefill: (c) => (c.currentPlan
      ? (() => { const base = Object.fromEntries(PLAN_KEYS.map((k) => [k, c.currentPlan[k] || ""])); return { type: "edit", ...base, base }; })()
      : { type: "add" }),
    /* The stage's dates must hold every semester at this university, with
       this request's semester changes counted. */
    check: (v, c) => {
      if (!v.from && !v.to) return null;
      const cur = (c.stages || []).findIndex((s) => s.status === "current");
      const st = (c.stages || [])[cur];
      const edits = v.semEdits || {};
      const terms = [
        ...(c.semesters || []).filter((s) => s.si === cur).map((s) => (s.editKey && edits[s.editKey] ? { ...s, ...edits[s.editKey] } : s)),
        ...(v.newTerms || []).filter((t) => st && t.stage && t.stage.en === st.uni.en),
      ].filter((t) => t.from && t.to);
      const out = terms.find((t) => !insideRange(t, { from: v.from, to: v.to }));
      if (!out) return null;
      const when = `${isoToDmy(out.from)} to ${isoToDmy(out.to)}`, whenAr = `${isoToDmy(out.from)} إلى ${isoToDmy(out.to)}`;
      return { [v.from && out.from < v.from ? "from" : "to"]: { msg: B(
        `«${out.term || "فصل"}» (${whenAr}) يقع خارج هذه التواريخ. يجب أن تشمل المرحلة كل فصولها.`,
        `${out.term || "A semester"} (${when}) falls outside these dates. The stage has to cover all its semesters.`) } };
    },
    /* An edit that changes nothing is not sent. */
    unchanged: (v, c) => !!c.currentPlan && v.type === "edit"
      && !planChanged(v, c.currentPlan)
      && !Object.keys(v.semEdits || {}).length && !(v.newTerms || []).length,
  },

  /* =============================== بعثتي ================================= */
  {
    id: "timeline", afterEnd: true, group: "mission", icon: "route", gate: "early", route: "timeline", view: true,
    name: B("الخط الزمني", "Timeline"),
    desc: B("مسيرة بعثتك من القبول حتى اليوم", "Your scholarship from acceptance to today"),
  },
  {
    id: "companions", code: "CO", group: "mission", icon: "users", gate: "early", flow: "three", effect: "companions", stops: ["p1"],
    name: B("المرافقون", "Companions"),
    desc: B("إضافة مرافق أو تعديله أو إنهاء العلاقة", "Add or edit a companion, or end the relationship"),
    what: [
      B("يمكن إضافة أو تعديل أكثر من مرافق في الطلب نفسه.", "You can add or edit several companions in one request."),
      B("المرافقون المعتمدون يظهرون تلقائيًا في الخطابات والتذاكر وقرار الابتعاث.", "Approved companions appear automatically in letters, tickets and the scholarship decision."),
    ],
    fields: [
      F("type", "cards", "نوع الإجراء", "Action", { opts: [
        o("add", "إضافة / تعديل مرافقين", "Add or edit companions"),
        o("end", "إنهاء علاقة مع مرافق", "End a relationship", { gate: "study" }),
        o("open", "فتح ملف مرافق دارس", "Open a studying companion's file", { d: B("دراسة اللغة للمرافق", "Language study for a companion"), gate: "study" }),
        o("mahram", "تغيير محرم", "Change mahram", { gate: "study" }),
      ] }),
      F("people", "list", "المرافقون", "Companions", { span: 2, min: 1, when: (v) => v.type === "add", cols: [
        F("name", "text", "الاسم الرباعي", "Full name", { w: 3 }),
        F("relation", "select", "صلة القرابة", "Relationship", { w: 2, opts: [o("spouse", "زوج / زوجة", "Spouse"), o("child", "ابن / ابنة", "Child"), o("mahram", "محرم", "Mahram")] }),
        F("dob", "text", "تاريخ الميلاد", "Date of birth", { w: 2, ltr: true, ph: B("يوم/شهر/سنة", "DD/MM/YYYY") }),
      ] }),
      F("who", "companions", "المرافق المعني", "Which companion", { when: (v) => v.type === "end" || v.type === "open", span: 2 }),
      F("endDate", "date", "تاريخ انتهاء العلاقة", "Date the relationship ended", { when: (v) => v.type === "end" }),
      F("institute", "text", "معهد اللغة", "Language institute", { when: (v) => v.type === "open" }),
      F("startDate", "date", "بداية الدراسة", "Study starts", { when: (v) => v.type === "open" }),
      F("mname", "text", "اسم المحرم الجديد", "New mahram's name", { when: (v) => v.type === "mahram" }),
      F("mrel", "text", "صلة القرابة", "Relationship", { when: (v) => v.type === "mahram" }),
      F("why", "area", "ملاحظات", "Notes", { opt: true, span: 2 }),
    ],
    files: [
      file("passport", "صورة من جواز السفر", "Passport copy"),
      file("visa", "صورة التأشيرة", "Visa copy", true),
      file("entry", "صورة من ختم الدخول", "Entry-stamp copy", true),
      file("leave", "إجازة دراسية أو موافقة جهة العمل", "Study leave or employer's consent", true),
    ],
    init: () => ({ type: "add" }),
  },
  {
    id: "validity", code: "UD", group: "mission", icon: "seal", gate: "decision", flow: "audit", stops: ["dec"],
    block: (v, st) => (st.transfer && v.changed === "yes" ? { why: XFER_WAIT, path: "" } : null),
    name: B("تحديث صلاحية القرار", "Renew decision validity"),
    desc: B("تجديد قرار ابتعاثك إن انتهت صلاحيته قبل المباشرة", "Renew your decision if it expires before you commence"),
    what: [B("يُعرض قرارك الحالي، وتحدد إن كان التحديث يترتب عليه تغيير في جهة الدراسة.", "Your current decision is shown; say whether renewing it changes where you will study.")],
    fields: [
      F("decision", "info", "", "", { span: 2, rows: (u, l) => [
        [B("نوع القرار", "Decision")[l], B("قرار ابتعاث برنامج خادم الحرمين الشريفين للابتعاث الخارجي", "Custodian of the Two Holy Mosques scholarship decision")[l]],
        [B("المؤسسة التعليمية", "Institution")[l], u.university[l]],
        [B("الدرجة العلمية", "Degree")[l], u.degree[l]],
      ] }),
      F("from", "date", "بداية الدراسة وفق القبول", "Study start per the admission"),
      F("to", "date", "نهاية صلاحية القرار المطلوبة", "Validity needed until", { after: "from" }),
      F("changed", "radio", "هل سيترتب على التحديث أي تغيير؟", "Does renewing change anything?", { span: 2, opts: [o("no", "لا", "No"), o("yes", "نعم", "Yes")] }),
      ...inst("", {}).map((x) => ({ ...x, when: (v) => v.changed === "yes" })),
    ],
    files: [file("admit", "القبول الأكاديمي", "Academic admission")],
    init: () => ({ changed: "no" }),
  },
  {
    id: "timing", code: "US", group: "mission", icon: "clock", gate: "study", flow: "audit", tl: B("تعديل توقيتات البعثة", "Scholarship dates changed"),
    name: B("تعديل توقيتات البعثة", "Scholarship dates"),
    desc: B("تمديد أو تأجيل أو تعديل بداية ونهاية بعثتك", "Extend, defer, or move the start and end of your scholarship"),
    what: [
      B("تحدد المرحلة المتأثرة والفترة، وتُحسب المدة ونهاية البعثة الجديدة تلقائيًا.", "Choose the stage and period; the length and the new end date are worked out for you."),
    ],
    fields: [
      F("type", "cards", "نوع التعديل", "Change", { opts: [
        o("extend", "تمديد بعثة", "Extend"), o("defer", "تأجيل بعثة", "Defer"),
        o("start", "بداية البعثة", "Start date"), o("end", "نهاية البعثة", "End date"),
      ] }),
      F("stage", "select", "المرحلة المتأثرة", "Stage affected", { opts: STAGES }),
      F("from", "date", "من تاريخ", "From"),
      F("to", "date", "إلى تاريخ", "To", { after: "from" }),
      F("span", "calc", "المدة", "Length", { a: "from", b: "to" }),
      F("why", "area", "ملاحظات", "Notes", { span: 2 }),
    ],
    files: [
      file("transcript", "كشف درجات حديث ومعتمد من المؤسسة التعليمية", "A recent transcript certified by the institution"),
      file("extra", "تقرير طبي معتمد أو مسوّغات إضافية", "A certified medical report or supporting documents", true),
    ],
    init: () => ({ type: "extend" }),
  },
  {
    id: "upgrade", code: "UP", group: "mission", icon: "cap", gate: "study", flow: "fin", tl: B("ترقية البعثة", "Scholarship upgraded"),
    block: (v, st) => (st.transfer && true ? { why: XFER_WAIT, path: "" } : null),
    name: B("ترقية البعثة", "Upgrade scholarship"),
    desc: B("الانتقال إلى مرحلة دراسية أعلى", "Move up to a higher degree"),
    what: [B("تُنشأ بعثة جديدة لمرحلة أعلى من درجتك الحالية بناءً على قبول أكاديمي جديد.", "A new scholarship is opened for the next degree up, based on a new admission.")],
    fields: [
      F("stage", "select", "الدرجة العلمية المطلوبة", "Degree sought", { opts: STAGES.filter((s) => ["ms", "phd", "fellow"].includes(s.v)) }),
      F("kind", "select", "وصف الدرجة", "Degree scope", { opts: DEGREE_KIND }),
      ...inst("", {}),
      F("from", "date", "بداية الدراسة للمرحلة", "Stage starts"),
      F("to", "date", "نهاية الدراسة للمرحلة", "Stage ends", { after: "from" }),
    ],
    files: [file("admit", "القبول الأكاديمي", "Academic admission"), file("transcript", "كشف الدرجات والوثيقة", "Transcript and certificate")],
    init: (u) => ({ country: u.country ? u.country.en : "", kind: "degree" }),
  },
  {
    id: "reopen", code: "SR", group: "mission", icon: "refresh", gate: "ended", flow: "three", tl: B("إعادة لعضوية البعثة", "Membership restored"),
    name: B("إعادة لعضوية البعثة", "Restore membership"),
    desc: B("إن أُوقفت بعثتك وأُغلق ملفك لغير التخرج أو الفصل", "If your scholarship was stopped and your file closed, other than by graduating or dismissal"),
    what: [B("تحدد الجهة التي ستعود للدراسة فيها وترفق ما يدعم طلبك.", "Say where you will resume study and attach what supports your case.")],
    fields: [
      F("email", "text", "البريد الإلكتروني", "Email", { ltr: true }),
      F("phone", "text", "رقم الجوال", "Mobile", { ltr: true }),
      F("kind", "select", "وصف الدرجة", "Degree scope", { opts: DEGREE_KIND }),
      ...inst("", {}),
      F("why", "area", "سبب طلب الإعادة", "Why you are asking", { span: 2 }),
    ],
    files: [file("admit", "القبول الأكاديمي", "Academic admission"), file("extra", "المسوّغات المطلوبة", "Supporting documents")],
    /* Most come back to where they left (after a gap year, say), so that is the starting point. */
    init: (u) => ({ email: u.email || "", phone: u.phone || "", kind: "degree", country: u.country ? u.country.en : "",
      uni: u.university ? u.university.en : "", major: u.major ? u.major.en : "" }),
  },
  {
    id: "separate", code: "SD", group: "mission", icon: "users", gate: "study", flow: "three",
    name: B("فصل بعثة تابعة", "Separate a dependent scholarship"),
    desc: B("فصل بعثة مرافق عن بعثتك", "Detach a companion's scholarship from yours"),
    what: [B("بعد تغيير المحرم، أو إنهاء دراستك، أو انتقالك إلى دولة أخرى.", "After a change of mahram, the end of your study, or your move to another country.")],
    fields: [
      F("who", "companions", "المرافق المعني", "Which companion", { span: 2 }),
      F("why", "select", "سبب المعاملة", "Reason", { span: 2, opts: [
        o("end", "إنهاء دراسة الطالب الأساسي", "The main student's study ended"),
        o("move", "انتقال الطالب الأساسي إلى دولة أخرى", "The main student moved country"),
        o("mahram", "تغيير المحرم", "Change of mahram"), o("social", "شؤون اجتماعية", "Family circumstances")] }),
      F("notes", "area", "ملاحظات", "Notes", { opt: true, span: 2 }),
    ],
    files: [file("extra", "المسوّغات المطلوبة", "Supporting documents")],
  },
  {
    id: "endstudy", code: "ES", group: "mission", icon: "flag", gate: "study", flow: "fin", danger: true, tl: B("إنهاء دراسة", "Study ended"),
    name: B("إنهاء دراسة", "End study"),
    desc: B("عند التخرج، أو إن قررت ألّا تكمل", "On graduating, or if you decide not to continue"),
    warn: B("إنهاء الدراسة يوقف الصرف ويغلق ملف بعثتك. تأكد من التاريخ قبل الإرسال.", "Ending study stops payments and closes your scholarship file. Check the date before you submit."),
    what: [B("تحدد سبب الإنهاء وتاريخه، ثم تُراجَع مستحقاتك المالية قبل الإغلاق.", "Give the reason and date; your finances are reviewed before the file closes.")],
    fields: [
      F("why", "select", "سبب الإنهاء", "Reason", { opts: [
        o("grad", "تخرّج", "Graduation"), o("early", "إنهاء مبكر", "Leaving early"), o("gap", "سنة انقطاع", "Gap year"), o("health", "ظروف صحية", "Health"),
        o("family", "ظروف أسرية", "Family circumstances"), o("job", "الحصول على وظيفة", "Took up a job"), o("other", "أخرى", "Other")] }),
      F("date", "date", "تاريخ إنهاء الدراسة", "Last day of study"),
      F("notes", "area", "ملاحظات", "Notes", { opt: true, span: 2 }),
    ],
    files: [file("cert", "وثيقة التخرج أو إفادة من الجامعة", "Graduation certificate or a letter from the university"), file("transcript", "كشف الدرجات النهائي", "Final transcript", true)],
  },
  {
    id: "cancelNomination", code: "CN", group: "mission", icon: "flag", gate: "nominee", flow: "two", danger: true, stops: ["dec"],
    name: B("إلغاء الترشيح", "Withdraw from nomination"),
    desc: B("إن لم تعد ترغب في الابتعاث", "If you no longer wish to take up the scholarship"),
    warn: B("في حال إلغاء الترشيح سيتم استبعادك من المرحلة الحالية ويلزم تقديم طلب جديد.", "If you withdraw you are removed from this round and would have to apply again."),
    fields: [
      F("rec", "info", "", "", { span: 2, rows: (u, l) => [
        [B("البرنامج", "Programme")[l], u.program[l]],
        [B("المؤسسة التعليمية", "Institution")[l], u.university[l]],
        [B("الدرجة العلمية", "Degree")[l], u.degree[l]],
        [B("الدولة", "Country")[l], u.country ? u.country[l] : "—"],
      ] }),
      F("why", "area", "سبب الإلغاء", "Reason for withdrawing", { span: 2 }),
    ],
    files: [],
  },
  {
    id: "cancelDecision", code: "CD", group: "mission", icon: "flag", gate: "predep", flow: "two", danger: true, stops: ["dec"],
    name: B("إلغاء قرار الابتعاث", "Cancel scholarship decision"),
    desc: B("لقرار لم تتم المباشرة عليه", "For a decision you have not commenced on"),
    warn: B("إلغاء القرار يُسقط ما صدر بناءً عليه من ضمانات وتذاكر.", "Cancelling the decision voids the guarantees and tickets issued under it."),
    fields: [
      F("rec", "info", "", "", { span: 2, rows: (u, l) => [
        [B("القرار", "Decision")[l], u.program[l]],
        [B("المؤسسة التعليمية", "Institution")[l], u.university[l]],
        [B("بداية الدراسة", "Study start")[l], u.startTerm[l]],
      ] }),
      F("why", "select", "سبب الإلغاء", "Reason", { span: 2, opts: [
        o("admission", "تعذّر الحصول على القبول", "Could not secure admission"), o("visa", "تعذّر الحصول على التأشيرة", "Could not obtain the visa"),
        o("personal", "ظروف شخصية", "Personal circumstances"), o("other", "أخرى", "Other")] }),
      F("notes", "area", "تفاصيل", "Details", { span: 2 }),
    ],
  },

  /* ============================== المساعدة =============================== */
  {
    id: "inquiry", group: "help", icon: "chat", gate: "always", route: "messages", view: true, afterEnd: true, stops: ["p2"],
    name: B("اسأل مشرفك", "Ask your advisor"),
    desc: B("محادثة مباشرة، بلا نماذج ولا أرقام تذاكر", "A direct conversation, with no forms or ticket numbers"),
  },
  {
    id: "appointment", code: "BK", group: "help", icon: "cal", gate: "early", flow: "two",
    name: B("حجز موعد", "Book an appointment"),
    desc: B("لقاء مع الملحقية حضوريًا أو عن بُعد", "Meet the mission in person or remotely"),
    what: [B("تختار الموضوع واليوم والوقت، ويصلك تأكيد الموعد في صندوق الوارد.", "Choose a topic, day and time; the confirmation arrives in your inbox.")],
    fields: [
      F("topic", "select", "موضوع الموعد", "Topic", { opts: [
        o("study", "الشؤون الدراسية", "Academic affairs"), o("fin", "الشؤون المالية", "Financial affairs"),
        o("comp", "شؤون المرافقين", "Companion affairs"), o("other", "أخرى", "Other")] }),
      F("mode", "radio", "طريقة اللقاء", "How", { opts: [o("remote", "عن بُعد", "Remote"), o("visit", "حضوري", "In person")] }),
      F("date", "date", "اليوم", "Day", { future: true }),
      F("slot", "select", "الوقت", "Time", { opts: ["09:00", "09:30", "10:00", "10:30", "11:00", "13:00", "13:30", "14:00", "14:30"].map((x) => o(x, x, x)) }),
      F("notes", "area", "ما الذي تودّ مناقشته؟", "What would you like to discuss?", { opt: true, span: 2 }),
    ],
    files: [],
    init: () => ({ mode: "remote" }),
  },
  {
    id: "support", group: "help", icon: "info", gate: "always", route: "messages/new/tech", view: true, afterEnd: true,
    name: B("مشكلة تقنية", "Technical problem"),
    desc: B("أخبرنا بما تعطّل في المنصة", "Tell us what broke in the portal"),
  },
];

export const svcById = (id) => SERVICES.find((s) => s.id === id);
export const flowOf = (svc, values) => FLOW[(svc.flowOf && svc.flowOf(values || {})) || svc.flow] || FLOW.two;
export const codeOf = (svc, values) => (svc.codeOf && svc.codeOf(values || {})) || svc.code || "RQ";

/* ---- gating ---------------------------------------------------------------
   One rule set, used by the catalogue, the form, and the journey strip. */
export function gateOk(gate, g) {
  switch (gate) {
    case "always": return true;
    case "early": return g.accepted;
    case "decision": return g.decided;
    case "nominee": return g.accepted && !g.decided;
    case "predep": return g.decided && !g.studying;
    case "study": return g.studying && !g.ended;      // enrolled and still active
    case "started": return g.studying;                // enrolled at some point, ended or not
    case "ended": return !!g.ended && g.endReason !== "grad" && g.endReason !== "dismissed";
    default: return true;
  }
}
export const GATE_WHY = {
  early:    B("يُفتح بعد قبولك", "Opens once you are accepted"),
  decision: B("يُفتح بعد صدور قرار ابتعاثك", "Opens once your decision is issued"),
  nominee:  B("متاح قبل صدور القرار فقط", "Only before your decision is issued"),
  predep:   B("متاح بين صدور القرار ومباشرة الدراسة", "Only between your decision and commencing"),
  study:    B("يُفتح بعد مباشرة دراستك", "Opens once you commence study"),
  started:  B("يُفتح بعد مباشرة دراستك", "Opens once you commence study"),
  ended:    B("متاح فقط إن أُوقفت بعثتك أثناء الدراسة لغير التخرج أو الفصل", "Only if your scholarship was stopped during study, other than by graduating or dismissal"),
  closed:   B("أُغلق ملف بعثتك", "Your scholarship file is closed"),
  over:     B("انتهت بعثتك، هذه الخدمة لم تعد متاحة", "Your scholarship has ended, so this is no longer available"),
};
/* Why a service is closed to this student right now — or null if it is open.
   A withdrawn nomination or cancelled decision closes everything but help; an
   ended scholarship keeps only what a leaver still needs. */
export function svcWhyLocked(svc, g) {
  if (g.closed) return svc.gate === "always" ? null : GATE_WHY.closed;
  if (g.ended && !svc.afterEnd && svc.gate !== "ended" && svc.gate !== "always") return GATE_WHY.over;
  /* Services kept open after the scholarship ends (compensation, back pay,
     letters...) only need you to have studied at some point, not to still be. */
  const gate = g.ended && svc.afterEnd && svc.gate === "study" ? "started" : svc.gate;
  return gateOk(gate, g) ? null : (GATE_WHY[gate] || GATE_WHY.early);
}
export function optionLocked(o, g, svc) {
  if (g.ended && svc && svc.endOnly && !o.afterEnd) return GATE_WHY.over;
  if (o.gate && !gateOk(o.gate, g)) return GATE_WHY[o.gate] || GATE_WHY.study;
  return null;
}

/* ---- one request of a kind at a time --------------------------------------
   Two open requests for the same thing just queue twice and confuse everyone.
   "The same thing" is the service plus whatever makes it distinct — its request
   type by default, or the fields named in `dupBy`. */
export function dupKey(svc, values) {
  const v = values || {};
  const keys = svc.dupBy || (svc.fields || []).filter((f) => f.k === "type" || f.k === "kind").map((f) => f.k);
  return svc.id + "|" + keys.map((k) => (v[k] == null ? "" : String(v[k]).trim().toLowerCase())).join("|");
}
export const openDuplicate = (svc, values, reqs) =>
  (reqs || []).find((r) => r.svc === svc.id && r.status === "review" && dupKey(svc, r.values) === dupKey(svc, values)) || null;

/* What an approval does — said before the student submits, not discovered after. */
export const THEN = {
  profile: B("تُحدَّث بياناتك في ملفك عند الاعتماد، لا قبله.", "Your record is updated on approval, not before."),
  bank: B("تُودَع مخصصاتك القادمة في الحساب الجديد.", "Your next payments go to the new account."),
  definition: B("يصدر الخطاب ويُضاف إلى ملفاتك.", "The letter is issued and added to your files."),
  ticket: B("يصدر أمر الإركاب بعد أن تؤكد حجزك لدى الخطوط السعودية.", "The boarding order is issued once you confirm your booking with Saudia."),
  guarantee: B("يصدر الضمان ويُضاف إلى ملفاتك، أو يُنهى الضمان المحدد.", "The guarantee is issued into your files, or the chosen one is ended."),
  compensation: B("يُضاف المبلغ إلى كشف حسابك.", "The amount is added to your statement."),
  differences: B("تُحسب مخصصات الفترة وتُضاف إلى كشف حسابك.", "The period's allowance is worked out and added to your statement."),
  allocation: B("تتغير حالة صرف مخصصك من التاريخ الذي حددته.", "Your payment status changes from the date you chose."),
  reports: B("يُسجَّل التقرير في ملفك ويُحدَّث معدلك التراكمي.", "The report is recorded and your cumulative GPA is updated."),
  change: B("يُحدَّث تخصصك أو جامعتك أو دولتك في ملفك وفي الخط الزمني.", "Your major, university or country is updated on your record and timeline."),
  studyplan: B("تُطبَّق الخطة على مرحلتك الحالية عند اعتماد مشرفك الدراسي.", "The plan applies to your current stage once your academic advisor approves it."),
  companions: B("يُحدَّث سجل مرافقيك، ويظهرون تلقائيًا في الخطابات والتذاكر.", "Your companions list is updated; they then appear in letters and tickets."),
  validity: B("تُمدَّد صلاحية قرارك حتى التاريخ المطلوب.", "Your decision's validity is extended to the date you asked for."),
  timing: B("تُحدَّث تواريخ بعثتك؛ التأجيل يوقف الصرف حتى نهايته.", "Your scholarship dates are updated; a deferral pauses payments until it ends."),
  upgrade: B("تُفتح مرحلة دراسية جديدة وتُحدَّث درجتك وجامعتك.", "A new study stage opens and your degree and university are updated."),
  reopen: B("تُعاد عضويتك في البعثة ويُستأنف الصرف.", "Your membership is restored and payments resume."),
  separate: B("يُفصل المرافق عن بعثتك ويُزال من سجل مرافقيك.", "The companion is detached from your scholarship and removed from your list."),
  endstudy: B("تُغلق بعثتك ويتوقف الصرف من تاريخ الإنهاء، وتُسحب طلباتك المفتوحة.", "Your scholarship closes, payments stop from the end date, and your open requests are withdrawn."),
  cancelNomination: B("يُغلق ملفك، وتُلغى رحلة الالتحاق وكل ما صدر لك.", "Your file closes; the journey and everything issued to you are cancelled."),
  cancelDecision: B("يُلغى القرار وكل ما صدر بناءً عليه من ضمانات وخطابات وتذاكر.", "The decision and everything issued under it (guarantees, letters, tickets) are voided."),
  appointment: B("يُثبَّت الموعد ويظهر في صندوق الوارد.", "The appointment is confirmed and appears in your inbox."),
  repeat: B("تُسجَّل السنة المعادة وتُحدَّث نهاية بعثتك إن كانت سنة التخرج.", "The repeat year is recorded and your end date moves if it is your final year."),
  warning: B("تصبح حالة الإنذار «غير فعّال».", "The warning becomes inactive."),
  scitrip: B("يمكنك بعدها طلب البدل من «تعويض».", "You can then claim the allowance through Compensation."),
  tutoring: B("يمكنك بعدها طلب البدل من «تعويض».", "You can then claim the allowance through Compensation."),
  courses: B("تُضاف المواد إلى سجلك الدراسي.", "The courses are added to your academic record."),
  extra: B("تُحدَّث بياناتك وتُراجَع بدلاتك وفقها.", "Your record is updated and your allowances reviewed against it."),
};

/* The fields a request actually shows, given what has been filled in so far. */
export const visibleFields = (svc, values) =>
  (svc.fields || []).filter((f) => !f.when || f.when(values || {}));
export const visibleFiles = (svc, values) =>
  (svc.files || []).filter((f) => !f.when || f.when(values || {}));
export const optionsOf = (f, values) => (f.optsOf ? f.optsOf(values || {}) : f.opts) || [];
