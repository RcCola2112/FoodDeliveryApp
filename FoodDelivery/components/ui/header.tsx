import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  const border = useThemeColor({}, 'border');

  return (
    <ThemedView style={[styles.container, { borderBottomColor: border }]}>
      <View>
        <ThemedText type="title">{title}</ThemedText>
        {subtitle ? <ThemedText>{subtitle}</ThemedText> : null}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.large,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
});
