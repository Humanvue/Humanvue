// Public pay tables used across the app. Every table carries its source and
// "as of" date so the Data freshness page can show how old it is.
window.REF = window.REF || {};

REF.vaComp = {
  title: 'VA disability pay (veteran alone, no dependents)',
  asOf: '2026-12-01',
  source: 'https://www.va.gov/disability/compensation-rates/veteran-rates/',
  // Monthly, tax free. Single veteran with no dependents.
  single: { 0: 0, 10: 186.92, 20: 369.50, 30: 572.36, 40: 824.49, 50: 1173.68,
            60: 1486.68, 70: 1873.55, 80: 2177.83, 90: 2447.34, 100: 4080.37 }
};

REF.vaNurse = {
  title: 'Minneapolis VA nurse pay (station 618)',
  asOf: '2026-01-11',
  source: 'https://www.va.gov/OHRM/Pay/ (Nurse-LPS-2026.xlsx, station 618)',
  steps: 12,
  // start = step 1 yearly pay, step = amount added each step
  grades: [
    { id: 'N1', group: 'RN', name: 'Nurse I (new BSN RN)', start: 90469, step: 2714 },
    { id: 'N2', group: 'RN', name: 'Nurse II (about 1 to 2 years in)', start: 106752, step: 3202 },
    { id: 'N3', group: 'RN', name: 'Nurse III (charge, specialty, MSN)', start: 116359, step: 3490 },
    { id: 'A1', group: 'APRN', name: 'APRN I (new NP)', start: 111359, step: 3340 },
    { id: 'A2', group: 'APRN', name: 'APRN II', start: 131400, step: 3942 },
    { id: 'A3', group: 'APRN', name: 'APRN III', start: 143226, step: 4296 }
  ]
};

// Simple tax tables for rough take-home estimates (single filer).
REF.tax = {
  title: 'Federal and Minnesota income tax brackets, 2027 (single)',
  asOf: '2026-12-15',
  source: 'https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts and https://www.revenue.state.mn.us/press-release/2026-12-15/minnesota-income-tax-brackets-standard-deduction-and-dependent-exemption',
  fedStd: 16600,
  fed: [[12800, .10], [52025, .12], [109125, .22], [208325, .24], [264550, .32], [661375, .35], [Infinity, .37]],
  mnStd: 15800,
  mn: [[34390, .0535], [112980, .068], [209740, .0785], [Infinity, .0985]],
  fica: 0.0765,
  note: 'Minnesota does not tax military retired pay (full subtraction since tax year 2023). VA disability pay is tax free everywhere.'
};

REF.cfrInfo = {
  title: 'VA rating schedule (38 CFR Part 4)',
  asOf: '2026-12-01',
  source: 'https://www.ecfr.gov/current/title-38/chapter-I/part-4'
};
