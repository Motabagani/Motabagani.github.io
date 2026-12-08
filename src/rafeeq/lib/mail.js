import { TICKET_KINDS } from "../data/tickets.js";
import { moiPassport } from "./passport.js";
import { isoToDmy } from "./dates.js";

export const SAUDIA_MAIL = "studentscare@saudia.com";

export function saudiaMailBody(user, d, ctx, lang) {
  const kind = TICKET_KINDS.find(x => x.k === (d.ticketKind || "initial")) || TICKET_KINDS[0];
  const L = [];
  L.push("Scholarship ticket issuance request");
  L.push("");
  L.push("Request number:     " + (d.reqNo || ""));
  L.push("Ticket type:        " + kind.en);
  L.push("Name (Arabic):      " + (user.name.ar || ""));
  L.push("Name (English):     " + (user.name.en || ""));
  if (user.national_id) L.push("National ID:        " + user.national_id);
  L.push("Passport number:    " + moiPassport("self"));
  L.push("Approved travel date: " + (isoToDmy(d.date) || ""));
  L.push("OTB number:         " + (d.otb || ""));
  L.push("Route:              " + (d.from || "") + " \u2192 " + (d.to || "") + (d.flightNo ? "  (" + d.flightNo + ")" : ""));
  const now = (ctx.dependents || []).filter(x => (d.depNow || {})[x.id]);
  if (now.length) {
    L.push("Dependents on this booking:");
    now.forEach(x => L.push("  - " + x.name + "  (passport " + moiPassport("dep" + x.id) + ")"));
  }
  const later = (ctx.dependents || []).filter(x => !(d.depNow || {})[x.id]);
  if (later.length) L.push("Dependents to be booked separately: " + later.map(x => x.name).join(", "));
  if ((d.reqFiles || []).length) L.push("Attached: passport copy, " + d.reqFiles.join(", "));
  else L.push("Attached: passport copy");
  return L.join("\n");
}

/* A boarding-order number for an approved service ticket, stable per request. */
export const otbOf = (ref) => {
  let h = 11;
  for (const ch of String(ref || "")) h = (h * 37 + ch.charCodeAt(0)) % 1e8;
  return "OTB" + String(h).padStart(8, "0");
};

/* The email to Saudia for a ticket approved through the Travel tickets
   service: the same email as the onboarding ticket, built from the request. */
export function ticketMailBody(user, req, typeEn, companions) {
  const v = req.values || {};
  const L = [];
  L.push("Scholarship ticket issuance request");
  L.push("");
  L.push("Request number:     " + (req.ref || ""));
  L.push("Ticket type:        " + (typeEn || ""));
  L.push("Name (Arabic):      " + (user.name.ar || ""));
  L.push("Name (English):     " + (user.name.en || ""));
  if (user.national_id) L.push("National ID:        " + user.national_id);
  L.push("Passport number:    " + moiPassport("self"));
  L.push("Approved travel date: " + (isoToDmy(v.date) || ""));
  if (v.trip === "round" && v.back) L.push("Return date:        " + isoToDmy(v.back));
  L.push("OTB number:         " + otbOf(req.ref));
  L.push("Route:              " + (v.from || "") + " \u2192 " + (v.to || "") + (v.trip === "round" ? " (return)" : " (one way)"));
  if ((companions || []).length) {
    L.push("Dependents on this booking:");
    companions.forEach((x) => L.push("  - " + x.name + "  (passport " + moiPassport("dep" + x.id) + ")"));
  }
  L.push("Contact number:     " + (v.phone || ""));
  L.push("Attached: passport copy" + ((companions || []).length ? ", dependents' passport copies" : ""));
  return L.join("\n");
}
