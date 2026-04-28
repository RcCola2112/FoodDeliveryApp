import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { getSession } from './session';
import {
  earnings as mockEarnings,
  notifications as mockNotifications,
  orders as mockOrders,
  riderProfile as mockRiderProfile,
  restaurants as mockRestaurants,
} from './mockData';
import type {
    RiderEarningsData,
    RiderHomeData,
    RiderNotification,
    RiderOrder,
    RiderOrdersData,
    RiderProfile,
    RiderSession,
} from './types';

const USE_MOCK_DATA = process.env.EXPO_PUBLIC_USE_MOCK_DATA === '1';

type BackendAuthResponse = {
  ok?: boolean;
  token?: string;
  expires_at?: string;
  user?: {
    id: string;
    name: string;
    email?: string | null;
    phone?: string | null;
    role?: string | null;
    role_id?: string | null;
  };
  error?: string;
  message?: string;
};

function toRiderSession(auth: BackendAuthResponse): RiderSession {
  return {
    token: auth.token || '',
    userId: auth.user?.id || '',
    riderProfileId: auth.user?.id || '',
    name: auth.user?.name || 'Rider',
    email: auth.user?.email || null,
    phone: auth.user?.phone || null,
    role: auth.user?.role || null,
    roleId: auth.user?.role_id || null,
    onShift: false,
    rating: 0,
    vehicle: {},
    status: 'available',
  };
}

function normalizeOrdersPayload(payload: unknown): RiderOrdersData {
  const raw = (payload ?? {}) as Record<string, unknown>;
  const data = (raw.data ?? raw) as Record<string, unknown>;

  const toOrder = (entry: unknown): RiderOrder => {
    const row = (entry ?? {}) as Record<string, unknown>;
    const restaurantNode = (row.restaurant ?? {}) as Record<string, unknown>;
    const customerNode = (row.customer ?? {}) as Record<string, unknown>;
    const totalRaw = Number(row.total ?? row.total_amount ?? row.total_cents ?? 0);
    const total = Number.isFinite(totalRaw)
      ? (String(row.total_cents ?? '').length ? totalRaw / 100 : totalRaw)
      : 0;
    const deliveryFeeRaw = Number(
      row.deliveryFee ?? row.delivery_fee ?? row.delivery_fee_amount ?? row.delivery_fee_cents ?? 0
    );
    const deliveryFee = Number.isFinite(deliveryFeeRaw)
      ? (String(row.delivery_fee_cents ?? '').length ? deliveryFeeRaw / 100 : deliveryFeeRaw)
      : 0;
    const status = String(row.status ?? 'pending');

    return {
      id: String(row.id ?? ''),
      status,
      earnings: Number(Number.isFinite(deliveryFee) ? deliveryFee : Number(row.earnings ?? 0)),
      total,
      deliveryFee,
      pickupDistance: String(row.pickupDistance ?? row.pickup_distance ?? '2.0 km'),
      customerDistance: String(row.customerDistance ?? row.customer_distance ?? '3.5 km'),
      restaurant: {
        id: String(row.restaurant_id ?? row.restaurantId ?? restaurantNode.id ?? ''),
        name: String(row.restaurant_name ?? row.restaurantName ?? restaurantNode.name ?? 'Restaurant'),
        address: String(row.restaurant_address ?? restaurantNode.address ?? 'Restaurant pickup point'),
        coords:
          (restaurantNode.coords as RiderOrder['restaurant']['coords']) ||
          coordFromRaw(
            row.restaurant_latitude ?? row.restaurant_lat,
            row.restaurant_longitude ?? row.restaurant_lng
          ),
      },
      customer: {
        id: String(row.customer_id ?? row.customerId ?? customerNode.id ?? ''),
        name: String(row.customer_name ?? row.customerName ?? customerNode.name ?? 'Customer'),
        address: String(row.customer_address ?? customerNode.address ?? 'Customer address'),
        coords:
          (customerNode.coords as RiderOrder['customer']['coords']) ||
          coordFromRaw(
            row.customer_latitude ?? row.customer_lat,
            row.customer_longitude ?? row.customer_lng
          ),
      },
      assignmentStatus: (row.assignment_status ?? row.assignmentStatus ?? null) as string | null,
      acceptedAt: (row.accepted_at ?? row.acceptedAt ?? null) as string | null,
      pickedUpAt: (row.picked_up_at ?? row.pickedUpAt ?? null) as string | null,
      deliveredAt: (row.delivered_at ?? row.deliveredAt ?? null) as string | null,
      placedAt: (row.created_at ?? row.createdAt ?? undefined) as string | undefined,
    };
  };

  const flatten = (source: unknown): RiderOrder[] =>
    (Array.isArray(source) ? source : []).map(toOrder).filter((order) => Boolean(order.id));

  const activeFromPayload = flatten(data.active);
  const historyFromPayload = flatten(data.history);

  let combined = [...activeFromPayload, ...historyFromPayload];

  if (!combined.length) {
    combined = flatten(data.orders);
  }

  const byId = new Map<string, RiderOrder>();
  for (const order of combined) {
    const previous = byId.get(order.id);
    if (!previous) {
      byId.set(order.id, order);
      continue;
    }

    const prevStatus = String(previous.status || '').toLowerCase();
    const nextStatus = String(order.status || '').toLowerCase();
    const prefersNext =
      (prevStatus !== 'delivered' && nextStatus === 'delivered') ||
      (!previous.deliveredAt && Boolean(order.deliveredAt)) ||
      (!previous.pickedUpAt && Boolean(order.pickedUpAt));

    if (prefersNext) {
      byId.set(order.id, order);
    }
  }

  const deduped = Array.from(byId.values());
  const terminal = new Set(['delivered', 'cancelled', 'failed', 'refunded']);

  const active = deduped.filter((order) => !terminal.has(String(order.status || '').toLowerCase()));
  const history = deduped.filter((order) => terminal.has(String(order.status || '').toLowerCase()));

  return { active, history };
}

