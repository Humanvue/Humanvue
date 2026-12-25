// Investments and Insurance. Uses approved facts when you have them and
// clearly labeled estimates until then.
(function () {
  const { esc, money } = App;
  const num = (v, d) => (v === '' || v == null || isNaN(+v) ? d : +v);
  // Federal + MN marginal rate at the current Income page settings.
  App.marginal = () => {
    const M = App.incomeModel();
    const fedTaxable = Math.max(0, M.retMo * 12 + M.wages - REF.tax.fedStd);
    const mnTaxable = Math.max(0, M.wages - REF.tax.mnStd);
    const at = (inc, t) => { let low = 0; for (const [top, r] of t) { if (inc <= top) return r; low = top; } return t[t.length - 1][1]; };
    return { fed: at(fedTaxable, REF.tax.fed), mn: M.wages ? at(mnTaxable, REF.tax.mn) : 0, M };
  };
  const field = (id, label, val, attrs = '') => `<label>${label} <input type="number" data-iv="${id}" value="${esc(val)}" ${attrs}></label>`;
  const bindFields = (el, obj, ds) => el.querySelectorAll('[data-iv]').forEach(i => i.onchange = () => { obj[i.dataset.iv] = i.value === '' ? '' : +i.value; App.save(ds); App.rerender(); });

  // ---------- Investments ----------
  App.page({ id: 'invest', title: 'Investments', icon: '📈', group: 'Money', tone: 'money', blurb: 'Your TSP today, what it could grow to with a VA or civilian job, and the changes worth making.', render(el) {
    const S = App.S, V = S.invest = Object.assign({ est: '', cash: '', years: 20, ret: 6, vaPct: 5, civPct: 5, civMatch: 4, civSalary: 96000 }, S.invest);
    const balF = App.fact('tsp.balance'), bal = balF !== undefined ? +balF : num(V.est, 0);
    const M = App.incomeModel(), L = REF.limits;
    const g = M.g, vaSalary = g.start + g.step * (Math.max(1, +M.I.va.step) - 1);
    const civSalary = M.I.civ.on ? M.civYr : num(V.civSalary, 96000);
    const yrs = Math.max(1, Math.min(40, num(V.years, 20))), r = num(V.ret, 6) / 100;
    const vaYr = Math.min(L.tsp, vaSalary * num(V.vaPct, 5) / 100) + vaSalary * matchPct(num(V.vaPct, 5)) / 100;
    const civYr = Math.min(L.tsp, civSalary * num(V.civPct, 5) / 100) + civSalary * Math.min(num(V.civMatch, 4), num(V.civPct, 5)) / 100;
    const grow = (start, add) => { const pts = [start]; let b = start; for (let y = 1; y <= yrs; y++) { b = b * (1 + r) + add; pts.push(b); } return pts; };
    const lines = [
      { n: 'Leave the TSP alone', tone: 'mil', pts: grow(bal, 0) },
      { n: `VA nurse: you ${num(V.vaPct, 5)}% + VA ${matchPct(num(V.vaPct, 5))}%`, tone: 'va', pts: grow(bal, vaYr) },
      { n: `Civilian: you ${num(V.civPct, 5)}% + employer ${Math.min(num(V.civMatch, 4), num(V.civPct, 5))}%`, tone: 'school', pts: grow(bal, civYr) }
    ];
    const IV = App.v('invest', { show: 'all', real: 'nominal', per: 10, funds: ['G Fund', 'C Fund', 'S Fund', 'I Fund'] });
    const TP = REF.tspPrices || { rows: [], funds: [] };
    const defl = (v, i) => IV.real === 'real' ? v / Math.pow(1.025, i) : v;
    const months = App.budgetMonthly(), cash = num(V.cash, null);
    const debtRows = S.budget.rows.filter(x => !x.off && /capital one|apple card|affirm|upstart|klarna|card payment/i.test(x.name));
    const mg = App.marginal();
    const tips = [];
    if (months) tips.push(cash == null ? ['warn', 'Emergency fund first', `Your bills are ${money(months)} a month. Aim for 3 months (${money(months * 3)}) in a high-yield savings account before investing more than the match. Enter your savings above to track it.`]
      : cash < months * 3 ? ['warn', 'Emergency fund first', `You have ${money(cash)}, about ${(cash / months).toFixed(1)} months of bills. Build to ${money(months * 3)} (3 months) first, especially with the gap between retirement pay starting and a nursing job.`]
      : ['ok', 'Emergency fund', `${money(cash)} covers ${(cash / months).toFixed(1)} months of bills. Good.`]);
    if (debtRows.length) tips.push(['warn', 'Pay off high-interest debt before extra investing', `You pay on ${debtRows.map(x => esc(x.name)).join(', ')}. Card and loan rates of 10 to 30% beat what any fund earns. Put extra money there after you get the full match.`]);
    tips.push(['ok', 'Always take the full match', `At VA, put in at least 5%. VA adds 1% no matter what plus matches up to 4% more: ${money(vaSalary * 0.05)} a year of free money on ${money(vaSalary)}.`]);
    tips.push(['ok', `Roth or traditional? Your tax rate now: ${Math.round(mg.fed * 100)}% federal${mg.mn ? ` + ${(mg.mn * 100).toFixed(1)}% Minnesota` : ''}`, `VA disability pay is tax free and Minnesota does not tax your Army retired pay, so your taxable income stays lower than your real income. At 12% federal, Roth (pay tax now, tax-free later) usually wins. At 22% or higher, split between the two. The months between retirement and your first nursing paycheck are a cheap time for Roth.`]);
    tips.push(['ok', 'Keep your TSP open after you retire', 'Its fees are among the lowest anywhere (about 0.05%). Later you can roll a civilian 403(b) or 401(k) into it. Don\'t cash it out: that costs tax plus a 10% penalty before age 59½ (55 if you leave a job that year).']);
    tips.push(['ok', 'Roth IRA on top', `Anyone with wages can add up to ${money(L.ira)} a year (2027) to a Roth IRA, separate from the TSP. Retired pay and VA pay don't count as wages for this, so it starts once you have a nursing paycheck.`]);
    tips.push(['ok', 'Check your fund mix', 'Money left in the G Fund grows about 4%. For money you won\'t touch for 15+ years, an L Fund near your target year, or mostly C/S/I, has grown more over time. Your Q3 2026 statement will show the mix once you approve it.']);
    tips.push(['ok', 'Health savings account (HSA)', 'TRICARE blocks HSA deposits. The only way to get one is an FEHB high-deductible plan as a VA nurse instead of TRICARE. The <a href="#/insurance">Insurance</a> page compares the two.']);
    el.innerHTML = `
      <div class="tiles">
        <div class="tile tone-mil"><div class="eyebrow">TSP balance</div><div class="big">${bal ? money(bal) : '—'}</div><div class="small">${balF !== undefined ? App.needs('tsp.balance') : '<span class="chip warn">Estimate until your statement is approved</span>'}</div></div>
        <div class="tile tone-va"><div class="eyebrow">VA nurse saves a year</div><div class="big">${money(vaYr)}</div><div class="small muted">at ${money(vaSalary)} (${esc(g.name)}, step ${M.I.va.step})</div></div>
        <div class="tile tone-school"><div class="eyebrow">Civilian saves a year</div><div class="big">${money(civYr)}</div><div class="small muted">at ${money(civSalary)}${M.I.civ.on ? ' from the Income page' : ' (your guess)'}</div></div>
        <div class="tile tone-money"><div class="eyebrow">2027 limit</div><div class="big">${money(L.tsp)}</div><div class="small muted">TSP/401(k)/403(b) yourself; +${money(L.tspCatchUp50)} at 50+</div></div>
      </div>
      <div class="panel"><h3>Your numbers</h3><div class="grid3">
        <div>${balF === undefined ? field('est', 'TSP balance estimate $', V.est, 'min="0" step="100"') : ''}${field('cash', 'Emergency savings $', V.cash, 'min="0" step="100"')}${field('years', 'Years to look ahead', yrs, 'min="1" max="40"')}${field('ret', 'Yearly growth %', V.ret, 'min="0" max="12" step="0.5"')}</div>
        <div>${field('vaPct', 'VA: you put in %', V.vaPct, 'min="0" max="60"')}<p class="small muted">VA puts in 1% always, then matches $1 for $1 on your first 3% and 50¢ on the next 2%. Up to 5% total at 5%.</p></div>
        <div>${field('civPct', 'Civilian: you put in %', V.civPct, 'min="0" max="60"')}${field('civMatch', 'Employer match up to %', V.civMatch, 'min="0" max="10" step="0.5"')}${M.I.civ.on ? '' : field('civSalary', 'Civilian salary $', V.civSalary, 'min="0" step="1000"')}<p class="small muted">Ask each employer for their match. Many Twin Cities hospitals also add a pension or a flat contribution.</p></div>
      </div></div>
      <div class="panel"><h3>What the TSP could grow to in ${yrs} years</h3>
        <div class="row wrap slicer"><span class="small muted">Show (this page only):</span>${App.seg('show', [['all', 'All three'], ['0', 'Leave alone'], ['1', 'VA nurse'], ['2', 'Civilian']], IV.show)}${App.seg('real', [['nominal', 'Future dollars'], ['real', "Today's dollars"]], IV.real)}</div>
        <div class="chart-box tall"><canvas id="tspc"></canvas></div>
        ${lines.map(l => `<div class="row"><span class="dot" style="background:var(--${l.tone})"></span><span class="grow">${esc(l.n)}</span><b>${money(defl(l.pts[yrs], yrs))}</b></div>`).join('')}
        <p class="small muted">Assumes ${num(V.ret, 6)}% a year and the same pay each year. "Today's dollars" takes out 2.5% a year of inflation. Real returns go up and down. Not financial advice from a licensed advisor.</p><p class="small"><a href="#/retbudget">See what this pays you each month in retirement →</a></p></div>
      ${TP.rows.length ? `<div class="panel"><div class="row wrap"><h3 class="grow">How the TSP funds have actually done</h3>${App.seg('per', [[1, '1 year'], [5, '5 years'], [10, '10 years'], [15, '15 years']], IV.per)}</div>
        <div class="row wrap slicer"><span class="small muted">Funds (this page only):</span>${TP.funds.map(f => `<label class="tick"><input type="checkbox" data-fund="${esc(f)}" ${IV.funds.includes(f) ? 'checked' : ''}> ${esc(f)}</label>`).join('')}</div>
        <div class="chart-box tall"><canvas id="tfh"></canvas></div>
        <p class="small muted">What $10,000 put in ${IV.per} year${IV.per > 1 ? 's' : ''} ago would be worth now, from TSP's month-end share prices (through ${esc(TP.asOf)}; tsp.gov blocks automatic downloads, so ask me to refresh it). Past results don't promise future ones.</p></div>` : ''}
      <div class="panel"><h3>Guidance</h3><ul class="clean">${tips.map(([c, t, d]) => `<li><span class="chip ${c}">${c === 'ok' ? 'tip' : 'first'}</span> <b>${t}</b><div class="small">${d}</div></li>`).join('')}</ul></div>
      <div class="panel"><h3>TSP funds in plain words</h3><table class="simple left">${L.tspFunds.map(f => `<tr><td><b>${f.name}</b></td><td>${f.what}</td><td>${'●'.repeat(f.risk)}${'○'.repeat(5 - f.risk)}</td></tr>`).join('')}</table></div>`;
    bindFields(el, V, 'invest');
    App.bindSeg(el, 'invest');
    el.querySelectorAll('[data-fund]').forEach(c => c.onchange = () => { const f = c.dataset.fund; IV.funds = c.checked ? IV.funds.concat(f) : IV.funds.filter(x => x !== f); App.rerender(); });
    if (TP.rows.length) {
      const rows = TP.rows.slice(-(IV.per * 12 + 1)), fc = { 'G Fund': App.C.mil, 'F Fund': '#7cb342', 'C Fund': App.C.school, 'S Fund': '#1f8a8a', 'I Fund': App.C.va, 'L Income': '#9e9d24', 'L 2030': App.C.money, 'L 2035': '#c2185b', 'L 2040': '#6d4c41' };
      App.chart(App.$('#tfh', el), { type: 'line', data: { labels: rows.map(r => r[0].slice(0, 7)), datasets: TP.funds.map((f, i) => ({ f, i })).filter(x => IV.funds.includes(x.f)).map(({ f, i }) => {
        const base = (rows.find(r => r[i + 1] != null) || [])[i + 1];
        return { label: f, data: rows.map(r => r[i + 1] != null && base ? 10000 * r[i + 1] / base : null), borderColor: fc[f] || App.C.muted, backgroundColor: fc[f] || App.C.muted, pointRadius: 0, borderWidth: 2, spanGaps: true }; }) },
        options: { interaction: { mode: 'index', intersect: false }, scales: { y: { ticks: { callback: App.moneyTick } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } } }, plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${money(c.parsed.y)}` } } } } });
    }
    const now = new Date().getFullYear();
    App.chart(App.$('#tspc', el), { type: 'line', data: { labels: lines[0].pts.map((_, i) => now + i), datasets: lines.map((l, li) => ({ label: l.n, data: l.pts.map(defl), borderColor: App.C[l.tone], backgroundColor: App.C[l.tone] + '22', fill: IV.show !== 'all', pointRadius: 0, borderWidth: 2.5, hidden: IV.show !== 'all' && IV.show !== String(li) })) },
      options: { interaction: { mode: 'index', intersect: false }, scales: { y: { ticks: { callback: App.moneyTick } }, x: { grid: { display: false } } }, plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${money(c.parsed.y)}` } } } } });
  } });
  // VA/FERS match: 1% automatic + 100% of first 3% + 50% of next 2%.
  function matchPct(p) { return 1 + Math.min(p, 3) + Math.max(0, Math.min(p, 5) - 3) * 0.5; }

  // ---------- Insurance ----------
  App.page({ id: 'insurance', title: 'Insurance', icon: '🛡', group: 'Money', tone: 'money', blurb: 'Health plans side by side for your expected year, plus life, auto and home.', render(el) {
    const S = App.S, N = S.ins = Object.assign({ pcp: 4, spec: 3, urgent: 1, er: 0, rxG: 1, rxB: 0, fehbPrem: 1400, hdhpPrem: 700, hdhpDed: 1750, hdhpOop: 7000, hdhpSeed: 900, hsaYou: 3600, auto: '', home: '' }, S.ins);
    const PV = App.v('insurance', { preset: 'mine' });
    const PRE = { light: { pcp: 1, spec: 0, urgent: 0, er: 0, rxG: 0, rxB: 0 }, typical: { pcp: 3, spec: 2, urgent: 1, er: 0, rxG: 1, rxB: 0 }, heavy: { pcp: 8, spec: 10, urgent: 2, er: 1, rxG: 3, rxB: 1 } };
    const U = PV.preset === 'mine' ? N : Object.assign({}, N, PRE[PV.preset]);
    const T = REF.tricare, mg = App.marginal(), r = App.planRating();
    const vg = REF.vaHealth.groups.find(x => r >= x.min);
    // Rough cost of the year's care before insurance, for the HDHP.
    const fullCost = U.pcp * 180 + U.spec * 320 + U.urgent * 220 + U.er * 2000 + U.rxG * 12 * 25 + U.rxB * 12 * 450;
    const visitCost = U.pcp * 180 + U.spec * 320 + U.urgent * 220 + U.er * 2000;
    // Copays, or the deductible first when it is bigger (Select), capped yearly.
    const tri = (p) => { const copays = U.pcp * p.pcp + U.spec * p.spec + U.urgent * p.urgent + U.er * p.er; const rx = U.rxG * 4 * T.rx.mailGeneric + U.rxB * 4 * T.rx.mailBrand; return { prem: p.fee, oop: Math.min(p.cap, Math.max(copays, Math.min(p.ded, visitCost)) + rx), tax: 0 }; };
    const taxRate = mg.fed + mg.mn + REF.tax.fica;
    const plans = T.plans.filter(p => p.id !== 'primeB').map(p => Object.assign({ name: p.name, note: p.note, tone: 'mil' }, tri(p)));
    plans.push({ name: 'FEHB regular plan (VA nurse)', tone: 'va', prem: num(N.fehbPrem, 1400), oop: U.pcp * 30 + U.spec * 45 + U.urgent * 45 + U.er * 150 + U.rxG * 12 * 10 + U.rxB * 12 * 60, tax: 0, note: 'Your share of the premium, taken before tax. Estimate: change it to the plan you pick.' });
    const hsaIn = Math.min(REF.limits.hsaSelf - num(N.hdhpSeed, 900), num(N.hsaYou, 0));
    const hdhpOop = Math.min(num(N.hdhpOop, 7000), Math.min(fullCost, num(N.hdhpDed, 1750)) + Math.max(0, fullCost - num(N.hdhpDed, 1750)) * 0.2);
    plans.push({ name: 'FEHB high-deductible plan + HSA (VA nurse)', tone: 'va', prem: num(N.hdhpPrem, 700), oop: hdhpOop, tax: -(hsaIn * taxRate) - num(N.hdhpSeed, 900), note: `The plan puts ${money(num(N.hdhpSeed, 900))} in your HSA, and your ${money(hsaIn)} goes in before tax (saves about ${Math.round(taxRate * 100)}%). Unused money stays yours and can be invested. You must drop TRICARE to contribute.` });
    plans.forEach(p => { p.total = p.prem + p.oop + p.tax; });
    const best = Math.min(...plans.map(p => p.total));
    const autoRow = S.budget.rows.find(x => /auto ins|car ins|national general|geico|progressive|usaa|state farm/i.test(x.name));
    const homeRow = S.budget.rows.find(x => /home ins|homeowner/i.test(x.name));
    el.innerHTML = `
      <div class="panel"><h3>Health plans for one year</h3>
        <div class="row wrap slicer"><span class="small muted">Kind of year (this page only):</span>${App.seg('preset', [['mine', 'My numbers'], ['light', 'Healthy year'], ['typical', 'Typical year'], ['heavy', 'Rough year']], PV.preset)}</div>
        <div class="chart-box"><canvas id="insc"></canvas></div>
        <p class="small">${PV.preset === 'mine' ? 'Using your numbers below.' : 'Using a sample year. Pick "My numbers" to use what you typed below.'} The table adds up premiums, copays and tax savings.</p>
        <div class="row wrap ins-inputs ${PV.preset === 'mine' ? '' : 'dim'}">${field('pcp', 'Primary care visits', N.pcp, 'min="0"')}${field('spec', 'Specialist visits', N.spec, 'min="0"')}${field('urgent', 'Urgent care', N.urgent, 'min="0"')}${field('er', 'ER visits', N.er, 'min="0"')}${field('rxG', 'Generic drugs (monthly)', N.rxG, 'min="0"')}${field('rxB', 'Brand drugs (monthly)', N.rxB, 'min="0"')}</div>
        <div class="table-wrap"><table class="simple"><thead><tr><th>Plan</th><th>Premium</th><th>Your costs</th><th>HSA and tax</th><th>Total a year</th></tr></thead><tbody>
          ${plans.map(p => `<tr class="${p.total === best ? 'best' : ''}"><td><span class="chip ${p.tone}">${p.tone === 'mil' ? 'Retiree' : 'VA job'}</span> <b>${esc(p.name)}</b><div class="small muted">${p.note}</div></td><td>${money(p.prem)}</td><td>${money(p.oop)}</td><td>${p.tax ? '−' + money(-p.tax) : '—'}</td><td><b>${money(p.total)}</b>${p.total === best ? ' <span class="chip ok">lowest</span>' : ''}</td></tr>`).join('')}
        </tbody></table></div>
        <details><summary class="small">Change the FEHB estimates</summary><div class="row wrap">${field('fehbPrem', 'Regular plan premium $/yr', N.fehbPrem)}${field('hdhpPrem', 'HDHP premium $/yr', N.hdhpPrem)}${field('hdhpDed', 'HDHP deductible $', N.hdhpDed)}${field('hdhpOop', 'HDHP out-of-pocket max $', N.hdhpOop)}${field('hdhpSeed', 'Plan deposit to HSA $', N.hdhpSeed)}${field('hsaYou', 'You put in HSA $/yr', N.hsaYou)}</div><p class="small muted">2027 HSA limit ${money(REF.limits.hsaSelf)} total (plan + you), +${money(REF.limits.hsaCatchUp55)} at 55. Premiums are estimates: look up real 2027 ones at opm.gov/healthcare-insurance when you get a VA offer.</p></details>
        <p class="small muted">TRICARE numbers are 2027 Group A (you joined in 2004). Care cost before insurance is a rough guess (${money(fullCost)} this year) used only for the high-deductible plan.</p>
      </div>
      <div class="grid3">
        <div class="panel"><h3>TRICARE rules to know</h3><ul class="clean small">${T.rules.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <div class="panel"><h3>VA health care at ${r}%</h3><p>${esc(vg.text)}</p><p class="small">You can use VA and TRICARE together: VA for rated conditions, TRICARE for the rest. ${esc(REF.vaHealth.hsa)}</p><p class="small"><a href="https://www.va.gov/health-care/apply-for-health-care-form-10-10ez/introduction" target="_blank" rel="noopener">Apply with VA Form 10-10EZ</a></p></div>
        <div class="panel"><h3>My take</h3><p class="small">${best === plans[1].total ? 'TRICARE Select is the cheapest for the year you described. ' : ''}As a retiree, TRICARE Select (${money(T.plans[1].fee)} a year) is hard to beat. The HSA plan only wins if you are healthy, max the HSA and invest it; it acts like a second Roth IRA for medical bills. If you take a VA job, compare once you see the real 2027 FEHB premiums.</p></div>
      </div>
      <div class="panel"><h3>Life insurance</h3><table class="simple left">${REF.life.options.map(o => `<tr><td><b>${o.t}</b></td><td class="small">${o.what}${o.max ? `<div><b>How to use it:</b> ${o.max}</div>` : ''}</td></tr>`).join('')}</table>
        <p class="small"><b>Key date:</b> ${App.fact('ret.date') ? `apply for VGLI with no health questions by ${App.fmtDate(new Date(new Date(App.fact('ret.date') + 'T12:00:00').getTime() + 240 * 864e5))} (240 days after retiring).` : 'apply for VGLI within 240 days of retiring to skip health questions.'}</p></div>
      <div class="grid3">
        <div class="panel"><h3>Auto insurance</h3>${field('auto', 'What you pay a year $', N.auto || (autoRow ? Math.round(autoRow.amt * ({ monthly: 12, quarterly: 4, yearly: 1, weekly: 52, once: 1 })[autoRow.freq]) : ''), 'min="0"')}
          ${autoRow ? `<p class="small muted">From your budget row "${esc(autoRow.name)}".</p>` : ''}${savings(REF.saveTips.auto, num(N.auto, autoRow ? autoRow.amt * ({ monthly: 12, quarterly: 4, yearly: 1, weekly: 52, once: 1 })[autoRow.freq] : 0))}</div>
        <div class="panel"><h3>Homeowner insurance</h3>${field('home', 'What you pay a year $', N.home, 'min="0"')}<p class="small muted">${homeRow ? `From "${esc(homeRow.name)}".` : 'Yours may be inside the PennyMac escrow payment. Check your escrow statement.'}</p>${savings(REF.saveTips.home, num(N.home, 0))}</div>
      </div>`;
    bindFields(el, N, 'insurance');
    App.bindSeg(el, 'insurance');
    App.chart(App.$('#insc', el), { type: 'bar', data: { labels: plans.map(p => p.name.replace(' (Group A)', '').replace(' (VA nurse)', '')), datasets: [
      { label: 'Premium', data: plans.map(p => p.prem), backgroundColor: App.C.money },
      { label: 'Copays and costs', data: plans.map(p => p.oop), backgroundColor: '#e0a64a' },
      { label: 'HSA and tax savings', data: plans.map(p => p.tax), backgroundColor: App.C.ok },
      { type: 'line', label: 'Total', data: plans.map(p => p.total), borderColor: App.C.va, backgroundColor: App.C.va, showLine: false, pointRadius: 7, pointStyle: 'rectRot' }] },
      options: { indexAxis: 'y', interaction: { mode: 'index', intersect: false }, scales: { x: { stacked: true, ticks: { callback: App.moneyTick } }, y: { stacked: true, grid: { display: false } } }, plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${money(c.parsed.x)}` } } } } });
  } });
  function savings(tips, yr) {
    return `${yr ? `<p>Shopping and the tips below often save <b>${money(yr * 0.1)} to ${money(yr * 0.25)}</b> a year (10 to 25%). These are typical ranges, not quotes.</p>` : ''}<ul class="clean small">${tips.map(([t, s]) => `<li>${esc(t)} <span class="muted">· ${esc(s)}</span></li>`).join('')}</ul>`;
  }
})();
