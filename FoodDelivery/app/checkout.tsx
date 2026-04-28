import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Modal, Platform, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { AddressInput, DeliveryAddress, addNewAddress, forceRefreshAddresses, getAddresses, getDeliveryAddress, updateAddress, setDefaultAddress } from '@/lib/address';
import {
  clearCart,
  clearCartByRestaurant,
  getCart,
  getCartByRestaurant,
  getCartTotals,
  getCartTotalsByRestaurant,
  removeFromCart,
} from '@/lib/cart';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Radii, Spacing } from '@/constants/theme';
import { createCustomerOrder } from '@/services/food-api';
import { reverseGeocodeWithNominatim } from '@/services/geocoding';
import { getItem as storageGetItem, setItem as storageSetItem } from '@/services/storage';

type AddressFormState = {
  label: string;
  recipientName: string;
  contactNumber: string;
  houseNumber: string;
  buildingName: string;
  street: string;
  barangay: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
  deliveryNote: string;
  latitude: number | null;
  longitude: number | null;
};

const INITIAL_FORM: AddressFormState = {
  label: '',
  recipientName: '',
  contactNumber: '',
  houseNumber: '',
  buildingName: '',
  street: '',
  barangay: '',
  city: '',
  province: '',
  postalCode: '',
  country: 'Philippines',
  deliveryNote: '',
  latitude: null,
  longitude: null,
};

function buildReadableDetails(form: AddressFormState): string {
  const lineOne = [form.houseNumber, form.buildingName, form.street].filter(Boolean).join(' ');
  const lineTwo = [form.barangay, form.city, form.province].filter(Boolean).join(', ');
  const lineThree = [form.postalCode, form.country].filter(Boolean).join(' ');
  return [lineOne, lineTwo, lineThree].filter(Boolean).join(', ');
}

function toAddressForm(address?: DeliveryAddress): AddressFormState {
  if (!address) {
    return INITIAL_FORM;
  }

  return {
    label: address.label ?? '',
    recipientName: address.recipientName ?? '',
    contactNumber: address.contactNumber ?? '',
    houseNumber: address.houseNumber ?? '',
    buildingName: address.buildingName ?? '',
    street: address.street ?? '',
    barangay: address.barangay ?? '',
    city: address.city ?? '',
    province: address.province ?? '',
    postalCode: address.postalCode ?? '',
    country: address.country ?? 'Philippines',
    deliveryNote: address.deliveryNote ?? '',
    latitude: address.latitude ?? null,
    longitude: address.longitude ?? null,
  };
}

