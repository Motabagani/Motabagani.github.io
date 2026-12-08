// صندوق الوارد — what needs you first, then what changed. In Safeer the inbox
// is a table of unfinished cases; the things a student opens it for (did they
// answer? is anything waiting on me?) are scattered across four screens.

import { useEffect } from 'react';
import { Icon, IC } from '../ui/Icon.jsx';
import { Back, PageHead, useTx, useGo, ago, DualTime } from '../ui/portal.jsx';
import { num } from '../lib/num.js';
import { useRafeeq } from '../RafeeqContext.jsx';

export default function InboxPage() {
  const { lang, inbox, unread, markRead } = useRafeeq();
  const tx = useTx();
  const go = useGo();

  /* Items with nowhere to go (appointments) count as read once seen. */
  useEffect(() => {
    const passive = inbox.filter((x) => x.unread && !x.path).map((x) => x.id);
    if (passive.length) { const id = setTimeout(() => markRead(passive), 1200); return () => clearTimeout(id); }
  }, [inbox]); // eslint-disable-line

  const needs = inbox.filter((x) => (x.pin || 0) >= 2);
  const rest = inbox.filter((x) => (x.pin || 0) < 2);
  const openItem = (x) => { markRead(x.id); if (x.path) go(x.path); };

  const Item = ({ x }) => (
    <li className={'rp-msg k-' + x.kind + (x.unread ? ' unread' : '') + (x.urgent ? ' urgent' : '')}>
      <span className="ic"><Icon d={IC[x.icon] || IC.bell} size={17} /></span>
      <div className="tx">
        <div className="t">{x.title}{x.ref && <span className="rf mono" dir="ltr">{x.ref}</span>}</div>
        {x.from && <div className="from">{x.from}</div>}
        {x.body && <p>{x.body}</p>}
        {!!x.at && <DualTime at={x.at} className="rp-row-time" />}
      </div>
      <div className="end">
        {!!x.at && <time>{ago(x.at, lang)}</time>}
        {x.path && (
          <button type="button" className={'rq-btn rp-sm ' + ((x.pin || 0) >= 2 ? 'rq-primary' : 'rq-ghost')} onClick={() => openItem(x)}>
            {x.cta}
          </button>
        )}
      </div>
    </li>
  );

  return (
    <div className="rq-rise rp-page">
      <Back />
      <PageHead title={tx('صندوق الوارد', 'Inbox')}
        sub={unread ? tx(`${num(unread, lang)} جديد`, `${unread} new`) : tx('لا جديد', 'Nothing new')}>
        {unread > 0 && <button type="button" className="rq-btn rq-ghost rp-sm" onClick={() => markRead(inbox.map((x) => x.id))}>{tx('تعليم الكل كمقروء', 'Mark all read')}</button>}
      </PageHead>

      {needs.length > 0 && (
        <>
          <h2 className="rp-label">{tx('يحتاج منك إجراء', 'Needs you')}</h2>
          <ul className="rp-msgs">{needs.map((x) => <Item key={x.id} x={x} />)}</ul>
        </>
      )}
      {rest.length > 0 && (
        <>
          <h2 className="rp-label">{tx('التحديثات والرسائل', 'Updates and messages')}</h2>
          <ul className="rp-msgs">{rest.map((x) => <Item key={x.id} x={x} />)}</ul>
        </>
      )}
    </div>
  );
}
