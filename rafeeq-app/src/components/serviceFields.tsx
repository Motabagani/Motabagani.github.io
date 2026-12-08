// One control for every field type the web's service catalogue describes.
// The native counterpart of the website's ui/FormFields.jsx: same field
// types, same stored values, same empty states, laid out for a phone.
import { FrameSheet, IN_FRAME } from '@/components/DeviceChrome';
import { Icon } from '@/components/Icon';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Btn, Row, Txt, useUI } from '@/components/ui';
import { PeriodCourses } from '@/content/phaseSteps';
import { Choice, DateField, RecordRows, TextField } from '@/components/wizardKit';
import {
  airportOpts,
  bankFields,
  count,
  countryOpts,
  digitsOnly,
  errText,
  gradeOptions,
  hijriLabel,
  majorField,
  majorFieldOpts,
  majorOpts,
  optionLocked,
  optionsOf,
  spanLabel,
  uniOpts,
  unisFor,
  type FieldDef,
  type Gates,
  type PickOpt,
  type WebService,
} from '@/content/catalog';
import { STAGE_STATUS, transferSteps, type Registered, type Semester, type StudyStage, type TransferProgress } from '@/content/record';
import { inputFont } from '@/theme/fonts';
import { FS, R, SP } from '@/theme/tokens';

export type FieldCtx = {
  user: any;
  gates: Gates;
  svc: WebService;
  dependents: { id: number | string; name: string }[];
  reqs: { id: string; svc: string; ref: string; status: string; values: any }[];
  busyTypes: string[];
  openTerms: Registered[];
  // The record (content/record.ts): every semester on file, every stage, a
  // transfer that waits, and the current stage's plan.
  semesters: Semester[];
  stages: StudyStage[];
  transfer: TransferProgress;
  currentPlan: any;
  stage: StudyStage | null;
  titleOf: (r: any) => string;
};

const isoToday = () => {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
};
const fromIso = (s?: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : undefined;
};

// Label row: the name, a red star when required, "optional" otherwise.
function Label({ f }: { f: FieldDef }) {
  const { colors, lang, tx } = useUI();
  return (
    <Row gap={6}>
      <Txt size="sub" weight="600" style={{ flexShrink: 1 }}>{f.label[lang]}</Txt>
      {f.opt ? <Txt size="cap" faint>{tx('اختياري', 'optional')}</Txt> : <Txt size="sub" color={colors.red} weight="700">*</Txt>}
    </Row>
  );
}
function Wrap({ f, err, children }: { f: FieldDef; err?: any; children: React.ReactNode }) {
  const { colors, lang, isRTL } = useUI();
  return (
    <View style={{ gap: 6 }}>
      <Label f={f} />
      {children}
      {f.help && !err ? <Txt size="cap" faint style={{ textAlign: isRTL ? 'right' : 'left' }}>{f.help[lang]}</Txt> : null}
      {err ? <Txt size="cap" color={colors.red} weight="600" style={{ textAlign: isRTL ? 'right' : 'left' }}>{errText(err, lang)}</Txt> : null}
    </View>
  );
}
// The grey box the web uses for "nothing to choose from yet".
function None({ children }: { children: string }) {
  const { colors } = useUI();
  return (
    <View style={{ backgroundColor: colors.surface2, borderRadius: R.sm, padding: SP.md }}>
      <Txt size="sub" muted>{children}</Txt>
    </View>
  );
}

// A full-height sheet with a search box over a long list (countries,
// universities, majors, airports, long selects, grades).
export function SearchSheet({
  open,
  title,
  options,
  onPick,
  onClose,
  allowFree,
  searchable = true,
}: {
  open: boolean;
  title: string;
  options: PickOpt[];
  onPick: (v: string) => void;
  onClose: () => void;
  allowFree?: boolean;
  searchable?: boolean;
}) {
  const { colors, tx, isRTL, scheme } = useUI();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const list = useMemo(() => (query ? options.filter((o) => o.hay.includes(query) || o.label.toLowerCase().includes(query)) : options), [options, query]);
  const close = () => {
    setQ('');
    onClose();
  };
  const pick = (v: string) => {
    setQ('');
    onPick(v);
  };
  return (
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" transparent={IN_FRAME} onRequestClose={close}>
      <FrameSheet dark={scheme !== 'light'} onClose={close}>
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: IN_FRAME ? SP.lg : SP.md }}>
        <Row justify="space-between" style={{ paddingHorizontal: SP.lg, paddingBottom: SP.sm }}>
          <Txt size="h2" weight="800" style={{ flex: 1 }}>{title}</Txt>
          <Pressable onPress={close} hitSlop={10}>
            <Txt weight="700" color={colors.accent}>{tx('إغلاق', 'Close')}</Txt>
          </Pressable>
        </Row>
        {searchable && (
          <View style={{ paddingHorizontal: SP.lg, paddingBottom: SP.sm }}>
            <Row gap={SP.sm} style={{ backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: R.pill, paddingHorizontal: SP.md, height: 46 }}>
              <Icon name="search" size={18} color={colors.inkFaint} />
              <TextInput
                value={q}
                onChangeText={setQ}
                autoFocus
                autoCorrect={false}
                placeholder={tx('ابحث', 'Search')}
                placeholderTextColor={colors.inkFaint}
                style={{ flex: 1, color: colors.ink, fontSize: FS.body, fontFamily: inputFont(), textAlign: isRTL ? 'right' : 'left' }}
              />
            </Row>
          </View>
        )}
        <FlatList
          data={list}
          keyExtractor={(o) => o.v}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: SP.lg, paddingBottom: insets.bottom + SP.xl }}
          ListHeaderComponent={
            allowFree && q.trim() && !list.some((o) => o.label.toLowerCase() === query) ? (
              <Pressable onPress={() => pick(q.trim())} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.lineSoft }}>
                <Txt weight="700" color={colors.accent}>{tx(`استخدم «${q.trim()}»`, `Use “${q.trim()}”`)}</Txt>
              </Pressable>
            ) : undefined
          }
          ListEmptyComponent={!allowFree ? <Txt muted style={{ paddingVertical: SP.lg }}>{tx('لا نتائج', 'No matches')}</Txt> : undefined}
          renderItem={({ item }) => (
            <Pressable onPress={() => pick(item.v)} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.lineSoft }}>
              <Txt weight="600">{item.label}</Txt>
              {item.sub ? <Txt size="cap" faint>{item.sub}</Txt> : null}
            </Pressable>
          )}
        />
      </View>
      </FrameSheet>
    </Modal>
  );
}

