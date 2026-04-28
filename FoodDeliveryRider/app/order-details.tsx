import { useFocusEffect } from '@react-navigation/native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { api } from '../services/api';
import { getSession } from '../services/session';
import type { RiderOrder, RiderSession } from '../services/types';
import type { Coordinates } from '../services/types';
import colors from '../theme/colors';

export default function OrderDetails() {
  const params = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const id = typeof params.id === 'string' ? params.id : '';

  const [session, setSession] = useState<RiderSession | null>(null);
  const [order, setOrder] = useState<RiderOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [riderLocation, setRiderLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [roadRoute, setRoadRoute] = useState<Coordinates[]>([]);
  const [proofPreviewVisible, setProofPreviewVisible] = useState(false);
  const scrollRef = useRef<ScrollView | null>(null);

  const money = (value: number | undefined) => `P${Number(value || 0).toFixed(2)}`;
  const orderStatus = String(order?.status || '').toLowerCase();
  const isDelivered = orderStatus === 'delivered';

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadOrder() {
        try {
          setLoading(true);
          setError(null);

          const activeSession = await getSession();
          if (!activeSession) {
            router.replace('/(auth)/login');
            return;
          }

          const response = await api.getOrder(id);

          if (!active) {
            return;
          }

          setSession(activeSession);
          setOrder(response);
        } catch (loadError) {
          if (active) {
            setError(loadError instanceof Error ? loadError.message : 'Unable to load order details.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      async function startLocationTracking() {
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') {
            return;
          }

          const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
          if (active && current?.coords) {
            setRiderLocation({
              latitude: current.coords.latitude,
              longitude: current.coords.longitude,
            });
          }
        } catch {
          if (active) {
            setRiderLocation(null);
          }
        }
      }

      void loadOrder();
      void startLocationTracking();

      return () => {
        active = false;
      };
    }, [id, router])
  );

  useEffect(() => {
    let active = true;

    async function fetchRoadRoute() {
      const customerCoords = order?.customer.coords || null;
      if (!riderLocation || !customerCoords) {
        setRoadRoute([]);
        return;
      }

      try {
        const start = `${riderLocation.longitude},${riderLocation.latitude}`;
        const end = `${customerCoords.longitude},${customerCoords.latitude}`;
        const url = `https://router.project-osrm.org/route/v1/driving/${start};${end}?overview=full&geometries=geojson`;
        const response = await fetch(url);
        const payload = await response.json().catch(() => null);
        const coordinates = payload?.routes?.[0]?.geometry?.coordinates;

        if (!active || !Array.isArray(coordinates)) {
          return;
        }

        const mapped = coordinates
          .map((point: [number, number]) => ({
            latitude: Number(point[1]),
            longitude: Number(point[0]),
          }))
          .filter((point: Coordinates) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude));

        setRoadRoute(mapped.length > 1 ? mapped : []);
      } catch {
        if (active) {
          setRoadRoute([]);
        }
      }
    }

    void fetchRoadRoute();

    return () => {
      active = false;
    };
  }, [
    riderLocation?.latitude,
    riderLocation?.longitude,
    order?.customer.coords?.latitude,
    order?.customer.coords?.longitude,
  ]);

  const action = useMemo(() => {
    if (!order) {
      return { label: 'Accept Order', disabled: true as boolean, onPress: () => {} };
    }

    if (String(order.status || '').toLowerCase() === 'delivered') {
      return { label: 'Delivered', disabled: true as boolean, onPress: () => {} };
    }

    if (order.status === 'picked_up') {
      return {
        label: 'Continue to Drop Off',
        disabled: false,
        onPress: () => router.replace(`/order-dropoff?orderId=${order.id}`),
      };
    }

    if (order.assignmentStatus || order.status === 'assigned') {
      return {
        label: 'Continue to Pickup',
        disabled: false,
        onPress: () => router.replace(`/order-pickup?orderId=${order.id}`),
      };
    }

    const canAcceptStatuses = ['pending', 'confirmed', 'preparing', 'ready_for_pickup'];
    const canAccept = canAcceptStatuses.includes(String(order.status || '').toLowerCase());

    return {
      label: canAccept ? 'Accept Order' : 'Waiting for Restaurant',
      disabled: !canAccept,
      onPress: async () => {
        if (!session || !order) {
          return;
        }

        try {
          setSubmitting(true);
          await api.acceptOrder(order.id, session.userId);
          router.replace(`/order-pickup?orderId=${order.id}`);
        } catch (acceptError) {
          setError(acceptError instanceof Error ? acceptError.message : 'Unable to accept order.');
        } finally {
          setSubmitting(false);
        }
      },
    };
  }, [order, router, session]);

  if (loading || !order) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primaryOrange} size="large" />
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    );
  }

  const processSteps = [
    {
      title: 'Order Accepted',
      description: 'Confirm order details and prepare for pickup.',
      done: Boolean(order.assignmentStatus) || ['assigned', 'picked_up', 'delivered'].includes(String(order.status || '').toLowerCase()),
    },
    {
      title: 'Pickup at Restaurant',
      description: `Collect order from ${order.restaurant.name}.`,
      done: ['picked_up', 'delivered'].includes(String(order.status || '').toLowerCase()) || String(order.assignmentStatus || '').toLowerCase() === 'picked_up',
    },
    {
      title: 'Drop-off to Customer',
      description: `Deliver to ${order.customer.name}.`,
      done: String(order.status || '').toLowerCase() === 'delivered' || String(order.assignmentStatus || '').toLowerCase() === 'delivered',
    },
  ];

  const proofImageUrl = order.deliveryProof?.imageUrl || null;
  const proofImageSource = proofImageUrl ? { uri: proofImageUrl } : require('../assets/images/splash-icon.png');

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: `Order ${order.id}` }} />
      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Text style={styles.section}>Live Map</Text>
        <View style={styles.mapCard}>
          {(() => {
            try {
              // eslint-disable-next-line @typescript-eslint/no-require-imports
              const Maps = require('react-native-maps');
              const MapView = Maps.default || Maps;
              const { Marker, Polyline, UrlTile } = Maps;

              const restaurantCoords = order.restaurant.coords || null;
              const customerCoords = order.customer.coords || null;
              const center = riderLocation || restaurantCoords || customerCoords || { latitude: 14.5995, longitude: 120.9842 };
              const straightRoute = riderLocation && customerCoords ? [riderLocation, customerCoords] : [];
              const route = roadRoute.length > 1 ? roadRoute : straightRoute;

              return (
                <MapView
                  style={{ flex: 1 }}
                  region={{
                    latitude: center.latitude,
                    longitude: center.longitude,
                    latitudeDelta: 0.02,
                    longitudeDelta: 0.02,
                  }}
                >
                  <UrlTile urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maximumZ={19} />
                  {riderLocation ? <Marker coordinate={riderLocation} title="Rider (You)" pinColor={colors.success} /> : null}
                  {restaurantCoords ? <Marker coordinate={restaurantCoords} title="Restaurant" pinColor={colors.primaryOrange} /> : null}
                  {customerCoords ? <Marker coordinate={customerCoords} title="Customer" pinColor={colors.deepBlue} /> : null}
                  {route.length > 1 ? <Polyline coordinates={route} strokeColor={colors.primaryOrange} strokeWidth={4} /> : null}
                </MapView>
              );
            } catch {
              return (
                <View style={styles.mapFallback}>
                  <Text style={styles.meta}>Install react-native-maps to view locations.</Text>
                </View>
              );
            }
          })()}
        </View>

        {isDelivered ? (
          <>
            <Text style={styles.section}>Delivery Snapshot</Text>
            <TouchableOpacity
              style={styles.previewCard}
              activeOpacity={0.95}
              onPress={() => setProofPreviewVisible(true)}
            >
              <Image
                source={proofImageSource}
                style={styles.previewImage}
                resizeMode="cover"
              />
              <View style={styles.previewOverlay}>
                <Text style={styles.previewTitle}>Order #{order.id.slice(0, 8)}</Text>
                <Text style={styles.previewMeta}>From {order.restaurant.name} to {order.customer.name}</Text>
              </View>
            </TouchableOpacity>
            <Text style={styles.tapHint}>Tap the image to expand.</Text>

            <Text style={styles.section}>Delivery Process</Text>
            <View style={styles.card}>
              {processSteps.map((step, index) => (
                <View key={step.title} style={[styles.stepRow, index === processSteps.length - 1 && { marginBottom: 0 }]}>
                  <View style={styles.stepMarkerColumn}>
                    <View style={[styles.stepDot, step.done ? styles.stepDotDone : styles.stepDotPending]} />
                    {index < processSteps.length - 1 ? <View style={styles.stepLine} /> : null}
                  </View>
                  <View style={styles.stepTextColumn}>
                    <Text style={styles.title}>{step.title}</Text>
                    <Text style={styles.meta}>{step.description}</Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : (
          <View style={styles.statusCard}>
            <Text style={styles.title}>Order in progress</Text>
            <Text style={styles.meta}>Use the route screens to accept, pick up, and complete the delivery.</Text>
          </View>
        )}

        <Text style={styles.section}>Restaurant</Text>
        <View style={styles.card}>
          <Text style={styles.title}>{order.restaurant.name}</Text>
          <Text style={styles.meta}>{order.restaurant.address}</Text>
        </View>

        <Text style={styles.section}>Customer</Text>
        <View style={styles.card}>
          <Text style={styles.title}>{order.customer.name}</Text>
          <Text style={styles.meta}>{order.customer.address}</Text>
          <Text style={styles.meta}>Phone: {(order as unknown as { customerPhone?: string | null }).customerPhone || '-'}</Text>
        </View>

        <Text style={styles.section}>Items</Text>
        <View style={styles.card}>
          {(order.items || []).map((item, index) => (
            <View key={`${item.name}-${index}`} style={styles.rowBetween}>
              <Text style={styles.meta}>{item.qty}x {item.name}</Text>
              <Text style={styles.meta}>{money((item as unknown as { lineTotal?: number; unitPrice?: number }).lineTotal ?? (((item as unknown as { unitPrice?: number }).unitPrice || 0) * item.qty))}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.section}>Total Amount</Text>
        <View style={styles.card}>
          <View style={styles.rowBetween}><Text style={styles.meta}>Subtotal</Text><Text style={styles.meta}>{money((order as unknown as { subtotal?: number }).subtotal)}</Text></View>
          <View style={styles.rowBetween}><Text style={styles.meta}>Delivery Fee</Text><Text style={styles.meta}>{money((order as unknown as { deliveryFee?: number }).deliveryFee)}</Text></View>
          <View style={styles.rowBetween}><Text style={styles.title}>Total Due</Text><Text style={styles.title}>{money(order.total)}</Text></View>
        </View>

        {!isDelivered ? (
          <TouchableOpacity
            style={[styles.primaryButton, (submitting || action.disabled) && styles.buttonDisabled]}
            onPress={() => void action.onPress()}
            disabled={submitting || action.disabled}
          >
            <Text style={styles.primaryButtonText}>{submitting ? 'Please wait...' : action.label}</Text>
          </TouchableOpacity>
        ) : (
          <View style={[styles.primaryButton, styles.deliveredButton]}>
            <Text style={styles.primaryButtonText}>Delivered</Text>
          </View>
        )}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </ScrollView>

      <Modal
        visible={proofPreviewVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setProofPreviewVisible(false)}
      >
        <View style={styles.previewModalBackdrop}>
          <TouchableOpacity
            style={styles.previewModalCloseArea}
            activeOpacity={1}
            onPress={() => setProofPreviewVisible(false)}
          >
            <Image source={proofImageSource} style={styles.previewModalImage} resizeMode="contain" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.previewModalButton} onPress={() => setProofPreviewVisible(false)}>
            <Text style={styles.previewModalButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight },
  centered: { flex: 1, backgroundColor: colors.backgroundLight, alignItems: 'center', justifyContent: 'center', padding: 16 },
  section: { color: colors.textPrimary, fontWeight: '700', marginTop: 8 },
  previewCard: { height: 210, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, marginTop: 8, backgroundColor: colors.cardBackground },
  previewImage: { width: '100%', height: '100%' },
  tapHint: { color: colors.textSecondary, marginTop: 6, fontSize: 12 },
  previewOverlay: { position: 'absolute', left: 10, right: 10, bottom: 10, backgroundColor: 'rgba(17,24,39,0.65)', borderRadius: 10, padding: 10 },
  previewTitle: { color: '#FFFFFF', fontWeight: '700' },
  previewMeta: { color: '#E5E7EB', marginTop: 2 },
  previewModalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', alignItems: 'center' },
  previewModalCloseArea: { width: '100%', flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, paddingTop: 24 },
  previewModalImage: { width: '100%', height: '100%' },
  previewModalButton: { marginBottom: 24, backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999 },
  previewModalButtonText: { color: '#FFFFFF', fontWeight: '700' },
  mapCard: { height: 220, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, marginTop: 8, backgroundColor: colors.cardBackground },
  mapFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: { backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.border, padding: 12, borderRadius: 10, marginTop: 8 },
  statusCard: { backgroundColor: colors.cardBackground, borderWidth: 1, borderColor: colors.border, padding: 12, borderRadius: 10, marginTop: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepRow: { flexDirection: 'row', marginBottom: 10 },
  stepMarkerColumn: { width: 20, alignItems: 'center' },
  stepDot: { width: 12, height: 12, borderRadius: 6, marginTop: 4 },
  stepDotDone: { backgroundColor: colors.success },
  stepDotPending: { backgroundColor: '#D1D5DB' },
  stepLine: { width: 2, flex: 1, backgroundColor: '#D1D5DB', marginTop: 4 },
  stepTextColumn: { flex: 1, paddingLeft: 8 },
  title: { color: colors.textPrimary, fontWeight: '700' },
  meta: { color: colors.textSecondary, marginTop: 4 },
  primaryButton: { marginTop: 14, backgroundColor: colors.deepBlue, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  primaryButtonText: { color: colors.cardBackground, fontWeight: '700', fontSize: 18 },
  deliveredButton: { backgroundColor: colors.success },
  buttonDisabled: { opacity: 0.6 },
  errorText: { color: colors.danger, marginTop: 12, textAlign: 'center' },
});
