import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import OrderCard from '../../components/OrderCard';
import ScreenHeader from '../../components/ScreenHeader';
import StatsCard from '../../components/StatsCard';
import colors from '../../theme/colors';

import { api } from '../../services/api';
import { getSession } from '../../services/session';
import type { RiderHomeData, RiderSession } from '../../services/types';

export default function HomeScreen() {
  const [online, setOnline] = useState(false);
  const [session, setLocalSession] = useState<RiderSession | null>(null);
  const [data, setData] = useState<RiderHomeData | null>(null);
  const [currentLocation, setCurrentLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationTrace, setLocationTrace] = useState<Array<{ latitude: number; longitude: number }>>([]);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [declinedOrderIds, setDeclinedOrderIds] = useState<string[]>([]);
  const locationWatchRef = useRef<{ remove: () => void } | null>(null);
  const router = useRouter();

  const loadHome = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const activeSession = await getSession();

      if (!activeSession) {
        router.replace('/(auth)/login');
        return;
      }

      setLocalSession(activeSession);
      const response = await api.getHome(activeSession.userId);
      setData(response);
      setOnline(response.online);
      setDeclinedOrderIds([]);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load rider dashboard.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  const handleToggleShift = async (nextValue: boolean) => {
    if (!session) {
      return;
    }

    setOnline(nextValue);

    try {
      await api.updateShift(session.userId, nextValue);
    } catch (toggleError) {
      setOnline(!nextValue);
      setError(toggleError instanceof Error ? toggleError.message : 'Unable to update shift state.');
    }
  };

  const stopLocationTracking = useCallback(() => {
    if (locationWatchRef.current) {
      locationWatchRef.current.remove();
      locationWatchRef.current = null;
    }
  }, []);

  const startLocationTracking = useCallback(async () => {
    if (Platform.OS === 'web') {
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Location = require('expo-location');

      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setLocationMessage('Location permission denied. Enable GPS permission to trace rider path.');
        return;
      }

      setLocationMessage(null);

      const initial = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const initialCoord = {
        latitude: initial.coords.latitude,
        longitude: initial.coords.longitude,
      };

      setCurrentLocation(initialCoord);
      setLocationTrace([initialCoord]);

      stopLocationTracking();

      locationWatchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 4000,
          distanceInterval: 5,
        },
        (position: { coords: { latitude: number; longitude: number } }) => {
          const nextCoord = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };

          setCurrentLocation(nextCoord);
          setLocationTrace((prev) => {
            const last = prev[prev.length - 1];
            if (
              last &&
              Math.abs(last.latitude - nextCoord.latitude) < 0.00001 &&
              Math.abs(last.longitude - nextCoord.longitude) < 0.00001
            ) {
              return prev;
            }

            const next = [...prev, nextCoord];
            return next.length > 120 ? next.slice(next.length - 120) : next;
          });
        }
      );
    } catch {
      setLocationMessage('Unable to start live location tracking on this device.');
    }
  }, [stopLocationTracking]);

  useFocusEffect(
    useCallback(() => {
      void loadHome();
      void startLocationTracking();

      return () => {
        stopLocationTracking();
      };
    }, [loadHome, startLocationTracking, stopLocationTracking])
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.primaryOrange} size="large" />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  const openOrdersCount = (data?.availableOrders || []).filter(
    (order) => !declinedOrderIds.includes(order.id)
  ).length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <ScreenHeader title="Rider Dashboard" subtitle="Live orders, real-time map, and shift status" />
      <View style={styles.topRow}>
        <Text style={styles.title}>Go Online</Text>
        <Switch value={online} onValueChange={(value) => void handleToggleShift(value)} thumbColor={online ? colors.primaryOrange : colors.cardBackground} trackColor={{ false: colors.border, true: colors.deepBlue }} />
      </View>

      <View style={styles.mapPreview}>
        {Platform.OS === 'web' ? (
          <View style={{ flex: 1, borderRadius: 12, backgroundColor: colors.cardBackground, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: colors.textSecondary }}>Map preview not available on web</Text>
          </View>
        ) : (
          (() => {
            try {
              // Load react-native-maps lazily so unsupported targets can fall back gracefully.
              // eslint-disable-next-line @typescript-eslint/no-require-imports
              const Maps = require('react-native-maps');
              const MapView = Maps.default || Maps;
              const { Marker, Polyline, UrlTile } = Maps;

              const fallbackCoord = { latitude: 37.78825, longitude: -122.4324 };
              const riderCoord = currentLocation || fallbackCoord;

              return (
                <MapView
                  style={{ flex: 1 }}
                  region={{
                    latitude: riderCoord.latitude,
                    longitude: riderCoord.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                  }}
                >
                  <UrlTile urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maximumZ={19} />
                  <Marker coordinate={riderCoord} title="Rider Current Location" />
                  {locationTrace.length > 1 ? (
                    <Polyline coordinates={locationTrace} strokeColor={colors.primaryOrange} strokeWidth={3} />
                  ) : null}
                  {(data?.mapRestaurants || []).filter((restaurant) => restaurant.coords).map((restaurant) => (
                    <Marker key={restaurant.id} coordinate={restaurant.coords!} title={restaurant.name} pinColor={colors.primaryOrange} />
                  ))}
                </MapView>
              );
            } catch {
              return (
                <View style={{ flex: 1, borderRadius: 12, backgroundColor: colors.cardBackground, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: colors.textSecondary }}>Install react-native-maps to enable map preview</Text>
                </View>
              );
            }
          })()
        )}
      </View>
      {locationMessage ? <Text style={styles.locationNotice}>{locationMessage}</Text> : null}

      <Text style={styles.sectionTitle}>Active / Undelivered Orders</Text>
      {(data?.availableOrders || []).filter((order) => !declinedOrderIds.includes(order.id)).length ? (
        (data?.availableOrders || [])
          .filter((order) => !declinedOrderIds.includes(order.id))
          .map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onAccept={() => router.push(`/order-details?id=${order.id}`)}
              onDecline={() => setDeclinedOrderIds((current) => [...current, order.id])}
            />
          ))
      ) : (
        <Text style={styles.empty}>No active or undelivered orders available.</Text>
      )}

      <Text style={[styles.sectionTitle, { marginTop: 12 }]}>Stats</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statsItem}>
          <StatsCard title="Open Orders" value={openOrdersCount} />
        </View>
        <View style={styles.statsItem}>
          <StatsCard title="Earnings This Month" value={`₱${(data?.stats.earningsMonth ?? 0).toFixed(2)}`} />
        </View>
        <View style={styles.statsItem}>
          <StatsCard title="Rating" value={data?.stats.rating || 0} />
        </View>
        <View style={styles.statsItem}>
          <StatsCard title="Month Deliveries" value={data?.stats.activityMonth ?? 0} />
        </View>
      </View>
      {error ? <Text style={styles.errorInline}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.backgroundLight, flex: 1 },
  centered: { backgroundColor: colors.backgroundLight, flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  mapPreview: { height: 200, borderRadius: 12, overflow: 'hidden', marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  sectionTitle: { color: colors.textPrimary, fontWeight: '700', marginTop: 12 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 8 },
  statsItem: { width: '48%', marginBottom: 10 },
  locationNotice: { color: colors.textSecondary, marginBottom: 6 },
  empty: { color: colors.textSecondary, paddingVertical: 12 },
  errorText: { color: colors.danger, textAlign: 'center' },
  errorInline: { color: colors.danger, marginTop: 12 },
});