function coordFromRaw(latRaw: unknown, lngRaw: unknown): RiderOrder['restaurant']['coords'] {
  const latitude = Number(latRaw);
  const longitude = Number(lngRaw);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }
  return { latitude, longitude };
}

function coordFromObject(raw: unknown): RiderOrder['restaurant']['coords'] {
  const row = (raw ?? {}) as Record<string, unknown>;
  return (
    coordFromRaw(row.latitude, row.longitude) ||
    coordFromRaw(row.lat, row.lng) ||
    coordFromRaw(row.lat, row.lon)
  );
}

function normalizeEarningsPayload(payload: unknown): RiderEarningsData {
  const raw = (payload ?? {}) as Record<string, unknown>;

  const rawCards = Array.isArray(raw.cards) ? raw.cards : [];
  const cards = rawCards
    .map((card, index) => {
      const c = (card ?? {}) as Record<string, unknown>;
      const amountValue = typeof c.amount === 'number' ? c.amount : Number(c.amount ?? 0);
      return {
        id: String(c.id ?? `card-${index}`),
        title: String(c.title ?? 'Earnings'),
        amount: Number.isFinite(amountValue) ? amountValue : 0,
      };
    })
    .slice(0, 6);

  const normalizedCards = cards.length
    ? cards
    : [
        { id: 'today', title: 'Today', amount: 0 },
        { id: 'week', title: 'This Week', amount: 0 },
        { id: 'month', title: 'This Month', amount: 0 },
      ];

  const recentDeliveries = Array.isArray(raw.recentDeliveries)
    ? (raw.recentDeliveries as RiderOrder[])
    : Array.isArray(raw.recent_deliveries)
      ? (raw.recent_deliveries as RiderOrder[])
      : [];

  return {
    cards: normalizedCards,
    recentDeliveries,
  };
}