// A field-looking button that opens a SearchSheet. Also used by the phase steps.
export function PickButton({
  value,
  shown,
  placeholder,
  title,
  options,
  onPick,
  invalid,
  allowFree,
  searchable,
  disabled,
}: {
  value: string;
  shown?: string;
  placeholder: string;
  title: string;
  options: PickOpt[];
  onPick: (v: string) => void;
  invalid?: boolean;
  allowFree?: boolean;
  searchable?: boolean;
  disabled?: boolean;
}) {
  const { colors } = useUI();
  const [open, setOpen] = useState(false);
  const label = shown ?? options.find((o) => o.v === value)?.label ?? value;
  return (
    <>
      <Pressable
        onPress={disabled ? undefined : () => setOpen(true)}
        style={{ opacity: disabled ? 0.6 : 1, backgroundColor: colors.surface, borderColor: invalid ? colors.red : colors.line, borderWidth: 1, borderRadius: R.sm, paddingHorizontal: SP.md, minHeight: 46, justifyContent: 'center' }}>
        <Row gap={SP.sm}>
          <Txt color={label ? colors.ink : colors.inkFaint} style={{ flex: 1 }} numberOfLines={1}>{label || placeholder}</Txt>
          {!disabled && <Icon name="down" size={18} color={colors.inkFaint} />}
        </Row>
      </Pressable>
      <SearchSheet
        open={open}
        title={title}
        options={options}
        allowFree={allowFree}
        searchable={searchable}
        onClose={() => setOpen(false)}
        onPick={(v) => {
          setOpen(false);
          onPick(v);
        }}
      />
    </>
  );
}

// A tappable option card (request types): name, description, lock or busy note.
function OptionCard({ title, desc, on, locked, note, onPress }: { title: string; desc?: string; on: boolean; locked?: boolean; note?: { icon: 'lock' | 'clock'; text: string }; onPress: () => void }) {
  const { colors } = useUI();
  return (
    <Pressable
      onPress={locked ? undefined : onPress}
      style={{
        borderWidth: 1,
        borderColor: on ? colors.accent : colors.line,
        backgroundColor: on ? colors.accentSoft : colors.surface,
        borderRadius: R.sm,
        padding: SP.md,
        opacity: locked ? 0.55 : 1,
      }}>
      <Row gap={SP.sm} align="flex-start">
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size="sub" weight="700">{title}</Txt>
          {note ? (
            <Row gap={4}>
              <Icon name={note.icon} size={12} color={colors.inkFaint} />
              <Txt size="cap" faint style={{ flexShrink: 1 }}>{note.text}</Txt>
            </Row>
          ) : desc ? (
            <Txt size="cap" faint>{desc}</Txt>
          ) : null}
        </View>
        <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? colors.accent : colors.line, backgroundColor: on ? colors.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {on && <Icon name="check" size={13} color={colors.onAccent} />}
        </View>
      </Row>
    </Pressable>
  );
}

