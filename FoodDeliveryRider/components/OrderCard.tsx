import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { RiderOrder } from '../services/types';
import colors from '../theme/colors';

type Props = {
  order: RiderOrder;
  onAccept?: () => void;
  onDecline?: () => void;
  onPress?: () => void;
  amountMode?: 'earnings' | 'total';
  showDeliveredDate?: boolean;
};

export default function OrderCard({ order, onAccept, onDecline, onPress, amountMode = 'earnings', showDeliveredDate = false }: Props) {
  const showActions = Boolean(onAccept || onDecline);
  const totalValue = Number((order as RiderOrder & { total?: number }).total ?? 0);
  const amountValue = amountMode === 'total' && Number.isFinite(totalValue) && totalValue > 0 ? totalValue : order.earnings;
  const deliveredDate = order.deliveredAt ? new Date(order.deliveredAt) : null;
  const deliveredDateLabel = deliveredDate && !Number.isNaN(deliveredDate.getTime())
    ? deliveredDate.toLocaleString()
    : null;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
      <View style={styles.row}>
        <Text style={styles.title}>{order.restaurant.name}</Text>
        <Text style={styles.earn}>₱{amountValue.toFixed(2)}</Text>
      </View>
      <Text style={styles.meta}>Pickup: {order.pickupDistance} · Customer: {order.customerDistance}</Text>
      {showDeliveredDate ? (
        <Text style={styles.deliveredMeta}>Delivered: {deliveredDateLabel || 'Date unavailable'}</Text>
      ) : null}
      {showActions ? (
        <View style={styles.actions}>
          {onDecline ? (
            <TouchableOpacity style={[styles.button, styles.decline]} onPress={onDecline}>
              <Text style={styles.declineText}>Decline</Text>
            </TouchableOpacity>
          ) : null}
          {onAccept ? (
            <TouchableOpacity style={[styles.button, styles.accept]} onPress={onAccept}>
              <Text style={styles.acceptText}>Accept</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.border, padding: 12, borderRadius: 12, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: colors.textPrimary, fontWeight: '700' },
  earn: { color: colors.primaryOrange, fontWeight: '700' },
  meta: { color: colors.textSecondary, marginTop: 6 },
  deliveredMeta: { color: colors.textSecondary, marginTop: 6, fontWeight: '600' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
  button: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, marginLeft: 8 },
  accept: { backgroundColor: colors.primaryOrange },
  decline: { backgroundColor: colors.deepBlue },
  acceptText: { color: colors.cardBackground, fontWeight: '700' },
  declineText: { color: colors.cardBackground },
});
