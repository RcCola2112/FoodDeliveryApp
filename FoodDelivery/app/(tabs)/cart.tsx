import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Link } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import { decrementCartItem, getCart, incrementCartItem, removeFromCart } from '@/lib/cart';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import { useRouter } from 'expo-router';

export default function CartScreen() {
  const [cart, setCart] = useState<any[]>(() => [...getCart()]);
  const [expandedRestaurantId, setExpandedRestaurantId] = useState<string | null>(null);
  const router = useRouter();

  const refreshCart = useCallback(() => {
    setCart([...getCart()]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshCart();
    }, [refreshCart])
  );

  const groupedCarts = useMemo(() => {
    const byRestaurant: Record<string, { restaurantId: string; restaurantName: string; deliveryTime: string; restaurantImage: any; items: any[]; subtotal: number; sortKey: number; itemCount: number }> = {};

    for (let index = 0; index < cart.length; index += 1) {
      const item = cart[index];
      const restaurantId = String(item?.restaurantId || 'unknown');
      if (!byRestaurant[restaurantId]) {
        const parsedTs = Date.parse(String(item?.cartCreatedAt || ''));
        const initialSortKey = Number.isFinite(parsedTs) ? parsedTs : index;
        byRestaurant[restaurantId] = {
          restaurantId,
          restaurantName: String(item?.restaurantName || 'Restaurant'),
          deliveryTime: String(item?.deliveryTime || '20-35 min'),
          restaurantImage: item?.restaurantImage || item?.image || null,
          items: [],
          subtotal: 0,
          sortKey: initialSortKey,
          itemCount: 0,
        };
      }

      const parsedTs = Date.parse(String(item?.cartCreatedAt || ''));
      const sortCandidate = Number.isFinite(parsedTs) ? parsedTs : index;
      byRestaurant[restaurantId].sortKey = Math.max(byRestaurant[restaurantId].sortKey, sortCandidate);
      byRestaurant[restaurantId].items.push(item);
      byRestaurant[restaurantId].subtotal += Number(item?.price || 0) * Number(item?.quantity || 1);
      byRestaurant[restaurantId].itemCount += Number(item?.quantity || 1);
    }

    return Object.values(byRestaurant).sort((a, b) => b.sortKey - a.sortKey);
  }, [cart]);
  const headerTitle = useMemo(() => {
    if (!expandedRestaurantId) return 'My Cart';
    const selected = groupedCarts.find((g) => g.restaurantId === expandedRestaurantId);
    if (!selected) return 'My Cart';
    return `Cart of ${selected.restaurantName}`;
  }, [expandedRestaurantId, groupedCarts]);

  function handleRemove(itemId: string, restaurantId: string) {
    removeFromCart(itemId, restaurantId);
    refreshCart();
  }

  function handleDecrement(itemId: string, restaurantId: string) {
    decrementCartItem(itemId, restaurantId);
    refreshCart();
  }

  function handleIncrement(itemId: string, restaurantId: string) {
    incrementCartItem(itemId, restaurantId);
    refreshCart();
  }

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.titleRow}>
        <View style={styles.titleWithIcon}>
          <Ionicons name="remove-circle" size={18} color="#EF4444" />
          <ThemedText type="title">{headerTitle}</ThemedText>
        </View>
        <Ionicons name="notifications-outline" size={18} color="#6B7280" />
      </View>

      {cart.length === 0 ? (
        <Card style={styles.emptyCard}>
          <MaterialCommunityIcons name="cart-outline" size={54} color="#9CA3AF" />
          <ThemedText type="subtitle">Your cart is empty</ThemedText>
          <ThemedText>Add items from restaurants to continue.</ThemedText>
          <Link href="/search" asChild>
            <Button style={styles.emptyButton}>Start ordering</Button>
          </Link>
        </Card>
      ) : (
        <View style={styles.groupList}>
          {groupedCarts.map((group) => (
            <Card key={group.restaurantId} style={styles.restaurantCard}>
              <View style={styles.restaurantHeader}>
                <TouchableOpacity
                  style={styles.restaurantMeta}
                  onPress={() => router.push(`/restaurant/${group.restaurantId}` as any)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${group.restaurantName} page`}>
                  {group.restaurantImage ? (
                    <Image source={group.restaurantImage} style={styles.restaurantLogo} contentFit="cover" />
                  ) : (
                    <View style={[styles.restaurantLogo, styles.restaurantLogoFallback]}>
                      <Ionicons name="storefront-outline" size={18} color="#6B7280" />
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <ThemedText type="defaultSemiBold" style={styles.restaurantName}>{group.restaurantName}</ThemedText>
                    <ThemedText style={styles.restaurantSub}>
                      {group.deliveryTime} • {group.itemCount} {group.itemCount === 1 ? 'item' : 'items'}
                    </ThemedText>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setExpandedRestaurantId((prev) => (prev === group.restaurantId ? null : group.restaurantId))}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Ionicons
                    name={expandedRestaurantId === group.restaurantId ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color="#6B7280"
                  />
                </TouchableOpacity>
              </View>

              {expandedRestaurantId === group.restaurantId ? (
                <View style={styles.itemsSection}>
                  {group.items.map((item: any) => (
                    <View key={`${group.restaurantId}-${item.id}`} style={styles.itemRow}>
                      <View style={styles.itemLeft}>
                        {item?.image ? (
                          <Image source={item.image} style={styles.itemImage} contentFit="cover" />
                        ) : (
                          <View style={[styles.itemImage, styles.restaurantLogoFallback]}>
                            <MaterialCommunityIcons name="food" size={16} color="#9CA3AF" />
                          </View>
                        )}
                        <View style={styles.itemTextWrap}>
                          <ThemedText type="defaultSemiBold">{item.name}</ThemedText>
                          <ThemedText>₱{(Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2)}</ThemedText>
                        </View>
                      </View>
                      <View style={styles.qtyWrap}>
                        <TouchableOpacity
                          onPress={() => handleDecrement(item.id, item.restaurantId)}
                          style={styles.qtyBtn}
                          accessibilityRole="button"
                          accessibilityLabel={`Decrease quantity for ${item.name}`}>
                          <Ionicons name="remove" size={14} color="#111827" />
                        </TouchableOpacity>
                        <ThemedText type="defaultSemiBold">{item.quantity || 1}</ThemedText>
                        <TouchableOpacity
                          onPress={() => handleIncrement(item.id, item.restaurantId)}
                          style={styles.qtyBtn}
                          accessibilityRole="button"
                          accessibilityLabel={`Increase quantity for ${item.name}`}>
                          <Ionicons name="add" size={14} color="#111827" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleRemove(item.id, item.restaurantId)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${item.name} from cart`}>
                          <Ionicons name="trash-outline" size={14} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}

              <View style={styles.subtotalRow}>
                <ThemedText type="defaultSemiBold">Subtotal</ThemedText>
                <ThemedText type="defaultSemiBold">₱{group.subtotal.toFixed(2)}</ThemedText>
              </View>

              <Button
                style={styles.viewCartBtn}
                variant="outline"
                onPress={() => router.push(`/checkout?restaurantId=${encodeURIComponent(group.restaurantId)}` as any)}>
                View your cart
              </Button>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.medium,
    gap: Spacing.small,
    paddingBottom: 100,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyCard: {
    alignItems: 'center',
    gap: Spacing.small,
    paddingVertical: 24,
  },
  emptyButton: {
    marginTop: 8,
  },
  groupList: {
    gap: Spacing.small,
  },
  restaurantCard: {
    gap: Spacing.small,
  },
  restaurantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  restaurantMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  restaurantLogo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
  },
  restaurantLogoFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  restaurantName: {
    fontSize: 20,
  },
  restaurantSub: {
    color: '#6B7280',
  },
  itemsSection: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: Spacing.small,
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  itemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemImage: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#E5E7EB',
  },
  itemTextWrap: {
    flex: 1,
  },
  qtyWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  qtyBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
  },
  subtotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  viewCartBtn: {
    marginTop: 2,
  },
});
