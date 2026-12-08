// Form primitives the phase wizard steps render through. Every control is
// direction-aware (via useUI) and accepts `disabled` so a finished phase can
// reopen read-only by rendering the very same step with values shown as text.
import { Icon } from '@/components/Icon';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, TextInput, View, type KeyboardTypeOptions } from 'react-native';

import { Row, Txt, useUI } from '@/components/ui';
import { inputFont } from '@/theme/fonts';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { FS, R, SP } from '@/theme/tokens';

// A labelled field wrapper: label (+ required star), the control, an error hint.
export function Field({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  const { colors, isRTL } = useUI();
  return (
    <View style={{ gap: 6, marginBottom: SP.md }}>
      <Row gap={4}>
        <Txt size="sub" weight="600">{label}</Txt>
        {required && <Txt size="sub" color={colors.red} weight="700">*</Txt>}
      </Row>
      {children}
      {error && hint ? (
        <Txt size="cap" color={colors.red} style={{ textAlign: isRTL ? 'right' : 'left' }}>{hint}</Txt>
      ) : null}
    </View>
  );
}

// A date picked from the OS calendar instead of typed. Stored as ISO
// "YYYY-MM-DD" (so string comparison orders dates) and shown localised.
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = (s?: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};
export function DateField({
  value,
  onChange,
  placeholder,
  disabled,
  invalid,
  minimumDate,
  maximumDate,
}: {
  value: string;
  onChange: (iso: string) => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  minimumDate?: Date;
  maximumDate?: Date;
}) {
  const { colors, isRTL } = useUI();
  const { lang, scheme } = useRafeeq();
  const [open, setOpen] = useState(false);
  const d = fromIso(value);
  const shown = d ? d.toLocaleDateString(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  if (disabled) {
    return <Txt size="body" color={shown ? colors.ink : colors.inkFaint} style={{ textAlign: isRTL ? 'right' : 'left' }}>{shown || '—'}</Txt>;
  }
  return (
    <View style={{ gap: SP.xs }}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        style={{ backgroundColor: colors.surface, borderColor: invalid ? colors.red : open ? colors.accent : colors.line, borderWidth: 1, borderRadius: R.sm, paddingHorizontal: SP.md, minHeight: 46, justifyContent: 'center' }}>
        <Row gap={SP.sm}>
          <Icon name="cal" size={18} color={colors.inkFaint} />
          <Txt size="body" color={shown ? colors.ink : colors.inkFaint} style={{ flex: 1 }}>{shown || placeholder}</Txt>
        </Row>
      </Pressable>
      {open && (
        <DateTimePicker
          value={d || new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          locale={lang === 'ar' ? 'ar' : 'en-GB'}
          themeVariant={scheme !== 'light' ? 'dark' : 'light'}
          accentColor={colors.accent}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onChange={(e, picked) => {
            // Android shows a one-shot dialog; iOS inline stays until tapped closed.
            if (Platform.OS !== 'ios') setOpen(false);
            if (e.type === 'set' && picked) {
              onChange(toIso(picked));
              if (Platform.OS === 'ios') setOpen(false);
            }
          }}
        />
      )}
    </View>
  );
}

export function TextField({
  value,
  onChangeText,
  placeholder,
  disabled,
  invalid,
  ltr,
  keyboardType,
  multiline,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  ltr?: boolean;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
}) {
  const { colors, isRTL, lang } = useUI();
  if (disabled) {
    return (
      <Txt size="body" color={value ? colors.ink : colors.inkFaint} style={{ textAlign: ltr ? 'left' : isRTL ? 'right' : 'left' }}>
        {value || '—'}
      </Txt>
    );
  }
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.inkFaint}
      keyboardType={keyboardType}
      multiline={multiline}
      style={{
        backgroundColor: colors.surface,
        borderColor: invalid ? colors.red : colors.line,
        borderWidth: 1,
        borderRadius: R.sm,
        paddingHorizontal: SP.md,
        paddingVertical: multiline ? SP.sm : 0,
        minHeight: multiline ? 72 : 46,
        color: colors.ink,
        fontSize: FS.body,
        fontFamily: inputFont(),
        textAlign: ltr ? 'left' : isRTL ? 'right' : 'left',
        textAlignVertical: multiline ? 'top' : 'center',
      }}
    />
  );
}

// A single confirm/agree checkbox row with a long label (terms, confirmations).
export function Agree({ checked, onToggle, label, disabled }: { checked: boolean; onToggle: () => void; label: string; disabled?: boolean }) {
  const { colors } = useUI();
  return (
    <Pressable onPress={disabled ? undefined : onToggle} style={{ marginTop: SP.xs }}>
      <Row gap={SP.sm} align="flex-start">
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 7,
            borderWidth: 2,
            borderColor: checked ? colors.accent : colors.line,
            backgroundColor: checked ? colors.accent : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 1,
          }}>
          {checked && <Icon name="check" size={16} color={colors.onAccent} />}
        </View>
        <Txt size="sub" muted style={{ flex: 1 }}>{label}</Txt>
      </Row>
    </Pressable>
  );
}

// A multi-select list item (letters to issue, etc.): checkbox + title + desc.
export function Pick({ checked, onToggle, title, desc, disabled }: { checked: boolean; onToggle: () => void; title: string; desc?: string; disabled?: boolean }) {
  const { colors } = useUI();
  return (
    <Pressable
      onPress={disabled ? undefined : onToggle}
      style={{
        borderWidth: 1,
        borderColor: checked ? colors.accent : colors.line,
        backgroundColor: checked ? colors.accentSoft : colors.surface,
        borderRadius: R.sm,
        padding: SP.md,
      }}>
      <Row gap={SP.sm} align="flex-start">
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: checked ? colors.accent : colors.line,
            backgroundColor: checked ? colors.accent : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {checked && <Icon name="check" size={14} color={colors.onAccent} />}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size="sub" weight="700">{title}</Txt>
          {desc ? <Txt size="cap" faint>{desc}</Txt> : null}
        </View>
      </Row>
    </Pressable>
  );
}

