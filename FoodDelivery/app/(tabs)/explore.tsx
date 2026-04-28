import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { fetchRestaurants, type UiRestaurant } from '@/services/food-api';
import { RestaurantCard } from '@/components/restaurant-card';
import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

const QUICK_FILTERS = ['All', 'Nearby', 'Top Rated', 'Offers'];

export default function ExploreScreen() {
  const [query, setQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState('All');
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

  const filtered = useMemo(() => {
    const searched = restaurants.filter((restaurant) => {
      if (!query.trim()) return true;
      return (
        restaurant.name.toLowerCase().includes(query.toLowerCase()) ||
        restaurant.cuisine.toLowerCase().includes(query.toLowerCase())
      );
    });

    if (quickFilter === 'Top Rated') {
      return [...searched].sort((a, b) => b.rating - a.rating);
    }

    if (quickFilter === 'Nearby') {
      return [...searched].sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
    }

    return searched;
  }, [query, quickFilter, restaurants]);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <ThemedText type="title">Explore</ThemedText>

      <View style={[styles.searchShell, { borderColor: border }]}>
        <Ionicons name="search" size={18} color="#6B7280" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search..."
          placeholderTextColor="#6B7280"
          style={styles.searchInput}
        />
        <Ionicons name="mic-outline" size={16} color="#6B7280" />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
        {QUICK_FILTERS.map((item) => {
          const selected = quickFilter === item;
          return (
            <TouchableOpacity
              key={item}
              style={[styles.filterChip, selected && { backgroundColor: tint, borderColor: tint }]}
              onPress={() => setQuickFilter(item)}>
              <ThemedText style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
                {item}
              </ThemedText>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ThemedText type="subtitle" style={styles.sectionTitle}>
        Categories
      </ThemedText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {restaurants.slice(0, 4).map((item) => (
          <View key={item.id} style={styles.categoryCard}>
            <Image source={item.image} style={styles.categoryImage} />
            <ThemedText type="defaultSemiBold">{item.cuisine}</ThemedText>
          </View>
        ))}
      </ScrollView>

      <View style={styles.rowBetween}>
        <ThemedText type="subtitle">Top Picks</ThemedText>
        <ThemedText>{filtered.length} places</ThemedText>
      </View>

      {loading ? <ActivityIndicator size="small" color={tint} /> : null}
      {loadError ? <ThemedText>{loadError}</ThemedText> : null}

      {filtered.map((restaurant) => (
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
  searchShell: {
    borderRadius: Radii.default,
    borderWidth: 1,
    backgroundColor: '#fff',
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
  filterScroll: {
    marginTop: 4,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginRight: 8,
    backgroundColor: '#fff',
  },
  filterChipText: {
    color: '#6B7280',
    fontSize: 12,
  },
  filterChipTextSelected: {
    color: '#fff',
  },
  sectionTitle: {
    marginTop: 8,
  },
  categoryCard: {
    marginRight: Spacing.small,
    width: 120,
  },
  categoryImage: {
    width: 120,
    height: 84,
    borderRadius: Radii.default,
    marginBottom: 6,
  },
  rowBetween: {
    marginTop: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
