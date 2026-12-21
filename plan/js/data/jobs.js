// VA nurse benefits and Twin Cities / Rochester employers. Public facts only.
window.REF = window.REF || {};

REF.vaNurseInfo = { title: 'VA nurse benefits (Title 38)', asOf: '2026-12-20',
  source: 'https://vacareers.va.gov/employment-benefits/' };

// Each: what it is, why it matters for you, how to get the most from it.
REF.vaNurseBenefits = [
  { g: 'Pay', t: 'Grade and step pay', what: 'A nurse board sets your grade (Nurse I, II, III) and step from your degree and experience. Steps go up about every 1 to 3 years, and the whole table rises most Januarys.',
    max: 'Ask the board to count your military medical and leadership experience. Moving from Nurse I to Nurse II usually takes about 1 to 2 years with a BSN, so ask your manager for a promotion plan at hiring.' },
  { g: 'Pay', t: 'Shift and weekend extras', what: 'Evening and night shifts pay 10% more. Saturday and Sunday shifts pay 25% more. Holidays pay double, and overtime pays 1.5 times.',
    max: 'Weekend nights stack both extras. Even one weekend night every pay period adds a few thousand dollars a year.' },
  { g: 'Pay', t: 'Hiring and retention bonuses', what: 'Hard-to-fill units can offer a recruitment bonus (often several thousand dollars for a service agreement) or a relocation bonus.',
    max: 'Ask HR before you accept: "Is a recruitment or relocation incentive authorized for this job?" It must be approved before your start date.' },
  { g: 'Time off', t: '26 days of vacation from day one', what: 'Title 38 nurses earn 8 hours of annual leave every pay period, which is 26 days a year from the start. You also get 13 days of sick leave and 11 federal holidays.',
    max: 'You can carry up to 30 days into the next year. Sick leave never expires, and unused sick leave adds time to your FERS pension.' },
  { g: 'Time off', t: 'Paid parental leave', what: '12 weeks of paid leave after the birth, adoption or foster placement of a child (after 12 months of federal service).', max: 'Plan ahead with HR; it is used within a year of the event.' },
  { g: 'Retirement', t: 'FERS pension', what: 'A second pension on top of your Army retirement: 1% of your high-3 pay for each year at VA (1.1% if you retire at 62 or older with 20 years). New hires pay 4.4% of pay.',
    max: 'Years count from your VA start date. Your military years already pay your Army retirement, so they can only count toward FERS if you give up that retired pay. Stay at least 5 years to be vested.' },
  { g: 'Retirement', t: 'Thrift Savings Plan (TSP) match', what: 'VA puts in 1% automatically, then matches your contributions up to a total of 5%. You keep your current TSP account and add to it.',
    max: 'Put in at least 5% from day one so you get the full match. That is free money, about $4,500 a year on a Nurse I salary.' },
  { g: 'Health', t: 'FEHB health insurance', what: 'Federal health plans, with the government paying about 72% of the premium. Dental and vision are separate (FEDVIP). Some plans come with an HSA.',
    max: 'As an Army retiree you also have TRICARE. You may save money by skipping FEHB and using TRICARE Select, or by choosing a cheap FEHB HSA plan. The Insurance page compares them.' },
  { g: 'Health', t: 'Life insurance (FEGLI)', what: 'Basic coverage of about one year of pay plus $2,000. The government pays about a third of the basic cost.', max: 'Compare FEGLI with VGLI, VALife and term life before you add extra coverage.' },
  { g: 'Education', t: 'Education Debt Reduction Program (EDRP)', what: 'Pays down student loans: up to $200,000 total, at up to $40,000 a year, for hard-to-fill jobs.',
    max: 'Look for "EDRP authorized" in job titles; several Minnesota postings already say this. Get it in writing before you accept. It pays on loans, so it works best if the DNP uses federal loans.' },
  { g: 'Education', t: 'Employee Incentive Scholarship Program (EISP)', what: 'Pays tuition and fees for VA employees earning degrees like the DNP, in return for a service commitment at VA.',
    max: 'The best fit for your PMHNP plan. Apply after you start at VA and ask the Nurse Education office about yearly deadlines. You can combine it with VR&E only if they don\'t pay for the same costs.' },
  { g: 'Education', t: 'Public Service Loan Forgiveness (PSLF)', what: 'After 120 qualifying payments while you work for the government, your remaining federal student loans are forgiven.',
    max: 'VA counts as qualifying work. Use an income-driven repayment plan and certify your employment every year.' },
  { g: 'Work life', t: 'Transition to Practice (TTP) residency', what: 'A 12-month paid residency for new RNs with a preceptor, classes and rotations.', max: 'Ask whether Minneapolis has a TTP opening near your graduation date. It is the easiest way for a new grad to get in.' },
  { g: 'Work life', t: 'Child care subsidy', what: 'Helps pay licensed child care for lower-income VA employees.', max: 'Only matters if you have kids later.' },
  { g: 'Work life', t: 'Malpractice coverage and one license', what: 'Federal coverage protects you for work done in your VA job. One active RN license from any state lets you work at any VA.',
    max: 'Keep your Minnesota license. You can move to a VA in another state without a new license.' },
  { g: 'Work life', t: 'Veterans preference and your military time', what: 'Veterans preference applies to VA nurse hiring. Your Army leadership counts as "experience" in your grade and step review.',
    max: 'Send your DD 214, VA rating letter and a resume that spells out your leadership roles in civilian terms.' }
];

