// The native phase wizard, ported from the web app's phase step files
// (src/rafeeq/phases/*). Each phase is a list of steps; each step declares its
// title/sub (keyed into the shared string dictionary), a validate() that returns
// the ids of unmet requirements, and a render() that draws the step with the
// direction-aware form kit. The wizard screen (app/phase/[id].tsx) drives them.
//
// Countries, airports, the bank country and long visa-type lists use the same
// searchable lists as the web (the services' PickButton). Document uploads are
// simulated (no real file picker). Travel shares the web's ticket references,
// route review and Saudia email (lib/refs, lib/route, lib/mail).
import { Icon } from '@/components/Icon';
import { AwardFlag } from '@/components/marks';
import { Linking, Pressable, Share, View } from 'react-native';

import { PickButton } from '@/components/serviceFields';
import { Btn, Row, Txt } from '@/components/ui';
import { Agree, Choice, DateField, DocSlot, Field, Pick, RecordRows, ReqBox, TextField } from '@/components/wizardKit';
import type { Award } from '@/content/award';
import { typeOptions } from '@/content/visaTypes';
import { academicYearOf, periodLabel, periodOptions, periodUnit, semConfirmValidate, stageComplete, stageValidate, STAGE_LABELS } from '@/content/semester';
import { airportOpts, bankCountryOpts, bankErrors, bankFields, countryOpts, digitsOnly, hijriLabel, SAUDIA_MAIL, studyBankCountry, studyCountryValue, webUser } from '@/content/catalog';
import { R, SP } from '@/theme/tokens';
import type { AppUser } from '@/theme/RafeeqProvider';

export type Lang = 'ar' | 'en';
export type Dep = { id: number; name: string; relation: string; dob: string };

export type StepCtx = {
  user: AppUser;
  award: Award;
  dependents: Dep[];
  userName: string;
  ro?: boolean; // read-only reopen of a finished phase
  // The full-screen wait, for steps that simulate slow work (the ticket).
  runTask?: <T>(label: string, fn: () => T | Promise<T>, holdMs?: number) => Promise<T>;
};

export type StepProps = {
  t: (k: string, vars?: Record<string, string>) => string;
  tx: (ar: string, en: string) => string;
  lang: Lang;
  colors: any;
  data: any;
  setData: (patch: any) => void;
  errors: string[];
  ctx: StepCtx;
};

export type Step = {
  key: string;
  titleKey: string;
  subKey: string;
  validate: (data: any, ctx: StepCtx) => string[];
  errToast?: string;
  render: (p: StepProps) => React.ReactNode;
};

const uid = () => Math.floor(Date.now() + Math.random() * 1000);
const genRef = (p: string) => p + '-' + Math.floor(100000 + Math.random() * 899999);

// A small "why this matters" callout.
function Why({ colors, head, body }: { colors: any; head: string; body: string }) {
  return (
    <View style={{ backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: SP.md, gap: 6 }}>
      <Row gap={9}>
        <Icon name="seal" size={16} color={colors.accent} />
        <Txt size="sub" weight="600" color={colors.accent}>{head}</Txt>
      </Row>
      <Txt size="cap" muted>{body}</Txt>
    </View>
  );
}

