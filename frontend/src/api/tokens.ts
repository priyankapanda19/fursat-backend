import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Native: encrypted device storage. Web: localStorage (the only option in a browser).
// Tokens are never written to a plain file or logged.
const ACCESS = 'fursat.accessToken';
const REFRESH = 'fursat.refreshToken';

async function write(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    window.localStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

async function read(key: string): Promise<string | null> {
  if (Platform.OS === 'web') return window.localStorage.getItem(key);
  return SecureStore.getItemAsync(key);
}

async function remove(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    window.localStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

export type Session = { accessToken: string; refreshToken: string };

export const tokens = {
  async save(session: Session): Promise<void> {
    await write(ACCESS, session.accessToken);
    await write(REFRESH, session.refreshToken);
  },
  async load(): Promise<Session | null> {
    const accessToken = await read(ACCESS);
    const refreshToken = await read(REFRESH);
    return accessToken && refreshToken ? { accessToken, refreshToken } : null;
  },
  async clear(): Promise<void> {
    await remove(ACCESS);
    await remove(REFRESH);
  },
};
