// The app's opening: it takes over from the native splash (app.json), which
// shows only the byline on the brand green, and draws the mark into the space
// above it. It keeps drawing while the fonts and the saved state load, then
// fades to the app once a pass has finished and the app is ready.
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { DRAW_EASING, DRAW_MS, MarkReveal } from '@/components/RafeeqDraw';

// Must match the expo-splash-screen plugin in app.json, so the handover from
// the native splash doesn't move anything.
const LAUNCH_BG = '#0F2A20';
const BOX_W = 260; // imageWidth
// rafeeq-launch-byline.png is 1200 x 633; the mark sits at x 230, y 0 and is
// 742 wide in that canvas (measured from rafeeq-launch.png).
const K = BOX_W / 1200;
const BOX_H = 633 * K;
const MARK_X = 230 * K;
const MARK_W = 742 * K;

const HOLD_MS = 350; // the finished mark, before the fade or the next pass
const FADE_MS = 350;

export function LaunchScreen({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const reduce = useReducedMotion();
  const p = useSharedValue(reduce ? 1 : 0);
  const opacity = useSharedValue(1);
  const readyRef = useRef(ready);
  useEffect(() => {
    readyRef.current = ready;
  }, [ready]);
  const leaving = useRef(false);

  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    opacity.value = withTiming(0, { duration: FADE_MS, reduceMotion: ReduceMotion.Never }, (fin) => {
      if (fin) scheduleOnRN(onDone);
    });
  };

  // One pass of the stroke. When it ends: leave if the app is ready,
  // otherwise draw it again.
  const afterPass = () => {
    setTimeout(() => {
      if (readyRef.current) leave();
      else draw();
    }, HOLD_MS);
  };
  const draw = () => {
    p.value = 0;
    p.value = withTiming(1, { duration: DRAW_MS, easing: DRAW_EASING, reduceMotion: ReduceMotion.Never }, (fin) => {
      if (fin) scheduleOnRN(afterPass);
    });
  };

  useEffect(() => {
    if (!reduce) draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // With reduced motion the mark is shown whole; leave as soon as the app is ready.
  useEffect(() => {
    if (reduce && ready) leave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, ready]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      pointerEvents="none"
      // The native splash stays up until this has been laid out, so the two
      // never show a gap between them.
      onLayout={() => SplashScreen.hide()}
      style={[StyleSheet.absoluteFill, styles.root, fade]}>
      <View style={{ width: BOX_W, height: BOX_H }}>
        <Image source={require('@/assets/images/rafeeq-launch-byline.png')} style={StyleSheet.absoluteFill} contentFit="contain" transition={0} />
        <View style={{ position: 'absolute', left: MARK_X, top: 0 }}>
          <MarkReveal p={p} size={MARK_W} src={require('@/assets/brand/rafeeq-bright.png')} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 200, alignItems: 'center', justifyContent: 'center', backgroundColor: LAUNCH_BG },
});
