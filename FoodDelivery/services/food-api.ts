import { RESTAURANTS } from '@/lib/mock';
import { apiRequest, getApiBaseUrl } from './api';

export type UiRestaurant = {
  id: string;
  name: string;
  rating: number;
  cuisine: string;
  distance: string;
  priceLevel: number;
  deliveryTime?: string;
  image: any;
  logoImage?: any;
  coverImage?: any;
  description?: string;
};

export type UiMenuItem = {
  id: string;
  name: string;
  description?: string;
  price: number;
  image?: any;
};

type ApiRestaurant = {
  id: string;
  name: string;
  description?: string | null;
  rating_avg?: number | string | null;
  logo_url?: string | null;
  cover_image_url?: string | null;
  image?: string | null;
};

type ApiMenuItem = {
  id: string;
  name: string;
  description?: string | null;
  price_cents?: number | string | null;
  image?: string | null;
  image_url?: string | null;
};

function fallbackImageByIndex(index: number) {
  return RESTAURANTS[index % RESTAURANTS.length]?.image;
}

function resolveAssetUrl(path?: string | null): string | null {
  const raw = String(path || '').trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;

  const apiBase = getApiBaseUrl();
  const siteBase = apiBase.replace(/\/api\/?$/i, '');
  if (raw.startsWith('/')) {
    try {
      return new URL(raw, new URL(apiBase).origin).toString();
    } catch {
      return null;
    }
  }
  return `${siteBase}/${raw.replace(/^\/+/, '')}`;
}

function imageSourceFromUrl(url?: string | null, fallback?: any): any {
  const resolved = resolveAssetUrl(url);
  if (resolved) return { uri: resolved };
  return fallback;
}

function hasBackendRestaurantImage(row?: ApiRestaurant | null): boolean {
  if (!row) return false;
  return Boolean(
    String(row.logo_url || '').trim() ||
    String(row.cover_image_url || '').trim() ||
    String(row.image || '').trim()
  );
}

function mapRestaurant(apiRestaurant: ApiRestaurant, index: number): UiRestaurant {
  const fallback = fallbackImageByIndex(index);
  const logo = imageSourceFromUrl(apiRestaurant.logo_url, fallback);
  const cover = imageSourceFromUrl(apiRestaurant.cover_image_url || apiRestaurant.image, logo || fallback);
  return {
    id: apiRestaurant.id,
    name: apiRestaurant.name,
    rating: Number(apiRestaurant.rating_avg || 4.5),
    cuisine: 'Restaurant',
    distance: `${(1 + (index % 5) * 0.7).toFixed(1)} km`,
    priceLevel: 2,
    deliveryTime: '20-35 min',
    image: cover,
    logoImage: logo,
    coverImage: cover,
    description: apiRestaurant.description || undefined,
  };
}

export async function fetchRestaurants(): Promise<UiRestaurant[]> {
  // Support both API shapes:
  // 1) array: [{...}, ...]
  // 2) object: { restaurants: [{...}], ... }
  // Also fallback to explicit PHP endpoint when /restaurants route is unavailable.
  const normalize = (payload: any): ApiRestaurant[] => {
    if (Array.isArray(payload)) return payload as ApiRestaurant[];
    if (payload && Array.isArray(payload.restaurants)) return payload.restaurants as ApiRestaurant[];
    return [];
  };

  try {
    const primary = await apiRequest<any>('/restaurants');
    const rows = normalize(primary);
    // Only trust this route for images if at least one row includes image fields.
    // Some deployments return a minimal shape here (no logo/cover), which forces mock burgers.
    if (rows.length > 0 && rows.some((row) => hasBackendRestaurantImage(row))) {
      return rows.map((restaurant, index) => mapRestaurant(restaurant, index));
    }
  } catch {
    // Fall through to explicit endpoint.
  }

  const fallback = await apiRequest<any>('/restaurants/list_restaurants.php');
  const rows = normalize(fallback);
  return rows.map((restaurant, index) => mapRestaurant(restaurant, index));
}

