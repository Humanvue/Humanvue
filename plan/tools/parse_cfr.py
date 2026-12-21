import xml.etree.ElementTree as ET, re, json, sys
src, out = sys.argv[1], sys.argv[2]
r = ET.parse(src).getroot()
def txt(e):
    s = ''.join(e.itertext())
    return re.sub(r'\s+', ' ', s).strip()
def cell_text(td):
    # drop footnote superscripts
    parts=[]
    def walk(n):
        if n.tag=='SUP' or n.tag=='sup':
            if n.tail: parts.append(n.tail)
            return
        if n.text: parts.append(n.text)
        for c in n: walk(c)
        if n.tail and n is not td: parts.append(n.tail)
    walk(td)
    return re.sub(r'\s+',' ',''.join(parts)).strip()
systems=[]
for grp in r.iter('DIV7'):
    gname = txt(grp.find('HEAD'))
    secs=[]
    for sec in grp.iter('DIV8'):
        head = txt(sec.find('HEAD'))
        n = sec.get('N')
        is_sched = ('Schedule of ratings' in head) or n.startswith('4.115') or n in ('4.88c','4.89')
        if not is_sched: continue
        items=[]; cur=None
        tables = list(sec.iter('TABLE'))
        cols=[]; label=''
        for fp in sec.iter('FP-2'):
            t=txt(fp); mm=re.match(r'^(\d{4})\s+(.*)$',t)
            if mm and 'Removed' not in t: items.append(['c',mm.group(1),mm.group(2),[]])
        for tb in tables:
            cap=tb.find('CAPTION')
            if cap is not None and txt(cap):
                cur=['f',txt(cap),[]]; items.append(cur)
            ths=[txt(th) for th in tb.iter('TH')]
            if len(ths)>2 and not cols: cols=ths[1:]
            rows=[]
            for tr in tb.iter('TR'):
                tds=[c for c in tr if c.tag=='TD']
                if not tds: continue
                t=cell_text(tds[0]); rest=[cell_text(c) for c in tds[1:]]
                rating=' / '.join(x for x in rest if x)
                cls=tds[0].get('class') or ''
                m=re.search(r'indent-hanging-(\d+)',cls); lvl=int(m.group(1))//2 if m else 0
                if not t and not rating: continue
                rows.append((t,rating,lvl,bool(tds[0].get('colspan')) and not rest))
            isdc=lambda t: re.match(r'^(\d{4})[\s\u00a0]+(.*)$',t)
            for k,(t,rating,lvl,span) in enumerate(rows):
                nxt=rows[k+1][0] if k+1<len(rows) else ''
                if span and lvl==0 and len(t)<120 and not t.lower().startswith('note'):
                    items.append(['h',t]); cur=None; label=''; continue
                mm=isdc(t)
                if mm and lvl==0:
                    nm=mm.group(2).rstrip(':.').strip()
                    if label and (nm.endswith(' of') or nm in('Neuritis','Neuralgia','Paralysis of')): nm=nm+(' ' if nm.endswith('of') else ', ')+label
                    cur=['c',mm.group(1),nm,[]]
                    if rating: cur[3].append([0,'',rating])
                    items.append(cur); continue
                if lvl==0 and not rating and isdc(nxt) and len(t)<140 and not re.match(r'^(Note|Rate|Evaluate|\()',t):
                    label=t.rstrip(':.').strip(); continue
                if not rating and len(t)<220 and re.match(r'^(the )?(general )?(rating )?formula|^.{0,40}rating formula',t,re.I) and not re.match(r'^(thereafter|alternatively|evaluate|rate|or )',t,re.I):
                    cur=['f',t.rstrip(':').strip(),[]]; items.append(cur); continue
                if cur is None:
                    cur=['f','',[]]; items.append(cur)
                cur[-1].append([lvl,t,rating])
        fids=[k for k,i in enumerate(items) if i[0]=='f']
        for k,i in enumerate(items):
            if i[0]!='f': continue
            blob=i[1]+' '+' '.join(r[1] for r in i[2][:2])
            for a,b in re.findall(r'(\d{4})\s*(?:through|to|-|–)\s*(\d{4})',blob):
                for j in items:
                    if j[0]=='c' and int(a)<=int(j[1])<=int(b): j.append(k) if len(j)==4 else None
        for k,i in enumerate(items):
            if i[0]=='c' and len(i)==4:
                blob=i[2]+' '+' '.join(r[1] for r in i[3])
                m2=re.search(r'(?:General )?Rating Formula for ([A-Za-z ,]+)',blob) or re.search(r'Formula for ([A-Za-z ,]+)',blob)
                if m2:
                    key=m2.group(1).strip().lower()[:25]
                    for f in fids:
                        if key and key in items[f][1].lower(): i.append(f); break
            if i[0]=='c' and len(i)==4 and not i[3]:
                j=k+1
                while j<len(items) and items[j][0]=='c' and not items[j][3]: j+=1
                if j<len(items) and items[j][0]=='f' and 'Formula' in items[j][1]:
                    f=j
                    if 'eating' in items[j+1][1].lower() if j+1<len(items) and items[j+1][0]=='f' else False:
                        f=j+1 if i[1].startswith('952') else j
                    i.append(f)
        gen=[f for f in fids if 'general' in items[f][1].lower() and any(r[2] for r in items[f][2])]
        SEE={}
        for c in range(5004,5009): SEE[str(c)]='5002'
        for c in range(5013,5024): SEE[str(c)]='5003'
        for i in items:
            if i[0]!='c': continue
            while len(i)<5: i.append(None)
            dc=int(i[1])
            if 8300<=dc<8500: i.append(str(dc-100 if dc<8400 else dc-200))
            elif 8600<=dc<8800: i.append(str(dc-100 if dc<8700 else dc-200))
            else: i.append(SEE.get(i[1]))
            if i[4] is None and not i[3] and gen and n not in('4.71a','4.73','4.124a'): i[4]=gen[0]
            if i[4] is None and gen and n not in('4.71a','4.73','4.124a') and not any(r[2] for r in i[3]) and not i[5]: i[4]=gen[0]
            if i[4] is None and gen and re.search(r'General Rating Formula\.?$|use the General Rating Formula',' '.join(r[1] for r in i[3])) : i[4]=gen[0]
        # non-table paragraphs as notes (short)
        paras=[txt(p) for p in sec.iter('P')]
        secs.append({'sec':n,'title':re.sub(r'^§\s*[\d.a-z]+\s*','',head).rstrip('.'),'cols':cols,'items':items,'notes':paras[:60]})
    if secs: systems.append({'name':gname,'sections':secs})
json.dump({'source':'eCFR 38 CFR Part 4, as of 2026-12-01','systems':systems},open(out,'w'),separators=(',',':'),ensure_ascii=False)
codes=sum(1 for s in systems for x in s['sections'] for i in x['items'] if i[0]=='c')
print('systems',len(systems),'codes',codes)
for s in systems: print(s['name'], sum(1 for x in s['sections'] for i in x['items'] if i[0]=='c'))
