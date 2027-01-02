import { apiDelete, apiPatch, apiPost, apiPut } from './client';
import { authed } from './session';

export type ProfileUpdate = {
  name?: string;
  bio?: string;
  interests?: string[];
  relationshipGoal?: string;
  lifestyle?: string;
};

export type PreferencesUpdate = {
  interestedIn?: string;
  minAge: number;
  maxAge: number;
  maxDistanceKm: number;
};

export const updateProfile = (patch: ProfileUpdate) =>
  authed((t) => apiPatch<void>('/me/profile', patch, t));

export const updatePreferences = (prefs: PreferencesUpdate) =>
  authed((t) => apiPut<void>('/me/preferences', prefs, t));

export const deactivateAccount = () => authed((t) => apiPost<void>('/me/deactivate', undefined, t));

export const deleteAccount = () => authed((t) => apiDelete('/me', t));