export function ServiceField({
  f,
  values,
  setValue,
  err,
  ctx,
}: {
  f: FieldDef;
  values: Record<string, any>;
  setValue: (k: string, v: any) => void;
  err?: any;
  ctx: FieldCtx;
}) {
  const { colors, lang, tx, isRTL } = useUI();
  const ar = lang === 'ar';
  const v = values[f.k];
  const set = (x: any) => setValue(f.k, x);
  const ph = f.ph ? f.ph[lang] : undefined;

  switch (f.type) {
    case 'sec':
      return <Txt size="h2" weight="800" style={{ marginTop: SP.sm }}>{f.label[lang]}</Txt>;

    case 'info': {
      const rows = f.rows ? f.rows(ctx.user, lang) : [];
      return <RecordRows rows={rows.map(([k, val]) => ({ k, v: val }))} />;
    }

    case 'note':
      return (
        <View style={{ backgroundColor: colors.accentSoft, borderRadius: R.sm, padding: SP.md }}>
          <Txt size="sub">{f.text ? f.text(ctx, lang) : ''}</Txt>
        </View>
      );

    case 'calc': {
      const s = spanLabel(values[f.a!], values[f.b!], lang);
      return (
        <View style={{ gap: 6 }}>
          <Txt size="sub" weight="600">{f.label[lang]}</Txt>
          <View style={{ backgroundColor: colors.surface2, borderRadius: R.sm, paddingHorizontal: SP.md, minHeight: 46, justifyContent: 'center' }}>
            <Txt color={s ? colors.ink : colors.inkFaint}>{s || tx('تُحسب تلقائيًا', 'Worked out for you')}</Txt>
          </View>
        </View>
      );
    }

    case 'stage':
      return <StageField label={f.label[lang]} stages={ctx.stages} transfer={ctx.transfer} />;

    case 'semesters':
      return <SemestersField label={f.label[lang]} values={values} setValue={setValue} ctx={ctx} />;

    case 'bank': {
      const errs = err && typeof err === 'object' ? err : {};
      return (
        <View style={{ gap: SP.md }}>
          {bankFields(values.country).map((b) => {
            const e = errs[b.k];
            const bph = b.ph ? (typeof b.ph === 'string' ? b.ph : b.ph[lang]) : undefined;
            const bf = { k: b.k, type: 'text', label: b.label } as FieldDef;
            return (
              <Wrap key={b.k} f={bf} err={e}>
                {b.kind === 'select' ? (
                  <Choice options={(b.opts || []).map((o) => ({ v: o.v, label: o[lang] }))} value={values[b.k] || ''} onChange={(x) => setValue(b.k, x)} />
                ) : (
                  <TextField
                    value={values[b.k] || ''}
                    onChangeText={(x) => setValue(b.k, b.numeric ? digitsOnly(x, 34) : x)}
                    placeholder={bph}
                    invalid={!!e}
                    ltr={b.ltr}
                    keyboardType={b.numeric ? 'number-pad' : 'default'}
                  />
                )}
              </Wrap>
            );
          })}
        </View>
      );
    }

    case 'regterm':
      return (
        <View style={{ gap: 6 }}>
          <Label f={f} />
          {ctx.openTerms.length ? (
            ctx.openTerms.map((t) => {
              const cr = t.courses.reduce((s, c) => s + (parseInt(c.credits, 10) || 0), 0);
              return (
                <OptionCard
                  key={t.key}
                  on={values.term === t.key}
                  title={t.term}
                  desc={ar ? `مسجّل فيه ${count(t.courses.length, 'course', lang)}، ${count(cr, 'credit', lang)}` : `${count(t.courses.length, 'course', lang)} registered, ${count(cr, 'credit', lang)}`}
                  onPress={() => {
                    setValue('term', t.key);
                    setValue('termName', t.term);
                    setValue('grades', t.courses.map((c) => ({ ...c, grade: '' })));
                  }}
                />
              );
            })
          ) : (
            <None>{tx('لا يوجد فصل مسجّل بانتظار تقرير.', 'No registered term is waiting for a report.')}</None>
          )}
          {err ? <Txt size="cap" color={colors.red} weight="600">{tx('اختر الفصل', 'Choose the term')}</Txt> : null}
        </View>
      );

    case 'grades': {
      const rows: any[] = values.grades || [];
      const ready = values.gtype === 'letter' || (values.gtype === 'numeric' && !!values.gmax);
      const gopts = ready ? gradeOptions(values.gtype, values.gmax, lang).map((o) => ({ v: o.v, label: o.label, hay: o.label.toLowerCase() })) : [];
      if (!rows.length) {
        return (
          <View style={{ gap: 6 }}>
            <Txt size="sub" weight="600">{f.label[lang]}</Txt>
            <None>
              {values.type === 'edit'
                ? tx('اختر التقرير المراد تعديله لتظهر مواده.', 'Choose the report to correct and its courses appear here.')
                : tx('اختر الفصل لتظهر مواده المسجّلة.', 'Choose the term and its registered courses appear here.')}
            </None>
          </View>
        );
      }
      return (
        <View style={{ gap: 6 }}>
          <Txt size="sub" weight="600">{f.label[lang]}</Txt>
          {rows.map((c, i) => (
            <View key={i} style={{ borderWidth: 1, borderColor: colors.line, borderRadius: R.sm, padding: SP.md, gap: SP.sm }}>
              <Row gap={SP.sm}>
                <Txt size="sub" weight="700" style={{ flex: 1 }}>{c.name}</Txt>
                <Txt size="cap" faint style={{ writingDirection: 'ltr' }}>{c.code}</Txt>
              </Row>
              {ready ? (
                <PickButton
                  value={c.grade || ''}
                  placeholder={tx('اختر الدرجة', 'Choose the grade')}
                  title={(ar ? 'الدرجة في ' : 'Grade in ') + c.name}
                  options={gopts}
                  invalid={!!err && !String(c.grade || '').trim()}
                  onPick={(g) => setValue('grades', rows.map((x, j) => (j === i ? { ...x, grade: g } : x)))}
                />
              ) : (
                <Txt size="cap" faint>{tx('اختر نوع الدرجات أولًا', 'Choose the grade type first')}</Txt>
              )}
            </View>
          ))}
          {err ? <Txt size="cap" color={colors.red} weight="600">{tx('أدخل درجتك في كل مادة', 'Enter your grade in every course')}</Txt> : null}
          <Txt size="cap" faint>{tx('المواد من تسجيلك لهذا الفصل. لتعديلها، افتح «الخطة الدراسية».', 'These are the courses you registered for this term. To change them, open Study plan.')}</Txt>
        </View>
      );
    }

    case 'excel':
      return (
        <View style={{ gap: 6 }}>
          <Txt size="sub" weight="600">{f.label[lang]}</Txt>
          <None>
            {tx(
              'لا يوجد فصل يستحق المكافأة حتى الآن. تستحقها حين يُعتمد تقرير بمعدل فصلي ٣٫٠٠ من ٤ أو أعلى (أو ما يعادله).',
              'No semester qualifies yet. A semester earns it once its report is approved with a GPA of 3.00 out of 4 or higher (or the equivalent).',
            )}
          </None>
          {f.help ? <Txt size="cap" faint>{f.help[lang]}</Txt> : null}
          {err ? <Txt size="cap" color={colors.red} weight="600">{tx('اختر الفصل.', 'Choose the semester.')}</Txt> : null}
        </View>
      );

    case 'cards': {
      const opts = optionsOf(f, values);
      return (
        <Wrap f={f} err={err}>
          <View style={{ gap: SP.sm }}>
            {opts.map((o) => {
              const why = optionLocked(o, ctx.gates, ctx.svc);
              const busy = !why && ctx.busyTypes.includes(o.v);
              return (
                <OptionCard
                  key={o.v}
                  on={v === o.v}
                  title={o[lang]}
                  desc={o.d?.[lang]}
                  locked={!!why}
                  note={why ? { icon: 'lock', text: why[lang] } : busy ? { icon: 'clock', text: tx('لديك طلب قيد الإجراء', 'You have one in progress') } : undefined}
                  onPress={() => set(o.v)}
                />
              );
            })}
          </View>
        </Wrap>
      );
    }

    case 'radio':
      return (
        <Wrap f={f} err={err}>
          <Choice options={optionsOf(f, values).map((o) => ({ v: o.v, label: o[lang] }))} value={v || ''} onChange={set} />
        </Wrap>
      );

    case 'select': {
      const opts = optionsOf(f, values);
      const label = (o: (typeof opts)[number]) => o[lang] + (optionLocked(o, ctx.gates, ctx.svc) ? tx(' (بعد المباشرة)', ' (after you commence)') : '');
      const pickOk = (x: string) => {
        const o = opts.find((y) => String(y.v) === x);
        if (o && !optionLocked(o, ctx.gates, ctx.svc)) set(o.v);
      };
      return (
        <Wrap f={f} err={err}>
          {opts.length <= 5 ? (
            <Choice options={opts.map((o) => ({ v: o.v, label: label(o) }))} value={v || ''} onChange={pickOk} />
          ) : (
            <PickButton
              value={v || ''}
              placeholder={tx('اختر', 'Choose')}
              title={f.label[lang]}
              searchable={opts.length > 12}
              options={opts.map((o) => ({ v: o.v, label: label(o), hay: (o.en + ' ' + o.ar).toLowerCase() }))}
              invalid={!!err}
              onPick={pickOk}
            />
          )}
        </Wrap>
      );
    }

    case 'area':
      return (
        <Wrap f={f} err={err}>
          <TextField value={v || ''} onChangeText={set} placeholder={ph} invalid={!!err} multiline />
        </Wrap>
      );

    case 'num':
    case 'money':
      return (
        <Wrap f={f} err={err}>
          <TextField
            value={v == null ? '' : String(v)}
            onChangeText={(x) => set(x.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^\d.]/g, ''))}
            placeholder={ph}
            invalid={!!err}
            ltr
            keyboardType="decimal-pad"
          />
        </Wrap>
      );

    case 'date': {
      const today = isoToday();
      return (
        <Wrap f={f} err={err}>
          <DateField
            value={v || ''}
            onChange={set}
            placeholder={tx('اختر التاريخ', 'Choose a date')}
            invalid={!!err}
            minimumDate={f.future ? today : f.after ? fromIso(values[f.after]) : undefined}
            maximumDate={f.past ? today : undefined}
          />
          {v ? <Txt size="cap" faint style={{ textAlign: isRTL ? 'right' : 'left' }}>{hijriLabel(v, lang)}</Txt> : null}
        </Wrap>
      );
    }

    case 'country':
      return (
        <Wrap f={f} err={err}>
          <PickButton value={v || ''} placeholder={tx('ابحث عن دولة', 'Search for a country')} title={f.label[lang]} options={countryOpts(lang)} invalid={!!err} onPick={set} />
        </Wrap>
      );

    case 'uni':
      return (
        <Wrap f={f} err={err}>
          <UniPick f={f} v={v} set={set} values={values} user={ctx.user} err={err} />
        </Wrap>
      );

    case 'major':
      return <MajorField f={f} value={v || ''} set={set} err={err} />;

    case 'airport':
      return (
        <Wrap f={f} err={err}>
          <PickButton value={v || ''} placeholder={tx('مدينة أو رمز المطار', 'City or airport code')} title={f.label[lang]} options={airportOpts(lang)} invalid={!!err} onPick={set} />
        </Wrap>
      );

    case 'companions': {
      const people = [...(f.self ? [{ id: 'self', name: tx('أنا', 'Me') }] : []), ...ctx.dependents];
      const sel: string[] = v || [];
      const toggle = (id: string) => set(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
      return (
        <Wrap f={f} err={err}>
          {people.length ? (
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: SP.xs }}>
              {people.map((p) => {
                const id = String(p.id);
                const on = sel.includes(id);
                return (
                  <Pressable
                    key={id}
                    onPress={() => toggle(id)}
                    style={{ borderWidth: 1, borderColor: on ? colors.accent : colors.line, backgroundColor: on ? colors.accent : colors.surface, borderRadius: R.pill, paddingHorizontal: SP.md, paddingVertical: 8 }}>
                    <Row gap={6}>
                      <Icon name={on ? 'check' : 'user'} size={14} color={on ? colors.onAccent : colors.inkSoft} />
                      <Txt size="sub" weight="600" color={on ? colors.onAccent : colors.ink}>{p.name || tx('مرافق', 'Companion')}</Txt>
                    </Row>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <None>{tx('لا يوجد مرافقون مسجّلون في ملفك. أضِفهم من خدمة «المرافقون».', 'No companions on your file yet. Add them through the Companions service.')}</None>
          )}
        </Wrap>
      );
    }

    case 'reqlink': {
      const pool = ctx.reqs.filter((r) => r.status === 'approved' && (!f.svcs || f.svcs.includes(r.svc)));
      return (
        <Wrap f={f} err={err}>
          {pool.length ? (
            <View style={{ gap: SP.sm }}>
              {pool.map((r) => (
                <OptionCard key={r.id} on={v === r.id} title={r.ref} desc={ctx.titleOf(r)} onPress={() => set(r.id)} />
              ))}
            </View>
          ) : (
            <None>{tx('لا يوجد طلب معتمد مرتبط حتى الآن.', 'You have no approved request to link yet.')}</None>
          )}
        </Wrap>
      );
    }

    case 'list': {
      const rows: any[] = v && v.length ? v : [{}];
      const upd = (i: number, k: string, x: any) => set(rows.map((r, j) => (j === i ? { ...r, [k]: x } : r)));
      return (
        <Wrap f={f} err={err}>
          <View style={{ gap: SP.sm }}>
            {rows.map((r, i) => (
              <View key={i} style={{ borderWidth: 1, borderColor: colors.line, borderRadius: R.sm, padding: SP.md, gap: SP.sm }}>
                {(f.cols || []).map((c) => (
                  <View key={c.k} style={{ gap: 4 }}>
                    <Txt size="cap" faint weight="600">{c.label[lang]}</Txt>
                    {c.type === 'select' ? (
                      <Choice options={(c.opts || []).map((o) => ({ v: o.v, label: o[lang] }))} value={r[c.k] || ''} onChange={(x) => upd(i, c.k, x)} />
                    ) : (
                      <TextField
                        value={r[c.k] || ''}
                        onChangeText={(x) => upd(i, c.k, c.type === 'num' ? digitsOnly(x, 3) : x)}
                        placeholder={c.ph ? c.ph[lang] : c.label[lang]}
                        ltr={c.ltr || c.type === 'num'}
                        keyboardType={c.type === 'num' ? 'number-pad' : 'default'}
                      />
                    )}
                  </View>
                ))}
                {rows.length > 1 && (
                  <Pressable onPress={() => set(rows.filter((_, j) => j !== i))} hitSlop={6} style={{ alignSelf: isRTL ? 'flex-start' : 'flex-end' }}>
                    <Row gap={4}>
                      <Icon name="trash" size={15} color={colors.red} />
                      <Txt size="cap" weight="700" color={colors.red}>{tx('حذف الصف', 'Remove row')}</Txt>
                    </Row>
                  </Pressable>
                )}
              </View>
            ))}
            <Pressable onPress={() => set([...rows, {}])} style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line, borderRadius: R.sm, paddingVertical: 12 }}>
              <Row gap={6} justify="center">
                <Icon name="plus" size={16} color={colors.accent} />
                <Txt size="sub" weight="700" color={colors.accent}>{tx('إضافة صف', 'Add a row')}</Txt>
              </Row>
            </Pressable>
          </View>
        </Wrap>
      );
    }

    default:
      return (
        <Wrap f={f} err={err}>
          <TextField value={v || ''} onChangeText={set} placeholder={ph} invalid={!!err} ltr={f.ltr} keyboardType={f.ltr && /phone/i.test(f.k) ? 'phone-pad' : 'default'} />
        </Wrap>
      );
  }
}

