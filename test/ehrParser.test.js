const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { parseEHRFile } = require('../ehrParser');

const DOCX = path.join(__dirname, '..', 'sample EHR chart - abd pain cholelithiasis.docx');

test('parses the committed sample EHR docx', async () => {
  assert.ok(fs.existsSync(DOCX), 'sample docx should exist in the repo');
  const buffer = fs.readFileSync(DOCX);
  const result = await parseEHRFile(buffer, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

  assert.ok(typeof result === 'object');
  assert.ok(/^MR-\d+$/.test(result.mr), 'mr should be generated or parsed');
  assert.equal(typeof result.name, 'string');
  assert.equal(typeof result.cc, 'string');
  assert.equal(result.status, 'waiting');
  assert.ok(Array.isArray(result.visits));
});

test('parseEHRText falls back to a generated MR when none is present', () => {
  const { parseEHRText } = require('../ehrParser');
  const result = parseEHRText('A patient chart with no structured fields at all.');
  assert.ok(/^MR-\d+$/.test(result.mr));
  assert.equal(result.status, 'waiting');
  assert.ok(Array.isArray(result.visits));
});
