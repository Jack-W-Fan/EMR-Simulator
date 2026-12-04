// Shared domain types for the EMR Simulator frontend.
// These mirror the JSON shapes returned by the Express API (routes/*).

export interface User {
  email: string;
  displayName: string;
  role?: string;
}

export interface Patient {
  id: number;
  user_id: number;
  name: string;
  dob: string | null;
  age: number | null;
  sex: string | null;
  mr: string;
  cc: string | null;
  appt: string | null;
  sched: string | null;
  status: string | null;
  phone: string | null;
  ins: string | null;
  allergy: string | null;
  bp: string | null;
  hr: string | null;
  temp: string | null;
  wt: string | null;
  resp_rate: string | null;
  o2_sat: string | null;
  height: string | null;
  bmi: string | null;
  is_shared: number;
  is_generated?: number;
  profile_pic: string | null;
  has_password?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Medication {
  id: number;
  patient_mr: string;
  user_id: number;
  name: string;
  dose: string;
  freq?: string;
  route: string;
  start?: string;
  type: string;
  prescriber: string;
  is_shared: number;
  created_at?: string;
}

export interface Order {
  id: number;
  patient_mr: string;
  user_id: number;
  type: string;
  category: string | null;
  name: string;
  priority: string;
  order_date: string | null;
  status: string;
  ordered_by: string;
  notes: string;
  result: string | null;
  is_shared: number;
  result_unlocked: number;
  created_at?: string;
}

export interface Problem {
  id: number;
  patient_mr: string;
  user_id: number;
  name: string;
  category?: string;
  status: string;
  annotation?: string;
  created_at?: string;
}

export interface Consultation {
  id: number;
  patient_mr: string;
  user_id: number;
  specialty: string;
  requested_date: string | null;
  status: string;
  consultant: string;
  summary: string;
  requested_by: string;
  created_at?: string;
}

export interface Study {
  id: number;
  patient_mr: string;
  user_id: number;
  name: string;
  study_date: string | null;
  result: string | null;
  status: string;
  ordered_by: string;
  notes: string;
  image_data: string | null;
  is_shared: number;
  result_unlocked: number;
  created_at?: string;
}

export interface PhysicianNote {
  id: number;
  patient_mr: string;
  user_id: number;
  chief_complaint: string;
  history_present_illness: string;
  past_medical_history: string;
  phq2_screening: string;
  surgical_history: string;
  hospitalizations: string;
  gynecological_obstetric_history?: string;
  health_maintenance: string;
  advanced_directive: string;
  family_history: string;
  social_history: string;
  review_of_systems: string;
  physical_exam: string;
  assessment: string;
  differential_diagnosis: string;
  plan: string;
  visit_type?: string;
  visit_date?: string | null;
  nursing_notes?: string | null;
  medical_decision_making?: string;
  allergies?: string;
  created_by: string;
  is_shared: number;
  edited_at?: string | null;
  created_at?: string;
}

export interface NursingNote {
  id: number;
  patient_mr: string;
  user_id: number;
  nurse_name: string;
  time: string;
  note: string;
  blood_pressure?: string | null;
  heart_rate?: string | null;
  temperature?: string | null;
  weight?: string | null;
  is_shared: number;
  created_at?: string;
}

export interface Imaging {
  id: number;
  patient_mr: string;
  user_id: number;
  label: string;
  annotations: string;
  image_data: string | null;
  created_at?: string;
}

export interface Allergy {
  id: number;
  patient_mr: string;
  user_id: number;
  allergen: string;
  type: string;
  reaction: string;
  first_encounter: string;
  created_at?: string;
}

export interface PatientAccess {
  hasPassword: boolean;
  isUnlocked: boolean;
}

export type AccessMap = Record<string, PatientAccess>;

export interface FullPatient extends Patient {
  medications: Medication[];
  orders: Order[];
  problems: Problem[];
  consultations: Consultation[];
  studies: Study[];
  physicianNotes: PhysicianNote[];
  nursingNotes: NursingNote[];
  imaging: Imaging[];
  allergies: Allergy[];
}
