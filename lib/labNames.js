// Single source of truth for lab-test name matching.
//
// VALID_LAB_NAMES is the canonical set of lab names the app recognizes (used
// by the EHR import to decide which parsed lines are real labs).
// LAB_NAME_ALIASES maps common shorthand/variant spellings to their canonical
// form so that a student-ordered "CBC" matches an admin's shared "CBC".

const VALID_LAB_NAMES = new Set([
  'CBC with Differential', 'CBC', 'White Blood Cell Count', 'WBC', 'Red Blood Cell Count', 'RBC', 'Hemoglobin', 'Hgb', 'Hgb/Hct', 'Hematocrit', 'Hct', 'Platelet Count', 'Platelets', 'Pit', 'Plt', 'MCV', 'MCH', 'MCHC', 'RDW', 'Reticulocyte Count', 'Peripheral Smear', 'ESR', 'CRP', 'Ferritin', 'Iron Studies', 'Total Iron Binding Capacity', 'TIBC', 'Transferrin Saturation', 'Vitamin B12', 'Folate', 'INR', 'PT/INR', 'Partial Thromboplastin Time (PTT)', 'Prothrombin Time (PT)', 'Thrombin Time', 'D-dimer', 'Fibrin Degradation Products', 'Fibrinogen', 'Hemoglobin A1c', 'HbA1c', 'ABORH Type', 'Direct Coombs', 'Indirect Coombs', 'Haptoglobin', 'LDH', 'Bleeding Time', 'Clotting Time',
  'Sodium (Na+)', 'Na', 'Potassium (K+)', 'K', 'Chloride (Cl-)', 'Cl', 'Bicarbonate (HCO3-)', 'CO2', 'BMP (Basic Metabolic Panel)', 'BMP', 'CMP (Comprehensive Metabolic Panel)', 'CMP', 'Liver Function Panel', 'LFTs', 'Electrolyte Panel', 'Renal Function Panel', 'Urea Nitrogen (BUN)', 'BUN', 'Creatinine', 'Cr', 'Glucose', 'Glu', 'AST (SGOT)', 'AST', 'ALT (SGPT)', 'ALT', 'Alkaline Phosphatase', 'Alk Phos', 'GGT', 'Total Bilirubin', 'Direct Bilirubin', 'Indirect Bilirubin', 'Albumin', 'Total Protein', 'Lipase', 'Amylase', 'Calcium', 'Ca', 'Phosphorus', 'Magnesium', 'Mag', 'Lipid Panel', 'Total Cholesterol', 'HDL Cholesterol', 'LDL Cholesterol', 'Triglycerides', 'VLDL Cholesterol', 'ApoA1', 'ApoB', 'Lipoprotein(a)',
  'TSH', 'Free T4', 'Free T3', 'Total T4', 'Total T3', 'TPO Antibodies', 'Thyroglobulin Antibodies', 'Cortisol', 'ACTH', 'IGF-1', 'PTH', 'Vitamin D (25-OH)', 'Vitamin D (1,25-OH)', 'Insulin', 'C-Peptide', 'Glucagon', 'Testosterone', 'Estradiol', 'FSH', 'LH', 'Progesterone', 'Prolactin', 'DHEA-S', 'Androstenedione', 'Cortisol Binding Globulin', 'Sex Hormone Binding Globulin',
  'Urinalysis', 'UA', 'Urine Culture', 'Urine Microalbumin', '24-Hour Urine Protein', '24-Hour Urine Creatinine', 'Urine Electrolytes', 'Urine Osmolality', 'Urine Specific Gravity', 'Urine pH', 'Urine Ketones', 'Urine Glucose', 'Urine Protein', 'Urine Red Blood Cells', 'Urine White Blood Cells', 'Urine Casts', 'Urine Crystals', 'Urine Nitrites', 'Urine Leukocyte Esterase', 'Urine Bilirubin', 'Urine Urobilinogen',
  'CSF Cell Count', 'CSF Protein', 'CSF Glucose', 'CSF Culture', 'CSF VDRL', 'CSF Oligoclonal Bands', 'CSF IgG Index', 'CSF Myelin Basic Protein', 'CSF Opening Pressure', 'CSF Closing Pressure', 'CSF Lactate', 'CSF Chloride',
  'Blood Culture', 'Urine Culture', 'Throat Culture', 'Sputum Culture', 'Wound Culture', 'Stool Culture', 'CSF Culture', 'HIV Test', 'HIV Viral Load', 'HIV Genotype', 'Hepatitis A IgM', 'Hepatitis B Surface Antigen', 'Hepatitis B Surface Antibody', 'Hepatitis B Core Antibody', 'Hepatitis B DNA', 'Hepatitis C Antibody', 'Hepatitis C RNA', 'TB Test (PPD)', 'TB Quantiferon', 'TB Culture', 'COVID-19 PCR', 'COVID-19 Antigen', 'COVID-19 Antibody', 'Influenza A/B', 'RSV', 'Streptococcus Group A', 'Chlamydia', 'Gonorrhea', 'Syphilis RPR', 'Syphilis FTA-ABS'
]);

