import { Link } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import { getItem as storageGetItem } from '@/services/storage';
import { fetchFavorites } from '@/services/food-api';

export default function FavoritesScreen() {
  const [favorites, setFavorites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const token = await storageGetItem('token');
      if (!token) {
        setFavorites([]);
        setError('Please sign in to view favorites.');
        return;
      }
      const rows = await fetchFavorites(token);
      setFavorites(rows);
    } catch (e: any) {
      setFavorites([]);
      setError(String(e?.message || 'Failed to load favorites'));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Favorites</ThemedText>
      {loading ? <ActivityIndicator style={{ marginTop: 12 }} /> : null}
      {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

      {favorites.map((fav) => (
        <Link key={String(fav.id)} href={`/restaurant/${fav.restaurant_id}`} asChild>
          <TouchableOpacity>
            <Card>
              <ThemedText type="defaultSemiBold">{fav.restaurant_name || 'Restaurant'}</ThemedText>
              <ThemedText>{fav.restaurant_description || ''}</ThemedText>
              <View style={styles.row}>
                <ThemedText>Rating: {Number(fav.rating_avg || 0).toFixed(1)}</ThemedText>
                <ThemedText>{fav.created_at || ''}</ThemedText>
              </View>
            </Card>
          </TouchableOpacity>
        </Link>
      ))}

      {!loading && !error && favorites.length === 0 ? (
        <Card>
          <ThemedText>No favorites yet.</ThemedText>
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.medium,
    gap: Spacing.small,
    paddingBottom: 100,
  },
  row: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  error: {
    color: '#DC2626',
  },
});
