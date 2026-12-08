// The scholarship record after onboarding, as the website keeps it
// (src/rafeeq/RafeeqContext.jsx, "The portal beside the journey"): where the
// student has studied (stages), which semesters are registered and reported,
// the plan for the current stage, and a transfer that is still waiting.
//
// What an approved request does to the record is the web's own engine
// (lib/outcomes.js), shared as is; this file only derives what screens read.
import { termOf } from '@/content/semester';

type Lang = 'ar' | 'en';
export type Bi = { ar: string; en: string };
export type StageStatus = 'current' | 'incomplete' | 'complete' | 'pending';
export type StudyStage = { uni: Bi; degree: Bi | null; major: Bi | null; status: StageStatus; from: string; to: string };
export type Course = { name: string; code: string; credits: string; kind?: string; core?: string; grade?: string };
export type Registered = { key: string; term: string; from: string; to: string; si: number; courses: Course[] };
export type Semester = {
  key: string;
  term: string;
  from: string;
  to: string;
  si: number;
  first?: boolean;
  kind: 'report' | 'registered';
  status: 'done' | 'review' | 'registered';
  list: Course[];
  ref?: string;
  gpa?: string;
  cgpa?: string;
  scale?: string;
  hreg?: string;
  hdone?: string;
  editKey?: string;
};
// transferReady() in outcomes.js.
export type TransferProgress = {
  pending: boolean;
  finished?: boolean;
  scheduled?: boolean;
  needVisa?: boolean;
  visa?: boolean;
  ticket?: boolean;
  country?: Bi | null;
  done?: number;
  total?: number;
  ready?: boolean;
  from?: StudyStage;
  to?: StudyStage;
};
export type TransferStep = { k: string; ok: boolean; opt?: boolean; locked?: boolean; path: string; text: string; btn: string };
// One note of an outcome, in both languages.
export type Note = Bi;
export type Outcome = {
  user: Record<string, any> | null;
  rec: ((r: any) => any) | null;
  deps: ((list: any[]) => any[]) | null;
  issue: [string, Record<string, any>?][];
  voidDocs: 'all' | string[] | null;
  close: boolean;
  reject?: boolean;
  notes: Note[];
};

const outcomes = require('../../../src/rafeeq/lib/outcomes.js') as {
  outcomeOf: (req: { id: string; svc: string; ref: string; values: any }, state: any) => Outcome;
  transferReady: (x: { stages: StudyStage[]; registered: Registered[]; reported: Set<string>; transfer: any }) => TransferProgress;
};
const stagesLib = require('../../../src/rafeeq/lib/stages.js') as {
  stagesOf: (user: any, rec: any) => StudyStage[];
  STAGE_STATUS: Record<StageStatus, Bi>;
};
const steps = require('../../../src/rafeeq/lib/transferSteps.js') as {
  transferSteps: (x: TransferProgress, lang: Lang) => TransferStep[];
};

export const { outcomeOf } = outcomes;
export const { stagesOf, STAGE_STATUS } = stagesLib;
export const { transferSteps } = steps;

type ReqView = { id: string; svc: string; ref: string; status: string; values: any };

