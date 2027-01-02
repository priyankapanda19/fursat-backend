import * as Location from 'expo-location';
import { saveLocation } from './discovery';

// Reads the device GPS position if the user allows it. Returns null when it is denied or unavailable.
export async function readDeviceLocation(): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      return { latitude: position.coords.latitude, longitude: position.coords.longitude };
    }
  } catch {
    return null;
  }
  return null;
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
