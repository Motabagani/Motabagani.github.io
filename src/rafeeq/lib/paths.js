/* Route helpers so pages never hardcode a path string. Kept free of imports so
   both the router and the data layer can use it without a cycle. */
export const rafeeqPath = (lang, page = "") => `/${lang}/rafeeq${page ? "/" + page : ""}`;
export const PHASE_PAGE = { p1: "preparation", ltr: "letters", fin: "guarantee", dec: "decision", p2: "visa", pt: "travel", p3: "arrival" };
