import { useState } from 'react';
import { useLanguage } from '../LanguageContext';

/* NYU CSCI-UA 201 — Computer Systems Organization. A term of C systems work:
   bit-level packing, IEEE-754 float dissection + a string BST, machine-level
   reverse engineering, and a virtual-memory + cache simulator.

   NOTE: The course forbids posting solutions publicly, so this is a conceptual
   case study only — no solution code, no repo. The address translator below is
   built from the simulator's public architecture constants (14-bit VA, 6-bit
   page offset, 4-set/4-way TLB), not from any submitted code. */

const VA_BITS = 14, VPO_BITS = 6;          // from the hw4 spec
const VA_MAX = (1 << VA_BITS) - 1;         // 16383
const TLB_SETS = 4;

function SystemsOrg201Project() {
  const { lang } = useLanguage();
  const ar = lang === 'ar';

  const L = ar ? {
    home: 'الرئيسية', work: 'برمجة', project: 'تنظيم أنظمة الحاسب',
    year: '٢٠٢٦', course: 'NYU CSCI-UA 201: تنظيم أنظمة الحاسب', pieces: 'أربعة تكاليف', completed: 'مكتمل',
    title: 'تنظيم أنظمة الحاسب.',
    deck: 'فصل دراسي بلغة C قريبًا من العتاد: تعبئة على مستوى البِت، وتشريح أعداد IEEE-754 العائمة مع شجرة بحث ثنائية، وهندسة عكسية على مستوى الآلة، ومحاكي للذاكرة الافتراضية والتخزين المؤقت.',
    metaCourse: 'المقرر', metaLang: 'اللغة', metaTopics: 'المواضيع', metaRole: 'الدور',
    metaCourseValue: 'NYU CSCI-UA 201', metaLangValue: 'C, x86-64', metaTopicsValue: 'عمليات البِت، IEEE-754، الذاكرة الافتراضية، التخزين المؤقت', metaRoleValue: 'تكاليف فردية',
    vizTitle: 'جرّب ترجمة العنوان الافتراضي',
    vizHint: 'يقسّم المحاكي عنوانًا افتراضيًا بطول ١٤ بت إلى رقم صفحة وإزاحة، ثم يفهرس الـ TLB. أدخل عنوانًا (سِت عشري):',
    addr: 'العنوان الافتراضي', vpn: 'رقم الصفحة (VPN)', vpo: 'إزاحة الصفحة (VPO)', tset: 'مجموعة TLB', ttag: 'وسم TLB',
    stepsTitle: 'محطات الفصل',
    integrity: 'ملاحظة النزاهة الأكاديمية',
    integrityBody: 'يمنع هذا المقرر نشر الحلول علنًا، لذا هذه الصفحة وصفٌ للمفاهيم فقط، بلا كود حلول ولا رابط مستودع. مترجم العناوين مبنيّ على ثوابت المعمارية المنشورة في كرّاسة الواجب.',
    back: 'العودة إلى البرمجة',
  } : {
    home: 'Home', work: 'Coding', project: 'Computer Systems Organization',
    year: '2026', course: 'NYU CSCI-UA 201: Computer Systems Organization', pieces: '4 assignments', completed: 'Completed',
    title: 'Computer Systems Organization.',
    deck: 'A semester of close-to-the-metal C: bit-level packing, IEEE-754 float dissection with a string BST, machine-level reverse engineering, and a virtual-memory + cache simulator.',
    metaCourse: 'Course', metaLang: 'Language', metaTopics: 'Topics', metaRole: 'Role',
    metaCourseValue: 'NYU CSCI-UA 201', metaLangValue: 'C, x86-64', metaTopicsValue: 'bit-ops, IEEE-754, virtual memory, caching', metaRoleValue: 'Individual assignments',
    vizTitle: 'Try the virtual-address translation',
    vizHint: 'The simulator splits a 14-bit virtual address into a page number and an offset, then indexes the TLB. Enter an address (hex):',
    addr: 'Virtual address', vpn: 'Page number (VPN)', vpo: 'Page offset (VPO)', tset: 'TLB set', ttag: 'TLB tag',
    stepsTitle: 'The assignments',
    integrity: 'Academic-integrity note',
    integrityBody: 'This course forbids posting solutions publicly, so this page is a conceptual write-up only, no solution code and no repository link. The address translator is built from the architecture constants published in the assignment spec.',
    back: 'Back to coding',
  };

  const [va, setVa] = useState(0x1A7C & VA_MAX);
  const a = Number.isFinite(va) ? Math.max(0, Math.min(VA_MAX, Math.floor(va))) : 0;
  const vpo = a & ((1 << VPO_BITS) - 1);
  const vpn = a >> VPO_BITS;
  const tset = vpn % TLB_SETS;
  const ttag = Math.floor(vpn / TLB_SETS);
  const bits = a.toString(2).padStart(VA_BITS, '0');
  const vpnBits = bits.slice(0, VA_BITS - VPO_BITS);
  const vpoBits = bits.slice(VA_BITS - VPO_BITS);

  const STEPS = ar ? [
    { n: '01', t: 'تعبئة على مستوى البِت', d: 'واجبات بالأقنعة والإزاحات: ضغط تاريخ/وقت في عدد ٣٢-بت، وتحويل RGB إلى ‎#RRGGBB‎، وتوزيع بِتات الواحد على عددين حسب موقعها.' },
    { n: '02', t: 'أعداد IEEE-754 وشجرة BST', d: 'تشريح أعداد عائمة أحادية الدقة بالبِت (اكتشاف القيم الخاصة، واستخراج المانتيسا والأس والإشارة) عبر type-punning، مع شجرة بحث ثنائية للكلمات وطباعة ترتيبية.' },
    { n: '03', t: 'هندسة عكسية على مستوى الآلة', d: 'إعادة بناء دوال C لتطابق شِفرة كائنية x86-64 مُعطاة، بالربط مقابل ملفات ‎.o‎ مرجعية بحيث يطابق السلوك البرامج المرجعية.' },
    { n: '04', t: 'محاكي الذاكرة والتخزين المؤقت', d: 'نموذج ذاكرة افتراضية بطول ١٤ بت: TLB بأربع مجموعات وأربعة مسارات، وجدول صفحات، وذاكرة تخزين مؤقت من ١٦ مجموعة؛ يترجم العنوان ويعيد البايت المخزّن أو «غير محدد».' },
  ] : [
    { n: '01', t: 'Bit-level packing', d: 'Masks-and-shifts homework: compress a date/time into a 32-bit word, convert RGB → #RRGGBB, and distribute a number’s set bits across two integers by position.' },
    { n: '02', t: 'IEEE-754 floats + a BST', d: 'Dissect single-precision floats at the bit level (detect specials; extract mantissa, exponent, sign) via type-punning, plus a string binary-search tree with inorder printing.' },
    { n: '03', t: 'Machine-level reverse engineering', d: 'Reconstruct C functions to match given x86-64 object code, linking against reference .o files so the behavior matches the provided binaries.' },
    { n: '04', t: 'Memory + cache simulator', d: 'A 14-bit virtual-memory model: a 4-set/4-way TLB, a page table, and a 16-set cache; translate the address and return the cached byte, or “cannot be determined.”' },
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
          .org-labs{display:grid;gap:12px;margin-top:8px}
          @media(min-width:640px){.org-labs{grid-template-columns:1fr 1fr}}
          .org-lab{border:1px solid var(--divider);border-radius:14px;padding:16px 18px;background:var(--surface-1)}
          .org-lab .num{font-family:ui-monospace,"SF Mono",Menlo,monospace;font-size:12px;color:var(--accent);letter-spacing:0}
          .org-lab h4{margin:4px 0 6px;font-size:16px}
          .org-lab p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.55}
          .viz{max-width:600px;margin:6px auto 0;background:var(--surface-1);border:1px solid var(--divider);border-radius:var(--r-lg);padding:24px 26px}
          .viz input{width:100%;font-size:16px;padding:10px 12px;border-radius:10px;border:1px solid var(--divider);background:var(--bg,#20103d);color:var(--ink);margin-top:8px}
          .viz__bits{display:flex;gap:3px;flex-wrap:wrap;margin:18px 0 6px;justify-content:center}
          .bit{width:26px;height:34px;display:grid;place-items:center;border-radius:6px;font-family:ui-monospace,Menlo,monospace;font-size:15px;font-weight:700}
          .bit--vpn{background:rgba(201,180,255,.18);color:var(--accent);border:1px solid rgba(201,180,255,.4)}
          .bit--vpo{background:rgba(120,200,150,.16);color:#7fd6a3;border:1px solid rgba(120,200,150,.4)}
          .viz__legend{display:flex;gap:16px;justify-content:center;font-size:11.5px;color:var(--muted);margin-bottom:16px}
          .viz__legend b{font-weight:700}
          .viz__grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
          @media(max-width:520px){.viz__grid{grid-template-columns:repeat(2,1fr)}}
          .viz__cell{border:1px solid var(--divider);border-radius:12px;padding:11px;text-align:center}
          .viz__cell b{display:block;font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--accent)}
          .viz__cell span{font-size:13px;letter-spacing:0;color:var(--muted)}
          .integrity{max-width:640px;margin:0 auto;border:1px solid rgba(201,180,255,.35);background:rgba(201,180,255,.07);border-radius:14px;padding:16px 18px}
          .integrity h3{margin:0 0 6px;font-size:13px;letter-spacing:0;color:var(--accent)}
          .integrity p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.6}
        `}</style>

        <header className="project-header narrow">
          <div className="eyebrow">
            <span>{L.year}</span>
            <span>{L.course}</span>
            <span>{L.pieces}</span>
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
              <div><dt>{L.metaLang}</dt><dd>{L.metaLangValue}</dd></div>
              <div><dt>{L.metaTopics}</dt><dd>{L.metaTopicsValue}</dd></div>
              <div><dt>{L.metaRole}</dt><dd>{L.metaRoleValue}</dd></div>
            </dl>
          </div>
        </section>

        {/* Interactive VA translator */}
        <section className="case-col">
          <div className="viz">
            <h2 style={{ margin: '0 0 4px', fontSize: 20 }}>{L.vizTitle}</h2>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14 }}>{L.vizHint}</p>
            <label htmlFor="va" style={{ fontSize: 13, color: 'var(--muted)' }}>
              {L.addr}, 0x0 … 0x{VA_MAX.toString(16).toUpperCase()}
            </label>
            <input id="va" type="text" inputMode="text" dir="ltr" value={'0x' + a.toString(16).toUpperCase()}
              onChange={(e) => { const v = parseInt(e.target.value, 16); setVa(Number.isNaN(v) ? 0 : v); }} />
            <div className="viz__bits" dir="ltr">
              {vpnBits.split('').map((b, i) => <span className="bit bit--vpn" key={'n' + i}>{b}</span>)}
              {vpoBits.split('').map((b, i) => <span className="bit bit--vpo" key={'o' + i}>{b}</span>)}
            </div>
            <div className="viz__legend">
              <span><b style={{ color: 'var(--accent)' }}>■</b> {L.vpn}, {VA_BITS - VPO_BITS} bits</span>
              <span><b style={{ color: '#7fd6a3' }}>■</b> {L.vpo}, {VPO_BITS} bits</span>
            </div>
            <div className="viz__grid">
              <div className="viz__cell"><b>{vpn}</b><span>{L.vpn}</span></div>
              <div className="viz__cell"><b>{vpo}</b><span>{L.vpo}</span></div>
              <div className="viz__cell"><b>{tset}</b><span>{L.tset}</span></div>
              <div className="viz__cell"><b>{ttag}</b><span>{L.ttag}</span></div>
            </div>
            <p style={{ margin: '14px 0 0', color: 'var(--muted)', fontSize: 12.5 }} dir="ltr">
              VPN = vaddr ≫ {VPO_BITS};  VPO = vaddr &amp; 0x{((1 << VPO_BITS) - 1).toString(16).toUpperCase()}, TLB set = VPN mod {TLB_SETS};  TLB tag = VPN ÷ {TLB_SETS}
            </p>
          </div>
        </section>

        <section className="case-col">
          <h2 style={{ textAlign: 'center', margin: '4px 0 14px' }}>{L.stepsTitle}</h2>
          <div className="org-labs">
            {STEPS.map((s) => (
              <div className="org-lab" key={s.n}>
                <div className="num">{s.n}</div>
                <h4>{s.t}</h4>
                <p>{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="case-col">
          <div className="integrity">
            <h3>{L.integrity}</h3>
            <p>{L.integrityBody}</p>
          </div>
        </section>

        <section className="back-link case-col">
          <a href={`/${lang}/coding`}>{L.back}</a>
        </section>
      </main>
    </>
  );
}

export default SystemsOrg201Project;
