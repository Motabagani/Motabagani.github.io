import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../LanguageContext';

/* The phone version of Rafeeq: the native app's own web export
   (public/rafeeq-app, built by `npm run build:phone`) running inside an
   iPhone 18 Pro drawn in CSS. The screen is the phone's real size in points,
   402 x 874, and the app draws its own status bar and home indicator inside
   the frame (rafeeq-app/src/components/DeviceChrome.tsx). On a phone the frame
   is pointless, so small screens open the app full screen instead. */

const SCREEN_W = 402;
const SCREEN_H = 874;
const BEZEL = 13;
const DEVICE_W = SCREEN_W + BEZEL * 2;
const DEVICE_H = SCREEN_H + BEZEL * 2;

// Scale the phone down so all of it fits below the site header.
function useFit(ref) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => {
      const top = ref.current ? ref.current.getBoundingClientRect().top + window.scrollY : 150;
      setScale(Math.min(1, (window.innerHeight - top - 28) / DEVICE_H, (window.innerWidth - 32) / DEVICE_W));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [ref]);
  return scale;
}

export default function RafeeqPhone() {
  const { lang } = useLanguage();
  const stage = useRef(null);
  const scale = useFit(stage);
  const small = typeof window !== 'undefined' && window.matchMedia('(max-width: 600px)').matches;

  useEffect(() => {
    if (small) window.location.replace('/rafeeq-app/');
  }, [small]);

  const L = lang === 'ar'
    ? { back: 'العودة إلى رفيق', web: 'نسخة الويب', label: 'رفيق على آيفون' }
    : { back: 'Back to Rafeeq', web: 'Web version', label: 'Rafeeq on iPhone' };

  if (small) return null;

  return (
    <>
      <style>{`
        .rqp { display: flex; flex-direction: column; align-items: center; gap: 18px;
          padding: 10px 16px 24px; }
        .rqp-bar { width: 100%; max-width: 820px; display: flex; justify-content: space-between;
          align-items: center; font-size: 14px; }
        .rqp-bar a { color: var(--muted); text-decoration: none; font-weight: 600; }
        .rqp-bar a:hover { color: var(--accent); }
        .rqp-stage { position: relative; z-index: 1; }
        .rqp-device { position: absolute; top: 0; left: 0; transform-origin: top left;
          width: ${DEVICE_W}px; height: ${DEVICE_H}px; border-radius: 68px;
          padding: ${BEZEL}px; background: #050505;
          /* Titanium band, then the glass edge. */
          box-shadow:
            0 0 0 2px #8e8f93,
            0 0 0 3.5px #c9cacd,
            0 0 0 5px #5c5d61,
            0 40px 90px rgba(0,0,0,.45), 0 12px 30px rgba(0,0,0,.3); }
        .rqp-screen { position: relative; width: ${SCREEN_W}px; height: ${SCREEN_H}px;
          border-radius: 55px; overflow: hidden; background: #0F2A20; }
        .rqp-screen iframe { width: 100%; height: 100%; border: 0; display: block; }
        .rqp-island { position: absolute; top: 11px; left: 50%; width: 126px; height: 37px;
          margin-left: -63px; border-radius: 20px; background: #000; z-index: 2; pointer-events: none; }
        .rqp-btn { position: absolute; width: 4px; border-radius: 2px;
          background: linear-gradient(90deg, #6d6e72, #b9babd 50%, #6d6e72); }
        .rqp-btn.l { left: -8px; } .rqp-btn.r { right: -8px; }
      `}</style>

      <img src="/images/naqsh.png" alt="" className="hero-naqsh" />
      <main id="main-content" tabIndex={-1} className="rqp">
        <div className="rqp-bar">
          <a href={`/${lang}/projects/rafeeq`}>{L.back}</a>
          <a href={`/${lang}/rafeeq`}>{L.web}</a>
        </div>

        <div className="rqp-stage" ref={stage} style={{ width: DEVICE_W * scale, height: DEVICE_H * scale }}>
          <div className="rqp-device" style={{ transform: `scale(${scale})` }} dir="ltr">
            <span className="rqp-btn l" style={{ top: 150, height: 34 }} />
            <span className="rqp-btn l" style={{ top: 210, height: 62 }} />
            <span className="rqp-btn l" style={{ top: 286, height: 62 }} />
            <span className="rqp-btn r" style={{ top: 236, height: 100 }} />
            <span className="rqp-btn r" style={{ top: 560, height: 70 }} />
            <div className="rqp-screen">
              <div className="rqp-island" />
              <iframe src="/rafeeq-app/" title={L.label} allow="clipboard-write" />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
