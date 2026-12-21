// VA nurse (Chapter 38), nurse jobs nationwide, civilian nurse jobs.
(function () {
  const { esc, money, fmtDate } = App;
  const HOME_COL = () => (REF.col.metros['Minneapolis-St. Paul-Bloomington, MN-WI'] || { all: 100 }).all;

  // ---------- Home budget: sell the current house + VA loan ----------
  App.homeModel = (o = {}) => {
    const S = App.S, H = S.home = Object.assign({ sellPct: 7, rate: 6.25, years: 30, dti: 41, insMo: 175, debtMo: '' }, S.home);
    const value = +(App.fact('home.value') || 0), owed = +(App.fact('home.owed') || 0);
    const equity = Math.max(0, value * (1 - H.sellPct / 100) - owed);
    const debts = H.debtMo !== '' ? +H.debtMo : +(App.fact('debt.monthly') || 0);
    const M0 = App.incomeModel();
    const otherWages = o.wage != null ? o.wage : M0.wages; // yearly nurse pay to use
    const grossMo = M0.retMo + M0.vaMo + otherWages / 12;
    const pay = Math.max(0, grossMo * H.dti / 100 - debts);
    const r = H.rate / 1200, n = H.years * 12, k = r / (1 - Math.pow(1 + r, -n));
    const t = (o.taxPct != null ? o.taxPct : REF.propTax.rows.MN) / 100 / 12;
    const price = Math.max(0, (pay - H.insMo + equity * k) / (k + t));
    const loan = Math.max(0, price - equity);
    const feeWaived = App.planRating() >= 10;
    return { H, value, owed, equity, debts, grossMo, pay, price, loan, feeWaived, haveHome: value > 0 };
  };
  const realtor = (city, st, max) => `https://www.realtor.com/realestateandhomes-search/${encodeURIComponent((city || '').replace(/\s+/g, '-'))}_${st}/lot-sqft-87120${max ? '/price-na-' + Math.round(max / 1000) * 1000 : ''}/radius-25`;

  const budgetPanel = (el, note) => {
    const B = App.homeModel(), H = B.H;
    return `<div class="panel tone-money-box"><h3>Your home budget</h3>
      ${!B.haveHome ? `<div class="callout warn panel">Your home value and loan balance are not approved yet, so the budget assumes $0 from selling. ${App.needs('home.value')}</div>` : ''}
      <div class="tiles">
        <div class="tile tone-money"><div class="eyebrow">Cash from selling your house</div><div class="big">${money(B.equity)}</div><div class="small muted">${money(B.value)} value − ${H.sellPct}% selling costs − ${money(B.owed)} owed</div></div>
        <div class="tile tone-money"><div class="eyebrow">Max house payment</div><div class="big">${money(B.pay)}</div><div class="small muted">${H.dti}% of ${money(B.grossMo)} gross a month, minus ${money(B.debts)} other debts</div></div>
        <div class="tile tone-money"><div class="eyebrow">Price you could buy (MN taxes)</div><div class="big">${money(B.price)}</div><div class="small muted">VA loan ${money(B.loan)} at ${H.rate}%, ${B.feeWaived ? 'no funding fee (rating 10%+)' : 'plus VA funding fee'}</div></div>
      </div>
      <div class="row wrap small">
        <label>Mortgage rate <input type="number" step="0.125" data-h="rate" value="${H.rate}">%</label>
        <label>Debt-to-income limit <input type="number" step="1" data-h="dti" value="${H.dti}">%</label>
        <label>Other monthly debts $<input type="number" data-h="debtMo" value="${H.debtMo}" placeholder="${B.debts}"></label>
        <label>Home insurance a month $<input type="number" data-h="insMo" value="${H.insMo}"></label>
        <label>Selling costs <input type="number" data-h="sellPct" value="${H.sellPct}">%</label>
      </div>
      <p class="small muted">${note || ''} Income used: Army retired pay + VA pay at ${App.planRating()}% + the nurse jobs switched on in Income. VA lenders look at a 41% debt-to-income limit and "residual income"; a lender's pre-approval is the real number.</p></div>`;
  };
  const bindBudget = (el) => el.querySelectorAll('[data-h]').forEach(i => i.onchange = () => { App.S.home[i.dataset.h] = i.value === '' ? '' : +i.value; App.save('home'); App.rerender(); });

  // Items from documents you gave me (approved in the Inbox), plus a total rewards estimate.
  const flyerPanel = (g, steps) => {
    const S = App.S, fs = Object.values(S.facts).filter(f => f.page === 'vanurse' && f.status === 'approved' && f.kind === 'note');
    const fehb = +(App.fact('vanurse.fehbValue') || 0), pto = +(App.fact('vanurse.ptoDays') || 0), fers = +(App.fact('vanurse.fersPct') || 0);
    const pay = steps[0], hr = pay / 2080;
    const rows = [['Salary (step 1)', pay], ['Social Security paid by VA (6.2%)', pay * 0.062], ['Medicare paid by VA (1.45%)', pay * 0.0145], ['TSP: VA puts in up to 5%', pay * 0.05]];
    if (fehb) rows.push(['Health insurance VA pays (flyer value)', fehb]);
    if (fers) rows.push([`Pension: VA pays ${fers}% into FERS`, pay * fers / 100]);
    if (pto) rows.push([`Paid time off (${pto} days × 8 hours)`, hr * 8 * pto]);
    const total = rows.reduce((s, r) => s + r[1], 0);
    return `<div class="panel"><h3>Total rewards for ${esc(g.name.split(' (')[0])}</h3>
      <table class="simple">${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${money(r[1])}</td></tr>`).join('')}<tr><td><b>Estimated total a year</b></td><td><b>${money(total)}</b></td></tr></table>
      <p class="small muted">${fehb || pto || fers ? 'Lines from the Minneapolis VA Total Rewards flyer are included because you approved them.' : 'Approve the flyer items in the Inbox to add health insurance, pension and paid time off to this total.'} You may skip FEHB and use TRICARE, which would drop the health insurance line.</p>
      ${fs.length ? `<h3>From your documents</h3>${fs.map(f => `<div class="benefit"><b>${esc(f.label)}</b><p>${esc(f.value)}</p>${f.note ? `<p class="small muted">${esc(f.note)}</p>` : ''}<p class="small muted">Source: ${esc(f.source)}</p></div>`).join('')}` : ''}</div>`;
  };

  // ---------- VA nurse ----------
  let grade = 'N1';
  App.page({ id: 'vanurse', title: 'VA nurse (Chapter 38)', icon: '🏥', group: 'Jobs', tone: 'school', blurb: 'Minneapolis VA nurse pay in plain words, and every benefit with how to get the most from it.', render(el) {
    const V = REF.vaNurse, g = V.grades.find(x => x.id === grade);
    const steps = Array.from({ length: V.steps }, (_, i) => g.start + g.step * i);
    const groups = [...new Set(REF.vaNurseBenefits.map(b => b.g))];
    const NV = App.v('vanurse', { grp: 'RN', x: 'base' });
    el.innerHTML = `
      <div class="panel"><h3>How VA nurse pay works</h3>
        <ul class="clean">
          <li><b>Grade</b> is your level: Nurse I is where most new BSN nurses start. Nurse II usually comes after 1 to 2 years, and Nurse III is for charge, specialty or master's-level roles. APRN grades are for nurse practitioners.</li>
          <li><b>Step</b> is your seniority inside a grade. There are 12 steps, about 3% apart. A nurse board picks your starting step from your experience.</li>
          <li><b>Locality.</b> Each VA sets its own table to compete with local hospitals. These numbers are for the <b>Minneapolis VA (station 618)</b>, which also covers Hastings.</li>
          <li><b>Extras</b> on top: 10% for evening and night shifts, 25% for weekend shifts, double pay on holidays.</li>
        </ul></div>
      <div class="panel"><div class="row wrap"><h3 class="grow">Pay table, ${esc(fmtDate(V.asOf + 'T12:00:00'))}</h3>${V.grades.map(x => `<button class="btn sm ${x.id === grade ? 'primary' : ''}" data-g="${x.id}">${esc(x.name.split(' (')[0])}</button>`).join('')}</div>
        <p class="small muted">${esc(g.name)}</p>
        <table class="simple steps"><thead><tr><th>Step</th><th>Year</th><th>Hour</th><th>With nights (+10%)</th><th>With weekends (+25%)</th></tr></thead><tbody>
        ${steps.map((p, i) => `<tr><td>${i + 1}</td><td><b>${money(p)}</b></td><td>${money(p / 2080, 2)}</td><td>${money(p * 1.1)}</td><td>${money(p * 1.25)}</td></tr>`).join('')}</tbody></table>
        <p class="small muted">The "with" columns show what a year would pay if every shift had that extra. Most nurses land somewhere in between. Source: <a href="${esc(V.source.split(' ')[0])}" target="_blank" rel="noopener">VA nurse locality pay schedule</a>.</p></div>
      <div class="panel"><h3>Pay as you move up</h3>
        <div class="row wrap slicer"><span class="small muted">This chart only:</span>${App.seg('grp', [['RN', 'RN grades'], ['APRN', 'NP grades'], ['all', 'All grades']], NV.grp)}${App.seg('x', [['base', 'Base pay'], ['night', 'All nights +10%'], ['wknd', 'All weekends +25%']], NV.x)}</div>
        <div class="chart-box tall"><canvas id="vnc"></canvas></div>
        <p class="small muted">Each line is one grade across its 12 steps. Steps come about every 1 to 3 years, and the whole table also gets the yearly federal raise, which isn't shown.</p></div>
      ${flyerPanel(g, steps)}
      ${groups.map(gr => `<div class="panel"><h3>${esc(gr)}</h3>${REF.vaNurseBenefits.filter(b => b.g === gr).map(b => `
        <div class="benefit"><b>${esc(b.t)}</b><p>${esc(b.what)}</p><p class="foryou school"><b>Make the most of it:</b> ${esc(b.max)}</p></div>`).join('')}</div>`).join('')}
      <div class="panel"><h3>Open VA nurse jobs in Minnesota right now</h3>${jobList(REF.usajobs.jobs.filter(j => j.st === 'MN' && /VHA|Veterans/.test(j.ag)), 30)}</div>`;
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { grade = b.dataset.g; App.rerender(); });
    App.bindSeg(el, 'vanurse');
    const mult = { base: 1, night: 1.1, wknd: 1.25 }[NV.x], shown = V.grades.filter(x => NV.grp === 'all' || x.group === NV.grp);
    const gc = { N1: App.C.school, N2: '#5b8fd6', N3: '#1b3f73', A1: App.C.va, A2: '#9a7bd0', A3: '#45297a' };
    App.chart(App.$('#vnc', el), { type: 'line', data: { labels: Array.from({ length: V.steps }, (_, i) => 'Step ' + (i + 1)), datasets: shown.map(x => ({ label: x.name.split(' (')[0], data: Array.from({ length: V.steps }, (_, i) => (x.start + x.step * i) * mult), borderColor: gc[x.id], backgroundColor: gc[x.id], borderWidth: x.id === grade ? 4 : 2, pointRadius: x.id === grade ? 3 : 0 })) },
      options: { interaction: { mode: 'index', intersect: false }, scales: { y: { ticks: { callback: App.moneyTick } }, x: { grid: { display: false } } }, plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${money(c.parsed.y)} a year` } } } } });
  } });

  // ---------- shared job row ----------
  const tagChip = { psych: '<span class="chip va">psych</span>', np: '<span class="chip">NP</span>', newgrad: '<span class="chip ok">new grad</span>', lead: '<span class="chip">leader</span>' };
  const adj = (j) => j.col ? j.min * HOME_COL() / j.col : null;
  function jobList(jobs, limit) {
    if (!jobs.length) return '<p class="muted">None open right now.</p>';
    return `<div class="jobs">${jobs.slice(0, limit).map(j => {
      const a = adj(j), area = j.area ? REF.locality.areas.find(x => x.name === j.area) : null;
      return `<div class="job"><div class="job-main"><a href="${esc(j.url)}" target="_blank" rel="noopener"><b>${esc(j.t)}</b></a> ${j.tags.map(t => tagChip[t] || '').join(' ')}
        <div class="small">${esc(j.ag)}${j.sub ? ' · ' + esc(j.sub) : ''}</div>
        <div class="small muted">${esc(j.loc)} · ${esc(j.gr)} · ${esc(j.sch.split(' - ')[0])} · closes ${fmtDate(j.close + 'T12:00:00')}</div></div>
        <div class="job-pay"><b>${j.min > 1000 ? money(j.min) : '—'}</b><div class="small muted">${esc(j.sal.replace(/\s*\(.*\)/, ''))}</div>
          ${a && j.min > 1000 ? `<div class="small" title="Cost of living ${j.col} vs. 100 for the U.S. (${j.colWhere})">≈ ${money(a)} in Twin Cities dollars</div>` : ''}
          ${area ? `<div class="small muted">GS locality ${area.pct}%</div>` : ''}</div></div>`;
    }).join('')}</div>${jobs.length > limit ? `<p class="small muted">Showing ${limit} of ${jobs.length}.</p>` : ''}`;
  }

  // ---------- Nationwide ----------
  const F = { q: '', st: '', tag: '', sort: 'adj', hideLead: true, limit: 60 };
  App.page({ id: 'usajobs', title: 'Nurse jobs nationwide', icon: '🗺', group: 'Jobs', tone: 'school', noJump: true, blurb: 'Every open federal nurse job on USAJobs, with locality pay, cost of living, and what home on 2+ acres you could afford there.', render(el) {
    const all = REF.usajobs.jobs;
    let jobs = all.filter(j => (!F.st || j.st === F.st) && (!F.tag || j.tags.includes(F.tag)) && (!F.hideLead || !j.tags.includes('lead')) &&
      (!F.q || (j.t + ' ' + j.ag + ' ' + j.loc + ' ' + j.sub).toLowerCase().includes(F.q.toLowerCase())));
    const sorters = { adj: (a, b) => (adj(b) || 0) - (adj(a) || 0), pay: (a, b) => b.min - a.min, close: (a, b) => a.close.localeCompare(b.close), new: (a, b) => b.open.localeCompare(a.open) };
    jobs.sort(sorters[F.sort]);
    // State summary
    const UV = App.v('usajobs', { tab: 'states', kind: 'rn', chart: 'scatter' });
    const kindOk = (j) => UV.kind === 'rn' ? !j.tags.includes('np') && !j.tags.includes('lead') : j.tags.includes(UV.kind);
    const byState = {};
    all.forEach(j => { if (!j.st || j.min < 1000 || !kindOk(j)) return; (byState[j.st] = byState[j.st] || []).push(j); });
    const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
    const states = Object.entries(byState).map(([st, js]) => {
      const c = (REF.col.states[REF.stateNames[st]] || {}).all || 100, pay = med(js.map(j => j.min));
      const H = App.homeModel({ wage: pay, taxPct: REF.propTax.rows[st] });
      return { st, n: js.length, pay, col: c, adj: pay * HOME_COL() / c, tax: REF.stateRetTax.rows[st], price: H.price, city: js[0].city };
    }).sort((a, b) => b.adj - a.adj);
    const sel = F.st && states.find(s => s.st === F.st);
    const taxLbl = { full: 'not taxed', none: 'no income tax', partial: 'partly taxed', taxed: 'taxed' };
    const kindName = { rn: 'staff RN', newgrad: 'new grad friendly', psych: 'psych / mental health', np: 'nurse practitioner' }[UV.kind];
    el.innerHTML = `
      <div class="tabs">${App.seg('tab', [['states', '📊 Pay by state'], ['jobs', '🔎 Open jobs (' + all.length + ')'], ['budget', '🏡 Home budget'], ['locality', '📍 Locality pay']], UV.tab)}</div>
      <div ${UV.tab === 'budget' ? '' : 'hidden'}>${budgetPanel(el, 'The Pay by state tab swaps in a typical staff RN salary for each state and that state\'s property tax rate.')}</div>
      <div class="panel" ${UV.tab === 'states' ? '' : 'hidden'}><div class="row wrap"><h3 class="grow">Pay and cost of living by state</h3>${App.seg('chart', [['scatter', 'Pay vs cost of living'], ['bar', 'Top 15 by buying power']], UV.chart)}</div>
        <div class="row wrap slicer"><span class="small muted">Job type (this tab only):</span>${App.seg('kind', [['rn', 'Staff RN'], ['newgrad', 'New grad'], ['psych', 'Psych'], ['np', 'NP']], UV.kind)}</div>
        <div class="chart-box tall"><canvas id="usc"></canvas></div>
        <p class="small muted">${UV.chart === 'scatter' ? 'Each dot is a state: further right costs more to live, higher pays more. Up and to the left is the sweet spot. Green is Minnesota. Tap a dot to see that state\'s jobs.' : 'Median starting pay turned into Twin Cities dollars, so you can compare what the pay buys.'} ${states.length} states have open ${esc(kindName)} jobs.</p></div>
      <div class="panel" ${UV.tab === 'states' ? '' : 'hidden'}><h3>${esc(kindName[0].toUpperCase() + kindName.slice(1))} pay by state</h3>
        <p class="small muted">Median starting pay of open staff RN jobs (no NP or leader jobs). "Twin Cities dollars" adjusts for cost of living, so you can compare buying power. Tap a state to filter the jobs.</p>
        <div class="table-wrap"><table class="simple sortable"><thead><tr><th>State</th><th>Jobs</th><th>Median start</th><th>Cost of living</th><th>In Twin Cities dollars</th><th>Retired pay tax</th><th>2+ acre budget</th></tr></thead><tbody>
          ${states.map(s => `<tr class="${s.st === 'MN' ? 'home' : ''} ${s.st === F.st ? 'sel' : ''}" data-st="${s.st}"><td><b>${s.st}</b> ${esc(REF.stateNames[s.st])}</td><td>${s.n}</td><td>${money(s.pay)}</td><td>${s.col.toFixed(1)}</td><td><b>${money(s.adj)}</b></td><td>${esc(taxLbl[s.tax] || '?')}</td><td><a href="${realtor(s.city, s.st, s.price)}" target="_blank" rel="noopener">${money(s.price)} ↗</a></td></tr>`).join('')}
        </tbody></table></div>
        <p class="small muted">Cost of living: ${esc(REF.col.title)}. Retired pay tax: see Veteran benefits. Budget links open Realtor.com homes on 2+ acres within 25 miles, up to that price.</p></div>
      <div class="panel" ${UV.tab === 'jobs' ? '' : 'hidden'}>
        <div class="row wrap filters">
          <input type="search" id="jq" placeholder="Search title, agency, city" value="${esc(F.q)}">
          <select id="jst"><option value="">All states</option>${Object.keys(REF.stateNames).map(s => `<option ${s === F.st ? 'selected' : ''} value="${s}">${s} ${esc(REF.stateNames[s])}</option>`).join('')}</select>
          <select id="jtag"><option value="">All jobs</option><option value="newgrad" ${F.tag === 'newgrad' ? 'selected' : ''}>New grad friendly</option><option value="psych" ${F.tag === 'psych' ? 'selected' : ''}>Psych / mental health</option><option value="np" ${F.tag === 'np' ? 'selected' : ''}>Nurse practitioner</option></select>
          <select id="jsort"><option value="adj" ${F.sort === 'adj' ? 'selected' : ''}>Most buying power</option><option value="pay" ${F.sort === 'pay' ? 'selected' : ''}>Highest pay</option><option value="close" ${F.sort === 'close' ? 'selected' : ''}>Closing soonest</option><option value="new" ${F.sort === 'new' ? 'selected' : ''}>Newest</option></select>
          <label class="small"><input type="checkbox" id="jlead" ${F.hideLead ? 'checked' : ''}> Hide manager jobs</label>
        </div>
        ${sel ? `<div class="callout panel"><b>${esc(REF.stateNames[sel.st])}:</b> typical staff RN start ${money(sel.pay)}, cost of living ${sel.col.toFixed(1)}, retired pay ${esc(taxLbl[sel.tax])}. With that pay you could buy about <b>${money(sel.price)}</b>. <a href="${realtor(sel.city, sel.st, sel.price)}" target="_blank" rel="noopener">See 2+ acre homes near ${esc(sel.city)} ↗</a></div>` : ''}
        <p class="small muted">${jobs.length} of ${all.length} jobs · USAJobs data from ${fmtDate(REF.usajobs.asOf + 'T12:00:00')} (refreshes daily)</p>
        ${jobList(jobs, F.limit)}
        ${jobs.length > F.limit ? '<button class="btn" id="more">Show more</button>' : ''}
      </div>
      <div class="panel" ${UV.tab === 'locality' ? '' : 'hidden'}><h3>Federal locality pay (General Schedule jobs)</h3>
        <p class="small muted">GS nurse jobs (DHA, IHS, prisons) add this much to base pay. VA nurses use their own local tables instead, which are already in the posted pay.</p>
        <div class="loc-grid">${REF.locality.areas.slice().sort((a, b) => b.pct - a.pct).map(a => `<div class="loc ${/Minneapolis/.test(a.name) ? 'home' : ''}"><span>${esc(a.name)}</span><b>${a.pct}%</b></div>`).join('')}</div></div>`;
    bindBudget(el);
    const re = () => App.rerender();
    App.$('#jq', el).oninput = (e) => { F.q = e.target.value; F.limit = 60; re(); const q = App.$('#jq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); };
    App.$('#jst', el).onchange = (e) => { F.st = e.target.value; re(); };
    App.$('#jtag', el).onchange = (e) => { F.tag = e.target.value; re(); };
    App.$('#jsort', el).onchange = (e) => { F.sort = e.target.value; re(); };
    App.$('#jlead', el).onchange = (e) => { F.hideLead = e.target.checked; re(); };
    const m = App.$('#more', el); if (m) m.onclick = () => { F.limit += 60; re(); };
    el.querySelectorAll('tr[data-st]').forEach(tr => tr.onclick = (e) => { if (e.target.closest('a')) return; F.st = F.st === tr.dataset.st ? '' : tr.dataset.st; UV.tab = 'jobs'; re(); });
    App.bindSeg(el, 'usajobs');
    if (UV.tab === 'states' && states.length) {
      const pick = (st) => { F.st = st; F.tag = UV.kind === 'rn' ? '' : UV.kind; UV.tab = 'jobs'; re(); };
      if (UV.chart === 'scatter') {
        App.chart(App.$('#usc', el), { type: 'scatter', data: { datasets: [{ label: 'States', data: states.map(s => ({ x: s.col, y: s.pay, st: s.st, n: s.n })), pointRadius: states.map(s => Math.min(14, 4 + Math.sqrt(s.n) * 1.5)), backgroundColor: states.map(s => s.st === 'MN' ? App.C.mil : App.C.school + 'aa') }] },
          options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => { const d = c.raw; return `${REF.stateNames[d.st]}: ${money(d.y)} start, cost of living ${d.x.toFixed(1)}, ${d.n} jobs`; } } } },
            scales: { x: { title: { display: true, text: 'Cost of living (U.S. = 100)' } }, y: { title: { display: true, text: 'Median starting pay' }, ticks: { callback: App.moneyTick } } },
            onClick: (e, els) => { if (els.length) pick(states[els[0].index].st); } } });
      } else {
        const top = states.slice(0, 15);
        App.chart(App.$('#usc', el), { type: 'bar', data: { labels: top.map(s => s.st), datasets: [{ label: 'In Twin Cities dollars', data: top.map(s => s.adj), backgroundColor: top.map(s => s.st === 'MN' ? App.C.mil : App.C.school) }, { label: 'Posted pay', data: top.map(s => s.pay), backgroundColor: '#b9cbe6' }] },
          options: { interaction: { mode: 'index', intersect: false }, scales: { y: { ticks: { callback: App.moneyTick } }, x: { grid: { display: false } } }, plugins: { tooltip: { callbacks: { title: (it) => REF.stateNames[top[it[0].dataIndex].st], label: (c) => `${c.dataset.label}: ${money(c.parsed.y)}` } } },
            onClick: (e, els) => { if (els.length) pick(top[els[0].index].st); } } });
      }
    }
  } });

  // ---------- Civilian ----------
  App.page({ id: 'civjobs', title: 'Civilian nurse jobs', icon: '🩺', group: 'Jobs', tone: 'school', blurb: 'Twin Cities metro and Mayo Clinic Rochester: who is union, what they pay, their benefits, and per diem options for a new RN.', render(el) {
    const CJ = App.v('civjobs', { area: '', union: '', unit: 'hour' });
    const isUnion = (e) => e.union === 'MNA';
    const L = REF.civEmployers.list.filter(e => (!CJ.area || e.area === CJ.area) && (!CJ.union || (CJ.union === 'yes') === isUnion(e)));
    const ranged = L.filter(e => e.payLo);
    el.innerHTML = `
      <div class="panel"><h3>Pay ranges side by side</h3>
        <div class="row wrap slicer"><span class="small muted">This page only:</span>${App.seg('area', [['', 'All areas'], ['Twin Cities', 'Twin Cities'], ['Rochester', 'Rochester']], CJ.area)}${App.seg('union', [['', 'Union or not'], ['yes', 'Union'], ['no', 'Not union']], CJ.union)}${App.seg('unit', [['hour', 'Per hour'], ['year', 'Per year (36 hrs/wk)']], CJ.unit)}</div>
        ${ranged.length ? '<div class="chart-box"><canvas id="cjc"></canvas></div>' : '<p class="muted">No employers with a posted range match these choices.</p>'}
        <p class="small muted">The dot marks a published new grad starting rate. At 36 hours a week, $46 an hour is about $86,000 a year before shift extras. MNA hospitals in the metro share one contract with 10% raises over 2025–2028.</p>
        <button class="btn sm" id="useAllina">Use Allina's new grad rate ($46.20) in my Income page</button></div>
      <div class="cards">${L.map(e => `<article class="panel bcard cat-employment">
        <div class="row wrap"><span class="chip ${e.union === 'MNA' ? 'ok' : e.union === 'Not union' ? 'warn' : ''}">${esc(e.union === 'MNA' ? 'Union: Minnesota Nurses Association' : e.union)}</span><span class="chip">${esc(e.area)}</span></div>
        <h3>${esc(e.n)}</h3>
        <p><b>Pay:</b> ${esc(e.pay)}</p><p class="small"><b>Benefits:</b> ${esc(e.benefits)}</p>
        <p class="foryou school"><b>New grad:</b> ${esc(e.ng)}</p>
        <p class="small muted">Source: ${esc(e.src)}</p><a class="small" href="${esc(e.link)}" target="_blank" rel="noopener">Careers page ↗</a></article>`).join('')}</div>
      <div class="panel"><h3>Per diem shifts for a new RN</h3>
        <p class="small muted">Most hospital per diem work wants about a year of experience. Nursing homes and apps are the usual way in sooner. Per diem pays more per hour but has no benefits, which is fine for you because TRICARE and VA care already cover you.</p>
        <table class="simple"><thead><tr><th>Where</th><th>How it works</th><th>New grads?</th></tr></thead><tbody>
        ${REF.perDiem.list.map(p => `<tr><td><a href="${esc(p.link)}" target="_blank" rel="noopener"><b>${esc(p.n)}</b></a></td><td>${esc(p.how)}</td><td class="small">${esc(p.ng)}</td></tr>`).join('')}</tbody></table></div>
      <div class="panel"><h3>Open VA nurse jobs nearby</h3>${jobList(REF.usajobs.jobs.filter(j => j.st === 'MN' || (j.st === 'WI' && /Eau Claire|River Falls|Hudson/.test(j.loc))), 20)}</div>`;
    App.bindSeg(el, 'civjobs');
    const u = CJ.unit === 'year' ? 36 * 52 : 1, nm = (e) => e.n.split(' (')[0].replace(' Health Care System', ' VA');
    if (ranged.length) App.chart(App.$('#cjc', el), { type: 'bar', data: { labels: ranged.map(nm), datasets: [
      { label: 'Pay range', data: ranged.map(e => [e.payLo * u, e.payHi * u]), backgroundColor: ranged.map(e => isUnion(e) ? App.C.school : '#8fb0dd'), borderRadius: 6, barThickness: 18 },
      { type: 'scatter', label: 'New grad start', data: ranged.map((e, i) => e.newgrad ? { x: e.newgrad * u, y: nm(e) } : null).filter(Boolean), backgroundColor: App.C.money, pointRadius: 7 }] },
      options: { indexAxis: 'y', scales: { x: { ticks: { callback: (v) => u > 1 ? App.moneyTick(v) : '$' + v } }, y: { grid: { display: false } } },
        plugins: { tooltip: { callbacks: { label: (c) => Array.isArray(c.raw) ? `${money(c.raw[0], u > 1 ? 0 : 2)} to ${money(c.raw[1], u > 1 ? 0 : 2)}` : `New grad: ${money(c.raw.x, u > 1 ? 0 : 2)}` } } } } });
    App.$('#useAllina', el).onclick = () => { const I = App.incomeModel().I; I.civ.rate = 46.20; I.civ.on = true; App.save('income'); App.go('income'); };
  } });
})();
