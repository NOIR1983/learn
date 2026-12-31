"""动作：只写关键姿势（手脚落点、躯干转角），中间用曲线过渡，再解成骨骼旋转。"""
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline
from scipy.spatial.transform import Rotation as Ro
V=lambda *a:np.array(a,float)
nrm=lambda v:v/max(np.linalg.norm(v),1e-9)
def frame(d,p): d=nrm(d);p=nrm(p-d*(p@d));return np.stack([d,p,np.cross(d,p)],1)
def two(S,T,pole,a,b):
    d=T-S;l=np.linalg.norm(d);u=d/max(l,1e-6);l=np.clip(l,abs(a-b)+.01,(a+b)*.998);x=(a*a-b*b+l*l)/(2*l);h=np.sqrt(max(a*a-x*x,0));p=nrm(pole-u*(pole@u));return S+u*x+p*h,S+u*l
K0=dict(hip=(0,0,0),hipr=(0,0,0),spine=(0,0,0),chest=(0,0,0),neck=(0,0,0),head=(0,0,0),hl=(.34,.92,.1),hr=(-.34,.92,.1),el=(.5,-.1,-1),er=(-.5,-.1,-1),wl=(0,0,1),wr=(0,0,1),fl=(.12,.088,.05),fr=(-.13,.088,-.05),kl=(.25,0,1),kr=(-.25,0,1),tl=(.2,0,1),tr=(-.3,0,1))
def solve(r,k):
    G={};P={};e=lambda n:Ro.from_euler('YXZ',[k[n][1],k[n][0],k[n][2]],degrees=True).as_matrix()
    P['hips']=r['hips']+V(*k['hip']);G['hips']=e('hipr');par='hips'
    for n in('spine','chest','neck','head'): P[n]=P[par]+G[par]@(r[n]-r[par]);G[n]=G[par]@e(n);par=n
    for q,s in(('L','l'),('R','r')):
        S=P['chest']+G['chest']@(r['arm'+q]-r['chest']);d0=r['fore'+q]-r['arm'+q];d1=r['hand'+q]-r['fore'+q];E,T=two(S,V(*k['h'+s]),V(*k['e'+s]),np.linalg.norm(d0),np.linalg.norm(d1))
        p0=V(0,0,-1);po=V(*k['e'+s]);F0=frame(d0,p0);G['arm'+q]=frame(E-S,po)@F0.T;G['fore'+q]=frame(T-E,po)@F0.T
        w=V(*k['w'+s]);G['hand'+q]=frame(w,T-E)@frame(V(0,0,1),d1).T
        S=P['hips']+G['hips']@(r['leg'+q]-r['hips']);d0=r['shin'+q]-r['leg'+q];d1=r['foot'+q]-r['shin'+q];E,T=two(S,V(*k['f'+s]),V(*k['k'+s]),np.linalg.norm(d0),np.linalg.norm(d1));po=V(*k['k'+s])
        G['leg'+q]=frame(E-S,po)@frame(d0,V(0,0,1)).T;G['shin'+q]=frame(T-E,po)@frame(d1,V(0,0,1)).T;t=V(*k['t'+s]);G['foot'+q]=frame(t,V(0,1,0) if abs(nrm(t)[1])<.9 else V(0,0,-1))@frame(V(0,0,1),V(0,1,0)).T
    return P['hips'],G
def clip(r,keys,loop=False,fps=30):
    """keys: [(秒, 姿势), ...]"""
    T=np.array([k[0] for k in keys]);A={n:np.array([{**K0,**k[1]}[n] for k in keys],float) for n in K0};t=np.linspace(0,T[-1],int(T[-1]*fps)+1)
    f={n:(CubicSpline(T,a,bc_type='periodic') if loop else PchipInterpolator(T,a)) for n,a in A.items()};R={};H=[]
    for x in t:
        h,G=solve(r,{n:g(x) for n,g in f.items()});H.append(h)
        for n,g in G.items(): q=G[r.n[r.par[r.i(n)]]] if n!='hips' else np.eye(3);R.setdefault(n,[]).append(Ro.from_matrix(q.T@g).as_quat())
    for n,q in R.items():
        q=np.array(q)
        for i in range(1,len(q)):
            if q[i]@q[i-1]<0:q[i]*=-1
        R[n]=q
    return t,R,np.array(H)
