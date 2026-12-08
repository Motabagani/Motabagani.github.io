// Economic-models projects — same card shape as codingProjects, rendered by the
// homepage Economic Models section and the Economic Models page.

export const economicProjects = [
  {
    year: { en: '2026', ar: '٢٠٢٦' },
    type: { en: 'Independent research', ar: 'بحث مستقل' },
    title: { en: 'Ashom 1: Quantum Equity Model', ar: 'أسهم ١: نموذج الأسهم الكمّي' },
    description: {
      en: 'An independent hybrid quantum-econometric stock-classification framework: disclosure-first evidence, a disclosure-anchored company network, a 10-qubit fidelity kernel, and walk-forward validation. A research concept in progress.',
      ar: 'إطار مستقل هجين كمّي-اقتصادي لتصنيف الأسهم: الإفصاح أولًا، وشبكة شركات مثبّتة بالإفصاح، ونواة إخلاص بعشرة كيوبتات، وتحقّق تقدّمي. مفهوم بحثي قيد التطوير.',
    },
    tags: ['Quantum', 'Econometrics', 'TypeScript', 'Python'],
    status: 'current',
    image: '/images/ashom1-logo.png',
    href: (lang) => `/${lang}/projects/ashom1`,
  },
  {
    year: { en: '2026', ar: '٢٠٢٦' },
    type: { en: 'Coursework, ECON266', ar: 'واجب، ECON266' },
    title: { en: 'Applied Econometrics: Class Size & Test Scores', ar: 'اقتصاد قياسي تطبيقي: حجم الصف والنتائج' },
    description: {
      en: 'An OLS study on the CASchools data: a simulated sampling distribution, omitted-variable-bias decomposition, Frisch-Waugh-Lovell, and a controls ladder, in R.',
      ar: 'دراسة انحدار OLS على بيانات CASchools: توزيع معاينَتي محاكى، وتفكيك تحيّز المتغيّر المحذوف، ونظرية Frisch-Waugh-Lovell، وسُلّم متغيّرات ضابطة، بلغة R.',
    },
    tags: ['R', 'OLS', 'Causal Inference', 'tidyverse'],
    status: 'completed',
    href: (lang) => `/${lang}/projects/econometrics`,
  },
];
