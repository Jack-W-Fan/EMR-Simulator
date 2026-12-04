const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { startApp, stopApp, register, login, req } = require('./setup');

let ctx;
before(async () => {
  ctx = await startApp();
});
after(async () => {
  await stopApp();
});

test('register creates a user and a session', async () => {
  const r = await register(ctx.base, `student-${Date.now()}@example.com`, 'pass1234', 'Test Student');
  assert.equal(r.status, 200);
  assert.ok(r.cookie, 'expected a session cookie');
  assert.ok(r.body.success);
});

test('login with valid admin credentials succeeds', async () => {
  const r = await login(ctx.base, 'Admin@gmail.com', 'SecureP@ssw0rd!');
  assert.equal(r.status, 200);
  assert.ok(r.cookie);
  assert.equal(r.body.user.email, 'Admin@gmail.com');
});

test('login with wrong password is rejected', async () => {
  const r = await login(ctx.base, 'Admin@gmail.com', 'wrong-password');
  assert.equal(r.status, 401);
});

test('GET /api/auth/me returns the session user', async () => {
  const r = await login(ctx.base, 'Admin@gmail.com', 'SecureP@ssw0rd!');
  const me = await req(ctx.base, r.cookie, 'GET', '/api/auth/me');
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, 'Admin@gmail.com');
  assert.equal(me.body.user.role, 'admin');
});

test('GET /api/auth/user no longer exposes last_name/first_name', async () => {
  const r = await login(ctx.base, 'Admin@gmail.com', 'SecureP@ssw0rd!');
  const user = await req(ctx.base, r.cookie, 'GET', '/api/auth/user');
  assert.equal(user.status, 200);
  assert.equal(user.body.email, 'Admin@gmail.com');
  assert.ok('displayName' in user.body);
  assert.ok(!('lastName' in user.body), 'lastName should be removed');
  assert.ok(!('firstName' in user.body), 'firstName should be removed');
});

test('GET /api/auth/me without a session is 401', async () => {
  const me = await req(ctx.base, null, 'GET', '/api/auth/me');
  assert.equal(me.status, 401);
});