// Everything the web context derives from the record, in one pass.
export function deriveRecord(webUser: any, rec: any, p3: any, reqs: ReqView[], lang: Lang) {
  const r = rec || {};
  const stages = stagesOf(webUser, r);

  // Which stage a term belongs to: the university (and degree) it names.
  const stageIx = (st: any) => {
    if (!st || typeof st !== 'object' || !st.en) return 0;
    const at = stages.map((s, i) => [s, i] as const).filter(([s]) => s.uni.en === st.en);
    if (!at.length) return -1;
    const exact = st.deg && at.find(([s]) => s.degree && s.degree.en === st.deg);
    return (exact || at[at.length - 1])[1];
  };

  // The first semester (registered at start study), then every later one.
  const registered: Registered[] = [];
  const first = p3 && p3.semStart ? p3 : null;
  if (first) {
    registered.push({
      key: 'first',
      term: termOf(first, lang) || (lang === 'ar' ? 'الفصل الأول' : 'First semester'),
      from: r.firstTerm?.from || first.semStart,
      to: r.firstTerm?.to || first.semEnd || '',
      si: 0,
      courses: r.firstTerm
        ? r.firstTerm.courses
        : (first.courses || []).filter((c: any) => c && c.name).map((c: any) => ({ name: c.name, code: c.code || '', credits: String(c.credits || '') })),
    });
  }
  (r.terms || []).forEach((tm: any) => registered.push({ key: tm.key, term: tm.term, si: stageIx(tm.stage), courses: tm.courses || [], from: tm.from || '', to: tm.to || '' }));

  // Who has already reported on which term (approved, or waiting for review).
  const reportOf: Record<string, { row?: any; req?: ReqView; status: 'done' | 'review' }> = {};
  (r.reports || []).forEach((x: any) => {
    if (x.termKey) reportOf[x.termKey] = { row: x, status: 'done' };
  });
  reqs
    .filter((q) => q.svc === 'reports' && q.status === 'review' && q.values.type !== 'edit')
    .forEach((q) => {
      if (q.values.term && !reportOf[q.values.term]) reportOf[q.values.term] = { req: q, status: 'review' };
    });
  const openTerms = registered.filter((tm) => !reportOf[tm.key]);

  // Every semester on file, oldest first, for the study plan.
  const semesters: Semester[] = registered.map((tm) => {
    const g = reportOf[tm.key];
    const base = { key: tm.key, term: tm.term, from: tm.from || '', to: tm.to || '', si: tm.si, first: tm.key === 'first' };
    if (g && g.row)
      return { ...base, kind: 'report', ref: g.row.ref, gpa: g.row.gpa, cgpa: g.row.cgpa, scale: g.row.scale || '', hreg: g.row.hreg, hdone: g.row.hdone, list: g.row.courses || [], status: 'done' };
    if (g && g.req) {
      const v = g.req.values;
      return { ...base, kind: 'report', ref: g.req.ref, gpa: v.gpa, cgpa: v.cgpa, scale: v.scale || '', list: v.grades || tm.courses, status: 'review' };
    }
    return { ...base, kind: 'registered', list: tm.courses, status: 'registered', editKey: tm.key === 'first' ? 'first' : 'term:' + tm.key };
  });
  (r.reports || [])
    .filter((x: any) => !x.termKey)
    .forEach((x: any) =>
      semesters.push({ key: x.ref, kind: 'report', ref: x.ref, term: x.term, from: '', to: '', gpa: x.gpa, cgpa: x.cgpa, scale: x.scale || '', hreg: x.hreg, hdone: x.hdone, list: x.courses || [], si: stageIx(x.stage), status: 'done' }),
    );

  // A transfer waiting on the student: what is done and what is left.
  const reported = new Set<string>((r.reports || []).map((x: any) => x.termKey).filter(Boolean));
  const transfer: TransferProgress = r.transfer ? outcomes.transferReady({ stages, registered, reported, transfer: r.transfer }) : { pending: false };

  // The plan for the current stage: the latest approved study-plan request
  // for it, or (for the first stage) what was entered at start study.
  const ci = stages.findIndex((s) => s.status === 'current');
  const cur = stages[ci];
  let currentPlan: any = null;
  if (cur) {
    const deg = cur.degree ? cur.degree.en : '';
    const mine = (r.plan || []).filter((p: any) => p.stage && p.stage.en === cur.uni.en && (!p.stage.deg || p.stage.deg === deg));
    const last = mine[mine.length - 1];
    if (last) currentPlan = { system: last.system || '', from: last.from || '', to: last.to || '', hours: last.hours || '', years: last.years || '', ref: last.ref, source: 'request' };
    else if (ci === 0 && p3 && (p3.stage || p3.semStart)) {
      const st = p3.stage || {};
      const n = Number(st.count || st.semesters) || 0;
      const years = n ? String(st.system === 'annual' ? n : Math.ceil(n / 2)) : '';
      currentPlan = { system: st.system || '', from: st.from || p3.semStart || '', to: st.to || '', hours: String(st.hours || ''), years, source: 'start' };
    }
  }

  return { stages, registered, openTerms, semesters, transfer, currentPlan, current: cur || null };
}

// The web's profile fields that live on the award in the app.
const AWARD_KEYS: Record<string, 'uni' | 'major' | 'country' | 'degree'> = { university: 'uni', major: 'major', country: 'country', degree: 'degree' };
export function splitUserPatch(patch: Record<string, any>) {
  const award: Record<string, any> = {};
  const profile: Record<string, any> = {};
  for (const [k, v] of Object.entries(patch || {})) {
    if (AWARD_KEYS[k]) award[AWARD_KEYS[k]] = v && typeof v === 'object' ? { ar: v.ar, en: v.en } : v;
    else profile[k] = v;
  }
  return { award, profile };
}