export default function CheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const scopedRestaurantId = String(params.restaurantId || '');

  const [address, setAddress] = useState(() => getDeliveryAddress());
  const [addresses, setAddresses] = useState<DeliveryAddress[]>(() => getAddresses());
  const [addressForm, setAddressForm] = useState<AddressFormState>(INITIAL_FORM);
  const [isAddressModalVisible, setIsAddressModalVisible] = useState(false);
  const [isAddressFormModalVisible, setIsAddressFormModalVisible] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [hasSavedAddresses, setHasSavedAddresses] = useState(() => getAddresses().length > 0);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>(() => (scopedRestaurantId ? getCartByRestaurant(scopedRestaurantId) : getCart()));
  const [totals, setTotals] = useState(() => (scopedRestaurantId ? getCartTotalsByRestaurant(scopedRestaurantId) : getCartTotals()));

  const activeRestaurantName = String(cartItems[0]?.restaurantName || '').trim();
  const pageTitle = scopedRestaurantId
    ? `Cart of ${activeRestaurantName || 'Restaurant'}`
    : 'Checkout';

  const refreshCheckoutCart = useCallback(() => {
    const nextItems = scopedRestaurantId ? getCartByRestaurant(scopedRestaurantId) : getCart();
    const nextTotals = scopedRestaurantId ? getCartTotalsByRestaurant(scopedRestaurantId) : getCartTotals();
    setCartItems([...nextItems]);
    setTotals(nextTotals);
  }, [scopedRestaurantId]);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      (async () => {
        await forceRefreshAddresses();
        if (!mounted) return;

        const savedAddresses = getAddresses();
        let current = getDeliveryAddress();
        if (!current && savedAddresses.length > 0) {
          current = setDefaultAddress(savedAddresses[0].id);
        }
        setHasSavedAddresses(savedAddresses.length > 0);
        setAddresses(savedAddresses);
        setAddress(current);
        setAddressForm(toAddressForm(current));
        refreshCheckoutCart();
      })();

      return () => {
        mounted = false;
      };
    }, [refreshCheckoutCart])
  );

  async function confirm() {
    try {
      const token = await storageGetItem('token');
      if (!token) {
        Alert.alert('Sign in required', 'Please sign in before placing an order.');
        return;
      }

      if (!cartItems.length) {
        Alert.alert('Empty cart', 'Add items before placing an order.');
        return;
      }

      const deliveryAddressId = String(address?.id || '').trim();
      const deliveryAddressText = String(address?.details || '').trim();
      if (!deliveryAddressId || !deliveryAddressText) {
        setEditingAddressId(null);
        setAddressForm(toAddressForm(address));
        if (addresses.length > 0) {
          setIsAddressModalVisible(true);
        } else {
          setIsAddressFormModalVisible(true);
        }
        Alert.alert('Address required', 'Please add/select a delivery address before placing your order.');
        return;
      }

      const restaurantId = scopedRestaurantId || String(cartItems[0]?.restaurantId || '');
      if (!restaurantId) {
        Alert.alert('Missing restaurant', 'Unable to identify restaurant for this cart.');
        return;
      }

      const payload = {
        restaurant_id: restaurantId,
        delivery_address_id: deliveryAddressId,
        delivery_address: deliveryAddressText,
        subtotal: Number(totals.subtotal || 0),
        delivery_fee: Number(totals.delivery || 0),
        service_fee: Number(totals.service || 0),
        tax: 0,
        discount: Number(totals.discount || 0),
        currency: 'PHP',
        total: totals.total,
        items: cartItems.map((item: any) => ({
          menu_item_id: String(item.id),
          quantity: Number(item.quantity || 1),
          price: Number(item.price || 0),
          options: null,
        })),
      };

      setPlacingOrder(true);
      const created = await createCustomerOrder(payload, token);

      if (!created.order_id) {
        alert('Error: Order was created but no ID returned');
        setPlacingOrder(false);
        return;
      }

      // Save a local snapshot so the order screen can still render details
      // if the order details endpoint is unavailable on the host.
      const localSnapshot = {
        ok: true,
        order: {
          id: created.order_id,
          status: created.status || 'pending',
          created_at: new Date().toISOString(),
          delivery_address: address?.details || null,
          assignment_status: 'pending',
          rider_name: null,
          rider_phone: null,
          preparation_time_minutes: 15,
          total_cents: Math.round(Number(totals.total || 0) * 100),
        },
        items: cartItems.map((item: any, idx: number) => ({
          id: String(item?.id || `${created.order_id}-line-${idx}`),
          menu_item_id: String(item?.id || ''),
          name: String(item?.name || 'Item'),
          name_snapshot: String(item?.name || 'Item'),
          unit_price_cents: Math.round(Number(item?.price || 0) * 100),
          quantity: Number(item?.quantity || 1),
          total_price_cents: Math.round(Number(item?.price || 0) * Number(item?.quantity || 1) * 100),
          options: null,
          created_at: new Date().toISOString(),
        })),
        history: [
          {
            id: `${created.order_id}-h1`,
            status: created.status || 'pending',
            created_at: new Date().toISOString(),
          },
        ],
        summary: {
          item_count: cartItems.reduce((sum: number, item: any) => sum + Number(item?.quantity || 0), 0),
          subtotal: Number(totals.subtotal || 0),
          delivery_fee: Number(totals.delivery || 0),
          service_fee: Number(totals.service || 0),
          tax: 0,
          discount: Number(totals.discount || 0),
          total: Number(totals.total || 0),
          currency: 'PHP',
        },
      };
      await storageSetItem(`order_snapshot:${created.order_id}`, JSON.stringify(localSnapshot));

      if (scopedRestaurantId) {
        clearCartByRestaurant(scopedRestaurantId);
      } else {
        clearCart();
      }

      router.replace(`/order/${created.order_id}` as any);
    } catch (error: any) {
      Alert.alert('Order failed', error?.message || 'Failed to place order. Please try again.');
    } finally {
      setPlacingOrder(false);
    }
  }

  function openAddressModal() {
    const saved = getAddresses();
    const current = getDeliveryAddress();
    setAddresses(saved);
    setHasSavedAddresses(saved.length > 0);
    setAddress(current);
    setEditingAddressId(null);
    setAddressForm(toAddressForm(current));
    setIsAddressModalVisible(true);
  }

  function startAddAddress() {
    setEditingAddressId(null);
    setAddressForm(INITIAL_FORM);
    setIsAddressFormModalVisible(true);
  }

  function startEditAddress(id: string) {
    const selected = addresses.find((a) => a.id === id);
    if (!selected) {
      Alert.alert('Error', 'Address not found. Please refresh and try again.');
      return;
    }
    setEditingAddressId(id);
    setAddressForm(toAddressForm(selected));
    setIsAddressFormModalVisible(true);
  }

  function handleSaveAddress() {
    const label = addressForm.label.trim();
    const details = buildReadableDetails(addressForm).trim();
    const hasMeaningfulAddress = [
      addressForm.houseNumber,
      addressForm.buildingName,
      addressForm.street,
      addressForm.barangay,
      addressForm.city,
      addressForm.province,
      addressForm.postalCode,
    ].some((value) => String(value || '').trim() !== '');

    if (!label || !details) {
      Alert.alert('Missing details', 'Please enter an address label and at least one address detail.');
      return;
    }

    if (!hasMeaningfulAddress) {
      Alert.alert('Incomplete address', 'Please add street/barangay/city/province details. Country alone is not enough.');
      return;
    }

    const payload: AddressInput = {
      label,
      recipientName: addressForm.recipientName,
      contactNumber: addressForm.contactNumber,
      houseNumber: addressForm.houseNumber,
      buildingName: addressForm.buildingName,
      street: addressForm.street,
      barangay: addressForm.barangay,
      city: addressForm.city,
      province: addressForm.province,
      postalCode: addressForm.postalCode,
      country: addressForm.country,
      deliveryNote: addressForm.deliveryNote,
      latitude: addressForm.latitude,
      longitude: addressForm.longitude,
      details,
    };

    const targetAddressId = editingAddressId || '';
    const savePromise = targetAddressId
      ? updateAddress(targetAddressId, payload)
      : addNewAddress(payload);

    void (async () => {
      try {
        const saved = await savePromise;
        setAddress(saved);
        setAddresses(getAddresses());
        setAddressForm(toAddressForm(saved));
        setHasSavedAddresses(true);
        setEditingAddressId(null);
        setIsAddressFormModalVisible(false);
      } catch (error: any) {
        Alert.alert('Error', error?.message || 'Failed to save address. Please try again.');
      }
    })();
  }

  function handleSelectSavedAddress(id: string) {
    try {
      const selected = addresses.find((a) => a.id === id);
      if (!selected) {
        throw new Error('Address not found');
      }

      setDefaultAddress(id);
      setAddress(selected);
      setAddressForm(toAddressForm(selected));
      setEditingAddressId(null);
      setIsAddressModalVisible(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to select address. Please try again.');
    }
  }

  async function handleUseCurrentLocation() {
    try {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        Alert.alert('Location Error', 'Geolocation is not available on this device.');
        return;
      }

      const position = await new Promise<{ latitude: number; longitude: number }>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (value) => resolve({ latitude: value.coords.latitude, longitude: value.coords.longitude }),
          (error) => reject(new Error(error.message || 'Unable to get current location.')),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
        );
      });

      const result = await reverseGeocodeWithNominatim(position.latitude, position.longitude);
      setAddressForm((prev) => ({
        ...prev,
        latitude: position.latitude,
        longitude: position.longitude,
        houseNumber: result.houseNumber ?? prev.houseNumber,
        buildingName: result.buildingName ?? prev.buildingName,
        street: result.street ?? prev.street,
        barangay: result.barangay ?? prev.barangay,
        city: result.city ?? prev.city,
        province: result.province ?? prev.province,
        postalCode: result.postalCode ?? prev.postalCode,
        country: result.country ?? prev.country,
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to get your current location.';
      Alert.alert('Location Error', message);
    }
  }

  function updateForm<K extends keyof AddressFormState>(key: K, value: AddressFormState[K]) {
    setAddressForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleRemoveItem(item: any) {
    const restaurantId = scopedRestaurantId || String(item?.restaurantId || '');
    removeFromCart(String(item?.id || ''), restaurantId || undefined);
    refreshCheckoutCart();
  }

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <ThemedText type="title">{pageTitle}</ThemedText>

      <TouchableOpacity activeOpacity={0.85} onPress={openAddressModal}>
      <Card>
        <View style={styles.rowBetween}>
          <ThemedText type="defaultSemiBold">Deliver to</ThemedText>
          <Ionicons name="chevron-forward" size={16} color="#6B7280" />
        </View>
        <ThemedText>{address?.label ?? 'No address selected'}</ThemedText>
        <ThemedText>{address?.details ?? 'Add a delivery address'}</ThemedText>
      </Card>
      </TouchableOpacity>

      {/* Address Selection Modal */}
      <Modal
        visible={isAddressModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddressModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { flexDirection: 'column', maxHeight: '85%' }]}>
            <ScrollView showsVerticalScrollIndicator={true} scrollEventThrottle={16}>
              <ThemedText type="subtitle">Delivery Addresses</ThemedText>
              {addresses.length > 0 ? (
                <View style={{ gap: 8, marginTop: 6 }}>
                  <ThemedText>Choose saved address</ThemedText>
                  {addresses.map((a) => (
                    <View key={a.id} style={styles.savedAddressItem}>
                      <TouchableOpacity
                        onPress={() => handleSelectSavedAddress(a.id)}
                        activeOpacity={0.8}
                        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                      >
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <ThemedText type="defaultSemiBold">{a.label}</ThemedText>
                          <ThemedText style={{ color: '#6B7280' }}>{a.details}</ThemedText>
                        </View>
                        <Ionicons name={a.id === address?.id ? 'radio-button-on' : 'radio-button-off'} size={18} color={a.id === address?.id ? '#0EA5A4' : '#6B7280'} />
                      </TouchableOpacity>
                      <View style={styles.savedAddressActions}>
                        <TouchableOpacity onPress={() => startEditAddress(a.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                          <Ionicons name="create-outline" size={18} color="#6B7280" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <ThemedText>No saved addresses yet.</ThemedText>
              )}
            </ScrollView>
            <View style={styles.modalActions}>
              <Button variant="ghost" onPress={() => setIsAddressModalVisible(false)}>
                Close
              </Button>
              <Button onPress={startAddAddress}>Add New Address</Button>
            </View>
          </View>
        </View>
      </Modal>

      {/* Address Form Modal */}
      <Modal
        visible={isAddressFormModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setIsAddressFormModalVisible(false);
          setEditingAddressId(null);
        }}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { flexDirection: 'column', maxHeight: '85%' }]}>
            <ScrollView showsVerticalScrollIndicator={true} scrollEventThrottle={16}>
              <ThemedText type="subtitle">{editingAddressId ? 'Edit Delivery Address' : 'Add Delivery Address'}</ThemedText>
              <TextInput
                value={addressForm.label}
                onChangeText={(value) => updateForm('label', value)}
                placeholder="Address label (Home, Work)"
                placeholderTextColor="#6B7280"
                style={styles.addressInput}
              />
              <TextInput
                value={addressForm.recipientName}
                onChangeText={(value) => updateForm('recipientName', value)}
                placeholder="Recipient name"
                placeholderTextColor="#6B7280"
                style={styles.addressInput}
              />
              <TextInput
                value={addressForm.contactNumber}
                onChangeText={(value) => updateForm('contactNumber', value)}
                placeholder="Phone number"
                placeholderTextColor="#6B7280"
                keyboardType="phone-pad"
                style={styles.addressInput}
              />

              <View style={styles.modalActionRow}>
                <Button variant="outline" onPress={handleUseCurrentLocation}>
                  Use Current Location
                </Button>
              </View>

              {/* Map Display */}
              {addressForm.latitude !== null && addressForm.longitude !== null && (
                <View style={styles.mapContainer}>
                  {(() => {
                    try {
                      const MapView = require('react-native-maps').default;
                      const { Marker } = require('react-native-maps');
                      return (
                        <MapView
                          style={styles.map}
                          initialRegion={{
                            latitude: addressForm.latitude,
                            longitude: addressForm.longitude,
                            latitudeDelta: 0.05,
                            longitudeDelta: 0.05,
                          }}
                          onPress={(e: any) => {
                            const { latitude, longitude } = e.nativeEvent.coordinate;
                            updateForm('latitude', latitude);
                            updateForm('longitude', longitude);
                          }}
                        >
                          <Marker
                            coordinate={{
                              latitude: addressForm.latitude,
                              longitude: addressForm.longitude,
                            }}
                            title="Delivery Location"
                            draggable
                            onDragEnd={(e: any) => {
                              const { latitude, longitude } = e.nativeEvent.coordinate;
                              updateForm('latitude', latitude);
                              updateForm('longitude', longitude);
                            }}
                          />
                        </MapView>
                      );
                    } catch {
                      return <ThemedText style={{ color: '#6B7280' }}>Map not available on this platform</ThemedText>;
                    }
                  })()}
                </View>
              )}

              <TextInput
                value={addressForm.houseNumber}
                onChangeText={(value) => updateForm('houseNumber', value)}
                placeholder="House / Building"
                placeholderTextColor="#6B7280"
                style={styles.addressInput}
              />
              <TextInput
                value={addressForm.buildingName}
                onChangeText={(value) => updateForm('buildingName', value)}
                placeholder="Building name (optional)"
                placeholderTextColor="#6B7280"
                style={styles.addressInput}
              />
              <TextInput
                value={addressForm.street}
                onChangeText={(value) => updateForm('street', value)}
                placeholder="Street"
                placeholderTextColor="#6B7280"
                style={styles.addressInput}
              />
              <TextInput
                value={addressForm.barangay}
                onChangeText={(value) => updateForm('barangay', value)}
                placeholder="Barangay"
                placeholderTextColor="#6B7280"
                style={styles.addressInput}
              />
              <TextInput
                value={addressForm.city}
                onChangeText={(value) => updateForm('city', value)}
                placeholder="City"
                placeholderTextColor="#6B7280"
                style={styles.addressInput}
              />
              <TextInput
                value={addressForm.province}
                onChangeText={(value) => updateForm('province', value)}
                placeholder="Province"
                placeholderTextColor="#6B7280"
                style={styles.addressInput}
              />
              <TextInput
                value={addressForm.postalCode}
                onChangeText={(value) => updateForm('postalCode', value)}
                placeholder="Postal code"
                placeholderTextColor="#6B7280"
                keyboardType="number-pad"
                style={styles.addressInput}
              />
              <TextInput
                value={addressForm.country}
                onChangeText={(value) => updateForm('country', value)}
                placeholder="Country"
                placeholderTextColor="#6B7280"
                style={styles.addressInput}
              />
              <TextInput
                value={addressForm.deliveryNote}
                onChangeText={(value) => updateForm('deliveryNote', value)}
                placeholder="Delivery note"
                placeholderTextColor="#6B7280"
                style={styles.addressInput}
                multiline
              />
            </ScrollView>
            <View style={styles.modalActions}>
              <Button variant="ghost" onPress={() => {
                setIsAddressFormModalVisible(false);
                setEditingAddressId(null);
              }}>
                Cancel
              </Button>
              <Button onPress={handleSaveAddress}>Save Address</Button>
            </View>
          </View>
        </View>
      </Modal>

      <Card>
        <View style={styles.rowBetween}>
          <ThemedText type="defaultSemiBold">Payment Method</ThemedText>
          <Ionicons name="chevron-forward" size={16} color="#6B7280" />
        </View>
        <ThemedText>Cash on Delivery</ThemedText>
      </Card>

      <Card>
        <ThemedText type="subtitle">Order Items</ThemedText>
        {cartItems.map((item: any) => (
          <View key={item.id} style={styles.orderItemRow}>
            <View style={styles.orderItemLeft}>
              {item?.image ? (
                <Image source={item.image} style={styles.orderItemImage} contentFit="cover" />
              ) : (
                <View style={[styles.orderItemImage, styles.orderItemImageFallback]}>
                  <Ionicons name="fast-food-outline" size={14} color="#9CA3AF" />
                </View>
              )}
              <ThemedText>
                {item.name} x{item.quantity}
              </ThemedText>
            </View>
            <View style={styles.orderItemRight}>
              <ThemedText>PHP {(Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2)}</ThemedText>
              <TouchableOpacity
                onPress={() => handleRemoveItem(item)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${item.name} from order`}>
                <Ionicons name="trash-outline" size={16} color="#EF4444" />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </Card>

      <Card>
        <View style={styles.rowBetween}>
          <ThemedText>Subtotal</ThemedText>
          <ThemedText>PHP {totals.subtotal.toFixed(2)}</ThemedText>
        </View>
        <View style={styles.rowBetween}>
          <ThemedText>Delivery Fee</ThemedText>
          <ThemedText>PHP {totals.delivery.toFixed(2)}</ThemedText>
        </View>
        <View style={styles.rowBetween}>
          <ThemedText>Service Fee</ThemedText>
          <ThemedText>PHP {totals.service.toFixed(2)}</ThemedText>
        </View>
        <View style={styles.totalRow}>
          <ThemedText type="defaultSemiBold">Total</ThemedText>
          <ThemedText type="defaultSemiBold">PHP {totals.total.toFixed(2)}</ThemedText>
        </View>
      </Card>

      <Button onPress={confirm}>{placingOrder ? 'Placing Order...' : 'Place Order'}</Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.medium,
    gap: Spacing.small,
    paddingBottom: 100,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  orderItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 10,
  },
  orderItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  orderItemImage: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
  },
  orderItemImageFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  totalRow: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addressInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: Radii.default,
    paddingHorizontal: Spacing.small,
    paddingVertical: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.45)',
    justifyContent: 'center',
    padding: Spacing.medium,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.default,
    padding: Spacing.medium,
    gap: Spacing.small,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.small,
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  savedAddressItem: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: Radii.default,
    padding: Spacing.small,
  },
  savedAddressActions: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  mapContainer: {
    marginVertical: Spacing.small,
    borderRadius: Radii.default,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  map: {
    width: '100%',
    height: 250,
  },
});