// Twin Cities metro and Rochester. Union = which contract covers staff RNs.
REF.civEmployers = { title: 'Twin Cities and Rochester nurse employers', asOf: '2026-12-20', source: 'Employer job postings and Minnesota Nurses Association', list: [
  { n: 'Allina Health (Abbott Northwestern, United, Mercy, Unity and others)', area: 'Twin Cities', union: 'MNA', pay: '$40.68–$63.77 an hour base. A new grad with a BSN at the metro hospitals starts at $46.20.', payLo: 40.68, payHi: 63.77, newgrad: 46.20, src: 'Allina RN New Grad posting, Aug 2026',
    benefits: 'Medical, dental, PTO, retirement savings, life and disability, tuition reimbursement, student loan PSLF help.', ng: 'New grad postings open several times a year.', link: 'https://www.allinahealth.org/careers' },
  { n: 'M Health Fairview (University, Southdale, St. Joseph\'s, St. John\'s and others)', area: 'Twin Cities', union: 'MNA', pay: 'Under the same MNA metro contract as Allina (10% raises over 2025–2028). Check each posting for the exact range.', src: 'MNA 2025 contract summary',
    benefits: 'Medical, dental, PTO, retirement, tuition help.', ng: 'Many "new grads welcome" float and med-surg jobs, plus a new grad residency.', link: 'https://jobs.fairview.org/' },
  { n: 'Children\'s Minnesota', area: 'Twin Cities', union: 'MNA', pay: 'Same MNA metro contract.', src: 'MNA 2025 contract summary', benefits: 'Medical, dental, PTO, retirement, tuition help.', ng: 'Pediatric residency for new grads.', link: 'https://www.childrensmn.org/careers/' },
  { n: 'HealthPartners Methodist (St. Louis Park)', area: 'Twin Cities', union: 'MNA', pay: 'Same MNA metro contract.', src: 'MNA 2025 contract summary', benefits: 'Medical, dental, PTO, retirement, tuition help.', ng: 'Ask about the HealthPartners nurse residency.', link: 'https://www.healthpartners.com/careers/' },
  { n: 'Regions Hospital (St. Paul, HealthPartners)', area: 'Twin Cities', union: 'MNA', pay: 'Check each posting. Regions has its own MNA contract.', src: 'HealthPartners careers', benefits: 'Medical, dental, PTO, retirement, tuition help.', ng: 'Level I trauma center with new grad openings.', link: 'https://www.healthpartners.com/careers/regions/departments/nursing/' },
  { n: 'Hennepin Healthcare (HCMC, Minneapolis)', area: 'Twin Cities', union: 'MNA', pay: '$36.70–$69.38 an hour (staff RN posting).', payLo: 36.70, payHi: 69.38, src: 'Hennepin ED RN posting, Apr 2026',
    benefits: 'Medical, dental, vision, life and disability, retirement (public pension, PERA), PTO, tuition and certification payback.', ng: 'Level I trauma and a strong psych unit. PERA pension counts as public service for PSLF.', link: 'https://www.hennepinhealthcare.org/careers/' },
  { n: 'North Memorial (Robbinsdale, Maple Grove)', area: 'Twin Cities', union: 'MNA', pay: 'Check each posting. North Memorial has its own MNA contract.', src: 'North Memorial careers', benefits: 'Medical, dental, PTO, retirement.', ng: 'Ask about new grad openings.', link: 'https://northmemorial.com/careers/' },
  { n: 'Minneapolis VA Health Care System', area: 'Twin Cities', union: 'Federal, no union contract now (VA ended most in Aug 2025)', pay: 'Nurse I $90,469 a year at step 1 ($43.50 an hour), before the 10% to 25% shift extras.', payLo: 43.50, payHi: 57.85, newgrad: 43.50, src: 'VA Nurse pay table 2026, station 618',
    benefits: 'See the VA nurse page: 26 vacation days, FERS pension, TSP match, EDRP, EISP.', ng: 'Transition to Practice residency for new RNs.', link: 'https://www.usajobs.gov/search/results/?l=Minneapolis%2C%20Minnesota&j=0610' },
  { n: 'Mayo Clinic (Rochester)', area: 'Rochester', union: 'Not union', pay: '$43.84–$66.84 an hour (staff RN posting).', payLo: 43.84, payHi: 66.84, src: 'Mayo RN Mood Disorders posting, Sep 2026',
    benefits: 'Medical (several plans), dental, vision, HSA and FSA, a pension plus 403(b) match, tuition reimbursement, relocation help.', ng: 'New grads apply through the Nurse Residency Program posting, not regular RN jobs. Mood Disorders and psych units fit your PMHNP goal.', link: 'https://jobs.mayoclinic.org/' }
] };

