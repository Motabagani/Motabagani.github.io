// A new request for any service, as a four-step wizard. The content is the
// website's ServicePage, section for section, from the same catalogue:
//   1. What this request does: the brief, what to have ready, what approval
//      does, and the stages it goes through after you submit.
//   2. Details: the service's fields, only those the chosen type needs.
//   3. Attachments: the documents it asks for, plus any additional ones.
//   4. Review and send: what you entered, the declaration, submit.
import { Icon } from '@/components/Icon';
import { HoldButton } from '@/components/HoldButton';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ServiceField, type FieldCtx } from '@/components/serviceFields';
import { Btn, Card, IconBadge, Row, Txt, useUI, DetailHeader, goBack } from '@/components/ui';
import { Agree, DocSlot, Stepper } from '@/components/wizardKit';
import {
  THEN,
  TERMS,
  STAGE,
  bankFields,
  displayValue,
  flowOf,
  gatesFor,
  openDuplicate,
  svcById,
  svcWhyLocked,
  validateRequest,
  visibleFields,
  visibleFiles,
  webReqs,
  webUser,
  type FieldDef,
  type WebService,
} from '@/content/catalog';
import { PHASES, statusFor } from '@/content/journey';
import { serviceById } from '@/content/services';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { R, SP } from '@/theme/tokens';

type Errs = Record<string, any>;
const STEPS = 4;

// Where a "this is already done" notice sends the student, in app routes.
const appPath = (p: string) => {
  if (p === 'travel') return '/phase/pt';
  if (p === 'files') return '/files';
  if (p.startsWith('services/')) return `/service/${p.slice(9)}`;
  return '/';
};

export default function ServiceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const svc = svcById(String(id));
  const meta = serviceById(String(id));
  const { lang, colors } = useRafeeq();
  if (!svc || !meta) return null;
  if (svc.route || svc.view) return <ViewOnly svc={svc} lang={lang} colors={colors} />;
  return <ServiceWizard svc={svc} icon={meta.icon} />;
}

function ViewOnly({ svc, lang, colors }: { svc: WebService; lang: 'ar' | 'en'; colors: any }) {
  const { tx } = useUI();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <DetailHeader title={svc.name[lang]} />
      <ScrollView contentContainerStyle={{ padding: SP.lg, gap: SP.lg }}>
        <Txt size="sub" muted>{svc.desc[lang]}</Txt>
      </ScrollView>
    </View>
  );
}

