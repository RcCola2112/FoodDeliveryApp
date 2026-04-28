import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import colors from '../theme/colors';

export default function DeliveryStatus() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Delivery Status</Text>
      <View style={styles.card}><Text style={{ color: colors.textSecondary }}>Order picked up</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: colors.backgroundLight, padding: 16 }, title: { color: colors.textPrimary, fontWeight: '700', marginBottom: 8 }, card: { backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.border, padding: 12, borderRadius: 10 } });
