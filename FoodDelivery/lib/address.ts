import * as storage from '@/services/storage';
import { apiRequest } from '@/services/api';

const ADDRESSES_STORAGE_KEY = '@FoodDelivery/addresses';
const DEFAULT_ADDRESS_ID_KEY = '@FoodDelivery/defaultAddressId';

export type DeliveryAddress = {
  id: string;
  label: string;
  details: string;
  recipientName?: string;
  contactNumber?: string;
  houseNumber?: string;
  buildingName?: string;
  street?: string;
  barangay?: string;
  city?: string;
  province?: string;
  postalCode?: string;
  country?: string;
  deliveryNote?: string;
  latitude?: number | null;
  longitude?: number | null;
};

export type AddressInput = Omit<DeliveryAddress, 'id' | 'details'> & {
  details?: string;
};

let _addresses: DeliveryAddress[] = [];

let _defaultAddressId = '';
let _isInitialized = false;

function isIncompleteDetails(value: string | undefined): boolean {
  const normalized = String(value || '').trim().toLowerCase();
  return normalized === '' || normalized === 'philippines' || normalized === 'ph';
}

function normalizeAddressList(raw: unknown): DeliveryAddress[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item: any): DeliveryAddress | null => {
      const id = String(item?.id ?? '').trim();
      const label = String(item?.label ?? '').trim();
      const details = String(item?.details ?? '').trim();
      // Require id and details, but generate default label if missing
      if (!id || !details) return null;

      return {
        id,
        label: label || 'Address',
        details,
        recipientName: item?.recipientName,
        contactNumber: item?.contactNumber,
        houseNumber: item?.houseNumber,
        buildingName: item?.buildingName,
        street: item?.street,
        barangay: item?.barangay,
        city: item?.city,
        province: item?.province,
        postalCode: item?.postalCode,
        country: item?.country,
        deliveryNote: item?.deliveryNote,
        latitude: item?.latitude ?? null,
        longitude: item?.longitude ?? null,
      };
    })
    .filter(Boolean) as DeliveryAddress[];
}

function ensureInMemoryDefaults(): void {
  if (!Array.isArray(_addresses)) {
    _addresses = [];
  }

  if (!_addresses.some((a) => a.id === _defaultAddressId)) {
    _defaultAddressId = _addresses[0]?.id ?? '';
  }
}

// Load addresses from persistent storage
async function initializeFromStorage(): Promise<void> {
  if (_isInitialized) return;

  try {
    const [savedAddresses, savedDefaultId] = await Promise.all([
      storage.getItem(ADDRESSES_STORAGE_KEY),
      storage.getItem(DEFAULT_ADDRESS_ID_KEY),
    ]);

    if (savedAddresses) {
      const parsed = JSON.parse(savedAddresses);
      const normalized = normalizeAddressList(parsed);
      if (normalized.length > 0) {
        _addresses = normalized;
      }
    }

    if (savedDefaultId) {
      _defaultAddressId = String(savedDefaultId);
    }

    ensureInMemoryDefaults();

    _isInitialized = true;
  } catch (error) {
    console.warn('[Address] Failed to load from storage:', error);
    ensureInMemoryDefaults();
    _isInitialized = true;
  }
}

// Persist addresses to storage (fire and forget)
function persistToStorage(): void {
  ensureInMemoryDefaults();
  Promise.all([
    storage.setItem(ADDRESSES_STORAGE_KEY, JSON.stringify(_addresses)),
    storage.setItem(DEFAULT_ADDRESS_ID_KEY, String(_defaultAddressId || '')),
  ]).catch((error) => {
    console.warn('[Address] Failed to save to storage:', error);
  });
}

// Get auth token for API calls
async function getAuthToken(): Promise<string | null> {
  try {
    const token = await storage.getItem('token');
    if (token && token.trim()) return token;

    // Backward-compatible fallback in case older builds used a different key.
    const legacyToken = await storage.getItem('authToken');
    return legacyToken && legacyToken.trim() ? legacyToken : null;
  } catch (error) {
    console.warn('[Address] Failed to get auth token:', error);
    return null;
  }
}

