import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { RiderNotification } from '../services/types';
import colors from '../theme/colors';

export default function NotificationCard({ notification }: { notification: RiderNotification }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{notification.title}</Text>
      <Text style={styles.body}>{notification.body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.border, padding: 12, borderRadius: 10, marginBottom: 10 },
  title: { color: colors.textPrimary, fontWeight: '700' },
  body: { color: colors.textSecondary, marginTop: 6 },
});
