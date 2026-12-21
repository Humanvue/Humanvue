"""Build js/data/col.js: BEA Regional Price Parities (cost of living, US = 100) by state and metro."""
import csv, io, json, re, urllib.request, zipfile
ua = {'User-Agent': 'Mozilla/5.0'}
def rows(z, prefix):
    data = urllib.request.urlopen(urllib.request.Request(f'https://apps.bea.gov/regional/zip/{z}.zip', headers=ua), timeout=90).read()
    zf = zipfile.ZipFile(io.BytesIO(data))
    name = [n for n in zf.namelist() if n.startswith(prefix) and n.endswith('.csv')][0]
    return list(csv.DictReader(io.StringIO(zf.read(name).decode('latin-1')))), name
def build(rs):
    year = [k for k in rs[0].keys() if re.fullmatch(r'\d{4}', k or '')][-1]
    out = {}
    for r in rs:
        line = (r.get('LineCode') or '').strip()
        if line not in ('1', '3'): continue
        try: v = round(float(r[year]), 1)
        except Exception: continue
        g = r['GeoName'].strip().replace(' (Metropolitan Statistical Area)', '')
        out.setdefault(g, {})['all' if line == '1' else 'housing'] = v
    return out, year
st, n1 = rows('SARPP', 'SARPP_STATE'); ma, n2 = rows('MARPP', 'MARPP_MSA')
states, year = build(st); metros, _ = build(ma)
out = {'title': f'BEA Regional Price Parities ({year}), cost of living vs. U.S. = 100', 'asOf': f'{year}-12-31',
       'source': 'https://www.bea.gov/data/prices-inflation/regional-price-parities-state-and-metro-area',
       'states': states, 'metros': metros}
print('window.REF=window.REF||{};REF.col=' + json.dumps(out, separators=(',', ':')) + ';')
