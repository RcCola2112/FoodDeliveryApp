import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import { getItem as storageGetItem } from '@/services/storage';
import { fetchNotifications } from '@/services/food-api';

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const token = await storageGetItem('token');
      if (!token) {
        setNotifications([]);
        setError('Please sign in to view notifications.');
        return;
      }
      const rows = await fetchNotifications(token);
      setNotifications(rows);
    } catch (e: any) {
      setNotifications([]);
      setError(String(e?.message || 'Failed to load notifications'));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Notifications</ThemedText>
      {loading ? <ActivityIndicator style={{ marginTop: 12 }} /> : null}
      {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

      {notifications.map((n) => (
        <Card key={String(n.id)}>
          <ThemedText type="defaultSemiBold">{n.title || 'Notification'}</ThemedText>
          <ThemedText>{n.body || ''}</ThemedText>
          <ThemedText>{n.created_at || ''}</ThemedText>
        </Card>
      ))}

      {!loading && !error && notifications.length === 0 ? (
        <Card>
          <ThemedText>No notifications yet.</ThemedText>
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.medium,
    gap: Spacing.small,
    paddingBottom: 100,
  },
  error: {
    color: '#DC2626',
  },
});
