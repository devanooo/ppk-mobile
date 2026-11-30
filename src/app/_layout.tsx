
import '@/global.css';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { berandaUntuk } from '@/features/auth/beranda';
import { useNotifikasi } from '@/features/notifikasi/use-notifikasi';
import { pasangHandlerNotifikasi, siapkanSaluranAndroid } from '@/lib/notifikasi';
import { SessionProvider, useSession } from '@/store/session-store';

SplashScreen.preventAutoHideAsync();
pasangHandlerNotifikasi();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    void siapkanSaluranAndroid();
  }, []);

  return (
    <SessionProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <NavigasiAkar />
      </ThemeProvider>
    </SessionProvider>
  );
}

function NavigasiAkar() {
  const { user, authLoading } = useSession();

  useNotifikasi(user?.id ?? null);

  // Tunggu Firebase menyelesaikan pemulihan sesi.
  if (authLoading) {
    return null;
  }

  const beranda = user ? berandaUntuk(user.peran) : '/';

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={user === null} redirectTo={beranda}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>

      <Stack.Protected guard={user?.peran === 'praktikan'} redirectTo={beranda}>
        <Stack.Screen name="(praktikan)" />
      </Stack.Protected>

      <Stack.Protected guard={user?.peran === 'asprak'} redirectTo={beranda}>
        <Stack.Screen name="(asisten)" />
      </Stack.Protected>

      <Stack.Protected guard={user?.peran === 'aslab'} redirectTo={beranda}>
        <Stack.Screen name="(aslab)" />
      </Stack.Protected>
    </Stack>
  );
}
