import { apiGet, apiPost } from './client';
import { tokens, Session } from './tokens';

export type SignupInput = {
  name: string;
  email: string;
  password: string;
  dateOfBirth: string; // YYYY-MM-DD
  phone?: string;
};

export async function signup(input: SignupInput): Promise<{ message: string }> {
  return apiPost('/auth/signup', { ...input, acceptedTerms: true });
}

export async function login(email: string, password: string): Promise<void> {
  const session = await apiPost<Session>('/auth/login', { email, password });
  await tokens.save({ accessToken: session.accessToken, refreshToken: session.refreshToken });
}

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
