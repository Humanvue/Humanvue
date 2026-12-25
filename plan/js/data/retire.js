// Public rules behind the Retirement budget page. No personal data here.
window.REF = window.REF || {};

REF.socsec = { title: 'Social Security claiming ages and average benefit (2027)', asOf: '2026-10-27',
  source: 'https://www.ssa.gov/news/en/cola/factsheets/2027.html',
  avgRetired: 2170, // average retired worker, January 2027
  // Share of the age-67 amount for anyone born in 1960 or later.
  byAge: { 62: 0.70, 63: 0.75, 64: 0.80, 65: 0.8667, 66: 0.9333, 67: 1, 68: 1.08, 69: 1.16, 70: 1.24 },
  // Federal tax on benefits, single filer. These limits are not raised for inflation.
  taxBase: 25000, taxUpper: 34000,
  // Minnesota subtraction, single: full up to this income, then 10% less for each $4,000 over (2027).
  mnFull: 89210, mnStep: 4000
};

REF.fers = { title: 'VA pension (FERS) formula', asOf: '2026-12-24',
  source: 'https://www.opm.gov/retirement-center/fers-information/computation/',
  minYears: 5, age: 62, rate: 0.01, bonusRate: 0.011, bonusYears: 20
};
