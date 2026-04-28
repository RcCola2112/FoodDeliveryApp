import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import ScreenHeader from '../../components/ScreenHeader';
import colors from '../../theme/colors';

import { api } from '../../services/api';
import { getSession } from '../../services/session';
import type { RiderEarningsData } from '../../services/types';

export default function EarningsScreen() {
  const [data, setData] = useState<RiderEarningsData>({ cards: [], recentDeliveries: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadEarnings() {
        try {
          setLoading(true);
          setError(null);

          const session = await getSession();
          if (!session) {
            return;
          }

          const response = await api.getEarnings(session.userId);
          if (active) {
            setData(response);
          }
        } catch (loadError) {
          if (active) {
            setError(loadError instanceof Error ? loadError.message : 'Unable to load earnings.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      void loadEarnings();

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

  const cards = Array.isArray(data?.cards) ? data.cards : [];
  const recentDeliveries = Array.isArray(data?.recentDeliveries) ? data.recentDeliveries : [];

  return (
    <View style={styles.container}>
      <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
        <ScreenHeader title="Earnings" subtitle="Today, week, month, and recent drops" />
      </View>
      <View style={{ flexDirection: 'row', padding: 16 }}>
        {cards.map((card) => (
          <View key={card.id} style={styles.card}>
            <Text style={styles.title}>{card.title}</Text>
            <Text style={styles.amount}>₱{card.amount.toFixed(2)}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.section}>Recent Deliveries</Text>
      <FlatList data={recentDeliveries} keyExtractor={(item) => item.id} contentContainerStyle={{ padding: 16 }} renderItem={({ item }) => (
        <View style={styles.row}>
          <View>
            <Text style={styles.orderId}>{item.id}</Text>
            <Text style={styles.meta}>{item.customer.address}</Text>
          </View>
          <Text style={styles.amountSmall}>₱{item.earnings.toFixed(2)}</Text>
        </View>
      )} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.backgroundLight },
  card: { backgroundColor: colors.deepBlue, padding: 12, borderRadius: 10, marginRight: 12, minWidth: 120 },
  title: { color: colors.cardBackground, fontSize: 12, opacity: 0.85 },
  amount: { color: colors.cardBackground, fontSize: 18, fontWeight: '700', marginTop: 6 },
  section: { color: colors.textPrimary, fontWeight: '700', paddingLeft: 16, marginTop: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.border, padding: 12, borderRadius: 10, marginBottom: 8 },
  orderId: { color: colors.textPrimary, fontWeight: '700' },
  meta: { color: colors.textSecondary },
  amountSmall: { color: colors.primaryOrange, fontWeight: '700' },
  error: { color: colors.danger, paddingHorizontal: 16, paddingBottom: 16 },
});
