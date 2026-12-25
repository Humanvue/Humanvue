// Home and Inbox. Every piece of your data arrives here first and is only used
// after you approve it.
(function () {
  const { esc, money, fmtDate } = App;

  App.fmtValue = (f) => {
    const v = f.value;
    if (f.kind === 'note') return esc(v);
    if (f.kind === 'expense') return `${esc(v.name)}: ${money(+v.amt, 2)} ${({ weekly: 'a week', monthly: 'a month', quarterly: 'every 3 months', yearly: 'a year', once: 'one time' })[v.freq] || ''}${v.cat ? ' · ' + esc(v.cat) : ''}`;
    if (f.kind === 'event') return `${esc(v.title)} · ${fmtDate(v.date + 'T12:00:00')}${v.end && v.end !== v.date ? ' to ' + fmtDate(v.end + 'T12:00:00') : ''}`;
    if (f.kind === 'leaveplan') { const d = new Date(), c = App.countdown(v.days, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
      return `${c.duty.length} duty days and ${c.drill.length} drill days left${c.lastDrill ? `, last drill ${fmtDate(c.lastDrill + 'T12:00:00')}` : ''}`; }
    if (f.kind === 'rettask') return `${esc(v.title)} · ${esc(v.when || 'due')} ${fmtDate(v.due + 'T12:00:00')}`;
    if (f.kind === 'condition') return `${esc(v.name)} — ${v.pct}%${v.dc ? ` (DC ${esc(v.dc)})` : ''}${v.limb ? ' · ' + ({ la: 'left arm', ra: 'right arm', ll: 'left leg', rl: 'right leg' }[v.limb]) : ''}`;
    if (f.unit === '$') return money(+v, 2);
    if (f.unit === '$/mo') return money(+v, 2) + ' a month';
    if (f.unit === '$/yr') return money(+v) + ' a year';
    if (f.unit === '%') return v + '%';
    if (f.unit === 'date') return fmtDate(v + 'T12:00:00');
    return esc(typeof v === 'object' ? JSON.stringify(v) : v);
  };

  App.page({ id: 'home', title: 'Home', icon: '⌂', group: 'Start', noJump: true, blurb: 'Where things stand, what is coming up, and what to do next.', render(el) {
    const S = App.S, r = App.planRating(), calc = App.combined(S.conds), n = App.pendingCount();
    const ret = App.fact('ret.pay'), retDate = App.fact('ret.date');
    const V = App.v('home', { r, show: 'net' });
    // Monthly money in four job scenarios, at the rating picked on this page only.
    const scen = [['Retired + VA pay', {}], ['+ VA nurse', { va: 1 }], ['+ Civilian nurse', { civ: 1 }], ['+ Civilian + per diem', { civ: 1, pd: 1 }]]
      .map(([label, on]) => ({ label, M: App.incomeModel({ r: V.r, on }) }));
    const bills = App.budgetMonthly ? App.budgetMonthly() : 0;
    // Take-home: VA pay is tax free. Retired pay carries only the tax it would owe
    // with no job, so it is the same in every column; a job's bar carries the rest.
    const retNetYr = scen[0].M.netYr - scen[0].M.vaMo * 12;
    const partYr = (M, key) => key === 'va' ? M.vaMo * 12 : V.show !== 'net' ? (key === 'ret' ? M.retMo * 12 : M.wages)
      : key === 'ret' ? retNetYr : M.netYr - M.vaMo * 12 - retNetYr;
    // Key dates from approved data, plus your next calendar items.
    const d = (s, add) => { const x = new Date(s + 'T12:00:00'); x.setDate(x.getDate() + add); return x; };
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const dates = [];
    if (retDate) {
      dates.push([d(retDate, -180), 'BDD claim window opens (180 days before)', 'va', '#/rating'], [d(retDate, -90), 'BDD claim window closes (90 days before)', 'va', '#/rating'],
        [d(retDate, 0), 'Retirement date', 'mil', '#/income'], [d(retDate, 60), 'Last day to pick FEDVIP dental and vision (60 days)', 'money', '#/insurance'],
        [d(retDate, 90), 'Last day to enroll in TRICARE (90 days)', 'money', '#/insurance'], [d(retDate, 120), 'SGLI coverage ends (120 days)', 'money', '#/insurance'],
        [d(retDate, 240), 'VGLI with no health questions ends (240 days)', 'money', '#/insurance']);
    }
    (S.cal.events || []).forEach(e => dates.push([new Date(e.date + 'T12:00:00'), e.title, e.type === 'other' ? '' : e.type, '#/calendar']));
    const soon = dates.filter(x => x[0] >= today).sort((a, b) => a[0] - b[0]).slice(0, 8);
    const todo = [];
    if (n) todo.push(['#/inbox', `Review ${n} item${n > 1 ? 's' : ''} in the Inbox`, 'Nothing is used until you approve it.']);
    if (!S.budget.rows.length) todo.push(['#/inbox', 'Import your budget file', 'Kurts-Plan-data-budget.json in Downloads › Claim Kit.']);
    if (App.fact('tsp.balance') === undefined) todo.push(['#/invest', 'Send your latest TSP statement', 'The Investments page uses an estimate until then.']);
    if (App.fact('home.value') === undefined) todo.push(['#/usajobs', 'Approve your home value', 'The home budget on Nurse jobs nationwide needs it.']);
    if (!(S.cal.events || []).length) todo.push(['#/calendar', 'Load your leave plan and school dates', 'Upload the Excel file or a screenshot on the Calendar page.']);
    el.innerHTML = `
      ${n ? `<a class="panel callout warn" href="#/inbox"><b>${n} item${n > 1 ? 's' : ''} waiting for your approval.</b> Nothing gets used in the math until you approve it.</a>` : ''}
      <div class="tiles">
        <a class="tile tone-va" href="#/rating"><div class="eyebrow">VA rating estimate</div><div class="big">${calc.rounded}%</div><div class="small muted">${calc.count} rated condition${calc.count === 1 ? '' : 's'} approved</div></a>
        <a class="tile tone-mil" href="#/income"><div class="eyebrow">Army retired pay</div><div class="big">${ret ? money(+ret) : '—'}</div><div class="small muted">${ret ? 'a month, before tax' : 'approve it in the Inbox'}</div></a>
        <a class="tile tone-mil" href="#/calendar"><div class="eyebrow">Retirement date</div><div class="big">${retDate ? fmtDate(retDate + 'T12:00:00') : '—'}</div><div class="small muted">${retDate ? Math.max(0, Math.ceil((new Date(retDate + 'T12:00:00') - today) / 864e5)) + ' days to go' : ''}</div></a>
        <a class="tile tone-money" href="#/budget"><div class="eyebrow">Bills a month</div><div class="big">${bills ? money(bills) : '—'}</div><div class="small muted">${S.budget.rows.length} budget rows</div></a>
      </div>
      <div class="panel"><div class="row wrap"><h3 class="grow">Money each month after you retire</h3>
          ${App.seg('show', [['net', 'Take-home'], ['gross', 'Before tax']], V.show)}</div>
        <div class="row wrap slicer"><span class="small muted">VA rating on this chart:</span>${App.seg('r', [50, 60, 70, 80, 90, 100].map(x => [x, x + '%']), V.r)}</div>
        <div class="chart-box tall"><canvas id="hc"></canvas></div>
        <p class="small muted">Each bar is a job choice. The line is your bills (${money(bills)} a month from the Budget page). Job pay comes from your Income page settings. In Take-home, all the extra tax a job adds comes out of the nursing part. Changing the rating here doesn't change any other page.</p></div>
      <div class="grid2">
        <div class="panel"><h3>Coming up</h3><ul class="clean">${soon.map(([t, label, tone, href]) => `<li class="row"><span class="chip ${tone}">${t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: t.getFullYear() !== today.getFullYear() ? 'numeric' : undefined })}</span><a class="grow" href="${href}">${esc(label)}</a></li>`).join('') || '<li class="muted">Approve your retirement date and calendar dates to see them here.</li>'}</ul></div>
        <div class="panel"><h3>Next steps</h3><ul class="clean">${todo.map(([href, t, sub]) => `<li><a href="${href}"><b>${esc(t)}</b></a><div class="small muted">${esc(sub)}</div></li>`).join('') || '<li class="muted">Nothing waiting on you.</li>'}</ul>
          <p class="small"><span class="chip mil">Military</span> <span class="chip school">School & nursing</span> <span class="chip va">VA</span> <span class="chip money">Money</span></p></div>
      </div>`;
    App.bindSeg(el, 'home');
    const src = (key, color, lab) => ({ label: lab, backgroundColor: color, order: 1, data: scen.map(s => partYr(s.M, key) / 12), stack: 'a' });
    App.chart(App.$('#hc', el), { type: 'bar', data: { labels: scen.map(s => s.label), datasets: [
      src('ret', App.C.mil, 'Army retired pay'), src('va', App.C.va, 'VA disability pay'), src('wages', App.C.school, 'Nursing pay'),
      { type: 'line', order: 0, label: 'Bills', data: scen.map(() => bills), borderColor: App.C.bad, backgroundColor: App.C.bad, pointRadius: 0, borderDash: [6, 4], borderWidth: 2 }] },
      options: { interaction: { mode: 'index', intersect: false }, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { callback: App.moneyTick } } },
        plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${money(c.parsed.y)}`, footer: (items) => { const i = items[0].dataIndex; const tot = items.filter(x => x.dataset.stack).reduce((t, x) => t + x.parsed.y, 0); return `Total ${money(tot)} · after bills ${money(tot - bills)}`; } } } } } });
  } });

  let tab = 'pending';
  App.page({ id: 'inbox', title: 'Inbox', icon: '✉', group: 'Start', blurb: 'Approve or reject each piece of data. Only approved data is used anywhere in the app.', render(el) {
    const S = App.S, all = Object.values(S.facts);
    const counts = { pending: 0, approved: 0, rejected: 0 }; all.forEach(f => counts[f.status]++);
    const list = all.filter(f => f.status === tab).sort((a, b) => (a.page || '').localeCompare(b.page || '') || (a.order || 0) - (b.order || 0));
    const byPage = {}; list.forEach(f => (byPage[f.page || 'other'] = byPage[f.page || 'other'] || []).push(f));
    const pageName = (id) => (App.pages.find(p => p.id === id) || { title: id }).title;
    el.innerHTML = `
      <div class="row wrap">
        ${['pending', 'approved', 'rejected'].map(t => `<button class="btn ${tab === t ? 'primary' : ''}" data-tab="${t}">${{ pending: 'Waiting', approved: 'Approved', rejected: 'Rejected' }[t]} (${counts[t]})</button>`).join('')}
        <span class="grow"></span>
        <label class="btn">Import a data file<input type="file" id="imp" accept=".json,application/json" hidden></label>
      </div>
      ${!list.length ? `<div class="panel muted">${tab === 'pending' ? 'Nothing waiting. When I prepare new data for you, import the file here and it shows up in this list.' : 'Nothing here yet.'}</div>` : ''}
      ${Object.entries(byPage).map(([pg, fs]) => `<section class="panel"><div class="row wrap"><h3 class="grow">${esc(pageName(pg))} <span class="small muted">(${fs.length})</span></h3>${tab === 'pending' && fs.length > 1 ? `<button class="btn ok" data-all="${esc(pg)}">✓ Approve all ${fs.length} after reading them</button>` : ''}</div>${fs.map(f => `
        <div class="fact ${f.status}">
          <div class="fact-main"><div class="fact-label">${esc(f.label)}</div><div class="fact-value">${App.fmtValue(f)}</div>
            ${f.prev !== undefined && f.kind !== 'leaveplan' ? `<div class="small muted">Replaces: ${esc(typeof f.prev === 'object' ? JSON.stringify(f.prev) : f.prev)}</div>` : ''}
            ${f.note ? `<div class="small">${esc(f.note)}</div>` : ''}
            <div class="small muted">Source: ${esc(f.source || 'unknown')} · added ${fmtDate(f.addedAt)}${f.decidedAt ? ' · decided ' + fmtDate(f.decidedAt) : ''}</div></div>
          <div class="fact-act">${f.status !== 'approved' ? `<button class="btn ok" data-ok="${esc(f.key)}">✓ Approve</button>` : ''}${f.status !== 'rejected' ? `<button class="btn bad" data-no="${esc(f.key)}">✗ Reject</button>` : ''}${f.status !== 'pending' ? `<button class="btn" data-undo="${esc(f.key)}">Move back to waiting</button>` : ''}</div>
        </div>`).join('')}</section>`).join('')}`;
    el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; App.rerender(); });
    el.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => { App.decide(b.dataset.ok, 'approved'); App.rerender(); });
    el.querySelectorAll('[data-no]').forEach(b => b.onclick = () => { App.decide(b.dataset.no, 'rejected'); App.rerender(); });
    el.querySelectorAll('[data-all]').forEach(b => b.onclick = () => { if (!confirm('Approve all ' + byPage[b.dataset.all].length + ' items in this section?')) return; byPage[b.dataset.all].forEach(f => App.decide(f.key, 'approved')); App.rerender(); });
    el.querySelectorAll('[data-undo]').forEach(b => b.onclick = () => { App.decide(b.dataset.undo, 'pending'); App.rerender(); });
    App.$('#imp', el).onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        const facts = Array.isArray(data) ? data : data.facts;
        if (!Array.isArray(facts)) throw new Error('No facts list in this file');
        const r = App.propose(facts, file.name);
        alert(`${r.added} new and ${r.changed} changed items added to Waiting.`);
        tab = 'pending'; App.rerender();
      } catch (err) { alert('Could not read that file: ' + err.message); }
    };
  } });
})();
