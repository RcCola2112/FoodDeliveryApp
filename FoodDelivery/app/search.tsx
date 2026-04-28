import { RestaurantCard } from '@/components/restaurant-card';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/ui/header';
import { Radii, Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { fetchRestaurants, type UiRestaurant } from '@/services/food-api';

const FILTERS = ['All', 'Fast Food', 'Filipino', 'Korean', 'Vegetarian', 'Vegan'];

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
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
    return restaurants.filter((r) => {
      const matchesFilter = selectedFilter === 'All' || r.cuisine === selectedFilter;
      const matchesQuery =
        query.trim().length === 0 ||
        r.name.toLowerCase().includes(query.toLowerCase()) ||
        r.cuisine.toLowerCase().includes(query.toLowerCase());
      return matchesFilter && matchesQuery;
    });
  }, [query, selectedFilter, restaurants]);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Header title="Restaurants" subtitle="Find great food near you" />

      <View style={[styles.searchShell, { borderColor: border }]}>
        <Ionicons name="search" size={18} color="#6B7280" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search restaurants or dishes"
          placeholderTextColor="#6B7280"
          style={styles.searchInput}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
        {FILTERS.map((f) => {
          const selected = f === selectedFilter;
          return (
            <TouchableOpacity
              key={f}
              style={[
                styles.filterChip,
                selected && { backgroundColor: tint, borderColor: tint },
              ]}
              onPress={() => setSelectedFilter(f)}>
              <ThemedText style={selected ? { color: '#fff' } : {}}>{f}</ThemedText>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ThemedText style={styles.resultCount}>{filtered.length} results</ThemedText>

      {loading ? <ActivityIndicator size="small" color={tint} /> : null}
      {loadError ? <ThemedText>{loadError}</ThemedText> : null}

      {filtered.length > 0 ? (
        filtered.map((r) => <RestaurantCard key={r.id} restaurant={r} />)
      ) : (
        <Card>
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={48} color="#ccc" />
            <ThemedText style={{ marginTop: Spacing.medium }}>No restaurants found</ThemedText>
          </View>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.medium, gap: Spacing.medium, paddingBottom: Spacing.xlarge },
  searchShell: { flexDirection: 'row', alignItems: 'center', gap: Spacing.small, paddingHorizontal: Spacing.medium, paddingVertical: Spacing.small, borderWidth: 1, borderRadius: Radii.default, backgroundColor: '#fff' },
  searchInput: { flex: 1, padding: Spacing.small },
  filterScroll: { marginBottom: Spacing.medium },
  filterChip: { paddingHorizontal: Spacing.medium, paddingVertical: Spacing.small, borderRadius: 20, borderWidth: 1, borderColor: '#E5E7EB', marginRight: Spacing.small, backgroundColor: '#fff' },
  resultCount: { fontSize: 12, opacity: 0.7, marginBottom: Spacing.small },
  emptyState: { alignItems: 'center', paddingVertical: Spacing.xlarge },
});
