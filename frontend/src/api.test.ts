import { describe, it, expect, vi, afterEach } from 'vitest';
import { api, ApiError } from './api';

function mockFetch(body: string, ok: boolean, status: number) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok,
      status,
      text: async () => body,
    }),
  );
}

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('parses a JSON success body', async () => {
    mockFetch(JSON.stringify({ hello: 'world' }), true, 200);
    const data = await api<{ hello: string }>('/x');
    expect(data).toEqual({ hello: 'world' });
  });

  it('throws an ApiError carrying the server message for a JSON error body', async () => {
    mockFetch(JSON.stringify({ error: 'locked' }), false, 401);
    const err = await api('/x').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(401);
    expect((err as ApiError).message).toBe('locked');
  });

  it('does not crash on an HTML error body (audit #20)', async () => {
    mockFetch('<html><body>Error response</body></html>', false, 502);
    const err = await api('/x').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(502);
    expect((err as ApiError).body).toBeNull();
  });
});
