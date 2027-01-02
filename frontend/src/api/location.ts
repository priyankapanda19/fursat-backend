import * as Location from 'expo-location';
import { saveLocation } from './discovery';

// Asks for permission, reads the device position once, and stores it on the server.
// Coordinates are never shown to other users.
export async function shareLocation(): Promise<'ok' | 'denied'> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return 'denied';
  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  await saveLocation(position.coords.latitude, position.coords.longitude);
  return 'ok';
}