function normalizeAvailableOrdersPayload(payload: unknown): RiderOrder[] {
  const raw = (payload ?? {}) as Record<string, unknown>;
  const source = Array.isArray(raw.availableOrders)
    ? raw.availableOrders
    : Array.isArray(raw.orders)
      ? raw.orders
      : Array.isArray(payload)
        ? payload
        : [];

  const allowed = new Set(['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'assigned', 'picked_up']);

  return source
    .map((entry) => {
      const row = (entry ?? {}) as Record<string, unknown>;
      const restaurantNode = (row.restaurant ?? {}) as Record<string, unknown>;
      const customerNode = (row.customer ?? {}) as Record<string, unknown>;
      const status = String(row.status ?? 'pending');
      const total = Number(row.total ?? row.total_amount ?? row.total_cents ?? 0);
      const normalizedTotal = Number.isFinite(total)
        ? (String(row.total_cents ?? '').length ? total / 100 : total)
        : 0;
      const deliveryFeeRaw = Number(
        row.deliveryFee ?? row.delivery_fee ?? row.delivery_fee_amount ?? row.delivery_fee_cents ?? 0
      );
      const normalizedDeliveryFee = Number.isFinite(deliveryFeeRaw)
        ? (String(row.delivery_fee_cents ?? '').length ? deliveryFeeRaw / 100 : deliveryFeeRaw)
        : 0;

      return {
        id: String(row.id ?? ''),
        status,
        earnings: Number(Number.isFinite(normalizedDeliveryFee) ? normalizedDeliveryFee : Number(row.earnings ?? 0)),
        pickupDistance: String(row.pickupDistance ?? '2.0 km'),
        customerDistance: String(row.customerDistance ?? '3.5 km'),
        restaurant: {
          id: String(row.restaurant_id ?? row.restaurantId ?? restaurantNode.id ?? ''),
          name: String(row.restaurant_name ?? row.restaurantName ?? restaurantNode.name ?? 'Restaurant'),
          address: String(row.restaurant_address ?? restaurantNode.address ?? 'Restaurant pickup point'),
          coords:
            (restaurantNode.coords as RiderOrder['restaurant']['coords']) ||
            coordFromRaw(
              row.restaurant_latitude ?? row.restaurant_lat,
              row.restaurant_longitude ?? row.restaurant_lng
            ),
        },
        customer: {
          id: String(row.customer_id ?? row.customerId ?? customerNode.id ?? ''),
          name: String(row.customer_name ?? row.customerName ?? customerNode.name ?? 'Customer'),
          address: String(row.customer_address ?? customerNode.address ?? 'Customer address'),
          coords:
            (customerNode.coords as RiderOrder['customer']['coords']) ||
            coordFromRaw(
              row.customer_latitude ?? row.customer_lat,
              row.customer_longitude ?? row.customer_lng
            ),
        },
        assignmentStatus: (row.assignment_status ?? row.assignmentStatus ?? null) as string | null,
      } as RiderOrder;
    })
    .filter((order) => order.id && allowed.has(String(order.status || '').toLowerCase()));
}

function normalizeRiderOrderDetailsPayload(payload: unknown): RiderOrder | null {
  const raw = (payload ?? {}) as Record<string, unknown>;
  const order = (raw.order ?? raw.data ?? raw) as Record<string, unknown>;
  if (!order.id) return null;

  const restaurantNode = (order.restaurant ?? raw.restaurant ?? {}) as Record<string, unknown>;
  const customerNode = (order.customer ?? raw.customer ?? {}) as Record<string, unknown>;
  const proofNode = (order.proof ?? raw.proof ?? {}) as Record<string, unknown>;

  const itemsRaw = Array.isArray(raw.items)
    ? raw.items
    : Array.isArray(order.items)
      ? (order.items as unknown[])
      : [];
  const items = itemsRaw.map((entry) => {
    const row = (entry ?? {}) as Record<string, unknown>;
    const qty = Number(row.quantity ?? row.qty ?? 1);
    const unitPriceCents = Number(row.unit_price_cents ?? 0);
    const totalPriceCents = Number(row.total_price_cents ?? 0);
    return {
      name: String(row.name ?? row.name_snapshot ?? 'Item'),
      qty: Number.isFinite(qty) ? qty : 1,
      unitPrice: Number.isFinite(unitPriceCents) ? unitPriceCents / 100 : 0,
      lineTotal: Number.isFinite(totalPriceCents) ? totalPriceCents / 100 : 0,
      options: (row.options ?? null) as Record<string, unknown> | null,
    };
  });

  const summary = (raw.summary ?? {}) as Record<string, unknown>;
  const total = Number(summary.total ?? order.total_cents ?? 0);
  const subtotalCentsRaw = order.subtotal_cents ?? summary.subtotal_cents ?? raw.subtotal_cents;
  const subtotalAmountRaw = summary.subtotal ?? order.subtotal ?? raw.subtotal;
  const deliveryFeeCentsRaw = order.delivery_fee_cents ?? summary.delivery_fee_cents ?? raw.delivery_fee_cents;
  const deliveryFeeAmountRaw = summary.delivery_fee ?? order.deliveryFee ?? raw.deliveryFee ?? raw.delivery_fee;
    const deliveryFeeForEarnings =
      deliveryFeeCentsRaw !== null && deliveryFeeCentsRaw !== undefined && `${deliveryFeeCentsRaw}` !== ''
        ? Number(deliveryFeeCentsRaw) / 100
        : Number(deliveryFeeAmountRaw ?? 0);

  const proofImageUrlRaw = order.proof_image_url ?? order.proofImageUrl ?? proofNode.image_url ?? proofNode.imageUrl;
  const proofImageUrl = typeof proofImageUrlRaw === 'string' ? proofImageUrlRaw.trim() : '';
  const proofLatitude = Number(proofNode.latitude ?? proofNode.lat ?? order.proof_latitude ?? order.proofLatitude);
  const proofLongitude = Number(proofNode.longitude ?? proofNode.lng ?? order.proof_longitude ?? order.proofLongitude);

  return {
    id: String(order.id),
    status: String(order.status ?? 'pending'),
    earnings: Number(Number.isFinite(deliveryFeeForEarnings) ? deliveryFeeForEarnings : 0),
    pickupDistance: '2.0 km',
    customerDistance: '3.5 km',
    restaurant: {
      id: String(order.restaurant_id ?? restaurantNode.id ?? ''),
      name: String(order.restaurant_name ?? restaurantNode.name ?? 'Restaurant'),
      address: String(
        order.restaurant_address ??
          restaurantNode.address ??
          order.restaurant_phone ??
          'Restaurant pickup point'
      ),
      coords:
        coordFromObject(restaurantNode.coords ?? restaurantNode) ||
        coordFromRaw(order.restaurant_latitude ?? order.restaurant_lat, order.restaurant_longitude ?? order.restaurant_lng),
    },
    customer: {
      id: String(order.customer_id ?? customerNode.id ?? ''),
      name: String(order.customer_name ?? customerNode.name ?? 'Customer'),
      address: String(order.delivery_address ?? customerNode.address ?? 'Customer address'),
      coords:
        coordFromObject(customerNode.coords ?? customerNode) ||
        coordFromRaw(order.customer_latitude ?? order.customer_lat, order.customer_longitude ?? order.customer_lng),
    },
    assignmentStatus: (order.assignment_status ?? order.assignmentStatus ?? null) as string | null,
    acceptedAt: (order.accepted_at ?? order.acceptedAt ?? null) as string | null,
    pickedUpAt: (order.picked_up_at ?? order.pickedUpAt ?? null) as string | null,
    deliveredAt: (order.delivered_at ?? order.deliveredAt ?? null) as string | null,
    instructions: 'Confirm items before handoff',
    items,
    total: String(order.total_cents ?? '').length ? total / 100 : Number(order.total ?? total),
    subtotal:
      subtotalCentsRaw !== null && subtotalCentsRaw !== undefined && `${subtotalCentsRaw}` !== ''
        ? Number(subtotalCentsRaw) / 100
        : Number(subtotalAmountRaw ?? 0),
    deliveryFee:
      deliveryFeeCentsRaw !== null && deliveryFeeCentsRaw !== undefined && `${deliveryFeeCentsRaw}` !== ''
        ? Number(deliveryFeeCentsRaw) / 100
        : Number(deliveryFeeAmountRaw ?? 0),
    currency: String(order.currency ?? 'USD'),
    placedAt: String(order.created_at ?? ''),
    riderName: (order.rider_name ?? null) as string | null,
    riderPhone: (order.rider_phone ?? null) as string | null,
    customerPhone: (order.customer_phone ?? null) as string | null,
    deliveryProof: proofImageUrl
      ? {
          imageUrl: proofImageUrl,
          notes: (proofNode.notes ?? order.proof_notes ?? order.proofNotes ?? null) as string | null,
          latitude: Number.isFinite(proofLatitude) ? proofLatitude : null,
          longitude: Number.isFinite(proofLongitude) ? proofLongitude : null,
          uploadedAt: (proofNode.uploaded_at ?? proofNode.uploadedAt ?? order.proof_uploaded_at ?? order.proofUploadedAt ?? null) as string | null,
        }
      : null,
  };
}

function getApiBaseUrl() {
  const configuredUrl =
    process.env.EXPO_PUBLIC_API_BASE_URL ||
    Constants.expoConfig?.extra?.apiBaseUrl ||
    Constants.expoConfig?.hostUri;

  if (configuredUrl && configuredUrl.startsWith('http')) {
    const normalized = configuredUrl.replace(/\/$/, '');
    // Legacy env values may still point to /Foondo/api; normalize to the active backend.
    return normalized.replace('/Foondo/api', '/FoodDelivery/api');
  }

  // Match the deployed base used by FoodDelivery, FoodDeliveryAdmin and Restaurant apps.
  if (Platform.OS === 'android') {
    return 'https://tuypureflow.com/FoodDelivery/api';
  }

  return 'https://tuypureflow.com/FoodDelivery/api';
}

function normalizePublicUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return null;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const baseUrl = getApiBaseUrl();
  const appRoot = baseUrl.replace(/\/api\/?$/i, '');
  const origin = appRoot.split('/').slice(0, 3).join('/');

  if (trimmed.startsWith('/uploads/')) {
    return `${appRoot}${trimmed}`;
  }

  if (trimmed.startsWith('uploads/')) {
    return `${appRoot}/${trimmed}`;
  }

  if (trimmed.startsWith('/')) {
    return `${origin}${trimmed}`;
  }

  return `${appRoot}/${trimmed}`;
}

function toMockSession(identifier: string): RiderSession {
  const baseId = (identifier || 'rider').replace(/[^a-z0-9]/gi, '_').slice(0, 24) || 'rider';
  return {
    token: `mock_token_${baseId}`,
    userId: `mock_rider_${baseId}`,
    riderProfileId: `mock_rider_${baseId}`,
    name: mockRiderProfile.name,
    email: identifier.includes('@') ? identifier : `${baseId}@mock.local`,
    phone: mockRiderProfile.phone,
    role: 'rider',
    roleId: 'd8bd7b4d-229c-11f1-843f-942d22244e1b',
    onShift: true,
    rating: mockRiderProfile.rating,
    vehicle: { type: mockRiderProfile.vehicle, plate: mockRiderProfile.plate },
    status: 'available',
  };
}

function cloneMockOrder(orderId: string): RiderOrder {
  const source = mockOrders.find((order) => order.id === orderId) || mockOrders[0];
  return {
    id: source.id,
    status: source.status,
    earnings: 50,
    pickupDistance: source.pickupDistance,
    customerDistance: source.customerDistance,
    restaurant: {
      id: source.restaurant.id,
      name: source.restaurant.name,
      address: 'Restaurant pickup point',
      coords: source.restaurant.coords,
    },
    customer: {
      id: source.customer.id,
      name: source.customer.name,
      address: source.customer.address,
      coords: source.customer.coords,
    },
    assignmentStatus: source.status === 'available' ? null : source.status,
    acceptedAt: null,
    pickedUpAt: null,
    deliveredAt: source.status === 'delivered' ? new Date().toISOString() : null,
    instructions: 'Handle with care',
    items: (source.items || []).map((item) => ({
      name: item.name,
      qty: item.qty,
      unitPrice: Number((item as { unitPrice?: number }).unitPrice ?? 0),
      lineTotal:
        Number((item as { lineTotal?: number }).lineTotal ?? 0) ||
        Number((item as { unitPrice?: number }).unitPrice ?? 0) * item.qty,
      options: null,
    })),
    total: 234,
    subtotal: 234,
    deliveryFee: 50,
    currency: 'PHP',
    placedAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    riderName: mockRiderProfile.name,
    riderPhone: mockRiderProfile.phone,
    customerPhone: '+63 912 345 6789',
  };
}

function buildMockHomeData(): RiderHomeData {
  const activeOrders = mockOrders.filter((order) => order.status !== 'delivered').map((order) => cloneMockOrder(order.id));
  const monthActivity = mockOrders.filter((order) => order.status === 'delivered').length;
  const weekCard = mockEarnings.find((entry) => String(entry.title).toLowerCase().includes('week'));
  const monthCard = mockEarnings.find((entry) => String(entry.title).toLowerCase().includes('month'));
  const weekAmount = Number(weekCard?.amount ?? 0);
  const monthAmount = Number(monthCard?.amount ?? weekAmount ?? 0);
  return {
    online: true,
    stats: {
      ordersToday: activeOrders.length,
      earningsToday: activeOrders.reduce((sum, order) => sum + order.earnings, 0),
      earningsMonth: Number.isFinite(monthAmount) ? monthAmount : 0,
      earningsWeek: Number.isFinite(weekAmount) ? weekAmount : 0,
      activityMonth: monthActivity,
      rating: mockRiderProfile.rating,
    },
    availableOrders: activeOrders,
    mapRestaurants: mockRestaurants.map((restaurant) => ({
      id: restaurant.id,
      name: restaurant.name,
      coords: restaurant.coords,
    })),
  };
}

function buildMockOrdersData(): RiderOrdersData {
  const normalized = mockOrders.map((order) => cloneMockOrder(order.id));
  return {
    active: normalized.filter((order) => order.status !== 'delivered'),
    history: normalized.filter((order) => order.status === 'delivered'),
  };
}

function buildMockEarningsData(): RiderEarningsData {
  return {
    cards: mockEarnings.map((entry) => ({ id: entry.id, title: entry.title, amount: entry.amount })),
    recentDeliveries: mockOrders
      .filter((order) => order.status === 'delivered')
      .map((order) => cloneMockOrder(order.id)),
  };
}

function buildMockNotificationsData(): { notifications: RiderNotification[] } {
  return {
    notifications: mockNotifications.map((entry) => ({
      id: entry.id,
      title: entry.title,
      body: entry.body,
      channel: 'in_app',
      status: 'unread',
      created_at: new Date().toISOString(),
    })),
  };
}

function buildMockProfileData(userId: string): RiderProfile {
  return {
    id: userId,
    name: mockRiderProfile.name,
    email: 'mock-rider@foondo.local',
    phone: mockRiderProfile.phone,
    profilePicture: null,
    vehicle: mockRiderProfile.vehicle,
    plate: mockRiderProfile.plate,
    rating: mockRiderProfile.rating,
    deliveries: mockRiderProfile.deliveries,
    status: 'available',
    onShift: true,
  };
}

async function request<T>(
  path: string,
  init?: RequestInit,
  fallbacks: string[] = [],
  options?: { silentServerErrors?: boolean }
): Promise<T> {
  const session = await getSession();
  const headers = new Headers(init?.headers);

  headers.set('Content-Type', 'application/json');

  if (session?.token) {
    headers.set('Authorization', `Bearer ${session.token}`);
  }

  const baseUrl = getApiBaseUrl();
  const candidatePaths = [path, ...fallbacks];

  let lastError: Error | null = null;

  for (const candidatePath of candidatePaths) {
    const directUrl = `${baseUrl}${candidatePath}`;
    const routedUrl = `${baseUrl}/?route=${encodeURIComponent(candidatePath)}`;

    for (const url of [directUrl, routedUrl]) {
      console.log(`[API] ${init?.method || 'GET'} ${url}`);

      const response = await fetch(url, {
        ...init,
        headers,
      });

      const payload = await response.json().catch(() => null);

      if (response.ok) {
        return payload as T;
      }

      const serverMessage = payload?.error || payload?.message;
      const error = new Error(String(serverMessage || `Request failed (${response.status}) at ${candidatePath}`));

      // Keep trying route/url variations on 404 only.
      if (response.status === 404) {
        lastError = error;
        continue;
      }

      if (options?.silentServerErrors) {
        console.warn(`[API] Response: ${response.status}`, error.message, payload);
      } else {
        console.error(`[API] Response: ${response.status}`, error.message, payload);
      }
      throw error;
    }
  }

  throw lastError || new Error(`Request failed for ${path}`);
}

export const api = {
  health: () => request<{ ok: boolean }>('/health'),

  uploadProfile: async (localUri: string) => {
    const form = new FormData();
    const uriParts = localUri.split('/');
    const name = uriParts[uriParts.length - 1] || `photo_${Date.now()}.jpg`;
    // Guess mime type by extension (simple fallback)
    const ext = name.split('.').pop()?.toLowerCase() || 'jpg';
    const mime = ext === 'png' ? 'image/png' : 'image/jpeg';

    // @ts-ignore - React Native FormData file
    form.append('file', {
      uri: localUri,
      name,
      type: mime,
    });

    const session = await getSession();
    const baseUrl = getApiBaseUrl();
    const alternateBase = baseUrl.includes('/FoodDelivery/api')
      ? baseUrl.replace('/FoodDelivery/api', '/Foondo/api')
      : baseUrl.replace('/Foondo/api', '/FoodDelivery/api');

    const candidateUrls = [
      `${baseUrl}/upload/profile.php`,
      `${baseUrl}/upload/profile`,
      `${baseUrl}/?route=${encodeURIComponent('/upload/profile.php')}`,
      `${baseUrl}/?route=${encodeURIComponent('/upload/profile')}`,
      `${baseUrl}/auth/update_profile.php`,
      `${baseUrl}/?route=${encodeURIComponent('/auth/update_profile.php')}`,
      `${alternateBase}/upload/profile.php`,
      `${alternateBase}/upload/profile`,
      `${alternateBase}/?route=${encodeURIComponent('/upload/profile.php')}`,
      `${alternateBase}/?route=${encodeURIComponent('/upload/profile')}`,
      `${alternateBase}/auth/update_profile.php`,
      `${alternateBase}/?route=${encodeURIComponent('/auth/update_profile.php')}`,
    ];

    let lastError: string | null = null;

    for (const url of candidateUrls) {
      const headers: Record<string, string> = {};
      if (session?.token) {
        headers.Authorization = `Bearer ${session.token}`;
      }

      const resp = await fetch(url, {
        method: 'POST',
        body: form,
        headers,
      });

      const payload = await resp.json().catch(() => null);
      if (resp.ok && payload?.url) {
        return normalizePublicUrl(payload.url as string) || (payload.url as string);
      }

      lastError = payload?.error || payload?.message || `Upload failed (${resp.status}) at ${url}`;

      // Keep trying on 404, and also on auth-required endpoints during pre-login signup.
      const isMissingToken =
        resp.status === 401 &&
        typeof lastError === 'string' &&
        lastError.toLowerCase().includes('missing authentication token');

      if (resp.status !== 404 && !isMissingToken) {
        throw new Error(lastError || 'Upload failed');
      }
    }

    throw new Error(lastError || 'Upload failed (404)');
  },

  uploadDeliveryProof: async (localUri: string) => {
    const form = new FormData();
    const uriParts = localUri.split('/');
    const name = uriParts[uriParts.length - 1] || `proof_${Date.now()}.jpg`;
    const ext = name.split('.').pop()?.toLowerCase() || 'jpg';
    const mime = ext === 'png' ? 'image/png' : 'image/jpeg';

    // @ts-ignore - React Native FormData file
    form.append('file', {
      uri: localUri,
      name,
      type: mime,
    });

    const session = await getSession();
    const baseUrl = getApiBaseUrl();
    const alternateBase = baseUrl.includes('/FoodDelivery/api')
      ? baseUrl.replace('/FoodDelivery/api', '/Foondo/api')
      : baseUrl.replace('/Foondo/api', '/FoodDelivery/api');

    const candidateUrls = [
      `${baseUrl}/upload/proof.php`,
      `${baseUrl}/upload/proof`,
      `${baseUrl}/?route=${encodeURIComponent('/upload/proof.php')}`,
      `${baseUrl}/?route=${encodeURIComponent('/upload/proof')}`,
      `${alternateBase}/upload/proof.php`,
      `${alternateBase}/upload/proof`,
      `${alternateBase}/?route=${encodeURIComponent('/upload/proof.php')}`,
      `${alternateBase}/?route=${encodeURIComponent('/upload/proof')}`,
      `${baseUrl}/upload/profile.php`,
      `${alternateBase}/upload/profile.php`,
    ];

    let lastError: string | null = null;

    for (const url of candidateUrls) {
      const headers: Record<string, string> = {};
      if (session?.token) {
        headers.Authorization = `Bearer ${session.token}`;
      }

      const resp = await fetch(url, {
        method: 'POST',
        body: form,
        headers,
      });

      const payload = await resp.json().catch(() => null);
      if (resp.ok && payload?.url) {
        return normalizePublicUrl(payload.url as string) || (payload.url as string);
      }

      lastError = payload?.error || payload?.message || `Upload failed (${resp.status}) at ${url}`;
      if (resp.status !== 404) {
        throw new Error(lastError || 'Proof upload failed');
      }
    }

    throw new Error(lastError || 'Proof upload failed (404)');
  },
  
  login: async (identifier: string, password: string) => {
    if (USE_MOCK_DATA) {
      return toMockSession(identifier);
    }

    console.log('[AUTH] Attempting real login...');
    const auth = await request<BackendAuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: identifier, password, app_type: 'rider' }),
    }, ['/auth/login.php']);

    if (!auth?.token || !auth?.user?.id) {
      throw new Error('Login failed: Missing token or user info');
    }

    return toRiderSession(auth);
  },
  
  signup: async (name: string, identifier: string, phone: string, password: string, profile_picture?: string | null, vehicle?: Record<string, unknown> | null) => {
    if (USE_MOCK_DATA) {
      return toMockSession(identifier);
    }

    console.log('[AUTH] Attempting real signup...');
    try {
      await request<{ ok?: boolean; error?: string; message?: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email: identifier,
          phone,
          password,
          role: 'rider',
          profile_picture: profile_picture || null,
          vehicle: vehicle || null,
        }),
      }, ['/auth/register.php']);
      console.log('[AUTH] Signup successful, logging in...');
    } catch (registerError) {
      console.log('[AUTH] Register endpoint failed, trying login anyway:', registerError);
    }

    // Auto-login after signup
    return api.login(identifier, password);
  },
  getHome: async (userId: string) => {
    if (USE_MOCK_DATA) {
      return buildMockHomeData();
    }

    try {
      return await request<RiderHomeData>(
        `/riders/${userId}/home`,
        undefined,
        ['/riders/available_orders.php'],
        { silentServerErrors: true }
      );
    } catch (error) {
      console.warn('[API] Falling back to orders-based home data due to backend error:', error);

      try {
        const availablePayload = await request<unknown>(
          '/riders/available_orders.php',
          undefined,
          ['/riders/available_orders', '/riders/available_orders.php'],
          { silentServerErrors: true }
        );

        const availableOrders = normalizeAvailableOrdersPayload(availablePayload);
        if (availableOrders.length > 0) {
          return {
            online: true,
            stats: {
              ordersToday: availableOrders.length,
              earningsToday: 0,
              earningsMonth: 0,
              earningsWeek: 0,
              activityMonth: 0,
              rating: 0,
            },
            availableOrders,
            mapRestaurants: availableOrders
              .map((order) => order.restaurant)
              .filter((restaurant) => restaurant?.coords)
              .map((restaurant) => ({
                id: restaurant.id,
                name: restaurant.name,
                coords: restaurant.coords,
              })),
          };
        }
      } catch (availableError) {
        console.warn('[API] available_orders fallback failed:', availableError);
      }

      const orders = await api.getOrders(userId);
      const historyUndelivered = (orders.history || []).filter((order) => {
        const status = String(order.status || '').toLowerCase();
        return !['delivered', 'cancelled', 'failed', 'refunded'].includes(status);
      });
      const fallbackOrders = [...(orders.active || []), ...historyUndelivered];

      return {
        online: true,
        stats: {
          ordersToday: fallbackOrders.length,
          earningsToday: 0,
          earningsMonth: 0,
          earningsWeek: 0,
          activityMonth: 0,
          rating: 0,
        },
        availableOrders: fallbackOrders,
        mapRestaurants: fallbackOrders
          .map((order) => order.restaurant)
          .filter((restaurant) => restaurant?.coords)
          .map((restaurant) => ({
            id: restaurant.id,
            name: restaurant.name,
            coords: restaurant.coords,
          })),
      };
    }
  },
  
  updateShift: (userId: string, onShift: boolean) =>
    request<{ onShift: boolean }>(`/riders/${userId}/shift`, {
      method: 'PATCH',
      body: JSON.stringify({ onShift }),
    }),
  
  getOrders: async (userId: string) => {
    if (USE_MOCK_DATA) {
      return buildMockOrdersData();
    }

    try {
      const payload = await request<unknown>(
        `/riders/${userId}/orders`,
        undefined,
        ['/orders/list.php'],
        { silentServerErrors: true }
      );
      return normalizeOrdersPayload(payload);
    } catch (error) {
      console.warn('[API] Falling back to empty orders list due to backend error:', error);
      return buildMockOrdersData();
    }
  },
  
  getEarnings: async (userId: string) => {
    if (USE_MOCK_DATA) {
      return buildMockEarningsData();
    }

    try {
      const payload = await request<unknown>(
        `/riders/${userId}/earnings`,
        undefined,
        ['/riders/current_delivery.php'],
        { silentServerErrors: true }
      );
      return normalizeEarningsPayload(payload);
    } catch {
      return buildMockEarningsData();
    }
  },
  
  getNotifications: async (userId: string) => {
    if (USE_MOCK_DATA) {
      return buildMockNotificationsData();
    }

    try {
      return await request<{ notifications: RiderNotification[] }>(
        `/riders/${userId}/notifications`,
        undefined,
        ['/notifications/list.php'],
        { silentServerErrors: true }
      );
    } catch {
      return buildMockNotificationsData();
    }
  },
  
  getProfile: async (userId: string) => {
    if (USE_MOCK_DATA) {
      return buildMockProfileData(userId);
    }

    try {
      const profile = await request<RiderProfile & { profile_picture?: string | null }>(
        `/riders/${userId}/profile`,
        undefined,
        ['/auth/me.php'],
        { silentServerErrors: true }
      );

      return {
        ...profile,
        profilePicture:
          normalizePublicUrl((profile as { profilePicture?: string | null }).profilePicture) ||
          normalizePublicUrl((profile as { profile_picture?: string | null }).profile_picture) ||
          null,
      };
    } catch {
      return buildMockProfileData(userId);
    }
  },
  
  getOrder: async (orderId: string) => {
    if (USE_MOCK_DATA) {
      return cloneMockOrder(orderId);
    }

    try {
      const primary = await request<unknown>(
        `/orders/${orderId}`,
        undefined,
        [`/orders/details.php?id=${encodeURIComponent(orderId)}`],
        { silentServerErrors: true }
      );
      const normalized = normalizeRiderOrderDetailsPayload(primary);
      if (normalized) return normalized;

      try {
        const detailsPayload = await request<unknown>(
          `/orders/details.php?id=${encodeURIComponent(orderId)}`,
          undefined,
          [],
          { silentServerErrors: true }
        );
        const normalizedDetails = normalizeRiderOrderDetailsPayload(detailsPayload);
        if (normalizedDetails) return normalizedDetails;
      } catch {
        // Fall back to primary payload shape below.
      }

      return primary as RiderOrder;
    } catch (error) {
      console.warn('[API] getOrder primary endpoint failed, trying fallbacks:', error);

      const session = await getSession();
      if (session?.userId) {
        try {
          const assigned = await api.getOrders(session.userId);
          const fromAssigned = [...(assigned.active || []), ...(assigned.history || [])].find((o) => o.id === orderId);
          if (fromAssigned) {
            return {
              ...fromAssigned,
              items: fromAssigned.items || [{ name: 'Item', qty: 1 }],
              instructions: fromAssigned.instructions || 'Handle with care',
              total: typeof fromAssigned.total === 'number' ? fromAssigned.total : fromAssigned.earnings,
            };
          }
        } catch (assignedError) {
          console.warn('[API] getOrder assigned-orders fallback failed:', assignedError);
        }
      }

      try {
        const availablePayload = await request<unknown>(
          '/riders/available_orders.php',
          undefined,
          ['/riders/available_orders', '/riders/available_orders.php'],
          { silentServerErrors: true }
        );
        const available = normalizeAvailableOrdersPayload(availablePayload);
        const fromAvailable = available.find((o) => o.id === orderId);
        if (fromAvailable) {
          return {
            ...fromAvailable,
            items: fromAvailable.items || [{ name: 'Item', qty: 1 }],
            instructions: fromAvailable.instructions || 'Handle with care',
            total: typeof fromAvailable.total === 'number' ? fromAvailable.total : fromAvailable.earnings,
          };
        }
      } catch (availableError) {
        console.warn('[API] getOrder available-orders fallback failed:', availableError);
      }

      return cloneMockOrder(orderId);
    }
  },
  
  acceptOrder: async (orderId: string, riderId: string) => {
    const attempts: Array<() => Promise<{ ok: boolean }>> = [
      () =>
        request<{ ok: boolean }>(
          '/riders/accept_order.php',
          {
            method: 'POST',
            body: JSON.stringify({ orderId, riderId }),
          },
          [],
          { silentServerErrors: true }
        ),
      () =>
        request<{ ok: boolean }>(
          '/riders/accept_order',
          {
            method: 'POST',
            body: JSON.stringify({ orderId, riderId }),
          },
          [],
          { silentServerErrors: true }
        ),
      () =>
        request<{ ok: boolean }>(
          `/orders/${orderId}/accept`,
          {
            method: 'POST',
            body: JSON.stringify({ riderId }),
          },
          [],
          { silentServerErrors: true }
        ),
    ];

    let lastError: unknown = null;
    for (const attempt of attempts) {
      try {
        return await attempt();
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError instanceof Error ? lastError : new Error('Unable to accept order right now.');
  },
  
  pickupOrder: async (orderId: string, riderId: string) => {
    try {
      return await request<{ ok: boolean }>(
        `/orders/${orderId}/pickup`,
        {
          method: 'POST',
          body: JSON.stringify({ riderId }),
        },
        [],
        { silentServerErrors: true }
      );
    } catch (error) {
      const message = error instanceof Error ? error.message.toLowerCase() : '';
      if (message.includes('must be assigned before pickup')) {
        await api.acceptOrder(orderId, riderId);
        return request<{ ok: boolean }>(
          `/orders/${orderId}/pickup`,
          {
            method: 'POST',
            body: JSON.stringify({ riderId }),
          },
          [],
          { silentServerErrors: true }
        );
      }
      throw error;
    }
  },
  
  deliverOrder: (orderId: string, riderId: string, proof?: { imageUrl: string; notes?: string | null }) =>
    request<{ ok: boolean }>(`/orders/${orderId}/deliver`, {
      method: 'POST',
      body: JSON.stringify({
        riderId,
        proof: proof?.imageUrl
          ? {
              imageUrl: proof.imageUrl,
              notes: proof.notes ?? null,
            }
          : undefined,
      }),
    }),
};