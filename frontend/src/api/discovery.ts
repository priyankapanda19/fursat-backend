import { apiDelete, apiGet, apiPost, apiPut } from './client';
import { authed } from './session';

export type Candidate = {
  id: string;
  name: string;
  age: number;
  bio: string | null;
  interests: string[];
  mood: string | null;
  distance: string; // already rounded on the server, never coordinates
  photoUrl: string | null;
};

export type SwipeResult = { matched: false } | { matched: true; matchId: string };

export type MatchItem = {
  id: string;
  matchedAt: string;
  user: { id: string; name: string; age: number };
};

export const getDiscovery = () => authed((t) => apiGet<{ profiles: Candidate[] }>('/discovery', t));

export const swipe = (targetId: string, action: 'like' | 'pass') =>
  authed((t) => apiPost<SwipeResult>('/swipes', { targetId, action }, t));

export const undoSwipe = () => authed((t) => apiPost<{ undone: true }>('/swipes/undo', undefined, t));

export const getMatches = () => authed((t) => apiGet<MatchItem[]>('/matches', t));

export const unmatch = (matchId: string) => authed((t) => apiDelete(`/matches/${matchId}`, t));

export const saveLocation = (latitude: number, longitude: number) =>
  authed((t) => apiPut<void>('/me/location', { latitude, longitude }, t));
