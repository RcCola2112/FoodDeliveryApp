import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import NotificationCard from '../../components/NotificationCard';
import ScreenHeader from '../../components/ScreenHeader';
import colors from '../../theme/colors';

import { api } from '../../services/api';
import { getSession } from '../../services/session';
import type { RiderNotification } from '../../services/types';

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<RiderNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadNotifications() {
        try {
          setLoading(true);
          setError(null);

          const session = await getSession();
          if (!session) {
            return;
          }

          const response = await api.getNotifications(session.userId);

          if (active) {
            setNotifications(response.notifications);
          }
        } catch (loadError) {
          if (active) {
            setError(loadError instanceof Error ? loadError.message : 'Unable to load notifications.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      void loadNotifications();

      return () => {
        active = false;
      };
    }, [])
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primaryOrange} size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <ScreenHeader title="Notifications" subtitle="Order and payout updates" />
      {notifications.length ? notifications.map((notification) => <NotificationCard key={notification.id} notification={notification} />) : <Text style={styles.empty}>No notifications yet.</Text>}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight },
  centered: { flex: 1, backgroundColor: colors.backgroundLight, alignItems: 'center', justifyContent: 'center' },
  empty: { color: colors.textSecondary },
  error: { color: colors.danger, marginTop: 12 },
});
