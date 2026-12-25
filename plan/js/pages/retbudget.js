// Retirement budget: monthly income by age from every source, against spending.
// All math is in today's dollars; the "Future dollars" slicer adds inflation back.
(function () {
  const { esc, money } = App;
  const num = (v, d) => (v === '' || v == null || isNaN(+v) ? d : +v);
  const INFL = 0.025, LAST = 95;
  const SOURCES = [
    { k: 'army', n: 'Army pension', c: '#3d7a35', g: 'mil', life: 1 },
    { k: 'va', n: 'VA disability', c: '#6d47a8', g: 'va', life: 1 },
    { k: 'ss', n: 'Social Security', c: '#e0a64a', g: 'money', life: 1 },
    { k: 'fers', n: 'VA pension (FERS)', c: '#a98bd3', g: 'va', life: 1 },
    { k: 'atsp', n: 'Army TSP', c: '#8fc07f', g: 'mil' },
    { k: 'vtsp', n: 'VA TSP', c: '#c2185b', g: 'va' },
    { k: 'civ', n: 'Civilian 401(k)', c: '#2c66b0', g: 'school' },
    { k: 'roth', n: 'Roth IRA / other savings', c: '#1f8a8a', g: 'money' },
    { k: 'pay', n: 'Nursing pay (while working)', c: '#8db4e2', g: 'school' }
  ];
  const brk = (inc, table) => { let tax = 0, low = 0; for (const [top, rate] of table) { if (inc > low) tax += (Math.min(inc, top) - low) * rate; low = top; } return tax; };
  const vaMatch = (p) => 1 + Math.min(p, 3) + Math.max(0, Math.min(p, 5) - 3) * 0.5;

  // Federal and Minnesota tax for one year, split across the sources that caused it.
  function taxes(y, roth) {
    const T = REF.tax, X = REF.socsec, tax = {};
    const ord = { army: y.army, fers: y.fers, vtsp: roth ? 0 : y.vtsp, civ: roth ? 0 : y.civ, pay: y.payTaxable };
    const other = Object.values(ord).reduce((a, b) => a + b, 0), prov = other + y.ss / 2;
    const ssTax = Math.min(0.85 * y.ss, prov <= X.taxBase ? 0 : prov <= X.taxUpper ? Math.min(y.ss, prov - X.taxBase) / 2
      : 0.85 * (prov - X.taxUpper) + Math.min(y.ss / 2, (X.taxUpper - X.taxBase) / 2));
    const agi = other + ssTax;
    const cut = Math.min(1, Math.max(0, Math.ceil((agi - X.mnFull) / X.mnStep)) * 0.1); // part of the MN subtraction lost
    const share = (parts, std, table) => { const sum = Object.values(parts).reduce((a, b) => a + b, 0); if (!sum) return;
      const t = brk(Math.max(0, sum - std), table); Object.entries(parts).forEach(([k, v]) => { tax[k] = (tax[k] || 0) + t * v / sum; }); };
    share(Object.assign({ ss: ssTax }, ord), T.fedStd, T.fed);
    share(Object.assign({ ss: ssTax * cut }, ord, { army: 0 }), T.mnStd, T.mn); // MN does not tax military retired pay
    tax.pay = (tax.pay || 0) + y.payOther;
    return tax;
  }

  // V: saved settings; r: VA rating. Returns one row per age with yearly amounts.
  App.retireModel = (V, r) => {
    const S = App.S, IV = Object.assign({ est: '', ret: 6, vaPct: 5, civPct: 5, civMatch: 4, civSalary: 96000 }, S.invest);
    const M = App.incomeModel({ r }), L = REF.limits, F = REF.fers, X = REF.socsec;
    const bornFact = App.fact('you.born'), born = bornFact ? +String(bornFact).slice(0, 4) : num(V.born, 0);
    if (!born) return null;
    const retDate = App.fact('ret.date'), y0 = retDate ? +retDate.slice(0, 4) : new Date().getFullYear() + 1;
    const a0 = y0 - born, stop = Math.max(a0 + 1, +V.stop), work = stop - a0;
    const vaYrs = V.path === 'va' ? work : V.path === 'civ' ? 0 : Math.floor(work / 2), civYrs = work - vaYrs;
    const vaSal = M.g.start + M.g.step * (Math.max(1, Math.min(12, +M.I.va.step)) - 1), civSal = M.I.civ.on ? M.civYr : num(IV.civSalary, 96000);
    const vaPct = num(IV.vaPct, 5), civPct = num(IV.civPct, 5);
    const vaOwn = Math.min(L.tsp, vaSal * vaPct / 100), civOwn = Math.min(L.tsp, civSal * civPct / 100);
    const vaAdd = vaOwn + vaSal * vaMatch(vaPct) / 100, civAdd = civOwn + civSal * Math.min(num(IV.civMatch, 4), civPct) / 100;
    const real = (1 + num(IV.ret, 6) / 100) / (1 + INFL) - 1, wd = num(V.wd, 4) / 100;
    const atsp = App.fact('tsp.atRet') !== undefined ? +App.fact('tsp.atRet') : App.fact('tsp.balance') !== undefined ? +App.fact('tsp.balance') : num(IV.est, 0);
    const ss67 = App.fact('ss.at67') !== undefined ? +App.fact('ss.at67') : num(V.ss67, X.avgRetired);
    // Working past the claiming age before 67 would hold checks back, so they start when work stops.
    const claim = +V.claim, ssAge = claim < 67 ? Math.min(67, Math.max(claim, stop)) : claim;
    const draw = Math.max(60, stop); // 59½ is when the 10% early penalty ends
    const fersAge = Math.max(F.age, stop), vested = vaYrs >= F.minYears;
    const fersYr = vested ? vaSal * vaYrs * (stop >= F.age && vaYrs >= F.bonusYears ? F.bonusRate : F.rate) / Math.pow(1 + INFL, fersAge - stop) : 0;
    const bal = { atsp, vtsp: 0, civ: 0, roth: 0 }, take = {}, rows = [], gone = {}, atStop = {};
    for (let age = a0; age <= LAST; age++) {
      const y = { age, year: born + age, army: M.retMo * 12, va: M.vaMo * 12, ss: age >= ssAge ? ss67 * 12 * X.byAge[ssAge] : 0,
        // FERS raises run half a point behind 2.5% inflation.
        fers: age >= fersAge ? fersYr * Math.pow(1.02 / (1 + INFL), age - fersAge) : 0, pay: 0, payTaxable: 0, payOther: 0 };
      if (age === draw) Object.keys(bal).forEach(k => { take[k] = bal[k] * wd; });
      if (age === stop) Object.assign(atStop, bal);
      Object.keys(bal).forEach(k => {
        y[k] = age >= draw ? Math.min(bal[k], take[k]) : 0;
        if (y[k] && bal[k] <= take[k] && !gone[k]) gone[k] = age;
        bal[k] = (bal[k] - y[k]) * (1 + real);
      });
      if (age < stop) {
        const inVA = age >= a0 + civYrs, sal = inVA ? vaSal : civSal, own = inVA ? vaOwn : civOwn, extra = num(V.roth, 0) * 12;
        bal[inVA ? 'vtsp' : 'civ'] += inVA ? vaAdd : civAdd; bal.roth += extra;
        y.pay = Math.max(0, sal - own - extra);
        y.payTaxable = V.kind === 'roth' ? sal : sal - own;
        y.payOther = sal * REF.tax.fica + (inVA ? sal * 0.044 : 0);
      }
      y.tax = taxes(y, V.kind === 'roth');
      rows.push(y);
    }
    return { rows, born, a0, y0, stop, vaYrs, civYrs, vaSal, civSal, ssAge, ss67, draw, fersAge, vested, atsp, atStop, gone, M };
  };

  App.page({ id: 'retbudget', title: 'Retirement budget', icon: '🏖', group: 'Money', tone: 'money', blurb: 'What comes in each month at every age once you stop working, next to what you expect to spend. Tick a source off to see life without it.', render(el) {
    const S = App.S, V = S.retbud = Object.assign({ born: '', ss67: '', stop: 62, claim: 67, path: 'split', kind: 'trad', wd: 4, roth: 0, spend: '' }, S.retbud);
    const RV = App.v('retbudget', { on: SOURCES.map(s => s.k), look: 'stack', net: 'net', real: 'real', span: 'after', bills: 'nodebt', r: App.planRating() });
    const m = App.retireModel(V, RV.r);
    const field = (id, label, val, attrs = '') => `<label>${label} <input type="number" data-rb="${id}" value="${esc(val)}" ${attrs}></label>`;
    const pick = (id, label, opts) => `<label>${label} <select data-rb="${id}">${opts.map(([v, l]) => `<option value="${v}" ${String(V[id]) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
    const bind = () => el.querySelectorAll('[data-rb]').forEach(i => i.onchange = () => { V[i.dataset.rb] = i.type === 'number' && i.value !== '' ? +i.value : i.value; App.save('retbudget'); App.rerender(); });
    if (!m) {
      const waiting = App.factRec('you.born');
      el.innerHTML = `<div class="panel callout warn"><b>One thing first: your birth year.</b> ${waiting ? 'It is waiting for you in the <a href="#/inbox">Inbox</a>.' : 'Import your retirement budget file on the <a href="#/inbox">Inbox</a> page, or type it here.'} <div class="row wrap">${field('born', 'Birth year', V.born, 'min="1940" max="2010"')}</div></div>`;
      return bind();
    }
    // Spending line from the Budget page, or your own number.
    const per = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12, once: 0 };
    const sum = (skip) => S.budget.rows.filter(x => !x.off && !skip(x)).reduce((t, x) => t + (+x.amt || 0) * (per[x.freq] == null ? 1 : per[x.freq]), 0);
    const isDebt = (x) => x.cat === 'Debt', isMort = (x) => /mortgage/i.test(x.name);
    const own = num(V.spend, 0), bills = own || ({ all: sum(() => false), nodebt: sum(isDebt), none: sum(x => isDebt(x) || isMort(x)) })[RV.bills];

    const nowY = new Date().getFullYear(), infl = (y) => RV.real === 'real' ? 1 : Math.pow(1 + INFL, Math.max(0, y.year - nowY));
    const val = (y, k) => Math.max(0, y[k] - (RV.net === 'net' ? y.tax[k] || 0 : 0)) / 12 * infl(y);
    const rows = m.rows.filter(y => RV.span === 'all' || y.age >= m.stop), shown = SOURCES.filter(s => RV.span === 'all' || s.k !== 'pay');
    const on = shown.filter(s => RV.on.includes(s.k)), total = (y) => on.reduce((t, s) => t + val(y, s.k), 0);
    const at = (age) => m.rows.find(y => y.age === age), first = at(m.stop);
    const fullAge = Math.max(m.stop, m.ssAge, m.draw, m.vested ? m.fersAge : 0), full = at(fullAge);
    const gap = (y) => total(y) - bills * infl(y);
    const short = rows.filter(y => gap(y) < -0.5);
    const ages = [...new Set([m.stop, 62, 67, 70, 80, 90].filter(a => a >= m.stop && a <= LAST))].sort((a, b) => a - b);
    const why = (s) => {
      if (s.k === 'vtsp' && !m.vaYrs) return 'no VA years in this plan';
      if (s.k === 'fers' && !m.vested) return `needs 5 years at VA`;
      if (s.k === 'civ' && !m.civYrs) return 'no civilian years in this plan';
      if (s.k === 'atsp' && !m.atsp) return 'no balance approved yet';
      if (s.k === 'roth' && !+V.roth) return 'nothing going in yet';
      if (s.k === 'ss') return `from age ${m.ssAge}`;
      if (s.k === 'fers') return `from age ${m.fersAge}`;
      if (s.life) return 'for life';
      if (s.k === 'pay') return `until ${m.stop}`;
      return m.gone[s.k] ? `from ${m.draw}, runs out at ${m.gone[s.k]}` : `from age ${m.draw}`;
    };
    const signed = (n) => `<b style="color:var(--${n >= 0 ? 'ok' : 'bad'})">${n >= 0 ? '+' : '−'}${money(Math.abs(n))}</b>`;
    const unit = RV.real === 'real' ? "in today's dollars" : 'in future dollars';
    el.innerHTML = `
      ${App.fact('ret.pay') === undefined ? `<div class="panel callout warn">Army retired pay is not approved yet, so it shows as $0. ${App.needs('ret.pay')}</div>` : ''}
      <div class="tiles">
        <div class="tile tone-mil"><div class="eyebrow">First year, age ${m.stop}</div><div class="big">${money(total(first))}</div><div class="small muted">a month, ${unit}</div></div>
        <div class="tile tone-va"><div class="eyebrow">Everything started, age ${fullAge}</div><div class="big">${money(total(full))}</div><div class="small muted">a month from the ticked sources</div></div>
        <div class="tile tone-money"><div class="eyebrow">Spending</div><div class="big">${money(bills * infl(first))}</div><div class="small muted">${own ? 'a month, your own number' : 'a month, from your <a href="#/budget">Budget</a>'}</div></div>
        <div class="tile"><div class="eyebrow">Left over at ${m.stop}</div><div class="big" style="color:var(--${gap(first) >= 0 ? 'ok' : 'bad'})">${money(gap(first))}</div><div class="small muted">${!bills ? 'no budget rows yet' : !short.length ? 'spending is covered at every age shown' : `short at ${short.length} of the ${rows.length} ages shown`}</div></div>
      </div>
      <div class="panel"><h3>Money each month by age</h3>
        <div class="row wrap slicer"><span class="small muted">Sources (this page only):</span>${shown.map(s => `<label class="tick" title="${esc(why(s))}"><input type="checkbox" data-src="${s.k}" ${RV.on.includes(s.k) ? 'checked' : ''}><span class="dot" style="background:${s.c}"></span> ${esc(s.n)}</label>`).join('')}</div>
        <div class="row wrap slicer"><span class="small muted">Quick picks:</span><button class="btn" data-set="all">All</button><button class="btn" data-set="life">Lifetime checks only</button><button class="btn" data-set="save">Savings only</button><button class="btn" data-set="none">Clear</button></div>
        <div class="row wrap slicer">${App.seg('look', [['stack', 'Added together'], ['lines', 'Separate lines']], RV.look)}${App.seg('net', [['net', 'Take-home'], ['gross', 'Before tax']], RV.net)}${App.seg('real', [['real', "Today's dollars"], ['nominal', 'Future dollars']], RV.real)}${App.seg('span', [['after', 'After I stop working'], ['all', 'From Army retirement']], RV.span)}</div>
        <div class="row wrap slicer"><span class="small muted">VA rating on this chart:</span>${App.seg('r', [50, 60, 70, 80, 90, 100].map(x => [x, x + '%']), RV.r)}</div>
        ${own ? '' : `<div class="row wrap slicer"><span class="small muted">Spending line:</span>${App.seg('bills', [['all', "All of today's bills"], ['nodebt', 'Debts paid off'], ['none', 'Debts and mortgage paid off']], RV.bills)}</div>`}
        <div class="chart-box tall"><canvas id="rbc"></canvas></div>
        <p class="small muted">The dashed black line is your spending. Tax is figured on your whole plan, so ticking a source off never changes the others.</p></div>
      <div class="panel"><h3>The same numbers at key ages</h3><div class="table-wrap"><table class="simple"><thead><tr><th>A month, ${unit}</th>${ages.map(a => `<th>Age ${a}<div class="small muted">${at(a).year}</div></th>`).join('')}</tr></thead><tbody>
        ${on.filter(s => s.k !== 'pay').map(s => `<tr><td><span class="dot" style="background:${s.c}"></span> ${esc(s.n)}<div class="small muted">${esc(why(s))}</div></td>${ages.map(a => { const v = val(at(a), s.k); return `<td>${v >= 0.5 ? money(v) : '—'}</td>`; }).join('')}</tr>`).join('')}
        <tr><td><b>Total</b></td>${ages.map(a => `<td><b>${money(total(at(a)))}</b></td>`).join('')}</tr>
        <tr><td>Spending</td>${ages.map(a => `<td>${money(bills * infl(at(a)))}</td>`).join('')}</tr>
        <tr><td><b>Left over</b></td>${ages.map(a => `<td>${signed(gap(at(a)))}</td>`).join('')}</tr>
      </tbody></table></div></div>
      <div class="panel"><h3>Your plan</h3><div class="grid3">
        <div>${pick('stop', 'Stop working at', [55, 57, 60, 62, 65, 67, 70].filter(a => a > m.a0).map(a => [a, 'Age ' + a]))}${pick('claim', 'Start Social Security at', [62, 63, 64, 65, 66, 67, 68, 69, 70].map(a => [a, 'Age ' + a]))}${pick('path', 'Nursing career', [['split', 'Half civilian, then half VA'], ['va', 'VA the whole time'], ['civ', 'Civilian the whole time']])}<p class="small muted">${m.civYrs} civilian and ${m.vaYrs} VA years from ${m.y0}. Pay is ${money(m.civSal)} civilian and ${money(m.vaSal)} VA, from your <a href="#/income">Income</a> and <a href="#/invest">Investments</a> pages, growing with inflation only.</p></div>
        <div>${field('wd', 'Take out of savings each year %', V.wd, 'min="1" max="15" step="0.5"')}${pick('kind', 'Nursing retirement savings', [['trad', 'Traditional (taxed later)'], ['roth', 'Roth (taxed now)']])}${field('roth', 'Extra to Roth IRA $ a month', V.roth, 'min="0" step="25"')}<p class="small muted">What you and each employer put in, and the yearly growth, come from the <a href="#/invest">Investments</a> page.</p></div>
        <div>${field('spend', 'My own spending number $ a month', V.spend, 'min="0" step="50"')}${App.fact('ss.at67') === undefined ? field('ss67', 'Social Security at 67 $ a month', V.ss67, `min="0" step="10" placeholder="${REF.socsec.avgRetired}"`) : ''}${App.fact('you.born') ? '' : field('born', 'Birth year', V.born, 'min="1940" max="2010"')}<p class="small muted">Leave spending blank to use your Budget page. Social Security is ${App.fact('ss.at67') !== undefined || +V.ss67 ? `${money(m.ss67)} at 67` : `the national average of ${money(m.ss67)} until you add yours`}; your own figure is at <a href="https://www.ssa.gov/myaccount/" target="_blank" rel="noopener">ssa.gov/myaccount</a>.</p></div>
      </div>
      <p class="small">Savings when you stop at ${m.stop}, in today's dollars: Army TSP <b>${money(m.atStop.atsp)}</b>, VA TSP <b>${money(m.atStop.vtsp)}</b>, civilian 401(k) <b>${money(m.atStop.civ)}</b>${m.atStop.roth ? `, Roth IRA <b>${money(m.atStop.roth)}</b>` : ''}.</p></div>
      <div class="panel"><h3>What this assumes</h3><ul class="clean small">
        <li>Inflation is 2.5% a year. Army pension, VA pay and Social Security keep up with it. The VA pension runs about half a point behind.</li>
        <li>Savings start paying at ${m.draw}, because taking money out before 59½ usually costs a 10% penalty. The first withdrawal is ${num(V.wd, 4)}% of the balance, then the same buying power each year until it runs out.</li>
        <li>The VA pension is 1% of pay for each VA year (1.1% if you leave at 62 or later with 20 years) and needs at least 5 years. It starts at 62 at the earliest.</li>
        <li>Stopping work before 67 can make Social Security a little lower than your statement says, because the statement assumes you keep earning.</li>
        <li>Taxes use the 2027 single tables. Your Army TSP and Roth IRA are treated as Roth, so they come out tax free. VA disability is tax free, and Minnesota does not tax Army retired pay.</li>
        <li>Not included: Medicare Part B, which you need at 65 to keep TRICARE For Life, and property tax and insurance if you pick the mortgage as paid off. Add them to your own spending number.</li>
        <li>These are estimates for planning, not advice from a licensed advisor. Real returns go up and down.</li></ul></div>`;
    bind();
    App.bindSeg(el, 'retbudget');
    const set = (list) => { RV.on = list; App.rerender(); };
    el.querySelectorAll('[data-src]').forEach(c => c.onchange = () => set(c.checked ? RV.on.concat(c.dataset.src) : RV.on.filter(k => k !== c.dataset.src)));
    const sets = { all: () => true, none: () => false, life: s => s.life, save: s => !s.life && s.k !== 'pay' };
    el.querySelectorAll('[data-set]').forEach(b => b.onclick = () => set(SOURCES.filter(sets[b.dataset.set]).map(s => s.k)));
    const stack = RV.look === 'stack';
    const live = on.filter(s => rows.some(y => val(y, s.k) >= 0.5));
    App.chart(App.$('#rbc', el), { type: 'line', data: { labels: rows.map(y => y.age), datasets: live.map(s => ({ label: s.n, data: rows.map(y => val(y, s.k)), borderColor: s.c, backgroundColor: s.c + (stack ? 'cc' : '22'), fill: stack, stack: 'in', pointRadius: 0, borderWidth: stack ? 1 : 2.5, order: 1 }))
      .concat(bills ? [{ label: 'Spending', data: rows.map(y => bills * infl(y)), borderColor: '#1d2320', backgroundColor: '#1d2320', borderDash: [6, 4], borderWidth: 3, pointRadius: 0, fill: false, stack: 'out', order: 0 }] : []) },
      options: { interaction: { mode: 'index', intersect: false }, scales: { x: { grid: { display: false }, title: { display: true, text: 'Your age' }, ticks: { maxTicksLimit: 14 } }, y: { stacked: stack, beginAtZero: true, ticks: { callback: App.moneyTick } } },
        plugins: { legend: { display: false }, tooltip: { filter: (c) => c.parsed.y >= 0.5, callbacks: { title: (t) => t.length ? `Age ${rows[t[0].dataIndex].age} (${rows[t[0].dataIndex].year})` : '', label: (c) => `${c.dataset.label}: ${money(c.parsed.y)}`,
          footer: (t) => { if (!t.length) return ''; const y = rows[t[0].dataIndex]; return `Total ${money(total(y))}${bills ? ` · ${gap(y) >= 0 ? 'left over' : 'short'} ${money(Math.abs(gap(y)))}` : ''}`; } } } } } });
  } });
})();
