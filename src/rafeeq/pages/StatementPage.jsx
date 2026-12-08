// كشف الحساب — allowances and compensations in one tab, deductions in the
// other, as Safeer has it. What Safeer doesn't show is the one number a student
// opens this page for: the next payment and when it lands.

import { useState } from 'react';
import { Icon, IC } from '../ui/Icon.jsx';
import { Pill } from '../ui/atoms.jsx';
import { Back, PageHead, Empty, useTx, useGo } from '../ui/portal.jsx';
import { money } from '../lib/money.js';
import { isoToDmy } from '../lib/dates.js';
import { hijriLabel } from '../lib/hijri.js';
import { num, count } from '../lib/num.js';
import { useRafeeq } from '../RafeeqContext.jsx';

export default function StatementPage() {
  const { lang, user, statement, gates } = useRafeeq();
  const tx = useTx();
  const go = useGo();
  const [tab, setTab] = useState('paid');
  const [open, setOpen] = useState(null);
  const cur = user.currency || 'USD';
  const { paid, next, deductions, why, bank, until } = statement;
  const total = paid.reduce((s, r) => s + (r.sar || 0), 0);

  return (
    <div className="rq-rise rp-page">
      <Back />
      <PageHead title={tx('كشف الحساب', 'Account statement')}
        sub={tx('كل مستحقاتك، سواء صُرفت أم لا، بالريال وبعملة بلد الدراسة.', 'Everything due to you, paid or not, in riyals and in your local currency.')} />

      {!gates.studying ? (
        <Empty icon="wallet" title={tx('تبدأ مخصصاتك بعد مباشرة الدراسة', 'Your allowance starts once you commence study')}
          body={tx('عند اعتماد مباشرتك يظهر هنا موعد أول دفعة وسجل كل ما يُصرف لك.', 'When your commencement is approved, your first payment date and everything paid to you will appear here.')}>
          <button type="button" className="rq-btn rq-primary" onClick={() => go('')}>{tx('العودة لرحلتي', 'Back to my journey')}</button>
        </Empty>
      ) : (
        <>
          <div className="rp-money">
            {next ? (
              <div className="rq-card big">
                <div className="k">{tx('الدفعة القادمة', 'Next payment')}</div>
                <div className="amt mono" dir="ltr">{money(next.sar, 'SAR')}</div>
                <div className="fx mono" dir="ltr">≈ {money(next.fx, cur)}</div>
                <div className="when"><Icon d={IC.cal} size={14} />
                  <span dir="ltr">{num(isoToDmy(next.date), lang)}</span><span className="hj">{hijriLabel(next.date, lang)}</span>
                </div>
                {until && <div className="fx" style={{ marginBlockStart: 6 }}>{tx(`الصرف ممدَّد حتى ${num(isoToDmy(until), lang)}`, `Payments extended until ${isoToDmy(until)}`)}</div>}
              </div>
            ) : (
              <div className="rq-card big off">
                <div className="k">{tx('الدفعة القادمة', 'Next payment')}</div>
                <div className="amt sm">{tx('لا دفعة مجدولة', 'None scheduled')}</div>
                <div className="fx" style={{ marginBlockStart: 4 }}>{why}</div>
              </div>
            )}
            <div className="rq-card">
              <div className="k">{tx('صُرف لك حتى الآن', 'Paid to you so far')}</div>
              <div className="amt sm mono" dir="ltr">{money(total, 'SAR')}</div>
              <div className="fx">{count(paid.length, 'payment', lang)}</div>
            </div>
            <div className="rq-card">
              <div className="k">{tx('حسابك البنكي', 'Your bank account')}</div>
              {bank
                ? <div className="fx" style={{ marginBlockStart: 6 }}><b style={{ color: 'var(--ink)' }}>{bank.name}</b>{lang === 'ar' ? '، ' : ', '}<span className="mono" dir="ltr">•••• {bank.tail}</span></div>
                : <div className="fx" style={{ marginBlockStart: 6 }}>{tx('لا حساب بنكي معتمد في ملفك بعد.', 'No approved bank account on your file yet.')}</div>}
              <button type="button" className="rq-btn rq-ghost rp-sm" style={{ marginBlockStart: 10 }} onClick={() => go('services/bank')}>{tx('تحديث البيانات البنكية', 'Update bank details')}</button>
            </div>
          </div>

          <div className="rp-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'paid'} className={tab === 'paid' ? 'on' : ''} onClick={() => setTab('paid')}>
              {tx('المخصصات والتعويضات', 'Allowances & compensations')}<span className="n">{num(paid.length, lang)}</span>
            </button>
            <button type="button" role="tab" aria-selected={tab === 'ded'} className={tab === 'ded' ? 'on' : ''} onClick={() => setTab('ded')}>
              {tx('الحسميات', 'Deductions')}<span className="n">{num(deductions.length, lang)}</span>
            </button>
          </div>

          {tab === 'paid' && (
            <div className="rp-ledger">
              {paid.map((r) => (
                <div className={'rp-ledwrap' + (open === r.id ? ' on' : '')} key={r.id}>
                <div className={'rp-led' + (r.slip ? ' tap' : '')} {...(r.slip ? {
                  role: 'button', tabIndex: 0, 'aria-expanded': open === r.id,
                  onClick: () => setOpen(open === r.id ? null : r.id),
                  onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(open === r.id ? null : r.id); } },
                } : {})}>
                  <div className="tx">
                    <div className="t">{r.title}</div>
                    <div className="d">{r.who}</div>
                  </div>
                  <div className="dt"><span dir="ltr">{num(isoToDmy(r.date), lang)}</span><span className="hj">{hijriLabel(r.date, lang)}</span></div>
                  <Pill tone="green">{tx('تم الدفع', 'Paid')}</Pill>
                  <div className="am">
                    {r.sar != null && <span className="mono" dir="ltr">{money(r.sar, 'SAR')}</span>}
                    {r.fx != null && <small className="mono" dir="ltr">{money(r.fx, r.fxCur || cur)}</small>}
                  </div>
                  {r.slip && <span className="rp-led-chev" aria-hidden="true"><Icon d={IC.down} size={15} /></span>}
                </div>
                {open === r.id && r.slip && <Slip r={r} cur={r.fxCur || cur} lang={lang} tx={tx} />}
                </div>
              ))}
            </div>
          )}
          {tab === 'ded' && (
            <Empty icon="check" title={tx('لا حسميات على حسابك', 'No deductions on your account')}
              body={tx('أي حسم يُسجَّل عليك يظهر هنا مع سببه.', 'Any deduction made against you will appear here with its reason.')} />
          )}

          <div className="rp-also">
            <button type="button" onClick={() => go('services/compensation')}><Icon d={IC.wallet} size={15} />{tx('طلب تعويض', 'Claim compensation')}</button>
            <button type="button" onClick={() => go('services/differences')}><Icon d={IC.refresh} size={15} />{tx('صرف فروقات', 'Back payments')}</button>
            {!gates.ended && <button type="button" onClick={() => go('services/allocation')}><Icon d={IC.edit} size={15} />{tx('تعديل المخصص', 'Adjust allowance')}</button>}
          </div>
        </>
      )}
    </div>
  );
}

