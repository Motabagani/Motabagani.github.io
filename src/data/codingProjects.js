// Shared source of truth for the coding projects.
// Used by both the homepage Coding section and the Coding page.
//
// Each `image` is a placeholder for now — swap the path for a real
// screenshot/cover later. `FILLER_IMAGE` is the Haa coding illustration
// on a light panel so every card has a picture in the meantime.

export const FILLER_IMAGE = '/images/Haacoding.png';

// Collections group the projects on the Coding page (filter chips + sections).
// Order here is the display order; a collection with no projects is hidden
// automatically, so new buckets (or a first Penn State project) just appear.
export const CODING_COLLECTIONS = [
  { id: 'nyu',        label: { en: 'New York University', ar: 'جامعة نيويورك' } },
  { id: 'penn-state', label: { en: 'Penn State',          ar: 'جامعة ولاية بنسلفانيا' } },
  { id: 'research',   label: { en: 'Research',            ar: 'أبحاث' } },
  { id: 'personal',   label: { en: 'Personal',            ar: 'مشاريع شخصية' } },
];

export const codingProjects = [
  {
    year: { en: '2026', ar: '٢٠٢٦' },
    type: { en: 'Code, Personal project', ar: 'برمجة، مشروع شخصي' },
    title: { en: 'Rafeeq', ar: 'رفيق' },
    description: {
      en: 'A bilingual experience of the Saudi scholarship journey: four phases, issued documents with tracking references, and a content-hashed storage layer built for a backend.',
      ar: 'تجربة ثنائية اللغة لرحلة الابتعاث السعودي: أربع مراحل، ووثائق صادرة بأرقام تتبع، وطبقة تخزين مبنية لخادم لاحق.',
    },
    tags: ['React', 'Vite', 'RTL', 'IndexedDB'],
    status: 'current',
    collection: 'personal',
    featured: true,
    image: '/images/rafeeq-bright.png',
    // Rafeeq's own deep teal/green, so the mint mark sits on its brand colour
    thumbClass: 'project-thumb--rafeeq',
    href: (lang) => `/${lang}/projects/rafeeq`,
  },
  {
    year: { en: '2026', ar: '٢٠٢٦' },
    type: { en: 'Code, CSCI-UA 102', ar: 'برمجة، CSCI-UA 102' },
    title: { en: 'Course Registration System', ar: 'نظام تسجيل المقررات' },
    description: {
      en: 'A Java OOP project simulating a university course registration platform: admin and student roles, course CRUD, enrollment, and .ser persistence.',
      ar: 'مشروع جافا يحاكي منصة تسجيل مقررات جامعية: أدوار للمشرفين والطلاب، إدارة المقررات، التسجيل، وتخزين دائم للبيانات بين الجلسات.',
    },
    tags: ['Java', 'OOP', 'Serialization', 'CSV'],
    status: 'completed',
    collection: 'nyu',
    // TODO: replace with a real Course Registration cover image
    image: FILLER_IMAGE,
    href: (lang) => `/${lang}/projects/course-registration`,
  },
  {
    year: { en: '2026', ar: '٢٠٢٦' },
    type: { en: 'Code, CSCI-UA 201', ar: 'برمجة، CSCI-UA 201' },
    title: { en: 'Computer Systems Organization', ar: 'تنظيم أنظمة الحاسب' },
    cta: { en: 'Open the address translator', ar: 'افتح مترجم العناوين' },
    description: {
      en: 'A term of close-to-the-metal C: bit-level packing, IEEE-754 float dissection with a string BST, x86-64 reverse engineering, and a virtual-memory + cache simulator. Includes an interactive address translator.',
      ar: 'فصل بلغة C قريبًا من العتاد: تعبئة على مستوى البِت، وتشريح أعداد IEEE-754 مع شجرة BST، وهندسة عكسية x86-64، ومحاكي ذاكرة افتراضية وتخزين مؤقت، مع مترجم عناوين تفاعلي.',
    },
    tags: ['C', 'x86-64', 'Bit-ops', 'Virtual Memory'],
    status: 'completed',
    collection: 'nyu',
    image: FILLER_IMAGE,
    href: (lang) => `/${lang}/projects/csci201-systems`,
  },
  {
    year: { en: '2026', ar: '٢٠٢٦' },
    type: { en: 'Code, CSCI-UA 9479', ar: 'برمجة، CSCI-UA 9479' },
    title: { en: 'Olist Review Text Mining', ar: 'تنقيب نصوص مراجعات Olist' },
    description: {
      en: 'A Python/pandas text-mining project on ~100k Brazilian e-commerce reviews: vectorized regex cleaning, and a stats test showing unhappy customers write about twice as much.',
      ar: 'مشروع تنقيب نصوص بلغة بايثون على نحو ١٠٠ ألف مراجعة تجارة إلكترونية برازيلية: تنظيف موجّه بالتعابير النمطية، واختبار إحصائي يُظهر أن العملاء غير الراضين يكتبون نحو الضعف.',
    },
    tags: ['Python', 'pandas', 'Regex', 'SciPy'],
    status: 'completed',
    collection: 'nyu',
    image: FILLER_IMAGE,
    href: (lang) => `/${lang}/projects/olist-text-mining`,
  },
  {
    year: { en: '2025', ar: '٢٠٢٥' },
    type: { en: 'Code, CMPSC 311', ar: 'برمجة، CMPSC 311' },
    title: { en: 'Systems Programming: mdadm over JBOD', ar: 'برمجة الأنظمة: mdadm فوق JBOD' },
    description: {
      en: 'A five-lab arc in C building mdadm, a linear storage system over a JBOD device. It grows from mount and read, to linear addressing and write, to an LRU block cache, and finally runs over TCP against a remote JBOD server.',
      ar: 'سلسلة من خمسة معامل بلغة C لبناء mdadm، وهو طبقة تخزين خطّية فوق جهاز JBOD. يبدأ من التركيب والقراءة، ثم العنونة الخطّية والكتابة، ثم ذاكرة LRU مؤقتة، وأخيرًا يعمل عبر TCP مقابل خادم JBOD بعيد.',
    },
    tags: ['C', 'Systems', 'Sockets', 'LRU'],
    status: 'completed',
    collection: 'penn-state',
    featured: true,
    image: FILLER_IMAGE,
    href: (lang) => `/${lang}/projects/systems-mdadm`,
  },
  {
    year: { en: '2026', ar: '٢٠٢٦' },
    type: { en: 'Code, CMPSC 221 (OOP)', ar: 'برمجة، CMPSC 221' },
    title: { en: 'Java 2D Drawing Application', ar: 'برنامج الرسم ثنائي الأبعاد' },
    cta: { en: 'Open the paint app', ar: 'افتح برنامج الرسم' },
    description: {
      en: 'A Java Swing paint app on a MyShape class hierarchy: lines, rectangles, ovals with gradients, dashed strokes, fill, undo and clear. Includes a full interactive version in the browser.',
      ar: 'تطبيق رسم بلغة جافا وواجهة Swing على تسلسل أصناف MyShape: خطوط ومستطيلات وأشكال بيضاوية بتدرّجات وخطوط متقطّعة وملء وتراجع ومسح، مع نسخة تفاعلية كاملة في المتصفح.',
    },
    tags: ['Java', 'Swing', 'Graphics2D'],
    status: 'completed',
    collection: 'penn-state',
    image: FILLER_IMAGE,
    href: (lang) => `/${lang}/projects/java-2d-drawing`,
  },
  {
    year: { en: '2026', ar: '٢٠٢٦' },
    type: { en: 'Code, CMPSC 221 (OOP)', ar: 'برمجة، CMPSC 221' },
    title: { en: 'Pizza Servings Calculator', ar: 'حاسبة حصص البيتزا' },
    cta: { en: 'Open the calculator', ar: 'افتح الحاسبة' },
    description: {
      en: 'A Java Swing GUI assignment: enter a pizza’s diameter and it estimates how many people it serves, laid out with a 4-row GridLayout. Includes a live in-browser version running the exact same formula.',
      ar: 'واجهة رسومية بلغة جافا (Swing): أدخل قطر البيتزا فتقدّر عدد الأشخاص الذين تكفيهم، بتخطيط شبكي من أربعة صفوف. وتتضمن نسخة تفاعلية في المتصفح بنفس الصيغة.',
    },
    tags: ['Java', 'Swing', 'GUI'],
    status: 'completed',
    collection: 'penn-state',
    image: '/images/pizza-hashim.png',
    href: (lang) => `/${lang}/projects/pizza-calculator`,
  },
  {
    year: { en: '2025', ar: '٢٠٢٥' },
    type: { en: 'Research, CMU RISS', ar: 'بحث، CMU RISS' },
    title: { en: 'Simulating Soft DeltaZ in MuJoCo', ar: 'محاكاة DeltaZ المرن في MuJoCo' },
    cta: { en: 'Drive the DeltaZ', ar: 'شغّل محاكاة DeltaZ' },
    description: {
      en: 'A CMU Robotics Institute Summer Scholars project: modeling the DeltaZ soft manipulator in MuJoCo with flex/flexcomp, and validating it against physical TPU prototypes. Includes an interactive in-browser DeltaZ you can drive.',
      ar: 'مشروع بحثي في برنامج RISS بمعهد الروبوتات في CMU: نمذجة المناور المرن DeltaZ في MuJoCo باستخدام flex، والتحقق منه مقابل نماذج TPU الفيزيائية، مع محاكاة تفاعلية في المتصفح.',
    },
    tags: ['MuJoCo', 'Python', 'Three.js', 'Robotics'],
    status: 'completed',
    collection: 'research',
    featured: true,
    image: '/images/haa robots.png',
    thumbClass: 'project-thumb--illustration',
    href: (lang) => `/${lang}/journey/cmu-riss?from=coding`,
  },
];