function ServiceWizard({ svc, icon }: { svc: WebService; icon: any }) {
  const { lang, colors, t, user, progress, phaseData, phaseStatus, docs, requests, submitRequest, runTask, rec, record } = useRafeeq();
  const { tx, isRTL } = useUI();
  const insets = useSafeAreaInsets();
  const ar = lang === 'ar';

  const u = useMemo(() => webUser(user!), [user]);
  const reqs = useMemo(() => webReqs(requests), [requests]);
  const gates = gatesFor(progress, PHASES.length);
  // The record as the web derives it: open terms, the current stage and its
  // plan, and a transfer still waiting on the student.
  const { openTerms, currentPlan, transfer, stages, semesters, current } = record;
  const stage = current;

  // What is already on file fills the form, as on the web (init + prefill),
  // and the study stage is the current university.
  const [values, setValues] = useState<Record<string, any>>(() => {
    const v = { ...(svc.init ? svc.init(u) : {}), ...(svc.prefill ? svc.prefill({ currentPlan, openTerms, transfer }) : {}) };
    if ((svc.fields || []).some((f) => f.type === 'stage') && stage) v.stage = { ar: stage.uni.ar, en: stage.uni.en, deg: stage.degree?.en || '' };
    return v;
  });
  const [files, setFiles] = useState<Record<string, string>>({});
  const [more, setMore] = useState<string[]>([]);
  const [errs, setErrs] = useState<Errs>({});
  const [agree, setAgree] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [step, setStep] = useState(0);
  const [maxReached, setMaxReached] = useState(0);
  const [banner, setBanner] = useState('');

  const fields = visibleFields(svc, values);
  const fileDefs = visibleFiles(svc, values);
  const needed = fileDefs.filter((f) => !f.opt);
  const flow = flowOf(svc, values);
  const lock = svcWhyLocked(svc, gates);

  const statuses = Object.fromEntries(PHASES.map((p, i) => [p.id, statusFor(i, progress) === 'approved' ? 'approved' : phaseStatus[p.id] || '']));
  const done = svc.block ? svc.block(values, { statuses, data: phaseData, docs, transfer: rec.transfer || null }) : null;
  const dup = openDuplicate(svc, values, reqs);
  const busyTypes = reqs.filter((r) => r.svc === svc.id && r.status === 'review').map((r) => r.values.type).filter(Boolean);

  const ctx: FieldCtx = {
    user: u,
    gates,
    svc,
    dependents: (phaseData.p1?.dependents || []) as { id: number; name: string }[],
    reqs,
    busyTypes,
    openTerms,
    semesters,
    stages,
    transfer,
    currentPlan,
    stage,
    titleOf: (r) => svcById(r.svc)?.name[lang] || '',
  };

  const setValue = (k: string, v: any) => {
    setValues((cur) => ({ ...cur, [k]: v }));
    setErrs((e) => {
      if (!e[k]) return e;
      const n = { ...e };
      delete n[k];
      return n;
    });
  };
  const setFile = (k: string, v: string | null) => {
    setFiles((cur) => {
      const n = { ...cur };
      if (v) n[k] = v;
      else delete n[k];
      return n;
    });
    setErrs((e) => {
      const n = { ...e };
      delete n['file:' + k];
      return n;
    });
  };

  const header = <DetailHeader title={svc.name[lang]} />;

  if (lock) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <ScrollView contentContainerStyle={{ padding: SP.lg, gap: SP.lg }}>
          <Txt size="sub" muted>{svc.desc[lang]}</Txt>
          <View style={{ backgroundColor: colors.surface2, borderRadius: R.md, padding: SP.lg, gap: SP.sm, alignItems: 'center' }}>
            <Icon name="lock" size={26} color={colors.inkFaint} />
            <Txt weight="700" center>{lock[lang]}</Txt>
            <Txt size="sub" muted center>{tx('تُفتح الخدمات تدريجيًا مع تقدّمك في رحلة الالتحاق.', 'Services open as you move through your journey.')}</Txt>
          </View>
          <Btn label={tx('العودة لرحلتي', 'Back to my journey')} onPress={() => router.navigate('/')} />
        </ScrollView>
      </View>
    );
  }

  // Each step checks only its own part; the last step checks everything.
  const check = (s: number): Errs => {
    const all = validateRequest(svc, values, files, { reqs, stages, semesters, currentPlan });
    if (s === 1) return Object.fromEntries(Object.entries(all).filter(([k]) => !k.startsWith('file:')));
    if (s === 2) return Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith('file:')));
    if (s === 3) return agree ? all : { ...all, _agree: 'req' };
    return {};
  };

  const submit = () => {
    if (dup) return setBanner(tx('لديك طلب مماثل قيد الإجراء', 'You already have this request in progress'));
    if (done) return setBanner(done.why[lang]);
    if (svc.unchanged && svc.unchanged(values, { currentPlan: null, user: u })) {
      return setBanner(tx('لم يتغيّر شيء بعد. عدّل ما يلزم ثم أرسل.', "Nothing has changed yet. Change what's needed, then send."));
    }
    const e = check(3);
    setErrs(e);
    const first = Object.keys(e).find((k) => k !== '_agree');
    if (first) {
      setBanner(tx('أكمل الحقول المظلّلة', 'Complete the highlighted fields'));
      setStep(first.startsWith('file:') ? 2 : 1);
      return;
    }
    if (e._agree) return setBanner(tx('أكّد الإقرار قبل الإرسال', 'Confirm the declaration before you send'));
    runTask(t('busy.submit'), () => submitRequest(svc.id, { values, files: { ...files, ...(more.length ? { more } : {}) } }), 900).then((req) =>
      router.replace(`/request/${req.id}`),
    );
  };

  const next = () => {
    setBanner('');
    if (step === STEPS - 1) return submit();
    const e = check(step);
    setErrs(e);
    if (Object.keys(e).length) return setBanner(tx('أكمل الحقول المظلّلة', 'Complete the highlighted fields'));
    const nx = step + 1;
    setStep(nx);
    setMaxReached((m) => Math.max(m, nx));
  };
  const prev = () => {
    setBanner('');
    if (step > 0) setStep(step - 1);
    else goBack();
  };

  const titles = [
    tx('ماذا يفعل هذا الطلب', 'What this request does'),
    tx('التفاصيل', 'Details'),
    tx('المرفقات', 'Attachments'),
    tx('المراجعة والإرسال', 'Review and send'),
  ];

  // The summary on the last step: the web's "What you sent" rows.
  const summary = fields
    .filter((f) => !['sec', 'info', 'calc', 'note'].includes(f.type))
    .flatMap((f): [FieldDef, string][] =>
      f.type === 'bank'
        ? bankFields(values.country).map((b) => [
            { k: b.k, type: 'text', label: b.label } as FieldDef,
            b.kind === 'select' ? (b.opts || []).find((o) => o.v === values[b.k])?.[lang] || '' : String(values[b.k] || ''),
          ])
        : [[f, displayValue(f, values, lang, ctx)]],
    )
    .filter(([, v]) => v);
  const attached = [
    ...fileDefs.filter((f) => files[f.k]).map((f) => ({ k: f.k, label: f.label[lang], name: files[f.k] })),
    ...more.map((name, i) => ({ k: 'more' + i, label: tx('مستند إضافي', 'Additional document'), name })),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 56}>
        <ScrollView contentContainerStyle={{ padding: SP.lg, paddingBottom: insets.bottom + SP.xxl, gap: SP.lg }} keyboardShouldPersistTaps="handled">
          <Stepper total={STEPS} current={step} maxReached={maxReached} onGo={(i) => { setBanner(''); setStep(i); }} />
          <View style={{ gap: 4 }}>
            <Txt size="title" weight="800">{titles[step]}</Txt>
            <Txt size="cap" faint>{t('phase.step', { n: String(step + 1), total: String(STEPS) })}</Txt>
          </View>

          {banner ? (
            <Row gap={SP.xs} style={{ backgroundColor: colors.redSoft, borderRadius: R.sm, padding: SP.sm }}>
              <Icon name="alert" size={16} color={colors.red} />
              <Txt size="cap" color={colors.red} weight="600" style={{ flex: 1 }}>{banner}</Txt>
            </Row>
          ) : null}

          {step === 0 && (
            <>
              <Row gap={SP.md} align="flex-start">
                <IconBadge icon={icon} size={48} />
                <Txt size="sub" muted style={{ flex: 1 }}>{svc.desc[lang]}</Txt>
              </Row>
              {svc.warn && (
                <Row gap={SP.sm} align="flex-start" style={{ backgroundColor: colors.redSoft, borderRadius: R.sm, padding: SP.md }}>
                  <Icon name="alert" size={18} color={colors.red} />
                  <Txt size="sub" color={colors.red} weight="600" style={{ flex: 1 }}>{svc.warn[lang]}</Txt>
                </Row>
              )}
              <Card style={{ gap: SP.sm }}>
                {(svc.what || [svc.desc]).map((w, i) => (
                  <Row key={i} gap={SP.sm} align="flex-start">
                    <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: colors.accent, marginTop: 8 }} />
                    <Txt size="sub" style={{ flex: 1 }}>{w[lang]}</Txt>
                  </Row>
                ))}
                {needed.length > 0 && (
                  <View style={{ gap: 6, marginTop: SP.xs }}>
                    <Txt size="sub" weight="700">{tx('جهّز قبل أن تبدأ', 'Have these ready')}</Txt>
                    {needed.map((f) => (
                      <Row key={f.k} gap={SP.xs}>
                        <Icon name="paperclip" size={14} color={colors.inkSoft} />
                        <Txt size="sub" muted style={{ flex: 1 }}>{f.label[lang]}</Txt>
                      </Row>
                    ))}
                  </View>
                )}
                {THEN[svc.id] && (
                  <Row gap={SP.xs} align="flex-start" style={{ marginTop: SP.xs }}>
                    <Icon name="check" size={15} color={colors.accent} />
                    <Txt size="sub" style={{ flex: 1 }}>
                      <Txt size="sub" weight="700">{tx('عند الاعتماد: ', 'On approval: ')}</Txt>
                      {THEN[svc.id][lang]}
                    </Txt>
                  </Row>
                )}
              </Card>
              <View style={{ gap: SP.sm }}>
                <Txt size="sub" weight="700">{tx('مراحل الطلب بعد الإرسال', 'Where it goes after you submit')}</Txt>
                <Card>
                  {flow.map((k, i) => (
                    <Row key={k} gap={SP.md} style={{ paddingVertical: 6 }}>
                      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: i === 0 ? colors.accent : colors.lineSoft, alignItems: 'center', justifyContent: 'center' }}>
                        <Txt size="cap" weight="800" color={i === 0 ? colors.onAccent : colors.inkFaint}>{i + 1}</Txt>
                      </View>
                      <Txt size="sub" weight={i === 0 ? '700' : '400'} style={{ flex: 1 }}>{STAGE[k]?.[lang] ?? k}</Txt>
                    </Row>
                  ))}
                </Card>
              </View>
              {dup && (
                <Notice
                  icon="clock"
                  title={tx('لديك طلب مماثل قيد الإجراء', 'You already have this request in progress')}
                  body={tx(`لا يمكن تقديم طلبين من النوع نفسه في وقت واحد. تابِع الطلب ${dup.ref} أو اسحبه أولًا.`, `Two requests of the same kind can't be open at once. Follow ${dup.ref}, or withdraw it first.`)}
                  action={tx('افتح الطلب', 'Open the request')}
                  onAction={() => router.push(`/request/${dup.id}`)}
                />
              )}
              {done && (
                <Notice icon="check" title={tx('هذا منجز مسبقًا', 'This is already done')} body={done.why[lang]} action={tx('اذهب إليه', 'Take me there')} onAction={() => router.push(appPath(done.path) as any)} />
              )}
            </>
          )}

          {step === 1 && (
            <View style={{ gap: SP.lg }}>
              {fields.map((f, i) => (
                <ServiceField key={f.k || 's' + i} f={f} values={values} setValue={setValue} err={errs[f.k]} ctx={ctx} />
              ))}
            </View>
          )}

          {step === 2 && (
            <View style={{ gap: SP.md }}>
              {fileDefs.length === 0 && <Txt size="sub" muted>{tx('لا يطلب هذا الطلب مرفقات، ويمكنك إضافة ما يدعمه.', "This request doesn't need attachments. You can add anything that supports it.")}</Txt>}
              {fileDefs.map((f) => (
                <View key={f.k} style={{ gap: 4 }}>
                  <DocSlot label={f.label[lang]} value={files[f.k] || null} onPick={(v) => setFile(f.k, v)} required={!f.opt} error={!!errs['file:' + f.k]} />
                  <Txt size="cap" faint style={{ textAlign: isRTL ? 'right' : 'left' }}>
                    {(f.hint ? f.hint[lang] + '. ' : '') + (f.opt ? tx('اختياري، PDF أو صورة', 'Optional, PDF or image') : tx('مطلوب، PDF أو صورة', 'Required, PDF or image'))}
                  </Txt>
                  {errs['file:' + f.k] ? <Txt size="cap" color={colors.red} weight="600">{tx('هذا الحقل مطلوب', 'This is required')}</Txt> : null}
                </View>
              ))}
              <View style={{ gap: SP.sm, marginTop: SP.sm }}>
                <Txt size="sub" weight="700">{tx('مستندات إضافية', 'Additional documents')}</Txt>
                {more.map((name, i) => (
                  <DocSlot key={i} label={name} value={name} onPick={(v) => { if (!v) setMore((m) => m.filter((_, j) => j !== i)); }} />
                ))}
                <DocSlot label={tx('أضف مستندًا', 'Add a document')} value={null} onPick={(v) => { if (v) setMore((m) => [...m, v]); }} />
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={{ gap: SP.lg }}>
              <Card style={{ gap: SP.md }}>
                <Txt size="sub" weight="800">{tx('ما سترسله', "What you're sending")}</Txt>
                {summary.map(([f, val]) => (
                  <View key={f.k} style={{ gap: 2 }}>
                    <Txt size="cap" faint>{f.label[lang]}</Txt>
                    <Txt size="sub" weight="600" style={f.ltr || ['date', 'num', 'money'].includes(f.type) ? { writingDirection: 'ltr', textAlign: isRTL ? 'right' : 'left' } : undefined}>{val}</Txt>
                  </View>
                ))}
                {attached.length > 0 && (
                  <View style={{ gap: 6 }}>
                    <Txt size="cap" faint>{tx('المرفقات', 'Attachments')}</Txt>
                    {attached.map((a) => (
                      <Row key={a.k} gap={SP.xs}>
                        <Icon name="paperclip" size={14} color={colors.inkSoft} />
                        <Txt size="sub" style={{ flex: 1 }}>{a.label}</Txt>
                      </Row>
                    ))}
                  </View>
                )}
                <Pressable onPress={() => setStep(1)} hitSlop={6}>
                  <Txt size="sub" weight="700" color={colors.accent}>{tx('تعديل التفاصيل', 'Edit the details')}</Txt>
                </Pressable>
              </Card>

              <View style={{ borderWidth: 1, borderColor: errs._agree ? colors.red : colors.line, borderRadius: R.md, padding: SP.md, gap: SP.sm }}>
                <Agree
                  checked={agree}
                  onToggle={() => {
                    setAgree((a) => !a);
                    setErrs((e) => { const n = { ...e }; delete n._agree; return n; });
                  }}
                  label={tx(
                    'أقرّ بأن البيانات التي أدخلتها صحيحة، وألتزم بأنظمة الابتعاث وتعليمات الملحقية الثقافية.',
                    "I confirm the details I entered are true, and that I will follow the scholarship regulations and the Cultural Mission's instructions.",
                  )}
                />
                <Pressable onPress={() => setShowTerms((s) => !s)} hitSlop={6}>
                  <Txt size="sub" weight="700" color={colors.accent}>{tx('نص الشروط والأحكام كاملًا', 'Read the full terms')}</Txt>
                </Pressable>
                {showTerms && (
                  <View style={{ gap: SP.xs }}>
                    {TERMS.map((x, i) => (
                      <Txt key={i} size="cap" muted>{(ar ? String(i + 1).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]) : i + 1) + '. ' + x[lang]}</Txt>
                    ))}
                  </View>
                )}
              </View>
            </View>
          )}
        </ScrollView>

        <Row gap={SP.sm} style={{ padding: SP.md, paddingBottom: insets.bottom + SP.sm, borderTopWidth: 1, borderTopColor: colors.lineSoft }}>
          <Pressable onPress={prev} style={{ flex: 1, height: 50, paddingHorizontal: SP.md, borderRadius: R.pill, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
            <Txt weight="700" center fit>{step > 0 ? t('phase.back') : tx('إلغاء', 'Cancel')}</Txt>
          </Pressable>
          {/* Withdrawing, cancelling a decision or ending study can't be taken
              back, so that last step is held; every other submit is a tap. */}
          {step === STEPS - 1 && svc.danger ? (
            <View style={{ flex: 2 }}>
              <HoldButton tone="solid" height={50} icon="flag" label={tx('اضغط مطوّلًا للإرسال', 'Hold to submit')} onConfirm={next} />
            </View>
          ) : (
            <Pressable
              onPress={next}
              style={{ flex: 2, height: 50, paddingHorizontal: SP.md, borderRadius: R.pill, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Txt weight="700" color={colors.onAccent} center fit>{step === STEPS - 1 ? tx('إرسال الطلب', 'Submit request') : t('phase.next')}</Txt>
            </Pressable>
          )}
        </Row>
      </KeyboardAvoidingView>
    </View>
  );
}

function Notice({ icon, title, body, action, onAction }: { icon: 'clock' | 'check'; title: string; body: string; action: string; onAction: () => void }) {
  const { colors } = useUI();
  return (
    <View style={{ backgroundColor: colors.amberSoft, borderRadius: R.md, padding: SP.md, gap: SP.sm }}>
      <Row gap={SP.sm} align="flex-start">
        <Icon name={icon} size={18} color={colors.amber} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size="sub" weight="800">{title}</Txt>
          <Txt size="sub" muted>{body}</Txt>
        </View>
      </Row>
      <Btn label={action} variant="ghost" onPress={onAction} />
    </View>
  );
}
