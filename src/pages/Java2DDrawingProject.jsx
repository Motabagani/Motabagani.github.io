import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../LanguageContext';

/* Penn State CMPSC 221 — Java 2D Drawing Application (Swing).
   A faithful in-browser re-implementation on HTML canvas: pick a shape, two
   gradient colors, fill/gradient/dashed toggles, stroke width + dash length,
   draw by dragging, undo, and clear — mirroring the Swing app's controls. */

const CW = 920, CH = 440;

function DrawingDemo({ ar }) {
  const canvasRef = useRef(null);
  const shapesRef = useRef([]);
  const dragRef = useRef(null);

  const [shape, setShape] = useState('line');
  const [c1, setC1] = useState('#c9b4ff');
  const [c2, setC2] = useState('#5ad0b0');
  const [gradient, setGradient] = useState(true);
  const [filled, setFilled] = useState(false);
  const [dashed, setDashed] = useState(false);
  const [width, setWidth] = useState(4);
  const [dash, setDash] = useState(12);
  const [pos, setPos] = useState(null);

  const settings = () => ({ type: shape, c1, c2, gradient, filled, dashed, width: Math.max(1, width), dash: Math.max(1, dash) });

  const drawShape = (ctx, s) => {
    ctx.save();
    ctx.lineWidth = s.width;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.setLineDash(s.dashed ? [s.dash] : []);
    const x = Math.min(s.x1, s.x2), y = Math.min(s.y1, s.y2);
    const w = Math.abs(s.x2 - s.x1), h = Math.abs(s.y2 - s.y1);
    let paint = s.c1;
    if (s.gradient) {
      // Gradient across the shape's own extent, so both colors always show
      // (a fixed origin box would render distant shapes as a flat end-color).
      const [gx0, gy0] = s.type === 'line' ? [s.x1, s.y1] : [x, y];
      let [gx1, gy1] = s.type === 'line' ? [s.x2, s.y2] : [x + w, y + h];
      if (gx1 === gx0 && gy1 === gy0) gx1 += 1; // avoid a zero-length gradient
      const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
      g.addColorStop(0, s.c1); g.addColorStop(1, s.c2);
      paint = g;
    }
    ctx.strokeStyle = paint; ctx.fillStyle = paint;
    ctx.beginPath();
    if (s.type === 'line') { ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke(); }
    else if (s.type === 'rect') { ctx.rect(x, y, w, h); s.filled ? ctx.fill() : ctx.stroke(); }
    else { ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI); s.filled ? ctx.fill() : ctx.stroke(); }
    ctx.restore();
  };

  const redraw = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, CW, CH);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, CW, CH);
    for (const s of shapesRef.current) drawShape(ctx, s);
    if (dragRef.current) drawShape(ctx, dragRef.current);
  };

  useEffect(() => { redraw(); /* initial white panel */ }, []);

  const xy = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (CW / r.width), y: (e.clientY - r.top) * (CH / r.height) };
  };
  const down = (e) => { const p = xy(e); dragRef.current = { ...settings(), x1: p.x, y1: p.y, x2: p.x, y2: p.y }; };
  const move = (e) => {
    const p = xy(e); setPos({ x: Math.round(p.x), y: Math.round(p.y) });
    if (dragRef.current) { dragRef.current.x2 = p.x; dragRef.current.y2 = p.y; redraw(); }
  };
  const up = () => { if (dragRef.current) { shapesRef.current.push(dragRef.current); dragRef.current = null; redraw(); } };
  const leave = () => { setPos(null); if (dragRef.current) up(); };
  const undo = () => { shapesRef.current.pop(); redraw(); };
  const clear = () => { shapesRef.current = []; redraw(); };

  const T = ar ? {
    shape: 'الشكل', line: 'خط', rect: 'مستطيل', oval: 'بيضاوي',
    color1: 'اللون ١', color2: 'اللون ٢', gradient: 'تدرّج', filled: 'ممتلئ', dashed: 'متقطّع',
    width: 'سُمك الخط', dashLen: 'طول التقطيع', undo: 'تراجع', clear: 'مسح',
    hint: 'اسحب داخل اللوحة لرسم شكل.', mouse: 'الفأرة',
  } : {
    shape: 'Shape', line: 'Line', rect: 'Rectangle', oval: 'Oval',
    color1: 'Color 1', color2: 'Color 2', gradient: 'Gradient', filled: 'Filled', dashed: 'Dashed',
    width: 'Stroke width', dashLen: 'Dash length', undo: 'Undo', clear: 'Clear',
    hint: 'Drag on the panel to draw a shape.', mouse: 'Mouse',
  };

  return (
    <div className="draw">
      <div className="draw__bar">
        <label>{T.shape}
          <select value={shape} onChange={(e) => setShape(e.target.value)}>
            <option value="line">{T.line}</option>
            <option value="rect">{T.rect}</option>
            <option value="oval">{T.oval}</option>
          </select>
        </label>
        <label className="draw__col">{T.color1}<input type="color" value={c1} onChange={(e) => setC1(e.target.value)} /></label>
        <label className="draw__col">{T.color2}<input type="color" value={c2} onChange={(e) => setC2(e.target.value)} /></label>
        <label className="draw__chk"><input type="checkbox" checked={gradient} onChange={(e) => setGradient(e.target.checked)} />{T.gradient}</label>
        <label className="draw__chk"><input type="checkbox" checked={filled} onChange={(e) => setFilled(e.target.checked)} />{T.filled}</label>
        <label className="draw__chk"><input type="checkbox" checked={dashed} onChange={(e) => setDashed(e.target.checked)} />{T.dashed}</label>
        <label>{T.width}<input type="number" min={1} max={40} value={width} onChange={(e) => setWidth(+e.target.value)} /></label>
        <label>{T.dashLen}<input type="number" min={1} max={60} value={dash} onChange={(e) => setDash(+e.target.value)} /></label>
        <span className="draw__spacer" />
        <button type="button" className="draw__btn" onClick={undo}>{T.undo}</button>
        <button type="button" className="draw__btn draw__btn--danger" onClick={clear}>{T.clear}</button>
      </div>
      <canvas
        ref={canvasRef} width={CW} height={CH} className="draw__canvas"
        onMouseDown={down} onMouseMove={move} onMouseUp={up} onMouseLeave={leave}
      />
      <div className="draw__status" dir="ltr">
        {pos ? `${T.mouse}: (${pos.x}, ${pos.y})` : T.hint}
      </div>
    </div>
  );
}

