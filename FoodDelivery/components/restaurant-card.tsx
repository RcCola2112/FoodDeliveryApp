import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Radii, Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

type Restaurant = {
  id: string;
  name: string;
  rating: number;
  cuisine: string;
  distance: string;
  priceLevel: number;
  deliveryTime?: string;
  image: any;
  coverImage?: any;
};

export function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  const tint = useThemeColor({}, 'tint');

  return (
    <Link href={`/restaurant/${restaurant.id}`} asChild>
      <TouchableOpacity activeOpacity={0.9}>
        <Card style={styles.card}>
          <Image source={restaurant.coverImage || restaurant.image} style={styles.image} />

          <View style={styles.content}>
            <View style={styles.topRow}>
              <ThemedText type="defaultSemiBold" numberOfLines={1}>
                {restaurant.name}
              </ThemedText>
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={12} color="#F59E0B" />
                <ThemedText style={styles.ratingText}>{restaurant.rating.toFixed(1)}</ThemedText>
              </View>
            </View>

            <ThemedText>{restaurant.cuisine} · {'$'.repeat(restaurant.priceLevel)}</ThemedText>

            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="time-outline" size={14} color={tint} />
                <ThemedText>{restaurant.deliveryTime || '20-30 min'}</ThemedText>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="location-outline" size={14} color={tint} />
                <ThemedText>{restaurant.distance}</ThemedText>
              </View>
            </View>
          </View>
        </Card>
      </TouchableOpacity>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 138,
  },
  content: {
    padding: Spacing.medium,
    gap: Spacing.xsmall,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.small,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FF8C42',
    borderRadius: Radii.small,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  ratingText: {
    color: '#92400E',
    fontSize: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
