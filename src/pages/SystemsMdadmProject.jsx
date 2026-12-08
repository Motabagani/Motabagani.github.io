import { useState } from 'react';
import { useLanguage } from '../LanguageContext';

/* CMPSC 311 — Introduction to Systems Programming (Penn State).
   A five-lab arc in C building `mdadm`, a linear storage system over a JBOD
   device: mount/read → linear addressing + write → an LRU block cache → and
   finally running it over the network against a remote JBOD server.

   NOTE: This course forbids sharing solution code, so this page is a conceptual
   case study only — no solution source and no repository link. The interactive
   address translator below is derived from the public device geometry in the lab
   spec (16 disks × 256 blocks × 256 bytes), not from any submitted code. */

const DISKS = 16, BLOCKS = 256, BYTES = 256;
const DISK_BYTES = BLOCKS * BYTES;        // 65,536
const TOTAL = DISKS * DISK_BYTES;         // 1,048,576 (1 MB)

function SystemsMdadmProject() {
  const { lang } = useLanguage();
  const ar = lang === 'ar';

  const L = ar ? {
    home: 'الرئيسية', work: 'برمجة', project: 'برمجة الأنظمة: mdadm فوق JBOD',
    year: '٢٠٢٥', course: 'CMPSC 311: مقدمة في برمجة الأنظمة', phases: 'خمسة معامل', completed: 'مكتمل',
    title: 'mdadm، نظام تخزين خطّي فوق JBOD.',
    deck: 'سلسلة من خمسة معامل بلغة C لبناء mdadm: طبقة تخزين خطّية فوق جهاز JBOD (١٦ قرصًا × ٢٥٦ كتلة × ٢٥٦ بايت = ١ ميجابايت). تبدأ من التركيب والقراءة، ثم العنونة الخطّية والكتابة، ثم ذاكرة تخزين مؤقتة LRU، وأخيرًا تشغيله عبر الشبكة مقابل خادم JBOD بعيد.',
    metaCourse: 'المقرر', metaLang: 'اللغة', metaTopics: 'المواضيع', metaRole: 'الدور',
    metaCourseValue: 'CMPSC 311 بجامعة بنسلفانيا (معادَل بـ CSCI-UA 202 في NYU)', metaLangValue: 'C', metaTopicsValue: 'أنظمة، عمليات البِت، الشبكات، التخزين المؤقت', metaRoleValue: 'واجبات فردية',
    stackTitle: 'طبقات النظام',
    vizTitle: 'جرّب العنونة الخطّية',
    vizHint: 'يحوّل mdadm عنوان بايت خطّيًا واحدًا إلى موقع فيزيائي: القرص، والكتلة، والإزاحة داخلها. أدخل عنوانًا:',
    addr: 'العنوان (بايت)', disk: 'القرص', block: 'الكتلة', offset: 'الإزاحة', of: 'من',
    integrity: 'ملاحظة النزاهة الأكاديمية',
    integrityBody: 'يمنع هذا المقرر مشاركة الأكواد أو الأفكار. لذلك هذه الصفحة وصفٌ للمفاهيم فقط، بلا كود حلول ولا رابط مستودع. مُترجم العناوين أعلاه مبنيّ على هندسة الجهاز المنشورة في كرّاسة الواجب.',
    back: 'العودة إلى البرمجة',
  } : {
    home: 'Home', work: 'Coding', project: 'Systems Programming: mdadm over JBOD',
    year: '2025', course: 'CMPSC 311: Intro to Systems Programming', phases: '5 labs', completed: 'Completed',
    title: 'mdadm, a linear storage system over JBOD.',
    deck: 'A five-lab arc in C building mdadm: a linear storage layer over a JBOD device (16 disks × 256 blocks × 256 bytes = 1 MB). It grows from mount/read, to linear addressing + write, to an LRU block cache, and finally runs over the network against a remote JBOD server.',
    metaCourse: 'Course', metaLang: 'Language', metaTopics: 'Topics', metaRole: 'Role',
    metaCourseValue: 'Penn State CMPSC 311 (transferred to NYU CSCI-UA 202)', metaLangValue: 'C', metaTopicsValue: 'Systems, bit-ops, sockets, caching', metaRoleValue: 'Individual labs',
    stackTitle: 'The storage stack',
    vizTitle: 'Try the linear addressing',
    vizHint: 'mdadm turns one flat byte address into a physical location: which disk, which block, and the offset inside it. Enter an address:',
    addr: 'Address (byte)', disk: 'Disk', block: 'Block', offset: 'Offset', of: 'of',
    integrity: 'Academic-integrity note',
    integrityBody: 'This course forbids sharing code or ideas, so this page is a conceptual write-up only, no solution source and no repository link. The address translator above is built from the device geometry published in the lab spec, not from any submitted code.',
    back: 'Back to coding',
  };

  const [addr, setAddr] = useState(200000);
  const a = Number.isFinite(addr) ? Math.max(0, Math.min(TOTAL - 1, Math.floor(addr))) : 0;
  const disk = Math.floor(a / DISK_BYTES);
  const block = Math.floor((a % DISK_BYTES) / BYTES);
  const offset = a % BYTES;

  const LABS = ar ? [
    { n: '01', t: 'أساسيات C', d: 'دوال بلا مكتبات: أصغر عدد موجب، مجموع باقي القسمة، تدوير عبر المؤشرات، فرز يدوي، أعداد أرمسترونغ والتجسّس، واستخراج البِتات.' },
    { n: '02', t: 'التركيب والقراءة', d: 'تشغيل جهاز JBOD عبر دالة واحدة: حزم حقل عمليات ٣٢-بت (القرص/الكتلة/الأمر)، ثم mdadm_mount/unmount وقراءة تعبر الكتل.' },
    { n: '03', t: 'العنونة الخطّية والكتابة', d: 'تحويل عنوان خطّي إلى (قرص، كتلة، إزاحة)، ودعم قراءات/كتابات غير محاذية تمتد عبر عدة كتل وأقراص، مع التحقق من الحدود.' },
    { n: '04', t: 'ذاكرة LRU مؤقتة', d: 'ذاكرة كتل مفتاحها (قرص، كتلة): إدراج/بحث/تحديث/إخلاء الأقل استخدامًا، لخدمة الإصابات دون الرجوع إلى JBOD، مع تتبّع نسبة الإصابة.' },
    { n: '05', t: 'الشبكات', d: 'استبدال العمليات المحلية بـ jbod_client_operation عبر TCP: اتصال/فصل وحُزم برأس طول (رمز العملية، رمز الإرجاع، كتلة ٢٥٦ بايت) مقابل خادم JBOD بعيد.' },
  ] : [
    { n: '01', t: 'C fundamentals', d: 'Library-free functions: smallest positive, modulo-sum, pointer rotate, in-place sort, Armstrong & spy numbers, and bit extraction, every helper written from scratch.' },
    { n: '02', t: 'Mount & read', d: 'Drive a JBOD device through one function: pack a 32-bit operation field (disk / block / command), then implement mdadm_mount/unmount and a read that walks across blocks.' },
    { n: '03', t: 'Linear addressing & write', d: 'Translate a flat address into (disk, block, offset); support unaligned reads/writes that span multiple blocks and disks, with bounds checking.' },
    { n: '04', t: 'LRU cache', d: 'A block cache keyed by (disk, block): insert / lookup / update / evict least-recently-used, serving hits without touching JBOD, and tracking hit rate.' },
    { n: '05', t: 'Networking', d: 'Replace local calls with jbod_client_operation over TCP: connect/disconnect and length-prefixed packets (opcode, return code, 256-byte block) against a remote JBOD server.' },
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
          .sys-stack{display:flex;flex-direction:column;gap:8px;max-width:560px;margin:6px auto 0}
          .sys-layer{border:1px solid var(--divider);border-radius:12px;padding:12px 16px;background:var(--surface-1)}
          .sys-layer b{display:block;font-size:15px}
          .sys-layer span{color:var(--muted);font-size:13px}
          .sys-layer--net{border-style:dashed}
          .sys-arrow{text-align:center;color:var(--muted);font-size:14px;line-height:1}
          .sys-labs{display:grid;gap:12px;margin-top:8px}
          @media(min-width:640px){.sys-labs{grid-template-columns:1fr 1fr}}
          .sys-lab{border:1px solid var(--divider);border-radius:14px;padding:16px 18px;background:var(--surface-1)}
          .sys-lab .num{font-family:ui-monospace,"SF Mono",Menlo,monospace;font-size:12px;color:var(--accent);letter-spacing:0}
          .sys-lab h4{margin:4px 0 6px;font-size:16px}
          .sys-lab p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.55}
          .viz{max-width:560px;margin:6px auto 0;background:var(--surface-1);border:1px solid var(--divider);border-radius:var(--r-lg);padding:22px 24px}
          .viz input{width:100%;font-size:16px;padding:10px 12px;border-radius:10px;border:1px solid var(--divider);background:var(--bg,#20103d);color:var(--ink);margin-top:8px}
          .viz__grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:18px}
          .viz__cell{border:1px solid var(--divider);border-radius:12px;padding:12px;text-align:center}
          .viz__cell b{display:block;font-size:26px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--accent)}
          .viz__cell span{font-size:13px;letter-spacing:0;color:var(--muted)}
          .viz__cell small{color:var(--muted);font-size:11px}
          .integrity{max-width:640px;margin:0 auto;border:1px solid rgba(201,180,255,.35);background:rgba(201,180,255,.07);
            border-radius:14px;padding:16px 18px}
          .integrity h3{margin:0 0 6px;font-size:13px;letter-spacing:0;color:var(--accent)}
          .integrity p{margin:0;color:var(--muted);font-size:13.5px;line-height:1.6}
        `}</style>

        <header className="project-header narrow">
          <div className="eyebrow">
            <span>{L.year}</span>
            <span>{L.course}</span>
            <span>{L.phases}</span>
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

        {/* Storage stack diagram */}
        <section className="case-col">
          <h2 style={{ textAlign: 'center', margin: '0 0 14px' }}>{L.stackTitle}</h2>
          <div className="sys-stack">
            <div className="sys-layer"><b>mdadm</b><span>{ar ? 'واجهة خطّية: mount، read، write' : 'linear API: mount, read, write'}</span></div>
            <div className="sys-arrow">↓</div>
            <div className="sys-layer"><b>{ar ? 'ذاكرة LRU مؤقتة' : 'LRU cache'}</b><span>{ar ? 'كتل مخزّنة بمفتاح (قرص، كتلة)' : 'blocks keyed by (disk, block)'}</span></div>
            <div className="sys-arrow">↓</div>
            <div className="sys-layer sys-layer--net"><b>{ar ? 'عميل الشبكة (TCP)' : 'network client (TCP)'}</b><span>jbod_client_operation → jbod_server</span></div>
            <div className="sys-arrow">↓</div>
            <div className="sys-layer"><b>JBOD</b><span>{ar ? '١٦ قرصًا × ٢٥٦ كتلة × ٢٥٦ بايت = ١ ميجابايت' : '16 disks × 256 blocks × 256 bytes = 1 MB'}</span></div>
          </div>
        </section>

        {/* Interactive linear-address translator */}
        <section className="case-col">
          <div className="viz">
            <h2 style={{ margin: '0 0 4px', fontSize: 20 }}>{L.vizTitle}</h2>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14 }}>{L.vizHint}</p>
            <label htmlFor="sys-addr" style={{ fontSize: 13, color: 'var(--muted)' }}>
              {L.addr}, 0 … {(TOTAL - 1).toLocaleString(ar ? 'ar' : 'en')}
            </label>
            <input
              id="sys-addr" type="number" min={0} max={TOTAL - 1} value={addr} dir="ltr"
              onChange={(e) => setAddr(e.target.value === '' ? 0 : Number(e.target.value))}
            />
            <div className="viz__grid">
              <div className="viz__cell"><b>{disk}</b><span>{L.disk}</span><br /><small>{L.of} {DISKS}</small></div>
              <div className="viz__cell"><b>{block}</b><span>{L.block}</span><br /><small>{L.of} {BLOCKS}</small></div>
              <div className="viz__cell"><b>{offset}</b><span>{L.offset}</span><br /><small>{L.of} {BYTES} B</small></div>
            </div>
            <p style={{ margin: '14px 0 0', color: 'var(--muted)', fontSize: 12.5 }} dir="ltr">
              disk = ⌊addr / {DISK_BYTES.toLocaleString('en')}⌋;  block = ⌊(addr mod {DISK_BYTES.toLocaleString('en')}) / {BYTES}⌋;  offset = addr mod {BYTES}
            </p>
          </div>
        </section>

        {/* Lab milestones */}
        <section className="case-col">
          <div className="sys-labs">
            {LABS.map((l) => (
              <div className="sys-lab" key={l.n}>
                <div className="num">LAB {l.n}</div>
                <h4>{l.t}</h4>
                <p>{l.d}</p>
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

export default SystemsMdadmProject;
