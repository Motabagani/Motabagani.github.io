/* Student-visa guides, one per study country Rafeeq places students in.

   Written for a Saudi government-sponsored student applying from the Kingdom.
   Checked against official and university sources in November 2026; rules and
   fees change, so every guide links the official page and says so. Fees are
   left out on purpose: they move more often than the steps do. */

const B = (ar, en) => ({ ar, en });

/* What every guide starts from: the documents Rafeeq already issues. */
export const VISA_COMMON = [
  B("من «ملفاتي» في رفيق: خطاب السفارة، وخطاب الأدلة الجنائية، والضمان المالي. الضمان المالي هو إثبات تمويلك أمام أي سفارة.",
    "From Files in Rafeeq: the embassy letter, the police-clearance letter and your financial guarantee. The guarantee is your proof of funding for any embassy."),
  B("جواز سفر ساري لمدة لا تقل عن ستة أشهر بعد تاريخ سفرك، وصور شخصية حديثة.",
    "A passport valid for at least six months beyond your travel date, and recent photos."),
];

export const VISA_GUIDES = {
  US: {
    visa: B("تأشيرة الطالب F-1", "F-1 student visa"),
    where: B("السفارة الأمريكية في الرياض أو القنصلية في جدة أو الظهران. يجب أن تكون المقابلة في بلد جنسيتك أو إقامتك.",
             "The U.S. Embassy in Riyadh or the consulates in Jeddah and Dhahran. The interview must be in your country of nationality or residence."),
    steps: [
      B("تُصدر لك الجامعة نموذج I-20 بعد استلامها ضمانك المالي.", "Your university issues your Form I-20 once it receives your financial guarantee."),
      B("ادفع رسوم SEVIS I-901 واحتفظ بالإيصال.", "Pay the SEVIS I-901 fee and keep the receipt."),
      B("عبّئ نموذج DS-160 واذكر فيه جميع حساباتك في وسائل التواصل، واجعلها عامة قبل المقابلة.", "Complete the DS-160, list every social-media account on it, and set those profiles to public before your interview."),
      B("احجز موعد المقابلة وادفع رسوم التأشيرة. المقابلة الشخصية مطلوبة للجميع تقريبًا.", "Book your interview and pay the visa fee. Almost everyone now has an in-person interview."),
      B("احضر المقابلة بمستنداتك، ثم يُعاد إليك جوازك والتأشيرة فيه.", "Attend the interview with your documents; your passport comes back with the visa in it."),
    ],
    bring: [
      B("نموذج I-20 موقّعًا منك", "Your I-20, signed by you"),
      B("صفحة تأكيد DS-160 وإيصال SEVIS", "The DS-160 confirmation page and SEVIS receipt"),
      B("الضمان المالي وخطاب القبول", "Your financial guarantee and admission letter"),
      B("آخر شهادة دراسية وكشف درجاتها", "Your latest certificate and transcript"),
    ],
    family: B("يحصل المرافقون على تأشيرة F-2 بنموذج I-20 خاص بكل منهم تصدره الجامعة.", "Dependants get F-2 visas, each with their own I-20 issued by the university."),
    arrive: [
      B("يمكنك الدخول قبل بداية الدراسة بثلاثين يومًا كحد أقصى.", "You can enter no more than 30 days before your program starts."),
      B("سجّل وصولك لدى مكتب الطلاب الدوليين في جامعتك خلال الأيام الأولى ليُفعَّل سجلك في SEVIS.", "Check in with your university's international student office in your first days so your SEVIS record is activated."),
    ],
    links: [
      { label: B("وزارة الخارجية الأمريكية: تأشيرة الطالب", "U.S. State Department: student visas"), url: "https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html" },
      { label: B("دفع رسوم SEVIS I-901", "Pay the SEVIS I-901 fee"), url: "https://www.fmjfee.com/" },
      { label: B("السفارة الأمريكية في السعودية", "U.S. Embassy in Saudi Arabia"), url: "https://sa.usembassy.gov/visas/" },
    ],
  },

  UK: {
    visa: B("تأشيرة الطالب (Student visa)", "Student visa"),
    where: B("طلب إلكتروني على موقع الحكومة البريطانية، ثم موعد بصمات في مركز طلبات التأشيرة البريطانية في الرياض أو جدة أو الخبر.",
             "An online application on GOV.UK, then a biometrics appointment at the UK visa application centre in Riyadh, Jeddah or Al Khobar."),
    steps: [
      B("تُصدر لك الجامعة رقم CAS (تأكيد القبول للدراسة).", "Your university issues your CAS (Confirmation of Acceptance for Studies)."),
      B("إن كان تخصصك علميًا يتطلب شهادة ATAS فستذكرها الجامعة في CAS؛ قدّم عليها أولًا.", "If your subject needs an ATAS certificate, the university says so on your CAS; get it first."),
      B("قدّم طلب التأشيرة إلكترونيًا وادفع رسوم التأشيرة ورسوم التأمين الصحي (IHS).", "Apply online and pay the visa fee and the Immigration Health Surcharge (IHS)."),
      B("احضر موعد البصمات ومعك مستنداتك.", "Attend your biometrics appointment with your documents."),
      B("تصلك تأشيرتك إلكترونيًا (eVisa) في حسابك على UKVI، لا ملصقًا في الجواز.", "Your visa arrives as an eVisa in your UKVI account, not as a sticker in your passport."),
    ],
    bring: [
      B("رقم CAS وشهادة ATAS إن طُلبت", "Your CAS number, and ATAS certificate if required"),
      B("خطاب الرعاية الحكومية (الضمان المالي)", "Your government sponsorship letter (financial guarantee)"),
      B("الشهادات المذكورة في CAS", "The qualifications listed on your CAS"),
    ],
    family: B("طلاب الابتعاث الحكومي في برامج مدتها ستة أشهر أو أكثر يمكنهم إحضار المرافقين، وكذلك طلاب الدراسات العليا البحثية. أغلب الطلاب الآخرين لا يمكنهم ذلك.",
              "Government-sponsored students on courses of six months or more can bring dependants, as can postgraduate research students. Most other students cannot."),
    arrive: [
      B("سجّل الدخول إلى حساب UKVI وتأكد أن تأشيرتك الإلكترونية مرتبطة بجوازك قبل السفر.", "Sign in to your UKVI account and check your eVisa is linked to your passport before you fly."),
      B("أكمل تسجيلك في الجامعة، وسجّل لدى طبيب عام (GP) قريب منك.", "Complete university enrolment and register with a local GP."),
    ],
    links: [
      { label: B("GOV.UK: تأشيرة الطالب", "GOV.UK: Student visa"), url: "https://www.gov.uk/student-visa" },
      { label: B("GOV.UK: إحضار العائلة", "GOV.UK: bringing your family"), url: "https://www.gov.uk/student-visa/family-members" },
      { label: B("GOV.UK: شهادة ATAS", "GOV.UK: ATAS"), url: "https://www.gov.uk/guidance/academic-technology-approval-scheme" },
    ],
  },

  CA: {
    visa: B("تصريح الدراسة (Study permit)", "Study permit"),
    where: B("طلب إلكتروني على موقع الهجرة الكندية (IRCC)، ثم البصمات في مركز طلبات التأشيرة الكندية في الرياض أو جدة أو الخبر.",
             "An online application with IRCC, then biometrics at the Canada visa application centre in Riyadh, Jeddah or Al Khobar."),
    steps: [
      B("تُصدر لك الجامعة خطاب القبول (Letter of Acceptance).", "Your university issues your letter of acceptance."),
      B("طلاب البكالوريوس يحتاجون خطاب اعتماد إقليمي (PAL) تطلبه الجامعة. طلاب الماجستير والدكتوراه في الجامعات الحكومية معفيون منه منذ ٢٠٢٦.", "Bachelor's students need a provincial attestation letter (PAL), which the university requests. Master's and doctoral students at public universities no longer need one since 2026."),
      B("إن كانت جامعتك في كيبيك فقدّم أولًا على شهادة القبول في كيبيك (CAQ).", "If your university is in Quebec, apply for your Quebec Acceptance Certificate (CAQ) first."),
      B("قدّم طلب تصريح الدراسة إلكترونيًا، ثم احضر موعد البصمات، وأجرِ الفحص الطبي إن طُلب منك.", "Apply online for the study permit, attend biometrics, and take the medical exam if asked."),
      B("عند الموافقة يُختم جوازك بتأشيرة الدخول، ويصلك خطاب الموافقة.", "On approval your passport is stamped with an entry visa and you receive a letter of introduction."),
    ],
    bring: [
      B("خطاب القبول، وPAL أو CAQ إن انطبقا عليك", "Your acceptance letter, plus a PAL or CAQ if they apply to you"),
      B("الضمان المالي إثباتًا للتمويل", "Your financial guarantee as proof of funds"),
      B("جواز السفر لختم التأشيرة", "Your passport, for the visa stamp"),
    ],
    family: B("يقدّم الزوج أو الزوجة والأطفال طلباتهم مع طلبك أو بعده (تصريح زيارة أو عمل أو دراسة حسب الحالة).", "Your spouse and children apply with or after you (visitor, work or study permits depending on the case)."),
    arrive: [
      B("لا يُصدر تصريح الدراسة إلا في المطار: قدّم خطاب الموافقة لموظف الحدود وراجع بيانات التصريح قبل مغادرة المكتب.", "The study permit itself is issued at the airport: show your letter of introduction to the border officer and check the permit's details before you leave the desk."),
      B("سجّل في التأمين الصحي لإقليمك أو تأمين الجامعة.", "Enrol in your province's or your university's health insurance."),
    ],
    links: [
      { label: B("IRCC: تصريح الدراسة", "IRCC: study permit"), url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit.html" },
      { label: B("IRCC: خطاب الاعتماد الإقليمي (PAL)", "IRCC: provincial attestation letter"), url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit/get-documents/provincial-attestation-letter.html" },
    ],
  },

  CN: {
    visa: B("تأشيرة الطالب X1", "X1 student visa"),
    where: B("مركز خدمات طلبات التأشيرة الصينية التابع للسفارة الصينية في الرياض أو القنصلية في جدة.",
             "The Chinese visa application service centre for the Chinese Embassy in Riyadh or the Consulate-General in Jeddah."),
    steps: [
      B("تُرسل لك الجامعة خطاب القبول الأصلي ونموذج JW202.", "Your university sends the original admission notice and your JW202 form."),
      B("عبّئ طلب التأشيرة الصينية إلكترونيًا واحجز موعدًا في مركز التأشيرات.", "Complete the online Chinese visa application and book a visa-centre appointment."),
      B("قدّم المستندات الأصلية واستلم التأشيرة X1، وهي صالحة للدخول فقط.", "Submit the originals and collect your X1 visa, which is for entry only."),
    ],
    bring: [
      B("خطاب القبول ونموذج JW202 الأصليان", "The original admission notice and JW202 form"),
      B("الضمان المالي", "Your financial guarantee"),
      B("نموذج الفحص الطبي إن طلبته جامعتك", "A health-check form, if your university asks for one"),
    ],
    family: B("يحتاج المرافقون تأشيرة عائلة (S1 أو S2) بخطاب من الجامعة يثبت صلتهم بك.", "Dependants need a family visa (S1 or S2) with a university letter showing their relation to you."),
    arrive: [
      B("خلال ٣٠ يومًا من وصولك قدّم على تصريح الإقامة عبر جامعتك؛ تأخيره يجعل إقامتك مخالفة وقد يترتب عليه غرامة.", "Within 30 days of arrival, apply for your residence permit through your university; missing it makes your stay illegal and can bring a fine."),
      B("سجّل سكنك لدى مركز الشرطة المحلي خلال ٢٤ ساعة إن كنت خارج سكن الجامعة.", "If you live off campus, register your address with the local police within 24 hours."),
    ],
    links: [
      { label: B("مركز التأشيرات الصينية", "Chinese visa application centre"), url: "https://www.visaforchina.cn/" },
      { label: B("السفارة الصينية في السعودية", "Chinese Embassy in Saudi Arabia"), url: "http://sa.china-embassy.gov.cn/" },
    ],
  },

  CH: {
    visa: B("تأشيرة وطنية (D) وتصريح إقامة طالب", "National D visa and a student residence permit"),
    where: B("السفارة السويسرية في الرياض، قبل موعد سفرك بثلاثة أشهر على الأقل.",
             "The Swiss Embassy in Riyadh, at least three months before you plan to travel."),
    steps: [
      B("بعد خطاب القبول، قدّم طلب التأشيرة D وتصريح الدخول عبر السفارة؛ يُحال الطلب إلى مكتب الهجرة في الكانتون الذي ستسكن فيه.", "With your admission letter, apply for the D visa and entry permit through the embassy; it is referred to the migration office of the canton you will live in."),
      B("ينتظر الطلب موافقة الكانتون، وقد يستغرق ذلك عدة أسابيع.", "The canton has to approve it, which can take several weeks."),
      B("بعد الموافقة تُختم التأشيرة D في جوازك، وهي للدخول فقط ومدتها قصيرة.", "Once approved, the D visa goes in your passport; it is for entry only and short-lived."),
    ],
    bring: [
      B("خطاب القبول من الجامعة السويسرية", "Your admission letter from the Swiss university"),
      B("الضمان المالي إثباتًا للتمويل", "Your financial guarantee as proof of funds"),
      B("خطة دراسة مختصرة وسيرة ذاتية إن طلبها الكانتون", "A short study plan and CV, if the canton asks for them"),
    ],
    family: B("يحتاج المرافقون تصريحًا من الكانتون نفسه، ويُقدَّم طلبهم معك.", "Dependants need permits from the same canton; apply for them alongside yours."),
    arrive: [
      B("سجّل شخصيًا في مكتب تسجيل السكان في بلديتك خلال ١٤ يومًا من وصولك، ومعك عقد السكن وإثبات التسجيل في الجامعة.", "Register in person at your municipality's residents' office within 14 days of arrival, with your rental contract and proof of enrolment."),
      B("بعد التسجيل يُصدر مكتب الهجرة في الكانتون تصريح إقامتك.", "After you register, the cantonal migration office issues your residence permit."),
      B("التأمين الصحي السويسري إلزامي خلال ثلاثة أشهر من وصولك.", "Swiss health insurance is compulsory within three months of arrival."),
    ],
    links: [
      { label: B("الحكومة السويسرية: الدراسة في سويسرا", "Swiss government: studying in Switzerland"), url: "https://www.eda.admin.ch/eda/en/home/entry-switzerland-residence/residence-switzerland/studying-switzerland.html" },
    ],
  },

  SG: {
    visa: B("تصريح الطالب (Student's Pass)", "Student's Pass"),
    where: B("إلكترونيًا عبر هيئة الهجرة السنغافورية (ICA) بعد أن تسجّلك جامعتك في نظام SOLAR.",
             "Online with Singapore's ICA, after your university registers you in its SOLAR system."),
    steps: [
      B("تسجّلك الجامعة في SOLAR وتعطيك رقم التسجيل.", "Your university registers you in SOLAR and gives you the registration number."),
      B("أكمل طلب تصريح الطالب إلكترونيًا وارفع مستنداتك.", "Complete the Student's Pass application online and upload your documents."),
      B("تصلك موافقة مبدئية (IPA). هي ليست التصريح نفسه، لكنها تعمل تأشيرة دخول لمرة واحدة.", "You receive an In-Principle Approval (IPA) letter. It is not the pass itself, but it works as a single-entry visa."),
      B("أجرِ الفحص الطبي المطلوب في خطاب IPA، ويشمل تحاليل HIV وأشعة الصدر.", "Take the medical exam the IPA letter asks for, including the HIV test and chest X-ray."),
    ],
    bring: [
      B("خطاب IPA", "Your IPA letter"),
      B("تقرير الفحص الطبي كاملًا", "Your complete medical report"),
      B("الضمان المالي", "Your financial guarantee"),
    ],
    family: B("تصريح الطالب لا يتيح كفالة المرافقين في الغالب؛ اسأل جامعتك عن نوع التصريح المتاح لعائلتك قبل التخطيط لسفرهم.", "A Student's Pass generally cannot sponsor dependants; ask your university which pass your family can get before planning their travel."),
    arrive: [
      B("عبّئ بطاقة الوصول السنغافورية (SG Arrival Card) خلال ثلاثة أيام قبل وصولك.", "Fill in the SG Arrival Card within three days before you arrive."),
      B("لا تصل قبل بداية الدراسة بأكثر من شهر.", "Arrive no more than a month before your course starts."),
      B("احضر موعد إتمام الإجراءات لدى ICA لتُصدر لك نسخة رقمية من تصريح الطالب.", "Attend your ICA appointment to complete formalities; your digital Student's Pass is issued then."),
    ],
    links: [
      { label: B("ICA: تصريح الطالب", "ICA: Student's Pass"), url: "https://www.ica.gov.sg/reside/STP" },
      { label: B("ICA: إتمام الإجراءات", "ICA: completing formalities"), url: "https://www.ica.gov.sg/pass/studentpass/collect" },
    ],
  },

  JP: {
    visa: B("تأشيرة طالب (College Student)", "Student visa"),
    where: B("سفارة اليابان في الرياض أو القنصلية العامة في جدة، بعد صدور شهادة الأهلية.",
             "The Embassy of Japan in Riyadh or the Consulate-General in Jeddah, once your Certificate of Eligibility is issued."),
    steps: [
      B("تقدّم جامعتك نيابةً عنك على شهادة الأهلية (CoE) لدى الهجرة اليابانية؛ قد يستغرق ذلك من شهر إلى ثلاثة.", "Your university applies for your Certificate of Eligibility (CoE) with Japanese immigration; it can take one to three months."),
      B("تُرسل لك الجامعة الشهادة، وهي صالحة ثلاثة أشهر فقط.", "The university sends you the CoE, which is valid for three months only."),
      B("قدّم طلب التأشيرة في السفارة أو القنصلية ومعك الشهادة؛ تصدر عادةً خلال أيام عمل قليلة.", "Apply for the visa at the embassy or consulate with your CoE; it usually takes a few working days."),
    ],
    bring: [
      B("شهادة الأهلية (CoE)", "Your Certificate of Eligibility"),
      B("نموذج طلب التأشيرة وصورة", "The visa application form and a photo"),
      B("الضمان المالي وخطاب القبول", "Your financial guarantee and admission letter"),
    ],
    family: B("يحتاج المرافقون تأشيرة «مرافق» بشهادة أهلية خاصة بهم.", "Dependants need a Dependent visa, with their own Certificate of Eligibility."),
    arrive: [
      B("تُصدر بطاقة الإقامة في المطارات الرئيسية عند وصولك.", "Your residence card is issued at major airports when you land."),
      B("سجّل عنوانك في مكتب البلدية خلال ١٤ يومًا من انتقالك إليه، واشترك في التأمين الصحي الوطني.", "Register your address at the city or ward office within 14 days of moving in, and join National Health Insurance."),
    ],
    links: [
      { label: B("الدراسة في اليابان: إجراءات الهجرة", "Study in Japan: immigration procedures"), url: "https://studyinjapan.go.jp/en/planning/immigration-procedures" },
      { label: B("سفارة اليابان في السعودية", "Embassy of Japan in Saudi Arabia"), url: "https://www.ksa.emb-japan.go.jp/" },
    ],
  },

  FR: {
    visa: B("تأشيرة إقامة طويلة للطلاب (VLS-TS)", "Long-stay student visa (VLS-TS)"),
    where: B("عبر منصة «الدراسة في فرنسا» لدى Campus France السعودية (الرياض، جدة، الظهران)، ثم موعد لدى مركز التأشيرات الفرنسي.",
             "Through the Études en France platform with Campus France Saudi Arabia (Riyadh, Jeddah, Dhahran), then an appointment at the French visa centre."),
    steps: [
      B("سجّل في منصة «Études en France» وادفع رسوم الإجراء، حتى لو كنت مقبولًا مسبقًا.", "Register on Études en France and pay the procedure fee, even if you already have your admission."),
      B("احجز مقابلة Campus France وأجرِها.", "Book and attend your Campus France interview."),
      B("حمّل شهادة الإجراء المسبق من المنصة، ثم قدّم طلبك على France-Visas واحجز موعد مركز التأشيرات.", "Download your pre-consular certificate, then apply on France-Visas and book the visa-centre appointment."),
      B("احضر الموعد بمستنداتك واستلم تأشيرة VLS-TS.", "Attend with your documents and collect your VLS-TS visa."),
    ],
    bring: [
      B("شهادة Campus France وخطاب القبول", "Your Campus France certificate and admission letter"),
      B("الضمان المالي إثباتًا للتمويل", "Your financial guarantee as proof of funds"),
      B("إثبات السكن للأشهر الأولى", "Proof of accommodation for your first months"),
    ],
    family: B("يقدّم المرافقون على تأشيرة عائلية منفصلة من مركز التأشيرات.", "Dependants apply separately for a family visa at the visa centre."),
    arrive: [
      B("خلال ثلاثة أشهر من وصولك فعّل تأشيرتك إلكترونيًا على موقع ANEF وادفع رسمها؛ دونه تصبح إقامتك غير نظامية.", "Within three months of arrival, validate your visa online on the ANEF site and pay its fee; without it your stay is not legal."),
      B("سجّل في التأمين الصحي الفرنسي (ameli) بعد تسجيلك في الجامعة.", "Register with French health insurance (ameli) once you are enrolled."),
    ],
    links: [
      { label: B("Campus France السعودية", "Campus France Saudi Arabia"), url: "https://www.arabiesaoudite.campusfrance.org/en" },
      { label: B("France-Visas: الطلاب", "France-Visas: students"), url: "https://france-visas.gouv.fr/en/web/france-visas/etudiant" },
    ],
  },
};

/* The study country as a code. New files carry it (country.c); older ones are
   matched by the English name. */
const BY_NAME = {
  "United States": "US", "United Kingdom": "UK", "Canada": "CA", "China": "CN",
  "Switzerland": "CH", "Singapore": "SG", "Japan": "JP", "France": "FR",
};
export function guideFor(country) {
  if (!country) return null;
  const code = country.c || BY_NAME[country.en];
  return code && VISA_GUIDES[code] ? { code, ...VISA_GUIDES[code] } : null;
}