// A compact single-choice selector rendered as chips (visa class, ticket kind,
// term, relation). The simplest native stand-in for the web's Combo/Select when
// the option set is short.
export function Choice({
  options,
  value,
  onChange,
  disabled,
}: {
  options: { v: string; label: string; leading?: React.ReactNode }[];
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const { colors, isRTL } = useUI();
  return (
    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: SP.xs }}>
      {options.map((o) => {
        const on = o.v === value;
        return (
          <Pressable
            key={o.v}
            onPress={disabled ? undefined : () => onChange(o.v)}
            style={{
              borderWidth: 1,
              borderColor: on ? colors.accent : colors.line,
              backgroundColor: on ? colors.accent : colors.surface,
              borderRadius: R.pill,
              paddingHorizontal: SP.md,
              paddingVertical: 8,
              opacity: disabled && !on ? 0.5 : 1,
            }}>
            <Row gap={6}>
              {o.leading}
              <Txt size="sub" weight="600" color={on ? colors.onAccent : colors.ink}>{o.label}</Txt>
            </Row>
          </Pressable>
        );
      })}
    </View>
  );
}

// A read-only record: key/value rows in a tinted card (the "your details" blocks).
export function RecordRows({ rows }: { rows: { k: string; v: string; mono?: boolean }[] }) {
  const { colors, isRTL } = useUI();
  return (
    <View style={{ backgroundColor: colors.surface2, borderRadius: R.sm, padding: SP.md, gap: SP.sm }}>
      {rows.map((r, i) => (
        <View key={i} style={{ gap: 2 }}>
          <Txt size="cap" faint>{r.k}</Txt>
          <Txt size="sub" weight="600" style={r.mono ? { writingDirection: 'ltr', textAlign: isRTL ? 'right' : 'left' } : undefined}>{r.v}</Txt>
        </View>
      ))}
    </View>
  );
}

// A simulated document upload slot. Tapping attaches a placeholder file; there's
// no real file picker in this concept, so the name is a stand-in.
export function DocSlot({ label, value, onPick, required, error, disabled }: { label: string; value: string | null; onPick: (v: string | null) => void; required?: boolean; error?: boolean; disabled?: boolean }) {
  const { colors, tx } = useUI();
  const fileName = tx('مستند.pdf', 'document.pdf');
  if (value) {
    return (
      <View style={{ borderWidth: 1, borderColor: colors.accent, backgroundColor: colors.accentSoft, borderRadius: R.sm, padding: SP.md }}>
        <Row gap={SP.sm}>
          <Icon name="doc" size={18} color={colors.accent} />
          <Txt size="sub" weight="600" style={{ flex: 1 }}>{value}</Txt>
          {!disabled && (
            <Pressable onPress={() => onPick(null)} hitSlop={8}>
              <Icon name="x" size={20} color={colors.inkFaint} />
            </Pressable>
          )}
        </Row>
      </View>
    );
  }
  if (disabled) {
    return <Txt size="sub" faint>—</Txt>;
  }
  return (
    <Pressable
      onPress={() => onPick(fileName)}
      style={{ borderWidth: 1, borderColor: error ? colors.red : colors.line, borderStyle: 'dashed', borderRadius: R.sm, padding: SP.md }}>
      <Row gap={SP.sm} justify="center">
        <Icon name="paperclip" size={18} color={error ? colors.red : colors.inkSoft} />
        <Txt size="sub" color={error ? colors.red : colors.inkSoft} weight="600">{label}{required ? ' *' : ''}</Txt>
      </Row>
    </Pressable>
  );
}

// The ref-number + status chip strip shown after a sub-request is filed
// (travel, financial guarantee). `tone` drives the colour.
export function ReqBox({
  refNo,
  refLabel,
  statusLabel,
  tone,
  children,
}: {
  refNo: string;
  refLabel: string;
  statusLabel: string;
  tone: 'amber' | 'accent';
  children?: React.ReactNode;
}) {
  const { colors } = useUI();
  const c = tone === 'accent' ? colors.accent : colors.amber;
  const soft = tone === 'accent' ? colors.accentSoft : colors.amberSoft;
  return (
    <View style={{ borderWidth: 1, borderColor: colors.line, borderRadius: R.sm, padding: SP.md, gap: SP.sm }}>
      <Row gap={SP.sm} wrap>
        <Txt size="cap" faint weight="600">{refLabel}</Txt>
        <Txt size="sub" weight="800" style={{ writingDirection: 'ltr' }}>{refNo}</Txt>
        <View style={{ backgroundColor: soft, borderRadius: R.pill, paddingHorizontal: 9, paddingVertical: 3 }}>
          <Txt size="cap" weight="700" color={c}>{statusLabel}</Txt>
        </View>
      </Row>
      {children}
    </View>
  );
}

// The step-progress dots across the top of the wizard.
export function Stepper({ total, current, maxReached, onGo }: { total: number; current: number; maxReached: number; onGo: (i: number) => void }) {
  const { colors, isRTL } = useUI();
  return (
    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: SP.xs, marginBottom: SP.md }}>
      {Array.from({ length: total }).map((_, i) => {
        const reachable = i <= maxReached;
        const done = i < current;
        const on = i === current;
        return (
          <Pressable key={i} onPress={reachable ? () => onGo(i) : undefined} style={{ flex: 1 }}>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: on || done ? colors.accent : colors.lineSoft }} />
          </Pressable>
        );
      })}
    </View>
  );
}
