const express = require('express');
const { dbGet, dbRun } = require('../../database');
const { requireAuth } = require('../../middleware/auth');
const { requirePatient, isLockedForUser, isAdmin } = require('./shared');

const router = express.Router();

router.post('/:mr/imaging', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  if (isLockedForUser(req.params.mr, req.session.userId)) {
    return res.status(403).json({ error: 'Patient is locked. Cannot make changes after generating report.' });
  }

  const { label, image_data, annotations } = req.body;
  if (!label) {
    return res.status(400).json({ error: 'Label is required.' });
  }

  const adminUser = isAdmin(req.session.userId);
  const isShared = adminUser ? 1 : 0;

  const result = dbRun(
    'INSERT INTO imaging (patient_mr, user_id, label, image_data, annotations, is_shared) VALUES (?, ?, ?, ?, ?, ?)',
    [req.params.mr, req.session.userId, label, image_data || '', annotations || '', isShared]
  );

  const imaging = dbGet('SELECT * FROM imaging WHERE id = ?', [result.lastInsertRowid]);
  res.status(201).json(imaging);
});

router.delete('/:mr/imaging/:id', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const result = dbRun('DELETE FROM imaging WHERE id = ? AND patient_mr = ?', [req.params.id, req.params.mr]);
  if (result.changes === 0) return res.status(404).json({ error: 'Imaging not found' });
  res.json({ success: true });
});

module.exports = router;
