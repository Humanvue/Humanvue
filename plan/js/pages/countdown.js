// Retirement countdown: duty days, drill days and days to the last drill, all
// counted from the approved leave plan, plus the out-processing checklist.
// The dates themselves are private data. They arrive through the Inbox or an
// uploaded leave plan and are never stored in this code.
(function () {
  const { esc, fmtDate } = App;
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const day = (s) => new Date(s + 'T12:00:00');
  const between = (a, b) => Math.round((day(b) - day(a)) / 864e5);
  const short = (s) => day(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const store = () => { const S = App.S; return (S.retire = Object.assign({ plan: null, tasks: [], done: {} }, S.retire)); };

  const KINDS = [['duty', 'Duty days', /^duty/i], ['drill', 'Drill', /drill|annual training|\bat\b/i], ['leave', 'Leave', /ordinary|transition|terminal/i], ['taa', 'TAA', /taa/i],
    ['off', 'Weekend or holiday', /weekend|holiday/i], ['done', 'Done', /^done/i]];
  const kindOf = (label) => { const k = KINDS.find(x => x[2].test(label)); return k ? k[0] : 'other'; };

  // Everything the page shows, for any "today". Today itself is not counted as left.
  App.countdown = (days, today) => {
    const left = Object.keys(days).filter(d => d > today).sort().map(d => ({ date: d, label: days[d], kind: kindOf(days[d]) }));
    const of = (k) => left.filter(x => x.kind === k);
    const drills = Object.keys(days).filter(d => kindOf(days[d]) === 'drill').sort();
    const lastDrill = drills[drills.length - 1] || null;
    const done = Object.keys(days).filter(d => d <= today && /^(done|duty)/i.test(days[d])).length;
    return { duty: of('duty'), drill: of('drill'), other: of('other'), leave: of('leave'), taa: of('taa'), done, lastDrill, toLastDrill: lastDrill ? between(today, lastDrill) : null };
  };

  App.syncers.leaveplan = (f) => {
    const R = store();
    if (f.status === 'approved') R.plan = f.value;
    else if (f.status === 'rejected' && same(R.plan, f.value)) R.plan = f.prev || null;
  };
  App.syncers.rettask = (f) => {
    const R = store(), i = R.tasks.findIndex(t => t.key === f.key), t = Object.assign({ key: f.key }, f.value);
    if (f.status === 'approved') { if (i >= 0) R.tasks[i] = t; else R.tasks.push(t); }
    else if (f.status === 'rejected' && i >= 0) R.tasks.splice(i, 1);
  };

  let msg = '';
  App.page({ id: 'countdown', title: 'Retirement countdown', icon: '⏳', group: 'Schedule', tone: 'mil', noJump: true, blurb: 'Days left in uniform, counted from your leave plan, and what has to be done before you out-process.', render(el) {
    const S = App.S, R = store(), today = iso(new Date());
    const waiting = Object.values(S.facts).filter(f => f.status === 'pending' && (f.kind === 'leaveplan' || f.kind === 'rettask' || f.key === 'ret.date'));
    const days = R.plan ? R.plan.days : {}, c = App.countdown(days, today);
    const now = days[today], ret = App.fact('ret.date');
    const tile = (label, big, sub, tone = 'mil') => `<div class="tile tone-${tone}"><div class="eyebrow">${label}</div><div class="big">${big}</div><div class="small muted">${sub}</div></div>`;
    const last = (list) => list.length ? list[list.length - 1].date : null;
    const uniform = c.duty.length + c.drill.length + c.other.length;
    const drillBig = c.toLastDrill == null ? '—' : c.toLastDrill > 0 ? plural(c.toLastDrill, 'day') : c.toLastDrill === 0 ? 'Today!' : 'Done';
    const months = [...new Set(Object.keys(days).filter(d => d > today).map(d => d.slice(0, 7)))].sort();
    const inMonth = (list, m) => list.filter(x => x.date.startsWith(m)).length;
    const tasks = R.tasks.slice().sort((a, b) => !!R.done[a.key] - !!R.done[b.key] || a.due.localeCompare(b.due));
    const dueChip = (t) => {
      if (R.done[t.key]) return `<span class="chip ok">Done ${fmtDate(R.done[t.key])}</span>`;
      const n = between(today, t.due);
      return `<span class="chip ${n < 0 ? 'bad' : n <= 30 ? 'warn' : 'mil'}">${n < 0 ? plural(-n, 'day') + ' late' : n === 0 ? 'Due today' : plural(n, 'day') + ' left'}</span>`;
    };
    el.innerHTML = `
      ${waiting.length ? `<div class="panel callout warn"><div class="row wrap"><h3 class="grow">${plural(waiting.length, 'item')} waiting for your OK</h3><button class="btn ok" id="rall">✓ Approve all ${waiting.length} after reading them</button></div>
        <ul class="clean small">${waiting.map(f => `<li><b>${esc(f.label)}</b>: ${App.fmtValue(f)}<div class="muted">${esc(f.source || '')}</div></li>`).join('')}</ul></div>` : ''}
      ${R.plan ? `<div class="tiles">
        ${tile('Normal duty days left', c.duty.length, c.duty.length ? `Next ${short(c.duty[0].date)}, last ${short(last(c.duty))}` : 'You are finished')}
        ${tile('Drill days left', c.drill.length, c.drill.length ? `Next ${short(c.drill[0].date)}` : 'You are finished')}
        ${tile('Last day of drill', drillBig, c.lastDrill ? fmtDate(c.lastDrill + 'T12:00:00') : 'No drill dates in the plan')}
        ${tile('Total days in uniform', uniform, `Duty, drill and ${plural(c.other.length, 'other day')} such as the physical`)}
        ${ret ? tile('Retirement', plural(Math.max(0, between(today, ret)), 'day'), fmtDate(ret + 'T12:00:00')) : ''}
      </div>
      <p class="small muted">Today is ${short(today)}${now ? `, marked "${esc(now)}" in your plan` : ''}. Today is not counted as left. You have finished ${plural(c.done, 'duty day')} in this plan.</p>
      <div class="panel"><h3>What is left each month</h3><div class="chart-box"><canvas id="rc"></canvas></div></div>
      <div class="grid2">
        <div class="panel"><h3>Drill days left</h3><ul class="clean">${c.drill.map(x => `<li class="row"><span class="grow">${short(x.date)}</span><span class="chip mil">${plural(between(today, x.date), 'day')}</span></li>`).join('') || '<li class="muted">None left.</li>'}</ul></div>
        <div class="panel"><h3>Leave and other days left</h3><ul class="clean">
          <li class="row"><span class="grow">Ordinary, transition or terminal leave</span><b>${c.leave.length}</b></li><li class="row"><span class="grow">TAA</span><b>${c.taa.length}</b></li>
          ${c.other.map(x => `<li class="row"><span class="grow">${esc(x.label)}</span><span>${short(x.date)}</span></li>`).join('')}</ul></div>
      </div>` : `<div class="panel muted">No leave plan approved yet. Upload it below, or import your data file on the <a href="#/inbox">Inbox</a> page.</div>`}
      <div class="panel"><h3>Out-processing checklist</h3><ul class="clean">${tasks.map(t => `<li class="row"><input type="checkbox" data-done="${esc(t.key)}" aria-label="Done: ${esc(t.title)}" ${R.done[t.key] ? 'checked' : ''}>
        <span class="grow"><b>${esc(t.title)}</b><span class="small muted"> · ${esc(t.when || 'due')} ${short(t.due)}${day(t.due).getFullYear() !== new Date().getFullYear() ? ', ' + t.due.slice(0, 4) : ''}${t.aim ? `, aim for ${short(t.aim)}` : ''}</span>${t.note ? `<div class="small">${esc(t.note)}</div>` : ''}</span>${dueChip(t)}</li>`).join('') || '<li class="muted">No checklist items approved yet.</li>'}</ul></div>
      <div class="panel"><h3>Update the leave plan</h3><p class="small">When your plan changes, upload the new Excel file. The counts stay as they are until you approve it.${R.plan ? ` Now using: ${esc(R.plan.file)}.` : ''}</p>
        <label class="btn primary">📊 Upload leave plan<input type="file" id="rx" accept=".xlsx,.xls" hidden></label>${msg ? `<p class="small"><b>${esc(msg)}</b></p>` : ''}</div>`;
    const $ = (s) => App.$(s, el), rer = () => App.rerender();
    if (R.plan && months.length) App.chart($('#rc'), { type: 'bar', data: { labels: months.map(m => day(m + '-15').toLocaleDateString('en-US', { month: 'short', year: '2-digit' })), datasets: [
      ['Duty days', c.duty, App.C.mil], ['Drill', c.drill, App.C.va], ['Leave', c.leave, '#e0a64a'], ['TAA', c.taa, '#b9c0b9']].map(([label, list, color]) => ({ label, data: months.map(m => inMonth(list, m)), backgroundColor: color })) },
      options: { scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { precision: 0 }, title: { display: true, text: 'days' } } } } });
    const ra = $('#rall'); if (ra) ra.onclick = () => { waiting.forEach(f => App.decide(f.key, 'approved')); msg = ''; rer(); };
    el.querySelectorAll('[data-done]').forEach(b => b.onchange = () => { if (b.checked) R.done[b.dataset.done] = Date.now(); else delete R.done[b.dataset.done]; App.save('countdown'); rer(); });
    $('#rx').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; msg = 'Reading ' + f.name + '…'; rer();
      try {
        const found = App.leaveGrid(await App.openWorkbook(f));
        if (!Object.keys(found).length) throw new Error('I did not find a month-by-month calendar in it');
        if (R.plan && same(R.plan.days, found)) { msg = 'That plan matches the one already here.'; return rer(); }
        const p = App.propose([{ key: 'ret.leaveplan', page: 'countdown', kind: 'leaveplan', label: 'Leave plan', source: f.name, value: { file: f.name, days: found } }], f.name);
        msg = p.added + p.changed ? 'Read ' + f.name + '. Check the counts at the top, then approve.' : 'That plan matches the one already here.';
      } catch (err) { msg = 'Could not read that file: ' + err.message; } rer(); };
  } });

  // Keep the counts right when the page is left open past midnight.
  let shownOn = iso(new Date());
  document.addEventListener('visibilitychange', () => { const t = iso(new Date()); if (!document.hidden && t !== shownOn) { shownOn = t; if (App.current() === 'countdown') App.rerender(); } });
})();
