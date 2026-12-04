const express = require('express');
const { dbGet, dbRun } = require('../../database');
const { requireAuth } = require('../../middleware/auth');
const { requirePatient, isLockedForUser } = require('./shared');

const router = express.Router();

router.post('/:mr/medications', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  if (isLockedForUser(req.params.mr, req.session.userId)) {
    return res.status(403).json({ error: 'Patient is locked. Cannot make changes after generating report.' });
  }

  const { name, dose, freq, route, start, prescriber, type } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Medication name is required.' });
  }

  const result = dbRun(
    'INSERT INTO medications (patient_mr, user_id, name, dose, freq, route, start, prescriber, type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [req.params.mr, req.session.userId, name, dose || '', freq || '', route || '', start || '', prescriber || '', type || 'existing']
  );

  const medication = dbGet('SELECT * FROM medications WHERE id = ?', [result.lastInsertRowid]);
  res.status(201).json(medication);
});

router.delete('/:mr/medications/:id', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const result = dbRun('DELETE FROM medications WHERE id = ? AND patient_mr = ?', [req.params.id, req.params.mr]);
  if (result.changes === 0) return res.status(404).json({ error: 'Medication not found' });
  res.json({ success: true });
});

module.exports = router;
