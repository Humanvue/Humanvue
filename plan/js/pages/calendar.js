// Calendar: read dates from your Excel leave plan, a screenshot or pasted
// text. Each date becomes an item to approve. Approved items show on the
// month view (green = military, blue = school) and can be sent to your phone.
(function () {
  const { esc, uid, fmtDate } = App;
  const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const day = (s) => new Date(s + 'T12:00:00');
  const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30);
  App.calType = (t) => /clinical|practicum|final|nclex|class|school|exam|lecture|lab\b|sim|herzing|preceptor|orientation|quiz|study/i.test(t) ? 'school'
    : /leave|taa|drill|\bat\b|annual training|physical|mcco?y|tap\b|dolew|duty|pass|retire|terminal|out-?process|army|guard|skill ?bridge|convalescent|pcs|hro|formation/i.test(t) ? 'mil' : 'other';
  const SKIP = /^(weekend|holiday|duty day|work ?day|in the office|-|—|0|no|yes|travel day)?$/i;

  App.syncers.event = (f) => {
    const C = App.S.cal, i = C.events.findIndex(e => e.factKey === f.key);
    if (f.status === 'approved') { const e = Object.assign({ id: uid(), factKey: f.key }, f.value); if (i >= 0) C.events[i] = Object.assign(C.events[i], f.value); else C.events.push(e); }
    else if (i >= 0) C.events.splice(i, 1);
  };

  // Turn a day-by-day list into ranges of the same title.
  const toRanges = (days) => {
    days.sort((a, b) => a.date.localeCompare(b.date));
    const out = [];
    days.forEach(d => { const last = out[out.length - 1]; if (last && last.title === d.title && addDays(last.end, 1) === d.date) last.end = d.date; else out.push({ title: d.title, date: d.date, end: d.date }); });
    // Let a range jump a weekend (Fri to Mon) if the title is the same.
    const merged = [];
    out.forEach(e => { const last = merged[merged.length - 1]; const gap = last ? (day(e.date) - day(last.end)) / 864e5 : 99; if (last && last.title === e.title && gap <= 3 && day(last.end).getDay() === 5) last.end = e.end; else merged.push(e); });
    return merged;
  };
  const propose = (ranges, source) => {
    const facts = ranges.map(r => ({ key: `ev:${r.date}:${slug(r.title)}`, page: 'calendar', kind: 'event', label: r.title, source,
      value: { title: r.title, date: r.date, end: r.end, type: App.calType(r.title) } }));
    return App.propose(facts, source);
  };

  const loadScript = (src) => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Could not load ' + src)); document.head.appendChild(s); });

  App.openWorkbook = async (file) => {
    await loadScript('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js');
    return XLSX.read(await file.arrayBuffer(), { cellDates: true });
  };
  // Leave plans laid out as one column per month: a row of month names with the
  // year above each, then day numbers with that day's label in the next column.
  // Returns { 'YYYY-MM-DD': label }.
  App.leaveGrid = (wb) => {
    const out = {}, month = (c) => typeof c === 'string' && /^[a-z]{3,9}$/i.test(c.trim()) ? MON.indexOf(c.trim().slice(0, 3).toLowerCase()) : -1;
    wb.SheetNames.forEach(n => {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null });
      // The year can sit above the month name or above the label column beside it.
      const year = (i, j) => [rows[i - 1][j], rows[i - 1][j + 1]].map(Number).find(y => y > 2000 && y < 2100) || 0;
      const h = rows.findIndex((r, i) => i > 0 && r.filter((c, j) => month(c) >= 0 && year(i, j)).length >= 2);
      if (h < 0) return;
      rows[h].forEach((c, j) => {
        const m = month(c), y = m >= 0 && year(h, j); if (!y) return;
        rows.slice(h + 1, h + 32).forEach(r => {
          const d = r[j], t = r[j + 1];
          if (!Number.isInteger(d) || d < 1 || typeof t !== 'string' || /^\s*(n\/a)?\s*$/i.test(t)) return;
          const date = new Date(y, m, d, 12); if (date.getMonth() === m) out[iso(date)] = t.trim();
        });
      });
    });
    return out;
  };

  async function readExcel(file) {
    const wb = await App.openWorkbook(file);
    const days = [];
    const names = wb.SheetNames.includes('Day by Day') ? ['Day by Day'] : wb.SheetNames;
    names.forEach(n => {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null });
      const h = rows.findIndex(r => r.some(c => typeof c === 'string' && /^date$/i.test(c.trim())));
      if (h < 0) return;
      const head = rows[h].map(c => String(c || '').toLowerCase());
      const dc = head.findIndex(c => c.trim() === 'date');
      let cols = [head.findIndex(c => /your plan|plan|event|title|activity/.test(c)), head.findIndex(c => /automatic/.test(c))].filter(i => i >= 0 && i !== dc);
      if (!cols.length) cols = head.map((c, i) => i).filter(i => i !== dc);
      rows.slice(h + 1).forEach(r => {
        const d = r[dc]; if (!(d instanceof Date)) return;
        const t = cols.map(i => r[i]).find(v => v != null && !SKIP.test(String(v).trim()));
        if (t != null) days.push({ date: iso(new Date(d.getTime() + 12 * 36e5)), title: String(t).trim() });
      });
    });
    if (!days.length) Object.entries(App.leaveGrid(wb)).forEach(([date, title]) => { if (!SKIP.test(title) && !/^done$/i.test(title)) days.push({ date, title }); });
    return toRanges(days);
  }

  // Find dates in text from a screenshot or a paste.
  App.datesFromText = (text, today = new Date()) => {
    const days = [];
    const yearFor = (m, d) => { let y = today.getFullYear(); const dt = new Date(y, m, d); if (dt < new Date(today.getTime() - 60 * 864e5)) y++; return y; };
    text.split(/\n+/).forEach(line => {
      const found = [];
      line.replace(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g, (m, a, b, y, at) => { found.push({ m: +a - 1, d: +b, y: y ? (+y < 100 ? 2000 + +y : +y) : null, at, len: m.length }); return m; });
      line.replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?/gi, (m, mo, d, y, at) => { found.push({ m: MON.indexOf(mo.slice(0, 3).toLowerCase()), d: +d, y: y ? +y : null, at, len: m.length }); return m; });
      if (!found.length) return;
      let title = line; found.slice().sort((a, b) => b.at - a.at).forEach(f => { title = title.slice(0, f.at) + title.slice(f.at + f.len); });
      title = title.replace(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?\b/gi, '').replace(/^[\s,:\-–|•·]+|[\s,:\-–|•·]+$/g, '').replace(/\s{2,}/g, ' ') || 'School day';
      const dates = found.filter(f => f.m >= 0 && f.m < 12 && f.d >= 1 && f.d <= 31).map(f => iso(new Date(f.y || yearFor(f.m, f.d), f.m, f.d, 12)));
      if (dates.length >= 2 && /-|–|to|through|thru/.test(line)) days.push({ title, date: dates[0], end: dates[1], range: true });
      else dates.forEach(d => days.push({ title, date: d }));
    });
    const singles = toRanges(days.filter(d => !d.range));
    return days.filter(d => d.range).map(d => ({ title: d.title, date: d.date, end: d.end })).concat(singles);
  };

  async function readImage(file, status) {
    await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
    const r = await Tesseract.recognize(file, 'eng', { logger: m => { if (m.status === 'recognizing text') status(`Reading the picture… ${Math.round(m.progress * 100)}%`); } });
    return r.data.text;
  }

  // .ics file for Google Calendar or iPhone.
  const icsEsc = (s) => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  App.ics = (events, name) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kurts Plan//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${icsEsc(name)}`]
    .concat(...events.map(e => ['BEGIN:VEVENT', `UID:${e.id}@kurts-plan`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;VALUE=DATE:${e.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${addDays(e.end || e.date, 1).replace(/-/g, '')}`, `SUMMARY:${icsEsc(e.title)}`, 'END:VEVENT']))
    .concat(['END:VCALENDAR']).join('\r\n');
  const download = (text, file) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); a.download = file; a.click(); };
  const gLink = (e) => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${e.date.replace(/-/g, '')}/${addDays(e.end || e.date, 1).replace(/-/g, '')}`;

  let view = null, msg = '', ocrText = '';
  App.page({ id: 'calendar', title: 'Calendar', icon: '📅', group: 'Schedule', tone: 'mil', noJump: true, blurb: 'Green is military, blue is school. Read dates from your files, approve them, then send them to your phone.', render(el) {
    const S = App.S, C = S.cal;
    const pend = Object.values(S.facts).filter(f => f.kind === 'event' && f.status === 'pending').sort((a, b) => a.value.date.localeCompare(b.value.date));
    if (!view) { const t = new Date(); view = { y: t.getFullYear(), m: t.getMonth() }; }
    const first = new Date(view.y, view.m, 1), start = new Date(first); start.setDate(1 - first.getDay());
    const KV = App.v('calendar', { type: 'all' });
    const shown = C.events.filter(e => KV.type === 'all' || e.type === KV.type);
    const evOn = (s) => shown.filter(e => e.date <= s && (e.end || e.date) >= s);
    // Days of each kind per month, for the next 10 months.
    const months = Array.from({ length: 10 }, (_, i) => new Date(new Date().getFullYear(), new Date().getMonth() + i, 1));
    const daysIn = (type, m) => { let n = 0; const y = m.getFullYear(), mo = m.getMonth(), last = new Date(y, mo + 1, 0).getDate();
      for (let d = 1; d <= last; d++) { const s = iso(new Date(y, mo, d, 12)); if (C.events.some(e => e.type === type && e.date <= s && (e.end || e.date) >= s)) n++; } return n; };
    const ret = App.fact('ret.date');
    const cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
    const upcoming = shown.filter(e => (e.end || e.date) >= iso(new Date())).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 12);
    el.innerHTML = `
      <div class="panel"><h3>Add dates</h3>
        <div class="row wrap">
          <label class="btn primary">📊 Excel leave plan or schedule<input type="file" id="cx" accept=".xlsx,.xls,.csv" hidden></label>
          <label class="btn primary">📷 Screenshot or photo<input type="file" id="ci" accept="image/*" hidden></label>
          <button class="btn" id="cpaste">📋 Paste text</button>
        </div>
        ${msg ? `<p class="small"><b>${esc(msg)}</b></p>` : ''}
        <div id="ctext" ${ocrText ? '' : 'hidden'}><p class="small muted">Here is the text I read. Fix anything wrong, then press Find dates. Lines like "Jan 12 Clinical at Regions" or "3/2 - 3/6 Finals" work best.</p>
          <textarea id="cta" rows="8" style="width:100%">${esc(ocrText)}</textarea><button class="btn ok" id="cfind">Find dates</button></div>
        <details class="small"><summary>Add one by hand</summary><div class="row wrap"><input id="mt" placeholder="What"> <input type="date" id="md"> to <input type="date" id="me"> <select id="mk"><option value="mil">Military (green)</option><option value="school">School (blue)</option><option value="other">Other</option></select> <button class="btn" id="madd">Add</button></div></details>
      </div>
      ${pend.length ? `<div class="panel callout warn"><div class="row wrap"><h3 class="grow">${pend.length} dates waiting for your OK</h3><button class="btn ok" id="pall">✓ Approve all ${pend.length} after reading them</button></div>
        <table class="simple"><tbody>${pend.map(f => `<tr><td><span class="chip ${f.value.type}">${f.value.type === 'mil' ? 'Military' : f.value.type === 'school' ? 'School' : 'Other'}</span></td><td>${fmtDate(f.value.date + 'T12:00:00')}${f.value.end !== f.value.date ? ' – ' + fmtDate(f.value.end + 'T12:00:00') : ''}</td><td>${esc(f.value.title)}<div class="small muted">${esc(f.source)}</div></td>
          <td class="row"><select data-type="${esc(f.key)}">${['mil', 'school', 'other'].map(t => `<option value="${t}" ${f.value.type === t ? 'selected' : ''}>${{ mil: 'Military', school: 'School', other: 'Other' }[t]}</option>`).join('')}</select><button class="btn ok sm" data-ok="${esc(f.key)}">✓</button><button class="btn bad sm" data-no="${esc(f.key)}">✗</button></td></tr>`).join('')}</tbody></table></div>` : ''}
      ${C.events.length ? `<div class="panel"><div class="row wrap"><h3 class="grow">Busy days by month</h3>${App.seg('type', [['all', 'Everything'], ['mil', 'Military'], ['school', 'School']], KV.type)}</div>
        <div class="chart-box"><canvas id="calc"></canvas></div>
        <p class="small muted">How many days each month have something planned. The buttons also filter the month view and the list below (this page only). Tap a bar to open that month.</p></div>` : ''}
      <div class="panel">
        <div class="row"><button class="btn sm" id="prev">‹</button><h3 class="grow" style="text-align:center;margin:0">${first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3><button class="btn sm" id="today">Today</button><button class="btn sm" id="next">›</button></div>
        <div class="cal-grid">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="cal-h">${d}</div>`).join('')}
          ${cells.map(d => { const s = iso(d), es = evOn(s); return `<div class="cal-d ${d.getMonth() !== view.m ? 'out' : ''} ${s === iso(new Date()) ? 'now' : ''}"><div class="cal-n">${d.getDate()}${s === ret ? ' <span class="chip mil">Retire</span>' : ''}</div>${es.map(e => `<div class="cal-e ${e.type}" title="${esc(e.title)}">${esc(e.title)}</div>`).join('')}</div>`; }).join('')}
        </div>
        <p class="small"><span class="chip mil">Military</span> <span class="chip school">School</span> <span class="chip">Other</span></p>
      </div>
      <div class="grid3">
        <div class="panel"><h3>Coming up</h3><ul class="clean small">${upcoming.map(e => `<li class="row"><span class="chip ${e.type}">${fmtDate(e.date + 'T12:00:00')}</span><span class="grow">${esc(e.title)}</span><a href="${gLink(e)}" target="_blank" rel="noopener" title="Add to Google Calendar">+G</a> <button class="link bad" data-del="${e.id}" title="Remove">✕</button></li>`).join('') || '<li class="muted">No approved dates yet.</li>'}</ul></div>
        <div class="panel"><h3>Send to your phone</h3>
          <p class="small">Best for color: make two calendars in Google Calendar (humanvue), <b>Military</b> in green and <b>School</b> in blue. Then import each file into its calendar.</p>
          <div class="row wrap"><button class="btn" id="icsm">⬇ Military (${C.events.filter(e => e.type === 'mil').length})</button><button class="btn" id="icss">⬇ School (${C.events.filter(e => e.type === 'school').length})</button><button class="btn" id="icsa">⬇ Everything</button></div>
          <ol class="small"><li>Google: <a href="https://calendar.google.com/calendar/r/settings/export" target="_blank" rel="noopener">Settings › Import</a>, pick the file and the calendar.</li><li>Your iPhone shows them once the Google account is on the phone (Settings › Calendar › Accounts).</li><li>For iCloud instead: open the file on your Mac or iPhone and choose the iCloud calendar.</li></ol>
          <p class="small muted">A live subscribe link would have to be public, so your dates stay private and go by file instead. I can also put approved dates straight into your Google calendar when you ask in chat.</p></div>
      </div>`;
    const $ = (s) => App.$(s, el), rer = () => App.rerender();
    App.bindSeg(el, 'calendar');
    if (C.events.length) App.chart($('#calc'), { type: 'bar', data: { labels: months.map(m => m.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })), datasets: [
      { label: 'Military', data: months.map(m => daysIn('mil', m)), backgroundColor: App.C.mil, hidden: KV.type === 'school' },
      { label: 'School', data: months.map(m => daysIn('school', m)), backgroundColor: App.C.school, hidden: KV.type === 'mil' }] },
      options: { scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { precision: 0 }, title: { display: true, text: 'days' } } },
        onClick: (e, els) => { if (!els.length) return; const m = months[els[0].index]; view = { y: m.getFullYear(), m: m.getMonth() }; rer(); } } });
    $('#prev').onclick = () => { view.m--; if (view.m < 0) { view.m = 11; view.y--; } rer(); };
    $('#next').onclick = () => { view.m++; if (view.m > 11) { view.m = 0; view.y++; } rer(); };
    $('#today').onclick = () => { view = null; rer(); };
    $('#cx').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; msg = 'Reading ' + f.name + '…'; rer();
      try { const r = await readExcel(f); const p = propose(r, f.name); msg = `Found ${r.length} date ranges in ${f.name}: ${p.added} new, ${p.changed} changed. Approve them below.`; } catch (err) { msg = 'Could not read that file: ' + err.message; } rer(); };
    $('#ci').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; msg = 'Reading the picture…'; rer();
      try { ocrText = await readImage(f, (t) => { const s = App.$('#page .small b'); if (s) s.textContent = t; }); msg = 'Done reading ' + f.name + '. Check the text, then press Find dates.'; } catch (err) { msg = 'Could not read that picture: ' + err.message; } rer(); };
    $('#cpaste').onclick = () => { ocrText = ocrText || ' '; msg = ''; rer(); App.$('#cta').focus(); };
    const cf = $('#cfind'); if (cf) cf.onclick = () => { ocrText = $('#cta').value; const r = App.datesFromText(ocrText); if (!r.length) { msg = 'No dates found. Try lines like "Jan 12 Clinical" or "3/2/2027 Finals".'; return rer(); } const p = propose(r, 'Screenshot or pasted text'); msg = `Found ${r.length} dates: ${p.added} new, ${p.changed} changed.`; ocrText = ''; rer(); };
    $('#madd').onclick = () => { const t = $('#mt').value.trim(), d = $('#md').value; if (!t || !d) return alert('Add a name and a date.'); C.events.push({ id: uid(), title: t, date: d, end: $('#me').value && $('#me').value >= d ? $('#me').value : d, type: $('#mk').value, manual: true }); App.save('calendar'); rer(); };
    el.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => { App.decide(b.dataset.ok, 'approved'); rer(); });
    el.querySelectorAll('[data-no]').forEach(b => b.onclick = () => { App.decide(b.dataset.no, 'rejected'); rer(); });
    el.querySelectorAll('[data-type]').forEach(s => s.onchange = () => { S.facts[s.dataset.type].value.type = s.value; App.save('calendar'); });
    const pa = $('#pall'); if (pa) pa.onclick = () => { if (!confirm(`Approve all ${pend.length} dates?`)) return; pend.forEach(f => App.decide(f.key, 'approved')); rer(); };
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const e = C.events.find(x => x.id === b.dataset.del); if (!e) return; if (e.factKey) App.decide(e.factKey, 'rejected'); else C.events.splice(C.events.indexOf(e), 1); App.save('calendar'); rer(); });
    $('#icsm').onclick = () => download(App.ics(C.events.filter(e => e.type === 'mil'), 'Military'), 'military.ics');
    $('#icss').onclick = () => download(App.ics(C.events.filter(e => e.type === 'school'), 'School'), 'school.ics');
    $('#icsa').onclick = () => download(App.ics(C.events, "Kurt's Plan"), 'kurts-plan.ics');
  } });
})();
