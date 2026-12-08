// University marks and country flags, for everywhere a university or country
// appears — account creation, home, dashboard. Flags come from flagcdn; logos
// are the university's own mark via a favicon service (Clearbit is dead), except
// where we have a curated white wordmark that matches the dark theme.

const WHITE = [
  { m: ["new york", "نيويورك", "nyu"], src: "/images/nyu_logo.png" },   // NYU's own purple square
  { m: ["carnegie", "كارنيجي", "cmu"], src: "/images/cmu-white.png" },
  { m: ["illinois", "urbana", "إلينوي"], src: "/images/uiuc-white.png" },
];

// Every approved (Ruwad) university → its domain, plus the demo ones.
export const UNI_DOMAINS = {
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

export function uniLogo(uni) {
  if (!uni) return null;
  const en = uni.en || "";
  const hay = en.toLowerCase() + " " + (uni.ar || "");
  const w = WHITE.find((x) => x.m.some((s) => hay.includes(s)));
  if (w) return w.src;
  const dom = UNI_DOMAINS[en];
  return dom ? `https://www.google.com/s2/favicons?domain=${dom}&sz=128` : null;
}

// The country's ISO-ish code from whatever the caller has.
export function countryCode(country) {
  if (!country) return null;
  if (country.c) return country.c.toUpperCase();
  if (country.flag) {
    const ri = [...country.flag].map((c) => c.codePointAt(0)).filter((c) => c >= 0x1f1e6 && c <= 0x1f1ff);
    if (ri.length >= 2) return ri.slice(0, 2).map((c) => String.fromCharCode(65 + (c - 0x1f1e6))).join("");
  }
  return null;
}

// The greeting banner: the student's own campus, shown by a recognisable
// landmark of that university. Photos are bundled locally (public/images/campus)
// so they load under the app's strict img-src 'self' CSP — an external image
// host would be blocked in production. Each is a clearly-identifiable building
// (Stanford Oval, MIT Dome, Oxford's Radcliffe Camera, …), sourced from freely
// licensed Wikimedia Commons originals. Keys match the approved-university names.
const UNI_CAMPUS = {
  "Harvard University": "/images/campus/harvard-widener.jpg",
  "Stanford University": "/images/campus/stanford-sign.jpg",
  "Massachusetts Institute of Technology": "/images/campus/mit-dome.jpg",
  "University of Cambridge": "/images/campus/cambridge.jpg",
  "University of California Berkeley": "/images/campus/berkeley-sign.jpg",
  "University of Oxford": "/images/campus/oxford-sign.jpg",
  "Princeton University": "/images/campus/princeton-gate.jpg",
  "Columbia University": "/images/campus/columbia.jpg",
  "California Institute of Technology": "/images/campus/caltech-v2.jpg",
  "University of Chicago": "/images/campus/uchicago-sign.jpg",
  "Yale University": "/images/campus/yale-sign.jpg",
  "Cornell University": "/images/campus/cornell-sign.jpg",
  "UCL": "/images/campus/ucl.jpg",
  "University of Pennsylvania": "/images/campus/upenn-sign.jpg",
  "University of California Los Angeles": "/images/campus/ucla.jpg",
  "University of Washington": "/images/campus/uw-sign.jpg",
  "Tsinghua University": "/images/campus/tsinghua-sign.jpg",
  "Johns Hopkins University": "/images/campus/jhu-sign.jpg",
  "ETH Zurich": "/images/campus/ethz-v2.jpg",
  "Peking University": "/images/campus/pku-sign.jpg",
  "University of Toronto": "/images/campus/toronto-sign.jpg",
  "Imperial College London": "/images/campus/imperial.jpg",
  "National University of Singapore": "/images/campus/nus-sign.jpg",
  "Carnegie Mellon University": "/images/campus/cmu-v2.jpg",
  "University of Michigan Ann Arbor": "/images/campus/umich.jpg",
  "University of Tokyo": "/images/campus/tokyo-sign.jpg",
  "Université Paris Saclay": "/images/campus/parissaclay.jpg",
  "University of California San Diego": "/images/campus/ucsd.jpg",
  "Zhejiang University": "/images/campus/zhejiang.jpg",
  "Washington University in St Louis": "/images/campus/wustl.jpg",
  "New York University": "/images/campus/nyu-flag.jpg",
  "University of Illinois Urbana-Champaign": "/images/campus/uiuc-sign.jpg",
  "Penn State University": "/images/campus/psu-lion.jpg",
};
/* Photos used under a licence that asks for credit, shown on the banner. */
export const CAMPUS_CREDITS = {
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
// Every approved university is covered above; this only guards an unknown name.
const CAMPUS_DEFAULT = "/images/campus/uw.jpg";
/* Where to centre a campus photo when a wide banner crops it. */
const UNI_CAMPUS_FOCUS = {
  "New York University": "18% center",   // the flag is on the left
  "University of Cambridge": "center 55%",
  "Princeton University": "center 30%",   // the crest on the gate
};
export const cityFocus = (uni) => (uni && UNI_CAMPUS_FOCUS[uni.en]) || "center";
export function cityBg(uni, country) {
  const en = uni && uni.en;
  return (en && UNI_CAMPUS[en]) || CAMPUS_DEFAULT;
}

// Flag works from an ISO code (e.g. "US", "UK"), a country object with `c`, or
// one with a `flag` emoji — whichever the caller has.
const ISO_FIX = { uk: "gb" };
export function flagSrc(country) {
  if (!country) return null;
  let code = typeof country === "string" ? country : country.c;
  if (!code && country.flag) {
    const ri = [...country.flag].map((c) => c.codePointAt(0)).filter((c) => c >= 0x1f1e6 && c <= 0x1f1ff);
    if (ri.length >= 2) code = ri.slice(0, 2).map((c) => String.fromCharCode(97 + (c - 0x1f1e6))).join("");
  }
  if (!code) return null;
  code = code.toLowerCase();
  code = ISO_FIX[code] || code;
  return `https://flagcdn.com/${code}.svg`;
}
