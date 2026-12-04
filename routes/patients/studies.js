const express = require('express');
const { dbGet, dbRun } = require('../../database');
const { requireAuth } = require('../../middleware/auth');
const { requirePatient, isLockedForUser, isAdmin } = require('./shared');

const router = express.Router();

router.post('/:mr/studies', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  if (isLockedForUser(req.params.mr, req.session.userId)) {
    return res.status(403).json({ error: 'Patient is locked. Cannot make changes after generating report.' });
  }

  const { name, study_date, result, status, notes, image_data } = req.body;
  if (!name) return res.status(400).json({ error: 'Study name is required.' });

  const adminUser = isAdmin(req.session.userId);
  const isShared = adminUser ? 1 : 0;
  const finalResult = adminUser ? (result || '') : '';
  const unlocked = finalResult ? 1 : 0;

  const orderedBy = req.session.displayName || req.session.username;
  const studyResult = dbRun(
    'INSERT INTO studies (patient_mr, user_id, name, study_date, result, status, ordered_by, notes, image_data, is_shared, result_unlocked) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [req.params.mr, req.session.userId, name, study_date || null, finalResult, status || 'Pending', orderedBy, notes || '', image_data || '', isShared, unlocked]
  );

  const study = dbGet('SELECT * FROM studies WHERE id = ?', [studyResult.lastInsertRowid]);
  res.status(201).json(study);
});

router.delete('/:mr/studies/:id', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const result = dbRun('DELETE FROM studies WHERE id = ? AND patient_mr = ?', [req.params.id, req.params.mr]);
  if (result.changes === 0) return res.status(404).json({ error: 'Study not found' });
  res.json({ success: true });
});

router.put('/:mr/studies/:id/status', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });

  dbRun('UPDATE studies SET status = ? WHERE id = ? AND patient_mr = ?', [status, req.params.id, req.params.mr]);
  const updated = dbGet('SELECT * FROM studies WHERE id = ?', [req.params.id]);
  res.json(updated);
});

module.exports = router;
