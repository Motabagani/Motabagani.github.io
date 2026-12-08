// Cloudflare Worker: serves the static site AND the message backend that replaces
// the old NYU CIMS Python CGI. Same behaviour — collect Haa feedback + contact
// messages, honeypot, hourly rate-limit, hashed IPs, and a Basic-Auth admin
// dashboard — but stored in Cloudflare D1 and running on Cloudflare's edge.
//
//   POST /api/submit  -> store a message (from src/api.js)
//   GET  /admin       -> Basic-Auth dashboard (reads D1)
//   everything else   -> the built static site (env.ASSETS)

const RATE_PER_HOUR = 20;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Admin brute-force lockout: after this many failed sign-ins from one IP within
// the window, further attempts are refused until the window passes.
const LOGIN_MAX_FAILS = 8;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const SESSION_MS = 8 * 3600 * 1000;     // signed-cookie session lifetime

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Force HTTPS so the padlock always shows and connections can't be downgraded.
    const proto = request.headers.get('X-Forwarded-Proto') || url.protocol.replace(':', '');
    // (Local `wrangler dev` on localhost is plain http; it isn't reachable on the
    // production zone, so exempting it changes nothing in production.)
    if (proto === 'http' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      return Response.redirect(`https://${url.host}${path}${url.search}`, 301);
    }

    // Canonical host is www.motabagani.com; send the bare apex there (and land the
    // root on /en in the same hop).
    if (url.hostname === 'motabagani.com') {
      const dest = path === '/' ? '/en' : path;
      return Response.redirect(`https://www.motabagani.com${dest}${url.search}`, 301);
    }
    // Resolve the "/" vs "/en" duplicate: the bare root permanently lands on /en
    // (but not on the admin or life hosts, whose root is their own dashboard).
    if (path === '/' && url.hostname !== 'admin.motabagani.com' && url.hostname !== 'life.motabagani.com') {
      return Response.redirect(`${url.origin}/en`, 301);
    }

    if (path === '/api/submit') {
      if (request.method !== 'POST') return json(405, { ok: false, error: 'method' });
      return handleSubmit(request, env);
    }
    if (path === '/api/ticket') {
      if (request.method !== 'GET') return json(405, { ok: false, error: 'method' });
      return handleTicket(request, env, url);
    }
    if (path === '/api/rafeeq-key') {
      if (request.method !== 'GET') return json(405, { ok: false, error: 'method' });
      return handleRafeeqKey(env, url);
    }
    if (path === '/api/rafeeq/sign') {
      if (request.method !== 'POST') return json(405, { ok: false, error: 'method' });
      return handleRafeeqSign(request, env);
    }
    if (path === '/api/rafeeq/pubkey') {
      if (request.method !== 'GET') return json(405, { ok: false, error: 'method' });
      return handleRafeeqPubkey(env);
    }
    if (path === '/api/emailticket') {
      if (request.method !== 'POST') return json(405, { ok: false, error: 'method' });
      return handleEmailTicket(request, env);
    }
    // Admin lives on its own subdomain (admin.motabagani.com). Its pages route to
    // the admin handler; the static assets it references (fonts/images/favicon)
    // fall through to ASSETS so the page can style itself.
    if (url.hostname === 'admin.motabagani.com') {
      const isAsset = /^\/(fonts|images|assets)\//.test(path) || path.startsWith('/favicon');
      if (!isAsset) return handleAdmin(request, env, url, '');
    } else if (url.hostname === 'life.motabagani.com') {
      // Personal life dashboard on its own subdomain (assets fall through).
      const isAsset = /^\/(fonts|images|assets)\//.test(path) || path.startsWith('/favicon');
      if (!isAsset) return handleLife(request, env, url);
    } else if (path === '/admin' || path.startsWith('/admin/') || path.startsWith('/admin?')) {
      // Old /admin links -> the subdomain (kept working).
      const rest = path.replace(/^\/admin/, '') || '/';
      return Response.redirect(`https://admin.motabagani.com${rest}${url.search}`, 301);
    }
    // Fall through to the static site (the built dist/), adding HSTS so browsers
    // stick to HTTPS for a year.
    // The phone version of Rafeeq (an Expo web export in /rafeeq-app/) routes
    // on the client: its screens get the app's own index.html, not the site's.
    const phoneRoute = /^\/rafeeq-app(\/|$)/.test(path) && !/\.[a-z0-9]+$/i.test(path);
    const assetRes = await env.ASSETS.fetch(phoneRoute ? new Request(new URL('/rafeeq-app/', url), request) : request);
    const res = new Response(assetRes.body, assetRes);
    res.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    return res;
  },
};

// ---------- helpers ----------
function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  });
}

function clean(v, n) {
  let s = v == null ? '' : String(v);
  s = s.replace(/\r\n/g, '\n').trim();
  s = [...s].filter((c) => c === '\n' || c === '\t' || c.charCodeAt(0) >= 32).join('');
  return s.slice(0, n);
}

async function sha256hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// One hashed identifier per client, salted so raw IPs are never stored.
async function clientIpHash(request, env) {
  const ip = request.headers.get('CF-Connecting-IP') || '0.0.0.0';
  const salt = env.IP_SALT || 'hm2983-portfolio-2026';
  return sha256hex(ip + '|' + salt);
}

// Locked-down headers for every /admin response: no caching, no framing, and a
// strict same-origin CSP (only self assets + inline CSS; no scripts at all).
function adminSecHeaders(extra = {}) {
  return {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, noarchive, nofollow',
    'Content-Security-Policy':
      "default-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; " +
      "img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'",
    ...extra,
  };
}

