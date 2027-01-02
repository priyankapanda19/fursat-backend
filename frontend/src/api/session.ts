import { ApiError, apiPost } from './client';
import { tokens } from './tokens';

// Runs a request with the saved access token. If the token has expired, gets a new one with the
// refresh token once and retries. If that fails, the user is signed out on this device.
export async function authed<T>(request: (accessToken: string) => Promise<T>): Promise<T> {
  const session = await tokens.load();
  if (!session) throw new ApiError(401, undefined, 'Sign in to continue.');
  try {
    return await request(session.accessToken);
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 401) throw err;
    const fresh = await apiPost<{ accessToken: string; refreshToken: string }>('/auth/refresh', {
      refreshToken: session.refreshToken,
    }).catch(() => null);
    if (!fresh) {
      await tokens.clear();
      throw new ApiError(401, undefined, 'Your session has ended. Sign in again.');
    }
    await tokens.save({ accessToken: fresh.accessToken, refreshToken: fresh.refreshToken });
    return request(fresh.accessToken);
  }
}
