// Direction-aware UI kit. Everything the screens render goes through these, so
// switching language flips text alignment, row direction and directional icons
// everywhere at once, with no per-screen RTL code.
import { router, Stack } from 'expo-router';
import { Fragment } from 'react';

import { Icon, type IconName } from '@/components/Icon';
import { Platform, Pressable, type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { fontFor } from '@/theme/fonts';
import { FS, R, SP } from '@/theme/tokens';

export function useUI() {
  const { colors, t, bi, lang, isRTL, scheme } = useRafeeq();
  // tx: inline bilingual literal for app-only copy that isn't in the shared dict.
  const tx = (ar: string, en: string) => (lang === 'ar' ? ar : en);
  return { colors, t, bi, tx, lang, isRTL, scheme };
}

type TxtProps = {
  children: React.ReactNode;
  size?: keyof typeof FS;
  weight?: TextStyle['fontWeight'];
  color?: string;
  muted?: boolean;
  faint?: boolean;
  center?: boolean;
  numberOfLines?: number;
  // One line that shrinks a little rather than wrap or spill (button labels).
  fit?: boolean;
  style?: StyleProp<TextStyle>;
};

export function Txt({ children, size = 'body', weight = '400', color, muted, faint, center, numberOfLines, fit, style }: TxtProps) {
  const { colors, isRTL, lang } = useUI();
  const c = color ?? (faint ? colors.inkFaint : muted ? colors.inkSoft : colors.ink);
  // The web can't shrink text to fit, so fitted labels start smaller there and
  // may wrap rather than be cut off.
  const webFit = fit && Platform.OS === 'web';
  const fs = webFit ? Math.round(FS[size] * 0.88) : FS[size];
  return (
    <Text
      numberOfLines={webFit ? undefined : fit ? 1 : numberOfLines}
      adjustsFontSizeToFit={fit}
      minimumFontScale={fit ? 0.75 : undefined}
      style={[
        {
          color: c,
          fontSize: fs,
          fontFamily: fontFor(lang, weight),
          lineHeight: fs * 1.4,
          textAlign: center ? 'center' : isRTL ? 'right' : 'left',
          writingDirection: isRTL ? 'rtl' : 'ltr',
        },
        // Mada's glyphs overhang their advance (a leading د was cut in half);
        // iOS clips text to its frame, so give Arabic text a bleed margin that
        // padding and an equal negative margin cancel out in layout.
        lang === 'ar' && { paddingHorizontal: Math.ceil(FS[size] * 0.3), marginHorizontal: -Math.ceil(FS[size] * 0.3) },
        style,
      ]}>
      {lang === 'ar' ? withLatinRuns(children, fontFor('en', weight)) : children}
    </Text>
  );
}

// Mada's Latin letters are a serif; the web lists SF Grandezza first for Latin
// (its 'SF Grandezza Latin' unicode-range face). Same here: Latin runs inside
// Arabic text get the Latin face via nested Text.
const LATIN_RUN = /([\u0021-\u024F\u2000-\u206F\u20A0-\u20BF\u2100-\u214F\u2190-\u21FF]+)/;
function withLatinRuns(node: React.ReactNode, family: string): React.ReactNode {
  // Plain interpolations ({a}, {b}) arrive as an array of strings; join them so
  // iOS shapes and measures one run (split runs clipped Mada's leading glyph).
  if (Array.isArray(node) && node.every((n) => typeof n === 'string' || typeof n === 'number')) node = node.join('');
  if (typeof node === 'number') node = String(node);
  if (typeof node === 'string') {
    if (!LATIN_RUN.test(node)) return node;
    return node.split(LATIN_RUN).map((part, i) => (i % 2 ? <Text key={i} style={{ fontFamily: family }}>{part}</Text> : part));
  }
  if (Array.isArray(node)) return node.map((n, i) => <Fragment key={i}>{withLatinRuns(n, family)}</Fragment>);
  return node;
}

export function Row({
  children,
  gap = 0,
  align = 'center',
  justify,
  wrap,
  style,
}: {
  children: React.ReactNode;
  gap?: number;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
  wrap?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { isRTL } = useUI();
  return (
    <View style={[{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: align, justifyContent: justify, gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>
      {children}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const { colors } = useUI();
  const base: ViewStyle = { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: R.md, padding: SP.md };
  if (onPress) return <Pressable onPress={onPress} style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1 }, style]}>{children}</Pressable>;
  return <View style={[base, style]}>{children}</View>;
}

export function Btn({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useUI();
  const bg = variant === 'primary' ? colors.accent : variant === 'danger' ? colors.redSoft : 'transparent';
  const fg = variant === 'primary' ? colors.onAccent : variant === 'danger' ? colors.red : colors.ink;
  const border = variant === 'ghost' ? colors.line : variant === 'danger' ? colors.red : 'transparent';
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        { height: 52, paddingHorizontal: SP.md, borderRadius: R.pill, borderWidth: variant === 'primary' ? 0 : 1, borderColor: border, backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.9 : 1 },
        style,
      ]}>
      <Row gap={SP.xs} justify="center" style={{ flex: 1 }}>
        {icon && <Icon name={icon} size={18} color={fg} />}
        <Txt color={fg} weight="700" center fit style={{ flexShrink: 1 }}>{label}</Txt>
      </Row>
    </Pressable>
  );
}

export function Chip({ label, tone = 'neutral' }: { label: string; tone?: 'accent' | 'amber' | 'neutral' | 'red' }) {
  const { colors, lang } = useUI();
  const map = {
    accent: { bg: colors.accentSoft, fg: colors.accent },
    amber: { bg: colors.amberSoft, fg: colors.amber },
    red: { bg: colors.redSoft, fg: colors.red },
    neutral: { bg: colors.lineSoft, fg: colors.inkFaint },
  }[tone];
  return (
    <View style={{ backgroundColor: map.bg, borderRadius: R.pill, paddingHorizontal: 9, paddingVertical: 3 }}>
      <Text style={{ color: map.fg, fontSize: 11, fontFamily: fontFor(lang, '700') }}>{label}</Text>
    </View>
  );
}

// A circular icon badge (phase/service tiles).
export function IconBadge({ icon, filled, size = 44 }: { icon: IconName; filled?: boolean; size?: number }) {
  const { colors } = useUI();
  return (
    <View style={{ width: size, height: size, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: filled ? colors.accent : colors.accentSoft }}>
      <Icon name={icon} size={size * 0.45} color={filled ? colors.onAccent : colors.accent} />
    </View>
  );
}

// A flipping screen header for pushed (detail) screens: back chevron on the
// leading side, centered title.
export function AppHeader({ title, fallback = '/' }: { title: string; fallback?: string }) {
  const { colors } = useUI();
  const dir = useDirIcon();
  // Always works: pop the stack when there's history, otherwise go to the
  // screen's logical parent (covers deep links and any lost history).
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace(fallback as any);
  };
  return (
    <Row style={{ height: 52, paddingHorizontal: SP.sm, borderBottomWidth: 1, borderBottomColor: colors.lineSoft }}>
      <Pressable onPress={back} hitSlop={12} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={dir.back} size={26} color={colors.ink} />
      </Pressable>
      <Txt size="body" weight="700" numberOfLines={1} style={{ flex: 1 }}>{title}</Txt>
      <View style={{ width: 44 }} />
    </Row>
  );
}

