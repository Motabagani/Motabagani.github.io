/* Finds a Rafeeq verification code in a camera frame, a photo or a PDF, so
   the verify page can check a document without the person scanning it with
   another app. Everything happens in the browser: nothing is uploaded.

   QR decoding uses the browser's own BarcodeDetector where there is one
   (Chrome, Android) and otherwise jsQR, loaded only when it's needed (Safari,
   iPhone). A PDF isn't rendered at all: documents issued since this was added
   carry their verify link in the file's metadata, and older ones draw their
   QR code as vector squares, which are read straight from the file and put
   back together. */

const MARK = "/rafeeq/verify#";
const TOKEN = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

/* The token from a verify link (or a bare token). Null for anything else. */
export function tokenFromText(s) {
  if (!s) return null;
  const str = String(s).trim();
  const i = str.indexOf(MARK);
  const t = i >= 0 ? str.slice(i + MARK.length) : str;
  return TOKEN.test(t) ? t : null;
}

let jsqr = null;
let detector;
async function decodeImageData(img) {
  if (detector === undefined) {
    try {
      detector = "BarcodeDetector" in window && (await window.BarcodeDetector.getSupportedFormats()).includes("qr_code")
        ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;
    } catch { detector = null; }
  }
  if (detector) {
    try {
      const found = await detector.detect(img);
      if (found.length) return found[0].rawValue;
    } catch { /* fall through to jsQR */ }
  }
  if (!jsqr) jsqr = (await import("jsqr")).default;
  const r = jsqr(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" });
  return r ? r.data : null;
}

/* Draws a source (video, bitmap, image), or the part of it given by `crop`
   ([x, y, w, h] as fractions), at most `max` pixels wide or tall and looks
   for a QR code in it. Returns the QR's text, or null. */
const canvas = () => document.createElement("canvas");
export async function decodeSource(src, w, h, max = 1200, crop = [0, 0, 1, 1]) {
  const [cx, cy, cw, ch] = crop;
  const sw = w * cw, sh = h * ch;
  const k = Math.min(1, max / Math.max(sw, sh));
  const c = canvas();
  c.width = Math.max(1, Math.round(sw * k));
  c.height = Math.max(1, Math.round(sh * k));
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(src, w * cx, h * cy, sw, sh, 0, 0, c.width, c.height);
  return decodeImageData(g.getImageData(0, 0, c.width, c.height));
}

/* A camera frame: the whole frame, then the guide box in the middle at full
   resolution. Rafeeq codes are dense (they carry the whole signature), so a
   code that fills only part of a scaled-down frame can be too fine to read. */
export async function decodeFrame(video) {
  const w = video.videoWidth, h = video.videoHeight;
  return (await decodeSource(video, w, h, 960)) || (await decodeSource(video, w, h, 1400, [0.18, 0.18, 0.64, 0.64]));
}

async function loadImage(file) {
  if (window.createImageBitmap) {
    try {
      const b = await createImageBitmap(file);
      return { src: b, w: b.width, h: b.height };
    } catch { /* some formats only load through <img> */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = bad;
      i.src = url;
    });
    return { src: img, w: img.naturalWidth, h: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* The QR code of a Rafeeq PDF, rebuilt from the squares it was drawn with. */
function qrFromPdfSquares(text) {
  const re = /(-?[\d.]+) (-?[\d.]+) ([\d.]+) (-?[\d.]+) re\s*\n?f/g;
  const rects = [];
  for (let m; (m = re.exec(text));) rects.push([+m[1], +m[2], +m[3]]);
  // The modules are the most common square size; a QR has a couple of hundred at least.
  const count = {};
  for (const r of rects) count[r[2].toFixed(2)] = (count[r[2].toFixed(2)] || 0) + 1;
  const best = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  if (!best || best[1] < 150) return null;
  const size = +best[0];
  const mods = rects.filter((r) => Math.abs(r[2] - size) < 0.01);
  const cell = size - 0.15; // drawn 0.15pt larger than the grid, to close hairline gaps
  const x0 = Math.min(...mods.map((r) => r[0]));
  const y0 = Math.min(...mods.map((r) => r[1]));
  const pts = mods.map((r) => [Math.round((r[0] - x0) / cell), Math.round((r[1] - y0) / cell)]);
  const n = Math.max(...pts.map((p) => Math.max(p[0], p[1]))) + 1;
  const s = 8, pad = 4 * s;
  const c = canvas();
  c.width = c.height = n * s + 2 * pad;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#000";
  // PDF space runs bottom-up; the canvas runs top-down.
  for (const [x, y] of pts) g.fillRect(pad + x * s, pad + (n - 1 - y) * s, s, s);
  return decodeImageData(g.getImageData(0, 0, c.width, c.height));
}

/* Result: { token } when a Rafeeq code was found, { other: true } when a QR
   code was found that isn't one, or {} when nothing was found. */
export async function scanFile(file) {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
  let text;
  if (isPdf) {
    const raw = new TextDecoder("latin1").decode(await file.arrayBuffer());
    const meta = raw.match(/\/Keywords \(rafeeq-verify ([^)]+)\)/);
    text = (meta && meta[1]) || (await qrFromPdfSquares(raw));
  } else {
    const { src, w, h } = await loadImage(file);
    // Small first (fast, and enough for a clear photo), then larger for a QR
    // that is only a small part of the picture.
    text = (await decodeSource(src, w, h, 1200)) || (await decodeSource(src, w, h, 2400));
    if (src.close) src.close();
  }
  if (!text) return {};
  const token = tokenFromText(text);
  return token ? { token } : { other: true };
}