function Java2DDrawingProject() {
  const { lang } = useLanguage();
  const ar = lang === 'ar';

  const L = ar ? {
    home: 'الرئيسية', work: 'برمجة', project: 'برنامج الرسم ثنائي الأبعاد',
    year: '٢٠٢٦', course: 'CMPSC 221: البرمجة الكائنية', kind: 'جافا، Swing', completed: 'مكتمل',
    title: 'برنامج الرسم ثنائي الأبعاد.',
    deck: 'تطبيق رسم بلغة جافا وواجهة Swing: اختر شكلًا (خط، مستطيل، بيضاوي)، ولونين للتدرّج، وخيارات الملء والتقطيع وسُمك الخط، ثم ارسم بالسحب مع تراجع ومسح. في الأسفل نسخة تفاعلية كاملة تعمل في المتصفح.',
    metaCourse: 'المقرر', metaStack: 'التقنيات', metaKind: 'النوع', metaRole: 'الدور',
    metaCourseValue: 'CMPSC 221 بجامعة بنسلفانيا (معادَل بـ CSCI-UA 470 في NYU)', metaStackValue: 'Java, Swing, Graphics2D', metaKindValue: 'تطبيق سطح مكتب (GUI)', metaRoleValue: 'مشروع فردي',
    demoTitle: 'جرّبها الآن',
    back: 'العودة إلى البرمجة',
  } : {
    home: 'Home', work: 'Coding', project: 'Java 2D Drawing Application',
    year: '2026', course: 'CMPSC 221: Object-Oriented Programming', kind: 'Java, Swing', completed: 'Completed',
    title: 'Java 2D Drawing Application.',
    deck: 'A Java Swing paint app: pick a shape (line, rectangle, oval), two gradient colors, fill / gradient / dashed options and stroke width, then draw by dragging, with undo and clear. Below is a full interactive version running in the browser.',
    metaCourse: 'Course', metaStack: 'Stack', metaKind: 'Type', metaRole: 'Role',
    metaCourseValue: 'Penn State CMPSC 221 (transferred to NYU CSCI-UA 470)', metaStackValue: 'Java, Swing, Graphics2D', metaKindValue: 'Desktop GUI app', metaRoleValue: 'Solo project',
    demoTitle: 'Try it',
    back: 'Back to coding',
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
          .draw{max-width:960px;margin:0 auto;background:var(--surface-1);border:1px solid var(--divider);border-radius:var(--r-lg);padding:16px}
          .draw__bar{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin-bottom:12px}
          .draw__bar label{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--muted)}
          .draw__bar select,.draw__bar input[type=number]{background:var(--bg,#20103d);color:var(--ink);border:1px solid var(--divider);
            border-radius:8px;padding:6px 8px;font:inherit;font-size:13px}
          .draw__bar input[type=number]{width:62px}
          .draw__col input[type=color]{width:34px;height:26px;padding:0;border:1px solid var(--divider);border-radius:6px;background:none;cursor:pointer}
          .draw__chk input{accent-color:var(--accent)}
          .draw__spacer{flex:1}
          .draw__btn{cursor:pointer;font:600 12.5px/1 inherit;color:#d9d2ea;background:rgba(255,255,255,.06);
            border:1px solid var(--divider);border-radius:8px;padding:8px 14px}
          .draw__btn:hover{border-color:var(--accent);color:#fff}
          .draw__btn--danger{color:#ff9a9a;border-color:rgba(255,120,120,.35)}
          .draw__btn--danger:hover{background:rgba(220,70,70,.35);border-color:#ff7a7a;color:#fff}
          .draw__canvas{display:block;width:100%;height:auto;aspect-ratio:${CW} / ${CH};
            background:#fff;border-radius:10px;border:1px solid var(--divider);cursor:crosshair;touch-action:none}
          .draw__status{margin-top:10px;font-family:ui-monospace,"SF Mono",Menlo,monospace;font-size:12.5px;color:var(--muted)}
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
              <div><dt>{L.metaKind}</dt><dd>{L.metaKindValue}</dd></div>
              <div><dt>{L.metaRole}</dt><dd>{L.metaRoleValue}</dd></div>
            </dl>
          </div>
        </section>

        <section className="case-col">
          <h2 style={{ textAlign: 'center', margin: '4px 0 14px' }}>{L.demoTitle}</h2>
          <DrawingDemo ar={ar} />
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
        A Swing painting program built on a provided <code>MyShape</code> class hierarchy
        (<code>MyLine</code>, <code>MyRectangle</code>, <code>MyOval</code>). The real lessons
        were <em>Java 2D</em>, <code>Graphics2D</code>, <code>Paint</code>, and
        <code>Stroke</code>, and wiring a dozen Swing controls into one live canvas.
      </p>

      <h2>How it works</h2>
      <p>
        Each shape the user drags is captured as a <code>MyShape</code> and pushed onto an
        <code>ArrayList</code>. The draw panel’s <code>paintComponent</code> loops that list
        and calls each shape’s <code>draw(Graphics2D)</code>, so the whole picture is
        redrawn every frame, which makes <strong>undo</strong> (pop the last shape) and
        <strong>clear</strong> (empty the list) trivial.
      </p>
      <ul>
        <li><strong>Gradient vs solid</strong>, a <code>GradientPaint</code> between the two chosen colors, or a solid first color.</li>
        <li><strong>Stroke</strong>, a <code>BasicStroke</code> with round caps/joins; a dash array turns it into a dashed line at the chosen dash length.</li>
        <li><strong>Fill vs outline</strong>, rectangles and ovals either fill or stroke; the status bar tracks the mouse position live.</li>
        <li><strong>Live preview</strong>, the shape is drawn as the mouse is dragged, then committed on release.</li>
      </ul>

      <h2>The live version</h2>
      <p>
        The canvas above is a faithful web port: the same controls, the same
        gradient/dash/fill behavior, and the same drag-to-draw + undo/clear model, the
        Swing <code>Graphics2D</code> calls map almost one-to-one onto the HTML canvas 2D API.
      </p>
    </article>
  );
}

function ArabicProse() {
  return (
    <article className="prose narrow">
      <p className="lead">
        برنامج رسم بواجهة Swing مبنيّ على تسلسل أصناف <code>MyShape</code> المُعطى
        (<code>MyLine</code> و<code>MyRectangle</code> و<code>MyOval</code>). الدروس الحقيقية
        كانت في <em>Java 2D</em>, <code>Graphics2D</code> و<code>Paint</code> و<code>Stroke</code> -
        وربط عشرات عناصر Swing بلوحة رسم واحدة حيّة.
      </p>

      <h2>كيف يعمل</h2>
      <p>
        كل شكل يرسمه المستخدم يُلتقط ككائن <code>MyShape</code> ويُضاف إلى <code>ArrayList</code>.
        تمرّ دالة <code>paintComponent</code> على القائمة وتستدعي <code>draw</code> لكل شكل،
        فتُعاد الصورة بالكامل كل إطار، ما يجعل <strong>التراجع</strong> و<strong>المسح</strong> بسيطين.
      </p>
      <ul>
        <li><strong>تدرّج أو لون صلب</strong>, <code>GradientPaint</code> بين اللونين المختارين أو لون أول صلب.</li>
        <li><strong>الخط</strong>, <code>BasicStroke</code> بنهايات دائرية؛ ومصفوفة تقطيع تجعله متقطّعًا بالطول المختار.</li>
        <li><strong>ملء أو حدود</strong>، المستطيلات والأشكال البيضاوية إمّا تُملأ أو تُرسم حدودها؛ ويتتبّع شريط الحالة موضع الفأرة.</li>
        <li><strong>معاينة حيّة</strong>، يُرسم الشكل أثناء سحب الفأرة ثم يُثبَّت عند الإفلات.</li>
      </ul>

      <h2>النسخة التفاعلية</h2>
      <p>
        اللوحة في الأعلى نسخة ويب مطابقة: نفس العناصر، ونفس سلوك التدرّج والتقطيع والملء،
        ونفس نموذج السحب-للرسم مع التراجع والمسح، إذ تكاد استدعاءات <code>Graphics2D</code>
        تُقابل واجهة canvas في المتصفح واحدةً بواحدة.
      </p>
    </article>
  );
}

export default Java2DDrawingProject;
