// Income: Army retired pay + VA pay, with toggles for VA nurse, civilian nurse
// and per diem work. Rough take-home using simple single-filer tax tables.
(function () {
  const { esc, money } = App;
  const brk = (inc, table) => { let tax = 0, low = 0; for (const [top, rate] of table) { if (inc > low) tax += (Math.min(inc, top) - low) * rate; low = top; } return Math.max(0, tax); };

  // o (optional): { r: rating, on: { va, civ, pd } } tries a what-if without changing saved settings.
  App.incomeModel = (o = {}) => {
    const S = App.S, saved = S.income = Object.assign({ va: { on: false, grade: 'N1', step: 1 }, civ: { on: false, rate: 45, hrs: 36 }, pd: { on: false, rate: 55, hrs: 24 } }, S.income);
    saved.civ = Object.assign({ nDiff: 5, wDiff: 3 }, saved.civ);
    const I = o.on ? { va: Object.assign({}, saved.va, { on: !!o.on.va }), civ: Object.assign({}, saved.civ, { on: !!o.on.civ }), pd: Object.assign({}, saved.pd, { on: !!o.on.pd }) } : saved;
    const r = o.r != null ? o.r : App.planRating(), vaMo = App.vaPay(r);
    const retGross = +(App.fact('ret.pay') || 0);
    const offset = r >= 50 ? 0 : Math.min(retGross, vaMo); // VA waiver under 50%
    const retMo = retGross - offset;
    const g = REF.vaNurse.grades.find(x => x.id === I.va.grade) || REF.vaNurse.grades[0];
    // Nights and weekends. VA: +10% for night hours, +25% for weekend hours (they stack).
    // Civilian and per diem: dollars added per hour, from the civilian card.
    const SH = 12, nDiff = +saved.civ.nDiff || 0, wDiff = +saved.civ.wDiff || 0;
    const vaBase = I.va.on ? g.start + g.step * (Math.max(1, Math.min(12, +I.va.step)) - 1) : 0;
    const vaHr = vaBase / 2080, vaWkHrs = Math.min(2080, (+I.va.wk || 0) * SH * 12);
    const vaN = I.va.on && I.va.night ? vaHr * 0.10 * 2080 : 0, vaW = I.va.on ? vaHr * 0.25 * vaWkHrs : 0, vaExtra = vaN + vaW;
    const vaNurseYr = vaBase + vaExtra;
    const civHrs = +I.civ.hrs * 52, civWkHrs = Math.min(civHrs, (+I.civ.wk || 0) * SH * 12);
    const civN = I.civ.on && I.civ.night ? nDiff * civHrs : 0, civW = I.civ.on ? wDiff * civWkHrs : 0, civExtra = civN + civW;
    const civYr = I.civ.on ? +I.civ.rate * civHrs + civExtra : 0;
    const pdHrs = +I.pd.hrs * 12, pdWkHrs = Math.min(pdHrs, (+I.pd.wk || 0) * SH * 12);
    const pdN = I.pd.on && I.pd.night ? nDiff * pdHrs : 0, pdW = I.pd.on ? wDiff * pdWkHrs : 0, pdExtra = pdN + pdW;
    const pdYr = I.pd.on ? +I.pd.rate * pdHrs + pdExtra : 0;
    const wages = vaNurseYr + civYr + pdYr;
    const fedTaxable = Math.max(0, retMo * 12 + wages - REF.tax.fedStd);
    const fed = brk(fedTaxable, REF.tax.fed);
    const mn = brk(Math.max(0, wages - REF.tax.mnStd), REF.tax.mn); // MN does not tax military retired pay
    const fica = wages * REF.tax.fica;
    const fers = vaBase * 0.044; // extras don't count toward FERS or the TSP match
    const grossYr = retMo * 12 + vaMo * 12 + wages;
    const netYr = grossYr - fed - mn - fica - fers;
    return { r, vaMo, retGross, retMo, offset, vaNurseYr, civYr, pdYr, wages, fed, mn, fica, fers, grossYr, netYr, g, I, vaBase, vaExtra, civExtra, pdExtra, xs: { va: [vaN, vaW], civ: [civN, civW], pd: [pdN, pdW] }, tspMatch: vaBase * 0.05 };
  };

  App.page({ id: 'income', title: 'Income', icon: '💵', group: 'Money', tone: 'money', blurb: 'Retired pay and VA pay are the base. Switch on nursing jobs to see what each adds.', render(el) {
    const xtra = ([n, w]) => (n ? ` + ${money(n)} nights` : '') + (w ? ` + ${money(w)} weekends` : '');
    const M = App.incomeModel(), I = M.I, IV = App.v('income', { per: 'year' }), dv = IV.per === 'month' ? 12 : 1;
    const lines = [
      ['mil', 'Army retired pay', M.retMo * 12, M.offset ? `after the VA waiver of ${money(M.offset, 2)} a month (under 50%)` : 'before tax'],
      ['va', `VA disability pay at ${M.r}%`, M.vaMo * 12, 'tax free'],
      ['school', 'VA nurse (Minneapolis)', M.vaNurseYr, I.va.on ? `${M.g.name}, step ${I.va.step}${xtra(M.xs.va)}` : 'off'],
      ['school', 'Civilian nurse', M.civYr, I.civ.on ? `${money(+I.civ.rate)} an hour × ${I.civ.hrs} hours a week${xtra(M.xs.civ)}` : 'off'],
      ['school', 'Per diem shifts', M.pdYr, I.pd.on ? `${money(+I.pd.rate)} an hour × ${I.pd.hrs} hours a month${xtra(M.xs.pd)}` : 'off']
    ];
    const max = Math.max(...lines.map(l => l[2]), 1);
    el.innerHTML = `
      <div class="panel">${App.ratingPicker('ir')}</div>
      ${!App.fact('ret.pay') ? `<div class="panel callout warn">Army retired pay is not approved yet, so it shows as $0. ${App.needs('ret.pay')}</div>` : ''}
      <div class="tiles">
        <div class="tile tone-money"><div class="eyebrow">Gross a month</div><div class="big">${money(M.grossYr / 12)}</div><div class="small muted">${money(M.grossYr)} a year</div></div>
        <div class="tile tone-money"><div class="eyebrow">Take-home a month (rough)</div><div class="big">${money(M.netYr / 12)}</div><div class="small muted">${money(M.netYr)} a year</div></div>
        <div class="tile tone-va"><div class="eyebrow">Tax free part</div><div class="big">${money(M.vaMo)}</div><div class="small muted">VA pay a month</div></div>
      </div>
      <div class="panel"><h3>Where it comes from (per year)</h3>
        ${lines.map(([tone, n, v, sub]) => `<div class="bar-row"><div class="bar-label"><b>${esc(n)}</b><div class="small muted">${esc(sub)}</div></div><div class="bar"><span class="fill tone-${tone}" style="width:${(v / max * 100).toFixed(1)}%"></span></div><div class="bar-val">${money(v)}</div></div>`).join('')}
      </div>
      <div class="grid3">
        <div class="panel toggle-card ${I.va.on ? 'on' : ''}"><label class="row"><input type="checkbox" data-on="va" ${I.va.on ? 'checked' : ''}> <b>VA nurse</b></label>
          <label>Grade <select data-k="va.grade">${REF.vaNurse.grades.map(g => `<option value="${g.id}" ${g.id === I.va.grade ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>
          <label>Step <select data-k="va.step">${Array.from({ length: 12 }, (_, i) => `<option ${+I.va.step === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
          <div class="shift"><label class="row small"><input type="checkbox" data-kc="va.night" ${I.va.night ? 'checked' : ''}> Work nights</label>
          <label class="small">Weekend shifts a month (12 hrs) <select data-k="va.wk">${[0, 1, 2, 3, 4, 6, 8].map(n => `<option ${+I.va.wk === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><p class="small muted">VA adds 10% for night hours and 25% for Saturday and Sunday hours; a weekend night gets both. Every other weekend is about 4 shifts a month.</p></div>
          <p class="small muted">Minneapolis VA 2026 table. Pension (FERS) takes 4.4%; VA adds up to 5% to your TSP (${money(M.tspMatch)} a year).</p></div>
        <div class="panel toggle-card ${I.civ.on ? 'on' : ''}"><label class="row"><input type="checkbox" data-on="civ" ${I.civ.on ? 'checked' : ''}> <b>Civilian nurse</b></label>
          <label>Hourly pay $<input type="number" data-k="civ.rate" value="${esc(I.civ.rate)}" min="0" step="0.5"></label>
          <label>Hours a week <input type="number" data-k="civ.hrs" value="${esc(I.civ.hrs)}" min="0" max="80"></label>
          <div class="shift"><label class="row small"><input type="checkbox" data-kc="civ.night" ${I.civ.night ? 'checked' : ''}> Work nights</label>
          <label class="small">Weekend shifts a month (12 hrs) <select data-k="civ.wk">${[0, 1, 2, 3, 4, 6, 8].map(n => `<option ${+I.civ.wk === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="small">Night extra $/hr <input type="number" data-k="civ.nDiff" value="${esc(I.civ.nDiff)}" min="0" step="0.25"></label><label class="small">Weekend extra $/hr <input type="number" data-k="civ.wDiff" value="${esc(I.civ.wDiff)}" min="0" step="0.25"></label><p class="small muted">Estimates: Twin Cities hospitals often add about $4 to $6 an hour for nights and $2 to $4 for weekends. Check the offer letter or MNA contract and change them here.</p></div>
          <p class="small muted">Your own guess, or use a real rate from the <a href="#/civjobs">Civilian jobs</a> page.</p></div>
        <div class="panel toggle-card ${I.pd.on ? 'on' : ''}"><label class="row"><input type="checkbox" data-on="pd" ${I.pd.on ? 'checked' : ''}> <b>Per diem</b></label>
          <label>Hourly pay $<input type="number" data-k="pd.rate" value="${esc(I.pd.rate)}" min="0" step="0.5"></label>
          <label>Hours a month <input type="number" data-k="pd.hrs" value="${esc(I.pd.hrs)}" min="0" max="200"></label>
          <div class="shift"><label class="row small"><input type="checkbox" data-kc="pd.night" ${I.pd.night ? 'checked' : ''}> Work nights</label>
          <label class="small">Weekend shifts a month (12 hrs) <select data-k="pd.wk">${[0, 1, 2, 3, 4, 6, 8].map(n => `<option ${+I.pd.wk === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><p class="small muted">Uses the night and weekend extras from the civilian card.</p></div>
          <p class="small muted">Per diem pays more per hour but no benefits.</p></div>
      </div>
      <div class="panel"><div class="row wrap"><h3 class="grow">Where each dollar goes</h3>${App.seg('per', [['year', 'Per year'], ['month', 'Per month']], IV.per)}</div>
        <div class="grid2"><div class="chart-box"><canvas id="incd"></canvas></div><div>
        <table class="simple"><tr><td>Federal income tax</td><td>${money(M.fed / dv)}</td></tr><tr><td>Minnesota income tax (retired pay is exempt)</td><td>${money(M.mn / dv)}</td></tr><tr><td>Social Security and Medicare (7.65% of wages)</td><td>${money(M.fica / dv)}</td></tr>${M.fers ? `<tr><td>FERS pension (4.4% of VA pay)</td><td>${money(M.fers / dv)}</td></tr>` : ''}<tr><td><b>Take-home</b></td><td><b>${money(M.netYr / dv)}</b></td></tr></table>
        <p class="small muted">2027 tax tables, single filer, standard deduction, no other income. Real withholding will differ. ${esc(REF.tax.note)}</p></div></div></div>`;
    App.bindPicker(el, 'ir');
    App.bindSeg(el, 'income');
    const parts = [['Take-home', M.netYr, App.C.ok], ['Federal tax', M.fed, App.C.bad], ['Minnesota tax', M.mn, '#e07a6f'], ['Social Security & Medicare', M.fica, '#e0a64a'], ['FERS pension', M.fers, App.C.va]].filter(x => x[1] > 0);
    App.chart(App.$('#incd', el), { type: 'doughnut', data: { labels: parts.map(x => x[0]), datasets: [{ data: parts.map(x => x[1] / dv), backgroundColor: parts.map(x => x[2]) }] },
      options: { cutout: '58%', plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: (c) => `${c.label}: ${money(c.parsed)} (${Math.round(c.parsed * dv / M.grossYr * 100)}%)` } } } } });
    el.querySelectorAll('[data-on]').forEach(c => c.onchange = () => { M.I[c.dataset.on].on = c.checked; App.save('income'); App.rerender(); });
    el.querySelectorAll('[data-kc]').forEach(c => c.onchange = () => { const [a, b] = c.dataset.kc.split('.'); M.I[a][b] = c.checked; App.save('income'); App.rerender(); });
    el.querySelectorAll('[data-k]').forEach(c => c.onchange = () => { const [a, b] = c.dataset.k.split('.'); M.I[a][b] = c.value; App.save('income'); App.rerender(); });
  } });
})();
