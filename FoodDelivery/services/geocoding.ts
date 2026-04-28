export type ReverseGeocodeAddress = {
  houseNumber?: string;
  buildingName?: string;
  street?: string;
  barangay?: string;
  city?: string;
  province?: string;
  postalCode?: string;
  country?: string;
  fullAddress: string;
};

function pickFirst(...values: Array<string | undefined>): string | undefined {
  return values.find((value) => value && value.trim())?.trim();
}

export async function reverseGeocodeWithNominatim(lat: number, lng: number): Promise<ReverseGeocodeAddress> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'FoondoApp/1.0 (student-project)',
    },
  });

  if (!response.ok) {
    throw new Error('Failed to reverse geocode location');
  }

  const data = await response.json();
  const addr = data?.address ?? {};

  return {
    houseNumber: pickFirst(addr.house_number),
    buildingName: pickFirst(addr.building, addr.amenity, addr.shop, addr.tourism),
    street: pickFirst(addr.road, addr.pedestrian, addr.street),
    barangay: pickFirst(addr.suburb, addr.neighbourhood, addr.quarter, addr.village),
    city: pickFirst(addr.city, addr.town, addr.municipality),
    province: pickFirst(addr.state, addr.region),
    postalCode: pickFirst(addr.postcode),
    country: pickFirst(addr.country) ?? 'Philippines',
    fullAddress: pickFirst(data?.display_name) ?? '',
  };
}
