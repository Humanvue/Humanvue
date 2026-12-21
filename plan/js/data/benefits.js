// Veteran benefits, written in plain words. Each card says what the benefit is,
// what it means at the rating you are planning around, and how to get it.
// fit(r, me) returns a short line for "what this means for you"; r = rating %.
window.REF = window.REF || {};

REF.benefitsInfo = { title: 'Veteran benefits summaries', asOf: '2026-12-20',
  source: 'https://www.va.gov/ and https://mn.gov/mdva/' };

REF.benefits = [
  // ---------------- VA rating and disability pay ----------------
  { cat: 'rating', title: 'Your VA disability rating', what:
    'VA rates each service-connected condition from 0% to 100% using the rating schedule (38 CFR Part 4), then combines them with "VA math" into one rating, rounded to the nearest 10.',
    fit: (r) => `You are planning around ${r}%. The VA rating page shows how each condition adds in.`,
    how: 'File a Benefits Delivery at Discharge (BDD) claim 180 to 90 days before your retirement date. For 31 Jul 2027 that window is 1 Feb to 2 May 2027.',
    link: 'https://www.va.gov/disability/how-to-file-claim/when-to-file/pre-discharge-claim/' },
  { cat: 'rating', title: 'Monthly disability pay (tax free)', what:
    'VA pays every month for a rating of 10% or higher. It is not taxed by the IRS or any state and goes up each December with the cost-of-living raise.',
    fit: (r, me) => r >= 10 ? `At ${r}% you would get about ${me.money(REF.vaComp.single[r])} a month (${me.money(REF.vaComp.single[r] * 12)} a year).` : 'At 0% there is no monthly payment, but the condition is on record and health care for it is covered.',
    how: 'Payment starts the day after you retire if you file BDD or within one year of retiring.',
    link: REF.vaComp ? REF.vaComp.source : 'https://www.va.gov/disability/compensation-rates/' },
  { cat: 'rating', title: 'Keeping both retired pay and VA pay (CRDP)', what:
    'Retirees with 20 or more years and a rating of 50% or higher get full military retired pay and full VA pay. Under 50%, VA pay replaces the same dollar amount of retired pay (the "VA waiver"), but that part becomes tax free.',
    fit: (r) => r >= 50 ? `At ${r}% you keep both in full (Concurrent Retirement and Disability Pay).` : `At ${r}% your retired pay is cut by the VA amount, so total pay stays about the same but more of it is tax free. Reaching 50% adds the full VA amount on top.`,
    how: 'Automatic. DFAS and VA share the data; it can take a few months to show up.',
    link: 'https://www.dfas.mil/RetiredMilitary/disability/crdp/' },
  { cat: 'rating', title: 'VA health care', what:
    'Any service-connected rating gets free care for those conditions. Your overall rating sets your priority group and what you pay for everything else.',
    fit: (r) => r >= 50 ? `At ${r}% you are Priority Group 1: no copays for any care or medicine.` : r >= 30 ? `At ${r}% you are Priority Group 2: free care for service-connected conditions, small copays for other things.` : r >= 10 ? `At ${r}% you are Priority Group 3.` : 'At 0% you still qualify as a recent combat veteran (Iraq) and as a retiree.',
    how: 'Apply on VA.gov (form 10-10EZ). You can use VA care and TRICARE at the same time.',
    link: 'https://www.va.gov/health-care/apply-for-health-care-form-10-10ez/' },
  { cat: 'rating', title: 'Dental care', what:
    'VA covers full dental care at 100% (or for some specific dental conditions). TRICARE Retiree Dental is a separate paid plan.',
    fit: (r) => r >= 100 ? 'At 100% you get full VA dental care.' : `At ${r}% plan on TRICARE Retiree Dental or a civilian employer dental plan.`,
    how: 'Compare costs on the Insurance page (coming in Wave 3).', link: 'https://www.va.gov/health-care/about-va-health-benefits/dental-care/' },

  // ---------------- Education ----------------
  { cat: 'education', title: 'GI Bill status', what:
    'Your Post-9/11 GI Bill is used up by the BSN. Chapter 1606 (Selected Reserve) covers your last semester and ends when you retire, so neither GI Bill pays for the DNP.',
    fit: () => 'Plan the DNP around VR&E, the Minnesota GI Bill, scholarships and employer tuition help.',
    how: 'See the GI Bill switch checklist in your project files.', link: 'https://www.va.gov/education/' },
  { cat: 'education', title: 'Veteran Readiness and Employment (VR&E, Chapter 31)', what:
    'Pays tuition, books and a monthly living stipend for school that leads to a job your conditions do not block. It can pay for a graduate degree, and it is separate from the GI Bill.',
    fit: (r) => r >= 20 ? `At ${r}% you meet the rating rule. You still need an "employment handicap", which a counselor decides.` : r >= 10 ? 'At 10% you need a "serious employment handicap" to qualify.' : 'VR&E needs at least a 10% rating.',
    how: 'Apply with form 28-1900 once you have a rating. Bring your DNP plan and why psych NP fits your limits.',
    link: 'https://www.va.gov/careers-employment/vocational-rehabilitation/' },
  { cat: 'education', title: 'Minnesota GI Bill', what:
    'Minnesota pays up to $5,000 a school year (July to June), $15,000 lifetime, for eligible veterans at approved schools.',
    fit: () => 'Ask Herzing whether it is an approved school for the Minnesota GI Bill.',
    how: 'Apply through the Minnesota Department of Veterans Affairs.', link: 'https://mn.gov/mdva/resources/education/minnesotagibill.jsp' },
  { cat: 'education', title: 'VA nursing scholarships (HPSP and EISP)', what:
    'VA HPSP pays tuition for nursing degrees in return for working at a VA. EISP pays VA employees up to a set amount for degrees like the DNP.',
    fit: () => 'If you become a VA nurse first, EISP can pay a large share of the DNP.',
    how: 'Covered in detail on the VA nurse page (Wave 2).', link: 'https://www.va.gov/OAA/' },

  // ---------------- Employment ----------------
  { cat: 'employment', title: 'Federal veterans preference', what:
    'Points added for most federal jobs. 5 points for wartime service; 10 points with a service-connected rating. At 30% or more you are "CPS" and go to the top of most lists.',
    fit: (r) => r >= 30 ? `At ${r}% you get 10-point CPS preference and can be hired without competition under the 30% disabled veteran authority.` : r >= 10 ? `At ${r}% you get 10-point CP preference.` : 'You get 5-point preference for Iraq service.',
    how: 'Upload your DD 214 (member 4) and VA rating letter (SF-15) with each USAJobs application.',
    link: 'https://www.fedshirevets.gov/' },
  { cat: 'employment', title: 'VA nurse jobs (Title 38)', what:
    'VA nurses are hired under Title 38, which uses its own pay scale and a nurse board for grade and step. Military time can count toward leave.',
    fit: () => 'The VA nurse page (Wave 2) breaks down Minneapolis pay and benefits.', how: 'USAJobs, series 0610.',
    link: 'https://www.vacareers.va.gov/careers/nurses/' },
  { cat: 'employment', title: 'Military time buy-back for a federal pension', what:
    'If you work for the VA, you can pay a small deposit (3% of military base pay) to add active-duty time to your FERS pension. Time used for your military retirement usually cannot count twice unless you waive retired pay.',
    fit: () => 'Mostly helps time NOT used for your Army retirement. Ask the VA HR office at hiring.', how: 'Form RI 20-97 and SF 3108 after you start.',
    link: 'https://www.opm.gov/retirement-center/' },
  { cat: 'employment', title: 'Minnesota veterans preference', what:
    'Minnesota state and local government jobs add 5 points for veterans and 10 for disabled veterans, and give extra protection from firing.',
    fit: () => 'Helps with county or state nurse jobs.', how: 'Claim it on each application.', link: 'https://mn.gov/mdva/' },

  // ---------------- Home and property ----------------
  { cat: 'home', title: 'VA home loan', what:
    'No down payment, no PMI, and you can use it more than once. With a rating of 10% or more you skip the VA funding fee (usually 2% to 3.3% of the loan).',
    fit: (r) => r >= 10 ? `At ${r}% you would not pay the funding fee.` : 'At 0% you pay the funding fee unless your rating comes later and you request a refund.',
    how: 'Get your Certificate of Eligibility on VA.gov. Lenders set their own rates, so get three quotes.',
    link: 'https://www.va.gov/housing-assistance/home-loans/' },
  { cat: 'home', title: 'Minnesota disabled veteran property tax break', what:
    'Minnesota takes $150,000 off your home\'s taxable value at 70% or higher, and $300,000 at 100% permanent and total.',
    fit: (r) => r >= 70 ? `At ${r}% this cuts about $150,000 from your home's value for taxes.` : `At ${r}% you do not qualify yet. It starts at 70%.`,
    how: 'Apply with Dakota County by July 1 for taxes the next year.', link: 'https://www.revenue.state.mn.us/disabled-veterans-market-value-exclusion' },

  // ---------------- Insurance ----------------
  { cat: 'insurance', title: 'VA life insurance (VALife)', what:
    'Any veteran with a service-connected rating (even 0%) and age 80 or younger can buy up to $40,000 of whole life with no health questions. Full coverage starts after 2 years.',
    fit: () => 'Compare it with VGLI and term life on the Insurance page (Wave 3).', how: 'Apply online on VA.gov.',
    link: 'https://www.va.gov/life-insurance/options-eligibility/valife/' },
  { cat: 'insurance', title: 'VGLI (keeps your SGLI)', what:
    'Turns SGLI into civilian coverage. No health questions if you apply within 240 days of retiring.',
    fit: () => 'Deadline about 27 Mar 2028 for a 31 Jul 2027 retirement.', how: 'Apply on the OSGLI website.',
    link: 'https://www.va.gov/life-insurance/options-eligibility/vgli/' },

  // ---------------- Burial ----------------
  { cat: 'burial', title: 'Burial allowance', what:
    'If death is service connected, VA pays up to $2,000. If not, VA pays a $1,032 burial allowance and $1,032 for a plot (deaths on or after 1 Oct 2026).',
    fit: () => 'Tell your family where your DD 214 and rating letter are kept.', how: 'Family applies with form 21P-530EZ.',
    link: 'https://www.va.gov/burials-memorials/veterans-burial-allowance/' },
  { cat: 'burial', title: 'National and state veterans cemeteries', what:
    'Free burial, opening and closing, a headstone and perpetual care at a national cemetery (Fort Snelling) or a Minnesota State Veterans Cemetery. A spouse can be buried with you.',
    fit: () => 'You can get a pre-need decision now so your family knows you qualify.', how: 'Form 40-10007 (pre-need eligibility).',
    link: 'https://www.va.gov/burials-memorials/pre-need-eligibility/' },
  { cat: 'burial', title: 'Military honors, flag and memorial certificate', what:
    'Military funeral honors, a burial flag, a headstone or marker, and a Presidential Memorial Certificate.',
    fit: () => 'As a retiree you get a full honors detail.', how: 'The funeral home requests honors.',
    link: 'https://www.va.gov/burials-memorials/' },

  // ---------------- Small business ----------------
  { cat: 'business', title: 'Service-Disabled Veteran-Owned Small Business (SDVOSB)', what:
    'With any service-connected rating you can certify a business as SDVOSB with SBA VetCert. Federal agencies set aside contracts for these businesses, and the VA buys from them first.',
    fit: (r) => r >= 0 ? 'Even a 0% rating counts, once VA service-connects a condition.' : '', how: 'Certify at veterans.certify.sba.gov.',
    link: 'https://veterans.certify.sba.gov/' },
  { cat: 'business', title: 'SBA loans and training', what:
    'SBA Veteran Advantage cuts fees on 7(a) and Express loans. Boots to Business and Veterans Business Outreach Centers give free training.',
    fit: () => 'Useful later for a nursing practice or a farm business.', how: 'Start at a Veterans Business Outreach Center.',
    link: 'https://www.sba.gov/business-guide/grow-your-business/veteran-owned-businesses' },
  { cat: 'business', title: 'Minnesota veteran-owned business preference', what:
    'Minnesota gives veteran-owned and service-disabled veteran-owned small businesses a 6% price preference on state contracts.',
    fit: () => 'Certify through the Minnesota Office of Equity in Procurement.', how: 'Apply online with the state.',
    link: 'https://mn.gov/admin/equity/' },

  // ---------------- State taxes and perks ----------------
  { cat: 'state', title: 'Minnesota: retired pay is not taxed', what:
    'Minnesota fully subtracts military retired pay from state income tax (since tax year 2023). VA disability pay is never taxed.',
    fit: () => 'Your Army retired pay is state tax free while you live in Minnesota.', how: 'Claim it on Schedule M1M.',
    link: 'https://www.revenue.state.mn.us/military-retirement-pay' },
  { cat: 'state', title: 'Minnesota: free state parks and licenses', what:
    'Minnesota offers free or reduced state park permits and hunting and fishing licenses for veterans with service-connected disabilities (the rules differ by rating).',
    fit: () => 'Check the current rating rules before you buy a permit.', how: 'DNR license center with your VA letter.',
    link: 'https://www.dnr.state.mn.us/licenses/military.html' }
];

