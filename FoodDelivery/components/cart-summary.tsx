import { getCartTotals } from '@/lib/cart';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import { Link } from 'expo-router';
import React from 'react';
import { StyleSheet } from 'react-native';

export function CartSummary() {
  const totals = getCartTotals();

  return (
    <Card style={styles.container}>
      <ThemedText>Subtotal: ₱{totals.subtotal}</ThemedText>
      <ThemedText>Delivery: ₱{totals.delivery}</ThemedText>
      <ThemedText>Service: ₱{totals.service}</ThemedText>
      <ThemedText type="defaultSemiBold">Total: ₱{totals.total}</ThemedText>
      <Link href="/checkout" asChild>
        <Button style={styles.button}>Proceed to Checkout</Button>
      </Link>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.small },
  button: { marginTop: Spacing.small },
});
