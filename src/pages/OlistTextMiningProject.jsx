import { useLanguage } from '../LanguageContext';

/* NYU CSCI-UA 9479 — Project 2. Unstructured text mining on the Brazilian
   E-Commerce (Olist) dataset: split sparse text, vectorized regex cleaning,
   a word-count feature, and testing whether review length predicts the rating.
   Uses the public Olist dataset (~100k orders, 2016–2018). */

// Mean cleaned-review length at each star rating (from the notebook).
const BY_SCORE = [
  { s: 1, w: 17.64 },
  { s: 2, w: 17.29 },
  { s: 3, w: 14.73 },
  { s: 4, w: 10.61 },
  { s: 5, w: 8.45 },
];
const WMAX = 18;

function OlistTextMiningProject() {
  const { lang } = useLanguage();
  const ar = lang === 'ar';

  const L = ar ? {
    home: 'الرئيسية', work: 'برمجة', project: 'تنقيب نصوص مراجعات Olist',
    year: '٢٠٢٦', course: 'NYU CSCI-UA 9479: علم البيانات', pnum: 'المشروع الثاني', completed: 'مكتمل',
    title: 'تنقيب النصوص ورضا العملاء.',
    deck: 'تحليل بايثون على مجموعة بيانات التجارة الإلكترونية البرازيلية (Olist): فصل النصوص المتناثرة، وتنظيف موجّه بالتعابير النمطية، وميزة عدّ الكلمات، واختبار ما إذا كان طول المراجعة يتنبأ بالتقييم. النتيجة: العملاء الغاضبون يكتبون أكثر.',
    metaCourse: 'المقرر', metaStack: 'التقنيات', metaData: 'البيانات', metaRole: 'الدور',
    metaCourseValue: 'NYU CSCI-UA 9479', metaStackValue: 'Python, pandas, SciPy, Regex', metaDataValue: '≈ ١٠٠٬٠٠٠ طلب (٢٠١٦-٢٠١٨)', metaRoleValue: 'مشروع فردي',
    statsTitle: 'أبرز الأرقام',
    s1: 'مراجعة', s1v: '٩٩٬٢٢٤',
    s2: 'تحتوي نصًّا', s2v: '٪٤١',
    s3: 'ارتباط سبيرمان (الطول ↔ التقييم)', s3v: '−٠٫٣٨',
    chartTitle: 'متوسط طول المراجعة حسب التقييم',
    chartUnit: 'كلمة',
    stepsTitle: 'خط المعالجة',
    back: 'العودة إلى البرمجة',
  } : {
    home: 'Home', work: 'Coding', project: 'Olist Review Text Mining',
    year: '2026', course: 'NYU CSCI-UA 9479: Data Science', pnum: 'Project 2', completed: 'Completed',
    title: 'Text mining & customer satisfaction.',
    deck: 'A Python analysis on the Brazilian E-Commerce (Olist) dataset: split sparse text, clean it with vectorized regex, engineer a word-count feature, and test whether review length predicts the rating. The finding: angry customers write more.',
    metaCourse: 'Course', metaStack: 'Stack', metaData: 'Data', metaRole: 'Role',
    metaCourseValue: 'NYU CSCI-UA 9479', metaStackValue: 'Python, pandas, SciPy, Regex', metaDataValue: '≈100,000 orders (2016-2018)', metaRoleValue: 'Solo project',
    statsTitle: 'By the numbers',
    s1: 'reviews', s1v: '99,224',
    s2: 'carry text', s2v: '41%',
    s3: 'Spearman ρ (length ↔ score)', s3v: '−0.38',
    chartTitle: 'Average review length by star rating',
    chartUnit: 'words',
    stepsTitle: 'The pipeline',
    back: 'Back to coding',
  };

  const STEPS = ar ? [
    { n: '01', t: 'فصل النصوص المتناثرة', d: 'نحو ٥٩٪ من المراجعات تقييم بلا نص. نقسم البيانات إلى «مراجعات نصية» و«تقييمات فقط» بدل حذفها أو تعبئتها، لأن النص الحر لا يُختلق.' },
    { n: '02', t: 'تنظيف موجّه بالتعابير النمطية', d: 'خمس خطوات متجهية عبر ‎.str‎: تصغير الأحرف، إزالة فواصل الأسطر والإيموجي وعلامات الترقيم، مع الحفاظ على الحروف البرتغالية المشكّلة.' },
    { n: '03', t: 'ميزة عدّ الكلمات', d: 'دالة lambda على النص المنظّف لحساب طول كل مراجعة؛ نحو ١٥٠ مراجعة إيموجي فقط تؤول إلى صفر.' },
    { n: '04', t: 'التحليل الإحصائي', d: 'التقييم رتبي والطول ملتوٍ، لذا سبيرمان هو الاختبار الأساسي مع بيرسون وكروسكال-واليس؛ جميعها دالّة (p≈0).' },
  ] : [
    { n: '01', t: 'Split the sparse text', d: 'About 59% of reviews are a score with no words. Partition into “text reviews” and “score-only” rather than dropping or imputing, you can’t fabricate free text.' },
    { n: '02', t: 'Vectorized regex cleaning', d: 'Five vectorized .str steps: lowercase → strip line breaks, emojis, punctuation → collapse whitespace, while preserving Portuguese accented characters.' },
    { n: '03', t: 'Word-count feature', d: 'A lambda over the cleaned text measures each review’s length; ~150 emoji-only reviews collapse to zero and are flagged.' },
    { n: '04', t: 'Statistics', d: 'Score is ordinal and length is skewed, so Spearman is primary, with Pearson and Kruskal-Wallis alongside. All significant (p≈0).' },
  ];

  return (
    <>

      <div className="breadcrumb breadcrumb--narrow">
        <a href={`/${lang}`}>{L.home}</a>
        &nbsp;/&nbsp;
        <a href={`/${lang}/coding`}>{L.work}</a>
        &nbsp;/&nbsp;
        {L.project}
      </div>
      <img src="/images/naqsh.png" alt="" className="hero-naqsh" />

      <main id="main-content" tabIndex={-1}>
        <style>{`
          .olist-stats{display:flex;gap:12px;flex-wrap:wrap;max-width:820px;margin:0 auto}
          .olist-stat{flex:1 1 200px;border:1px solid var(--divider);border-radius:14px;padding:16px 18px;background:var(--surface-1)}
          .olist-stat b{display:block;font-size:30px;font-weight:700;line-height:1.1;color:var(--accent);font-variant-numeric:tabular-nums}
          .olist-stat span{font-size:12.5px;color:var(--muted)}
          .olist-chart{max-width:560px;margin:6px auto 0;background:var(--surface-1);border:1px solid var(--divider);border-radius:var(--r-lg);padding:24px 26px}
          .olist-chart h2{margin:0 0 18px;font-size:18px}
          .ochart__row{display:flex;align-items:center;gap:12px;margin:9px 0}
          .ochart__star{flex:0 0 auto;width:44px;font-size:13px;color:var(--muted);text-align:end}
          .ochart__track{flex:1;background:rgba(255,255,255,.06);border-radius:8px;overflow:hidden;height:22px}
          .ochart__bar{height:100%;border-radius:8px;transition:width .5s ease}
          .ochart__val{flex:0 0 auto;width:56px;font-size:13px;color:var(--ink);font-variant-numeric:tabular-nums}
          .olist-steps{display:grid;gap:12px;margin-top:8px}
          @media(min-width:640px){.olist-steps{grid-template-columns:1fr 1fr}}
          .olist-step{border:1px solid var(--divider);border-radius:14px;padding:16px 18px;background:var(--surface-1)}
          .olist-step .num{font-family:ui-monospace,"SF Mono",Menlo,monospace;font-size:12px;color:var(--accent);letter-spacing:0}
          .olist-step h4{margin:4px 0 6px;font-size:16px}
          .olist-step p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.55}
        `}</style>

        <header className="project-header narrow">
          <div className="eyebrow">
            <span>{L.year}</span>
            <span>{L.course}</span>
            <span>{L.pnum}</span>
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
          <div className="olist-stats">
            <div className="olist-stat"><b>{L.s1v}</b><span>{L.s1}</span></div>
            <div className="olist-stat"><b>{L.s2v}</b><span>{L.s2}</span></div>
            <div className="olist-stat"><b dir="ltr">{L.s3v}</b><span>{L.s3}</span></div>
          </div>
        </section>

        {/* Core finding: length falls as the star rating rises */}
        <section className="case-col">
          <div className="olist-chart">
            <h2>{L.chartTitle}</h2>
            {BY_SCORE.map(({ s, w }) => {
              // red (angry, long) → green (happy, short)
              const hue = (s - 1) / 4 * 130; // 0=red … 130=green
              return (
                <div className="ochart__row" key={s}>
                  <span className="ochart__star">{ar ? '★'.repeat(s) : s + '★'}</span>
                  <span className="ochart__track">
                    <span className="ochart__bar" style={{ width: `${(w / WMAX) * 100}%`, background: `hsl(${hue} 60% 55%)` }} />
                  </span>
                  <span className="ochart__val" dir="ltr">{w} {L.chartUnit}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="case-col">
          <h2 style={{ textAlign: 'center', margin: '4px 0 14px' }}>{L.stepsTitle}</h2>
          <div className="olist-steps">
            {STEPS.map((st) => (
              <div className="olist-step" key={st.n}>
                <div className="num">{st.n}</div>
                <h4>{st.t}</h4>
                <p>{st.d}</p>
              </div>
            ))}
          </div>
        </section>

        {lang === 'en' ? <EnglishProse /> : <ArabicProse />}

        <section className="back-link case-col">
          <a href={`/${lang}/coding`}>{L.back}</a>
        </section>
      </main>
    </>
  );
}

function EnglishProse() {
  return (
    <article className="prose narrow">
      <p className="lead">
        The brief: mine ~100,000 Portuguese customer reviews, and answer one question -
        <em> do unhappy customers write longer reviews?</em> The honest answer turned out
        to be yes, and by a factor of about two.
      </p>

      <h2>Cleaning without wrecking the language</h2>
      <p>
        The whole pipeline is vectorized through the pandas <code>.str</code> accessor -
        no Python loops. Order matters: lowercase, then line breaks, emojis, and
        punctuation, then a final whitespace collapse. Crucially the punctuation filter
        <em> keeps</em> Portuguese accented characters (<code>á à â ã é ê í ó ô õ ú ü ç</code>),
        so real words like <em>“confiável”</em> and <em>“prático”</em> survive intact.
      </p>

      <h2>The result</h2>
      <p>
        Review length falls monotonically as the rating rises, from ~17.6 words at 1 star
        to ~8.5 at 5 stars. Because the score is ordinal and length is right-skewed,
        <strong> Spearman</strong> is the headline test (ρ ≈ −0.38, p ≈ 0), backed by
        Pearson (r ≈ −0.40) and a Kruskal-Wallis group test. A moderate, unambiguous
        negative correlation: <strong>1-star reviews run about twice as long as 5-star ones.</strong>
      </p>

      <h2>Why are they angry? (bonus)</h2>
      <p>
        Merging the orders table to compute delivery delay (actual − estimated) links the
        long, low-score reviews to a concrete cause: late orders average ~2.1 stars versus
        ~4.0 for on-time deliveries, and delay correlates negatively with score
        (ρ ≈ −0.22). Framed as correlation, not proof, writers are already a self-selected,
        less-happy slice, but it’s a plausible driver of the pattern.
      </p>
    </article>
  );
}

function ArabicProse() {
  return (
    <article className="prose narrow">
      <p className="lead">
        المطلوب: تنقيب نحو ١٠٠٬٠٠٠ مراجعة برتغالية، والإجابة عن سؤال واحد -
        <em> هل يكتب العملاء غير الراضين مراجعات أطول؟</em> والإجابة الصادقة: نعم، وبنحو الضعف.
      </p>

      <h2>تنظيف دون إفساد اللغة</h2>
      <p>
        خط المعالجة بالكامل متجهي عبر ‎.str‎ في pandas دون حلقات. الترتيب مهم: تصغير الأحرف،
        ثم فواصل الأسطر والإيموجي وعلامات الترقيم، ثم دمج المسافات. والأهم أن مرشّح الترقيم
        <em> يحافظ</em> على الحروف البرتغالية المشكّلة، فتبقى كلمات مثل «confiável» و«prático» سليمة.
      </p>

      <h2>النتيجة</h2>
      <p>
        ينخفض طول المراجعة كلّما ارتفع التقييم، من نحو ١٧٫٦ كلمة عند نجمة واحدة إلى ٨٫٥ عند
        خمس نجوم. وبما أن التقييم رتبي والطول ملتوٍ، فإن <strong>سبيرمان</strong> هو الاختبار
        الأساسي (ρ ≈ −٠٫٣٨، p ≈ ٠) مدعومًا ببيرسون (r ≈ −٠٫٤٠) واختبار كروسكال-واليس. ارتباط
        سلبي متوسط وواضح: <strong>مراجعات النجمة الواحدة أطول بنحو الضعف من مراجعات الخمس نجوم.</strong>
      </p>

      <h2>لماذا الغضب؟ (إضافة)</h2>
      <p>
        بدمج جدول الطلبات لحساب تأخّر التسليم (الفعلي − المتوقّع) يرتبط طول المراجعات
        المنخفضة التقييم بسبب ملموس: الطلبات المتأخرة تحصل على ٢٫١ نجمة وسطيًا مقابل ٤٫٠
        للطلبات في موعدها، ويرتبط التأخّر سلبًا بالتقييم (ρ ≈ −٠٫٢٢). ويبقى هذا ارتباطًا لا دليلًا قاطعًا.
      </p>
    </article>
  );
}

export default OlistTextMiningProject;