export async function fetchRestaurantById(id: string): Promise<UiRestaurant | null> {
  try {
    const normalizeOne = (payload: any): ApiRestaurant | null => {
      if (!payload) return null;
      if (payload.restaurant && typeof payload.restaurant === 'object') return payload.restaurant as ApiRestaurant;
      if (payload.data?.restaurant && typeof payload.data.restaurant === 'object') return payload.data.restaurant as ApiRestaurant;
      if (payload.id && payload.name) return payload as ApiRestaurant;
      return null;
    };

    try {
      const primary = await apiRequest<any>(`/restaurants/${id}`);
      const row = normalizeOne(primary);
      if (row && hasBackendRestaurantImage(row)) return mapRestaurant(row, 0);
    } catch {
      // Fall through to PHP endpoint.
    }

    const fallback = await apiRequest<any>(`/restaurants/details.php?id=${encodeURIComponent(id)}`);
    const row = normalizeOne(fallback);
    if (!row) return null;
    return mapRestaurant(row, 0);
  } catch {
    return null;
  }
}

export async function fetchRestaurantMenu(restaurantId: string): Promise<UiMenuItem[]> {
  try {
    const normalizeItems = (payload: any): ApiMenuItem[] => {
      if (Array.isArray(payload)) return payload as ApiMenuItem[];
      if (Array.isArray(payload?.items)) return payload.items as ApiMenuItem[];
      if (Array.isArray(payload?.data?.items)) return payload.data.items as ApiMenuItem[];
      if (Array.isArray(payload?.categories)) {
        const flattened: ApiMenuItem[] = [];
        for (const category of payload.categories) {
          if (Array.isArray(category?.items)) {
            flattened.push(...category.items);
          }
        }
        return flattened;
      }
      return [];
    };

    try {
      const primary = await apiRequest<any>(`/restaurants/${restaurantId}/menu`);
      const rows = normalizeItems(primary);
      if (rows.length > 0) {
        return rows.map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description || undefined,
          price: Math.round(Number(item.price_cents || 0) / 100),
          image: imageSourceFromUrl(item.image || item.image_url || null),
        }));
      }
    } catch {
      // Fall through to PHP endpoint.
    }

    const fallback = await apiRequest<any>(`/restaurants/menu.php?restaurant_id=${encodeURIComponent(restaurantId)}`);
    const rows = normalizeItems(fallback);
    return rows.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description || undefined,
      price: Math.round(Number(item.price_cents || 0) / 100),
      image: imageSourceFromUrl(item.image || item.image_url || null),
    }));
  } catch {
    return [];
  }
}

export type AuthUser = {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  role_id?: string;
};

