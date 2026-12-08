// طلباتي + المسودات in one place. Safeer splits these across two menu items and
// a filter-heavy table; here it's one list with the status you'd scan for, and
// drafts sit beside it with the time they have left.

import { useState } from 'react';
import { Icon, IC } from '../ui/Icon.jsx';
import { HoldButton } from '../ui/HoldButton.jsx';
import { Back, PageHead, StatusPill, Empty, useTx, useGo, DualTime } from '../ui/portal.jsx';
import { svcById } from '../data/catalog.js';
import { draftHoursLeft } from '../lib/portal.js';
import { PHASE_PAGE } from '../lib/paths.js';
import { isoToDmy } from '../lib/dates.js';
import { num, count } from '../lib/num.js';
import { useRafeeq } from '../RafeeqContext.jsx';

export default function RequestsPage({ tab: startTab }) {
  const { lang, requests, drafts, deleteDraft } = useRafeeq();
  const tx = useTx();
  const go = useGo();
  const [tab, setTab] = useState(startTab === 'drafts' ? 'drafts' : 'sent');
  const [filter, setFilter] = useState('all');

  const open = (r) => {
    if (r.kind === 'svc') go('requests/' + r.id);
    else if (r.kind === 'ticket') go('travel');
    else go(PHASE_PAGE[r.target] || '');
  };
  const isOpen = (r) => r.status === 'review';
  const FILTERS = [
    ['all', tx('الكل', 'All'), () => true],
    ['open', tx('قيد الإجراء', 'In progress'), isOpen],
    ['done', tx('مكتملة', 'Completed'), (r) => r.status === 'approved' || r.status === 'closed'],
    ['rejected', tx('مرفوضة', 'Rejected'), (r) => r.status === 'rejected'],
    ['cancelled', tx('مسحوبة', 'Withdrawn'), (r) => r.status === 'cancelled'],
  ];
  const test = (FILTERS.find((f) => f[0] === filter) || FILTERS[0])[2];
  const list = requests.filter(test);

  return (
    <div className="rq-rise rp-page">
      <Back />
      <PageHead title={tx('طلباتي', 'My requests')} sub={tx('كل ما أرسلتَه وأين وصل، ومسوداتك قبل أن تنتهي مهلتها.', "Everything you've sent and where it stands, and your drafts before they expire.")}>
        <button type="button" className="rq-btn rq-primary" onClick={() => go('services')}><Icon d={IC.plus} size={15} />{tx('طلب جديد', 'New request')}</button>
      </PageHead>

      <div className="rp-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'sent'} className={tab === 'sent' ? 'on' : ''} onClick={() => setTab('sent')}>
          {tx('المُرسَلة', 'Sent')}<span className="n">{num(requests.length, lang)}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === 'drafts'} className={tab === 'drafts' ? 'on' : ''} onClick={() => setTab('drafts')}>
          {tx('المسودات', 'Drafts')}<span className="n">{num(drafts.length, lang)}</span>
        </button>
      </div>

      {tab === 'sent' && (
        <>
          <div className="rp-filters">
            {FILTERS.map(([k, label, fn]) => (
              <button type="button" key={k} className={filter === k ? 'on' : ''} aria-pressed={filter === k} onClick={() => setFilter(k)}>
                {label}<span className="n">{num(requests.filter(fn).length, lang)}</span>
              </button>
            ))}
          </div>
          {!list.length ? (
            <Empty icon="inbox" title={requests.length ? tx('لا طلبات بهذا التصنيف', 'Nothing in this view') : tx('لم ترسل أي طلب بعد', "You haven't sent a request yet")}
              body={requests.length ? '' : tx('كل طلب ترسله يظهر هنا مع حالته ومن يراجعه الآن.', 'Every request you send appears here with its status and who has it.')}>
              {!requests.length && <button type="button" className="rq-btn rq-primary" onClick={() => go('services')}>{tx('تصفّح الخدمات', 'Browse services')}</button>}
            </Empty>
          ) : (
            <div className="rp-rows">
              {list.map((r) => (
                <button type="button" className="rp-row" key={r.id} onClick={() => open(r)}>
                  <span className={'ic s-' + r.status}><Icon d={r.status === 'review' ? IC.clock : (r.status === 'cancelled' || r.status === 'rejected') ? IC.x : IC.check} size={16} /></span>
                  <span className="tx">
                    <span className="t">{r.title}{r.sub && <em>: {r.sub}</em>}</span>
                    <span className="d">
                      {r.ref && <b className="mono" dir="ltr">{r.ref}</b>}
                      {r.date && <span>{num(isoToDmy(r.date), lang)}</span>}
                      {r.term && <span>{r.term}</span>}
                      {r.holder && <span className="hold">{tx('عند ', 'with ')}{r.holder}</span>}
                    </span>
                    {r.at && <DualTime at={r.at} />}
                  </span>
                  <StatusPill status={r.status} />
                  <Icon d={IC.next} dir size={15} />
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'drafts' && (
        !drafts.length ? (
          <Empty icon="edit" title={tx('لا مسودات', 'No drafts')}
            body={tx('عند حفظ طلب دون إرساله يبقى هنا ٧٢ ساعة ثم يُحذف تلقائيًا.', 'A request you save without sending stays here for 72 hours, then is removed automatically.')} />
        ) : (
          <div className="rp-rows">
            {drafts.map((d) => {
              const s = svcById(d.svc); if (!s) return null;
              const h = draftHoursLeft(d);
              return (
                <div className="rp-row static" key={d.id}>
                  <span className="ic s-draft"><Icon d={IC.edit} size={16} /></span>
                  <span className="tx">
                    <span className="t">{s.name[lang]}</span>
                    <span className={'d' + (h <= 24 ? ' urgent' : '')}>
                      {tx(`تُحذف خلال ${count(h, "hour", "ar", { obl: true })}`, `Removed in ${count(h, "hour", "en")}`)}
                    </span>
                  </span>
                  <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => go(`services/${d.svc}/${d.id}`)}>
                    <Icon d={IC.edit} size={14} />{tx('أكمل', 'Continue')}
                  </button>
                  <HoldButton round icon="trash" ariaLabel={tx('اضغط مطوّلًا لحذف المسودة', 'Hold to delete draft')} onConfirm={() => deleteDraft(d.id)} />
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
