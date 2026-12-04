const express = require('express');
const { dbGet, dbRun } = require('../../database');
const { requireAuth } = require('../../middleware/auth');
const { requirePatient, isLockedForUser } = require('./shared');

const router = express.Router();

router.post('/:mr/allergies', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  if (isLockedForUser(req.params.mr, req.session.userId)) {
    return res.status(403).json({ error: 'Patient is locked. Cannot make changes after generating report.' });
  }

  const { allergen, type, reaction, first_encounter } = req.body;
  if (!allergen || !type) {
    return res.status(400).json({ error: 'Allergen and type are required.' });
  }

  const result = dbRun(
    'INSERT INTO allergies (patient_mr, user_id, allergen, type, reaction, first_encounter) VALUES (?, ?, ?, ?, ?, ?)',
    [req.params.mr, req.session.userId, allergen, type, reaction || '', first_encounter || '']
  );

  const allergy = dbGet('SELECT * FROM allergies WHERE id = ?', [result.lastInsertRowid]);
  res.status(201).json(allergy);
});

router.delete('/:mr/allergies/:id', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const result = dbRun('DELETE FROM allergies WHERE id = ? AND patient_mr = ?', [req.params.id, req.params.mr]);
  if (result.changes === 0) return res.status(404).json({ error: 'Allergy not found' });
  res.json({ success: true });
});

module.exports = router;
