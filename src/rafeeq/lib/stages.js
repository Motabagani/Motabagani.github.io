/* ---- study stages --------------------------------------------------------
   A stage is a university you studied at under this scholarship. The one you
   are at now is "current"; a transfer leaves the old one "incomplete", an
   upgrade closes it as "complete". Until something changes there is exactly
   one stage: where the student is today.
   Kept free of UI imports so the native app can share it (through outcomes.js). */
const B2 = (ar, en) => ({ ar, en });
export const STAGE_STATUS = {
  current:    B2("الحالية", "Current"),
  incomplete: B2("غير مكتملة", "Incomplete"),
  complete:   B2("مكتملة", "Complete"),
  pending:    B2("قادمة", "Upcoming"),
  withdrawn:  B2("منسحب", "Withdrawn"),
  cancelled:  B2("ملغاة", "Cancelled"),
  dismissed:  B2("مفصول", "Dismissed"),
};
export function stagesOf(user, rec) {
  if (rec && rec.stages && rec.stages.length) return rec.stages;
  if (!user || !user.university) return [];
  return [{ uni: user.university, degree: user.degree || null, major: user.major || null, status: "current", from: "", to: "" }];
}
export const currentStage = (user, rec) => stagesOf(user, rec).find((s) => s.status === "current") || null;

/* The file's stages, split into the one running now and the ones behind it.
   An ended or closed file has no current one: graduating leaves the last place
   complete, an early end (a gap year, health) leaves it incomplete, and a
   withdrawal or cancelled decision, both before study starts, says so. Upcoming stages are not history yet, so they are left out. */
export function splitScholarships(stages, gates, scholarship) {
  const over = gates.closed || gates.ended;
  const grad = gates.ended && scholarship.endReason === "grad";
  let current = null;
  const past = [];
  (stages || []).forEach((st) => {
    if (st.status === "pending") return;
    if (st.status === "current") {
      if (!over) { current = st; return; }
      /* Withdrawing or a cancelled decision both come before study starts:
         nothing was studied, so it is not "incomplete" and has no end date. */
      if (gates.closed) { past.push({ ...st, status: scholarship.status === "cancelled" ? "cancelled" : "withdrawn", to: "" }); return; }
      const fired = gates.ended && scholarship.endReason === "dismissed";
      past.push({ ...st, status: grad ? "complete" : fired ? "dismissed" : "incomplete", to: st.to || scholarship.endedAt || "", why: scholarship.endReason || "" });
      return;
    }
    past.push(st);
  });
  return { current, past: past.reverse() };
}
