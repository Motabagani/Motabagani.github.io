import RunnerGame2 from '../components/RunnerGame2';
import { useLanguage } from '../LanguageContext';

/* Coming soon — for anything on the site that isn't ready yet. Same frame as
   the section pages (top bar, breadcrumb, header), with the runner game
   underneath so the wait has something to do. */
function ComingSoonPage() {
  const { lang } = useLanguage();
  const ar = lang === 'ar';

  return (
    <>
      <main id="main-content" tabIndex={-1}>
        <div className="breadcrumb">
          <a href={`/${lang}`}>{ar ? 'الرئيسية' : 'Home'}</a>
          &nbsp;/&nbsp; {ar ? 'قريباً' : 'Coming soon'}
          <img src="/images/naqsh.png" alt="" className="hero-naqsh" />
        </div>

        <header className="project-header container">
          <h1>{ar ? 'قريباً' : 'Coming soon'}</h1>
          <p className="deck">
            {ar
              ? 'هذا الجزء من الموقع قيد العمل. حتى يجهز، جرّب اللعبة بالأسفل.'
              : 'This part of the site is still being built. Until it is, try the game below.'}
          </p>
        </header>

        <section className="section coming-soon-game">
          <div className="container">
            <RunnerGame2 />
          </div>
        </section>
      </main>
    </>
  );
}

export default ComingSoonPage;
