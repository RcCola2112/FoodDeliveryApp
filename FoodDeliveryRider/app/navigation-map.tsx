import { useFocusEffect } from '@react-navigation/native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { geocodeAddress } from '../services/geocoding';
import { api } from '../services/api';
import { getSession } from '../services/session';
import type { Coordinates, RiderOrder, RiderSession } from '../services/types';
import colors from '../theme/colors';

type Stage = 'accept' | 'pickup' | 'deliver';

export default function NavigationMap() {
  const params = useLocalSearchParams<{ orderId?: string }>();
  const router = useRouter();
  const orderId = typeof params.orderId === 'string' ? params.orderId : 'ORD-1001';
  const [order, setOrder] = useState<RiderOrder | null>(null);
  const [session, setSession] = useState<RiderSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [riderLocation, setRiderLocation] = useState<Coordinates | null>(null);
  const [resolvedRestaurant, setResolvedRestaurant] = useState<Coordinates | null>(null);
  const [resolvedCustomer, setResolvedCustomer] = useState<Coordinates | null>(null);
  const [roadRoute, setRoadRoute] = useState<Coordinates[]>([]);
  const locationWatchRef = useRef<Location.LocationSubscription | null>(null);

  const stage = useMemo<Stage>(() => {
    if (!order) {
      return 'accept';
    }

    if (order.assignmentStatus === 'picked_up' || order.status === 'picked_up') {
      return 'deliver';
    }

    if (order.assignmentStatus || order.status === 'assigned') {
      return 'pickup';
    }

    return 'accept';
  }, [order]);

  const stageTitle = stage === 'accept' ? 'Order Acceptance' : stage === 'pickup' ? 'Order Ready for Pick up' : 'Deliver Order';
  const primaryButtonLabel = stage === 'accept' ? 'Accept order' : stage === 'pickup' ? 'Pick up order' : 'Order Deliver';
  const destinationLabel = stage === 'deliver' ? 'Customer' : 'Restaurant';

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadMapData() {
        try {
          setLoading(true);
          setError(null);

          const activeSession = await getSession();
          if (!activeSession) {
            router.replace('/(auth)/login');
            return;
          }

          const response = await api.getOrder(orderId);

          const [restaurantCoords, customerCoords] = await Promise.all([
            response.restaurant.coords
              ? Promise.resolve(response.restaurant.coords)
              : geocodeAddress(response.restaurant.address),
            response.customer.coords
              ? Promise.resolve(response.customer.coords)
              : geocodeAddress(response.customer.address),
          ]);

          if (!active) {
            return;
          }

          setSession(activeSession);
          setOrder(response);
          setResolvedRestaurant(restaurantCoords);
          setResolvedCustomer(customerCoords);
        } catch (loadError) {
          if (active) {
            setError(loadError instanceof Error ? loadError.message : 'Unable to load route details.');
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
            if (active) {
              setError('Location permission is required to navigate from your current position.');
            }
            return;
          }

          const lastKnown = await Location.getLastKnownPositionAsync();
          if (active && lastKnown?.coords) {
            setRiderLocation({
              latitude: lastKnown.coords.latitude,
              longitude: lastKnown.coords.longitude,
            });
          }

          const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
          if (active && current?.coords) {
            setRiderLocation({
              latitude: current.coords.latitude,
              longitude: current.coords.longitude,
            });
          }

          locationWatchRef.current?.remove();
          locationWatchRef.current = await Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.Balanced,
              timeInterval: 3000,
              distanceInterval: 3,
            },
            (position) => {
              if (!active) {
                return;
              }
              setRiderLocation({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
              });
            }
          );
        } catch (locationError) {
          if (active) {
            setError(locationError instanceof Error ? locationError.message : 'Unable to read rider location.');
          }
        }
      }

      void loadMapData();
      void startLocationTracking();

      return () => {
        active = false;
        locationWatchRef.current?.remove();
        locationWatchRef.current = null;
      };
    }, [orderId, router])
  );

  const fallbackCenter = { latitude: 14.5995, longitude: 120.9842 };
  const restaurant = resolvedRestaurant || order?.restaurant.coords || null;
  const customer = resolvedCustomer || order?.customer.coords || null;
  const destination = stage === 'deliver' ? customer : restaurant;
  const mapCenter = riderLocation || destination || fallbackCenter;
  const straightRoute = riderLocation && destination ? [riderLocation, destination] : [];
  const route = roadRoute.length > 1 ? roadRoute : straightRoute;

  useEffect(() => {
    let active = true;

    async function fetchRoadRoute() {
      if (!riderLocation || !destination) {
        setRoadRoute([]);
        return;
      }

      try {
        const start = `${riderLocation.longitude},${riderLocation.latitude}`;
        const end = `${destination.longitude},${destination.latitude}`;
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
    destination?.latitude,
    destination?.longitude,
    riderLocation?.latitude,
    riderLocation?.longitude,
  ]);

  const runStageAction = async () => {
    if (!session || !order) {
      return;
    }

    try {
      setSubmitting(true);

      if (stage === 'accept') {
        await api.acceptOrder(order.id, session.userId);
      } else if (stage === 'pickup') {
        await api.pickupOrder(order.id, session.userId);
      } else {
        await api.deliverOrder(order.id, session.userId);
      }

      const refreshedOrder = await api.getOrder(order.id);
      setOrder(refreshedOrder);

      if (stage === 'deliver') {
        router.replace('/(tabs)/orders');
      }
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to update the order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.primaryOrange} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: stageTitle }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerCard}>
          <Text style={styles.headerTitle}>{stageTitle}</Text>
          <Text style={styles.headerSubtitle}>
            {stage === 'accept'
              ? 'Review the restaurant pickup and confirm the order.'
              : stage === 'pickup'
                ? 'Head to the restaurant and collect the parcel.'
                : 'Deliver the order to the customer address.'}
          </Text>
        </View>

        <View style={styles.mapCard}>
          {Platform.OS === 'web' ? (
            <View style={styles.mapFallback}>
              <Text style={styles.fallbackText}>{error || 'Map navigation not available on web.'}</Text>
            </View>
          ) : (
            (() => {
              try {
                // Load react-native-maps lazily so unsupported targets can fall back gracefully.
                // eslint-disable-next-line @typescript-eslint/no-require-imports
                const Maps = require('react-native-maps');
                const MapView = Maps.default || Maps;
                const { Marker, Polyline, UrlTile } = Maps;

                return (
                  <MapView
                    style={styles.map}
                    region={{
                      latitude: mapCenter.latitude,
                      longitude: mapCenter.longitude,
                      latitudeDelta: 0.02,
                      longitudeDelta: 0.02,
                    }}
                  >
                    <UrlTile urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maximumZ={19} />
                    {riderLocation ? <Marker coordinate={riderLocation} title="Rider (You)" pinColor={colors.success} /> : null}
                    {restaurant ? <Marker coordinate={restaurant} title="Restaurant" pinColor={colors.primaryOrange} /> : null}
                    {customer ? <Marker coordinate={customer} title="Customer" pinColor={colors.deepBlue} /> : null}
                    {route.length > 1 ? <Polyline coordinates={route} strokeColor={colors.primaryOrange} strokeWidth={4} /> : null}
                  </MapView>
                );
              } catch {
                return (
                  <View style={styles.mapFallback}>
                    <Text style={styles.fallbackText}>Install react-native-maps to enable navigation.</Text>
                  </View>
                );
              }
            })()
          )}
        </View>

        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
            <Text style={styles.legendText}>Rider</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.primaryOrange }]} />
            <Text style={styles.legendText}>Restaurant</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.deepBlue }]} />
            <Text style={styles.legendText}>Customer</Text>
          </View>
        </View>

        <View style={styles.routeCard}>
          <View style={styles.routeRow}>
            <Text style={styles.routeLabel}>From</Text>
            <Text style={styles.routeValue}>Your current location</Text>
          </View>
          <View style={styles.routeRow}>
            <Text style={styles.routeLabel}>To</Text>
            <Text style={styles.routeValue}>{destinationLabel}: {destinationLabel === 'Restaurant' ? order?.restaurant.address : order?.customer.address}</Text>
          </View>
          <Text style={styles.routeHint}>
            {stage === 'accept'
              ? 'Accept the order to start the route to the restaurant.'
              : stage === 'pickup'
                ? 'After pickup, the route will switch to the customer address.'
                : 'The route is now set to the customer drop-off point.'}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, submitting && styles.buttonDisabled]}
          onPress={() => void runStageAction()}
          disabled={submitting}
        >
          <Text style={styles.primaryButtonText}>{submitting ? 'Updating...' : primaryButtonLabel}</Text>
        </TouchableOpacity>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.backgroundLight },
  loadingContainer: { flex: 1, backgroundColor: colors.backgroundLight, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, paddingBottom: 24 },
  headerCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  headerTitle: { color: colors.textPrimary, fontSize: 20, fontWeight: '700' },
  headerSubtitle: { color: colors.textSecondary, marginTop: 6, lineHeight: 20 },
  mapCard: {
    height: 280,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardBackground,
  },
  map: { flex: 1 },
  mapFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  fallbackText: { color: colors.textSecondary, textAlign: 'center' },
  legendRow: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    color: colors.textSecondary,
    fontWeight: '600',
  },
  routeCard: {
    marginTop: 14,
    backgroundColor: colors.cardBackground,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  routeRow: { marginBottom: 10 },
  routeLabel: { color: colors.textSecondary, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 },
  routeValue: { color: colors.textPrimary, fontWeight: '700', marginTop: 4 },
  routeHint: { color: colors.textSecondary, marginTop: 8, lineHeight: 20 },
  primaryButton: {
    marginTop: 16,
    backgroundColor: colors.primaryOrange,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.7 },
  primaryButtonText: { color: colors.cardBackground, fontWeight: '700', fontSize: 16 },
  errorText: { color: colors.danger, marginTop: 12, textAlign: 'center' },
});
