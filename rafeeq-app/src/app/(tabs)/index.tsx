import { Icon } from '@/components/Icon';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dashboard } from '@/components/dashboard';
import { TransferCard } from '@/components/TransferCard';
import { Group, ListRow, Section } from '@/components/list';
import { AwardFlag, UniMark } from '@/components/marks';
import { Btn, IconBadge, Row, Txt, useUI } from '@/components/ui';
import { campusFocus, campusOf, campusTone, SCHOLARSHIP_MARK } from '@/content/campus';
import { PHASES, statusFor } from '@/content/journey';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { setStatusOverride } from '@/theme/statusBar';
import { PALETTES, R, SP } from '@/theme/tokens';

export default function Home() {
  const { t, lang, colors, scheme, user, progress, phaseStatus, docs, issuing, toggleTheme, toggleLang } = useRafeeq();
  const { tx } = useUI();
  const insets = useSafeAreaInsets();
  const [showJourney, setShowJourney] = useState(false);
  // Fades a solid backdrop in behind the status bar once the photo scrolls away.
  const scrollY = useRef(new Animated.Value(0)).current;
  // The app bar sits on the photo, so the logo, name, buttons and status bar
  // take the photo's tone rather than the theme's. Once the photo has scrolled
  // away the status bar goes back to the theme.
  const tone = campusTone(user?.award?.uni.en);
  const bar = PALETTES[tone];
  const mark = tone === 'dark' ? require('@/assets/brand/rafeeq-bright.png') : require('@/assets/brand/rafeeq-dark.png');
  const [pastHero, setPastHero] = useState(false);
  const pastRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      setStatusOverride(pastHero ? null : tone === 'dark' ? 'light' : 'dark');
      return () => setStatusOverride(null);
    }, [pastHero, tone]),
  );
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
    useNativeDriver: true,
    listener: (e: any) => {
      const past = e.nativeEvent.contentOffset.y > 180;
      if (past !== pastRef.current) {
        pastRef.current = past;
        setPastHero(past);
      }
    },
  });
  if (!user?.award) return null;
  // Once every phase is approved the journey gives way to the dashboard, as on the web.
  const allDone = progress >= PHASES.length;
  const first = lang === 'ar' ? user.firstAr : user.firstEn;
  const a = user.award;
  // The hero wash, as on the web: the page colour of each theme (green, black
  // or cream).
  const darkWash = scheme === 'black' ? '0,0,0' : '11,32,23';
  const wash = scheme === 'light' ? '243,241,234' : darkWash;
  const topWash = tone === 'dark' ? darkWash : '243,241,234';
  const comma = lang === 'ar' ? '، ' : ', ';

  const phaseRows = PHASES.map((p, i) => {
    const st = statusFor(i, progress);
    const review = st === 'current' && phaseStatus[p.id] === 'submitted';
    const sub =
      st === 'approved' ? t('phase.status.approved') : review ? t('phase.status.submitted') : st === 'current' ? t('phase.status.inprogress') : t('phase.status.locked');
    return (
      <ListRow
        key={p.id}
        icon={st === 'locked' ? 'lock' : p.icon}
        iconColor={st === 'locked' ? colors.inkFaint : undefined}
        iconBg={st === 'locked' ? colors.lineSoft : undefined}
        title={t(p.nameKey)}
        sub={sub}
        dim={st === 'locked'}
        trailing={st === 'approved' ? <Icon name="check" size={16} color={colors.accent} /> : review ? <Icon name="clock" size={16} color={colors.amber} /> : null}
        onPress={() => router.push(`/phase/${p.id}`)}
      />
    );
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Animated.ScrollView
        contentContainerStyle={{ paddingBottom: SP.xxl }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}>
        {/* The student's own campus, edge to edge under the status bar, with the
            app bar laid over it. */}
        <View style={{ paddingTop: insets.top, paddingBottom: SP.xl + R.lg, overflow: 'hidden' }}>
          <Image source={campusOf(a.uni.en)} contentFit="cover" contentPosition={campusFocus(a.uni.en)} style={StyleSheet.absoluteFill} transition={200} />
          {/* The top of the wash matches the photo, under the app bar; the
              bottom blends into the theme's page colour. */}
          <LinearGradient
            colors={[`rgba(${topWash},0.55)`, `rgba(${topWash},0.45)`, `rgba(${wash},0.38)`, `rgba(${wash},0.9)`]}
            locations={[0, 0.28, 0.42, 1]}
            style={StyleSheet.absoluteFill}
          />

          <Row justify="space-between" style={{ paddingHorizontal: SP.lg, paddingVertical: SP.sm }}>
            <Row gap={SP.sm}>
              <Image source={mark} style={{ width: 26, height: 26 }} contentFit="contain" />
              <Txt size="body" weight="700" color={bar.ink}>{t('brand.name')}</Txt>
            </Row>
            <Row gap={SP.sm}>
              <RoundBtn tone={tone} black={scheme === 'black'} onPress={toggleTheme}>
                <Icon name={scheme !== 'light' ? 'sun' : 'moon'} size={17} color={bar.ink} />
              </RoundBtn>
              <RoundBtn tone={tone} black={scheme === 'black'} onPress={toggleLang}>
                <Txt size="sub" weight="700" color={bar.ink}>{lang === 'en' ? 'ع' : 'EN'}</Txt>
              </RoundBtn>
            </Row>
          </Row>

          <View style={{ paddingHorizontal: SP.lg, paddingTop: 40, gap: SP.sm }}>
            <Txt size="title" weight="800">{t('home.hello', { name: first })}</Txt>
            <Row gap={8}>
              <UniMark uni={a.uni} size={20} />
              <Txt size="sub" weight="700" style={{ flexShrink: 1 }}>{a.uni[lang]}</Txt>
            </Row>
            <Row gap={8}>
              <AwardFlag award={a} height={13} />
              <Txt size="sub" weight="600" style={{ flexShrink: 1 }}>{a.country[lang]}{comma}{a.degree[lang]}{comma}{a.major[lang]}</Txt>
            </Row>
            <Row gap={8} align="flex-start">
              <Image source={SCHOLARSHIP_MARK} tintColor={scheme === 'light' ? '#000' : undefined} style={{ width: 18, height: 18 }} contentFit="contain" />
              <Txt size="cap" muted style={{ flex: 1 }} numberOfLines={2}>{a.program[lang]}</Txt>
            </Row>
          </View>
        </View>

        {/* The content sheet, overlapping the photo's lower edge. */}
        <View style={{ marginTop: -R.lg, borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg, backgroundColor: colors.bg, paddingTop: SP.lg, paddingHorizontal: SP.lg, gap: SP.xl }}>
          {allDone ? (
            <>
              <TransferCard />
              <Dashboard />
              <Group>
                <ListRow
                  icon="route"
                  title={tx('رحلة الالتحاق', 'Your onboarding')}
                  sub={tx(`اكتملت المراحل الـ${PHASES.length} كلها`, `All ${PHASES.length} phases complete`)}
                  chevron={false}
                  trailing={
                    <View style={{ transform: [{ rotate: showJourney ? '180deg' : '0deg' }] }}>
                      <Icon name="down" size={15} color={colors.inkFaint} />
                    </View>
                  }
                  onPress={() => setShowJourney((v) => !v)}
                />
                {showJourney ? phaseRows : null}
              </Group>
            </>
          ) : (
            <>
              <CurrentPhase />
              <Section title={t('home.journey.title')}>
                <Group>{phaseRows}</Group>
              </Section>
              <Group>
                <ListRow
                  icon="doc"
                  title={t('files.title')}
                  sub={
                    issuing > 0
                      ? tx('جارٍ إصدار وثيقة…', 'Issuing a document…')
                      : docs.some((d) => d.pending)
                        ? tx('وثائق بانتظار التحقق', 'Documents waiting for verification')
                        : docs.length
                          ? t('files.card', { n: String(docs.length) })
                          : tx('لا توجد وثائق بعد', 'No documents yet')
                  }
                  onPress={() => router.push('/files' as any)}
                />
              </Group>
            </>
          )}
        </View>
      </Animated.ScrollView>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: insets.top,
          backgroundColor: colors.bg,
          opacity: scrollY.interpolate({ inputRange: [140, 220], outputRange: [0, 1], extrapolate: 'clamp' }),
        }}
      />
    </View>
  );
}

