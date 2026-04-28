import AsyncStorage from '@react-native-async-storage/async-storage';

import type { RiderSession } from './types';

const SESSION_STORAGE_KEY = 'food-delivery-rider-session';

function looksLikeUuid(value: string | null | undefined): boolean {
  if (!value) {
    return false;
  }
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function getSession(): Promise<RiderSession | null> {
  const raw = await AsyncStorage.getItem(SESSION_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as RiderSession;

    const userId = String(parsed?.userId || '');
    const token = String(parsed?.token || '');

    // Clean up leftover mock sessions so rider APIs never receive fake IDs.
    if (
      userId.startsWith('rider_') ||
      token.startsWith('mock_token_') ||
      !looksLikeUuid(userId)
    ) {
      await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    return parsed;
  } catch {
    await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}

export async function setSession(session: RiderSession): Promise<void> {
  await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
}