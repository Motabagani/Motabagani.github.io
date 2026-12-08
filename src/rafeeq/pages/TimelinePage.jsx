// الخط الزمني — the scholarship so far and what comes next. Safeer draws this as
// an illustrated poster of past events only; the question a student brings to
// it is "what's next?", so upcoming milestones are on the same line.

import { Icon, IC } from '../ui/Icon.jsx';
import { Back, PageHead, useTx, useGo, DualTime } from '../ui/portal.jsx';
import { isoToDmy } from '../lib/dates.js';
import { hijriLabel } from '../lib/hijri.js';
import { num } from '../lib/num.js';
import { useRafeeq } from '../RafeeqContext.jsx';

export default function TimelinePage() {
  const { lang, user, timeline } = useRafeeq();
  const tx = useTx();
  const go = useGo();
  const done = timeline.filter((e) => e.state === 'done').length;

  return (
    <div className="rq-rise rp-page">
      <Back />
      <PageHead title={tx('الخط الزمني', 'Timeline')}
        sub={tx('مسيرة بعثتك: ما تمّ، أين أنت الآن، وما القادم.', "Your scholarship: what's done, where you are, and what's next.")} />

      <div className="rq-card rp-tlhead">
        <div>
          <div className="k">{tx('البعثة', 'Scholarship')}</div>
          <div className="v">{user.program[lang]}</div>
          <div className="s">{user.university[lang]}{lang === "ar" ? "، " : ", "}{user.degree[lang]}</div>
        </div>
        <div className="count"><b>{num(done, lang)}</b><span>{tx(`من ${num(timeline.length, lang)} محطات`, `of ${timeline.length} milestones`)}</span></div>
      </div>

      <ol className="rp-tl">
        {timeline.map((e) => (
          <li key={e.id} className={'is-' + e.state}>
            <span className="node"><Icon d={e.state === 'done' ? IC.check : IC[e.icon] || IC.flag} size={15} /></span>
            <div className="body">
              <div className="t">
                {e.title}
                {e.state === 'now' && <span className="tag now">{tx('أنت هنا', 'You are here')}</span>}
                {e.state === 'next' && <span className="tag">{tx('قادِم', 'Upcoming')}</span>}
              </div>
              {e.sub && <div className="s">{e.sub}</div>}
              {e.date && <div className="d"><span dir="ltr">{num(isoToDmy(e.date), lang)}</span><span className="hj">{hijriLabel(e.date, lang)}</span></div>}
              {e.at > 0 && <DualTime at={e.at} />}
            </div>
            {e.path && <button type="button" className="rq-iconbtn" aria-label={tx('فتح الطلب', 'Open request')} onClick={() => go(e.path)}><Icon d={IC.next} dir size={15} /></button>}
          </li>
        ))}
      </ol>
    </div>
  );
}