async function addressApiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const token = await getAuthToken();
  if (!token) {
    throw new Error('Not authenticated');
  }

  return apiRequest<T>(`/auth/address/${path}`, {
    ...(options || {}),
    headers: {
      ...(options?.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });
}

// Transform database record (line1/line2 format) to app format
function dbToAppAddress(data: any): DeliveryAddress {
  const line1_parts = data.line1 ? data.line1.split(' ').filter((p: string) => p) : [];
  const street = line1_parts.join(' ') || '';  // Use all of line1, not just last word
  const details = buildDetails({
    street,
    barangay: data.line2 || '',
    city: data.city || '',
    province: data.state || '',
    postalCode: data.postal_code || '',
    country: data.country || 'Philippines',
  });

  return {
    id: data.id,
    label: data.label || 'Address',
    details,
    recipientName: data.recipientName ?? data.recipient_name ?? undefined,
    contactNumber: data.contactNumber ?? data.contact_number ?? undefined,
    houseNumber: data.houseNumber ?? data.house_number ?? line1_parts[0] ?? '',
    buildingName: data.buildingName ?? data.building_name ?? line1_parts[1] ?? '',
    street,
    barangay: data.line2 || '',
    city: data.city || '',
    province: data.state || '',
    postalCode: data.postal_code || '',
    country: data.country || 'Philippines',
    latitude: data.latitude ? parseFloat(data.latitude) : null,
    longitude: data.longitude ? parseFloat(data.longitude) : null,
  };
}

// Fetch addresses from API
async function fetchAddressesFromAPI(): Promise<DeliveryAddress[]> {
  try {
    const token = await getAuthToken();
    if (!token) {
      return [];
    }

    const data = await addressApiRequest<{ ok?: boolean; addresses?: any[] }>('list.php', {
      method: 'GET',
    });

    if (data.ok && Array.isArray(data.addresses)) {
      return data.addresses.map(dbToAppAddress);
    }

    return [];
  } catch (error) {
    console.warn('[Address] Failed to fetch from API:', error);
    return [];
  }
}

// Load addresses from API first, then fallback to storage
async function initializeFromAPI(): Promise<void> {
  if (_isInitialized) return;

  try {
    const apiAddresses = await fetchAddressesFromAPI();
    if (apiAddresses.length > 0) {
      _addresses = apiAddresses;
      persistToStorage();
      _isInitialized = true;
      return;
    }
  } catch (error) {
    console.warn('[Address] API fetch error, falling back to storage:', error);
  }

  await initializeFromStorage();
}

export async function ensureInitialized(): Promise<void> {
  await initializeFromAPI();
}

export async function forceRefreshAddresses(): Promise<void> {
  _addresses = [];
  _isInitialized = false;
  await initializeFromAPI();
}

export function getAddresses(): DeliveryAddress[] {
  ensureInMemoryDefaults();
  return _addresses;
}

export function getDefaultAddressId(): string {
  ensureInMemoryDefaults();
  return _defaultAddressId;
}

export function setDefaultAddress(addressId: string): DeliveryAddress {
  ensureInMemoryDefaults();
  const found = _addresses.find((a) => a.id === addressId);
  if (found) {
    _defaultAddressId = found.id;
    persistToStorage();
  }
  return getDeliveryAddress();
}

export function getDeliveryAddress(): DeliveryAddress | undefined {
  ensureInMemoryDefaults();
  const selected = _addresses.find((a) => a.id === _defaultAddressId);
  if (selected) {
    return selected;
  }

  // If no explicit default exists, prefer the first meaningful address.
  const meaningful = _addresses.find((a) => !isIncompleteDetails(a.details));
  if (meaningful) {
    _defaultAddressId = meaningful.id;
    persistToStorage();
    return meaningful;
  }

  return _addresses[0];
}

export function setDeliveryAddress(details: string, label = 'Custom'): DeliveryAddress | undefined {
  const trimmed = details.trim();
  if (!trimmed) {
    return getDeliveryAddress();
  }

  // If there's no default address, create a new temporary one
  if (!_defaultAddressId || !_addresses.length) {
    const newAddress: DeliveryAddress = {
      id: `a${Date.now()}`,
      label,
      details: trimmed,
    };
    _addresses.push(newAddress);
    _defaultAddressId = newAddress.id;
    persistToStorage();
    return newAddress;
  }

  _addresses = _addresses.map((address) => {
    if (address.id !== _defaultAddressId) {
      return address;
    }

    return {
      ...address,
      label,
      details: trimmed,
    };
  });

  persistToStorage();
  return getDeliveryAddress();
}

function buildDetails(input: AddressInput): string {
  if (input.details?.trim()) {
    return input.details.trim();
  }

  const mainLine = [input.houseNumber, input.buildingName, input.street].filter(Boolean).join(' ');
  const areaLine = [input.barangay, input.city, input.province].filter(Boolean).join(', ');
  const postal = input.postalCode?.trim();
  const country = input.country?.trim();

  return [mainLine, areaLine, postal, country].filter(Boolean).join(', ').trim();
}

function normalizeInput(input: AddressInput): AddressInput {
  return {
    ...input,
    label: input.label.trim(),
    recipientName: input.recipientName?.trim(),
    contactNumber: input.contactNumber?.trim(),
    houseNumber: input.houseNumber?.trim(),
    buildingName: input.buildingName?.trim(),
    street: input.street?.trim(),
    barangay: input.barangay?.trim(),
    city: input.city?.trim(),
    province: input.province?.trim(),
    postalCode: input.postalCode?.trim(),
    country: input.country?.trim() || 'Philippines',
    deliveryNote: input.deliveryNote?.trim(),
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
  };
}

export function addNewAddress(input: AddressInput): Promise<DeliveryAddress>;
export function addNewAddress(label: string, details: string): Promise<DeliveryAddress>;
export async function addNewAddress(inputOrLabel: AddressInput | string, detailsArg?: string): Promise<DeliveryAddress> {
  const normalized =
    typeof inputOrLabel === 'string'
      ? normalizeInput({ label: inputOrLabel, details: detailsArg ?? '' })
      : normalizeInput(inputOrLabel);

  if (!normalized.label) {
    throw new Error('Address label is required');
  }

  const computedDetails = buildDetails(normalized);
  if (!computedDetails) {
    throw new Error('Address details are required');
  }

  try {
    const data = await addressApiRequest<{ ok?: boolean; address?: any }>('create.php', {
      method: 'POST',
      body: JSON.stringify({
        label: normalized.label,
        recipientName: normalized.recipientName,
        contactNumber: normalized.contactNumber,
        houseNumber: normalized.houseNumber,
        buildingName: normalized.buildingName,
        street: normalized.street,
        barangay: normalized.barangay,
        city: normalized.city,
        province: normalized.province,
        postalCode: normalized.postalCode,
        country: normalized.country,
        latitude: normalized.latitude,
        longitude: normalized.longitude,
      }),
    });

    if (!data.ok || !data.address) {
      throw new Error('Failed to create address');
    }

    // Convert API response to app format
    const newAddress = dbToAppAddress(data.address);
    _addresses.push(newAddress);
    _defaultAddressId = newAddress.id;
    persistToStorage();
    return newAddress;
  } catch (error) {
    console.warn('[Address] Failed to create address:', error);
    throw error;
  }
}

export async function updateAddress(id: string, input: AddressInput): Promise<DeliveryAddress> {
  const idx = _addresses.findIndex((a) => a.id === id);
  if (idx === -1) {
    throw new Error('Address not found');
  }

  const normalized = normalizeInput(input);
  const computedDetails = buildDetails(normalized);
  if (!computedDetails) {
    throw new Error('Address details are required');
  }

  try {
    const data = await addressApiRequest<{ ok?: boolean; address?: any }>('update.php', {
      method: 'POST',
      body: JSON.stringify({
        id,
        label: normalized.label,
        recipientName: normalized.recipientName,
        contactNumber: normalized.contactNumber,
        houseNumber: normalized.houseNumber,
        buildingName: normalized.buildingName,
        street: normalized.street,
        barangay: normalized.barangay,
        city: normalized.city,
        province: normalized.province,
        postalCode: normalized.postalCode,
        country: normalized.country,
        latitude: normalized.latitude,
        longitude: normalized.longitude,
      }),
    });

    if (!data.ok) {
      throw new Error('Failed to update address');
    }

    // Convert API response to app format
    const updated = dbToAppAddress(data.address);
    _addresses[idx] = updated;
    persistToStorage();
    return updated;
  } catch (error) {
    console.warn('[Address] Failed to update address:', error);
    throw error;
  }
}

export async function removeAddress(id: string): Promise<boolean> {
  ensureInMemoryDefaults();
  const idx = _addresses.findIndex((a) => a.id === id);

  try {
    const data = await addressApiRequest<{ ok?: boolean }>('delete.php', {
      method: 'POST',
      body: JSON.stringify({ id }),
    });

    if (!data.ok) {
      throw new Error('Failed to delete address');
    }

    if (idx !== -1) {
      // Remove from local state after successful API call
      const wasDefault = _addresses[idx].id === _defaultAddressId;
      _addresses.splice(idx, 1);

      if (wasDefault) {
        _defaultAddressId = _addresses[0]?.id ?? '';
      }
      ensureInMemoryDefaults();
      persistToStorage();
    }
    return true;
  } catch (error) {
    console.warn('[Address] Failed to delete address:', error);
    throw error;
  }
}
export function resetDeliveryAddress(): void {
  _addresses = [];
  _defaultAddressId = '';
  persistToStorage();
}