REF.benefitCats = [
  ['rating', 'VA rating & disability pay'], ['education', 'Education'], ['employment', 'Employment'],
  ['home', 'Home & property tax'], ['insurance', 'Life insurance'], ['burial', 'Burial'],
  ['business', 'Small business'], ['state', 'State taxes & perks']
];

// Military retired pay income tax by state. full = not taxed, none = no state income tax,
// partial = some excluded (amount or age rules), taxed = fully taxed.
// Rules change often, so every row is marked "verify" on the page.
REF.stateRetTax = { asOf: '2026-12-20', source: 'State revenue department websites', rows: {
  AL:'full', AK:'none', AZ:'full', AR:'full', CA:'partial', CO:'partial', CT:'full', DE:'partial', DC:'partial', FL:'none',
  GA:'partial', HI:'full', ID:'partial', IL:'full', IN:'full', IA:'full', KS:'full', KY:'partial', LA:'full', ME:'full',
  MD:'partial', MA:'full', MI:'full', MN:'full', MS:'full', MO:'full', MT:'partial', NE:'full', NV:'none', NH:'none',
  NJ:'full', NM:'partial', NY:'full', NC:'full', ND:'full', OH:'full', OK:'full', OR:'partial', PA:'full', RI:'full',
  SC:'full', SD:'none', TN:'none', TX:'none', UT:'partial', VT:'partial', VA:'partial', WA:'none', WV:'full', WI:'full', WY:'none' } };
REF.stateNames = { AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming' };
