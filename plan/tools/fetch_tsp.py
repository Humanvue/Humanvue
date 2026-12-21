"""Build js/data/tsp.js: TSP share prices (month-end) from tsp.gov's public price history CSV.
Runs in the daily GitHub Action. Prints the JS file to stdout; exits non-zero on any problem
so the workflow keeps the saved copy."""
import csv, io, json, sys, urllib.request

URL = 'https://www.tsp.gov/data/fund-price-history.csv'
# tsp.gov blocks most cloud servers, so a saved copy can be passed as the first argument instead.
if len(sys.argv) > 1:
    raw = open(sys.argv[1], encoding='utf-8-sig').read()
else:
    raw = urllib.request.urlopen(urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15', 'Accept': 'text/csv,*/*', 'Referer': 'https://www.tsp.gov/share-price-history/'}), timeout=90).read().decode('utf-8-sig')
rows = list(csv.reader(io.StringIO(raw)))
head = [h.strip() for h in rows[0]]
want = ['G Fund', 'F Fund', 'C Fund', 'S Fund', 'I Fund', 'L Income', 'L 2030', 'L 2035', 'L 2040']
cols = [(n, head.index(n)) for n in want if n in head]
if not cols or 'Date' not in head:
    sys.exit('unexpected columns: ' + ','.join(head))
di = head.index('Date')
data = []
for r in rows[1:]:
    if len(r) <= di or not r[di].strip():
        continue
    try:
        vals = [float(r[i]) if r[i].strip() else None for _, i in cols]
    except ValueError:
        continue
    d = r[di].strip()
    if '/' in d:  # MM/DD/YYYY
        m, dd, y = d.split('/'); d = f'{y}-{int(m):02d}-{int(dd):02d}'
    data.append((d, vals))
data.sort()
# Keep the last trading day of each month, plus the latest day.
month_end = {}
for d, v in data:
    month_end[d[:7]] = (d, v)
out_rows = [[d] + v for d, v in (month_end[k] for k in sorted(month_end))]
if len(out_rows) < 24:
    sys.exit('too little data')
out = {'title': 'TSP share prices (month end)', 'asOf': data[-1][0], 'source': URL,
       'funds': [n for n, _ in cols], 'rows': out_rows[-181:]}
print('window.REF=window.REF||{};REF.tspPrices=' + json.dumps(out, separators=(',', ':')) + ';')
