// Hold to confirm, for anything that can't be undone (signing out wipes the
// demo, ending study, withdrawing). A tap does nothing; holding fills the
// button from the reading edge with a light haptic, letting go early drains it
// back, and a full hold confirms with a success haptic. Mirrors the web
// HoldButton (src/rafeeq/ui/HoldButton.jsx). Ordinary submits stay a tap.

import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { Row, Txt, useUI } from '@/components/ui';
import { R, SP } from '@/theme/tokens';

const tick = (fn: () => Promise<void>) => { if (Platform.OS !== 'web') fn().catch(() => {}); };

export function HoldButton({ label, icon, onConfirm, tone = 'outline', ms = 1100, height = 52, disabled, style }: {
  label: string;
  icon?: IconName;
  onConfirm: () => void;
  tone?: 'outline' | 'solid';
  ms?: number;
  height?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, isRTL } = useUI();
  const p = useRef(new Animated.Value(0)).current;
  const run = useRef<Animated.CompositeAnimation | null>(null);
  const [w, setW] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => () => run.current?.stop(), []);

  const press = () => {
    if (disabled || done) return;
    tick(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
    p.stopAnimation((v) => {
      run.current = Animated.timing(p, { toValue: 1, duration: ms * (1 - v), easing: Easing.inOut(Easing.quad), useNativeDriver: false });
      run.current.start(({ finished }) => {
        if (!finished) return;
        setDone(true);
        tick(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
        setTimeout(onConfirm, 240);
      });
    });
  };
  const release = () => {
    if (done) return;
    run.current?.stop();
    run.current = Animated.timing(p, { toValue: 0, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    run.current.start();
  };

  const solid = tone === 'solid';
  const base = solid ? colors.red : 'transparent';
  const fill = solid ? '#00000047' : colors.red;
  const ink = solid ? '#fff' : colors.red;
  const side = isRTL ? { right: 0 } : { left: 0 };
  const scale = p.interpolate({ inputRange: [0, 0.04, 1], outputRange: [1, 0.975, 0.975] });

  const content = (color: string) => (
    <Row gap={SP.sm} justify="center" style={{ height, paddingHorizontal: SP.md }}>
      {(done ? 'check' : icon) && <Icon name={(done ? 'check' : icon) as IconName} size={18} color={color} />}
      <Txt size="body" weight="700" color={color} fit>{label}</Txt>
    </Row>
  );

  return (
    <Pressable onPressIn={press} onPressOut={release} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityHint={isRTL ? 'اضغط مطوّلًا للتأكيد' : 'Press and hold to confirm'}>
      <Animated.View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        style={[{ height, borderRadius: R.pill, borderWidth: solid ? 0 : 1, borderColor: colors.red, backgroundColor: base, overflow: 'hidden', opacity: disabled ? 0.5 : 1, transform: [{ scale }] }, style]}>
        {content(ink)}
        {/* The fill, with the label again in white, widening from the reading
            edge: the text changes colour exactly where the fill has reached. */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, ...side, width: p.interpolate({ inputRange: [0, 1], outputRange: [0, w] }), overflow: 'hidden', backgroundColor: fill }}>
          <View style={{ position: 'absolute', top: 0, bottom: 0, ...side, width: w }}>{content('#fff')}</View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}
