const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { startApp, stopApp, login, req } = require('./setup');

let ctx;
let adminCookie;
let mr;

before(async () => {
  ctx = await startApp();
  const admin = await login(ctx.base, 'Admin@gmail.com', 'SecureP@ssw0rd!');
  adminCookie = admin.cookie;
  const created = await req(ctx.base, adminCookie, 'POST', '/api/patients', {
    name: 'Resource, Test',
    dob: '05/05/1995',
    sex: 'M',
    cc: 'Resource test complaint',
  });
  mr = created.body.mr;
});
after(async () => {
  await stopApp();
});

// Each entry: create payload, the GET /:mr array that should contain it, and
// the delete URL template.
const resources = [
  {
    key: 'medications',
    create: { name: 'Aspirin', dose: '81mg' },
    listKey: 'medications',
    match: (item) => item.name === 'Aspirin',
    delete: (id) => `/api/patients/${mr}/medications/${id}`,
  },
  {
    key: 'orders',
    create: { type: 'labs', name: 'CBC' },
    listKey: 'orders',
    match: (item) => item.name === 'CBC',
    delete: (id) => `/api/patients/${mr}/orders/${id}`,
  },
  {
    key: 'problems',
    create: { name: 'Hypertension', category: 'Cardiovascular' },
    listKey: 'problems',
    match: (item) => item.name === 'Hypertension',
    delete: (id) => `/api/patients/${mr}/problems/${id}`,
  },
  {
    key: 'consultations',
    create: { specialty: 'Cardiology' },
    listKey: 'consultations',
    match: (item) => item.specialty === 'Cardiology',
    delete: (id) => `/api/patients/${mr}/consultations/${id}`,
  },
  {
    key: 'studies',
    create: { name: 'EKG' },
    listKey: 'studies',
    match: (item) => item.name === 'EKG',
    delete: (id) => `/api/patients/${mr}/studies/${id}`,
  },
  {
    key: 'physician-notes',
    create: { chief_complaint: 'resource test cc' },
    listKey: 'physicianNotes',
    match: (item) => item.chief_complaint === 'resource test cc',
    delete: (id) => `/api/patients/${mr}/physician-notes/${id}`,
  },
  {
    key: 'nursing-notes',
    create: { nurse_name: 'Nurse Resource', note: 'resource note' },
    listKey: 'nursingNotes',
    match: (item) => item.nurse_name === 'Nurse Resource',
    delete: (id) => `/api/patients/${mr}/nursing-notes/${id}`,
  },
  {
    key: 'imaging',
    create: { label: 'Resource X-ray' },
    listKey: 'imaging',
    match: (item) => item.label === 'Resource X-ray',
    delete: (id) => `/api/patients/${mr}/imaging/${id}`,
  },
  {
    key: 'allergies',
    create: { allergen: 'Penicillin', type: 'drug' },
    listKey: 'allergies',
    match: (item) => item.allergen === 'Penicillin',
    delete: (id) => `/api/patients/${mr}/allergies/${id}`,
  },
];

for (const r of resources) {
  test(`CRUD round-trip: ${r.key}`, async () => {
    const create = await req(ctx.base, adminCookie, 'POST', `/api/patients/${mr}/${r.key}`, r.create);
    assert.equal(create.status, 201, `${r.key} create should return 201`);
    assert.ok(create.body.id, `${r.key} create should return an id`);
    const id = create.body.id;

    // It appears in the patient's chart.
    const chart = await req(ctx.base, adminCookie, 'GET', `/api/patients/${mr}`);
    assert.equal(chart.status, 200);
    assert.ok(chart.body[r.listKey].some(r.match), `${r.key} should appear in the chart`);

    // It can be deleted and then disappears.
    const del = await req(ctx.base, adminCookie, 'DELETE', r.delete(id));
    assert.equal(del.status, 200);

    const chartAfter = await req(ctx.base, adminCookie, 'GET', `/api/patients/${mr}`);
    assert.ok(!chartAfter.body[r.listKey].some((item) => item.id === id), `${r.key} should be gone after delete`);
  });
}
