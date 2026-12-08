// Visa / permit / residence types by issuing country, ported verbatim from the
// web (src/rafeeq/data/airports.js VISA_GROUPS and src/rafeeq/ui/Combo.jsx).
// Values keep the web's "group|index" (visa) and "P:" / "R:" prefixed forms so a
// saved answer reads the same on both.
type Bi = { en: string; ar: string };
type VisaGroup = { grp: string; ar: string; items: string[]; arItems: string[] };

export const VISA_GROUPS: VisaGroup[] =[
 {grp:'United States',ar:'الولايات المتحدة',items:['F-1: Academic student','F-2: Dependent of F-1','J-1: Exchange visitor','J-2: Dependent of J-1','M-1: Vocational student','M-2: Dependent of M-1'],arItems:['F-1: تأشيرة طالب','F-2: مرافق حامل F-1','J-1: زائر تبادل','J-2: مرافق حامل J-1','M-1: طالب مهني','M-2: مرافق حامل M-1']},
 {grp:'United Kingdom',ar:'المملكة المتحدة',items:['Student visa','Child Student visa','Student dependant: partner','Student dependant: child'],arItems:['تأشيرة طالب','تأشيرة طالب قاصر','مرافق طالب: الزوج/الزوجة','مرافق طالب: طفل']},
 {grp:'Canada',ar:'كندا',items:['Study permit','Spouse open work permit','Dependent visitor record','Minor child study permit'],arItems:['تصريح دراسة','تصريح عمل مفتوح للزوج/الزوجة','سجل زائر لمرافق','تصريح دراسة لطفل قاصر']},
 {grp:'Australia',ar:'أستراليا',items:['Student visa (subclass 500)','Student dependent (subclass 500)','Student Guardian (subclass 590)'],arItems:['تأشيرة طالب (500)','مرافق طالب (500)','وصي طالب (590)']},
 {grp:'New Zealand',ar:'نيوزيلندا',items:['Student visa','Partner of a Student visa','Dependent Child Student visa'],arItems:['تأشيرة طالب','تأشيرة شريك طالب','تأشيرة طفل مرافق']},
 {grp:'Schengen / Europe',ar:'شنغن / أوروبا',items:['National student visa (type D)','Student residence permit','Family reunification permit'],arItems:['تأشيرة طالب وطنية (نوع D)','تصريح إقامة طالب','تصريح لمّ شمل عائلي']},
 {grp:'Ireland',ar:'أيرلندا',items:['Stamp 2: Student','Stamp 3: Dependent'],arItems:['Stamp 2: طالب','Stamp 3: مرافق']},
 {grp:'Japan',ar:'اليابان',items:['Student (Ryugaku)','Dependent (Kazoku Taizai)'],arItems:['طالب (Ryugaku)','مرافق (Kazoku Taizai)']},
 {grp:'South Korea',ar:'كوريا الجنوبية',items:['D-2 Student','F-3 Dependent'],arItems:['D-2 طالب','F-3 مرافق']},
 {grp:'China',ar:'الصين',items:['X1: Long-term student','X2: Short-term student','S1 / S2: Family of student'],arItems:['X1: طالب طويل الأمد','X2: طالب قصير الأمد','S1 / S2: عائلة طالب']},
 {grp:'Gulf & Middle East',ar:'الخليج والشرق الأوسط',items:['Student residence visa','Family / dependent residence visa'],arItems:['تأشيرة إقامة طالب','تأشيرة إقامة عائلية / مرافق']},
 {grp:'Other region',ar:'منطقة أخرى',items:['Student visa','Dependent / family visa','Residence permit (study)'],arItems:['تأشيرة طالب','تأشيرة مرافق / عائلية','تصريح إقامة (دراسة)']},
];

const SCHENGEN = new Set<string>(["Austria","Belgium","Bulgaria","Croatia","Cyprus","Czechia","Denmark","Estonia","Finland","France","Germany","Greece","Hungary","Iceland","Italy","Latvia","Liechtenstein","Lithuania","Luxembourg","Malta","Monaco","Netherlands","Norway","Poland","Portugal","Romania","Slovakia","Slovenia","Spain","Sweden","Switzerland"]);
const MIDEAST = new Set<string>(["Saudi Arabia","United Arab Emirates","Qatar","Kuwait","Bahrain","Oman","Jordan","Egypt","Lebanon","Iraq","Syria","Yemen","Palestine","Morocco","Tunisia","Algeria","Libya","Turkey"]);

export const visaGroupOf = (country: string) => {
  if (!country) return null;
  const own = VISA_GROUPS.find((g) => g.grp === country);
  if (own) return own;
  const name = SCHENGEN.has(country) ? 'Schengen / Europe' : MIDEAST.has(country) ? 'Gulf & Middle East' : 'Other region';
  return VISA_GROUPS.find((g) => g.grp === name) || null;
};