const LAB_NAME_ALIASES = {
  'cbc': 'CBC', 'cbc with differential': 'CBC', 'wbc': 'WBC', 'white blood cell count': 'WBC', 'rbc': 'RBC', 'red blood cell count': 'RBC',
  'hemoglobin': 'Hgb', 'hgb': 'Hgb', 'hgb/hct': 'Hgb', 'hematocrit': 'Hct', 'hct': 'Hct',
  'platelets': 'Platelets', 'platelet count': 'Platelets', 'pit': 'Platelets', 'plt': 'Platelets',
  'sodium (na+)': 'Na', 'na': 'Na', 'potassium (k+)': 'K', 'k': 'K', 'chloride (cl-)': 'Cl', 'cl': 'Cl',
  'bicarbonate (hco3-)': 'CO2', 'co2': 'CO2',
  'glucose': 'Glu', 'glu': 'Glu', 'bun': 'BUN', 'urea nitrogen (bun)': 'BUN',
  'creatinine': 'Cr', 'cr': 'Cr',
  'ast (sgot)': 'AST', 'ast': 'AST', 'alt (sgpt)': 'ALT', 'alt': 'ALT',
  'alkaline phosphatase': 'Alk Phos', 'alk phos': 'Alk Phos',
  'lipase': 'Lipase', 'amylase': 'Amylase', 'ldh': 'LDH',
  'calcium': 'Ca', 'ca': 'Ca', 'magnesium': 'Mag', 'mag': 'Mag',
  'inr': 'INR', 'pt/inr': 'INR', 'pt': 'PT', 'ptt': 'PTT',
  'd-dimer': 'D-dimer', 'fibrinogen': 'Fibrinogen', 'hba1c': 'HbA1c', 'hemoglobin a1c': 'HbA1c',
  'tsh': 'TSH', 'free t4': 'Free T4', 'cortisol': 'Cortisol',
  'urinalysis': 'UA', 'ua': 'UA',
  'bmp (basic metabolic panel)': 'BMP', 'bmp': 'BMP',
  'cmp (comprehensive metabolic panel)': 'CMP', 'cmp': 'CMP',
  'liver function panel': 'LFTs', 'lfts': 'LFTs',
  'lipid panel': 'Lipid Panel',
  'ferritin': 'Ferritin', 'vitamin b12': 'Vitamin B12', 'folate': 'Folate',
  'crp': 'CRP', 'esr': 'ESR',
  'blood culture': 'Blood Culture', 'urine culture': 'Urine Culture',
  'hiv test': 'HIV Test', 'aborh type': 'ABORH Type'
};

// Map a lab name to its canonical form (case-insensitive). Unknown names are
// returned trimmed but otherwise unchanged.
function normalizeLabName(name) {
  if (!name) return name;
  const lower = name.trim().toLowerCase();
  return LAB_NAME_ALIASES[lower] || name.trim();
}

module.exports = { VALID_LAB_NAMES, LAB_NAME_ALIASES, normalizeLabName };
