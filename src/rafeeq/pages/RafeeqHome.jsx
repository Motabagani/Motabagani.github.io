import { Home } from '../screens/Home.jsx';
import { navigate } from '../../lib/router';
import { useRafeeq } from '../RafeeqContext.jsx';
import { PHASE_PAGE } from '../App.jsx';

export default function RafeeqHome() {
  const { t, lang, user, statuses, refs, docs, data, phaseProgress, guaranteeReady, allDone, services, svcLock } = useRafeeq();
  const go = (page) => { navigate(`/${lang}/rafeeq${page ? '/' + page : ''}`); };

  // Travel carries its own approvals inside it (the ticket request, then the
  // issuance). While either is awaiting approval, the tile should read as
  // under review — amber — like every other pending step, even though the phase
  // itself is still in progress. We only recolour the tile; the real status is
  // untouched, so once an approval lands it's the student's move again (green).
  const pt = data.pt || {};
  const travelPending = pt.reqStage === 'review' || (pt.flightStage === 'issued' && !pt.flightConfirmed);
  const displayStatuses = (travelPending && statuses.pt === 'in_progress')
    ? { ...statuses, pt: 'submitted' }
    : statuses;

  return (
    <Home
      t={t} lang={lang} user={user}
      statuses={displayStatuses} refs={refs}
      phaseProgress={phaseProgress}
      onOpenPhase={(pid) => go(PHASE_PAGE[pid])}
      guaranteeReady={guaranteeReady}
      docCount={docs.filter((d) => !d.pending).length}
      openFiles={() => go('files')}
      allDone={allDone}
      openServices={() => go('services')}
      openCount={services.filter((x) => !svcLock(x)).length}
    />
  );
}