const L2 = (en: string, ar: string): Bi => ({ en, ar });
const PERMIT_TYPES: Record<string, Bi[]> = {
  "United States": [L2("OPT work authorization (EAD)", "تصريح عمل OPT (EAD)"), L2("STEM OPT extension", "تمديد STEM OPT"), L2("CPT authorization", "تصريح تدريب CPT"), L2("Change of status approval (I-797)", "موافقة تغيير الوضع (I-797)")],
  "United Kingdom": [L2("Entry clearance vignette", "ملصق إذن الدخول"), L2("Short-term study permission", "إذن دراسة قصير")],
  "Canada": [L2("Study permit", "تصريح دراسة"), L2("Co-op work permit", "تصريح عمل تعاوني (Co-op)"), L2("Spouse open work permit", "تصريح عمل مفتوح للزوج/الزوجة"), L2("Post-graduation work permit", "تصريح عمل بعد التخرج")],
  "Australia": [L2("Student visa grant notice", "إشعار منح تأشيرة الطالب")],
  "New Zealand": [L2("Student visa approval letter", "خطاب موافقة تأشيرة الطالب")],
  "Schengen / Europe": [L2("Entry permit for study", "تصريح دخول للدراسة"), L2("Work permission for students", "إذن عمل للطلاب")],
  "Ireland": [L2("Study permission (Stamp 2)", "إذن دراسة (Stamp 2)")],
  "Japan": [L2("Permission for part-time work", "إذن العمل الجزئي"), L2("Re-entry permit", "تصريح إعادة الدخول")],
  "South Korea": [L2("Part-time work permit", "تصريح عمل جزئي"), L2("Re-entry permit", "تصريح إعادة الدخول")],
  "China": [L2("Off-campus internship permit", "تصريح تدريب خارج الجامعة")],
  "Gulf & Middle East": [L2("Entry permit for study", "تصريح دخول للدراسة")],
  "Other region": [L2("Study permit", "تصريح دراسة"), L2("Entry permit", "تصريح دخول"), L2("Work permit", "تصريح عمل")],
  _sg: [L2("Student's Pass", "تصريح الطالب"), L2("Dependant's Pass", "تصريح المرافق"), L2("Long-Term Visit Pass", "تصريح زيارة طويلة")],
};
const RESIDENCE_TYPES: Record<string, Bi[]> = {
  "United States": [L2("Permanent resident card", "بطاقة الإقامة الدائمة")],
  "United Kingdom": [L2("eVisa status: Student", "حالة eVisa: طالب"), L2("Biometric residence permit (BRP)", "تصريح الإقامة البيومتري (BRP)"), L2("eVisa status: Dependant", "حالة eVisa: مرافق")],
  "Canada": [L2("Permanent resident card", "بطاقة الإقامة الدائمة")],
  "Australia": [L2("Permanent residence", "إقامة دائمة")],
  "New Zealand": [L2("Resident visa", "تأشيرة إقامة")],
  "Schengen / Europe": [L2("Student residence permit", "تصريح إقامة طالب"), L2("Validated long-stay visa (VLS-TS)", "تأشيرة إقامة طويلة مفعّلة (VLS-TS)"), L2("Family residence permit", "تصريح إقامة عائلي")],
  "Ireland": [L2("Irish Residence Permit (IRP)", "تصريح الإقامة الأيرلندي (IRP)")],
  "Japan": [L2("Residence card: College Student", "بطاقة الإقامة: طالب"), L2("Residence card: Dependent", "بطاقة الإقامة: مرافق")],
  "South Korea": [L2("Residence card (ARC): Student", "بطاقة الإقامة (ARC): طالب"), L2("Residence card (ARC): Dependent", "بطاقة الإقامة (ARC): مرافق")],
  "China": [L2("Residence permit for study", "تصريح إقامة للدراسة"), L2("Residence permit for family", "تصريح إقامة عائلي")],
  "Gulf & Middle East": [L2("Residence (iqama): student", "إقامة: طالب"), L2("Residence (iqama): family", "إقامة: عائلية")],
  "Other region": [L2("Residence permit: study", "تصريح إقامة: دراسة"), L2("Residence permit: family", "تصريح إقامة: عائلي"), L2("Permanent residence", "إقامة دائمة")],
  _sg: [L2("Student's Pass card", "بطاقة تصريح الطالب"), L2("Permanent residence", "إقامة دائمة")],
};

export type Opt = { v: string; label: string };

// The types the issuing country grants for a classification.
export function typeOptions(lang: 'ar' | 'en', country: string, cls: string): Opt[] {
  const g = visaGroupOf(country);
  if (!g) return [];
  if (cls === 'visa' || !cls) return g.items.map((en, k) => ({ v: g.grp + '|' + k, label: lang === 'ar' ? g.arItems[k] : en }));
  const table = cls === 'permit' ? PERMIT_TYPES : RESIDENCE_TYPES;
  const list = country === 'Singapore' ? table._sg : table[g.grp] || table['Other region'];
  const tag = (cls === 'permit' ? 'P:' : 'R:') + (country === 'Singapore' ? 'SG' : g.grp);
  return list.map((x, k) => ({ v: tag + '|' + k, label: lang === 'ar' ? x.ar : x.en }));
}
