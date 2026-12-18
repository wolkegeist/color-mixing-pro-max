import numpy as np, colour, json, warnings
warnings.filterwarnings('ignore')
wl=np.arange(380,731,10)
cmf=colour.MSDS_CMFS['CIE 1931 2 Degree Standard Observer']
d65=colour.SDS_ILLUMINANTS['D65']
C=np.array([cmf[w] for w in wl]).T  # 3x36
W=np.array([d65[w] for w in wl])
A=C*W; A=A/A[1].sum()
M=np.array([[3.2404542,-1.5371385,-0.4985314],[-0.9692660,1.8760108,0.0415560],[0.0556434,-0.2040259,1.0572252]])
T=M@A
print(T.sum(1), A.sum(1))
json.dump({'T':np.round(T,6).tolist(),'A':np.round(A,6).tolist()},open('T.json','w'))
