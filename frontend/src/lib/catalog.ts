// Reference catalogs ported from the legacy emr.js — used by the Orders,
// Problems, Consults and Studies panels.

export const PROBLEM_CATEGORIES: Record<string, string[]> = {
  Cardiovascular: ['Hypertension', 'Coronary Artery Disease', 'Heart Failure', 'Atrial Fibrillation', 'Hyperlipidemia', 'Peripheral Artery Disease', 'Deep Vein Thrombosis', 'Pulmonary Embolism', 'Aortic Stenosis', 'Dilated Cardiomyopathy', 'Hypertrophic Cardiomyopathy', 'Venous Insufficiency', 'Varicose Veins', 'Endocarditis', 'Rheumatic Heart Disease', 'Myocardial Infarction', 'Ventricular Tachycardia', 'Congestive Heart Failure', 'Pulmonary Hypertension', 'Cardiomyopathy'],
  Endocrine: ['Type 2 Diabetes', 'Hypothyroidism', 'Obesity', 'Metabolic Syndrome', 'Type 1 Diabetes', 'Hyperthyroidism', "Cushing's Syndrome", "Addison's Disease", 'Hyperparathyroidism', 'Adrenal Insufficiency', 'Polycystic Ovary Syndrome', 'Diabetes Insipidus', 'Growth Hormone Deficiency', 'Hypoglycemia', 'Hypoparathyroidism'],
  Respiratory: ['Asthma', 'COPD', 'Obstructive Sleep Apnea', 'Chronic Bronchitis', 'Pulmonary Fibrosis', 'Bronchiectasis', 'Pulmonary Embolism', 'Cystic Fibrosis', 'Interstitial Lung Disease', 'Pneumonia', 'Chronic Sinusitis', 'Sarcoidosis', 'Acute Respiratory Failure', 'Lung Cancer', 'Sleep Apnea'],
  Musculoskeletal: ['Osteoarthritis', 'Rheumatoid Arthritis', 'Osteoporosis', 'Low Back Pain', 'Fibromyalgia', 'Gout', 'Ankylosing Spondylitis', 'Carpal Tunnel Syndrome', 'Rotator Cuff Syndrome', 'Tendonitis', 'Bursitis', 'Herniated Disc', 'Degenerative Disc Disease', 'Scoliosis', 'Polymyalgia Rheumatica'],
  Neurological: ['Migraine', 'Stroke', 'Epilepsy', 'Peripheral Neuropathy', "Parkinson's Disease", 'Multiple Sclerosis', "Alzheimer's Disease", 'ALS', 'Dementia', 'Tension Headache', 'Transient Ischemic Attack', "Bell's Palsy", 'Sciatica', 'Myasthenia Gravis', 'Essential Tremor'],
  Gastrointestinal: ['GERD', 'IBS', 'Peptic Ulcer Disease', "Crohn's Disease", 'Celiac Disease', 'Ulcerative Colitis', 'Diverticulitis', 'Hemorrhoids', 'Gastritis', 'Cholecystitis', 'Pancreatitis', 'Liver Cirrhosis', 'Fatty Liver Disease', 'H. pylori Infection', 'Gallstones'],
  Psychiatric: ['Major Depressive Disorder', 'Generalized Anxiety Disorder', 'Bipolar Disorder', 'PTSD', 'OCD', 'Schizophrenia', 'ADHD', 'Social Anxiety Disorder', 'Panic Disorder', 'Borderline Personality Disorder', 'Eating Disorder', 'Insomnia', 'Intermittent Explosive Disorder', 'Substance Use Disorder', 'Anxiety Disorder'],
  Dermatological: ['Eczema', 'Psoriasis', 'Acne Vulgaris', 'Rosacea', 'Contact Dermatitis', 'Urticaria', 'Seborrheic Dermatitis', 'Atopic Dermatitis', 'Cellulitis', 'Melanoma', 'Basal Cell Carcinoma', 'Alopecia', 'Vitiligo', 'Lichen Planus', 'Skin Cancer'],
  'Renal/Urologic': ['Chronic Kidney Disease', 'Recurrent UTI', 'Nephrolithiasis', 'Benign Prostatic Hyperplasia', 'Polycystic Kidney Disease', 'End-Stage Renal Disease', 'Acute Kidney Injury', 'Overactive Bladder', 'Interstitial Cystitis', 'Erectile Dysfunction', 'Hematuria', 'Bladder Cancer', 'Kidney Cancer', 'Prostate Cancer', 'Urinary Incontinence'],
  Infectious: ['Chronic Hepatitis B', 'Chronic Hepatitis C', 'HIV/AIDS', 'Tuberculosis', 'Lyme Disease', 'Hepatitis A', 'Herpes Simplex Virus', 'HPV', 'Shingles', 'Mononucleosis', 'Syphilis', 'Malaria', 'Endocarditis', 'Septic Arthritis', 'Epstein-Barr Virus'],
  Oncologic: ['Breast Cancer', 'Lung Cancer', 'Prostate Cancer', 'Colorectal Cancer', 'Ovarian Cancer', 'Leukemia', 'Lymphoma', 'Multiple Myeloma', 'Melanoma', 'Pancreatic Cancer', 'Thyroid Cancer', 'Cervical Cancer', 'Bladder Cancer', 'Endometrial Cancer', 'Gastric Cancer'],
};

