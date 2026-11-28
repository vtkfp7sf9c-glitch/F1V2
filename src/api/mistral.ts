// ============================================================================
// Chat Mistral côté client.
//
// Le navigateur n'appelle JAMAIS api.mistral.ai directement : il poste la
// conversation sur l'endpoint local /api/chat (plugin Vite, voir
// server/mistral-chat.ts). La clé MISTRAL_API_KEY reste ainsi côté serveur.
// ============================================================================

import { ApiError } from './client';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function sendChat(messages: ChatMessage[]): Promise<string> {
  let res: Response;
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    });
  } catch {
    throw new ApiError('Connexion au serveur local impossible.');
  }
  const body = (await res.json().catch(() => null)) as { reply?: string; error?: string } | null;
  if (!res.ok) {
    throw new ApiError(body?.error ?? `Le serveur a répondu HTTP ${res.status}`, res.status);
  }
  if (!body?.reply) throw new ApiError('Réponse vide du serveur.');
  return body.reply;
}
