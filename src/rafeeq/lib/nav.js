/* In-app navigation memory, so "back" means back.

   The portal's pages are reached from several places — a service from the
   catalogue, from a journey step, from a request, from the inbox. A back button
   that always goes home loses your place. This keeps the trail of pages visited
   inside Rafeeq; Back walks it, and only falls back to a fixed destination when
   the trail is empty (a deep link, a refresh). */
import { navigate, blockNav } from "../../lib/router";

const trail = [];
const sub = (path) => (path || "").replace(/^(\/(en|ar))?\/rafeeq\/?/, "").replace(/\/$/, "");
const urlOf = (lang, page) => `/${lang}/rafeeq${page ? "/" + page : ""}`;

/* Called by the router on every route change. The trail never holds a page
   twice: coming back to a page already on it cuts the trail back to that page,
   so Back can only ever move towards where you started, never round in a
   circle (Request, Service, Request, Service...). */
export function trackPath(path) {
  const p = sub(path);
  if (trail[trail.length - 1] === p) return;
  const i = trail.indexOf(p);
  if (i >= 0) trail.length = i + 1;
  else trail.push(p);
  if (trail.length > 40) trail.splice(1, trail.length - 40);
}
export const canGoBack = () => trail.length > 1;
export const prevSub = () => (trail.length > 1 ? trail[trail.length - 2] : null);

/* Go somewhere. `replace` swaps the current page out of the trail — used after
   submitting a form, so Back from the result doesn't land on an empty form. */
export function goTo(lang, page = "", { replace = false } = {}) {
  if (blockNav(() => goTo(lang, page, { replace }))) return;
  if (replace) trail.pop();
  navigate(urlOf(lang, page), { replace, force: true });
}

/* Back follows our own trail, not the browser's history: the two drift apart
   whenever a page links forward to one you have already seen, and the
   browser's history then bounces between two pages for ever. As a last guard,
   if Back keeps landing on pages it has just visited, it gives up and goes
   home. */
const recentBacks = [];
export function goBack(lang, fallback = "") {
  if (blockNav(() => goBack(lang, fallback))) return;
  const here = trail[trail.length - 1];
  let dest = canGoBack() ? trail[trail.length - 2] : fallback;
  const now = Date.now();
  while (recentBacks.length && now - recentBacks[0].at > 20000) recentBacks.shift();
  const looping = dest === here || recentBacks.filter((b) => b.to === dest).length >= 2;
  if (looping) {
    dest = "";
    trail.length = 0;
    recentBacks.length = 0;
  } else {
    if (canGoBack()) trail.pop();
    recentBacks.push({ to: dest, at: now });
  }
  navigate(urlOf(lang, dest), { force: true });
}

/* Name the place Back leads to, so the button says where you're going. */
export function backLabel(lang, t, fallback = "") {
  const p = canGoBack() ? prevSub() : fallback;
  const ar = lang === "ar";
  const head = (p || "").split("/")[0];
  const names = {
    "": t("phase.backhome"),
    services: ar ? "الخدمات" : "Services",
    requests: ar ? "طلباتي" : "My requests",
    drafts: ar ? "المسودات" : "Drafts",
    inbox: ar ? "صندوق الوارد" : "Inbox",
    messages: ar ? "المحادثات" : "Conversations",
    timeline: ar ? "الخط الزمني" : "Timeline",
    scholarships: ar ? "بعثاتي" : "My scholarships",
    statement: ar ? "كشف الحساب" : "Account statement",
    files: t("files.title"),
    profile: t("profile.title"),
  };
  if ((p || "").split("/").length > 1 && head === "requests") return ar ? "الطلب" : "The request";
  return names[head] || (ar ? "رجوع" : "Back");
}
