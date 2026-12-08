export const BRAND = {
  mark:       "/images/rafeeq-bright.png",  // light artwork — used on the DARK theme
  markLight:  "/images/rafeeq-dark.png",    // dark artwork  — used on the LIGHT theme
  returnMark: "/images/logowhite.png",  // mark on the "back to portfolio" bar

  fontFaces: [
    // { family: "SF Grandezza", src: "/fonts/SFGrandezza-Regular.woff2", weight: 400 },
    // { family: "SF Grandezza", src: "/fonts/SFGrandezza-Bold.woff2",    weight: 700 },
    // { family: "Mada",         src: "/fonts/Mada-Regular.woff2",        weight: 400 },
    // { family: "Mada",         src: "/fonts/Mada-Bold.woff2",           weight: 700 },
  ],
  fontLatin:  '"SF Grandezza", "Bricolage Grotesque", system-ui, sans-serif',
  fontArabic: '"Mada", "Noto Naskh Arabic", system-ui, sans-serif',
  /* Used when the page is Arabic. Latin faces are listed FIRST and the generic
     fallbacks come last, so Latin characters render in the Latin font while
     Arabic characters — absent from it — fall through to the Arabic font.
     Putting system-ui before the Arabic faces would swallow Arabic, so don't. */
  fontMixed:  '"SF Grandezza", "Bricolage Grotesque", "Mada", "Noto Naskh Arabic", system-ui, sans-serif',
  fontMono:   '"JetBrains Mono", ui-monospace, monospace',
};

/* Turns BRAND.fontFaces into real @font-face rules. woff2 is assumed; add more
   formats by listing the same family twice with different src paths. */
const FONT_FACE_CSS = BRAND.fontFaces.map(f => `
@font-face{
  font-family:"${f.family}";
  src:url("${f.src}") format("${(f.src.split(".").pop() || "woff2") === "woff" ? "woff" : "woff2"}");
  font-weight:${f.weight || 400};
  font-style:${f.style || "normal"};
  font-display:swap;
}`).join("");

