import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';

import colors from '../theme/colors';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  tone?: 'orange' | 'blue' | 'green';
};

export default function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  tone = 'orange',
}: Props) {
  const backgroundColor =
    tone === 'blue' ? colors.deepBlue : tone === 'green' ? colors.success : colors.primaryOrange;

  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      style={[styles.button, { backgroundColor }, isDisabled && styles.disabled]}
      onPress={onPress}
      disabled={isDisabled}
    >
      {loading ? <ActivityIndicator color={colors.cardBackground} /> : <Text style={styles.label}>{label}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.6,
  },
  label: {
    color: colors.cardBackground,
    fontWeight: '700',
  },
});
