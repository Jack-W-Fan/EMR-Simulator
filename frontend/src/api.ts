// Thin fetch wrapper for the Express API.
//
// Fixes the old `api()` assumption that every response is JSON (audit #20):
// the body is read as text and parsed in a try/catch, so HTML error pages
// (e.g. 404/502 from a proxy) no longer crash the caller.

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
}

function extractMessage(data: unknown, status: number): string {
  if (
    data &&
    typeof data === 'object' &&
    'error' in data &&
    typeof (data as { error: unknown }).error === 'string'
  ) {
    return (data as { error: string }).error;
  }
  return `Request failed (${status})`;
}

export async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, headers = {} } = options;
  const init: RequestInit = { method, credentials: 'same-origin', headers: { ...headers } };

  if (body instanceof FormData) {
    // Let the browser set the multipart boundary; do not set Content-Type.
    init.body = body;
  } else if (body !== undefined) {
    (init.headers as Record<string, string>)['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  const res = await fetch(path, init);
  const text = await res.text();

  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null; // HTML or otherwise non-JSON body
  }

  if (!res.ok) {
    throw new ApiError(res.status, extractMessage(data, res.status), data);
  }
  return data as T;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

// Streams the AI interview (SSE). Calls onDelta for each text chunk and
// resolves with the full reply. Throws ApiError on a non-2xx response or an
// `error` event from the server.
export async function interviewStream(
  mr: string,
  message: string,
  chatHistory: ChatMessage[],
  onDelta: (text: string) => void,
): Promise<string> {
  const res = await fetch(`/api/patients/${encodeURIComponent(mr)}/interview`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, chatHistory }),
  });

  if (!res.ok || !res.body) {
    let msg = `Interview failed (${res.status})`;
    try {
      const j = (await res.json()) as { error?: string };
      if (j && j.error) msg = j.error;
    } catch {
      /* ignore */
    }
    throw new ApiError(res.status, msg);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let idx: number;
    while ((idx = buffer.indexOf('\n\n')) !== -1) {
      const frame = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const line = frame.trim();
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload) continue;
      const evt = JSON.parse(payload) as { delta?: string; error?: string; done?: boolean };
      if (evt.error) throw new ApiError(res.status, evt.error);
      if (evt.delta) {
        onDelta(evt.delta);
        full += evt.delta;
      }
    }
  }

  return full;
}
