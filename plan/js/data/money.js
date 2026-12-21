// Public numbers for the money pages: TRICARE costs, IRS limits, life
// insurance rules and the common-budget checklist. No personal data here.
window.REF = window.REF || {};

REF.tricare = { title: 'TRICARE retiree costs (2027)', asOf: '2026-11-07',
  source: 'https://www.fedtools.com/blog/tricare-2027-costs (from the TRICARE 2027 cost tables)',
  // You joined in 2004, so you are Group A. Group B shown for comparison.
  plans: [
    { id: 'primeA', name: 'TRICARE Prime (Group A)', fee: 396, ded: 0, cap: 3000, pcp: 27, spec: 41, urgent: 41, er: 82, note: 'Needs a Prime service area and a primary care manager. Referrals for specialists.' },
    { id: 'selectA', name: 'TRICARE Select (Group A)', fee: 193.92, ded: 150, cap: 4538, pcp: 40, spec: 52, urgent: 40, er: 143, note: 'See any TRICARE-authorized doctor, no referrals. Cheapest fee.' },
    { id: 'primeB', name: 'TRICARE Prime (Group B)', fee: 480, ded: 0, cap: 4802, pcp: 27, spec: 41, urgent: 41, er: 82, note: 'Only for people who joined in 2018 or later. Shown for comparison.' }
  ],
  rx: { retailGeneric: 16, retailBrand: 48, mailGeneric: 14, mailBrand: 44 },
  rules: [
    'Retiring is a qualifying life event: you have 90 days after your retirement date to enroll in Prime or Select. Miss it and you wait for open season (Nov to Dec).',
    'Fees are charged per year and can be paid monthly from your retired pay.',
    'TRICARE dental for retirees ended at the end of 2018. Retiree dental and vision are through FEDVIP (benefeds.gov), which you pick within 60 days of retiring or at open season.',
    'TRICARE is not a high-deductible plan, so while you are on TRICARE you cannot put money in an HSA.'
  ]
};

REF.vaHealth = { title: 'VA health care by rating', asOf: '2026-12-20', source: 'https://www.va.gov/health-care/eligibility/priority-groups/',
  groups: [
    { min: 50, pg: 1, text: 'Priority Group 1: no copays for any care or medicine, plus free dental only if 100% or a dental condition is rated.' },
    { min: 30, pg: 2, text: 'Priority Group 2: no copays for service-connected care. Small copays for other care and drugs.' },
    { min: 10, pg: 3, text: 'Priority Group 3: no copays for service-connected care. Small copays for other care and drugs.' },
    { min: 0, pg: 5, text: 'Priority Group 5 to 8: depends on income. Your Iraq tour (2007 to 2008) means you can enroll under the PACT Act no matter your income, and combat veterans get free care for conditions tied to that service for 10 years after leaving.' }
  ],
  hsa: 'Care at VA for a service-connected rating does not block an HSA. Care at VA for other things in the last 3 months does, unless you have a disability rating (since 2016 a rated veteran keeps HSA eligibility).'
};

REF.limits = { title: 'IRS limits for 2027 (TSP, IRA, HSA, FSA)', asOf: '2026-11-15',
  source: 'https://www.fedtools.com/blog/2027-limits-federal-employees-tsp-ira-hsa-fsa-one-table (IRS Rev. Proc. 26-24 for HSA)',
  tsp: 25500, tspCatchUp50: 8500, ira: 7500, hsaSelf: 4500, hsaFamily: 9000, hsaCatchUp55: 1000, hdhpMinDed: 1750, fsa: 3500,
  tspFunds: [
    { id: 'G', name: 'G Fund', what: 'Government bonds. Never loses money but grows slowly (about 4%).', risk: 1 },
    { id: 'F', name: 'F Fund', what: 'Bond index. Small ups and downs.', risk: 2 },
    { id: 'C', name: 'C Fund', what: 'S&P 500 stocks. Grows most over 10+ years, drops in bad years.', risk: 4 },
    { id: 'S', name: 'S Fund', what: 'Small and mid-size U.S. companies. Bigger swings than C.', risk: 5 },
    { id: 'I', name: 'I Fund', what: 'Stocks outside the U.S.', risk: 4 },
    { id: 'L', name: 'L Funds', what: 'A ready-made mix that gets safer as its year gets close. Pick the year you plan to draw the money.', risk: 3 }
  ]
};

REF.life = { title: 'Life insurance rules for veterans', asOf: '2026-12-20', source: 'https://www.va.gov/life-insurance/',
  options: [
    { id: 'sgli', t: 'SGLI (now)', what: 'Your current coverage while on AGR orders. It keeps you covered for 120 days after you retire, free.' },
    { id: 'vgli', t: 'VGLI', what: 'Turns SGLI into lifelong term coverage, up to the amount you had. No health questions if you apply within 240 days of retiring; you can still apply up to 1 year and 120 days with health questions. Price rises every 5 years of age.', max: 'Compare the price with a private 20-year term policy first. At your age, if healthy, private term is often cheaper for the same amount.' },
    { id: 'valife', t: 'VALife', what: 'Whole life for any veteran with a service-connected rating (even 0%) under age 81. Up to $40,000, no health questions. Full payout after 2 years.', max: 'Good for final costs and it never expires. Apply after your rating comes in.' },
    { id: 'fegli', t: 'FEGLI (VA nurse)', what: 'Basic coverage is your pay rounded up plus $2,000. Ends or gets expensive when you leave federal work, unless you keep it into retirement after 5 years.', max: 'Take Basic. Skip the Option B multiples unless private term costs more.' },
    { id: 'term', t: 'Private term life', what: 'A set amount for 10, 20 or 30 years. Cheapest per dollar if you are healthy.', max: 'Single with no kids: you mostly need enough to pay final costs and debts so nobody else is stuck with them.' }
  ]
};

