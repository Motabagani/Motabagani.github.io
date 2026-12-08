// Rafeeq state context — gives every page access to the application state
// without prop drilling. Same shape as the portfolio's LanguageContext:
// wrap once in App, then call useRafeeq() from any page.

import { createContext, useContext, useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { navigate } from '../lib/router';
import { makeT } from './i18n/useT.js';
import { isoOf } from './lib/dates.js';
import { makeRef } from './lib/refs.js';
import { PHASES } from './phases/registry.js';
import { DOC_TYPES } from './data/documents.js';
import { DEMO_USER } from './data/user.js';
import { TERM_ORDINALS, semYearOf, hasSemester, periodLabel } from './data/semester.js';
import { priorLevels } from './data/academic.js';
import { storage, userStore } from './storage/legacy.js';
import { issueSession, readSession, touchSession, clearSession } from './storage/session.js';
import { setAttachmentScope, getAttachment, fileName, fileKey } from './storage/attachments.js';
import { usePersistentState } from './storage/usePersistentState.js';
import { buildDocumentPdf, pdfFilename } from './lib/pdf.js';
import { docClaims, requestSignature, verifyUrlFor } from './lib/docsign.js';
import { CURRENCY } from './data/domain.js';
import { SERVICES, svcById, flowOf, codeOf, gateOk, GATE_WHY, svcWhyLocked, openDuplicate } from './data/catalog.js';
import { stagesOf, buildInbox, buildTimeline, buildStatement, liveDrafts, requestView, isoFromMs, supervisorReply, TOPICS } from './lib/portal.js';
import { outcomeOf, transferReady, settleStages } from './lib/outcomes.js';
import { optDocTypes } from './ui/Combo.jsx';

const RafeeqContext = createContext();

/* Defaults for the portal state — module-level so the references stay stable. */
const SVC0 = { reqs: [], drafts: [], favs: [], read: {}, stamps: {}, rec: {}, threads: [], home: null };

// Language lives in the URL path, exactly like the portfolio: /en/rafeeq/...
// so arriving from the English site lands in English, and vice versa.
function getLangFromPath() {
  return /^\/ar(\/|$)/.test(window.location.pathname) ? 'ar' : 'en';
}

export function RafeeqProvider({ children }) {
  const [lang, setLangState] = useState(getLangFromPath);

  // Follow SPA navigation — covers the portfolio's switcher, back/forward, and
  // anyone pasting a link straight into the address bar.
  useEffect(() => {
    const onNav = () => setLangState(getLangFromPath());
    window.addEventListener('popstate', onNav);
    return () => window.removeEventListener('popstate', onNav);
  }, []);

  // Mirror the portfolio: set direction on <html> so global RTL rules apply.
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Switching inside Rafeeq rewrites the hash and keeps the current page,
  // so the portfolio and the simulator can never disagree about language.
  // The fragment is kept too: on the verify page it holds the document.
  const setLang = (newLang) => {
    const sub = window.location.pathname.replace(/^(\/(en|ar))?\/rafeeq/, '');
    navigate(`/${newLang}/rafeeq${sub}${window.location.hash}`);
  };
  // Theme, as in the app: Automatic (the default) follows the system, dark
  // or light; Dark is the green, Black is the all-black variant. `theme` is
  // what is shown, `themePick` what the student chose.
  const [themePick, setThemePick] = useState(() => storage.get('theme', 'auto'));
  const lightMq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  const [sysLight, setSysLight] = useState(() => !!lightMq?.matches);
  useEffect(() => {
    if (!lightMq) return;
    const on = (e) => setSysLight(e.matches);
    lightMq.addEventListener('change', on);
    return () => lightMq.removeEventListener('change', on);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const sysTheme = sysLight ? 'light' : 'dark';
  const theme = themePick === 'auto' ? sysTheme : themePick;
  const setTheme = (th) => { setThemePick(th); storage.set('theme', th); };
  // The one-tap switch: picking what the system already shows goes back to Automatic.
  const toggleTheme = () => { const next = theme === 'light' ? 'dark' : 'light'; setTheme(next === sysTheme ? 'auto' : next); };
  const t = useMemo(() => makeT(lang), [lang]);

  /* A live token means the page was refreshed, not freshly opened — pick the
     session back up rather than bouncing the user to sign-in. */
  /* Opened with the owner's sign-in link: don't restore an open session, so
     the link always lands on a fresh onboarded student. */
  const [keyedAtStart] = useState(() => {
    const keyed = new URLSearchParams(window.location.search).has('key');
    if (keyed) { try { clearSession(); } catch { /* nothing stored */ } }
    return keyed;
  });
  const restored = keyedAtStart ? null : readSession();
  const [signedIn, setSignedIn] = useState(!!restored);
  // Backfill any fields added since a session was stored (e.g. country) without
  // overwriting the user's own values.
  const [user, setUser] = useState((restored && restored.user) ? { ...DEMO_USER, ...restored.user } : DEMO_USER);
  const [toastMsg, setToastMsg] = useState('');
  const [confetti, setConfetti] = useState(false);
  const [openDoc, setOpenDoc] = useState(null);
  const [busy, setBusy] = useState(null);   // { label } while a task runs

  /* Any action that makes the student wait goes through here, so waiting looks
     the same everywhere: the mark draws itself over the page.

     The overlay is only worth showing for a genuine wait. So it is never shown
     up front for quick work — it appears only once we've actually been waiting
     REVEAL_MS (~1s), or immediately when a caller anticipates work that long via
     `anticipatedMs`. Anything that finishes sooner runs with no overlay at all,
     which is why opening a stored file (fast, local) stays silent while a
     submission or an approval (simulated server work) shows the mark. Once the
     overlay does appear, MIN_VISIBLE_MS keeps it on screen long enough to read
     rather than flashing. */
  const BUSY_REVEAL_MS = 1000;
  const BUSY_MIN_VISIBLE_MS = 450;
  const runTask = async (label, fn, anticipatedMs = 0) => {
    const willShow = anticipatedMs >= BUSY_REVEAL_MS;
    let shownAt = 0;
    const reveal = () => { if (!shownAt) { shownAt = Date.now(); setBusy({ label }); } };
    if (willShow) reveal();
    /* Unanticipated work only reveals if it's still running at the threshold. */
    const timer = willShow ? null : setTimeout(reveal, BUSY_REVEAL_MS);
    const started = Date.now();
    try { return await fn(); }
    finally {
      if (timer) clearTimeout(timer);
      /* Hold out the anticipated (simulated) duration only for work we meant to
         show — quick paths must not be padded into a visible wait. */
      if (willShow) {
        const holdLeft = anticipatedMs - (Date.now() - started);
        if (holdLeft > 0) await new Promise((r) => setTimeout(r, holdLeft));
      }
      if (shownAt) {
        const visLeft = BUSY_MIN_VISIBLE_MS - (Date.now() - shownAt);
        if (visLeft > 0) await new Promise((r) => setTimeout(r, visLeft));
      }
      setBusy(null);
    }
  };
  const objectUrls = useRef([]);

  const toast = useCallback((m) => {
    setToastMsg(m);
    setTimeout(() => setToastMsg(''), 2600);
  }, []);

  const celebrate = () => { setConfetti(true); setTimeout(() => setConfetti(false), 3600); };

  // All persisted application state, keyed on the signed-in applicant.
  const uid = (user && user.national_id) || 'demo';
  useEffect(() => { setAttachmentScope(uid); }, [uid]);
  const { state, setState, ready, loadedUid, reset: resetStore, repo } = usePersistentState(uid);
  const { statuses, refs, data } = state;
  /* A document counts as issued only once motabagani.com has signed it
     (`signed`). Anything else, including documents filed before signing
     existed, is pending: it has no file to open until it is signed. */
  const docs = useMemo(() => (state.docs || []).map((d) => (d.signed ? d : { ...d, pending: true })), [state.docs]);
  const svc = { ...SVC0, ...(state.svc || {}) };
  const setSvc = (fn) => setState((s) => ({ ...s, svc: fn({ ...SVC0, ...(s.svc || {}) }) }));

  const setStatuses = (v) => setState((s) => ({ ...s, statuses: typeof v === 'function' ? v(s.statuses) : v }));
  const setRefs = (v) => setState((s) => ({ ...s, refs: typeof v === 'function' ? v(s.refs) : v }));
  const setData = (v) => setState((s) => ({ ...s, data: typeof v === 'function' ? v(s.data) : v }));
  const setDocs = (v) => setState((s) => ({ ...s, docs: typeof v === 'function' ? v(s.docs) : v }));

  const setPhaseData = (pid) => (next) =>
    setData((d) => ({ ...d, [pid]: typeof next === 'function' ? next(d[pid]) : next }));

  const todayIso = () => { const n = new Date(); return isoOf(n.getFullYear(), n.getMonth(), n.getDate()); };

  // A request-backed document is identified by its reference; automatic ones
  // (award, admission guarantee) carry none, so those dedupe on kind. It is
  // filed as pending and becomes a document only once it has been signed.
  const issueDoc = (kind, extra) => setDocs((ds) => {
    const ref = (extra || {}).ref;
    const dup = ref ? ds.some((d) => d.ref === ref) : ds.some((d) => d.kind === kind);
    if (dup) return ds;
    const doc = { kind, ref: makeRef(DOC_TYPES[kind].code), date: todayIso(), ...(extra || {}) };
    signAndFile(doc);
    return [...ds, doc];
  });

  /* Nothing is issued that can't be verified. motabagani.com first signs the
     document's claims for its QR code (lib/docsign.js); only then is the PDF
     rendered, once, and filed, so everything afterwards reads those exact
     bytes. If the service can't be reached the document stays pending, with no
     PDF, until the student tries again. Resolves true once it is issued. The
     guard stops a strict-mode double run of the setDocs updater from signing
     twice. (Pending is derived: see `docs` above.) */
  const signing = useRef(new Map());
  const signAndFile = (doc) => {
    if (signing.current.has(doc.ref)) return signing.current.get(doc.ref);
    const job = (async () => {
      const token = await requestSignature(docClaims(doc, user), { base: window.location.origin });
      if (!token) return false;
      try {
        const blob = buildDocumentPdf(doc, user, { verifyUrl: verifyUrlFor(token, window.location.origin) });
        await repo.saveFile(doc.ref, blob, { filename: pdfFilename(doc), type: 'application/pdf' });
      } catch (e) {
        console.error('PDF generation failed for', doc.ref, e);
        return false;
      }
      setDocs((ds) => ds.map((d) => (d.ref === doc.ref ? { ...d, date: doc.date, signed: true } : d)));
      return true;
    })().finally(() => signing.current.delete(doc.ref));
    signing.current.set(doc.ref, job);
    return job;
  };

  /* Sign pending documents again, dated today: the service only signs a
     document dated now, and a document is issued when it is signed. */
  const retryPendingDocs = (only) => runTask(lang === 'ar' ? 'جارٍ التحقق من الوثائق…' : 'Verifying documents…', async () => {
    const list = docs.filter((d) => d.pending && !d.void && (!only || d.ref === only.ref));
    const ok = await Promise.all(list.map((d) => signAndFile({ ...d, date: todayIso() })));
    const left = ok.filter((x) => !x).length;
    if (left) toast(lang === 'ar'
      ? 'تعذّر الوصول إلى خدمة التحقق على motabagani.com. حاول مجددًا لاحقًا.'
      : 'motabagani.com couldn’t be reached to verify. Try again later.');
    else if (list.length) toast(lang === 'ar' ? 'صدرت الوثائق وأصبحت قابلة للتحقق.' : 'Issued, and verifiable.');
    return !left;
  }, 600);

  /* Safari will not show a stored file in a new tab when the tab is opened
     late (after the read), detached with noopener, or pointed at a blob that
     still lives in IndexedDB: the first "View" lands on WebKitBlobResource
     error 1. So the tab is opened on the click itself, the bytes are copied
     into a fresh in-memory blob, and only then is the tab sent to it. */
  const openStored = (read, nameOf, mode) => {
    let tab = null;
    if (mode !== 'download') {
      try {
        tab = window.open('', '_blank');
        if (tab) {
          tab.document.title = lang === 'ar' ? 'جارٍ فتح الملف…' : 'Opening the file…';
          tab.document.body.style.cssText = 'margin:0;display:grid;place-items:center;height:100vh;background:#0f241c;color:#cfe8dd;font:15px system-ui';
          tab.document.body.textContent = tab.document.title;
        }
      } catch { tab = null; }
    }
    return runTask(t('busy.doc'), async () => {
      const rec = await read();
      if (!rec || !rec.blob) { if (tab) tab.close(); return false; }
      const type = rec.blob.type || rec.type || 'application/pdf';
      const blob = new Blob([await rec.blob.arrayBuffer()], { type });
      const url = URL.createObjectURL(blob);
      objectUrls.current.push(url);
      const save = () => {
        const a = document.createElement('a');
        a.href = url; a.download = nameOf(rec);
        document.body.appendChild(a); a.click(); a.remove();
      };
      if (mode === 'download') save();
      else if (tab && !tab.closed) tab.location.replace(url);
      /* Popups blocked: hand the file over as a download rather than doing nothing. */
      else if (!window.open(url, '_blank')) save();
      return true;
    }, 700);
  };

  /* Open a file the student uploaded, or a document the program issued:
     the browser's own viewer, complete with its download button. */
  const openAttachment = (key, mode = 'view') => {
    if (!key) return Promise.resolve(false);
    return openStored(() => getAttachment(key), (rec) => rec.filename || 'attachment', mode);
  };

  /* A pending document has no file yet: opening it tries to verify it instead
     (the student opens it once it's issued), and asks them to try later if the
     service still can't be reached. Issued ones open on the click itself,
     which Safari needs (see openStored). */
  const openDocumentFile = (doc, mode = 'view') => {
    if (doc.pending) return retryPendingDocs(doc).then(() => false);
    return openStored(() => repo.getFile(doc.ref), (rec) => rec.filename || doc.name || `${doc.ref}`, mode);
  };

  const semLabelOf = (d) => (d && d.stage && d.semTerm) ? periodLabel(d, lang) : hasSemester(d)
    ? semYearOf(d) + (lang === 'ar' ? '، ' : ', ') + (TERM_ORDINALS.find((x) => x.k === (d.semTerm || '1')) || {})[lang]
    : '';

  /* The visa step is filed as a section of the profile update (Safeer keeps
     visa data under تحديث الملف الشخصي), so it gets a profile number and shows
     in My requests as Update profile, Visa data. */
  const fileVisaUnderProfile = (ref) => {
    const v = ((data.p2 || {}).visas || {}).self || {};
    const cls = v.cls || (v.mode === 'none' ? 'none' : 'visa');
    const issue = v.issue || (user.country && user.country.en) || '';
    const typeLabel = v.type === '__other' ? (v.typeOther || '')
      : ((optDocTypes('en', issue, cls).find((o) => o.v === v.type) || {}).label || '');
    const deps = ((data.p1 || {}).dependents || []).filter((d) => (((data.p2 || {}).visas || {})['dep' + d.id] || {}).visaNo).map((d) => d.name).filter(Boolean);
    const now = Date.now();
    const req = {
      id: 'r_' + now.toString(36) + Math.random().toString(36).slice(2, 5), svc: 'profile', ref, phase: 'p2',
      values: { type: 'visa', vcls: cls, vcountry: cls === 'none' ? '' : issue, vtype: typeLabel, vno: v.visaNo || '',
        vissued: v.issued || '', vexpiry: v.expiry || '', vpeople: deps.join(lang === 'ar' ? '، ' : ', ') },
      files: v.file ? { copy: v.file } : {},
      flow: ['submit', 'approve'], stage: 2, status: 'approved',
      at: now, hist: [{ at: now, k: 'submitted' }, { at: now, k: 'approved', stage: 'approve' }],
      outcome: [{ ar: 'سُجّلت بيانات تأشيرتك في ملفك الشخصي.', en: 'Your visa data was recorded on your profile.' }],
    };
    setSvc((s) => ({ ...s, reqs: [...(s.reqs || []).filter((r) => !(r.svc === 'profile' && r.phase === 'p2')), req] }));
    patchUser({ visa: { cls, country: issue, type: typeLabel, number: v.visaNo || '', issued: v.issued || '', expiry: v.expiry || '', ref } });
  };

  const submitPhase = (pid) => {
    const ph = PHASES.find((x) => x.id === pid);
    const ref = refs[pid] || makeRef(pid === 'p2' ? 'PIV' : ph.code);
    setRefs((r) => (r[pid] ? r : { ...r, [pid]: ref }));
    if (pid === 'p2') fileVisaUnderProfile(ref);
    // Auto-accepted document stages clear immediately — they are only reachable
    // after step 1 (accept) is approved, so this never jumps the queue.
    if (ph && ph.auto) return approvePhase(pid);
    return runTask(t('busy.submit'), async () => {
      setStatuses((s) => ({ ...s, [pid]: 'submitted' }));
    }, 1000);
  };

  const approvePhase = (pid) => runTask(t('busy.review'), async () => {
    // Each Safeer stage issues its own documents on approval, in order:
    // letters (تعريف) → admission guarantee → scholarship decision.
    if (pid === 'ltr') {
      // Documents stage issues the chosen letters AND the admission guarantee.
      const L = (data.ltr && data.ltr.letters) || { embassy: true, police: true };
      if (L.embassy) issueDoc('embassyLetter');
      if (L.police) issueDoc('policeLetter');
      issueDoc('fgAdmission');
    }
    if (pid === 'dec') issueDoc('award');
    // The educational FG — the one stage SACM still reviews (specific courses).
    if (pid === 'pa' && data.pa.fgRequested) {
      issueDoc('fgAcademic', { term: semLabelOf(data.pa), ref: data.pa.fgRef });
    }
    if (pid === 'p3' && data.p3.fgRequested) {
      issueDoc('fgAcademic', { term: semLabelOf(data.p3), ref: data.p3.fgRef });
    }
    // The decision unlocks BOTH the optional academic stage and the ticket; the
    // ticket unlocks arrival. The academic stage is optional, so it blocks nothing.
    const UNLOCK = { p1: ['dec'], dec: ['ltr'], ltr: ['p2'], p2: ['pt'], pt: ['p3'], p3: [] };
    setStatuses((s) => {
      const nx = { ...s, [pid]: 'approved' };
      (UNLOCK[pid] || []).forEach((n) => { if (nx[n] === 'locked') nx[n] = 'in_progress'; });
      return nx;
    });
    // Date-stamp the milestone so the timeline and the statement have a real date.
    setSvc((v) => ({ ...v, stamps: { ...(v.stamps || {}), [pid]: todayIso() } }));
    celebrate();
  }, 1400);

  // The arrival phase inherits the term and courses registered before travel,
  // seeded once so later edits here are never overwritten.
  const seedArrival = () => setData((d) =>
    (d.p3.semStart || !d.pa.semStart) ? d : {
      ...d,
      p3: {
        ...d.p3,
        semSystem: d.pa.semSystem, semTerm: d.pa.semTerm,
        semStart: d.pa.semStart, semEnd: d.pa.semEnd,
        courses: (d.pa.courses || []).map((c) => ({ ...c })),
        inheritedFrom: 'pa',
      },
    });


  // Per-phase completion percentage for the home cards.
  const phaseProgress = useMemo(() => {
    const pct = {};
    /* Three required steps decide the bar (dependents are optional, so they
       don't count toward completion): confirming the record, attaching every
       prior-qualification document the ministry expects, and accepting terms. */
    const p1Levels = priorLevels(user);
    // Only the latest qualification needs its certificate uploaded.
    const p1QualDone = p1Levels.length > 0 && !!(data.p1.qualDocs || {})[p1Levels[p1Levels.length - 1]];
    pct.p1 = ((data.p1.confirmed ? 1 : 0) + (p1QualDone ? 1 : 0) + (data.p1.terms ? 1 : 0)) / 3 * 100;
    pct.ltr = (((data.ltr && data.ltr.letters && (data.ltr.letters.embassy || data.ltr.letters.police)) ? 1 : 0)
             + ((data.ltr && data.ltr.ack) ? 1 : 0)) / 2 * 100;
    pct.dec = ((data.dec && data.dec.confirm) ? 1 : 0) * 100;
    pct.pa = ((data.pa.semStart ? 1 : 0) + (((data.pa.courses || []).length && (data.pa.courses || []).every(c => c.done)) || data.pa.coursesLater ? 1 : 0) + ((data.pa.fgRequested || data.pa.coursesLater) ? 1 : 0)) / 3 * 100;
    pct.p2 = (Object.keys(data.p2.visas || {}).length ? 1 : 0) * 100;
    pct.pt = ((data.pt.from && data.pt.to && data.pt.date ? 1 : 0) + (data.pt.flightConfirmed ? 1 : 0)) / 2 * 100;
    pct.p3 = ((data.p3.addr ? 1 : 0) + ((data.p3.bankInfo && data.p3.bankInfo.bank) || data.p3.bankName ? 1 : 0) + (data.p3.courses?.length ? 1 : 0) + (data.p3.fgRequested ? 1 : 0)) / 4 * 100;
    return pct;
  }, [data, user]);

  /* Every file the student attached, gathered from wherever in the journey it
     was uploaded and stamped with the term it belongs to. Grouping by term is
     what makes this useful later — "what did I submit for the second term?" */
  /* Every file the student has uploaded anywhere, once each (a file reused in a
     later step keeps the category it was first uploaded as), so any file slot
     can offer "choose from your documents" grouped by that category. */
  const userDocuments = useMemo(() => {
    const out = [];
    const seen = new Set();
    const add = (v, srcKey, term, cat, sub) => {
      const name = fileName(v);
      const key = fileKey(v);
      if (!name || (key && seen.has(key))) return;
      if (key) seen.add(key);
      out.push({ name, key, srcKey, term: term || '', att: typeof v === 'object' ? v : null,
        cat: cat || (srcKey ? t(srcKey) : ''), sub: sub || term || '' });
    };

    Object.entries(data.p1.qualDocs || {}).forEach(([lv, n]) => add(n, 'udoc.qual.' + lv, ''));
    Object.values(data.p2.visas || {}).forEach((v) => { add(v && v.file, 'udoc.visa', ''); add(v && v.file2, 'udoc.passport2', ''); });
    (data.pt.reqFiles || []).forEach((n) => add(n, 'udoc.ticket', ''));
    /* Additional documents added to an onboarding step, under their own names. */
    [data.p1, data.p2].forEach((d) => ((d && d.moreDocs) || []).forEach((x) => { if (x && x.file) add(x.file, null, '', x.title || (lang === 'ar' ? 'مستند إضافي' : 'Additional document')); }));

    [['pa', data.pa], ['p3', data.p3]].forEach(([pid, d]) => {
      const term = semLabelOf(d);
      Object.entries((d && d.docs) || {}).forEach(([k, n]) => add(n, 'udoc.' + k, term));
    });
    /* Start-of-study documents, under the item they were attached to. */
    const sd = (data.p3 && data.p3.startDocs) || {};
    Object.entries(sd).forEach(([id, v]) => {
      if (id === 'extra') {
        (Array.isArray(v) ? v : []).forEach((x) => { const f = x && (x.file || (x.key ? x : null)); if (f) add(f, null, '', x.title || t('udoc.sd.extra')); });
      } else if (v && (v.file || (v.src === 'upload'))) add(v.file || v, null, '', t('udoc.sd.' + id));
    });
    /* Files sent with service requests, under the slot they filled. */
    (svc.reqs || []).forEach((r) => {
      const def = svcById(r.svc);
      Object.entries(r.files || {}).forEach(([k, f]) => {
        if (Array.isArray(f)) {
          f.forEach((x) => { if (x && x.file) add(x.file, null, '', x.title || (lang === 'ar' ? 'مستند إضافي' : 'Additional document'), r.ref); });
          return;
        }
        const slot = def && (def.files || []).find((x) => x.k === k);
        add(f, null, '', slot ? slot.label[lang] : (def ? def.name[lang] : ''), r.ref);
      });
    });
    return out;
  }, [data, lang, svc.reqs]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- Requests -------------------------------------------------------
     Everything the student has submitted and is waiting on, in one list:
     the four phase submissions, the flight ticket, and each financial
     guarantee. Each carries enough to render a row and to undo itself. */
  const requests = useMemo(() => {
    const out = [];
    /* Service requests first, newest on top — they are what changes day to day. */
    [...(svc.reqs || [])].sort((a, b) => b.at - a.at).forEach((r) => {
      const v = requestView(r, lang);
      out.push({
        id: r.id, kind: 'svc', svc: r.svc,
        title: v.title, sub: v.typeLabel,
        ref: r.ref,
        status: r.status,
        holder: v.holder,
        date: isoFromMs(r.at), at: r.at,
        term: '',
        cancellable: r.status === 'review',
        target: r.id,
      });
    });

    PHASES.forEach((ph) => {
      const st = statuses[ph.id];
      if (st !== 'submitted' && st !== 'approved') return;
      out.push({
        id: 'phase:' + ph.id,
        kind: 'phase',
        title: t(ph.nameKey),
        titleKey: ph.nameKey,
        ref: refs[ph.id],
        status: st === 'approved' ? 'approved' : 'review',
        date: '',
        term: '',
        cancellable: st === 'submitted',
        target: ph.id,
      });
    });

    if (data.pt.reqNo) {
      out.push({
        id: 'ticket',
        kind: 'ticket',
        title: t('req.ticket'),
        titleKey: 'req.ticket',
        ref: data.pt.reqNo,
        status: data.pt.flightConfirmed ? 'approved' : 'review',
        date: data.pt.date || '',
        term: '',
        /* Once the OTB is issued the booking is final, like every other
           approved request — only a ticket still under review can be pulled. */
        cancellable: !data.pt.flightConfirmed,
        target: 'pt',
      });
    }

    [['pa', data.pa], ['p3', data.p3]].forEach(([pid, d]) => {
      if (!d || !d.fgRequested || !d.fgRef) return;
      out.push({
        id: 'fg:' + pid,
        kind: 'fg',
        title: t('req.fg'),
        titleKey: 'req.fg',
        ref: d.fgRef,
        status: docs.some((x) => x.ref === d.fgRef) ? 'approved' : 'review',
        date: '',
        term: semLabelOf(d),
        cancellable: !docs.some((x) => x.ref === d.fgRef),
        target: pid,
      });
    });
    return out;
  }, [statuses, refs, data, docs, lang, svc.reqs]);

  /* Withdrawing a request puts the student back where they were before they
     sent it — the phase reopens, the reference is released, and anything the
     request would have produced is not issued. Approved requests are final. */
  const cancelRequest = (req) => {
    if (!req || !req.cancellable) return;
    if (req.kind === 'svc') { withdrawRequest(req.id); return; }
    if (req.kind === 'phase') {
      setStatuses((s) => ({ ...s, [req.target]: 'in_progress' }));
      setRefs((r) => { const n = { ...r }; delete n[req.target]; return n; });
    } else if (req.kind === 'ticket') {
      setPhaseData('pt')((d) => ({
        ...d, reqNo: undefined, otb: '', flightNo: '',
        flightStage: 'form', flightConfirmed: false, routeOk: undefined, dateOk: undefined,
      }));
    } else if (req.kind === 'fg') {
      setPhaseData(req.target)((d) => ({ ...d, fgRequested: false, fgRef: undefined }));
    }
    toast(t('req.cancelled'));
  };

  const allDone = statuses.p3 === 'approved';
  const guaranteeReady = statuses.p1 === 'approved';

  /* ---- The portal beside the journey -----------------------------------
     Service requests, drafts, conversations, the inbox, the timeline and the
     statement. Onboarding still decides what is open: letters, companions,
     tickets and help open on acceptance; everything study-related waits for
     مباشرة. And the scholarship's own state decides the rest: an ended one
     keeps only what a leaver needs, a withdrawn or cancelled one closes. */
  const rec = svc.rec || {};
  const scholarship = useMemo(() => ({
    status: rec.status || 'active',            // active | ended | withdrawn | cancelled
    endedAt: rec.endedAt || '', endReason: rec.endReason || '',
    allowance: rec.allowance || { state: 'active' },
    endDate: rec.endDate || '', validUntil: rec.validUntil || '', deferred: rec.deferred || null,
    cgpa: rec.cgpa || '', cgpaScale: rec.cgpaScale || '', reports: rec.reports || [], plan: rec.plan || [], trips: rec.trips || [], appts: rec.appts || [],
  }), [rec]);
  /* Where the student has studied under this scholarship, the current one first. */
  const stages = useMemo(() => stagesOf(user, rec), [user, rec]);

  /* Terms and semesters.
     A term is registered (its courses known) before it is reported on: the
     first term at start-study, each later one in the report before it. A
     report then grades the registered courses, so nobody types them twice. */
  const stageIx = (st) => {
    if (!st || typeof st !== 'object' || !st.en) return 0;
    const at = stages.map((s, i) => [s, i]).filter(([s]) => s.uni.en === st.en);
    if (!at.length) return -1;
    const exact = st.deg && at.find(([s]) => s.degree && s.degree.en === st.deg);
    return (exact || at[at.length - 1])[1];
  };
  const firstSem = hasSemester(data.p3) ? data.p3 : data.pa;
  const registered = useMemo(() => {
    const out = [];
    if (hasSemester(firstSem)) {
      out.push({
        /* An approved study-plan change to the first semester lives in rec.firstTerm. */
        key: 'first', term: semLabelOf(firstSem), from: (rec.firstTerm && rec.firstTerm.from) || firstSem.semStart, to: (rec.firstTerm && rec.firstTerm.to) || firstSem.semEnd || '', si: 0,
        courses: rec.firstTerm ? rec.firstTerm.courses : (firstSem.courses || []).filter((c) => c.name).map((c) => ({ id: c.id, name: c.name, code: c.code || '', credits: c.credits || '' })),
      });
    }
    (rec.terms || []).forEach((tm) => out.push({ key: tm.key, term: tm.term, si: stageIx(tm.stage), courses: tm.courses || [], from: tm.from || '', to: tm.to || '' }));
    return out;
  }, [firstSem, rec, stages, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Who has already reported on which term (approved, or waiting for review). */
  const reportOf = useMemo(() => {
    const m = {};
    (rec.reports || []).forEach((r) => { if (r.termKey) m[r.termKey] = { row: r, status: 'done' }; });
    (svc.reqs || []).filter((q) => q.svc === 'reports' && q.status === 'review' && q.values.type !== 'edit')
      .forEach((q) => { if (q.values.term && !m[q.values.term]) m[q.values.term] = { req: q, status: 'review' }; });
    return m;
  }, [rec, svc.reqs]);
  /* Registered terms still waiting for their report: what a new report can pick. */
  const openTerms = useMemo(() => registered.filter((tm) => !reportOf[tm.key]), [registered, reportOf]);

  /* Every semester on file, oldest first, for the Study plan. */
  const semesters = useMemo(() => {
    const out = registered.map((tm) => {
      const g = reportOf[tm.key];
      const base = { key: tm.key, term: tm.term, from: tm.from || '', to: tm.to || '', si: tm.si, first: tm.key === 'first' };
      if (g && g.row) {
        /* A reported term's courses are what was graded: they are never edited. */
        return { ...base, kind: 'report', ref: g.row.ref, gpa: g.row.gpa, cgpa: g.row.cgpa, scale: g.row.scale || '', hreg: g.row.hreg, hdone: g.row.hdone,
          list: g.row.courses || [], status: 'done' };
      }
      if (g && g.req) {
        const v = g.req.values;
        return { ...base, kind: 'report', ref: g.req.ref, gpa: v.gpa, cgpa: v.cgpa, scale: v.scale || '', list: v.grades || tm.courses, status: 'review' };
      }
      return { ...base, kind: 'registered', list: tm.courses, status: 'registered', editKey: tm.key === 'first' ? 'first' : 'term:' + tm.key };
    });
    /* Reports from before terms were tracked stand on their own. */
    (rec.reports || []).filter((r) => !r.termKey).forEach((r) => out.push({
      key: r.ref, kind: 'report', ref: r.ref, term: r.term, gpa: r.gpa, cgpa: r.cgpa, scale: r.scale || '', hreg: r.hreg, hdone: r.hdone,
      list: r.courses || [], si: stageIx(r.stage), status: 'done',
    }));
    return out;
  }, [registered, reportOf, rec]); // eslint-disable-line react-hooks/exhaustive-deps

  /* A transfer waiting on the student: what is done and what is left. */
  const reportedKeys = useMemo(() => new Set((rec.reports || []).map((x) => x.termKey).filter(Boolean)), [rec]);
  const transferProgress = useMemo(() => (rec.transfer ? transferReady({ stages, registered, reported: reportedKeys, transfer: rec.transfer }) : { pending: false }),
    [rec, stages, registered, reportedKeys]);

  /* One-time repair for files approved before transfers waited: if a change of
     university was applied while the old university still had semesters
     waiting for their reports, put the student back at the old university
     with the new one upcoming, exactly as an approval does now. */
  useEffect(() => {
    if (!ready || rec.transfer || rec.transferRepaired) return;
    const ci = stages.findIndex((x) => x.status === 'current');
    const cur = stages[ci];
    if (!cur || ci === 0) return;
    const prevIdx = ci - 1, prev = stages[prevIdx];
    if (!prev || prev.status !== 'incomplete') return;
    const left = registered.filter((tm) => tm.si === prevIdx && !reportedKeys.has(tm.key));
    if (!left.length) return;
    const req = [...(svc.reqs || [])].reverse().find((q) => q.svc === 'change' && q.status === 'approved'
      && ['uni', 'both', 'country'].includes(q.values.type) && q.values.uni === cur.uni.en);
    if (!req) return;
    const patch = { university: cur.uni, ...(cur.major ? { major: cur.major } : {}) };
    setSvc((v) => ({ ...v, rec: { ...(v.rec || {}), transferRepaired: true,
      stages: stages.map((x, i) => (i === prevIdx ? { ...x, status: 'current', to: '' } : i === ci ? { ...x, status: 'pending' } : x)),
      transfer: { ref: req.ref, patch, endCur: req.values.endCur || '', startNew: req.values.startNew || '' } } }));
    patchUser({ university: prev.uni, ...(prev.major ? { major: prev.major } : {}) });
  }, [ready, rec, stages, registered, reportedKeys, svc.reqs]); // eslint-disable-line react-hooks/exhaustive-deps


  /* The plan for the current stage: the latest approved study-plan request for
     it, or (for the first stage) what was entered when starting to study. */
  const currentPlan = useMemo(() => {
    const ci = stages.findIndex((s) => s.status === 'current');
    const cur = stages[ci];
    if (!cur) return null;
    const deg = cur.degree ? cur.degree.en : '';
    const mine = (rec.plan || []).filter((p) => p.stage && p.stage.en === cur.uni.en && (!p.stage.deg || p.stage.deg === deg));
    const last = mine[mine.length - 1];
    if (last) return { system: last.system || '', from: last.from || '', to: last.to || '', hours: last.hours || '', years: last.years || '', ref: last.ref, source: 'request' };
    /* The first stage's plan is imported from the academic stage data entered
       at start-study (study system, approved count, hours, stage dates), with
       the first period's start as a fallback for the stage start. */
    const hasStage = (d) => !!(d && d.stage && (d.stage.system || d.stage.hours || d.stage.from));
    const sem = hasStage(data.p3) || hasSemester(data.p3) ? data.p3 : data.pa;
    if (ci === 0 && (hasStage(sem) || hasSemester(sem))) {
      const st = sem.stage || {};
      const SYS = { semester: 'semester', trimester: 'trimester', quarter: 'quarter', annual: 'annual' };
      const n = Number(st.count || st.semesters) || 0;
      const years = n ? String(st.system === 'annual' ? n : Math.ceil(n / 2)) : '';
      return { system: SYS[st.system] || '', from: st.from || sem.semStart || '', to: st.to || '', hours: String(st.hours || ''), years, source: 'start' };
    }
    return null;
  }, [stages, rec, data, user]);

  const gates = useMemo(() => ({
    accepted: statuses.p1 === 'approved',
    decided: statuses.dec === 'approved',
    studying: allDone,
    ended: scholarship.status === 'ended',
    endReason: scholarship.endReason,
    closed: scholarship.status === 'withdrawn' || scholarship.status === 'cancelled',
  }), [statuses, allDone, scholarship]);

  /* Why a service (or one request type) is closed to the student — or null. */
  const svcLock = (s, gate) => {
    if (gate) return gateOk(gate, gates) ? null : (GATE_WHY[gate] || GATE_WHY.early)[lang];
    const why = s ? svcWhyLocked(s, gates) : null;
    return why ? why[lang] : null;
  };

  const dependents = data.p1.dependents || [];
  const drafts = useMemo(() => liveDrafts(svc.drafts), [svc.drafts]);

  /* One draft per service: saving again updates it rather than piling up. */
  const saveDraft = (svcId, payload, draftId) => {
    const existing = (svc.drafts || []).find((d) => d.id === draftId) || (svc.drafts || []).find((d) => d.svc === svcId);
    const id = existing ? existing.id : 'd_' + Date.now().toString(36);
    setSvc((v) => {
      const rest = (v.drafts || []).filter((d) => d.id !== id && d.svc !== svcId);
      return { ...v, drafts: [...rest, { id, svc: svcId, values: payload.values, files: payload.files, at: existing ? existing.at : Date.now(), touched: Date.now() }] };
    });
    return id;
  };
  const deleteDraft = (id) => setSvc((v) => ({ ...v, drafts: (v.drafts || []).filter((d) => d.id !== id) }));

  /* Is there already an open request for exactly this? And is the thing asked
     for already done some other way (issued in the journey, say)? */
  const requestBlock = (s, values) => {
    if (!s) return null;
    const dup = openDuplicate(s, values, svc.reqs);
    if (dup) return { kind: 'dup', req: dup };
    const b = s.block && s.block(values || {}, { docs, data, statuses, transfer: (svc.rec || {}).transfer || null });
    return b ? { kind: 'done', why: b.why[lang], path: b.path } : null;
  };

  const createRequest = (svcId, payload, draftId) => {
    const s = svcById(svcId);
    if (svcWhyLocked(s, gates) || requestBlock(s, payload.values)) return Promise.resolve(null);
    const id = 'r_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const now = Date.now();
    const req = {
      id, svc: svcId, ref: makeRef(codeOf(s, payload.values)),
      values: payload.values || {}, files: payload.files || {},
      flow: flowOf(s, payload.values), stage: 1, status: 'review',
      at: now, hist: [{ at: now, k: 'submitted' }],
    };
    return runTask(t('busy.submit'), async () => {
      setSvc((v) => ({
        ...v,
        reqs: [...(v.reqs || []), req],
        drafts: (v.drafts || []).filter((d) => d.id !== draftId && d.svc !== svcId),
      }));
      return req;
    }, 1000);
  };

  /* Change the student's own record without the "saved" toast. */
  const patchUser = (patch) => setUser((u) => {
    const next = { ...u, ...patch };
    try { issueSession(next); } catch { /* private mode */ }
    return next;
  });

  /* Demo control: move a request to its next stage, the way a reviewer would.
     On the last stage the request's outcome is applied — see lib/outcomes.js
     for what every service does to the record. */
  const advanceRequest = (id) => {
    const req = (svc.reqs || []).find((r) => r.id === id);
    if (!req || req.status !== 'review') return Promise.resolve();
    const nextStage = req.stage + 1;
    const finished = nextStage >= req.flow.length;
    return runTask(t('busy.review'), async () => {
      const now = Date.now();
      const out = finished
        ? outcomeOf(req, { deps: data.p1.dependents || [], reqs: svc.reqs || [], docs, today: todayIso(), user, rec: svc.rec || {}, plan: currentPlan, registered })
        : null;
      setSvc((v) => ({
        ...v,
        rec: out && out.rec && !out.reject ? out.rec(v.rec || {}) : v.rec,
        reqs: (v.reqs || []).map((r) => {
          if (r.id === id) {
            return {
              ...r,
              stage: finished ? r.flow.length : nextStage,
              status: finished ? (out && out.reject ? 'rejected' : 'approved') : 'review',
              outcome: out ? out.notes : r.outcome,
              hist: [...r.hist, { at: now, k: finished ? (out && out.reject ? 'rejected' : 'approved') : 'stage', stage: req.flow[Math.min(nextStage, req.flow.length - 1)] }],
            };
          }
          /* The scholarship these belonged to no longer exists. */
          if (out && out.close && r.status === 'review') {
            return { ...r, status: 'cancelled', hist: [...r.hist, { at: now, k: 'autoclosed', by: req.ref }] };
          }
          return r;
        }),
        drafts: out && out.close ? [] : v.drafts,
      }));
      if (!out || out.reject) return;   // a rejection changes nothing on the record
      if (out.user) patchUser(out.user);
      if (out.deps) setPhaseData('p1')((d) => ({ ...d, dependents: out.deps(d.dependents || []) }));
      out.issue.forEach(([kind, extra]) => issueDoc(kind, extra));
      if (out.voidDocs) {
        setDocs((ds) => ds.map((d) => (out.voidDocs === 'all' || out.voidDocs.includes(d.ref) ? { ...d, void: true } : d)));
      }
      /* A closed file also freezes the journey: nothing left to start. */
      if (out.close && out.voidDocs === 'all') {
        setStatuses((st) => Object.fromEntries(Object.entries(st).map(([k, x]) => [k, x === 'approved' ? x : 'locked'])));
      }
      if (!out.close) celebrate();
    }, 1100);
  };

  const withdrawRequest = (id) => {
    setSvc((v) => ({
      ...v,
      reqs: (v.reqs || []).map((r) => (r.id === id && r.status === 'review'
        ? { ...r, status: 'cancelled', hist: [...r.hist, { at: Date.now(), k: 'cancelled' }] } : r)),
    }));
    toast(t('req.cancelled'));
  };

  /* The guide: "the student may add notes to a request while it is evaluated". */
  const addRequestNote = (id, text) => setSvc((v) => ({
    ...v,
    reqs: (v.reqs || []).map((r) => (r.id === id ? { ...r, hist: [...r.hist, { at: Date.now(), k: 'note', text }] } : r)),
  }));

  /* The dashboard's layout (which widgets, in what order) and the services
     pinned to it belong to the student and are kept with their file. */
  const setHomeLayout = (layout) => setSvc((v) => ({ ...v, home: layout }));
  const setFavs = (list) => setSvc((v) => ({ ...v, favs: list }));
  const toggleFav = (svcId) => setSvc((v) => {
    const on = (v.favs || []).includes(svcId);
    return { ...v, favs: on ? v.favs.filter((x) => x !== svcId) : [...(v.favs || []), svcId] };
  });
  const markRead = (ids) => setSvc((v) => {
    const read = { ...(v.read || {}) };
    let changed = false;
    (Array.isArray(ids) ? ids : [ids]).forEach((i) => { if (!read[i]) { read[i] = 1; changed = true; } });
    return changed ? { ...v, read } : v;
  });

  /* ---- Conversations ---------------------------------------------------
     Questions are a conversation with a person, not a form that returns a
     ticket number. One open thread per subject (a topic, or one request): a
     follow-up continues the thread instead of opening another. */
  const threads = svc.threads || [];
  const sendMessage = ({ threadId, topic = 'other', about = null, text }) => {
    const body = (text || '').trim();
    if (!body) return null;
    const now = Date.now();
    const hit = threadId
      ? threads.find((x) => x.id === threadId)
      : threads.find((x) => x.status === 'open' && x.topic === topic && (x.about || null) === (about || null));
    const id = hit ? hit.id : 't_' + now.toString(36);
    setSvc((v) => {
      const list = v.threads || [];
      const msg = { from: 'me', text: body, at: now };
      if (list.some((x) => x.id === id)) {
        return { ...v, threads: list.map((x) => (x.id === id ? { ...x, status: 'open', msgs: [...x.msgs, msg], touched: now } : x)) };
      }
      return { ...v, threads: [...list, { id, topic, about, status: 'open', msgs: [msg], at: now, touched: now, seenAt: now }] };
    });
    return id;
  };
  /* Demo control: the person on the other end answers. */
  const replyThread = (id) => {
    const th = threads.find((x) => x.id === id);
    if (!th) return Promise.resolve();
    const reply = supervisorReply(th, { reqs: svc.reqs || [], statement, scholarship, lang });
    return runTask(t('busy.review'), async () => {
      const now = Date.now();
      setSvc((v) => ({ ...v, threads: (v.threads || []).map((x) => (x.id === id ? { ...x, msgs: [...x.msgs, { from: 'sup', text: reply, at: now }], touched: now } : x)) }));
    }, 1000);
  };
  const seeThread = (id) => setSvc((v) => {
    const th = (v.threads || []).find((x) => x.id === id);
    const last = th && th.msgs[th.msgs.length - 1];
    if (!th || !last || (th.seenAt || 0) >= last.at) return v;
    return { ...v, threads: v.threads.map((x) => (x.id === id ? { ...x, seenAt: Date.now() } : x)) };
  });
  const resolveThread = (id, on = true) => setSvc((v) => ({ ...v, threads: (v.threads || []).map((x) => (x.id === id ? { ...x, status: on ? 'resolved' : 'open' } : x)) }));

  const fxRate = (Object.values(CURRENCY).find((c) => c.code === (user.currency || 'USD')) || CURRENCY.US).rate;
  const statement = useMemo(() => buildStatement({ lang, svc, user, studying: allDone, rate: fxRate }), [lang, svc, user, allDone, fxRate]);
  const inbox = useMemo(() => buildInbox({ t, lang, statuses, svc, user, closed: gates.closed }), [t, lang, statuses, svc, user, gates.closed]);
  const unread = inbox.filter((x) => x.unread).length;
  const timeline = useMemo(() => buildTimeline({ lang, statuses, svc, user }), [lang, statuses, svc, user]);

  // Everything a phase step's render() needs beyond its own form data.
  const wizardCtx = {
    user,
    userName: user.name[lang],
    dependents: data.p1.dependents || [],
    // No semester registered yet (travel comes before arrival): the start term's date.
    semStart: data.pa.semStart || '',
    semLabel: semLabelOf(data.pa),
    semLabelOf,
    openFiles: () => { navigate(`/${lang}/rafeeq/files`); },
    fgIssued: (ref) => !!ref && docs.some((x) => x.ref === ref),
    docs,
    openDocumentFile,
    retryPendingDocs,
    runTask,
    // For the start-of-study documents: what Rafeeq already holds.
    userDocuments,
    p1: data.p1, pa: data.pa, p3: data.p3,
    visas: (data.p2 || {}).visas || {},
  };

  /* Leaving ends the session and takes the data with it: the whole record set
     for this applicant is deleted and every object URL revoked, so nothing
     survives in the browser after the demo. Refreshing mid-session keeps your
     progress; leaving does not. */
  /* Called by the auth screens once credentials check out. */
  /* `onboarded`: the owner's shortcut (a key minted from the admin dashboard)
     opens a student who has already finished onboarding. The file is filled
     once it has loaded for the new student. */
  const pendingSeed = useRef(null);
  const startSession = (u, opts = {}) => {
    const who = u || DEMO_USER;
    if (opts.onboarded) pendingSeed.current = who.national_id;
    issueSession(who);
    setUser(who);
    setSignedIn(true);
  };
  /* Finish onboarding in one go: every step approved, a first semester on
     file, and the documents onboarding issues. Used by the owner's shortcut
     and by "Skip onboarding" in the menu (for the student already signed in;
     anything they already entered is kept). */
  const seedOnboarded = () => {
    const now = new Date();
    const y = now.getMonth() < 7 ? now.getFullYear() - 1 : now.getFullYear();
    const today = todayIso();
    const PH = ['p1', 'dec', 'ltr', 'p2', 'pt', 'p3'];
    const CODE = { p1: 'PRP', dec: 'DEC', ltr: 'LTR', p2: 'PIV', pt: 'TRV', p3: 'ARV' };
    setState((s) => ({
      ...s,
      statuses: { ...s.statuses, ...Object.fromEntries(PH.map((p) => [p, 'approved'])) },
      refs: { ...s.refs, ...Object.fromEntries(PH.filter((p) => !(s.refs || {})[p]).map((p) => [p, makeRef(CODE[p])])) },
      data: { ...s.data,
        ltr: { ...s.data.ltr, letters: { embassy: true, police: true } },
        p3: {
          addr: '12 University Ave', phone: '2125550147', bankCountry: 'US',
          bankInfo: { bank: 'Chase', holder: (user.name && user.name.en ? user.name.en.toUpperCase() : ''), aba: '021000021', acct: '4417120938', acctType: 'checking', bic: 'CHASUS33' },
          stage: { system: 'semester', count: '8', program: 'courses', hours: '128', from: `${y}-08-25`, to: `${y + 4}-05-15` },
          semTerm: '1', semGrad: 'no', semStart: `${y}-08-25`, semEnd: `${y}-12-15`, semConfirmed: true,
          courses: [
            { id: 1, name: 'Calculus I', code: 'MATH 101', credits: '4', kind: 'study', core: 'core', done: true },
            { id: 2, name: 'Introduction to Programming', code: 'CS 101', credits: '4', kind: 'study', core: 'core', done: true },
            { id: 3, name: 'Writing Seminar', code: 'WRIT 100', credits: '3', kind: 'study', core: 'core', done: true },
          ],
          /* What the student already entered wins over the sample data. */
          ...Object.fromEntries(Object.entries(s.data.p3 || {}).filter(([, v]) => v !== '' && v !== null && v !== undefined && !(Array.isArray(v) && !v.length))) } },
      svc: { ...SVC0, ...(s.svc || {}), stamps: { ...((s.svc || {}).stamps || {}), ...Object.fromEntries(PH.filter((p) => !((s.svc || {}).stamps || {})[p]).map((p) => [p, today])) } },
    }));
    ['award', 'embassyLetter', 'policeLetter', 'fgAdmission'].filter((k) => !docs.some((d) => d.kind === k && !d.void)).forEach((k) => issueDoc(k));
  };
  useEffect(() => {
    // Wait until this student's own (empty) file has loaded, or it would overwrite the seed.
    if (!pendingSeed.current || !signedIn || !ready || loadedUid !== pendingSeed.current || user.national_id !== pendingSeed.current) return;
    pendingSeed.current = null;
    seedOnboarded();
  }, [signedIn, ready, loadedUid, user]); // eslint-disable-line react-hooks/exhaustive-deps
  const skipOnboarding = () => runTask(lang === 'ar' ? 'جارٍ تجاوز التهيئة…' : 'Skipping onboarding…', async () => {
    seedOnboarded();
    toast(lang === 'ar' ? 'اكتملت التهيئة. أنت الآن في بوابة المبتعث.' : 'Onboarding is done. You are now in the student portal.');
  }, 900);

  /* Keep the idle clock alive while the person is actually doing things,
     throttled to once a minute — localStorage writes on every mousemove would
     be wasteful and pointless at this granularity. */
  useEffect(() => {
    if (!signedIn) return;
    let last = 0;
    const bump = () => {
      const t = Date.now();
      if (t - last > 60000) { last = t; touchSession(); }
    };
    const evts = ['pointerdown', 'keydown', 'focus'];
    evts.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    /* And a watchdog: when the token lapses, sign out on our own rather than
       leaving a stale-looking session on screen. */
    const timer = setInterval(() => {
      if (!readSession()) {
        clearSession();
        setSignedIn(false);
        setUser(DEMO_USER);
        toast(t('session.expired'));
      }
    }, 30000);
    return () => {
      evts.forEach((e) => window.removeEventListener(e, bump));
      clearInterval(timer);
    };
  }, [signedIn, t, toast]);


  const signOut = async () => {
    objectUrls.current.forEach((u) => URL.revokeObjectURL(u));
    objectUrls.current = [];
    try { await repo.clear(); } catch (e) { console.error('wipe failed', e); }
    clearSession();
    userStore.endSession();
    setUser(DEMO_USER);
    setSignedIn(false);
  };
  const resetDemo = () => { resetStore(); setOpenDoc(null); toast(t('toast.reset')); };

  const value = {
    // i18n + theming
    t, lang, setLang, theme, themePick, setTheme, toggleTheme,
    // session
    user, setUser, signedIn, setSignedIn, signOut, startSession,
    // persisted state
    statuses, refs, data, docs, ready,
    setStatuses, setRefs, setData, setDocs, setPhaseData,
    // actions
    submitPhase, approvePhase, issueDoc, seedArrival, resetDemo, openDocumentFile, retryPendingDocs, openAttachment,
    runTask, busy,
    semLabelOf, phaseProgress, allDone, guaranteeReady, wizardCtx, userDocuments,
    requests, cancelRequest,
    // the portal beside the journey
    skipOnboarding, services: SERVICES, gates, svcLock, dependents, scholarship, requestBlock, stages, semesters, currentPlan, openTerms, transferProgress,
    svcReqs: svc.reqs || [], drafts, favs: svc.favs || [],
    saveDraft, deleteDraft, createRequest, advanceRequest, withdrawRequest, addRequestNote,
    toggleFav, setFavs, homeLayout: svc.home || null, setHomeLayout, markRead, inbox, unread, timeline, statement, fxRate,
    threads, topics: TOPICS, sendMessage, replyThread, seeThread, resolveThread,
    // transient UI
    toast, toastMsg, confetti, celebrate, openDoc, setOpenDoc,
  };

  return <RafeeqContext.Provider value={value}>{children}</RafeeqContext.Provider>;
}

// Any page: const { t, lang, data, setPhaseData } = useRafeeq();
export function useRafeeq() {
  return useContext(RafeeqContext);
}
