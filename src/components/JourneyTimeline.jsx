import { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../LanguageContext';
import { CATS, ITEMS } from '../data/journey';

/* JourneyTimeline — the interactive CV, built from the site's own material
   rather than a timeline kit:

     · the spine is the paint streak that carries "hala" on the homepage, so the
       journey literally rides the same gesture the site opens with
     · years are large light numerals in the display face (the site's voice)
     · one palette: ink, muted and the orange accent. The four tracks are named
       in each card's byline and filtered with the site's own chips; they are
       not a second colour system
     · cards use the project-card recipe (surface, large radius, no stripes)

   The rail scrolls sideways; cards hang below the streak in normal flow, so
   the rail is as tall as its tallest card with nothing to measure. Bilingual
   and RTL-aware (the rail flows right→left and the streak mirrors). */

const CSS = `
.jt { max-width: 960px; margin: clamp(48px, 7vw, 72px) auto 0; text-align: start; --jt-year: 76px; --jt-streak: 30px; --jt-item: clamp(280px, 82vw, 336px); }
.jt__head { margin: 0 0 10px; font-size: clamp(28px, 3.5vw, 42px); font-weight: 500; letter-spacing: -.02em; color: var(--ink); }
.jt__sub { margin: 0 0 22px; color: var(--muted); font-size: 15px; line-height: 1.6; max-width: 62ch; }
.jt .coll-chips { margin: 0 0 6px; }

/* Horizontal scrolling rail. */
.jt__track {
  position: relative; overflow-x: auto; overflow-y: hidden;
  padding: 10px 0 14px; margin-top: 10px;
  scrollbar-width: thin; scrollbar-color: var(--surface-3) transparent;
  -webkit-overflow-scrolling: touch;
}
.jt__track::-webkit-scrollbar { height: 8px; }
.jt__track::-webkit-scrollbar-thumb { background: var(--surface-3); border-radius: 999px; }
.jt__rail {
  position: relative; display: flex; align-items: flex-start;
  width: max-content;
}

/* The hala streak. The outer box draws in (a horizontal scale, like the streak
   shooting out in the hero); the artwork sits on ::before so RTL can mirror it
   without fighting that transform. Only the streaked half of the artwork shows.
   It runs from the first node to the last one and stops: a node sits 36px into
   its item, so the far end is one item width minus that, with 22px of tail. */
.jt__streak {
  position: absolute; top: var(--jt-year); height: var(--jt-streak); min-width: 96px;
  inset-inline: 14px calc(var(--jt-item) - 58px);
  pointer-events: none; transform: scaleX(0); transform-origin: left center;
}
html[dir="rtl"] .jt__streak { transform-origin: right center; }
.jt__streak::before {
  content: ""; position: absolute; inset: 0;
  background: url("/images/hala%20smu.png") left center / 200% 100% no-repeat;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 18px, #000 calc(100% - 30px), transparent);
          mask-image: linear-gradient(90deg, transparent, #000 18px, #000 calc(100% - 30px), transparent);
}
html[dir="rtl"] .jt__streak::before { transform: scaleX(-1); }
.jt.is-drawn .jt__streak { transform: scaleX(1); transition: transform 1.5s cubic-bezier(.2, .7, .2, 1); }

.jt__item {
  position: relative; flex: 0 0 var(--jt-item);
  padding: calc(var(--jt-year) + var(--jt-streak) + 22px) 10px 0;
}
.jt__item.is-hidden { display: none; }

/* The year, set large and light — shown where the year changes. */
.jt__year {
  position: absolute; top: 0; inset-inline-start: 10px;
  height: var(--jt-year); display: flex; align-items: flex-end; padding-bottom: 10px;
  font-size: clamp(46px, 6vw, 60px); font-weight: 300; line-height: 1; letter-spacing: -.03em;
  color: var(--ink); font-variant-numeric: tabular-nums;
}
html[lang="ar"] .jt__year { letter-spacing: 0; }

/* Where a card meets the streak: a small square, after the logo's frame. */
.jt__node {
  position: absolute; top: calc(var(--jt-year) + var(--jt-streak) / 2 - 6px); inset-inline-start: 30px;
  width: 12px; height: 12px; background: var(--bg); border: 2px solid var(--ink); z-index: 2;
}
.jt__item::before {
  content: ""; position: absolute; inset-inline-start: 35px;
  top: calc(var(--jt-year) + var(--jt-streak) / 2 + 6px); height: calc(var(--jt-streak) / 2 + 16px);
  width: 2px; background: var(--surface-3);
}

/* Cards: the project-card recipe. */
.jt__card {
  position: relative; background: var(--surface-1); border-radius: 22px; padding: 22px 22px 24px;
  transition: background .16s ease;
}
.jt__card:hover { background: var(--surface-2); }

.jt__logo { display: block; height: 46px; width: auto; max-width: 150px; object-fit: contain; object-position: left center; margin: 0 0 18px; }
html[dir="rtl"] .jt__logo { object-position: right center; }

.jt__title { margin: 0; font-size: 19px; font-weight: 500; letter-spacing: -.01em; color: var(--ink); line-height: 1.3; }
html[lang="ar"] .jt__title { letter-spacing: 0; }
.jt__org { margin: 5px 0 0; font-size: 14px; color: var(--accent); line-height: 1.45; }
.jt__date { margin: 12px 0 0; font-size: 13px; color: var(--ink); font-variant-numeric: tabular-nums; line-height: 1.4; }
.jt__cat { margin: 2px 0 0; font-size: 13px; color: var(--muted); line-height: 1.4; }
.jt__note {
  margin: 12px 0 0; font-size: 14px; line-height: 1.6; color: var(--muted);
  display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden;
}

/* An honour or certificate: one plain line in the accent, not a filled chip. */
.jt__honor, .jt__cert { display: flex; align-items: center; gap: 7px; margin: 12px 0 0; font-size: 13px; font-weight: 500; color: var(--accent); line-height: 1.35; }
.jt__honor svg, .jt__cert svg { width: 14px; height: 14px; flex: none; }

/* "Transferred out" — a quiet control (it sets off the confetti). */
.jt__flag {
  position: absolute; top: 20px; inset-inline-end: 20px; z-index: 3;
  padding: 5px 12px; border-radius: var(--r-pill);
  font: inherit; font-size: 12px; font-weight: 500; color: var(--muted);
  background: transparent; border: 1px solid var(--divider); cursor: pointer;
  transition: color .15s ease, border-color .15s ease;
}
.jt__flag:hover { color: var(--accent); border-color: var(--accent); }

/* Confetti burst — fixed overlay, pieces fly out from the flag then fall + fade. */
.jt-confetti { position: fixed; inset: 0; pointer-events: none; z-index: 100020; }
.jt-confetti i {
  position: absolute; width: 9px; height: 9px;
  transform: translate(-50%, -50%);
  animation: jt-confetti-pop 1.25s cubic-bezier(.2, .7, .3, 1) forwards;
}
@keyframes jt-confetti-pop {
  0%   { opacity: 1; transform: translate(-50%, -50%) rotate(0) scale(.5); }
  12%  { opacity: 1; }
  100% { opacity: 0;
         transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy) + 70px)) rotate(var(--rot)) scale(1); }
}

/* Link to an entry's own page. */
.jt__more {
  display: inline-block; margin: 14px 0 0;
  color: var(--accent); font-size: 14px; font-weight: 500;
  text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--accent) 45%, transparent); text-underline-offset: 4px;
}
.jt__more:hover { text-decoration-color: var(--accent); }

/* Click-to-open photo thumbnail on a card. */
.jt__thumb {
  display: block; position: relative; width: 84px; height: 84px; margin: 16px 0 0;
  padding: 0; border: 0; border-radius: 14px;
  overflow: hidden; cursor: pointer; background: var(--surface-1); line-height: 0;
}
.jt__thumb img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 42%; display: block; }
.jt__thumb:hover { outline: 2px solid var(--accent); outline-offset: 2px; }

/* Photo modal — a contained card: image on top, quote + source in the body. */
.jt-modal {
  position: fixed; inset: 0; z-index: 100000; display: grid; place-items: center; padding: 24px;
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  animation: jt-modal-fade 0.18s ease;
}
@keyframes jt-modal-fade { from { opacity: 0; } to { opacity: 1; } }
.jt-modal__card {
  position: relative; width: min(600px, 100%); max-height: min(88dvh, 780px);
  display: flex; flex-direction: column; overflow: hidden;
  background: color-mix(in srgb, var(--bg) 82%, var(--ink)); border-radius: var(--r-lg);
}
.jt-modal__media { flex: 0 0 auto; background: var(--bg); }
.jt-modal__media img { width: 100%; max-height: 52dvh; object-fit: contain; display: block; }
.jt-modal__body { padding: 22px 26px 26px; overflow-y: auto; text-align: start; }
.jt-modal__quote { margin: 0; }
.jt-modal__quote-de { display: block; font-size: clamp(15px, 2vw, 18px); line-height: 1.5; color: var(--ink); font-style: italic; }
.jt-modal__quote-tr { display: block; margin-top: 8px; font-size: 14px; line-height: 1.5; color: var(--muted); }
.jt-modal__src { display: inline-block; margin-top: 14px; color: var(--accent); font-weight: 500; font-size: 14px; text-underline-offset: 4px; }
.jt-modal__close {
  position: absolute; top: 14px; inset-inline-end: 14px; z-index: 2;
  padding: 7px 14px; border-radius: var(--r-pill); cursor: pointer;
  font: inherit; font-size: 13px; font-weight: 500;
  background: var(--bg); border: 1px solid var(--divider); color: var(--ink);
}
.jt-modal__close:hover { border-color: var(--accent); color: var(--accent); }

/* Earlier / later, in words. */
.jt__controls { display: flex; gap: 10px; margin-top: 14px; }

.jt :is(.jt__flag, .jt__thumb, .jt__more, .jt-modal__close):focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }

@media (max-width: 560px) {
  .jt { --jt-year: 64px; --jt-streak: 24px; }
}
@media (prefers-reduced-motion: reduce) {
  .jt__streak, .jt.is-drawn .jt__streak { transform: scaleX(1); transition: none; }
  .jt__card { transition: none; }
  .jt-modal { animation: none; }
  .jt-confetti { display: none; }
}
`;

/* The year an entry starts in — the first four-digit number in its date. */
const yearOf = (it, isEn) => {
  const m = (isEn ? it.date.en : it.date.ar).match(/[0-9٠-٩]{4}/);
  return m ? m[0] : '';
};

export default function JourneyTimeline() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [active, setActive] = useState(null); // null = show all; else a category key
  const [photo, setPhoto] = useState(null); // item.photo shown in the modal, or null
  const [drawn, setDrawn] = useState(false);
  const [burst, setBurst] = useState(null); // confetti burst {x,y,id,pieces}
  const [cheer, setCheer] = useState('');    // polite screen-reader announcement
  const burstTimer = useRef(null);

  // Little easter egg: clicking the "Transferred out" flag pops a confetti burst
  // from the badge (transferring to NYU is worth celebrating).
  const popCelebration = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const colors = ['#c9b4ff', '#f0ebe0', '#b9a2f0', '#7e63c9', '#c9b4ff', '#d8ccf5']; // the site's own: accent, ink, streak lavenders
    const pieces = Array.from({ length: 28 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.5;
      const dist = 55 + Math.random() * 95;
      return {
        dx: Math.round(Math.cos(angle) * dist),
        dy: Math.round(Math.sin(angle) * dist),
        rot: Math.round(Math.random() * 720 - 360),
        color: colors[i % colors.length],
        delay: +(Math.random() * 0.06).toFixed(3),
      };
    });
    setBurst({ x: cx, y: cy, id: Date.now(), pieces });
    setCheer(isEn ? 'Onward to NYU!' : 'نحو نيويورك!');
    clearTimeout(burstTimer.current);
    burstTimer.current = setTimeout(() => { setBurst(null); setCheer(''); }, 1500);
  };
  useEffect(() => () => clearTimeout(burstTimer.current), []);

  const rootRef = useRef(null);
  const trackRef = useRef(null);

  const toggle = (key) => setActive((cur) => (cur === key ? null : key));

  // dir: -1 = previous (toward the start / earlier), +1 = next (toward the end /
  // later). In RTL the track starts at the right and later items are to the
  // left (negative scrollLeft), so flip the sign.
  // Close the photo modal on Escape, and freeze the page scroll at its offset
  // (reliable when <html> is the scroller; restores position exactly on close).
  useEffect(() => {
    if (!photo) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setPhoto(null); };
    document.addEventListener('keydown', onKey);
    const scrollY = window.scrollY;
    const body = document.body;
    const prev = { position: body.style.position, top: body.style.top, width: body.style.width, overflow: body.style.overflow };
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.width = '100%';
    body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.width = prev.width;
      body.style.overflow = prev.overflow;
      window.scrollTo(0, scrollY);
    };
  }, [photo]);

  const scrollTrack = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.min(el.clientWidth * 0.85, 360);
    const rtl = getComputedStyle(el).direction === 'rtl';
    el.scrollBy({ left: (rtl ? -dir : dir) * step, behavior: 'smooth' });
  };

  // Let the streak run out when the section scrolls into view (once).
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const inView = () => {
      const r = el.getBoundingClientRect();
      return r.top < (window.innerHeight || document.documentElement.clientHeight) && r.bottom > 0;
    };
    if (typeof IntersectionObserver === 'undefined') { setDrawn(true); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setDrawn(true); io.disconnect(); }
    }, { threshold: 0 });
    io.observe(el);
    // Fallback: if it's already on screen shortly after mount, kick the draw even
    // if the observer is suppressed (backgrounded/hidden tab).
    const t = setTimeout(() => { if (inView()) setDrawn(true); }, 500);
    return () => { io.disconnect(); clearTimeout(t); };
  }, []);

  const counts = Object.fromEntries(Object.keys(CATS).map((k) => [k, ITEMS.filter((x) => x.cat === k).length]));
  let lastYear = null; // so a year is printed once, where it changes

  return (
    <section ref={rootRef} className={`jt${active ? ' jt--filtering' : ''}${drawn ? ' is-drawn' : ''}`} aria-label={isEn ? 'My journey' : 'رحلتي'}>
      <style>{CSS}</style>

      <h2 className="jt__head">{isEn ? 'My Journey' : 'رحلتي'}</h2>
      <p className="jt__sub">
        {isEn
          ? 'From the KAUST Gifted Student Program in 2022 to NYU today. Pick a track, or scroll sideways through the years.'
          : 'من برنامج جامعة الملك عبدالله للطلبة الموهوبين عام ٢٠٢٢ إلى جامعة نيويورك اليوم. اختر مسارًا، أو مرّر جانبيًا عبر السنوات.'}
      </p>

      {/* The site's own filter chips (as on the Coding page). */}
      <div className="coll-chips" role="group" aria-label={isEn ? 'Filter by track' : 'تصفية حسب المسار'}>
        <button type="button" className={'coll-chip' + (!active ? ' is-active' : '')} aria-pressed={!active} onClick={() => setActive(null)}>
          {isEn ? 'All' : 'الكل'}<span className="n">{ITEMS.length}</span>
        </button>
        {Object.entries(CATS).map(([key, c]) => (
          <button key={key} type="button" className={'coll-chip' + (active === key ? ' is-active' : '')}
            aria-pressed={active === key} onClick={() => toggle(key)}>
            {isEn ? c.en : c.ar}<span className="n">{counts[key]}</span>
          </button>
        ))}
      </div>

      <div className="jt__track" ref={trackRef}>
        <div className="jt__rail">
          <span className="jt__streak" aria-hidden="true" />

          {ITEMS.map((it, i) => {
            const c = CATS[it.cat];
            const hidden = active && active !== it.cat;
            const y = yearOf(it, isEn);
            const showYear = !hidden && y !== lastYear;
            if (!hidden) lastYear = y;
            return (
              <div key={i} className={`jt__item${hidden ? ' is-hidden' : ''}`}>
                {showYear && <span className="jt__year">{y}</span>}
                <span className="jt__node" aria-hidden="true" />
                <div className="jt__card">
                  {it.flag && (
                    <button
                      type="button"
                      className="jt__flag"
                      onClick={popCelebration}
                      aria-label={isEn ? `${it.flag.en}, celebrate the move to NYU` : `${it.flag.ar}، احتفل بالانتقال إلى نيويورك`}
                    >
                      {isEn ? it.flag.en : it.flag.ar}
                    </button>
                  )}
                  {it.logo && (
                    <img className="jt__logo" src={it.logo} alt=""
                      onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  )}
                  <h3 className="jt__title">{isEn ? it.title.en : it.title.ar}</h3>
                  <p className="jt__org">{isEn ? it.org.en : it.org.ar}</p>
                  <p className="jt__date">{isEn ? it.date.en : it.date.ar}</p>
                  <p className="jt__cat">{isEn ? c.en : c.ar}</p>
                  <p className="jt__note">{isEn ? it.note.en : it.note.ar}</p>
                  {it.honor && (
                    <p className="jt__honor">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="8" r="6" />
                        <path d="M8.5 13.5 7 22l5-3 5 3-1.5-8.5" />
                      </svg>
                      {isEn ? it.honor.en : it.honor.ar}
                    </p>
                  )}
                  {it.cert && (
                    <p className="jt__cert">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="8" r="6" />
                        <path d="M8.5 13.5 7 22l5-3 5 3-1.5-8.5" />
                      </svg>
                      {isEn ? it.cert.en : it.cert.ar}
                    </p>
                  )}
                  {(it.to || (it.slug && it.more)) && (
                    <a className="jt__more" href={it.slug && it.more ? `/${lang}/journey/${it.slug}` : `/${lang}/${it.to}`}>
                      {isEn ? 'See the project' : 'شاهد المشروع'}
                    </a>
                  )}
                  {it.photo && (
                    <button type="button" className="jt__thumb" onClick={() => setPhoto(it.photo)}
                      aria-label={isEn ? 'Open photo' : 'فتح الصورة'}>
                      <img src={it.photo.src} alt="" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="jt__controls">
        <button type="button" className="coll-chip" onClick={() => scrollTrack(-1)}>{isEn ? 'Earlier' : 'الأقدم'}</button>
        <button type="button" className="coll-chip" onClick={() => scrollTrack(1)}>{isEn ? 'Later' : 'الأحدث'}</button>
      </div>

      {photo && (
        <div className="jt-modal" role="dialog" aria-modal="true" onClick={() => setPhoto(null)}>
          <div className="jt-modal__card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="jt-modal__close" onClick={() => setPhoto(null)}>{isEn ? 'Close' : 'إغلاق'}</button>
            <div className="jt-modal__media">
              <img src={photo.src} alt={photo.alt ? (isEn ? photo.alt.en : photo.alt.ar) : ''} />
            </div>
            {(photo.quote || photo.source) && (
              <div className="jt-modal__body">
                {photo.quote && (
                  <blockquote className="jt-modal__quote">
                    <span className="jt-modal__quote-de">{photo.quote.de}</span>
                    <span className="jt-modal__quote-tr">{isEn ? photo.quote.en : photo.quote.ar}</span>
                  </blockquote>
                )}
                {photo.source && (
                  <a className="jt-modal__src" href={`/${lang}/${photo.source.to}`}>
                    {isEn ? photo.source.label.en : photo.source.label.ar}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Celebration burst from the "Transferred out" flag. */}
      {burst && (
        <div className="jt-confetti" aria-hidden="true" key={burst.id}>
          {burst.pieces.map((p, i) => (
            <i
              key={i}
              style={{
                left: `${burst.x}px`,
                top: `${burst.y}px`,
                background: p.color,
                '--dx': `${p.dx}px`,
                '--dy': `${p.dy}px`,
                '--rot': `${p.rot}deg`,
                animationDelay: `${p.delay}s`,
              }}
            />
          ))}
        </div>
      )}
      <div className="sr-only" aria-live="polite" role="status">{cheer}</div>
    </section>
  );
}
