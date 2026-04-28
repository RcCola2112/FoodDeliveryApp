import AsyncStorage from '@react-native-async-storage/async-storage';

// Small storage wrapper for auth/session state.
// Uses AsyncStorage first, then falls back to an in-memory map if storage is unavailable.
const _fallbackStore = new Map<string, string>();

export async function getItem(key: string): Promise<string | null> {
  try {
    const value = await AsyncStorage.getItem(key);
    if (value !== null) return value;
  } catch {
    // Ignore and fall back below.
  }

  return _fallbackStore.has(key) ? (_fallbackStore.get(key) as string) : null;
}

export async function setItem(key: string, value: string): Promise<void> {
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    _fallbackStore.set(key, value);
  }
}

export async function removeItem(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // Ignore and clear fallback below.
  }
  _fallbackStore.delete(key);
}

export default { getItem, setItem, removeItem };