export async function signupUser(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<AuthUser> {
  return apiRequest<any>('/auth/register.php', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function verifyEmail(payload: { email: string; code: string }) {
  return apiRequest<any>('/auth/verify.php', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function requestPasswordReset(payload: { email: string }) {
  return apiRequest<any>('/auth/forgot.php', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: { email: string; password: string }): Promise<{
  token: string;
  user: AuthUser;
}> {
  return apiRequest<{ token: string; user: AuthUser }>('/auth/login.php', {
    method: 'POST',
    body: JSON.stringify({ ...payload, app_type: 'customer' }),
  });
}

export type OrderCreatePayload = {
  restaurant_id: string;
  delivery_address_id?: string | null;
  delivery_address?: string | null;
  subtotal?: number;
  delivery_fee?: number;
  service_fee?: number;
  tax?: number;
  discount?: number;
  currency?: string;
  total: number;
  items: Array<{
    menu_item_id: string;
    quantity: number;
    price: number;
    options?: Record<string, unknown> | null;
  }>;
};

export async function createCustomerOrder(payload: OrderCreatePayload, token: string): Promise<{ order_id: string; status: string }> {
  return apiRequest<{ order_id: string; status: string }>('/orders/create_order.php', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function fetchOrderDetails(orderId: string, token: string): Promise<any> {
  try {
    // Try 1: Direct PHP endpoint
    return await apiRequest<any>(`/orders/details.php?id=${encodeURIComponent(orderId)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (detailsErr: any) {
    // Fallback 1: Query parameter-based router (works without .htaccess rewrite)
    try {
      const routerPayload = await apiRequest<any>(`/router.php?route=${encodeURIComponent(`/orders/${orderId}`)}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });

      const routerItems = Array.isArray(routerPayload?.items)
        ? routerPayload.items.map((line: any, idx: number) => ({
            id: String(line?.id || `${orderId}-item-${idx}`),
            name: String(line?.name || line?.name_snapshot || 'Item'),
            quantity: Number(line?.quantity ?? line?.qty ?? 0),
            total_price_cents: Number(line?.total_price_cents ?? 0),
            unit_price_cents: Number(line?.unit_price_cents ?? 0),
          }))
        : [];

      const routerTotal = Number(routerPayload?.total || 0);

      return {
        ok: true,
        order: {
          id: routerPayload?.id || orderId,
          status: routerPayload?.status || 'pending',
          created_at: routerPayload?.created_at || null,
          delivery_address: routerPayload?.customer?.address || null,
          assignment_status: routerPayload?.assignmentStatus || null,
          rider_name: routerPayload?.rider?.name || null,
          rider_phone: routerPayload?.rider?.phone || null,
          preparation_time_minutes: 15,
          total_cents: Math.round(routerTotal * 100),
        },
        items: routerItems,
        history: Array.isArray(routerPayload?.history) ? routerPayload.history : [],
        summary: {
          subtotal: routerTotal,
          delivery_fee: 0,
          service_fee: 0,
          tax: 0,
          total: routerTotal,
        },
      };
    } catch (fallback1Err: any) {
      // Fallback 2: index.php with query parameter (most compatible)
      try {
        const indexPayload = await apiRequest<any>(`/index.php?route=${encodeURIComponent(`/orders/${orderId}`)}`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
        });

        const indexItems = Array.isArray(indexPayload?.items)
          ? indexPayload.items.map((line: any, idx: number) => ({
              id: String(line?.id || `${orderId}-item-${idx}`),
              name: String(line?.name || line?.name_snapshot || 'Item'),
              quantity: Number(line?.quantity ?? line?.qty ?? 0),
              total_price_cents: Number(line?.total_price_cents ?? 0),
              unit_price_cents: Number(line?.unit_price_cents ?? 0),
            }))
          : [];

        const indexTotal = Number(indexPayload?.total || 0);

        return {
          ok: true,
          order: {
            id: indexPayload?.id || orderId,
            status: indexPayload?.status || 'pending',
            created_at: indexPayload?.created_at || null,
            delivery_address: indexPayload?.customer?.address || null,
            assignment_status: indexPayload?.assignmentStatus || null,
            rider_name: indexPayload?.rider?.name || null,
            rider_phone: indexPayload?.rider?.phone || null,
            preparation_time_minutes: 15,
            total_cents: Math.round(indexTotal * 100),
          },
          items: indexItems,
          history: Array.isArray(indexPayload?.history) ? indexPayload.history : [],
          summary: {
            subtotal: indexTotal,
            delivery_fee: 0,
            service_fee: 0,
            tax: 0,
            total: indexTotal,
          },
        };
      } catch (fallback2Err: any) {
        const msg1 = detailsErr?.message || 'details.php request failed';
        const msg2 = fallback1Err?.message || 'router.php request failed';
        const msg3 = fallback2Err?.message || 'index.php request failed';
        throw new Error(`All endpoints failed: ${msg1}. ${msg2}. ${msg3}`);
      }
    }
  }
}

export async function fetchMyOrders(token: string): Promise<any[]> {
  const payload = await apiRequest<any>('/orders/list.php', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.orders)) return payload.orders;
  if (Array.isArray(payload?.data?.orders)) return payload.data.orders;
  return [];
}

export async function fetchFavorites(token: string): Promise<any[]> {
  const payload = await apiRequest<any>('/favorites/list.php', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.favorites)) return payload.favorites;
  if (Array.isArray(payload?.data?.favorites)) return payload.data.favorites;
  return [];
}

export async function fetchNotifications(token: string): Promise<any[]> {
  const payload = await apiRequest<any>('/notifications/list.php', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.notifications)) return payload.notifications;
  if (Array.isArray(payload?.data?.notifications)) return payload.data.notifications;
  return [];
}