// Major: the field of study first, then the majors in it (as on the web).
function MajorField({ f, value, set, err }: { f: FieldDef; value: string; set: (v: string) => void; err?: any }) {
  const { lang, tx } = useUI();
  const [field, setField] = useState(() => majorField(value));
  const fields = useMemo(() => majorFieldOpts(lang), [lang]);
  const majors = useMemo(() => (field ? majorOpts(lang, field) : []), [lang, field]);
  return (
    <Wrap f={f} err={err}>
      <View style={{ gap: SP.sm }}>
        <PickButton value={field} placeholder={tx('اختر المجال أولًا', 'Choose the field first')} title={tx('المجال', 'Field')} options={fields} invalid={!!err && !field} onPick={(x) => { setField(x); if (x !== field) set(''); }} />
        {field ? <PickButton value={value} placeholder={tx('اختر التخصص', 'Choose the major')} title={f.label[lang]} options={majors} invalid={!!err} onPick={set} /> : null}
      </View>
    </Wrap>
  );
}

// ── The study record: stages and semesters ─────────────────────────────────────
// The web's StageField, SemestersField and RegisterTerm (ui/FormFields.jsx).

const stageTag = (st: StudyStage, lang: 'ar' | 'en') => STAGE_STATUS[st.status]?.[lang] || '';
const stageSub = (st: StudyStage, lang: 'ar' | 'en') => [st.degree?.[lang], st.major?.[lang]].filter(Boolean).join(lang === 'ar' ? '، ' : ', ');

