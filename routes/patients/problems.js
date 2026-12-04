const express = require('express');
const { dbGet, dbRun } = require('../../database');
const { requireAuth } = require('../../middleware/auth');
const { requirePatient, isLockedForUser } = require('./shared');

const router = express.Router();

router.post('/:mr/problems', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  if (isLockedForUser(req.params.mr, req.session.userId)) {
    return res.status(403).json({ error: 'Patient is locked. Cannot make changes after generating report.' });
  }

  const { name, category, status } = req.body;
  if (!name) return res.status(400).json({ error: 'Problem name is required.' });

  const existing = dbGet('SELECT id FROM problems WHERE patient_mr = ? AND name = ? AND user_id = ?', [req.params.mr, name, req.session.userId]);
  if (existing) return res.status(409).json({ error: 'Problem already on list.' });

  const result = dbRun(
    'INSERT INTO problems (patient_mr, user_id, name, category, status) VALUES (?, ?, ?, ?, ?)',
    [req.params.mr, req.session.userId, name, category || 'Other', status || 'active']
  );

  const problem = dbGet('SELECT * FROM problems WHERE id = ?', [result.lastInsertRowid]);
  res.status(201).json(problem);
});

router.delete('/:mr/problems/:id', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const result = dbRun('DELETE FROM problems WHERE id = ? AND patient_mr = ?', [req.params.id, req.params.mr]);
  if (result.changes === 0) return res.status(404).json({ error: 'Problem not found' });
  res.json({ success: true });
});

router.delete('/:mr/problems', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  dbRun('DELETE FROM problems WHERE patient_mr = ?', [req.params.mr]);
  res.json({ success: true });
});

router.put('/:mr/problems/:id/status', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const { status, annotation } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });

  dbRun('UPDATE problems SET status = ?, annotation = ? WHERE id = ? AND patient_mr = ?', [status, annotation || '', req.params.id, req.params.mr]);
  const updated = dbGet('SELECT * FROM problems WHERE id = ?', [req.params.id]);
  res.json(updated);
});

module.exports = router;
