const DEFAULT_API_BASE_URL = 'https://tuypureflow.com/FoodDelivery/api';

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (!configured || configured.trim().length === 0) {
    return DEFAULT_API_BASE_URL;
  }
  return configured.replace(/\/$/, '');
}

function buildUrl(base: string, path: string) {
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

async function requestOnce(url: string, options?: RequestInit) {
  console.log('[api] Requesting', url);
  const headers = {
    'Content-Type': 'application/json',
    ...(options?.headers || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });
  const contentType = response.headers.get('content-type') || '';
  const text = await response.text();
  const looksLikeHtml = contentType.includes('text/html') || /^\s*</.test(text);
  return { response, text, looksLikeHtml };
}

function extractErrorMessage(text: string, fallback: string) {
  if (!text) return fallback;
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
      const details = parsed && typeof parsed.details === 'string' ? parsed.details.trim() : '';
      return details ? `${parsed.error} (${details})` : parsed.error;
    }
    if (parsed && typeof parsed.message === 'string' && parsed.message.trim()) {
      return parsed.message;
    }
    if (parsed && typeof parsed.details === 'string' && parsed.details.trim()) {
      return parsed.details;
    }
  } catch {
    // Non-JSON response body, keep raw snippet below.
  }
  return text.slice(0, 200);
}

export async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const primaryBase = getApiBaseUrl();
  const primaryUrl = buildUrl(primaryBase, path);

  const fallbackBase = primaryBase.includes('/FoodDelivery/')
    ? primaryBase.replace('/FoodDelivery/', '/Foondo/')
    : primaryBase.includes('/Foondo/')
    ? primaryBase.replace('/Foondo/', '/FoodDelivery/')
    : '';

  const first = await requestOnce(primaryUrl, options);
  if (first.response.ok && !first.looksLikeHtml) {
    return JSON.parse(first.text) as T;
  }

  // If backend returned JSON/text error (e.g. 401 Invalid credentials), surface it directly.
  if (!first.looksLikeHtml && first.response.status !== 404) {
    const message = extractErrorMessage(first.text, first.response.statusText || 'Request failed');
    throw new Error(message);
  }

  if (fallbackBase) {
    const fallbackUrl = buildUrl(fallbackBase, path);
    console.log('[api] Trying fallback', fallbackUrl);
    const second = await requestOnce(fallbackUrl, options);
    if (second.response.ok && !second.looksLikeHtml) {
      return JSON.parse(second.text) as T;
    }

    const fallbackMsg = extractErrorMessage(second.text, second.response.statusText || 'Fallback request failed');
    throw new Error(`Primary URL failed (${first.response.status}). Fallback failed: ${fallbackMsg}`);
  }

  const message = extractErrorMessage(first.text, first.response.statusText || 'Request failed');
  throw new Error(message);
}
