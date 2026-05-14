/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface TestField {
  name: string;
  unit: string;
  normalRange: string;
  min?: number;
  max?: number;
  expected?: string;
}

export interface TestTemplate {
  id: string;
  name: string;
  category: string;
  fields: TestField[];
}

export const TEST_TEMPLATES: TestTemplate[] = [
  {
    id: 'cbc',
    name: 'Complete Blood Count (CBC)',
    category: 'Hematology',
    fields: [
      { name: 'Hemoglobin (Hb)', unit: 'g/dL', normalRange: '13.0 - 17.0', min: 13.0, max: 17.0 },
      { name: 'Total Leucocyte Count (TLC)', unit: '/cmm', normalRange: '4000 - 11000', min: 4000, max: 11000 },
      { name: 'Platelet Count', unit: 'lakh/cmm', normalRange: '1.5 - 4.5', min: 1.5, max: 4.5 },
      { name: 'RBC Count', unit: 'million/cmm', normalRange: '4.5 - 5.5', min: 4.5, max: 5.5 },
      { name: 'MCV', unit: 'fL', normalRange: '80 - 100', min: 80, max: 100 },
      { name: 'MCH', unit: 'pg', normalRange: '27 - 32', min: 27, max: 32 },
    ]
  },
  {
    id: 'glucose',
    name: 'Blood Glucose (Fasting/Random)',
    category: 'Diabetology',
    fields: [
      { name: 'Blood Sugar (Fasting)', unit: 'mg/dL', normalRange: '70 - 110', min: 70, max: 110 },
      { name: 'Blood Sugar (Random)', unit: 'mg/dL', normalRange: '80 - 140', min: 80, max: 140 },
    ]
  },
  {
    id: 'lipid',
    name: 'Lipid Profile',
    category: 'Biochemistry',
    fields: [
      { name: 'Total Cholesterol', unit: 'mg/dL', normalRange: '< 200', max: 200 },
      { name: 'Triglycerides', unit: 'mg/dL', normalRange: '< 150', max: 150 },
      { name: 'HDL Cholesterol', unit: 'mg/dL', normalRange: '40 - 60', min: 40, max: 60 },
      { name: 'LDL Cholesterol', unit: 'mg/dL', normalRange: '< 100', max: 100 },
    ]
  },
  {
    id: 'lft',
    name: 'Liver Function Test (LFT)',
    category: 'Biochemistry',
    fields: [
      { name: 'Bilirubin (Total)', unit: 'mg/dL', normalRange: '0.2 - 1.2', min: 0.2, max: 1.2 },
      { name: 'SGOT (AST)', unit: 'U/L', normalRange: '< 40', max: 40 },
      { name: 'SGPT (ALT)', unit: 'U/L', normalRange: '< 40', max: 40 },
      { name: 'Alkaline Phosphatase', unit: 'U/L', normalRange: '44 - 147', min: 44, max: 147 },
      { name: 'Total Protein', unit: 'g/dL', normalRange: '6.0 - 8.3', min: 6.0, max: 8.3 },
    ]
  },
  {
    id: 'rft',
    name: 'Renal Function Test (RFT)',
    category: 'Biochemistry',
    fields: [
      { name: 'Urea', unit: 'mg/dL', normalRange: '10 - 50', min: 10, max: 50 },
      { name: 'Creatinine', unit: 'mg/dL', normalRange: '0.6 - 1.2', min: 0.6, max: 1.2 },
      { name: 'Uric Acid', unit: 'mg/dL', normalRange: '3.5 - 7.2', min: 3.5, max: 7.2 },
    ]
  },
  {
    id: 'thyroid',
    name: 'Thyroid Profile',
    category: 'Hormones',
    fields: [
      { name: 'T3 (Total)', unit: 'ng/dL', normalRange: '80 - 200', min: 80, max: 200 },
      { name: 'T4 (Total)', unit: 'µg/dL', normalRange: '5.1 - 14.1', min: 5.1, max: 14.1 },
      { name: 'TSH', unit: 'µIU/mL', normalRange: '0.27 - 4.2', min: 0.27, max: 4.2 },
    ]
  },
  {
    id: 'urine',
    name: 'Urine Routine Examination',
    category: 'Clinical Pathology',
    fields: [
      { name: 'Color', unit: '-', normalRange: 'Pale Yellow', expected: 'Pale Yellow' },
      { name: 'Reaction (PH)', unit: '-', normalRange: '4.5 - 8.0', min: 4.5, max: 8.0 },
      { name: 'Specific Gravity', unit: '-', normalRange: '1.005 - 1.030', min: 1.005, max: 1.030 },
      { name: 'Sugar', unit: '-', normalRange: 'Nil', expected: 'Nil' },
      { name: 'Albumin', unit: '-', normalRange: 'Nil', expected: 'Nil' },
      { name: 'Pus Cells', unit: '/hpf', normalRange: '0 - 5', max: 5 },
    ]
  },
  {
    id: 'hba1c',
    name: 'HbA1c (Glycosylated Hemoglobin)',
    category: 'Diabetology',
    fields: [
      { name: 'HbA1c', unit: '%', normalRange: '4.0 - 5.6 (Normal)', min: 4.0, max: 5.6 },
      { name: 'Estimated Avg Glucose', unit: 'mg/dL', normalRange: '-' },
    ]
  },
  {
    id: 'malaria',
    name: 'Malaria Test (MP)',
    category: 'Serology',
    fields: [
      { name: 'P. falciparum', unit: '-', normalRange: 'Negative', expected: 'Negative' },
      { name: 'P. vivax', unit: '-', normalRange: 'Negative', expected: 'Negative' },
    ]
  },
  {
    id: 'typhoid',
    name: 'Widal (Typhoid)',
    category: 'Serology',
    fields: [
      { name: 'S. Typhi O', unit: 'Titre', normalRange: '< 1:80' },
      { name: 'S. Typhi H', unit: 'Titre', normalRange: '< 1:80' },
    ]
  },
  {
    id: 'dengue',
    name: 'Dengue Duo (NS1/IgM/IgG)',
    category: 'Serology',
    fields: [
      { name: 'Dengue NS1 Antigen', unit: '-', normalRange: 'Non-Reactive', expected: 'Non-Reactive' },
      { name: 'Dengue IgM Antibody', unit: '-', normalRange: 'Non-Reactive', expected: 'Non-Reactive' },
      { name: 'Dengue IgG Antibody', unit: '-', normalRange: 'Non-Reactive', expected: 'Non-Reactive' },
    ]
  },
  {
    id: 'electrolytes',
    name: 'Serum Electrolytes',
    category: 'Biochemistry',
    fields: [
      { name: 'Sodium', unit: 'mmol/L', normalRange: '135 - 145', min: 135, max: 145 },
      { name: 'Potassium', unit: 'mmol/L', normalRange: '3.5 - 5.5', min: 3.5, max: 5.5 },
      { name: 'Chloride', unit: 'mmol/L', normalRange: '96 - 106', min: 96, max: 106 },
    ]
  },
  {
    id: 'vitd',
    name: 'Vitamin D (25-OH)',
    category: 'Biochemistry',
    fields: [
      { name: 'Vitamin D Total', unit: 'ng/mL', normalRange: '30 - 100 (Sufficient)', min: 30, max: 100 },
    ]
  },
  {
    id: 'vitb12',
    name: 'Vitamin B12',
    category: 'Biochemistry',
    fields: [
      { name: 'Vitamin B12', unit: 'pg/mL', normalRange: '200 - 900', min: 200, max: 900 },
    ]
  },
  {
    id: 'calcium',
    name: 'Serum Calcium',
    category: 'Biochemistry',
    fields: [
      { name: 'Total Calcium', unit: 'mg/dL', normalRange: '8.5 - 10.5', min: 8.5, max: 10.5 },
      { name: 'Ionic Calcium', unit: 'mg/dL', normalRange: '4.5 - 5.6', min: 4.5, max: 5.6 },
    ]
  }
];

export const LAB_INFO = {
  name: "QuickLab Diagnostics",
  tagline: "Quality Care, Trusted Results",
  address: "Main Clinic Road, Sector 12, City Center",
  contact: "+92 300 1234567 | info@quicklab.com",
  web: "www.quicklab.com",
  logo: "",
  showSignature: true
};
