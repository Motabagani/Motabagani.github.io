// Tiny path-based (History API) router helper — replaces the old hash routing so
// URLs are clean (/en, /ar/coding, …). Navigation dispatches a popstate event so
// every listener (App, LanguageProvider, Rafeeq) re-reads the path uniformly.

export function currentPath() {
  return window.location.pathname || '/';
}

/* A page with unsent changes can hold navigation: the guard gets a `retry`
   to run once the person has chosen (save as draft, or discard). Returns
   true when it held the navigation. */
let guard = null;
export function setNavGuard(fn) {
  guard = fn;
  return () => { if (guard === fn) guard = null; };
}
export const blockNav = (retry) => !!(guard && guard(retry));

/** SPA-navigate to an internal path (optionally replacing history). */
export function navigate(to, { replace = false, force = false } = {}) {
  if (!force && blockNav(() => navigate(to, { replace, force: true }))) return;
  const url = to || '/';
  if (replace) window.history.replaceState(null, '', url);
  else window.history.pushState(null, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
