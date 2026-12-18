"""Extract Mr. Color (C, GX, special lines) and Aqueous (H) swatches from the
Mr. Hobby Catalogue 2024-2025 PDF.  Usage: python3 -I pdfcat.py <catalogue.pdf>
Writes catalogue.json next to this script: {code: {hex, name, fin, eq:{H|C|N:num}, how}}.
Vector swatches give the exact printed RGB (how=vec); photo swatches (GX clear/metal,
Super Metallic 2, Velvet) are sampled from a render (how=px)."""
import fitz, json, re, sys, os, warnings, statistics
warnings.filterwarnings('ignore')
here=os.path.dirname(os.path.abspath(__file__))
d=fitz.open(sys.argv[1])
def hexof(c): return '#%02x%02x%02x'%tuple(round(v*255) for v in c[:3])
STOP={'P','A','S','T','C','G','J','I','R','US','UK','2','P・C','P・S','A・C','J・Ⅱ','G・Ⅱ','US・Ⅱ','UK・Ⅱ','G・I','J・I','S・Ⅱ','R・Ⅱ','C・Ⅱ','I・Ⅱ'}
def clean(ws):
    t=[w for w in ws if w not in STOP and not re.fullmatch(r'[A-Z]?・?Ⅱ|N|H',w)]
    return ' '.join(t).replace('（','(').replace('）',')').strip()
out={}
def put(code,hexv,name,fin,eq,how,pg):
    if code in out: return
    out[code]={'hex':hexv,'name':name,'fin':fin,'eq':eq,'how':how,'pg':pg}
# 1) vector cells: C pages (0,1) and H pages (5,6)
for pi,pre in ((0,'C'),(1,'C'),(5,'H'),(6,'H')):
    p=d[pi]; ws=p.get_text('words'); drs=p.get_drawings()
    W=p.rect.width
    sw=[dr for dr in drs if dr.get('fill') is not None and dr['type'] in('fs','f') and 28<dr['rect'].width<42 and 16<dr['rect'].height<28 and 0<=dr['rect'].x0<W]
    boxes=[dr['rect'] for dr in drs if dr.get('fill') is not None and dr['type']=='f' and 7<dr['rect'].width<22 and 7<dr['rect'].height<14 and max(dr['fill'])<0.3]
    for dr in sw:
        s=dr['rect']
        if pi==0 and s.y0<300: continue          # GGX / legend at top of page 1
        cb=[b for b in boxes if abs(b.y0-s.y0)<4 and 0<s.x0-b.x1<8]
        if not cb: continue
        b=cb[0]
        code=''.join(w[4] for w in sorted([w for w in ws if fitz.Rect(w[:4]).intersects(b)],key=lambda w:w[0]))
        m=re.fullmatch(r'[cH]?(\d+)',code)
        if not m: continue
        cell=fitz.Rect(b.x0-2,s.y0-1,s.x1+2,s.y1+16)
        cw=[w for w in ws if fitz.Rect(w[:4]).intersects(cell) and not fitz.Rect(w[:4]).intersects(b)]
        fin=' '.join(w[4] for w in cw if w[1]<s.y1-2 and w[0]<s.x0 and w[4]!='H')
        lw=sorted([w for w in cw if w[1]>=s.y1-3],key=lambda w:(round(w[1]),w[0]))
        eq={}; used=set()
        for w in lw:
            if w[0]>s.x0+s.width*0.55 and w[4] in('H','N','C'):
                nx=[v for v in lw if v[0]>w[0] and abs(v[1]-w[1])<2 and v[0]-w[2]<3 and re.fullmatch(r'\d+',v[4])]
                if nx: eq.setdefault(w[4],nx[0][4]); used.add(id(nx[0])); used.add(id(w))
        name=clean([w[4] for w in lw if id(w) not in used and not (w[0]>s.x0+s.width*0.55 and re.fullmatch(r'\d+',w[4]))])
        put(pre+m.group(1),hexof(dr['fill']),name,fin,eq,'vec',pi)
# 2) boxed special codes (prefix word above number) -> vector fill if any, else pixel sample
Z=4
pix={}
def render(pi):
    if pi not in pix: pix[pi]=d[pi].get_pixmap(matrix=fitz.Matrix(Z,Z))
    return pix[pi]
def sample(pi,r):
    pm=render(pi); px=[]
    for y in range(int(r.y0*Z),int(r.y1*Z),2):
        for x in range(int(r.x0*Z),int(r.x1*Z),2):
            if 0<=x<pm.width and 0<=y<pm.height: px.append(pm.pixel(x,y))
    return '#%02x%02x%02x'%tuple(int(statistics.median(c[i] for c in px)) for i in range(3))
PRE={1:['CR','SM','UM','CRE','CV','CA'],2:['GX'],3:['LAC','XGC'],4:['CL'],6:['HCR','HSM']}
for pi,pres in PRE.items():
    p=d[pi]; ws=p.get_text('words')
    for w in ws:
        if w[4] not in pres: continue
        nums=[v for v in ws if re.fullmatch(r'\d+',v[4]) and -6<v[1]-w[3]<6 and v[1]>w[1]+3 and abs(v[0]-w[0])<6]
        if not nums: continue
        n=nums[0]; code=w[4]+n[4]
        right=max(w[2],n[2])+2.5
        top=w[1]
        cell=fitz.Rect(min(w[0],n[0])-3,top-1,right+40,top+40)
        rest=[v for v in ws if fitz.Rect(v[:4]).intersects(cell) and v[1]>n[3]-1 and v is not n]
        fin=' '.join(v[4] for v in rest if v[0]<right and v[1]<n[3]+8)
        name=clean([v[4] for v in rest if v[1]>=n[3]+5 and v[4] not in('P','2-coat')])
        hx=sample(pi,fitz.Rect(right+5,top+2,right+24,top+15))
        put(code,hx,name,fin,{},'px',pi)
# 3) GX clear (1xx) and GX metal (2xx): label above a photographed blob
p=d[2]; ws=p.get_text('words')
for i,w in enumerate(ws):
    m=re.fullmatch(r'GX(1[0-2]\d|2[0-1]\d)',w[4])
    if not m: continue
    nm=[v[4] for v in ws if abs(v[1]-w[1])<2 and w[2]<v[0]<w[0]+75]
    cx=w[0]+31; cy=w[3]+25
    hx=sample(2,fitz.Rect(cx-9,cy-2,cx+9,cy+12))
    code='GX'+m.group(1)
    put(code,hx,' '.join(nm).replace('GX ','GX '),'G' if code<'GX200' else 'ME',{},'px',2)
json.dump(out,open(os.path.join(here,'catalogue.json'),'w'),ensure_ascii=False,indent=0)
import collections
print(len(out),collections.Counter(re.match(r'[A-Z]+',k).group() for k in out))
