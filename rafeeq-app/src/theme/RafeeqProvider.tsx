// App-wide state: theme + language, the applicant's file, journey progress, and
// the requests they've filed. Everything persists across launches. Screens read
// it with useRafeeq(). Rendering waits until persisted state has hydrated so the
// first frame is the right screen (no onboarding flash for a returning user).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useColorScheme } from 'react-native';

import { assignAward, COUNTRY, type Award } from '@/content/award';
import { countryCodeOf } from '@/content/campus';
import { deleteAllDocuments, makeDocRef, produceDocument, todayIso, type DocKind, type IssuedDoc } from '@/content/documents';
import { PHASE_AUTO, PHASES } from '@/content/journey';
import { codeOf, flowOf, svcById, webReqs, webUser } from '@/content/catalog';
import { deriveRecord, outcomeOf, splitUserPatch, type Note } from '@/content/record';
import { STR } from '@/content/strings';
import { termOf } from '@/content/semester';
import { PALETTES, type Palette, type ThemeName } from '@/theme/tokens';

export type Lang = 'ar' | 'en';
export type Stage = 'onboarding' | 'login' | 'app';
export type PhaseStatus = 'draft' | 'submitted' | 'approved';

export type AppUser = {
  nameAr: string;
  nameEn: string;
  firstAr: string;
  firstEn: string;
  award: Award;
  // What approved requests changed on the web's profile that the award doesn't
  // hold: contact details, bank, visa, and so on (lib/outcomes.js `user`).
  profile?: Record<string, any>;
};

// A filed service request. `values` and `files` are what the student entered
// (the web's request shape); `ticket` is its reference, e.g. CS-2612-48213.
export type Req = {
  id: string;
  serviceId: string;
  ticket: string;
  stage: number;
  // 2 once a request from before the website's stage counting was moved over.
  v?: number;
  createdAt: number;
  values?: Record<string, any>;
  files?: Record<string, any>;
  withdrawn?: boolean;
  // Set when the request finishes: what its approval changed, in plain words
  // (the web's outcome notes), and whether the reviewer turned it down.
  outcome?: Note[];
  rejected?: boolean;
};

// Everything derived from the scholarship record (content/record.ts).
export type RecordView = ReturnType<typeof deriveRecord>;

type Ctx = {
  scheme: ThemeName;
  lang: Lang;
  colors: Palette;
  isRTL: boolean;
  t: (key: string, vars?: Record<string, string>) => string;
  bi: (v: { ar: string; en: string } | null | undefined) => string;
  toggleTheme: () => void;
  // Automatic follows the phone; Dark and Black are the two dark looks, and
  // Automatic uses whichever was picked last when the phone is dark.
  themeMode: ThemeMode;
  setThemeMode: (m: ThemeMode) => void;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  user: AppUser | null;
  progress: number;
  requests: Req[];
  stage: Stage;
  phaseData: Record<string, any>;
  phaseStatus: Record<string, PhaseStatus>;
  // Each phase gets a reference once it is submitted, as on the website, so it
  // can be listed and tracked in Requests.
  phaseRefs: Record<string, string>;
  enterConcept: () => void;
  signIn: (opts?: { nameAr?: string; nameEn?: string; uniEn?: string }) => void;
  completeCurrentPhase: () => void;
  setPhaseField: (phaseId: string, patch: any) => void;
  submitPhase: (phaseId: string) => void;
  approvePhase: (phaseId: string) => void;
  skipOnboarding: () => void;
  submitRequest: (serviceId: string, payload?: { values: Record<string, any>; files: Record<string, any> }) => Req;
  docs: IssuedDoc[];
  issuing: number; // documents being signed and rendered right now
  // The full-screen wait (the mark drawing itself), as the web's runTask: the
  // label shows while `fn` runs, held for at least `holdMs`.
  busy: string | null;
  runTask: <T>(label: string, fn: () => T | Promise<T>, holdMs?: number) => Promise<T>;
  retryPending: () => void; // signs every pending document again
  advanceRequest: (id: string) => void;
  // The scholarship record after onboarding (the web's svc.rec) and what it
  // means: stages, semesters, the current plan, a transfer that waits.
  rec: Record<string, any>;
  record: RecordView;
  reset: () => void;
};

export type ThemeMode = 'auto' | 'light' | 'dark' | 'black';
const RafeeqContext = createContext<Ctx | null>(null);
const STORE_KEY = 'rafeeq.state.v3';
const DEMO_START = 0; // start at the very beginning: phase 1 (accept & file) is live
const phaseIndex = (id: string) => PHASES.findIndex((p) => p.id === id);

