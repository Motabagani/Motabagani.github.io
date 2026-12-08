import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/* Branded date field. Types as MM/DD/YYYY (auto-inserts the slashes) and opens a
   custom calendar styled like the site. value/onChange use ISO YYYY-MM-DD.
   The calendar is portalled to <body> so no ancestor stacking context can trap it. */

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MON_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const WD = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WD_AR = ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'];

const CAL_W = 340;
const CAL_H = 380;

const pad = (n) => String(n).padStart(2, '0');
const isoToMdy = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${m[2]}/${m[3]}/${m[1]}` : '';
};
const fmtMdy = (raw) => {
  const d = String(raw).replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter((x) => x !== '').join('/');
};
const mdyToIso = (mdy) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(mdy || '');
  if (!m) return '';
  const mm = +m[1], dd = +m[2], yy = +m[3];
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || yy < 1900 || yy > 2100) return '';
  const iso = `${m[3]}-${m[1]}-${m[2]}`;
  const d = new Date(iso + 'T00:00:00');
  return isNaN(d) || d.getUTCMonth() + 1 !== mm || d.getUTCDate() !== dd ? '' : iso;
};
const parseIso = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null;
};

export default function DateField({ value, onChange, id, ar = false, disabled = false }) {
  const [text, setText] = useState(isoToMdy(value));
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null); // {left, top, up} fixed-position anchor for the portal
  const init = parseIso(value) || (() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; })();
  const [view, setView] = useState({ y: init.y, m: init.m });
  const boxRef = useRef(null);
  const calRef = useRef(null);

  useEffect(() => { setText(isoToMdy(value)); }, [value]);

  // Default to the user's local "today" once the field is active and still empty.
  useEffect(() => {
    if (disabled || value) return;
    onChange(new Date().toLocaleDateString('en-CA')); // YYYY-MM-DD, local tz
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => {
      if (boxRef.current?.contains(e.target)) return;
      if (calRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    const onScroll = () => setOpen(false);
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open]);

  const openCal = () => {
    if (disabled) return;
    const r = boxRef.current.getBoundingClientRect();
    const up = window.innerHeight - r.bottom < CAL_H && r.top > CAL_H;
    const w = Math.min(CAL_W, window.innerWidth * 0.92);
    const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
    setPos({ left, top: up ? r.top - 8 : r.bottom + 8, up });
    const p = parseIso(value);
    if (p) setView({ y: p.y, m: p.m });
    setOpen(true);
  };

  const onType = (e) => {
    const mdy = fmtMdy(e.target.value);
    setText(mdy);
    const iso = mdyToIso(mdy);
    onChange(iso || '');
    const p = parseIso(iso);
    if (p) setView({ y: p.y, m: p.m });
  };

  const sel = parseIso(value);
  const monthShift = (delta) => setView((v) => {
    const t = v.m + delta;
    return { y: v.y + Math.floor(t / 12), m: ((t % 12) + 12) % 12 };
  });
  const pick = (d) => {
    const iso = `${view.y}-${pad(view.m + 1)}-${pad(d)}`;
    onChange(iso); setText(isoToMdy(iso)); setOpen(false);
  };

  const first = new Date(view.y, view.m, 1).getDay();
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(d);
  const headTxt = sel
    ? `${pad(sel.d)} ${(ar ? MON_AR : MON)[sel.m]} ${sel.y}`
    : `${(ar ? MON_AR : MON)[view.m]} ${view.y}`;

  return (
    <div className="dtf" ref={boxRef}>
      <style>{`
        .dtf{position:relative}
        .dtf__row{display:flex}
        .dtf__in{flex:1;min-width:0}
        .dtf__btn{flex:0 0 auto;margin-inline-start:8px;width:46px;border:1px solid var(--divider);border-radius:10px;
          background:var(--surface-1);color:var(--ink);cursor:pointer;font-size:18px;display:grid;place-items:center}
        .dtf__btn:hover:not(:disabled){border-color:var(--accent);color:var(--accent)}
        .dtf__btn:disabled{opacity:.5;cursor:not-allowed}
        .dtf-cal{position:fixed;z-index:100006;width:min(340px,92vw);
          background:var(--bg,#20103d);border:1px solid var(--ink);border-radius:18px;overflow:hidden;
          box-shadow:0 24px 60px rgba(0,0,0,.5)}
        .dtf-cal.up{transform:translateY(-100%)}
        .dtf-cal__head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid var(--ink)}
        .dtf-cal__title{font-size:20px;color:var(--ink);letter-spacing:.02em}
        .dtf-cal__logo{width:34px;height:34px;display:grid;place-items:center}
        .dtf-cal__logo img{width:28px;height:28px;object-fit:contain}
        .dtf-cal__nav{display:flex;align-items:center;justify-content:space-between;padding:10px 14px 4px}
        .dtf-cal__nav button{background:transparent;border:0;color:var(--ink);cursor:pointer;font-size:18px;padding:4px 10px;border-radius:8px}
        .dtf-cal__nav button:hover{background:rgba(255,255,255,.08)}
        .dtf-cal__grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;padding:6px 12px 14px}
        .dtf-cal__wd{text-align:center;font-size:11px;color:var(--muted);padding:6px 0}
        .dtf-cal__day{aspect-ratio:1;border:0;background:transparent;color:var(--ink);cursor:pointer;border-radius:50%;font:inherit;font-size:14px}
        .dtf-cal__day:hover{background:rgba(255,255,255,.1)}
        .dtf-cal__day.sel{background:var(--accent);color:#20103d;font-weight:700}
        .dtf-cal__day.empty{visibility:hidden;cursor:default}
      `}</style>
      <div className="dtf__row">
        <input
          id={id} className="dtf__in" value={text} onChange={onType} disabled={disabled}
          placeholder="MM/DD/YYYY" dir="ltr" inputMode="numeric" autoComplete="off" spellCheck={false} maxLength={10}
          aria-label={ar ? 'التاريخ بصيغة شهر/يوم/سنة' : 'Date, format MM/DD/YYYY'}
        />
        <button type="button" className="dtf__btn" onClick={() => (open ? setOpen(false) : openCal())}
          disabled={disabled} aria-label={ar ? 'فتح التقويم' : 'Open calendar'} aria-expanded={open}>📅</button>
      </div>

      {open && pos && createPortal(
        <div
          ref={calRef}
          className={'dtf-cal' + (pos.up ? ' up' : '')}
          style={{ left: pos.left, top: pos.top }}
          role="dialog" aria-label={ar ? 'التقويم' : 'Calendar'}
        >
          <div className="dtf-cal__head">
            <span className="dtf-cal__title">{headTxt}</span>
            <span className="dtf-cal__logo"><img src="/images/logowhite.png" alt="" /></span>
          </div>
          <div className="dtf-cal__nav">
            <button type="button" onClick={() => monthShift(-1)} aria-label={ar ? 'الشهر السابق' : 'Previous month'}>‹</button>
            <span style={{ color: 'var(--ink)', fontSize: 14 }}>{(ar ? MON_AR : MON)[view.m]} {view.y}</span>
            <button type="button" onClick={() => monthShift(1)} aria-label={ar ? 'الشهر التالي' : 'Next month'}>›</button>
          </div>
          <div className="dtf-cal__grid">
            {(ar ? WD_AR : WD).map((w, i) => <div className="dtf-cal__wd" key={'w' + i}>{w}</div>)}
            {cells.map((d, i) => d === null
              ? <span className="dtf-cal__day empty" key={'e' + i} />
              : (
                <button
                  type="button" key={'d' + d}
                  className={'dtf-cal__day' + (sel && sel.y === view.y && sel.m === view.m && sel.d === d ? ' sel' : '')}
                  onClick={() => pick(d)}
                >{d}</button>
              ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
