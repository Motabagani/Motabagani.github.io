import { useFonts } from 'expo-font';
import { LocaleProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DeviceChrome, FrameInsets } from '@/components/DeviceChrome';
import { LaunchScreen } from '@/components/LaunchScreen';
import { BusyOverlay } from '@/components/RafeeqDraw';
import { fontFor, FONT_FILES } from '@/theme/fonts';
import { RafeeqProvider, useRafeeq } from '@/theme/RafeeqProvider';
import { useStatusOverride } from '@/theme/statusBar';

// The launch screen hides the native splash itself, once it is on screen.
SplashScreen.preventAutoHideAsync();

function Root() {
  const { colors, scheme, stage, lang, busy, issuing, isRTL } = useRafeeq();
  // A screen over a photo (the home) can override the theme's status bar.
  const bar = useStatusOverride() ?? (scheme !== 'light' ? 'light' : 'dark');
  return (
    <>
      <StatusBar style={bar} />
      {/* Guarded routes: only the screen matching the current stage is reachable,
          and expo-router moves to it automatically when the stage changes. This
          drives onboarding -> login -> app without manual navigation. */}
      {/* The app's language sets the native direction too: in Arabic the
          back button and the swipe-back edge sit on the right, and screens
          push in from the left. */}
      <LocaleProvider direction={isRTL ? 'rtl' : 'ltr'}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          // Native stack animation (enables iOS swipe-back); web stays still to
          // avoid a stale layer during the guard swap. Detail screens turn their
          // header on and get the OS back button, themed here.
          animation: Platform.OS === 'web' ? 'none' : 'default',
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontFamily: fontFor(lang, '700') },
          headerShadowVisible: false,
          // With view-controller-based status bar appearance, the native stack
          // owns the status bar; set it here so it follows the theme.
          statusBarStyle: bar,
          headerBackButtonDisplayMode: 'minimal',
        }}>
        <Stack.Protected guard={stage === 'onboarding'}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={stage === 'login'}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        {/* The tabs and every detail screen share one guard. Detail screens sit
            in the same stack as the tabs, so pushing one stacks it over the tabs
            and the OS back button has the tab to return to. They must be inside
            the guard too: left outside, a fresh install (stage = onboarding)
            fell back to a detail screen with nothing under it and no back. */}
        <Stack.Protected guard={stage === 'app'}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="phase/[id]" />
          <Stack.Screen name="service/[id]" />
          <Stack.Screen name="request/[id]" />
          <Stack.Screen name="messages" />
          <Stack.Screen name="files" />
        </Stack.Protected>
      </Stack>
      </LocaleProvider>
      {/* Slow work shows the mark drawing itself instead of a frozen screen:
          a task in progress, or documents being signed and rendered. */}
      {busy !== null || issuing > 0 ? <BusyOverlay label={busy ?? (lang === 'ar' ? 'جارٍ إصدار وثائقك…' : 'Issuing your documents…')} /> : null}
      {/* Status bar and home indicator for the framed web version only. */}
      <DeviceChrome bar={bar} />
    </>
  );
}

// Mounts only once the provider has hydrated (it renders nothing before).
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}

export default function RootLayout() {
  // The web's typefaces; the app waits for them so text doesn't reflow from
  // the system font. The launch screen covers the wait.
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  const [ready, setReady] = useState(false);
  const [launched, setLaunched] = useState(false);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <FrameInsets>
        {fontsLoaded || fontError ? (
          <RafeeqProvider>
            <Root />
            <Ready onReady={() => setReady(true)} />
          </RafeeqProvider>
        ) : null}
        {launched ? null : <LaunchScreen ready={ready} onDone={() => setLaunched(true)} />}
        </FrameInsets>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
