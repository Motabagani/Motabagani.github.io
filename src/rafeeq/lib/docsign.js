/* ============================================================================
   DOCUMENT VERIFICATION (shared by the website and the native app)

   When Rafeeq issues a document it asks motabagani.com to sign a short list of
   claims about it: kind, reference, date, holder, university, degree. The site
   signs them with a private key that only it holds (ECDSA P-256), returns the
   signed token, and keeps nothing. The token goes into the PDF as a QR code
   pointing at /rafeeq/verify#<token>.

   The token travels in the URL fragment, which browsers never send to a server,
   so checking a document reveals nothing about it to anyone: the verify page
   fetches only the public key and checks the signature in the browser.

   What a valid signature proves, and all it proves: this is an unaltered
   document issued by the Rafeeq design concept. The signed payload says so
   itself ("p":"rafeeq-demo"), so the token can't be presented as anything else.
   No national ID is ever sent or signed.
   ========================================================================== */
import { DOC_TYPES } from "../data/documents.js";

export const SITE = "https://www.motabagani.com";

const SIGN_TIMEOUT_MS = 5000;

/* The claims a document carries. English only: the document body is English. */
export function docClaims(doc, user) {
  const d = DOC_TYPES[doc.kind];
  const c = {
    k: d.code,
    r: doc.ref,
    d: doc.date,
    n: (user && user.name && user.name.en) || "",
    u: (user && user.university && user.university.en) || "",
    g: (user && user.degree && user.degree.en) || "",
  };
  if (doc.term) c.t = String(doc.term);
  if (doc.title && doc.title.en) c.x = doc.title.en;
  return c;
}

/* Ask the site to sign. Resolves to the token, or null when the service can't
   be reached in time; the caller then issues an unverifiable copy rather than
   holding the document back. */
export async function requestSignature(claims, { base = SITE, timeoutMs = SIGN_TIMEOUT_MS } = {}) {
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = setTimeout(() => ctl && ctl.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}/api/rafeeq/sign`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(claims),
      signal: ctl ? ctl.signal : undefined,
    });
    if (!res.ok) return null;
    const j = await res.json();
    return j && j.ok && typeof j.token === "string" ? j.token : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const verifyUrlFor = (token, base = SITE) => `${base}/en/rafeeq/verify#${token}`;

/* ---- verification (browser side) ---- */

const b64urlBytes = (s) => {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
};

/* Decode and check a token against the site's public key (a JWK).
   Returns { state: 'valid' | 'invalid' | 'malformed', claims }. */
export async function verifyToken(token, publicJwk) {
  const m = /^([A-Za-z0-9_-]{8,2000})\.([A-Za-z0-9_-]{40,200})$/.exec(token || "");
  if (!m) return { state: "malformed", claims: null };
  let bytes, sig, claims;
  try {
    bytes = b64urlBytes(m[1]);
    sig = b64urlBytes(m[2]);
    claims = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return { state: "malformed", claims: null };
  }
  try {
    const key = await crypto.subtle.importKey(
      "jwk", { kty: "EC", crv: "P-256", x: publicJwk.x, y: publicJwk.y, ext: true },
      { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]
    );
    const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, sig, bytes);
    return { state: ok && claims && claims.p === "rafeeq-demo" ? "valid" : "invalid", claims };
  } catch {
    return { state: "invalid", claims };
  }
}

/* Code → document kind, for the verify page's labels. */
export const kindOfCode = (code) => Object.keys(DOC_TYPES).find((k) => DOC_TYPES[k].code === code) || null;
