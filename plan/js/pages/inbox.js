// Home and Inbox. Every piece of your data arrives here first and is only used
// after you approve it.
(function () {
  const { esc, money, fmtDate } = App;

  App.fmtValue = (f) => {
    const v = f.value;
    if (f.kind === 'note') return esc(v);
    if (f.kind === 'expense') return `${esc(v.name)}: ${money(+v.amt, 2)} ${({ weekly: 'a week', monthly: 'a month', quarterly: 'every 3 months', yearly: 'a year', once: 'one time' })[v.freq] || ''}${v.cat ? ' · ' + esc(v.cat) : ''}`;
    if (f.kind === 'event') return `${esc(v.title)} · ${fmtDate(v.date + 'T12:00:00')}${v.end && v.end !== v.date ? ' to ' + fmtDate(v.end + 'T12:00:00') : ''}`;
    if (f.kind === 'condition') return `${esc(v.name)} — ${v.pct}%${v.dc ? ` (DC ${esc(v.dc)})` : ''}${v.limb ? ' · ' + ({ la: 'left arm', ra: 'right arm', ll: 'left leg', rl: 'right leg' }[v.limb]) : ''}`;
    if (f.unit === '$') return money(+v, 2);
    if (f.unit === '$/mo') return money(+v, 2) + ' a month';
    if (f.unit === '$/yr') return money(+v) + ' a year';
    if (f.unit === '%') return v + '%';
    if (f.unit === 'date') return fmtDate(v + 'T12:00:00');
    return esc(typeof v === 'object' ? JSON.stringify(v) : v);
  };

  App.page({ id: 'home', title: 'Home', icon: '⌂', group: 'Start', blurb: 'Your whole plan on one screen.', render(el) {
    const S = App.S, r = App.planRating(), calc = App.combined(S.conds), n = App.pendingCount();
    const ret = App.fact('ret.pay');
    el.innerHTML = `
      ${n ? `<a class="panel callout warn" href="#/inbox"><b>${n} item${n > 1 ? 's' : ''} waiting for your approval.</b> Nothing gets used in the math until you approve it.</a>` : ''}
      <div class="tiles">
        <a class="tile tone-va" href="#/rating"><div class="eyebrow">VA rating estimate</div><div class="big">${calc.rounded}%</div><div class="small muted">${calc.count} rated condition${calc.count === 1 ? '' : 's'} approved</div></a>
        <a class="tile tone-va" href="#/income"><div class="eyebrow">Planning at</div><div class="big">${r}%</div><div class="small muted">${money(App.vaPay(r), 2)} a month, tax free</div></a>
        <a class="tile tone-mil" href="#/income"><div class="eyebrow">Army retired pay</div><div class="big">${ret ? money(+ret) : '—'}</div><div class="small muted">${ret ? 'a month, before tax' : 'approve it in the Inbox'}</div></a>
        <a class="tile tone-mil" href="#/benefits"><div class="eyebrow">Retirement date</div><div class="big">${App.fact('ret.date') ? fmtDate(App.fact('ret.date') + 'T12:00:00') : '—'}</div><div class="small muted">BDD claim window 1 Feb – 2 May 2027</div></a>
      </div>
      <div class="panel"><h3>Color key</h3><p><span class="chip mil">Military</span> <span class="chip school">School & nursing</span> <span class="chip va">VA</span> <span class="chip money">Money</span></p></div>
      <div class="panel"><h3>What's built</h3><ul class="clean">${App.pages.filter(p => !p.hidden && p.id !== 'home').map(p => `<li><a href="#/${p.id}">${p.icon} ${esc(p.title)}</a> ${p.wave ? `<span class="chip">coming in Wave ${p.wave}</span>` : '<span class="chip ok">ready</span>'}</li>`).join('')}</ul></div>`;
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
            ${f.prev !== undefined ? `<div class="small muted">Replaces: ${esc(typeof f.prev === 'object' ? JSON.stringify(f.prev) : f.prev)}</div>` : ''}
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
