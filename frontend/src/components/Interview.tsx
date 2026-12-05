import { useEffect, useRef, useState } from 'react';
import { api, interviewStream, type ChatMessage } from '../api';
import { Modal, EmptyState } from './ui';

// AI interview: streams the patient's responses (SSE) and keeps a running
// chat history, persisted to /interview-history. History is reloaded from the
// server each time the modal opens.
export function Interview({ mr, open, onClose }: { mr: string; open: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setMessages([]);
    let cancelled = false;
    (async () => {
      try {
        const data = await api<{ chatHistory?: ChatMessage[] }>(`/api/patients/${mr}/interview-history`);
        if (!cancelled && data.chatHistory?.length) setMessages(data.chatHistory);
      } catch {
        /* start a fresh interview */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, mr]);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight });
  }, [messages, busy]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setInput('');
    const history: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(history);
    let finalHistory = history;
    try {
      const reply = await interviewStream(mr, trimmed, history, (delta) => {
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last && last.role === 'model') {
            next[next.length - 1] = { role: 'model', content: last.content + delta };
          } else {
            next.push({ role: 'model', content: delta });
          }
          return next;
        });
      });
      finalHistory = [...history, { role: 'model', content: reply }];
      setMessages(finalHistory);
    } catch (e) {
      setMessages((prev) => [...prev, { role: 'model', content: `Error: ${e instanceof Error ? e.message : String(e)}` }]);
    } finally {
      setBusy(false);
      try {
        await api(`/api/patients/${mr}/interview-history`, { method: 'POST', body: { chatHistory: finalHistory } });
      } catch {
        /* best-effort persist */
      }
    }
  };

  if (!open) return null;

  return (
    <Modal open title="AI Interview" onClose={onClose} wide>
      <div
        ref={chatRef}
        style={{
          maxHeight: 400,
          overflowY: 'auto',
          border: '1px solid var(--border)',
          borderRadius: 8,
          padding: 12,
          background: 'var(--bg)',
          marginBottom: 12,
        }}
      >
        {messages.length === 0 ? (
          <EmptyState icon="ti-brain" text="Ask the patient a question to begin." />
        ) : (
          messages.map((m, i) => (
            <div
              key={i}
              style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: 8 }}
            >
              <div
                style={{
                  maxWidth: '80%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: m.role === 'user' ? 'var(--blue-mid)' : '#eef2f7',
                  color: m.role === 'user' ? '#fff' : 'var(--text-main)',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {m.content}
              </div>
            </div>
          ))
        )}
        {busy && <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>Thinking…</div>}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void send(input)}
          placeholder="Ask the patient…"
          disabled={busy}
          style={{ flex: 1, padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
        />
        <button className="btn btn-blue" onClick={() => void send(input)} disabled={busy || !input.trim()}>
          {busy ? '…' : 'Send'}
        </button>
      </div>
    </Modal>
  );
}