function esc(v) {
  return (v == null ? '' : String(v)).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// ---------- POST /api/submit ----------
async function handleSubmit(request, env) {
  let data;
  try {
    data = await request.json();
    if (!data || typeof data !== 'object') throw new Error();
  } catch {
    return json(400, { ok: false, error: 'parse' });
  }

  // Honeypot: pretend success so bots don't learn they were caught.
  if (clean(data.website, 100)) return json(200, { ok: true });

  const type = data.type === 'contact' ? 'contact' : 'feedback';
  const message = clean(data.message, 5000);
  if (message.length < 2) return json(422, { ok: false, error: 'message' });

  const name = clean(data.name, 120);
  const email = clean(data.email, 190);
  if (email && !EMAIL_RE.test(email)) return json(422, { ok: false, error: 'email' });

  const page = clean(data.page, 255);
  let lang = [...String(data.lang ?? '').slice(0, 5)].filter((c) => /[a-z]/i.test(c)).join('');
  if (lang !== 'en' && lang !== 'ar') lang = '';
  const ua = clean(request.headers.get('User-Agent'), 255);
  // Submitter's local date (YYYY-MM-DD) — the verifier for anonymous feedback.
  const rawLocalDate = clean(data.localDate, 10);
  const localDate = /^\d{4}-\d{2}-\d{2}$/.test(rawLocalDate) ? rawLocalDate : '';

  const ipHash = await clientIpHash(request, env);

  // Rate limit: submissions from this IP in the last hour.
  const cutoff = new Date(Date.now() - 3600_000).toISOString();
  try {
    const row = await env.DB.prepare(
      'SELECT COUNT(*) AS c FROM messages WHERE ip_hash = ? AND ts >= ?'
    ).bind(ipHash, cutoff).first();
    if (row && row.c >= RATE_PER_HOUR) return json(429, { ok: false, error: 'rate' });
  } catch {
    /* if the count fails, don't block a genuine message */
  }

  const ts = new Date().toISOString();
  const ticket = await makeTicket(env, type === 'contact' ? 'C' : 'F');
  try {
    await env.DB.prepare(
      `INSERT INTO messages (ts, type, name, email, message, page, lang, user_agent, ip_hash, ticket, localdate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(ts, type, name, email, message, page, lang, ua, ipHash, ticket, localDate).run();
  } catch {
    return json(500, { ok: false, error: 'store' });
  }

  return json(200, { ok: true, ticket });
}

// ---------- tickets ----------
// Public tracking id: F-<letter>-<5 digits> (feedback) or C-… (contact).
// I and O are dropped so it can't be misread.
const TICKET_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const TICKET_RE = /^[FC]-[A-HJ-NP-Z]-\d{5}$/;

function randomTicket(prefix) {
  const letter = TICKET_LETTERS[Math.floor(Math.random() * TICKET_LETTERS.length)];
  const num = String(Math.floor(Math.random() * 100000)).padStart(5, '0');
  return `${prefix}-${letter}-${num}`;
}
async function makeTicket(env, prefix) {
  for (let i = 0; i < 6; i++) {
    const t = randomTicket(prefix);
    try {
      const row = await env.DB.prepare('SELECT 1 FROM messages WHERE ticket = ?').bind(t).first();
      if (!row) return t;
    } catch { return t; }
  }
  return randomTicket(prefix);
}

// GET /api/ticket?id=C-K-04821 -> minimal status (no message content or PII).
async function handleTicket(request, env, url) {
  const id = String(url.searchParams.get('id') || '').trim().toUpperCase();
  if (!TICKET_RE.test(id)) return json(400, { ok: false, error: 'format' });
  const verifier = String(url.searchParams.get('v') || '').trim();
  let row;
  try {
    row = await env.DB.prepare(
      'SELECT type, ts, status, message, reply, email, localdate, deleted, notes FROM messages WHERE ticket = ?'
    ).bind(id).first();
  } catch {
    return json(500, { ok: false, error: 'lookup' });
  }
  // Don't reveal existence without the right verifier (blocks ticket enumeration).
  if (!row || row.deleted) return json(200, { ok: true, found: false });
  const isContact = row.type === 'contact';
  const verified = isContact
    ? (!!verifier && verifier.toLowerCase() === String(row.email || '').toLowerCase())
    : (!!verifier && verifier === String(row.localdate || (typeof row.ts === 'string' ? row.ts.slice(0, 10) : '')));
  if (!verified) return json(200, { ok: true, found: false });

  // Per-step comments the admin left. Only the PUBLIC note of each step is exposed;
  // internal notes never leave the dashboard.
  const parsedNotes = parseNotes(row.notes);
  const notes = {};
  for (const k of Object.keys(parsedNotes)) { if (parsedNotes[k].pub) notes[k] = parsedNotes[k].pub; }

  return json(200, {
    ok: true,
    found: true,
    ticket: id,
    type: isContact ? 'contact' : 'feedback',
    status: STATUS_SET.has(row.status) ? row.status : 'received',
    submittedAt: typeof row.ts === 'string' ? row.ts : '',
    content: typeof row.message === 'string' ? row.message : '',
    reply: typeof row.reply === 'string' ? row.reply : '',
    notes,
  });
}

// POST /api/emailticket {ticket, email} — one-time send of a ticket to the user
// (Ha'a feedback doesn't store an email). Nothing is stored.
async function handleEmailTicket(request, env) {
  let data;
  try { data = await request.json(); } catch { return json(400, { ok: false, error: 'parse' }); }
  const id = String(data.ticket || '').trim().toUpperCase();
  const to = clean(data.email, 190);
  if (!TICKET_RE.test(id)) return json(400, { ok: false, error: 'format' });
  if (!to || !EMAIL_RE.test(to)) return json(422, { ok: false, error: 'email' });
  let row;
  try {
    row = await env.DB.prepare('SELECT type, localdate, ts, deleted FROM messages WHERE ticket = ?').bind(id).first();
  } catch { return json(500, { ok: false, error: 'lookup' }); }
  if (!row || row.deleted) return json(404, { ok: false, error: 'notfound' });
  const date = row.localdate || (typeof row.ts === 'string' ? row.ts.slice(0, 10) : '');
  const sent = await sendEmail(env, {
    to,
    subject: `Your tracking ticket ${id}`,
    text: `Here's your tracking ticket for the feedback you sent Hashim Motabagani.\n\nTicket: ${id}\nSubmitted (your local date): ${date}\n\nTrack it any time at https://www.motabagani.com/en/track — you'll be asked for this ticket and the date above.\n\n— This is a one-time message; your email was not stored.`,
  });
  if (!sent.ok) return json(sent.error === 'unconfigured' ? 503 : 502, { ok: false, error: 'send' });
  return json(200, { ok: true });
}

// Request phases, per type. Feedback: received→under_consideration→approved/rejected→implemented.
// Contact: received→under_review→replied.
const STATUS_BY_TYPE = {
  feedback: ['received', 'under_consideration', 'approved', 'rejected', 'implemented'],
  contact: ['received', 'under_review', 'replied'],
};
const STATUS_SET = new Set([...STATUS_BY_TYPE.feedback, ...STATUS_BY_TYPE.contact]);

// Visual tracker nodes (approved/rejected share the 3rd node, like the /track page).
const TRACK_NODES = {
  feedback: ['received', 'under_consideration', 'approved', 'implemented'],
  contact: ['received', 'under_review', 'replied'],
};
const NODE_INDEX = {
  received: 0, under_consideration: 1, approved: 2, rejected: 2, implemented: 3,
  under_review: 1, replied: 2,
};

// Per-step comments carry two kinds: `pub` (shown to the visitor on /track) and
// `int` (private admin note). Old data stored a bare string — treat it as public.
function parseNotes(raw) {
  let o = {};
  if (typeof raw === 'string' && raw) { try { const n = JSON.parse(raw); if (n && typeof n === 'object') o = n; } catch { /* ignore */ } }
  const out = {};
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === 'string') out[k] = { pub: v, int: '' };
    else if (v && typeof v === 'object') out[k] = { pub: String(v.pub || ''), int: String(v.int || '') };
  }
  return out;
}
function stringifyNotes(o) {
  const out = {};
  for (const k of Object.keys(o)) { const e = o[k] || {}; if (e.pub || e.int) out[k] = { pub: e.pub || '', int: e.int || '' }; }
  return JSON.stringify(out);
}

// Outbound mail from feedback@motabagani.com via Resend (set RESEND_API_KEY as a
// Worker secret). No-ops gracefully when the key isn't configured.
async function sendEmail(env, { to, subject, text }) {
  if (!env.RESEND_API_KEY) return { ok: false, error: 'unconfigured' };
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}` },
      body: JSON.stringify({
        from: 'Hashim Motabagani <feedback@motabagani.com>',
        to: [to],
        subject,
        text,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error('Resend error', res.status, body);
      return { ok: false, error: 'send' };
    }
    return { ok: true };
  } catch (e) {
    console.error('Resend request failed', e);
    return { ok: false, error: 'network' };
  }
}

// ---------- /admin auth (custom login page + signed cookie session) ----------
async function hmacHex(key, msg) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function timingEq(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function makeSession(env, role = 'admin') {
  const exp = String(Date.now() + SESSION_MS);
  const body = `${role}.${exp}`;
  return `${body}.${await hmacHex(env.ADMIN_PASSWORD || 'x', body)}`;
}

// ---------- admin brute-force lockout (hashed IP + D1) ----------
async function loginLocked(env, ipHash) {
  try {
    const cutoff = new Date(Date.now() - LOGIN_WINDOW_MS).toISOString();
    const row = await env.DB.prepare(
      'SELECT COUNT(*) AS c FROM login_attempts WHERE ip_hash = ? AND ts >= ?'
    ).bind(ipHash, cutoff).first();
    return !!row && row.c >= LOGIN_MAX_FAILS;
  } catch { return false; }
}
async function noteLoginFail(env, ipHash) {
  try {
    await env.DB.prepare('INSERT INTO login_attempts (ip_hash, ts) VALUES (?, ?)')
      .bind(ipHash, new Date().toISOString()).run();
  } catch { /* best effort */ }
}
async function clearLoginFails(env, ipHash) {
  try {
    await env.DB.prepare('DELETE FROM login_attempts WHERE ip_hash = ?').bind(ipHash).run();
  } catch { /* best effort */ }
}
// ---------- Rafeeq owner key ----------
// A short-lived key, minted only from a signed-in admin session, that lets the
// owner open Rafeeq as an already-onboarded student. Signed with the admin
// password, valid for 5 minutes; nothing secret ever reaches the browser code.
const RAFEEQ_KEY_MS = 5 * 60 * 1000;
async function makeRafeeqKey(env) {
  const exp = String(Date.now() + RAFEEQ_KEY_MS);
  return `rafeeq.${exp}.${await hmacHex(env.ADMIN_PASSWORD || 'x', `rafeeq.${exp}`)}`;
}
async function handleRafeeqKey(env, url) {
  const key = url.searchParams.get('key') || '';
  const [tag, exp, sig] = key.split('.');
  let ok = false;
  if (env.ADMIN_PASSWORD && tag === 'rafeeq' && /^\d+$/.test(exp || '') && sig) {
    const t = Number(exp);
    if (t > Date.now() && t <= Date.now() + RAFEEQ_KEY_MS + 60000) {
      ok = timingEq(sig, await hmacHex(env.ADMIN_PASSWORD, `rafeeq.${exp}`));
    }
  }
  return new Response(JSON.stringify({ ok }), { status: ok ? 200 : 403,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

// ---------- Rafeeq document signing ----------
// Rafeeq (the website and the native app) asks for a signature when it issues
// a document; the signed token goes into the PDF as a QR code that anyone can
// check at /rafeeq/verify. Signs with an ECDSA P-256 key kept only in the
// RAFEEQ_SIGN_KEY secret (a private JWK). Nothing is stored or logged.
//
// This must never sign something that could pass for a real government record,
// so the claims are a fixed, whitelisted shape, every field is length- and
// charset-limited, and the signed payload itself is marked "rafeeq-demo" (the
// verify page refuses anything without it). No national ID is accepted.
const RAFEEQ_KINDS = new Set(['AWD', 'FGA', 'FGT', 'EMB', 'PCC', 'DEF']);
// The site's reference format (lib/refs.js): a 1-4 letter code, YYMM, then
// 5 digits (6 once a code's counter passes 99 in one session).
const RAFEEQ_REF = /^[A-Z]{1,4}-\d{4}-\d{5,6}$/;
const RAFEEQ_DATE = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
// Letters (Latin incl. accents, Arabic), digits, spaces and a few punctuation
// marks; no links (":" is excluded), no markup, no control characters.
const RAFEEQ_TEXT = /^[A-Za-z\u00C0-\u024F\u0600-\u06FF0-9 .,'’()&/\u00B7\u2013\u2014-]{1,80}$/;
let rafeeqKeyCache = null;
async function rafeeqKeys(env) {
  if (!env.RAFEEQ_SIGN_KEY) return null;
  if (rafeeqKeyCache && rafeeqKeyCache.src === env.RAFEEQ_SIGN_KEY) return rafeeqKeyCache;
  const jwk = JSON.parse(env.RAFEEQ_SIGN_KEY);
  const priv = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  rafeeqKeyCache = { src: env.RAFEEQ_SIGN_KEY, priv, pub: { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y } };
  return rafeeqKeyCache;
}
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function handleRafeeqSign(request, env) {
  if (env.RAFEEQ_SIGN_LIMIT) {
    const { success } = await env.RAFEEQ_SIGN_LIMIT.limit({ key: await clientIpHash(request, env) });
    if (!success) return json(429, { ok: false, error: 'rate' });
  }
  let keys;
  try { keys = await rafeeqKeys(env); } catch { keys = null; }
  if (!keys) return json(503, { ok: false, error: 'unavailable' });
  if ((Number(request.headers.get('Content-Length')) || 0) > 2048) return json(413, { ok: false, error: 'size' });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json(400, { ok: false, error: 'body' });
  const allowed = new Set(['k', 'r', 'd', 'n', 'u', 'g', 't', 'x']);
  if (Object.keys(body).some((k) => !allowed.has(k))) return json(400, { ok: false, error: 'field' });
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const k = str(body.k), r = str(body.r), d = str(body.d);
  if (!RAFEEQ_KINDS.has(k) || !RAFEEQ_REF.test(r) || !RAFEEQ_DATE.test(d)) return json(400, { ok: false, error: 'field' });
  // Issued today, give or take a day for time zones.
  if (Math.abs(Date.parse(d + 'T12:00:00Z') - Date.now()) > 36 * 3600 * 1000) return json(400, { ok: false, error: 'date' });
  const claims = { p: 'rafeeq-demo', v: 1, k, r, d };
  for (const f of ['n', 'u', 'g']) {
    const v = str(body[f]);
    if (!RAFEEQ_TEXT.test(v)) return json(400, { ok: false, error: 'field' });
    claims[f] = v;
  }
  for (const f of ['t', 'x']) {
    if (body[f] == null || body[f] === '') continue;
    const v = str(body[f]);
    if (!RAFEEQ_TEXT.test(v)) return json(400, { ok: false, error: 'field' });
    claims[f] = v;
  }
  const bytes = new TextEncoder().encode(JSON.stringify(claims));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, keys.priv, bytes));
  return json(200, { ok: true, token: `${b64url(bytes)}.${b64url(sig)}` });
}

async function handleRafeeqPubkey(env) {
  let keys;
  try { keys = await rafeeqKeys(env); } catch { keys = null; }
  if (!keys) return json(503, { ok: false, error: 'unavailable' });
  return new Response(JSON.stringify({ ok: true, key: keys.pub }), { status: 200, headers: {
    'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'public, max-age=3600' } });
}

// Returns the session role ('admin' | 'guest') or null. Supports the new
// role.exp.sig format and the legacy exp.sig format (treated as admin).
async function validSession(token, env) {
  if (!token || !env.ADMIN_PASSWORD) return null;
  const parts = token.split('.');
  let role, exp, sig, body;
  if (parts.length === 3) { [role, exp, sig] = parts; body = `${role}.${exp}`; }
  else if (parts.length === 2) { role = 'admin'; [exp, sig] = parts; body = exp; }
  else return null;
  if (role !== 'admin' && role !== 'guest') return null;
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return null;
  const ok = timingEq(sig, await hmacHex(env.ADMIN_PASSWORD, body));
  return ok ? role : null;
}
function readCookie(request, name) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : '';
}

// The site's own typeface (copied to /fonts with stable names), so the admin
// pages match the portfolio instead of falling back to a system font.
const FONT_CSS = `
@font-face{font-family:'SF Grandezza';src:url('/fonts/sf-grandezza.light.ttf') format('truetype');font-weight:300;font-display:swap}
@font-face{font-family:'SF Grandezza';src:url('/fonts/sf-grandezza.medium.ttf') format('truetype');font-weight:500;font-display:swap}
@font-face{font-family:'SF Grandezza';src:url('/fonts/sf-grandezza.heavy.ttf') format('truetype');font-weight:700 900;font-display:swap}
@font-face{font-family:'Mada';src:url('/fonts/mada.ttf') format('truetype');font-display:swap}`;
const FONT_STACK = `'SF Grandezza','Mada',system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;

function loginPage(error, action = '/admin') {
  return `<!doctype html><html lang="ar" dir="rtl"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>لوحة التحكم — تسجيل الدخول</title>
<style>
  ${FONT_CSS}
  :root{color-scheme:dark}*{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:flex-end;direction:ltr;
    color:#f0ebe0;font:15px/1.5 ${FONT_STACK};
    background:linear-gradient(90deg, rgba(16,8,32,.35) 0%, rgba(16,8,32,.15) 45%, rgba(16,8,32,.10) 100%), #16081f url('/images/admin-bg.jpg') center/cover no-repeat fixed;
    padding:clamp(20px,4vw,56px)}
  form{width:min(620px,100%);direction:rtl;text-align:right;
    background:rgba(32,16,61,.90);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);
    border:1px solid rgba(255,255,255,.10);border-radius:22px;
    padding:clamp(24px,3.4vw,44px);box-shadow:0 24px 70px rgba(0,0,0,.5)}
  .head{display:flex;align-items:center;justify-content:flex-start;gap:14px;margin-bottom:36px;flex-wrap:wrap}
  .brand{display:flex;align-items:center;gap:10px}
  .brand img{height:42px;width:auto;display:block}
  .brand .t{font-weight:500;letter-spacing:.01em;font-size:clamp(15px,2.6vw,20px);line-height:1.12;text-align:right;white-space:nowrap}
  .brand .t small{display:block;font-weight:500;opacity:.9;font-size:.82em}
  .lead{font-size:clamp(15px,2.6vw,20px);font-weight:300;line-height:1.14;text-align:right;white-space:nowrap;
    border-inline-start:1px solid rgba(255,255,255,.3);padding-inline-start:14px}
  .lead b{display:block;font-weight:600}
  label{display:flex;justify-content:flex-end;align-items:baseline;gap:9px;direction:ltr;
    font-size:15px;font-weight:500;color:#e7e0f4;margin:28px 2px 10px}
  label .ar{opacity:.92}
  input{width:100%;background:transparent;border:2px solid rgba(255,255,255,.6);border-radius:9px;
    color:#f0ebe0;font:inherit;padding:12px 14px;outline:none;direction:ltr}
  input:focus{border-color:#f5a05c}
  button{margin-top:28px;width:100%;padding:14px;border:0;border-radius:999px;cursor:pointer;
    background:#f5a05c;color:#20103d;font:700 15px/1 ${FONT_STACK};letter-spacing:.02em}
  button:hover{filter:brightness(1.05)}
  .err{color:#ff9a9a;font-weight:600;margin:18px 0 0;text-align:right}
  .back{display:inline-flex;gap:8px;align-items:center;margin-top:22px;color:#b7aecb;
    text-decoration:none;font-size:14px;direction:ltr}
  .back:hover{color:#f5a05c}
  .demo-hint{margin:16px 0 0;text-align:center;direction:ltr;color:#b7aecb;font-size:13px}
  .demo-hint code{background:rgba(255,255,255,.10);padding:2px 7px;border-radius:6px;color:#f0ebe0;font-family:ui-monospace,Menlo,monospace}
  /* Phones: the header can't fit "Sign In | ADMIN DASHBOARD" on one line, so
     stack it — brand on top, a thin rule, then the Sign In lead — all right-aligned. */
  @media (max-width: 560px){
    .head{flex-direction:column;align-items:stretch;gap:16px}
    .brand{justify-content:flex-start}
    .lead{border-inline-start:0;padding-inline-start:0;border-top:1px solid rgba(255,255,255,.16);padding-top:14px}
  }
</style></head><body>
<form method="POST" action="${action}">
  <div class="head">
    <div class="brand">
      <img src="/images/logowhite.png" alt="">
      <div class="t">ADMIN DASHBOARD<small>لوحة التحكم</small></div>
    </div>
    <div class="lead">Sign In<b>تسجيل الدخول</b></div>
  </div>
  <label dir="ltr"><span>Username</span><span class="ar" dir="rtl">اسم المستخدم</span></label>
  <input name="username" autocomplete="username" autofocus required>
  <label dir="ltr"><span>Password</span><span class="ar" dir="rtl">كلمة المرور</span></label>
  <input name="password" type="password" autocomplete="current-password" required>
  ${error ? `<p class="err">${esc(error)}</p>` : ''}
  <button type="submit">تسجيل الدخول · Sign in</button>
  <p class="demo-hint">Demo access · دخول تجريبي — <code>guest</code> / <code>demo</code> (read-only)</p>
  <a class="back" href="https://www.motabagani.com">← Back to website · العودة إلى الموقع</a>
</form>
</body></html>`;
}


// Dashboard UI strings (the login page is bilingual on one screen; the dashboard
// switches with a toggle and remembers the choice in a cookie).
const DASH_T = {
  en: {
    dir: 'ltr', title: 'Dashboard', h1: 'Dashboard', welcome: 'Welcome, Hashim', total: 'total',
    all: 'All', contact: 'Contact', feedback: 'Feedback',
    when: 'When', type: 'Type', from: 'From', message: 'Message', page: 'Page',
    empty: 'No messages yet.', signout: 'Sign out', back: 'Back to website',
    toggle: 'العربية', pill: { contact: 'contact', feedback: 'feedback' },
    actions: 'Actions', pin: 'Pin', unpin: 'Unpin', set: 'Set', send: 'Send reply', replyPh: 'Write a reply (emailed + shown on tracking)…',
    stepComments: 'Step comments', curStep: 'current', notePh: 'Comment for this step (shown on tracking)…', saveNote: 'Save', noComment: 'No comment',
    confirmH: 'Change status', cancel: '← Back', commentFor: 'Comment for', setAndComment: 'Set & add comment', setNoComment: 'Set without a comment',
    guestSub: 'Guest demo · read-only', guestBanner: 'You’re viewing a read-only demo with sample data — no real submissions are shown, and changes won’t be saved.',
    publicNote: 'Public comment', internalNote: 'Internal note', internalPh: 'Private — not shown to the visitor…',
    filterStatus: 'Status', filterComment: 'Comments', fAll: 'All', fPublic: 'Has public', fInternal: 'Has internal', fNone: 'No comments',
    del: 'Delete', restore: 'Restore', purge: 'Delete forever', trash: 'Trash',
    hide: 'Hide', unhide: 'Unhide', hidden: 'Hidden', emptyHidden: 'Nothing hidden.',
    emptyTrash: 'Trash is empty.', pinned: 'Pinned',
    st: { received: 'Received', under_consideration: 'Under consideration', approved: 'Approved', rejected: 'Rejected', implemented: 'Implemented', under_review: 'Under review', replied: 'Replied' },
  },
  ar: {
    dir: 'rtl', title: 'لوحة التحكم', h1: 'لوحة التحكم', welcome: 'مرحبًا هاشم', total: 'الإجمالي',
    all: 'الكل', contact: 'تواصل', feedback: 'ملاحظات',
    when: 'الوقت', type: 'النوع', from: 'من', message: 'الرسالة', page: 'الصفحة',
    empty: 'لا توجد رسائل بعد.', signout: 'تسجيل الخروج', back: 'العودة إلى الموقع',
    toggle: 'English', pill: { contact: 'تواصل', feedback: 'ملاحظة' },
    actions: 'إجراءات', pin: 'تثبيت', unpin: 'إلغاء التثبيت', set: 'تحديث', send: 'إرسال الرد', replyPh: 'اكتب ردًا (يُرسل بالبريد ويظهر في التتبّع)…',
    stepComments: 'تعليقات المراحل', curStep: 'الحالية', notePh: 'تعليق لهذه المرحلة (يظهر في التتبّع)…', saveNote: 'حفظ', noComment: 'لا يوجد تعليق',
    confirmH: 'تغيير الحالة', cancel: 'رجوع →', commentFor: 'تعليق لمرحلة', setAndComment: 'تحديث مع تعليق', setNoComment: 'تحديث بدون تعليق',
    guestSub: 'عرض تجريبي للضيف · للقراءة فقط', guestBanner: 'أنت تشاهد عرضًا تجريبيًا للقراءة فقط ببيانات تجريبية — لا تظهر أي بيانات حقيقية، ولن تُحفظ أي تغييرات.',
    publicNote: 'تعليق عام', internalNote: 'ملاحظة داخلية', internalPh: 'خاص — لا يظهر للزائر…',
    filterStatus: 'الحالة', filterComment: 'التعليقات', fAll: 'الكل', fPublic: 'به تعليق عام', fInternal: 'به ملاحظة داخلية', fNone: 'بدون تعليقات',
    del: 'حذف', restore: 'استعادة', purge: 'حذف نهائي', trash: 'المحذوفات',
    hide: 'إخفاء', unhide: 'إظهار', hidden: 'المخفية', emptyHidden: 'لا يوجد عناصر مخفية.',
    emptyTrash: 'سلة المحذوفات فارغة.', pinned: 'مثبّت',
    st: { received: 'تم الاستلام', under_consideration: 'قيد الدراسة', approved: 'معتمد', rejected: 'مرفوض', implemented: 'تم التنفيذ', under_review: 'قيد المراجعة', replied: 'تم الرد' },
  },
};

function adminLang(url, request) {
  const q = url.searchParams.get('lang');
  if (q === 'en' || q === 'ar') return q;
  return readCookie(request, 'admin_lang') === 'ar' ? 'ar' : 'en';
}

// Sample data for the read-only guest/demo login. Entirely fabricated — no real
// submissions (those contain PII and must never appear in a public demo).
function demoRows() {
  const N = (o) => JSON.stringify(o);
  return [
    { id: 1, ts: '2026-09-08T14:03:00Z', type: 'contact', name: 'Sara N.', email: 'sara@example.com', message: 'Loved the Ashom page — could you share the scoring methodology?', page: '/en/economic-models', lang: 'en', pinned: 1, deleted: 0, hidden: 0, ticket: 'C-K-04821', status: 'replied', reply: 'Thanks Sara! The methodology is on the Ashom page under “How it works.”', notes: N({ received: { pub: 'Got your message — thanks!', int: 'Nice lead, seems genuinely interested.' } }) },
    { id: 2, ts: '2026-09-07T09:12:00Z', type: 'feedback', name: '', email: '', message: 'The oud audio on the Ha’a intro is a lovely touch. Maybe add a mute for repeat visits.', page: '/en', lang: 'en', pinned: 0, deleted: 0, hidden: 0, ticket: 'F-H-72217', status: 'approved', reply: '', notes: N({ received: { pub: 'Noted, thank you!', int: '' }, approved: { pub: 'Approved — adding a mute toggle next pass.', int: 'Small change; do with the audio refactor.' } }) },
    { id: 3, ts: '2026-09-06T22:40:00Z', type: 'feedback', name: '', email: '', message: 'You should add a live crypto ticker to the homepage.', page: '/en', lang: 'en', pinned: 0, deleted: 0, hidden: 0, ticket: 'F-P-45113', status: 'rejected', reply: '', notes: N({ rejected: { pub: 'Out of scope for a portfolio for now — but thank you.', int: 'Off-brand; keep the homepage calm.' } }) },
    { id: 4, ts: '2026-09-05T11:20:00Z', type: 'contact', name: 'Omar A.', email: 'omar@example.com', message: 'مرحبًا، هل تقدّم استشارات تصميم؟', page: '/ar/contact', lang: 'ar', pinned: 0, deleted: 0, hidden: 0, ticket: 'C-M-03310', status: 'under_review', reply: '', notes: N({}) },
    { id: 5, ts: '2026-09-04T16:45:00Z', type: 'feedback', name: '', email: '', message: 'The Rafeeq simulator is really well made. Phase 3 was my favorite.', page: '/en/projects/rafeeq', lang: 'en', pinned: 0, deleted: 0, hidden: 0, ticket: 'F-B-29004', status: 'under_consideration', reply: '', notes: N({ received: { pub: 'Thank you!', int: '' } }) },
    { id: 6, ts: '2026-09-02T08:05:00Z', type: 'feedback', name: '', email: '', message: 'Typo on the FAQ page, second question.', page: '/en/faq', lang: 'en', pinned: 0, deleted: 0, hidden: 1, ticket: 'F-C-11890', status: 'implemented', reply: '', notes: N({ implemented: { pub: 'Fixed — thanks for the sharp eye.', int: '' } }) },
    { id: 7, ts: '2026-08-30T19:30:00Z', type: 'contact', name: 'Spam Bot', email: 'noreply@spam.example', message: 'Buy cheap followers now!!!', page: '/en/contact', lang: 'en', pinned: 0, deleted: 1, hidden: 0, ticket: 'C-Z-99999', status: 'received', reply: '', notes: N({}) },
  ];
}

async function handleAdmin(request, env, url, base = '') {
  const home = base || '/';                 // where sign-in / sign-out land
  const logoutPath = `${base}/logout`;      // '/logout' on the subdomain
  const cookieBase = `Path=${base || '/'}; HttpOnly; Secure; SameSite=Strict`;

  // Sign out.
  if (url.pathname === logoutPath) {
    return new Response('', { status: 302, headers: {
      Location: home,
      'Set-Cookie': `admin_session=; ${cookieBase}; Max-Age=0`,
    } });
  }

  const ipHash = await clientIpHash(request, env);
  const role = await validSession(readCookie(request, 'admin_session'), env);
  const authed = !!role;
  const isGuest = role === 'guest';

  // Owner shortcut into Rafeeq as an onboarded student.
  if (url.pathname === `${base}/rafeeq` && request.method === 'GET') {
    if (role !== 'admin') return new Response(loginPage('', home), { status: 401, headers: adminSecHeaders() });
    const key = await makeRafeeqKey(env);
    return new Response('', { status: 302, headers: adminSecHeaders({
      Location: `https://www.motabagani.com/en/rafeeq?key=${encodeURIComponent(key)}` }) });
  }

  if (request.method === 'POST') {
    const form = await request.formData().catch(() => null);
    const action = form ? String(form.get('action') || '') : '';

    // Authenticated row actions: delete / pin / unpin / resolve / unresolve.
    if (action) {
      if (!authed) return new Response(loginPage('', home), { status: 401, headers: adminSecHeaders() });
      // Guest (demo) is read-only — swallow every mutating action and bounce back.
      if (isGuest) {
        const rb = String(form.get('back') || home);
        return new Response('', { status: 303, headers: adminSecHeaders({ Location: (rb.startsWith('/') || rb.startsWith('?')) ? rb : home }) });
      }
      const id = Number(form.get('id'));
      const rawBack = String(form.get('back') || home);
      const back = (rawBack.startsWith('/') || rawBack.startsWith('?')) ? rawBack : home;
      if (Number.isInteger(id) && id > 0) {
        // pin/resolve toggles + soft delete (trash) / restore; `purge` is permanent.
        const SETS = {
          pin: 'pinned=1', unpin: 'pinned=0',
          resolve: 'resolved=1', unresolve: 'resolved=0',
          trash: 'deleted=1', restore: 'deleted=0',
          hide: 'hidden=1', unhide: 'hidden=0',
        };
        try {
          if (action === 'purge') await env.DB.prepare('DELETE FROM messages WHERE id = ?').bind(id).run();
          else if (action === 'setstatus') {
            const st = String(form.get('status') || '');
            const mode = String(form.get('mode') || '');
            if (STATUS_SET.has(st)) {
              // When the admin chose to add a comment, save public + internal onto this step.
              if (mode === 'save') {
                const pub = clean(form.get('pub'), 5000);
                const int = clean(form.get('int'), 5000);
                const row0 = await env.DB.prepare('SELECT notes FROM messages WHERE id = ?').bind(id).first();
                const notes = parseNotes(row0 && row0.notes);
                if (pub || int) notes[st] = { pub, int }; else delete notes[st];
                await env.DB.prepare('UPDATE messages SET status = ?, notes = ? WHERE id = ?').bind(st, stringifyNotes(notes), id).run();
              } else {
                await env.DB.prepare('UPDATE messages SET status = ? WHERE id = ?').bind(st, id).run();
              }
            }
          } else if (action === 'setnote') {
            // Add/edit/clear the public + internal comment for one step.
            const step = String(form.get('step') || '');
            const pub = clean(form.get('pub'), 5000);
            const int = clean(form.get('int'), 5000);
            if (STATUS_SET.has(step)) {
              const row0 = await env.DB.prepare('SELECT notes FROM messages WHERE id = ?').bind(id).first();
              const notes = parseNotes(row0 && row0.notes);
              if (pub || int) notes[step] = { pub, int }; else delete notes[step];
              await env.DB.prepare('UPDATE messages SET notes = ? WHERE id = ?').bind(stringifyNotes(notes), id).run();
            }
          } else if (action === 'reply') {
            const replyText = clean(form.get('reply'), 5000);
            const rr = await env.DB.prepare('SELECT email, ticket FROM messages WHERE id = ?').bind(id).first();
            await env.DB.prepare('UPDATE messages SET reply = ?, status = ? WHERE id = ?').bind(replyText, 'replied', id).run();
            if (rr && rr.email && replyText) {
              await sendEmail(env, {
                to: rr.email,
                subject: `Re: your request ${rr.ticket}`,
                text: `${replyText}\n\n—\nYou can also view this reply and your request's status at https://www.motabagani.com/en/track (ticket ${rr.ticket} + the email you used).`,
              });
            }
          } else if (SETS[action]) await env.DB.prepare(`UPDATE messages SET ${SETS[action]} WHERE id = ?`).bind(id).run();
        } catch { /* ignore */ }
      }
      return new Response('', { status: 303, headers: adminSecHeaders({ Location: back }) });
    }

    // Otherwise: a sign-in attempt.
    if (await loginLocked(env, ipHash)) {
      return new Response(
        loginPage('Too many attempts. Try again later. · محاولات كثيرة، حاول لاحقًا.', home),
        { status: 429, headers: adminSecHeaders({ 'Retry-After': '900' }) },
      );
    }
    const u = form ? String(form.get('username') || '') : '';
    const p = form ? String(form.get('password') || '') : '';
    const okUser = !!env.ADMIN_USER ? timingEq(u, env.ADMIN_USER) : u === 'admin';
    const okPass = !!env.ADMIN_PASSWORD && timingEq(p, env.ADMIN_PASSWORD);
    // Guest / demo credentials (read-only, sees sample data). Overridable via env.
    const guestUser = env.GUEST_USER || 'guest';
    const guestPass = env.GUEST_PASSWORD || 'demo';
    const okGuest = timingEq(u, guestUser) && timingEq(p, guestPass);
    if ((okUser && okPass) || okGuest) {
      await clearLoginFails(env, ipHash);
      const token = await makeSession(env, (okUser && okPass) ? 'admin' : 'guest');
      return new Response('', { status: 302, headers: {
        Location: home,
        'Set-Cookie': `admin_session=${token}; ${cookieBase}; Max-Age=${SESSION_MS / 1000}`,
      } });
    }
    await noteLoginFail(env, ipHash);
    return new Response(loginPage('Incorrect username or password. · بيانات الدخول غير صحيحة.', home), {
      status: 401, headers: adminSecHeaders(),
    });
  }

  // GET without a valid session -> login.
  if (!authed) {
    return new Response(loginPage('', home), { headers: adminSecHeaders() });
  }

  const lang = adminLang(url, request);
  const T = DASH_T[lang];
  const rtl = lang === 'ar';

  const want = ['all', 'contact', 'feedback', 'hidden', 'trash'].includes(url.searchParams.get('type'))
    ? url.searchParams.get('type') : 'all';

  let rows = [];
  if (isGuest) {
    // Demo mode: sample data only — never expose real submissions (they contain PII).
    rows = demoRows();
  } else {
    try {
      const res = await env.DB.prepare(
        'SELECT id, ts, type, name, email, message, page, lang, pinned, deleted, hidden, ticket, status, reply, notes FROM messages ORDER BY pinned DESC, ts DESC'
      ).all();
      rows = res.results || [];
    } catch { rows = []; }
  }

  const live = rows.filter((r) => !r.deleted && !r.hidden);   // active list
  const hiddenRows = rows.filter((r) => !r.deleted && r.hidden); // archived
  const trash = rows.filter((r) => r.deleted);
  const counts = { all: live.length, contact: 0, feedback: 0, hidden: hiddenRows.length, trash: trash.length };
  for (const r of live) counts[r.type] = (counts[r.type] || 0) + 1;
  const inTrash = want === 'trash';
  const inHidden = want === 'hidden';
  let shown = inTrash ? trash
    : inHidden ? hiddenRows
      : (want === 'all' ? live : live.filter((r) => (r.type || 'feedback') === want));

  // Two-way filtering (active lists only): by status, and by comment type.
  const fs = url.searchParams.get('fs') || '';   // status filter
  const fc = url.searchParams.get('fc') || '';   // comment filter: pub | int | none
  if (!inTrash && !inHidden) {
    if (STATUS_SET.has(fs)) shown = shown.filter((r) => (STATUS_SET.has(r.status) ? r.status : 'received') === fs);
    if (fc) {
      shown = shown.filter((r) => {
        const vals = Object.values(parseNotes(r.notes));
        const hasPub = vals.some((v) => v.pub);
        const hasInt = vals.some((v) => v.int);
        if (fc === 'pub') return hasPub;
        if (fc === 'int') return hasInt;
        if (fc === 'none') return !hasPub && !hasInt;
        return true;
      });
    }
  }

  const when = (ts) => {
    const d = new Date(ts);
    if (isNaN(d)) return esc(ts);
    const fmt = (tz) => new Intl.DateTimeFormat('en-CA', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false,
    }).format(d).replace(',', '');
    const nyc = rtl ? 'نيويورك' : 'NYC';
    const ksa = rtl ? 'الرياض' : 'Riyadh';
    return `<div>${esc(nyc)} ${esc(fmt('America/New_York'))}</div>` +
           `<div>${esc(ksa)} ${esc(fmt('Asia/Riyadh'))}</div>`;
  };
  const q = (obj) => Object.entries(obj).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  const tab = (key, label) =>
    `<a class="tab${want === key ? ' active' : ''}${key === 'trash' ? ' tab--trash' : ''}" href="?${q({ type: key, lang })}">${label} <span class="n">${counts[key] || 0}</span></a>`;

  // Each action is a tiny same-origin POST form (no JS needed; CSP-safe).
  const backQ = '?' + q({ type: want, lang });
  const actForm = (id, action, label, cls = '') =>
    `<form method="POST" action="${home}"><input type="hidden" name="action" value="${esc(action)}"><input type="hidden" name="id" value="${id}"><input type="hidden" name="back" value="${esc(backQ)}"><button class="act${cls ? ' ' + cls : ''}" type="submit">${label}</button></form>`;

  // Phase dropdown + Set (one form, no JS): options match the row's type.
  const statusForm = (r) => {
    const keys = STATUS_BY_TYPE[r.type === 'contact' ? 'contact' : 'feedback'];
    const cur = keys.includes(r.status) ? r.status : 'received';
    const opts = keys.map((s) => `<option value="${s}"${s === cur ? ' selected' : ''}>${esc(T.st[s])}</option>`).join('');
    // Set is a GET → opens the confirm panel (choose to add a comment or not).
    return `<form method="GET" action="${home}" class="stform"><input type="hidden" name="type" value="${esc(want)}"><input type="hidden" name="lang" value="${esc(lang)}"><input type="hidden" name="panel" value="status"><input type="hidden" name="id" value="${r.id}"><select name="to" class="stsel">${opts}</select><button class="act" type="submit">${esc(T.set)}</button></form>`;
  };

  // A comment box for every step of the process. Each step is its own tiny POST
  // form (CSP-safe, no JS); the current step is marked, and any saved comment is
  // prefilled. Comments show to the visitor on the tracking page.
  const notesEditor = (r) => {
    const notes = parseNotes(r.notes);
    const keys = STATUS_BY_TYPE[r.type === 'contact' ? 'contact' : 'feedback'];
    const cur = keys.includes(r.status) ? r.status : 'received';
    const rows = keys.map((s) => {
      const isCur = s === cur;
      const e = notes[s] || { pub: '', int: '' };
      const has = (e.pub || e.int) ? ' has' : '';
      const head = `<span class="nstep__h"><span class="nstep__dot"></span>${esc(T.st[s])}${isCur ? ` <em>${esc(T.curStep)}</em>` : ''}</span>`;
      if (isCur) {
        // Only the current step can be edited — public + internal fields.
        return `<form method="POST" action="${home}" class="nstep is-cur${has}">`
          + `<input type="hidden" name="action" value="setnote"><input type="hidden" name="id" value="${r.id}">`
          + `<input type="hidden" name="step" value="${s}"><input type="hidden" name="back" value="${esc(backQ)}">`
          + head
          + `<label class="nlbl nlbl--pub">${esc(T.publicNote)}</label><textarea name="pub" class="nsta" rows="2" placeholder="${esc(T.notePh)}">${esc(e.pub)}</textarea>`
          + `<label class="nlbl nlbl--int">${esc(T.internalNote)}</label><textarea name="int" class="nsta nsta--int" rows="2" placeholder="${esc(T.internalPh)}">${esc(e.int)}</textarea>`
          + `<button class="act act--mini" type="submit">${esc(T.saveNote)}</button></form>`;
      }
      // Other steps are read-only.
      return `<div class="nstep${has}">${head}`
        + `<label class="nlbl nlbl--pub">${esc(T.publicNote)}</label><textarea class="nsta" rows="2" readonly placeholder="${esc(T.noComment)}">${esc(e.pub)}</textarea>`
        + `<label class="nlbl nlbl--int">${esc(T.internalNote)}</label><textarea class="nsta nsta--int" rows="2" readonly placeholder="${esc(T.noComment)}">${esc(e.int)}</textarea></div>`;
    }).join('');
    return `<details class="notes"><summary>${esc(T.stepComments)}</summary><div class="notes__body">${rows}</div></details>`;
  };

  // Reply box for contact requests (emails the sender + shows on /track).
  const replyForm = (r) => `<form method="POST" action="${home}" class="rpform"><input type="hidden" name="action" value="reply"><input type="hidden" name="id" value="${r.id}"><input type="hidden" name="back" value="${esc(backQ)}"><textarea name="reply" class="rpta" rows="2" placeholder="${esc(T.replyPh)}">${esc(r.reply || '')}</textarea><button class="act" type="submit">${esc(T.send)}</button></form>`;

  const rowActions = (r) => {
    if (inTrash) {
      return actForm(r.id, 'restore', T.restore) + actForm(r.id, 'purge', T.purge, 'act--danger');
    }
    if (inHidden) {
      return actForm(r.id, 'unhide', T.unhide) + actForm(r.id, 'trash', T.del, 'act--danger') + notesEditor(r);
    }
    return statusForm(r)
      + (r.pinned ? actForm(r.id, 'unpin', T.unpin) : actForm(r.id, 'pin', T.pin))
      + actForm(r.id, 'hide', T.hide)
      + actForm(r.id, 'trash', T.del, 'act--danger')
      + (r.type === 'contact' ? replyForm(r) : '')
      + notesEditor(r);
  };

  // Compact phase tracker for a card (connected dots, current highlighted, red if rejected).
  const miniTracker = (r) => {
    const type = r.type === 'contact' ? 'contact' : 'feedback';
    const nodes = TRACK_NODES[type];
    const st = STATUS_SET.has(r.status) ? r.status : 'received';
    const rejected = type === 'feedback' && st === 'rejected';
    const cur = NODE_INDEX[st] ?? 0;
    const cells = nodes.map((k, i) => {
      let cls = '';
      let glyph = i + 1;
      if (rejected && i === 2) { cls = 'reject'; glyph = '✕'; }
      else if (i < cur) { cls = 'done'; glyph = '✓'; }
      else if (i === cur) { cls = 'cur'; glyph = (st === 'approved' || st === 'implemented' || st === 'replied') ? '✓' : i + 1; }
      const label = rejected && i === 2 ? T.st.rejected : T.st[k];
      const seg = i === 0 ? '' : `<span class="mtrack__seg${(i <= cur && !(rejected && i > 2)) ? ' on' : ''}"></span>`;
      return `${seg}<span class="mtrack__cell"><span class="mtrack__dot ${cls}">${glyph}</span><span class="mtrack__lbl ${cls}">${esc(label)}</span></span>`;
    }).join('');
    return `<div class="mtrack">${cells}</div>`;
  };

  const card = (r) => {
    const t = r.type || 'feedback';
    const st = STATUS_SET.has(r.status) ? r.status : 'received';
    const pill = T.pill[t] || t;
    const pinnedB = r.pinned ? `<span class="badge badge--pin">📌 ${esc(T.pinned)}</span>` : '';
    const statusB = `<span class="badge st--${st}">${esc(T.st[st])}</span>`;
    const tick = r.ticket ? `<span class="tick">${esc(r.ticket)}</span>` : '';
    let who = '';
    if (r.name) who += `<span class="who__name">${esc(r.name)}</span>`;
    if (r.email) who += `<a class="email" href="mailto:${esc(r.email)}">${esc(r.email)}</a>`;
    let page = esc(r.page || '');
    if (r.lang) page += ' &middot; ' + esc(r.lang);
    const isDone = st === 'implemented' || st === 'approved';
    const cls = ['card', r.pinned ? 'is-pinned' : '', isDone ? 'is-done' : '', st === 'rejected' ? 'is-rejected' : ''].filter(Boolean).join(' ');
    const replyShow = r.reply ? `<div class="rpshow" dir="auto">↳ ${esc(r.reply)}</div>` : '';
    return `<article class="${cls}">`
      + `<div class="card__top"><div class="card__tags"><span class="pill ${esc(t)}">${esc(pill)}</span>${statusB}${pinnedB}${tick}</div><div class="card__when">${when(r.ts)}</div></div>`
      + (who ? `<div class="card__who">${who}</div>` : '')
      + `<div class="card__msg" dir="auto">${esc(r.message)}</div>`
      + replyShow
      + (page ? `<div class="card__meta">${page}</div>` : '')
      + (inTrash ? '' : miniTracker(r))
      + `<div class="card__acts">${rowActions(r)}</div>`
      + `</article>`;
  };

  const bodyRows = shown.length === 0
    ? `<div class="empty">${esc(inTrash ? T.emptyTrash : inHidden ? T.emptyHidden : T.empty)}</div>`
    : `<div class="cards">${shown.map(card).join('')}</div>`;

  // Confirm panel: when a status is picked, ask whether to add a comment for it.
  let confirmHtml = '';
  if (url.searchParams.get('panel') === 'status') {
    const pid = Number(url.searchParams.get('id'));
    const to = String(url.searchParams.get('to') || '');
    const r = rows.find((x) => x.id === pid && !x.deleted);
    const validTo = r && STATUS_SET.has(to) && STATUS_BY_TYPE[r.type === 'contact' ? 'contact' : 'feedback'].includes(to);
    if (validTo) {
      const notes = parseNotes(r.notes);
      const e = notes[to] || { pub: '', int: '' };
      const ticket = r.ticket ? esc(r.ticket) : '#' + r.id;
      const fromStatus = STATUS_SET.has(r.status) ? r.status : 'received';
      const msg = String(r.message || '');
      const msgPrev = esc(msg.slice(0, 180)) + (msg.length > 180 ? '…' : '');
      confirmHtml = `<div class="confirm"><div class="confirm__card">`
        + `<h2 class="confirm__h">${esc(T.confirmH)}</h2>`
        + `<div class="confirm__flow"><span class="tick">${ticket}</span><span class="badge st--${fromStatus}">${esc(T.st[fromStatus])}</span><span class="confirm__arrow">→</span><span class="badge st--${to}">${esc(T.st[to])}</span></div>`
        + (msgPrev ? `<p class="confirm__msg" dir="auto">${msgPrev}</p>` : '')
        + `<form method="POST" action="${home}" class="confirm__form">`
        + `<input type="hidden" name="action" value="setstatus"><input type="hidden" name="id" value="${r.id}">`
        + `<input type="hidden" name="status" value="${esc(to)}"><input type="hidden" name="back" value="${esc(backQ)}">`
        + `<label class="confirm__lbl">${esc(T.publicNote)} — <b>${esc(T.st[to])}</b></label>`
        + `<textarea name="pub" class="nsta" rows="3" placeholder="${esc(T.notePh)}">${esc(e.pub)}</textarea>`
        + `<label class="confirm__lbl">${esc(T.internalNote)}</label>`
        + `<textarea name="int" class="nsta nsta--int" rows="2" placeholder="${esc(T.internalPh)}">${esc(e.int)}</textarea>`
        + `<div class="confirm__btns"><button class="act act--go" type="submit" name="mode" value="save">${esc(T.setAndComment)}</button>`
        + `<button class="act" type="submit" name="mode" value="skip">${esc(T.setNoComment)}</button>`
        + `<a class="confirm__cancel" href="${esc(backQ)}">${esc(T.cancel)}</a></div>`
        + `</form></div></div>`;
    }
  }

  // Filter bar: chips for status + comment type (preserve the other filter + tab/lang).
  const fstatuses = want === 'contact' ? STATUS_BY_TYPE.contact
    : want === 'feedback' ? STATUS_BY_TYPE.feedback
      : STATUS_BY_TYPE.feedback.concat(STATUS_BY_TYPE.contact.filter((s) => !STATUS_BY_TYPE.feedback.includes(s)));
  const stChip = (v) => `<a class="chip${fs === v ? ' on' : ''}" href="?${q({ type: want, lang, ...(v ? { fs: v } : {}), ...(fc ? { fc } : {}) })}">${v ? esc(T.st[v]) : esc(T.fAll)}</a>`;
  const ctChip = (v, label) => `<a class="chip${fc === v ? ' on' : ''}" href="?${q({ type: want, lang, ...(fs ? { fs } : {}), ...(v ? { fc: v } : {}) })}">${esc(label)}</a>`;
  const filterBar = inTrash ? '' : `<div class="filters">`
    + `<div class="filtergrp"><span class="filterlbl">${esc(T.filterStatus)}</span>${stChip('')}${fstatuses.map(stChip).join('')}</div>`
    + `<div class="filtergrp"><span class="filterlbl">${esc(T.filterComment)}</span>${ctChip('', T.fAll)}${ctChip('pub', T.fPublic)}${ctChip('int', T.fInternal)}${ctChip('none', T.fNone)}</div>`
    + `</div>`;

  const listHtml = `<div class="stats">`
    + `<div class="stat"><b>${counts.all}</b><span>${esc(T.total)}</span></div>`
    + `<div class="stat"><b>${counts.contact || 0}</b><span>${esc(T.contact)}</span></div>`
    + `<div class="stat"><b>${counts.feedback || 0}</b><span>${esc(T.feedback)}</span></div>`
    + `<div class="stat stat--hidden"><b>${counts.hidden || 0}</b><span>${esc(T.hidden)}</span></div>`
    + `<div class="stat stat--trash"><b>${counts.trash || 0}</b><span>${esc(T.trash)}</span></div></div>`
    + `<nav class="tabs">${tab('all', T.all)}${tab('contact', T.contact)}${tab('feedback', T.feedback)}<span class="tabsp"></span>${tab('hidden', T.hidden)}${tab('trash', T.trash)}</nav>`
    + filterBar
    + bodyRows;

  const htmlDoc = `<!doctype html><html lang="${lang}" dir="${T.dir}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${esc(T.title)}</title>
<style>
  ${FONT_CSS}
  :root{color-scheme:dark;
    --bg:#1c0f36;--panel:#2a1a4d;--panel-2:#241541;--line:rgba(255,255,255,.10);--line-2:rgba(255,255,255,.17);
    --ink:#f0ebe0;--muted:#9c93b5;--muted-2:#7c7398;--accent:#f5a05c;--accent-ink:#20103d;
    --green:#7fd6a3;--red:#ff9a9a;--blue:#9fc0ff;--violet:#c9b6ff}
  *{box-sizing:border-box}
  body{margin:0;padding:26px 20px 64px;color:var(--ink);font:15px/1.5 ${FONT_STACK};-webkit-font-smoothing:antialiased;
    background:radial-gradient(1100px 460px at 82% -12%,rgba(245,160,92,.10),transparent 60%),var(--bg)}
  .wrap{max-width:1140px;margin:0 auto}
  /* header */
  header{display:flex;align-items:center;gap:12px;margin-bottom:2px}
  header img{height:30px;width:auto}
  h1{font-size:20px;font-weight:600;margin:0;letter-spacing:.01em}
  header .sp{flex:1}
  .hbtn{color:var(--muted);text-decoration:none;font-size:12.5px;border:1px solid var(--line-2);
    padding:7px 13px;border-radius:999px;white-space:nowrap;transition:.15s}
  .hbtn:hover{color:var(--ink);border-color:var(--accent)}
  .hbtn--primary{color:var(--accent);border-color:rgba(245,160,92,.4)}
  .guestbar{margin:0 0 18px;padding:12px 16px;border-radius:12px;font-size:13.5px;
    background:rgba(159,192,255,.12);border:1px solid rgba(159,192,255,.35);color:#cfe0ff}
  .sub{color:var(--muted);margin:4px 0 18px;font-size:13px}
  /* stat cards */
  .stats{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 18px}
  .stat{flex:1 1 120px;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:13px 16px}
  .stat b{display:block;font-size:24px;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums}
  .stat span{font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
  .stat--trash b{color:var(--violet)}
  .stat--hidden b{color:var(--muted)}
  /* tabs */
  .tabs{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:18px;background:var(--panel-2);
    padding:5px;border-radius:12px;border:1px solid var(--line);width:fit-content;max-width:100%}
  .tab{text-decoration:none;color:var(--muted);padding:7px 14px;border-radius:8px;font-size:13px;font-weight:500;transition:.15s;white-space:nowrap}
  .tab:hover{color:var(--ink);background:rgba(255,255,255,.05)}
  .tab.active{background:var(--accent);color:var(--accent-ink);font-weight:600}
  .tab .n{opacity:.65;font-variant-numeric:tabular-nums;margin-inline-start:4px}
  .tab.active .n{opacity:.85}
  .tab--trash{color:var(--violet)}
  .tabsp{flex:1}
  /* cards */
  .cards{display:grid;gap:14px}
  .card{position:relative;overflow:hidden;background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:16px 18px 16px 20px}
  .card::before{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:3px;background:transparent}
  .card.is-pinned::before{background:var(--accent)}
  .card.is-done::before{background:var(--green)}
  .card.is-rejected::before{background:#ff7a7a}
  .card__top{display:flex;align-items:flex-start;gap:12px;margin-bottom:10px}
  .card__tags{display:flex;align-items:center;gap:7px;flex-wrap:wrap;flex:1}
  .card__when{color:var(--muted-2);font-size:11px;text-align:end;white-space:nowrap;line-height:1.55}
  .card__who{font-size:13px;margin-bottom:9px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
  .card__who .who__name{font-weight:600}
  .card__msg{white-space:pre-wrap;word-break:break-word;color:var(--ink);font-size:14.5px;line-height:1.55}
  .card.is-rejected .card__msg,.card.is-done .card__msg{opacity:.72}
  .card__meta{color:var(--muted-2);font-size:11px;margin-top:9px;word-break:break-word}
  .card__acts{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start;margin-top:14px;padding-top:14px;border-top:1px solid var(--line)}
  /* mini status tracker */
  .mtrack{display:flex;align-items:flex-start;margin:16px 0 4px;padding:2px 2px 0}
  .mtrack__cell{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:6px;width:74px}
  .mtrack__dot{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;
    border:2px solid var(--line-2);background:var(--panel-2);color:var(--muted)}
  .mtrack__dot.done,.mtrack__dot.cur{border-color:var(--green);color:var(--green)}
  .mtrack__dot.done{background:rgba(120,200,150,.16)}
  .mtrack__dot.cur{box-shadow:0 0 0 4px rgba(120,200,150,.14)}
  .mtrack__dot.reject{border-color:#ff7a7a;color:var(--red);background:rgba(255,90,90,.14);box-shadow:0 0 0 4px rgba(255,90,90,.12)}
  .mtrack__lbl{font-size:10px;line-height:1.25;text-align:center;color:var(--muted-2);max-width:74px}
  .mtrack__lbl.done,.mtrack__lbl.cur{color:var(--ink)}
  .mtrack__lbl.reject{color:#ff8f8f}
  .mtrack__seg{flex:1 1 auto;height:2px;margin:12px -6px 0;border-radius:2px;
    background:repeating-linear-gradient(90deg,var(--line-2) 0 6px,transparent 6px 12px)}
  .mtrack__seg.on{background:var(--green)}
  /* confirm panel */
  .confirm{display:flex;justify-content:center;padding:8px 0 20px}
  .confirm__card{width:100%;max-width:560px;background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:22px 24px}
  .confirm__h{margin:0 0 14px;font-size:17px;font-weight:600}
  .confirm__flow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px}
  .confirm__arrow{color:var(--muted);font-weight:700}
  .confirm__msg{margin:0 0 18px;color:var(--muted);font-size:13px;line-height:1.5;
    padding:10px 12px;background:var(--panel-2);border:1px solid var(--line);border-radius:10px;white-space:pre-wrap;word-break:break-word}
  .confirm__form{display:flex;flex-direction:column;gap:9px}
  .confirm__lbl{font-size:12.5px;color:var(--muted)}
  .confirm__lbl b{color:var(--ink)}
  .confirm__btns{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:6px;direction:ltr}
  .act--go{background:var(--accent);color:var(--accent-ink);border-color:transparent;font-weight:700}
  .act--go:hover{filter:brightness(1.06);color:var(--accent-ink)}
  .confirm__cancel{color:var(--muted);text-decoration:none;font-size:12.5px;margin-inline-start:auto}
  .confirm__cancel:hover{color:var(--ink)}
  /* pills & badges */
  .pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;background:rgba(255,255,255,.1);color:#cfc7e2}
  .pill.contact{background:rgba(245,160,92,.2);color:var(--accent)}
  .pill.feedback{background:rgba(159,192,255,.16);color:var(--blue)}
  .badge{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-size:10.5px;font-weight:700;letter-spacing:.02em}
  .badge--pin{background:rgba(245,160,92,.2);color:var(--accent)}
  .tick{font-family:ui-monospace,"SF Mono",Menlo,monospace;font-size:11px;color:var(--muted);letter-spacing:.03em;
    background:rgba(255,255,255,.05);padding:3px 8px;border-radius:6px}
  .st--received{background:rgba(255,255,255,.1);color:#c9c2da}
  .st--under_consideration,.st--under_review{background:rgba(245,160,92,.2);color:var(--accent)}
  .st--approved,.st--replied{background:rgba(120,200,150,.18);color:var(--green)}
  .st--rejected{background:rgba(255,120,120,.18);color:var(--red)}
  .st--implemented{background:rgba(120,170,255,.18);color:var(--blue)}
  .rpshow{margin-top:10px;padding:10px 12px;border-inline-start:2px solid var(--green);
    background:rgba(120,200,150,.07);border-radius:0 8px 8px 0;color:#bfe9dc;font-size:13px;white-space:pre-wrap;word-break:break-word}
  a.email{color:var(--accent);text-decoration:none}a.email:hover{text-decoration:underline}
  .meta{color:var(--muted-2);font-size:11px}
  .empty{color:var(--muted);padding:64px 0;text-align:center;font-size:14px;
    background:var(--panel);border:1px dashed var(--line-2);border-radius:16px}
  /* controls */
  .act{cursor:pointer;font:600 12px/1 ${FONT_STACK};color:#d9d2ea;background:rgba(255,255,255,.06);
    border:1px solid var(--line-2);border-radius:8px;padding:8px 12px;transition:.15s}
  .act:hover{color:#fff;border-color:var(--accent)}
  .act--danger{color:var(--red);border-color:rgba(255,120,120,.3)}
  .act--danger:hover{color:#fff;background:rgba(220,70,70,.35);border-color:#ff7a7a}
  .act--mini{padding:6px 12px;font-size:11.5px}
  .stform{display:inline-flex;gap:5px}
  .stsel{background:rgba(255,255,255,.06);color:#e9e4f2;border:1px solid var(--line-2);border-radius:8px;
    padding:7px 9px;font:600 12px/1 ${FONT_STACK};cursor:pointer}
  .stsel option{background:#20103d;color:#f0ebe0}
  .rpform{display:flex;flex-direction:column;gap:6px;flex:1 1 260px;min-width:220px}
  .rpta{background:rgba(255,255,255,.06);color:#e9e4f2;border:1px solid var(--line-2);border-radius:8px;
    padding:9px 11px;font:400 12.5px/1.45 ${FONT_STACK};resize:vertical}
  .rpform .act{align-self:flex-start}
  /* step comments */
  .notes{flex:1 1 100%;margin-top:2px}
  .notes>summary{cursor:pointer;list-style:none;display:inline-flex;align-items:center;gap:6px;
    font:600 12px/1 ${FONT_STACK};color:var(--violet);padding:7px 12px;border:1px solid rgba(201,182,255,.3);border-radius:999px}
  .notes>summary::-webkit-details-marker{display:none}
  .notes>summary::before{content:"💬";font-size:12px}
  .notes[open]>summary{margin-bottom:12px}
  .notes__body{display:flex;flex-direction:row;flex-wrap:wrap;align-items:stretch;gap:10px}
  .nstep{display:flex;flex-direction:column;gap:7px;padding:11px;border-radius:12px;
    background:var(--panel-2);border:1px solid var(--line);flex:1 1 200px;min-width:180px}
  .nstep.is-cur{border-color:rgba(245,160,92,.5);background:rgba(245,160,92,.07)}
  .nstep.has{border-color:rgba(120,200,150,.4)}
  .nstep__h{display:flex;align-items:center;gap:7px;font:600 12px/1.2 ${FONT_STACK};color:#e9e4f2}
  .nstep__h em{font-style:normal;font-weight:700;font-size:9px;text-transform:uppercase;letter-spacing:.05em;
    color:var(--accent);background:rgba(245,160,92,.16);padding:2px 6px;border-radius:999px}
  .nstep__dot{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.25);flex:0 0 auto}
  .nstep.is-cur .nstep__dot{background:var(--accent)}
  .nstep.has .nstep__dot{background:var(--green)}
  .nsta{width:100%;background:rgba(255,255,255,.06);color:#e9e4f2;border:1px solid var(--line-2);border-radius:8px;
    padding:8px 10px;font:400 12.5px/1.45 ${FONT_STACK};resize:vertical;flex:1;min-height:60px}
  .nsta[readonly]{background:rgba(255,255,255,.02);color:#b7b0cc;cursor:default;resize:none}
  .nsta--int{background:rgba(201,182,255,.06);border-color:rgba(201,182,255,.25)}
  .nlbl{font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-top:2px}
  .nlbl--pub{color:var(--green)}
  .nlbl--int{color:var(--violet)}
  /* filter bar */
  .filters{display:flex;flex-wrap:wrap;gap:16px;margin:0 0 16px;padding:12px 14px;background:var(--panel-2);border:1px solid var(--line);border-radius:12px}
  .filtergrp{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .filterlbl{font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--muted-2);margin-inline-end:2px}
  .chip{text-decoration:none;color:var(--muted);font-size:12px;padding:5px 11px;border-radius:999px;border:1px solid var(--line-2);transition:.15s;white-space:nowrap}
  .chip:hover{color:var(--ink);border-color:var(--accent)}
  .chip.on{background:var(--accent);color:var(--accent-ink);border-color:transparent;font-weight:600}
  @media (max-width:640px){body{padding:16px 12px 50px}.card__when{text-align:start}.stat{flex-basis:calc(50% - 5px)}}
</style></head><body><div class="wrap">
<header>
  <img src="/images/logowhite.png" alt="">
  <h1>${esc(T.h1)}</h1>
  <span class="sp"></span>
  <a class="hbtn hbtn--primary" href="https://www.motabagani.com">${esc(T.back)}</a>
  <a class="hbtn" href="?${q({ type: want, lang: rtl ? 'en' : 'ar' })}">${esc(T.toggle)}</a>
  ${isGuest ? '' : `<a class="hbtn" href="${base}/rafeeq">${esc(rtl ? 'رفيق: طالب مكتمل' : 'Rafeeq: onboarded student')}</a>`}
  <a class="hbtn" href="${logoutPath}">${esc(T.signout)}</a>
</header>
<p class="sub">${esc(isGuest ? T.guestSub : T.welcome)}</p>
${isGuest ? `<div class="guestbar">${esc(T.guestBanner)}</div>` : ''}
${confirmHtml || listHtml}
</div></body></html>`;

  // Persist the language choice when it came in on the query string.
  const extra = url.searchParams.get('lang')
    ? { 'Set-Cookie': `admin_lang=${lang}; ${cookieBase}; Max-Age=31536000` }
    : {};
  return new Response(htmlDoc, { headers: adminSecHeaders(extra) });
}


/* ============================================================
   Life dashboard — life.motabagani.com (reuses the admin login).
   Phone-first RTL. Live prayer times + Hijri date (Aladhan), a
   sleep/wake engine off Fajr, and schedule cards (empty until the
   syllabi are loaded). MTA is wired but needs MTA_API_KEY + a
   configured commute; until then the commute card shows a setup state.
   ============================================================ */

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
function toAr(s) { return String(s).replace(/\d/g, (d) => AR_DIGITS[+d]); }

// "05:45" (24h) -> "٥:٤٥ ص" (Arabic 12h)
function ar12(hhmm) {
  const m = /(\d{1,2}):(\d{2})/.exec(hhmm || '');
  if (!m) return '—';
  let h = +m[1]; const min = m[2];
  const mer = h < 12 ? 'ص' : 'م';
  h = h % 12; if (h === 0) h = 12;
  return `${toAr(h)}:${toAr(min)} ${mer}`;
}
function minsOf(hhmm) { const m = /(\d{1,2}):(\d{2})/.exec(hhmm || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; }
function hhmmOf(mins) { const h = Math.floor(((mins % 1440) + 1440) % 1440 / 60); const mm = ((mins % 60) + 60) % 60; return `${h}:${String(mm).padStart(2, '0')}`; }

// Fetch today's NYC prayer times + Hijri date from Aladhan (no key needed).
async function fetchPrayer() {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const g = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const dd = `${g.day}-${g.month}-${g.year}`;
    const res = await fetch(`https://api.aladhan.com/v1/timings/${dd}?latitude=40.7128&longitude=-74.0060&method=2`, { cf: { cacheTtl: 1800 } });
    if (!res.ok) return null;
    const j = await res.json();
    return j && j.data ? j.data : null;
  } catch { return null; }
}

// Minutes since local midnight, NYC.
function nycNowMins() {
  const t = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  return minsOf(t);
}
// Day of week in NYC, 0=Sun … 6=Sat.
function nycDow(d = new Date()) {
  const wd = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short' }).format(d);
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wd);
}

/* ---- MTA route bullets (from the bundled `mta-subway-bullets` v1.1.0 package,
   author Lou Huang, CC0, unofficial & unaffiliated with the MTA — see
   README/package.json). SVGs are copied to /images/mta at build time; we serve
   them locally and never hotlink or recolor. Bullet = artwork only; the route id
   must come from real journey/config data, never guessed. ---- */
const MTA_ROUTES = new Set(['1', '2', '3', '4', '5', '6', '6d', '7', '7d', 'a', 'c', 'e', 'b', 'd', 'f', 'fd', 'g', 'h', 'j', 'l', 'm', 'n', 'q', 'r', 's', 'sf', 'sir', 'sr', 't', 'w', 'z']);
const MTA_NAMES = { s: ['42 St Shuttle', 'مكوك الشارع ٤٢'], sf: ['Franklin Av Shuttle', 'مكوك فرانكلين'], sr: ['Rockaway Park Shuttle', 'مكوك روكاواي بارك'], h: ['Rockaway Park Shuttle', 'مكوك روكاواي بارك'], sir: ['Staten Island Railway', 'قطار ستاتن آيلاند'] };
function routeName(id, ar) {
  const k = String(id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (MTA_NAMES[k]) return MTA_NAMES[k][ar ? 1 : 0];
  const up = String(id || '').toUpperCase();
  return ar ? `قطار ${up}` : `${up} train`;
}
// Returns an <img> to the bundled bullet, or a neutral (non-color) fallback for
// unknown routes. opts: { express, size:'sm'|'std'|'lg', ar }
function routeBullet(id, opts = {}) {
  const { express = false, size = 'std', ar = false } = opts;
  const base = String(id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  let file = base;
  if (express && MTA_ROUTES.has(base + 'd')) file = base + 'd';
  const px = size === 'lg' ? 72 : (size === 'sm' ? 22 : 44);
  const label = routeName(id, ar);
  if (MTA_ROUTES.has(file)) {
    const dia = file.endsWith('d');
    const w = dia ? Math.round(px * 1.18) : px; // diamonds read smaller — enlarge
    return `<img class="rb" src="/images/mta/${file}.svg" width="${w}" height="${w}" alt="${esc(label)}" decoding="async" loading="lazy">`;
  }
  const txt = String(id || '?').toUpperCase().slice(0, 3);
  const un = ar ? `خط ${txt} (غير مؤكد)` : `${txt} line (unverified)`;
  return `<span class="rb rb--unknown" role="img" aria-label="${esc(un)}" style="width:${px}px;height:${px}px;font-size:${Math.round(px * 0.42)}px">${esc(txt)}</span>`;
}

/* ============================================================
   Live commute planner — real MTA GTFS-Realtime.
   No API key required (public feeds). Fetched server-side by the
   Worker (the page CSP blocks browser fetches). We decode the
   protobuf by hand (Workers-safe: no deps, no eval) and compute the
   next real trains from DeKalb Av / Jay St–MetroTech that arrive
   soonest at the building where the next class meets. Route bullets
   come from the bundled mta-subway-bullets package; route ids come
   from the feed — never guessed.
   ============================================================ */
const MTA_FEED = (f) => `https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fgtfs-${f}`;
// Stops (from MTA GTFS static). Origins in Brooklyn; arrivals near NYU.
const MTA_STOP = {
  R30: { n: ['ديكالب أفينيو', 'DeKalb Av'], lat: 40.690635, lon: -73.981824 },
  R29: { n: ['جاي ستريت–ميتروتك', 'Jay St–MetroTech'], lat: 40.692180, lon: -73.985942 },
  A41: { n: ['جاي ستريت–ميتروتك', 'Jay St–MetroTech'], lat: 40.692338, lon: -73.987342 },
  R21: { n: ['شارع ٨ – NYU', '8 St–NYU'], lat: 40.730328, lon: -73.992629 },
  D20: { n: ['غرب ٤ – واشنطن سكوير', 'W 4 St–Wash Sq'], lat: 40.732338, lon: -74.000495 },
  A32: { n: ['غرب ٤ – واشنطن سكوير', 'W 4 St–Wash Sq'], lat: 40.732338, lon: -74.000495 },
  D21: { n: ['برودواي–لافاييت', 'Broadway–Lafayette St'], lat: 40.725297, lon: -73.996204 },
  636: { n: ['أستور بليس', 'Astor Pl'], lat: 40.730054, lon: -73.991070 },
};
// Home (343 Gold St, floor 10) → walking minutes to each origin platform at a
// normal pace (~1.5 m/s), plus a fixed floor-10 elevator/lobby egress buffer.
const HOME = { egress: 3, walk: { R30: 5, R29: 6, A41: 7 } };
// Verified against the live feeds: which routes serve which origin toward
// Manhattan (northbound "N"), and which NYU-area stops they reach.
const MTA_CANDS = [
  { o: 'R30', r: 'R', feed: 'nqrw', arr: ['R21'] },
  { o: 'R30', r: 'B', feed: 'bdfm', arr: ['D21', 'D20'] },
  { o: 'R30', r: 'D', feed: 'bdfm', arr: ['D20', 'D21'] },
  { o: 'R29', r: 'R', feed: 'nqrw', arr: ['R21'] },
  { o: 'A41', r: 'F', feed: 'bdfm', arr: ['D21', 'D20'] },
  { o: 'A41', r: 'A', feed: 'ace', arr: ['A32'] },
  { o: 'A41', r: 'C', feed: 'ace', arr: ['A32'] },
];
// Minimal protobuf reader → Map<fieldNo, value[]>. Uint8Array for len-delimited.
function pbParse(buf) {
  const m = new Map(); let i = 0; const n = buf.length;
  const vint = () => { let r = 0, s = 0, b; do { b = buf[i++]; r += (b & 0x7f) * 2 ** s; s += 7; } while (b & 0x80); return r; };
  while (i < n) {
    const tag = vint(); const f = tag >>> 3; const wt = tag & 7; let v;
    if (wt === 0) v = vint();
    else if (wt === 2) { const len = vint(); v = buf.subarray(i, i + len); i += len; }
    else if (wt === 1) { i += 8; v = null; }
    else if (wt === 5) { i += 4; v = null; }
    else break;
    if (!m.has(f)) m.set(f, []);
    m.get(f).push(v);
  }
  return m;
}
const pbStr = (u) => new TextDecoder().decode(u);
// Decode a GTFS-RT feed into [{ route, stops:{ stopId:{t, idx} } }] (t = unix secs).
function mtaDecode(buf) {
  const trips = [];
  const root = pbParse(buf);
  for (const e of (root.get(2) || [])) {
    const ent = pbParse(e);
    if (!ent.get(3)) continue;
    const tu = pbParse(ent.get(3)[0]);
    if (!tu.get(1)) continue;
    const trip = pbParse(tu.get(1)[0]);
    const route = trip.get(5) ? pbStr(trip.get(5)[0]) : '';
    const stops = {}; let idx = 0;
    for (const s of (tu.get(2) || [])) {
      const su = pbParse(s);
      const sid = su.get(4) ? pbStr(su.get(4)[0]) : '';
      if (!sid) { idx++; continue; }
      let t = 0;
      const ev = su.get(3) || su.get(2); // departure, else arrival
      if (ev) { const e2 = pbParse(ev[0]); if (e2.get(2)) t = Number(e2.get(2)[0]); }
      stops[sid] = { t, idx };
      idx++;
    }
    trips.push({ route, stops });
  }
  return trips;
}
function haversineM(a, b) {
  const R = 6371000, toR = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toR, dLon = (b.lon - a.lon) * toR;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
const walkMin = (stopId, b) => Math.max(2, Math.round(haversineM(MTA_STOP[stopId], b) / 80)); // ~80 m/min
// Returns { live, options:[...], updated } or { live:false }.
async function planCommute(building, nowUnix) {
  const feeds = [...new Set(MTA_CANDS.map((c) => c.feed))];
  const got = {};
  await Promise.all(feeds.map(async (f) => {
    try {
      const res = await fetch(MTA_FEED(f), { cf: { cacheTtl: 20, cacheEverything: true } });
      if (res.ok) got[f] = mtaDecode(new Uint8Array(await res.arrayBuffer()));
    } catch { /* feed down */ }
  }));
  if (!Object.keys(got).length) return { live: false };
  const opts = [];
  for (const c of MTA_CANDS) {
    const trips = got[c.feed]; if (!trips) continue;
    const oN = c.o + 'N';
    const cand = [];
    for (const tr of trips) {
      if (tr.route !== c.r) continue;
      const on = tr.stops[oN];
      if (!on || !on.t || on.t < nowUnix) continue;
      let best = null;
      for (const a of c.arr) {
        const an = tr.stops[a + 'N'];
        if (an && an.t > on.t && an.idx > on.idx) { best = { arr: a, at: an.t }; break; }
      }
      if (!best) continue;
      const walk = walkMin(best.arr, building);
      cand.push({ o: c.o, r: c.r, dep: on.t, arr: best.arr, at: best.at, walk, eta: best.at + walk * 60 });
    }
    cand.sort((x, y) => x.dep - y.dep);
    opts.push(...cand.slice(0, 2));
  }
  opts.sort((x, y) => x.eta - y.eta);
  // De-dup near-identical (same route/origin/dep)
  const seen = new Set(); const out = [];
  for (const o of opts) { const k = o.o + o.r + o.dep; if (seen.has(k)) continue; seen.add(k); out.push(o); }
  return { live: true, options: out.slice(0, 6), updated: nowUnix };
}

function lifeSecHeaders(nonce, extra = {}) {
  return {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, noarchive, nofollow',
    'Content-Security-Policy':
      "default-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; " +
      `img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; script-src 'nonce-${nonce}'`,
    ...extra,
  };
}

function lifeLoginPage(error) {
  return `<!doctype html><html lang="ar" dir="rtl"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>لوحة الحياة — تسجيل الدخول</title>
<style>${FONT_CSS}
  :root{color-scheme:dark}*{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
    color:#f0ebe0;font:15px/1.5 ${FONT_STACK};background:#160b26;padding:24px}
  form{width:min(420px,100%);background:rgba(32,16,61,.9);border:1px solid rgba(255,255,255,.10);
    border-radius:22px;padding:30px}
  .brand{display:flex;align-items:center;gap:12px;margin-bottom:24px}
  .brand img{height:40px}
  .brand .t{font-size:20px;font-weight:600;margin:0}.brand .t small{display:block;font-weight:400;opacity:.85;font-size:.75em}
  label{display:block;margin:18px 2px 8px;font-size:14px;color:#e7e0f4}
  input{width:100%;background:transparent;border:2px solid rgba(255,255,255,.5);border-radius:10px;
    color:#f0ebe0;font:inherit;padding:12px 14px;outline:none}
  input:focus-visible{border-color:#f5a05c;outline:2px solid #f5a05c;outline-offset:2px}
  button:focus-visible{outline:3px solid #f4efe6;outline-offset:2px}
  button{margin-top:24px;width:100%;padding:14px;border:0;border-radius:999px;cursor:pointer;
    background:#f5a05c;color:#20103d;font:700 15px/1 ${FONT_STACK}}
  .err{color:#ff9a9a;font-weight:600;margin-top:16px}
  .back{display:block;margin-top:18px;color:#b7aecb;text-decoration:none;font-size:13px}
</style></head><body>
<form method="POST" action="/">
  <div class="brand"><img src="/images/logowhite.png" alt="" aria-hidden="true">
    <h1 class="t">لوحة الحياة<small>Life Dashboard</small></h1></div>
  <label for="life-user">اسم المستخدم · Username</label>
  <input id="life-user" name="username" autocomplete="username" autofocus required>
  <label for="life-pass">كلمة المرور · Password</label>
  <input id="life-pass" name="password" type="password" autocomplete="current-password" required>
  ${error ? `<p class="err" role="alert">${esc(error)}</p>` : ''}
  <button type="submit">تسجيل الدخول</button>
  <a class="back" href="https://www.motabagani.com">← العودة إلى الموقع</a>
</form></body></html>`;
}

async function handleLife(request, env, url) {
  const cookieBase = 'Path=/; HttpOnly; Secure; SameSite=Strict';

  if (url.pathname === '/logout') {
    return new Response('', { status: 302, headers: { Location: '/', 'Set-Cookie': `life_session=; ${cookieBase}; Max-Age=0` } });
  }

  const ipHash = await clientIpHash(request, env);
  const authed = !!(await validSession(readCookie(request, 'life_session'), env));

  // Prayer log — cross-device sync (D1). JSON POST from the authed dashboard.
  if (url.pathname === '/api/prayed' && request.method === 'POST') {
    const jsonRes = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    if (!authed) return jsonRes({ ok: false, error: 'auth' }, 401);
    const body = await request.json().catch(() => null);
    const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    const day = body && typeof body.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.day) ? body.day : '';
    const prayer = body && PRAYERS.includes(body.prayer) ? body.prayer : '';
    if (!day || !prayer) return jsonRes({ ok: false, error: 'bad' }, 400);
    try {
      if (body.prayed) {
        await env.DB.prepare('INSERT OR REPLACE INTO prayer_log (day, prayer, updated_at) VALUES (?, ?, ?)').bind(day, prayer, new Date().toISOString()).run();
      } else {
        await env.DB.prepare('DELETE FROM prayer_log WHERE day = ? AND prayer = ?').bind(day, prayer).run();
      }
      return jsonRes({ ok: true });
    } catch { return jsonRes({ ok: false, error: 'db' }, 500); }
  }

  if (request.method === 'POST') {
    const form = await request.formData().catch(() => null);
    if (await loginLocked(env, ipHash)) {
      return new Response(lifeLoginPage('محاولات كثيرة، حاول لاحقًا.'), { status: 429, headers: lifeSecHeaders('x', { 'Retry-After': '900' }) });
    }
    const u = form ? String(form.get('username') || '') : '';
    const p = form ? String(form.get('password') || '') : '';
    const okUser = !!env.ADMIN_USER ? timingEq(u, env.ADMIN_USER) : u === 'admin';
    const okPass = !!env.ADMIN_PASSWORD && timingEq(p, env.ADMIN_PASSWORD);
    if (okUser && okPass) {
      await clearLoginFails(env, ipHash);
      const token = await makeSession(env, 'admin');
      return new Response('', { status: 302, headers: { Location: '/', 'Set-Cookie': `life_session=${token}; ${cookieBase}; Max-Age=${SESSION_MS / 1000}` } });
    }
    await noteLoginFail(env, ipHash);
    return new Response(lifeLoginPage('بيانات الدخول غير صحيحة.'), { status: 401, headers: lifeSecHeaders('x') });
  }

  if (!authed) return new Response(lifeLoginPage(''), { headers: lifeSecHeaders('x') });

  // ---- Authenticated: build the dashboard ----
  const nonce = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const pd = await fetchPrayer();

  // Language (bilingual, like the rest of the site): ?lang overrides the cookie.
  const qLang = url.searchParams.get('lang');
  const lang = (qLang === 'en' || qLang === 'ar') ? qLang : (readCookie(request, 'life_lang') === 'en' ? 'en' : 'ar');
  const ar = lang === 'ar';
  const VALID_VIEWS = ['home', 'academics', 'schedule', 'prayer', 'exams', 'assignments', 'commute', 'sleep'];
  const view = VALID_VIEWS.includes(url.searchParams.get('v')) ? url.searchParams.get('v') : 'home';

  const time12 = (hhmm) => {
    const m = /(\d{1,2}):(\d{2})/.exec(hhmm || ''); if (!m) return '—';
    let h = +m[1]; const min = m[2]; const pm = h >= 12; h = h % 12 || 12;
    return ar ? `${toAr(h)}:${toAr(min)} ${pm ? 'م' : 'ص'}` : `${h}:${min} ${pm ? 'PM' : 'AM'}`;
  };

  const now = new Date();
  const nowMins = nycNowMins();
  const dow = nycDow(now);
  const todayISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(now);
  const todayMid = new Date(todayISO + 'T00:00:00Z');
  const daysUntil = (iso) => Math.round((new Date(iso + 'T00:00:00Z') - todayMid) / 86400000);

  // Which prayers are marked prayed today (D1, synced across devices).
  let prayedToday = new Set();
  try {
    const rows = await env.DB.prepare('SELECT prayer FROM prayer_log WHERE day = ?').bind(todayISO).all();
    prayedToday = new Set((rows.results || []).map((r) => r.prayer));
  } catch { /* offline / no table → empty (client still works) */ }

  // Header date / time.
  const gregRaw = new Intl.DateTimeFormat(ar ? 'ar' : 'en-US', { timeZone: 'America/New_York', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
  const greg = ar ? toAr(gregRaw) : gregRaw; // consistent Arabic-Indic numerals in Arabic mode
  const nowHM = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false }).format(now); // "14:07" for datetime attr
  const t0raw = new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', hour12: true }).format(now);
  const t0 = ar ? toAr(t0raw) : t0raw;
  const hourNyc = +new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', hour12: false }).format(now);
  let hijri = '';
  if (pd && pd.date && pd.date.hijri) { const h = pd.date.hijri; hijri = ar ? `${toAr(h.day)} ${h.month.ar} ${toAr(h.year)} هـ` : `${h.day} ${h.month.en} ${h.year} AH`; }

  // ---- Bilingual strings ----
  const T = ar ? {
    name: 'هاشم', academics: 'الدراسة', schedule: 'الجدول',
    prayer: 'الصلاة', current: 'الصلاة الحالية', adhan: 'الأذان', prayed: 'صلّيت؟', yes: 'نعم', undo: 'تراجع', saved: 'تم التسجيل', saveFail: 'تعذّر الحفظ', accumulated: 'الصلوات الفائتة', none: 'لا يوجد', tz: 'بتوقيت نيويورك',
    exams: 'الاختبارات', assignments: 'الواجبات', commute: 'الرَّوحة للجامعة', sleep: 'النوم',
    wake: 'الاستيقاظ', bed: 'النوم قبل', target: 'المدة المستهدفة', hours8: '٨ ساعات', atFajr: 'عند الفجر',
    nextLecture: 'محاضرتك القادمة', getting: 'الوصول', at: 'في', today: 'اليوم', tomorrow: 'غدًا', online: 'عبر الإنترنت — لا حاجة للتنقّل',
    from: 'من', dest: 'الوجهة', leaveBy: 'اخرج قبل', arrive: 'الوصول المتوقّع', classStart: 'بداية المحاضرة',
    logout: 'تسجيل الخروج', site: 'الموقع ←', toggle: 'EN', toggleFull: 'Switch to English', skip: 'تخطَّ إلى المحتوى', back: 'رجوع', home: 'الرئيسية',
    emptyExams: 'لا اختبارات قادمة.', emptyAssign: 'لا واجبات مستحقّة — ستُزامَن من Gradescope عند ربطه.',
    prayerFail: 'تعذّر جلب مواقيت الصلاة الآن.', mtaFail: 'معلومات الخدمة المباشرة غير متاحة. يُعرض الموعد المجدول.', noRoute: 'لم تُضبط محطة الانطلاق بعد.',
    scheduled: 'مجدول', live: 'مباشر', updated: 'آخر تحديث', daysLeft: (n) => `متبقٍ ${toAr(n)} ${n === 1 ? 'يوم' : (n === 2 ? 'يومان' : 'يوم')}`, overdue: 'فات موعده', dueSoon: 'قريب', upcoming: 'قادم', dueToday: 'اليوم',
    greet: hourNyc < 12 ? 'صباح الخير' : (hourNyc < 18 ? 'طاب مساؤك' : 'مساء الخير'),
    sbLeaveNow: 'اخرج الآن', sbLateClass: 'متأخر عن المحاضرة', sbLeaveSoon: 'استعد للخروج', sbPrayer: 'تأخرت الصلاة', sbClear: 'لا شيء عاجل',
    sleepOnTarget: 'ضمن الهدف', sleepSoon: 'اقترب وقت النوم', sleepPast: 'تجاوزت وقت النوم', sleepNA: 'الجدول غير متاح', minsShort: 'د',
  } : {
    name: 'Hashim', academics: 'Academics', schedule: 'Schedule',
    prayer: 'Prayer', current: 'Current prayer', adhan: 'Adhan', prayed: 'Prayed?', yes: 'Yes', undo: 'Undo', saved: 'Saved', saveFail: 'Couldn’t save', accumulated: 'Missed (qadā)', none: 'None', tz: 'New York time',
    exams: 'Exams', assignments: 'Assignments', commute: 'Commute to campus', sleep: 'Sleep',
    wake: 'Wake', bed: 'Sleep by', target: 'Target', hours8: '8 hours', atFajr: 'at Fajr',
    nextLecture: 'Your next lecture', getting: 'Getting there', at: 'at', today: 'Today', tomorrow: 'Tomorrow', online: 'Online — no commute',
    from: 'from', dest: 'Destination', leaveBy: 'Leave by', arrive: 'Est. arrival', classStart: 'Class starts',
    logout: 'Sign out', site: 'Site →', toggle: 'ع', toggleFull: 'التبديل إلى العربية', skip: 'Skip to content', back: 'Back', home: 'Home',
    emptyExams: 'No upcoming exams.', emptyAssign: 'Nothing due — syncs from Gradescope once connected.',
    prayerFail: 'Couldn’t load prayer times right now.', mtaFail: 'Real-time service information is unavailable. Showing the scheduled trip.', noRoute: 'Home station not set yet.',
    scheduled: 'Scheduled', live: 'Live', updated: 'Updated', daysLeft: (n) => `${n} day${n === 1 ? '' : 's'} left`, overdue: 'Overdue', dueSoon: 'Due soon', upcoming: 'Upcoming', dueToday: 'Today',
    greet: hourNyc < 12 ? 'Good morning' : (hourNyc < 18 ? 'Good afternoon' : 'Good evening'),
    sbLeaveNow: 'Leave now', sbLateClass: 'Late for class', sbLeaveSoon: 'Leave soon', sbPrayer: 'Prayer overdue', sbClear: 'All clear',
    sleepOnTarget: 'On target', sleepSoon: 'Bedtime approaching', sleepPast: 'Past bedtime', sleepNA: 'Schedule unavailable', minsShort: 'min',
  };
  const PN = { Fajr: ['الفجر', 'Fajr'], Dhuhr: ['الظهر', 'Dhuhr'], Asr: ['العصر', 'Asr'], Maghrib: ['المغرب', 'Maghrib'], Isha: ['العشاء', 'Isha'] };
  const KEYS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const L = (pair) => Array.isArray(pair) ? pair[ar ? 0 : 1] : pair; // bilingual pick

  // Link builder — always carries lang so the toggle overrides the cookie.
  const link = (over = {}) => {
    const p = new URLSearchParams();
    const v = over.v !== undefined ? over.v : view;
    const lg = over.lang !== undefined ? over.lang : lang;
    if (v && v !== 'home') p.set('v', v);
    if (lg) p.set('lang', lg);
    const s = p.toString();
    return s ? `/?${s}` : '/';
  };

  // ---- Prayer computation ----
  let prayerCard = null; let fajrMins = 5 * 60; let curKeyForClient = ''; let prayerSched = [];
  if (pd && pd.timings) {
    const list = KEYS.map((k) => ({ k, t: (pd.timings[k] || '').trim(), m: minsOf(pd.timings[k]) })).filter((x) => x.m != null);
    fajrMins = (list.find((x) => x.k === 'Fajr') || {}).m ?? fajrMins;
    let cur = list[0]; for (const p of list) { if (p.m <= nowMins) cur = p; }
    const next = list.find((p) => p.m > nowMins) || null;
    prayerCard = { curKey: cur.k, curTime: time12(cur.t), nextKey: next ? next.k : 'Fajr', nextTime: time12((next || list[0]).t), nextTomorrow: !next };
    curKeyForClient = cur.k;
    // Schedule for the client (missed = window closed = next prayer already in, not marked prayed).
    prayerSched = list.map((p) => ({ k: p.k, m: p.m, n: PN[p.k][ar ? 0 : 1] }));
  }
  // Server-seeded prayer state (from D1) for first paint + no-JS correctness.
  const missedInit = [];
  for (let i = 0; i < prayerSched.length - 1; i++) {
    if (prayerSched[i + 1].m <= nowMins && !prayedToday.has(prayerSched[i].k)) missedInit.push(prayerSched[i].n);
  }
  const overdueInit = !!(curKeyForClient && !prayedToday.has(curKeyForClient));

  // ---- Sleep engine (off Fajr, 8h target) + state ----
  const wakeM = fajrMins; const bedM = ((fajrMins - 8 * 60) % 1440 + 1440) % 1440;
  const sleep = { wake: time12(hhmmOf(wakeM)), bed: time12(hhmmOf(bedM)) };
  let sleepState;
  if (!pd || !pd.timings) sleepState = { label: T.sleepNA, tone: 'muted' };
  else {
    const night = (nowMins >= bedM) || (nowMins < wakeM);
    const approaching = nowMins >= ((bedM - 60 + 1440) % 1440) && nowMins < bedM;
    sleepState = approaching ? { label: T.sleepSoon, tone: 'warn' } : (night ? { label: T.sleepPast, tone: 'bad' } : { label: T.sleepOnTarget, tone: 'good' });
  }

  // ---- Real Fall-2026 courses (from the supplied syllabi + cs.nyu.edu). Agile
  //      is fully online (Zoom) with its clock time on Brightspace, so start is
  //      null and it does not drive commute/next-class timing. NLP uses section 2
  //      (Tue/Thu 3:30–4:45, Silver 401) — section 1 (8:00) clashes with UPADM. ----
  const courses = [
    { code: 'UPADM-GP 101', name: ['سياسة السياسات العامة', 'The Politics of Public Policy'], prof: ['أ. لاسكاوي', 'Prof. Laskawy'], days: [2], start: '08:00', end: '10:30', at: ['238 Thompson St · قاعة ٢٦١', '238 Thompson St · Room 261'], lat: 40.7297, lon: -73.9979, online: false },
    { code: 'ECON-UA 353', name: ['الاقتصاد العام', 'Public Economics'], prof: ['د. شياوتشِن فان', 'Prof. Xiaochen Fan'], days: [2, 4], start: '11:00', end: '12:15', at: ['12 Waverly Pl · قاعة G08', '12 Waverly Pl · Room G08'], lat: 40.7292, lon: -73.9959, online: false },
    { code: 'CSCI-UA 469', name: ['معالجة اللغات الطبيعية', 'Natural Language Processing'], prof: ['أ. جريشمان', 'Prof. Grishman'], days: [2, 4], start: '15:30', end: '16:45', at: ['Silver · قاعة ٤٠١', 'Silver · Room 401'], lat: 40.7304, lon: -73.9955, online: false },
    { code: 'CSCI-UA · Agile', name: ['التطوير الرشيق و DevOps', 'Agile Software Dev & DevOps'], prof: ['أ. بلومبرغ', 'Prof. Bloomberg'], days: [1, 3], start: null, end: null, at: ['عبر الإنترنت · Zoom', 'Online · Zoom'], online: true },
  ];
  const findNext = (ok) => {
    for (let d = 0; d < 7; d++) {
      const day = (dow + d) % 7;
      const todays = courses.filter((c) => c.days.includes(day) && c.start && ok(c)).sort((a, b) => minsOf(a.start) - minsOf(b.start));
      for (const c of todays) { if (d === 0 && minsOf(c.start) <= nowMins) continue; return { c, d }; }
    }
    return null;
  };
  const nextIP = findNext((c) => !c.online);
  const dayWord = (d) => d === 0 ? T.today : (d === 1 ? T.tomorrow : new Intl.DateTimeFormat(ar ? 'ar' : 'en-US', { timeZone: 'America/New_York', weekday: 'long' }).format(new Date(now.getTime() + d * 86400000)));

  // ---- Deadlines: normalize to { title, sub, iso, t, done, tbd } and derive a
  //      countdown + accessible progress. Exam dates come from the syllabi; the
  //      NLP homework dates are the real Gradescope list; papers/projects with no
  //      fixed date yet show a neutral chip (never a fabricated countdown). ----
  const tone4 = (n) => n < 2 ? 'bad' : (n <= 7 ? 'warn' : 'good');
  const deadline = (o) => {
    if (o.done) return { ...o, kind: 'done', chip: { tone: 'muted', label: ar ? 'مُسلَّم' : 'Submitted' } };
    if (!o.iso) return { ...o, kind: 'tbd', chip: { tone: 'muted', label: L(o.tbd) } };
    const n = daysUntil(o.iso);
    const dd = new Date(o.iso + 'T00:00:00Z');
    const date = new Intl.DateTimeFormat(ar ? 'ar' : 'en-US', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(dd);
    const pct = Math.max(2, Math.min(100, Math.round((45 - n) / 45 * 100)));
    const state = n < 0 ? T.overdue : (n === 0 ? T.dueToday : (n <= 7 ? T.dueSoon : T.upcoming));
    return { ...o, kind: 'due', n, date: ar ? toAr(date) : date, pct, tone: n < 0 ? 'bad' : tone4(n), state, leftText: n <= 0 ? (n === 0 ? T.dueToday : T.overdue) : T.daysLeft(n) };
  };

  // Exams (in-class, from syllabi).
  const exams = [
    { title: 'Midterm I — ECON-UA 353', iso: '2026-10-06', t: '11:00', sub: '12 Waverly Pl · G08' },
    { title: 'Midterm II — ECON-UA 353', iso: '2026-11-05', t: '11:00', sub: '12 Waverly Pl · G08' },
    { title: 'Final — ECON-UA 353', iso: '2026-12-10', t: '11:00', sub: '12 Waverly Pl · G08' },
    { title: 'Final Exam — CSCI-UA 469', iso: '2026-12-10', t: '', sub: ar ? 'أسبوع الاختبارات' : 'Finals week' },
  ].map(deadline).filter((e) => e.kind !== 'due' || e.n >= 0);

  // Assignments & papers. NLP homework = real Gradescope due-dates. Papers /
  // projects (UPADM, NLP) have no fixed date yet → neutral "Brightspace/Ed" chip.
  const assignments = [
    { title: ['الواجب ٢ — التعابير المنتظمة', 'Assignment 2 — Regular Expressions'], sub: 'CSCI-UA 469', iso: '2026-09-17', t: '23:59' },
    { title: ['الواجب ٣ — وسوم الأقسام (POS)', 'Assignment 3 — POS Tags'], sub: 'CSCI-UA 469', iso: '2026-09-29', t: '23:55' },
    { title: ['الواجب ٤ — استرجاع المعلومات', 'Assignment 4 — Information Retrieval'], sub: 'CSCI-UA 469', iso: '2026-10-13', t: '23:59' },
    { title: ['الواجب ٥ — توسيم التسلسل', 'Assignment 5 — Sequence Labeling'], sub: 'CSCI-UA 469', iso: '2026-10-20', t: '23:59' },
    { title: ['واجب قصير ١', 'Short Homework 1'], sub: 'CSCI-UA 469', iso: '2026-11-12', t: '23:55' },
    { title: ['واجب قصير ٢', 'Short Homework 2'], sub: 'CSCI-UA 469', iso: '2026-11-17', t: '23:55' },
    { title: ['واجب قصير ٣', 'Short Homework 3'], sub: 'CSCI-UA 469', iso: '2026-11-19', t: '23:55' },
    { title: ['الواجب ١ — توسيم الصفات', 'Assignment 1 — Adjective Annotation'], sub: 'CSCI-UA 469', iso: '2026-09-10', t: '23:55', done: true },
    { title: ['مقترح المشروع النهائي', 'Final project proposal'], sub: 'CSCI-UA 469', tbd: ['على Ed/Brightspace', 'On Ed/Brightspace'] },
    { title: ['المشروع النهائي والعرض', 'Final project & presentation'], sub: 'CSCI-UA 469', tbd: ['أوائل ديسمبر', 'Early Dec'] },
    { title: ['موجز السياسات', 'Policy brief'], sub: 'UPADM-GP 101', tbd: ['على Brightspace', 'On Brightspace'] },
    { title: ['مقال منتصف الفصل (منزلي)', 'Take-home midterm essay'], sub: 'UPADM-GP 101', tbd: ['على Brightspace', 'On Brightspace'] },
    { title: ['مقترح الورقة النهائية', 'Final paper proposal'], sub: 'UPADM-GP 101', tbd: ['على Brightspace', 'On Brightspace'] },
    { title: ['الورقة النهائية', 'Final paper'], sub: 'UPADM-GP 101', tbd: ['فترة الاختبارات', 'Finals period'] },
  ].map(deadline);
  const order = { due: 0, tbd: 1, done: 2 };
  assignments.sort((a, b) => (order[a.kind] - order[b.kind]) || ((a.n ?? 99) - (b.n ?? 99)));

  // ---- Commute: user-configured origin/line (editable). Live GTFS-RT is not
  //      wired, so this is SCHEDULED data, labelled as such. Never a hardcoded
  //      guess — the bullet only renders because the config names the route. ----
  const commuteCfg = { origin: ['ديكالب أفينيو', 'DeKalb Av'], routeId: 'B', travelMins: 35, live: false };
  let commute = null;
  if (nextIP) {
    const c = nextIP.c; const startM = minsOf(c.start);
    const leaveByM = startM - commuteCfg.travelMins; const arriveM = startM - 6;
    let state;
    if (nextIP.d !== 0) state = { label: dayWord(nextIP.d), tone: 'muted' };
    else {
      const m = leaveByM - nowMins;
      if (m > 20) state = { label: ar ? 'في الموعد' : 'On time', tone: 'good' };
      else if (m > 0) state = { label: ar ? `اخرج خلال ${toAr(m)} ${T.minsShort}` : `Leave in ${m} ${T.minsShort}`, tone: 'warn' };
      else if (nowMins < startM) state = { label: T.sbLeaveNow, tone: 'bad' };
      else state = { label: T.sbLateClass, tone: 'bad' };
    }
    commute = {
      course: c, dest: L(c.at), classStart: time12(c.start),
      leaveBy: time12(hhmmOf(leaveByM)), arrive: time12(hhmmOf(arriveM)),
      routeId: commuteCfg.routeId, origin: L(commuteCfg.origin), live: commuteCfg.live,
      dayWord: dayWord(nextIP.d), state,
    };
  }

  // ---- Global status badge (header) — only when there is an urgent, specific cause. ----
  let badge = null;
  if (nextIP && nextIP.d === 0) {
    const startM = minsOf(nextIP.c.start); const durM = minsOf(nextIP.c.end) - startM;
    const leaveByM = startM - commuteCfg.travelMins; const m = leaveByM - nowMins;
    if (m <= 0 && nowMins < startM) badge = { label: T.sbLeaveNow, tone: 'bad' };
    else if (nowMins >= startM && nowMins < startM + durM) badge = { label: T.sbLateClass, tone: 'bad' };
    else if (m > 0 && m <= 20) badge = { label: T.sbLeaveSoon, tone: 'warn' };
  }

  // ---- Builders ----
  const card = (title, body, opts = {}) => {
    const chev = opts.href ? `<span class="lc__chev" aria-hidden="true">${ar ? '‹' : '›'}</span>` : '';
    const h2 = title !== undefined ? `<h2 class="lc__ht">${esc(title)}</h2>` : '';
    const head = opts.href
      ? `<a class="lc__h" href="${opts.href}">${h2}${chev}</a>`
      : `<div class="lc__h">${h2}${opts.tag ? `<span class="lc__tag lc__tag--${opts.tag.tone}">${esc(opts.tag.label)}</span>` : ''}</div>`;
    return `<section class="lc${opts.red ? ' lc--red' : ''}${opts.cls ? ' ' + opts.cls : ''}">${head}<div class="lc__b">${body}</div></section>`;
  };
  const progress = (pct, tone, textEq) =>
    `<div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${esc(textEq)}"><i class="pbar__i pbar__i--${tone}" style="width:${Math.max(2, Math.min(100, pct))}%"></i></div>`;
  const dueChip = (tone, label) => `<span class="chip chip--${tone}">${esc(label)}</span>`;

  // ---- Prayer body (compact card) + full detail ----
  const dstamp = todayISO;
  const prayerBody = prayerCard
    ? `<p class="pr__lbl">${esc(T.current)}</p>`
      + `<p class="pr__cur">${esc(PN[prayerCard.curKey][ar ? 0 : 1])} <span class="pr__adhan">${esc(T.adhan)} <time datetime="${esc(pd.timings[prayerCard.curKey] ? pd.timings[prayerCard.curKey].trim().slice(0, 5) : '')}">${esc(prayerCard.curTime)}</time></span></p>`
      + `<div class="pr__act"><span class="pr__q" id="prayedLbl">${esc(T.prayed)}</span>`
      + `<button type="button" class="pr__yes" id="prayedBtn" data-day="${dstamp}" data-prayer="${prayerCard.curKey}" aria-pressed="${prayedToday.has(prayerCard.curKey) ? 'true' : 'false'}">${esc(T.yes)}</button>`
      + `<button type="button" class="pr__undo" id="prayedUndo"${prayedToday.has(prayerCard.curKey) ? '' : ' hidden'}>${esc(T.undo)}</button></div>`
      + `<p class="pr__status" id="prayedStatus" role="status" aria-live="polite"></p>`
      + `<hr class="pr__hr">`
      + `<p class="pr__lbl">${esc(T.accumulated)}</p><p class="pr__acc${missedInit.length ? ' pr__acc--has' : ''}" id="prayedAcc">${esc(missedInit.length ? missedInit.join(' · ') : T.none)}</p>`
      + `<p class="pr__tz">${esc(T.tz)}</p>`
    : `<div class="empty"><p>${esc(T.prayerFail)}</p></div>`;

  const prayerDetail = (pd && pd.timings)
    ? `<div class="prlist">` + KEYS.map((k) => {
      const isCur = prayerCard && prayerCard.curKey === k;
      const raw = (pd.timings[k] || '').trim().slice(0, 5);
      return `<div class="prrow${isCur ? ' is-cur' : ''}"><span class="prrow__n">${esc(PN[k][ar ? 0 : 1])}${isCur ? ` <span class="prrow__now">• ${esc(T.current)}</span>` : ''}</span>`
        + `<time class="prrow__t" datetime="${esc(raw)}" dir="ltr">${esc(time12(raw))}</time>`
        + `<button type="button" class="pr__yes" data-day="${dstamp}" data-prayer="${k}" aria-pressed="${prayedToday.has(k) ? 'true' : 'false'}" aria-label="${esc(T.prayed + ' ' + PN[k][ar ? 0 : 1])}">${esc(T.yes)}</button></div>`;
    }).join('') + `</div><p class="pr__tz">${esc(T.tz)}</p>`
    : `<div class="empty"><p>${esc(T.prayerFail)}</p></div>`;

  // ---- Exams / assignments bodies (shared row renderer + preview slicing) ----
  const rowHTML = (o) => {
    const chipEl = o.chip ? dueChip(o.chip.tone, o.chip.label) : dueChip(o.tone, o.state);
    let bottom = '';
    if (o.kind === 'due') {
      const dt = o.iso + (o.t ? 'T' + o.t : '');
      bottom = progress(o.pct, o.tone, o.leftText)
        + `<div class="ex__meta"><span>${esc(o.leftText)}</span><time dir="ltr" datetime="${esc(dt)}">${o.t ? esc(time12(o.t)) + ' · ' : ''}${esc(o.date)}</time></div>`;
    }
    return `<article class="ex${o.kind === 'done' ? ' ex--done' : ''}"><div class="ex__top"><span class="ex__name" dir="auto">${esc(L(o.title))}</span>${chipEl}</div>`
      + `<p class="ex__sub" dir="ltr">${esc(L(o.sub))}</p>${bottom}</article>`;
  };
  const listBody = (items, limit, emptyMsg, char) => {
    const shown = limit ? items.slice(0, limit) : items;
    if (!shown.length) return char
      ? `<div class="empty empty--char"><img src="/images/haaidle.png" alt="" class="empty__img"><p>${esc(emptyMsg)}</p></div>`
      : `<div class="empty"><p>${esc(emptyMsg)}</p></div>`;
    const more = (limit && items.length > limit)
      ? `<p class="ex__more">+${ar ? toAr(items.length - limit) : (items.length - limit)} ${ar ? 'أخرى' : 'more'} ${ar ? '‹' : '›'}</p>` : '';
    return shown.map(rowHTML).join('') + more;
  };
  const examsBody = listBody(exams, null, T.emptyExams, false);
  const examsPrev = listBody(exams, 3, T.emptyExams, false);
  const assignBody = listBody(assignments, null, T.emptyAssign, true);
  const assignPrev = listBody(assignments, 3, T.emptyAssign, true);

  // ---- Commute body ----
  const dataChip = commute
    ? `<span class="chip ${commute.live ? 'chip--good' : 'chip--muted'}">${esc(commute.live ? T.live : T.scheduled)}</span>`
    : '';
  const commuteBody = commute
    ? (commute.course.online
      ? `<div class="empty"><p>${esc(T.online)}</p><p class="cmt__course" dir="ltr">${esc(commute.course.code)}</p></div>`
      : `<div class="cmt">`
        + `<div class="cmt__col"><p class="cmt__lbl">${esc(T.nextLecture)}</p>`
        + `<p class="cmt__course" dir="ltr">${esc(commute.course.code)}</p>`
        + `<p class="cmt__name" dir="auto">${esc(L(commute.course.name))}</p>`
        + `<p class="cmt__at">${esc(commute.dayWord)} · <span dir="ltr">${esc(commute.dest)}</span></p>`
        + `<p class="cmt__pair cmt__pair--big"><span>${esc(T.classStart)}</span><time dir="ltr">${esc(commute.classStart)}</time></p></div>`
        + `<div class="cmt__rule" aria-hidden="true"></div>`
        + `<div class="cmt__col"><p class="cmt__lbl">${esc(T.getting)}</p>`
        + `<div class="cmt__bullet">${routeBullet(commute.routeId, { size: 'lg', ar })}</div>`
        + `<p class="cmt__at">${esc(T.from)} <span dir="ltr">${esc(commute.origin)}</span></p>`
        + `<p class="cmt__pair"><span>${esc(T.leaveBy)}</span><time dir="ltr">${esc(commute.leaveBy)}</time></p>`
        + `<p class="cmt__pair"><span>${esc(T.arrive)}</span><time dir="ltr">${esc(commute.arrive)}</time></p>`
        + `<p class="cmt__state cmt__state--${commute.state.tone}">${esc(commute.state.label)}</p></div></div>`)
    : `<div class="empty"><p>${esc(T.noRoute)}</p></div>`;

  // ---- Sleep body ----
  const sleepBody = `<div class="sl">`
    + `<div class="sl__row"><span class="sl__k">${esc(T.wake)}</span><time class="sl__v" dir="ltr">${esc(sleep.wake)}</time><span class="sl__s">${esc(T.atFajr)}</span></div>`
    + `<div class="sl__row"><span class="sl__k">${esc(T.bed)}</span><time class="sl__v" dir="ltr">${esc(sleep.bed)}</time><span class="sl__s">${esc(T.target)} ${esc(T.hours8)}</span></div>`
    + `<p class="sl__state sl__state--${sleepState.tone}">${esc(sleepState.label)}</p></div>`;

  // ---- Views ----
  const composite = view === 'home' || view === 'academics' || view === 'schedule';
  const backArrow = ar ? '‹' : '›';

  // ---- Live commute plan (real MTA GTFS-RT) for the commute detail view ----
  const TP = ar ? {
    goNow: 'خطّط الرحلة الآن', from: 'من', leavesIn: 'يغادر خلال', min: 'د', walk: 'مشي',
    arriveBuild: 'الوصول للمبنى', onTime: 'في الموعد', lateBy: (n) => `متأخر ${toAr(n)} د`, fastest: 'الأسرع',
    liveMta: 'MTA مباشر', updated: 'حُدِّث', noTrains: 'لا توجد قطارات مناسبة الآن.',
    leaveHome: 'اخرج من البيت', now: 'الآن',
  } : {
    goNow: 'Plan the trip now', from: 'from', leavesIn: 'leaves in', min: 'min', walk: 'walk',
    arriveBuild: 'at building', onTime: 'On time', lateBy: (n) => `${n} min late`, fastest: 'Fastest',
    liveMta: 'Live MTA', updated: 'updated', noTrains: 'No suitable trains right now.',
    leaveHome: 'Leave home', now: 'now',
  };
  const uHM = (u) => new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(u * 1000));
  const uT12 = (u) => time12(uHM(u));
  const goNowCTA = (commute && !commute.course.online) ? `<a class="gonow" href="${link({ v: 'commute' })}">${esc(TP.goNow)} <span aria-hidden="true">${backArrow}</span></a>` : '';
  let planBody = '';
  if (view === 'commute') {
    if (!nextIP || nextIP.c.online) {
      planBody = commuteBody;
    } else {
      const nowU = Math.floor(Date.now() / 1000);
      const plan = await planCommute({ lat: nextIP.c.lat, lon: nextIP.c.lon }, nowU);
      if (plan.live && plan.options.length) {
        const startM = nextIP.d === 0 ? minsOf(nextIP.c.start) : null;
        const rows = plan.options.map((o, i) => {
          const wait = Math.max(0, Math.round((o.dep - nowU) / 60));
          const homeLead = (HOME.walk[o.o] || 6) + HOME.egress; // min from door to platform
          const leaveHomeU = o.dep - homeLead * 60;
          const leaveIn = Math.round((leaveHomeU - nowU) / 60);
          const leaveTxt = leaveIn <= 0 ? esc(TP.now) : `${esc(uT12(leaveHomeU))} · ${ar ? toAr(leaveIn) : leaveIn} ${esc(TP.min)}`;
          let chip = '';
          if (startM != null) { const late = minsOf(uHM(o.eta)) - startM; chip = late <= 0 ? `<span class="chip chip--good">${esc(TP.onTime)}</span>` : `<span class="chip chip--bad">${esc(TP.lateBy(late))}</span>`; }
          return `<article class="plan__row${i === 0 ? ' plan__row--best' : ''}">`
            + `<div class="plan__rt">${routeBullet(o.r, { size: 'std', ar })}</div>`
            + `<div class="plan__mid"><p class="plan__top"><b dir="ltr">${esc(routeName(o.r, ar))}</b> ${esc(TP.from)} <span dir="ltr">${esc(L(MTA_STOP[o.o].n))}</span></p>`
            + `<p class="plan__sub"><span class="plan__leave">${esc(TP.leaveHome)} <b dir="ltr">${leaveTxt}</b></span> · ${esc(TP.leavesIn)} <b>${ar ? toAr(wait) : wait} ${esc(TP.min)}</b> <time dir="ltr">(${esc(uT12(o.dep))})</time> <span dir="ltr">${ar ? '←' : '→'} ${esc(L(MTA_STOP[o.arr].n))}</span> +${ar ? toAr(o.walk) : o.walk} ${esc(TP.walk)}</p></div>`
            + `<div class="plan__eta"><span class="plan__lbl">${esc(TP.arriveBuild)}</span><time dir="ltr">${esc(uT12(o.eta))}</time><span class="plan__chips">${i === 0 ? `<span class="chip chip--good">${esc(TP.fastest)}</span>` : ''}${chip}</span></div>`
            + `</article>`;
        }).join('');
        planBody = `<div class="plan"><p class="plan__head"><span class="chip chip--good">● ${esc(TP.liveMta)}</span> <span class="plan__upd">${esc(TP.updated)} <time dir="ltr">${esc(uT12(nowU))}</time></span></p>`
          + `<p class="plan__dest"><b dir="ltr">${esc(commute.course.code)}</b> · <span dir="ltr">${esc(commute.dest)}</span> · ${esc(commute.dayWord)}</p>`
          + rows + `</div>`;
      } else if (!plan.live) {
        planBody = commuteBody + `<p class="cmt__note">${esc(T.mtaFail)}</p>`;
      } else {
        planBody = `<div class="empty"><p>${esc(TP.noTrains)}</p></div>`;
      }
    }
  }

  let content; let backHref = '';
  if (view === 'academics') {
    content = `<div class="grid2">${card(T.exams, examsPrev, { href: link({ v: 'exams' }) })}${card(T.assignments, assignPrev, { href: link({ v: 'assignments' }) })}</div>`;
  } else if (view === 'schedule') {
    content = `<div class="stack">${card(T.commute, commuteBody + goNowCTA, { red: commute && !commute.course.online && commute.state.tone === 'bad', cls: 'lc--commute' })}${card(T.sleep, sleepBody, { cls: 'lc--sleep' })}</div>`;
  } else if (view === 'prayer') {
    backHref = link({ v: 'home' }); content = card(T.prayer, prayerDetail, { red: true });
  } else if (view === 'exams') {
    backHref = link({ v: 'academics' }); content = card(T.exams, examsBody);
  } else if (view === 'assignments') {
    backHref = link({ v: 'academics' }); content = card(T.assignments, assignBody);
  } else if (view === 'commute') {
    backHref = link({ v: 'schedule' }); content = card(T.commute, planBody || commuteBody, { red: commute && !commute.course.online && commute.state.tone === 'bad' });
  } else if (view === 'sleep') {
    backHref = link({ v: 'schedule' }); content = card(T.sleep, sleepBody);
  } else {
    content = `<nav class="nav" aria-label="${esc(ar ? 'أقسام اللوحة' : 'Dashboard sections')}">`
      + `<a class="navbtn" href="${link({ v: 'academics' })}">${esc(T.academics)}<span class="chev" aria-hidden="true">${backArrow}</span></a>`
      + `<a class="navbtn" href="${link({ v: 'schedule' })}">${esc(T.schedule)}<span class="chev" aria-hidden="true">${backArrow}</span></a></nav>`;
  }

  const prayerRail = `<aside class="prayer-col" aria-label="${esc(T.prayer)}">${card(T.prayer, prayerBody, { red: true, href: link({ v: 'prayer' }) })}</aside>`;

  const doc = `<!doctype html><html lang="${lang}" dir="${ar ? 'rtl' : 'ltr'}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, noarchive, nofollow"><meta name="theme-color" content="#160b26">
<title>${ar ? 'لوحة الحياة — هاشم' : 'Life Dashboard — Hashim'}</title>
<style>${FONT_CSS}
  :root{color-scheme:dark;
    --bg:#160b26;--panel:#20103d;--panel2:#2a1750;--line:rgba(244,239,230,.72);--hair:rgba(244,239,230,.16);
    --ink:#f4efe6;--muted:#b3a9c9;--red:#e8402f;--green:#9bbb16;--orange:#eb6800;--gold:#f5a05c;
    /* Brand type throughout: SF Grandezza for Latin, Mada for Arabic (per-glyph fallback). */
    --fdisplay:${FONT_STACK};--fui:${FONT_STACK}}
  *{box-sizing:border-box}
  html{scroll-behavior:smooth}
  body{margin:0;min-height:100svh;background:var(--bg);color:var(--ink);font:16px/1.55 var(--fui);-webkit-font-smoothing:antialiased;
    padding:max(52px,env(safe-area-inset-top)) clamp(18px,4vw,55px) calc(24px + env(safe-area-inset-bottom));
    display:flex;flex-direction:column}
  .wrap{width:100%;max-width:1256px;margin-inline:auto;flex:1;display:flex;flex-direction:column}
  a{color:inherit;text-decoration:none}
  h1,h2{margin:0}
  time{font-variant-numeric:tabular-nums}
  .skip{position:absolute;left:-9999px;top:0;background:var(--gold);color:#20103d;padding:10px 16px;border-radius:0 0 10px 0;font-weight:700;z-index:20}
  .skip:focus{left:0}
  :focus-visible{outline:3px solid var(--gold);outline-offset:3px;border-radius:6px}
  /* ---- header ---- */
  header{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
  .hL{display:flex;align-items:center;gap:14px;min-width:0}
  .hR{display:flex;align-items:center;gap:16px}
  .logo{display:grid;place-items:center;flex:0 0 auto}
  .logo img{width:clamp(56px,6vw,74px);height:clamp(56px,6vw,74px);object-fit:contain}
  .clockwrap{display:flex;flex-direction:column;align-items:flex-start;line-height:1}
  .clock{font:800 clamp(38px,5vw,54px)/1 var(--fui);letter-spacing:-.01em;font-variant-numeric:tabular-nums}
  .rule{width:1px;height:42px;background:var(--hair);flex:0 0 auto}
  .dates{font-size:clamp(13px,1.4vw,15px);color:var(--muted);line-height:1.5}
  .dates .g{font-size:clamp(16px,1.9vw,22px);color:var(--ink);font-weight:600}
  .statusbadge{display:inline-flex;align-items:center;gap:8px;height:52px;padding:0 20px;border-radius:999px;
    font-weight:800;font-size:clamp(14px,1.5vw,16px);white-space:nowrap}
  .statusbadge::before{content:"";width:9px;height:9px;border-radius:50%;background:currentColor;flex:0 0 auto}
  .sb--bad{background:var(--red);color:#fff}
  .sb--warn{background:var(--orange);color:#fff}
  .sb--good{background:rgba(155,187,22,.16);color:var(--green)}
  .toggle{border:1.5px solid var(--hair);border-radius:999px;padding:9px 16px;font-size:14px;color:var(--muted);font-weight:600}
  .toggle:hover{color:var(--ink);border-color:var(--gold)}
  /* ---- greeting ---- */
  .hello{font:800 clamp(36px,${ar ? '6.6' : '5.6'}vw,${ar ? '66' : '58'}px)/1.05 var(--fdisplay);
    margin:clamp(26px,6vh,66px) 0 clamp(22px,5vh,50px)}
  /* ---- main workspace ---- */
  .main{display:grid;gap:24px;flex:1}
  @media(min-width:900px){.main{grid-template-columns:370px minmax(0,1fr);align-items:stretch;min-height:428px}}
  .content{display:flex;flex-direction:column}
  .content>*{flex:1;min-height:0}
  .prayer-col{display:flex}.prayer-col>.lc{flex:1}
  .detail{max-width:680px;margin-inline:auto;width:100%;display:grid;gap:16px}
  .back{display:inline-flex;align-items:center;gap:8px;color:var(--muted);font-weight:700;font-size:15px;padding:6px 2px}
  .back:hover{color:var(--gold)}
  /* ---- card system ---- */
  .lc{background:var(--panel);border:1.5px solid var(--line);border-radius:25px;overflow:hidden;display:flex;flex-direction:column}
  .lc__h{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:60px;padding:12px 24px;background:var(--panel2)}
  a.lc__h:hover{filter:brightness(1.14)}
  .lc__ht{font:700 clamp(20px,2.2vw,26px)/1.15 var(--fdisplay)}
  .lc--red .lc__h{background:var(--red);color:#fff}
  .lc__chev{font-weight:800;font-size:26px;opacity:.9}
  .lc__tag{font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px}
  .lc__b{padding:24px 26px;flex:1}
  .empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;height:100%;min-height:120px;text-align:center;color:var(--muted)}
  .empty--char .empty__img{width:64px;height:64px;object-fit:contain}
  .empty__img{width:56px;height:56px;object-fit:contain}
  /* ---- chips (non-color status labels always carry text) ---- */
  .chip{font-size:12.5px;font-weight:800;padding:4px 11px;border-radius:999px;white-space:nowrap}
  .chip--good{background:rgba(155,187,22,.16);color:var(--green)}
  .chip--warn{background:rgba(235,104,0,.18);color:var(--orange)}
  .chip--bad{background:rgba(232,64,47,.2);color:#ff9d92}
  .chip--muted{background:rgba(244,239,230,.1);color:var(--muted)}
  /* ---- nav (overview) ---- */
  .nav{display:flex;flex-direction:column;gap:8px;justify-content:center;height:100%}
  .navbtn{display:flex;align-items:center;gap:18px;font:800 clamp(34px,5.4vw,64px)/1.05 var(--fdisplay);padding:14px 6px;border-radius:16px}
  .navbtn .chev{color:var(--gold);opacity:.95;font-size:.8em}
  .navbtn:hover{color:var(--gold);background:rgba(245,160,92,.06)}
  /* ---- prayer ---- */
  .pr__lbl{color:var(--muted);font-size:clamp(18px,2vw,22px);margin:0 0 6px}
  .pr__cur{font:800 clamp(40px,5vw,58px)/1.02 var(--fdisplay);margin:0 0 18px;display:flex;flex-wrap:wrap;align-items:baseline;gap:12px}
  .pr__adhan{font:400 clamp(16px,1.9vw,20px)/1 var(--fui);color:var(--muted)}
  .pr__act{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:2px 0 4px}
  .pr__q{font:700 clamp(20px,2.2vw,25px)/1 var(--fdisplay)}
  .pr__yes{min-width:60px;min-height:44px;cursor:pointer;border:1.5px solid var(--hair);background:transparent;color:var(--ink);border-radius:999px;padding:8px 20px;font:600 15px/1 var(--fui)}
  .pr__yes[aria-pressed="true"]{background:var(--gold);color:#20103d;border-color:transparent;font-weight:800}
  .pr__undo{min-height:44px;cursor:pointer;border:0;background:transparent;color:var(--gold);text-decoration:underline;font:600 14px/1 var(--fui);padding:8px 6px}
  .pr__status{min-height:20px;margin:6px 0 0;font-size:14px;color:var(--green)}
  .pr__status.is-err{color:#ff9d92}
  .pr__hr{border:0;border-top:1px solid var(--hair);margin:18px 0}
  .pr__acc{font:800 clamp(28px,3vw,36px)/1 var(--fdisplay);margin:0}
  .pr__acc--has{color:#ff9d92}
  .pr__tz{color:var(--muted);font-size:13px;margin:14px 0 0}
  .prlist{display:flex;flex-direction:column}
  .prrow{display:flex;align-items:center;gap:14px;padding:16px 2px;border-bottom:1px solid var(--hair)}
  .prrow:last-child{border-bottom:0}
  .prrow__n{font:700 clamp(20px,2.4vw,24px)/1.1 var(--fdisplay);flex:1;display:flex;flex-direction:column}
  .prrow__now{font:600 12px/1 var(--fui);color:var(--gold)}
  .prrow__t{color:var(--muted);font-size:18px}
  .prrow.is-cur .prrow__n{color:var(--gold)}
  /* ---- exams / assignments ---- */
  .grid2{display:grid;gap:22px}
  @media(min-width:680px){.grid2{grid-template-columns:1fr 1fr;align-items:stretch}}
  .ex{padding:12px 0}
  .ex + .ex{border-top:1px solid var(--hair);margin-top:6px}
  .ex__top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
  .ex__name{font:700 clamp(18px,2vw,23px)/1.2 var(--fdisplay);min-width:0}
  .ex__sub{font-size:14px;color:var(--muted);margin:3px 0 10px}
  .ex--done{opacity:.6}
  .ex__meta{display:flex;justify-content:space-between;gap:10px;color:var(--muted);font-size:clamp(13px,1.5vw,15px);margin-top:9px;flex-wrap:wrap}
  .ex__more{color:var(--gold);font-weight:700;font-size:14px;margin:12px 0 0}
  .pbar{height:10px;border-radius:6px;background:rgba(244,239,230,.1);overflow:hidden}
  .pbar__i{display:block;height:100%;border-radius:6px}
  .pbar__i--good{background:var(--green)}.pbar__i--warn{background:var(--orange)}.pbar__i--bad{background:var(--red)}
  /* ---- commute ---- */
  .stack{display:flex;flex-direction:column;gap:16px}
  @media(min-width:900px){.lc--commute{flex:0 0 auto}.lc--sleep{flex:0 0 auto}}
  .cmt{display:grid;grid-template-columns:1fr auto 1fr;align-items:stretch;gap:14px}
  .cmt__col{display:flex;flex-direction:column;gap:6px;text-align:center;align-items:center;padding:4px}
  .cmt__rule{width:1px;background:var(--hair)}
  .cmt__lbl{color:var(--muted);font-size:14px;margin:0}
  .cmt__course{font:800 clamp(20px,2.4vw,26px)/1 var(--fui);margin:2px 0}
  .cmt__name{font-size:14px;color:var(--muted);margin:0}
  .cmt__at{font-size:14px;color:var(--muted);margin:2px 0}
  .cmt__pair{display:flex;gap:8px;justify-content:center;align-items:baseline;font-size:15px;margin:2px 0}
  .cmt__pair span{color:var(--muted)}.cmt__pair time{font-weight:800;font-size:19px}
  .cmt__pair--big{flex-direction:column;gap:2px;margin-top:6px}
  .cmt__pair--big time{font-size:clamp(30px,3.4vw,40px);line-height:1}
  .cmt__bullet{margin:2px 0}
  .cmt__state{font-weight:800;font-size:16px;margin:6px 0 0}
  .cmt__state--good{color:var(--green)}.cmt__state--warn{color:var(--orange)}.cmt__state--bad{color:#ff9d92}.cmt__state--muted{color:var(--muted)}
  .cmt__note{color:var(--muted);font-size:13px;margin:14px 0 0;text-align:center}
  .rb{display:inline-block;vertical-align:middle}
  .rb--unknown{display:inline-grid;place-items:center;border-radius:50%;background:#6d6e71;color:#fff;font-weight:800;font-family:var(--fui)}
  /* ---- "let's go now" CTA + live plan ---- */
  .gonow{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:18px;background:var(--gold);color:#20103d;
    font-weight:800;font-size:16px;padding:13px 18px;border-radius:14px}
  .gonow:hover{filter:brightness(1.06)}
  .plan__head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 6px}
  .plan__upd{color:var(--muted);font-size:12.5px}
  .plan__dest{font-size:14px;color:var(--muted);margin:0 0 12px}
  .plan__row{display:flex;align-items:center;gap:14px;padding:14px 0;border-top:1px solid var(--hair)}
  .plan__row--best{border-top:0}
  .plan__rt{flex:0 0 auto}
  .plan__mid{flex:1;min-width:0}
  .plan__top{margin:0;font-size:16px}
  .plan__top b{font-size:18px}
  .plan__sub{margin:3px 0 0;color:var(--muted);font-size:13.5px}
  .plan__leave{color:var(--gold)}.plan__leave b{color:var(--gold)}
  .plan__eta{display:flex;flex-direction:column;align-items:flex-end;gap:4px;text-align:end;flex:0 0 auto}
  .plan__lbl{color:var(--muted);font-size:12px}
  .plan__eta>time{font-weight:800;font-size:clamp(20px,2.4vw,26px);line-height:1}
  .plan__chips{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
  /* ---- sleep ---- */
  .sl__row{display:flex;align-items:baseline;gap:12px;padding:9px 0;border-bottom:1px solid var(--hair)}
  .sl__row:last-of-type{border-bottom:0}
  .sl__k{color:var(--muted);min-width:90px}
  .sl__v{font:800 clamp(22px,2.4vw,28px)/1 var(--fui)}
  .sl__s{color:var(--muted);font-size:13px;margin-inline-start:auto}
  .sl__state{font-weight:800;margin:12px 0 0}
  .sl__state--good{color:var(--green)}.sl__state--warn{color:var(--orange)}.sl__state--bad{color:#ff9d92}.sl__state--muted{color:var(--muted)}
  /* ---- footer ---- */
  .foot{display:flex;justify-content:space-between;gap:12px;margin-top:28px;flex-wrap:wrap}
  .foot a{color:var(--muted);font-size:14px;font-weight:600}.foot a:hover{color:var(--gold)}
  /* ---- responsive: mobile header in two rows ---- */
  @media(max-width:700px){
    body{padding-inline:18px}
    header{flex-direction:column;align-items:stretch;gap:12px}
    .hL,.hR{justify-content:space-between;width:100%}
    .clock{font-size:clamp(32px,9vw,44px)}
    .cmt{grid-template-columns:1fr;gap:12px}
    .cmt__rule{width:auto;height:1px}
  }
  @media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important;animation:none!important}}
</style></head><body>
<a class="skip" href="#maincontent">${esc(T.skip)}</a>
<div class="wrap">
  <header>
    <div class="hL">
      <a class="logo" href="${link({ v: 'home' })}" aria-label="${esc(T.home)}"><img src="/images/logowhite.png" alt=""></a>
      ${badge ? `<p class="statusbadge sb--${badge.tone}">${esc(badge.label)}</p>` : `<p class="statusbadge sb--${overdueInit ? 'bad' : 'good'}" id="statusbadge">${esc(overdueInit ? T.sbPrayer : T.sbClear)}</p>`}
      <a class="toggle" href="${link({ lang: ar ? 'en' : 'ar' })}" lang="${ar ? 'en' : 'ar'}" aria-label="${esc(T.toggleFull)}">${esc(T.toggle)}</a>
    </div>
    <div class="hR">
      <div class="clockwrap"><time class="clock" id="clock" datetime="${esc(nowHM)}">${esc(t0)}</time></div>
      <div class="rule" aria-hidden="true"></div>
      <div class="dates"><div class="g">${esc(greg)}</div><div>${esc(hijri)}</div></div>
    </div>
  </header>
  <h1 class="hello" id="main-heading" tabindex="-1">${esc(T.greet)}${ar ? '، ' : ', '}${esc(T.name)}</h1>
  <main id="maincontent">
  ${composite
    ? `<div class="main">${prayerRail}<div class="content">${content}</div></div>`
    : `<div class="detail"><a class="back" href="${backHref}"><span aria-hidden="true">${backArrow}</span> ${esc(T.back)}</a>${content}</div>`}
  </main>
  <footer class="foot"><a href="/logout">${esc(T.logout)}</a><a href="https://www.motabagani.com">${esc(T.site)}</a></footer>
</div>
<script nonce="${nonce}">
  (function(){
    var LANG=${JSON.stringify(lang)};
    // Clock: update once a minute; not a live region.
    function tick(){try{var d=new Date();var el=document.getElementById('clock');if(!el)return;
      el.textContent=d.toLocaleTimeString(LANG==='ar'?'ar-EG':'en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit',hour12:true});
      var p=new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hour12:false}).format(d);
      el.setAttribute('datetime',p);}catch(e){}}
    tick();setInterval(tick,60000);
    // New view starts at the top with focus on its heading (fixes scroll carry-over).
    try{if(!location.hash){window.scrollTo(0,0);var h=document.getElementById('main-heading');if(h)h.focus({preventScroll:true});}}catch(e){}
    // Prayer "prayed?" — synced across devices via D1 (/api/prayed). Optimistic
    // UI with confirmation, Undo, and save/fail states; server is source of truth.
    var T_SAVED=${JSON.stringify(T.saved)},T_FAIL=${JSON.stringify(T.saveFail)};
    var SCHED=${JSON.stringify(prayerSched)},DAY=${JSON.stringify(todayISO)},NONE=${JSON.stringify(T.none)};
    var PRAYED={};(${JSON.stringify([...prayedToday])}).forEach(function(k){PRAYED[k]=true;});
    function nycMins(){try{var p=new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());var m=/(\\d+):(\\d+)/.exec(p);return (+m[1])*60+(+m[2]);}catch(e){return 0;}}
    function isPrayed(k){return !!PRAYED[k];}
    // A prayer is "missed" once the NEXT prayer's time is in and it wasn't marked prayed.
    function missedList(){var now=nycMins(),out=[];for(var i=0;i<SCHED.length-1;i++){if(SCHED[i+1].m<=now&&!isPrayed(SCHED[i].k))out.push(SCHED[i].n);}return out;}
    function refreshMissed(){var el=document.getElementById('prayedAcc');if(!el)return;var m=missedList();el.textContent=m.length?m.join(' · '):NONE;el.classList.toggle('pr__acc--has',m.length>0);}
    function persist(day,prayer,prayed){return fetch('/api/prayed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({day:day,prayer:prayer,prayed:prayed})}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){if(!j||!j.ok)throw 0;});}
    function wire(btn){
      var prayer=btn.dataset.prayer,day=btn.dataset.day;
      btn.setAttribute('aria-pressed',isPrayed(prayer)?'true':'false');
      var status=document.getElementById('prayedStatus');
      var undo=document.getElementById('prayedUndo');
      if(undo&&btn.id==='prayedBtn')undo.hidden=!isPrayed(prayer);
      btn.addEventListener('click',function(){
        var next=!isPrayed(prayer);
        PRAYED[prayer]=next;btn.setAttribute('aria-pressed',next?'true':'false');
        if(undo&&btn.id==='prayedBtn')undo.hidden=!next;
        refreshMissed();refreshBadge();
        if(status){status.classList.remove('is-err');status.textContent='';}
        persist(day,prayer,next).then(function(){if(status){status.textContent=next?T_SAVED:'';}})
          .catch(function(){PRAYED[prayer]=!next;btn.setAttribute('aria-pressed',!next?'true':'false');if(undo&&btn.id==='prayedBtn')undo.hidden=next;refreshMissed();refreshBadge();if(status){status.classList.add('is-err');status.textContent=T_FAIL;}});
      });
    }
    // Status badge (client one shown when no urgent class badge): red when the
    // current prayer is overdue, green when there's nothing overdue or late.
    var sb=document.getElementById('statusbadge');var CUR=${JSON.stringify(curKeyForClient)},PLBL=${JSON.stringify(T.sbPrayer)},CLEAR=${JSON.stringify(T.sbClear)};
    function refreshBadge(){if(!sb||!CUR)return;var overdue=!isPrayed(CUR);sb.textContent=overdue?PLBL:CLEAR;sb.classList.toggle('sb--bad',overdue);sb.classList.toggle('sb--good',!overdue);sb.hidden=false;}
    Array.prototype.forEach.call(document.querySelectorAll('.pr__yes'),wire);
    var undoBtn=document.getElementById('prayedUndo'),mainBtn=document.getElementById('prayedBtn');
    if(undoBtn&&mainBtn)undoBtn.addEventListener('click',function(){if(mainBtn.getAttribute('aria-pressed')==='true')mainBtn.click();});
    refreshMissed();refreshBadge();
    // Keep the missed list + badge live as windows roll over.
    setInterval(function(){refreshMissed();refreshBadge();},60000);
  })();
</script>
</body></html>`;

  const extra = qLang ? { 'Set-Cookie': `life_lang=${lang}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=31536000` } : {};
  return new Response(doc, { headers: lifeSecHeaders(nonce, extra) });

}
