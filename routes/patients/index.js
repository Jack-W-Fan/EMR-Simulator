const express = require('express');
const { getDb, dbGet, dbAll, dbRun, persistOnce } = require('../../database');
const { requireAuth, requireAdmin } = require('../../middleware/auth');
const {
  calculateAge,
  getPatientForUser,
  getPatientClinicalData,
  isAdmin,
} = require('./shared');

const router = express.Router();

// ── Resource sub-routers (each defines its full /:mr/... paths) ─────
// Mounted BEFORE the core /:mr routes below: Express matches in mount order,
// so literal paths like /access-status-all must win over the /:mr wildcard.
router.use(require('./medications'));
router.use(require('./orders'));
router.use(require('./problems'));
router.use(require('./consultations'));
router.use(require('./studies'));
router.use(require('./notes'));
router.use(require('./nursing'));
router.use(require('./imaging'));
router.use(require('./allergies'));
router.use(require('./interview'));
router.use(require('./generateCase'));
router.use(require('./access'));

// ── Core patient routes ──────────────────────────────────────────────

router.get('/', requireAuth, (req, res) => {
  getDb();
  // Get user's own patients plus shared patients from admins
  const patients = dbAll(`
    SELECT *, (password_hash IS NOT NULL) AS has_password FROM patients
    WHERE user_id = ? OR is_shared = 1
    ORDER BY id
  `, [req.session.userId]);
  // Strip password_hash from response and auto-calculate age from DOB
  const safe = patients.map(p => {
    const { password_hash, ...rest } = p;
    rest.age = calculateAge(rest.dob);
    return rest;
  });
  res.json(safe);
});

router.post('/', requireAdmin, (req, res) => {
  const { name, dob, sex, cc, appt } = req.body;
  if (!name || !dob || !cc) {
    return res.status(400).json({ error: 'Name, DOB, and Chief Complaint are required.' });
  }

  const mr = 'MR-' + String(Math.floor(Math.random() * 90000) + 10000);
  const apptFmt = appt || 'TBD';
  getDb();
  const displayName = req.session.displayName || req.session.username;

  // Check if user is admin to mark patient as shared
  const isShared = isAdmin(req.session.userId) ? 1 : 0;

  dbRun(
    `INSERT INTO patients (user_id, name, dob, sex, mr, cc, appt, sched, status, is_shared)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'waiting', ?)`,
    [req.session.userId, name, dob, sex, mr, cc, apptFmt, displayName, isShared]
  );

  const patient = dbGet('SELECT * FROM patients WHERE mr = ?', [mr]);
  res.status(201).json(patient);
});

