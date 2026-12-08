// The arrival phase's academic stage and first registered period, from the
// web's data/semester.js and data/academic.js (Safeer's course registration).
type Lang = 'ar' | 'en';
type Bi = { ar: string; en: string };

const sem = require('../../../src/rafeeq/data/semester.js') as {
  periodOptions: (system: string, count: string) => (Bi & { k: string })[];
  periodUnit: (system: string) => 'year' | 'semester';
  periodLabel: (d: any, l: Lang) => string;
  academicYearOf: (startIso: string, l: Lang) => string;
  semConfirmValidate: (d: any) => string[];
};
const academic = require('../../../src/rafeeq/data/academic.js') as {
  STAGE_LABELS: { system: Record<string, Bi>; program: Record<string, Bi> };
};

export const { periodOptions, periodUnit, periodLabel, academicYearOf, semConfirmValidate } = sem;
export const STAGE_LABELS = academic.STAGE_LABELS;

// The web's arv.jsx checks: the stage data, then the confirmed period, then courses.
export const stageComplete = (st: any) =>
  !!(st && st.system && Number(st.count) > 0 && st.program && Number(st.hours) > 0 && st.from && st.to && st.to > st.from);
export const stageValidate = (d: any) => {
  const st = d.stage || {};
  const e: string[] = [];
  if (!st.system) e.push('stSystem');
  if (!(Number(st.count) > 0)) e.push('stCount');
  if (!st.program) e.push('stProgram');
  if (!(Number(st.hours) > 0)) e.push('stHours');
  if (!st.from) e.push('stFrom');
  if (!st.to || (st.from && st.to <= st.from)) e.push('stTo');
  return e;
};

// The registered period's name ("1st semester, 2026-2027"). Files from before
// the stage data was asked for kept a season and a year; those still read.
const SEASON: Record<string, Bi> = { fall: { ar: 'خريف', en: 'Fall' }, spring: { ar: 'ربيع', en: 'Spring' }, summer: { ar: 'صيف', en: 'Summer' } };
export function termOf(p3: any, lang: Lang): string {
  if (!p3) return '';
  const now = periodLabel(p3, lang);
  if (now) return now;
  return [p3.term && SEASON[p3.term] ? SEASON[p3.term][lang] : '', p3.year || ''].filter(Boolean).join(' ');
}