export const CSS = FONT_FACE_CSS + `
.rafeeq{--font-latin:${BRAND.fontLatin};--font-ar:${BRAND.fontArabic};--font-mono:${BRAND.fontMono};--font-mixed:${BRAND.fontMixed};}
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,700&family=Hanken+Grotesk:wght@400;500;600;700&family=Noto+Naskh+Arabic:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
/* full-screen takeover: escape Vite's #root width cap while Rafeeq is on screen */
#root:has(.rafeeq){max-width:none;width:100%;margin:0;padding:0;text-align:start;}
body:has(.rafeeq){margin:0;display:block;}

/* return-to-portfolio — sits at the end of the page like a footer */
.rafeeq .rq-return{
  display:flex; align-items:center; justify-content:space-between; gap:16px;
  margin-block-start:auto; flex:none; position:relative; z-index:0;
  padding:20px clamp(20px,5vw,44px);
  border-block-start:1px solid rgba(206,178,255,.30);
  /* Fixed colours, no transparency and no backdrop-filter: the bar belongs to
     the portfolio shell, so it must look identical in dark and light themes. */
  background:#351C68;
  font-family:var(--font-latin); font-weight:400; font-size:17px;
  color:#fff; text-decoration:none; letter-spacing:.01em;
  transition:background .18s ease;
}
.rafeeq[dir="rtl"] .rq-return{ font-family:var(--font-ar); }
.rafeeq .rq-return:hover{ background:#432383; }
.rafeeq .rq-return .rq-return-txt{ white-space:nowrap; }
.rafeeq .rq-return img{ width:26px !important; height:26px !important; flex:none; object-fit:contain; filter:brightness(0) invert(1); }





.rafeeq{--r:16px;--r-sm:10px;--r-pill:999px;min-height:100dvh;font-size:15.5px;line-height:1.6;
  display:flex;flex-direction:column;
  -webkit-font-smoothing:antialiased;color:var(--ink);position:relative;overflow-x:hidden;
  background:var(--bg);}
.rafeeq[data-theme="dark"],.rafeeq[data-theme="black"]{
  --bg:#0F2A20;--surface:#16382B;--surface-2:#1C4234;--body-glow:#1D4A39;
  --ink:#E9F2ED;--ink-soft:#A6BEB4;--ink-faint:#7B9488;
  --line:#2A4C3E;--line-soft:#20402F;
  --accent:#2FD6B0;--accent-ink:#8FF0D6;--accent-soft:rgba(47,214,176,.13);--on-accent:#06231A;
  --step-deep:#0F6B4F;--step-deep-ink:#CFF6EA;
  --coral:#E7998A;--amber:#E0B15C;--amber-soft:rgba(224,177,92,.14);--red:#E38279;--red-soft:rgba(227,130,121,.15);
  --glass:rgba(18,44,34,.62);--glass-brd:rgba(150,228,200,.20);--scrim:rgba(6,18,13,.45);
  --shadow:0 1px 2px rgba(0,0,0,.3),0 10px 28px -14px rgba(0,0,0,.55);
  --logo-mark:#2FD6B0;--logo-mark2:#8FF0D6;}
/* Black: the dark theme with neutral greys in place of the greens. The accent stays. */
.rafeeq[data-theme="black"]{
  --bg:#000000;--surface:#121212;--surface-2:#1C1C1E;--body-glow:#0A0A0A;
  --ink:#F2F2F2;--ink-soft:#ABABAB;--ink-faint:#7C7C7C;
  --line:#2C2C2E;--line-soft:#1C1C1E;--on-accent:#04140F;
  --glass:rgba(18,18,18,.66);--glass-brd:rgba(255,255,255,.14);--scrim:rgba(0,0,0,.5);
  --shadow:0 1px 2px rgba(0,0,0,.4),0 10px 28px -14px rgba(0,0,0,.7);}
.rafeeq[data-theme="light"]{
  --bg:#F3F1EA;--surface:#FFFFFF;--surface-2:#F7F4EC;--body-glow:#FBFAF3;
  --ink:#132A20;--ink-soft:#4C5A52;--ink-faint:#8A968E;
  --line:#E3DFD4;--line-soft:#ECE8DD;
  --accent:#0E7A58;--accent-ink:#0A5239;--accent-soft:#E2F0E9;--on-accent:#FFFFFF;
  --step-deep:#0A5239;--step-deep-ink:#FFFFFF;
  --coral:#C96A54;--amber:#9A6611;--amber-soft:#FAF0DA;--red:#A8362F;--red-soft:#F8E6E3;
  --glass:rgba(255,255,255,.66);--glass-brd:rgba(20,60,45,.14);--scrim:rgba(20,40,30,.22);
  --shadow:0 1px 2px rgba(20,32,26,.05),0 10px 28px -14px rgba(20,32,26,.16);
  --logo-mark:#0E7A58;--logo-mark2:#2FA37E;}
.rafeeq[dir="rtl"]{--glow-x:92%} .rafeeq[dir="ltr"]{--glow-x:8%}
.rafeeq[dir="rtl"]{font-family:var(--font-mixed)}
/* ---- Isolation from the host site -------------------------------------
   Rafeeq is mounted inside the portfolio, so it inherits that site's global
   element rules. The portfolio sets h1,h2 with color:var(--text-h), and its
   --text-h flips to near-white under prefers-color-scheme:dark — which made
   headings invisible on Rafeeq's LIGHT theme. Anything Rafeeq renders must
   take its colour from Rafeeq's own tokens, never the host's.
   Add to this block if another host rule ever leaks in. */
.rafeeq h1,.rafeeq h2,.rafeeq h3,.rafeeq h4,.rafeeq h5,.rafeeq h6{color:var(--ink);font-family:inherit;font-weight:600}
.rafeeq p,.rafeeq li,.rafeeq dd,.rafeeq dt,.rafeeq label,.rafeeq span,.rafeeq div,.rafeeq td,.rafeeq th{color:inherit}
.rafeeq{color:var(--ink)}
.rafeeq code{background:var(--surface-2);color:var(--ink);font-family:var(--font-mono)}
.rafeeq a{color:var(--accent)}

.rafeeq[dir="ltr"]{font-family:var(--font-latin)}
.rafeeq *{box-sizing:border-box;margin:0;padding:0}
.rafeeq h1,.rafeeq h2,.rafeeq h3{line-height:1.28;letter-spacing:0;font-weight:700}
.rafeeq[dir="ltr"] h1,.rafeeq[dir="ltr"] h2,.rafeeq[dir="ltr"] h3{font-family:var(--font-latin);letter-spacing:-.01em;line-height:1.14}
.rafeeq .mono{font-family:var(--font-mono)}
/* :where() keeps this at (0,1,0) so a single-class rule like .rq-avatar or
   .rq-iconbtn can still set its own background — otherwise this reset silently
   wins against every styled button in the app. */
.rafeeq :where(button){font-family:inherit;cursor:pointer;border:none;background:none;color:inherit;font-size:inherit}
.rafeeq input,.rafeeq select,.rafeeq textarea{font-family:inherit;color:var(--ink)}
.rafeeq svg{flex:none}
/* directional arrows flip in RTL (handoff §3) */
.rafeeq[dir="rtl"] .dirsvg{transform:scaleX(-1)}

/* buttons */
.rq-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 20px;
  border-radius:var(--r-sm);font-weight:600;font-size:15px;transition:.16s;line-height:1.3}
.rq-btn svg{width:17px;height:17px;stroke-width:2}
.rq-primary{background:var(--accent);color:var(--on-accent)}
.rq-primary:hover{filter:brightness(1.07)}
.rq-primary:disabled{opacity:.45;cursor:not-allowed}
.rq-ghost{background:var(--surface);border:1px solid var(--line)}
.rq-ghost:hover{border-color:var(--ink-faint)}
.rq-btn:focus-visible,.rafeeq button:focus-visible,.rafeeq input:focus-visible,.rafeeq select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}

/* topbar — coral hairline is the one warm note */
.rq-topbar{position:sticky;top:0;z-index:40;display:flex;align-items:center;gap:14px;
  padding:12px clamp(16px,4vw,36px);background:var(--surface);
  border-block-end:1px solid var(--line)}
.rq-burger{width:40px;height:40px;border-radius:11px;border:1px solid var(--line);background:var(--surface);
  display:grid;place-items:center;color:var(--ink-soft)}
.rq-burger svg{width:19px;height:19px;stroke-width:2}
.rq-who{display:flex;align-items:center;gap:10px;min-width:0;margin-inline-start:auto}
.rq-who{position:relative}
.rq-usermenu{position:absolute;inset-inline-end:0;inset-inline-start:auto;inset-block-start:calc(100% + 8px);z-index:62;
  min-width:212px;max-width:calc(100vw - 24px);background:var(--surface);border:1px solid var(--line);border-radius:var(--r-sm);
  box-shadow:0 16px 38px rgba(0,0,0,.34);padding:6px}
.rq-usermenu .rq-ditem{white-space:nowrap}
.rq-usermenu .rq-ditem{width:100%}
.rq-usermenu-sep{height:1px;background:var(--line);margin:5px 8px}
.rq-profile{display:grid;gap:0;margin:0}
.rq-profile > div{display:flex;justify-content:space-between;gap:18px;flex-wrap:wrap;
  padding:14px 0;border-block-end:1px solid var(--line)}
.rq-profile > div:last-child{border-block-end:0}
.rq-profile dt{font-size:12.5px;color:var(--ink-faint)}
.rq-profile dd{margin:0;font-size:14px;color:var(--ink);font-weight:500;text-align:end}
.rq-avatar{width:38px;height:38px;border-radius:50%;background:var(--accent);color:var(--on-accent);border:0;cursor:pointer;
  display:grid;place-items:center;font-weight:700;font-size:15px}
.rq-who .nm{font-weight:600;font-size:14px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rq-who .nm small{display:block;font-weight:500;font-size:11.5px;color:var(--ink-faint)}
.rq-logo{display:flex;align-items:center;gap:10px}
.rq-mark-img{object-fit:contain;display:block}
.rq-logo .wm{font-weight:700;font-size:21px;line-height:1;text-align:start}
.rq-logo .wm small{display:block;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-faint);font-weight:500;margin-block-start:2px;font-family:var(--font-latin)}
/* On a phone the logo, full name and burger crowd each other and the name
   clips mid-word — drop the name block; the avatar still opens the same menu. */
@media(max-width:560px){.rq-who .nm{display:none}}

/* drawer */
.rq-scrim{position:fixed;inset:0;background:var(--scrim);z-index:60;animation:rqFade .22s ease both}
.rq-drawer{position:fixed;inset-block:0;inset-inline-end:0;width:min(320px,86vw);z-index:61;
  background:var(--surface);border-inline-end:1px solid var(--line);
  padding:22px 18px;display:flex;flex-direction:column;gap:4px;overflow-y:auto;
  animation:rqSlide .28s cubic-bezier(.2,.8,.2,1) both}
@keyframes rqSlide{from{transform:translateX(calc(var(--slide-dir) * -100%))}to{transform:none}}
/* The burger sits at the inline end of the topbar, so the panel slides in
   from that same edge - right in English, left in Arabic. */
.rafeeq[dir="ltr"] .rq-drawer{--slide-dir:-1}.rafeeq[dir="rtl"] .rq-drawer{--slide-dir:1}
@keyframes rqFade{from{opacity:0}to{opacity:1}}
.rq-drawer .dh{display:flex;align-items:center;gap:11px;padding-block-end:16px;border-block-end:1px solid var(--line-soft);margin-block-end:10px}
.rq-ditem{display:flex;align-items:center;gap:12px;width:100%;text-align:start;padding:11px 12px;border-radius:var(--r-sm);font-weight:500;color:var(--ink-soft);transition:.14s}
.rq-ditem:hover{background:var(--accent-soft);color:var(--ink)}
.rq-ditem svg{width:18px;height:18px;stroke-width:1.9}
.rq-ditem .end{margin-inline-start:auto;font-size:13px;color:var(--ink-faint)}
.rq-dlabel{font-size:12px;font-weight:600;letter-spacing:.01em;color:var(--ink-faint);padding:14px 12px 6px}
.rq-seg{display:flex;background:var(--surface);border:1px solid var(--line);border-radius:var(--r-pill);padding:3px;margin:4px 12px}
.rq-seg button{flex:1;padding:7px 10px;border-radius:var(--r-pill);font-size:13.5px;font-weight:600;color:var(--ink-soft)}
.rq-seg button.on{background:var(--accent);color:var(--on-accent)}
.rq-seg-4 button{padding:7px 4px;font-size:12.5px}

/* cards + layout */
.rq-content{padding:clamp(20px,4vw,40px);padding-block-end:clamp(64px,10vh,120px);
  max-width:880px;margin-inline:auto;width:100%;flex:1 0 auto}
.rq-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--shadow)}
/* Fill mode "backwards", not "both": the entrance looks identical, but the
   animation stops filling once it ends, so the element drops its transform
   instead of holding it. A held transform makes a containing block that traps
   position:fixed overlays (modals, the track popup) inside the card and pushes
   them off-screen on phones — this releases them to the viewport. */
.rq-rise{animation:rqRise .5s cubic-bezier(.2,.7,.2,1) backwards}
@keyframes rqRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.rafeeq *{animation-duration:.001s!important;transition-duration:.001s!important}}

/* home hero */
.rq-hero{position:relative;overflow:hidden;padding:clamp(24px,4vw,36px);border-radius:var(--r);
  background:linear-gradient(140deg,var(--surface-2),var(--surface));border:1px solid var(--line)}
.rq-hero .eyebrow{font-size:12px;font-weight:700;letter-spacing:.1em;color:var(--accent);text-transform:uppercase}
.rq-hero h1{font-size:clamp(24px,4vw,32px);margin-block:8px 10px}
.rq-hero p{color:var(--ink-soft);max-width:62ch}
.rq-hero .leafbg{position:absolute;inset-block-start:-30px;inset-inline-end:-30px;width:220px;height:220px;opacity:.09;pointer-events:none}
.rq-meta{display:flex;flex-wrap:wrap;gap:8px;margin-block-start:18px}
.rq-chip{display:inline-flex;align-items:center;gap:7px;padding:6px 13px;border-radius:var(--r-pill);
  background:var(--surface);border:1px solid var(--line);font-size:13px;font-weight:600;color:var(--ink-soft)}
.rq-chip svg{width:14px;height:14px;stroke-width:2;color:var(--accent)}

/* phase cards */
.rq-phases{display:grid;gap:14px;margin-block-start:22px}
.rq-phase{display:flex;gap:16px;align-items:center;padding:18px 20px;flex-wrap:wrap}
.rq-phase .pnum{width:52px;height:52px;border-radius:16px;display:grid;place-items:center;flex:none;
  font-weight:700;font-size:21px;background:var(--accent-soft);color:var(--accent);border:1px solid var(--line)}
.rq-phase.locked .pnum{background:var(--surface-2);color:var(--ink-faint)}
.rq-phase.approved .pnum{background:var(--accent);color:var(--on-accent)}
.rq-phase .pb{flex:1;min-width:180px}
.rq-phase h3{font-size:17.5px}
.rq-phase .pw{font-size:13px;color:var(--ink-faint);margin-block-start:2px}
.rq-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:var(--r-pill);font-size:12.5px;font-weight:700}
.rq-pill .led{width:7px;height:7px;border-radius:50%;background:currentColor}
.rq-pill.green{background:var(--accent-soft);color:var(--accent)}
.rq-pill.amber{background:var(--amber-soft);color:var(--amber)}
.rq-pill.gray{background:var(--surface-2);color:var(--ink-faint);border:1px solid var(--line)}
.rq-pill.red{background:rgba(229,96,96,.12);color:var(--red,#e56060)}
.rq-callout{font-size:12.5px;color:var(--ink-soft);background:var(--accent-soft);
  border:1px solid color-mix(in srgb,var(--accent) 32%,transparent);
  border-radius:var(--r-sm);padding:10px 12px;margin-block:0 12px}
.rq-warn{background:color-mix(in srgb,var(--amber) 16%,transparent);border-color:color-mix(in srgb,var(--amber) 40%,transparent);color:var(--ink)}
.rq-issuer-tag{font-size:10.5px;font-weight:700;letter-spacing:.06em;color:var(--accent);
  border:1px solid color-mix(in srgb,var(--accent) 40%,transparent);border-radius:var(--r-pill);
  padding:2px 8px;flex:none;margin-inline-start:8px;vertical-align:middle}
.rq-termhead{display:flex;align-items:center;gap:9px;margin:18px 0 9px}
.rq-termhead .lbl{font-size:12.5px;font-weight:700;color:var(--ink-soft);letter-spacing:.02em}
.rq-termhead .ln{flex:1;height:1px;background:var(--line)}
.rq-sec-h{font-size:16px;margin:26px 0 4px}
.rq-sec-s{font-size:12.5px;color:var(--ink-faint);margin:0 0 6px}
.rq-file-acts{display:flex;gap:8px;flex-wrap:wrap;flex:none}
@media(max-width:560px){.rq-file-acts{width:100%}.rq-file-acts .rq-btn{flex:1;justify-content:center}}
.rq-files-hd{display:flex;align-items:center;gap:10px;margin-block-end:10px}
.rq-files-tag{font-size:11px;font-weight:700;letter-spacing:.06em;color:var(--ink-faint);
  border:1px solid var(--line);border-radius:var(--r-pill);padding:2px 9px}
.rq-ref{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;margin-block-start:5px;font-size:12px}
.rq-ref span{color:var(--ink-faint)}
.rq-ref b{letter-spacing:.05em;color:var(--ink-soft);font-weight:600}
.rq-checks{display:grid;gap:7px;margin-block-start:10px}
.rq-checks .ck{display:flex;align-items:flex-start;gap:8px;font-size:12.5px;color:var(--amber)}
.rq-checks .ck.ok{color:var(--accent)}
.rq-checks .ck span{color:var(--ink-soft)}
.rq-reqno{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding-block-end:10px;margin-block-end:10px;
  border-block-end:1px solid var(--line)}
.rq-reqno .k{font-size:12px;color:var(--ink-faint)}
.rq-reqno b{font-size:15px;letter-spacing:.06em;color:var(--ink)}
.rq-mailcard{border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);padding:13px 14px;margin-block-start:12px}
.rq-mailcard .mh{display:flex;gap:10px;align-items:flex-start;margin-block-end:10px;color:var(--accent)}
.rq-mailcard .mh .t{font-weight:600;font-size:13.5px;color:var(--ink)}
.rq-mailcard .mh .d{font-size:12.5px;color:var(--ink-soft);font-weight:400}
.rq-mailcard .mb{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-sm);
  padding:11px 13px;font-size:12.5px;line-height:1.75;white-space:pre-wrap;overflow-x:auto;margin:0 0 10px;text-align:start}
.rq-mailcard .ma{display:flex;gap:8px;flex-wrap:wrap;margin-block-end:10px}
.rq-mailcard .mi{margin:0;padding-inline-start:18px;font-size:12.5px;color:var(--ink-soft);line-height:1.8}
.rq-item.pending{border-color:color-mix(in srgb,var(--amber) 45%,transparent);background:color-mix(in srgb,var(--amber) 8%,transparent)}
.rq-course.locked{opacity:.9;background:var(--surface)}
.rq-course.locked input{cursor:default}
.rq-course.done{display:flex;align-items:center;gap:11px;padding:12px 14px;color:var(--accent)}
.rq-course.done .ib2{flex:1;min-width:0}
.rq-course.done .t{font-size:13.5px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rq-course.done .d{font-size:12px;color:var(--ink-faint)}
.rq-course-done{display:flex;align-items:flex-end;padding-block-end:2px}
.rq-course-done .rq-btn{width:100%;justify-content:center}
/* finished-phase record view */
.rq-rvhead{display:flex;align-items:center;gap:14px;flex-wrap:wrap;
  background:var(--surface);border:1px solid var(--line);border-radius:var(--r);
  padding:16px 18px;margin-block-end:14px}
.rq-rvhead .ri{width:44px;height:44px;flex:none;display:grid;place-items:center;border-radius:50%;
  background:color-mix(in srgb,var(--amber) 18%,transparent);color:var(--amber)}
.rq-rvhead.ok .ri{background:var(--accent-soft);color:var(--accent)}
.rq-rvhead .tx{flex:1;min-width:180px}
.rq-rvhead h1{font-size:21px;margin:0 0 3px}
.rq-rvhead p{margin:0;font-size:13px;color:var(--ink-soft)}
.rq-ro-note{font-size:12.5px;color:var(--ink-faint);margin:0 0 12px}
.rq-ro{border:0;margin:0;padding:0;min-width:0}
.rq-ro input,.rq-ro select,.rq-ro textarea{opacity:.82}
.rq-ro .rq-btn,.rq-ro .rq-iconbtn,.rq-ro .rq-date-x,.rq-ro .rq-date-cal,.rq-ro label.rq-btn{display:none}
.rq-ro .rq-wnav,.rq-ro .rq-course-act,.rq-ro .rq-course-done{display:none}
.rq-ro .rq-agree{cursor:default}
/* course rows */
.rq-course{border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);padding:12px 14px 4px}
.rq-course + .rq-course{margin-block-start:10px}
.rq-course-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-block-end:8px}
.rq-course-hd .n{font-size:12.5px;font-weight:700;color:var(--ink-faint);letter-spacing:.02em}
.rq-iconbtn{width:30px;height:30px;flex:none;display:grid;place-items:center;border-radius:8px;
  border:1px solid var(--line);background:var(--surface);color:var(--ink-faint);cursor:pointer}
.rq-iconbtn:hover{border-color:var(--accent);color:var(--accent)}
.rq-iconbtn.danger:hover{border-color:#e0574f;color:#e0574f;background:color-mix(in srgb,#e0574f 10%,transparent)}
.rq-course-act{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-block-start:12px}
.rq-course-act .rq-btn.danger{color:#e0574f;border-color:color-mix(in srgb,#e0574f 40%,transparent)}
.rq-course-act .rq-btn.danger:hover:not(:disabled){background:color-mix(in srgb,#e0574f 12%,transparent);border-color:#e0574f}
.rq-course-act .rq-btn:disabled{opacity:.45;cursor:not-allowed}
.rq-course-sum{margin-inline-start:auto;font-size:12.5px;color:var(--ink-faint)}
.rq-empty{font-size:13px;color:var(--ink-faint);border:1px dashed var(--line);border-radius:var(--r-sm);
  padding:14px;text-align:center;margin:0}
@media(max-width:560px){.rq-course-act{gap:8px}.rq-course-act .rq-btn{flex:1 1 auto;justify-content:center}
  .rq-course-sum{flex:1 0 100%;margin-inline-start:0;text-align:center}}
/* ---- the mark drawing itself: the app's loading state ---- */
.rq-draw{display:block;height:auto;overflow:visible}
.rq-draw__nib{stroke-dasharray:1;stroke-dashoffset:1;
  animation:rq-draw 1.9s cubic-bezier(.62,.02,.28,1) .25s forwards}
@keyframes rq-draw{to{stroke-dashoffset:0}}
.rq-draw__flood{opacity:0;animation:rq-flood .45s linear 1.75s forwards}
@keyframes rq-flood{to{opacity:1}}
/* looping variant, for waits of unknown length */
.rq-draw.loop .rq-draw__nib{animation:rq-draw 1.9s cubic-bezier(.62,.02,.28,1) .1s infinite}
.rq-draw.loop .rq-draw__flood{animation:rq-flood .4s linear 1.6s infinite alternate}
.rq-loading{display:grid;place-items:center;gap:14px;padding:clamp(36px,9vh,90px) 20px;text-align:center}
.rq-loading p{margin:0;font-size:13.5px;color:var(--ink-soft)}
@media(prefers-reduced-motion:reduce){
  .rq-draw__nib{animation:none;stroke-dashoffset:0}
  .rq-draw__flood{animation:none;opacity:1}
}
.rq-busy{position:fixed;inset:0;z-index:80;display:grid;place-items:center;
  background:color-mix(in srgb,var(--bg) 78%,transparent);backdrop-filter:blur(3px);
  animation:rq-fadein .18s ease}
@keyframes rq-fadein{from{opacity:0}to{opacity:1}}
.rq-verify{display:grid;place-items:center;gap:10px;text-align:center;padding:clamp(28px,7vh,64px) 8px}
.rq-verify h2{font-size:19px;margin:6px 0 0}
.rq-verify p{margin:0;font-size:13.5px;color:var(--ink-soft);max-width:34ch}
/* calendar field */
.rq-date{position:relative}
.rq-date-box{display:flex;align-items:center;gap:2px;border:1px solid var(--line);border-radius:var(--r-sm);
  background:var(--surface-2);padding-inline-end:4px}
.rq-date-box:focus-within{outline:2px solid var(--accent);outline-offset:1px;border-color:var(--accent)}
.rq-date-box.err{border-color:#e0574f}
.rq-date-box.off{opacity:.55}
.rq-date-in{flex:1;min-width:0;border:0;background:0;color:var(--ink);font-size:14px;font-family:inherit;
  padding:10px 12px;font-variant-numeric:tabular-nums;letter-spacing:.04em}
.rq-date-in:focus{outline:none}
.rq-date-in::placeholder{color:var(--ink-faint);letter-spacing:.02em}
.rq-date-x,.rq-date-cal{width:28px;height:28px;flex:none;display:grid;place-items:center;border:0;border-radius:7px;
  background:0;color:var(--ink-faint);cursor:pointer}
.rq-date-x:hover{color:#e0574f;background:color-mix(in srgb,#e0574f 12%,transparent)}
.rq-date-cal:hover{color:var(--accent);background:var(--accent-soft)}
.rq-date-cal:disabled{cursor:not-allowed}
.rq-date-err{display:block;font-size:11.5px;color:#e0574f;margin-block-start:5px}
.rq-cal{position:absolute;inset-inline-start:0;inset-block-start:calc(100% + 6px);z-index:50;width:296px;
  background:var(--surface);border:1px solid var(--line);border-radius:var(--r-sm);
  box-shadow:0 16px 38px rgba(0,0,0,.36);padding:10px}
.rq-cal-hd{display:flex;align-items:center;gap:4px;margin-block-end:8px}
.rq-cal-hd .nav{width:26px;height:28px;flex:none;display:grid;place-items:center;border-radius:7px;
  border:1px solid var(--line);background:var(--surface-2);color:var(--ink);cursor:pointer}
.rq-cal-hd .nav:hover{border-color:var(--accent);color:var(--accent)}
.rafeeq[dir="rtl"] .rq-cal-hd .nav svg{transform:scaleX(-1)}
.rq-cal-hd .mo{flex:1;display:flex;gap:5px;min-width:0}
.rq-cal-hd .mo select{flex:1;min-width:0;padding:6px 6px;font-size:12.5px;border:1px solid var(--line);
  border-radius:7px;background:var(--surface-2);color:var(--ink);font-family:inherit}
.rq-cal-wd{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin-block-end:3px}
.rq-cal-wd span{text-align:center;font-size:11px;font-weight:700;color:var(--ink-faint);padding-block:4px}
.rq-cal-gd{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}
.rq-cal-gd .day{aspect-ratio:1;display:grid;place-items:center;border:0;border-radius:8px;background:transparent;
  color:var(--ink);font-size:13px;font-family:inherit;cursor:pointer;font-variant-numeric:tabular-nums}
.rq-cal-gd .day:hover:not(:disabled){background:var(--surface-2)}
.rq-cal-gd .day.today{box-shadow:inset 0 0 0 1px var(--line)}
.rq-cal-gd .day.cur{box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--accent) 55%,transparent)}
.rq-cal-gd .day.on{background:var(--accent);color:var(--on-accent);font-weight:700}
.rq-cal-gd .day.off{opacity:.28;cursor:not-allowed}
.rq-cal-ft{display:flex;gap:14px;align-items:center;margin-block-start:8px;padding-block-start:8px;border-block-start:1px solid var(--line)}
.rq-cal-ft .lnk{background:0;border:0;color:var(--accent);font-size:12.5px;font-family:inherit;cursor:pointer;padding:0}
.rq-cal-ft .lnk.end{margin-inline-start:auto;color:var(--ink-faint)}
.rq-cal-ft .lnk:disabled{color:var(--ink-faint);cursor:not-allowed}
.rq-cal.up{inset-block-start:auto;inset-block-end:calc(100% + 6px)}
@media(max-width:560px){.rq-cal{width:min(300px,86vw)}}
.rq-combo{position:relative}
.rq-combo>input{width:100%;padding-inline-end:34px}
.rq-combo-caret{position:absolute;inset-inline-end:11px;inset-block-start:50%;transform:translateY(-50%);display:grid;place-items:center;width:26px;height:26px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--ink-faint);cursor:pointer;transition:transform .16s ease,color .16s ease}
.rq-combo-caret:hover{color:var(--accent)}
.rq-combo-caret.open{transform:translateY(-50%) rotate(180deg);color:var(--accent)}
.rq-combo-caret:disabled{cursor:not-allowed;opacity:.5}
.rq-combo-list{position:absolute;inset-inline:0;inset-block-start:calc(100% + 4px);z-index:40;max-height:270px;overflow:auto;
  background:var(--surface);border:1px solid var(--line);border-radius:var(--r-sm);box-shadow:0 12px 30px rgba(0,0,0,.32);
  overscroll-behavior:contain}
.rq-combo-grp{padding:7px 12px 5px;font-size:11.5px;font-weight:700;letter-spacing:.04em;
  color:var(--ink-faint);background:var(--surface-2);position:sticky;inset-block-start:0}
.rq-combo-opt{padding:9px 12px;font-size:13.5px;cursor:pointer;display:flex;align-items:baseline;gap:8px;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rq-combo-opt.hi,.rq-combo-opt:hover{background:var(--surface-2)}
.rq-combo-opt .tag{font-size:12.5px;font-weight:700;color:var(--accent);flex:none;min-width:34px}
.rq-combo-opt .lbl{flex:none}
.rq-combo-opt .sub{color:var(--ink-faint);overflow:hidden;text-overflow:ellipsis}
.rq-combo-opt.none{color:var(--ink-faint);cursor:default}
.rq-progress{height:5px;border-radius:3px;background:var(--surface-2);overflow:hidden;margin-block-start:9px}
.rq-progress i{display:block;height:100%;background:var(--accent);border-radius:3px;transition:width .7s cubic-bezier(.2,.8,.2,1)}

/* chevron step bar — NO transforms. flex handles order, clip-path handles the point.
   (transform + clip-path together render inconsistently in Safari, and scaleX
   silently controls order too, which couples the two concerns.) */
/* Step tabs — a quiet underline row on one rule, not filled arrow chevrons. */
.rq-chevs{display:flex;gap:2px;align-items:stretch;margin-block:4px 24px;border-block-end:1px solid var(--line);overflow-x:auto;scrollbar-width:none}
.rq-chevs::-webkit-scrollbar{display:none}
.rq-chev{flex:0 1 auto;min-width:0;padding:10px 16px;background:transparent;border:0;border-block-end:2px solid transparent;margin-block-end:-1px;
  color:var(--ink-faint);font-weight:600;font-size:13.5px;display:flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;transition:color .16s ease,border-color .16s ease}
.rq-chev>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:inline-flex;align-items:center;gap:8px;min-width:0}
.rq-chev.active{color:var(--ink);border-block-end-color:var(--accent)}
.rq-chev.done{color:var(--ink-soft);cursor:pointer}
.rq-chev.done:hover{color:var(--ink)}
.rq-chev.todo{cursor:not-allowed;opacity:.55}
.rq-chev .n{font-size:12.5px;font-weight:700;color:var(--ink-faint)}
.rq-chev.active .n{color:var(--accent)}
.rq-chev.done .n{color:var(--ink-soft)}
@media(max-width:640px){.rq-chev>span .lbl{display:none}.rq-chevs{gap:2px;margin-block:2px 18px}
  .rq-chev{padding:10px 12px}}

/* wizard panel + fields */
.rq-panel{padding:clamp(20px,3.5vw,30px);box-shadow:none}
.rq-panel h2{font-size:21px}
.rq-panel .sub{color:var(--ink-soft);font-size:14px;margin-block:5px 22px}
.rq-field{margin-block-end:16px}
.rq-field label{display:block;font-size:13.5px;font-weight:600;margin-block-end:7px;color:var(--ink-soft)}
.rq-field label .req{color:var(--red)}
.rq-ib{display:flex;align-items:center;gap:10px;background:var(--surface-2);border:1px solid var(--line);border-radius:var(--r-sm);padding-inline:13px;transition:.15s}
.rq-ib:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.rq-ib input,.rq-ib select{border:none;outline:none;background:none;padding-block:11px;width:100%;font-size:15px}
.rq-ib select option{color:#132A20;background:#fff}
.rq-field.err .rq-ib{border-color:var(--red);box-shadow:0 0 0 3px var(--red-soft)}
.rq-field .hint{display:none;font-size:12px;color:var(--red);margin-block-start:5px}
.rq-field.err .hint{display:block}
.rq-row2{display:grid;grid-template-columns:1fr 1fr;gap:13px}
@media(max-width:560px){.rq-row2{grid-template-columns:1fr}}
.rq-rec{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--line-soft);border:1px solid var(--line);border-radius:var(--r-sm);overflow:hidden;margin-block-end:18px}
@media(max-width:560px){.rq-rec{grid-template-columns:1fr}}
.rq-rec>div{background:var(--surface);padding:13px 16px}
.rq-rec .k{font-size:12px;font-weight:500;letter-spacing:0;color:var(--ink-faint);margin-block-end:3px}
.rq-rec .v{font-weight:600;font-size:14.5px}
.rq-agree{display:flex;align-items:flex-start;gap:11px;font-size:14.5px;font-weight:500;cursor:pointer;padding:13px 15px;border:1px solid transparent;border-radius:var(--r-sm);background:var(--surface-2)}
.rq-agree input{accent-color:var(--accent);width:18px;height:18px;margin-block-start:3px}
.rq-agree.on{border-color:var(--accent);background:var(--accent-soft)}
.rq-terms{max-height:230px;overflow-y:auto;border:1px solid var(--line);border-radius:var(--r-sm);padding:16px 18px;font-size:14px;color:var(--ink-soft);background:var(--surface-2);margin-block-end:14px}
.rq-terms h4{font-size:14px;color:var(--ink);margin-block:12px 4px}
.rq-terms h4:first-child{margin-block-start:0}
.rq-wnav{display:flex;gap:10px;justify-content:space-between;align-items:center;margin-block-start:24px;flex-wrap:wrap}
.rq-wnav .grow{flex:1}
.rq-list{display:flex;flex-direction:column;gap:10px;margin-block-end:14px}
.rq-item{display:flex;align-items:center;gap:12px;padding:12px 15px;background:var(--surface-2);border:1px solid var(--line);border-radius:var(--r-sm);flex-wrap:wrap}
.rq-item .ib2{flex:1;min-width:140px}
.rq-item .t{font-weight:600;font-size:14.5px}
.rq-item .d{font-size:12.5px;color:var(--ink-faint)}
.rq-x{color:var(--red);font-size:13px;font-weight:600;padding:6px 10px;border-radius:8px}
.rq-x:hover{background:var(--red-soft)}
.rq-empty{padding:20px;text-align:center;color:var(--ink-faint);font-size:14px;border:1.5px dashed var(--line);border-radius:var(--r-sm);margin-block-end:14px}

/* ---- update-profile service (Safeer-style) ---- */
/* success banner */
.rq-done{display:flex;align-items:center;gap:13px;flex-wrap:wrap;padding:14px 16px;margin-block:4px 18px;
  border:1px solid color-mix(in srgb,var(--accent) 34%,transparent);background:var(--accent-soft);border-radius:var(--r-sm)}
.rq-done .ic{width:36px;height:36px;border-radius:50%;background:var(--accent);color:var(--on-accent);display:grid;place-items:center;flex:none}
.rq-done .ic svg{stroke-width:2.4}
.rq-done .tx{flex:1;min-width:180px}
.rq-done .tt{font-weight:700;font-size:15px}
.rq-done .bd{font-size:13px;color:var(--ink-soft);margin-block-start:1px}
.rq-done .rf{font-size:12.5px;color:var(--ink-soft);background:var(--surface);border:1px solid var(--line);border-radius:var(--r-pill);padding:5px 12px}
.rq-done .rf b{color:var(--ink);font-weight:700}
.rq-step::after{inset-inline-start:50%;inset-inline-end:0}
/* 72h note */
.rq-note{display:flex;align-items:center;gap:10px;font-size:12.8px;color:var(--ink-soft);
  background:var(--amber-soft);border:1px solid color-mix(in srgb,var(--amber) 34%,transparent);
  border-radius:var(--r-sm);padding:10px 13px;margin-block-end:4px}
.rq-note svg{color:var(--amber);flex:none}
/* request-type cards */
.rq-rt{display:grid;grid-template-columns:repeat(4,1fr);gap:11px;margin-block-end:4px}
@media(max-width:720px){.rq-rt{grid-template-columns:1fr 1fr}}
.rq-rt-card{position:relative;text-align:start;padding:14px;border:1px solid var(--line);border-radius:var(--r-sm);
  background:var(--surface);cursor:pointer;transition:.16s;display:flex;flex-direction:column;gap:7px;min-height:104px}
.rq-rt-card:hover{border-color:color-mix(in srgb,var(--accent) 45%,var(--line))}
.rq-rt-card.on{border-color:var(--accent);background:var(--accent-soft);box-shadow:0 0 0 3px var(--accent-soft)}
.rq-rt-card .ic{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;
  background:var(--surface-2);color:var(--accent);border:1px solid var(--line)}
.rq-rt-card.on .ic{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.rq-rt-card .nm{font-weight:700;font-size:14px}
.rq-rt-card .ds{font-size:11.5px;color:var(--ink-faint);line-height:1.45}
.rq-rt-card.soon{cursor:default;opacity:.72}
.rq-rt-card.soon:hover{border-color:var(--line)}
.rq-rt-card .tag{align-self:flex-start;font-size:10.5px;font-weight:700;letter-spacing:.04em;color:var(--ink-faint);
  background:var(--surface-2);border:1px solid var(--line);border-radius:var(--r-pill);padding:2px 9px}
/* subheading inside editable card */
.rq-subhd{font-size:12.5px;font-weight:700;letter-spacing:.02em;color:var(--ink-soft);
  margin:6px 0 12px;padding-block-start:14px;border-block-start:1px solid var(--line-soft)}
/* collapsible verified sections */
.rq-accs{display:flex;flex-direction:column;gap:10px}
.rq-acc{border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface);overflow:hidden}
.rq-acc-h{width:100%;display:flex;align-items:center;gap:10px;padding:13px 15px;background:none;text-align:start;cursor:pointer}
.rq-acc-h .tt{font-weight:700;font-size:14.5px;flex:1}
.rq-vbadge{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:var(--accent);
  background:var(--accent-soft);border-radius:var(--r-pill);padding:3px 9px}
.rq-vbadge svg{stroke-width:2.6}
.rq-acc-h .cv{color:var(--ink-faint);display:grid;place-items:center;transition:transform .2s}
.rq-acc-h .cv.up{transform:rotate(180deg)}
.rq-acc-b{padding:0 15px 15px}
/* sticky action bar */
.rq-actbar{position:sticky;inset-block-end:0;display:flex;align-items:center;gap:10px;flex-wrap:wrap;
  margin-block-start:22px;padding:13px 0;background:linear-gradient(to top,var(--bg) 70%,transparent)}
.rq-actbar .sp{flex:1}
@media(max-width:560px){.rq-actbar{gap:8px}.rq-actbar .sp{flex-basis:100%;height:0}}

/* review / approval */
.rq-review{padding:clamp(24px,4vw,36px);text-align:center}
.rq-review .ri{width:62px;height:62px;border-radius:50%;background:var(--amber-soft);color:var(--amber);display:grid;place-items:center;margin:0 auto 16px}
.rq-review .ri svg{width:29px;height:29px;stroke-width:2}
.rq-review.ok .ri{background:var(--accent-soft);color:var(--accent)}
.rq-review h2{font-size:22px}
.rq-review p{color:var(--ink-soft);margin-block:8px 20px;max-width:52ch;margin-inline:auto}
.rq-sim{font-size:12.5px;color:var(--ink-faint);margin-block-start:12px}

/* toast + modal + confetti */
.rq-toast{position:fixed;inset-block-end:26px;left:50%;transform:translateX(-50%) translateY(90px);
  display:inline-flex;align-items:center;gap:11px;
  background:var(--surface-2);color:var(--ink);border:1px solid var(--line);padding:12px 20px;border-radius:12px;font-weight:600;font-size:14.5px;
  z-index:100;opacity:0;transition:.35s cubic-bezier(.2,.8,.2,1);box-shadow:var(--shadow);max-width:90vw;text-align:start}
.rq-toast-dot{width:7px;height:7px;border-radius:50%;background:var(--accent);flex:none}
.rq-toast.show{transform:translateX(-50%) translateY(0);opacity:1}
.rq-modal-scrim{position:fixed;inset:0;background:var(--scrim);z-index:70;display:grid;place-items:center;padding:18px;animation:rqFade .2s ease both}
.rq-modal{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--shadow);max-width:560px;width:100%;max-height:86vh;overflow-y:auto;padding:26px}
.rq-letter{background:#fff;color:#1a1a1a;border:1px solid #ddd;border-radius:8px;padding:26px;font-family:var(--font-latin);font-size:13.5px;line-height:1.7;direction:ltr;text-align:left;margin-block:16px}
.rq-letter h3{font-family:var(--font-latin);font-size:16px;margin-block-end:10px;color:#0A4A37}
.rq-confetti{position:fixed;inset:0;pointer-events:none;z-index:95;overflow:hidden}
.rq-confetti i{position:absolute;inset-block-start:-12px;border-radius:2px;animation:rqDrop var(--dur) cubic-bezier(.3,.6,.5,1) forwards}
@keyframes rqDrop{to{transform:translateY(105vh) rotate(var(--rot));opacity:.6}}

/* login */
.rq-auth{min-height:100vh;display:grid;place-items:center;padding:24px;position:relative}
.rq-auth-card{width:min(430px,100%);padding:clamp(24px,4vw,34px)}
.rq-auth .langsw{position:absolute;inset-block-start:18px;inset-inline-end:clamp(16px,4vw,36px);display:flex;gap:8px;z-index:3}
.rq-auth-brand{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;margin-block-end:22px}
.rq-auth-brand h1{font-size:30px;line-height:1.2}
.rq-auth-brand .tg{color:var(--ink-soft);font-size:14px}
.rq-nafath{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;padding:12px;border:1px solid var(--line);border-radius:var(--r-sm);font-weight:600;background:var(--surface-2);transition:.15s}
.rq-reg .rq-nafath{margin-block-start:18px;position:relative;z-index:1;padding:14px}
.rq-reg .rq-nafath[disabled]{opacity:.6;cursor:progress}
.rq-reg .rq-stub-note{margin-block-start:12px;margin-block-end:4px}
.rq-reg .rq-f{margin-block-end:16px}
.rq-reg .rq-f>input,.rq-reg .rq-captcha{margin-block-start:2px}
.rq-captcha .cap-box .refresh{align-self:stretch;display:grid;place-items:center}
.rq-nafath:hover{border-color:var(--accent);background:var(--accent-soft)}
.rq-nafath .nf{width:24px;height:24px;border-radius:7px;background:#19833f;color:#fff;display:grid;place-items:center;font-size:10.5px;font-weight:700}
.rq-door-h{font-size:19px;line-height:1.3;margin:0 0 6px}
.rq-door-sub{color:var(--ink-soft);font-size:14px;line-height:1.6;margin:0 0 18px}
.rq-door-note{font-size:12.5px;color:var(--ink-soft);text-align:center;margin:10px 0 0}
.rq-auth-card .rq-f .rq-combo{width:100%}
.rq-auth-card .rq-f .rq-fe{color:#e0574f}
.rq-auth-card .rq-f input.err{border-color:#e0574f;outline:none}
.rq-divider{display:flex;align-items:center;gap:14px;margin-block:18px;color:var(--ink-faint);font-size:12.5px}
.rq-divider::before,.rq-divider::after{content:"";flex:1;height:1px;background:var(--line)}
.rq-disc{font-size:11.5px;color:var(--ink-faint);text-align:center;margin-block-start:18px;max-width:46ch;margin-inline:auto;line-height:1.6}
.rq-reg{width:min(520px,94vw);max-width:100%;text-align:start;overflow:hidden}
.rq-reg-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px;margin:14px 0;min-width:0}
.rq-reg-grid label,.rq-f{display:flex;flex-direction:column;gap:6px;font-size:12.5px;color:var(--ink-soft);font-weight:600;min-width:0;margin-block-end:12px}
.rq-reg-grid label{margin-block-end:0}
.rq-reg-grid label.wide{grid-column:1 / -1}
.rq-reg-grid input,.rq-f input{width:100%;min-width:0;box-sizing:border-box;padding:11px 13px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);color:var(--ink);font-size:14px;font-family:inherit}
.rq-reg-grid input:focus,.rq-f input:focus{outline:2px solid var(--accent);outline-offset:1px}
.rq-reg-grid input:focus{outline:2px solid var(--accent);outline-offset:1px}
.rq-reg-grid input:disabled{opacity:.5;cursor:not-allowed}
.rq-stub{border:1px dashed var(--line);border-radius:14px;padding:14px;margin:12px 0;background:var(--surface)}
.rq-stub-badge{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--amber);background:var(--amber-soft);border-radius:999px;padding:3px 10px;margin-block-end:10px}
.rq-stub-note{font-size:12px;color:var(--ink-faint);margin-block-start:8px;line-height:1.55}
.rq-reg-actions{display:flex;gap:12px;justify-content:flex-end;margin-block-start:8px}
.rq-auth-err{color:#e0574f;font-size:13px;margin:8px 0;font-weight:600}
@media(max-width:520px){.rq-reg-grid{grid-template-columns:1fr}}
.rq-combo>input{padding:10px 12px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);color:var(--ink);font-size:14px;font-family:inherit}
.rq-combo>input:focus{outline:2px solid var(--accent);outline-offset:1px}
.rq-combo>input.err{border-color:#e0574f}
/* A picker inside a field box (.rq-ib) fills it and lets the box be the only
   frame: no second border, no half-width control. */
.rq-ib:has(>.rq-combo){padding-inline:0}
.rq-ib>.rq-combo{flex:1;min-width:0;align-self:stretch}
.rq-ib>.rq-combo>input,.rq-ib>.rq-combo>input:focus,.rq-ib>.rq-combo>input.err{border:0;background:none;outline:none;box-shadow:none;border-radius:inherit;padding-block:11px;padding-inline:13px 42px}
/* Same for the date picker: the field box is its frame. */
.rq-ib:has(>.rq-date){padding-inline:0}
.rq-ib>.rq-date{flex:1;min-width:0;align-self:stretch}
.rq-ib>.rq-date>.rq-date-box,.rq-ib>.rq-date>.rq-date-box:focus-within{border:0;background:none;outline:none;box-shadow:none;border-radius:inherit;padding-inline:13px 8px;min-height:100%}
.rq-ib>.rq-date .rq-date-in{padding-block:11px;font-size:15px}
/* An invalid value inside still turns the one frame red. */
.rq-ib:has(>.rq-combo>input.err),.rq-ib:has(>.rq-date>.rq-date-box.err){border-color:var(--red);box-shadow:0 0 0 3px var(--red-soft)}
.rq-pick{position:relative}
.rq-pick input{width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);color:var(--ink);font-size:14px;font-family:inherit}
.rq-pick input:focus{outline:2px solid var(--accent);outline-offset:1px}
.rq-pick-list{position:absolute;inset-inline:0;top:calc(100% + 4px);z-index:30;background:var(--surface);border:1px solid var(--line);border-radius:var(--r-sm);box-shadow:var(--shadow);max-height:230px;overflow-y:auto}
.rq-pick-opt{padding:9px 12px;font-size:13.5px;cursor:pointer;border-bottom:1px solid var(--line);text-align:start}
.rq-pick-opt:last-child{border-bottom:none}
.rq-pick-opt:hover{background:var(--accent-soft);color:var(--accent)}
.rq-pick-opt.none{color:var(--ink-faint);cursor:default}
.rq-pick-opt .ar-alt{color:var(--ink-faint)}
.rq-readonly input{opacity:.75;cursor:default;background:var(--surface)}
.rq-nf-sheet{width:min(430px,94vw);padding:24px;text-align:start}
.rq-nf-head{display:flex;align-items:center;gap:10px;margin-block-end:6px}
.rq-nf-head .nf{width:26px;height:26px;border-radius:7px;background:#19833f;color:#fff;display:grid;place-items:center;font-size:10px;font-weight:700;flex:none}
.rq-nf-head h2{font-size:19px}
.rq-nf-sub{color:var(--ink-soft);font-size:13.5px;margin-block-end:16px}
.rq-nf-f{display:flex;flex-direction:column;gap:5px;font-size:12.5px;color:var(--ink-soft);font-weight:600;margin-block-end:12px}
.rq-nf-f>input{padding:10px 12px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);color:var(--ink);font-size:14px;font-family:inherit}
.rq-nf-f>input:focus{outline:2px solid var(--accent);outline-offset:1px}
.rq-nf-f>input.err{border-color:#e0574f;outline:none}
.rq-nf-act{display:flex;gap:10px;justify-content:flex-end;margin-block-start:6px}
.rq-reg-h{font-size:20px;margin-block-end:4px}
.rq-reg-sub{color:var(--ink-soft);font-size:13.5px;margin-block-end:16px}
.rq-steps{display:flex;align-items:center;margin-block-end:22px}
.rq-step{display:flex;align-items:center;gap:9px;flex:1}
.rq-step:last-child{flex:none}
.rq-step .dot{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;background:var(--surface-2);color:var(--ink-faint);border:1px solid var(--line);flex:none}
.rq-step.active .dot{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.rq-step.done .dot{background:var(--accent-soft);color:var(--accent);border-color:var(--accent)}
.rq-step .sl{font-size:12.5px;color:var(--ink-faint);white-space:nowrap}
.rq-step.active .sl{color:var(--ink);font-weight:600}
.rq-step .line{flex:1;height:1px;background:var(--line);margin-inline:10px;min-width:14px}
.rq-idtypes{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.rq-idt{padding:15px 10px;border:1.5px solid var(--line);border-radius:var(--r-sm);background:var(--surface);text-align:center;transition:.16s;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px}
.rq-idt:hover{border-color:var(--accent-soft)}
.rq-idt.sel{border-color:var(--accent);background:var(--accent-soft)}
.rq-idt .ti{width:36px;height:36px;border-radius:10px;background:var(--surface-2);display:grid;place-items:center;color:var(--accent);margin-block-end:5px}
.rq-idt.sel .ti{background:var(--surface)}
.rq-idt .tn{font-weight:600;font-size:13px;color:var(--ink)}
.rq-idt .ta{font-size:11.5px;color:var(--ink-faint)}
.rq-captcha{display:flex;gap:10px}
.rq-captcha .cap-box{display:flex;align-items:center;background:var(--surface-2);border:1px solid var(--line);border-radius:var(--r-sm);overflow:hidden;flex:none}
.rq-captcha .refresh{padding:0 11px;color:var(--ink-faint);display:grid;place-items:center;height:100%;
  border-inline-end:1px solid var(--line);background:var(--surface);transition:color .16s ease,background .16s ease}
.rq-captcha .refresh:hover{color:var(--accent);background:var(--surface-2)}
.rq-captcha .cap-code{padding:8px 16px;font-family:var(--font-mono);font-weight:500;font-size:20px;letter-spacing:5px;color:var(--accent);font-style:italic;transform:skewX(-6deg);user-select:none}
.rq-captcha input{flex:1;min-width:0;padding:10px 12px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);color:var(--ink);font-size:14px;font-family:inherit}
.rq-reg input.err,.rq-captcha input.err{border-color:#e0574f;outline:none}
.rq-fe{color:#e0574f;font-size:11.5px;font-weight:600;margin-block-start:4px}
.rq-award-box{border:1px solid var(--accent);background:var(--accent-soft);border-radius:14px;padding:14px 16px;margin-block-end:16px}
.rq-award-badge{display:inline-block;font-size:10.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--accent);margin-block-end:10px}
.rq-award-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px;min-width:0}
.rq-award-grid>div{min-width:0}
.rq-award-grid .wide{grid-column:1 / -1}
.rq-award-grid span{display:block;font-size:11px;color:var(--ink-faint);margin-block-end:2px}
.rq-rank{display:inline-block;margin-inline-start:8px;font-style:normal;font-size:10.5px;font-weight:700;color:var(--accent);background:var(--surface);border:1px solid var(--accent);border-radius:999px;padding:1px 7px;vertical-align:middle}
.rq-award-grid b{font-size:13px;font-weight:600;color:var(--ink);line-height:1.35;overflow-wrap:anywhere}
/* The card is 430px wide and centred; the absolute switcher needs ~180px of
   clearance beside it. Below ~860px that clearance is gone, so put the switcher
   into normal flow above the card instead of letting them overlap. */
@media(max-width:860px){
  .rq-auth{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;
           gap:12px;padding:20px 20px 40px}
  .rq-auth .langsw{position:static;align-self:flex-end;margin:0}
}
@media(max-width:600px){
  /* language/theme switcher: out of the card's way, into normal flow */
  .rq-auth{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;
           gap:12px;padding:14px 14px 32px;min-height:100dvh}
  .rq-auth .langsw{position:static;align-self:flex-end;margin:0}
  .rq-auth-card{width:100%;padding:20px 16px}

  .rq-auth-brand{margin-block-end:16px}
  .rq-auth-brand h1{font-size:24px}

  /* stop iOS auto-zooming on focus — needs >=16px */
  .rq-auth input,.rq-reg input,.rq-captcha input,.rq-nf-f>input,.rq-combo>input{font-size:16px}
  .rq-combo-list{max-height:240px}

  /* 3-up ID type cards are far too cramped at this width */
  .rq-idtypes{grid-template-columns:1fr}
  .rq-idt{flex-direction:row;justify-content:flex-start;gap:12px;padding:12px 14px;text-align:start}
  .rq-idt .ti{margin-block-end:0}

  .rq-captcha{flex-wrap:wrap}
  .rq-captcha .cap-code{font-size:18px;letter-spacing:3px;padding:8px 12px}

  .rq-reg-actions{flex-direction:column-reverse;gap:8px}
  .rq-reg-actions .rq-btn{width:100%}

  .rq-award-box{padding:12px 13px}
  .rq-award-grid b{font-size:12.5px}
  .rq-rank{margin-inline-start:6px}
}

/* ============ home hero (hello + chips + subtitle) ============ */
/* The home screen uses a wider canvas than the rest of the app (matches the
   mockup's side-by-side hero and spread-out step tiles). */
.rq-content:has(.rq-home-root){max-width:1500px}
/* Greeting, logos and chips cluster at the reading start (right in Arabic,
   left in English); subtitle stays centered. */
/* Full-bleed city banner: the skyline spans edge to edge; the gradient covers
   only the text side (start), leaving the rest of the image clear. */
.rq-herobleed{position:relative;margin-inline:calc(-50vw + 50%);width:100vw;overflow:hidden;isolation:isolate;--heroGrad:11,32,23}
/* On the home screen the banner runs up to meet the sticky header — cancel the content's top padding. */
.rq-home-root>.rq-herobleed:first-child{margin-block-start:calc(-1 * clamp(20px,4vw,40px))}
.rafeeq[data-theme="light"] .rq-herobleed{--heroGrad:243,241,234}
.rafeeq[data-theme="black"] .rq-herobleed{--heroGrad:0,0,0}
.rq-xfer{margin-block-start:18px;max-width:620px;padding:14px;border:1px solid var(--line);border-radius:16px;background:rgba(var(--heroGrad),.82);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.rq-xfer-h{display:flex;align-items:center;gap:8px;margin-block-end:12px;color:var(--accent)}
.rq-xfer-h b{color:var(--ink);font-size:14.5px}
.rq-xfer-h span{margin-inline-start:auto;font-size:12.5px;color:var(--ink-soft)}
.rq-xfer-pair{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:28px}
.rq-xfer-uni{position:relative;min-height:112px;border-radius:12px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:10px 12px;isolation:isolate;border:1px solid var(--line)}
.rq-xfer-uni::before{content:"";position:absolute;inset:0;z-index:-2;background:var(--pic) var(--picPos,center)/cover no-repeat}
.rq-xfer-uni::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(to top,rgba(0,0,0,.78),rgba(0,0,0,.15))}
.rq-xfer-uni.now::before{filter:grayscale(.55)}
.rq-xfer-uni.next{border-color:var(--accent)}
.rq-xfer-uni .tag{align-self:flex-start;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:rgba(0,0,0,.45);color:#fff}
.rq-xfer-uni.next .tag{background:var(--accent);color:#06231b}
.rq-xfer-uni .nm{display:flex;align-items:center;gap:7px;color:#fff;font-weight:700;font-size:14px;line-height:1.3}
.rq-xfer-arrow{position:absolute;inset-inline-start:50%;top:50%;transform:translate(-50%,-50%);width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--accent);color:#06231b;box-shadow:0 0 0 4px rgba(var(--heroGrad),1)}
html[dir="rtl"] .rq-xfer-arrow,.rafeeq[dir="rtl"] .rq-xfer-arrow{transform:translate(50%,-50%)}
.rq-xfer-steps{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-direction:column;gap:8px}
.rq-xfer-steps li{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--ink-soft)}
.rq-xfer-steps li span{flex:1;min-width:0}
.rq-xfer-steps li.ok{color:var(--ink)}
.rq-opt-tag{font-style:normal;font-size:11px;font-weight:600;color:var(--ink-faint);border:1px solid var(--line-soft);border-radius:999px;padding:1px 7px;margin-inline-start:8px;white-space:nowrap}
.rq-xfer-steps li.ok svg{color:var(--accent)}
@media(max-width:560px){.rq-xfer-pair{gap:22px}.rq-xfer-uni{min-height:96px}}
.rq-herobleed::before{content:"";position:absolute;inset:0;z-index:-2;background:var(--city) var(--cityPos,center)/cover no-repeat}
/* The campus photo gets more of the banner: a taller hero, and the shade
   behind the greeting stops earlier so more of the picture shows. */
.rq-herobleed::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(to right,rgba(var(--heroGrad),.95) 0%,rgba(var(--heroGrad),.86) 38%,rgba(var(--heroGrad),.5) 68%,rgba(var(--heroGrad),.15) 90%,rgba(var(--heroGrad),.05) 100%)}
.rafeeq[dir="rtl"] .rq-herobleed::after{background:linear-gradient(to left,rgba(var(--heroGrad),.95) 0%,rgba(var(--heroGrad),.86) 38%,rgba(var(--heroGrad),.5) 68%,rgba(var(--heroGrad),.15) 90%,rgba(var(--heroGrad),.05) 100%)}
.rq-herobleed{min-height:clamp(240px,26vw,350px);display:flex;align-items:center}
@media(max-width:760px){.rq-herobleed::after,.rafeeq[dir="rtl"] .rq-herobleed::after{background:linear-gradient(to bottom,rgba(var(--heroGrad),.55),rgba(var(--heroGrad),.92))}}
/* Wide screens: the photo fills the far two-thirds of the banner and fades
   into the greeting's side, so the whole picture (the university's sign
   included) shows instead of sitting under the text. */
@media(min-width:761px){
  .rq-herobleed{background:rgb(var(--heroGrad))}
  .rq-herobleed::before{inset-inline-start:30%}
  .rq-herobleed::after,.rafeeq[dir="rtl"] .rq-herobleed::after{background:linear-gradient(to right,rgba(var(--heroGrad),1) 30%,rgba(var(--heroGrad),.85) 42%,rgba(var(--heroGrad),.55) 58%,rgba(var(--heroGrad),.25) 72%,rgba(var(--heroGrad),.08) 82%,rgba(var(--heroGrad),0) 88%)}
  .rafeeq[dir="rtl"] .rq-herobleed::after{background:linear-gradient(to left,rgba(var(--heroGrad),1) 30%,rgba(var(--heroGrad),.85) 42%,rgba(var(--heroGrad),.55) 58%,rgba(var(--heroGrad),.25) 72%,rgba(var(--heroGrad),.08) 82%,rgba(var(--heroGrad),0) 88%)}
  .rq-herobleed .rq-hello{max-width:39vw}
  .rq-herobleed .rq-chip-g{white-space:normal}
}
.rq-hero-credit{position:absolute;inset-block-end:8px;inset-inline-end:12px;font-size:10.5px;color:rgba(255,255,255,.75);text-shadow:0 1px 2px rgba(0,0,0,.6);max-width:60%;text-align:end}
.rq-chip-logo[src*="nyu_logo"]{border-radius:4px}
.rafeeq[data-theme="light"] .rq-chip-logo[src*="nyu_logo"]{filter:none}
.rq-hello{position:relative;display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:clamp(18px,3vw,40px);flex-wrap:wrap;max-width:1180px;margin-inline-start:0;margin-inline-end:auto;padding:clamp(40px,6vw,74px) clamp(20px,5vw,48px);padding-inline-start:clamp(18px,2.5vw,34px)}
/* Curated white wordmarks (scholarship, NYU/CMU/UIUC) are white — darken them
   on the light theme. Favicon chips and flags keep their own colours. */
.rafeeq[data-theme="light"] .rq-chip-logo:not(.rq-logo-fav):not(.rq-flag):not([src*="nyu_logo"]){filter:brightness(0)}
.rafeeq[data-theme="light"] .rq-ico:not(.rq-logo-fav):not(.rq-ico-flag):not([src*="nyu_logo"]){filter:brightness(0)}
.rq-hello__h{font-size:clamp(28px,3.9vw,56px);font-weight:700;line-height:1.05;margin:0;color:var(--ink);white-space:nowrap}
.rq-hello__chips{display:flex;flex-direction:column;gap:clamp(9px,.9vw,14px);align-items:flex-start;flex:0 1 auto}
.rq-chip-logo{height:1.4em;width:auto;max-width:2.2em;object-fit:contain;flex:0 0 auto}
.rq-flag{height:1em;width:auto;border-radius:2px;border:1px solid var(--line)}
/* Favicon-based marks are small coloured squares, so they sit in a clean white
   rounded chip to read as a logo badge; curated white wordmarks stay bare. */
.rq-logo-fav{background:#fff;padding:2px;border-radius:5px;object-fit:contain}
.rq-chip-logo.rq-logo-fav{height:1.55em;width:1.55em;max-width:none}
.rq-ico-b{display:inline-flex;align-items:center;gap:8px}
.rq-ico{height:18px;width:auto;max-width:26px;object-fit:contain;border-radius:3px}
.rq-ico.rq-logo-fav{height:22px;width:22px}
.rq-ico-flag{height:13px;width:auto;max-width:none;border:1px solid var(--line);border-radius:2px;background:none;padding:0}
.rq-chip-row{display:flex;gap:12px;flex-wrap:wrap}
.rq-chip-g{display:inline-flex;align-items:center;gap:8px;padding:0;
  background:transparent;color:var(--ink-soft);font-size:clamp(14px,1.2vw,17.5px);font-weight:500;line-height:1.35;white-space:nowrap}
.rq-hello__subs{text-align:start;margin-block-start:16px}
.rq-hello__subs .s1{font-size:clamp(16px,1.3vw,19px);font-weight:600;color:var(--ink);margin:0;line-height:1.4}
.rq-hello__subs .s2{font-size:clamp(14px,1.1vw,16px);color:var(--ink-soft);margin-block-start:4px}
@media (max-width:720px){
  .rq-hello__h{font-size:clamp(24px,7vw,32px)}
  .rq-chip-g{white-space:normal}
}

/* ============ journey step tiles (home) ============ */
.rq-steps{display:grid;grid-template-columns:repeat(var(--step-cols,5),minmax(0,1fr));gap:16px;align-items:start}
.rq-step-cell{display:flex;flex-direction:column;align-items:center;gap:12px}
.rq-step{appearance:none;cursor:pointer;position:relative;width:100%;aspect-ratio:1/1;max-width:132px;border-radius:24px;
  display:grid;place-items:center;font-weight:800;font-size:clamp(28px,5vw,46px);line-height:1;
  background:transparent;border:2px solid var(--accent);color:var(--ink);will-change:transform;
  /* PlayStation-menu spring: snappy scale with a soft overshoot */
  transition:transform .42s cubic-bezier(.22,1.28,.44,1),box-shadow .35s ease,background .22s ease,color .22s ease,border-color .22s ease,opacity .32s ease}
.rq-step-n{display:block;transition:transform .42s cubic-bezier(.22,1.28,.44,1)}
/* Hover/focus: the tile pops forward and glows */
.rq-step:hover,.rq-step:focus-visible{background:var(--accent);color:var(--on-accent);border-color:var(--accent);outline:none;
  transform:scale(1.1) translateY(-5px);box-shadow:0 18px 44px -12px rgba(47,214,176,.6),0 0 0 1.5px var(--accent),inset 0 0 0 1px rgba(255,255,255,.12)}
.rq-step:hover .rq-step-n,.rq-step:focus-visible .rq-step-n{transform:scale(1.06)}
.rq-step:active{transform:scale(1.04) translateY(-2px);transition-duration:.08s}
/* Focus one, the rest recede (PS "spotlight") — on hover or keyboard focus */
.rq-steps:hover .rq-step:not(:hover),.rq-steps-row:hover .rq-step:not(:hover),
.rq-steps:focus-within .rq-step:not(:focus-visible),.rq-steps-row:focus-within .rq-step:not(:focus-visible){opacity:.5;transform:scale(.93)}
/* Staggered entrance, like a console menu settling in */
.rq-step-cell{animation:rqStepIn .55s cubic-bezier(.2,.8,.2,1) both}
.rq-step-cell:nth-child(1){animation-delay:.03s}
.rq-step-cell:nth-child(2){animation-delay:.09s}
.rq-step-cell:nth-child(3){animation-delay:.15s}
.rq-step-cell:nth-child(4){animation-delay:.21s}
.rq-step-cell:nth-child(5){animation-delay:.27s}
.rq-step-cell:nth-child(6){animation-delay:.33s}
@keyframes rqStepIn{from{opacity:0;transform:translateY(18px) scale(.86)}to{opacity:1;transform:none}}
/* View-transition "swap": tiles morph between overview and expanded with a
   springy ease to match the hover pop. */
::view-transition-group(*){animation-duration:.5s;animation-timing-function:cubic-bezier(.22,1.2,.42,1)}
::view-transition-old(root),::view-transition-new(root){animation-duration:.42s}
.rq-step-chk{position:absolute;inset-block-start:9px;inset-inline-end:9px;display:grid;place-items:center;
  width:26px;height:26px;border-radius:50%;background:#fff;color:#192517}
.rq-step-chk svg{stroke-width:3.4;stroke:#192517}
.rq-step:hover,.rq-step:focus-visible{background:var(--accent);color:var(--on-accent);border-color:var(--accent);outline:none;transform:translateY(-2px)}
/* Whole-tile status colour — flat, no pulsing glow (anti-slop): current = light
   green, under review = amber, rejected = red, approved = deep green, not
   started = neutral outline. */
.rq-step.is-current{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.rq-step.is-submitted{background:var(--amber);color:#2a1d05;border-color:var(--amber)}
.rq-step.is-submitted:hover{background:var(--amber);color:#2a1d05;transform:translateY(-2px)}
.rq-step.is-rejected{background:var(--red);color:#2d0b09;border-color:var(--red)}
.rq-step.is-rejected:hover{background:var(--red);color:#2d0b09;transform:translateY(-2px)}
.rq-step.is-approved{background:var(--step-deep);color:var(--step-deep-ink);border-color:var(--step-deep)}
.rq-step.is-approved:hover{background:var(--step-deep);color:var(--step-deep-ink);transform:translateY(-2px)}
.rq-step.is-locked{border-color:var(--line);color:var(--ink-faint)}
.rq-step.is-locked:hover,.rq-step.is-locked:focus-visible{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.rq-step-label{font-weight:700;font-size:clamp(12px,1.5vw,15.5px);text-align:center;color:var(--ink);line-height:1.3}
@keyframes rqFlicker{0%,100%{box-shadow:0 0 0 0 rgba(47,214,176,0)}50%{box-shadow:0 0 0 5px rgba(47,214,176,.30)}}

.rq-steps--open{display:flex;flex-direction:column;gap:26px;align-items:stretch}
.rq-step-expanded{display:flex;gap:22px;align-items:flex-start;justify-content:flex-start}
.rq-step-expanded .rq-step{flex:0 0 clamp(104px,20vw,150px);max-width:150px}
.rq-step-detail{flex:1 1 auto;min-width:0;padding-block-start:6px}
.rq-step-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.rq-step-head h3{font-size:clamp(22px,3.5vw,30px);margin:0}
.rq-step-where{color:var(--ink-soft);font-size:14px;margin-block-start:4px}
.rq-step-detail .rq-ref{margin-block-start:10px}
.rq-step-detail .rq-progress{max-width:360px}
.rq-step-detail .rq-btn{margin-block-start:16px}
.rq-step-locked{margin-block-start:14px;font-size:13.5px;color:var(--ink-faint);max-width:320px}
.rq-steps-row{display:flex;gap:14px;flex-wrap:wrap}
.rq-steps-row .rq-step{flex:0 0 clamp(62px,13vw,92px);max-width:92px;font-size:clamp(23px,4vw,34px);border-radius:18px}
@media (max-width:620px){
  .rq-steps{gap:9px}
  .rq-step{border-radius:16px;font-size:clamp(22px,7vw,32px)}
  /* The approval check is sized for the big desktop tile; scale it to the small
     phone tile so it doesn't swallow the number. */
  .rq-step-chk{width:17px;height:17px;inset-block-start:5px;inset-inline-end:5px}
  .rq-step-chk svg{width:11px;height:11px}
  .rq-step-label{font-size:10.5px;line-height:1.25;word-break:break-word;hyphens:auto}
  .rq-step-expanded{gap:14px}
}

/* ============ visa help panel (phase: visa) ============ */
.rq-visahelp{background:var(--accent-soft);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-block-end:16px}
.rq-visahelp>summary{display:flex;align-items:center;gap:9px;cursor:pointer;font-weight:600;color:var(--accent);list-style:none;font-size:14.5px}
.rq-visahelp>summary::-webkit-details-marker{display:none}
.rq-vh-sub{color:var(--ink-soft);font-size:13px;margin:9px 0 11px}
.rq-vh-list{margin:0;padding-inline-start:20px;display:flex;flex-direction:column;gap:9px}
.rq-vh-list li{font-size:13.5px;line-height:1.55;color:var(--ink)}
.rq-vh-foot{color:var(--ink-faint);font-size:12.5px;margin:13px 0 0}
.rq-vg>summary span{flex:1;min-width:0}
.rq-vg-h{font-size:13px;font-weight:700;color:var(--ink);margin:16px 0 8px}
.rq-vg-p{font-size:13.5px;line-height:1.6;color:var(--ink);margin:0}
.rq-vg-ul{list-style:disc}
.rq-vh-sub b{color:var(--ink);font-weight:600}
.rq-moe{display:flex;align-items:center;gap:8px;color:var(--accent);font-size:13px;font-weight:600;margin-block-start:10px}
.rq-visa-links{display:flex;flex-wrap:wrap;gap:10px;margin-block-start:14px}
.rq-visa-links .rq-btn{font-size:13px}
/* The visa links are navigation, not actions — keep them visible even in the
   read-only (approved) view, where action buttons are otherwise hidden. */
.rq-ro .rq-visa-links .rq-btn{display:inline-flex}

/* ============ letters picker (letters phase) ============ */
.rq-pick{position:relative;display:flex;align-items:center;gap:12px;padding:13px 14px;border:1px solid var(--line);border-radius:12px;background:var(--surface-2);cursor:pointer;transition:border-color .15s}
.rq-pick.on{border-color:var(--accent)}
.rq-pick>input{position:absolute;opacity:0;width:0;height:0}
.rq-pick-box{width:22px;height:22px;border-radius:7px;border:1.5px solid var(--line);display:grid;place-items:center;color:transparent;flex:none;transition:.15s}
.rq-pick.on .rq-pick-box{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.rq-pick .ib2{display:flex;flex-direction:column;gap:1px}
.rq-pick .ib2 .t{font-weight:600;font-size:14.5px}
.rq-pick .ib2 .d{color:var(--ink-faint);font-size:12.5px}

/* ============ "why this matters" callout (guarantee phase) ============ */
.rq-why{background:var(--accent-soft);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin-block:14px}
.rq-why-h{display:flex;align-items:center;gap:9px;font-weight:600;color:var(--accent);font-size:14px;margin-block-end:6px}
.rq-why p{margin:0;color:var(--ink-soft);font-size:13.5px;line-height:1.55}

/* ============ services catalogue ============ */
.rq-svc-lock{display:flex;gap:12px;align-items:flex-start;background:var(--accent-soft);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-block-end:22px;color:var(--ink-soft)}
.rq-svc-lock .t{font-weight:600;color:var(--ink);font-size:14.5px}
.rq-svc-lock .d{font-size:13px;margin-block-start:2px}
.rq-svc-group{margin-block-end:22px}
.rq-svc-glabel{display:flex;align-items:center;gap:9px;font-weight:600;font-size:14px;color:var(--ink-soft);margin-block-end:11px}
.rq-svc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.rq-svc-card{text-align:start;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:15px 16px;cursor:pointer;transition:border-color .15s,transform .15s;display:flex;flex-direction:column;gap:5px}
.rq-svc-card:hover{border-color:var(--accent);transform:translateY(-2px)}
.rq-svc-card.locked{cursor:not-allowed;opacity:.7}
.rq-svc-card.locked:hover{border-color:var(--line);transform:none}
.rq-svc-card .hd{display:flex;align-items:center;justify-content:space-between;gap:10px;color:var(--ink)}
.rq-svc-card .nm{font-weight:600;font-size:15px}
.rq-svc-card .ds{color:var(--ink-faint);font-size:12.5px;line-height:1.45}
.rq-svc-card .lk{color:var(--ink-faint);display:grid;place-items:center}
.rq-ext{margin-inline-start:4px;font-size:12px;opacity:.8}
@media (max-width:560px){.rq-svc-grid{grid-template-columns:1fr}}

/* ============ optional stage card (below the journey tiles) ============ */
.rq-opt-card{display:flex;align-items:center;gap:14px;width:100%;text-align:start;background:var(--surface);border:1px dashed var(--line);border-radius:16px;padding:16px 18px;margin-block-start:18px;cursor:pointer;transition:border-color .15s,transform .15s;color:var(--ink)}
.rq-opt-card:hover{border-color:var(--accent);transform:translateY(-2px)}
.rq-opt-card.locked{cursor:not-allowed;opacity:.62}
.rq-opt-card.locked:hover{border-color:var(--line);transform:none}
.rq-opt-card .oc-ic{width:44px;height:44px;border-radius:12px;background:var(--accent-soft);color:var(--accent);display:grid;place-items:center;flex:none}
.rq-opt-card .oc-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.rq-opt-card .oc-hd{display:flex;align-items:center;gap:10px;font-weight:600;font-size:15.5px;flex-wrap:wrap}
.rq-opt-card .oc-dt{color:var(--ink-soft);font-size:13px;line-height:1.5}

/* ============ external-link interstitial (leaving Rafeeq) ============ */
.rq-xlg{position:fixed;inset:0;z-index:100001;display:grid;place-items:center;padding:24px;background:rgba(5,15,11,.78);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);animation:rqFade .16s ease both}
.rq-xlg-card{position:relative;width:min(440px,100%);text-align:start;background:var(--surface-2);border:1px solid var(--line);border-radius:20px;padding:28px 26px 22px;box-shadow:0 30px 80px rgba(0,0,0,.5)}
.rq-xlg-brand{display:flex;align-items:center;margin-block-end:16px}
.rq-xlg-card h2{margin:0 0 8px;font-size:20px;font-weight:600;color:var(--ink)}
.rq-xlg-card p{margin:0 0 14px;font-size:14.5px;line-height:1.6;color:var(--ink-soft)}
.rq-xlg-dest{display:block;margin:0 0 20px;font-size:13px;color:var(--ink-soft);word-break:break-all}
.rq-xlg-dest b{color:var(--accent);font-weight:700}
.rq-xlg-acts{display:flex;gap:10px;flex-wrap:wrap}

/* ============ current-student dashboard (after orientation) ============ */
.rq-dash{margin-block-start:20px}
.rq-paybar{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:16px 20px}
.rq-paybar .pb-l{min-width:0}
.rq-paybar .k{color:var(--ink-soft);font-size:12.5px}
.rq-paybar .amt{font-size:26px;font-weight:700;letter-spacing:-.5px;margin-block-start:1px}
.rq-paybar .usd{color:var(--ink-soft);font-size:13px}
.rq-paybar .pb-r{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.rq-paybar .paid{display:inline-flex;align-items:center;gap:7px;color:var(--accent);font-size:13px}
.rq-paybar .tick{width:7px;height:7px;border-radius:50%;background:var(--accent)}
.rq-dash-label{margin:22px 0 10px;font-size:13px;color:var(--ink-soft);font-weight:600}
.rq-dash-quick{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
@media(max-width:620px){.rq-dash-quick{grid-template-columns:1fr}}
.rq-dash-qa{display:flex;align-items:center;gap:12px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:13px 15px;cursor:pointer;transition:border-color .15s;text-align:start}
.rq-dash-qa:hover{border-color:var(--accent)}
.rq-dash-qa .ic{width:34px;height:34px;border-radius:10px;background:var(--surface-2);color:var(--ink-soft);display:grid;place-items:center;flex:none;transition:color .15s}
.rq-dash-qa:hover .ic{color:var(--accent)}
.rq-dash-qa .nm{font-weight:600;font-size:14px}
.rq-dash-reqs{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
@media(max-width:620px){.rq-dash-reqs{grid-template-columns:1fr}}
.rq-dash-req{display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:13px 15px}
.rq-dash-req .nm{font-weight:600;font-size:14px;display:flex;align-items:center;gap:9px;flex-wrap:wrap;min-width:0}
.rq-dash-req .rf{font-size:12px;color:var(--ink-faint);font-weight:400}
.rq-dash-empty{display:flex;align-items:center;gap:10px;color:var(--ink-soft);font-size:14px}
.rq-dash-empty svg{color:var(--accent);flex:none}
.rq-dash-req .acts{display:flex;align-items:center;gap:7px;flex:none}

/* ============ request-track popup (minimizable) ============ */
.rq-track-scrim{position:fixed;inset:0;z-index:90;background:rgba(5,15,11,.7);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);display:grid;place-items:center;padding:20px;animation:rqFade .16s ease both}
.rq-track{width:min(440px,100%);background:var(--surface-2);border:1px solid var(--line);border-radius:18px;padding:20px 22px;box-shadow:0 24px 70px rgba(0,0,0,.5)}
.rq-track-h{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-block-end:18px}
.rq-track-h .tt{font-weight:600;font-size:17px}
.rq-track-h .rf{font-size:12px;color:var(--ink-faint);margin-block-start:3px}
.rq-track-hb{display:flex;gap:6px;flex:none}
.rq-track-steps{display:flex;flex-direction:column}
.rq-track-step{display:flex;gap:14px}
.rq-track-step .rail{display:flex;flex-direction:column;align-items:center;flex:none}
.rq-track-step .dot{width:24px;height:24px;border-radius:50%;border:1.5px solid var(--line);display:grid;place-items:center;color:transparent;background:var(--surface);flex:none}
.rq-track-step.done .dot,.rq-track-step.ok .dot{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.rq-track-step.cur .dot{border-color:var(--amber)}
.rq-track-step .line{width:2px;flex:1;background:var(--line);min-height:16px}
.rq-track-step.done .line{background:var(--accent)}
.rq-track-step .tx{padding-block:2px 18px}
.rq-track-step:last-child .tx{padding-block-end:0}
.rq-track-step .l{font-weight:600;font-size:14px}
.rq-track-step.cur .l{color:var(--amber)}
.rq-track-step .e{color:var(--ink-soft);font-size:12.5px;margin-block-start:2px}
.rq-track-mini{position:fixed;inset-block-end:20px;inset-inline-end:20px;z-index:90;display:flex;align-items:center;gap:9px;background:var(--surface-2);border:1px solid var(--line);border-radius:999px;padding:10px 16px;color:var(--ink);font-family:inherit;font-weight:600;font-size:13px;cursor:pointer;box-shadow:0 14px 40px rgba(0,0,0,.4);max-width:min(320px,80vw)}
.rq-track-mini>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rq-track-mini:hover{border-color:var(--accent)}

@keyframes rqfrise{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}
.rq-fsvcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.rq-fsvc{display:flex;align-items:center;gap:11px;text-align:start;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:var(--surface);cursor:pointer;transition:.16s;color:inherit;font-family:inherit}
.rq-fsvc:hover{border-color:var(--accent);transform:translateY(-2px);box-shadow:0 10px 24px -14px rgba(0,0,0,.5)}
.rq-fsvc .si{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent);flex:none}
.rq-fsvc .st{flex:1;min-width:0}
.rq-fsvc .st b{font-weight:700;font-size:13.5px}
.rq-fsvc.locked{opacity:.5;cursor:default}
.rq-fsvc.locked:hover{border-color:var(--line);transform:none;box-shadow:none}

/* ===== The portal beside the journey: services, requests, inbox, timeline,
   statement. Prefixed rp- so nothing collides with the phase wizard. ===== */
.rp-page{display:flex;flex-direction:column}
.rp-back{align-self:flex-start;margin-block-end:16px;padding:8px 15px;font-size:13.5px}
.rp-sm{padding:8px 13px;font-size:13px}
.rq-btn.danger{color:var(--red);border-color:color-mix(in srgb,var(--red) 40%,transparent)}
.rq-btn.danger:hover:not(:disabled){background:var(--red-soft);border-color:var(--red)}
.rq-btn.rp-danger{background:var(--red);color:#fff}
.rq-btn:disabled{opacity:.5;cursor:not-allowed}
.rp-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-block-end:18px}
.rp-head .tx{min-width:0;flex:1 1 320px}
.rp-head h1{font-size:clamp(22px,3.2vw,27px);margin:0 0 5px;text-wrap:balance}
.rp-head p{margin:0;color:var(--ink-soft);font-size:14.5px;max-width:64ch;line-height:1.6}
.rp-head-act{display:flex;gap:8px;flex-wrap:wrap}
.rp-count,.rp-badge{display:inline-grid;place-items:center;min-width:20px;height:20px;padding-inline:6px;border-radius:999px;
  font-size:11.5px;font-weight:700;background:var(--surface-2);color:var(--ink-soft);border:1px solid var(--line);font-variant-numeric:tabular-nums}
.rp-badge{margin-inline-start:auto}
.rp-badge.hot{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.rp-label{font-size:12.5px;font-weight:700;letter-spacing:.04em;color:var(--ink-faint);margin:20px 0 10px}
.rp-between{display:flex;align-items:center;justify-content:space-between;gap:10px}
.rafeeq .lnk{color:var(--accent);font-size:13px;font-weight:600;display:inline-flex;align-items:center;gap:7px;padding:4px 2px;border-radius:6px}
.rafeeq .lnk:hover{text-decoration:underline}
.rafeeq .hj{color:var(--ink-faint);font-size:.86em;margin-inline-start:8px;font-weight:400;white-space:nowrap}
.rp-h2{font-size:16px;margin:0 0 14px}
.rp-sec{font-size:13px;font-weight:700;color:var(--ink-soft);letter-spacing:.02em;margin:8px 0 0;padding-block-start:14px;border-block-start:1px solid var(--line-soft)}

/* lifecycle — the stages a request moves through */
.rp-life{list-style:none;display:flex;margin:0;padding:0;gap:0}
.rp-life-s{flex:1;display:flex;flex-direction:column;align-items:center;gap:7px;position:relative;text-align:center;min-width:0}
.rp-life-s::before{content:"";position:absolute;inset-block-start:15px;inset-inline-end:50%;inset-inline-start:-50%;height:2px;background:var(--line);z-index:0}
.rp-life-s:first-child::before{display:none}
.rp-life-s.is-done::before,.rp-life-s.is-cur::before{background:var(--accent)}
.rp-life-s .dot{position:relative;z-index:1;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-size:13.5px;font-weight:700;
  background:var(--surface-2);color:var(--ink-faint);border:2px solid var(--line);transition:.2s}
.rp-life-s .dot svg{stroke-width:2.8}
.rp-life-s.is-done .dot{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.rp-life-s.is-cur .dot{border-color:var(--accent);color:var(--accent);background:var(--surface);box-shadow:0 0 0 4px var(--accent-soft)}
.rp-life-s.is-off .dot{opacity:.5}
.rp-life-s .lb{font-size:12px;font-weight:600;color:var(--ink-faint);line-height:1.35;padding-inline:4px}
.rp-life-s.is-cur .lb,.rp-life-s.is-done .lb{color:var(--ink)}
/* compact = a vertical list, for the side of the brief card */
.rp-life.compact{flex-direction:column;gap:0}
.rp-life.compact .rp-life-s{flex-direction:row;align-items:center;text-align:start;gap:10px;padding-block:5px}
.rp-life.compact .rp-life-s::before{inset-block-start:-12px;inset-inline-start:13px;inset-inline-end:auto;width:2px;height:22px}
.rp-life.compact .dot{width:28px;height:28px;font-size:12.5px;flex:none}
.rp-life.compact .lb{font-size:13px;padding:0}

.rp-empty{text-align:center;padding:34px 22px;border:1.5px dashed var(--line);border-radius:var(--r);color:var(--ink-soft);display:flex;flex-direction:column;align-items:center;gap:8px}
.rp-empty .ic{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:var(--surface-2);color:var(--ink-faint);border:1px solid var(--line)}
.rp-empty .tt{font-weight:700;font-size:16px;color:var(--ink)}
.rp-empty p{margin:0;font-size:13.5px;max-width:48ch;line-height:1.6}
.rp-empty .rq-btn{margin-block-start:8px}

/* ---- service form ---- */
.rp-warn{display:flex;gap:11px;align-items:flex-start;padding:13px 15px;margin-block-end:14px;border-radius:var(--r-sm);
  background:var(--red-soft);border:1px solid color-mix(in srgb,var(--red) 40%,transparent);color:var(--ink);font-size:13.5px;line-height:1.6}
.rp-warn svg{color:var(--red);flex:none;margin-block-start:2px}
.rp-brief{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:0;border:1px solid var(--line);border-radius:var(--r);
  background:var(--accent-soft);margin-block-end:14px;overflow:hidden}
.rp-brief-main{padding:17px 19px}
.rp-brief-side{padding:17px 19px;border-inline-start:1px solid var(--line);background:color-mix(in srgb,var(--surface) 55%,transparent)}
.rp-brief .k,.rp-tips .k,.rp-reply .k{font-size:11.5px;font-weight:700;letter-spacing:.05em;color:var(--accent);margin-block-end:8px;display:flex;align-items:center;gap:7px}
.rp-brief ul{margin:0;padding-inline-start:18px;display:flex;flex-direction:column;gap:5px;font-size:13.8px;line-height:1.6;color:var(--ink)}
.rp-brief ul.need{list-style:none;padding:0;gap:6px}
.rp-brief ul.need li{display:flex;align-items:flex-start;gap:8px;color:var(--ink-soft);font-size:13.3px}
.rp-brief ul.need svg{flex:none;margin-block-start:4px;color:var(--accent)}
@media(max-width:700px){.rp-brief{grid-template-columns:1fr}.rp-brief-side{border-inline-start:0;border-block-start:1px solid var(--line)}}
.rp-tips{border:1px solid var(--line);border-radius:var(--r-sm);padding:13px 15px;margin-block-end:14px;background:var(--surface)}
.rp-tips .row,.rp-also{display:flex;gap:8px;flex-wrap:wrap}
.rp-tips button,.rp-also button{display:inline-flex;align-items:center;gap:8px;padding:8px 13px;border-radius:999px;border:1px solid var(--line);
  background:var(--surface-2);font-size:13px;font-weight:600;color:var(--ink-soft);transition:.15s}
.rp-tips button:hover,.rp-also button:hover{border-color:var(--accent);color:var(--accent)}
.rp-form{padding:clamp(16px,3vw,22px);margin-block-end:14px;box-shadow:none}
.rp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 14px;align-items:start}
.rp-grid .full{grid-column:1/-1}
@media(max-width:600px){.rp-grid{grid-template-columns:1fr}}
.rp-f{display:flex;flex-direction:column;gap:7px;min-width:0}
.rp-lb{font-size:13.5px;font-weight:600;color:var(--ink-soft);display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}
.rp-lb .req{color:var(--red)}
.rp-lb .opt{font-size:11px;font-weight:500;color:var(--ink-faint);border:1px solid var(--line);border-radius:999px;padding:0 7px}
.rp-help{font-size:12px;color:var(--ink-faint);line-height:1.5}
.rp-stage{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);overflow:hidden}
.rp-stage-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 13px}
.rp-stage-row+.rp-stage-row{border-block-start:1px solid var(--line)}
.rp-stage-row>div{display:flex;flex-direction:column;gap:2px;min-width:0}
.rp-stage-row b{font-size:14.5px;font-weight:600;color:var(--ink)}
.rp-stage-row span{font-size:12.5px;color:var(--ink-soft)}
.rp-stage-row em{font-style:normal;font-size:12.5px;font-weight:600;flex:none}
.rp-stage-row.cur em{color:var(--accent)}
.rp-stage-row.incomplete em{color:var(--red)}
.rp-stage-row.complete em{color:var(--ink-soft)}
.rp-stage-row.pending em{color:var(--accent)}
.rp-tr-steps{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:5px}
.rp-tr-steps li{display:flex;align-items:center;gap:7px;font-size:12.5px;color:var(--ink-soft)}
.rp-tr-steps li.ok{color:var(--ink)}
.rp-tr-steps li.ok svg{color:var(--accent)}
.rp-regterm{margin-block-start:12px;padding:14px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-1)}
.rp-sems-h em.pending{color:var(--accent)}
.rp-stage-row:not(.cur) b{color:var(--ink-soft)}
.rp-sems{display:flex;flex-direction:column;gap:10px}
.rp-terms{display:flex;flex-wrap:wrap;gap:8px}
.rp-term{display:flex;flex-direction:column;gap:3px;text-align:start;padding:11px 14px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);color:var(--ink);cursor:pointer;font:inherit;min-width:180px}
.rp-term b{font-size:14px} .rp-term span{font-size:12.5px;color:var(--ink-soft)}
.rp-term.on{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.rp-grades input{width:88px;padding:7px 9px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-1);color:var(--ink);font:inherit;font-size:13.5px}
.rp-grades input.err{border-color:var(--red)}
.rp-sems-g{border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);overflow:hidden}
.rp-sems-h{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 13px;border-block-end:1px solid var(--line)}
.rp-sems-h b{font-size:14px;font-weight:600;display:flex;flex-direction:column;gap:2px}
.rp-sems-h b span{font-size:12.5px;font-weight:400;color:var(--ink-soft)}
.rp-sems-h em{font-style:normal;font-size:12.5px;font-weight:600;color:var(--ink-soft)}
.rp-sems-h em.current{color:var(--accent)} .rp-sems-h em.incomplete{color:var(--red)}
.rp-sems-row{display:grid;grid-template-columns:minmax(110px,auto) 1fr auto;align-items:baseline;gap:4px 14px;padding:10px 13px}
.rp-sems-row+.rp-sems-row{border-block-start:1px solid var(--line)}
.rp-sems-row .t{font-size:13.5px;font-weight:600;color:var(--ink)}
.rp-sems-row .f{font-size:13px;color:var(--ink-soft);min-width:0}
.rp-sems-row .tag{font-size:12px;font-weight:600;color:var(--accent)}
.rp-sems-row .tag.pend{color:var(--amber,#e0b04a)}
.rp-sems-row .ref{font-size:12px;color:var(--ink-faint);font-variant-numeric:tabular-nums}
.rp-sems-row .c{grid-column:1/-1;min-width:0}
.rp-sems-sum{font-size:13px;font-weight:600;color:var(--ink-soft);align-self:center}
.rp-sems-act{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-block-start:4px}
.rp-sems-act .sum{font-size:12.5px;color:var(--ink-soft);margin-inline-end:auto}
.rp-link{border:0;background:none;padding:2px 0;font:inherit;font-size:12.5px;font-weight:600;color:var(--accent);cursor:pointer;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.rp-link:hover{text-decoration-thickness:2px}
.rp-courses{width:100%;border-collapse:collapse;margin-block-start:8px;font-size:13px}
.rp-courses th{text-align:start;font-weight:600;color:var(--ink-soft);font-size:12px;padding:6px 8px;border-block-end:1px solid var(--line)}
.rp-courses td{padding:7px 8px;border-block-end:1px solid var(--line);color:var(--ink)}
.rp-courses tr:last-child td{border-block-end:0}
.rp-grade-cell{min-width:190px}
.rp-grade-cell .rq-combo input{padding-block:7px;font-size:13.5px}
.rp-none-sm{font-size:12.5px;color:var(--ink-faint)}
.rp-draftask{display:flex;gap:16px;align-items:flex-start;padding:22px}
.rp-draftask .ic{flex:none;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:var(--accent-soft,rgba(201,180,255,.14));color:var(--accent)}
.rp-draftask p{margin:6px 0 0;color:var(--ink-soft)}
.rp-draftask-acts{display:flex;gap:10px;flex-wrap:wrap;margin-block:16px 8px}
.rq-dualtime{display:flex;flex-direction:column;gap:1px;font-size:11.5px;line-height:1.35;color:var(--ink-faint);font-weight:500}
.rq-dualtime em{font-style:normal;opacity:.8}
time .rq-dualtime{margin-block-start:3px;align-items:flex-end;text-align:end}
.rp-meta-time{flex-direction:row;flex-wrap:wrap;gap:4px 14px;margin-block-start:6px}
.rp-hist-time,.rp-row-time{flex-direction:row!important;flex-wrap:wrap;gap:2px 12px;margin-block-start:4px}
.rp-row .rq-dualtime{flex-direction:row;flex-wrap:wrap;gap:2px 12px;margin-block-start:3px}
.rq-majorpick{display:grid;grid-template-columns:1fr 1fr;gap:10px}
@media(max-width:620px){.rq-majorpick{grid-template-columns:1fr}}
.rq-acc-hrow{display:flex;align-items:center;gap:10px;padding-inline-end:12px}
.rq-acc-hrow .rq-acc-h{flex:1;min-width:0}
.rq-seg-act{flex:none;white-space:nowrap}
.rq-seg-note{flex:none;font-size:12px;color:var(--ink-faint);max-width:44%;text-align:end}
@media(max-width:620px){.rq-acc-hrow{flex-wrap:wrap;padding-inline:12px;padding-block-end:10px}.rq-acc-hrow .rq-acc-h{flex-basis:100%}.rq-seg-note{max-width:none;text-align:start}}
.rq-photo-credit{margin-block-start:6px;opacity:.75}
.rq-acyear{display:block;margin-block:-6px 10px}
.rp-courses-ed{display:flex;flex-direction:column;gap:8px;margin-block-start:8px}
.rp-sem-dates{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-block-end:6px}
.rp-sem-date{display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:600;color:var(--ink-soft)}
.rp-sem-dates .rq-fe{grid-column:1/-1}
.rp-course-ed{display:grid;grid-template-columns:3fr 2fr 1fr 32px;gap:8px;align-items:center}
.rp-course-ed input{min-width:0;padding:9px 11px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-1);color:var(--ink);font:inherit;font-size:13.5px}
.rp-course-ed input:focus{outline:2px solid var(--accent);outline-offset:1px}
.rp-iconx{width:32px;height:32px;display:grid;place-items:center;border:1px solid var(--line);border-radius:var(--r-sm);background:none;color:var(--ink-soft);cursor:pointer}
.rp-iconx:hover{color:var(--red);border-color:var(--red)}
@media (max-width:560px){.rp-sems-row{grid-template-columns:1fr auto}.rp-sems-row .f{grid-column:1/-1;grid-row:2}}
@media (max-width:560px){.rp-course-ed{grid-template-columns:1fr 1fr 32px}.rp-course-ed input:first-child{grid-column:1/-1}}
.rp-err{font-size:12px;color:var(--red);font-weight:600}
.rp-f.err .rq-ib,.rp-f.err .rp-area,.rp-f.err .rq-combo>input,.rp-f.err .rp-list{border-color:var(--red);box-shadow:0 0 0 3px var(--red-soft)}
.rp-hijri{font-size:12px;color:var(--ink-faint);font-variant-numeric:tabular-nums}
.rq-sd-top{display:flex;align-items:flex-start;gap:12px}
.rq-stage-info{margin-block-end:16px}
.rq-stage-h{font-size:14.5px;font-weight:700;margin-block-end:8px}
.rq-sem-ok{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2)}
.rq-sem-ok .ib2{flex:1;min-width:0}
.rq-sem-ok .t{font-weight:600}
.rq-sem-ok .d{font-size:12.5px;color:var(--ink-soft)}
.rq-sfc-row{border:1px solid var(--line);border-radius:var(--r-sm);padding:12px 12px 4px;margin-block-end:10px;background:var(--surface-2)}
.rq-sfc-row.err{border-color:var(--red)}
.rq-sfc-foot{display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
.rq-sfc-foot .rq-field{flex:0 1 50%}
.rq-ib:has(>textarea){align-items:stretch}
.rq-ib>textarea{border:none;outline:none;background:none;width:100%;box-sizing:border-box;padding-block:11px;font-size:15px;line-height:1.55;min-height:88px;resize:vertical;color:var(--ink)}
.rq-ib>textarea::placeholder{color:var(--ink-faint)}
.rq-sem-card{border:1px solid var(--line);border-radius:14px;background:var(--surface-1);padding:16px 16px 18px}
.rq-sem-h{display:flex;align-items:center;gap:9px;margin-block-end:12px}
.rq-sem-h b{font-size:15px;flex:1}
.rq-sem-courses{margin-block-start:14px;padding-block-start:14px;border-block-start:1px solid var(--line)}
.rq-sd-top .ib2{flex:1;min-width:0}
.rq-sd-acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-block-start:10px;padding-inline-start:29px}
.rq-sd-pick{max-width:100%;padding:8px 12px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);color:var(--ink);font:inherit;font-size:13.5px}
.rq-sd-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-block-start:8px;padding-inline-start:29px;font-size:13px;color:var(--ink-soft)}
.rq-sd-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rq-sd-opt{font-size:12px;font-weight:500;color:var(--ink-faint)}
.rq-ro .rq-sd-acts{display:none}
.rq-docslot .d{display:flex;flex-direction:column;gap:1px}
.rq-docslot-name{font-weight:600;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rq-docslot-from{font-size:12px;color:var(--ink-soft)}
.rq-docpick{max-width:100%;padding:7px 12px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);color:var(--ink);font:inherit;font-size:13px}
.rq-docpick optgroup{font-weight:700}
.rq-sd-extra{display:flex;flex-direction:column;gap:8px;margin-block-start:10px;padding:10px 12px;margin-inline-start:29px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2)}
.rq-sd-title{width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-1);color:var(--ink);font:inherit;font-size:13.5px}
.rq-sd-extra-file{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.rq-sd-extra-file .rq-iconbtn{margin-inline-start:auto}
.rq-ro .rq-sd-extra-file .rq-btn,.rq-ro .rq-sd-extra-file select,.rq-ro .rq-sd-extra-file .rq-iconbtn{display:none}
.rq-radios{display:flex;flex-wrap:wrap;gap:8px}
.rq-radio{display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);cursor:pointer;font-size:14px;color:var(--ink)}
.rq-radio input{accent-color:var(--accent);margin:0}
.rq-field .rq-radio{display:inline-flex;align-items:center;gap:10px;margin:0;font-size:14px;font-weight:500;color:var(--ink)}
.rq-field .rq-radio input{width:16px;height:16px;padding:0;flex:none}
.rq-radio.on{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.rq-field .rp-hijri{display:block;margin-block-start:5px}
.rp-calc{padding:11px 13px;border-radius:var(--r-sm);border:1px dashed var(--line);font-size:14px;color:var(--ink-faint);background:var(--surface-2)}
.rp-calc.on{color:var(--accent);border-style:solid;border-color:color-mix(in srgb,var(--accent) 40%,transparent);background:var(--accent-soft);font-weight:700}
.rp-area{width:100%;resize:vertical;min-height:84px;padding:11px 13px;border-radius:var(--r-sm);border:1px solid var(--line);background:var(--surface-2);
  font-size:15px;line-height:1.6;transition:.15s}
.rp-area:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.rp-none{padding:11px 13px;border-radius:var(--r-sm);border:1px dashed var(--line);font-size:13px;color:var(--ink-faint);line-height:1.55}
/* request-type cards */
.rp-cards{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.rp-card{position:relative;text-align:start;padding:13px 14px;padding-inline-end:36px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);
  display:flex;flex-direction:column;gap:4px;min-height:62px;transition:border-color .15s,background .15s,transform .15s}
.rp-card:hover:not(:disabled){border-color:color-mix(in srgb,var(--accent) 55%,var(--line));transform:translateY(-1px)}
.rp-card.on{border-color:var(--accent);background:var(--accent-soft)}
.rp-card .nm{font-weight:700;font-size:14px;line-height:1.35}
.rp-card .ds{font-size:12px;color:var(--ink-faint);line-height:1.4}
.rp-card .ds.lk{display:inline-flex;align-items:center;gap:5px}
.rp-card .tick{position:absolute;inset-block-start:11px;inset-inline-end:11px;width:19px;height:19px;border-radius:50%;border:1.5px solid var(--line);display:grid;place-items:center;color:transparent}
.rp-card.on .tick{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.rp-card.locked{opacity:.55;cursor:not-allowed}
.rp-seg{display:inline-flex;gap:4px;padding:4px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);flex-wrap:wrap;align-self:flex-start}
.rp-seg button{padding:8px 16px;border-radius:7px;font-size:14px;font-weight:600;color:var(--ink-soft);transition:.15s}
.rp-seg button.on{background:var(--accent);color:var(--on-accent)}
.rp-chips{display:flex;gap:8px;flex-wrap:wrap}
.rp-chip{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:999px;border:1px solid var(--line);background:var(--surface-2);font-size:13.5px;font-weight:600;color:var(--ink-soft);transition:.15s}
.rp-chip.on{border-color:var(--accent);background:var(--accent-soft);color:var(--accent)}
/* repeatable rows */
.rp-list{border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);padding:10px;display:flex;flex-direction:column;gap:8px}
.rp-list-h,.rp-list-r{display:grid;gap:8px;align-items:center}
.rp-list-h{font-size:11.5px;font-weight:700;color:var(--ink-faint);padding-inline:4px}
.rp-list-r input,.rp-list-r select{width:100%;min-width:0;padding:9px 10px;border-radius:8px;border:1px solid var(--line);background:var(--surface);font-size:14px}
.rp-list-r input:focus,.rp-list-r select:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.rp-list-r select option{color:#132A20;background:#fff}
.rp-add{align-self:flex-start;display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border-radius:8px;font-size:13px;font-weight:600;color:var(--accent)}
.rp-add:hover{background:var(--accent-soft)}
@media(max-width:560px){.rp-list-h{display:none}.rp-list-r{grid-template-columns:1fr 34px!important}.rp-list-r>input,.rp-list-r>select{grid-column:1}.rp-list-r>button{grid-column:2;grid-row:1}}
/* attachments */
.rp-files{display:flex;flex-direction:column;gap:9px}
.rp-file{display:flex;align-items:center;gap:12px;padding:11px 13px;border:1px dashed var(--line);border-radius:var(--r-sm);background:var(--surface-2);flex-wrap:wrap}
.rp-file.has{border-style:solid;border-color:color-mix(in srgb,var(--accent) 45%,transparent)}
.rp-file.err{border-color:var(--red);background:var(--red-soft)}
.rp-file .ic{width:32px;height:32px;border-radius:9px;display:grid;place-items:center;background:var(--surface);border:1px solid var(--line);color:var(--ink-faint);flex:none}
.rp-file.has .ic{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.rp-file .tx{flex:1;min-width:150px}
.rp-file .t{font-weight:600;font-size:14px}
.rp-file .t .req{color:var(--red)}
.rp-file .d{font-size:12.3px;color:var(--ink-faint);overflow:hidden;text-overflow:ellipsis}
.rp-attach{padding:8px 14px;font-size:13.5px;cursor:pointer}
.rp-declare{margin-block-end:6px;border-radius:var(--r-sm)}
.rp-declare.err .rq-agree{border-color:var(--red);background:var(--red-soft)}
.rp-declare .rq-agree span{line-height:1.6}
.rp-terms{margin-block-start:8px;font-size:12.8px;color:var(--ink-soft)}
.rp-terms summary{cursor:pointer;color:var(--ink-faint);padding:4px 2px;width:fit-content;border-radius:6px}
.rp-terms summary:hover{color:var(--accent)}
.rp-terms ol{margin:8px 0 0;padding-inline-start:20px;display:flex;flex-direction:column;gap:6px;line-height:1.65}

/* ---- request detail ---- */
.rp-reqhead{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-block-end:14px}
.rp-reqhead .eyebrow{font-size:12px;font-weight:700;letter-spacing:.05em;color:var(--accent);margin-block-end:3px}
.rp-reqhead h1{font-size:clamp(21px,3vw,26px);margin:0 0 6px}
.rp-reqhead .meta{display:flex;gap:6px 14px;flex-wrap:wrap;align-items:baseline;font-size:13px;color:var(--ink-soft)}
.rp-reqhead .meta .mono{font-weight:700;letter-spacing:.04em;color:var(--ink)}
.rp-now{padding:20px clamp(14px,3vw,22px) 16px;margin-block-end:14px;box-shadow:none}
.rp-holder{display:flex;align-items:flex-start;gap:9px;margin:16px 0 0;padding-block-start:14px;border-block-start:1px solid var(--line-soft);font-size:14px;color:var(--ink-soft);line-height:1.6}
.rp-holder svg{flex:none;margin-block-start:3px;color:var(--amber)}
.rp-holder b{color:var(--ink)}
.rp-holder.ok svg{color:var(--accent)}
.rp-airline .row{display:flex;gap:9px;flex-wrap:wrap;margin-block-start:12px}
.rp-reply{padding:16px 18px;margin-block-end:14px;box-shadow:none;border-color:color-mix(in srgb,var(--accent) 40%,transparent);background:var(--accent-soft)}
.rp-reply p{margin:0;font-size:14.5px;line-height:1.7}
.rp-two{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:14px;align-items:start}
@media(max-width:760px){.rp-two{grid-template-columns:1fr}}
.rp-dl{margin:0;display:grid;gap:0}
.rp-dl>div{display:grid;grid-template-columns:minmax(110px,38%) 1fr;gap:12px;padding:10px 0;border-block-end:1px solid var(--line-soft)}
.rp-dl>div:last-child{border-block-end:0}
.rp-dl dt{font-size:12.8px;color:var(--ink-faint)}
.rp-dl dd{margin:0;font-size:14px;font-weight:600;text-align:start;overflow-wrap:anywhere}
.rp-dl dd[dir="ltr"]{text-align:end}
.rafeeq[dir="ltr"] .rp-dl dd[dir="ltr"]{text-align:start}
.rp-dl dd small{display:block;font-weight:400}
.rp-atts{display:flex;flex-direction:column;gap:7px;margin-block-start:10px}
.rp-att{display:flex;align-items:center;gap:9px;padding:9px 12px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);text-align:start;transition:.15s;min-width:0}
.rp-att:hover{border-color:var(--accent)}
.rp-att svg{flex:none;color:var(--accent)}
.rp-att .t{font-size:13px;font-weight:600;flex:none}
.rp-att .d{font-size:12px;color:var(--ink-faint);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-inline-start:auto}
.rp-hist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.rp-hist li{display:flex;gap:11px;align-items:flex-start;position:relative;padding-block-end:15px}
.rp-hist li::before{content:"";position:absolute;inset-inline-start:5px;inset-block:14px 0;width:2px;background:var(--line)}
.rp-hist li:last-child{padding-block-end:0}
.rp-hist li:last-child::before{display:none}
.rp-hist .dot{width:12px;height:12px;border-radius:50%;background:var(--surface);border:2px solid var(--ink-faint);flex:none;margin-block-start:4px;position:relative;z-index:1}
.rp-hist li.is-approved .dot,.rp-hist li.is-closed .dot{background:var(--accent);border-color:var(--accent)}
.rp-hist li.is-stage .dot{border-color:var(--amber)}
.rp-hist li.is-cancelled .dot{border-color:var(--red)}
.rp-hist .tx{flex:1;min-width:0}
.rp-hist .l{font-size:13.5px;font-weight:600}
.rp-hist .e{font-size:12.3px;color:var(--ink-faint)}
.rp-hist .n{font-size:13px;color:var(--ink-soft);background:var(--surface-2);border:1px solid var(--line);border-radius:9px;padding:7px 10px;margin-block-start:5px;line-height:1.55}
.rp-hist time{font-size:11.8px;color:var(--ink-faint);white-space:nowrap;margin-block-start:2px}
.rp-note{margin-block-start:14px;padding-block-start:13px;border-block-start:1px solid var(--line-soft)}
.rp-note label{display:block;font-size:12.5px;font-weight:600;color:var(--ink-soft);margin-block-end:7px}
.rp-note .row{display:flex;gap:8px}
.rp-note input{flex:1;min-width:0;padding:9px 12px;border-radius:var(--r-sm);border:1px solid var(--line);background:var(--surface-2);font-size:14px}
.rp-note input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.rp-reqacts{display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin-block-start:16px}
/* Hold to confirm (ui/HoldButton.jsx): the fill sweeps from the reading edge
   while held, drains back on release, and pops once when it confirms. */
.rq-hold{position:relative;overflow:hidden;isolation:isolate;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation;
  transition:transform .16s ease,border-color .2s ease,background .2s ease}
.rq-hold__in{display:inline-flex;align-items:center;justify-content:center;gap:8px}
.rq-hold__fill{position:absolute;inset:-1px;display:flex;align-items:center;justify-content:center;pointer-events:none;
  clip-path:inset(0 100% 0 0);transition:clip-path .34s cubic-bezier(.3,.7,.4,1)}
[dir=rtl] .rq-hold__fill{clip-path:inset(0 0 0 100%)}
.rq-hold.is-holding .rq-hold__fill,.rq-hold.is-done .rq-hold__fill{clip-path:inset(0 0 0 0);transition:clip-path var(--hold-ms) cubic-bezier(.45,.05,.55,1)}
.rq-hold.is-holding{transform:scale(.97)}
.rq-hold.is-done{animation:rq-hold-pop .28s ease-out}
@keyframes rq-hold-pop{0%{transform:scale(.97)}45%{transform:scale(1.04)}100%{transform:scale(1)}}
.rq-hold--ghost{color:var(--red);border-color:color-mix(in srgb,var(--red) 40%,transparent)}
.rq-hold--ghost .rq-hold__fill{background:var(--red);color:#fff}
.rq-hold--ghost:hover,.rq-hold--ghost.is-holding,.rq-hold--ghost.is-done{border-color:var(--red)}
.rq-hold--ghost:hover:not(.is-holding):not(.is-done){background:var(--red-soft)}
.rq-hold--solid{background:var(--red);color:#fff;border-color:transparent}
.rq-hold--solid .rq-hold__fill{background:color-mix(in srgb,#000 30%,var(--red));color:#fff}
.rq-hold--round{width:30px;height:30px;flex:none;display:grid;place-items:center;border-radius:50%;cursor:pointer;
  border:1px solid var(--line);background:transparent;color:var(--ink-faint);padding:0}
.rq-hold--round .rq-hold__fill,[dir=rtl] .rq-hold--round .rq-hold__fill{background:var(--red);color:#fff;border-radius:50%;clip-path:circle(0% at 50% 50%)}
.rq-hold--round.is-holding .rq-hold__fill,.rq-hold--round.is-done .rq-hold__fill{clip-path:circle(75% at 50% 50%)}
.rq-hold--round:hover,.rq-hold--round.is-holding,.rq-hold--round.is-done{border-color:var(--red);color:var(--red)}
/* Full width in the menu, where the reset sits. */
.rq-hold--wide{width:100%}
@media (prefers-reduced-motion:reduce){.rq-hold.is-holding{transform:none}.rq-hold.is-done{animation:none}}
.rp-confirm{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13.5px;color:var(--ink-soft)}
.rp-demo{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-block-start:18px;padding:13px 15px;
  border:1px dashed var(--line);border-radius:var(--r-sm);background:var(--surface-2)}
.rp-demo b{display:block;font-size:11.5px;letter-spacing:.06em;color:var(--amber)}
.rp-demo span{font-size:13px;color:var(--ink-soft)}

/* ---- lists: tabs, filters, rows ---- */
.rp-tabs{display:flex;gap:4px;border-block-end:1px solid var(--line);margin-block-end:14px;overflow-x:auto}
.rp-tabs button{display:inline-flex;align-items:center;gap:8px;padding:10px 14px;font-size:14px;font-weight:600;color:var(--ink-faint);border-block-end:2px solid transparent;margin-block-end:-1px;white-space:nowrap}
.rp-tabs button.on{color:var(--ink);border-block-end-color:var(--accent)}
.rp-tabs .n,.rp-filters .n{font-size:11.5px;font-weight:700;color:var(--ink-faint);background:var(--surface-2);border:1px solid var(--line);border-radius:999px;padding:0 7px;font-variant-numeric:tabular-nums}
.rp-filters{display:flex;gap:7px;flex-wrap:wrap;margin-block-end:13px}
.rp-filters button{display:inline-flex;align-items:center;gap:7px;padding:7px 13px;border-radius:999px;border:1px solid var(--line);background:var(--surface);font-size:13px;font-weight:600;color:var(--ink-soft);transition:.15s}
.rp-filters button.on{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
.rp-rows{display:flex;flex-direction:column;gap:9px}
.rp-row{display:flex;align-items:center;gap:12px;width:100%;text-align:start;padding:13px 15px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface);transition:border-color .15s,transform .15s;flex-wrap:wrap}
button.rp-row:hover{border-color:var(--accent);transform:translateY(-1px)}
.rp-row>svg:last-child{color:var(--ink-faint);flex:none}
.rp-row .ic{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;flex:none;background:var(--surface-2);color:var(--ink-faint);border:1px solid var(--line)}
.rp-row .ic.s-review{background:var(--amber-soft);color:var(--amber);border-color:transparent}
.rp-row .ic.s-approved,.rp-row .ic.s-closed{background:var(--accent-soft);color:var(--accent);border-color:transparent}
.rp-row .tx{flex:1;min-width:160px;display:flex;flex-direction:column;gap:3px}
.rp-row .t{font-weight:600;font-size:14.5px}
.rp-row .t em{font-style:normal;font-weight:500;color:var(--ink-soft)}
.rp-row .d{font-size:12.3px;color:var(--ink-faint);display:flex;gap:4px 12px;flex-wrap:wrap;align-items:baseline}
.rp-row .d b{letter-spacing:.04em;color:var(--ink-soft);font-weight:600}
.rp-row .d.urgent{color:var(--amber);font-weight:600}
.rp-row .hold{color:var(--ink-soft)}

/* ---- inbox ---- */
.rp-msgs{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:9px}
.rp-msg{display:flex;gap:13px;align-items:flex-start;padding:14px 16px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface);flex-wrap:wrap}
.rp-msg.unread{background:color-mix(in srgb,var(--accent-soft) 60%,var(--surface))}
.rp-msg.urgent{border-color:color-mix(in srgb,var(--amber) 50%,transparent)}
.rp-msg .ic{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;flex:none;background:var(--surface-2);color:var(--ink-soft);border:1px solid var(--line)}
.rp-msg.k-task .ic,.rp-msg.k-update .ic{background:var(--accent-soft);color:var(--accent);border-color:transparent}
.rp-msg.k-draft .ic,.rp-msg.k-wait .ic{background:var(--amber-soft);color:var(--amber);border-color:transparent}
.rp-msg .tx{flex:1;min-width:190px}
.rp-msg .t{font-weight:700;font-size:14.5px;display:flex;gap:9px;flex-wrap:wrap;align-items:baseline}
.rp-msg .rf{font-size:11.8px;font-weight:600;color:var(--ink-faint)}
.rp-msg .from{font-size:12px;color:var(--ink-faint);margin-block-start:2px}
.rp-msg p{margin:5px 0 0;font-size:13.5px;color:var(--ink-soft);line-height:1.65;max-width:68ch}
.rp-msg .end{display:flex;flex-direction:column;align-items:flex-end;gap:8px;flex:none}
.rp-msg time{font-size:11.8px;color:var(--ink-faint)}
@media(max-width:560px){.rp-msg .end{flex-direction:row;align-items:center;width:100%;justify-content:space-between}}

/* ---- timeline ---- */
.rp-tlhead{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:16px 19px;margin-block-end:20px;box-shadow:none}
.rp-tlhead .k{font-size:11.5px;font-weight:700;letter-spacing:.05em;color:var(--accent)}
.rp-tlhead .v{font-weight:700;font-size:15.5px;margin-block-start:3px}
.rp-tlhead .s{font-size:13px;color:var(--ink-soft);margin-block-start:2px}
.rp-tlhead .count{display:flex;align-items:baseline;gap:7px;color:var(--ink-soft);font-size:13px}
.rp-tlhead .count b{font-size:28px;color:var(--accent);line-height:1}
.rp-tl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.rp-tl li{display:flex;gap:15px;align-items:flex-start;position:relative;padding-block-end:22px}
.rp-tl li::before{content:"";position:absolute;inset-inline-start:17px;inset-block:36px 0;width:2px;background:var(--line)}
.rp-tl li.is-done::before{background:var(--accent)}
.rp-tl li:last-child{padding-block-end:0}
.rp-tl li:last-child::before{display:none}
.rp-tl .node{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;flex:none;position:relative;z-index:1;
  background:var(--surface-2);color:var(--ink-faint);border:2px solid var(--line)}
.rp-tl li.is-done .node{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.rp-tl li.is-now .node{border-color:var(--accent);color:var(--accent);background:var(--surface);box-shadow:0 0 0 5px var(--accent-soft)}
.rp-tl .body{flex:1;min-width:0;padding-block-start:5px}
.rp-tl .t{font-weight:700;font-size:15px;display:flex;gap:9px;flex-wrap:wrap;align-items:center}
.rp-tl li.is-next .t{color:var(--ink-faint);font-weight:600}
.rp-tl .tag{font-size:11px;font-weight:700;border-radius:999px;padding:2px 9px;background:var(--surface-2);border:1px solid var(--line);color:var(--ink-faint)}
.rp-tl .tag.now{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.rp-tl .s{font-size:13px;color:var(--ink-soft);margin-block-start:2px}
.rp-tl .d{font-size:12.5px;color:var(--ink-faint);margin-block-start:3px;font-variant-numeric:tabular-nums}

/* ---- statement ---- */
.rp-money{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:12px;margin-block-end:18px}
@media(max-width:760px){.rp-money{grid-template-columns:1fr}}
.rp-money .rq-card,.rp-pay{padding:16px 18px;box-shadow:none}
.rp-money .big{border-color:color-mix(in srgb,var(--accent) 45%,transparent);background:var(--accent-soft)}
.rp-money .k,.rp-pay .k{font-size:12.5px;color:var(--ink-soft);font-weight:600}
.rp-money .amt,.rp-pay .amt{font-size:27px;font-weight:700;letter-spacing:-.5px;margin-block-start:3px}
.rp-money .amt.sm{font-size:21px}
.rp-money .fx,.rp-pay .fx{font-size:13px;color:var(--ink-soft)}
.rp-money .when,.rp-pay .when{display:flex;align-items:center;gap:7px;margin-block-start:10px;font-size:13px;color:var(--ink-soft);flex-wrap:wrap}
.rp-money .when svg,.rp-pay .when svg{color:var(--accent)}
.rp-ledger{border:1px solid var(--line);border-radius:var(--r-sm);overflow:hidden;background:var(--surface)}
.rp-led{display:grid;grid-template-columns:minmax(0,1fr) auto auto minmax(130px,auto);gap:14px;align-items:center;padding:13px 16px;border-block-end:1px solid var(--line-soft)}
.rp-led:last-child{border-block-end:0}
.rp-led .t{font-weight:600;font-size:14px}
.rp-led .d{font-size:12.3px;color:var(--ink-faint)}
.rp-led .dt{font-size:12.5px;color:var(--ink-soft);font-variant-numeric:tabular-nums;display:flex;flex-direction:column;gap:1px}
.rp-led .dt .hj{margin:0}
.rp-led .am{text-align:end;display:flex;flex-direction:column;font-weight:700;font-size:14px}
.rp-led .am small{font-weight:500;color:var(--accent);font-size:12.3px}
@media(max-width:640px){.rp-led{grid-template-columns:1fr auto}.rp-led .dt{grid-column:1}.rp-led .am{grid-column:1/-1;text-align:start}}
.rp-ledwrap{border-block-end:1px solid var(--line-soft)}
.rp-ledwrap:last-child{border-block-end:0}
.rp-ledwrap .rp-led{border-block-end:0}
.rp-led.tap{grid-template-columns:minmax(0,1fr) auto auto minmax(130px,auto) 18px;cursor:pointer}
.rp-led.tap:hover{background:var(--surface-2,rgba(127,127,127,.06))}
.rp-led.tap:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.rp-led-chev{color:var(--ink-faint);display:flex;transition:transform .18s}
.rp-ledwrap.on .rp-led-chev{transform:rotate(180deg)}
.rp-slip{margin:0 16px 16px;padding:16px;border:1px solid var(--line-soft);border-radius:12px;display:flex;flex-direction:column;gap:14px}
.rp-slip-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.rp-slip-head .who{font-weight:700;font-size:15px}
.rp-slip-head .dt{display:flex;gap:12px;font-size:12.5px;color:var(--ink-soft);margin-block-start:3px;font-variant-numeric:tabular-nums}
.rp-slip-net{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
.rp-slip-net>div{padding:10px 12px;border-radius:10px;background:var(--surface-2,rgba(127,127,127,.06))}
.rp-slip-net .k{font-size:12px;color:var(--ink-faint)}
.rp-slip-net .v{font-size:18px;font-weight:700;margin-block-start:2px}
.rp-slip-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px 16px;margin:0}
.rp-slip-facts dt{font-size:12px;color:var(--ink-faint)}
.rp-slip-facts dd{margin:2px 0 0;font-size:13.5px;font-weight:600}
.rp-slip-facts .wide{grid-column:1/-1;padding-block-start:10px;border-block-start:1px solid var(--line-soft)}
.rp-slip-facts small,.rp-slip-tbl small{font-weight:500;color:var(--accent)}
.rp-slip-tbl{display:flex;flex-direction:column;font-size:13px}
.rp-slip-tbl .hd,.rp-slip-tbl .rw{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1.8fr) 60px 210px;gap:12px;padding:9px 0;border-block-end:1px solid var(--line-soft);align-items:center}
.rp-slip-tbl .hd{font-size:12px;color:var(--ink-faint);font-weight:600}
.rp-slip-tbl .rw:last-child{border-block-end:0}
.rp-slip-tbl .am{text-align:end}
.rp-slip-tbl .hd span:last-child{text-align:end}
@media(max-width:640px){.rp-led.tap{grid-template-columns:1fr auto}.rp-led-chev{display:none}.rp-slip{margin:0 8px 12px;padding:12px}.rp-slip-tbl .hd{display:none}.rp-slip-tbl .rw{grid-template-columns:1fr;gap:3px}.rp-slip-tbl .rw .am{text-align:start}.rp-slip-facts{grid-template-columns:1fr 1fr}.rp-slip-tbl .rw .who{grid-column:1/-1;font-size:12px;color:var(--ink-faint)}.rp-slip-tbl .rw span:nth-child(3){display:none}}
.rp-also{margin-block-start:16px}

/* ---- services catalogue ---- */
.rp-search{display:flex;align-items:center;gap:10px;padding:4px 14px;border:1px solid var(--line);border-radius:999px;background:var(--surface);margin-block-end:16px;color:var(--ink-faint);transition:.15s}
.rp-search:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.rp-search input{flex:1;min-width:0;border:0;background:none;outline:none;padding:10px 0;font-size:15px}
.rp-search input::-webkit-search-cancel-button{display:none}
.rp-group{margin-block-end:22px}
.rp-glabel{display:flex;align-items:center;gap:9px;font-weight:700;font-size:14px;color:var(--ink-soft);margin:0 0 11px}
.rp-glabel svg{color:var(--accent)}
.rp-svcs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
@media(max-width:620px){.rp-svcs{grid-template-columns:1fr}}
.rp-svc{position:relative;display:flex;border:1px solid var(--line);border-radius:14px;background:var(--surface);transition:border-color .15s,transform .15s}
.rp-svc:hover:not(.locked){border-color:var(--accent);transform:translateY(-2px)}
.rp-svc .main{flex:1;min-width:0;display:flex;gap:12px;align-items:flex-start;text-align:start;padding:14px 15px;padding-inline-end:6px;border-radius:14px}
.rp-svc .ic{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;flex:none;background:var(--accent-soft);color:var(--accent)}
.rp-svc .tx{display:flex;flex-direction:column;gap:3px;min-width:0}
.rp-svc .nm{font-weight:700;font-size:14.8px;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
.rp-svc .nm em{font-style:normal;font-size:10.5px;font-weight:700;letter-spacing:.04em;color:var(--ink-faint);border:1px solid var(--line);border-radius:999px;padding:0 7px}
.rp-svc .ds{font-size:12.6px;color:var(--ink-faint);line-height:1.5;display:flex;gap:5px;align-items:baseline}
.rp-svc .ds svg{flex:none;position:relative;top:1px}
.rp-svc .dr{font-size:11.8px;font-weight:600;color:var(--amber);display:inline-flex;align-items:center;gap:5px}
.rp-svc.locked{opacity:.62}
.rp-svc.locked .main{cursor:not-allowed}
.rp-svc.locked .ic{background:var(--surface-2);color:var(--ink-faint)}
.rp-svc .star{width:38px;display:grid;place-items:center;color:var(--ink-faint);border-radius:0 14px 14px 0;flex:none;opacity:.55;transition:.15s}
.rafeeq[dir="rtl"] .rp-svc .star{border-radius:14px 0 0 14px}
.rp-svc .star:hover{opacity:1;color:var(--amber)}
.rp-svc .star.on{opacity:1;color:var(--amber)}
.rp-svc .star.on svg{fill:currentColor}

/* ---- chrome: inbox bell ---- */
.rp-bell{position:relative}
.rp-dot{position:absolute;inset-block-start:-5px;inset-inline-end:-5px;min-width:18px;height:18px;padding-inline:4px;border-radius:999px;display:grid;place-items:center;
  background:var(--accent);color:var(--on-accent);font-size:10.5px;font-weight:700;border:2px solid var(--bg);font-variant-numeric:tabular-nums}

/* ---- dashboard ---- */
.rp-dashtop{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:12px;align-items:stretch}
/* customisable home: a two-column grid of widgets; wide ones span the row */
.rp-dash-bar{display:flex;justify-content:flex-end;margin-block-end:10px}
.rp-wgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:stretch}
.rp-wcell{min-width:0;display:flex;flex-direction:column}
.rp-wcell>*{flex:1}
.rp-wcell.wide{grid-column:1/-1}
@media(max-width:760px){.rp-wgrid{grid-template-columns:1fr}}
.rp-wcell .rq-dash-label{margin-block-start:4px}
.rp-wg{padding:16px 18px;box-shadow:none;display:flex;flex-direction:column;gap:4px}
.rp-wg .k{font-size:12.5px;color:var(--ink-soft);font-weight:600}
.rp-wg .big{font-size:18px;font-weight:700;line-height:1.3}
.rp-wg .sub{font-size:13px;color:var(--ink-soft);line-height:1.5}
.rp-wg .acts{display:flex;flex-wrap:wrap;gap:8px;margin-block-start:auto;padding-block-start:12px}
.rp-wg-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin:10px 0 0}
.rp-wg-facts dt{font-size:12px;color:var(--ink-soft)}
.rp-wg-facts dd{margin:2px 0 0;font-weight:600;font-size:14px}
.rp-wg-tl{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:9px}
.rp-wg-tl li{display:flex;align-items:center;gap:10px;font-size:13.5px}
.rp-wg-tl .dot{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--surface-2);color:var(--accent);flex:none}
.rp-wg-tl li.now .dot,.rp-wg-tl li.next .dot{color:var(--ink-faint)}
.rp-wg-tl .t{flex:1;min-width:0}
.rp-wg-tl .d{font-size:12.5px;color:var(--ink-soft)}
.rp-cust{padding:16px 18px;margin-block-end:14px;box-shadow:none}
.rp-cust .hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-block-end:6px}
.rp-cust .hd h2{font-size:17px;margin:0}
.rp-cust-list{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}
.rp-cust-list li{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2)}
.rp-cust-list li.off{opacity:.6}
.rp-cust-list li{justify-content:flex-start}
.rp-cust-list li .rp-cust-on{flex:1;min-width:0}
.rp-cust-list li.drag{border-color:var(--accent);box-shadow:0 6px 18px rgba(0,0,0,.25);position:relative;z-index:1}
.rp-grip{display:grid;place-items:center;width:26px;height:30px;margin-inline-start:-4px;color:var(--ink-faint);cursor:grab;touch-action:none;border-radius:6px;flex:none;user-select:none}
.rp-grip:hover{color:var(--ink);background:rgba(127,127,127,.12)}
.rp-cust-list li.drag .rp-grip{cursor:grabbing;color:var(--accent)}
.rp-cust-on{display:flex;align-items:center;gap:9px;cursor:pointer;font-size:14px}
.rp-cust-on input{accent-color:var(--accent);width:16px;height:16px}
.rp-cust-mv{display:flex;gap:4px}
.rp-cust-mv button{width:30px;height:30px;display:grid;place-items:center;border:1px solid var(--line);border-radius:8px;background:none;color:var(--ink-soft);cursor:pointer}
.rp-cust-mv button:first-child svg{transform:rotate(180deg)}
.rp-cust-mv button:disabled{opacity:.35;cursor:default}
.rp-cust-mv button.rm svg{transform:none}
.rp-cust-pinlist .rp-cust-on{display:flex;align-items:center;gap:8px;min-width:0}
.rp-cust-h{font-size:14px;margin:16px 0 8px}
.rp-cust-pins{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.rp-pin{display:inline-flex;align-items:center;gap:6px;padding:6px 8px 6px 12px;border:1px solid var(--line);border-radius:999px;font-size:13px;background:var(--surface-2)}
.rp-pin button{border:0;background:none;color:var(--ink-soft);cursor:pointer;display:grid;place-items:center;padding:2px}
.rp-cust-pins select{padding:7px 10px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--surface-2);color:var(--ink);font:inherit;font-size:13px}
@media(max-width:760px){.rp-dashtop{grid-template-columns:1fr}}
.rp-needs{padding:16px 18px;box-shadow:none}
.rp-needs .hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-block-end:10px}
.rp-needs h2{font-size:16px;margin:0}
.rp-needs ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.rp-needs li{display:flex;gap:11px;align-items:center;padding:10px 0;border-block-start:1px solid var(--line-soft);flex-wrap:wrap}
.rp-needs li:first-child{border-block-start:0}
.rp-needs .ic{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;flex:none;background:var(--accent-soft);color:var(--accent)}
.rp-needs .ic.urgent{background:var(--amber-soft);color:var(--amber)}
.rp-needs .tx{flex:1;min-width:160px}
.rp-needs .t{font-weight:600;font-size:14px}
.rp-needs .d{font-size:12.5px;color:var(--ink-faint);line-height:1.5}
.rp-needs .calm{display:flex;gap:10px;align-items:center;color:var(--ink-soft);font-size:14px;padding-block:8px}
.rp-needs .calm svg{color:var(--accent);flex:none}
.rp-pay{display:flex;flex-direction:column;align-items:flex-start;border-color:color-mix(in srgb,var(--accent) 45%,transparent);background:var(--accent-soft)}
.rp-pay .rq-btn{margin-block-start:auto;padding-block-start:8px;margin-block-start:12px}
.rq-dash-label.rp-between .lnk{font-size:12.5px}

/* ---- home: the services entry beside the journey ---- */
.rp-beside{display:flex;align-items:center;gap:14px;width:100%;text-align:start;margin-block-start:18px;padding:15px 18px;border:1px solid var(--line);border-radius:var(--r);background:var(--surface);transition:border-color .15s,transform .15s}
.rp-beside:hover{border-color:var(--accent);transform:translateY(-2px)}
.rp-beside .ic{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;flex:none;background:var(--accent-soft);color:var(--accent)}
.rp-beside .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.rp-beside .t{font-weight:700;font-size:15.5px}
.rp-beside .d{font-size:13px;color:var(--ink-soft);line-height:1.55}
.rp-beside>svg{color:var(--ink-faint);flex:none}

.rq-fsvc .st small{display:block;font-size:12px;color:var(--ink-faint);font-weight:500;line-height:1.45;margin-block-start:1px}
.rq-fsvc .st .rq-progress{display:block;margin-block-start:7px;max-width:180px}
.rq-fsvc:disabled{cursor:not-allowed}
.rq-rt-card .ds.go{display:inline-flex;align-items:center;gap:5px;color:var(--accent);font-weight:600}

/* services that go with a journey step — shown inside the expanded tile */
.rq-step-svcs{margin-block-start:20px;padding-block-start:16px;border-block-start:1px solid var(--line-soft)}
.rq-step-svcs .k{font-size:12px;font-weight:700;letter-spacing:.04em;color:var(--ink-faint);margin-block-end:10px}
.rq-step-detail .rq-step-svcs .rq-btn{margin-block-start:0}
@keyframes rqfrise{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}
.rp-void{color:var(--red)!important;border-color:color-mix(in srgb,var(--red) 45%,transparent)!important}
/* the file is closed (nomination withdrawn / decision cancelled) */
.rp-history{margin-block-start:26px;display:flex;flex-direction:column;gap:22px}
.rp-history .rp-label{margin-block-start:0}
.rp-history-box{min-height:96px;border:1px dashed var(--line);border-radius:var(--r);background:var(--surface)}
.rp-history-list{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:var(--r);background:var(--surface)}
.rp-history-list li{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:14px 16px}
.rp-history-act{flex-basis:100%;justify-content:center}
.rp-history-list li+li{border-top:1px solid var(--line)}
.rp-history-list .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.rp-history-list .tx span{font-size:13.5px;color:var(--ink-soft)}
.rp-history-list .st{font-size:13px;font-weight:700;color:var(--ink-faint)}
.rp-history-list .st.complete{color:var(--accent)}
.rp-history-list .st.incomplete{color:var(--amber)}
.rp-history-list .st.dismissed{color:var(--red)}
.rp-history-none{min-height:0;padding:14px 16px;border-style:solid;font-size:14px;color:var(--ink-faint)}
.rp-history .rq-btn[disabled]{opacity:.55;cursor:not-allowed}
.rp-closed{margin-block-start:26px;padding:clamp(22px,4vw,34px);border:1px solid color-mix(in srgb,var(--red) 35%,var(--line));border-radius:var(--r);background:var(--surface);
  display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.rp-closed .ic{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:var(--red-soft);color:var(--red)}
.rp-closed h2{font-size:clamp(19px,2.6vw,23px);margin:4px 0 0}
.rp-closed p{margin:0;color:var(--ink-soft);font-size:14.5px;line-height:1.7;max-width:66ch}
.rp-closed .row{display:flex;gap:9px;flex-wrap:wrap;margin-block-start:8px}
/* scholarship-state banner (ended / payments paused) */
.rp-state{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;margin-block-end:14px;border-radius:var(--r-sm);border:1px solid color-mix(in srgb,var(--amber) 45%,transparent);background:var(--amber-soft);font-size:14px;line-height:1.6}
.rp-state svg{color:var(--amber);flex:none;margin-block-start:3px}
.rp-state b{display:block}
.rp-state span{color:var(--ink-soft);font-size:13.3px}
/* a request that can't be filed twice */
.rp-block{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 16px;margin-block-end:14px;border-radius:var(--r-sm);border:1px solid color-mix(in srgb,var(--amber) 50%,transparent);background:var(--amber-soft)}
.rp-block svg{color:var(--amber);flex:none}
.rp-block .tx{flex:1;min-width:200px;font-size:14px;line-height:1.6}
.rp-block .tx b{display:block}
.rp-block .tx span{color:var(--ink-soft);font-size:13.2px}
.rp-then{display:flex;gap:9px;align-items:flex-start;margin-block-start:12px;padding-block-start:11px;border-block-start:1px solid var(--line);font-size:13.3px;color:var(--ink-soft);line-height:1.6}
.rp-then svg{flex:none;color:var(--accent);margin-block-start:3px}
.rp-then b{color:var(--ink)}
.rp-changed{padding:16px 18px;margin-block-end:14px;box-shadow:none;border-color:color-mix(in srgb,var(--accent) 45%,transparent)}
.rp-changed ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.rp-changed li{display:flex;gap:9px;align-items:flex-start;font-size:14px;line-height:1.6}
.rp-changed li svg{flex:none;color:var(--accent);margin-block-start:4px}
.rp-svc .busy{font-size:11.8px;font-weight:600;color:var(--amber);display:inline-flex;align-items:center;gap:5px}

/* ---- conversations ---- */
.rafeeq .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.rp-ask{padding:clamp(16px,3vw,22px);box-shadow:none}
.rp-topics{display:flex;gap:8px;flex-wrap:wrap}
.rp-topics button{display:inline-flex;align-items:center;gap:8px;padding:9px 15px;border-radius:999px;border:1px solid var(--line);background:var(--surface-2);
  font-size:14px;font-weight:600;color:var(--ink-soft);transition:.15s}
.rp-topics button:hover{border-color:color-mix(in srgb,var(--accent) 55%,var(--line))}
.rp-topics button.on{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.rp-aboutpick{margin-block-start:14px;display:flex;flex-direction:column;gap:8px}
.rp-aboutpick>span{font-size:12.5px;font-weight:600;color:var(--ink-faint)}
.rp-chip .mono{font-size:11.5px;opacity:.8;letter-spacing:.03em}
.rp-answers{margin-block-start:16px;border:1px solid color-mix(in srgb,var(--accent) 35%,transparent);background:var(--accent-soft);border-radius:var(--r-sm);padding:13px 14px;display:flex;flex-direction:column;gap:9px}
.rp-answers .k{font-size:11.5px;font-weight:700;letter-spacing:.05em;color:var(--accent);display:flex;align-items:center;gap:7px}
.rp-answer{display:flex;gap:11px;align-items:center;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.rp-answer .ic{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;flex:none;background:var(--accent-soft);color:var(--accent)}
.rp-answer .tx{flex:1;min-width:170px}
.rp-answer .t{font-weight:700;font-size:14px}
.rp-answer .d{font-size:12.8px;color:var(--ink-soft);line-height:1.5}
.rp-compose{margin-block-start:16px;display:flex;flex-direction:column;gap:8px}
.rp-compose label{font-size:13.5px;font-weight:600;color:var(--ink-soft);display:flex;gap:10px;flex-wrap:wrap;align-items:baseline}
.rp-compose label small{font-size:12px;font-weight:500;color:var(--ink-faint)}
.rp-compose .row,.rp-reply-box .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
.rp-compose .hint{margin-inline-end:auto;font-size:12.5px;color:var(--amber);display:inline-flex;gap:6px;align-items:center}
.rp-reply-box .sp{flex:1}
.rp-throw .when{font-size:11.8px;color:var(--ink-faint);white-space:nowrap}
.rp-throw.unread{border-inline-start:3px solid var(--accent)}
.rp-row .d.pre{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:52ch}
.rp-thhead{display:flex;gap:13px;align-items:center;flex-wrap:wrap;margin-block-end:14px}
.rp-thhead .ic{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;flex:none;background:var(--accent-soft);color:var(--accent)}
.rp-thhead .tx{flex:1;min-width:160px}
.rp-thhead h1{font-size:clamp(20px,2.8vw,24px);margin:0}
.rp-thhead .meta{font-size:13px;color:var(--ink-soft)}
.rp-aboutchip{display:inline-flex;align-items:center;gap:8px;padding:7px 13px;border-radius:999px;border:1px solid var(--line);background:var(--surface);font-size:13px;font-weight:600;color:var(--ink-soft);transition:.15s}
.rp-aboutchip:hover{border-color:var(--accent);color:var(--accent)}
.rp-aboutchip .mono{letter-spacing:.03em}
.rp-chat{padding:clamp(14px,3vw,20px);box-shadow:none;display:flex;flex-direction:column;gap:14px}
.rp-bubbles{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
.rp-bubbles li{display:flex;flex-direction:column;gap:4px;max-width:min(78%,560px)}
.rp-bubbles .b{padding:11px 14px;border-radius:16px;font-size:14.5px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
.rp-bubbles time{font-size:11.5px;color:var(--ink-faint);padding-inline:6px}
.rp-bubbles li.from-me{align-self:flex-end;align-items:flex-end}
.rp-bubbles li.from-me .b{background:var(--accent);color:var(--on-accent);border-end-end-radius:5px}
.rp-bubbles li.from-sup{align-self:flex-start}
.rp-bubbles li.from-sup .b{background:var(--surface-2);border:1px solid var(--line);border-end-start-radius:5px}
.rp-bubbles li.sys{align-self:center;max-width:100%;flex-direction:row;align-items:center;gap:7px;font-size:12.5px;color:var(--ink-faint);text-align:center;padding:4px 10px}
.rp-bubbles li.sys.ok{color:var(--accent)}
.rp-reply-box{display:flex;flex-direction:column;gap:8px;padding-block-start:14px;border-block-start:1px solid var(--line-soft)}
.rp-card .ds.busy{display:inline-flex;align-items:center;gap:5px;color:var(--amber);font-weight:600}
.rp-pay.off,.rp-money .big.off{background:var(--surface);border-color:var(--line)}
.rp-pay .amt.sm{font-size:19px}
.rp-pay.off .fx,.rp-money .big.off .fx{line-height:1.55}

/* ---- mobile usability (phones only; desktop unchanged) ----------------------
   Audit 2026-11-21: tap targets under ~44px, inputs under 16px (iOS zooms the
   page on focus), Haa covering the menu and the last line of a page, profile
   headers squeezing their badge, and the statement tabs running off screen. */
.rq-dclose{margin-inline-start:auto;display:grid;place-items:center;width:36px;height:36px;border-radius:10px;color:var(--ink-faint)}
.rq-dclose:hover{color:var(--ink);background:var(--surface-2)}
@media (max-width:760px){
  /* Type 16px into anything, so iOS doesn't zoom in on focus. */
  .rafeeq input:not([type=checkbox]):not([type=radio]):not([type=range]),.rafeeq textarea,.rafeeq select,
  .rafeeq .rq-date-in,.rafeeq .rq-combo>input,.rafeeq .rq-ib>.rq-date .rq-date-in{font-size:16px}

  /* Tap targets: at least 44px tall for anything a thumb presses. */
  .rafeeq .rq-btn,.rafeeq .rp-sm{min-height:44px}
  .rp-filters button{min-height:40px;padding-inline:14px}
  .rp-tabs button{min-height:46px}
  .rq-radio{min-height:44px}
  .rq-seg button{min-height:40px}
  .rq-dclose{width:44px;height:44px;margin-inline-end:-8px}
  .rafeeq .lnk{min-height:40px;padding-inline:6px;margin-inline:-6px}
  .rq-date-x,.rq-date-cal{width:40px;height:40px}
  .rp-also button{min-height:44px}
  .rp-chip{min-height:40px}
  .rp-seg button,.rp-topics button{min-height:44px}
  .rq-combo-caret{width:36px;height:36px}

  /* Haa sits above everything: keep it off the open menu, and leave room
     under each page so it never covers the last line or button. */
  body:has(.rq-drawer) .haa-mini{visibility:hidden}
  .rp-page{padding-block-end:84px}

  /* Profile section headers: title on top, its badge under it, chevron at
     the end; the "corrected via Absher" note wraps instead of overflowing. */
  .rq-acc-h{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:10px;row-gap:5px}
  .rq-acc-h .tt{grid-column:1;grid-row:1}
  .rq-acc-h .rq-vbadge{grid-column:1 / -1;grid-row:2;justify-self:start;white-space:normal;max-width:100%;
    border-radius:8px;padding:5px 10px;line-height:1.4;align-items:flex-start;gap:6px}
  .rq-acc-h .rq-vbadge svg{flex:none;margin-block-start:2px}
  .rq-seg-note{line-height:1.45;padding-inline:15px;margin-block-start:-4px}
  .rq-acc-h .cv{grid-column:2;grid-row:1}
  .rq-seg-note{flex:1 1 100%;white-space:normal}

  /* Two tabs share the width instead of scrolling sideways. */
  .rp-tabs{overflow-x:visible}
  .rp-tabs button{flex:1 1 0;justify-content:center;text-align:center;white-space:normal;padding-inline:8px}

  /* Nothing under 12px. */
  .rafeeq .hj{font-size:12px}
  .rq-issuer-tag,.rp-lb .opt,.rq-vbadge{font-size:12px}
}
`;
