import { addToCart } from '@/lib/cart';
import { fetchRestaurantById, fetchRestaurantMenu, type UiMenuItem, type UiRestaurant } from '@/services/food-api';
import { MenuItem } from '@/components/menu-item';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Radii, Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

export default function RestaurantScreen() {
  const params = useLocalSearchParams();
  const id = String(params.id || '');
  const [restaurant, setRestaurant] = useState<UiRestaurant | null>(null);
  const [menu, setMenu] = useState<UiMenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const tint = useThemeColor({}, 'tint');
  const textSecondary = useThemeColor({}, 'placeholder');

  useEffect(() => {
    let mounted = true;

    Promise.all([fetchRestaurantById(id), fetchRestaurantMenu(id)])
      .then(([restaurantData, menuData]) => {
        if (!mounted) return;
        setRestaurant(restaurantData);
        setMenu(menuData);
      })
      .catch(() => {
        if (mounted) setLoadError('Unable to load restaurant from backend.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [id]);

  function handleAdd(item: any) {
    if (!restaurant) return;
    addToCart({
      ...item,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      restaurantImage: restaurant.logoImage || restaurant.image,
      deliveryTime: restaurant.deliveryTime,
    });
    setTick((t) => t + 1);
  }

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="small" color={tint} />
      </View>
    );
  }

  if (!restaurant) {
    return (
      <View style={styles.loadingWrap}>
        <ThemedText>{loadError || 'Restaurant not found.'}</ThemedText>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Card style={styles.heroCard}>
        <View style={styles.coverShell}>
          <Image source={restaurant.coverImage || restaurant.image} style={styles.coverImage} contentFit="cover" />

          <View style={styles.heroActionsRow}>
            <View style={styles.spacer} />
            <View style={styles.heroActions}>
              <TouchableOpacity style={styles.iconBtn}>
                  <Ionicons name="information-circle-outline" size={24} color="#0D2B45" style={styles.iconGlow} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconBtn}>
                  <Ionicons name="heart-outline" size={24} color="#0D2B45" style={styles.iconGlow} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconBtn}>
                  <Ionicons name="share-social-outline" size={24} color="#0D2B45" style={styles.iconGlow} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.logoWrap}>
            <Image source={restaurant.logoImage || restaurant.image} style={styles.logoImage} contentFit="cover" />
          </View>
        </View>

        <View style={styles.nameCard}>
          <ThemedText type="title" style={styles.restaurantName} numberOfLines={2}>
            {restaurant.name}
          </ThemedText>
          <View style={styles.ratingRow}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Ionicons key={i} name="star" size={26} color="#FF6A00" style={styles.starGlow} />
            ))}
            <ThemedText type="defaultSemiBold" style={styles.ratingText}>
              {restaurant.rating.toFixed(1)} (100+ ratings)
            </ThemedText>
          </View>
        </View>

        <View style={styles.infoRowBottom}>
          <View style={styles.infoItem}>
            <Ionicons name="time-outline" size={16} color={tint} />
            <ThemedText style={styles.metaText}>{restaurant.deliveryTime || '20-35 min'}</ThemedText>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="location-outline" size={16} color={tint} />
            <ThemedText style={styles.metaText}>{restaurant.distance}</ThemedText>
          </View>
          <ThemedText style={{ color: textSecondary }}>{restaurant.cuisine}</ThemedText>
        </View>
      </Card>

      <Card>
        <ThemedText type="subtitle" style={{ marginBottom: Spacing.medium }}>Menu</ThemedText>
        <View style={styles.menuList}>
          {menu.map((m) => (
            <MenuItem key={m.id} item={m} onAdd={handleAdd} />
          ))}
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.medium, paddingBottom: Spacing.large, gap: Spacing.medium },
  heroCard: {
    paddingTop: Spacing.small,
    paddingHorizontal: Spacing.small,
    overflow: 'hidden',
  },
  coverShell: {
    position: 'relative',
    height: 220,
    borderRadius: 22,
    overflow: 'hidden',
  },
  heroActionsRow: {
    position: 'absolute',
    top: Spacing.small,
    left: Spacing.small,
    right: Spacing.small,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spacer: {
    width: 24,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  iconGlow: {
    textShadowColor: 'rgba(255,255,255,0.85)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
    shadowColor: '#FFFFFF',
    shadowOpacity: 0.65,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  logoWrap: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    transform: [{ translateX: -70 }, { translateY: -70 }],
    width: 140,
    height: 140,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  logoImage: {
    width: 112,
    height: 112,
    borderRadius: 16,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  nameCard: {
    marginTop: -26,
    backgroundColor: 'transparent',
    borderRadius: 18,
    paddingHorizontal: Spacing.small,
    paddingTop: Spacing.small,
    paddingBottom: 0,
    alignItems: 'center',
  },
  restaurantName: {
    fontSize: 36,
    lineHeight: 40,
    textAlign: 'center',
    color: '#1F2937',
    textShadowColor: 'rgba(255,255,255,0.95)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  ratingRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  ratingText: {
    fontSize: 16,
    marginLeft: 6,
    textDecorationLine: 'underline',
    textShadowColor: 'rgba(255,255,255,0.8)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  starGlow: {
    textShadowColor: 'rgba(255,106,0,0.55)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  infoRowBottom: {
    marginTop: Spacing.small,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: Spacing.medium,
  },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: {
    fontSize: 15,
  },
  menuList: { gap: 0 },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.medium,
  },
});
