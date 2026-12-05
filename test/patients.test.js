const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { startApp, stopApp, register, login, req } = require('./setup');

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

test('admin can list seeded patients', async () => {
  const r = await req(ctx.base, adminCookie, 'GET', '/api/patients');
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.body));
  assert.ok(r.body.length > 0);
  assert.ok(r.body[0].mr);
});

test('admin can create a patient', async () => {
  const r = await req(ctx.base, adminCookie, 'POST', '/api/patients', {
    name: 'Test, Person',
    dob: '01/01/1990',
    sex: 'M',
    cc: 'Test complaint',
  });
  assert.equal(r.status, 201);
  assert.ok(r.body.mr);
  assert.equal(r.body.is_shared, 1);
});

test('server-side access gate: locked patient returns 401 to a student', async () => {
  // Create a patient and set a password on it.
  const created = await req(ctx.base, adminCookie, 'POST', '/api/patients', {
    name: 'Locked, Patient',
    dob: '02/02/1992',
    sex: 'F',
    cc: 'Locked complaint',
  });
  const mr = created.body.mr;
  const setPass = await req(ctx.base, adminCookie, 'POST', `/api/patients/${mr}/password`, { password: 'secret123' });
  assert.equal(setPass.status, 200);

  // A student without access gets 401 on the full chart.
  const student = await register(ctx.base, `student-gate-${Date.now()}@example.com`, 'pass1234', 'Gate Student');
  const locked = await req(ctx.base, student.cookie, 'GET', `/api/patients/${mr}`);
  assert.equal(locked.status, 401, 'locked patient should 401 for a student without access');

  // After verifying the password, the same student gets the full chart.
  const verify = await req(ctx.base, student.cookie, 'POST', `/api/patients/${mr}/verify-password`, { password: 'secret123' });
  assert.equal(verify.status, 200);
  assert.equal(verify.body.unlocked, true);

  const unlocked = await req(ctx.base, student.cookie, 'GET', `/api/patients/${mr}`);
  assert.equal(unlocked.status, 200);
  assert.equal(unlocked.body.mr, mr);
});

test('admin can always read a password-protected patient', async () => {
  const created = await req(ctx.base, adminCookie, 'POST', '/api/patients', {
    name: 'AdminRead, Patient',
    dob: '03/03/1993',
    sex: 'M',
    cc: 'Admin read complaint',
  });
  const mr = created.body.mr;
  await req(ctx.base, adminCookie, 'POST', `/api/patients/${mr}/password`, { password: 'secret456' });

  const r = await req(ctx.base, adminCookie, 'GET', `/api/patients/${mr}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.mr, mr);
});

test('GET /api/patients/access-status-all returns JSON, not the /:mr 404', async () => {
  // Route-order regression: /:mr is defined before the sub-router mounts in
  // index.js, so a literal path like /access-status-all must still be matched
  // by the access sub-router (mounted first) instead of falling into /:mr.
  const r = await req(ctx.base, adminCookie, 'GET', '/api/patients/access-status-all');
  assert.equal(r.status, 200);
  assert.ok(r.body && typeof r.body === 'object' && !Array.isArray(r.body));
});

test('PUT /:mr/status updates status for an accessible patient', async () => {
  const created = await req(ctx.base, adminCookie, 'POST', '/api/patients', {
    name: 'Status, Patient',
    dob: '04/04/1994',
    sex: 'F',
    cc: 'Status complaint',
  });
  const mr = created.body.mr;
  const r = await req(ctx.base, adminCookie, 'PUT', `/api/patients/${mr}/status`, { status: 'ready' });
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'ready');
});
