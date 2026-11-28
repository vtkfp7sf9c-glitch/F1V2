// ============================================================================
// Plugin Vite côté serveur : endpoint local `POST /api/chat` qui appelle
// l'API Mistral avec le SDK TypeScript officiel (@mistralai/mistralai).
//
// La clé MISTRAL_API_KEY n'existe que dans ce processus Node (lue depuis
// l'environnement / .env) : elle n'est jamais envoyée au navigateur ni
// embarquée dans le bundle client (aucun préfixe VITE_, jamais importée
// depuis src/). Le navigateur n'envoie que la conversation en JSON.
// ============================================================================

import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect, Plugin } from 'vite';
import { Mistral } from '@mistralai/mistralai';

export const CHAT_MODEL = 'mistral-small-latest';

const MAX_BODY_BYTES = 64 * 1024;
const MAX_MESSAGES = 50;
const MAX_CONTENT_CHARS = 4_000;

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    let data = '';
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Corps de requête trop volumineux.'));
        req.destroy();
        return;
      }
      data += chunk.toString('utf8');
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function parseMessages(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) throw new Error('`messages` doit être un tableau.');
  if (raw.length === 0) throw new Error('`messages` ne doit pas être vide.');
  if (raw.length > MAX_MESSAGES) throw new Error(`Trop de messages (max ${MAX_MESSAGES}).`);
  return raw.map((entry, i) => {
    if (!entry || typeof entry !== 'object') throw new Error(`Message ${i} invalide.`);
    const { role, content } = entry as Record<string, unknown>;
    if (role !== 'system' && role !== 'user' && role !== 'assistant') {
      throw new Error(`Message ${i} : rôle "${String(role)}" non supporté.`);
    }
    if (typeof content !== 'string' || content.trim() === '') {
      throw new Error(`Message ${i} : contenu texte requis.`);
    }
    if (content.length > MAX_CONTENT_CHARS) {
      throw new Error(`Message ${i} trop long (max ${MAX_CONTENT_CHARS} caractères).`);
    }
    return { role, content };
  });
}

// Le contenu d'un message assistant peut être une chaîne ou des chunks typés.
function extractText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((chunk) =>
        chunk && typeof chunk === 'object' && typeof (chunk as { text?: unknown }).text === 'string'
          ? (chunk as { text: string }).text
          : '',
      )
      .join('');
  }
  return '';
}

let client: Mistral | null = null;

function getClient(): Mistral {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) throw new Error('MISTRAL_API_KEY non défini côté serveur.');
  return (client ??= new Mistral({ apiKey }));
}

async function handleChat(req: IncomingMessage, res: ServerResponse): Promise<void> {
  let body: unknown;
  try {
    body = JSON.parse(await readBody(req));
  } catch {
    sendJson(res, 400, { error: 'Corps de requête JSON invalide.' });
    return;
  }

  let messages: ChatMessage[];
  try {
    messages = parseMessages((body as { messages?: unknown })?.messages);
  } catch (err) {
    sendJson(res, 400, { error: err instanceof Error ? err.message : 'Requête invalide.' });
    return;
  }

  if (!process.env.MISTRAL_API_KEY) {
    sendJson(res, 500, {
      error: 'MISTRAL_API_KEY non configuré côté serveur : renseignez-le dans .env (voir .env.example).',
    });
    return;
  }

  try {
    const sdkMessages = messages.map((m) => {
      switch (m.role) {
        case 'system':
          return { role: 'system' as const, content: m.content };
        case 'assistant':
          return { role: 'assistant' as const, content: m.content };
        default:
          return { role: 'user' as const, content: m.content };
      }
    });
    const completion = await getClient().chat.complete({ model: CHAT_MODEL, messages: sdkMessages });
    const reply = extractText(completion.choices?.[0]?.message?.content);
    sendJson(res, 200, { reply, model: completion.model ?? CHAT_MODEL });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erreur inconnue';
    sendJson(res, 502, { error: `Appel à l'API Mistral en échec : ${message}` });
  }
}

function register(middlewares: Connect.Server): void {
  middlewares.use('/api/chat', (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Méthode non autorisée (POST attendu).' });
      return;
    }
    void handleChat(req, res);
  });
}

export function mistralChatPlugin(): Plugin {
  return {
    name: 'f1tracker-mistral-chat',
    // `dev` (vite) et `preview` (vite preview) servent tous deux /api/chat.
    configureServer(server) {
      register(server.middlewares);
    },
    configurePreviewServer(server) {
      register(server.middlewares);
    },
  };
}