REF.saveTips = { title: 'Insurance savings tips', asOf: '2026-12-20', source: 'General guidance, not quotes',
  auto: [
    ['Bundle auto and home with one company', 'often 10 to 20% off both'],
    ['Raise your deductible from $500 to $1,000', 'often 10 to 15% off'],
    ['Ask about military and veteran discounts', 'USAA, Geico, Farmers and others'],
    ['Drop collision on a car worth less than about 10 times the yearly collision cost', 'varies'],
    ['Pay for 6 or 12 months at once, autopay and paperless', 'a few percent'],
    ['Low-mileage or driving-app discount after you retire and stop commuting', 'often 5 to 30%'],
    ['Shop 3 quotes every year at renewal', 'varies']
  ],
  home: [
    ['Raise the wind and hail deductible', 'often the biggest single cut in Minnesota'],
    ['Smart leak sensors, monitored smoke alarms, new roof', 'a few percent each'],
    ['Make sure dwelling coverage matches rebuild cost, not market value', 'avoid paying for land'],
    ['Claim-free discount: keep small repairs out of claims', 'varies'],
    ['Ask about a disabled veteran or retiree discount', 'varies by company']
  ]
};

// Common budget categories that people most often forget. "match" words find
// rows you already have.
REF.budgetChecklist = [
  { g: 'Housing', items: [['Mortgage or rent', 'mortgage|rent|pennymac'], ['Property tax (if not in escrow)', 'property tax'], ['Home insurance (if not in escrow)', 'home ins|homeowner'], ['Home repairs set-aside (1% of value a year)', 'repair|maint'], ['HOA or association dues', 'hoa|association'], ['Lawn, snow and yard', 'lawn|snow|yard|deere']] },
  { g: 'Utilities', items: [['Electric', 'xcel|electric'], ['Gas / heat', 'gas|centerpoint|heat'], ['Water, sewer and trash', 'water|sewer|trash|waste|city of'], ['Internet', 'comcast|xfinity|internet'], ['Phone', 'verizon|phone|t-mobile|at&t']] },
  { g: 'Transportation', items: [['Car payment', 'rivian|bridgecrest|car loan|auto loan'], ['Car insurance', 'auto ins|geico|progressive|usaa|national general|car ins'], ['Gas or charging', 'fuel|gas station|charging|holiday|speedway'], ['Car repairs and tires', 'repair|tire|service'], ['Tabs and registration', 'driver|tabs|registration|dvs'], ['Parking and tolls', 'parking|toll']] },
  { g: 'Food', items: [['Groceries', 'hy-vee|cub|aldi|grocery|costco|target|walmart'], ['Eating out and delivery', 'doordash|uber eats|restaurant|grubhub'], ['Coffee', 'starbucks|caribou|coffee']] },
  { g: 'Health', items: [['Health insurance premium (TRICARE after retirement)', 'tricare|health ins|fehb'], ['Dental and vision', 'dental|vision|fedvip'], ['Copays and prescriptions', 'pharmacy|cvs|walgreens|copay'], ['Gym', 'gym|fitness'], ['Counseling or therapy', 'therapy|counsel']] },
  { g: 'Debt', items: [['Credit card payments', 'capital one|apple card|card payment'], ['Personal loans', 'upstart|loan'], ['Buy now, pay later', 'affirm|klarna|afterpay'], ['Student loans', 'student|nelnet|mohela']] },
  { g: 'Insurance', items: [['Life insurance', 'life ins|vgli|sgli|valife'], ['Pet insurance', 'trupanion|pet ins'], ['Umbrella policy', 'umbrella']] },
  { g: 'Personal', items: [['Clothes and uniforms', 'clothing|uniform|old navy'], ['Haircuts and personal care', 'hair|barber|salon'], ['Subscriptions and streaming', 'netflix|hulu|spotify|apple|amazon prime|disney|youtube'], ['Hobbies', 'hobby|xtool'], ['Gifts and holidays', 'gift|christmas'], ['Giving and church', 'giving|donat|church|tithe']] },
  { g: 'Pets', items: [['Pet food and supplies', 'chewy|petco|pet supplies'], ['Vet visits', 'vet|animal hosp']] },
  { g: 'School and work', items: [['Tuition and fees', 'herzing|tuition'], ['Books and supplies', 'book|supplies'], ['Licensing and NCLEX', 'nclex|license|pearson|board of nursing'], ['Nursing shoes, scrubs, stethoscope', 'scrubs|stethoscope|uniform']] },
  { g: 'Savings', items: [['Emergency fund deposit', 'emergency|savings'], ['Retirement (TSP, IRA)', 'tsp|ira|retire'], ['Sinking fund for big yearly bills', 'sinking'], ['Travel and vacation', 'travel|vacation|airline|hotel']] },
  { g: 'Taxes and fees', items: [['Taxes owed at filing (if under-withheld)', 'irs|tax'], ['Bank and account fees', 'fee'], ['Tax prep', 'turbotax|h&r|tax prep']] }
];