const uid = () => Math.random().toString(36).slice(2, 10);
// The web's reference format: <service code>-<YYMM>-<5 digits>.
const genTicket = (code: string) => {
  const n = new Date();
  return `${code}-${String(n.getFullYear()).slice(2)}${String(n.getMonth() + 1).padStart(2, '0')}-${Math.floor(10000 + Math.random() * 90000)}`;
};
const firstWord = (s: string) => (s.trim().split(/\s+/)[0] || s).trim();

type Issue = [DocKind, { term?: string; title?: { ar: string; en: string } }?];

// Which documents each approval issues, mirroring the website: the documents
// stage issues the chosen letters and the admission guarantee, the decision
// issues the award, arrival issues the tuition guarantee if one was asked for.
function issuesForPhase(phaseId: string, data: Record<string, any>): Issue[] {
  if (phaseId === 'ltr') {
    const L = data.ltr?.letters || { embassy: true, police: true };
    return [...(L.embassy ? [['embassyLetter'] as Issue] : []), ...(L.police ? [['policeLetter'] as Issue] : []), ['fgAdmission']];
  }
  if (phaseId === 'dec') return [['award']];
  if (phaseId === 'p3' && data.p3?.fgRequested) return [['fgAcademic', { term: termOf(data.p3, 'en') || termLabel(data.p3?.term) }]];
  return [];
}
function termLabel(term?: string) {
  const name = ({ fall: 'Fall', spring: 'Spring', summer: 'Summer' } as Record<string, string>)[term || ''];
  if (!name) return undefined;
  const now = new Date();
  const m = now.getMonth(); // the next such term from today
  const y = now.getFullYear() + ((term === 'fall' && m > 8) || (term === 'spring' && m > 1) || (term === 'summer' && m > 5) ? 1 : 0);
  return `${name} ${y}`;
}

