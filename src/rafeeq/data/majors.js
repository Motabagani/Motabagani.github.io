/* Majors, grouped by field (المجال ثم التخصص).

   The fields and the first list in each come from the scholarship's guide to
   university lists by field, 2026-2027 (الدليل الاسترشادي لقوائم الجامعات حسب
   المجالات), research & development and Imdad tracks. `more` adds other common
   majors under the field they belong to. Health & welfare and Education are
   not fields in the guide's tracks; they are here so the usual majors in them
   have a home. English names already used in student records are kept as is. */
const M = (en, ar) => ({ en, ar });

export const MAJOR_FIELDS = [
  {
    k: "nat", ar: "العلوم الطبيعية والرياضيات والإحصاء", en: "Natural sciences, mathematics and statistics",
    guide: [
      M("Microbiology", "الأحياء الدقيقة"), M("General Biology", "الأحياء العامة"), M("Arthropods and Parasites", "المفصليات والطفيليات"),
      M("Molecular and Cell Biology", "علم الأحياء الجزيئية والخلوية"), M("Botany", "علوم النبات"), M("Genetics", "علم الوراثة"),
      M("Immunology", "علم المناعة"), M("Mycology", "علم الفطريات"), M("Zoology", "علم الحيوان"), M("Ornithology", "علم الطيور"),
      M("Biochemistry", "الكيمياء الحيوية"), M("Toxicology", "علم السموم"), M("Pharmacology", "علم الأدوية"),
      M("Biotechnology", "التقنية الحيوية"), M("Virology", "علم الفيروسات"), M("Environmental Protection", "حماية البيئة"),
      M("Chemistry", "الكيمياء"), M("Industrial Chemistry", "الكيمياء الصناعية"), M("Physical Chemistry", "الكيمياء الفيزيائية"),
      M("Analytical Chemistry", "الكيمياء التحليلية"), M("Organic Chemistry", "الكيمياء العضوية"), M("Inorganic Chemistry", "الكيمياء غير العضوية"),
      M("Polymer Chemistry", "كيمياء البوليمرات"), M("Water Resources Science and Management", "علوم وإدارة الموارد المائية"),
      M("Geology", "الجيولوجيا"), M("Geophysics", "الجيوفيزياء"), M("Geographic Information Systems", "نظم المعلومات الجغرافية"),
      M("Physics", "الفيزياء"), M("Meteorology", "الأرصاد الجوية"), M("Geomatics", "الجيوماتكس"), M("Chemical Physics", "الفيزياء الكيميائية"),
      M("Condensed Matter Physics", "فيزياء المادة المكثفة"), M("Nuclear Physics", "الفيزياء النووية"),
      M("Nanoscience and Nanotechnology", "علوم وتقنية النانو"), M("Astronomy", "علم الفلك"), M("Optics", "فيزياء البصريات"),
      M("Medical Physics", "الفيزياء الطبية"), M("Statistics", "الإحصاء"), M("Medical Statistics", "الإحصاء الطبي"),
      M("Quantitative Methods", "الأساليب الكمية"), M("Actuarial Science", "العلوم الاكتوارية"), M("Bioinformatics", "المعلوماتية الحيوية"),
      M("Mathematics", "الرياضيات"),
    ],
    more: [
      M("Applied Mathematics", "الرياضيات التطبيقية"), M("Marine Biology", "الأحياء البحرية"), M("Neuroscience", "علم الأعصاب"),
      M("Environmental Science", "علوم البيئة"), M("Ecology and Evolutionary Biology", "علم البيئة والتطور"),
      M("Earth and Planetary Sciences", "علوم الأرض والكواكب"), M("Data Analytics and Statistics", "تحليل البيانات والإحصاء"),
    ],
  },
  {
    k: "ict", ar: "تقنية الاتصالات والمعلومات", en: "Information and communication technologies",
    guide: [
      M("Software Engineering", "هندسة البرمجيات"), M("Programming and Computer Science", "البرمجة وعلوم الحاسب"),
      M("Information Security", "أمن المعلومات"), M("Artificial Intelligence", "الذكاء الاصطناعي"), M("Information Systems", "نظم المعلومات"),
      M("Information Technology", "تقنية المعلومات"), M("Health Informatics", "المعلوماتية الصحية"), M("Data Science", "علم البيانات"),
      M("Network Systems Administration", "إدارة أنظمة الشبكات"),
    ],
    more: [
      M("Computer Science", "علوم الحاسب"), M("Cybersecurity", "الأمن السيبراني"),
      M("Machine Learning", "تعلّم الآلة"), M("Human-Computer Interaction", "التفاعل بين الإنسان والحاسب"),
      M("Cloud Computing", "الحوسبة السحابية"), M("Game Design and Development", "تصميم الألعاب وتطويرها"),
    ],
  },
  {
    k: "eng", ar: "الهندسة والتصنيع والبناء", en: "Engineering, manufacturing and construction",
    guide: [
      M("Materials Engineering", "هندسة المواد"), M("Materials Engineering Technology", "تقنية هندسة المواد"),
      M("Chemical Engineering", "الهندسة الكيميائية"), M("Chemical Engineering Technology", "تقنية الهندسة الكيميائية"),
      M("Nuclear Engineering", "الهندسة النووية"), M("Nuclear Engineering Technology", "تقنية الهندسة النووية"),
      M("Energy Engineering", "هندسة الطاقة"), M("Energy Engineering Technology", "تقنية هندسة الطاقة"),
      M("Electrical Engineering", "الهندسة الكهربائية"), M("Electrical Engineering Technology", "تقنية الهندسة الكهربائية"),
      M("Environmental Engineering", "الهندسة البيئية"), M("Electronics Engineering", "هندسة الإلكترونيات"),
      M("Electronics and Communication Engineering", "هندسة الإلكترونيات والاتصالات"),
      M("Electronics and Communication Engineering Technology", "تقنية هندسة الإلكترونيات والاتصالات"),
      M("Control and Automation Engineering", "هندسة التحكم الآلي"), M("Control and Instrumentation Systems", "أنظمة التحكم والأجهزة الدقيقة"),
      M("Network Engineering", "هندسة الشبكات"), M("Network Engineering Technology", "تقنية هندسة الشبكات"),
      M("Computer Engineering", "هندسة الحاسب"), M("Computer Engineering Technology", "تقنية هندسة الحاسب"),
      M("Mechanical Engineering", "الهندسة الميكانيكية"), M("Mechanical Engineering Technology", "تقنية الهندسة الميكانيكية"),
      M("Biomedical Engineering", "الهندسة الطبية الحيوية"), M("Medical Devices Engineering Technology", "تقنية هندسة الأجهزة الطبية"),
      M("Vehicle Engineering Technology", "تقنية هندسة المركبات"), M("Engines and Vehicles", "المحركات والمركبات"),
      M("Aviation Engineering", "هندسة الطيران"), M("Industrial and Systems Engineering", "الهندسة الصناعية وهندسة النظم"),
      M("Industrial Engineering Technology", "تقنية الهندسة الصناعية"), M("Rubber Manufacturing Technology", "تقنية تصنيع المطاط"),
      M("Plastic Manufacturing Technology", "تقنية تصنيع البلاستيك"), M("Nutrition and Food Sciences", "علوم الأغذية والتغذية"),
      M("Food Processing Engineering", "هندسة تصنيع الأغذية"), M("Oil and Gas Engineering", "هندسة النفط والغاز"),
      M("Oil and Gas Engineering Technology", "تقنية هندسة النفط والغاز"), M("Mining Engineering", "هندسة التعدين"),
      M("Civil Engineering", "الهندسة المدنية"), M("Civil Engineering Technology", "تقنية الهندسة المدنية"),
      M("Urban and Regional Planning", "التخطيط العمراني والإقليمي"), M("Water Resources Engineering", "هندسة الموارد المائية"),
      M("Marine Engineering", "الهندسة البحرية"), M("Marine Engineering Technology", "تقنية الهندسة البحرية"),
      M("Construction Engineering and Management", "هندسة وإدارة التشييد"), M("Architectural Engineering", "الهندسة المعمارية"),
      M("Architectural Engineering Technology", "تقنية الهندسة المعمارية"), M("Surveying Engineering", "هندسة المساحة"),
      M("Surveying Engineering Technology", "تقنية هندسة المساحة"), M("Structural Engineering", "الهندسة الإنشائية"),
      M("Structural Engineering Technology", "تقنية الهندسة الإنشائية"), M("Geotechnical Engineering", "الهندسة الجيوتقنية"),
      M("Transportation Engineering", "هندسة النقل"), M("Transportation Engineering Technology", "تقنية هندسة النقل"),
      M("Crane Technology", "تقنية الرافعات"), M("Mechatronics Engineering", "هندسة الميكاترونكس"), M("Engineering Management", "الإدارة الهندسية"),
    ],
    more: [
      M("Architecture", "العمارة"), M("Aerospace Engineering", "هندسة الطيران والفضاء"), M("Petroleum Engineering", "هندسة البترول"),
      M("Renewable Energy Engineering", "هندسة الطاقة المتجددة"), M("Robotics Engineering", "هندسة الروبوتات"),
      M("Materials Science and Engineering", "علوم وهندسة المواد"),
    ],
  },
  {
    k: "agr", ar: "الزراعة والحراجة ومصائد الأسماك والبيطرة", en: "Agriculture, forestry, fisheries and veterinary",
    guide: [
      M("Plant Production and Protection", "إنتاج النبات ووقايته"), M("Animal Production and Raising", "إنتاج الحيوان وتربيته"),
      M("Arid Land Agriculture", "زراعة المناطق الجافة"), M("Horticulture and Crops", "البستنة والمحاصيل"),
      M("Agricultural Economics and Food Marketing", "الاقتصاد الزراعي والتسويق الغذائي"),
      M("Irrigation and Drainage Engineering", "هندسة الري والصرف"), M("Agricultural Engineering", "الهندسة الزراعية"),
    ],
    more: [
      M("Veterinary Medicine", "الطب البيطري"), M("Fisheries and Aquaculture", "الثروة السمكية والاستزراع المائي"),
      M("Forestry", "علوم الغابات"), M("Soil Science", "علوم التربة"),
    ],
  },
  {
    k: "soc", ar: "العلوم الاجتماعية والصحافة والإعلام", en: "Social sciences, journalism and information",
    guide: [
      M("Business Economics", "اقتصاديات الأعمال"), M("International Political Economy", "الاقتصاد السياسي الدولي"),
      M("Macroeconomics", "الاقتصاد الكلي"), M("Urban and Regional Economics", "الاقتصاد الحضري والإقليمي"),
      M("Economics and AI / Machine Learning", "الاقتصاد والذكاء الاصطناعي وتعلّم الآلة"), M("Computational Economics", "الاقتصاد الحاسوبي"),
      M("Digital Economy", "الاقتصاد الرقمي"), M("Predictive Analytics for Policy", "التحليلات التنبؤية للسياسات"),
      M("Circular Economy", "الاقتصاد الدائري"), M("Climate Change Economics", "اقتصاديات تغيّر المناخ"), M("Criminology", "علم الجريمة"),
      M("Food Security Policy", "سياسات الأمن الغذائي"), M("Technology Policy", "سياسات التقنية"),
    ],
    more: [
      M("Economics", "الاقتصاد"), M("Political Science", "العلوم السياسية"), M("International Relations", "العلاقات الدولية"),
      M("Psychology", "علم النفس"), M("Sociology", "علم الاجتماع"), M("Anthropology", "الأنثروبولوجيا"), M("Geography", "الجغرافيا"),
      M("Public Policy", "السياسات العامة"), M("Media & Journalism", "الإعلام والصحافة"), M("Public Relations", "العلاقات العامة"),
      M("Library and Information Science", "علوم المكتبات والمعلومات"),
    ],
  },
  {
    k: "bus", ar: "الأعمال والإدارة والقانون", en: "Business, administration and law",
    guide: [
      M("Finance and Investment Management", "إدارة التمويل والاستثمار"), M("Sustainability Management", "إدارة الاستدامة"),
      M("Financial Management", "الإدارة المالية"), M("Aviation Management", "إدارة الطيران"),
      M("Risk Management and Insurance", "إدارة المخاطر والتأمين"), M("Banking and Financial Markets", "المصرفية والأسواق المالية"),
      M("Corporate Sustainability", "استدامة الشركات"), M("Supply Chain Management", "إدارة سلاسل الإمداد"),
      M("Law", "القانون"), M("Criminal Law", "القانون الجنائي"), M("Private Law", "القانون الخاص"), M("Public Law", "القانون العام"),
      M("International Law", "القانون الدولي"), M("Commercial Law", "القانون التجاري"), M("Criminal Investigation", "التحقيق الجنائي"),
      M("Judicial Studies", "الدراسات القضائية"),
    ],
    more: [
      M("Business Administration", "إدارة الأعمال"), M("Finance", "التمويل"), M("Accounting", "المحاسبة"), M("Marketing", "التسويق"),
      M("Human Resource Management", "إدارة الموارد البشرية"), M("Project Management", "إدارة المشاريع"),
      M("Management Information Systems", "نظم المعلومات الإدارية"), M("Entrepreneurship", "ريادة الأعمال"),
      M("Operations Management", "إدارة العمليات"), M("Public Administration", "الإدارة العامة"),
    ],
  },
  {
    k: "art", ar: "الفنون والعلوم الإنسانية", en: "Arts and humanities",
    guide: [M("Product Design", "تصميم المنتجات")],
    more: [
      M("Graphic Design", "التصميم الجرافيكي"), M("Interior Design", "التصميم الداخلي"), M("Fashion Design", "تصميم الأزياء"),
      M("Fine Arts", "الفنون الجميلة"), M("Film and Media Production", "الإنتاج السينمائي والإعلامي"), M("History", "التاريخ"),
      M("Philosophy", "الفلسفة"), M("Linguistics", "اللسانيات"), M("English Language and Literature", "اللغة الإنجليزية وآدابها"),
      M("Translation", "الترجمة"), M("Islamic Studies", "الدراسات الإسلامية"), M("Archaeology", "علم الآثار"),
    ],
  },
  {
    k: "srv", ar: "الخدمات", en: "Services",
    guide: [
      M("Tour Guiding", "الإرشاد السياحي"), M("Heritage Resource Management", "إدارة موارد التراث"), M("Sports Training", "التدريب الرياضي"),
      M("Ports and Marine Transport", "الموانئ والنقل البحري"), M("Nautical Science", "الملاحة البحرية"),
      M("Occupational Health and Safety", "الصحة والسلامة المهنية"), M("Flight Operations and Safety", "سلامة التشغيل والطيران"),
      M("Air Traffic Control", "المراقبة الجوية"), M("Aviation Systems", "أنظمة الطيران"),
      M("Station and Passenger Services", "خدمات المحطة والركاب"), M("Train Driving", "قيادة القطارات"),
    ],
    more: [
      M("Hospitality Management", "إدارة الضيافة"), M("Tourism Management", "إدارة السياحة"), M("Event Management", "إدارة الفعاليات"),
      M("Sports Science", "علوم الرياضة"), M("Culinary Arts", "فنون الطهي"),
    ],
  },
  {
    /* Double and joint majors: two subjects studied as one programme, the
       way leading universities offer them (CS & Economics, Maths & CS, PPE,
       EECS, Management & Technology, Statistics & Data Science…). */
    k: "dbl", ar: "التخصصات المزدوجة والمشتركة", en: "Double and joint majors",
    guide: [],
    more: [
      M("Computer Science & Economics", "علوم الحاسب والاقتصاد"),
      M("Computer Science, Economics & Data Science", "علوم الحاسب والاقتصاد وعلم البيانات"),
      M("Computer Science & Data Science", "علوم الحاسب وعلم البيانات"),
      M("Computer Science & Mathematics", "علوم الحاسب والرياضيات"),
      M("Computer Science & Statistics", "علوم الحاسب والإحصاء"),
      M("Computer Science & Business", "علوم الحاسب وإدارة الأعمال"),
      M("Computer Science & Philosophy", "علوم الحاسب والفلسفة"),
      M("Computer Science & Linguistics", "علوم الحاسب واللسانيات"),
      M("Computer Science & Molecular Biology", "علوم الحاسب والأحياء الجزيئية"),
      M("Electrical Engineering & Computer Science", "الهندسة الكهربائية وعلوم الحاسب"),
      M("Computer Engineering & Computer Science", "هندسة الحاسب وعلوم الحاسب"),
      M("Data Science & Economics", "علم البيانات والاقتصاد"),
      M("Statistics & Data Science", "الإحصاء وعلم البيانات"),
      M("Mathematics & Economics", "الرياضيات والاقتصاد"),
      M("Mathematics & Statistics", "الرياضيات والإحصاء"),
      M("Mathematics & Physics", "الرياضيات والفيزياء"),
      M("Mathematics & Philosophy", "الرياضيات والفلسفة"),
      M("Mathematics & Finance", "الرياضيات والتمويل"),
      M("Physics & Astronomy", "الفيزياء وعلم الفلك"),
      M("Physics & Philosophy", "الفيزياء والفلسفة"),
      M("Economics & Finance", "الاقتصاد والتمويل"),
      M("Economics & Management", "الاقتصاد والإدارة"),
      M("Economics & Statistics", "الاقتصاد والإحصاء"),
      M("Economics & Political Science", "الاقتصاد والعلوم السياسية"),
      M("Economics & History", "الاقتصاد والتاريخ"),
      M("Philosophy, Politics & Economics (PPE)", "الفلسفة والسياسة والاقتصاد"),
      M("Politics & International Relations", "السياسة والعلاقات الدولية"),
      M("Law & Economics", "القانون والاقتصاد"),
      M("Accounting & Finance", "المحاسبة والتمويل"),
      M("Management & Technology", "الإدارة والتقنية"),
      M("Engineering & Business", "الهندسة وإدارة الأعمال"),
      M("Mechanical & Aerospace Engineering", "الهندسة الميكانيكية وهندسة الطيران والفضاء"),
      M("Civil & Environmental Engineering", "الهندسة المدنية والبيئية"),
      M("Chemical & Biomolecular Engineering", "الهندسة الكيميائية والجزيئية الحيوية"),
      M("Biology & Chemistry", "الأحياء والكيمياء"),
      M("Psychology & Neuroscience", "علم النفس وعلم الأعصاب"),
      M("Cognitive Science", "العلوم المعرفية"),
      M("Environmental Science & Policy", "علوم البيئة والسياسات"),
    ],
  },
  {
    k: "hlt", ar: "الصحة والرعاية", en: "Health and welfare",
    guide: [],
    more: [
      M("Medicine", "الطب"), M("Dentistry", "طب الأسنان"), M("Pharmacy", "الصيدلة"), M("Nursing", "التمريض"), M("Public Health", "الصحة العامة"),
      M("Physical Therapy", "العلاج الطبيعي"), M("Occupational Therapy", "العلاج الوظيفي"), M("Respiratory Therapy", "العلاج التنفسي"),
      M("Clinical Laboratory Sciences", "علوم المختبرات الإكلينيكية"), M("Radiology and Medical Imaging", "الأشعة والتصوير الطبي"),
      M("Clinical Nutrition", "التغذية الإكلينيكية"), M("Epidemiology", "علم الأوبئة"), M("Biomedical Sciences", "العلوم الطبية الحيوية"),
      M("Health Administration", "الإدارة الصحية"), M("Social Work", "الخدمة الاجتماعية"),
    ],
  },
  {
    k: "edu", ar: "التعليم", en: "Education",
    guide: [],
    more: [
      M("Education", "التربية"), M("Educational Leadership", "القيادة التربوية"), M("Curriculum and Instruction", "المناهج وطرق التدريس"),
      M("Special Education", "التربية الخاصة"), M("Educational Technology", "تقنيات التعليم"),
      M("Early Childhood Education", "تعليم الطفولة المبكرة"), M("Educational Psychology", "علم النفس التربوي"),
      M("TESOL (Teaching English to Speakers of Other Languages)", "تعليم اللغة الإنجليزية لغير الناطقين بها"),
    ],
  },
];

/* Every major, each with its field; one entry per English name. */
export const ALL_MAJORS = (() => {
  const seen = new Set();
  const out = [];
  MAJOR_FIELDS.forEach((f) => [...f.guide, ...f.more].forEach((m) => {
    if (seen.has(m.en)) return;
    seen.add(m.en);
    out.push({ ...m, field: f.k });
  }));
  return out;
})();
