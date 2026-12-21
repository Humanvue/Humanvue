// Veteran benefits at the rating you are planning around.
(function () {
  const { esc } = App;
  let cat = 'all', stateQ = '';
  App.ratingPicker = (id) => {
    const S = App.S, calc = App.combined(S.conds).rounded, v = S.settings.planRating;
    return `<div class="picker"><label for="${id}"><b>Plan around</b></label>
      <input type="range" id="${id}" min="0" max="100" step="10" value="${App.planRating()}">
      <b class="big-inline">${App.planRating()}%</b>
      <button class="btn sm ${v === 'calc' ? 'primary' : ''}" data-usecalc>Use my estimate (${calc}%)</button></div>`;
  };
  App.bindPicker = (el, id) => {
    const r = App.$('#' + id, el);
    r.oninput = () => { App.S.settings.planRating = +r.value; App.save('settings'); App.rerender(); };
    const b = el.querySelector('[data-usecalc]'); if (b) b.onclick = () => { App.S.settings.planRating = 'calc'; App.save('settings'); App.rerender(); };
  };

  const label = { full: ['Not taxed', 'ok'], none: ['No state income tax', 'ok'], partial: ['Partly taxed', 'warn'], taxed: ['Taxed', 'bad'] };

  App.page({ id: 'benefits', title: 'Veteran benefits', icon: '🇺🇸', group: 'VA', tone: 'va', blurb: 'What you can get, and what each benefit means at the rating you pick.', render(el) {
    const r = App.planRating();
    const cards = REF.benefits.filter(b => cat === 'all' || b.cat === cat);
    const rows = Object.entries(REF.stateRetTax.rows).filter(([k]) => !stateQ || (k + ' ' + REF.stateNames[k]).toLowerCase().includes(stateQ.toLowerCase()));
    el.innerHTML = `
      <div class="panel">${App.ratingPicker('br')}</div>
      <div class="row wrap chips-row"><button class="btn sm ${cat === 'all' ? 'primary' : ''}" data-cat="all">All</button>${REF.benefitCats.map(([k, n]) => `<button class="btn sm ${cat === k ? 'primary' : ''}" data-cat="${k}">${esc(n)}</button>`).join('')}</div>
      <div class="cards">${cards.map(b => `
        <article class="panel bcard cat-${b.cat}">
          <div class="eyebrow">${esc((REF.benefitCats.find(c => c[0] === b.cat) || [, ''])[1])}</div>
          <h3>${esc(b.title)}</h3>
          <p>${esc(b.what)}</p>
          ${b.fit ? `<p class="foryou"><b>For you:</b> ${esc(b.fit(r, App))}</p>` : ''}
          ${b.how ? `<p class="small"><b>How:</b> ${esc(b.how)}</p>` : ''}
          <a class="small" href="${esc(b.link)}" target="_blank" rel="noopener">Official page ↗</a>
        </article>`).join('')}</div>
      ${cat === 'all' || cat === 'state' ? `<div class="panel">
        <div class="row wrap"><h3 class="grow">Military retired pay: state income tax</h3><input type="search" id="sq" placeholder="Find a state" value="${esc(stateQ)}"></div>
        <p class="small muted">VA disability pay is tax free in every state. This table is about Army retired pay. States change these rules often, so check the state's revenue site before you move (checked ${REF.stateRetTax.asOf}).</p>
        <div class="state-grid">${rows.map(([k, v]) => `<div class="st ${label[v][1]} ${k === 'MN' ? 'home' : ''}"><b>${k}</b> <span>${esc(REF.stateNames[k])}</span><small>${label[v][0]}</small></div>`).join('')}</div>
      </div>` : ''}`;
    App.bindPicker(el, 'br');
    el.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { cat = b.dataset.cat; App.rerender(); });
    const sq = App.$('#sq', el); if (sq) sq.oninput = () => { stateQ = sq.value; App.rerender(); App.$('#sq').focus(); const s = App.$('#sq'); s.setSelectionRange(s.value.length, s.value.length); };
  } });
})();
