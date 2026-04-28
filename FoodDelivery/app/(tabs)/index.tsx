import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { fetchRestaurants, type UiRestaurant } from '@/services/food-api';
import { RestaurantCard } from '@/components/restaurant-card';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Radii, Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

const CATEGORIES = [
  { key: 'All', label: 'All', icon: 'apps-outline' },
  { key: 'Fast Food', label: 'Fast Food', icon: 'fast-food-outline' },
  { key: 'Filipino', label: 'Filipino', icon: 'rice' },
  { key: 'Korean', label: 'Korean', icon: 'noodles' },
] as const;

export default function HomeScreen() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]['key']>('All');
  const [restaurants, setRestaurants] = useState<UiRestaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const border = useThemeColor({}, 'border');
  const tint = useThemeColor({}, 'tint');

  useEffect(() => {
    let mounted = true;
    fetchRestaurants()
      .then((rows) => {
        if (mounted) setRestaurants(rows);
      })
      .catch(() => {
        if (mounted) setLoadError('Unable to load restaurants from backend.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((restaurant) => {
      const categoryMatch = category === 'All' || restaurant.cuisine === category;
      const queryMatch =
        query.trim().length === 0 ||
        restaurant.name.toLowerCase().includes(query.toLowerCase()) ||
        restaurant.cuisine.toLowerCase().includes(query.toLowerCase());
      return categoryMatch && queryMatch;
    });
  }, [category, query, restaurants]);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.topHeader}>
        <View>
          <ThemedText style={styles.headerGreeting}>Hi, John!</ThemedText>
          <ThemedText style={styles.headerMeta}>123 Main St, City</ThemedText>
        </View>
        <Ionicons name="notifications" size={20} color="#0D2B45" />
      </View>

      <View style={[styles.searchShell, { borderColor: border, backgroundColor: '#fff' }]}>
        <Ionicons name="search" size={18} color="#6B7280" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search for restaurants"
          placeholderTextColor="#6B7280"
          style={styles.searchInput}
        />
      </View>

      <View style={styles.promoCard}>
        <View>
          <ThemedText style={styles.promoBig}>50% OFF</ThemedText>
          <ThemedText style={styles.promoSub}>Delivery fee on your first order</ThemedText>
        </View>
        <Link href="/search" asChild>
          <Button style={styles.orderButton}>Order Now</Button>
        </Link>
      </View>

      <View style={styles.categoryRow}>
        {CATEGORIES.map((item) => {
          const selected = item.key === category;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.categoryItem, selected && { backgroundColor: '#FF8C42' }]}
              onPress={() => setCategory(item.key)}>
              {'icon' in item && item.icon === 'rice' ? (
                <MaterialCommunityIcons name="rice" size={18} color={selected ? tint : '#6B7280'} />
              ) : 'icon' in item && item.icon === 'noodles' ? (
                <MaterialCommunityIcons name="noodles" size={18} color={selected ? tint : '#6B7280'} />
              ) : (
                <Ionicons name={item.icon} size={18} color={selected ? tint : '#6B7280'} />
              )}
              <ThemedText style={[styles.categoryLabel, selected && { color: tint }]}>{item.label}</ThemedText>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.sectionHeader}>
        <ThemedText type="subtitle">Popular Restaurants</ThemedText>
        <Link href="/search" asChild>
          <Button variant="ghost">See all</Button>
        </Link>
      </View>

      {loading ? <ActivityIndicator size="small" color={tint} /> : null}
      {loadError ? <ThemedText>{loadError}</ThemedText> : null}

      {filteredRestaurants.map((restaurant) => (
        <RestaurantCard key={restaurant.id} restaurant={restaurant} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.medium,
    gap: Spacing.small,
    paddingBottom: 90,
  },
  topHeader: {
    borderRadius: Radii.large,
    backgroundColor: '#FF6A00',
    padding: Spacing.medium,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerGreeting: {
    color: '#0D2B45',
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 30,
  },
  headerMeta: {
    color: '#1F2937',
    marginTop: 4,
  },
  searchShell: {
    marginTop: 6,
    borderRadius: Radii.default,
    borderWidth: 1,
    paddingHorizontal: Spacing.small,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.small,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  promoCard: {
    marginTop: 2,
    borderRadius: Radii.large,
    backgroundColor: '#FF6A00',
    paddingHorizontal: Spacing.medium,
    paddingVertical: Spacing.medium,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.small,
  },
  promoBig: {
    color: '#0D2B45',
    fontWeight: '800',
    fontSize: 28,
    lineHeight: 32,
  },
  promoSub: {
    color: '#1F2937',
    marginTop: 2,
  },
  orderButton: {
    backgroundColor: '#0D2B45',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  categoryRow: {
    marginTop: Spacing.small,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  categoryItem: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: Radii.default,
    alignItems: 'center',
    paddingVertical: 10,
    gap: 4,
    backgroundColor: '#fff',
  },
  categoryLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  sectionHeader: {
    marginTop: Spacing.small,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
