const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { startApp, stopApp, login, req } = require('./setup');

let ctx;
let adminCookie;
before(async () => {
  ctx = await startApp();
  const admin = await login(ctx.base, 'Admin@gmail.com', 'SecureP@ssw0rd!');
  adminCookie = admin.cookie;
});
after(async () => {
  await stopApp();
});

test('generate-case creates a new patient with a case id', async () => {
  const r = await req(ctx.base, adminCookie, 'POST', '/api/patients/generate-case', { specialty: 'any' });
  assert.equal(r.status, 200);
  assert.equal(r.body.success, true);
  assert.ok(r.body.caseId, 'should return a case id');
});

test('generate-case with an unknown specialty is 404', async () => {
  const r = await req(ctx.base, adminCookie, 'POST', '/api/patients/generate-case', { specialty: 'does-not-exist' });
  assert.equal(r.status, 404);
});