// The current stage, then every other one; an upcoming one (an approved
// transfer) lists the steps it still waits for.
function StageField({ label, stages, transfer }: { label: string; stages: StudyStage[]; transfer: TransferProgress }) {
  const { colors, lang, tx } = useUI();
  const cur = stages.find((x) => x.status === 'current');
  const rest = stages.filter((x) => x.status !== 'current');
  const row = (st: StudyStage, i: number) => (
    <View key={i} style={{ borderWidth: 1, borderColor: st.status === 'current' ? colors.accent : colors.line, borderRadius: R.sm, padding: SP.md, gap: SP.sm }}>
      <Row gap={SP.sm}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size="sub" weight="700">{st.uni[lang]}</Txt>
          {stageSub(st, lang) ? <Txt size="cap" faint>{stageSub(st, lang)}</Txt> : null}
        </View>
        <Txt size="cap" weight="700" color={st.status === 'current' ? colors.accent : st.status === 'pending' ? colors.amber : colors.inkFaint}>{stageTag(st, lang)}</Txt>
      </Row>
      {st.status === 'pending' && transfer.pending ? <TransferChecklist transfer={transfer} /> : null}
    </View>
  );
  return (
    <View style={{ gap: 6 }}>
      <Txt size="sub" weight="600">{label}</Txt>
      {cur ? row(cur, -1) : <None>{tx('لا توجد مرحلة حالية.', 'No current stage.')}</None>}
      {rest.map(row)}
      <Txt size="cap" faint>{tx('مرحلتك هي جامعتك الحالية، وتتغيّر تلقائيًا عند اعتماد طلب انتقال.', 'Your stage is the university you are at now. It changes on its own when a transfer is approved.')}</Txt>
    </View>
  );
}

