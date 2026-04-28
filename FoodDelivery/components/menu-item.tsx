import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

export function MenuItem({ item, onAdd }: { item: any; onAdd?: (i: any) => void }) {
  const price = Number(item?.price || 0);
  const originalPrice = Number(item?.originalPrice || 0);
  const hasOriginal = originalPrice > price;

  return (
    <ThemedView style={styles.row}>
      <View style={styles.leftContent}>
        <ThemedText type="defaultSemiBold" style={styles.name}>{item.name}</ThemedText>

        <View style={styles.priceRow}>
          <ThemedText style={styles.salePrice}>from ₱ {price.toFixed(2)}</ThemedText>
          {hasOriginal ? <ThemedText style={styles.originalPrice}>₱ {originalPrice.toFixed(2)}</ThemedText> : null}
        </View>

        {item?.description ? (
          <ThemedText style={styles.description} numberOfLines={2}>
            For reference: {item.description}
          </ThemedText>
        ) : null}

        {item?.popular ? (
          <View style={styles.popularRow}>
            <ThemedText style={styles.popularIcon}>🔥</ThemedText>
            <ThemedText>Popular</ThemedText>
          </View>
        ) : null}
      </View>

      <View style={styles.right}>
        {item?.image ? <Image source={item.image} style={styles.itemImage} contentFit="cover" /> : null}
        <TouchableOpacity style={styles.addBtn} onPress={() => onAdd && onAdd(item)}>
          <Ionicons name="add" size={28} color="#1F2937" />
        </TouchableOpacity>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: Spacing.medium,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    minHeight: 132,
  },
  leftContent: {
    flex: 1,
    paddingRight: Spacing.small,
  },
  name: {
    fontSize: 22,
    lineHeight: 26,
    marginBottom: 6,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  salePrice: {
    color: '#C0266D',
    fontSize: 20,
  },
  originalPrice: {
    textDecorationLine: 'line-through',
    color: '#6B7280',
    fontSize: 16,
  },
  description: {
    color: '#6B7280',
    fontSize: 15,
    lineHeight: 22,
  },
  popularRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  popularIcon: {
    fontSize: 16,
  },
  right: {
    width: 170,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  itemImage: {
    width: 170,
    height: 110,
    borderRadius: 55,
  },
  addBtn: {
    position: 'absolute',
    right: 2,
    bottom: 4,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
});
