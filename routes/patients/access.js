const express = require('express');
const bcrypt = require('bcryptjs');
const { dbGet, dbAll, dbRun } = require('../../database');
const { requireAuth, requireAdmin } = require('../../middleware/auth');
const { getPatientForUser, isAdmin } = require('./shared');

const router = express.Router();

// ── Bulk access status for all patients (must be before /:mr routes) ──
router.get('/access-status-all', requireAuth, (req, res) => {
  const user = dbGet('SELECT role FROM users WHERE id = ?', [req.session.userId]);
  if (user && user.role === 'admin') {
    return res.json({});
  }

  const patients = dbAll(
    'SELECT mr, password_hash FROM patients WHERE user_id = ? OR is_shared = 1',
    [req.session.userId]
  );

  const result = {};
  for (const p of patients) {
    if (p.password_hash) {
      const access = dbGet(
        'SELECT id FROM student_patient_access WHERE user_id = ? AND patient_mr = ?',
        [req.session.userId, p.mr]
      );
      result[p.mr] = { hasPassword: true, isUnlocked: !!access };
    } else {
      result[p.mr] = { hasPassword: false, isUnlocked: true };
    }
  }
  res.json(result);
});

router.get('/:mr/lock-status', requireAuth, (req, res) => {
  const patient = getPatientForUser(req.params.mr, req.session.userId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  const lock = dbGet('SELECT id FROM patient_locks WHERE patient_mr = ? AND user_id = ?', [req.params.mr, req.session.userId]);
  res.json({ locked: !!lock });
});

router.post('/:mr/lock', requireAuth, (req, res) => {
  const patient = getPatientForUser(req.params.mr, req.session.userId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  // Check if already locked
  const existingLock = dbGet('SELECT id FROM patient_locks WHERE patient_mr = ? AND user_id = ?', [req.params.mr, req.session.userId]);
  if (existingLock) return res.status(400).json({ error: 'Patient already locked' });

  dbRun('INSERT INTO patient_locks (patient_mr, user_id) VALUES (?, ?)', [req.params.mr, req.session.userId]);
  res.json({ success: true });
});

// ── Patient Password (admin sets, student verifies) ──
router.post('/:mr/password', requireAdmin, (req, res) => {
  const patient = getPatientForUser(req.params.mr, req.session.userId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  const { password } = req.body;
  if (password) {
    const hash = bcrypt.hashSync(password, 10);
    dbRun('UPDATE patients SET password_hash = ? WHERE mr = ?', [hash, req.params.mr]);
  } else {
    dbRun('UPDATE patients SET password_hash = NULL WHERE mr = ?', [req.params.mr]);
  }
  res.json({ success: true, hasPassword: !!password });
});

router.post('/:mr/verify-password', requireAuth, (req, res) => {
  const patient = getPatientForUser(req.params.mr, req.session.userId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  if (isAdmin(req.session.userId)) {
    return res.json({ success: true, unlocked: true });
  }

  if (!patient.password_hash) {
    return res.json({ success: true, unlocked: true });
  }

  const { password } = req.body;
  if (!password) {
    return res.status(400).json({ success: false, error: 'Password is required' });
  }

  if (!bcrypt.compareSync(password, patient.password_hash)) {
    return res.status(401).json({ success: false, error: 'Incorrect password' });
  }

  // Grant permanent access
  dbRun(
    'INSERT OR IGNORE INTO student_patient_access (user_id, patient_mr) VALUES (?, ?)',
    [req.session.userId, req.params.mr]
  );
  res.json({ success: true, unlocked: true });
});

router.get('/:mr/access-status', requireAuth, (req, res) => {
  const patient = getPatientForUser(req.params.mr, req.session.userId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  const hasPassword = !!patient.password_hash;
  let isUnlocked = true;

  if (hasPassword) {
    if (isAdmin(req.session.userId)) {
      isUnlocked = true;
    } else {
      const access = dbGet(
        'SELECT id FROM student_patient_access WHERE user_id = ? AND patient_mr = ?',
        [req.session.userId, req.params.mr]
      );
      isUnlocked = !!access;
    }
  }

  res.json({ hasPassword, isUnlocked });
});

module.exports = router;