// The steps a waiting transfer needs, ticked as they're done (lib/transferSteps.js).
export function TransferChecklist({ transfer, onOpen }: { transfer: TransferProgress; onOpen?: (path: string) => void }) {
  const { colors, lang, tx } = useUI();
  return (
    <View style={{ gap: SP.sm }}>
      {transferSteps(transfer, lang).map((st) => (
        <Row key={st.k} gap={SP.sm} align="flex-start">
          <Icon name={st.ok ? 'check' : st.opt ? 'plus' : 'clock'} size={15} color={st.ok ? colors.accent : st.opt ? colors.inkSoft : colors.amber} />
          <View style={{ flex: 1, gap: 6 }}>
            <Txt size="cap" weight={st.ok ? '500' : '600'} color={st.ok ? colors.inkSoft : colors.ink}>
              {st.text}
              {st.opt && !st.ok ? <Txt size="cap" faint>{'  ' + tx('اختياري', 'Optional')}</Txt> : null}
            </Txt>
            {onOpen && !st.ok && !st.locked ? (
              <Pressable onPress={() => onOpen(st.path)} hitSlop={6} style={{ alignSelf: lang === 'ar' ? 'flex-end' : 'flex-start' }}>
                <Txt size="cap" weight="700" color={colors.accent}>{st.btn}</Txt>
              </Pressable>
            ) : null}
          </View>
        </Row>
      ))}
    </View>
  );
}

type NewTerm = { key: string; fg: string; stage: { ar: string; en: string; deg: string }; term: string; from: string; to: string; courses: { name: string; code: string; credits: string; kind?: string; core?: string }[] };

