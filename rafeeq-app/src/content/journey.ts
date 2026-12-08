// The boarding journey: the six phases in order, each with a short summary of
// what happens in it. Labels come from the shared string dictionary (keyed here,
// resolved with t()). Icons match the web registry.
import type { IconName } from '@/components/Icon';

export type Bi = { ar: string; en: string };
export type PhaseStatus = 'approved' | 'current' | 'locked';

export type Phase = {
  id: string;
  code: string;
  nameKey: string;
  whereKey: string;
  icon: IconName;
  steps: Bi[]; // what you actually do in this phase
};

export const PHASES: Phase[] = [
  {
    id: 'p1', code: 'PRP', nameKey: 'phase.1.name', whereKey: 'phase.1.where', icon: 'doc',
    steps: [
      { ar: 'راجِع بياناتك الشخصية وأكّد صحتها', en: 'Review your personal details and confirm them' },
      { ar: 'أضف بياناتك البنكية لاستلام المخصص', en: 'Add your bank details to receive the allowance' },
      { ar: 'اعتمد قبولك في البعثة', en: 'Accept your place on the scholarship' },
    ],
  },
  {
    id: 'dec', code: 'DEC', nameKey: 'phase.dec.name', whereKey: 'phase.dec.where', icon: 'seal',
    steps: [
      { ar: 'صدر قرار ابتعاثك رسميًا', en: 'Your scholarship decision is issued officially' },
      { ar: 'حمّل نسخة القرار من مستنداتك', en: 'Download the decision from your documents' },
    ],
  },
  {
    id: 'ltr', code: 'LTR', nameKey: 'phase.ltr.name', whereKey: 'phase.ltr.where', icon: 'doc',
    steps: [
      { ar: 'اطلب خطاب التعريف للجامعة', en: 'Request the definition letter for your university' },
      { ar: 'راجِع الضمان المالي للقبول', en: 'Review the admission financial guarantee' },
      { ar: 'تصدر المستندات وتُحفظ في ملفك', en: 'The documents issue and are saved to your file' },
    ],
  },
  {
    id: 'p2', code: 'VSA', nameKey: 'phase.visa.name', whereKey: 'phase.visa.where', icon: 'doc',
    steps: [
      { ar: 'حدِّث بيانات تأشيرتك في ملفك', en: 'Update your visa details on your file' },
      { ar: 'تُراجَع بياناتك قبل حجز السفر', en: 'Your details are reviewed before travel booking' },
    ],
  },
  {
    id: 'pt', code: 'TRV', nameKey: 'phase.t.name', whereKey: 'phase.t.where', icon: 'plane',
    steps: [
      { ar: 'اطلب تذاكر السفر', en: 'Request your travel tickets' },
      { ar: 'تُحجز رحلتك مع الخطوط السعودية', en: 'Your flight is booked with Saudia' },
      { ar: 'أكّد موعد المغادرة', en: 'Confirm your departure date' },
    ],
  },
  {
    id: 'p3', code: 'ARV', nameKey: 'phase.3.name', whereKey: 'phase.3.where', icon: 'cap',
    steps: [
      { ar: 'سجّل وصولك لبلد الدراسة', en: 'Register your arrival in your study country' },
      { ar: 'باشر الدراسة ويبدأ مخصصك الشهري', en: 'Start your studies and your monthly stipend begins' },
    ],
  },
];

// Phases that clear on submit; the rest go to "under review" and need a
// (simulated) approval. Lives here, not in phaseSteps, so the provider can read
// it without importing the UI-heavy step file (that made a require cycle).
export const PHASE_AUTO: Record<string, boolean> = {
  p1: false,
  dec: true,
  ltr: true,
  p2: true,
  pt: true,
  p3: false,
};

export function statusFor(index: number, progress: number): PhaseStatus {
  if (index < progress) return 'approved';
  if (index === progress) return 'current';
  return 'locked';
}
