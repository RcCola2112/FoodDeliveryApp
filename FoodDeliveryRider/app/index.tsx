import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { clearSession, getSession } from '../services/session';
import colors from '../theme/colors';

export default function IndexScreen() {
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const session = await getSession();

      if (
        session &&
        (String(session.userId || '').startsWith('rider_') ||
          String(session.token || '').startsWith('mock_token_'))
      ) {
        await clearSession();
      }

      if (!active) {
        return;
      }

      const refreshedSession = await getSession();
      router.replace(refreshedSession ? '/(tabs)/home' : '/(auth)/login');
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator color={colors.primaryOrange} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundLight,
  },
});