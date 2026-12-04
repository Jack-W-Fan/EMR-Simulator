const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { startApp, stopApp, login, req } = require('./setup');

let ctx;
let adminCookie;
let mr;

function makeMockGenAI() {
  return {
    models: {
      async generateContentStream() {
        return (async function* () {
          yield { candidates: [{ content: { parts: [{ text: 'Hello' }] } }] };
          yield { candidates: [{ content: { parts: [{ text: ' world' }] } }] };
        })();
      },
    },
  };
}

before(async () => {
  ctx = await startApp();
  const admin = await login(ctx.base, 'Admin@gmail.com', 'SecureP@ssw0rd!');
  adminCookie = admin.cookie;
  const created = await req(ctx.base, adminCookie, 'POST', '/api/patients', {
    name: 'Interview, Patient',
    dob: '06/06/1996',
    sex: 'F',
    cc: 'Interview complaint',
  });
  mr = created.body.mr;
  // The interview endpoint requires a physician note to exist.
  const note = await req(ctx.base, adminCookie, 'POST', `/api/patients/${mr}/physician-notes`, {
    chief_complaint: 'Interview complaint',
    history_present_illness: 'Test HPI',
  });
  assert.equal(note.status, 201);
  // Swap in a fake Gemini client so the test is deterministic and offline.
  require('../routes/patients/interview').__setGenAI(makeMockGenAI());
});
after(async () => {
  await stopApp();
});

test('interview streams SSE deltas and a terminal done event', async () => {
  const res = await fetch(`${ctx.base}/api/patients/${mr}/interview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', cookie: adminCookie },
    body: JSON.stringify({ message: 'How are you feeling today?' }),
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'text/event-stream');
  const text = await res.text();

  assert.ok(text.includes('data:'), 'should contain SSE data frames');
  assert.ok(text.includes('"delta":"Hello"'), 'should stream the first delta');
  assert.ok(text.includes('"delta":" world"'), 'should stream the second delta');
  assert.ok(text.includes('"done":true'), 'should end with a done event');
  // The terminal event carries the full accumulated reply.
  assert.ok(text.includes('"reply":"Hello world"'), 'done event should carry the full reply');
});

test('interview without a message is 400', async () => {
  const r = await req(ctx.base, adminCookie, 'POST', `/api/patients/${mr}/interview`, {});
  assert.equal(r.status, 400);
});

test('interview-history round-trips', async () => {
  const save = await req(ctx.base, adminCookie, 'POST', `/api/patients/${mr}/interview-history`, {
    chatHistory: [{ role: 'user', content: 'hi' }, { role: 'model', content: 'hello' }],
  });
  assert.equal(save.status, 200);

  const load = await req(ctx.base, adminCookie, 'GET', `/api/patients/${mr}/interview-history`);
  assert.equal(load.status, 200);
  assert.ok(Array.isArray(load.body.chatHistory));
  assert.equal(load.body.chatHistory.length, 2);
});
