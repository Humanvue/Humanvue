"""Build js/data/usajobs.js: every open USAJobs posting in series 0610 (Nurse), matched to
OPM locality area and BEA cost of living. Run after fetch_pay.py and fetch_col.py."""
import json, re, sys, time, urllib.request, datetime
DATA = sys.argv[1]  # path to plan/js/data
ua = {'User-Agent': 'Mozilla/5.0', 'Content-Type': 'application/json'}
def page(p):
    body = json.dumps({'JobCategoryCode': ['0610'], 'Page': str(p), 'SortField': 'opendate', 'SortDirection': 'desc', 'IsAuthenticated': False}).encode()
    r = urllib.request.Request('https://www.usajobs.gov/Search/ExecuteSearch', data=body, headers=ua)
    return json.loads(urllib.request.urlopen(r, timeout=60).read())
def load(name, key):
    s = open(f'{DATA}/{name}').read()
    return json.loads(s.split(f'REF.{key}=', 1)[1].strip().rstrip(';'))
loc, col = load('locality.js', 'locality'), load('col.js', 'col')
first = page(1); jobs = first['Jobs']
for p in range(2, int(first['Pager']['NumberOfPages']) + 1):
    jobs += page(p)['Jobs']; time.sleep(0.3)
ST = {v: k for k, v in json.load(open(f'{DATA}/../../tools/states.json')).items()}
def where(disp):
    m = re.match(r'^(.*?),\s*([A-Za-z .]+?)(?:\s*\+\s*\d+ location\(s\))?$', disp)
    if not m: return None, None
    city, state = m.group(1).strip(), m.group(2).strip()
    return city, state
N = lambda s: re.sub(r'^saint ', 'st. ', s.strip().lower()).replace('fort ', 'ft. ')
def metro_for(city, state):
    ab = ST.get(state)
    for name, v in col['metros'].items():
        cities, sts = name.rsplit(', ', 1) if ', ' in name else (name, '')
        if ab and ab in sts.split('-') and any(N(city) == N(c) for c in re.split(r'[-/]', cities)):
            return name, v
    return None, None
def area_for(city, state):
    ab = ST.get(state)
    if state == 'Alaska': return 'State of Alaska'
    if state == 'Hawaii': return 'State of Hawaii'
    for a in loc['areas']:
        n = a['name']; cities, sts = n.rsplit(', ', 1) if ', ' in n else (n, '')
        if ab and ab in sts.split('-') and any(N(city) == N(c) for c in re.split(r'-+', cities)):
            return n
    return 'Rest of United States'
out = []
for j in jobs:
    t = j['Title'].strip(); disp = j.get('LocationDisplay') or ''
    city, state = where(disp)
    mname, mv = metro_for(city or '', state or '')
    sv = col['states'].get(state or '')
    tl = t.lower()
    tags = []
    if re.search(r'mental health|psych|behavioral', tl): tags.append('psych')
    if re.search(r'practitioner|advanced practice|\bapn\b|\bnp\b|aprn|cnp|crna|anesthet|clinical nurse spec', tl): tags.append('np')
    if re.search(r'transition to practice|new grad|residen|nurse i\b|entry', tl): tags.append('newgrad')
    if re.search(r'supervis|manager|chief|director|executive|associate chief', tl): tags.append('lead')
    sal = (j.get('SalaryDisplay') or '')
    try: mn = float(j.get('MinimumRange') or 0)
    except ValueError: mn = 0
    if '/hr' in sal or 'Per hour' in sal: mn = mn * 2080
    out.append({'id': j['DocumentID'], 't': t, 'ag': j.get('Agency', ''), 'sub': j.get('SubAgency', ''), 'loc': disp,
                'city': city, 'st': ST.get(state or '', ''), 'stn': state, 'n': int(j.get('PositionLocationCount') or 1),
                'min': round(mn), 'sal': sal, 'gr': f"{j.get('JobGrade','')} {j.get('LowGrade','')}{'-' + j['HighGrade'] if j.get('HighGrade') and j.get('HighGrade') != j.get('LowGrade') else ''}".strip(),
                'sch': j.get('WorkSchedule', ''), 'type': j.get('WorkType', ''), 'open': (j.get('PositionStartDate') or '')[:10], 'close': (j.get('PositionEndDate') or '')[:10],
                'paths': [h['Code'] for h in j.get('HiringPath', [])], 'url': f"https://www.usajobs.gov/job/{j['DocumentID']}",
                'metro': mname, 'col': (mv or sv or {}).get('all'), 'colH': (mv or sv or {}).get('housing'), 'colWhere': 'metro' if mv else ('state' if sv else None),
                'area': area_for(city or '', state or '') if j.get('JobGrade') in ('GS', 'GL') else None, 'tags': tags})
res = {'title': 'USAJobs nurse postings (series 0610)', 'asOf': datetime.date.today().isoformat(), 'source': 'https://www.usajobs.gov/search/results/?j=0610', 'jobs': out}
print('window.REF=window.REF||{};REF.usajobs=' + json.dumps(res, separators=(',', ':')) + ';')
