import json, re, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
T=json.load(open('T.json'))
import numpy as np
Tm=np.array(T['T']); Tm=(Tm.T/Tm.sum(1)).T
A=json.load(open('juhyxx_samec.json'))['colors']; A={x['code']:x['hex'] for x in A}
B=json.load(open('davidbuzatto_misturador-tintas.json')); B={x['code']:x for x in B if x['line']=='Mr. Color'}
EST={'C102':'#5a7590','C133':'#7a5f3e','C134':'#5f6a3c','C152':'#a9cdb0','C153':'#e3aaa8','C154':'#aab9de','C155':'#f4f4f4','C157':'#141414','C160':'#69272f','C184':'#f4f4f4','C353':'#8f9479','C371':'#3a5a8e','C372':'#f2f2ec','C380':'#3a5a8e','C381':'#f3f3ee','C382':'#a3a5a2',
'AVC01':'#2b2c2f','AVC02':'#b9bcc0','AVC03':'#69272f','AVC04':'#7290c4','AVC05':'#2b58a6','AVC06':'#8fb3c6','AVC07':'#a1262c','AVC08':'#8b1c1c','AVC09':'#6b1515',
'CP01':'#f2dc90','CP02':'#bad88c','CP03':'#a9dcc2','CP04':'#5ec3b7','MT01':'#e4e4e4','MT02':'#c6c6c6','MT03':'#9f9f9f','MT04':'#777777',
'CMC01':'#8a8559','CMC02':'#a7a274','CMC03':'#3f3d27','CMC04':'#d6c189','CMC05':'#e6d5a6','CMC06':'#8f7b4b'}
ALIAS={'SC01':'C601','SC02':'C602','SC03':'C603','SC04':'C604','SC05':'C605','SC06':'C606','SC17':'C607','SC18':'C608','SC19':'C609'}
def kind(code,name):
    n=name.lower()
    if 'flat base' in n: return 'base'
    if 'clear' in n or code in('C101','C102','MT01','MT02','MT03','MT04'): return 'clear'
    if 'pearl' in n: return 'pearl'
    if 'fluorescent' in n: return 'fluo'
    if any(k in n for k in['silver','gold','copper','metal','chrome','iron','steel','metallic','previous','graphite']) or code in('C57','C28','C61','C104'): return 'metal'
    return 'solid'
def series(code):
    m=re.match(r'[A-Z]+',code).group()
    if m=='C':
        n=int(code[1:])
        if n>=601: return 'Tàu chiến (C601–609)'
        if n>=511: return 'Xe tăng/AFV (C511–530)'
        if n>=301: return 'Máy bay FS/BS (C301–393)'
        if 151<=n<=189: return 'Super/Pearl/Fluo/Clear (C151–189)'
        return 'Mr. Color cơ bản (C1–138)'
    return {'AVC':'40th Anniversary','CP':'Pastel (CS561)','MT':'Gray Tone (CS564)','CMC':'Modulation (CS581/582)','SC':'Set màu tàu (SC)','GX':'GX','CRE':'Revival','SM':'Super Metallic 2','UM':'Ultra Metallic','CV':'Velvet'}[m]
PV={k:'#'+v for k,v in (t.split('=') for t in open('paintvault.txt').read().split())}
out=[]
for line in open('mech9.txt',encoding='utf8'):
    code,en,jp=line.rstrip('\n').split('|')
    src='samec'
    h=A.get(code) or (B.get(code) or {}).get('hex')
    if not A.get(code) and h: src='buzatto'
    if not h and code in ALIAS: h=A.get(ALIAS[code]) or B[ALIAS[code]]['hex']; src='alias'
    if not h: h=EST[code]; src='est'
    out.append({'c':code,'en':en,'jp':'' if jp=='-' else jp,'h':h.lower(),'k':kind(code,en),'s':series(code),'src':src,'f':(B.get(code) or {}).get('finish','')})
codes={o['c'] for o in out}
for line in open('paintvault_new.txt'):
    code,en,k=line.strip().split('|')
    if code in codes: continue
    out.append({'c':code,'en':en,'jp':'','h':PV[code],'k':k,'s':series(code),'src':'pv','f':''})
codes={o['c'] for o in out}
for code,x in B.items():
    if code in codes: continue
    out.append({'c':code,'en':x['name'].title(),'jp':'','h':x['hex'].lower(),'k':kind(code,x['name']),'s':series(code),'src':'buzatto','f':x['finish']})
for o in out:
    pv=PV.get(o['c'])
    if pv and o['src']!='pv':
        if pv.lower()!=o['h'].lower(): o['h2']=o['h']; o['src2']=o['src']
        o['h']=pv; o['src']='pv'
