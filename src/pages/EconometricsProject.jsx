import { useLanguage } from '../LanguageContext';

/* ECON266 — Introduction to Econometrics, HW1. An applied OLS study on the
   Stock & Watson CASchools data (420 California districts): the effect of class
   size (student-teacher ratio) on test scores, a simulated sampling
   distribution, omitted-variable bias, Frisch–Waugh–Lovell, and a controls
   ladder. Presented as a skills showcase — outputs and methods, not the graded
   solution code. */

// The submitted stargazer table (exact figures from the assignment).
const COLS = ['(1)', '(2)', '(3)', '(4)', '(5)'];
const ROWS = [
  { label: { en: 'Student-Teacher Ratio', ar: 'نسبة الطلاب إلى المعلمين' }, c: ['−2.280***', '−0.649*', '−0.831***', '−0.560**', '−1.014***'], se: ['0.480', '0.354', '0.234', '0.229', '0.240'] },
  { label: { en: 'Income ($1,000s)', ar: 'الدخل (بالآلاف)' }, c: ['', '1.839***', '0.527***', '0.675***', ''], se: ['', '0.093', '0.083', '0.083', ''] },
  { label: { en: '% Free Lunch', ar: '٪ الوجبات المجانية' }, c: ['', '', '−0.506***', '−0.396***', '−0.529***'], se: ['', '', '0.022', '0.027', '0.032'] },
  { label: { en: '% English Learners', ar: '٪ متعلّمي الإنجليزية' }, c: ['', '', '', '', '−0.048'], se: ['', '', '', '', '0.061'] },
  { label: { en: '% CalWorks', ar: '٪ برنامج CalWorks' }, c: ['', '', '', '−0.194***', '−0.130***'], se: ['', '', '', '0.031', '0.034'] },
  { label: { en: 'Constant', ar: 'الثابت' }, c: ['698.9***', '638.7***', '685.0***', '675.6***', '700.4***'], se: ['9.47', '7.45', '5.31', '5.31', '4.70'] },
];
const R2 = ['0.051', '0.511', '0.787', '0.805', '0.775'];

