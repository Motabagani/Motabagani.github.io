import { Icon } from '@/components/Icon';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fontFor } from '@/theme/fonts';
import { useRafeeq } from '@/theme/RafeeqProvider';

export default function TabsLayout() {
  const { colors, lang, isRTL } = useRafeeq();
  const ar = lang === 'ar';
  const insets = useSafeAreaInsets();
  const arWeb = ar && Platform.OS === 'web';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.inkFaint,
        // The bar lays its tabs out in a plain row; the direction puts Journey
        // on the right in Arabic.
        // On web, Arabic labels need a little more room than the default 49pt bar
        // gives them (the height has to include the bottom inset once set).
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line, direction: isRTL ? 'rtl' : 'ltr', ...(arWeb ? { height: 56 + insets.bottom } : {}) },
        // Mada sits taller than Grandezza; squeezed to the bar's height the
        // Arabic labels were clipped to their dots.
        tabBarLabelStyle: { fontSize: 10.5, fontFamily: fontFor(lang, '600'), ...(arWeb ? { lineHeight: 16, flexShrink: 0 } : {}) },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: ar ? 'رحلتي' : 'Journey',
          tabBarIcon: ({ color, size }) => <Icon name="route" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: ar ? 'الخدمات' : 'Services',
          tabBarIcon: ({ color, size }) => <Icon name="seal" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="requests"
        options={{
          title: ar ? 'طلباتي' : 'Requests',
          tabBarIcon: ({ color, size }) => <Icon name="inbox" size={size} color={color as string} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: ar ? 'ملفّي' : 'Profile',
          tabBarIcon: ({ color, size }) => <Icon name="user" size={size} color={color as string} />,
        }}
      />
    </Tabs>
  );
}
