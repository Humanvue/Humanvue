"""Build js/data/locality.js: 2026 OPM GS locality % by area (for GS jobs)."""
import re, json, sys, urllib.request
Y = sys.argv[1] if len(sys.argv) > 1 else '2026'
base = f'https://www.opm.gov/policy-data-oversight/pay-leave/salaries-wages/'
ua = {'User-Agent': 'Mozilla/5.0', 'Accept-Encoding': 'identity'}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=ua), timeout=60).read().decode('utf-8-sig')
page = get(base + f'{Y}/general-schedule/')
codes = sorted(set(re.findall(rf'salary-tables/xml/{Y}/([A-Z]+)\.xml', page)))
def gs13s1(x): return int(re.findall(r'<Annual>(\d+)</Annual>', x)[12*10])  # grade 13 step 1 (10 steps per grade)
gs = get(base + f'salary-tables/xml/{Y}/GS.xml'); b = gs13s1(gs)
areas = []
for c in codes:
    if c == 'GS': continue
    x = get(base + f'salary-tables/xml/{Y}/{c}.xml')
    d = re.search(r'<Description>(.*?)</Description>', x, re.S).group(1)
    m = re.search(r'Locality Pay Area of (.*?)(?:\n|$)', d) or re.search(r'Salary Table \d+-[A-Z]+\s*\n(.*?)\n', d)
    name = (m.group(1) if m else d.split('\n')[0]).strip().rstrip('.')
    if name.startswith('Incorporating'): name = {'AK': 'State of Alaska', 'HI': 'State of Hawaii'}.get(c, name)
    if name == 'Rest of U.S': name = 'Rest of United States'
    pct = round((gs13s1(x) / b - 1) * 100, 2)
    areas.append({'code': c, 'name': name, 'pct': pct})
out = {'title': f'OPM {Y} General Schedule locality pay', 'asOf': f'{Y}-01-01', 'source': base + f'{Y}/general-schedule/', 'areas': areas}
print('window.REF=window.REF||{};REF.locality=' + json.dumps(out, separators=(',', ':')) + ';')
