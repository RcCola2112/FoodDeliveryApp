import { Link } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import { getItem as storageGetItem } from '@/services/storage';
import { fetchMyOrders } from '@/services/food-api';

export default function OrdersListScreen() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const token = await storageGetItem('token');
      if (!token) {
        setOrders([]);
        setError('Please sign in to view your orders.');
        return;
      }
      const rows = await fetchMyOrders(token);
      setOrders(rows);
    } catch (e: any) {
      setOrders([]);
      setError(String(e?.message || 'Failed to load orders'));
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
      <ThemedText type="title">My Orders</ThemedText>
      {loading ? <ActivityIndicator style={{ marginTop: 12 }} /> : null}
      {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

      {orders.map((order) => (
        <Link key={String(order.id)} href={`/order/${order.id}`} asChild>
          <TouchableOpacity>
            <Card>
              <View style={styles.row}>
                <ThemedText type="defaultSemiBold">Order #{order.id}</ThemedText>
                <ThemedText>{String(order.status || '').replace(/_/g, ' ')}</ThemedText>
              </View>
              <ThemedText>
                Total: ₱{(Number(order.total_cents || 0) / 100).toFixed(2)}
              </ThemedText>
              <ThemedText>{order.created_at || ''}</ThemedText>
            </Card>
          </TouchableOpacity>
        </Link>
      ))}

      {!loading && !error && orders.length === 0 ? (
        <Card>
          <ThemedText>No orders yet.</ThemedText>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  error: {
    color: '#DC2626',
  },
});
