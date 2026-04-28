export type Coordinates = {
  latitude: number;
  longitude: number;
};

function normalizeQuery(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export async function geocodeAddress(address: string): Promise<Coordinates | null> {
  const query = normalizeQuery(address);
  if (!query) {
    return null;
  }

  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`;

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'FoondoRider/1.0 (student-project)',
    },
  });

  if (!response.ok) {
    return null;
  }

  const data = await response.json().catch(() => []);
  const first = Array.isArray(data) ? data[0] : null;
  if (!first?.lat || !first?.lon) {
    return null;
  }

  const latitude = Number(first.lat);
  const longitude = Number(first.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  return { latitude, longitude };
}