# --- Mr. Hobby Catalogue 2024-2025 (pdfcat.py -> catalogue.json) is now the primary source:
# its printed swatch is the colour a code shows; the earlier value stays as h2 for comparison.
CAT=json.load(open('catalogue.json'))
NAMES={'UM01':'Ultra Silver','UM02':'Ultra Gold','CRE01':'Cranberry Red Pearl','CRE02':'Cerulean Blue','CRE03':'British Green',
 'SM201':'Super Fine Silver 2','SM202':'Super Gold 2','SM203':'Super Iron 2','SM204':'Super Stainless 2','SM205':'Super Titanium 2','SM206':'Super Chrome Silver 2',
 'SM207':'Super Rich Gold','SM208':'Super Duralumin','SM209':'Super Copper','SM210':'Super Pink Gold','SM211':'Super Red Gold','SM212':'Super Matt Aluminum',
 'CV01':'Velvet Red','CV02':'Velvet Blue','CV03':'Velvet Green','CA01':'Gray Tone 1','CA02':'Gray Tone 2','CA03':'Gray Tone 3','CA04':'Gray Tone 4','CA05':'Carbon Gray',
 'CR1':'Cyan (Iro-no-Moto)','CR2':'Magenta (Iro-no-Moto)','CR3':'Yellow (Iro-no-Moto)','HCR1':'Cyan (Iro-no-Moto)','HCR2':'Magenta (Iro-no-Moto)','HCR3':'Yellow (Iro-no-Moto)',
 'HSM01':'Super Fine Silver','HSM02':'Super Fine Gold','GX1':'Cool White','GX2':'Ueno Black','GX3':'Harmann Red','GX4':'Chiara Yellow','GX5':'Susie Blue','GX6':'Morrie Green',
 'GX100':'Super Clear III','GX112':'Super Clear III UV Cut Gloss','GX113':'Super Clear III UV Cut Matt','GX114':'Super Smooth Clear (Matt)',
 'GX121':'GX Clear Rouge','GX122':'GX Clear Peacock Green','GX218':'GX Graphite Black',
 'CL01':'White Peach','CL02':'Cocoa Milk','CL03':'Clear Pale Red','CL04':'Clear Pale Orange','CL05':'Clear Pale Brown','CL06':'Clear White','CL07':'Rosy Peach','CL08':'Nuts White','CL09':'Smooth Pearl Coat',
 'CL101':'Blonde','CL102':'Copper Brown','CL103':'Black Hair','CL104':'Pink Purple','CL105':'Lilac','CL106':'Icy White','CL107':'Flaxen','CL108':'Pale Blue-Green','CL109':'Lime Green','CL110':'Scarlet','CL111':'Azure',
 'LAC101':'Alumite Black','LAC102':'Parker Gun Metallic','LAC103':'Stainless Silver','LAC104':'Blued Gun Metallic','LAC105':'Flat Dark Earth 1','LAC106':'Flat Dark Earth 2',
 'XGC01':'Brunhild White','XGC02':'Hyperion Green','XGC03':'Free Planets Alliance Battleship Green',
 'C38':'Olive Drab (2)','C55':'Khaki','C156':'Super White IV','H51':'Light Gull Gray','H46':'Emerald Green','H94':'Clear Green','H100':'Fluorescent Green','H81':'Khaki',
 'H47':'Red Brown','H48':'Field Gray (2)','H32':'Field Gray (1)','H110':'Semi-gloss Clear'}
SMALL={'Ijn','Ija','Rlm','Fs','Bs','Jmsdf','Jasdf','Idf','Gx'}
def tidy(code,n):
    if code in NAMES: return NAMES[code]
    n=re.sub(r'\s*[A-Z]?・?[A-Z]*・Ⅱ','',n); n=re.sub(r'\bF S','FS',n)
    w=[x.capitalize() if not re.search(r'\d',x) else x for x in n.split()]
    w=[x.upper() if x in SMALL else x for x in w]
    return re.sub(r'/([a-z])',lambda m:'/'+m.group(1).upper(),' '.join(w)).replace(' "4bo"',' "4BO"')
FIN={'G':'Gloss','SG':'Semi-gloss','M':'Flat','M75%':'Flat 75%','F':'Flat','ME':'Metallic','MG':'Metallic','PA':'Pearl'}
def ckind(code,name,fin,isH=False):
    if code[:2] in('SM','UM','CV') or code in('HSM01','HSM02') or (code.startswith('GX2')): return 'metal'
    if re.fullmatch(r'GX1\d\d',code) or code in('GX100','CL03','CL04','CL05','CL06'): return 'clear'
    if fin=='PA' or code=='CRE01': return 'pearl'
    if fin in('ME','MG') or (isH and fin=='M'): return 'metal'
    k=kind(code,name)
    return 'solid' if k=='metal' else k
