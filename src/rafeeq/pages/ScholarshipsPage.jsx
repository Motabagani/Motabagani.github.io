// بعثاتي — every scholarship the student has held. The one running now sits on
// top; the ones behind it keep how they ended. A scholarship ended during study
// (a gap year, health, family, a job) can be restored from here; a withdrawn
// nomination or cancelled decision cannot, that takes a new application.

import { Back, PageHead, useTx, useGo } from '../ui/portal.jsx';
import { ScholarshipList } from '../components/ScholarshipList.jsx';
import { splitScholarships } from '../lib/stages.js';
import { gateOk } from '../data/catalog.js';
import { useRafeeq } from '../RafeeqContext.jsx';

export default function ScholarshipsPage() {
  const { lang, stages, gates, scholarship } = useRafeeq();
  const tx = useTx();
  const go = useGo();
  const { current, past } = splitScholarships(stages, gates, scholarship);
  const canRestore = gateOk('ended', gates);

  return (
    <div className="rq-rise rp-page rp-history">
      <Back />
      <PageHead title={tx('بعثاتي', 'My scholarships')} />

      <section>
        <h2 className="rp-label">{tx('الحالية', 'Current')}</h2>
        {current
          ? <ScholarshipList items={[current]} lang={lang} />
          : <div className="rp-history-box rp-history-none">{tx('لا بعثة قائمة', 'No active scholarship')}</div>}
      </section>

      <section>
        <h2 className="rp-label">{tx('السابقة', 'Past')}</h2>
        {past.length
          ? <ScholarshipList items={past} lang={lang}
              action={canRestore ? { at: 0, label: tx('إعادة لعضوية البعثة', 'Restore membership'), onClick: () => go('services/reopen') } : null} />
          : <div className="rp-history-box rp-history-none">{tx('لا يوجد', 'None')}</div>}
      </section>
    </div>
  );
}
