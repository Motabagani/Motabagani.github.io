import { useEffect, useRef } from 'react';
import { Login } from '../screens/Login.jsx';
import { newApplicant } from '../data/user.js';
import { useRafeeq } from '../RafeeqContext.jsx';

export default function LoginPage() {
  const { t, lang, setLang, theme, toggleTheme, startSession, toast, celebrate, runTask } = useRafeeq();

  /* The wait is the same shape as every other one in the app. */
  const enter = (u, opts) => runTask(t('busy.signin'), async () => {
    startSession(u, opts);
    toast(t('toast.welcome'));
    celebrate();
  }, 1100);

  /* The owner's shortcut: /rafeeq?key=… (minted from the admin dashboard, valid
     for 5 minutes) opens a student who has already finished onboarding. The key
     is checked by the server; on a local dev server, ?key=dev stands in. */
  const tried = useRef(false);
  useEffect(() => {
    if (tried.current) return;
    tried.current = true;
    const url = new URL(window.location.href);
    const key = url.searchParams.get('key');
    if (!key) return;
    url.searchParams.delete('key');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    (async () => {
      let ok = import.meta.env.DEV && key === 'dev';
      if (!ok) {
        try { const r = await fetch('/api/rafeeq-key?key=' + encodeURIComponent(key), { cache: 'no-store' }); ok = r.ok && (await r.json()).ok === true; }
        catch { ok = false; }
      }
      if (ok) enter(newApplicant({}), { onboarded: true });
      else toast(lang === 'ar' ? 'انتهت صلاحية رابط الدخول أو أنه غير صالح.' : 'That sign-in link has expired or is not valid.');
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <Login t={t} lang={lang} setLang={setLang} theme={theme} toggleTheme={toggleTheme} onStart={enter} />;
}