SER2={'LAC':'Little Armory (LAC)','XGC':'Legend of Galactic Heroes (XGC)','CL':'Lascivus (CL)','CR':'Iro-no-Moto (CR)','CA':'Ash & Machine (CA)'}
byc={o['c']:o for o in out}
for code,x in CAT.items():
    if code.startswith('H'): continue
    fin=re.sub(r'^C\s*','',x['fin']).split()[-1] if x['fin'].strip() else ''
    en=tidy(code,x['name']) if code in NAMES or x['how']=='vec' else (byc.get(code,{}).get('en') or tidy(code,x['name']))
    k=ckind(code,en,fin)
    o=byc.get(code)
    if o:
        if o['h'].lower()!=x['hex']: o['h2']=o['h']; o['src2']=o['src']
        else: o.pop('h2',None); o.pop('src2',None)
        o.update(h=x['hex'],src='cat',en=en,k=k if o['k']!='base' else 'base')
        if fin: o['f']=FIN.get(fin,o['f'])
    else:
        pre=re.match(r'[A-Z]+',code).group()
        o={'c':code,'en':en,'jp':'','h':x['hex'],'k':k,'s':SER2.get(pre) or series(code),'src':'cat','f':FIN.get(fin,'')}
        out.append(o); byc[code]=o
    if x['eq'].get('H'): o['hq']='H'+x['eq']['H']
def ckey(o):
    m=re.match(r'([A-Z]+)(\d+)',o['c']); return (['C','GX','CR','SM','UM','CRE','CV','CA','LAC','XGC','CL'].index(m.group(1)) if m.group(1) in ['C','GX','CR','SM','UM','CRE','CV','CA','LAC','XGC','CL'] else 99, m.group(1), int(m.group(2)))
out.sort(key=ckey)
import collections
print(len(out), collections.Counter(o['src'] for o in out), collections.Counter(o['k'] for o in out))
# Aqueous Hobby Color (H): catalogue swatch + catalogue C equivalent; mech9 table / misturador fill the gaps.
H2C={}
for pair in open('mech9_c_to_h.txt').read().split():
    c,*hs=pair.split(':')
    for h in hs: H2C.setdefault(h,[]).append(c)
HB={x['code']:x for x in json.load(open('davidbuzatto_misturador-tintas.json')) if x['line']=='Aqueous Hobby Color'}
H=[]
for code,x in CAT.items():
    if not code.startswith('H') or code.startswith('HCD'): continue
    fin=x['fin'].replace('H','').strip().split()[-1] if x['fin'].replace('H','').strip() else ''
    en=tidy(code,x['name']); b=HB.get(code)
    eq=['C'+x['eq']['C']] if x['eq'].get('C') else H2C.get(code,[])
    e={'c':code,'en':en,'h':x['hex'],'f':{'G':'Gloss','SG':'Semi-gloss','F':'Flat','M':'Metallic','PA':'Pearl'}.get(fin,(b or {}).get('finish','')),'k':ckind(code,en,fin,True),'src':'cat','eq':eq}
    if b and b['hex'].lower()!=x['hex']: e['h2']=b['hex'].lower(); e['src2']='buzatto'
    H.append(e)
have={e['c'] for e in H}
for code,b in HB.items():
    if code in have: continue
    H.append({'c':code,'en':b['name'].title(),'h':b['hex'].lower(),'f':b['finish'],'k':kind(code,b['name']) if kind(code,b['name'])!='base' else 'base','src':'buzatto','eq':H2C.get(code,[])})
H.sort(key=lambda e:(re.match(r'[A-Z]+',e['c']).group(),int(re.search(r'\d+',e['c']).group())))
print('H',len(H),collections.Counter(e['src'] for e in H),'with eq',sum(1 for x in H if x['eq']))
hdr='// Mr. Color + Aqueous (H) catalog. Hex: Mr. Hobby Catalogue 2024-2025 printed swatches first (src cat); codes not in it: paint-vault.com (pv), samec / misturador-tintas, est = estimated. h2 = the earlier value, for comparison.\n'
body='window.MR_COLORS='+json.dumps(out,ensure_ascii=False,separators=(',',':')).replace('},{','},\n{')+';\n'
body+='window.H_COLORS='+json.dumps(H,ensure_ascii=False,separators=(',',':')).replace('},{','},\n{')+';\n'
open('../data.js','w',encoding='utf8').write(hdr+body+'window.SPEC_T='+json.dumps(np.round(Tm,6).tolist())+';\n')
