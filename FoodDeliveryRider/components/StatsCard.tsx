import React from 'react';
import { StyleProp, Text, View, ViewStyle, StyleSheet } from 'react-native';
import colors from '../theme/colors';

export default function StatsCard({
  title,
  value,
  containerStyle,
}: {
  title: string;
  value: string | number;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.card, containerStyle]}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.deepBlue, padding: 12, borderRadius: 10, minWidth: 120 },
  title: { color: colors.cardBackground, fontSize: 12, opacity: 0.85 },
  value: { color: colors.cardBackground, fontSize: 18, fontWeight: '700', marginTop: 6 },
});