function EconometricsProject() {
  const { lang } = useLanguage();
  const ar = lang === 'ar';

  const L = ar ? {
    home: 'الرئيسية', work: 'النماذج الاقتصادية', project: 'اقتصاد قياسي تطبيقي',
    year: '٢٠٢٦', course: 'ECON266: مقدمة في الاقتصاد القياسي', kind: 'واجب', completed: 'مكتمل',
    title: 'حجم الصف ونتائج الاختبارات.',
    deck: 'دراسة انحدار (OLS) على بيانات CASchools (٤٢٠ مقاطعة في كاليفورنيا): أثر نسبة الطلاب إلى المعلمين على درجات الاختبار: مع توزيع معايناتي محاكى، وتحيّز المتغيّر المحذوف، ونظرية Frisch-Waugh-Lovell، وسُلّم من المتغيّرات الضابطة.',
    metaCourse: 'المقرر', metaStack: 'الأدوات', metaData: 'البيانات', metaRole: 'الدور',
    metaCourseValue: 'ECON266', metaStackValue: 'R, tidyverse, AER, stargazer', metaDataValue: 'CASchools، ٤٢٠ مقاطعة', metaRoleValue: 'واجب فردي',
    statsTitle: 'أبرز الأرقام',
    s1: 'الميل الحقيقي (درجة/طالب)', s1v: '−٢٫٢٨',
    s2: 'الخطأ المعياري', s2v: '٠٫٤٨',
    s3: 'الانحراف المعياري للعيّنة (n=١٠٥)', s3v: '≈ ٠٫٩٣',
    s4: 'R² (النموذج ١ ← ٤)', s4v: '٠٫٠٥ ← ٠٫٨١',
    ovbTitle: 'تحيّز المتغيّر المحذوف',
    ovbBody: 'الميل البسيط يساوي الميل المضبوط زائد مسار التحيّز عبر الدخل، ويتحقّق عدديًا:',
    tableTitle: 'محدّدات درجات الاختبار (سُلّم النماذج)',
    tableNote: 'الأخطاء المعيارية بين قوسين. * p<0.1، ** p<0.05، *** p<0.01. عدد المشاهدات = ٤٢٠.',
    r2row: 'R²',
    stepsTitle: 'أجزاء الواجب',
    integrity: 'ملاحظة',
    integrityBody: 'هذه صفحة عرض للمنهجية والنتائج، من دون نشر حلّ الواجب المُقيَّم حرفيًا. الجدول والأرقام مأخوذة من مخرجات التحليل.',
    back: 'العودة إلى النماذج الاقتصادية',
  } : {
    home: 'Home', work: 'Economic Models', project: 'Applied Econometrics',
    year: '2026', course: 'ECON266: Introduction to Econometrics', kind: 'Coursework', completed: 'Completed',
    title: 'Class size & test scores.',
    deck: 'An OLS study on the Stock & Watson CASchools data (420 California districts): the effect of the student-teacher ratio on test scores, with a simulated sampling distribution, omitted-variable bias, the Frisch-Waugh-Lovell theorem, and a ladder of controls.',
    metaCourse: 'Course', metaStack: 'Stack', metaData: 'Data', metaRole: 'Role',
    metaCourseValue: 'ECON266', metaStackValue: 'R, tidyverse, AER, stargazer', metaDataValue: 'CASchools, 420 districts', metaRoleValue: 'Individual assignment',
    statsTitle: 'By the numbers',
    s1: 'True slope (points / student)', s1v: '−2.28',
    s2: 'Standard error', s2v: '0.48',
    s3: 'Sample SD (n=105)', s3v: '≈ 0.93',
    s4: 'R² (model 1 → 4)', s4v: '0.05 → 0.81',
    ovbTitle: 'Omitted-variable bias',
    ovbBody: 'The simple slope equals the controlled slope plus the bias that runs through income, and it checks out numerically:',
    tableTitle: 'Determinants of test scores (a controls ladder)',
    tableNote: 'Standard errors in parentheses. * p<0.1, ** p<0.05, *** p<0.01. Observations = 420.',
    r2row: 'R²',
    stepsTitle: 'The assignment',
    integrity: 'Note',
    integrityBody: 'This is a methods-and-results showcase, it doesn’t post the graded solution code verbatim. The table and figures are the analysis outputs.',
    back: 'Back to Economic Models',
  };

  const STEPS = ar ? [
    { n: '01', t: 'التوزيع المعاينَتي', d: 'تقدير الميل على كامل البيانات (٤٢٠ مقاطعة)، ثم سحب ١٠٠٠ عيّنة بحجم ١٠٥ لبناء توزيع β̂₁؛ انحرافه ضعف الخطأ المعياري تقريبًا لأن التباين يتناسب مع 1/n (‏√(420/105)=2).' },
    { n: '02', t: 'تحيّز المتغيّر المحذوف', d: 'إضافة الدخل تُقلّص أثر نسبة الطلاب من −2.28 إلى −0.65؛ ويُفكَّك الفرق عبر الهوية δ₁ = β₁ + β₂·γ₁.' },
    { n: '03', t: 'Frisch-Waugh-Lovell', d: 'إزالة أثر الدخل من الطرفين ثم انحدار البواقي يعطي نفس ميل نسبة الطلاب (−0.65)، برهان عملي على «التجزئة».' },
    { n: '04', t: 'سُلّم المتغيّرات الضابطة', d: 'خمسة نماذج بإضافة الدخل والوجبات المجانية ومتعلّمي الإنجليزية وCalWorks؛ يرتفع R² ويتقلّص معامل حجم الصف مع ضبط الخصائص الاجتماعية-الاقتصادية.' },
  ] : [
    { n: '01', t: 'Sampling distribution', d: 'Estimate the slope on the full data (420 districts), then draw 1,000 samples of 105 to build the distribution of β̂₁; its SD is ~2× the full-sample SE because variance scales with 1/n (√(420/105)=2).' },
    { n: '02', t: 'Omitted-variable bias', d: 'Adding income shrinks the class-size effect from −2.28 to −0.65; the gap decomposes exactly via δ₁ = β₁ + β₂·γ₁.' },
    { n: '03', t: 'Frisch-Waugh-Lovell', d: 'Partial income out of both sides, then regress the residuals, recovering the same class-size slope (−0.65), a hands-on proof of “partialling out.”' },
    { n: '04', t: 'A ladder of controls', d: 'Five models adding income, free lunch, English learners, and CalWorks; R² rises and the class-size coefficient shrinks as socioeconomic characteristics are held fixed.' },
  ];

  return (
    <>
      <div className="breadcrumb breadcrumb--narrow">
        <a href={`/${lang}`}>{L.home}</a>
        &nbsp;/&nbsp;
        <a href={`/${lang}/economic-models`}>{L.work}</a>
        &nbsp;/&nbsp;
        {L.project}
      </div>
      <img src="/images/naqsh.png" alt="" className="hero-naqsh" />

      <main id="main-content" tabIndex={-1}>
        <style>{`
          .ec-stats{display:flex;gap:12px;flex-wrap:wrap;max-width:820px;margin:0 auto}
          .ec-stat{flex:1 1 170px;border:1px solid var(--divider);border-radius:14px;padding:15px 17px;background:var(--surface-1)}
          .ec-stat b{display:block;font-size:26px;font-weight:700;line-height:1.1;color:var(--accent);font-variant-numeric:tabular-nums}
          .ec-stat span{font-size:12px;color:var(--muted)}
          .ec-ovb{max-width:640px;margin:6px auto 0;background:var(--surface-1);border:1px solid var(--divider);border-radius:var(--r-lg);padding:20px 24px;text-align:center}
          .ec-ovb h2{margin:0 0 6px;font-size:17px}
          .ec-ovb p{margin:0 0 12px;color:var(--muted);font-size:14px}
          .ec-eq{font-size:clamp(15px,2.4vw,19px);color:var(--ink);line-height:1.7}
          .ec-eq .mono{font-family:ui-monospace,"SF Mono",Menlo,monospace}
          .ec-tablewrap{max-width:820px;margin:6px auto 0;overflow-x:auto;background:var(--surface-1);border:1px solid var(--divider);border-radius:var(--r-lg);padding:8px}
          table.ec-table{width:100%;border-collapse:collapse;font-size:13px;min-width:560px}
          .ec-table caption{padding:14px 12px 6px;font-weight:600;font-size:15px;color:var(--ink)}
          .ec-table th,.ec-table td{padding:9px 12px;text-align:end;white-space:nowrap}
          .ec-table thead th{color:var(--muted);font-weight:600;border-bottom:1px solid var(--divider)}
          .ec-table th.rowlbl,.ec-table td.rowlbl{text-align:start;color:var(--ink)}
          .ec-table td.coef{color:var(--ink);font-variant-numeric:tabular-nums}
          .ec-table td .se{display:block;color:var(--muted);font-size:11px}
          .ec-table tr--r2 td, .ec-table .r2 td{border-top:1px solid var(--divider)}
          .ec-table .r2 td{color:var(--muted);font-variant-numeric:tabular-nums}
          .ec-note{max-width:820px;margin:8px auto 0;color:var(--muted);font-size:11.5px}
          .ec-steps{display:grid;gap:12px;margin-top:8px}
          @media(min-width:640px){.ec-steps{grid-template-columns:1fr 1fr}}
          .ec-step{border:1px solid var(--divider);border-radius:14px;padding:16px 18px;background:var(--surface-1)}
          .ec-step .num{font-family:ui-monospace,"SF Mono",Menlo,monospace;font-size:12px;color:var(--accent);letter-spacing:0}
          .ec-step h4{margin:4px 0 6px;font-size:16px}
          .ec-step p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.55}
          .ec-integrity{max-width:640px;margin:0 auto;border:1px solid var(--divider);background:var(--surface-1);border-radius:14px;padding:14px 18px}
          .ec-integrity h3{margin:0 0 5px;font-size:13px;letter-spacing:0;color:var(--muted)}
          .ec-integrity p{margin:0;color:var(--muted);font-size:13px;line-height:1.55}
        `}</style>

        <header className="project-header narrow">
          <div className="eyebrow">
            <span>{L.year}</span>
            <span>{L.course}</span>
            <span>{L.kind}</span>
            <span className="project-status project-status--completed">
              <span className="project-status__dot" aria-hidden="true" />
              {L.completed}
            </span>
          </div>
          <h1>{L.title}</h1>
          <p className="deck">{L.deck}</p>
        </header>

        <section className="case-col">
          <div className="meta-bar">
            <dl>
              <div><dt>{L.metaCourse}</dt><dd>{L.metaCourseValue}</dd></div>
              <div><dt>{L.metaStack}</dt><dd>{L.metaStackValue}</dd></div>
              <div><dt>{L.metaData}</dt><dd>{L.metaDataValue}</dd></div>
              <div><dt>{L.metaRole}</dt><dd>{L.metaRoleValue}</dd></div>
            </dl>
          </div>
        </section>

        <section className="case-col">
          <div className="ec-stats">
            <div className="ec-stat"><b dir="ltr">{L.s1v}</b><span>{L.s1}</span></div>
            <div className="ec-stat"><b dir="ltr">{L.s2v}</b><span>{L.s2}</span></div>
            <div className="ec-stat"><b dir="ltr">{L.s3v}</b><span>{L.s3}</span></div>
            <div className="ec-stat"><b dir="ltr">{L.s4v}</b><span>{L.s4}</span></div>
          </div>
        </section>

        {/* Omitted-variable-bias identity */}
        <section className="case-col">
          <div className="ec-ovb">
            <h2>{L.ovbTitle}</h2>
            <p>{L.ovbBody}</p>
            <div className="ec-eq mono" dir="ltr">
              δ₁ = β₁ + β₂·γ₁ = −0.649 + 1.839 × (−0.887) ≈ <b style={{ color: 'var(--accent)' }}>−2.28</b>
            </div>
          </div>
        </section>

        {/* The regression table (real output) */}
        <section className="case-col">
          <div className="ec-tablewrap">
            <table className="ec-table">
              <caption>{L.tableTitle}</caption>
              <thead>
                <tr><th className="rowlbl" />{COLS.map((c) => <th key={c}>{c}</th>)}</tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.label.en}>
                    <td className="rowlbl">{ar ? r.label.ar : r.label.en}</td>
                    {r.c.map((v, i) => (
                      <td className="coef" key={i} dir="ltr">
                        {v || '-'}{v && r.se[i] ? <span className="se">({r.se[i]})</span> : null}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="r2">
                  <td className="rowlbl">{L.r2row}</td>
                  {R2.map((v, i) => <td key={i} dir="ltr">{v}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="ec-note">{L.tableNote}</p>
        </section>

        <section className="case-col">
          <h2 style={{ textAlign: 'center', margin: '4px 0 14px' }}>{L.stepsTitle}</h2>
          <div className="ec-steps">
            {STEPS.map((s) => (
              <div className="ec-step" key={s.n}>
                <div className="num">{s.n}</div>
                <h4>{s.t}</h4>
                <p>{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="case-col">
          <div className="ec-integrity">
            <h3>{L.integrity}</h3>
            <p>{L.integrityBody}</p>
          </div>
        </section>

        <section className="back-link case-col">
          <a href={`/${lang}/economic-models`}>{L.back}</a>
        </section>
      </main>
    </>
  );
}

export default EconometricsProject;
