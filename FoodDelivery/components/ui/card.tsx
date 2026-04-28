import { ThemedView } from '@/components/themed-view';
import { Elevation, Radii, Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet } from 'react-native';

export function Card({ children, style }: { children: React.ReactNode; style?: any }) {
  const bg = useThemeColor({}, 'surface');
  const border = useThemeColor({}, 'border');
  return <ThemedView style={[styles.card, { backgroundColor: bg, borderColor: border }, style]}>{children}</ThemedView>;
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.medium,
    borderRadius: Radii.large,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: Elevation.medium,
    marginVertical: Spacing.small,
  },
});
