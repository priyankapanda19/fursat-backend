// Public base URL of the API. Safe to ship: it is an address, never a secret.
// Set EXPO_PUBLIC_API_URL in .env (for example http://localhost:3000 in development).
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';
