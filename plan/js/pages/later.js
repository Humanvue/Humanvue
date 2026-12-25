// The Data freshness page.
(function () {
  const { fmtDate, ago, esc } = App;
  App.page({ id: 'freshness', title: 'Data freshness', icon: '🕒', group: 'Start', blurb: 'When each set of data was last updated.', render(el) {
    const S = App.S;
    const refs = [REF.cfrInfo, REF.vaComp, REF.vaNurse, REF.tax, REF.benefitsInfo, REF.usajobs, REF.locality, REF.col, REF.vaNurseInfo, REF.civEmployers, REF.perDiem, Object.assign({ title: 'Property tax rates by state' }, REF.propTax), Object.assign({ title: 'State tax on military retired pay' }, REF.stateRetTax), REF.tricare, REF.vaHealth, REF.limits, REF.life, REF.socsec, REF.fers].concat(REF.tspPrices && REF.tspPrices.asOf ? [REF.tspPrices] : []);
    const facts = Object.values(S.facts);
    const byPage = {}; facts.forEach(f => { const p = f.page || 'other'; const t = Math.max(f.decidedAt || 0, f.addedAt || 0); byPage[p] = Math.max(byPage[p] || 0, t); });
    const pageName = (id) => (App.pages.find(p => p.id === id) || { title: id }).title;
    const age = (d) => { const days = (Date.now() - new Date(d).getTime()) / 864e5; return days > 365 ? 'bad' : days > 120 ? 'warn' : 'ok'; };
    el.innerHTML = `
      <div class="panel"><h3>How old each dataset is</h3><div class="chart-box" style="height:${refs.length * 26 + 50}px"><canvas id="frc"></canvas></div><p class="small muted">Green is under 4 months old, amber 4 to 12 months, red over a year. Job listings, locality pay and cost of living refresh every day by themselves.</p></div>
      <div class="panel"><h3>Public data built into the app</h3><div class="table-wrap"><table class="simple"><thead><tr><th>Data</th><th>As of</th><th>Source</th></tr></thead><tbody>
        ${refs.map(r => `<tr><td>${esc(r.title)}</td><td><span class="chip ${age(r.asOf)}">${fmtDate(r.asOf + 'T12:00:00')}</span></td><td class="small">${/^https?:/.test(r.source) ? `<a href="${esc(r.source.split(' ')[0])}" target="_blank" rel="noopener">${esc(r.source)}</a>` : esc(r.source)}</td></tr>`).join('')}
      </tbody></table></div><p class="small muted">VA pay rates change every December 1 and VA nurse pay every January. Ask me to refresh them.</p></div>
      <div class="panel"><h3>Your data</h3><table class="simple"><thead><tr><th>Page</th><th>Items</th><th>Last change</th></tr></thead><tbody>
        ${Object.entries(Object.assign({}, byPage, S.updated)).map(([p]) => {
          const t = Math.max(byPage[p] || 0, S.updated[p] || 0);
          const n = facts.filter(f => (f.page || 'other') === p);
          return `<tr><td>${esc(pageName(p))}</td><td>${n.length ? `${n.filter(f => f.status === 'approved').length} approved, ${n.filter(f => f.status === 'pending').length} waiting` : '—'}</td><td>${fmtDate(t)} <span class="small muted">(${ago(t)})</span></td></tr>`;
        }).join('') || '<tr><td colspan="3" class="muted">Nothing saved yet.</td></tr>'}
      </tbody></table></div>
      <div class="panel"><h3>Every approved data point</h3><details><summary class="small">Show all ${facts.filter(f => f.status === 'approved').length} approved items</summary><table class="simple"><thead><tr><th>Item</th><th>Value</th><th>Source</th><th>Approved</th></tr></thead><tbody>
        ${facts.filter(f => f.status === 'approved').map(f => `<tr><td>${esc(f.label)}</td><td>${App.fmtValue(f)}</td><td class="small">${esc(f.source || '')}</td><td>${fmtDate(f.decidedAt)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">None approved yet.</td></tr>'}
      </tbody></table></details></div>
      <div class="panel"><h3>Backup</h3><p class="small">Your data is saved to your private account. You can also download a copy.</p><button class="btn" id="dl">Download a backup</button></div>`;
    const days = refs.map(r => Math.max(0, Math.round((Date.now() - new Date(r.asOf + 'T12:00:00').getTime()) / 864e5)));
    App.chart(App.$('#frc', el), { type: 'bar', data: { labels: refs.map(r => r.title.length > 42 ? r.title.slice(0, 40) + '…' : r.title), datasets: [{ label: 'Days old', data: days, backgroundColor: days.map(d => d > 365 ? App.C.bad : d > 120 ? '#e0a64a' : App.C.ok) }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${c.parsed.x} days old (as of ${refs[c.dataIndex].asOf})` } } }, scales: { y: { grid: { display: false }, ticks: { font: { size: 11 } } } } } });
    App.$('#dl', el).onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(App.S, null, 1)], { type: 'application/json' })); a.download = 'kurts-plan-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); };
  } });
})();
