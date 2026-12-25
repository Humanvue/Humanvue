// App state, approved-data helpers, VA math and the page router.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n, d = 0) => (isFinite(n) ? n : 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: d, minimumFractionDigits: d });
  const money2 = (n) => money(n, 2);
  const uid = () => Math.random().toString(36).slice(2, 9);
  const fmtDate = (t) => t ? new Date(t).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'never';
  const ago = (t) => { if (!t) return 'never'; const d = (Date.now() - new Date(t).getTime()) / 864e5; return d < 1 ? 'today' : d < 2 ? 'yesterday' : d < 60 ? Math.floor(d) + ' days ago' : Math.floor(d / 30) + ' months ago'; };

  const blank = () => ({ v: 1, facts: {}, conds: [], settings: { planRating: 70 }, income: {}, updated: {}, budget: { rows: [], na: {} }, cal: { events: [] }, invest: {}, ins: {} });
  let S = blank();

  const App = window.App = { $, $$, esc, money, money2, uid, fmtDate, ago, get S() { return S; } };

  // ---------- saving ----------
  App.touch = (dataset) => { S.updated[dataset] = Date.now(); };
  App.save = (dataset) => { if (dataset) App.touch(dataset); Cloud.save(S); App.renderStatus(); };
  App.replaceState = (s) => { S = Object.assign(blank(), s || {}); ['budget', 'cal'].forEach(k => { S[k] = Object.assign(blank()[k], S[k]); }); S.settings = Object.assign(blank().settings, S.settings); };

  // ---------- approved data ----------
  // A fact: { key, page, label, value, unit, source, note, status, addedAt, decidedAt }
  App.fact = (key) => { const f = S.facts[key]; return f && f.status === 'approved' ? f.value : undefined; };
  App.factRec = (key) => S.facts[key];
  App.propose = (list, from) => {
    let added = 0, changed = 0;
    list.forEach(f => {
      const old = S.facts[f.key];
      if (old && JSON.stringify(old.value) === JSON.stringify(f.value) && old.status !== 'rejected') return;
      if (old) changed++; else added++;
      S.facts[f.key] = Object.assign({}, f, { status: 'pending', addedAt: Date.now(), from: from || f.from || 'import', prev: old && old.status === 'approved' ? old.value : undefined });
    });
    App.save('inbox');
    return { added, changed };
  };
  App.decide = (key, status) => {
    const f = S.facts[key]; if (!f) return;
    f.status = status; f.decidedAt = Date.now();
    if (f.kind === 'condition') App.syncCondition(f);
    if (App.syncers[f.kind]) App.syncers[f.kind](f);
    App.save(f.page || 'inbox');
  };
  App.syncers = {}; // kind -> function(fact), set by pages that keep their own rows
  App.syncCondition = (f) => {
    const i = S.conds.findIndex(c => c.factKey === f.key);
    if (f.status === 'approved') {
      const c = Object.assign({ id: uid(), factKey: f.key }, f.value);
      if (i >= 0) S.conds[i] = Object.assign(S.conds[i], f.value); else S.conds.push(c);
    } else if (i >= 0) S.conds.splice(i, 1);
  };
  App.pendingCount = () => Object.values(S.facts).filter(f => f.status === 'pending').length;
  // Little chip that says whether a number on a page is approved yet.
  App.needs = (key) => {
    const f = S.facts[key];
    if (!f) return `<span class="chip warn">No data yet</span>`;
    if (f.status === 'pending') return `<a class="chip warn" href="#/inbox">Waiting for your approval</a>`;
    if (f.status === 'rejected') return `<a class="chip bad" href="#/inbox">You rejected this</a>`;
    return `<span class="chip ok" title="Approved ${fmtDate(f.decidedAt)}">✓ approved</span>`;
  };

  // ---------- VA math ----------
  App.combine = (list) => { let eff = 0; [...list].sort((a, b) => b - a).forEach(r => { eff = Math.round(eff + (100 - eff) * r / 100); }); return eff; };
  App.combined = (rows) => {
    const rated = rows.filter(r => +r.pct > 0);
    const has = l => rated.some(r => r.limb === l);
    const arms = has('la') && has('ra'), legs = has('ll') && has('rl');
    const bil = [], other = [];
    rated.forEach(r => { const arm = r.limb === 'la' || r.limb === 'ra', leg = r.limb === 'll' || r.limb === 'rl';
      ((arms && arm) || (legs && leg) ? bil : other).push(+r.pct); });
    let list = other.slice(), bilValue = 0, bilFactor = 0;
    if (bil.length > 1) { bilValue = App.combine(bil); bilFactor = Math.round(bilValue * 0.1 * 10) / 10; list.push(bilValue + bilFactor); } else list = list.concat(bil);
    const exact = App.combine(list);
    return { exact, rounded: Math.min(100, Math.round(exact / 10) * 10), bilValue, bilFactor, bilUsed: bil.length > 1, count: rated.length };
  };
  App.vaPay = (r) => (REF.vaComp.single[r] || 0);
  App.planRating = () => { const v = S.settings.planRating; return v === 'calc' ? App.combined(S.conds).rounded : +v; };

  // ---------- charts and page-only slicers ----------
  // Slicers live in App.view[pageId]: they change only that page and are not saved.
  App.view = {};
  App.v = (id, defaults) => (App.view[id] = Object.assign({}, defaults, App.view[id]));
  App.C = { mil: '#3d7a35', school: '#2c66b0', va: '#6d47a8', money: '#a86c12', ok: '#2f7d4a', bad: '#b03a32', muted: '#66706a', line: '#e2e5e0',
    cats: ['#a86c12', '#2c66b0', '#3d7a35', '#6d47a8', '#b03a32', '#1f8a8a', '#c2185b', '#5d6d7e', '#e0a64a', '#7cb342', '#8e6c8a', '#0277bd', '#9e9d24', '#6d4c41', '#00897b', '#5c6bc0', '#90a4ae'] };
  App._charts = [];
  App.chart = (canvas, cfg) => {
    if (!window.Chart || !canvas) return null;
    if (!App._chartInit) { App._chartInit = 1; Chart.defaults.font.family = getComputedStyle(document.documentElement).fontFamily; Chart.defaults.color = '#4a524d'; Chart.defaults.plugins.legend.labels.boxWidth = 12; Chart.defaults.maintainAspectRatio = false; }
    const c = new Chart(canvas, cfg); App._charts.push(c); return c;
  };
  App.moneyTick = (v) => Math.abs(v) >= 1000 ? '$' + Math.round(v / 1000) + 'k' : '$' + Math.round(v);
  // A row of buttons for a slicer. opts: [[value, label], ...]
  App.seg = (name, opts, cur) => `<div class="seg" data-seg="${name}">${opts.map(([v, l]) => `<button class="${String(v) === String(cur) ? 'on' : ''}" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
  App.bindSeg = (el, page, fn) => el.querySelectorAll('[data-seg]').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
    const k = g.dataset.seg, v = b.dataset.v, cur = App.view[page][k];
    App.view[page][k] = typeof cur === 'number' ? +v : typeof cur === 'boolean' ? v === 'true' : v; (fn || App.rerender)();
  }));

  // ---------- pages ----------
  App.pages = [];
  App.page = (p) => App.pages.push(p);
  App.go = (id) => { location.hash = '#/' + id; };
  App.current = () => (location.hash.replace(/^#\/?/, '').split('?')[0] || 'home');

  App.render = () => {
    const id = App.current();
    const p = App.pages.find(x => x.id === id) || App.pages.find(x => x.id === 'home');
    $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.id === p.id));
    const main = $('#main');
    document.title = p.title + ' · Kurt\'s Plan';
    main.className = 'main tone-' + (p.tone || 'none');
    App._charts.forEach(c => c.destroy()); App._charts = [];
    main.innerHTML = `<header class="page-head"><div class="eyebrow">${esc(p.group || '')}</div><h1>${esc(p.title)}</h1>${p.blurb ? `<p class="muted">${p.blurb}</p>` : ''}</header><div id="page"></div>`;
    try { p.render($('#page')); App.jumpBar(p); } catch (e) { console.error(e); $('#page').innerHTML = `<div class="panel bad">This page hit an error: ${esc(e.message)}</div>`; }
    App.renderNav();
    window.scrollTo(0, 0);
  };
  // "Jump to" links for long pages.
  App.jumpBar = (p) => {
    if (p.noJump) return;
    const hs = $$('#page > .panel > h3, #page > .panel > .row > h3, #page > .grid3 > .panel > h3').filter(h => h.offsetParent !== null);
    if (hs.length < 4) return;
    hs.forEach((h, i) => { h.id = h.id || 'sec-' + i; });
    const bar = document.createElement('nav'); bar.className = 'jump';
    bar.innerHTML = '<span class="small muted">Jump to:</span> ' + hs.map(h => `<a href="#" data-j="${h.id}">${esc(h.childNodes[0].textContent.trim().replace(/[:,]$/, ''))}</a>`).join('');
    $('#page').prepend(bar);
    bar.querySelectorAll('a').forEach(a => a.onclick = (e) => { e.preventDefault(); document.getElementById(a.dataset.j).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  };
  App.rerender = () => { const y = window.scrollY; App.render(); window.scrollTo(0, y); };

  App.renderNav = () => {
    const n = App.pendingCount();
    const groups = {};
    App.pages.forEach(p => { if (!p.hidden) (groups[p.group || ''] = groups[p.group || ''] || []).push(p); });
    $('#nav').innerHTML = Object.entries(groups).map(([g, ps]) => `<div class="nav-group"><div class="nav-label">${esc(g)}</div>${ps.map(p =>
      `<a href="#/${p.id}" data-id="${p.id}" class="tone-${p.tone || 'none'} ${p.id === App.current() ? 'on' : ''}"><span class="ico">${p.icon || '•'}</span><span>${esc(p.title)}</span>${p.id === 'inbox' && n ? `<b class="badge">${n}</b>` : ''}${p.wave ? `<small class="soon">Wave ${p.wave}</small>` : ''}</a>`).join('')}</div>`).join('');
  };

  App.renderStatus = () => {
    const el = $('#status'); if (!el) return;
    const c = window.Cloud;
    const map = { local: 'Saved in this browser only', 'signed-out': 'Not signed in', unclaimed: 'Not claimed yet', 'not-owner': 'Wrong account', ready: c.saveError ? 'Save failed: ' + c.saveError : c.lastSaved ? 'Saved to your account ' + new Date(c.lastSaved).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Signed in, synced', error: 'Could not reach your data' };
    el.innerHTML = `<span class="dot ${c.status === 'ready' && !c.saveError ? 'ok' : 'warn'}"></span>${esc(map[c.status] || c.status)}${c.user ? ` · <button class="link" id="signout">Sign out</button>` : ''}`;
    const so = $('#signout'); if (so) so.onclick = () => Cloud.signOut();
  };

  // ---------- start ----------
  App.start = () => {
    window.addEventListener('hashchange', App.render);
    const gate = $('#gate');
    let lastKey = null;
    const show = async (c) => {
      App.renderStatus();
      const key = c.status + ':' + (c.user ? c.user.uid : '');
      if (key === lastKey) return;
      lastKey = key;
      if (!c.online) { App.replaceState(Cloud.loadLocal()); gate.hidden = true; return App.render(); }
      if (c.status === 'ready') {
        let s = null;
        try { s = await Cloud.load(); } catch (e) { c.saveError = e.message; }
        const local = Cloud.loadLocal();
        App.replaceState(s || local);
        if (!s && local) Cloud.save(S);
        gate.hidden = true; App.render(); App.renderStatus(); return;
      }
      gate.hidden = false;
      const msg = {
        'signed-out': `<p>This is a private app. Sign in with your Google account to open it.</p><button class="btn primary" id="gsign">Sign in with Google</button>`,
        unclaimed: `<p>You're signed in as <b>${esc(c.user && c.user.email)}</b>. Nobody owns this app yet. Claim it so only this account can ever open your data.</p><button class="btn primary" id="gclaim">Claim it as mine</button> <button class="btn" id="gout">Use another account</button>`,
        'not-owner': `<p>This app belongs to someone else. Your account can't open it.</p><button class="btn" id="gout">Sign out</button>`,
        error: `<p>Could not reach the database. If you just set this up, the Firestore rules may not be pasted in yet.</p><p class="small muted">${esc(c.saveError || '')}</p><button class="btn" id="gout">Sign out</button>`
      }[c.status] || '<p>Loading…</p>';
      $('#gate-body').innerHTML = msg;
      const b = (id, fn) => { const e = $('#' + id); if (e) e.onclick = fn; };
      b('gsign', Cloud.signIn); b('gclaim', Cloud.claim); b('gout', Cloud.signOut);
    };
    if (window.Cloud.online) Cloud.on(show); else show(window.Cloud);
  };
})();
