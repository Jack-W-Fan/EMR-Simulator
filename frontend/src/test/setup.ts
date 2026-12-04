import '@testing-library/jest-dom/vitest';

// jsdom 25 / Node 26 do not expose a working `localStorage` by default
// (Node 26 gates it behind --localstorage-file). Provide a small in-memory
// implementation so hooks that persist drafts can be exercised.
const store = new Map<string, string>();
const localStorageMock = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => {
    store.set(k, String(v));
  },
  removeItem: (k: string) => {
    store.delete(k);
  },
  clear: () => {
    store.clear();
  },
  key: (i: number) => Array.from(store.keys())[i] ?? null,
  get length() {
    return store.size;
  },
};

Object.defineProperty(globalThis, 'localStorage', {
  value: localStorageMock,
  writable: true,
  configurable: true,
});
