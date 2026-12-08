// University + award data, generated from the web app's domain.js. Used by the
// login "feeling lucky" flow to draw a plausible scholarship file.
export type Bi = { ar: string; en: string };
export type Uni = { r: number; en: string; ar: string; c: string };

export const UNIS: Uni[] = [
 {
  "r": 1,
  "en": "Harvard University",
  "ar": "جامعة هارفارد",
  "c": "US"
 },
 {
  "r": 2,
  "en": "Stanford University",
  "ar": "جامعة ستانفورد",
  "c": "US"
 },
 {
  "r": 3,
  "en": "Massachusetts Institute of Technology",
  "ar": "معهد ماساتشوستس للتقنية",
  "c": "US"
 },
 {
  "r": 4,
  "en": "University of Cambridge",
  "ar": "جامعة كمبردج",
  "c": "UK"
 },
 {
  "r": 5,
  "en": "University of California Berkeley",
  "ar": "جامعة كاليفورنيا بيركلي",
  "c": "US"
 },
 {
  "r": 6,
  "en": "University of Oxford",
  "ar": "جامعة أكسفورد",
  "c": "UK"
 },
 {
  "r": 7,
  "en": "Princeton University",
  "ar": "جامعة برينستون",
  "c": "US"
 },
 {
  "r": 8,
  "en": "Columbia University",
  "ar": "جامعة كولومبيا",
  "c": "US"
 },
 {
  "r": 9,
  "en": "California Institute of Technology",
  "ar": "معهد كاليفورنيا للتقنية",
  "c": "US"
 },
 {
  "r": 10,
  "en": "University of Chicago",
  "ar": "جامعة شيكاغو",
  "c": "US"
 },
 {
  "r": 11,
  "en": "Yale University",
  "ar": "جامعة يال",
  "c": "US"
 },
 {
  "r": 12,
  "en": "Cornell University",
  "ar": "جامعة كورنيل",
  "c": "US"
 },
 {
  "r": 13,
  "en": "UCL",
  "ar": "يونيفرستي كوليج لندن",
  "c": "UK"
 },
 {
  "r": 14,
  "en": "University of Pennsylvania",
  "ar": "جامعة بنسلفانيا",
  "c": "US"
 },
 {
  "r": 15,
  "en": "University of California Los Angeles",
  "ar": "جامعة كاليفورنيا لوس أنجلوس",
  "c": "US"
 },
 {
  "r": 16,
  "en": "University of Washington",
  "ar": "جامعة واشنطن",
  "c": "US"
 },
 {
  "r": 17,
  "en": "Tsinghua University",
  "ar": "جامعة تسينغهوا",
  "c": "CN"
 },
 {
  "r": 18,
  "en": "Johns Hopkins University",
  "ar": "جامعة جونز هوبكنز",
  "c": "US"
 },
 {
  "r": 19,
  "en": "ETH Zurich",
  "ar": "المعهد التقني الاتحادي — زيورخ",
  "c": "CH"
 },
 {
  "r": 20,
  "en": "Peking University",
  "ar": "جامعة بكين",
  "c": "CN"
 },
 {
  "r": 21,
  "en": "University of Toronto",
  "ar": "جامعة تورنتو",
  "c": "CA"
 },
 {
  "r": 22,
  "en": "Imperial College London",
  "ar": "إمبريال كوليج لندن",
  "c": "UK"
 },
 {
  "r": 23,
  "en": "National University of Singapore",
  "ar": "جامعة سنغافورة الوطنية",
  "c": "SG"
 },
 {
  "r": 24,
  "en": "Carnegie Mellon University",
  "ar": "جامعة كارنيجي ميلون",
  "c": "US"
 },
 {
  "r": 25,
  "en": "University of Michigan Ann Arbor",
  "ar": "جامعة ميتشيجان — آن أربر",
  "c": "US"
 },
 {
  "r": 26,
  "en": "University of Tokyo",
  "ar": "جامعة طوكيو",
  "c": "JP"
 },
 {
  "r": 27,
  "en": "Université Paris Saclay",
  "ar": "جامعة باريس ساكلاي",
  "c": "FR"
 },
 {
  "r": 28,
  "en": "University of California San Diego",
  "ar": "جامعة كاليفورنيا سان دييغو",
  "c": "US"
 },
 {
  "r": 29,
  "en": "Zhejiang University",
  "ar": "جامعة جيجيانغ",
  "c": "CN"
 },
 {
  "r": 30,
  "en": "Washington University in St Louis",
  "ar": "جامعة واشنطن في سانت لويس",
  "c": "US"
 },
 {
  "r": 31,
  "en": "New York University",
  "ar": "جامعة نيويورك",
  "c": "US"
 },
 {
  "r": 32,
  "en": "University of Illinois Urbana-Champaign",
  "ar": "جامعة إلينوي في أوربانا-شامبين",
  "c": "US"
 },
 {
  "r": 33,
  "en": "Penn State University",
  "ar": "جامعة ولاية بنسلفانيا",
  "c": "US"
 }
];
export const DEGREES = [
 {
  "en": "Bachelor’s",
  "ar": "بكالوريوس",
  "lvl": "ug"
 },
 {
  "en": "Master’s",
  "ar": "ماجستير",
  "lvl": "ug"
 },
 {
  "en": "Doctorate (PhD)",
  "ar": "دكتوراه",
  "lvl": "phd"
 }
] as const;
export const TERMS: Bi[] = [
 {
  "en": "Fall 2026",
  "ar": "خريف ٢٠٢٦"
 },
 {
  "en": "Spring 2027",
  "ar": "ربيع ٢٠٢٧"
 },
 {
  "en": "Summer 2027",
  "ar": "صيف ٢٠٢٧"
 },
 {
  "en": "Fall 2027",
  "ar": "خريف ٢٠٢٧"
 }
];
export const COMMON_MAJORS: Bi[] = [
 {
  "en": "Computer Science",
  "ar": "علوم الحاسب"
 },
 {
  "en": "Computer Science & Economics",
  "ar": "علوم الحاسب والاقتصاد"
 },
 {
  "en": "Software Engineering",
  "ar": "هندسة البرمجيات"
 },
 {
  "en": "Electrical Engineering",
  "ar": "الهندسة الكهربائية"
 },
 {
  "en": "Mechanical Engineering",
  "ar": "الهندسة الميكانيكية"
 },
 {
  "en": "Civil Engineering",
  "ar": "الهندسة المدنية"
 },
 {
  "en": "Data Science",
  "ar": "علم البيانات"
 },
 {
  "en": "Artificial Intelligence",
  "ar": "الذكاء الاصطناعي"
 },
 {
  "en": "Cybersecurity",
  "ar": "الأمن السيبراني"
 },
 {
  "en": "Business Administration",
  "ar": "إدارة الأعمال"
 },
 {
  "en": "Finance",
  "ar": "التمويل"
 },
 {
  "en": "Accounting",
  "ar": "المحاسبة"
 },
 {
  "en": "Economics",
  "ar": "الاقتصاد"
 },
 {
  "en": "Law",
  "ar": "القانون"
 },
 {
  "en": "Medicine",
  "ar": "الطب"
 },
 {
  "en": "Pharmacy",
  "ar": "الصيدلة"
 },
 {
  "en": "Public Health",
  "ar": "الصحة العامة"
 },
 {
  "en": "Chemistry",
  "ar": "الكيمياء"
 },
 {
  "en": "Physics",
  "ar": "الفيزياء"
 },
 {
  "en": "Mathematics",
  "ar": "الرياضيات"
 },
 {
  "en": "Architecture",
  "ar": "العمارة"
 },
 {
  "en": "Graphic Design",
  "ar": "التصميم الجرافيكي"
 },
 {
  "en": "Media & Journalism",
  "ar": "الإعلام والصحافة"
 },
 {
  "en": "Political Science",
  "ar": "العلوم السياسية"
 },
 {
  "en": "International Relations",
  "ar": "العلاقات الدولية"
 },
 {
  "en": "Psychology",
  "ar": "علم النفس"
 },
 {
  "en": "Education",
  "ar": "التربية"
 }
];
export const PROGRAMS: Record<string, { key: string; ar: string; en: string }[]> = {
 "ug": [
  {
   "key": "imdad",
   "ar": "برنامج خادم الحرمين الشريفين للابتعاث — مسار إمداد",
   "en": "Custodian of the Two Holy Mosques Scholarship Program — Imdad path"
  },
  {
   "key": "ruwad",
   "ar": "برنامج خادم الحرمين الشريفين للابتعاث — مسار الرواد",
   "en": "Custodian of the Two Holy Mosques Scholarship Program — Ruwad path"
  }
 ],
 "phd": [
  {
   "key": "rd",
   "ar": "برنامج خادم الحرمين الشريفين للابتعاث — مسار البحث والتطوير",
   "en": "Custodian of the Two Holy Mosques Scholarship Program — Research & Development path"
  }
 ]
};
export const COUNTRY: Record<string, Bi> = {
 "US": {
  "en": "United States",
  "ar": "الولايات المتحدة الأمريكية"
 },
 "UK": {
  "en": "United Kingdom",
  "ar": "بريطانيا"
 },
 "CA": {
  "en": "Canada",
  "ar": "كندا"
 },
 "CN": {
  "en": "China",
  "ar": "الصين"
 },
 "CH": {
  "en": "Switzerland",
  "ar": "سويسرا"
 },
 "SG": {
  "en": "Singapore",
  "ar": "سنغافورة"
 },
 "JP": {
  "en": "Japan",
  "ar": "اليابان"
 },
 "FR": {
  "en": "France",
  "ar": "فرنسا"
 }
};

export type Award = {
  uni: Bi; degree: Bi; major: Bi; term: Bi; program: Bi; country: Bi;
  code?: string; // study country (ISO-ish, UK not GB)
  flag?: string; // legacy: saved awards stored an emoji here; never rendered
};

const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

// Draw a random, internally-consistent award. If a university name is given,
// use it; otherwise pick one.
export function assignAward(chosenUniEn?: string): Award {
  const uni = (chosenUniEn && UNIS.find((u) => u.en === chosenUniEn)) || pick(UNIS);
  const deg = pick(DEGREES as readonly { en: string; ar: string; lvl: string }[]);
  const maj = pick(COMMON_MAJORS);
  const term = pick(TERMS);
  const prog = pick(PROGRAMS[deg.lvl] || PROGRAMS.ug);
  const ctry = COUNTRY[uni.c] || { ar: uni.c, en: uni.c };
  return {
    uni: { ar: uni.ar, en: uni.en },
    degree: { ar: deg.ar, en: deg.en },
    major: { ar: maj.ar, en: maj.en },
    term,
    program: { ar: prog.ar, en: prog.en },
    country: ctry,
    code: uni.c,
  };
}