export function RafeeqProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const systemScheme: 'light' | 'dark' = system === 'light' ? 'light' : 'dark';
  // The theme follows the phone's appearance until the student picks one. The
  // home toggle picking the one the phone already uses goes back to following it.
  const [themePick, setThemePick] = useState<'light' | 'dark' | null>(null);
  const [darkStyle, setDarkStyle] = useState<'green' | 'black'>('green');
  const tone = themePick ?? systemScheme;
  const scheme: ThemeName = tone === 'light' ? 'light' : darkStyle === 'black' ? 'black' : 'dark';
  const themeMode: ThemeMode = themePick === null ? 'auto' : themePick === 'light' ? 'light' : darkStyle === 'black' ? 'black' : 'dark';
  const [lang, setLangState] = useState<Lang>('en');
  const [user, setUser] = useState<AppUser | null>(null);
  const [progress, setProgress] = useState<number>(DEMO_START);
  const [requests, setRequests] = useState<Req[]>([]);
  const [stage, setStage] = useState<Stage>('onboarding');
  const [phaseData, setPhaseData] = useState<Record<string, any>>({});
  const [phaseStatus, setPhaseStatus] = useState<Record<string, PhaseStatus>>({});
  const [phaseRefs, setPhaseRefs] = useState<Record<string, string>>({});
  const [docs, setDocs] = useState<IssuedDoc[]>([]);
  const [rec, setRec] = useState<Record<string, any>>({});
  const [issuing, setIssuing] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const runTask = useCallback(async <T,>(label: string, fn: () => T | Promise<T>, holdMs = 0): Promise<T> => {
    setBusy(label);
    // Let the overlay paint before work that holds the JavaScript thread.
    await new Promise((r) => setTimeout(r, 50));
    const started = Date.now();
    try {
      return await fn();
    } finally {
      const left = holdMs - (Date.now() - started);
      if (left > 0) await new Promise((r) => setTimeout(r, left));
      setBusy(null);
    }
  }, []);
  const inFlight = useRef(new Set<string>());
  const [hydrated, setHydrated] = useState(false);

  // Hydrate once.
  useEffect(() => {
    AsyncStorage.getItem(STORE_KEY)
      .then((raw) => {
        if (raw) {
          const p = JSON.parse(raw);
          // Only an explicit pick is kept. The old saved "scheme" was written
          // on every launch, so it can't tell a choice from the default.
          if (p.themePick === 'light' || p.themePick === 'dark') setThemePick(p.themePick);
          if (p.darkStyle === 'black') setDarkStyle('black');
          if (p.lang) setLangState(p.lang);
          if (p.user) setUser(p.user);
          if (typeof p.progress === 'number') setProgress(p.progress);
          // Requests count stages the website's way: the index of the step it
          // sits at, and the flow's length once it is finished. Requests from
          // before that stopped on the last step when done, so move them on.
          if (Array.isArray(p.requests))
            setRequests(
              p.requests.map((r: Req) => {
                if (r.values || r.v === 2) return r;
                const svc = svcById(r.serviceId);
                const len = svc ? flowOf(svc, {}).length : 1;
                return { ...r, v: 2, stage: r.stage >= len - 1 ? len : r.stage };
              }),
            );
          if (p.stage) setStage(p.stage);
          if (p.phaseData) setPhaseData(p.phaseData);
          if (p.phaseStatus) setPhaseStatus(p.phaseStatus);
          if (p.phaseRefs) setPhaseRefs(p.phaseRefs);
          if (p.rec && typeof p.rec === 'object') setRec(p.rec);
          // Documents from before verification was required: one that was
          // never signed goes back to pending.
          if (Array.isArray(p.docs))
            setDocs(p.docs.map(({ verifiable, ...d }: IssuedDoc & { verifiable?: boolean }) => (verifiable === false ? { ...d, pending: true, file: '' } : d)));
        }
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  // Persist on any change (after hydration).
  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORE_KEY, JSON.stringify({ themePick, darkStyle, lang, user, progress, requests, stage, phaseData, phaseStatus, phaseRefs, docs, rec })).catch(() => {});
  }, [hydrated, themePick, darkStyle, lang, user, progress, requests, stage, phaseData, phaseStatus, phaseRefs, docs, rec]);

  // A phase that has been submitted or approved (by hand, by skipping
  // onboarding, or before references existed) gets its reference here.
  useEffect(() => {
    if (!hydrated) return;
    // Travel is known by its ticket's reference, the one the phase shows.
    const own = (id: string) => (id === 'pt' ? phaseData.pt?.reqNo || phaseData.pt?.ticketReqRef : '') || '';
    const missing = PHASES.filter((p) => (phaseStatus[p.id] === 'submitted' || phaseStatus[p.id] === 'approved') && (!phaseRefs[p.id] || (own(p.id) && phaseRefs[p.id] !== own(p.id))));
    if (missing.length) setPhaseRefs((r) => ({ ...r, ...Object.fromEntries(missing.map((p) => [p.id, own(p.id) || r[p.id] || genTicket(p.code)])) }));
  }, [hydrated, phaseStatus, phaseRefs, phaseData.pt]);

  // Nothing is issued that can't be verified. Each document is filed as pending
  // first; it becomes a real PDF only once motabagani.com has signed it. If the
  // service can't be reached it stays pending, and the student tries again from
  // Files. A kind issued without its own reference is issued once (as on the
  // website).
  const sign = useCallback(
    (doc: IssuedDoc) => {
      if (!user || inFlight.current.has(doc.ref)) return;
      const pdfUser = { name: { en: user.nameEn }, degree: user.award.degree, university: user.award.uni };
      inFlight.current.add(doc.ref);
      setIssuing((n) => n + 1);
      produceDocument(doc, pdfUser)
        .then((done) => {
          if (done) setDocs((ds) => ds.map((d) => (d.ref === done.ref ? done : d)));
        })
        .catch(() => {})
        .finally(() => {
          inFlight.current.delete(doc.ref);
          setIssuing((n) => n - 1);
        });
    },
    [user],
  );

  const issue = useCallback(
    (list: Issue[]) => {
      if (!user) return;
      const once = (k: DocKind) => k !== 'letter' && k !== 'fgAcademic';
      const fresh: IssuedDoc[] = [];
      for (const [kind, extra] of list) {
        if (once(kind) && (docs.some((d) => d.kind === kind) || fresh.some((d) => d.kind === kind))) continue;
        fresh.push({ kind, ref: makeDocRef(kind), date: todayIso(), ...(extra || {}), pending: true, file: '' });
      }
      if (!fresh.length) return;
      setDocs((ds) => [...ds, ...fresh.filter((f) => !once(f.kind) || !ds.some((d) => d.kind === f.kind))]);
      fresh.forEach(sign);
    },
    [user, docs, sign],
  );

  // Signs every pending document again. The date is today's: the service only
  // signs documents dated now, and the document is issued when it's signed.
  const retryPending = useCallback(() => {
    for (const d of docs) if (d.pending) sign({ ...d, date: todayIso() });
  }, [docs, sign]);

  const t = useCallback(
    (key: string, vars?: Record<string, string>) => {
      const entry = (STR as Record<string, { ar: string; en: string }>)[key];
      let s = entry ? entry[lang] : key;
      if (vars) for (const k of Object.keys(vars)) s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), vars[k]);
      return s;
    },
    [lang],
  );

  const bi = useCallback((v: { ar: string; en: string } | null | undefined) => (v ? v[lang] : ''), [lang]);

  const record = useMemo(
    () => deriveRecord(user ? webUser(user) : null, rec, phaseData.p3, webReqs(requests), lang),
    [user, rec, phaseData.p3, requests, lang],
  );

  // What finishing a request does to the file: the web's outcome engine
  // (lib/outcomes.js) decides; this applies it to the app's state.
  const finishRequest = (r: Req): Pick<Req, 'outcome' | 'rejected'> => {
    if (!user) return {};
    const out = outcomeOf(
      { id: r.id, svc: r.serviceId, ref: r.ticket, values: r.values || {} },
      {
        deps: phaseData.p1?.dependents || [],
        reqs: webReqs(requests),
        docs,
        today: todayIso(),
        user: webUser(user),
        rec,
        plan: record.currentPlan,
        registered: record.registered,
      },
    );
    if (out.reject) return { outcome: out.notes, rejected: true };
    if (out.rec) setRec((x) => out.rec!(x || {}));
    if (out.user) {
      const { award, profile } = splitUserPatch(out.user);
      setUser((u) => {
        if (!u) return u;
        const next = { ...u.award, ...award };
        // The flag follows the place of study.
        if (award.uni || award.country) {
          const byCountry = Object.entries(COUNTRY).find(([, c]) => c.en === next.country?.en)?.[0];
          next.code = (award.uni && countryCodeOf(next.uni.en)) || byCountry || countryCodeOf(next.uni.en) || u.award.code;
        }
        return { ...u, award: next, profile: { ...(u.profile || {}), ...profile } };
      });
    }
    if (out.deps) {
      const list = out.deps;
      setPhaseData((d) => ({ ...d, p1: { ...(d.p1 || {}), dependents: list(d.p1?.dependents || []) } }));
    }
    // Only the term and title carry over: a document keeps its own reference,
    // the one its signature is checked against.
    if (out.issue.length)
      issue(out.issue.map(([kind, extra]) => [kind as DocKind, { ...(extra?.term ? { term: extra.term } : {}), ...(extra?.title ? { title: extra.title } : {}) }] as Issue));
    return { outcome: out.notes, rejected: false };
  };

  const value = useMemo<Ctx>(
    () => ({
      scheme,
      lang,
      colors: PALETTES[scheme],
      isRTL: lang === 'ar',
      t,
      bi,
      toggleTheme: () => {
        const next = tone === 'light' ? 'dark' : 'light';
        setThemePick(next === systemScheme ? null : next);
      },
      themeMode,
      setThemeMode: (m) => {
        if (m === 'auto') return setThemePick(null);
        if (m === 'light') return setThemePick('light');
        setDarkStyle(m === 'black' ? 'black' : 'green');
        setThemePick('dark');
      },
      setLang: setLangState,
      toggleLang: () => setLangState((l) => (l === 'en' ? 'ar' : 'en')),
      user,
      progress,
      requests,
      stage,
      phaseData,
      phaseStatus,
      phaseRefs,
      enterConcept: () => setStage('login'),
      signIn: (opts) => {
        const nameEn = (opts?.nameEn || '').trim() || 'Faisal Alharbi';
        const nameAr = (opts?.nameAr || '').trim() || 'فيصل الحربي';
        setUser({
          nameAr,
          nameEn,
          firstAr: firstWord(nameAr),
          firstEn: firstWord(nameEn),
          award: assignAward(opts?.uniEn),
        });
        setProgress(DEMO_START);
        setRequests([]);
        setPhaseData({});
        setPhaseStatus({});
        setPhaseRefs({});
        setDocs([]);
        setRec({});
        deleteAllDocuments();
        setStage('app');
      },
      completeCurrentPhase: () => setProgress((p) => Math.min(p + 1, PHASES.length)),
      setPhaseField: (phaseId, patch) => setPhaseData((d) => ({ ...d, [phaseId]: { ...(d[phaseId] || {}), ...patch } })),
      submitPhase: (phaseId) => {
        if (PHASE_AUTO[phaseId]) {
          // Auto phases clear on submit: marked approved, the journey advances.
          setPhaseStatus((s) => ({ ...s, [phaseId]: 'approved' }));
          setProgress((p) => Math.max(p, phaseIndex(phaseId) + 1));
          issue(issuesForPhase(phaseId, phaseData));
        } else {
          // Non-auto phases go to "under review" until a (simulated) approval.
          setPhaseStatus((s) => ({ ...s, [phaseId]: 'submitted' }));
        }
      },
      approvePhase: (phaseId) => {
        setPhaseStatus((s) => ({ ...s, [phaseId]: 'approved' }));
        setProgress((p) => Math.max(p, phaseIndex(phaseId) + 1));
        issue(issuesForPhase(phaseId, phaseData));
      },
      // The website's "Skip onboarding": every phase approved, a first semester
      // on file and the documents onboarding issues. Anything the student
      // already entered wins over the sample data.
      skipOnboarding: () => {
        const now = new Date();
        const y = now.getMonth() < 7 ? now.getFullYear() - 1 : now.getFullYear();
        const filled = (o: Record<string, any> = {}) =>
          Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== null && v !== undefined && !(Array.isArray(v) && !v.length)));
        setPhaseData((d) => ({
          ...d,
          ltr: { ...(d.ltr || {}), letters: { embassy: true, police: true } },
          p3: {
            addr: '12 University Ave',
            phone: '2125550147',
            bankCountry: 'US',
            bankInfo: { bank: 'Chase', holder: (user?.nameEn || '').toUpperCase(), aba: '021000021', acct: '4417120938', acctType: 'checking', bic: 'CHASUS33' },
            // The same sample stage and first semester as the web's skip.
            stage: { system: 'semester', count: '8', program: 'courses', hours: '128', from: `${y}-08-25`, to: `${y + 4}-05-15` },
            semTerm: '1',
            semGrad: 'no',
            semStart: `${y}-08-25`,
            semEnd: `${y}-12-15`,
            semConfirmed: true,
            courses: [
              { id: 1, name: 'Calculus I', code: 'MATH 101', credits: '4', kind: 'study', core: 'core', done: true },
              { id: 2, name: 'Introduction to Programming', code: 'CS 101', credits: '4', kind: 'study', core: 'core', done: true },
              { id: 3, name: 'Writing Seminar', code: 'WRIT 100', credits: '3', kind: 'study', core: 'core', done: true },
            ],
            ...filled(d.p3),
          },
        }));
        setPhaseStatus(Object.fromEntries(PHASES.map((p) => [p.id, 'approved'])) as Record<string, PhaseStatus>);
        setProgress(PHASES.length);
        issue([['award'], ['embassyLetter'], ['policeLetter'], ['fgAdmission']]);
      },
      submitRequest: (serviceId, payload) => {
        const svc = svcById(serviceId);
        const values = payload?.values || {};
        const req: Req = { id: uid(), serviceId, ticket: genTicket(svc ? codeOf(svc, values) : 'RQ'), stage: 1, createdAt: Date.now(), values, files: payload?.files || {} };
        setRequests((r) => [req, ...r]);
        return req;
      },
      advanceRequest: (id: string) => {
        const r = requests.find((x) => x.id === id);
        if (!r) return;
        const svc = svcById(r.serviceId);
        const len = svc ? flowOf(svc, r.values || {}).length : 1;
        const next = Math.min(r.stage + 1, len);
        // On the last stage the request's outcome is applied (see finishRequest).
        const result = next === len && r.stage !== next ? finishRequest(r) : {};
        setRequests((rs) => rs.map((x) => (x.id === id ? { ...x, stage: next, ...result } : x)));
      },
      rec,
      record,
      docs,
      issuing,
      busy,
      runTask,
      retryPending,
      reset: () => {
        setUser(null);
        setProgress(DEMO_START);
        setRequests([]);
        setPhaseData({});
        setPhaseStatus({});
        setPhaseRefs({});
        setDocs([]);
        setRec({});
        deleteAllDocuments();
        setStage('onboarding');
      },
    }),
    [scheme, systemScheme, tone, themeMode, lang, t, bi, user, progress, requests, stage, phaseData, phaseStatus, phaseRefs, docs, issuing, busy, runTask, issue, retryPending, rec, record],
  );

  if (!hydrated) return null; // brief; avoids a wrong first frame

  return <RafeeqContext.Provider value={value}>{children}</RafeeqContext.Provider>;
}

export function useRafeeq() {
  const ctx = useContext(RafeeqContext);
  if (!ctx) throw new Error('useRafeeq must be used within RafeeqProvider');
  return ctx;
}
