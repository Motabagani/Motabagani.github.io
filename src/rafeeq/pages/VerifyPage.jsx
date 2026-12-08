import { useEffect, useRef, useState } from 'react';
import { useRafeeq } from '../RafeeqContext.jsx';
import { Icon, IC } from '../ui/Icon.jsx';
import { Mark } from '../ui/Mark.jsx';
import { DOC_TYPES, ISSUERS } from '../data/documents.js';
import { kindOfCode, verifyToken } from '../lib/docsign.js';
import { decodeFrame, scanFile, tokenFromText } from '../lib/scanCode.js';

const IC_CAMERA = '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>';
const IC_UPLOAD = '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>';

/* /rafeeq/verify#<token> — where a document's QR code lands. Public: no
   sign-in. The token stays in the fragment, which the browser never sends, so
   the only request this page makes is for the site's public key; the check
   itself runs here, in the browser. A document can also be checked from this
   page: scan its QR code with the camera, or open a photo of it or the PDF
   itself (lib/scanCode.js). Neither leaves the device. */
export default function VerifyPage() {
  const { lang, theme, setLang } = useRafeeq();
  const tx = (ar, en) => (lang === 'ar' ? ar : en);

  // Re-checks whenever the fragment changes (a second code opened in the same
  // tab changes only the #part, which doesn't reload the page).
  const [token, setToken] = useState(() => window.location.hash.replace(/^#/, ''));
  useEffect(() => {
    const onHash = () => setToken(window.location.hash.replace(/^#/, ''));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // The result is kept with the token it belongs to, so a new token reads as
  // "checking" until its own result arrives.
  const [done, setDone] = useState({ token: null, state: 'checking', claims: null });
  useEffect(() => {
    if (!token) return;
    let live = true;
    const settle = (out) => { if (live) setDone({ token, ...out }); };
    (async () => {
      try {
        const r = await fetch('/api/rafeeq/pubkey');
        const j = r.ok ? await r.json() : null;
        if (!j || !j.ok) return settle({ state: 'offline', claims: null });
        settle(await verifyToken(token, j.key));
      } catch {
        settle({ state: 'offline', claims: null });
      }
    })();
    return () => { live = false; };
  }, [token]);
  const res = !token ? { state: 'empty', claims: null } : done.token === token ? done : { state: 'checking', claims: null };

  const { state, claims } = res;
  const kind = claims ? kindOfCode(claims.k) : null;
  const dt = kind ? DOC_TYPES[kind] : null;
  const ok = state === 'valid';
  const bad = state === 'invalid' || state === 'malformed';

  const head = {
    checking: [tx('جارٍ التحقق…', 'Checking…'), ''],
    valid: [tx('وثيقة سليمة من رفيق', 'Unaltered Rafeeq document'),
      tx('صدرت هذه الوثيقة من رفيق ولم يُغيَّر فيها شيء منذ إصدارها. رفيق نموذج تصميمي تجريبي، فهي ليست سجلًا حكوميًا.',
         'Rafeeq issued this document and nothing in it has changed since. Rafeeq is a design concept, so this is a demo document, not a government record.')],
    invalid: [tx('الوثيقة لا تطابق توقيعها', 'This document doesn’t match its signature'),
      tx('عُدّلت بعد إصدارها، أو لم تصدر من رفيق.', 'It was changed after it was issued, or it didn’t come from Rafeeq.')],
    malformed: [tx('رمز التحقق غير مكتمل', 'The verification code is incomplete'),
      tx('امسح رمز QR من الوثيقة مجددًا، أو افتح الرابط كاملًا.', 'Scan the QR code on the document again, or open the full link.')],
    empty: [tx('تحقّق من وثيقة صادرة من رفيق', 'Check a document Rafeeq issued'),
      tx('امسح رمز QR المطبوع عليها بالكاميرا، أو افتح صورة له أو ملف PDF الوثيقة نفسه.', 'Scan the QR code printed on it with your camera, or open a photo of the code or the PDF itself.')],
    offline: [tx('تعذّر الوصول إلى خدمة التحقق', 'The verification service can’t be reached'),
      tx('حاول بعد قليل.', 'Try again in a moment.')],
  }[state];

  const tone = ok ? 'var(--accent)' : bad ? 'var(--red)' : 'var(--ink-faint)';
  const toneSoft = ok ? 'var(--accent-soft)' : bad ? 'var(--red-soft)' : 'var(--surface-2)';
  const rows = claims && ok ? [
    [tx('الوثيقة', 'Document'), (claims.x || (dt && dt.title.en) || claims.k)],
    [tx('الجهة المصدرة في النموذج', 'Issuer in the demo'), dt ? ISSUERS[dt.issuer].en : ''],
    [tx('المرجع', 'Reference'), claims.r],
    [tx('تاريخ الإصدار', 'Issued'), claims.d],
    [tx('صاحب الوثيقة', 'Holder'), claims.n],
    [tx('الجامعة', 'University'), claims.u],
    [tx('الدرجة', 'Degree'), claims.g],
    ...(claims.t ? [[tx('الفصل', 'Term'), claims.t]] : []),
  ] : [];

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'start center', padding: '48px 18px' }}>
      <div style={{ width: '100%', maxWidth: 520 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Mark size={34} theme={theme} />
            <div>
              <div style={{ fontWeight: 800, fontSize: 19 }}>{tx('رفيق', 'Rafeeq')}</div>
              <div style={{ color: 'var(--ink-faint)', fontSize: 13 }}>{tx('التحقق من وثيقة', 'Verify a document')}</div>
            </div>
          </div>
          <button type="button" className="rq-iconbtn" style={{ fontWeight: 700 }} onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'EN' : 'ع'}</button>
        </div>

        <div className="rq-card" style={{ padding: 22 }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <div style={{ flex: 'none', width: 44, height: 44, borderRadius: 12, display: 'grid', placeItems: 'center', background: toneSoft, color: tone }}>
              <Icon d={ok ? IC.seal : bad ? IC.alert : IC.doc} size={22} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 18, color: ok || bad ? tone : 'var(--ink)' }}>{head[0]}</div>
              {head[1] && <div style={{ marginTop: 6, color: 'var(--ink-soft)', lineHeight: 1.55 }}>{head[1]}</div>}
            </div>
          </div>

          {rows.length > 0 && (
            <dl style={{ margin: '18px 0 0', display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '9px 18px', borderTop: '1px solid var(--line-soft)', paddingTop: 16 }}>
              {rows.map(([k, v]) => (
                <div key={k} style={{ display: 'contents' }}>
                  <dt style={{ color: 'var(--ink-faint)' }}>{k}</dt>
                  <dd style={{ margin: 0, fontWeight: 600 }} dir="ltr">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <Scanner tx={tx} again={state !== 'empty' && state !== 'checking'} />

        <p style={{ marginTop: 16, fontSize: 13, color: 'var(--ink-faint)', lineHeight: 1.6 }}>
          {tx('يجري التحقق في متصفحك بالمفتاح العام لموقع motabagani.com، ولا تُرسَل بيانات الوثيقة ولا الكاميرا ولا الصور والملفات إلى أي خادم. رفيق مشروع تصميمي مستقل، غير مرتبط بوزارة التعليم أو أي ملحقية ثقافية.',
              'The check runs in your browser against motabagani.com’s public key; the document’s details are never sent to a server, and neither are your camera, photos or files. Rafeeq is an independent design project, not affiliated with the Ministry of Education or any cultural mission.')}
        </p>
      </div>
    </div>
  );
}

/* Camera and file input. A code that's found becomes the page's fragment, so
   the check above runs exactly as it does for a scanned link. */
function Scanner({ tx, again }) {
  const [camera, setCamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const fileRef = useRef(null);

  const found = (token) => {
    setCamera(false);
    setNote('');
    if (window.location.hash.replace(/^#/, '') === token) window.dispatchEvent(new HashChangeEvent('hashchange'));
    else window.location.hash = token;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const notRafeeq = tx('رمز QR هذا ليس من وثيقة صادرة من رفيق.', 'This QR code isn’t from a Rafeeq document.');

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setNote('');
    try {
      const r = await scanFile(file);
      if (r.token) found(r.token);
      else setNote(r.other ? notRafeeq : tx('لم نجد رمز رفيق في هذا الملف. جرّب صورة أوضح لرمز QR، أو ملف PDF الوثيقة نفسه.', 'No Rafeeq code was found in this file. Try a sharper photo of the QR code, or the document’s own PDF.'));
    } catch {
      setNote(tx('تعذّرت قراءة هذا الملف.', 'This file couldn’t be read.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rq-card" style={{ padding: 18, marginTop: 14 }}>
      {again && <div style={{ fontWeight: 700, marginBottom: 12 }}>{tx('التحقق من وثيقة أخرى', 'Check another document')}</div>}
      {camera
        ? <CameraView tx={tx} onToken={found} onOther={() => setNote(notRafeeq)} onClose={() => setCamera(false)} />
        : (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="rq-btn rq-primary" onClick={() => { setNote(''); setCamera(true); }}>
              <Icon d={IC_CAMERA} size={17} />{tx('المسح بالكاميرا', 'Scan with camera')}
            </button>
            <button type="button" className="rq-btn rq-ghost" disabled={busy} onClick={() => fileRef.current && fileRef.current.click()}>
              <Icon d={IC_UPLOAD} size={17} />{busy ? tx('جارٍ القراءة…', 'Reading…') : tx('فتح صورة أو PDF', 'Open a photo or PDF')}
            </button>
            <input ref={fileRef} type="file" accept="image/*,application/pdf,.pdf" onChange={onFile} hidden />
          </div>
        )}
      {note && <div role="status" style={{ marginTop: 12, color: 'var(--red)', fontSize: 14, lineHeight: 1.5 }}>{note}</div>}
    </div>
  );
}

/* Live camera: reads a few frames a second until a Rafeeq code shows up. */
function CameraView({ tx, onToken, onOther, onClose }) {
  const videoRef = useRef(null);
  const [error, setError] = useState('');
  const cb = useRef({ onToken, onOther });
  useEffect(() => { cb.current = { onToken, onOther }; });

  useEffect(() => {
    let stream = null, timer = null, live = true, warned = false;
    const tick = async () => {
      const v = videoRef.current;
      if (!live || !v) return;
      if (v.readyState >= 2 && v.videoWidth) {
        const text = await decodeFrame(v).catch(() => null);
        if (!live) return;
        const token = tokenFromText(text);
        if (token) return cb.current.onToken(token);
        if (text && !warned) { warned = true; cb.current.onOther(); }
      }
      timer = setTimeout(tick, 250);
    };
    (async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('unsupported');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (!live) { stream.getTracks().forEach((t) => t.stop()); return; }
        const v = videoRef.current;
        v.srcObject = stream;
        await v.play().catch(() => {});
        tick();
      } catch (e) {
        if (!live) return;
        setError(e && e.name === 'NotAllowedError' ? 'denied' : 'none');
      }
    })();
    return () => {
      live = false;
      clearTimeout(timer);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div>
      {error
        ? (
          <div style={{ color: 'var(--red)', fontSize: 14, lineHeight: 1.5, marginBottom: 12 }}>
            {error === 'denied'
              ? tx('لم يُسمح باستخدام الكاميرا. اسمح بها من إعدادات المتصفح، أو افتح صورة للرمز بدلًا منها.', 'Camera access wasn’t allowed. Allow it in your browser’s settings, or open a photo of the code instead.')
              : tx('لا تتوفر كاميرا هنا. افتح صورة للرمز أو ملف PDF بدلًا منها.', 'No camera is available here. Open a photo of the code or the PDF instead.')}
          </div>
        )
        : (
          <>
            <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', background: '#000', aspectRatio: '4 / 3' }}>
              <video ref={videoRef} muted playsInline autoPlay style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              <div aria-hidden style={{ position: 'absolute', inset: '18%', border: '2px solid rgba(255,255,255,.85)', borderRadius: 14 }} />
            </div>
            <div style={{ marginTop: 10, color: 'var(--ink-soft)', fontSize: 14 }}>{tx('وجّه الكاميرا إلى رمز QR على الوثيقة.', 'Point the camera at the QR code on the document.')}</div>
          </>
        )}
      <button type="button" className="rq-btn rq-ghost" style={{ marginTop: 12 }} onClick={onClose}>{tx('إغلاق الكاميرا', 'Close the camera')}</button>
    </div>
  );
}