// Every semester on file, grouped by the university it belongs to (newest
// first), plus the ones this request registers. Nothing here touches the
// record: a new semester is held in the request (newTerms) and applied only
// when the academic advisor approves it.
function SemestersField({ label, values, setValue, ctx }: { label: string; values: Record<string, any>; setValue: (k: string, v: any) => void; ctx: FieldCtx }) {
  const { colors, lang, tx } = useUI();
  const ar = lang === 'ar';
  const [adding, setAdding] = useState(false);
  const added: NewTerm[] = values.newTerms || [];
  const ixOf = (st?: { en: string; deg?: string }) => {
    if (!st) return 0;
    const at = ctx.stages.map((x, i) => [x, i] as const).filter(([x]) => x.uni.en === st.en);
    if (!at.length) return -1;
    const exact = st.deg && at.find(([x]) => x.degree && x.degree.en === st.deg);
    return (exact || at[at.length - 1])[1];
  };
  const rows: (Semester & { isNew: boolean; fg: string })[] = [
    ...ctx.semesters.map((x) => ({ ...x, isNew: false, fg: '' })),
    ...added.map((t) => ({ key: 'new:' + t.key, term: t.term, from: t.from, to: t.to, si: ixOf(t.stage), kind: 'registered' as const, status: 'registered' as const, list: t.courses, isNew: true, fg: t.fg })),
  ];
  const groups = ctx.stages.map((st, i) => ({ st, rows: rows.filter((x) => x.si === i) })).reverse().filter((g) => g.rows.length);
  const facts = (x: (typeof rows)[number]) =>
    (x.kind === 'registered'
      ? [tx('مسجّل، بانتظار التقرير', 'Registered, awaiting its report'), x.fg === 'yes' ? tx('مع طلب ضمان مالي', 'with an FG request') : '', x.list.length ? count(x.list.length, 'course', lang) : '']
      : [x.gpa ? (ar ? `المعدل الفصلي ${x.gpa}${x.scale ? ' من ' + x.scale : ''}` : `Term GPA ${x.gpa}${x.scale ? ' / ' + x.scale : ''}`) : '', x.status === 'review' ? tx('قيد المراجعة', 'Under review') : '']
    )
      .filter(Boolean)
      .join(ar ? '، ' : ', ');
  return (
    <View style={{ gap: 6 }}>
      <Txt size="sub" weight="600">{label}</Txt>
      {groups.length ? (
        groups.map((g, gi) => (
          <View key={gi} style={{ gap: 6 }}>
            <Row gap={SP.sm}>
              <Txt size="cap" weight="700" style={{ flex: 1 }}>{g.st.uni[lang]}</Txt>
              <Txt size="cap" faint>{stageTag(g.st, lang)}</Txt>
            </Row>
            {g.rows.map((x) => (
              <View key={x.key} style={{ borderWidth: 1, borderColor: x.isNew ? colors.accent : colors.line, borderRadius: R.sm, padding: SP.md, gap: 2 }}>
                <Row gap={SP.sm}>
                  <Txt size="sub" weight="700" style={{ flex: 1 }}>{x.term || tx('فصل', 'Term')}</Txt>
                  {x.isNew ? (
                    <Pressable onPress={() => setValue('newTerms', added.filter((t) => 'new:' + t.key !== x.key))} hitSlop={8}>
                      <Txt size="cap" weight="700" color={colors.red}>{tx('إزالة', 'Remove')}</Txt>
                    </Pressable>
                  ) : x.ref ? (
                    <Txt size="cap" faint>{x.ref}</Txt>
                  ) : null}
                </Row>
                <Txt size="cap" faint>{facts(x)}</Txt>
                {x.isNew ? <Txt size="cap" weight="600" color={colors.accent}>{tx('جديد، لم يُطبَّق بعد', 'New, not applied yet')}</Txt> : null}
              </View>
            ))}
          </View>
        ))
      ) : (
        <None>{tx('لا توجد فصول مسجّلة بعد.', 'No semesters on file yet.')}</None>
      )}
      {added.length > 0 ? (
        <Txt size="cap" muted>{tx('الفصول الجديدة تُرسل مع هذا الطلب إلى مشرفك الدراسي، ولا تظهر في سجلك قبل اعتماده.', 'New semesters are sent with this request to your academic advisor, and only reach your record once they approve it.')}</Txt>
      ) : null}
      {adding ? (
        <RegisterTerm
          ctx={ctx}
          others={rows.filter((x) => x.from && x.to)}
          onCancel={() => setAdding(false)}
          onSave={(t) => {
            setValue('newTerms', [...added, { ...t, key: 'n' + Date.now().toString(36) }]);
            setAdding(false);
          }}
        />
      ) : (
        <Pressable onPress={() => setAdding(true)} style={{ borderWidth: 1, borderColor: colors.line, borderRadius: R.pill, paddingVertical: 12, marginTop: SP.xs }}>
          <Row gap={SP.xs} justify="center">
            <Icon name="plus" size={17} color={colors.accent} />
            <Txt size="sub" weight="700" color={colors.accent}>{tx('تسجيل فصل دراسي', 'Register a semester')}</Txt>
          </Row>
        </Pressable>
      )}
    </View>
  );
}

