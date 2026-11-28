// Onglet « Chat IA » : interface de chat minimale avec le modèle
// mistral-small-latest, via l'endpoint serveur local /api/chat
// (la clé MISTRAL_API_KEY ne quitte jamais le serveur).

import { useEffect, useRef, useState } from 'react';
import { sendChat, type ChatMessage } from '../api/mistral';
import { SendIcon } from './icons';

const MODEL_LABEL = 'mistral-small-latest';

const SYSTEM_MESSAGE: ChatMessage = {
  role: 'system',
  content: 'Tu es un assistant passionné de Formule 1. Réponds en français, de façon concise et utile.',
};

export function ChatView() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    const history = [...messages, { role: 'user' as const, content: text }];
    setMessages(history);
    setInput('');
    setError(null);
    setLoading(true);
    try {
      const reply = await sendChat([SYSTEM_MESSAGE, ...history]);
      setMessages([...history, { role: 'assistant', content: reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-label="Chat IA">
      <div className="chat-head">
        <h1 className="view-title">Chat IA</h1>
        <span className="chat-model" title="Modèle appelé côté serveur via /api/chat">
          {MODEL_LABEL}
        </span>
      </div>

      <div className="chat-scroll" ref={scrollRef}>
        {messages.length === 0 && !loading ? (
          <p className="chat-empty">
            Posez une question sur la F1… la réponse est générée par {MODEL_LABEL} via le serveur local.
          </p>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={`chat-msg ${m.role}`}>
              <div className="chat-meta">{m.role === 'user' ? 'Vous' : MODEL_LABEL}</div>
              {m.content}
            </div>
          ))
        )}
        {loading && (
          <div className="chat-msg assistant">
            <div className="chat-meta">{MODEL_LABEL}</div>
            <span className="chat-typing">Réflexion…</span>
          </div>
        )}
      </div>

      {error && <div className="chat-error" role="alert">{error}</div>}

      <form className="chat-form" onSubmit={onSend}>
        <input
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Écrivez votre message…"
          aria-label="Message à envoyer au chat"
          disabled={loading}
        />
        <button className="chat-send" type="submit" disabled={loading || !input.trim()}>
          <SendIcon size={18} />
          <span>Envoyer</span>
        </button>
      </form>
    </section>
  );
}
