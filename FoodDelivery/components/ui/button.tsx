import { ThemedText } from '@/components/themed-text';
import { Brand, Radii, Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleProp, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';

type ButtonProps = {
  children: React.ReactNode;
  onPress?: () => void;
  variant?: 'primary' | 'ghost' | 'outline';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

export function Button({ children, onPress, variant = 'primary', style, disabled }: ButtonProps) {
  const tint = useThemeColor({}, 'tint');
  const border = useThemeColor({}, 'border');
  const surface = useThemeColor({}, 'surface');

  const variantStyle =
    variant === 'ghost'
      ? [styles.ghost, { backgroundColor: 'transparent' }]
      : variant === 'outline'
        ? [styles.outline, { borderColor: border, backgroundColor: surface }]
        : [styles.primary, { backgroundColor: tint }];

  return (
    <TouchableOpacity disabled={disabled} onPress={onPress} style={[styles.btn, ...variantStyle, disabled && styles.disabled, style]}>
      <ThemedText style={variant === 'primary' ? styles.primaryText : { color: tint }} type="defaultSemiBold">
        {children}
      </ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: Spacing.medium - 2,
    paddingHorizontal: Spacing.medium,
    borderRadius: Radii.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: Brand.primaryOrange,
  },
  primaryText: {
    color: Brand.cardBackground,
  },
  ghost: {
    backgroundColor: 'transparent',
    paddingHorizontal: Spacing.small,
  },
  outline: {
    borderWidth: 1,
  },
  disabled: {
    opacity: 0.55,
  },
});
