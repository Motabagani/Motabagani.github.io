// Campus photos, university marks and flags, ported from the web app's
// src/rafeeq/lib/logos.js. Photos are bundled (static requires for Metro);
// favicons and flags load from the same services the web uses.
type Src = number | { uri: string };

import { UNIS } from '@/content/award';

const UNI_CAMPUS: Record<string, Src> = {
  "Harvard University": require('@/assets/campus/harvard-widener.jpg'),
  "Stanford University": require('@/assets/campus/stanford-sign.jpg'),
  "Massachusetts Institute of Technology": require('@/assets/campus/mit-dome.jpg'),
  "University of Cambridge": require('@/assets/campus/cambridge.jpg'),
  "University of California Berkeley": require('@/assets/campus/berkeley-sign.jpg'),
  "University of Oxford": require('@/assets/campus/oxford-sign.jpg'),
  "Princeton University": require('@/assets/campus/princeton-gate.jpg'),
  "Columbia University": require('@/assets/campus/columbia.jpg'),
  "California Institute of Technology": require('@/assets/campus/caltech-v2.jpg'),
  "University of Chicago": require('@/assets/campus/uchicago-sign.jpg'),
  "Yale University": require('@/assets/campus/yale-sign.jpg'),
  "Cornell University": require('@/assets/campus/cornell-sign.jpg'),
  "UCL": require('@/assets/campus/ucl.jpg'),
  "University of Pennsylvania": require('@/assets/campus/upenn-sign.jpg'),
  "University of California Los Angeles": require('@/assets/campus/ucla.jpg'),
  "University of Washington": require('@/assets/campus/uw-sign.jpg'),
  "Tsinghua University": require('@/assets/campus/tsinghua-sign.jpg'),
  "Johns Hopkins University": require('@/assets/campus/jhu-sign.jpg'),
  "ETH Zurich": require('@/assets/campus/ethz-v2.jpg'),
  "Peking University": require('@/assets/campus/pku-sign.jpg'),
  "University of Toronto": require('@/assets/campus/toronto-sign.jpg'),
  "Imperial College London": require('@/assets/campus/imperial.jpg'),
  "National University of Singapore": require('@/assets/campus/nus-sign.jpg'),
  "Carnegie Mellon University": require('@/assets/campus/cmu-v2.jpg'),
  "University of Michigan Ann Arbor": require('@/assets/campus/umich.jpg'),
  "University of Tokyo": require('@/assets/campus/tokyo-sign.jpg'),
  "Université Paris Saclay": require('@/assets/campus/parissaclay.jpg'),
  "University of California San Diego": require('@/assets/campus/ucsd.jpg'),
  "Zhejiang University": require('@/assets/campus/zhejiang.jpg'),
  "Washington University in St Louis": require('@/assets/campus/wustl.jpg'),
  "New York University": require('@/assets/campus/nyu-flag.jpg'),
  "University of Illinois Urbana-Champaign": require('@/assets/campus/uiuc-sign.jpg'),
  "Penn State University": require('@/assets/campus/psu-lion.jpg'),
};
const CAMPUS_DEFAULT = require('@/assets/campus/uw.jpg');

/* Photos used under a licence that asks for credit (exact web strings). */
export const CAMPUS_CREDITS: Record<string, string> = {
  "Penn State University": "Nittany Lion Shrine, photo: Brandon Collica / Onward State",
  "Carnegie Mellon University": "Hamerschlag Hall, photo: Dllu, CC BY-SA 4.0 (Wikimedia Commons)",
  "ETH Zurich": "ETH main building, photo: Leonhard Lenz, CC0 (Wikimedia Commons)",
  "California Institute of Technology": "Millikan Library, photo: Canon.vs.nikon, CC BY-SA 3.0 (Wikimedia Commons)",
  "Massachusetts Institute of Technology": "MIT Great Dome, photo: Christopher Harting",
  "Yale University": "Porter Gate, photo: Kenneth C. Zirkel, CC BY-SA 4.0 (Wikimedia Commons)",
  "Peking University": "West Gate, photo: 維基小霸王, CC BY-SA 3.0 (Wikimedia Commons)",
  "University of Illinois Urbana-Champaign": "Campus entrance marker, Wright Street, photo: Beyond My Ken, CC BY-SA 4.0 (Wikimedia Commons)",
  "University of Oxford": "Robert Hooke Building sign, photo: Tabraiz Feham, CC BY 3.0 (Wikimedia Commons)",
  "Tsinghua University": "Former main gate, photo: そらみみ (Soramimi), CC BY-SA 4.0 (Wikimedia Commons)",
  "Johns Hopkins University": "East Gate, Homewood campus, photo: Tingtingou, CC BY-SA 4.0 (Wikimedia Commons)",
  "University of California Berkeley": "Campus entrance sign, photo: Mizzlbrd, CC BY-SA 4.0 (Wikimedia Commons)",
  "Cornell University": "Campus entrance sign, photo: 颐园居, CC BY-SA 4.0 (Wikimedia Commons)",
  "University of Pennsylvania": "Campus sign, photo: 颐园居, CC BY-SA 4.0 (Wikimedia Commons)",
  "University of Toronto": "Campus sign, photo: Maksim Sokolov (maxergon.com), CC BY-SA 4.0 (Wikimedia Commons)",
  "University of Tokyo": "Hongo campus main gate, photo: Kitadake3193, CC BY-SA 3.0 (Wikimedia Commons)",
  "Stanford University": "Palm Drive entrance, photo: Suiren2022, CC BY-SA 4.0 (Wikimedia Commons)",
  "University of Washington": "The W, Memorial Way, photo: Meganp, CC BY-SA 3.0 (Wikimedia Commons)",
  "National University of Singapore": "Entrance A, photo: RFNirmala, CC BY 4.0 (Wikimedia Commons)",
};

