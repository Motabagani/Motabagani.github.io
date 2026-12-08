/* Two clocks for every timestamp: the university's local time and Saudi
   time (Riyadh). Requests and approvals happen across both, so each time is
   shown in both. */
const UNI_TZ = {
  "Harvard University": "America/New_York", "Massachusetts Institute of Technology": "America/New_York",
  "Princeton University": "America/New_York", "Columbia University": "America/New_York", "Yale University": "America/New_York",
  "Cornell University": "America/New_York", "University of Pennsylvania": "America/New_York", "Johns Hopkins University": "America/New_York",
  "Carnegie Mellon University": "America/New_York", "New York University": "America/New_York", "Penn State University": "America/New_York",
  "University of Michigan Ann Arbor": "America/Detroit",
  "Stanford University": "America/Los_Angeles", "University of California Berkeley": "America/Los_Angeles",
  "California Institute of Technology": "America/Los_Angeles", "University of California Los Angeles": "America/Los_Angeles",
  "University of Washington": "America/Los_Angeles", "University of California San Diego": "America/Los_Angeles",
  "University of Chicago": "America/Chicago", "University of Illinois Urbana-Champaign": "America/Chicago",
  "Washington University in St Louis": "America/Chicago",
  "University of Cambridge": "Europe/London", "University of Oxford": "Europe/London", "UCL": "Europe/London", "Imperial College London": "Europe/London",
  "Tsinghua University": "Asia/Shanghai", "Peking University": "Asia/Shanghai", "Zhejiang University": "Asia/Shanghai",
  "ETH Zurich": "Europe/Zurich", "University of Toronto": "America/Toronto", "National University of Singapore": "Asia/Singapore",
  "University of Tokyo": "Asia/Tokyo", "Université Paris Saclay": "Europe/Paris",
};
const COUNTRY_TZ = {
  "United States": "America/New_York", "United Kingdom": "Europe/London", "Canada": "America/Toronto", "China": "Asia/Shanghai",
  "Switzerland": "Europe/Zurich", "Singapore": "Asia/Singapore", "Japan": "Asia/Tokyo", "France": "Europe/Paris",
};
export const SAUDI_TZ = "Asia/Riyadh";
export const uniTz = (uni, country) => (uni && UNI_TZ[uni.en]) || (country && COUNTRY_TZ[country.en]) || "America/New_York";

const LOCALE = (lang) => (lang === "ar" ? "ar-SA-u-ca-gregory-nu-arab" : "en-GB");
export function clockAt(ms, tz, lang, withDate = true) {
  try {
    return new Intl.DateTimeFormat(LOCALE(lang), { ...(withDate ? { day: "numeric", month: "short" } : {}), hour: "numeric", minute: "2-digit", timeZone: tz }).format(ms);
  } catch { return ""; }
}
export function tzAbbr(ms, tz) {
  try {
    const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" }).formatToParts(ms).find((x) => x.type === "timeZoneName");
    return p ? p.value : "";
  } catch { return ""; }
}
