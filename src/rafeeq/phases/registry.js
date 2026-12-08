import { IC } from "../ui/Icon.jsx";
import { P1_STEPS } from "./prp.jsx";
import { P2_STEPS, PT_STEPS } from "./vsa.jsx";
import { P3_STEPS } from "./arv.jsx";
import { LETTER_STEPS, GUARANTEE_STEPS, DECISION_STEPS } from "./safeer.jsx";

// The journey mirrors the real Safeer onboarding for a nominated student:
// accept & file → official letters (تعريف) → admission financial guarantee →
// scholarship decision (قرار الابتعاث) → travel ticket → commence study.
// Safeer has no "visa" step (the visa is done at the embassy), so there isn't
// one here either — the letters phase guides it instead.
export const PHASES = [
  // `auto: true` — the document stages are accepted instantly on submit (no
  // human review), but only ever reachable once step 1 (accept) is approved,
  // since each stays locked until the previous is approved. The academic
  // financial guarantee is the exception: it needs review of specific courses.
  { id: "p1",  code: "PRP", nameKey: "phase.1.name",   whereKey: "phase.1.where",   icon: IC.doc,   steps: P1_STEPS },
  // The scholarship decision comes first — it's the formal basis everything else
  // flows from. Then the documents stage: the letters (تعريف) and the admission
  // financial guarantee are all paperwork you present for admission and the visa,
  // so they're one stage — choose your letters, review your guarantee, both issue.
  { id: "dec", code: "DEC", nameKey: "phase.dec.name", whereKey: "phase.dec.where", icon: IC.seal,  steps: DECISION_STEPS,  auto: true },
  { id: "ltr", code: "LTR", nameKey: "phase.ltr.name", whereKey: "phase.ltr.where", icon: IC.doc,   steps: [...LETTER_STEPS, ...GUARANTEE_STEPS], auto: true },
  // Visa — an "update your info" request guided toward your visa details. Your
  // information is reviewed and updated on the file before you book travel.
  { id: "p2",  code: "VSA", nameKey: "phase.visa.name", whereKey: "phase.visa.where", icon: IC.doc, steps: P2_STEPS, auto: true },
  { id: "pt",  code: "TRV", nameKey: "phase.t.name",   whereKey: "phase.t.where",   icon: IC.plane, steps: PT_STEPS, auto: true },
  { id: "p3",  code: "ARV", nameKey: "phase.3.name",   whereKey: "phase.3.where",   icon: IC.cap,   steps: P3_STEPS },
];