/* Where to centre a campus photo when the banner crops it (web cityFocus). */
const UNI_CAMPUS_FOCUS: Record<string, { left: string; top: string }> = {
  'New York University': { left: '18%', top: '50%' },
  'University of Cambridge': { left: '50%', top: '55%' },
  'Princeton University': { left: '50%', top: '30%' },
};

export const campusOf = (uniEn?: string) => (uniEn && UNI_CAMPUS[uniEn]) || CAMPUS_DEFAULT;

/* Photos that are dark where the app bar sits (the top band of the hero crop,
   mean luminance under 128 of 255). The bar over them uses the bright logo and
   light text; every other photo, the default included, gets the dark ones. */
const DARK_TOP = new Set([
  'University of California Berkeley',
  'Harvard University',
  'Johns Hopkins University',
  'Massachusetts Institute of Technology',
  'New York University',
  'University of Oxford',
  'Princeton University',
  'Penn State University',
  'University of Tokyo',
  'University of Chicago',
  'University of Illinois Urbana-Champaign',
  'University of Pennsylvania',
  'University of Washington',
  'Zhejiang University',
]);
export const campusTone = (uniEn?: string): 'dark' | 'light' => (uniEn && DARK_TOP.has(uniEn) ? 'dark' : 'light');
export const campusFocus = (uniEn?: string) => (uniEn && UNI_CAMPUS_FOCUS[uniEn]) || { left: '50%', top: '50%' };

const UNI_DOMAINS: Record<string, string> = {
  "Princeton University": "princeton.edu",
  "Carnegie Mellon University": "cmu.edu",
  "Penn State University": "psu.edu",
  "Harvard University": "harvard.edu",
  "Stanford University": "stanford.edu",
  "Massachusetts Institute of Technology": "mit.edu",
  "University of Cambridge": "cam.ac.uk",
  "University of California Berkeley": "berkeley.edu",
  "University of Oxford": "ox.ac.uk",
  "Columbia University": "columbia.edu",
  "California Institute of Technology": "caltech.edu",
  "University of Chicago": "uchicago.edu",
  "Yale University": "yale.edu",
  "Cornell University": "cornell.edu",
  "UCL": "ucl.ac.uk",
  "University of Pennsylvania": "upenn.edu",
  "University of California Los Angeles": "ucla.edu",
  "University of Washington": "washington.edu",
  "Tsinghua University": "tsinghua.edu.cn",
  "Johns Hopkins University": "jhu.edu",
  "ETH Zurich": "ethz.ch",
  "Peking University": "pku.edu.cn",
  "University of Toronto": "utoronto.ca",
  "Imperial College London": "imperial.ac.uk",
  "National University of Singapore": "nus.edu.sg",
  "University of Michigan Ann Arbor": "umich.edu",
  "University of Tokyo": "u-tokyo.ac.jp",
  "Université Paris Saclay": "universite-paris-saclay.fr",
  "University of California San Diego": "ucsd.edu",
  "Zhejiang University": "zju.edu.cn",
  "Washington University in St Louis": "wustl.edu",
  "New York University": "nyu.edu",
  "University of Illinois Urbana-Champaign": "illinois.edu",
};

// Curated white wordmarks that suit the dark theme; everything else uses the
// university's own favicon, as on the web.
const WHITE: { m: string[]; src: Src }[] = [
  { m: ['new york', 'نيويورك', 'nyu'], src: require('@/assets/logos/nyu_logo.png') },
  { m: ['carnegie', 'كارنيجي', 'cmu'], src: require('@/assets/logos/cmu-white.png') },
  { m: ['illinois', 'urbana', 'إلينوي'], src: require('@/assets/logos/uiuc-white.png') },
];
export function uniLogo(uni?: { en: string; ar: string }): { src: Src; local: boolean } | null {
  if (!uni) return null;
  const hay = uni.en.toLowerCase() + ' ' + (uni.ar || '');
  const w = WHITE.find((x) => x.m.some((s) => hay.includes(s)));
  if (w) return { src: w.src, local: true };
  const dom = UNI_DOMAINS[uni.en];
  return dom ? { src: { uri: `https://www.google.com/s2/favicons?domain=${dom}&sz=128` }, local: false } : null;
}

export const SCHOLARSHIP_MARK = require('@/assets/logos/scholarship-white.png');

// The study country's code, from the university (the saved award predates codes).
export const countryCodeOf = (uniEn?: string) => UNIS.find((u) => u.en === uniEn)?.c;

// Flag image (flagcdn PNG; the web uses its SVGs, which RN can't load directly).
export function flagUri(code?: string) {
  if (!code) return null;
  const c = code.toLowerCase() === 'uk' ? 'gb' : code.toLowerCase();
  return { uri: `https://flagcdn.com/w80/${c}.png` };
}
