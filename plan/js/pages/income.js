// Income: Army retired pay + VA pay, with toggles for VA nurse, civilian nurse
// and per diem work. Rough take-home using simple single-filer tax tables.
(function () {
  const { esc, money } = App;
  const brk = (inc, table) => { let tax = 0, low = 0; for (const [top, rate] of table) { if (inc > low) tax += (Math.min(inc, top) - low) * rate; low = top; } return Math.max(0, tax); };

  App.incomeModel = () => {
    const S = App.S, I = S.income = Object.assign({ va: { on: false, grade: 'N1', step: 1 }, civ: { on: false, rate: 45, hrs: 36 }, pd: { on: false, rate: 55, hrs: 24 } }, S.income);
    const r = App.planRating(), vaMo = App.vaPay(r);
    const retGross = +(App.fact('ret.pay') || 0);
    const offset = r >= 50 ? 0 : Math.min(retGross, vaMo); // VA waiver under 50%
    const retMo = retGross - offset;
    const g = REF.vaNurse.grades.find(x => x.id === I.va.grade) || REF.vaNurse.grades[0];
    const vaNurseYr = I.va.on ? g.start + g.step * (Math.max(1, Math.min(12, +I.va.step)) - 1) : 0;
    const civYr = I.civ.on ? +I.civ.rate * +I.civ.hrs * 52 : 0;
    const pdYr = I.pd.on ? +I.pd.rate * +I.pd.hrs * 12 : 0;
    const wages = vaNurseYr + civYr + pdYr;
    const fedTaxable = Math.max(0, retMo * 12 + wages - REF.tax.fedStd);
    const fed = brk(fedTaxable, REF.tax.fed);
    const mn = brk(Math.max(0, wages - REF.tax.mnStd), REF.tax.mn); // MN does not tax military retired pay
    const fica = wages * REF.tax.fica;
    const fers = vaNurseYr * 0.044;
    const grossYr = retMo * 12 + vaMo * 12 + wages;
    const netYr = grossYr - fed - mn - fica - fers;
    return { r, vaMo, retGross, retMo, offset, vaNurseYr, civYr, pdYr, wages, fed, mn, fica, fers, grossYr, netYr, g, I, tspMatch: vaNurseYr * 0.05 };
  };

  App.page({ id: 'income', title: 'Income', icon: '💵', group: 'Money', tone: 'money', blurb: 'Retired pay and VA pay are the base. Switch on nursing jobs to see what each adds.', render(el) {
    const M = App.incomeModel(), I = M.I;
    const lines = [
      ['mil', 'Army retired pay', M.retMo * 12, M.offset ? `after the VA waiver of ${money(M.offset, 2)} a month (under 50%)` : 'before tax'],
      ['va', `VA disability pay at ${M.r}%`, M.vaMo * 12, 'tax free'],
      ['school', 'VA nurse (Minneapolis)', M.vaNurseYr, I.va.on ? `${M.g.name}, step ${I.va.step}` : 'off'],
      ['school', 'Civilian nurse', M.civYr, I.civ.on ? `${money(+I.civ.rate)} an hour × ${I.civ.hrs} hours a week` : 'off'],
      ['school', 'Per diem shifts', M.pdYr, I.pd.on ? `${money(+I.pd.rate)} an hour × ${I.pd.hrs} hours a month` : 'off']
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
          <p class="small muted">Minneapolis VA 2026 table. Pension (FERS) takes 4.4%; VA adds up to 5% to your TSP (${money(M.tspMatch)} a year).</p></div>
        <div class="panel toggle-card ${I.civ.on ? 'on' : ''}"><label class="row"><input type="checkbox" data-on="civ" ${I.civ.on ? 'checked' : ''}> <b>Civilian nurse</b></label>
          <label>Hourly pay $<input type="number" data-k="civ.rate" value="${esc(I.civ.rate)}" min="0" step="0.5"></label>
          <label>Hours a week <input type="number" data-k="civ.hrs" value="${esc(I.civ.hrs)}" min="0" max="80"></label>
          <p class="small muted">Your own guess for now. The civilian jobs page (Wave 2) will fill in real Twin Cities and Mayo pay.</p></div>
        <div class="panel toggle-card ${I.pd.on ? 'on' : ''}"><label class="row"><input type="checkbox" data-on="pd" ${I.pd.on ? 'checked' : ''}> <b>Per diem</b></label>
          <label>Hourly pay $<input type="number" data-k="pd.rate" value="${esc(I.pd.rate)}" min="0" step="0.5"></label>
          <label>Hours a month <input type="number" data-k="pd.hrs" value="${esc(I.pd.hrs)}" min="0" max="200"></label>
          <p class="small muted">Per diem pays more per hour but no benefits.</p></div>
      </div>
      <div class="panel"><h3>Rough taxes (per year)</h3>
        <table class="simple"><tr><td>Federal income tax</td><td>${money(M.fed)}</td></tr><tr><td>Minnesota income tax (retired pay is exempt)</td><td>${money(M.mn)}</td></tr><tr><td>Social Security and Medicare (7.65% of wages)</td><td>${money(M.fica)}</td></tr>${M.fers ? `<tr><td>FERS pension (4.4% of VA pay)</td><td>${money(M.fers)}</td></tr>` : ''}</table>
        <p class="small muted">Single filer, standard deduction, no other income. Real withholding will differ. ${esc(REF.tax.note)}</p></div>`;
    App.bindPicker(el, 'ir');
    el.querySelectorAll('[data-on]').forEach(c => c.onchange = () => { M.I[c.dataset.on].on = c.checked; App.save('income'); App.rerender(); });
    el.querySelectorAll('[data-k]').forEach(c => c.onchange = () => { const [a, b] = c.dataset.k.split('.'); M.I[a][b] = c.value; App.save('income'); App.rerender(); });
  } });
})();