const semLib = require('../../../src/rafeeq/data/semester.js') as {
  semConfirmValidate: (d: any) => string[];
  periodLabel: (d: any, l: 'ar' | 'en') => string;
  clashWith: (range: { from: string; to: string }, others: { from: string; to: string; term?: string }[]) => { from: string; to: string; term?: string } | null;
};

// A new semester at the current university or, during a transfer, the new
// one (picked first). Its number and dates, then its courses, then whether it
// needs a tuition guarantee. No dates or courses are filled in for the student.
function RegisterTerm({ ctx, others, onSave, onCancel }: { ctx: FieldCtx; others: { from: string; to: string; term?: string }[]; onSave: (t: Omit<NewTerm, 'key'>) => void; onCancel: () => void }) {
  const { colors, lang, tx } = useUI();
  const targets = ctx.stages.filter((x) => x.status === 'current' || x.status === 'pending');
  const [si, setSi] = useState(() => Math.max(0, targets.findIndex((x) => x.status === 'pending')));
  const system = ctx.currentPlan?.system || 'semester';
  const [d, setD] = useState<any>({ stage: { system, count: 10 }, courses: [] });
  const [fg, setFg] = useState('');
  const target = targets[si];
  const clash = d.semStart && d.semEnd ? semLib.clashWith({ from: d.semStart, to: d.semEnd }, others) : null;
  const courses: any[] = d.courses || [];
  const ready = !!target && !clash && !semLib.semConfirmValidate(d).length && courses.length > 0 && courses.every((c) => c.name && c.code && c.credits) && !!fg;
  if (!target) return <None>{tx('لا توجد مرحلة حالية.', 'No current stage.')}</None>;
  return (
    <View style={{ borderWidth: 1, borderColor: colors.accent, borderRadius: R.sm, padding: SP.md, gap: SP.md }}>
      <Txt size="sub" weight="800">{tx('تسجيل فصل دراسي', 'Register a semester')}</Txt>
      {targets.length > 1 ? (
        <Choice
          value={String(si)}
          onChange={(x) => setSi(Number(x))}
          options={targets.map((x, i) => ({ v: String(i), label: `${x.uni[lang]} (${stageTag(x, lang)})` }))}
        />
      ) : null}
      <PeriodCourses lang={lang} colors={colors} data={d} setData={(patch: any) => setD((cur: any) => ({ ...cur, ...patch }))} errors={[]} system={system} count={10} />
      {clash ? (
        <Txt size="cap" weight="600" color={colors.red}>
          {tx(`تتداخل هذه التواريخ مع «${clash.term || 'فصل آخر'}». لا يجتمع فصلان في يوم واحد.`, `These dates overlap ${clash.term || 'another semester'}. Two semesters can't share a day.`)}
        </Txt>
      ) : null}
      {d.semConfirmed ? (
        <View style={{ gap: 6 }}>
          <Txt size="sub" weight="600">{tx('هل تحتاج ضمانًا ماليًا (FG) لرسوم هذا الفصل؟', "Do you need a financial guarantee (FG) for this semester's tuition?")}</Txt>
          <Choice value={fg} onChange={setFg} options={[{ v: 'yes', label: tx('نعم', 'Yes') }, { v: 'no', label: tx('لا', 'No') }]} />
        </View>
      ) : null}
      <Row gap={SP.sm}>
        <View style={{ flex: 1 }}>
          <Btn label={tx('إلغاء', 'Cancel')} variant="ghost" onPress={onCancel} />
        </View>
        <View style={{ flex: 1 }}>
          <Btn
            label={tx('حفظ الفصل', 'Save the semester')}
            icon="check"
            disabled={!ready}
            onPress={() =>
              onSave({
                fg,
                stage: { ar: target.uni.ar, en: target.uni.en, deg: target.degree ? target.degree.en : '' },
                term: semLib.periodLabel(d, lang),
                from: d.semStart,
                to: d.semEnd,
                courses: courses.map((c) => ({ name: c.name, code: c.code, credits: c.credits, kind: c.kind, core: c.core })),
              })
            }
          />
        </View>
      </Row>
    </View>
  );
}


// The web's UniCombo: only the universities the field allows (unisFor). A
// change of university lists the study country's; a change of country, the
// new country's. Picking another country clears a listed university from the
// old one.
function UniPick({ f, v, set, values, user, err }: { f: FieldDef; v: any; set: (x: any) => void; values: Record<string, any>; user: any; err?: any }) {
  const { lang, tx } = useUI();
  const all = uniOpts(lang);
  const scope = f.inCountry ? f.inCountry(values || {}, user || {}) : null;
  const names = new Set(unisFor(f, values, user).map((u) => u.en));
  const list = f.inCountry ? all.filter((o) => names.has(o.v)) : all;
  useEffect(() => {
    if (f.inCountry && v && all.some((o) => o.v === v) && !names.has(v)) set('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);
  return (
    <PickButton
      value={v || ''}
      placeholder={scope === '' ? tx('اختر الدولة الجديدة أولًا', 'Choose the new country first') : tx('اكتب اسم المؤسسة', 'Type the institution')}
      title={f.label[lang]}
      options={list}
      invalid={!!err}
      allowFree
      onPick={set}
    />
  );
}