export const ORDER_CATEGORIES: Record<string, string[]> = {
  Hematologic: ['CBC with Differential', 'White Blood Cell Count', 'Red Blood Cell Count', 'Hemoglobin', 'Hematocrit', 'Platelet Count', 'MCV', 'MCH', 'MCHC', 'RDW', 'Reticulocyte Count', 'Peripheral Smear', 'ESR', 'CRP', 'Ferritin', 'Iron Studies', 'Total Iron Binding Capacity', 'Transferrin Saturation', 'Vitamin B12', 'Folate', 'INR', 'Partial Thromboplastin Time (PTT)', 'Prothrombin Time (PT)', 'Thrombin Time', 'D-dimer', 'Fibrin Degradation Products', 'Fibrinogen', 'Hemoglobin A1c', 'ABORH Type', 'Direct Coombs', 'Indirect Coombs', 'Haptoglobin', 'LDH', 'Bleeding Time', 'Clotting Time'],
  'Blood Plasma/Serum': ['Sodium (Na+)', 'Potassium (K+)', 'Chloride (Cl-)', 'Bicarbonate (HCO3-)', 'BMP (Basic Metabolic Panel)', 'CMP (Comprehensive Metabolic Panel)', 'Liver Function Panel', 'Electrolyte Panel', 'Renal Function Panel', 'Urea Nitrogen (BUN)', 'Creatinine', 'Glucose', 'AST (SGOT)', 'ALT (SGPT)', 'Alkaline Phosphatase', 'GGT', 'Total Bilirubin', 'Direct Bilirubin', 'Indirect Bilirubin', 'Albumin', 'Total Protein', 'Lipase', 'Amylase', 'Calcium', 'Phosphorus', 'Magnesium'],
  Lipids: ['Total Cholesterol', 'HDL Cholesterol', 'LDL Cholesterol', 'Triglycerides', 'VLDL Cholesterol', 'ApoA1', 'ApoB', 'Lipoprotein(a)'],
  Genetics: ['Chromosomal Microarray', 'Karyotype', 'Fragile X Testing', 'BRCA1/2 Testing', 'CFTR Mutation Analysis', 'Pharmacogenomics Panel', 'HLA Typing', 'Newborn Screening', 'Carrier Screening'],
  Endocrine: ['TSH', 'Free T4', 'Free T3', 'Total T4', 'Total T3', 'TPO Antibodies', 'Thyroglobulin Antibodies', 'Cortisol', 'ACTH', 'IGF-1', 'PTH', 'Vitamin D (25-OH)', 'Vitamin D (1,25-OH)', 'Insulin', 'C-Peptide', 'Glucagon', 'Testosterone', 'Estradiol', 'FSH', 'LH', 'Progesterone', 'Prolactin', 'DHEA-S', 'Androstenedione', 'Cortisol Binding Globulin', 'Sex Hormone Binding Globulin'],
  Urine: ['Urinalysis', 'Urine Culture', 'Urine Microalbumin', '24-Hour Urine Protein', '24-Hour Urine Creatinine', 'Urine Electrolytes', 'Urine Osmolality', 'Urine Specific Gravity', 'Urine pH', 'Urine Ketones', 'Urine Glucose', 'Urine Protein', 'Urine Red Blood Cells', 'Urine White Blood Cells', 'Urine Casts', 'Urine Crystals', 'Urine Nitrites', 'Urine Leukocyte Esterase', 'Urine Bilirubin', 'Urine Urobilinogen'],
  'Cerebrospinal Fluid': ['CSF Cell Count', 'CSF Protein', 'CSF Glucose', 'CSF Culture', 'CSF VDRL', 'CSF Oligoclonal Bands', 'CSF IgG Index', 'CSF Myelin Basic Protein', 'CSF Opening Pressure', 'CSF Closing Pressure', 'CSF Lactate', 'CSF Chloride'],
  'Infectious Disease': ['Blood Culture', 'Urine Culture', 'Throat Culture', 'Sputum Culture', 'Wound Culture', 'Stool Culture', 'CSF Culture', 'HIV Test', 'HIV Viral Load', 'HIV Genotype', 'Hepatitis A IgM', 'Hepatitis B Surface Antigen', 'Hepatitis B Surface Antibody', 'Hepatitis B Core Antibody', 'Hepatitis B DNA', 'Hepatitis C Antibody', 'Hepatitis C RNA', 'TB Test (PPD)', 'TB Quantiferon', 'TB Culture', 'COVID-19 PCR', 'COVID-19 Antigen', 'COVID-19 Antibody', 'Influenza A/B', 'RSV', 'Streptococcus Group A', 'Chlamydia', 'Gonorrhea', 'Syphilis RPR', 'Syphilis FTA-ABS'],
};

