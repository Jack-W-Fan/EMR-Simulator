const express = require('express');
const { dbGet, dbRun } = require('../../database');
const { requireAuth } = require('../../middleware/auth');
const { requirePatient, isLockedForUser } = require('./shared');

const router = express.Router();

router.post('/:mr/consultations', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  if (isLockedForUser(req.params.mr, req.session.userId)) {
    return res.status(403).json({ error: 'Patient is locked. Cannot make changes after generating report.' });
  }

  const { specialty, requested_date, status, consultant, summary } = req.body;
  if (!specialty) return res.status(400).json({ error: 'Specialty is required.' });

  const requestedBy = req.session.displayName || req.session.username;
  const result = dbRun(
    'INSERT INTO consultations (patient_mr, user_id, specialty, requested_date, status, consultant, summary, requested_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [req.params.mr, req.session.userId, specialty, requested_date || null, status || 'Pending', consultant || '', summary || '', requestedBy]
  );

  const consultation = dbGet('SELECT * FROM consultations WHERE id = ?', [result.lastInsertRowid]);
  res.status(201).json(consultation);
});

router.delete('/:mr/consultations/:id', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const result = dbRun('DELETE FROM consultations WHERE id = ? AND patient_mr = ?', [req.params.id, req.params.mr]);
  if (result.changes === 0) return res.status(404).json({ error: 'Consultation not found' });
  res.json({ success: true });
});

router.put('/:mr/consultations/:id/status', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });

  dbRun('UPDATE consultations SET status = ? WHERE id = ? AND patient_mr = ?', [status, req.params.id, req.params.mr]);
  const updated = dbGet('SELECT * FROM consultations WHERE id = ?', [req.params.id]);
  res.json(updated);
});

module.exports = router;
