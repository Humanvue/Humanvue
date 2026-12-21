// Budget: every expense on its own editable row, never grouped. Approved
// expense facts from the Inbox become rows; you can add, edit and delete rows.
(function () {
  const { esc, money, uid } = App;
  const FREQ = { weekly: ['a week', 52 / 12], monthly: ['a month', 1], quarterly: ['every 3 months', 1 / 3], yearly: ['a year', 1 / 12], once: ['one time', 0] };
  const CATS = ['Housing', 'Utilities', 'Debt', 'Car', 'Food', 'Health', 'Insurance', 'Subscriptions', 'Shopping', 'Pets', 'Fun', 'Giving', 'School', 'Home & yard', 'Savings', 'Taxes', 'Other'];
  const perMonth = (r) => (+r.amt || 0) * (FREQ[r.freq] || FREQ.monthly)[1];
  App.budgetMonthly = () => App.S.budget.rows.filter(r => !r.off).reduce((t, r) => t + perMonth(r), 0);

  App.syncers.expense = (f) => {
    const B = App.S.budget, i = B.rows.findIndex(r => r.factKey === f.key);
    if (f.status === 'approved') {
      const row = Object.assign({ id: uid(), factKey: f.key, note: f.note || '' }, f.value);
      if (i >= 0) B.rows[i] = Object.assign(B.rows[i], f.value); else B.rows.push(row);
    } else if (i >= 0 && !B.rows[i].edited) B.rows.splice(i, 1);
  };

  let sort = { k: 'month', dir: -1 }, filt = '', catF = '';
  App.page({ id: 'budget', title: 'Budget', icon: '📒', group: 'Money', tone: 'money', blurb: 'Every expense on its own line. Click any cell to change it. Nothing is grouped.', render(el) {
    const S = App.S, B = S.budget, M = App.incomeModel();
    const pendingExp = Object.values(S.facts).filter(f => f.kind === 'expense' && f.status === 'pending').length;
    const monthly = App.budgetMonthly(), once = B.rows.filter(r => r.freq === 'once' && !r.off).reduce((t, r) => t + (+r.amt || 0), 0);
    const net = M.netYr / 12, left = net - monthly;
    let rows = B.rows.filter(r => (!filt || (r.name + ' ' + (r.note || '')).toLowerCase().includes(filt)) && (!catF || r.cat === catF));
    const key = { name: r => r.name.toLowerCase(), cat: r => r.cat || '', amt: r => +r.amt || 0, month: perMonth, freq: r => r.freq, none: () => 0 };
    rows.sort((a, b) => { const x = key[sort.k](a), y = key[sort.k](b); return (x > y ? 1 : x < y ? -1 : 0) * sort.dir; });
    const CV = App.v('budget', { per: 'month', cat: '' }); CV.cat = catF;
    const live = B.rows.filter(r => !r.off && r.freq !== 'once');
    const byCat = {}; live.forEach(r => { byCat[r.cat || 'Other'] = (byCat[r.cat || 'Other'] || 0) + perMonth(r); });
    const cats = Object.keys(byCat).sort((a, b) => byCat[b] - byCat[a]);
    const th = (k, t) => `<th><button class="link" data-sort="${k}">${t}${sort.k === k ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</button></th>`;
    const have = (re) => B.rows.some(r => new RegExp(re, 'i').test(r.name + ' ' + (r.note || '')));
    el.innerHTML = `
      ${pendingExp ? `<a class="panel callout warn" href="#/inbox">${pendingExp} expenses from your old files are waiting in the Inbox. Approve them and they show up here as rows.</a>` : ''}
      ${!B.rows.length && !pendingExp ? `<div class="panel callout">No expenses yet. Import <b>Kurts-Plan-data-budget.json</b> (in Downloads › Claim Kit) on the Inbox page, or add rows below.</div>` : ''}
      <div class="tiles">
        <div class="tile tone-money"><div class="eyebrow">Bills a month</div><div class="big">${money(monthly)}</div><div class="small muted">${B.rows.filter(r => r.freq !== 'once' && !r.off).length} recurring rows, yearly and weekly turned into monthly</div></div>
        <div class="tile tone-money"><div class="eyebrow">Take-home a month</div><div class="big">${money(net)}</div><div class="small muted">from the <a href="#/income">Income</a> page toggles</div></div>
        <div class="tile ${left >= 0 ? 'tone-mil' : ''}"><div class="eyebrow">Left over a month</div><div class="big" style="color:var(--${left >= 0 ? 'ok' : 'bad'})">${money(left)}</div><div class="small muted">${left >= 0 ? 'room for savings and debt payoff' : 'spending more than you bring home'}</div></div>
        <div class="tile"><div class="eyebrow">One-time costs</div><div class="big">${money(once)}</div><div class="small muted">not in the monthly total</div></div>
      </div>
      ${B.rows.length ? `<div class="panel"><div class="row wrap"><h3 class="grow">Where the money goes</h3>${App.seg('per', [['month', 'Per month'], ['year', 'Per year']], CV.per)}</div>
        <div class="row wrap slicer"><span class="small muted">Category (this page only):</span>${App.seg('cat', [['', 'All']].concat(cats.map(c => [c, c])), catF)}</div>
        <div class="grid2"><div class="chart-box"><canvas id="bdo"></canvas></div><div class="chart-box tall"><canvas id="btop"></canvas></div></div>
        <p class="small muted">Left: share of recurring bills by category${catF ? '' : '; click a slice to filter'}. Right: the biggest ${catF ? esc(catF) + ' ' : ''}bills. Rows you switched off are left out.</p></div>` : ''}
      <div class="panel">
        <div class="filters row wrap"><input id="bf" placeholder="Search expenses" value="${esc(filt)}"> <select id="bc"><option value="">All categories</option>${CATS.map(c => `<option ${c === catF ? 'selected' : ''}>${c}</option>`).join('')}</select><span class="grow"></span><button class="btn primary" id="badd">+ Add a row</button></div>
        <div class="table-wrap"><table class="simple budget"><thead><tr><th title="Count it">On</th>${th('name', 'Expense')}${th('amt', 'Amount')}${th('freq', 'How often')}${th('cat', 'Category')}${th('month', 'Per month')}<th>Note</th><th></th></tr></thead><tbody>
          ${rows.map(r => `<tr data-id="${r.id}" class="${r.off ? 'off' : ''}">
            <td><input type="checkbox" data-f="on" ${r.off ? '' : 'checked'}></td>
            <td><input data-f="name" value="${esc(r.name)}"></td>
            <td><input data-f="amt" type="number" step="0.01" min="0" value="${esc(r.amt)}" class="num"></td>
            <td><select data-f="freq">${Object.entries(FREQ).map(([k, v]) => `<option value="${k}" ${r.freq === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></td>
            <td><select data-f="cat">${CATS.concat(CATS.includes(r.cat) || !r.cat ? [] : [r.cat]).map(c => `<option ${c === r.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></td>
            <td class="num">${r.freq === 'once' ? '<span class="muted">—</span>' : money(perMonth(r), 2)}</td>
            <td><input data-f="note" value="${esc(r.note || '')}" placeholder="note"></td>
            <td><button class="link bad" data-del title="Delete this row">✕</button></td></tr>`).join('') || '<tr><td colspan="8" class="muted">No rows match.</td></tr>'}
        </tbody></table></div>
        <p class="small muted">Untick "On" to leave a bill out of the total without deleting it (for example a bill that ends at retirement). Rows from the Inbox show their source in the note.</p>
      </div>
      <div class="panel"><h3>Checklist: costs most budgets include</h3>
        <p class="small muted">Green ticks are costs you already have a row for. Click <b>Add</b> to make a row for one you are missing, or <b>Not for me</b> to hide it.</p>
        <div class="checklist">${REF.budgetChecklist.map(g => `<div><h4>${esc(g.g)}</h4><ul class="clean">${g.items.filter(([n]) => !B.na[n]).map(([n, re]) => `<li class="row">${have(re) ? '<span class="chip ok">✓ have</span>' : '<span class="chip">missing?</span>'} <span class="grow">${esc(n)}</span>${have(re) ? '' : `<button class="btn small" data-addc="${esc(n)}" data-cat="${esc(g.g)}">Add</button>`} <button class="link small" data-na="${esc(n)}">Not for me</button></li>`).join('')}</ul></div>`).join('')}</div>
        ${Object.keys(B.na).length ? `<p class="small"><button class="link" id="naclear">Show the ${Object.keys(B.na).length} hidden items again</button></p>` : ''}
      </div>`;
    const save = () => { App.save('budget'); App.rerender(); };
    App.bindSeg(el, 'budget', () => { catF = App.view.budget.cat; App.rerender(); });
    if (B.rows.length) {
      const mult = CV.per === 'year' ? 12 : 1, colorOf = (c) => App.C.cats[CATS.indexOf(c) % App.C.cats.length] || App.C.muted;
      App.chart(App.$('#bdo', el), { type: 'doughnut', data: { labels: cats, datasets: [{ data: cats.map(c => byCat[c] * mult), backgroundColor: cats.map(c => catF && c !== catF ? '#e4e6e2' : colorOf(c)), borderWidth: 1 }] },
        options: { cutout: '55%', plugins: { legend: { position: innerWidth < 700 ? 'bottom' : 'right' }, tooltip: { callbacks: { label: (c) => `${c.label}: ${money(c.parsed)} (${Math.round(c.parsed / (monthly * mult) * 100)}%)` } } },
          onClick: (e, els) => { if (!els.length) return; const c = cats[els[0].index]; catF = catF === c ? '' : c; App.rerender(); } } });
      const top = live.filter(r => !catF || r.cat === catF).sort((a, b) => perMonth(b) - perMonth(a)).slice(0, 12);
      App.chart(App.$('#btop', el), { type: 'bar', data: { labels: top.map(r => r.name.slice(0, 24)), datasets: [{ label: CV.per === 'year' ? 'Per year' : 'Per month', data: top.map(r => perMonth(r) * mult), backgroundColor: top.map(r => colorOf(r.cat)) }] },
        options: { indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => money(c.parsed.x, 2) } } }, scales: { x: { ticks: { callback: App.moneyTick } }, y: { grid: { display: false } } } } });
    }
    App.$('#bf', el).oninput = (e) => { filt = e.target.value.toLowerCase(); clearTimeout(App._bft); App._bft = setTimeout(() => { App.rerender(); const i = App.$('#bf'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); };
    App.$('#bc', el).onchange = (e) => { catF = e.target.value; App.rerender(); };
    App.$('#badd', el).onclick = () => { B.rows.unshift({ id: uid(), name: 'New expense', amt: 0, freq: 'monthly', cat: 'Other', note: '', edited: true }); sort = { k: 'none', dir: 1 }; save(); };
    el.querySelectorAll('[data-sort]').forEach(b => b.onclick = () => { const k = b.dataset.sort; sort = { k, dir: sort.k === k ? -sort.dir : (k === 'name' || k === 'cat' ? 1 : -1) }; App.rerender(); });
    el.querySelectorAll('tr[data-id]').forEach(tr => {
      const r = B.rows.find(x => x.id === tr.dataset.id);
      tr.querySelectorAll('[data-f]').forEach(inp => inp.onchange = () => {
        const f = inp.dataset.f; r.edited = true;
        if (f === 'on') r.off = !inp.checked; else r[f] = f === 'amt' ? +inp.value : inp.value;
        save();
      });
      tr.querySelector('[data-del]').onclick = () => { if (!confirm('Delete "' + r.name + '"?')) return; B.rows.splice(B.rows.indexOf(r), 1); save(); };
    });
    const catMap = { Transportation: 'Car', 'School and work': 'School', 'Taxes and fees': 'Taxes', Personal: 'Shopping' };
    el.querySelectorAll('[data-addc]').forEach(b => b.onclick = () => { const c = catMap[b.dataset.cat] || b.dataset.cat; B.rows.unshift({ id: uid(), name: b.dataset.addc, amt: 0, freq: 'monthly', cat: CATS.includes(c) ? c : 'Other', note: 'Added from the checklist; fill in the amount', edited: true }); sort = { k: 'none', dir: 1 }; save(); });
    el.querySelectorAll('[data-na]').forEach(b => b.onclick = () => { B.na[b.dataset.na] = 1; save(); });
    const nc = App.$('#naclear', el); if (nc) nc.onclick = () => { B.na = {}; save(); };
  } });
})();
