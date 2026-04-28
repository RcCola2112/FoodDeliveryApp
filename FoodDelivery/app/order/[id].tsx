import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Header } from '@/components/ui/header';
import { Spacing } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View, Image } from 'react-native';
import { fetchMyOrders, fetchOrderDetails } from '@/services/food-api';
import { getItem as storageGetItem } from '@/services/storage';
import { ensureInitialized as ensureAddressInitialized, getDeliveryAddress } from '@/lib/address';

const STATUSES = [
  { key: 'pending', label: 'Pending', icon: 'hourglass-outline' },
  { key: 'confirmed', label: 'Approved', icon: 'checkmark-circle-outline' },
  { key: 'preparing', label: 'Preparing', icon: 'restaurant-outline' },
  { key: 'ready_for_pickup', label: 'Ready for Delivery', icon: 'cube-outline' },
  { key: 'picked_up', label: 'Picked Up by Rider', icon: 'bicycle' },
  { key: 'delivered', label: 'Delivered', icon: 'checkmark-done-circle-outline' },
];

export default function OrderScreen() {
  const params = useLocalSearchParams();
  const id = String(params.id || '');
  const [payload, setPayload] = useState<any>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadWarning, setLoadWarning] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [currentStatus, setCurrentStatus] = useState('pending');
  const [localAddressFallback, setLocalAddressFallback] = useState<string | null>(null);
  const [snapshotAddressFallback, setSnapshotAddressFallback] = useState<string | null>(null);
  const tint = useThemeColor({}, 'tint');

  function formatMoney(value: number | string | undefined) {
    const n = Number(value || 0);
    return `₱${n.toFixed(2)}`;
  }

  function displayItemName(line: any) {
    const raw = String(line?.name ?? line?.name_snapshot ?? '').trim();
    const lower = raw.toLowerCase();
    if (!raw || raw === '0' || lower === 'null' || lower === 'undefined') {
      return 'Item';
    }
    return raw;
  }

  function isIncompleteAddress(value: string | null | undefined) {
    const normalized = String(value || '').trim().toLowerCase();
    return !normalized || normalized === 'philippines' || normalized === 'ph';
  }

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        await ensureAddressInitialized();
        const current = getDeliveryAddress();
        const details = String(current?.details || '').trim();
        if (mounted && !isIncompleteAddress(details)) {
          setLocalAddressFallback(details);
        }
      } catch {
        // ignore fallback failure
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const raw = await storageGetItem(`order_snapshot:${id}`);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        const fromSnapshot = String(parsed?.order?.delivery_address || '').trim();
        if (mounted && !isIncompleteAddress(fromSnapshot)) {
          setSnapshotAddressFallback(fromSnapshot);
        }
      } catch {
        // ignore snapshot fallback errors
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id]);

  useEffect(() => {
    let stopped = false;

    const load = async () => {
      try {
        setLoadError(null);
        setLoadWarning(null);
        const token = await storageGetItem('token');
        if (!id) {
          setLoadError('Missing order id.');
          return;
        }
        if (!token) {
          setLoadError('Sign in required to load order details.');
          return;
        }
        const data = await fetchOrderDetails(id, token);
        if (!stopped) setPayload(data);
        const normalizedOrder = data?.order || data || null;
        const status = String(normalizedOrder?.status || 'pending').toLowerCase();
        if (!stopped) setCurrentStatus(status);
      } catch (error: any) {
        // Fallback to locally saved snapshot captured at checkout.
        let snapshotStatus = 'unknown';
        try {
          const raw = await storageGetItem(`order_snapshot:${id}`);
          if (raw) {
            snapshotStatus = 'loaded';
            const parsed = JSON.parse(raw);
            if (!stopped) {
              setPayload(parsed);
              const localStatus = String(parsed?.order?.status || 'pending').toLowerCase();
              setCurrentStatus(localStatus);
              setLoadWarning('Live order API unavailable. Showing saved order snapshot.');
            }
            return;
          } else {
            snapshotStatus = 'not-found';
          }
        } catch (snapshotErr: any) {
          snapshotStatus = 'parse-error';
          console.warn(`[Order ${id}] Snapshot parsing failed:`, snapshotErr?.message);
        }

        // Last fallback: load minimal order info from the orders list endpoint.
        try {
          const token = await storageGetItem('token');
          if (token) {
            const orders = await fetchMyOrders(token);
            const match = Array.isArray(orders)
              ? orders.find((row: any) => String(row?.id || '') === id)
              : null;

            if (match && !stopped) {
              const minimal = {
                ok: true,
                order: {
                  id,
                  status: String(match?.status || 'pending'),
                  created_at: match?.created_at || null,
                  delivery_address: null,
                  assignment_status: null,
                  rider_name: null,
                  rider_phone: null,
                  preparation_time_minutes: 15,
                  total_cents: Number(match?.total_cents || 0),
                },
                items: [],
                history: [],
                summary: {
                  subtotal: Number(match?.total_cents || 0) / 100,
                  delivery_fee: 0,
                  service_fee: 0,
                  tax: 0,
                  total: Number(match?.total_cents || 0) / 100,
                },
              };

              setPayload(minimal);
              setCurrentStatus(String(minimal.order.status || 'pending').toLowerCase());
              setLoadWarning('Live order details unavailable. Showing basic order data.');
              return;
            }
          }
        } catch {
          // Keep final error below.
        }

        if (!stopped) {
          setLoadError(`API Error: ${error?.message || 'Failed to load order details.'}. Snapshot status: ${snapshotStatus}`);
        }
      }
    };

    void load();
    const t = setInterval(() => {
      void load();
    }, 5000);
    return () => {
      stopped = true;
      clearInterval(t);
    };
  }, [id]);

  useEffect(() => {
    const normalized = currentStatus === 'assigned' ? 'ready_for_pickup' : currentStatus;
    const idx = STATUSES.findIndex((s: any) => s.key === normalized);
    setIndex(idx >= 0 ? idx : 0);
  }, [currentStatus]);

  const orderData = payload?.order || payload || null;
  const itemsData = Array.isArray(payload?.items)
    ? payload.items
    : Array.isArray(orderData?.items)
      ? orderData.items
      : [];
  const summaryData = payload?.summary || orderData?.summary || orderData || {};
  const historyData = Array.isArray(payload?.history)
    ? payload.history
    : Array.isArray(orderData?.history)
      ? orderData.history
      : [];
  const resolvedDeliveryAddress = !isIncompleteAddress(orderData?.delivery_address)
    ? String(orderData?.delivery_address)
    : snapshotAddressFallback || localAddressFallback;

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Header title={`Order #${id}`} subtitle="Track your delivery" />

      {loadError ? (
        <Card>
          <ThemedText type="subtitle">Unable to load order details</ThemedText>
          <ThemedText style={{ marginTop: Spacing.small }}>{loadError}</ThemedText>
        </Card>
      ) : null}

      {loadWarning ? (
        <Card>
          <ThemedText type="subtitle">Limited Order Data</ThemedText>
          <ThemedText style={{ marginTop: Spacing.small }}>{loadWarning}</ThemedText>
        </Card>
      ) : null}

      <Card>
        <View style={styles.statusTimeline}>
          {STATUSES.map((status, i) => (
            <View key={i} style={styles.timelineItem}>
              <View
                style={[
                  styles.statusCircle,
                  i <= index && { backgroundColor: tint },
                ]}>
                <Ionicons
                  name={status.icon as any}
                  size={16}
                  color={i <= index ? '#fff' : '#ccc'}
                />
              </View>
              {i < STATUSES.length - 1 && (
                <View style={[styles.statusLine, i < index && { backgroundColor: tint }]} />
              )}
            </View>
          ))}
        </View>
        <View style={styles.statusLabels}>
          {STATUSES.map((status, i) => (
            <ThemedText
              key={i}
              style={[
                styles.statusLabel,
                i === index && { color: tint, fontWeight: '600' },
              ]}>
              {status.label}
            </ThemedText>
          ))}
        </View>
      </Card>

      <Card>
        <ThemedText type="subtitle">Current Status</ThemedText>
        <ThemedText style={{ marginTop: Spacing.small, fontSize: 16, fontWeight: '600', color: tint }}>
          {STATUSES[index].label}
        </ThemedText>
        <ThemedText style={{ marginTop: Spacing.small }}>
          ETA: {index < STATUSES.length - 1 ? `${orderData?.preparation_time_minutes || 15} mins` : 'Delivered'}
        </ThemedText>
        <ThemedText style={{ marginTop: 4 }}>Placed: {orderData?.created_at ? new Date(orderData.created_at).toLocaleString() : '-'}</ThemedText>
      </Card>

      <Card>
        <ThemedText type="subtitle">Order Items</ThemedText>
        {itemsData.length ? (
          itemsData.map((line: any, idx: number) => (
            <View key={`${String(line?.id || line?.menu_item_id || 'item')}-${idx}`} style={styles.itemCard}>
              {line.image_url ? (
                <Image
                  source={{ uri: line.image_url }}
                  style={styles.itemImage}
                />
              ) : (
                <View style={styles.itemImagePlaceholder}>
                  <Ionicons name="image-outline" size={32} color="#ccc" />
                </View>
              )}
              <View style={styles.itemDetails}>
                <ThemedText style={styles.itemName}>{displayItemName(line)}</ThemedText>
                <ThemedText style={styles.itemQuantity}>{Number(line.quantity ?? line.qty ?? 0)} × {formatMoney(Number(line.unit_price_cents ?? (line.unit_price_cents || 0)) / 100)}</ThemedText>
              </View>
              <ThemedText style={styles.itemPrice}>{formatMoney(Number(line.total_price_cents ?? (line.unit_price_cents || 0) * (line.quantity ?? line.qty ?? 1)) / 100)}</ThemedText>
            </View>
          ))
        ) : (
          <ThemedText style={{ marginTop: Spacing.small }}>No item details available.</ThemedText>
        )}
      </Card>

      <Card>
        <ThemedText type="subtitle">Payment Summary</ThemedText>
        <View style={styles.rowBetween}><ThemedText>Subtotal</ThemedText><ThemedText>{formatMoney(summaryData?.subtotal ?? summaryData?.subtotal_cents / 100)}</ThemedText></View>
        <View style={styles.rowBetween}><ThemedText>Delivery Fee</ThemedText><ThemedText>{formatMoney(summaryData?.delivery_fee ?? summaryData?.delivery_fee_cents / 100)}</ThemedText></View>
        <View style={styles.rowBetween}><ThemedText>Service Fee</ThemedText><ThemedText>{formatMoney(summaryData?.service_fee ?? summaryData?.service_fee_cents / 100)}</ThemedText></View>
        <View style={styles.rowBetween}><ThemedText>Tax</ThemedText><ThemedText>{formatMoney(summaryData?.tax ?? summaryData?.tax_cents / 100)}</ThemedText></View>
        <View style={styles.rowBetween}><ThemedText style={{ fontWeight: '700' }}>Total</ThemedText><ThemedText style={{ fontWeight: '700' }}>{formatMoney(summaryData?.total ?? summaryData?.total_cents / 100)}</ThemedText></View>
      </Card>

      <Card>
        <ThemedText type="subtitle">Delivery Details</ThemedText>
        <ThemedText style={{ marginTop: Spacing.small }}>{resolvedDeliveryAddress || 'Delivery address unavailable'}</ThemedText>
      </Card>

      <Card>
        <ThemedText type="subtitle">Delivery Partner</ThemedText>
        <View style={styles.riderInfo}>
          <View style={[styles.riderAvatar, { backgroundColor: tint }]}>
            <Ionicons name="person" size={24} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <ThemedText style={{ fontWeight: '600' }}>
              {orderData?.rider_name || (orderData?.assignment_status && orderData.assignment_status !== 'pending' ? 'Rider Assigned' : 'Waiting for rider assignment')}
            </ThemedText>
            <ThemedText style={{ fontSize: 12 }}>
              {orderData?.assignment_status ? `Status: ${String(orderData.assignment_status).replace(/_/g, ' ')}` : 'Not assigned yet'}
            </ThemedText>
          </View>
          <ThemedText>{orderData?.rider_phone || '-'}</ThemedText>
        </View>
      </Card>

      <Card>
        <ThemedText type="subtitle">Status History</ThemedText>
        {historyData.length ? (
          historyData.map((h: any) => (
            <ThemedText key={h.id} style={{ marginTop: 6 }}>
              {String(h.status || '').replace(/_/g, ' ')} - {h.created_at ? new Date(h.created_at).toLocaleString() : '-'}
            </ThemedText>
          ))
        ) : (
          <ThemedText style={{ marginTop: Spacing.small }}>No updates yet.</ThemedText>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.medium, gap: Spacing.medium },
  statusTimeline: { flexDirection: 'column', alignItems: 'center', marginBottom: Spacing.medium },
  timelineItem: { alignItems: 'center', width: '100%' },
  statusCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' },
  statusLine: { width: 2, height: 40, backgroundColor: '#e0e0e0', marginVertical: 4 },
  statusLabels: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.small },
  statusLabel: { flex: 1, fontSize: 11, textAlign: 'center', minWidth: 60 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  itemCard: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.medium, gap: Spacing.medium, paddingBottom: Spacing.medium, borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
  itemImage: { width: 80, height: 80, borderRadius: 8 },
  itemImagePlaceholder: { width: 80, height: 80, borderRadius: 8, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' },
  itemDetails: { flex: 1 },
  itemName: { fontWeight: '600', fontSize: 14, marginBottom: 4 },
  itemQuantity: { fontSize: 12, color: '#666' },
  itemPrice: { fontWeight: '700', fontSize: 14, minWidth: 70, textAlign: 'right' },
  riderInfo: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.small, gap: Spacing.medium },
  riderAvatar: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
});
