import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import OrderCard from '../../components/OrderCard';
import ScreenHeader from '../../components/ScreenHeader';
import colors from '../../theme/colors';

import { api } from '../../services/api';
import { getSession } from '../../services/session';
import type { RiderOrdersData } from '../../services/types';

export default function OrdersScreen() {
  const router = useRouter();
  const [data, setData] = useState<RiderOrdersData>({ active: [], history: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadOrders() {
        try {
          setLoading(true);
          setError(null);

          const session = await getSession();

          if (!session) {
            router.replace('/(auth)/login');
            return;
          }

          const response = await api.getOrders(session.userId);

          if (active) {
            setData(response);
          }
        } catch (loadError) {
          if (active) {
            setError(loadError instanceof Error ? loadError.message : 'Unable to load orders.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      void loadOrders();

      return () => {
        active = false;
      };
    }, [router])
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
      <ScreenHeader title="Orders" subtitle="Track active and completed deliveries" />
      <Text style={styles.header}>Active Deliveries</Text>
      {data.active.length ? data.active.map((order) => <OrderCard key={order.id} order={order} amountMode="total" onPress={() => router.push(`/order-details?id=${order.id}`)} />) : <Text style={styles.empty}>No active deliveries</Text>}

      <Text style={styles.header}>History</Text>
      {data.history.length ? data.history.map((order) => <OrderCard key={order.id} order={order} amountMode="total" showDeliveredDate onPress={() => router.push(`/order-details?id=${order.id}`)} />) : <Text style={styles.empty}>No past deliveries</Text>}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.backgroundLight, flex: 1 },
  centered: { backgroundColor: colors.backgroundLight, flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { color: colors.textPrimary, fontWeight: '700', marginBottom: 8 },
  empty: { color: colors.textSecondary, paddingVertical: 12 },
  error: { color: colors.danger, paddingTop: 12 },
});
