// Pages planned for later waves, and the Data freshness page.
(function () {
  const { esc, fmtDate, ago } = App;
  const soon = (id, title, icon, group, tone, wave, items) => App.page({ id, title, icon, group, tone, wave, blurb: `Coming in Wave ${wave}.`, render(el) {
    el.innerHTML = `<div class="panel"><h3>What this page will do</h3><ul class="clean">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`;
  } });
  soon('vanurse', 'VA nurse (Chapter 38)', '🏥', 'Jobs', 'school', 2, ['Minneapolis VA nurse pay grades and steps in plain words', 'Every VA nurse benefit (leave, FERS, TSP match, EISP and EDRP tuition help, child care, health plans) and how to get the most from each']);
  soon('usajobs', 'Nurse jobs nationwide', '🗺', 'Jobs', 'school', 2, ['Live USAJobs postings for nurses across the country', 'Locality pay and cost of living for each area', 'Sample homes on 2 acres or more, with your budget if you sell your house, use a VA loan, and that state\'s veteran tax rules']);
  soon('civjobs', 'Civilian nurse jobs', '🩺', 'Jobs', 'school', 2, ['Twin Cities metro and Mayo Clinic Rochester jobs', 'Which ones are union (MNA) and what the contract pays', 'Salary and benefits side by side', 'Per diem agencies that take new RNs']);
  soon('budget', 'Budget', '📒', 'Money', 'money', 3, ['Every expense on its own editable row (no grouping)', 'Checklist of costs people most often forget, filled from your old files']);
  soon('calendar', 'Calendar', '📅', 'Schedule', 'mil', 3, ['Upload screenshots or your Excel terminal leave plan to read the dates', 'Spring practicum and school days', 'Send to your Google calendar and a link to subscribe on your iPhone']);
  soon('invest', 'Investments', '📈', 'Money', 'money', 3, ['Your current TSP and a future VA TSP or civilian 401(k)/403(b)', 'Guidance on changes worth making, including HSA health plans']);
  soon('insurance', 'Insurance', '🛡', 'Money', 'money', 3, ['TRICARE, civilian and VA health plans compared', 'Ways to save on life, auto and homeowner insurance']);

  App.page({ id: 'freshness', title: 'Data freshness', icon: '🕒', group: 'Start', blurb: 'When each set of data was last updated.', render(el) {
    const S = App.S;
    const refs = [REF.cfrInfo, REF.vaComp, REF.vaNurse, REF.tax, REF.benefitsInfo, Object.assign({ title: 'State tax on military retired pay' }, REF.stateRetTax)];
    const facts = Object.values(S.facts);
    const byPage = {}; facts.forEach(f => { const p = f.page || 'other'; const t = Math.max(f.decidedAt || 0, f.addedAt || 0); byPage[p] = Math.max(byPage[p] || 0, t); });
    const pageName = (id) => (App.pages.find(p => p.id === id) || { title: id }).title;
    const age = (d) => { const days = (Date.now() - new Date(d).getTime()) / 864e5; return days > 365 ? 'bad' : days > 120 ? 'warn' : 'ok'; };
    el.innerHTML = `
      <div class="panel"><h3>Public data built into the app</h3><table class="simple"><thead><tr><th>Data</th><th>As of</th><th>Source</th></tr></thead><tbody>
        ${refs.map(r => `<tr><td>${esc(r.title)}</td><td><span class="chip ${age(r.asOf)}">${fmtDate(r.asOf + 'T12:00:00')}</span></td><td class="small">${/^https?:/.test(r.source) ? `<a href="${esc(r.source.split(' ')[0])}" target="_blank" rel="noopener">${esc(r.source)}</a>` : esc(r.source)}</td></tr>`).join('')}
      </tbody></table><p class="small muted">VA pay rates change every December 1 and VA nurse pay every January. Ask me to refresh them.</p></div>
      <div class="panel"><h3>Your data</h3><table class="simple"><thead><tr><th>Page</th><th>Items</th><th>Last change</th></tr></thead><tbody>
        ${Object.entries(Object.assign({}, byPage, S.updated)).map(([p]) => {
          const t = Math.max(byPage[p] || 0, S.updated[p] || 0);
          const n = facts.filter(f => (f.page || 'other') === p);
          return `<tr><td>${esc(pageName(p))}</td><td>${n.length ? `${n.filter(f => f.status === 'approved').length} approved, ${n.filter(f => f.status === 'pending').length} waiting` : '—'}</td><td>${fmtDate(t)} <span class="small muted">(${ago(t)})</span></td></tr>`;
        }).join('') || '<tr><td colspan="3" class="muted">Nothing saved yet.</td></tr>'}
      </tbody></table></div>
      <div class="panel"><h3>Every approved data point</h3><table class="simple"><thead><tr><th>Item</th><th>Value</th><th>Source</th><th>Approved</th></tr></thead><tbody>
        ${facts.filter(f => f.status === 'approved').map(f => `<tr><td>${esc(f.label)}</td><td>${App.fmtValue(f)}</td><td class="small">${esc(f.source || '')}</td><td>${fmtDate(f.decidedAt)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">None approved yet.</td></tr>'}
      </tbody></table></div>
      <div class="panel"><h3>Backup</h3><p class="small">Your data is saved to your private account. You can also download a copy.</p><button class="btn" id="dl">Download a backup</button></div>`;
    App.$('#dl', el).onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(App.S, null, 1)], { type: 'application/json' })); a.download = 'kurts-plan-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); };
  } });
})();
