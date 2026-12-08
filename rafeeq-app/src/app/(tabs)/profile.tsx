import { Icon } from '@/components/Icon';
import { HoldButton } from '@/components/HoldButton';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, Row, Txt, useDirIcon, useUI } from '@/components/ui';
import { CAMPUS_CREDITS } from '@/content/campus';
import { PHASES } from '@/content/journey';
import { Choice } from '@/components/wizardKit';
import { useRafeeq, type ThemeMode } from '@/theme/RafeeqProvider';
import { R, SP } from '@/theme/tokens';

export default function Profile() {
  const { t, lang, colors, user, progress, themeMode, setThemeMode, toggleLang, reset, skipOnboarding, runTask } = useRafeeq();
  const { tx } = useUI();
  const insets = useSafeAreaInsets();
  if (!user?.award) return null;
  const a = user.award;

  const rows = [
    { label: tx('البرنامج', 'Program'), value: a.program[lang] },
    { label: tx('الجامعة', 'University'), value: a.uni[lang] },
    { label: tx('الدرجة', 'Degree'), value: a.degree[lang] },
    { label: tx('التخصص', 'Major'), value: a.major[lang] },
    { label: tx('الدولة', 'Country'), value: a.country[lang] },
    { label: tx('الفصل', 'Start term'), value: a.term[lang] },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop: insets.top + SP.lg, paddingBottom: SP.xxl, paddingHorizontal: SP.lg }}>
      <View style={{ alignItems: 'center', gap: SP.sm, marginBottom: SP.lg }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Txt size="title" weight="800" color={colors.onAccent}>{(lang === 'ar' ? user.firstAr : user.firstEn).slice(0, 1)}</Txt>
        </View>
        <Txt size="title" weight="700">{lang === 'ar' ? user.nameAr : user.nameEn}</Txt>
      </View>

      <Card style={{ paddingVertical: 0 }}>
        {rows.map((r, i) => (
          <View key={r.label} style={{ paddingVertical: SP.md, borderTopWidth: i > 0 ? 1 : 0, borderTopColor: colors.lineSoft, gap: 3 }}>
            <Txt size="cap" faint weight="600">{r.label}</Txt>
            <Txt size="body" weight="600">{r.value}</Txt>
          </View>
        ))}
      </Card>

      <View style={{ gap: SP.sm, marginTop: SP.lg }}>
        <View style={{ backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: R.sm, padding: SP.md, gap: SP.sm }}>
          <Row gap={SP.md}>
            <Icon name="moon" size={18} color={colors.accent} />
            <Txt size="body" weight="600" style={{ flex: 1 }}>{tx('المظهر', 'Appearance')}</Txt>
          </Row>
          <Choice
            value={themeMode}
            onChange={(m) => setThemeMode(m as ThemeMode)}
            options={[
              { v: 'auto', label: tx('تلقائي', 'Automatic') },
              { v: 'light', label: tx('فاتح', 'Light') },
              { v: 'dark', label: tx('داكن', 'Dark') },
              { v: 'black', label: tx('أسود', 'Black') },
            ]}
          />
        </View>
        <SettingRow icon="globe" label={tx('اللغة', 'Language')} value={lang === 'ar' ? 'العربية' : 'English'} onPress={toggleLang} />
        {progress < PHASES.length && (
          <SettingRow
            icon="next"
            label={tx('تجاوز التهيئة', 'Skip onboarding')}
            value=""
            onPress={() => runTask(tx('جارٍ تجاوز التهيئة…', 'Skipping onboarding…'), skipOnboarding, 900).then(() => router.navigate('/'))}
          />
        )}
      </View>

      {/* Signing out wipes this demo from the device, so it is held, not tapped. */}
      <HoldButton icon="out" label={tx('اضغط مطوّلًا لتسجيل الخروج', 'Hold to sign out')} onConfirm={reset} style={{ marginTop: SP.xl }} />

      <Txt size="cap" faint center style={{ marginTop: SP.lg }}>{t('brand.disclaimer')}</Txt>
      {CAMPUS_CREDITS[a.uni.en] ? (
        <Txt size="cap" faint center style={{ marginTop: SP.xs, opacity: 0.75 }}>{tx('صورة الحرم الجامعي: ', 'Campus photo: ')}{CAMPUS_CREDITS[a.uni.en]}</Txt>
      ) : null}
    </ScrollView>
  );
}

function SettingRow({ icon, label, value, onPress }: { icon: any; label: string; value: string; onPress: () => void }) {
  const { colors } = useUI();
  const dir = useDirIcon();
  return (
    <Pressable onPress={onPress}>
      <Row gap={SP.md} style={{ backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: R.sm, padding: SP.md }}>
        <Icon name={icon} size={18} color={colors.accent} />
        <Txt size="body" weight="600" style={{ flex: 1 }}>{label}</Txt>
        <Txt size="sub" muted>{value}</Txt>
        <Icon name={dir.chevronNext} size={16} color={colors.inkFaint} />
      </Row>
    </Pressable>
  );
}
