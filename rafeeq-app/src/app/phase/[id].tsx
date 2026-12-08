import { Icon } from '@/components/Icon';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Row, Txt, useUI, DetailHeader, goBack } from '@/components/ui';
import { Stepper } from '@/components/wizardKit';
import { PHASE_AUTO, PHASES, statusFor } from '@/content/journey';
import { PHASE_STEPS, type Dep, type StepCtx } from '@/content/phaseSteps';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { R, SP } from '@/theme/tokens';

export default function PhaseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, colors, progress, phaseStatus, phaseData, user, setPhaseField, submitPhase, approvePhase, runTask } = useRafeeq();
  const { tx } = useUI();
  const insets = useSafeAreaInsets();

  const index = PHASES.findIndex((p) => p.id === id);
  const phase = PHASES[index];
  const steps = (id && PHASE_STEPS[id]) || [];

  const [step, setStep] = useState(0);
  const [maxReached, setMaxReached] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);

  // All data for this phase, with the live setter bound to it.
  const data = (id && phaseData[id]) || {};
  const setData = (patch: any) => setPhaseField(id!, patch);

  // Dependents are gathered in phase 1 and reused by later phases (decision,
  // visa, travel), mirroring the web's shared wizard context.
  const ctx: StepCtx = useMemo(
    () => ({
      user: user!,
      award: user!.award,
      dependents: (phaseData.p1?.dependents || []) as Dep[],
      userName: lang === 'ar' ? user!.nameAr : user!.nameEn,
      runTask,
    }),
    [user, phaseData.p1?.dependents, lang, runTask],
  );

  if (!phase || !user?.award) return null;

  const journeyStatus = statusFor(index, progress); // approved | current | locked
  const ps = phaseStatus[id!]; // draft | submitted | approved (per-phase)
  const approved = journeyStatus === 'approved' || ps === 'approved';
  const submitted = ps === 'submitted';
  const locked = journeyStatus === 'locked' && !approved;

  const header = <DetailHeader title={t(phase.nameKey)} />;
  const scrollProps = {
    contentContainerStyle: { padding: SP.lg, paddingBottom: insets.bottom + SP.xxl, gap: SP.lg },
    keyboardShouldPersistTaps: 'handled' as const,
  };

  // ── Locked ────────────────────────────────────────────────────────────────
  if (locked) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <ScrollView {...scrollProps}>
          <View style={{ backgroundColor: colors.surface2, borderRadius: R.md, padding: SP.lg }}>
            <Row gap={SP.sm}>
              <Icon name="lock" size={18} color={colors.inkFaint} />
              <Txt size="sub" faint style={{ flex: 1 }}>{t('home.locked')}</Txt>
            </Row>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ── Approved: read-only reopen of the submitted record ──────────────────────
  if (approved) {
    const roCtx: StepCtx = { ...ctx, ro: true };
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <ScrollView {...scrollProps}>
          <Row gap={SP.sm}>
            <Icon name="check" size={22} color={colors.accent} />
            <Txt size="h2" weight="800" color={colors.accent} style={{ flex: 1 }}>{t('phase.status.approved')}</Txt>
          </Row>
          <Txt size="cap" faint>{t('phase.readonly')}</Txt>
          {steps.map((s, i) => (
            <View key={s.key} style={{ backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: R.md, padding: SP.md, gap: SP.sm }}>
              <Txt size="sub" weight="800">{i + 1}. {t(s.titleKey)}</Txt>
              {s.render({ t, tx, lang, colors, data, setData: () => {}, errors: [], ctx: roCtx })}
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  // ── Submitted (non-auto): under review, with a simulated approval ───────────
  if (submitted) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <ScrollView {...scrollProps}>
          <View style={{ backgroundColor: colors.amberSoft, borderRadius: R.md, padding: SP.lg, gap: SP.sm }}>
            <Row gap={SP.sm}>
              <Icon name="clock" size={20} color={colors.amber} />
              <Txt size="h2" weight="800" color={colors.amber} style={{ flex: 1 }}>{t('phase.submitted.title')}</Txt>
            </Row>
            <Txt size="sub" muted>{t('phase.submitted.body')}</Txt>
          </View>
          <Pressable
            onPress={() => runTask(t('busy.review'), () => approvePhase(id!), 1000).then(() => goBack())}
            style={{ borderWidth: 1, borderColor: colors.line, borderRadius: R.pill, paddingVertical: 15 }}>
            <Row gap={SP.xs} justify="center">
              <Icon name="seal" size={18} color={colors.ink} />
              <Txt weight="700">{t('phase.simulate')}</Txt>
            </Row>
          </Pressable>
          <Txt size="cap" faint center>{t('brand.disclaimer')}</Txt>
        </ScrollView>
      </View>
    );
  }

  // ── Active: the step wizard ─────────────────────────────────────────────────
  const cur = steps[step];
  const isLast = step === steps.length - 1;
  const auto = PHASE_AUTO[id!];

  const goNext = () => {
    const errs = cur.validate(data, ctx);
    setErrors(errs);
    if (errs.length) return;
    if (isLast) {
      // Auto phases are approved on submit → return to the journey to show it
      // advanced. Non-auto phases stay here and re-render as "under review".
      runTask(t(auto ? 'busy.review' : 'busy.submit'), () => submitPhase(id!), 900).then(() => {
        if (auto) goBack();
      });
      return;
    }
    const nx = step + 1;
    setStep(nx);
    setMaxReached((m) => Math.max(m, nx));
    setErrors([]);
  };

  const goPrev = () => {
    if (step > 0) {
      setStep(step - 1);
      setErrors([]);
    } else {
      goBack();
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 56}>
        <ScrollView {...scrollProps}>
          <Stepper total={steps.length} current={step} maxReached={maxReached} onGo={(i) => { setStep(i); setErrors([]); }} />

          <View style={{ gap: SP.sm }}>
            <View style={{ gap: 4 }}>
              <Txt size="title" weight="800">{t(cur.titleKey)}</Txt>
              <Txt size="cap" faint>{t('phase.step', { n: String(step + 1), total: String(steps.length) })}</Txt>
            </View>
            <Txt size="sub" muted>{t(cur.subKey)}</Txt>
          </View>

          {errors.length > 0 && (
            <Row gap={SP.xs} style={{ backgroundColor: colors.redSoft, borderRadius: R.sm, padding: SP.sm }}>
              <Icon name="alert" size={16} color={colors.red} />
              <Txt size="cap" color={colors.red} weight="600" style={{ flex: 1 }}>{t(cur.errToast || 'err.check')}</Txt>
            </Row>
          )}

          {cur.render({ t, tx, lang, colors, data, setData, errors, ctx })}
        </ScrollView>

        <Row gap={SP.sm} style={{ padding: SP.md, paddingBottom: insets.bottom + SP.sm, borderTopWidth: 1, borderTopColor: colors.lineSoft }}>
          <Pressable onPress={goPrev} style={{ flex: 1, height: 50, paddingHorizontal: SP.md, borderRadius: R.pill, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
            <Txt weight="700" center fit>{step > 0 ? t('phase.back') : t('phase.backhome')}</Txt>
          </Pressable>
          <Pressable onPress={goNext} style={{ flex: 2, height: 50, paddingHorizontal: SP.md, borderRadius: R.pill, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Txt weight="700" color={colors.onAccent} center fit>{isLast ? t(auto ? 'phase.submit.auto' : 'phase.submit') : t('phase.next')}</Txt>
          </Pressable>
        </Row>
      </KeyboardAvoidingView>
    </View>
  );
}
