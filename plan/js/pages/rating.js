// VA rating: your conditions with the combined rating, plus every diagnostic
// code in 38 CFR Part 4 grouped by body system, with the criteria for each %.
(function () {
  const { esc, money2 } = App;
  const LIMBS = [['', 'Not an arm or leg'], ['la', 'Left arm'], ['ra', 'Right arm'], ['ll', 'Left leg'], ['rl', 'Right leg']];
  const PCTS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const SYS_ICON = { 'The Musculoskeletal System': '🦴', 'The Organs of Special Sense': '👁', 'Impairment of Auditory Acuity': '👂', 'Infectious Diseases, Immune Disorders and Nutritional Deficiencies': '🦠', 'The Respiratory System': '🫁', 'The Cardiovascular System': '❤', 'The Digestive System': '🍽', 'The Genitourinary System': '💧', 'Gynecological Conditions and Disorders of the Breast': '⚕', 'The Hematologic and Lymphatic Systems': '🩸', 'The Skin': '✋', 'The Endocrine System': '⚗', 'Neurological Conditions and Convulsive Disorders': '🧠', 'Mental Disorders': '💭', 'Dental and Oral Conditions': '🦷' };

  // Flat index of codes for search and lookups.
  let IDX = null;
  const index = () => {
    if (IDX) return IDX;
    IDX = { list: [], byDc: {} };
    CFR.systems.forEach((sys, si) => sys.sections.forEach((sec, xi) => sec.items.forEach((it, ii) => {
      if (it[0] !== 'c' || /\[Removed\]/.test(it[2])) return;
      const e = { dc: it[1], name: it[2], si, xi, ii, sys: sys.name, sec: sec.sec };
      IDX.list.push(e); if (!IDX.byDc[e.dc]) IDX.byDc[e.dc] = e;
    })));
    return IDX;
  };
  const ratingsOf = (rows) => [...new Set(rows.map(r => r[2]).filter(Boolean).join(' / ').split(/\s*\/\s*/).map(x => parseInt(x, 10)).filter(x => !isNaN(x)))].sort((a, b) => b - a);

  const rowsHtml = (rows, cols) => !rows.length ? '' : `<table class="crit"><thead><tr><th>What VA looks for</th><th class="pct">${cols && cols.length > 1 ? esc(cols.slice(1).join(' / ')) : 'Rating'}</th></tr></thead><tbody>${rows.map(([lvl, t, r]) => {
    const note = /^Note/i.test(t);
    return `<tr class="${note ? 'note' : ''} ${r ? 'has' : ''}"><td style="padding-left:${0.5 + lvl * 1}rem">${esc(t)}</td><td class="pct">${r ? `<b>${esc(r)}${/^\d+$/.test(r) ? '%' : ''}</b>` : ''}</td></tr>`;
  }).join('')}</tbody></table>`;

  const codeCard = (e, open) => {
    const sec = CFR.systems[e.si].sections[e.xi], it = sec.items[e.ii];
    const formula = it[4] != null ? sec.items[it[4]] : null, see = it[5] ? index().byDc[it[5]] : null;
    const all = it[3].concat(formula ? formula[2] : []);
    const rs = ratingsOf(all);
    const mine = App.S.conds.find(c => c.dc === e.dc);
    return `<details class="code" ${open ? 'open' : ''} id="dc-${e.dc}"><summary><span class="dc">DC ${e.dc}</span> <span class="nm">${esc(e.name)}</span> <span class="rs">${rs.length ? rs.map(r => r + '%').join(' · ') : ''}</span>${mine ? '<span class="chip ok">on my list</span>' : ''}</summary>
      <div class="code-body">
        ${rowsHtml(it[3], sec.cols)}
        ${formula ? `<div class="formula"><div class="eyebrow">Rated with: ${esc(formula[1] || 'the formula below')}</div>${rowsHtml(formula[2], sec.cols)}</div>` : ''}
        ${see ? `<p class="small">Rated the same way as <a href="#/rating?dc=${see.dc}" data-jump="${see.dc}">DC ${see.dc} ${esc(see.name)}</a>.</p>` : ''}
        ${!it[3].length && !formula && !see ? `<p class="small muted">The rule for this code is written in its name above, or rated by how it affects the body part involved (38 CFR 4.20 analogous rating).</p>` : ''}
        <div class="row wrap add-row"><span class="small">Add to my list at</span>
          <select data-addpct="${e.dc}">${PCTS.map(p => `<option ${p === (rs.slice(-1)[0] || 0) ? 'selected' : ''}>${p}</option>`).join('')}</select>%
          <select data-addlimb="${e.dc}">${LIMBS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
          <button class="btn sm" data-add="${e.dc}">Add</button>
          <a class="small" target="_blank" rel="noopener" href="https://www.ecfr.gov/current/title-38/chapter-I/part-4/section-${sec.sec}">Read § ${sec.sec} on eCFR ↗</a></div>
      </div></details>`;
  };

  // What-if chart: what each condition adds, with page-only switches to leave some out.
  function whatIfPanel(conds, R) {
    const V = App.v('rating', { off: {} });
    const rated = conds.filter(c => +c.pct > 0).sort((a, b) => b.pct - a.pct);
    if (rated.length < 2) return { html: '', bind() {} };
    const on = rated.filter(c => !V.off[c.id]);
    const W = App.combined(on);
    const adds = rated.map(c => { const others = on.filter(x => x.id !== c.id); const withIt = V.off[c.id] ? App.combined(others.concat([c])).exact : W.exact; return withIt - App.combined(others).exact; });
    return {
      html: `<div class="panel"><div class="row wrap"><h3 class="grow">What each condition adds</h3>
        <div class="whatif"><span class="eyebrow">With the ones ticked</span> <b class="big-inline">${W.rounded}%</b> <span class="small muted">${money2(App.vaPay(W.rounded))} a month${W.rounded !== R.rounded ? ` (${W.rounded > R.rounded ? '+' : ''}${money2(App.vaPay(W.rounded) - App.vaPay(R.rounded))})` : ''}</span></div></div>
        <div class="chart-box" style="height:${Math.max(180, rated.length * 34 + 60)}px"><canvas id="wic"></canvas></div>
        <div class="row wrap slicer"><span class="small muted">Untick to see the rating without it (this page only):</span>${rated.map(c => `<label class="tick"><input type="checkbox" data-wi="${c.id}" ${V.off[c.id] ? '' : 'checked'}> ${esc(c.name.split(' (')[0].slice(0, 28))}</label>`).join('')}</div>
        <p class="small muted">Purple is the rating VA would give that condition. Green is how much it raises your exact combined value with the others you have ticked. Because VA math works on what's left, each extra condition adds less.</p></div>`,
      bind(el) {
        el.querySelectorAll('[data-wi]').forEach(c => c.onchange = () => { V.off[c.dataset.wi] = !c.checked; App.rerender(); });
        App.chart(App.$('#wic', el), { type: 'bar', data: { labels: rated.map(c => c.name.split(' (')[0].slice(0, 34)), datasets: [
          { label: 'Its rating', data: rated.map(c => +c.pct), backgroundColor: rated.map(c => V.off[c.id] ? '#cfc6e0' : App.C.va) },
          { label: 'Adds to combined', data: adds.map(a => Math.round(a)), backgroundColor: rated.map(c => V.off[c.id] ? '#cfe3d3' : App.C.ok) }] },
          options: { indexAxis: 'y', scales: { x: { max: 100, ticks: { callback: (v) => v + '%' } }, y: { grid: { display: false } } }, plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${c.parsed.x}%` } } } } });
      }
    };
  }

  let query = '';
  App.page({ id: 'rating', title: 'VA rating', icon: '🎖', group: 'VA', tone: 'va', blurb: 'Your conditions and combined rating on top. Below, every condition VA can rate, grouped by body system, with what each percentage requires.', render(el) {
    const S = App.S, R = App.combined(S.conds);
    const jump = (location.hash.match(/dc=(\d{4})/) || [])[1];
    const rated = S.conds.filter(c => +c.pct > 0).map(c => +c.pct).sort((a, b) => b - a);
    const whatIf = whatIfPanel(S.conds, R);
    el.innerHTML = `
      <div class="panel calc">
        <div class="calc-top">
          <div><div class="eyebrow">Combined rating</div><div class="big">${R.rounded}%</div><div class="small muted">Exact value ${R.exact}${R.bilUsed ? `, with a bilateral factor of ${R.bilFactor}` : ''}</div></div>
          <div><div class="eyebrow">Monthly VA pay</div><div class="big">${money2(App.vaPay(R.rounded))}</div><div class="small muted">${money2(App.vaPay(R.rounded) * 12)} a year, tax free · single rate</div></div>
          <div><div class="eyebrow">Next step up</div><div class="big">${R.rounded < 100 ? (R.rounded + 10) + '%' : '—'}</div><div class="small muted">${R.rounded < 100 ? `needs an exact value of ${R.rounded + 5} (you have ${R.exact})` : 'top rating'}</div></div>
        </div>
        <p class="small muted">${rated.length ? `VA doesn't add ratings, it combines them: ${rated.map(p => p + '%').join(' + ')} works out to ${R.exact}, which rounds to ${R.rounded}%.` : 'Approve your conditions in the Inbox or add them from the list below.'}</p>
        <h3>My conditions</h3>
        ${S.conds.length ? `<div class="mycond">${S.conds.map(c => `
          <div class="mc-row">
            <div><b>${esc(c.name)}</b> ${c.dc ? `<a href="#/rating?dc=${esc(c.dc)}" data-jump="${esc(c.dc)}" class="small">DC ${esc(c.dc)}</a>` : ''} ${c.factKey ? '<span class="chip ok" title="From your approved data">✓</span>' : '<span class="chip">added by you</span>'}
              ${c.why ? `<div class="small muted">${esc(c.why)}</div>` : ''}</div>
            <select data-cpct="${c.id}" aria-label="Rating">${PCTS.map(p => `<option ${+c.pct === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
            <select data-climb="${c.id}" aria-label="Body side">${LIMBS.map(([k, n]) => `<option value="${k}" ${c.limb === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
            <button class="btn sm" data-cdel="${c.id}" title="Remove">✕</button>
          </div>`).join('')}</div>` : '<p class="muted">No conditions yet.</p>'}
        <p class="small muted">Estimates only. VA decides after your C&P exams. Your VSO or Wounded Warrior Project rep is the final check.</p>
      </div>

      ${whatIf.html}
      <div class="panel">
        <div class="row wrap"><h3 class="grow">Every ratable condition</h3><input id="q" type="search" placeholder="Search: knee, 5257, sleep apnea…" value="${esc(query)}"></div>
        <p class="small muted">${index().list.length} diagnostic codes from 38 CFR Part 4, current as of ${REF.cfrInfo.asOf}. Tap a body system, then a condition, to see what each percentage needs.</p>
        <div id="results"></div>
        <div id="systems">${CFR.systems.map((sys, si) => {
          const n = index().list.filter(e => e.si === si).length;
          return `<details class="sys" data-si="${si}"><summary>${SYS_ICON[sys.name] || '•'} <b>${esc(sys.name.replace(/^The /, ''))}</b> <span class="muted small">${n} conditions</span></summary><div class="sys-body"></div></details>`;
        }).join('')}</div>
      </div>`;

    whatIf.bind(el);
    const fillSys = (d) => {
      const body = d.querySelector('.sys-body'); if (body.dataset.done) return; body.dataset.done = 1;
      const si = +d.dataset.si;
      body.innerHTML = CFR.systems[si].sections.map((sec, xi) => `<h4>§ ${sec.sec} ${esc(sec.title)}</h4>` + sec.items.map((it, ii) => {
        if (it[0] === 'h') return `<div class="subhead">${esc(it[1])}</div>`;
        if (it[0] !== 'c' || /\[Removed\]/.test(it[2])) return '';
        return codeCard({ dc: it[1], name: it[2], si, xi, ii });
      }).join('')).join('');
    };
    el.querySelectorAll('details.sys').forEach(d => d.addEventListener('toggle', () => d.open && fillSys(d)));

    const search = () => {
      const q = query.trim().toLowerCase(), box = App.$('#results', el), sysEl = App.$('#systems', el);
      if (q.length < 2) { box.innerHTML = ''; sysEl.hidden = false; return; }
      const words = q.split(/\s+/);
      const hits = index().list.filter(e => { const s = (e.dc + ' ' + e.name + ' ' + e.sys).toLowerCase(); return words.every(w => s.includes(w)); }).slice(0, 60);
      sysEl.hidden = true;
      box.innerHTML = hits.length ? `<p class="small muted">${hits.length} match${hits.length === 1 ? '' : 'es'}${hits.length === 60 ? ' (first 60)' : ''}</p>` + hits.map(e => `<div class="small muted">${esc(e.sys.replace(/^The /, ''))}</div>` + codeCard(e)).join('') : '<p class="muted">No match. Try another word.</p>';
      bindCodes(box);
    };
    const q = App.$('#q', el); q.oninput = () => { query = q.value; search(); };

    const bindCodes = (root) => {
      root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
        const dc = b.dataset.add, e = index().byDc[dc];
        App.S.conds.push({ id: App.uid(), dc, name: e.name, pct: root.querySelector(`[data-addpct="${dc}"]`).value, limb: root.querySelector(`[data-addlimb="${dc}"]`).value });
        App.save('rating'); App.rerender();
      });
      root.querySelectorAll('[data-jump]').forEach(a => a.onclick = (ev) => { ev.preventDefault(); openDc(a.dataset.jump); });
    };
    const openDc = (dc) => {
      const e = index().byDc[dc]; if (!e) return;
      query = ''; q.value = ''; search();
      const d = el.querySelector(`details.sys[data-si="${e.si}"]`); d.open = true; fillSys(d); bindCodes(d);
      const c = el.querySelector('#dc-' + dc); if (c) { c.open = true; c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    };
    el.querySelectorAll('details.sys').forEach(d => d.addEventListener('toggle', () => d.open && bindCodes(d)));
    bindCodes(el.querySelector('.calc'));
    el.querySelectorAll('[data-cpct]').forEach(s => s.onchange = () => { App.S.conds.find(c => c.id === s.dataset.cpct).pct = s.value; App.save('rating'); App.rerender(); });
    el.querySelectorAll('[data-climb]').forEach(s => s.onchange = () => { App.S.conds.find(c => c.id === s.dataset.climb).limb = s.value; App.save('rating'); App.rerender(); });
    el.querySelectorAll('[data-cdel]').forEach(b => b.onclick = () => {
      const i = App.S.conds.findIndex(c => c.id === b.dataset.cdel), c = App.S.conds[i];
      if (c.factKey && !confirm('This came from your approved data. Remove it? (It moves back to Rejected in the Inbox.)')) return;
      if (c.factKey) { App.S.facts[c.factKey].status = 'rejected'; App.S.facts[c.factKey].decidedAt = Date.now(); }
      App.S.conds.splice(i, 1); App.save('rating'); App.rerender();
    });
    if (query) search();
    if (jump) setTimeout(() => openDc(jump), 50);
  } });
})();