export const CONSULT_SPECIALTIES = ['Cardiology', 'Neurology', 'Orthopedics', 'Gastroenterology', 'Pulmonology', 'Endocrinology', 'Nephrology', 'Psychiatry', 'Dermatology'];

export const STUDY_OPTIONS = ['EKG', 'Echocardiogram', 'Stress Test', 'PFT', 'Holter Monitor', 'Diabetic Eye Exam', 'ABI', 'Sleep Study'];

// Order name options grouped by order type.
export const ORDER_NAME_OPTIONS: Record<string, Record<string, string[]>> = {
  labs: ORDER_CATEGORIES,
  imaging: {
    Radiology: ['Chest X-Ray (PA)', 'Chest X-Ray (Lateral)', 'Abdominal X-Ray', 'Skull X-Ray', 'Spine X-Ray', 'Extremity X-Ray'],
    'CT Scan': ['CT Head', 'CT Chest', 'CT Abdomen/Pelvis', 'CT Spine', 'CT Extremity', 'CT Angiography (Chest)', 'CT Angiography (Head/Neck)'],
    MRI: ['MRI Brain', 'MRI Spine (Cervical)', 'MRI Spine (Thoracic)', 'MRI Spine (Lumbar)', 'MRI Knee', 'MRI Shoulder', 'MRI Abdomen', 'MRI Chest'],
    Ultrasound: ['Abdominal Ultrasound', 'Renal Ultrasound', 'Pelvic Ultrasound', 'OB Ultrasound', 'Thyroid Ultrasound', 'Carotid Ultrasound', 'Echocardiogram (TTE)', 'Echocardiogram (TEE)', 'Doppler Ultrasound (Lower Extremity)', 'Doppler Ultrasound (Upper Extremity)'],
    'Nuclear Medicine': ['V/Q Scan', 'Thyroid Uptake/Scan', 'Bone Scan', 'PET/CT Scan', 'Myocardial Perfusion Scan (MUGA)', 'HIDA Scan'],
    Fluoroscopy: ['Upper GI Series', 'Barium Enema', 'IVP (Intravenous Pyelogram)', 'Myelogram', 'Arthrogram'],
    Mammography: ['Screening Mammogram', 'Diagnostic Mammogram', 'Tomosynthesis (3D Mammogram)'],
    Interventional: ['Angiography', 'Arteriography', 'Venography', 'Biopsy (Image-Guided)', 'Drainage (Image-Guided)'],
  },
  procedures: {
    Cardiac: ['Echocardiogram (TTE)', 'Echocardiogram (TEE)', 'Stress Test', 'Holter Monitor', 'Cardiac Catheterization', 'Cardioversion', 'Pacemaker Insertion', 'Ablation'],
    Pulmonary: ['Pulmonary Function Test (PFT)', 'Bronchoscopy', 'Thoracentesis', 'Chest Tube Insertion', 'Sleep Study (Polysomnography)'],
    Gastrointestinal: ['Upper Endoscopy (EGD)', 'Colonoscopy', 'Sigmoidoscopy', 'ERCP', 'PEG Tube Placement', 'Paracentesis'],
    Neurological: ['Lumbar Puncture (LP)', 'EEG', 'EMG/Nerve Conduction Study', 'Myelogram', 'Stereotactic Biopsy'],
    Orthopedic: ['Joint Aspiration', 'Arthroscopy', 'Fracture Fixation', 'Joint Replacement', 'Spinal Injection (Epidural)', 'Trigger Point Injection'],
    'Renal/Urologic': ['Cystoscopy', 'Nephrostomy Tube Placement', 'Dialysis Access Creation', 'Ureteral Stent Placement', 'Prostate Biopsy'],
    Dermatologic: ['Skin Biopsy (Shave)', 'Skin Biopsy (Punch)', 'Skin Biopsy (Excisional)', 'Cryotherapy', 'Mohs Surgery'],
    'General Surgery': ['Central Line Placement', 'Arterial Line Placement', 'Chest Tube Placement', 'Laparoscopy', 'Appendectomy', 'Cholecystectomy', 'Hernia Repair', 'Biopsy (Fine Needle Aspiration)', 'Abscess I&D'],
    Ophthalmologic: ['Dilated Eye Exam', 'Tonometry', 'Visual Field Test', 'OCT (Optical Coherence Tomography)', 'Fluorescein Angiography', 'Cataract Surgery', 'LASIK'],
  },
  studies: {
    Cardiology: STUDY_OPTIONS,
    Neurology: ['EEG', 'EMG/Nerve Conduction Study', 'Evoked Potentials', 'Sleep Study (Polysomnography)'],
    Pulmonology: ['Pulmonary Function Test (PFT)', 'Bronchoscopy', 'Sleep Study'],
    Ophthalmology: ['Dilated Eye Exam', 'OCT', 'Visual Field Test', 'Fluorescein Angiography', 'Gonioscopy'],
    Vascular: ['ABI (Ankle-Brachial Index)', 'Duplex Ultrasound', 'Pulse Volume Recording'],
  },
};

// Find the category that contains a given problem name.
export function problemCategory(name: string): string {
  for (const [cat, items] of Object.entries(PROBLEM_CATEGORIES)) {
    if (items.includes(name)) return cat;
  }
  return 'Other';
}

// Find the category for an order name within a given order type.
export function orderCategory(type: string, name: string): string | null {
  const typeCategories = ORDER_NAME_OPTIONS[type] || ORDER_NAME_OPTIONS.labs;
  for (const [cat, items] of Object.entries(typeCategories)) {
    if (items.includes(name)) return cat;
  }
  return null;
}
