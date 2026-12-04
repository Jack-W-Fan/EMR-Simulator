const express = require('express');
const { dbGet, dbRun } = require('../../database');
const { requireAuth } = require('../../middleware/auth');
const { requirePatient, isLockedForUser, isAdmin } = require('./shared');

const router = express.Router();

router.post('/:mr/physician-notes', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  if (isLockedForUser(req.params.mr, req.session.userId)) {
    return res.status(403).json({ error: 'Patient is locked. Cannot make changes after generating report.' });
  }

  const {
    chief_complaint,
    history_present_illness,
    past_medical_history,
    phq2_screening,
    surgical_history,
    hospitalizations,
    gynecological_obstetric_history,
    health_maintenance,
    advanced_directive,
    family_history,
    social_history,
    review_of_systems,
    physical_exam,
    assessment,
    differential_diagnosis,
    plan
  } = req.body;
  const createdBy = req.session.displayName || req.session.username;

  const adminUser = isAdmin(req.session.userId);
  const isShared = adminUser ? 1 : 0;

  const result = dbRun(
    'INSERT INTO physician_notes (patient_mr, user_id, chief_complaint, history_present_illness, past_medical_history, phq2_screening, surgical_history, hospitalizations, gynecological_obstetric_history, health_maintenance, advanced_directive, family_history, social_history, review_of_systems, physical_exam, assessment, differential_diagnosis, plan, created_by, is_shared) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [req.params.mr, req.session.userId, chief_complaint || '', history_present_illness || '', past_medical_history || '', phq2_screening || '', surgical_history || '', hospitalizations || '', gynecological_obstetric_history || '', health_maintenance || '', advanced_directive || '', family_history || '', social_history || '', review_of_systems || '', physical_exam || '', assessment || '', differential_diagnosis || '', plan || '', createdBy, isShared]
  );

  const note = dbGet('SELECT * FROM physician_notes WHERE id = ?', [result.lastInsertRowid]);
  res.status(201).json(note);
});

router.put('/:mr/physician-notes/:id', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const {
    chief_complaint,
    history_present_illness,
    past_medical_history,
    phq2_screening,
    surgical_history,
    hospitalizations,
    gynecological_obstetric_history,
    health_maintenance,
    advanced_directive,
    family_history,
    social_history,
    review_of_systems,
    physical_exam,
    assessment,
    differential_diagnosis,
    plan
  } = req.body;

  const result = dbRun(
    `UPDATE physician_notes SET
      chief_complaint = COALESCE(?, chief_complaint),
      history_present_illness = COALESCE(?, history_present_illness),
      past_medical_history = COALESCE(?, past_medical_history),
      phq2_screening = COALESCE(?, phq2_screening),
      surgical_history = COALESCE(?, surgical_history),
      hospitalizations = COALESCE(?, hospitalizations),
      gynecological_obstetric_history = COALESCE(?, gynecological_obstetric_history),
      health_maintenance = COALESCE(?, health_maintenance),
      advanced_directive = COALESCE(?, advanced_directive),
      family_history = COALESCE(?, family_history),
      social_history = COALESCE(?, social_history),
      review_of_systems = COALESCE(?, review_of_systems),
      physical_exam = COALESCE(?, physical_exam),
      assessment = COALESCE(?, assessment),
      differential_diagnosis = COALESCE(?, differential_diagnosis),
      plan = COALESCE(?, plan),
      edited_at = datetime('now')
    WHERE id = ? AND patient_mr = ?`,
    [chief_complaint, history_present_illness, past_medical_history, phq2_screening, surgical_history,
     hospitalizations, gynecological_obstetric_history, health_maintenance, advanced_directive, family_history, social_history,
     review_of_systems, physical_exam, assessment, differential_diagnosis, plan,
     req.params.id, req.params.mr]
  );

  if (result.changes === 0) return res.status(404).json({ error: 'Physician note not found' });

  const note = dbGet('SELECT * FROM physician_notes WHERE id = ?', [req.params.id]);
  res.json(note);
});

router.delete('/:mr/physician-notes/:id', requireAuth, (req, res) => {
  const patient = requirePatient(req, res);
  if (!patient) return;

  const result = dbRun('DELETE FROM physician_notes WHERE id = ? AND patient_mr = ?', [req.params.id, req.params.mr]);
  if (result.changes === 0) return res.status(404).json({ error: 'Physician note not found' });
  res.json({ success: true });
});

module.exports = router;
