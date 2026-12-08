import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Btn, Txt } from '@/components/ui';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { SP } from '@/theme/tokens';

export default function Onboarding() {
  const { t, colors, scheme, enterConcept } = useRafeeq();
  const insets = useSafeAreaInsets();
  const mark = scheme !== 'light' ? require('@/assets/brand/rafeeq-bright.png') : require('@/assets/brand/rafeeq-dark.png');

  return (
    <LinearGradient colors={scheme === 'black' ? ['#141414', '#000000'] : scheme === 'dark' ? ['#123d2e', '#071c17'] : ['#eef5f0', '#e3efe7']} style={{ flex: 1 }}>
      <View style={{ flex: 1, paddingHorizontal: SP.xl, paddingTop: insets.top + SP.xl, paddingBottom: insets.bottom + SP.lg }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: SP.lg }}>
          <Image source={mark} style={{ width: 96, height: 96 }} contentFit="contain" />
          <Txt size="title" weight="800" center>{t('intro.title')}</Txt>
          <Txt size="body" muted center style={{ maxWidth: 360 }}>{t('intro.body')}</Txt>
        </View>
        <Btn label={t('intro.cta')} onPress={enterConcept} />
      </View>
    </LinearGradient>
  );
}
