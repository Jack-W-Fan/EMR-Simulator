// Shared helpers for the /api/patients sub-routers.
const { getDb, dbGet, dbAll } = require('../../database');

function calculateAge(dob) {
  if (!dob) return null;
  let birth;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    birth = new Date(dob + 'T00:00:00');
  } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dob)) {
    const [m, d, y] = dob.split('/');
    birth = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
  } else {
    return null;
  }
  if (isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

// A patient is visible to a user if they own it or it is shared (admin).
function getPatientForUser(mr, userId) {
  getDb();
  return dbGet('SELECT * FROM patients WHERE mr = ? AND (user_id = ? OR is_shared = 1)', [mr, userId]);
}

function getPatientClinicalData(mr, userId) {
  const user = dbGet('SELECT role FROM users WHERE id = ?', [userId]);
  const isAdmin = user && user.role === 'admin';

  // Check if patient is locked for this user (student has generated report)
  const patientLocked = isPatientLocked(mr, userId);

  // For orders (labs):
  // - Admin sees all shared orders with results
  // - Students see their own orders PLUS shared admin orders; own results hidden until report generated
  let ordersQuery;
  if (isAdmin) {
    ordersQuery = 'SELECT * FROM orders WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id DESC';
  } else if (patientLocked) {
    ordersQuery = 'SELECT id, patient_mr, user_id, type, category, name, priority, order_date, status, ordered_by, notes, is_shared, result_unlocked, created_at, CASE WHEN is_shared = 1 THEN result WHEN result_unlocked = 1 THEN result ELSE NULL END as result FROM orders WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id DESC';
  } else {
    ordersQuery = 'SELECT id, patient_mr, user_id, type, category, name, priority, order_date, status, ordered_by, notes, is_shared, result_unlocked, created_at, CASE WHEN is_shared = 1 THEN result ELSE NULL END as result FROM orders WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id DESC';
  }

  // For studies:
  // - Admin sees all shared studies
  // - Students see their own studies PLUS shared admin studies; own results hidden until report generated
  let studiesQuery;
  if (isAdmin) {
    studiesQuery = 'SELECT * FROM studies WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id DESC';
  } else if (patientLocked) {
    studiesQuery = 'SELECT id, patient_mr, user_id, name, study_date, status, ordered_by, notes, image_data, is_shared, result_unlocked, created_at, CASE WHEN is_shared = 1 THEN result WHEN result_unlocked = 1 THEN result ELSE NULL END as result FROM studies WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id DESC';
  } else {
    studiesQuery = 'SELECT id, patient_mr, user_id, name, study_date, status, ordered_by, notes, image_data, is_shared, result_unlocked, created_at, CASE WHEN is_shared = 1 THEN result ELSE NULL END as result FROM studies WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id DESC';
  }

  return {
    medications: dbAll('SELECT * FROM medications WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id', [mr, userId]),
    orders: dbAll(ordersQuery, [mr, userId]),
    problems: dbAll('SELECT * FROM problems WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id', [mr, userId]),
    consultations: dbAll('SELECT * FROM consultations WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id DESC', [mr, userId]),
    studies: dbAll(studiesQuery, [mr, userId]),
    physicianNotes: dbAll('SELECT * FROM physician_notes WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id DESC', [mr, userId]),
    nursingNotes: dbAll('SELECT * FROM nursing_notes WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id DESC', [mr, userId]),
    imaging: dbAll('SELECT * FROM imaging WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id DESC', [mr, userId]),
    allergies: dbAll('SELECT * FROM allergies WHERE patient_mr = ? AND (user_id = ? OR is_shared = 1) ORDER BY id', [mr, userId]),
  };
}

function isPatientLocked(mr, userId) {
  const lock = dbGet('SELECT id FROM patient_locks WHERE patient_mr = ? AND user_id = ?', [mr, userId]);
  return !!lock;
}

function userRole(userId) {
  return dbGet('SELECT role FROM users WHERE id = ?', [userId]);
}

function isAdmin(userId) {
  const user = userRole(userId);
  return !!user && user.role === 'admin';
}

// A non-admin user with a generated report has the patient locked.
function isLockedForUser(mr, userId) {
  const user = userRole(userId);
  return !!user && user.role !== 'admin' && isPatientLocked(mr, userId);
}

// Find the patient for the current user or send a 404. Returns the patient
// row (or null after sending the 404).
function requirePatient(req, res) {
  const patient = getPatientForUser(req.params.mr, req.session.userId);
  if (!patient) {
    res.status(404).json({ error: 'Patient not found' });
    return null;
  }
  return patient;
}

module.exports = {
  calculateAge,
  getPatientForUser,
  getPatientClinicalData,
  isPatientLocked,
  userRole,
  isAdmin,
  isLockedForUser,
  requirePatient,
};
