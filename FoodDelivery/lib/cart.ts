import { apiRequest } from '@/services/api';
import { getItem as storageGetItem } from '@/services/storage';

type CartListener = () => void;

const _cartByUser: Record<string, any[]> = {};
let _activeUserId = 'guest';
const _listeners = new Set<CartListener>();
let _lastLoadRequestId = 0;

function getUserKey(userId?: string | null) {
  const trimmed = String(userId || '').trim();
  return trimmed.length ? trimmed : 'guest';
}

function getActiveCartRef() {
  const key = getUserKey(_activeUserId);
  if (!_cartByUser[key]) {
    _cartByUser[key] = [];
  }
  return _cartByUser[key];
}

function notifyCartChanged() {
  _listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore listener errors so cart updates never crash the app.
    }
  });
}

async function getAuthToken(): Promise<string | null> {
  const token = await storageGetItem('token');
  return token && token.trim() ? token : null;
}

async function cartApiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const token = await getAuthToken();
  if (!token) {
    throw new Error('Not authenticated');
  }

  return apiRequest<T>(`/cart/${path}`, {
    ...(options || {}),
    headers: {
      ...(options?.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });
}

async function loadActiveCartFromServer() {
  const key = getUserKey(_activeUserId);
  if (key === 'guest') {
    return;
  }

  const requestId = ++_lastLoadRequestId;
  try {
    const payload = await cartApiRequest<{ ok?: boolean; items?: any[] }>('get_cart.php', { method: 'GET' });
    if (requestId !== _lastLoadRequestId) return;

    _cartByUser[key] = Array.isArray(payload?.items) ? payload.items : [];
    notifyCartChanged();
  } catch (error) {
    console.warn('[Cart] Failed to load cart from server:', error);
  }
}

function syncAddToServer(item: any) {
  void (async () => {
    try {
      if (getUserKey(_activeUserId) === 'guest') return;
      await cartApiRequest('add_to_cart.php', {
        method: 'POST',
        body: JSON.stringify({
          restaurant_id: item?.restaurantId,
          menu_item_id: item?.id,
          quantity: 1,
        }),
      });
    } catch (error) {
      console.warn('[Cart] Failed to sync add_to_cart:', error);
      void loadActiveCartFromServer();
    }
  })();
}

function syncQuantityToServer(itemId: string, restaurantId: string | undefined, quantity: number) {
  void (async () => {
    try {
      if (getUserKey(_activeUserId) === 'guest') return;
      if (!restaurantId) return;

      await cartApiRequest('update_item.php', {
        method: 'POST',
        body: JSON.stringify({
          restaurant_id: restaurantId,
          menu_item_id: itemId,
          quantity,
        }),
      });
    } catch (error) {
      console.warn('[Cart] Failed to sync quantity update:', error);
      void loadActiveCartFromServer();
    }
  })();
}

function syncRemoveToServer(itemId: string, restaurantId: string | undefined) {
  void (async () => {
    try {
      if (getUserKey(_activeUserId) === 'guest') return;
      if (!restaurantId) return;

      await cartApiRequest('remove_item.php', {
        method: 'POST',
        body: JSON.stringify({
          restaurant_id: restaurantId,
          menu_item_id: itemId,
        }),
      });
    } catch (error) {
      console.warn('[Cart] Failed to sync remove_item:', error);
      void loadActiveCartFromServer();
    }
  })();
}

function syncClearToServer(restaurantId?: string) {
  void (async () => {
    try {
      if (getUserKey(_activeUserId) === 'guest') return;
      await cartApiRequest('clear_cart.php', {
        method: 'POST',
        body: JSON.stringify(restaurantId ? { restaurant_id: restaurantId } : {}),
      });
    } catch (error) {
      console.warn('[Cart] Failed to sync clear_cart:', error);
      void loadActiveCartFromServer();
    }
  })();
}

export function setCartUser(userId?: string | null) {
  const nextUser = getUserKey(userId);
  if (nextUser === _activeUserId) return;
  _activeUserId = nextUser;
  notifyCartChanged();
  void loadActiveCartFromServer();
}

export function subscribeToCart(listener: CartListener) {
  _listeners.add(listener);
  return () => {
    _listeners.delete(listener);
  };
}

export function addToCart(item: any) {
  const cart = getActiveCartRef();
  const exists = cart.find((i) => i.id === item.id && i.restaurantId === item.restaurantId);
  if (exists) {
    exists.quantity = (exists.quantity || 1) + 1;
  } else {
    cart.push({ ...item, quantity: 1, cartCreatedAt: item?.cartCreatedAt || new Date().toISOString() });
  }
  notifyCartChanged();
  syncAddToServer(item);
}

export function incrementCartItem(itemId: string, restaurantId?: string) {
  const cart = getActiveCartRef();
  const row = cart.find((i) => i.id === itemId && (!restaurantId || i.restaurantId === restaurantId));
  if (!row) return;
  row.quantity = (Number(row.quantity) || 1) + 1;
  notifyCartChanged();
  syncQuantityToServer(itemId, restaurantId, row.quantity);
}

export function decrementCartItem(itemId: string, restaurantId?: string) {
  const cart = getActiveCartRef();
  const row = cart.find((i) => i.id === itemId && (!restaurantId || i.restaurantId === restaurantId));
  if (!row) return;

  const nextQty = (Number(row.quantity) || 1) - 1;
  if (nextQty <= 0) {
    removeFromCart(itemId, restaurantId);
    return;
  }

  row.quantity = nextQty;
  notifyCartChanged();
  syncQuantityToServer(itemId, restaurantId, row.quantity);
}

export function removeFromCart(itemId: string, restaurantId?: string) {
  const cart = getActiveCartRef();
  const next = cart.filter((i) => {
    if (restaurantId) {
      return !(i.id === itemId && i.restaurantId === restaurantId);
    }
    return i.id !== itemId;
  });
  const key = getUserKey(_activeUserId);
  _cartByUser[key] = next;
  notifyCartChanged();
  syncRemoveToServer(itemId, restaurantId);
}

export function clearCart() {
  const key = getUserKey(_activeUserId);
  _cartByUser[key] = [];
  notifyCartChanged();
  syncClearToServer();
}

export function clearCartByRestaurant(restaurantId: string) {
  const key = getUserKey(_activeUserId);
  const cart = getActiveCartRef();
  _cartByUser[key] = cart.filter((item) => String(item.restaurantId || '') !== String(restaurantId || ''));
  notifyCartChanged();
  syncClearToServer(restaurantId);
}

export function getCart() {
  return getActiveCartRef();
}

export function getCartByRestaurant(restaurantId: string) {
  return getActiveCartRef().filter((item) => String(item.restaurantId || '') === String(restaurantId || ''));
}

export function getCartItemCount() {
  return getActiveCartRef().reduce((count, item) => count + (Number(item.quantity) || 1), 0);
}

export function getCartRestaurantCount() {
  const ids = new Set<string>();
  for (const item of getActiveCartRef()) {
    const restaurantId = String(item?.restaurantId || '').trim();
    if (restaurantId) {
      ids.add(restaurantId);
    }
  }
  return ids.size;
}

export function getCartTotals() {
  const subtotal = getActiveCartRef().reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0);
  const delivery = subtotal > 0 ? 50 : 0;
  const service = Math.round(subtotal * 0.05);
  const discount = 0;
  const total = subtotal + delivery + service - discount;
  return { subtotal, delivery, service, discount, total };
}

export function getCartTotalsByRestaurant(restaurantId: string) {
  const items = getCartByRestaurant(restaurantId);
  const subtotal = items.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0);
  const delivery = subtotal > 0 ? 50 : 0;
  const service = Math.round(subtotal * 0.05);
  const discount = 0;
  const total = subtotal + delivery + service - discount;
  return { subtotal, delivery, service, discount, total };
}
