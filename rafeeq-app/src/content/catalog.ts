// The service forms, straight from the website. Every field, option, request
// type, attachment, approval path and validation rule comes from the web's
// src/rafeeq/data/catalog.js and lib/requestForm.js, so a service asks the
// same things in the app as on motabagani.com. This file only adapts the
// app's state to the shapes those functions read.
import type { AppUser, Req } from '@/theme/RafeeqProvider';

export type Bi = { ar: string; en: string };
export type Opt = Bi & { v: string; d?: Bi; gate?: string; afterEnd?: boolean };
export type FieldDef = {
  k: string;
  type: string;
  label: Bi;
  opt?: boolean;
  opts?: Opt[];
  when?: (v: any) => boolean;
  ltr?: boolean;
  ph?: Bi;
  help?: Bi;
  hint?: Bi;
  cols?: FieldDef[];
  min?: number;
  self?: boolean;
  svcs?: string[] | null;
  future?: boolean;
  past?: boolean;
  after?: string;
  a?: string;
  b?: string;
  rows?: (u: any, l: 'ar' | 'en') => [string, string][];
  inCountry?: (v: any, u: any) => string;
  text?: (c: any, l: 'ar' | 'en') => string;
};
export type FileDef = { k: string; label: Bi; opt: boolean; hint?: Bi; when?: (v: any) => boolean };
export type WebService = {
  id: string;
  code?: string;
  group: string;
  icon: string;
  gate: string;
  flow?: string;
  route?: string;
  view?: boolean;
  danger?: boolean;
  afterEnd?: boolean;
  endOnly?: boolean;
  name: Bi;
  desc: Bi;
  warn?: Bi;
  what?: Bi[];
  fields?: FieldDef[];
  files?: FileDef[];
  init?: (u: any) => Record<string, any>;
  prefill?: (c: any) => Record<string, any>;
  unchanged?: (v: any, c: any) => boolean;
  block?: (v: any, st: any) => { why: Bi; path: string } | null;
};
export type Gates = { accepted: boolean; decided: boolean; studying: boolean; ended: boolean; endReason?: string; closed?: boolean };

const cat = require('../../../src/rafeeq/data/catalog.js') as {
  SERVICES: WebService[];
  STAGE: Record<string, Bi>;
  HOLDER: Record<string, Bi>;
  TERMS: Bi[];
  THEN: Record<string, Bi>;
  svcById: (id: string) => WebService | undefined;
  flowOf: (svc: WebService, values: any) => string[];
  codeOf: (svc: WebService, values: any) => string;
  visibleFields: (svc: WebService, values: any) => FieldDef[];
  visibleFiles: (svc: WebService, values: any) => FileDef[];
  optionsOf: (f: FieldDef, values: any) => Opt[];
  svcWhyLocked: (svc: WebService, g: Gates) => Bi | null;
  optionLocked: (o: Opt, g: Gates, svc: WebService) => Bi | null;
  openDuplicate: (svc: WebService, values: any, reqs: any[]) => any;
  unisFor: (f: FieldDef, values: any, user: any) => { en: string; ar: string; c: string }[];
};
const form = require('../../../src/rafeeq/lib/requestForm.js') as {
  validateRequest: (svc: WebService, values: any, files: any, ctx: any) => Record<string, any>;
  displayValue: (f: FieldDef, values: any, lang: 'ar' | 'en', ctx: any) => string;
  errText: (code: any, lang: 'ar' | 'en') => string;
};
const bank = require('../../../src/rafeeq/data/bank.js') as {
  bankFields: (code: string) => { k: string; label: Bi; kind?: string; opts?: Opt[]; ph?: string | Bi; ltr?: boolean; numeric?: boolean }[];
  bankErrors: (code: string, values: Record<string, string>) => Record<string, 'req' | 'format'>;
  bankCountryOf: (code: string) => string;
  BANK_COUNTRIES: { code: string; ar: string; en: string }[];
};
const countries = require('../../../src/rafeeq/data/countries.js') as { COUNTRIES: string[]; COUNTRY_AR: Record<string, string>; cLabel: (c: string, l: string) => string };
const domain = require('../../../src/rafeeq/data/domain.js') as {
  UNIS: { en: string; ar: string }[];
  MAJORS: { en: string; ar: string; field: string }[];
  COUNTRY: Record<string, { en: string; ar: string }>;
};
const majors = require('../../../src/rafeeq/data/majors.js') as { MAJOR_FIELDS: { k: string; ar: string; en: string }[] };
const airports = require('../../../src/rafeeq/data/airports.js') as {
  AIRPORTS: { i: string; n: string; c: string; k: string }[];
  CITY_AR: Record<string, string>;
  cityLabel: (a: any, l: string) => string;
};
const hijri = require('../../../src/rafeeq/lib/hijri.js') as { hijriLabel: (iso: string, l: string) => string; spanLabel: (a: string, b: string, l: string) => string };
const grades = require('../../../src/rafeeq/data/grades.js') as { gradeOptions: (type: string, max: string, l: string) => { v: string; label: string }[] };
const mail = require('../../../src/rafeeq/lib/mail.js') as {
  SAUDIA_MAIL: string;
  otbOf: (ref: string) => string;
  ticketMailBody: (user: any, req: any, typeEn: string, companions: any[]) => string;
};
const num = require('../../../src/rafeeq/lib/num.js') as { digitsOnly: (s: string, max: number) => string; count: (n: number, noun: string, l: string, o?: any) => string; num: (s: string, l: string) => string };