// Leave a detail screen: pop when there's history, otherwise go home. A deep
// link or a relaunch can open a screen with nothing under it.
export function goBack(fallback = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as any);
}

// The native header for a detail screen. The OS back button needs history, so
// when there is none we put our own in its place that goes home: no screen is
// a dead end.
export function DetailHeader({ title }: { title: string }) {
  const { colors, isRTL, lang } = useUI();
  const dir = useDirIcon();
  const insets = useSafeAreaInsets();
  const home = !router.canGoBack();
  /* On web the navigation header does not follow the app's direction, so it is
     drawn here: in Arabic the back arrow sits on the right edge, pointing
     right, with the title beside it, as on iOS. */
  if (Platform.OS === 'web') {
    return (
      <Stack.Screen
        options={{
          headerShown: true,
          title,
          header: () => (
            <View style={{ backgroundColor: colors.surface, paddingTop: insets.top, direction: isRTL ? 'rtl' : 'ltr' } as ViewStyle}>
              <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', gap: SP.xs, paddingHorizontal: SP.sm }}>
                <Pressable onPress={() => goBack()} hitSlop={12} accessibilityRole="button" accessibilityLabel={lang === 'ar' ? 'رجوع' : 'Back'}
                  style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={dir.back} size={26} color={colors.ink} />
                </Pressable>
                <Text numberOfLines={1} style={{ flex: 1, color: colors.ink, fontSize: 17, fontFamily: fontFor(lang, '700'), textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr' }}>{title}</Text>
              </View>
            </View>
          ),
        }}
      />
    );
  }
  return (
    <Stack.Screen
      options={{
        headerShown: true,
        title,
        ...(home
          ? {
              headerLeft: () => (
                <Pressable onPress={() => router.replace('/' as any)} hitSlop={12} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={dir.back} size={26} color={colors.ink} />
                </Pressable>
              ),
            }
          : {}),
      }}
    />
  );
}

// A small square button for the top bar (theme / back / etc.).
export function IconBtn({ icon, onPress }: { icon: IconName; onPress?: () => void }) {
  const { colors } = useUI();
  return (
    <Pressable onPress={onPress} style={{ width: 38, height: 38, borderRadius: R.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={18} color={colors.inkSoft} />
    </Pressable>
  );
}

// Directional chevron / arrow name that flips with language (web IC keys).
export function useDirIcon() {
  const { isRTL } = useUI();
  return {
    back: (isRTL ? 'chevR' : 'chevL') as IconName,
    forward: (isRTL ? 'back' : 'next') as IconName,
    chevronNext: (isRTL ? 'chevL' : 'chevR') as IconName,
  };
}

export const uiStyles = StyleSheet.create({
  divider: { height: StyleSheet.hairlineWidth },
});
