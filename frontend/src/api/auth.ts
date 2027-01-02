import { apiGet, apiPost } from './client';
import { tokens, Session } from './tokens';

export type SignupInput = {
  name: string;
  email: string;
  password: string;
  dateOfBirth: string; // YYYY-MM-DD
  gender: 'woman' | 'man' | 'other';
  phone?: string;
  countryCode?: string; // two-letter code, for example IN
  latitude?: number;
  longitude?: number;
};

export async function signup(input: SignupInput): Promise<{ message: string }> {
  return apiPost('/auth/signup', { ...input, acceptedTerms: true });
}

export async function login(email: string, password: string): Promise<void> {
  const session = await apiPost<Session>('/auth/login', { email, password });
  await tokens.save({ accessToken: session.accessToken, refreshToken: session.refreshToken });
}

export async function resendVerification(email: string): Promise<{ message: string }> {
  return apiPost('/auth/resend-verification', { email });
}

export async function getAccount(): Promise<AccountInfo | null> {
  const session = await tokens.load();
  if (!session) return null;
  return apiGet<AccountInfo>('/me', session.accessToken);
}

export type AccountInfo = {
  id: string;
  email: string;
  status: string;
  profile: {
    name: string;
    birthDate: string;
    gender: string | null;
    photoUrl: string | null;
    mood: string | null;
    moodExpiresAt: string | null;
    bio: string | null;
    interests: string[] | null;
    relationshipGoal: string | null;
    lifestyle: string | null;
  } | null;
  preferences: { interestedIn: string | null; minAge: number; maxAge: number; maxDistanceKm: number } | null;
};

export async function logout(): Promise<void> {
  const session = await tokens.load();
  if (session) {
    // Best effort: even if the server is unreachable, this device signs out.
    await apiPost('/auth/logout', { refreshToken: session.refreshToken }).catch(() => undefined);
  }
  await tokens.clear();
}

// True only if the stored access token still works.
export async function isSignedIn(): Promise<boolean> {
  const session = await tokens.load();
  if (!session) return false;
  try {
    await apiGet('/me', session.accessToken);
    return true;
  } catch {
    await tokens.clear();
    return false;
  }
}

// Always the same reply, so it does not reveal which emails have accounts.
export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  return apiPost('/auth/forgot-password', { email });
}

export async function resetPassword(token: string, password: string): Promise<{ message: string }> {
  return apiPost('/auth/reset-password', { token, password });
}
