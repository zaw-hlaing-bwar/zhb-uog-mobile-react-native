export async function reverseGeocode(lat: number, lon: number, apiKey?: string): Promise<string | null> {
  // If apiKey provided, use Google Geocoding API, otherwise use OpenStreetMap Nominatim
  try {
    if (apiKey) {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(String(lat))},${encodeURIComponent(String(lon))}&key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json();
      if (data.results && data.results.length > 0) return data.results[0].formatted_address;
      return null;
    }

    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'm-hike-app/1.0 (+https://example.com)'
      }
    });
    if (!res.ok) return null;
    const data = await res.json();
    // data.display_name is a readable address
    return data.display_name || null;
  } catch {
    return null;
  }
}