/* The payment slip, as Safeer shows it when a payment is opened. */
function Slip({ r, cur, lang, tx }) {
  const s = r.slip;
  const n = (v) => num(v, lang);
  const amt = (sar, fx) => (
    <span className="mono" dir="ltr">{money(sar, 'SAR')}{fx != null && <small> / {money(fx, cur)}</small>}</span>
  );
  const facts = [
    [tx('طريقة الدفع', 'Payment method'), s.method],
    [tx('رقم الشيك/الحوالة', 'Cheque / transfer no.'), <span className="mono" dir="ltr">{s.ref}</span>],
    [tx('عدد الأيام', 'Days'), s.days != null ? n(s.days) : '—'],
    [tx('الملحقية', 'Cultural Mission'), s.mission || '—'],
    [tx('إجمالي الحسم', 'Total deductions'), <span className="mono" dir="ltr">{money(s.dedTotal, 'SAR')}</span>],
    [tx('بيان الحسم', 'Deduction details'), s.dedNote || tx('لا يوجد', 'None')],
  ];
  return (
    <div className="rp-slip">
      <div className="rp-slip-head">
        <div>
          <div className="who">{r.who}</div>
          <div className="dt"><span dir="ltr">{hijriLabel(r.date, lang)}</span><span dir="ltr">{n(isoToDmy(r.date))}</span></div>
        </div>
        <Pill tone="green">{tx('تم الدفع', 'Paid')}</Pill>
      </div>
      <div className="rp-slip-net">
        <div><div className="k">{tx('صافي المبلغ بالريال السعودي', 'Net amount in SAR')}</div><div className="v mono" dir="ltr">{money(r.sar, 'SAR')}</div></div>
        {s.grossFx != null && <div><div className="k">{tx('صافي المبلغ بالعملة الأجنبية', 'Net amount in foreign currency')}</div><div className="v mono" dir="ltr">{money(s.grossFx, cur)}</div></div>}
      </div>
      <dl className="rp-slip-facts">
        {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        <div className="wide"><dt>{tx('المبلغ الإجمالي', 'Total amount')}</dt><dd>{amt(s.gross, s.grossFx)}</dd></div>
      </dl>
      <div className="rp-slip-tbl" role="table">
        <div className="hd" role="row">
          <span role="columnheader">{tx('اسم المستفيد', 'Beneficiary')}</span>
          <span role="columnheader">{tx('التفاصيل', 'Details')}</span>
          <span role="columnheader">{tx('عدد الأيام', 'Days')}</span>
          <span role="columnheader">{tx('المبلغ', 'Amount')}</span>
        </div>
        {s.lines.map((l, i) => (
          <div className="rw" role="row" key={i}>
            <span role="cell" className="who">{l.who}</span>
            <span role="cell">{l.what}</span>
            <span role="cell">{l.days != null ? n(l.days) : '—'}</span>
            <span role="cell" className="am">{amt(l.sar, l.fx)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
