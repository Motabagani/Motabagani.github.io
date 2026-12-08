/* Everything the MOE or the cultural mission can issue into Files. */
export const DOC_TYPES = {
  award: {
    code: "AWD", issuer: "moe", icon: "seal",
    title: { ar: "قرار الابتعاث", en: "Scholarship award decision" },
    sub:   { ar: "يثبت ابتعاثك ومسارك وجهة الدراسة.", en: "Confirms your scholarship, track and destination." },
  },
  fgAdmission: {
    code: "FGA", issuer: "sacm", icon: "doc",
    title: { ar: "الضمان المالي للقبول", en: "Admission financial guarantee" },
    sub:   { ar: "يُقدَّم للجامعة لإصدار القبول والـ I-20، وللسفارة مع طلب التأشيرة.", en: "Presented to the university for admission and the I-20, and to the embassy with your visa application." },
  },
  fgAcademic: {
    code: "FGT", issuer: "sacm", icon: "cap",
    title: { ar: "الضمان المالي الأكاديمي", en: "Academic financial guarantee" },
    sub:   { ar: "يغطي رسوم الفصل الدراسي المعتمد ويُقدَّم لإدارة القبول والتسجيل.", en: "Covers the approved term's tuition; presented to the registrar." },
  },
  /* Post-nomination services the ministry issues through Safeer to support the
     visa — handed to the student alongside the decision and the guarantee. */
  embassyLetter: {
    code: "EMB", issuer: "moe", icon: "doc",
    title: { ar: "خطاب السفارة", en: "Embassy letter" },
    sub:   { ar: "يُقدَّم لسفارة دولة الدراسة ضمن طلب تأشيرة الطالب.", en: "Presented to your destination's embassy with the student-visa application." },
  },
  policeLetter: {
    code: "PCC", issuer: "moe", icon: "doc",
    title: { ar: "خطاب الأدلة الجنائية", en: "Criminal-records letter" },
    sub:   { ar: "لاستخراج شهادة الأدلة الجنائية عند اشتراط دولة الدراسة لها في التأشيرة.", en: "For a police-clearance certificate, when your destination requires one for the visa." },
  },
  /* Any تعريف letter requested from the services menu. The specific kind
     (visa renewal, bank, housing…) rides on the document as `title`. */
  letter: {
    code: "DEF", issuer: "sacm", icon: "doc",
    title: { ar: "خطاب تعريف", en: "Definition letter" },
    sub:   { ar: "خطاب رسمي صادر بناءً على طلبك.", en: "An official letter issued at your request." },
  },
};
/* A document may carry its own title (a requested letter does); fall back to
   the kind's. */
export const docTitle = (doc, lang) => ((doc && doc.title) || (DOC_TYPES[doc.kind] || {}).title || {})[lang] || "";
export const ISSUERS = {
  moe:  { ar: "وزارة التعليم", en: "Ministry of Education", short: "MOE" },
  sacm: { ar: "الملحقية الثقافية", en: "Saudi Arabian Cultural Mission", short: "SACM" },
};