router.get('/:mr', requireAuth, (req, res) => {
  const patient = getPatientForUser(req.params.mr, req.session.userId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  // Server-side patient-password access gate: a locked patient (password set,
  // not yet verified by this student) is not returned in full.
  const hasPassword = !!patient.password_hash;
  if (hasPassword && !isAdmin(req.session.userId)) {
    const access = dbGet(
      'SELECT id FROM student_patient_access WHERE user_id = ? AND patient_mr = ?',
      [req.session.userId, req.params.mr]
    );
    if (!access) {
      return res.status(401).json({ error: 'Patient is password protected. Verify the password to view this chart.' });
    }
  }

  const clinical = getPatientClinicalData(req.params.mr, req.session.userId);

  const userAdmin = isAdmin(req.session.userId);

  let userVitals = null;
  let userOverrides = null;
  if (!userAdmin) {
    userVitals = dbGet('SELECT * FROM patient_vitals WHERE patient_mr = ? AND user_id = ?', [req.params.mr, req.session.userId]);
    userOverrides = dbGet('SELECT * FROM patient_overrides WHERE patient_mr = ? AND user_id = ?', [req.params.mr, req.session.userId]);
  }

  const result = { ...patient, ...clinical };
  if (userOverrides) {
    if (userOverrides.name) result.name = userOverrides.name;
    if (userOverrides.dob) result.dob = userOverrides.dob;
    if (userOverrides.sex) result.sex = userOverrides.sex;
    if (userOverrides.phone) result.phone = userOverrides.phone;
    if (userOverrides.ins) result.ins = userOverrides.ins;
    if (userOverrides.allergy) result.allergy = userOverrides.allergy;
    if (userOverrides.cc) result.cc = userOverrides.cc;
    if (userOverrides.appt) result.appt = userOverrides.appt;
    if (userOverrides.sched) result.sched = userOverrides.sched;
  }
  if (userVitals) {
    if (userVitals.bp) result.bp = userVitals.bp;
    if (userVitals.hr) result.hr = userVitals.hr;
    if (userVitals.temp) result.temp = userVitals.temp;
    if (userVitals.wt) result.wt = userVitals.wt;
    if (userVitals.resp_rate) result.resp_rate = userVitals.resp_rate;
    if (userVitals.o2_sat) result.o2_sat = userVitals.o2_sat;
    if (userVitals.height) result.height = userVitals.height;
    if (userVitals.bmi) result.bmi = userVitals.bmi;
  }

  result.age = calculateAge(result.dob);

  res.json(result);
});

router.put('/:mr', requireAuth, (req, res) => {
  const patient = getPatientForUser(req.params.mr, req.session.userId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  const { name, dob, age, sex, cc, appt, status, phone, ins, allergy, bp, hr, temp, wt, resp_rate, o2_sat, height, bmi } = req.body;

  const userAdmin = isAdmin(req.session.userId);

  if (userAdmin) {
    dbRun(
      `UPDATE patients SET
        name = COALESCE(?, name),
        dob = COALESCE(?, dob),
        age = COALESCE(?, age),
        sex = COALESCE(?, sex),
        cc = COALESCE(?, cc),
        appt = COALESCE(?, appt),
        status = COALESCE(?, status),
        phone = COALESCE(?, phone),
        ins = COALESCE(?, ins),
        allergy = COALESCE(?, allergy),
        bp = COALESCE(?, bp),
        hr = COALESCE(?, hr),
        temp = COALESCE(?, temp),
        wt = COALESCE(?, wt),
        resp_rate = COALESCE(?, resp_rate),
        o2_sat = COALESCE(?, o2_sat),
        height = COALESCE(?, height),
        bmi = COALESCE(?, bmi),
        updated_at = datetime('now')
      WHERE mr = ?`,
      [name || null, dob || null, age || null, sex || null, cc || null, appt || null, status || null,
       phone || null, ins || null, allergy || null, bp || null, hr || null, temp || null, wt || null,
       resp_rate || null, o2_sat || null, height || null, bmi || null,
       req.params.mr]
    );
  } else {
    // Save patient info overrides (name, dob, sex, etc.) per-user
    dbRun(
      `INSERT INTO patient_overrides (patient_mr, user_id, name, dob, sex, phone, ins, allergy, cc, appt, sched, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(patient_mr, user_id) DO UPDATE SET
         name = COALESCE(?, name),
         dob = COALESCE(?, dob),
         sex = COALESCE(?, sex),
         phone = COALESCE(?, phone),
         ins = COALESCE(?, ins),
         allergy = COALESCE(?, allergy),
         cc = COALESCE(?, cc),
         appt = COALESCE(?, appt),
         sched = COALESCE(?, sched),
         updated_at = datetime('now')`,
      [req.params.mr, req.session.userId,
       name || null, dob || null, sex || null, phone || null, ins || null, allergy || null, cc || null, appt || null, req.body.sched || null,
       name || null, dob || null, sex || null, phone || null, ins || null, allergy || null, cc || null, appt || null, req.body.sched || null]
    );

    // Save vitals overrides per-user
    if (bp || hr || temp || wt || resp_rate || o2_sat || height || bmi) {
      dbRun(
        `INSERT INTO patient_vitals (patient_mr, user_id, bp, hr, temp, wt, resp_rate, o2_sat, height, bmi, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(patient_mr, user_id) DO UPDATE SET
           bp = COALESCE(?, bp),
           hr = COALESCE(?, hr),
           temp = COALESCE(?, temp),
           wt = COALESCE(?, wt),
           resp_rate = COALESCE(?, resp_rate),
           o2_sat = COALESCE(?, o2_sat),
           height = COALESCE(?, height),
           bmi = COALESCE(?, bmi),
           updated_at = datetime('now')`,
        [req.params.mr, req.session.userId,
         bp || null, hr || null, temp || null, wt || null, resp_rate || null, o2_sat || null, height || null, bmi || null,
         bp || null, hr || null, temp || null, wt || null, resp_rate || null, o2_sat || null, height || null, bmi || null]
      );
    }

    // Save age directly to patients table (not in overrides table)
    if (age != null) {
      dbRun('UPDATE patients SET age = ? WHERE mr = ?', [age, req.params.mr]);
    }
  }

  const updated = dbGet('SELECT * FROM patients WHERE mr = ?', [req.params.mr]);

  if (!userAdmin) {
    const uv = dbGet('SELECT * FROM patient_vitals WHERE patient_mr = ? AND user_id = ?', [req.params.mr, req.session.userId]);
    const uo = dbGet('SELECT * FROM patient_overrides WHERE patient_mr = ? AND user_id = ?', [req.params.mr, req.session.userId]);
    if (uo) {
      if (uo.name) updated.name = uo.name;
      if (uo.dob) updated.dob = uo.dob;
      if (uo.sex) updated.sex = uo.sex;
      if (uo.phone) updated.phone = uo.phone;
      if (uo.ins) updated.ins = uo.ins;
      if (uo.allergy) updated.allergy = uo.allergy;
      if (uo.cc) updated.cc = uo.cc;
      if (uo.appt) updated.appt = uo.appt;
      if (uo.sched) updated.sched = uo.sched;
    }
    if (uv) {
      if (uv.bp) updated.bp = uv.bp;
      if (uv.hr) updated.hr = uv.hr;
      if (uv.temp) updated.temp = uv.temp;
      if (uv.wt) updated.wt = uv.wt;
      if (uv.resp_rate) updated.resp_rate = uv.resp_rate;
      if (uv.o2_sat) updated.o2_sat = uv.o2_sat;
      if (uv.height) updated.height = uv.height;
      if (uv.bmi) updated.bmi = uv.bmi;
    }
  }

  updated.age = calculateAge(updated.dob);

  res.json(updated);
});

router.put('/:mr/profile-pic', requireAuth, (req, res) => {
  if (!isAdmin(req.session.userId)) {
    return res.status(403).json({ error: 'Only admin can change profile picture' });
  }
  const patient = getPatientForUser(req.params.mr, req.session.userId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  const { profile_pic } = req.body;
  dbRun('UPDATE patients SET profile_pic = ?, updated_at = datetime(\'now\') WHERE mr = ?', [profile_pic || null, req.params.mr]);
  res.json({ success: true, profile_pic });
});

// Status update — a student may update the status of any patient they can
// access (own or shared), so the WHERE clause mirrors getPatientForUser.
router.put('/:mr/status', requireAuth, (req, res) => {
  const patient = getPatientForUser(req.params.mr, req.session.userId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });

  dbRun('UPDATE patients SET status = ?, updated_at = datetime(\'now\') WHERE mr = ? AND (user_id = ? OR is_shared = 1)', [status, req.params.mr, req.session.userId]);
  const updated = dbGet('SELECT * FROM patients WHERE mr = ?', [req.params.mr]);
  res.json(updated);
});

router.delete('/:mr', requireAdmin, (req, res) => {
  const patient = getPatientForUser(req.params.mr, req.session.userId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  const mr = req.params.mr;
  persistOnce(() => {
    dbRun('DELETE FROM medications WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM orders WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM problems WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM consultations WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM studies WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM physician_notes WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM nursing_notes WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM imaging WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM allergies WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM patient_locks WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM interview_history WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM student_patient_access WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM patients WHERE mr = ?', [mr]);
  });
  res.json({ success: true });
});

router.delete('/:mr/generate-only', requireAuth, (req, res) => {
  const mr = req.params.mr;
  const patient = dbGet('SELECT * FROM patients WHERE mr = ? AND user_id = ? AND is_generated = 1', [mr, req.session.userId]);
  if (!patient) {
    return res.status(403).json({ error: 'Can only delete AI-generated cases. Seed/demo patients cannot be deleted by non-admin users.' });
  }

  persistOnce(() => {
    dbRun('DELETE FROM medications WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM orders WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM problems WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM consultations WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM studies WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM physician_notes WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM nursing_notes WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM imaging WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM allergies WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM patient_locks WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM interview_history WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM student_patient_access WHERE patient_mr = ?', [mr]);
    dbRun('DELETE FROM patients WHERE mr = ? AND user_id = ?', [mr, req.session.userId]);
  });
  console.log(`[delete-case] User ${req.session.userId} deleted generated case ${mr}`);
  res.json({ success: true });
});

module.exports = router;
