// Shared test harness. Each test file runs in its own process (node --test),
// so this module's per-process singleton starts exactly one app against a
// throwaway temp database (EMR_DB_PATH), never the real emr.db.
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');

let _ctx = null;
let _starting = null;

async function startApp() {
  if (_ctx) return _ctx;
  if (_starting) return _starting;
  _starting = (async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'emr-test-'));
    process.env.EMR_DB_PATH = path.join(dir, 'emr.db');
    process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'test-key';
    process.env.SESSION_SECRET = 'test-session-secret';
    process.env.PORT = String(20000 + Math.floor(Math.random() * 10000));

    const db = require('../database');
    await db.initDb();
    const { app } = require('../server');
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const base = 'http://127.0.0.1:' + server.address().port;
    _ctx = { base, server, dir, dbPath: process.env.EMR_DB_PATH };
    return _ctx;
  })();
  try {
    return await _starting;
  } catch (e) {
    _starting = null;
    throw e;
  }
}

async function stopApp() {
  if (!_ctx) return;
  const ctx = _ctx;
  _ctx = null;
  // Force-close keep-alive sockets so server.close() can finish and the
  // test process exits cleanly.
  if (typeof ctx.server.closeAllConnections === 'function') {
    ctx.server.closeAllConnections();
  }
  await new Promise((resolve) => ctx.server.close(resolve));
  try {
    fs.rmSync(ctx.dir, { recursive: true, force: true });
  } catch (e) {
    /* best-effort cleanup */
  }
}

function cookieFrom(res) {
  const setCookie = res.headers.get('set-cookie') || '';
  return setCookie.split(';')[0];
}

async function register(base, email, password, displayName) {
  const res = await fetch(base + '/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, displayName }),
  });
  return { status: res.status, cookie: cookieFrom(res), body: await res.json().catch(() => null) };
}

async function login(base, email, password) {
  const res = await fetch(base + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return { status: res.status, cookie: cookieFrom(res), body: await res.json().catch(() => null) };
}

// JSON request helper.
async function req(base, cookie, method, urlPath, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.cookie = cookie;
  const res = await fetch(base + urlPath, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    parsed = text;
  }
  return { status: res.status, body: parsed, text, headers: res.headers };
}

module.exports = { startApp, stopApp, register, login, req };
