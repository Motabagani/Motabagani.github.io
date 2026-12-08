import { useState } from 'react';
import { useLanguage } from '../LanguageContext';

/* Pizza Servings Calculator — a small Java Swing desktop app (NetBeans).
   This page mirrors the original and ships a live in-browser re-implementation
   of the exact same formula: servings = (diameter / 8)^2. */

function PizzaCalculatorProject() {
  const { lang } = useLanguage();
  const ar = lang === 'ar';

  const L = ar ? {
    home: 'الرئيسية', work: 'برمجة', project: 'حاسبة حصص البيتزا',
    year: '٢٠٢٦', kind: 'CMPSC 221: البرمجة الكائنية', personal: 'واجب رقم ٤', completed: 'مكتمل',
    title: 'حاسبة حصص البيتزا.',
    deck: 'واجب واجهة رسومية بلغة جافا وواجهة Swing: أدخل قُطر البيتزا بالبوصة فيحسب عدد الأشخاص الذين تكفيهم، عبر الصيغة (القطر ÷ ٨)². وفي الأسفل نسخة تفاعلية تعمل مباشرة في المتصفح بنفس الصيغة.',
    metaStack: 'التقنيات', metaKind: 'المقرر', metaRole: 'الدور', metaFormula: 'الصيغة',
    metaStackValue: 'Java, Swing, AWT', metaKindValue: 'CMPSC 221 بجامعة بنسلفانيا (معادَل بـ CSCI-UA 470 في NYU)', metaRoleValue: 'واجب فردي، ١٠٠ نقطة',
    demoTitle: 'جرّبها الآن',
    demoHint: 'أدخل قُطر البيتزا بالبوصة:',
    calc: 'احسب الحصص', placeholder: 'مثال: 16',
    invalid: 'الرجاء إدخال رقم صحيح لحجم البيتزا.',
    result: (s, p) => `بيتزا مقاس ${s} بوصة تكفي ${p} شخصًا.`,
    back: 'العودة إلى البرمجة',
  } : {
    home: 'Home', work: 'Coding', project: 'Pizza Servings Calculator',
    year: '2026', kind: 'CMPSC 221: Object-Oriented Programming', personal: 'Assignment 4', completed: 'Completed',
    title: 'Pizza Servings Calculator.',
    deck: 'A Java Swing GUI assignment: enter a pizza’s diameter in inches and it estimates how many people it serves, using the formula (diameter ÷ 8)². Below is a live in-browser version running the exact same formula.',
    metaStack: 'Stack', metaKind: 'Course', metaRole: 'Role', metaFormula: 'Formula',
    metaStackValue: 'Java, Swing, AWT', metaKindValue: 'Penn State CMPSC 221 (transferred to NYU CSCI-UA 470)', metaRoleValue: 'Solo assignment, 100 pts',
    demoTitle: 'Try it',
    demoHint: 'Enter the size of the pizza in inches:',
    calc: 'Calculate Servings', placeholder: 'e.g. 16',
    invalid: 'Please enter a valid number for pizza size.',
    result: (s, p) => `A ${s} inch pizza will serve ${p} people.`,
    back: 'Back to coding',
  };

  const [size, setSize] = useState('');
  const [out, setOut] = useState(null); // { ok, text }

  // Mirrors CalculateButtonListener.actionPerformed in the Java source.
  const calculate = (e) => {
    e.preventDefault();
    const n = Number.parseFloat(size);
    if (Number.isNaN(n)) { setOut({ ok: false, text: L.invalid }); return; }
    const servings = Math.pow(n / 8, 2);
    setOut({ ok: true, text: L.result(n.toFixed(0), servings.toFixed(2)) });
  };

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
          .pizza-demo{max-width:520px;margin:8px auto 0;background:var(--surface-1);border:1px solid var(--divider);
            border-radius:var(--r-lg);padding:26px 26px 30px;text-align:center}
          .pizza-demo h2{margin:0 0 4px;font-size:20px;color:#e0483b}
          .pizza-demo p.hint{margin:0 0 18px;color:var(--muted);font-size:14px}
          .pizza-demo form{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;align-items:center}
          .pizza-demo input{width:120px;text-align:center;font-size:16px;padding:10px 12px;border-radius:10px;
            border:1px solid var(--divider);background:var(--bg,#20103d);color:var(--ink)}
          .pizza-demo .unit{color:var(--muted);font-size:14px}
          .pizza-demo button{cursor:pointer;font:600 14px/1 inherit;color:#fff;background:#e0483b;border:0;
            border-radius:10px;padding:11px 18px}
          .pizza-demo button:hover{filter:brightness(1.05)}
          .pizza-out{margin-top:20px;min-height:24px;font-size:16px;line-height:1.5}
          .pizza-out.ok{color:var(--ink);font-weight:600}
          .pizza-out.err{color:#ff8f8f}
          .pizza-viz{display:block;margin:12px auto 0;color:var(--accent)}
          .pizza-hero{margin-block:0 30px;margin-inline:calc(50% - 50vw);
            background:linear-gradient(150deg,#3a2168 0%,#20103d 100%);
            display:flex;align-items:center;justify-content:center;
            padding:clamp(44px,8vw,84px) clamp(20px,5vw,48px);min-height:clamp(180px,26vw,260px)}
          .pizza-mark{height:clamp(120px,20vw,220px);width:auto;display:block}
        `}</style>

        <header className="project-header narrow">
          <div className="pizza-hero">
            <img src="/images/pizza-hashim.png" alt={ar ? 'شعار: لا بيتزا دي هاشم' : 'La Pizza di Hashim' } className="pizza-mark" />
          </div>
          <div className="eyebrow">
            <span>{L.year}</span>
            <span>{L.kind}</span>
            <span>{L.personal}</span>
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
              <div><dt>{L.metaStack}</dt><dd>{L.metaStackValue}</dd></div>
              <div><dt>{L.metaKind}</dt><dd>{L.metaKindValue}</dd></div>
              <div><dt>{L.metaRole}</dt><dd>{L.metaRoleValue}</dd></div>
              <div><dt>{L.metaFormula}</dt><dd dir="ltr">(size ÷ 8)²</dd></div>
            </dl>
          </div>
        </section>

        {/* Live in-browser re-implementation */}
        <section className="case-col">
          <div className="pizza-demo">
            <h2>{L.demoTitle}</h2>
            <p className="hint">{L.demoHint}</p>
            <form onSubmit={calculate}>
              <input
                type="text" inputMode="decimal" value={size} dir="ltr"
                onChange={(e) => setSize(e.target.value)} placeholder={L.placeholder}
                aria-label={L.demoHint}
              />
              <span className="unit">{ar ? 'بوصة' : 'inches'}</span>
              <button type="submit">{L.calc}</button>
            </form>
            {out && (
              <div className={'pizza-out ' + (out.ok ? 'ok' : 'err')} role="status" dir="auto">
                {out.text}
                {out.ok && (
                  <svg className="pizza-viz" aria-hidden="true" viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <circle cx="24" cy="24" r="20" />
                    <path d="M24 4v40M4 24h40M9.9 9.9l28.2 28.2M38.1 9.9 9.9 38.1" />
                  </svg>
                )}
              </div>
            )}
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
        Programming Assignment 4 for <strong>CMPSC 221: Object-Oriented
        Programming</strong> (Penn State, later transferred to NYU’s CSCI-UA 470).
        A tiny, honest first Java GUI: one window, one input, one button. The point
        wasn’t the math, it was getting comfortable with Swing’s event model and
        laying out a window by hand.
      </p>

      <h2>The brief</h2>
      <p>
        Build a GUI that calculates how many servings a circular pizza of a given
        diameter makes. The spec was precise about layout and appearance:
      </p>
      <ul>
        <li>Frame titled <code>Pizza Servings Calculator</code>, sized <code>350 × 300</code>, extending <code>JFrame</code>.</li>
        <li>A 4-row <code>GridLayout(4, 1)</code>: red title label, input row, button, result label.</li>
        <li>Row 2 holds two components (a label + a <code>JTextField</code> of width 4), so they’re wrapped in a <code>JPanel</code>, since a grid cell only takes one component.</li>
        <li>Servings shown to two decimal places; <strong>no NetBeans GUI generator allowed</strong>, the layout is written by hand.</li>
      </ul>

      <h2>The formula</h2>
      <p>
        An 8-inch pizza counts as one serving, and because a pizza’s area grows
        with the square of its size, servings scale as <code>(diameter / 8)²</code>.
        So a 12-inch pie serves 2.25, a 16-inch serves 4, and a 24-inch serves ~9.
      </p>

      <h2>How it’s built</h2>
      <p>
        The window is a <code>JFrame</code> with a 4-row <code>GridLayout</code>:
        a red title label, an input row (<code>JLabel</code> + <code>JTextField</code>),
        a <code>JButton</code>, and a result <code>JLabel</code>. The button is
        wired to an inner <code>ActionListener</code> that reads the field, parses
        it, computes the servings, and updates the label, with a{' '}
        <code>try/catch</code> around <code>Double.parseDouble</code> so bad input
        shows a friendly message instead of crashing.
      </p>

      <div
        className="codeblock"
        data-lang="Java"
        dangerouslySetInnerHTML={{
          __html: `<span class="k">private class</span> <span class="t">CalculateButtonListener</span> <span class="k">implements</span> <span class="t">ActionListener</span> {
    <span class="k">public void</span> actionPerformed(<span class="t">ActionEvent</span> e) {
        <span class="k">try</span> {
            <span class="k">double</span> pizzaSize = <span class="t">Double</span>.parseDouble(pizzaSizeField.getText());
            <span class="k">double</span> servings = <span class="t">Math</span>.pow(pizzaSize / <span class="s">8</span>, <span class="s">2</span>);
            resultLabel.setText(<span class="t">String</span>.format(
                <span class="s">"A %.0f inch pizza will serve %.2f people."</span>, pizzaSize, servings));
        } <span class="k">catch</span> (<span class="t">NumberFormatException</span> ex) {
            resultLabel.setText(<span class="s">"Please enter a valid number for pizza size."</span>);
        }
    }
}`,
        }}
      />

      <h2>The live version</h2>
      <p>
        The calculator above is a faithful web port: same formula, same rounding,
        same error message as the Java <code>ActionListener</code>. The desktop app
        packages to <code>Pizza_Servings_Calculator.jar</code> and runs on any
        machine with a JRE.
      </p>

      <h2>What I’d add next</h2>
      <ul>
        <li><strong>Slices, not just people</strong>, let the user pick slice size and get a slice count.</li>
        <li><strong>Multiple pizzas</strong>, “how many 16-inch pizzas for 30 people?”</li>
        <li><strong>Input validation on the field</strong> so only numbers can be typed.</li>
      </ul>
    </article>
  );
}

function ArabicProse() {
  return (
    <article className="prose narrow">
      <p className="lead">
        الواجب الرابع لمقرر <strong>CMPSC 221: البرمجة الكائنية</strong> (جامعة
        بنسلفانيا، ثم عُودل بمقرر CSCI-UA 470 في NYU). أول واجهة رسومية بسيطة بلغة
        جافا: نافذة واحدة، حقل إدخال، وزر واحد. الهدف لم يكن الرياضيات، بل التعوّد
        على نموذج الأحداث في Swing وترتيب النافذة يدويًا.
      </p>

      <h2>المتطلبات</h2>
      <ul>
        <li>نافذة بعنوان <code>Pizza Servings Calculator</code> بحجم <code>350 × 300</code> ترث <code>JFrame</code>.</li>
        <li>تخطيط شبكي من أربعة صفوف <code>GridLayout(4, 1)</code>: عنوان أحمر، صف إدخال، زر، وعنوان للنتيجة.</li>
        <li>الصف الثاني يحوي مكوّنين داخل <code>JPanel</code> لأن خلية الشبكة تقبل مكوّنًا واحدًا فقط.</li>
        <li>عرض النتيجة بخانتين عشريتين، ومن دون استخدام مولّد الواجهات في NetBeans.</li>
      </ul>

      <h2>الفكرة</h2>
      <p>
        بمعرفة قُطر البيتزا، نقدّر عدد الأشخاص الذين تكفيهم. يعتمد التطبيق على
        تقدير مبني على المساحة: بيتزا مقاس ٨ بوصات تُعدّ «حصة واحدة»، وبما أن مساحة
        البيتزا تكبر مع مربّع حجمها، فإن عدد الحصص يتناسب مع{' '}
        <code>(القطر ÷ ٨)²</code>. فبيتزا مقاس ١٦ بوصة تكفي ٤ تقريبًا، ومقاس ٢٤
        تكفي ٩.
      </p>

      <h2>كيف بُني</h2>
      <p>
        النافذة عبارة عن <code>JFrame</code> بتخطيط <code>GridLayout</code> من أربعة
        صفوف: عنوان أحمر، صف إدخال، زر، وعنوان للنتيجة. الزر مربوط بمستمع أحداث
        داخلي يقرأ الحقل ويحلّله ويحسب الحصص ويحدّث العنوان، مع{' '}
        <code>try/catch</code> حول <code>Double.parseDouble</code> ليُظهر رسالة
        لطيفة عند الإدخال الخاطئ بدل التعطّل.
      </p>

      <h2>النسخة التفاعلية</h2>
      <p>
        الحاسبة في الأعلى نسخة ويب مطابقة: نفس الصيغة، ونفس التقريب، ونفس رسالة
        الخطأ الموجودة في مستمع الأحداث بلغة جافا. أما تطبيق سطح المكتب فيُحزَّم إلى
        ملف <code>Pizza_Servings_Calculator.jar</code>.
      </p>
    </article>
  );
}

export default PizzaCalculatorProject;
