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
    const max = Math.max(...lines.map(l => l.pts[yrs]), 1), W = 640, H = 220;
    const path = (pts) => pts.map((v, i) => `${i ? 'L' : 'M'}${(i / yrs * (W - 70) + 60).toFixed(1)},${(H - 25 - v / max * (H - 40)).toFixed(1)}`).join(' ');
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
        <svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Growth chart">
          ${[0, .5, 1].map(f => `<line x1="60" x2="${W - 10}" y1="${H - 25 - f * (H - 40)}" y2="${H - 25 - f * (H - 40)}" stroke="#e2e5e0"/><text x="55" y="${H - 21 - f * (H - 40)}" text-anchor="end" font-size="11" fill="#66706a">${money(max * f / 1000)}k</text>`).join('')}
          <text x="60" y="${H - 6}" font-size="11" fill="#66706a">now</text><text x="${W - 10}" y="${H - 6}" text-anchor="end" font-size="11" fill="#66706a">${yrs} yrs</text>
          ${lines.map(l => `<path d="${path(l.pts)}" fill="none" stroke="var(--${l.tone})" stroke-width="2.5"/>`).join('')}
        </svg>
        ${lines.map(l => `<div class="row"><span class="dot" style="background:var(--${l.tone})"></span><span class="grow">${esc(l.n)}</span><b>${money(l.pts[yrs])}</b></div>`).join('')}
        <p class="small muted">Assumes ${num(V.ret, 6)}% a year and the same pay each year. Real returns go up and down. Not financial advice from a licensed advisor.</p></div>
      <div class="panel"><h3>Guidance</h3><ul class="clean">${tips.map(([c, t, d]) => `<li><span class="chip ${c}">${c === 'ok' ? 'tip' : 'first'}</span> <b>${t}</b><div class="small">${d}</div></li>`).join('')}</ul></div>
      <div class="panel"><h3>TSP funds in plain words</h3><table class="simple left">${L.tspFunds.map(f => `<tr><td><b>${f.name}</b></td><td>${f.what}</td><td>${'●'.repeat(f.risk)}${'○'.repeat(5 - f.risk)}</td></tr>`).join('')}</table></div>`;
    bindFields(el, V, 'invest');
  } });
  // VA/FERS match: 1% automatic + 100% of first 3% + 50% of next 2%.
  function matchPct(p) { return 1 + Math.min(p, 3) + Math.max(0, Math.min(p, 5) - 3) * 0.5; }

  // ---------- Insurance ----------
  App.page({ id: 'insurance', title: 'Insurance', icon: '🛡', group: 'Money', tone: 'money', blurb: 'Health plans side by side for your expected year, plus life, auto and home.', render(el) {
    const S = App.S, N = S.ins = Object.assign({ pcp: 4, spec: 3, urgent: 1, er: 0, rxG: 1, rxB: 0, fehbPrem: 1400, hdhpPrem: 700, hdhpDed: 1750, hdhpOop: 7000, hdhpSeed: 900, hsaYou: 3600, auto: '', home: '' }, S.ins);
    const T = REF.tricare, mg = App.marginal(), r = App.planRating();
    const vg = REF.vaHealth.groups.find(x => r >= x.min);
    // Rough cost of the year's care before insurance, for the HDHP.
    const fullCost = N.pcp * 180 + N.spec * 320 + N.urgent * 220 + N.er * 2000 + N.rxG * 12 * 25 + N.rxB * 12 * 450;
    const visitCost = N.pcp * 180 + N.spec * 320 + N.urgent * 220 + N.er * 2000;
    // Copays, or the deductible first when it is bigger (Select), capped yearly.
    const tri = (p) => { const copays = N.pcp * p.pcp + N.spec * p.spec + N.urgent * p.urgent + N.er * p.er; const rx = N.rxG * 4 * T.rx.mailGeneric + N.rxB * 4 * T.rx.mailBrand; return { prem: p.fee, oop: Math.min(p.cap, Math.max(copays, Math.min(p.ded, visitCost)) + rx), tax: 0 }; };
    const taxRate = mg.fed + mg.mn + REF.tax.fica;
    const plans = T.plans.filter(p => p.id !== 'primeB').map(p => Object.assign({ name: p.name, note: p.note, tone: 'mil' }, tri(p)));
    plans.push({ name: 'FEHB regular plan (VA nurse)', tone: 'va', prem: num(N.fehbPrem, 1400), oop: N.pcp * 30 + N.spec * 45 + N.urgent * 45 + N.er * 150 + N.rxG * 12 * 10 + N.rxB * 12 * 60, tax: 0, note: 'Your share of the premium, taken before tax. Estimate: change it to the plan you pick.' });
    const hsaIn = Math.min(REF.limits.hsaSelf - num(N.hdhpSeed, 900), num(N.hsaYou, 0));
    const hdhpOop = Math.min(num(N.hdhpOop, 7000), Math.min(fullCost, num(N.hdhpDed, 1750)) + Math.max(0, fullCost - num(N.hdhpDed, 1750)) * 0.2);
    plans.push({ name: 'FEHB high-deductible plan + HSA (VA nurse)', tone: 'va', prem: num(N.hdhpPrem, 700), oop: hdhpOop, tax: -(hsaIn * taxRate) - num(N.hdhpSeed, 900), note: `The plan puts ${money(num(N.hdhpSeed, 900))} in your HSA, and your ${money(hsaIn)} goes in before tax (saves about ${Math.round(taxRate * 100)}%). Unused money stays yours and can be invested. You must drop TRICARE to contribute.` });
    plans.forEach(p => { p.total = p.prem + p.oop + p.tax; });
    const best = Math.min(...plans.map(p => p.total));
    const autoRow = S.budget.rows.find(x => /auto ins|car ins|national general|geico|progressive|usaa|state farm/i.test(x.name));
    const homeRow = S.budget.rows.find(x => /home ins|homeowner/i.test(x.name));
    el.innerHTML = `
      <div class="panel"><h3>Health plans for one year</h3>
        <p class="small">Tell me about a normal year and the table adds up premiums, copays and tax savings.</p>
        <div class="row wrap ins-inputs">${field('pcp', 'Primary care visits', N.pcp, 'min="0"')}${field('spec', 'Specialist visits', N.spec, 'min="0"')}${field('urgent', 'Urgent care', N.urgent, 'min="0"')}${field('er', 'ER visits', N.er, 'min="0"')}${field('rxG', 'Generic drugs (monthly)', N.rxG, 'min="0"')}${field('rxB', 'Brand drugs (monthly)', N.rxB, 'min="0"')}</div>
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
  } });
  function savings(tips, yr) {
    return `${yr ? `<p>Shopping and the tips below often save <b>${money(yr * 0.1)} to ${money(yr * 0.25)}</b> a year (10 to 25%). These are typical ranges, not quotes.</p>` : ''}<ul class="clean small">${tips.map(([t, s]) => `<li>${esc(t)} <span class="muted">· ${esc(s)}</span></li>`).join('')}</ul>`;
  }
})();
