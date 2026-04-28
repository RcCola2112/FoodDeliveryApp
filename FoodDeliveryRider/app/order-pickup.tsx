import { useFocusEffect } from '@react-navigation/native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { geocodeAddress } from '../services/geocoding';
import { api } from '../services/api';
import { getSession } from '../services/session';
import type { Coordinates, RiderOrder, RiderSession } from '../services/types';
import colors from '../theme/colors';

export default function OrderPickup() {
  const params = useLocalSearchParams<{ orderId?: string }>();
  const router = useRouter();
  const orderId = typeof params.orderId === 'string' ? params.orderId : '';

  const [session, setSession] = useState<RiderSession | null>(null);
  const [order, setOrder] = useState<RiderOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [riderLocation, setRiderLocation] = useState<Coordinates | null>(null);
  const [restaurantCoords, setRestaurantCoords] = useState<Coordinates | null>(null);
  const [routeLine, setRouteLine] = useState<Coordinates[]>([]);
  const locationWatchRef = useRef<Location.LocationSubscription | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadData() {
        try {
          setLoading(true);
          setError(null);

          const activeSession = await getSession();
          if (!activeSession) {
            router.replace('/(auth)/login');
            return;
          }

          const response = await api.getOrder(orderId);
          const restaurant = response.restaurant.coords || (await geocodeAddress(response.restaurant.address));

          if (!active) {
            return;
          }

          setSession(activeSession);
          setOrder(response);
          setRestaurantCoords(restaurant);
        } catch (loadError) {
          if (active) {
            setError(loadError instanceof Error ? loadError.message : 'Unable to load order pickup map.');
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      async function startLocation() {
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') {
            if (active) {
              setError('Location permission is required for pickup navigation.');
            }
            return;
          }

          const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
          if (active && current?.coords) {
            setRiderLocation({ latitude: current.coords.latitude, longitude: current.coords.longitude });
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
              setRiderLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude });
            }
          );
        } catch (locationError) {
          if (active) {
            setError(locationError instanceof Error ? locationError.message : 'Unable to read rider location.');
          }
        }
      }

      void loadData();
      void startLocation();

      return () => {
        active = false;
        locationWatchRef.current?.remove();
        locationWatchRef.current = null;
      };
    }, [orderId, router])
  );

  useEffect(() => {
    let active = true;

    async function fetchRoadRoute() {
      if (!riderLocation || !restaurantCoords) {
        setRouteLine([]);
        return;
      }

      try {
        const start = `${riderLocation.longitude},${riderLocation.latitude}`;
        const end = `${restaurantCoords.longitude},${restaurantCoords.latitude}`;
        const url = `https://router.project-osrm.org/route/v1/driving/${start};${end}?overview=full&geometries=geojson`;
        const response = await fetch(url);
        const payload = await response.json().catch(() => null);
        const coordinates = payload?.routes?.[0]?.geometry?.coordinates;

        if (!active || !Array.isArray(coordinates)) {
          return;
        }

        const mapped = coordinates
          .map((point: [number, number]) => ({ latitude: Number(point[1]), longitude: Number(point[0]) }))
          .filter((point: Coordinates) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude));

        setRouteLine(mapped.length > 1 ? mapped : []);
      } catch {
        if (active) {
          setRouteLine([]);
        }
      }
    }

    void fetchRoadRoute();

    return () => {
      active = false;
    };
  }, [restaurantCoords?.latitude, restaurantCoords?.longitude, riderLocation?.latitude, riderLocation?.longitude]);

  const onPickedUp = async () => {
    if (!session || !order) {
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await api.pickupOrder(order.id, session.userId);
      router.replace(`/order-dropoff?orderId=${order.id}`);
    } catch (pickupError) {
      setError(pickupError instanceof Error ? pickupError.message : 'Unable to mark order as picked up.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !order) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primaryOrange} size="large" />
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    );
  }

  const center = riderLocation || restaurantCoords || { latitude: 14.5995, longitude: 120.9842 };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Pickup Route' }} />

      <View style={styles.mapCard}>
        {(() => {
          try {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const Maps = require('react-native-maps');
            const MapView = Maps.default || Maps;
            const { Marker, Polyline, UrlTile } = Maps;

            const route = routeLine.length > 1 ? routeLine : riderLocation && restaurantCoords ? [riderLocation, restaurantCoords] : [];

            return (
              <MapView
                style={{ flex: 1 }}
                region={{ latitude: center.latitude, longitude: center.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 }}
              >
                <UrlTile urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maximumZ={19} />
                {riderLocation ? <Marker coordinate={riderLocation} title="Rider (You)" pinColor={colors.success} /> : null}
                {restaurantCoords ? <Marker coordinate={restaurantCoords} title="Restaurant" pinColor={colors.primaryOrange} /> : null}
                {route.length > 1 ? <Polyline coordinates={route} strokeColor={colors.deepBlue} strokeWidth={4} /> : null}
              </MapView>
            );
          } catch {
            return (
              <View style={styles.centeredInside}>
                <Text style={styles.meta}>Install react-native-maps to view navigation.</Text>
              </View>
            );
          }
        })()}
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.title}>Follow this route to the restaurant.</Text>
        <Text style={styles.meta}>{order.restaurant.name}</Text>
        <Text style={styles.meta}>{order.restaurant.address}</Text>
      </View>

      <TouchableOpacity style={[styles.actionButton, submitting && styles.buttonDisabled]} onPress={() => void onPickedUp()} disabled={submitting}>
        <Text style={styles.actionText}>{submitting ? 'Updating...' : 'Picked Up'}</Text>
      </TouchableOpacity>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight, padding: 16, gap: 12 },
  centered: { flex: 1, backgroundColor: colors.backgroundLight, alignItems: 'center', justifyContent: 'center', padding: 16 },
  centeredInside: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cardBackground },
  mapCard: { flex: 1, minHeight: 320, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  infoCard: { backgroundColor: colors.cardBackground, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 12 },
  title: { color: colors.textPrimary, fontWeight: '700' },
  meta: { color: colors.textSecondary, marginTop: 4 },
  actionButton: { backgroundColor: colors.primaryOrange, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  actionText: { color: colors.cardBackground, fontWeight: '700', fontSize: 18 },
  buttonDisabled: { opacity: 0.6 },
  errorText: { color: colors.danger, textAlign: 'center' },
});
