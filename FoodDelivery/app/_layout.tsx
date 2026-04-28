import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import 'react-native-reanimated';
import { ensureInitialized } from '@/lib/address';
import { getItem as storageGetItem } from '@/services/storage';
import { setCartUser } from '@/lib/cart';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  useEffect(() => {
    // Load persisted addresses from AsyncStorage on app startup
    void ensureInitialized();

    void (async () => {
      const rawUser = await storageGetItem('user');
      if (!rawUser) {
        setCartUser(null);
        return;
      }
      try {
        const user = JSON.parse(rawUser) as { id?: string };
        setCartUser(user?.id || null);
      } catch {
        setCartUser(null);
      }
    })();
  }, []);

  // Force light mode for better food delivery app experience
  return (
    <ThemeProvider value={DefaultTheme}>
      <Stack>
        <Stack.Screen name="auth/signin" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="dark" />
    </ThemeProvider>
  );
}
