import { useState } from 'react';
import { navigate } from '../../lib/router';
import { Icon, IC } from '../ui/Icon.jsx';
import { useRafeeq } from '../RafeeqContext.jsx';
import { moiPassport } from '../lib/passport.js';
import { num } from '../lib/num.js';
import { goBack, backLabel, goTo } from '../lib/nav.js';
import { isoToDmy } from '../lib/dates.js';
import { hijriOf } from '../lib/hijri.js';
import { cLabel } from '../data/countries.js';
import { BANK_COUNTRIES, bankTail } from '../data/bank.js';

/* My profile: everything on file, one segment at a time, each with the
   request that changes it. Nothing is edited on this page; every change is a
   request (Update profile, bank details, companions, visa data…) and the
   record only changes once that request is approved. Data that comes from
   Nafath, the Ministry of Interior or the national address isn't changed by
   a Rafeeq request, so those segments say where it is corrected. */
const chev = '<path d="M6 9l6 6 6-6"/>';

export default function ProfilePage() {
  const { t, lang, user, statuses, allDone, dependents, scholarship, data, toast, svcLock, services, svcReqs } = useRafeeq();
  const rec = user.record || {};
  const go = () => goBack(lang, '');
  const [open, setOpen] = useState({ contact: true, personal: true, decision: true, passport: false, visa: false, bank: false, deps: false, extra: false, insurance: false, address: false });
  /* An update already on its way: the segment says so and links to it. */
  const pending = (svcId, test) => (svcReqs || []).find((r) => r.svc === svcId && r.status === 'review' && (!test || test(r)));
  const ar = lang === 'ar';

  /* A read-only date shown in both calendars. */
  const dd = (o) => o ? `${num(o.g, lang)} ${t('profile.cal.g')}${lang === 'ar' ? '، ' : ', '}${num(o.h, lang)} ${t('profile.cal.h')}` : '—';
  const L = (o) => o ? (o[lang] || o.en || o.ar) : '—';
  const full4 = (n) => [n.first, n.father, n.grand, n.family].filter(Boolean).join(' ');
  const nameAr = rec.nameAr ? full4(rec.nameAr) : L(user.name);
  const nameEn = rec.nameEn ? full4(rec.nameEn) : '';

  const personalCells = [
    ['profile.f.fullname', lang === 'ar' ? nameAr : L(user.name), 'auto'],
    ['profile.f.nameEn', nameEn, 'ltr'],
    ['profile.id', num(user.national_id, lang), 'ltr'],
    ['profile.f.idIssuer', L(rec.idIssuer), 'auto'],
    ['profile.f.gender', L(rec.gender), 'auto'],
    ['profile.f.birthPlace', L(rec.birthPlace), 'auto'],
    ['profile.f.birthDate', dd(rec.birthDate), 'auto'],
    ['profile.f.idIssue', dd(rec.idIssue), 'auto'],
    ['profile.f.idExpiry', dd(rec.idExpiry), 'auto'],
  ];
  const passport = rec.passport || {};
  const passportCells = [
    ['profile.f.passportNo', moiPassport('self'), 'ltr'],
    ['profile.f.passPlace', L(passport.place), 'auto'],
    ['profile.f.passIssue', dd(passport.issue), 'auto'],
    ['profile.f.passExpiry', dd(passport.expiry), 'auto'],
  ];

  /* Visa data, as filed from the visa step (a profile subsection). */
  const visa = user.visa || null;
  const ddIso = (iso) => (iso ? `${num(isoToDmy(iso), lang)} ${t('profile.cal.g')}${lang === 'ar' ? '، ' : ', '}${num(hijriOf(iso), lang)} ${t('profile.cal.h')}` : '—');
  const visaCells = visa ? [
    ['profile.f.visaCls', t('p2.s1.cls.' + (visa.cls || 'visa')), 'auto'],
    ...(visa.cls === 'none' ? [] : [
      ['profile.f.visaCountry', visa.country ? cLabel(visa.country, lang) : '—', 'auto'],
      ['profile.f.visaType', visa.type || '—', 'auto'],
      ['profile.f.visaNo', visa.number || '—', 'ltr'],
      ['profile.f.visaIssue', ddIso(visa.issued), 'auto'],
      ['profile.f.visaExpiry', ddIso(visa.expiry), 'auto'],
    ]),
    ['profile.f.visaRef', visa.ref || '—', 'ltr'],
  ] : null;

  /* Medical insurance: added to the record once onboarding is complete. It
     covers the student and registered dependants from the start of study to
     the end of the scholarship, and stops if the scholarship ends. */
  const insurance = (() => {
    if (!allDone) return null;
    const nid = String(user.national_id || '0000000000');
    const p3 = (data && data.p3) || {};
    const from = p3.semStart || (p3.stage && p3.stage.from) || '';
    const sch = scholarship || {};
    const closed = ['ended', 'withdrawn', 'cancelled'].includes(sch.status);
    const to = (closed && sch.endedAt) || sch.endDate || sch.validUntil || (p3.stage && p3.stage.to) || '';
    const deps = (dependents || []).map((d) => d.name).filter(Boolean);
    const ar = lang === 'ar';
    return [
      ['profile.f.insPlan', ar ? `التأمين الطبي للمبتعثين، عبر الملحقية في ${L(user.country)}` : `Scholarship medical insurance, through the Cultural Mission in ${L(user.country)}`, 'auto'],
      ['profile.f.insPolicy', 'MI-' + nid.slice(-4) + '-' + nid.slice(2, 6), 'ltr'],
      ['profile.f.insMember', 'SA' + nid.slice(-6), 'ltr'],
      ['profile.f.insCovered', [ar ? 'أنت' : 'You', ...deps].join(ar ? '، ' : ', '), 'auto'],
      ['profile.f.insFrom', ddIso(from), 'auto'],
      ['profile.f.insTo', ddIso(to), 'auto'],
      ['profile.f.insStatus', closed ? (ar ? 'منتهٍ مع انتهاء البعثة' : 'Ended with the scholarship') : (ar ? 'سارٍ' : 'Active'), 'auto'],
      ['profile.f.insScope', ar ? 'العلاج داخل دولة الدراسة لك ولمرافقيك المسجّلين؛ وما يحتاج موافقة مسبقة يُطلب بضمان مالي صحي.' : 'Treatment in your country of study for you and your registered dependants; anything that needs prior approval is requested as a medical guarantee.', 'auto'],
    ];
  })();

  const Rec = ({ cells }) => (
    <div className="rq-rec" style={{ marginBlockEnd: 0 }}>
      {cells.map(([k, v, d]) => (
        <div key={k}>
          <div className="k">{t(k)}</div>
          <div className="v" dir={d === 'ltr' ? 'ltr' : undefined}>{v || '—'}</div>
        </div>
      ))}
    </div>
  );

  /* One segment of the record: what's on file, and how to change it. */
  const Section = ({ id, titleKey, title, badge, action, note, children }) => {
    const busy = action && action.busy;
    const lock = action && action.svc ? svcLock(services.find((x) => x.id === action.svc)) : null;
    return (
      <section className="rq-acc rq-seg-card">
        <div className="rq-acc-hrow">
          <button type="button" className="rq-acc-h" aria-expanded={!!open[id]}
            onClick={() => setOpen((o) => ({ ...o, [id]: !o[id] }))}>
            <span className="tt">{title || t(titleKey)}</span>
            {badge !== null && badge !== undefined && <span className="rq-vbadge"><Icon d={IC.check} size={12} />{badge}</span>}
            <span className={'cv' + (open[id] ? ' up' : '')}><Icon d={chev} size={16} /></span>
          </button>
          {busy ? (
            <button type="button" className="rq-btn rq-ghost rp-sm rq-seg-act" onClick={() => goTo(lang, 'requests/' + busy.id)}>
              <Icon d={IC.clock} size={14} />{ar ? 'تحديث قيد الإجراء: ' : 'Update in progress: '}<bdi dir="ltr">{busy.ref}</bdi>
            </button>
          ) : action ? (
            <button type="button" className="rq-btn rq-ghost rp-sm rq-seg-act" disabled={!!lock} title={lock || undefined}
              onClick={() => navigate(`/${lang}/rafeeq/${action.to}`)}>
              <Icon d={IC.edit} size={14} />{action.label}
            </button>
          ) : note ? <span className="rq-seg-note">{note}</span> : null}
        </div>
        {open[id] && <div className="rq-acc-b">{children}</div>}
      </section>
    );
  };

  /* Contact, marital status and emergency contact: the student's own details. */
  const em = user.emergency || {};
  const contactCells = [
    ['profile.email', user.email || '—', 'ltr'],
    ['profile.phone', user.phone ? num(user.phone, 'en') : '—', 'ltr'],
    ['profile.sec.marital', user.maritalStatus ? t('profile.ms.' + user.maritalStatus) : '—', 'auto'],
    ['profile.f.emName', em.name || '—', 'auto'],
    ['profile.f.emRelation', em.relation ? t('profile.rel.' + em.relation) : '—', 'auto'],
    ['profile.f.emPhone', em.phone || '—', 'ltr'],
  ];

  /* Bank account: the approved one, or the one given at start of study. */
  const p3 = (data && data.p3) || {};
  const bank = user.bank || (p3.bankInfo && p3.bankInfo.bank ? { country: p3.bankCountry, name: p3.bankInfo.bank, holder: p3.bankInfo.holder, tail: bankTail(p3.bankInfo) } : null);
  const bankC = bank && BANK_COUNTRIES.find((c) => c.code === bank.country);
  const bankCells = bank ? [
    ['profile.f.bankName', bank.name || '—', 'auto'],
    ['profile.f.bankCountry', bankC ? bankC[lang] : (bank.country || '—'), 'auto'],
    ['profile.f.bankHolder', bank.holder || '—', 'ltr'],
    ['profile.f.bankAcct', bank.tail ? '•••• ' + bank.tail : '—', 'ltr'],
  ] : null;

  const REL = { spouse: ['الزوج / الزوجة', 'Spouse'], child: ['ابن / ابنة', 'Child'], mahram: ['محرم', 'Mahram'] };
  const deps = dependents || [];
  const extraCells = [
    ...(user.military ? [['profile.f.milRank', user.military.rank || '—', 'auto'], ['profile.f.milSector', user.military.sector || '—', 'auto']] : []),
    ...(user.disability ? [['profile.f.disType', user.disability.type || '—', 'auto'], ['profile.f.disSince', ddIso(user.disability.since), 'auto']] : []),
  ];
  const visaAfter = statuses.p2 === 'approved';

  /* بيانات القرار: what the scholarship decision says. */
  const PATH = { ruwad: ['مسار الرواد', 'Ruwad path'], imdad: ['مسار إمداد', 'Imdad path'], rd: ['مسار البحث والتطوير', 'Research & Development path'] };
  const decided = statuses.dec === 'approved';
  const decisionCells = decided ? [
    ['profile.f.decType', ar ? 'برنامج خادم الحرمين الشريفين للابتعاث' : 'Custodian of the Two Holy Mosques Scholarship Program', 'auto'],
    ['profile.f.decMission', ar ? `الملحقية الثقافية السعودية في ${L(user.country)}` : `Saudi Cultural Mission in ${L(user.country)}`, 'auto'],
    ['profile.f.decCountry', L(user.country), 'auto'],
    ['profile.f.decSponsor', ar ? 'وزارة التعليم' : 'Ministry of Education', 'auto'],
    ['profile.f.decStudent', ar ? 'طالب مبتعث' : 'Scholarship student', 'auto'],
    ['profile.f.decSub', (PATH[user.track] || PATH.imdad)[ar ? 0 : 1], 'auto'],
  ] : null;
  const empty = (txt) => <p className="rq-sec-s" style={{ margin: 0 }}>{txt}</p>;

  return (
    <div className="rq-rise">
      <button type="button" className="rq-btn rq-ghost" style={{ marginBlockEnd: 16, padding: '8px 15px', fontSize: 13.5 }} onClick={go}>
        <Icon d={IC.back} dir size={15} />{backLabel(lang, t, '')}
      </button>

      <h1 style={{ fontSize: 24, margin: '0 0 6px' }}>{t('profile.title')}</h1>
      <p style={{ color: 'var(--ink-soft)', fontSize: 14.5, margin: '0 0 18px', maxWidth: '62ch' }}>{ar
        ? 'هذه بياناتك كما هي في ملفك. لتغيير أي منها، استخدم زر التحديث بجانبه؛ يُرسل طلبًا، ولا يتغيّر ملفك قبل اعتماده.'
        : "This is what's on your file. To change something, use the update button next to it: it sends a request, and your file only changes once that's approved."}</p>

      <div className="rq-accs">
        <Section id="contact" titleKey="profile.sec.contact" title={ar ? 'التواصل والحالة الاجتماعية' : 'Contact and marital status'}
          action={{ label: ar ? 'تحديث' : 'Update', to: 'services/profile', svc: 'profile', busy: pending('profile', (r) => (r.values || {}).type !== 'visa') }}>
          <Rec cells={contactCells} />
        </Section>
        <Section id="personal" titleKey="profile.sec.personal" badge={t('profile.verified')}
          note={ar ? 'من نفاذ؛ يُصحَّح عبر أبشر' : 'From Nafath; corrected through Absher'}>
          <Rec cells={personalCells} />
        </Section>
        <Section id="decision" title={ar ? 'بيانات القرار' : 'Decision data'} badge={decided ? (ar ? 'من قرار الابتعاث' : 'From the scholarship decision') : null}
          action={decided ? { label: ar ? 'طلب تغيير' : 'Request a change', to: 'services/change', svc: 'change', busy: pending('change') } : null}
          note={decided ? null : (ar ? 'تظهر بعد صدور القرار' : 'Shown once the decision is issued')}>
          {decisionCells ? <Rec cells={decisionCells} /> : empty(ar ? 'لم يصدر قرار ابتعاثك بعد.' : 'Your scholarship decision has not been issued yet.')}
        </Section>
        <Section id="passport" titleKey="profile.sec.passport" badge={t('profile.verified')}
          note={ar ? 'من وزارة الداخلية؛ يُجدَّد عبر أبشر' : 'From the Interior Ministry; renewed through Absher'}>
          <Rec cells={passportCells} />
        </Section>
        <Section id="visa" titleKey="profile.sec.visa" badge={visa ? (ar ? 'من طلب ' + visa.ref : 'From request ' + visa.ref) : null}
          action={{ label: ar ? 'تحديث' : 'Update', to: visaAfter ? 'services/visadata' : 'visa', svc: visaAfter ? 'visadata' : null, busy: visaAfter ? pending('visadata') : null }}>
          {visaCells ? <Rec cells={visaCells} /> : empty(t('profile.visa.none'))}
        </Section>
        <Section id="bank" title={ar ? 'الحساب البنكي' : 'Bank account'}
          action={{ label: ar ? 'تحديث' : 'Update', to: 'services/bank', svc: 'bank', busy: pending('bank') }}>
          {bankCells ? <Rec cells={bankCells} /> : empty(ar ? 'لا يوجد حساب بنكي في ملفك بعد. يُضاف عند مباشرة الدراسة.' : 'No bank account on file yet. It is added when you start studying.')}
        </Section>
        <Section id="deps" title={ar ? 'المرافقون' : 'Dependants'}
          action={{ label: ar ? 'تحديث' : 'Update', to: 'services/companions', svc: 'companions', busy: pending('companions') }}>
          {deps.length ? (
            <div className="rq-rec" style={{ marginBlockEnd: 0 }}>
              {deps.map((d) => (
                <div key={d.id}><div className="k">{(REL[d.relation] || REL.spouse)[ar ? 0 : 1]}</div><div className="v">{d.name}</div></div>
              ))}
            </div>
          ) : empty(ar ? 'لا مرافقين مسجّلين في ملفك.' : 'No dependants on your file.')}
        </Section>
        <Section id="extra" title={ar ? 'البيانات الإضافية' : 'Additional data'}
          action={{ label: ar ? 'تحديث' : 'Update', to: 'services/extra', svc: 'extra', busy: pending('extra') }}>
          {extraCells.length ? <Rec cells={extraCells} /> : empty(ar ? 'لا بيانات عسكرية أو بيانات إعاقة في ملفك.' : 'No military or disability data on your file.')}
        </Section>
        {insurance && (
          <Section id="insurance" titleKey="profile.sec.insurance" badge={ar ? 'من الملحقية بعد اكتمال التهيئة' : 'From the Cultural Mission, after onboarding'}
            action={{ label: ar ? 'طلب ضمان صحي' : 'Medical guarantee', to: 'services/guarantee', svc: 'guarantee' }}>
            <Rec cells={insurance} />
          </Section>
        )}
        <Section id="address" titleKey="profile.sec.address" note={ar ? 'من العنوان الوطني' : 'From the national address'}>
          <Rec cells={[['profile.f.saudiAddr', L(rec.saudiAddress), 'auto']]} />
        </Section>
      </div>
    </div>
  );
}