export const { STAGE, HOLDER, TERMS, THEN, svcById, flowOf, codeOf, visibleFields, visibleFiles, optionsOf, svcWhyLocked, optionLocked, openDuplicate, unisFor } = cat;
export const { validateRequest, displayValue, errText } = form;
export const { bankFields, bankErrors } = bank;
// The bank list's country for the study country (as the web's arrival step).
export const studyBankCountry = (countryEn?: string) =>
  bank.bankCountryOf((Object.entries(domain.COUNTRY).find(([, c]) => c.en === countryEn) || ['US'])[0]);
export const bankCountryOpts = (l: 'ar' | 'en'): PickOpt[] =>
  bank.BANK_COUNTRIES.map((c) => ({ v: c.code, label: c[l], sub: l === 'ar' ? c.en : c.ar, hay: (c.en + ' ' + c.ar + ' ' + c.code).toLowerCase() }));
// The study country when the country list has it, as the web's visa step.
export const studyCountryValue = (countryEn?: string) => (countryEn && countries.COUNTRIES.includes(countryEn) ? countryEn : '');
export const { hijriLabel, spanLabel } = hijri;
export const { digitsOnly, count } = num;
export const numText = num.num;
export const { gradeOptions } = grades;
export const { SAUDIA_MAIL, otbOf, ticketMailBody } = mail;

// The searchable lists behind country, university, major and airport fields.
// Values are what the website stores (English names, IATA codes).
export type PickOpt = { v: string; label: string; sub?: string; hay: string };
export const countryOpts = (l: 'ar' | 'en'): PickOpt[] =>
  countries.COUNTRIES.map((c) => ({ v: c, label: countries.cLabel(c, l), sub: l === 'ar' ? c : countries.COUNTRY_AR[c] || '', hay: (c + ' ' + (countries.COUNTRY_AR[c] || '')).toLowerCase() }));
export const uniOpts = (l: 'ar' | 'en'): PickOpt[] =>
  domain.UNIS.map((u) => ({ v: u.en, label: l === 'ar' ? u.ar : u.en, sub: l === 'ar' ? u.en : u.ar, hay: (u.en + ' ' + u.ar).toLowerCase() }));
export const majorFieldOpts = (l: 'ar' | 'en'): PickOpt[] => majors.MAJOR_FIELDS.map((f) => ({ v: f.k, label: f[l], hay: (f.en + ' ' + f.ar).toLowerCase() }));
export const majorOpts = (l: 'ar' | 'en', field: string): PickOpt[] =>
  domain.MAJORS.filter((m) => m.field === field).map((m) => ({ v: m.en, label: l === 'ar' ? m.ar : m.en, sub: l === 'ar' ? m.en : m.ar, hay: (m.en + ' ' + m.ar).toLowerCase() }));
export const majorField = (en: string) => domain.MAJORS.find((m) => m.en === en)?.field || '';
export const airportOpts = (l: 'ar' | 'en'): PickOpt[] =>
  airports.AIRPORTS.map((a) => ({
    v: a.i,
    label: `${airports.cityLabel(a, l)} (${a.i})`,
    sub: a.n,
    hay: (a.i + ' ' + a.c + ' ' + a.n + ' ' + a.k + ' ' + (airports.CITY_AR[a.c] || '')).toLowerCase(),
  }));

// The app's applicant, in the shape the catalogue's init() and info rows read.
export function webUser(user: AppUser) {
  const a = user.award;
  return {
    name: { ar: user.nameAr, en: user.nameEn },
    university: a.uni,
    degree: a.degree,
    major: a.major,
    country: a.country,
    program: a.program,
    startTerm: a.term,
    email: '',
    phone: '',
    maritalStatus: 'single',
    emergency: {},
    // What approved requests changed (contact details, bank, visa...).
    ...(user.profile || {}),
  };
}

// The app's requests, in the website's request shape (svc, status, ref, values).
export function webReqs(requests: Req[]) {
  return requests.map((r) => {
    const svc = svcById(r.serviceId);
    const len = svc ? flowOf(svc, r.values || {}).length : 1;
    return {
      id: r.id,
      svc: r.serviceId,
      ref: r.ticket,
      values: r.values || {},
      status: r.withdrawn ? 'cancelled' : r.rejected ? 'rejected' : r.stage >= len ? 'approved' : 'review',
    };
  });
}

// The scholarship's progress, as the web's service gates read it: accepted
// after phase 1, decided after the decision, studying once every phase is done.
export const gatesFor = (progress: number, phaseCount: number): Gates => ({
  accepted: progress >= 1,
  decided: progress >= 2,
  studying: progress >= phaseCount,
  ended: false,
});

// Terms waiting for a report: the first semester registered at start study,
// until a report on it is filed.
export function openTermsFor(p3: any, reqs: ReturnType<typeof webReqs>, termLabel: string) {
  const courses = ((p3 && p3.courses) || []).filter((c: any) => c && c.name);
  if (!courses.length) return [];
  const reported = reqs.some((r) => r.svc === 'reports' && r.status !== 'cancelled' && r.values.type !== 'edit' && r.values.term === 'first');
  if (reported) return [];
  return [{ key: 'first', term: termLabel, courses: courses.map((c: any) => ({ name: c.name, code: c.code || '', credits: String(c.credits || '') })) }];
}