REF.perDiem = { title: 'Per diem and shift apps (Minnesota)', asOf: '2026-12-20', source: 'Company websites', list: [
  { n: 'Hospital casual pools (Allina, Fairview, Hennepin, Mayo)', how: 'Casual or PRN RN jobs posted on each hospital\'s site.', ng: 'Usually want 1 year of experience. Ask your unit about going casual after your first year.', link: 'https://www.allinahealth.org/careers' },
  { n: 'CareRev', how: 'App that books single hospital shifts in Minnesota (for example, ER shifts in Maple Grove).', ng: 'Most hospital shifts want 1 year of recent acute experience.', link: 'https://www.carerev.com/locations/mn' },
  { n: 'Nursa', how: 'App for per diem RN shifts in Minneapolis-area hospitals and nursing homes.', ng: 'Some nursing-home shifts take newer RNs.', link: 'https://nursa.com/rn/registered-nurse-per-diem-prn-minneapolis-mn' },
  { n: 'IntelyCare', how: 'App for per diem shifts, mostly at nursing homes and assisted living.', ng: 'Often the easiest per diem option for a new RN.', link: 'https://www.intelycare.com/' },
  { n: 'AMN Healthcare per diem', how: 'Large staffing agency with per diem RN jobs in Minneapolis, St. Paul and nearby.', ng: 'Usually 1 year minimum.', link: 'https://www.amnhealthcare.com/careers/nursing/apply/per-diem-registered-nurse-nursing-jobs-in-minnesota/' },
  { n: 'Vivian (job board)', how: 'Lists per diem RN jobs across Minnesota with pay shown up front.', ng: 'Filter for "new grad".', link: 'https://vivian.com/nursing/per-diem/minnesota/' }
] };

// Approximate average effective property tax rate by state (% of home value per year).
// Used only as a starting point for the home budget; change it on the page.
REF.propTax = { asOf: '2024-12-31', source: 'U.S. Census Bureau American Community Survey (median tax ÷ median home value), rounded', rows: {
  AL:.38,AK:1.0,AZ:.52,AR:.57,CA:.71,CO:.49,CT:1.7,DE:.52,DC:.57,FL:.79,GA:.83,HI:.27,ID:.56,IL:1.95,IN:.75,IA:1.43,KS:1.27,KY:.77,LA:.51,ME:1.0,
  MD:.99,MA:1.04,MI:1.24,MN:1.02,MS:.67,MO:.88,MT:.69,NE:1.5,NV:.5,NH:1.6,NJ:2.08,NM:.67,NY:1.43,NC:.73,ND:.95,OH:1.4,OK:.82,OR:.83,PA:1.38,RI:1.25,
  SC:.51,SD:1.1,TN:.56,TX:1.58,UT:.52,VT:1.65,VA:.8,WA:.8,WV:.55,WI:1.51,WY:.55 } };
