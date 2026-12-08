// The website's loading state (src/rafeeq/ui/RafeeqDraw.jsx): the mark
// uncovered by one stroke travelling along its spine, then held, then drawn
// again. The stroke is animated on the UI thread (Reanimated), so it keeps
// moving while JavaScript is busy rendering a document.
import { useEffect, useState } from 'react';
import { type ImageSourcePropType, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  type SharedValue,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Image as SvgImage, Mask, Path, Rect } from 'react-native-svg';

import { Txt, useUI } from '@/components/ui';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { SP } from '@/theme/tokens';

const { GESTURE, GESTURE_LENGTH } = require('../../../src/rafeeq/ui/drawPath.js') as { GESTURE: string; GESTURE_LENGTH: number };

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

const W = 776;
const H = 457;

let uid = 0;

// The mark uncovered up to `p` (0 to 1) of the stroke. The caller owns the
// timing: the busy overlay loops it, the launch screen draws one pass at a time.
export function MarkReveal({ p, size, src }: { p: SharedValue<number>; size: number; src: ImageSourcePropType }) {
  // One mask id per instance, as on the web.
  const [id] = useState(() => `rq-nib-${++uid}`);
  const nib = useAnimatedProps(() => ({ strokeDashoffset: GESTURE_LENGTH * (1 - p.value) }));
  // The stroke covers almost all of the mark; the flood closes the last slivers.
  const flood = useAnimatedProps(() => ({ opacity: p.value > 0.9 ? (p.value - 0.9) / 0.1 : 0 }));
  return (
    <Svg width={size} height={(size * H) / W} viewBox={`0 0 ${W} ${H}`} accessibilityRole="image" accessibilityLabel="Rafeeq">
      <Defs>
        <Mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
          <AnimatedPath
            d={GESTURE}
            fill="none"
            stroke="#fff"
            strokeWidth={100}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={[GESTURE_LENGTH, GESTURE_LENGTH]}
            animatedProps={nib}
          />
          <AnimatedRect x="0" y="0" width={W} height={H} fill="#fff" animatedProps={flood} />
        </Mask>
      </Defs>
      <SvgImage href={src} x="0" y="0" width={W} height={H} mask={`url(#${id})`} />
    </Svg>
  );
}

// The draw's timing, shared by both callers.
export const DRAW_MS = 1900;
export const DRAW_EASING = Easing.bezier(0.62, 0.02, 0.28, 1);

export function RafeeqDraw({ size = 120 }: { size?: number }) {
  const { scheme } = useRafeeq();
  const reduce = useReducedMotion();
  const p = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    if (reduce) return;
    // Draw (1.9 s, the web's curve), hold the finished mark, start again.
    p.value = withRepeat(
      withSequence(
        withTiming(1, { duration: DRAW_MS, easing: DRAW_EASING, reduceMotion: ReduceMotion.Never }),
        withTiming(1, { duration: 450 }),
        withTiming(0, { duration: 0 }),
      ),
      -1,
    );
  }, [p, reduce]);

  const src = scheme === 'light' ? require('@/assets/brand/rafeeq-dark.png') : require('@/assets/brand/rafeeq-bright.png');
  return <MarkReveal p={p} size={size} src={src} />;
}

// The full-screen wait, as the web's busy overlay: the page dimmed, the mark
// drawing itself, one line under it.
export function BusyOverlay({ label }: { label: string }) {
  const { colors } = useUI();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLiveRegion="polite"
      style={[StyleSheet.absoluteFill, { zIndex: 100, alignItems: 'center', justifyContent: 'center', gap: SP.md, backgroundColor: colors.bg + 'E6' }]}>
      <RafeeqDraw size={124} />
      {label ? <Txt size="sub" muted center>{label}</Txt> : null}
    </View>
  );
}
