import { apiGet, apiPost } from './client';
import { authed } from './session';

export type ChatMessage = {
  id: string;
  fromMe: boolean;
  body: string;
  createdAt: string;
};

export const listMessages = (matchId: string) =>
  authed((t) => apiGet<ChatMessage[]>(`/matches/${matchId}/messages`, t));

export const sendMessage = (matchId: string, body: string) =>
  authed((t) => apiPost<ChatMessage>(`/matches/${matchId}/messages`, { body }, t));
