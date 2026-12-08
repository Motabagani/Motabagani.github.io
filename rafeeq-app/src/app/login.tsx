import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { Keyboard, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Flag, UniMark } from '@/components/marks';
import { Btn, Row, Txt, useUI } from '@/components/ui';
import { UNIS } from '@/content/award';
import { inputFont } from '@/theme/fonts';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { FS, R, SP } from '@/theme/tokens';

export default function Login() {
  const { t, colors, scheme, signIn, runTask } = useRafeeq();
  const { lang, isRTL, tx } = useUI();
  const insets = useSafeAreaInsets();
  const mark = scheme !== 'light' ? require('@/assets/brand/rafeeq-bright.png') : require('@/assets/brand/rafeeq-dark.png');

  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [uniQuery, setUniQuery] = useState('');
  const [uniEn, setUniEn] = useState<string | null>(null);

  const matches = useMemo(() => {
    const q = uniQuery.trim().toLowerCase();
    if (!q || uniEn) return [];
    return UNIS.filter((u) => u.en.toLowerCase().includes(q) || u.ar.includes(uniQuery.trim())).slice(0, 6);
  }, [uniQuery, uniEn]);

  const inputStyle = {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: R.sm,
    paddingHorizontal: SP.md,
    height: 50,
    color: colors.ink,
    fontSize: FS.body,
    fontFamily: inputFont(),
    textAlign: (isRTL ? 'right' : 'left') as 'right' | 'left',
  };

  const start = () => {
    Keyboard.dismiss();
    runTask(t('busy.signin'), () => signIn({ nameAr, nameEn, uniEn: uniEn ?? undefined }), 700);
  };
  const lucky = () => {
    Keyboard.dismiss();
    runTask(t('busy.signin'), () => signIn(), 700); // random everything
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingHorizontal: SP.xl, paddingTop: insets.top + SP.xl, paddingBottom: insets.bottom + SP.xl }}
      keyboardShouldPersistTaps="handled">
      <View style={{ alignItems: 'center', gap: SP.xs, marginBottom: SP.xl }}>
        <Image source={mark} style={{ width: 64, height: 64 }} contentFit="contain" />
        <Txt size="display" weight="800">{t('brand.name')}</Txt>
        <Txt size="sub" muted center>{t('brand.tag')}</Txt>
      </View>

      <Txt size="h2" weight="700">{t('login.title')}</Txt>
      <Txt size="sub" muted style={{ marginTop: 4, marginBottom: SP.lg }}>{t('login.sub')}</Txt>

      <Txt size="cap" faint weight="600" style={{ marginBottom: 6 }}>{t('login.name.ar')}</Txt>
      <TextInput value={nameAr} onChangeText={setNameAr} placeholder={t('login.name.ar.ph')} placeholderTextColor={colors.inkFaint} style={[inputStyle, { fontFamily: 'Mada' }]} />

      <Txt size="cap" faint weight="600" style={{ marginTop: SP.md, marginBottom: 6 }}>{t('login.name.en')}</Txt>
      <TextInput value={nameEn} onChangeText={setNameEn} placeholder={t('login.name.en.ph')} placeholderTextColor={colors.inkFaint} autoCapitalize="words" style={inputStyle} />

      <Txt size="cap" faint weight="600" style={{ marginTop: SP.md, marginBottom: 6 }}>{t('login.uni')}</Txt>
      <TextInput
        value={uniEn ? '' : uniQuery}
        onChangeText={(v) => { setUniQuery(v); setUniEn(null); }}
        placeholder={t('login.uni.ph')}
        autoCorrect={false}
        autoComplete="off"
        spellCheck={false}
        placeholderTextColor={colors.inkFaint}
        style={inputStyle}
      />
      {uniEn && (
        <Row gap={SP.xs} style={{ marginTop: SP.xs }}>
          <UniMark uni={UNIS.find((u) => u.en === uniEn)!} size={20} />
          <Txt size="sub" color={colors.accent} weight="700" style={{ flexShrink: 1 }}>{lang === 'ar' ? UNIS.find((u) => u.en === uniEn)?.ar : uniEn}</Txt>
          <Pressable onPress={() => { setUniEn(null); setUniQuery(''); }}><Icon name="x" size={16} color={colors.inkFaint} /></Pressable>
        </Row>
      )}
      {matches.map((u) => (
        <Pressable key={u.en} onPress={() => { setUniEn(u.en); setUniQuery(''); Keyboard.dismiss(); }} style={{ paddingVertical: SP.sm, borderBottomWidth: 1, borderBottomColor: colors.lineSoft }}>
          <Row gap={SP.sm}>
            <UniMark uni={u} size={20} />
            <Txt size="sub" style={{ flex: 1 }}>{lang === 'ar' ? u.ar : u.en}</Txt>
            <Flag code={u.c} height={12} />
          </Row>
        </Pressable>
      ))}

      <Btn label={t('login.btn')} onPress={start} style={{ marginTop: SP.xl }} />

      <View style={{ alignItems: 'center', marginVertical: SP.md }}>
        <Txt size="sub" faint>{t('login.or')}</Txt>
      </View>

      <Btn label={tx('ضربة حظ', "I'm feeling lucky")} variant="ghost" icon="swap" onPress={lucky} />
      <Txt size="cap" faint center style={{ marginTop: SP.sm }}>{t('login.lucky.note.anon')}</Txt>

      <Txt size="cap" faint center style={{ marginTop: SP.xl }}>{t('brand.disclaimer')}</Txt>
    </ScrollView>
  );
}
