const express = require('express');
const { getDb, dbGet, dbRun } = require('../../database');
const { requireAuth } = require('../../middleware/auth');

const allCases = require('../../cases/index');

const router = express.Router();

// Generate a random case and create a NEW patient with it
router.post('/generate-case', requireAuth, (req, res) => {
  getDb();
  const userId = req.session.userId;
  const specialty = req.body.specialty || 'any';

  const filteredCases = specialty === 'any'
    ? allCases
    : allCases.filter(c => c.specialty === specialty);

  if (!filteredCases.length) {
    console.log(`[generate-case] No cases found for specialty: ${specialty}. Total loaded: ${allCases.length}, Specialties: ${[...new Set(allCases.map(c => c.specialty))].join(', ')}`);
    return res.status(404).json({ error: 'No cases found for specialty: ' + specialty });
  }

  const caseData = filteredCases[Math.floor(Math.random() * filteredCases.length)];
  const p = caseData.patient;
  const isShared = 1;

  // Generate MR number and ensure it's unique
  let mr = 'MR-' + String(Math.floor(Math.random() * 90000) + 10000);
  let existing = dbGet('SELECT id FROM patients WHERE mr = ?', [mr]);
  while (existing) {
    mr = 'MR-' + String(Math.floor(Math.random() * 90000) + 10000);
    existing = dbGet('SELECT id FROM patients WHERE mr = ?', [mr]);
  }

  console.log(`[generate-case] Generating case: ${caseData.id} (${caseData.specialty}) for ${p.name}, MR=${mr}, userId=${userId}`);

  // Create the patient (is_generated=1 so it can be deleted by non-admin users)
  const displayName = req.session.displayName || req.session.username;
  dbRun(
    `INSERT INTO patients (user_id, name, dob, sex, mr, cc, appt, sched, status, age, phone, ins, allergy, bp, hr, temp, wt, is_shared, is_generated)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'waiting', ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [userId, p.name, p.dob, p.sex, mr, p.cc, 'TBD', displayName, p.age, p.phone || '—', p.ins || '—', p.allergy || 'None', p.bp || '—', p.hr || '—', p.temp || '—', p.wt || '—', isShared]
  );

  try {
    // 1. nursing_notes
    if (caseData.nursingNote) {
      const nn = caseData.nursingNote;
      dbRun(
        'INSERT INTO nursing_notes (patient_mr, user_id, nurse_name, time, blood_pressure, heart_rate, temperature, weight, note, is_shared) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [mr, userId, nn.nurseName || '', nn.time || '', nn.bloodPressure || '', nn.heartRate || '', nn.temperature || '', nn.weight || '', nn.note || '', isShared]
      );
    }

    // 2. physician_notes — previousEncounters
    if (caseData.previousEncounters) {
      for (const enc of caseData.previousEncounters) {
        dbRun(
          'INSERT INTO physician_notes (patient_mr, user_id, chief_complaint, history_present_illness, past_medical_history, surgical_history, hospitalizations, health_maintenance, family_history, social_history, review_of_systems, physical_exam, assessment, plan, visit_type, visit_date, nursing_notes, medical_decision_making, is_shared, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [mr, userId, enc.chiefComplaint || '', enc.hpi || '', enc.pmh || '', enc.surgicalHistory || '', enc.hospitalizations || '', enc.healthMaintenance || '', enc.familyHistory || '', enc.socialHistory || '', enc.reviewOfSystems || '', enc.physicalExam || '', enc.assessment || '', enc.plan || '', enc.type || 'office_visit', enc.visitDate || '', '', '', isShared, 'System']
        );
      }
    }

    // 3. physician_notes — currentEncounter
    if (caseData.currentEncounter) {
      const ce = caseData.currentEncounter;
      dbRun(
        'INSERT INTO physician_notes (patient_mr, user_id, chief_complaint, history_present_illness, past_medical_history, surgical_history, hospitalizations, health_maintenance, family_history, social_history, review_of_systems, physical_exam, assessment, plan, visit_type, visit_date, nursing_notes, medical_decision_making, is_shared, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [mr, userId, ce.chiefComplaint || '', ce.hpi || '', ce.pmh || '', ce.surgicalHistory || '', ce.hospitalizations || '', ce.healthMaintenance || '', ce.familyHistory || '', ce.socialHistory || '', ce.reviewOfSystems || '', ce.physicalExam || '', ce.assessment || '', ce.plan || '', ce.visitType || 'office_visit', '', '', ce.mdm || '', isShared, 'System']
      );
    }

    // 4. medications
    if (caseData.medications) {
      for (const med of caseData.medications) {
        dbRun(
          'INSERT INTO medications (patient_mr, user_id, name, dose, freq, route, start, prescriber, type, is_shared) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [mr, userId, med.name, med.dose || '', med.freq || '', med.route || '', med.start || '', med.prescriber || '', med.type || 'existing', isShared]
        );
      }
    }

    // 5. allergies
    if (caseData.allergies) {
      for (const al of caseData.allergies) {
        dbRun(
          'INSERT INTO allergies (patient_mr, user_id, allergen, type, reaction, first_encounter, is_shared) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [mr, userId, al.allergen, al.type, al.reaction || '', al.firstEncounter || '', isShared]
        );
      }
    }

    // 6. problems
    if (caseData.problems) {
      for (const prob of caseData.problems) {
        dbRun(
          'INSERT INTO problems (patient_mr, user_id, name, category, status, annotation, is_shared) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [mr, userId, prob.name, prob.category || 'Other', prob.status || 'active', prob.annotation || '', isShared]
        );
      }
    }

    // 7. orders (for labs and imaging)
    if (caseData.orders) {
      for (const order of caseData.orders) {
        dbRun(
          'INSERT INTO orders (patient_mr, user_id, type, category, name, priority, status, notes, ordered_by, is_shared) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [mr, userId, order.type, order.category || '', order.name, order.priority || 'Routine', order.status || 'Pending', order.notes || '', 'System', isShared]
        );
      }
    }

    // 8. consultations
    if (caseData.consultations) {
      for (const cons of caseData.consultations) {
        dbRun(
          'INSERT INTO consultations (patient_mr, user_id, specialty, requested_date, status, consultant, summary, requested_by, is_shared) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [mr, userId, cons.specialty, cons.requestedDate || null, cons.status || 'Pending', cons.consultant || '', cons.summary || '', 'System', isShared]
        );
      }
    }

    // 9. studies
    if (caseData.studies) {
      for (const study of caseData.studies) {
        dbRun(
          'INSERT INTO studies (patient_mr, user_id, name, study_date, result, status, ordered_by, notes, is_shared) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [mr, userId, study.name, study.studyDate || null, study.result || '', study.status || 'Pending', 'System', study.notes || '', isShared]
        );
      }
    }

    res.json({ success: true, caseId: caseData.id });
  } catch (err) {
    console.error('Error generating case:', err);
    res.status(500).json({ error: 'Failed to generate case', details: err.message });
  }
});

module.exports = router;
