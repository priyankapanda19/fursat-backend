import * as Location from 'expo-location';
import { saveLocation } from './discovery';

// Free fallback when GPS is blocked or unavailable (for example, a phone browser on plain http).
// ipapi.co is a free IP-based lookup with no API key. It gives an approximate, city-level position.
async function approximateLocationFromIp(): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://ipapi.co/json/', { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { latitude?: number; longitude?: number };
    if (typeof data.latitude !== 'number' || typeof data.longitude !== 'number') return null;
    return { latitude: data.latitude, longitude: data.longitude };
  } catch {
    return null;
  }
}

// Reads the device position if the user allows it. If GPS is denied or unavailable, uses the free IP lookup.
// Returns null only when neither works.
export async function readDeviceLocation(): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      return { latitude: position.coords.latitude, longitude: position.coords.longitude };
    }
  } catch {
    // fall through to the IP lookup
  }
  return approximateLocationFromIp();
}

// Asks for permission, reads the device position once, and stores it on the server.
// Coordinates are never shown to other users.
export async function shareLocation(): Promise<'ok' | 'denied'> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return 'denied';
  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  await saveLocation(position.coords.latitude, position.coords.longitude);
  return 'ok';
}
