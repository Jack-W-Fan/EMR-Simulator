const express = require('express');
const { dbGet, dbAll, dbRun } = require('../../database');
const { requireAuth } = require('../../middleware/auth');
const { requirePatient, isLockedForUser, isAdmin } = require('./shared');
const { normalizeLabName } = require('../../lib/labNames');

const router = express.Router();

router.post('/:mr/orders', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  if (isLockedForUser(req.params.mr, req.session.userId)) {
    return res.status(403).json({ error: 'Patient is locked. Cannot make changes after generating report.' });
  }

  const { type, category, name, priority, order_date, status, notes, result: resultValue } = req.body;
  if (!type || !name) {
    return res.status(400).json({ error: 'Order type and name are required.' });
  }

  // Admin's orders are shared so students can match against them
  const adminUser = isAdmin(req.session.userId);
  const isShared = adminUser ? 1 : 0;
  // Only admin can set results; non-admin always gets empty result
  const finalResult = adminUser ? (resultValue || '') : '';
  // If admin sets a result, it's immediately unlocked (visible to admin, used for matching)
  const unlocked = finalResult ? 1 : 0;

  const orderedBy = req.session.displayName || req.session.username;
  const insertResult = dbRun(
    'INSERT INTO orders (patient_mr, user_id, type, category, name, priority, order_date, status, ordered_by, notes, is_shared, result, result_unlocked) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [req.params.mr, req.session.userId, type, category || null, name, priority || 'Routine', order_date || null, status || 'Pending', orderedBy, notes || '', isShared, finalResult, unlocked]
  );

  const order = dbGet('SELECT * FROM orders WHERE id = ?', [insertResult.lastInsertRowid]);
  res.status(201).json(order);
});

router.delete('/:mr/orders/:id', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const result = dbRun('DELETE FROM orders WHERE id = ? AND patient_mr = ?', [req.params.id, req.params.mr]);
  if (result.changes === 0) return res.status(404).json({ error: 'Order not found' });
  res.json({ success: true });
});

router.put('/:mr/orders/:id/status', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });

  dbRun('UPDATE orders SET status = ? WHERE id = ? AND patient_mr = ?', [status, req.params.id, req.params.mr]);
  const updated = dbGet('SELECT * FROM orders WHERE id = ?', [req.params.id]);
  res.json(updated);
});

router.post('/:mr/unlock-results', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  // Check if user is admin (admin doesn't need to unlock)
  if (isAdmin(req.session.userId)) {
    return res.json({ success: true, message: 'Admin always sees results' });
  }

  // Unlock all lab orders for this user - match by normalized name against admin's shared orders
  const orders = dbAll('SELECT id, name FROM orders WHERE patient_mr = ? AND user_id = ?', [req.params.mr, req.session.userId]);
  for (const order of orders) {
    const normalized = normalizeLabName(order.name);
    // Try exact match first, then normalized match
    let sharedOrder = dbGet('SELECT result FROM orders WHERE patient_mr = ? AND name = ? AND is_shared = 1 LIMIT 1', [req.params.mr, order.name]);
    if ((!sharedOrder || !sharedOrder.result) && normalized !== order.name) {
      sharedOrder = dbGet('SELECT result FROM orders WHERE patient_mr = ? AND name = ? AND is_shared = 1 LIMIT 1', [req.params.mr, normalized]);
    }
    if (sharedOrder && sharedOrder.result) {
      dbRun('UPDATE orders SET result = ?, result_unlocked = 1, status = ? WHERE id = ?', [sharedOrder.result, 'Completed', order.id]);
    } else {
      // No matching admin result — mark as Not Indicated
      dbRun('UPDATE orders SET result = ?, result_unlocked = 1, status = ? WHERE id = ?', ['Not Indicated', 'Completed', order.id]);
    }
  }

  // Unlock all imaging studies for this user - only if they match admin's studies
  const studies = dbAll('SELECT id, name FROM studies WHERE patient_mr = ? AND user_id = ?', [req.params.mr, req.session.userId]);
  for (const study of studies) {
    // Get the actual result from the shared study (admin's study) - exact name match
    const sharedStudy = dbGet('SELECT result FROM studies WHERE patient_mr = ? AND name = ? AND is_shared = 1 LIMIT 1', [req.params.mr, study.name]);
    if (sharedStudy && sharedStudy.result) {
      dbRun('UPDATE studies SET result = ?, result_unlocked = 1 WHERE id = ?', [sharedStudy.result, study.id]);
    }
    // If no matching admin study found, don't unlock - student won't see this result
  }

  res.json({ success: true, message: 'Results unlocked' });
});

module.exports = router;