// The phase the student is on, with the one action that moves it forward.
function CurrentPhase() {
  const { t, colors, progress, phaseStatus } = useRafeeq();
  const { tx } = useUI();
  const p = PHASES[progress];
  if (!p) return null;
  const review = phaseStatus[p.id] === 'submitted';
  const pct = Math.round((progress / PHASES.length) * 100);
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: R.md, padding: SP.md, gap: SP.md }}>
      <Row gap={SP.md}>
        <IconBadge icon={p.icon} filled size={48} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size="h2" weight="700">{t(p.nameKey)}</Txt>
          <Txt size="cap" muted>{tx(`المرحلة ${progress + 1} من ${PHASES.length}`, `Phase ${progress + 1} of ${PHASES.length}`)}</Txt>
        </View>
      </Row>
      <View style={{ height: 6, borderRadius: R.pill, overflow: 'hidden', backgroundColor: colors.lineSoft }}>
        <View style={{ height: 6, width: `${pct}%`, borderRadius: R.pill, backgroundColor: colors.accent }} />
      </View>
      <Btn
        label={review ? tx('عرض الحالة', 'View status') : progress === 0 && !phaseStatus[p.id] ? tx('ابدأ المرحلة', 'Start phase') : tx('متابعة المرحلة', 'Continue phase')}
        onPress={() => router.push(`/phase/${p.id}`)}
      />
    </View>
  );
}

function RoundBtn({ children, onPress, tone, black }: { children: React.ReactNode; onPress: () => void; tone: 'dark' | 'light'; black?: boolean }) {
  const colors = PALETTES[tone];
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tone === 'dark' ? (black ? 'rgba(0,0,0,0.55)' : 'rgba(11,32,23,0.55)') : 'rgba(255,255,255,0.7)',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.line,
        opacity: pressed ? 0.7 : 1,
      })}>
      {children}
    </Pressable>
  );
}