// ─────────────────────────────────────────────────────────── p1 · Accept & file
const P1_STEPS: Step[] = [
  {
    key: 'p1s1',
    titleKey: 'p1.s1.title',
    subKey: 'p1.s1.sub',
    validate: (d) => (d.confirmed ? [] : ['confirm']),
    errToast: 'err.confirmfirst',
    render: ({ t, lang, data, setData, ctx }) => {
      const a = ctx.award;
      const major = [a.degree[lang], a.major[lang]].filter(Boolean).join(lang === 'ar' ? '، ' : ', ');
      return (
        <View style={{ gap: SP.md }}>
          <RecordRows
            rows={[
              { k: t('p1.s1.field.name'), v: ctx.userName },
              { k: t('p1.s1.field.program'), v: a.program[lang] },
              { k: t('p1.s1.field.uni'), v: a.uni[lang] },
              { k: t('p1.s1.field.degree'), v: major },
              { k: t('p1.s1.field.term'), v: a.term[lang] },
            ]}
          />
          <Agree disabled={ctx.ro} checked={!!data.confirmed} onToggle={() => setData({ confirmed: !data.confirmed })} label={t('p1.s1.confirm')} />
        </View>
      );
    },
  },
  {
    key: 'p1s2',
    titleKey: 'p1.s2.title',
    subKey: 'p1.s2.sub',
    validate: (d) => (d.qualDoc ? [] : ['qd']),
    errToast: 'err.docrequired',
    render: ({ t, lang, colors, data, setData, errors, ctx }) => {
      const a = ctx.award;
      return (
        <View style={{ gap: SP.md }}>
          <RecordRows
            rows={[
              { k: t('p1.s2.qual'), v: a.degree[lang] + ' — ' + a.major[lang] },
              { k: t('p1.s2.src'), v: t('p1.s2.src.moe') },
            ]}
          />
          <Field label={t('p1.s2.doc')} required error={errors.includes('qd')} hint={t('err.docrequired')}>
            <DocSlot disabled={ctx.ro} label={t('p1.s2.doc.ph')} value={data.qualDoc || null} onPick={(v) => setData({ qualDoc: v })} required error={errors.includes('qd')} />
          </Field>
          <Txt size="cap" faint>{t('p1.s2.moe')}</Txt>
        </View>
      );
    },
  },
  {
    key: 'p1s3',
    titleKey: 'p1.s3.title',
    subKey: 'p1.s3.sub',
    validate: (d) => (d.terms ? [] : ['terms']),
    errToast: 'err.agreefirst',
    render: ({ t, colors, data, setData, ctx }) => (
      <View style={{ gap: SP.md }}>
        <View style={{ backgroundColor: colors.surface2, borderRadius: R.sm, padding: SP.md, gap: SP.sm }}>
          {[1, 2, 3, 4].map((n) => (
            <View key={n} style={{ gap: 2 }}>
              <Txt size="sub" weight="700">{t(`p1.s3.t${n}h`)}</Txt>
              <Txt size="cap" muted>{t(`p1.s3.t${n}`)}</Txt>
            </View>
          ))}
        </View>
        <Agree disabled={ctx.ro} checked={!!data.terms} onToggle={() => setData({ terms: !data.terms })} label={t('p1.s3.agree')} />
      </View>
    ),
  },
  {
    key: 'p1s4',
    titleKey: 'p1.s4.title',
    subKey: 'p1.s4.sub',
    validate: (d) => ((d.dependents || []).some((x: Dep) => !x.name) ? ['depname'] : []),
    render: ({ t, colors, data, setData, errors, ctx }) => {
      const deps: Dep[] = data.dependents || [];
      const nameErr = (d: Dep) => errors.includes('depname') && !d.name;
      const upd = (i: number, patch: Partial<Dep>) => setData({ dependents: deps.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
      return (
        <View style={{ gap: SP.md }}>
          {deps.length === 0 && <Txt size="sub" faint>{t('p1.s4.none')}</Txt>}
          {deps.map((dep, i) => (
            <View key={dep.id} style={{ borderWidth: 1, borderColor: colors.line, borderRadius: R.sm, padding: SP.md, gap: SP.sm }}>
              <Field label={t('p1.s4.name')} required error={nameErr(dep)} hint={t('err.required')}>
                <TextField disabled={ctx.ro} value={dep.name} onChangeText={(v) => upd(i, { name: v })} placeholder={t('p1.s4.name.ph')} invalid={nameErr(dep)} />
              </Field>
              <Field label={t('p1.s4.relation')}>
                <Choice
                  disabled={ctx.ro}
                  value={dep.relation || 'spouse'}
                  onChange={(v) => upd(i, { relation: v })}
                  options={[
                    { v: 'spouse', label: t('p1.s4.rel.spouse') },
                    { v: 'child', label: t('p1.s4.rel.child') },
                  ]}
                />
              </Field>
              <Field label={t('p1.s4.dob')}>
                <DateField disabled={ctx.ro} value={dep.dob || ''} onChange={(v) => upd(i, { dob: v })} placeholder={t('p1.s4.dob')} maximumDate={new Date()} />
              </Field>
              {!ctx.ro && (
                <Pressable onPress={() => setData({ dependents: deps.filter((_, j) => j !== i) })} hitSlop={8}>
                  <Txt size="cap" color={colors.red} weight="600">{t('p1.s4.remove')}</Txt>
                </Pressable>
              )}
            </View>
          ))}
          {!ctx.ro && (
            <Pressable
              onPress={() => setData({ dependents: [...deps, { id: uid(), name: '', relation: 'spouse', dob: '' }] })}
              style={{ borderWidth: 1, borderColor: colors.line, borderRadius: R.pill, paddingVertical: 12 }}>
              <Row gap={SP.xs} justify="center">
                <Icon name="plus" size={18} color={colors.accent} />
                <Txt size="sub" weight="700" color={colors.accent}>{t('p1.s4.add')}</Txt>
              </Row>
            </Pressable>
          )}
        </View>
      );
    },
  },
];

// ───────────────────────────────────────────────────── dec · Scholarship decision
const DEC_STEPS: Step[] = [
  {
    key: 'decs1',
    titleKey: 'dec.s1.title',
    subKey: 'dec.s1.sub',
    validate: (d) => (d.confirm ? [] : ['confirm']),
    errToast: 'dec.err',
    render: ({ t, lang, colors, data, setData, ctx }) => {
      const a = ctx.award;
      const deps = ctx.dependents;
      return (
        <View style={{ gap: SP.md }}>
          <RecordRows
            rows={[
              { k: t('dec.program'), v: a.program[lang] },
              { k: t('dec.uni'), v: a.uni[lang] },
              { k: t('dec.country'), v: a.country[lang] },
              { k: t('dec.degree'), v: a.degree[lang] },
              { k: t('dec.term'), v: a.term[lang] },
            ]}
          />
          <Txt size="sub" weight="700">{t('dec.companions')}</Txt>
          {deps.length ? (
            deps.map((dp) => (
              <Row key={dp.id} gap={SP.sm}>
                <Icon name="user" size={16} color={colors.inkSoft} />
                <Txt size="sub" style={{ flex: 1 }}>{dp.name}</Txt>
                <Txt size="cap" faint>{t('dec.rel.' + (dp.relation || 'spouse'))}</Txt>
              </Row>
            ))
          ) : (
            <Txt size="cap" faint>{t('dec.nocompanions')}</Txt>
          )}
          <Agree disabled={ctx.ro} checked={!!data.confirm} onToggle={() => setData({ confirm: !data.confirm })} label={t('dec.confirm')} />
        </View>
      );
    },
  },
];

// ───────────────────────────────────────────────────────── ltr · Documents
const LETTER_ITEMS = [
  { k: 'embassy', tag: 'ltr.tag.visa' },
  { k: 'police', tag: 'ltr.tag.visa' },
  { k: 'hospital', tag: 'ltr.tag.opt' },
  { k: 'fingerprint', tag: 'ltr.tag.opt' },
  { k: 'companion', tag: 'ltr.tag.comp' },
];
const LTR_STEPS: Step[] = [
  {
    key: 'ltrs1',
    titleKey: 'ltr.s1.title',
    subKey: 'ltr.s1.sub',
    validate: (d) => {
      const L = d.letters || { embassy: true, police: true };
      return L.embassy || L.police ? [] : ['need'];
    },
    errToast: 'ltr.err',
    render: ({ t, data, setData, ctx }) => {
      const L = data.letters || { embassy: true, police: true };
      const toggle = (k: string) => setData({ letters: { ...L, [k]: !L[k] } });
      return (
        <View style={{ gap: SP.sm }}>
          <Txt size="cap" faint>{t('ltr.intro')}</Txt>
          {LETTER_ITEMS.map((it) => (
            <Pick key={it.k} disabled={ctx.ro} checked={!!L[it.k]} onToggle={() => toggle(it.k)} title={t('ltr.' + it.k)} desc={t(it.tag)} />
          ))}
        </View>
      );
    },
  },
  {
    key: 'fins1',
    titleKey: 'fin.s1.title',
    subKey: 'fin.s1.sub',
    validate: (d) => (d.ack ? [] : ['ack']),
    errToast: 'fin.err',
    render: ({ t, lang, colors, data, setData, ctx }) => {
      const a = ctx.award;
      return (
        <View style={{ gap: SP.md }}>
          <RecordRows
            rows={[
              { k: t('fin.type'), v: t('fin.type.v') },
              { k: t('fin.jiha'), v: a.uni[lang] },
              { k: t('fin.degree'), v: a.degree[lang] },
            ]}
          />
          <Why colors={colors} head={t('fin.why.h')} body={t('fin.why')} />
          <Agree disabled={ctx.ro} checked={!!data.ack} onToggle={() => setData({ ack: !data.ack })} label={t('fin.ack')} />
        </View>
      );
    },
  },
];

// ───────────────────────────────────────────────────────────── p2 · Visa
const VISA_CLASSES = ['visa', 'permit', 'residence', 'none'];
// Effective issuing country: the study country unless "Other country" is chosen.
const issueOf = (v: any, ctx: StepCtx): string => (v.issueOther ? (v.issue || '').trim() : ctx.award.country.en);
// The passport that needs no visa is normally the study country's, so the
// second-passport country starts as the study country (as on the web).
const altOf = (v: any, ctx: StepCtx): string => v.altCountry || studyCountryValue(ctx.award.country.en);
// A chosen type only survives a country/classification change if it still applies.
const typeFits = (country: string, cls: string, type?: string) =>
  !type || type === '__other' || typeOptions('en', country, cls).some((o) => o.v === type);
const P2_STEPS: Step[] = [
  {
    key: 'p2s1',
    titleKey: 'p2.s1.title',
    subKey: 'p2.s1.sub',
    validate: (d, ctx) => {
      const people = ['self', ...ctx.dependents.map((x) => 'dep' + x.id)];
      const errs: string[] = [];
      people.forEach((pid) => {
        const v = (d.visas || {})[pid] || {};
        const cls = v.cls || 'visa';
        if (cls !== 'none') {
          if (!issueOf(v, ctx)) errs.push('issue-' + pid);
          if (!v.type || (v.type === '__other' && !v.typeOther)) errs.push('vtype-' + pid);
          if (!v.visaNo) errs.push('visano-' + pid);
          if (!v.issued) errs.push('vissued-' + pid);
          if (!v.expiry) errs.push('vexp-' + pid);
          if (v.issued && v.expiry && v.expiry <= v.issued) errs.push('vexp-' + pid);
          if (!v.file) errs.push('vfile-' + pid);
        } else {
          if (!altOf(v, ctx)) errs.push('altc-' + pid);
          if (!v.passport2) errs.push('pp2-' + pid);
          if (!v.file2) errs.push('pp2file-' + pid);
        }
      });
      return errs;
    },
    errToast: 'err.check',
    render: ({ t, lang, colors, data, setData, errors, ctx }) => {
      const people = [{ pid: 'self', label: t('p2.s1.you') + ': ' + ctx.userName }, ...ctx.dependents.map((x) => ({ pid: 'dep' + x.id, label: x.name || t('p1.s4.title') }))];
      const visas = data.visas || {};
      const upd = (pid: string, patch: any) => setData({ visas: { ...visas, [pid]: { ...(visas[pid] || {}), ...patch } } });
      const studyCountry = ctx.award.country.en;
      return (
        <View style={{ gap: SP.lg }}>
          {people.map((p) => {
            const v = visas[p.pid] || {};
            const cls = v.cls || 'visa';
            const issue = issueOf(v, ctx);
            const noLabel = ({ visa: 'p2.s1.visano', permit: 'p2.s1.permitno', residence: 'p2.s1.resno' } as Record<string, string>)[cls] || 'p2.s1.visano';
            return (
              <View key={p.pid} style={{ borderWidth: 1, borderColor: colors.line, borderRadius: R.sm, padding: SP.md, gap: SP.sm }}>
                <Txt size="sub" weight="800">{p.label}</Txt>
                <Field label={t('p2.s1.cls')} required>
                  <Choice
                    disabled={ctx.ro}
                    value={cls}
                    onChange={(k) => upd(p.pid, { cls: k, ...(k === 'none' && !v.altCountry ? { altCountry: studyCountryValue(studyCountry) } : {}), ...(typeFits(issue, k, v.type) ? {} : { type: '', typeOther: '' }) })}
                    options={VISA_CLASSES.map((k) => ({ v: k, label: t('p2.s1.cls.' + k) }))}
                  />
                </Field>
                {cls !== 'none' ? (
                  <>
                    <Field label={t('p2.s1.issue.' + cls)} required error={errors.includes('issue-' + p.pid)} hint={t('err.required')}>
                      {/* The study country issues it in almost every case, so it is
                          preselected; "Other country" opens a field to name it. */}
                      <Choice
                        disabled={ctx.ro}
                        value={v.issueOther ? '__other' : '__study'}
                        onChange={(k) => {
                          const other = k === '__other';
                          const next = other ? v.issue || '' : studyCountry;
                          upd(p.pid, { issueOther: other, ...(typeFits(next, cls, v.type) ? {} : { type: '', typeOther: '' }) });
                        }}
                        options={[
                          { v: '__study', label: lang === 'ar' ? ctx.award.country.ar : studyCountry, leading: <AwardFlag award={ctx.award} height={12} /> },
                          { v: '__other', label: t('p2.s1.issue.other') },
                        ]}
                      />
                      {v.issueOther && (
                        <PickButton
                          disabled={ctx.ro}
                          value={v.issue || ''}
                          title={t('p2.s1.issue.' + cls)}
                          placeholder={t('p2.s1.country.ph')}
                          options={countryOpts(lang)}
                          invalid={errors.includes('issue-' + p.pid)}
                          onPick={(x) => upd(p.pid, { issue: x, ...(typeFits(x, cls, v.type) ? {} : { type: '', typeOther: '' }) })}
                        />
                      )}
                    </Field>
                    <Field label={t('p2.s1.type.' + cls)} required error={errors.includes('vtype-' + p.pid)} hint={t('err.required')}>
                      {issue ? (
                        (() => {
                          const opts = [...typeOptions(lang, issue, cls), { v: '__other', label: t('p2.s1.visatype.other') }];
                          // A short list stays as chips; a long one becomes a searchable list.
                          return opts.length <= 6 ? (
                            <Choice disabled={ctx.ro} value={v.type || ''} onChange={(k) => upd(p.pid, { type: k })} options={opts} />
                          ) : (
                            <PickButton
                              disabled={ctx.ro}
                              value={v.type || ''}
                              title={t('p2.s1.type.' + cls)}
                              placeholder={t('p2.s1.typeph.' + cls)}
                              options={opts.map((o) => ({ v: o.v, label: o.label, hay: (o.v + ' ' + o.label).toLowerCase() }))}
                              searchable={opts.length > 12}
                              invalid={errors.includes('vtype-' + p.pid)}
                              onPick={(k) => upd(p.pid, { type: k })}
                            />
                          );
                        })()
                      ) : (
                        <Txt size="cap" faint>{t('p2.s1.visatype.first')}</Txt>
                      )}
                      {v.type === '__other' && (
                        <TextField disabled={ctx.ro} value={v.typeOther || ''} onChangeText={(x) => upd(p.pid, { typeOther: x })} placeholder={t('p2.s1.visatype.other.ph')} invalid={errors.includes('vtype-' + p.pid) && !v.typeOther} />
                      )}
                    </Field>
                    <Field label={t(noLabel)} required error={errors.includes('visano-' + p.pid)} hint={t('err.required')}>
                      <TextField disabled={ctx.ro} value={v.visaNo || ''} onChangeText={(x) => upd(p.pid, { visaNo: x.replace(/[^0-9A-Za-z-]/g, '') })} placeholder={t('p2.s1.visano.ph')} ltr invalid={errors.includes('visano-' + p.pid)} />
                    </Field>
                    <Field label={t('p2.s1.issued')} required error={errors.includes('vissued-' + p.pid)} hint={t('err.required')}>
                      <DateField disabled={ctx.ro} value={v.issued || ''} onChange={(x) => upd(p.pid, { issued: x })} placeholder={t('p2.s1.issued')} maximumDate={new Date()} invalid={errors.includes('vissued-' + p.pid)} />
                    </Field>
                    <Field label={t('p2.s1.expiry')} required error={errors.includes('vexp-' + p.pid)} hint={t(v.issued && v.expiry && v.expiry <= v.issued ? 'p2.s1.expiry.order' : 'err.required')}>
                      <DateField disabled={ctx.ro} value={v.expiry || ''} onChange={(x) => upd(p.pid, { expiry: x })} placeholder={t('p2.s1.expiry')} invalid={errors.includes('vexp-' + p.pid)} />
                    </Field>
                    <Field label={t('p2.s1.attach.' + cls)} required error={errors.includes('vfile-' + p.pid)}>
                      <DocSlot disabled={ctx.ro} label={t('p2.s1.attach.d')} value={v.file || null} onPick={(nv) => upd(p.pid, { file: nv })} required error={errors.includes('vfile-' + p.pid)} />
                    </Field>
                  </>
                ) : (
                  <>
                    <Txt size="cap" muted>{t('p2.s1.alt.note')}</Txt>
                    <Field label={t('p2.s1.alt.country')} required error={errors.includes('altc-' + p.pid)} hint={t('err.required')}>
                      <PickButton
                        disabled={ctx.ro}
                        value={altOf(v, ctx)}
                        title={t('p2.s1.alt.country')}
                        placeholder={t('p2.s1.country.ph')}
                        options={countryOpts(lang)}
                        invalid={errors.includes('altc-' + p.pid)}
                        onPick={(x) => upd(p.pid, { altCountry: x })}
                      />
                    </Field>
                    <Field label={t('p2.s1.passport2')} required error={errors.includes('pp2-' + p.pid)} hint={t('err.required')}>
                      <TextField disabled={ctx.ro} value={v.passport2 || ''} onChangeText={(x) => upd(p.pid, { passport2: x })} placeholder={t('p2.s1.passport.ph')} ltr invalid={errors.includes('pp2-' + p.pid)} />
                    </Field>
                    <Field label={t('p2.s1.attach.pp2')} required error={errors.includes('pp2file-' + p.pid)}>
                      <DocSlot disabled={ctx.ro} label={t('p2.s1.attach.d')} value={v.file2 || null} onPick={(nv) => upd(p.pid, { file2: nv })} required error={errors.includes('pp2file-' + p.pid)} />
                    </Field>
                  </>
                )}
              </View>
            );
          })}
          <Txt size="cap" faint>{t('p2.s1.moi.note')}</Txt>
        </View>
      );
    },
  },
];

// ───────────────────────────────────────────────────────────── pt · Travel
// The web's travel helpers: ticket references, the route review and the email
// to Saudia, so a ticket reads the same in the app and on the web.
const tickets = require('../../../src/rafeeq/lib/refs.js') as { ticketRef: (kind: string, dateIso: string) => string };
const route = require('../../../src/rafeeq/lib/route.js') as {
  reviewRoute: (toIata: string, user: any, lang: string) => { ok: boolean; reason: string };
};
const mailer = require('../../../src/rafeeq/lib/mail.js') as { saudiaMailBody: (user: any, d: any, ctx: any, lang: string) => string };
// The first trip out is always the initial ticket. Annual and emergency
// tickets are services, once the student is there.
const PT_KIND = 'initial';
const longDate = (iso: string | undefined, lang: Lang) => {
  const d = isoDate(iso);
  return d ? d.toLocaleDateString(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
};
const ptErrs = (d: any): string[] => {
  const e: string[] = [];
  if (!d.from) e.push('from');
  if (!d.to) e.push('to');
  else if (d.to === d.from) e.push('same');
  if (!d.date) e.push('date');
  return e;
};
const ptUser = (ctx: StepCtx) => ({ ...webUser(ctx.user), national_id: '' });

const PT_STEPS: Step[] = [
  {
    key: 'ptreq',
    titleKey: 'pt.req.title',
    subKey: 'pt.req.sub',
    validate: (d) => {
      if ((d.reqStage || 'form') === 'approved') return [];
      const e = ptErrs(d);
      return e.length ? e : ['reqpending'];
    },
    errToast: 'err.reqpending',
    render: ({ t, lang, colors, data, setData, errors, ctx }) => {
      const stage = data.reqStage || 'form';
      const locked = stage !== 'form' || !!ctx.ro;
      const deps = ctx.dependents;
      const depNow = data.depNow || {};
      const files: string[] = data.reqFiles || [];
      const err = (k: string) => errors.includes(k) || (!!data.reqErr && ptErrs(data).includes(k));
      const submitReq = () => {
        if (ptErrs(data).length) return setData({ reqErr: true });
        const file = () => setData({ reqErr: false, reqStage: 'review', ticketKind: PT_KIND, ticketReqRef: tickets.ticketRef(PT_KIND, data.date) });
        ctx.runTask ? ctx.runTask(t('busy.ticket'), file, 1000) : file();
      };
      // Withdrawing before the ticket is issued puts the form back as it was.
      const cancel = () => setData({ reqStage: 'form', ticketReqRef: undefined });
      return (
        <View style={{ gap: SP.md }}>
          <Field label={t('p2.s2.from')} required error={err('from')} hint={t('err.required')}>
            <PickButton disabled={locked} value={data.from || ''} title={t('p2.s2.from')} placeholder={t('p2.s2.apt.ph')} options={airportOpts(lang)} invalid={err('from')} onPick={(v) => setData({ from: v })} />
          </Field>
          <Field label={t('p2.s2.to')} required error={err('to') || err('same')} hint={t(err('same') ? 'p2.s2.same' : 'err.required')}>
            <PickButton disabled={locked} value={data.to || ''} title={t('p2.s2.to')} placeholder={t('p2.s2.apt.ph')} options={airportOpts(lang)} invalid={err('to') || err('same')} onPick={(v) => setData({ to: v })} />
          </Field>
          <Field label={t('p2.s2.date')} required error={err('date')} hint={t('err.required')}>
            <DateField disabled={locked} value={data.date || ''} onChange={(v) => setData({ date: v })} placeholder={t('p2.s2.date')} minimumDate={new Date()} invalid={err('date')} />
          </Field>

          <Txt size="sub" weight="700">{t('p2.s2.travellers')}</Txt>
          <Row gap={SP.sm}>
            <Icon name="user" size={16} color={colors.inkSoft} />
            <Txt size="sub" style={{ flex: 1 }}>{ctx.userName}</Txt>
            <Txt size="cap" color={colors.accent} weight="700">{t('p2.s2.trav.included')}</Txt>
          </Row>
          {deps.map((dp) => (
            <View key={dp.id} style={{ gap: 6 }}>
              <Txt size="sub">{dp.name}</Txt>
              <Choice
                disabled={locked}
                value={depNow[dp.id] ? 'now' : 'later'}
                onChange={(x) => setData({ depNow: { ...depNow, [dp.id]: x === 'now' } })}
                options={[
                  { v: 'now', label: t('p2.s2.trav.now') },
                  { v: 'later', label: t('p2.s2.trav.later') },
                ]}
              />
            </View>
          ))}

          <Txt size="sub" weight="700">{t('p2.s2.docs')}</Txt>
          {files.map((f, i) => (
            <DocSlot key={i} label="" value={f} disabled={locked} onPick={(v) => !v && setData({ reqFiles: files.filter((_, k) => k !== i) })} />
          ))}
          {!locked ? (
            <DocSlot label={t('p2.s2.docs.add')} value={null} onPick={(v) => v && setData({ reqFiles: [...files, v] })} />
          ) : !files.length ? (
            <Txt size="sub" faint>—</Txt>
          ) : null}

          {stage === 'form' ? (
            !ctx.ro && <Btn label={t('pt.req.submit')} icon="plane" onPress={submitReq} />
          ) : (
            <ReqBox
              refNo={data.ticketReqRef}
              refLabel={t('ref.no')}
              statusLabel={t(stage === 'approved' ? 'status.approved' : 'status.review')}
              tone={stage === 'approved' ? 'accent' : 'amber'}>
              <Txt size="sub" weight="700" color={stage === 'approved' ? colors.accent : colors.amber}>
                {t(stage === 'approved' ? 'pt.req.approved.title' : 'pt.req.review.title')}
              </Txt>
              {!ctx.ro && stage === 'review' && <Btn label={t('pt.req.sim')} icon="seal" variant="ghost" onPress={() => setData({ reqStage: 'approved' })} />}
              {!ctx.ro && !data.flightConfirmed && <Btn label={t('pt.cancel')} icon="x" variant="ghost" onPress={cancel} />}
            </ReqBox>
          )}
        </View>
      );
    },
  },
  {
    key: 'ptissue',
    titleKey: 'pt.issue.title',
    subKey: 'pt.issue.sub',
    validate: (d) => (d.flightConfirmed ? [] : ['flight']),
    errToast: 'err.ticketissue',
    render: ({ t, tx, lang, colors, data, setData, ctx }) => {
      const issued = !!data.flightConfirmed;
      const apt = (code?: string) => (code ? airportOpts(lang).find((o) => o.v === code)?.label || code : '—');
      // Saudia issues straight away: the mission approved the request in the
      // step before. The route is checked as on the web.
      const issue = () => {
        if (ptErrs(data).length) return;
        const rev = route.reviewRoute(data.to, webUser(ctx.user), lang);
        const done = () => setData({
          flightConfirmed: true,
          routeOk: rev.ok,
          routeReason: rev.reason,
          reqNo: data.ticketReqRef || tickets.ticketRef(PT_KIND, data.date),
          flightNo: 'SV 21',
          otb: 'OTB-' + Math.floor(100000 + Math.random() * 899999),
        });
        ctx.runTask ? ctx.runTask(t('busy.ticket'), done, 1400) : done();
      };
      const rows = (
        <RecordRows
          rows={[
            { k: t('p2.s2.from'), v: apt(data.from) },
            { k: t('p2.s2.to'), v: apt(data.to) },
            { k: t('p2.s2.date'), v: longDate(data.date, lang) },
          ]}
        />
      );
      if (!issued) {
        return (
          <View style={{ gap: SP.md }}>
            {rows}
            {!ctx.ro && <Btn label={t('pt.issue.cta')} icon="plane" onPress={issue} />}
          </View>
        );
      }
      const body = mailer.saudiaMailBody(ptUser(ctx), data, ctx, lang);
      const mailTo = 'mailto:' + SAUDIA_MAIL + '?subject=' + encodeURIComponent((data.reqNo || '') + ', OTB ' + (data.otb || '')) + '&body=' + encodeURIComponent(body);
      const check = (ok: boolean, text: string) => (
        <Row gap={SP.xs} align="flex-start">
          <Icon name={ok ? 'check' : 'clock'} size={15} color={ok ? colors.accent : colors.amber} />
          <Txt size="cap" muted style={{ flex: 1 }}>{text}</Txt>
        </Row>
      );
      return (
        <View style={{ gap: SP.md }}>
          {rows}
          <ReqBox refNo={data.reqNo || data.ticketReqRef || ''} refLabel={t('ref.no')} statusLabel={t('status.approved')} tone="accent">
            {data.routeReason ? check(!!data.routeOk, data.routeReason) : null}
            <Txt size="sub" weight="700" color={colors.accent}>{t(data.routeOk !== false ? 'p2.s2.route.ok' : 'p2.s2.route.okManual', { otb: data.otb })}</Txt>
            <Txt size="cap" muted style={{ writingDirection: 'ltr' }}>{t('p2.s2.flightno')} {data.flightNo}, {data.from} → {data.to}</Txt>
            <Row gap={SP.xs}>
              <Icon name="seal" size={14} color={colors.accent} />
              <Txt size="cap" muted style={{ flex: 1 }}>{t('pt.issue.moe')}</Txt>
            </Row>
          </ReqBox>
          <View style={{ gap: SP.sm }}>
            <View style={{ gap: 2 }}>
              <Txt size="sub" weight="800">{t('p2.s2.mail.title')}</Txt>
              <Txt size="cap" muted style={{ writingDirection: 'ltr' }}>{t('p2.s2.mail.sub', { mail: SAUDIA_MAIL })}</Txt>
            </View>
            <View style={{ backgroundColor: colors.surface2, borderRadius: R.sm, padding: SP.md, direction: 'ltr' }}>
              <Txt size="cap" style={{ fontFamily: 'Menlo', textAlign: 'left', writingDirection: 'ltr' }}>{body}</Txt>
            </View>
            <Row gap={SP.sm}>
              <View style={{ flex: 1 }}>
                <Btn label={tx('مشاركة النص', 'Share text')} icon="doc" variant="ghost" onPress={() => Share.share({ message: body })} />
              </View>
              <View style={{ flex: 1 }}>
                <Btn label={t('p2.s2.mail.open')} icon="plane" variant="ghost" onPress={() => Linking.openURL(mailTo)} />
              </View>
            </Row>
          </View>
        </View>
      );
    },
  },
];

// ───────────────────────────────────────────────────────────── p3 · Arrival
// Bank details as entered; older files kept the name, routing and account flat.
const bankVals = (d: any): Record<string, string> => d.bankInfo || { bank: d.bankName || '', aba: d.routing || '', acct: d.acct || '', iban: d.iban || '' };
const bankCC = (d: any, ctx: StepCtx) => d.bankCountry || studyBankCountry(ctx.award.country.en);
const P3_STEPS: Step[] = [
  {
    key: 'p3s1',
    titleKey: 'p3.s1.title',
    subKey: 'p3.s1.sub',
    validate: (d) => {
      const e: string[] = [];
      if (!d.addr) e.push('addr');
      if (!d.phone) e.push('phone');
      return e;
    },
    errToast: 'err.required',
    render: ({ t, data, setData, errors, ctx }) => (
      <View style={{ gap: SP.md }}>
        <Field label={t('p3.s1.addr')} required error={errors.includes('addr')} hint={t('err.required')}>
          <TextField disabled={ctx.ro} value={data.addr || ''} onChangeText={(v) => setData({ addr: v })} placeholder={t('p3.s1.addr.ph')} multiline invalid={errors.includes('addr')} />
        </Field>
        <Field label={t('p3.s1.phone')} required error={errors.includes('phone')} hint={t('err.required')}>
          <TextField disabled={ctx.ro} value={data.phone || ''} onChangeText={(v) => setData({ phone: v })} placeholder="+1 …" ltr keyboardType="phone-pad" invalid={errors.includes('phone')} />
        </Field>
        <Field label={t('p3.s1.emname')}>
          <TextField disabled={ctx.ro} value={data.emName || ''} onChangeText={(v) => setData({ emName: v })} />
        </Field>
        <Field label={t('p3.s1.emphone')}>
          <TextField disabled={ctx.ro} value={data.emPhone || ''} onChangeText={(v) => setData({ emPhone: v })} ltr keyboardType="phone-pad" />
        </Field>
      </View>
    ),
  },
  {
    key: 'p3s2',
    titleKey: 'p3.s2.title',
    subKey: 'p3.s2.sub',
    // The details a transfer into the account's country needs, from the web's
    // data/bank.js: ABA and account type in the US, sort code and IBAN in the
    // UK, and so on. The country starts as the study country.
    validate: (d, ctx) => Object.keys(bankErrors(bankCC(d, ctx), bankVals(d))).map((k) => 'bank_' + k),
    errToast: 'err.bank',
    render: ({ t, lang, data, setData, errors, ctx }) => {
      const cc = bankCC(data, ctx);
      const vals = bankVals(data);
      const errs = bankErrors(cc, vals);
      const setVal = (k: string, v: string) => setData({ bankCountry: cc, bankInfo: { ...vals, [k]: v } });
      return (
        <View style={{ gap: SP.md }}>
          <Field label={t('p3.s2.country')}>
            <PickButton
              disabled={ctx.ro}
              value={cc}
              title={t('p3.s2.country')}
              placeholder={t('p2.s1.country.ph')}
              options={bankCountryOpts(lang)}
              searchable={false}
              onPick={(code) => setData({ bankCountry: code, bankInfo: vals })}
            />
          </Field>
          {bankFields(cc).map((f) => {
            const bad = errors.includes('bank_' + f.k);
            const ph = f.ph ? (typeof f.ph === 'string' ? f.ph : f.ph[lang]) : undefined;
            return (
              <Field
                key={f.k}
                label={f.label[lang]}
                required
                error={bad}
                hint={bad && errs[f.k] === 'format' ? (lang === 'ar' ? 'الصيغة غير صحيحة، راجع الرقم' : "That doesn't look right, check it") : t('err.required')}>
                {f.kind === 'select' ? (
                  <Choice disabled={ctx.ro} value={vals[f.k] || ''} onChange={(x) => setVal(f.k, x)} options={(f.opts || []).map((o) => ({ v: o.v, label: o[lang] }))} />
                ) : (
                  <TextField
                    disabled={ctx.ro}
                    value={vals[f.k] || ''}
                    onChangeText={(x) => setVal(f.k, f.numeric ? digitsOnly(x, 34) : x)}
                    placeholder={ph}
                    ltr={f.ltr}
                    keyboardType={f.numeric ? 'number-pad' : 'default'}
                    invalid={bad}
                  />
                )}
              </Field>
            );
          })}
        </View>
      );
    },
  },
  {
    key: 'p3s3',
    titleKey: 'p3.s3.title',
    subKey: 'p3.s3.sub',
    // As the web's arrival step: the academic stage first, then the first
    // period is confirmed, and only then its courses.
    validate: (d) => {
      const st = stageValidate(d);
      if (st.length) return st;
      const e = semConfirmValidate(d);
      if (!e.length && (!(d.courses || []).length || (d.courses || []).some((c: any) => !c.name || !c.code || !c.credits))) e.push('courses');
      return e;
    },
    errToast: 'err.required',
    render: (p) => <ArrivalStudy {...p} />,
  },
  {
    key: 'p3docs',
    titleKey: 'p3.docs.title',
    subKey: 'p3.docs.sub',
    validate: (d) => (d.docAdm ? [] : ['adm']),
    errToast: 'err.docrequired',
    render: ({ t, data, setData, errors, ctx }) => (
      <View style={{ gap: SP.md }}>
        <Field label={t('p3.s3.doc.adm')} required error={errors.includes('adm')} hint={t('err.docrequired')}>
          <DocSlot disabled={ctx.ro} label={t('p3.s3.doc.attach')} value={data.docAdm || null} onPick={(v) => setData({ docAdm: v })} required error={errors.includes('adm')} />
        </Field>
        <Field label={t('p3.s3.doc.reg')}>
          <DocSlot disabled={ctx.ro} label={t('p3.s3.doc.attach')} value={data.docReg || null} onPick={(v) => setData({ docReg: v })} />
        </Field>
        <Field label={t('p3.s3.doc.plan')}>
          <DocSlot disabled={ctx.ro} label={t('p3.s3.doc.attach')} value={data.docPlan || null} onPick={(v) => setData({ docPlan: v })} />
        </Field>
      </View>
    ),
  },
  {
    key: 'p3s4',
    titleKey: 'p3.s4.title',
    subKey: 'p3.s4.sub',
    validate: (d) => (d.fgRequested ? [] : ['fg']),
    errToast: 'err.requestfg',
    render: ({ t, colors, data, setData, ctx }) => (
      <View style={{ gap: SP.md }}>
        <Row gap={SP.sm} align="flex-start">
          <Icon name="cap" size={20} color={colors.accent} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size="sub" weight="700">{t('p3.s4.fg.title')}</Txt>
            <Txt size="cap" muted>{t('p3.s4.fg.body')}</Txt>
          </View>
        </Row>
        {!data.fgRequested ? (
          !ctx.ro && (
            <Pressable onPress={() => setData({ fgRequested: true, fgRef: genRef('FG') })} style={{ backgroundColor: colors.accent, borderRadius: R.pill, paddingVertical: 14 }}>
              <Row gap={SP.xs} justify="center">
                <Icon name="seal" size={18} color={colors.onAccent} />
                <Txt weight="700" color={colors.onAccent}>{t('pa.s3.request')}</Txt>
              </Row>
            </Pressable>
          )
        ) : (
          <ReqBox refNo={data.fgRef} refLabel={t('ref.no')} statusLabel={t('status.review')} tone="amber">
            <Txt size="sub" weight="700">{t('pa.s3.pending.title')}</Txt>
            <Txt size="cap" muted>{t('pa.s3.pending.body')}</Txt>
          </ReqBox>
        )}
      </View>
    ),
  },
];

// Registry keyed by phase id. Which phases auto-approve lives in journey.ts.
export const PHASE_STEPS: Record<string, Step[]> = {
  p1: P1_STEPS,
  dec: DEC_STEPS,
  ltr: LTR_STEPS,
  p2: P2_STEPS,
  pt: PT_STEPS,
  p3: P3_STEPS,
};

// ── Arrival: academic stage, the first period, its courses ─────────────────────
// The web's semesterFields.jsx (StageInfo, SemesterSetup, SafeerCourses).
function ArrivalStudy({ t, lang, colors, data, setData, errors, ctx }: StepProps) {
  const ar = lang === 'ar';
  const ro = ctx.ro;
  const req = ar ? 'مطلوب' : 'Required';
  const st = data.stage || {};
  const setSt = (k: string, v: string) => setData({ stage: { ...st, [k]: v } });
  const opts = (g: 'system' | 'program') => Object.entries(STAGE_LABELS[g]).map(([k, o]) => ({ v: k, label: o[lang] }));
  const years = st.system === 'annual';
  const hij = (iso?: string) => (iso ? <Txt size="cap" faint>{hijriLabel(iso, lang)}</Txt> : null);


  return (
    <View style={{ gap: SP.md }}>
      <Txt size="sub" weight="800">{ar ? 'بيانات المرحلة الأكاديمية' : 'Academic stage data'}</Txt>
      <Field label={ar ? 'نظام الدراسة' : 'Study system'} required error={errors.includes('stSystem')} hint={req}>
        <Choice disabled={ro} value={st.system || ''} onChange={(x) => setSt('system', x)} options={opts('system')} />
      </Field>
      <Field label={years ? (ar ? 'عدد السنوات المعتمدة' : 'Approved years') : ar ? 'عدد الفصول المعتمدة' : 'Approved semesters'} required error={errors.includes('stCount')} hint={req}>
        <TextField disabled={ro} value={st.count || ''} onChangeText={(x) => setSt('count', digitsOnly(x, 2))} placeholder={ar ? (years ? 'مثال: ٤' : 'مثال: ٨') : years ? 'e.g. 4' : 'e.g. 8'} ltr keyboardType="number-pad" invalid={errors.includes('stCount')} />
      </Field>
      <Field label={ar ? 'نظام البرنامج الدراسي' : 'Programme system'} required error={errors.includes('stProgram')} hint={req}>
        <Choice disabled={ro} value={st.program || ''} onChange={(x) => setSt('program', x)} options={opts('program')} />
      </Field>
      <Field label={ar ? 'إجمالي عدد الساعات للمرحلة' : 'Total hours for the stage'} required error={errors.includes('stHours')} hint={req}>
        <TextField disabled={ro} value={st.hours || ''} onChangeText={(x) => setSt('hours', digitsOnly(x, 3))} placeholder={ar ? 'مثال: ١٥٠' : 'e.g. 150'} ltr keyboardType="number-pad" invalid={errors.includes('stHours')} />
      </Field>
      <Field label={ar ? 'تاريخ بداية المرحلة' : 'Stage start date'} required error={errors.includes('stFrom')} hint={req}>
        <DateField disabled={ro} value={st.from || ''} onChange={(x) => setSt('from', x)} placeholder={ar ? 'اختر التاريخ' : 'Choose a date'} invalid={errors.includes('stFrom')} />
        {hij(st.from)}
      </Field>
      <Field
        label={ar ? 'تاريخ نهاية المرحلة' : 'Stage end date'}
        required
        error={errors.includes('stTo')}
        hint={st.from && st.to && st.to <= st.from ? (ar ? 'يجب أن يكون بعد البداية' : 'Must be after the start') : req}>
        <DateField disabled={ro} value={st.to || ''} onChange={(x) => setSt('to', x)} placeholder={ar ? 'اختر التاريخ' : 'Choose a date'} minimumDate={isoDate(st.from)} invalid={errors.includes('stTo')} />
        {hij(st.to)}
      </Field>
      <Field label={ar ? 'ملاحظات' : 'Notes'}>
        <TextField disabled={ro} value={st.notes || ''} onChangeText={(x) => setSt('notes', x)} placeholder={ar ? 'اختياري' : 'Optional'} multiline />
      </Field>

      {!stageComplete(st) ? (
        <Txt size="cap" faint>{ar ? 'أكمل بيانات المرحلة أولًا، ثم سجّل موادك.' : 'Complete the stage data first, then register your courses.'}</Txt>
      ) : (
        <PeriodCourses lang={lang} colors={colors} data={data} setData={setData} errors={errors} ro={ro} system={st.system} count={st.count} />
      )}
    </View>
  );
}
// The period being registered and its courses (the web's SemesterSetup and
// SafeerCourses): number, graduation period and dates, confirmed, then the
// courses. Used at arrival and by "Register a semester" in the study plan.
export function PeriodCourses({ lang, colors, data, setData, errors, ro, system, count }: {
  lang: Lang;
  colors: any;
  data: any;
  setData: (patch: any) => void;
  errors: string[];
  ro?: boolean;
  system?: string;
  count?: string | number;
}) {
  const ar = lang === 'ar';
  const req = ar ? 'مطلوب' : 'Required';
  const hij = (iso?: string) => (iso ? <Txt size="cap" faint>{hijriLabel(iso, lang)}</Txt> : null);
  // Editing the period un-confirms it.
  const periods = periodOptions(system || 'semester', String(count || ''));
  const unitYear = periodUnit(system || 'semester') === 'year';
  const setSem = (patch: any) => setData({ ...patch, semConfirmed: false });
  const canConfirm = !semConfirmValidate({ ...data, semConfirmed: true }).length;
  const courses: any[] = data.courses || [];
  const updC = (i: number, patch: any) => setData({ courses: courses.map((c, j) => (j === i ? { ...c, ...patch } : c)), fgRequested: false, fgRef: undefined });
  const total = courses.reduce((n, c) => n + (parseInt(c.credits, 10) || 0), 0);
  const st = { system };
  return (
        <View style={{ borderWidth: 1, borderColor: colors.line, borderRadius: R.sm, padding: SP.md, gap: SP.md }}>
          <Row gap={SP.xs}>
            <Icon name="cal" size={17} color={colors.accent} />
            <Txt size="sub" weight="800">{ar ? 'تسجيل المواد' : 'Course registration'}</Txt>
          </Row>
          {data.semConfirmed ? (
            <Row gap={SP.sm}>
              <Icon name="check" size={17} color={colors.accent} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt size="sub" weight="700">{periodLabel(data, lang)}</Txt>
                <Txt size="cap" faint>{`${data.semStart} ${ar ? 'إلى' : 'to'} ${data.semEnd}${data.semGrad === 'yes' ? (ar ? '، سنة التخرج' : ', graduation period') : ''}`}</Txt>
              </View>
              {!ro && (
                <Pressable onPress={() => setData({ semConfirmed: false })} hitSlop={8}>
                  <Txt size="sub" weight="700" color={colors.accent}>{ar ? 'تعديل' : 'Edit'}</Txt>
                </Pressable>
              )}
            </Row>
          ) : (
            <>
              <Field label={unitYear ? (ar ? 'السنة' : 'Year') : ar ? 'الفصل' : 'Semester'} required error={errors.includes('semTerm')} hint={req}>
                <Choice disabled={ro} value={data.semTerm || ''} onChange={(x) => setSem({ semTerm: x })} options={periods.map((x) => ({ v: x.k, label: x[lang] }))} />
                <Txt size="cap" faint>
                  {data.semStart
                    ? ar
                      ? `العام الدراسي ${academicYearOf(data.semStart, lang)}، من التواريخ أدناه`
                      : `Academic year ${academicYearOf(data.semStart, lang)}, from the dates below`
                    : ar
                      ? 'يُحدَّد العام الدراسي من التواريخ أدناه'
                      : 'The academic year is worked out from the dates below'}
                </Txt>
              </Field>
              <Field label={ar ? 'سنة التخرج' : 'Graduation period'} required error={errors.includes('semGrad')} hint={req}>
                <Choice disabled={ro} value={data.semGrad || ''} onChange={(x) => setSem({ semGrad: x })} options={[{ v: 'yes', label: ar ? 'نعم' : 'Yes' }, { v: 'no', label: ar ? 'لا' : 'No' }]} />
              </Field>
              <Field label={ar ? 'تاريخ بداية الدراسة' : 'Study start date'} required error={errors.includes('semStart')} hint={req}>
                <DateField disabled={ro} value={data.semStart || ''} onChange={(x) => setSem({ semStart: x })} placeholder={ar ? 'اختر التاريخ' : 'Choose a date'} invalid={errors.includes('semStart')} />
                {hij(data.semStart)}
              </Field>
              <Field
                label={ar ? 'تاريخ نهاية الدراسة' : 'Study end date'}
                required
                error={errors.includes('semEnd')}
                hint={data.semStart && data.semEnd && data.semEnd <= data.semStart ? (ar ? 'يجب أن يكون بعد البداية' : 'Must be after the start') : req}>
                <DateField disabled={ro} value={data.semEnd || ''} onChange={(x) => setSem({ semEnd: x })} placeholder={ar ? 'اختر التاريخ' : 'Choose a date'} minimumDate={isoDate(data.semStart)} invalid={errors.includes('semEnd')} />
                {hij(data.semEnd)}
              </Field>
              {!ro && (
                <Pressable
                  onPress={canConfirm ? () => setData({ semConfirmed: true, semSystem: st.system || 'semester' }) : undefined}
                  style={{ backgroundColor: colors.accent, opacity: canConfirm ? 1 : 0.45, borderRadius: R.pill, paddingVertical: 13 }}>
                  <Row gap={SP.xs} justify="center">
                    <Icon name="check" size={16} color={colors.onAccent} />
                    <Txt weight="700" color={colors.onAccent}>{unitYear ? (ar ? 'تأكيد بيانات السنة' : 'Confirm year') : ar ? 'تأكيد بيانات الفصل' : 'Confirm semester'}</Txt>
                  </Row>
                </Pressable>
              )}
              {errors.includes('semConfirm') && <Txt size="cap" color={colors.red} weight="600">{ar ? 'أكّد البيانات قبل إضافة المواد.' : 'Confirm these details before adding courses.'}</Txt>}
            </>
          )}

          {data.semConfirmed && (
            <View style={{ gap: SP.sm }}>
              <Txt size="sub" weight="800">
                {ar ? 'المواد' : 'Courses'}
                {courses.length ? <Txt size="cap" faint>{`  ${courses.length} ${ar ? 'مواد' : courses.length === 1 ? 'course' : 'courses'}${ar ? '، ' : ', '}${total} ${ar ? 'ساعة' : total === 1 ? 'hour' : 'hours'}`}</Txt> : null}
              </Txt>
              {courses.map((c, i) => (
                <View key={c.id || i} style={{ borderWidth: 1, borderColor: errors.includes('courses') && (!c.name || !c.code || !c.credits) ? colors.red : colors.lineSoft, borderRadius: R.sm, padding: SP.md, gap: SP.sm }}>
                  <Field label={ar ? 'اسم المادة' : 'Course name'} required>
                    <TextField disabled={ro} value={c.name || ''} onChangeText={(x) => updC(i, { name: x })} />
                  </Field>
                  <Field label={ar ? 'نوع المادة' : 'Course type'} required>
                    <Choice disabled={ro} value={c.kind || 'study'} onChange={(x) => updC(i, { kind: x })} options={[{ v: 'study', label: ar ? 'دراسية' : 'Study' }, { v: 'research', label: ar ? 'بحثية' : 'Research' }]} />
                  </Field>
                  <Row gap={SP.sm} align="flex-start">
                    <View style={{ flex: 1 }}>
                      <Field label={ar ? 'رمز المادة' : 'Course code'} required>
                        <TextField disabled={ro} value={c.code || ''} onChangeText={(x) => updC(i, { code: x })} ltr />
                      </Field>
                    </View>
                    <View style={{ width: 96 }}>
                      <Field label={ar ? 'عدد الساعات' : 'Hours'} required>
                        <TextField disabled={ro} value={c.credits || ''} onChangeText={(x) => updC(i, { credits: digitsOnly(x, 2) })} ltr keyboardType="number-pad" />
                      </Field>
                    </View>
                  </Row>
                  <Field label={ar ? 'أساسية/اختيارية' : 'Core or elective'}>
                    <Choice disabled={ro} value={c.core || 'core'} onChange={(x) => updC(i, { core: x })} options={[{ v: 'core', label: ar ? 'أساسية' : 'Core' }, { v: 'elective', label: ar ? 'اختيارية' : 'Elective' }]} />
                  </Field>
                  {!ro && (
                    <Pressable onPress={() => setData({ courses: courses.filter((_, j) => j !== i), fgRequested: false, fgRef: undefined })} hitSlop={8}>
                      <Txt size="cap" color={colors.red} weight="600">{ar ? 'إزالة' : 'Remove'}</Txt>
                    </Pressable>
                  )}
                </View>
              ))}
              {errors.includes('courses') && <Txt size="cap" color={colors.red} weight="600">{ar ? 'أضف مادة واحدة على الأقل وأكمل حقولها.' : 'Add at least one course and complete its fields.'}</Txt>}
              {!ro && (
                <Pressable
                  onPress={() => setData({ courses: [...courses, { id: Date.now(), name: '', code: '', credits: '', kind: 'study', core: 'core', done: true }] })}
                  style={{ borderWidth: 1, borderColor: colors.line, borderRadius: R.pill, paddingVertical: 12 }}>
                  <Row gap={SP.xs} justify="center">
                    <Icon name="plus" size={18} color={colors.accent} />
                    <Txt size="sub" weight="700" color={colors.accent}>{ar ? 'إضافة مواد' : 'Add courses'}</Txt>
                  </Row>
                </Pressable>
              )}
            </View>
          )}
        </View>
  );
}
const isoDate = (s?: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : undefined;
};
