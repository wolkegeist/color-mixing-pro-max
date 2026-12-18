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
import collections
print(len(out), collections.Counter(o['src'] for o in out), collections.Counter(o['k'] for o in out))
# Aqueous Hobby Color (H) for Gunpla guides: hex from misturador; C equivalents from mech9 conversion table.
H2C={}
for pair in open('mech9_c_to_h.txt').read().split():
    c,*hs=pair.split(':')
    for h in hs: H2C.setdefault(h,[]).append(c)
HB=json.load(open('davidbuzatto_misturador-tintas.json'))
H=[{'c':x['code'],'en':x['name'].title(),'h':x['hex'].lower(),'f':x['finish'],'eq':H2C.get(x['code'],[])} for x in HB if x['line']=='Aqueous Hobby Color']
print('H',len(H),'with eq',sum(1 for x in H if x['eq']))
hdr='// Mr. Color catalog. Codes/names: mech9.com. Hex: paint-vault.com measured values first (src pv), else community datasets samec / misturador-tintas; h2 = the other source; src est = estimated.\n'
body='window.MR_COLORS='+json.dumps(out,ensure_ascii=False,separators=(',',':')).replace('},{','},\n{')+';\n'
body+='window.H_COLORS='+json.dumps(H,ensure_ascii=False,separators=(',',':')).replace('},{','},\n{')+';\n'
open('../data.js','w',encoding='utf8').write(hdr+body+'window.SPEC_T='+json.dumps(np.round(Tm,6).tolist())+';\n')
