/* The steps a waiting transfer needs, in order, for the home card and the
   stage list. `x` is transferProgress (see transferReady in outcomes.js). */
export function transferSteps(x, lang) {
  if (!x || !x.pending) return [];
  const ar = lang === "ar";
  const steps = [
    { k: "report", ok: x.finished, path: "services/reports",
      text: ar ? `اعتماد تقرير فصلك الحالي في ${x.from.uni.ar}` : `Report approved for your current semester at ${x.from.uni.en}`,
      btn: ar ? "تقرير دراسي" : "Academic report" },
  ];
  if (x.needVisa) {
    const c = x.country;
    steps.push({ k: "visa", ok: x.visa, path: "services/visadata",
      text: ar ? `تأشيرة ${c ? c.ar : "الدولة الجديدة"} مسجّلة في ملفك` : `Visa for ${c ? c.en : "the new country"} recorded on your profile`,
      btn: ar ? "بيانات التأشيرة" : "Visa data" });
  }
  steps.push({ k: "ticket", ok: x.ticket, opt: true, path: "services/ticket", locked: x.needVisa && !x.visa,
    text: ar ? `تذكرة سفرك إلى ${x.to.uni.ar}` : `Travel ticket to ${x.to.uni.en}`,
    btn: ar ? "تذاكر السفر" : "Travel tickets" });
  steps.push({ k: "term", ok: x.scheduled, path: "services/studyplan",
    text: ar ? `تسجيل فصلك الأول في ${x.to.uni.ar}` : `First semester registered at ${x.to.uni.en}`,
    btn: ar ? "الخطة الدراسية" : "Study plan" });
  return steps;
}
