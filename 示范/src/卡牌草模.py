"""24 张基础卡的动作草模：借主将身体换装摆姿势，再加兽、鸟、龙、巨像。输出 GLB 到指定目录，由 出图.js 打光成图。"""
import sys,pathlib,json,numpy as np
import 人物 as R, 动漫
from 雕像 import *
from 动作 import clip
from 人物 import X,cr,strand,band,blade
rng=np.random.default_rng(3)
one=lambda m,b,n:m.one(b,n)
def mirror(p): p=np.array(p,float);p[...,0]*=-1;return p
# ---------- 换装 ----------
def hood(m,col,low=1.44):
    F=Field().add('head',ell((0,1.715,-.03),(.112,.125,.128)));F.add('neck',cone((0,1.62,-.045),(0,1.50,-.03),.10,.125),.06);F.add('head',cone((0,1.79,-.09),(0,1.76,-.19),.05,.012),.05)
    F.add('head',ell((0,1.675,.100),(.066,.098,.105)),.02,True);F.add('head',ell((0,1.69,.0),(.092,.10,.10)),.01,True);F.post=lambda p:-.004*np.sin(p[:,1]*60+p[:,2]*40+np.sin(p[:,0]*30)*2);m.field('cloth',F,(-.18,1.36,-.26),(.18,1.88,.16),.007,col,9000)
    M=Field().add('head',ell((0,1.632,.030),(.070,.052,.083)));M.post=lambda p:-.002*np.sin(p[:,1]*130+p[:,0]*40);m.field('cloth',M,(-.1,1.56,-.08),(.1,1.70,.14),.0055,tuple(np.array(col)*.6),3000)
def helm(m,plume=None,furnace=False):
    F=Field().add('head',ell((0,1.705,-.005),(.112,.135,.128)));F.add('neck',cone((0,1.60,0),(0,1.53,0),.098,.115),.03)
    if not furnace:F.add('head',cone((0,1.80,.085),(0,1.62,.135),.012,.030),.04)
    F.add('head',cone((-.07,1.705,.125),(.07,1.705,.125),.011 if not furnace else .030,.011 if not furnace else .030),.006,True)
    if furnace:F.add('head',cone((0,1.80,0),(0,1.86,0),.045,.040),.02)
    m.field('metal',F,(-.16,1.46,-.18),(.16,1.92,.2),.006,(.16,.15,.15) if not furnace else (.30,.19,.09),9000)
    m.box('glow',(0,1.705,.098 if not furnace else .088),(.062,.010 if not furnace else .026,.012),'head',(1,.10,.03) if not furnace else (1,.42,.08))
    if furnace:
        for x in(-.045,0,.045):m.tube('metal',[(x,1.672,.122),(x,1.74,.122)],.005,one(m,'head',2),(.2,.13,.06))
        for s in(1,-1):m.tube('leather',cr([(s*.10,1.60,.06),(s*.19,1.54,.08),(s*.20,1.42,.06),(s*.12,1.36,.10)],18),.021+.003*(np.arange(18)%2),one(m,'chest',18),(.03,.018,.012))
    if plume:
        for i in range(70):t=rng.random();strand(m,V(0,1.82-.03*t,.03-.12*t),[V(rng.uniform(-.02,.02),1.90,-.03-.12*t),V(rng.uniform(-.05,.05),1.84-.05*t,-.20-.10*t),V(rng.uniform(-.07,.07),1.62-.12*t,-.30-.06*rng.random())],.014,[(m.r.i('head'),0)],plume,n=12)
def crown(m):
    for i in range(13):a=-1.9+3.8*i/12;h=.10*(1-.45*abs(a)/1.9)+.03*(i%2);p=V(np.sin(a)*.094,1.765,np.cos(a)*.108-.016);m.tube('metal',[p,p+V(np.sin(a)*.02,h*.5,np.cos(a)*.012),p+V(np.sin(a)*.035,h,np.cos(a)*.02)],[.010,.008,.0006],one(m,'head',3),(.45,.62,.75),sides=4)
def grip(m,q='R'):
    w=m.r['hand'+q];d=nrm(w-m.r['fore'+q]);return w+d*.082*(1 if m.fem else 1.2)
def arm(m,k):
    c=grip(m);iron=(.14,.13,.13);gold=(.5,.32,.11);wood=(.05,.022,.010)
    if k=='dagger':
        for q in'RL':blade(m,'hand'+q,grip(m,q),.045,.34,.017,.004,(.6,.62,.66),gold,.10)
    if k=='gun':
        o=lambda n:one(m,'handR',n);m.tube('leather',cr([c+V(0,-.02,-.36),c+V(0,-.005,-.18),c+V(0,.012,-.02),c+V(0,.03,.30)],16),np.interp(np.arange(16),[0,4,8,15],[.040,.026,.022,.018]),o(16),wood,1.3,(1,0,0));m.tube('metal',[c+V(0,.045,-.03),c+V(0,.05,.92)],.012,o(2),iron);m.tube('metal',[c+V(0,.05,.90),c+V(0,.05,.95)],[.016,.018],o(2),gold);m.box('metal',c+V(.014,.045,.0),(.010,.020,.045),'handR',gold)
    if k in('bow','harp'):
        c=grip(m,'L');t=np.linspace(-1,1,40);z=lambda t:.10-.30*t**2+.10*np.abs(t)**5;p=np.stack([0*t+c[0],0*t+c[1],0*t+c[2]],1);ax=V(0,0,1);d=nrm(m.r['handL']-m.r['foreL']);p=c+ax*(t*.62)[:,None]+d*z(t)[:,None]
        m.tube('leather' if k=='bow' else 'metal',p,.017*(1-.6*np.abs(t)),one(m,'handL',40),wood if k=='bow' else gold,.6,d)
        if k=='bow':
            n=c-d*.52;m.tube('glow',[p[0],n,p[-1]],.0016,one(m,'handL',3),(.6,.7,.7),sides=4);m.tube('metal',[n,c+d*.16],.0035,one(m,'handL',2),iron);m.tube('metal',[c+d*.14,c+d*.21],[.012,.001],one(m,'handL',2),(.6,.62,.66))
        else:
            for i in range(9):u=.42-.10*i;m.tube('glow',[c+ax*u*.9+d*(.02-.1),c+ax*u+d*z(u)],.0014,one(m,'handL',2),(.55,.7,1),sides=4)
    if k=='lantern':
        c=grip(m);L=c+V(0,-.0,-.17);o=lambda n:one(m,'handR',n);m.tube('metal',cr([c+V(0,0,.0),c+V(0,.0,-.06)],6),.004,o(6),gold)
        for z,rad in((.09,.02),(.065,.058),(-.075,.062)):t=np.linspace(0,2*X,24);m.tube('metal',np.stack([L[0]+np.cos(t)*rad,L[1]+np.sin(t)*rad,L[2]+z+0*t],1),.007,o(24),gold)
        for i in range(5):a=i*X*.4;m.tube('metal',[L+V(np.cos(a)*.058,np.sin(a)*.058,.065),L+V(np.cos(a)*.062,np.sin(a)*.062,-.075)],.0045,o(2),gold)
        m.box('glow',L,(.034,.034,.055),'handR',(1,.62,.22),bev=.9)
    if k=='sword':blade(m,'handR',c,.075,1.0,.030,.007,(.55,.57,.62),gold,.18);m.box('metal',c+V(0,0,.07),(.012,.095,.012),'handR',gold)
    if k=='staff':m.tube('metal',cr([c+V(0,0,-.55),c,c+V(0,0,.75)],14),.010,one(m,'handR',14),gold)
# ---------- 非人 ----------
def bare(): r=Rig(.17,1);m=Model(r);m.fem=True;return m
def fly(m,col,wing,body,gold=False,tail=.45,spread=.55):
    """鸟：wing 给翅膀骨架三点(右翼)，羽毛一层层铺"""
    F=Field();F.add('hips',ell((0,1.0,0),(.12,.125,.24)));F.add('hips',cone((0,1.03,.18),(0,1.10,.32),.085,.062),.06);F.add('hips',ell((0,1.125,.36),(.058,.058,.078)),.03);F.add('hips',ell((0,1.0,-.24),(.07,.05,.12)),.05)
    m.field('fur',F,(-.2,.8,-.45),(.2,1.3,.5),.008,body,5000)
    m.tube('metal',cr([(0,1.14,.41),(0,1.135,.465),(0,1.095,.490),(0,1.065,.480)],10),np.linspace(.026,.002,10),one(m,'hips',10),(.10,.08,.05) if not gold else (.45,.28,.06),1.2,(0,0,1))
    for s in(1,-1):m.box('glow',(s*.047,1.145,.395),(.009,.009,.009),'hips',(1,.5,.08),bev=.95);m.tube('fur',cr([(s*.02,1.175,.42),(s*.050,1.168,.385),(s*.055,1.155,.33)],7),.010,one(m,'hips',7),tuple(np.array(body)*.5),.6,(0,1,0))
    o=[(m.r.i('hips'),0)]
    for i in range(420):
        a=rng.uniform(0,2*X);z=rng.uniform(-.2,.40);p=F.snap(np.array([[np.sin(a)*.16,1.03+np.cos(a)*.16+.25*max(z-.1,0),z]]))[0];n=F.grad(p[None])[0];strand(m,p,[p+n*.012+V(0,0,-.03),p+n*.008+V(0,-.004,-.085)],.017,o,body,'fur',.2,4,6,(0,0,0),.05,n)
    for s in(1,-1):
        W=[V(s*.08,1.05,.12)]+[V(s*q[0],q[1],q[2]) for q in wing];L=cr(W,30);m.tube('fur',L,np.linspace(.055,.018,30),one(m,'hips',30),body,.7,(0,1,0))
        tipd=nrm(L[-1]-L[-5]);back=V(s*.05,-.12,-1)
        for row,(ln,wd,n0,off) in enumerate(((.62,.040,26,0),(.36,.034,30,.012),(.20,.028,34,.022))):
            for i in range(n0):
                u=i/(n0-1);p=L[int(u*29)];d=nrm(back*(1-u**2.2)+tipd*u**2.2*1.35);l=ln*(.62+.5*np.sin(min(u*1.25,1)*X*.62));q=p+V(0,off,0);up=nrm(np.cross(d,np.cross(V(0,1,0) if abs(d[1])<.8 else V(0,0,1),d)))
                k=.55+.45*((i%2)*.5+.5);strand(m,q,[q+d*l*.5+up*.02,q+d*l+V(0,-.03,0)],wd*(1.15 if u>.8 else 1),o,tuple(np.array(wing_c(col,row))*k),'fur',.10,4,9,(0,0,0),.10,up)
    for i in range(11):
        u=(i-5)/5;d=nrm(V(u*spread,-.05,-1));q=V(u*.03,1.0,-.28);strand(m,q,[q+d*tail*.5,q+d*tail*(1.05-.15*abs(u))+V(0,-.03,0)],.034,o,col,'fur',.10,4,9,(0,0,0),.12,V(0,1,0))
    for s in(1,-1):
        A=V(s*.055,.93,.02);B=A+V(s*.02,-.10,.06);m.tube('fur',[A,B],[.045,.022],one(m,'hips',2),body);C=B+V(0,-.09,.05);m.tube('metal',[B,C],.012,one(m,'hips',2),(.25,.16,.04))
        for a in(-.6,0,.6,3.14):e=C+V(np.sin(a)*.05,-.01,np.cos(a)*.055);m.tube('metal',cr([C,e,e+V(0,-.04,.0)],7),np.linspace(.010,.001,7),one(m,'hips',7),(.12,.09,.06))
wing_c=lambda c,r:np.array(c)*(.7,1,1.3)[r]
def wolf(m,col,J,fox=False,L=.085):
    """J: 关节点。头朝 +z"""
    F=Field();a=lambda *x,**k:F.add('hips',*x,**k);k=.82 if fox else 1
    a(cone(J['hip'],J['chest'],.125*k,.165*k,(.85,1,1)));a(cone(J['chest'],J['neck'],.150*k,.105*k,(.9,1,1)),.06);H=V(*J['head']);f=nrm(V(*J['nose'])-H);up=nrm(V(0,1,0)-f*f[1]);sd=np.cross(up,f)
    a(cone(J['neck'],H,.105*k,.085*k),.06);a(ell(H,(.082*k,.080*k,.090*k)),.04);a(cone(H+f*.05-up*.005,V(*J['nose']),.052*k,.026*k),.03)
    jaw=J.get('jaw');a(cone(H+f*.03-up*.045,(V(*jaw) if jaw else V(*J['nose'])-up*.035-f*.02),.034*k,.017*k),.012)
    for s in(1,-1):a(ell(H+f*.055+sd*s*.040*k+up*.030,(.013,.010,.013)),.008,True)
    for n in('fl','fr','bl','br'):
        P=[V(*p) for p in J[n]];w=(.062,.040,.028,.030) if n[0]=='f' else(.090,.050,.030,.032)
        for p,q,x,y in zip(P,P[1:],w,w[1:]):a(cone(p,q,x*k,y*k),.03)
        e=P[-1];a(ell(e+V(0,.012,.035),(.040*k,.026,.058*k)),.02)
    lo=np.min([V(*p) for v in J.values() for p in (v if isinstance(v,list) else [v])],0)-.16;hi=np.max([V(*p) for v in J.values() for p in (v if isinstance(v,list) else [v])],0)+.16
    m.field('fur',F,lo,hi,.0105,tuple(np.array(col)*.7),14000);o=[(m.r.i('hips'),0)]
    for s in(1,-1):
        e=H+sd*s*.050*k+up*.060*k-f*.02;h=.17 if fox else .115;m.tube('fur',cr([e,e+up*h*.5+sd*s*.012,e+up*h+sd*s*.02-f*.015],8),np.linspace(.044*k,.002,8),one(m,'hips',8),col,.75,f)
        q=H+f*.066+sd*s*.043*k+up*.031;m.box('glow',q-f*.003,(.0095,.0065,.0095),'hips',m.eye,bev=.95)
    N=V(*J['nose']);m.box('leather',N+f*.022,(.017,.013,.013),'hips',(.01,.01,.01),bev=.9)
    if jaw:
        for s in(1,-1):
            for t,l in((.92,.045),(.75,.022),(.62,.022),(.5,.022)):p=H+(N-H)*t+sd*s*.018-up*.012;m.tube('metal',[p,p-up*l],[.006,.0008],one(m,'hips',2),(.7,.66,.56));p=H-up*.045+(V(*jaw)-H+up*.045)*t+sd*s*.013;m.tube('metal',[p,p+up*l*.8],[.005,.0008],one(m,'hips',2),(.7,.66,.56))
    B=nrm(V(*J['chest'])-V(*J['hip']));cand=rng.uniform(lo,hi,(26000,3));d=F.d(cand);cand=cand[np.abs(d)<.06][:3600];P=F.snap(cand);n=F.grad(P)
    for p,q in zip(P,n):
        t=np.clip((p-V(*J['hip']))@B,0,1);far=np.linalg.norm(p-H);low=min([np.linalg.norm(p-V(*J[x][-1])) for x in('fl','fr','bl','br')]);l=L*(1.0+.9*np.exp(-(np.linalg.norm(p-V(*J['neck']))/.22)**2))*(.12 if far<.17 else 1)*(.35 if low<.32 else 1)*rng.uniform(.7,1.25);fl=nrm(-B*.9+V(0,-.45,0)) if far>.13 else -f
        strand(m,p-q*.006,[p+q*l*.16+fl*l*.5,p+q*l*.12+fl*l],.0135*(.5 if far<.13 else 1),o,col,'fur',.30,4,5,(0,0,0),.03,q)
    T=cr(J['tail'],26);
    for i in range(520 if fox else 340):
        u=rng.random();j=int(u*25);p=T[j];tn=nrm(T[min(j+1,25)]-T[max(j-1,0)]);a0=rng.uniform(0,2*X);s1=nrm(np.cross(tn,V(.3,.9,.1)));s2=np.cross(tn,s1);n=np.cos(a0)*s1+np.sin(a0)*s2;w=(.085 if fox else .05)*np.sin(X*(u*.85+.12));strand(m,p,[p+n*w+tn*.05,p+n*w*.8+tn*.15],.014,o,np.array(col)*(1.3 if u>.8 and fox else 1),'fur',.4,4,7,(0,0,0),.03,n)
def dragon(m):
    col=(.030,.075,.13);S=cr([(-.10,.12,-.35),(.42,.10,-.25),(.50,.36,.10),(.05,.52,.24),(-.30,.72,-.05),(-.08,1.02,-.22),(.16,1.30,-.02),(.08,1.52,.24)],110);u=np.linspace(0,1,110);rad=.012+.118*np.sin(X*np.clip(u*.94+.02,0,1)**1.35)**.8*(u<.9)+.052*(u>=.9);rad=np.convolve(np.pad(rad,4,'edge'),np.ones(9)/9,'valid')
    T=nrm(np.gradient(S,axis=0));up=nrm(np.cross(np.cross(T,V(0,1,.2)),T));m.tube('leather',S,rad*(1+.05*(np.arange(110)%2)),one(m,'hips',110),col,1.1,up,16,.6+.4*(np.arange(110)%2))
    for i in range(6,104,3):p=S[i]+up[i]*rad[i]*.9;h=.045+.05*np.sin(X*u[i]);m.tube('metal',[p,p+up[i]*h*.6-T[i]*h*.35,p+up[i]*h-T[i]*h*.9],[.016,.010,.0008],one(m,'hips',3),(.10,.13,.16),.35,np.cross(T[i],up[i]))
    H=S[-1];f=nrm(V(-.25,-.10,1));F=Field();F.add('hips',ell(H,(.070,.066,.095)));F.add('hips',cone(H+f*.05+V(0,.01,0),H+f*.24+V(0,.02,0),.055,.030),.03);F.add('hips',cone(H+f*.02-V(0,.04,0),H+f*.19-V(0,.115,0),.036,.018),.015);sd=nrm(np.cross(V(0,1,0),f))
    for s in(1,-1):F.add('hips',cone(H+f*.09+sd*s*.045+V(0,.055,0),H-f*.05+sd*s*.06+V(0,.075,0),.018,.024),.015);m.box('glow',H+f*.085+sd*s*.054+V(0,.032,0),(.012,.008,.012),'hips',(.4,.95,1),bev=.95);m.tube('metal',cr([H-f*.04+sd*s*.05+V(0,.06,0),H-f*.16+sd*s*.10+V(0,.13,0),H-f*.30+sd*s*.09+V(0,.15,0)],12),np.linspace(.024,.001,12),one(m,'hips',12),(.20,.19,.17))
    m.field('leather',F,H-.32,H+.36,.007,col,7000)
    for s in(1,-1):
        for t in np.linspace(.35,1,7):p=H+f*.24*t+sd*s*(.030)*1+V(0,-.004,0);m.tube('metal',[p,p-V(0,.030,0)],[.006,.0006],one(m,'hips',2),(.65,.62,.52));p=H+f*.19*t-V(0,.10*t+.02,0)+sd*s*.016;m.tube('metal',[p,p+V(0,.025,0)],[.005,.0006],one(m,'hips',2),(.65,.62,.52))
        A=S[74];K=A+V(s*.30,.42,-.18);tips=[A+V(s*.78,.62,-.12),A+V(s*.82,.22,-.22),A+V(s*.62,-.10,-.26),A+V(s*.30,-.20,-.20)];m.tube('leather',cr([A,A+V(s*.12,.16,-.12),K],12),np.linspace(.040,.020,12),one(m,'hips',12),col);R0=[cr([K,(K+t)/2+V(0,.05,.02),t],16) for t in tips]+[cr([K,(K+A)/2+V(0,-.03,0),A],16)]
        for b in R0[:4]:m.tube('leather',b,np.linspace(.018,.003,16),one(m,'hips',16),col)
        for a,b in zip(R0,R0[1:]):
            v=np.linspace(0,1,12);P=a[:,None]*(1-v[None,:,None])+b[:,None]*v[None,:,None];sag=np.sin(X*v)[None,:,None]*np.linspace(0,1,16)[:,None,None];P=P+(K-P)*sag*.20+V(0,0,-.03)*sag;m.put('cloth',P.reshape(-1,3),np.cross(np.gradient(P,axis=0),np.gradient(P,axis=1)).reshape(-1,3),np.concatenate([np.stack([np.arange(192).reshape(16,12)[:-1,:-1],np.arange(192).reshape(16,12)[1:,:-1],np.arange(192).reshape(16,12)[:-1,1:]],-1).reshape(-1,3),np.stack([np.arange(192).reshape(16,12)[:-1,1:],np.arange(192).reshape(16,12)[1:,:-1],np.arange(192).reshape(16,12)[1:,1:]],-1).reshape(-1,3)]),one(m,'hips',192),(.040,.06,.12))
def golem(m,ice):
    from scipy.spatial.transform import Rotation as Ro
    g=np.random.default_rng(5);c=(.17,.115,.075) if not ice else (.045,.15,.24);mat='metal' if not ice else 'eye'
    def b(p,h,rot=(0,0,0),k=1):m.box(mat,p,h,'hips',tuple(np.array(c)*k*g.uniform(.6,1.15)),Ro.from_euler('xyz',rot,degrees=True).as_matrix(),.09 if ice else .12)
    P=dict(ch=[(0,1.25,0),(.40,.25,.25)],ab=[(0,.93,-.02),(.24,.15,.18)],pl=[(0,.76,0),(.27,.10,.19)],hd=[(0,1.53,.16),(.12,.10,.12)])
    for k,(p,h) in P.items():b(p,h,(6 if k=='ch' else 0,0,0),1)
    sR,sL=(V(-.52,1.36,.02),V(.52,1.36,.02));fistR,fistL=(V(-.40,1.15,.95),V(.74,.62,-.10)) if not ice else (V(-.62,.60,.45),V(.66,.72,.42))
    for S0,E,Fi in((sR,(sR+fistR)/2+V(-.16,-.08,0),fistR),(sL,(sL+fistL)/2+V(.10,.02,-.10),fistL)):
        b(S0,(.19,.17,.19),(0,0,8*np.sign(S0[0])))
        for A,B,w in((S0,E,.105),(E,Fi,.135)):
            d=nrm(B-A);R3=Ro.align_vectors([d],[[0,1,0]])[0].as_matrix();m.box(mat,(A+B)/2,(w,np.linalg.norm(B-A)*.44,w),'hips',tuple(np.array(c)*g.uniform(.6,1)),R3,.16)
        b(Fi,(.155,.135,.155),(5,8,0))
        for i in range(4):b(Fi+V(-.11+.073*i,-.02,.15),(.032,.10,.05),(0,0,0),.8)
    for s in(1,-1):
        b((s*.20,.50,.06 if s>0 else -.06),(.13,.22,.14));b((s*.23,.17,.10 if s>0 else -.12),(.16,.17,.18));b((s*.23,.03,.18 if s>0 else -.04),(.18,.045,.24))
    for i in range(46):
        a=g.uniform(-1.5,1.5);y=g.uniform(1.03,1.47);b((np.sin(a)*.40,y,np.cos(a)*.27),(g.uniform(.03,.10),g.uniform(.02,.08),.035),(0,np.degrees(a)*.3,g.uniform(-9,9)),.8)
    if ice:
        for i in range(60):a=g.uniform(0,2*X);p=V(np.sin(a)*.42,g.uniform(1.1,1.5),np.cos(a)*.24);d=nrm(p*[1,0,1]+V(0,g.uniform(.2,1)*.5,0));m.tube(mat,[p,p+d*g.uniform(.1,.3)],[g.uniform(.03,.06),.002],one(m,'hips',2),tuple(np.array(c)*g.uniform(.7,1.4)),sides=5)
        for s in(1,-1):m.box('glow',(s*.05,1.55,.275),(.026,.010,.02),'hips',(.4,1,.95))
    else:
        m.box('glow',(0,1.54,.275),(.055,.022,.02),'hips',(1,.45,.08));m.box('glow',(0,1.25,.255),(.075,.075,.02),'hips',(1,.36,.05),bev=.9)
        for s in(1,-1):
            for k in range(2):x=s*(.16+.14*k);m.tube('metal',[(x,1.42,-.20),(x,1.78-.06*k,-.24),(x,1.82-.06*k,-.24)],[.052,.052,.062],one(m,'hips',3),(.09,.07,.06),sides=16)
        for i in range(60):s=1 if i%2 else -1;m.box('metal',(s*g.uniform(.05,.38),g.uniform(1.05,1.45),.262),(.010,.010,.010),'hips',(.25,.18,.10),bev=.9)
def eye(m):
    t,p=np.meshgrid(np.linspace(0,X,40),np.linspace(0,2*X,60),indexing='ij');n=np.stack([np.sin(t)*np.cos(p),np.sin(t)*np.sin(p),np.cos(t)],-1);O=V(0,1.1,0);slit=np.abs(n[...,0])/np.maximum(.30-.55*n[...,1]**2,.001);ir=(t<.75)[...,None];ray=(.5+.5*np.sin(p*23+np.sin(p*7)*2))[...,None];col=np.where(ir,np.array([.62,.030,.015])*(.35+.65*ray),np.array([.05,.012,.014]));col=np.where(((slit<.32)&(t<.7))[...,None],[.002,.001,.002],col)
    i=np.arange(t.size).reshape(t.shape);q=np.stack([i[:-1,:-1],i[1:,:-1],i[:-1,1:],i[1:,1:]],-1).reshape(-1,4);m.put('eye',(O+n*.30).reshape(-1,3),n.reshape(-1,3),np.concatenate([q[:,[0,1,2]],q[:,[1,3,2]]]),one(m,'hips',t.size),col.reshape(-1,3))
    for s in(1,-1):
        U,T=np.meshgrid(np.linspace(0,1,14),np.linspace(0,X,50),indexing='ij');an=.52*np.sin(T)*1.0;r0=.318+.03*U;y=s*(np.sin(T)*.155+U*.20);x=-np.cos(T)*(.305-.05*U);z=np.sqrt(np.maximum(r0**2-np.minimum(x**2+y**2,r0**2*.985),0));P=O+np.stack([x,y,z],-1);w=(np.full(P.shape[:2]+(1,),m.r.i('hips')),np.ones(P.shape[:2]+(1,)));m.grid('leather',P,w,(.035,.022,.028));m.tube('metal',P[0],.011,(w[0][0],w[1][0]),(.42,.27,.10))
    a=np.linspace(0,2*X,90);
    for r0,w,tl in((.43,.016,.35),(.54,.008,-.5)):P=O+np.stack([np.cos(a)*r0,np.sin(a)*r0*np.cos(tl),np.sin(a)*r0*np.sin(tl)],-1);m.tube('metal',P,w,one(m,'hips',90),(.38,.25,.10),.6,P-O)
    for k in range(20):
        b=k*X/10+.1;d=V(np.cos(b),np.sin(b),-.25);L=.62 if k%5==0 else .30+.10*(k%2);m.tube('metal',cr([O+d*.33,O+d*(.33+L*.5)+V(0,0,-.05),O+d*(.33+L)+V(0,0,-.16)],10),np.linspace(.038,.001,10),one(m,'hips',10),(.055,.045,.06),.45,(0,0,1))
# ---------- 二十四张 ----------
def P(**k):return k
STAND=dict(fl=(.14,.088,.12),fr=(-.14,.088,-.08))
def human(who,pose,weapon='-',tint={},drop=(),hat=None,grp=False,extra=None,ink=None,inkpose=None):
    def f():
        tn=tint if not Model.TOON else {k:tuple(np.array(v)/max(v)) for k,v in tint.items() if k!='skin'}
        if Model.TOON and ink:tn=ink
        R.OPT.clear();R.OPT.update(weapon=weapon,grip=grp);Model.TINT=tn;Model.DROP=drop
        if weapon is None:R.OPT.pop('weapon')
        m,_=(动漫.build({'剑姬':'动漫赤羽','术师':'动漫星轨','白狮':'动漫白狮'}[who]) if Model.TOON else R.build(who));Model.DROP=();Model.TINT={};m.drop=();m.tint={}
        if weapon and weapon!='-':arm(m,weapon)
        if hat:hat(m)
        if extra:extra(m)
        return m,inkpose if Model.TOON and inkpose else pose
    return f
def static(fn,*a,**k):
    def f():Model.DROP=();Model.TINT={};m=bare();m.eye=k.get('eye',(1,.6,.1));fn(m,*a,**{x:y for x,y in k.items() if x!='eye'});return m,{}
    return f
def throne(m):
    c=(.10,.14,.17)
    m.box('eye',(0,.52,-.10),(.30,.05,.24),'root',c);m.box('eye',(0,.26,-.10),(.27,.24,.21),'root',c)
    for s in(1,-1):m.box('eye',(s*.30,.72,-.06),(.045,.03,.24),'root',c);m.box('eye',(s*.30,.60,.12),(.035,.12,.035),'root',c)
    for i in range(11):x=-.36+.072*i;h=.62+.42*(1-abs(x)/.36)+.14*(i%2);m.tube('eye',[(x,.40,-.36),(x*1.05,.5+h*.6,-.38),(x*1.18,.55+h,-.42)],[.052,.046,.002],one(m,'root',3),(.16,.24,.30),sides=5)
W4=dict(hip=(0,.72,-.42),chest=(0,.80,.18),neck=(0,.95,.40),head=(0,1.06,.58),nose=(0,1.02,.80),fl=[(.09,.70,.22),(.10,.40,.26),(.10,.16,.24),(.10,.03,.28)],fr=[(-.09,.70,.22),(-.10,.42,.32),(-.10,.18,.34),(-.10,.03,.42)],bl=[(.09,.66,-.42),(.11,.42,-.34),(.11,.24,-.52),(.11,.03,-.46)],br=[(-.09,.66,-.42),(-.11,.42,-.30),(-.11,.22,-.44),(-.11,.03,-.36)],tail=[(0,.74,-.52),(0,.66,-.72),(0,.50,-.86),(0,.44,-1.0)])
POUNCE=dict(hip=(0,.72,-.45),chest=(0,1.05,.10),neck=(0,1.24,.30),head=(0,1.30,.50),nose=(0,1.30,.74),jaw=(0,1.12,.64),fl=[(.11,.96,.14),(.17,.86,.42),(.18,.98,.62),(.17,.98,.74)],fr=[(-.11,.96,.14),(-.20,.74,.34),(-.21,.72,.58),(-.20,.68,.70)],bl=[(.09,.66,-.45),(.13,.42,-.30),(.13,.24,-.56),(.13,.05,-.62)],br=[(-.09,.66,-.45),(-.13,.46,-.52),(-.13,.24,-.78),(-.13,.08,-.92)],tail=[(0,.76,-.55),(0,.92,-.76),(0,1.0,-.98),(0,.94,-1.18)])
SIT=dict(hip=(0,.30,-.28),chest=(0,.72,.06),neck=(.0,.95,.10),head=(.02,1.10,.13),nose=(.20,1.06,.24),fl=[(.07,.62,.10),(.075,.34,.15),(.07,.15,.15),(.07,.03,.19)],fr=[(-.07,.62,.10),(-.075,.34,.13),(-.07,.15,.13),(-.07,.03,.17)],bl=[(.09,.28,-.24),(.15,.24,.00),(.14,.08,-.14),(.14,.03,.02)],br=[(-.09,.28,-.24),(-.15,.24,.00),(-.14,.08,-.14),(-.14,.03,.02)],tail=[(0,.16,-.36),(-.30,.14,-.44),(-.52,.42,-.34),(-.50,.86,-.24),(-.36,1.12,-.22)])
RUN=P(hip=(0,-.20,0),hipr=(34,0,0),spine=(12,0,0),chest=(8,-16,0),head=(-44,8,0),hr=(-.42,.72,.50),wr=(-.3,.2,1),er=(-1,0,-.3),hl=(.42,.95,-.40),wl=(.4,-.5,-.6),el=(1,.4,-.6),fl=(.10,.16,.62),tl=(0,.3,1),fr=(-.12,.42,-.72),tr=(0,-1,.25),kl=(.1,.3,1),kr=(-.1,-.4,1))
KNEEL=P(hip=(0,-.44,-.04),hipr=(8,-18,0),spine=(6,0,0),chest=(8,-14,0),head=(4,26,-8),hr=(-.10,1.00,.18),wr=(.02,.05,1),er=(-1,-.3,-.2),hl=(.06,1.04,.52),el=(.6,-1,0),wl=(0,.3,1),fl=(.14,.088,.38),fr=(-.16,.10,-.42),tr=(0,-1,.35),kl=(.15,.6,1),kr=(-.2,-.5,.6))
DROP_=P(hip=(0,.25,0),hipr=(20,0,0),spine=(-10,0,0),chest=(-14,0,0),head=(-6,0,0),hl=(.62,1.86,-.05),hr=(-.62,1.80,.05),el=(1,.2,-.6),er=(-1,.2,-.6),wl=(0,1,0),wr=(0,1,0),fl=(.12,.62,-.62),fr=(-.16,.95,.10),tl=(0,-1,-.4),tr=(0,-1,.3),kl=(0,-.2,1),kr=(-.2,.5,1))
LEAP=P(hip=(0,.16,0),hipr=(16,10,0),spine=(4,0,0),chest=(4,-14,0),head=(-14,10,0),hl=(.55,1.72,.28),hr=(-.50,1.30,-.42),el=(1,.2,-.4),er=(-1,.4,-.4),wl=(0,1,.2),fl=(.12,.86,.46),tl=(0,-.7,1),fr=(-.12,.46,-.60),tr=(0,-1,-.1),kl=(.1,1,1),kr=(-.1,-.3,1))
WALK=P(hip=(0,-.03,0),chest=(-3,8,0),head=(0,-6,0),hr=(-.30,1.46,.42),wr=(.0,1,.0),er=(-1,-.6,0),hl=(.26,.94,-.08),el=(1,0,-1),wl=(0,-.1,1),fl=(.07,.088,.34),fr=(-.08,.12,-.34),tr=(0,-.7,1))
BACK=P(hipr=(0,0,0),chest=(-4,16,0),neck=(0,22,0),head=(-2,46,4),hl=(.38,.92,.10),hr=(-.46,1.12,.20),er=(-1,0,-.6),wr=(-.3,-1,.3),wl=(0,-.5,1),el=(1,0,-1),**STAND)
CROUCH=P(hip=(0,-.50,-.08),hipr=(38,0,0),spine=(14,0,0),chest=(12,14,0),neck=(-14,0,0),head=(-34,0,0),hr=(-.34,.58,.50),wr=(.8,.1,.6),er=(-1,.2,-.4),hl=(.40,.70,.10),wl=(-.5,-.2,1),el=(1,.5,-.8),fl=(.26,.088,.24),fr=(-.24,.10,-.38),tr=(-.2,-.5,1),kl=(.6,.4,1),kr=(-.7,.1,1))
SEAT=P(hip=(0,-.36,-.10),hipr=(-6,0,0),spine=(3,0,5),chest=(4,4,8),head=(2,-8,-14),hr=(-.17,1.12,.22),er=(-1,-.7,.1),wr=(.2,1,.1),hl=(.31,.79,.12),el=(1,-.2,-.8),wl=(0,0,1),fl=(.13,.088,.42),fr=(.02,.22,.52),tr=(.3,-.4,1),kl=(.3,.3,1),kr=(-.2,.6,1))
DRAW=P(hip=(0,-.10,0),hipr=(0,-62,0),spine=(0,-6,0),chest=(0,-12,0),head=(0,74,0),hl=(.60,1.46,.30),wl=(.1,1,.05),el=(.2,-1,0),hr=(-.02,1.52,.03),er=(-1,.1,-.5),wr=(0,1,0),fl=(.36,.088,.16),fr=(-.34,.088,-.10),tl=(1,0,.4),kl=(.8,0,.5),kr=(-.6,0,.8))
HANG=P(hip=(0,.22,0),spine=(-4,0,4),chest=(6,0,8),head=(22,0,-22),hl=(.52,1.62,.12),wl=(.2,-1,.4),el=(.5,1,-.2),hr=(-.50,1.36,.16),wr=(-.2,-1,.4),er=(-.5,1,-.2),fl=(.10,.36,.02),fr=(-.12,.52,-.20),tl=(0,-1,.35),tr=(0,-1,.2))
GUARD=P(hip=(0,-.16,0),hipr=(0,-24,0),spine=(8,0,0),chest=(8,-6,0),head=(-8,28,0),hr=(-.16,1.18,.42),wr=(.55,.75,.30),er=(-1,-.6,0),hl=(-.02,1.08,.44),wl=(.55,.75,.30),el=(1,-.6,0),fl=(.30,.088,.34),fr=(-.28,.088,-.28),tl=(.4,0,1),tr=(-.9,0,.5),kl=(.4,0,1),kr=(-.6,0,1))
PRESS=P(hip=(0,-.08,.10),hipr=(12,0,0),spine=(10,0,0),chest=(8,18,0),head=(-20,-14,0),hl=(.34,1.30,.62),el=(1,.1,-.2),wl=(0,0,1),hr=(-.52,.98,.02),er=(-1,.2,-.6),wr=(0,-.2,1),fl=(.20,.088,.44),fr=(-.22,.12,-.30),tr=(-.2,-.5,1))
THRUST=P(hip=(.02,-.22,.30),hipr=(14,26,0),spine=(10,14,0),chest=(6,18,0),head=(-16,-38,0),hr=(-.10,1.34,.92),er=(-.7,-.8,-.2),wr=(-.12,.05,1),hl=(.50,1.24,-.34),wl=(.5,.2,-.5),el=(.6,.4,-1),fl=(.18,.088,.58),fr=(-.22,.088,-.40),tr=(-.8,0,.6))
UP=P(hip=(0,.0,.02),spine=(-5,0,0),chest=(-12,0,0),head=(-10,0,0),hl=(.42,1.80,.14),hr=(-.42,1.80,.14),el=(1,-.2,-.4),er=(-1,-.2,-.4),wl=(-1,0,.3),wr=(1,0,.3),**STAND)
PUNCH=P(hip=(.02,-.16,.22),hipr=(10,-34,0),spine=(8,-12,0),chest=(6,-16,0),head=(-10,46,0),hl=(.12,1.34,.92),el=(1,-.3,-.2),wl=(.3,1,0),hr=(-.42,1.08,-.14),er=(-.8,.2,-1),wr=(-.1,1,.3),fl=(.20,.088,.46),fr=(-.24,.088,-.36),tr=(-.8,0,.6))
PLANT=P(hip=(0,-.022,0),spine=(4,0,0),chest=(4,0,0),neck=(4,0,0),head=(2,0,0),hr=(-.035,1.085,.42),wr=(0,-1,.10),er=(-1,0,-.35),hl=(.035,1.165,.41),wl=(0,-1,.1),el=(1,0,-.35),fl=(.22,.088,.08),fr=(-.22,.088,.0),tl=(.5,0,1),tr=(-.5,0,1))
hd=lambda c:(lambda m:hood(m,c))
# 每张: 造型, (转身, 俯仰, 滚转, 镜头高, 距离, 焦距角, 左右偏), 光色, 主光侧
T_,E_,G_,V_,I_=(0x2fc9b8,0xff6a3c,0xffb050,0x9a6cff,0x9fd8ff)
CARD=[
(human('剑姬',THRUST,None),(.62,0,0,.78,3.1,44,.10),E_),(human('术师',UP,None),(0,0,0,1.0,5.0,25,0),T_),(human('白狮',PLANT,None,inkpose=PUNCH),(-.45,0,0,.80,5.2,24,0),E_),
(static(fly,(.050,.055,.060),[(.42,1.22,-.10),(.70,1.42,-.55)],(.075,.080,.085)),(.55,1.05,.35,.0,4.4,24,0),T_),
(human('剑姬',RUN,'dagger',dict(cloth=(.55,.62,.72),hair=(.5,.5,.55)),hat=hd((.05,.055,.062)),grp=True),(-1.05,0,0,.72,4.7,24,0),T_),
(human('剑姬',KNEEL,'gun',dict(cloth=(1,.62,.16),hair=(1,.35,.14)),grp=True),(-1.15,0,0,.72,4.6,22,-.12),G_),
(static(golem,False),(.42,0,0,.95,4.9,27,0),E_),
(static(fly,(.30,.18,.05),[(.34,1.44,-.02),(.62,1.92,-.18)],(.34,.25,.13),gold=True,tail=.4),(.75,-.55,0,1.22,4.8,27,0),G_),
(static(dragon),(.35,0,0,.88,4.6,25,0),T_),
(human('白狮',PRESS,'-',dict(cloth=(1,.42,.22)),('fur','hair','skin','eye','face'),lambda m:helm(m,furnace=True),ink=dict(cloth=(.80,.42,.26))),(-.30,0,0,.72,3.9,32,0),E_),
(human('术师',DROP_,'-',dict(cloth=(.55,1,.78),hair=(3.5,5.2,4.4),skin=(3.2,2.7,2.4))),(.35,-.45,2.55,0,5.2,25,0),T_),
(human('剑姬',LEAP,'-',dict(cloth=(.95,.42,.20),hair=(1,.62,.22))),(-.85,0,-.22,1.02,5.0,25,0),I_),
(human('术师',WALK,'lantern',dict(cloth=(9,8.6,7.8),hair=(14,10,5),skin=(2.7,1.9,1.5)),grp=True),(.22,0,0,.92,4.9,24,0),G_),
(static(fly,(.42,.035,.012),[(.30,1.62,-.05),(.46,2.18,-.22)],(.50,.06,.02),tail=1.25,spread=.75),(-.55,-1.0,0,1.25,5.6,27,0),E_),
(static(wolf,(.55,.56,.55),SIT,fox=True,eye=(.3,1,.9)),(.62,0,0,.62,4.1,22,.04),T_),
(human('术师',DRAW,'harp',dict(cloth=(.35,.55,1.4),hair=(1,1,1.2)),grp=True),(.35,0,0,.90,4.9,24,0),V_),
(human('术师',HANG,'-',dict(cloth=(5,3.4,1.4),skin=(3.4,3.2,3.0),hair=(9,6,2))),(-.25,0,0,1.10,5.0,25,0),G_),
(human('术师',BACK,'-',dict(cloth=(1.0,.35,1.5),hair=(3.2,.6,3.6),skin=(2.4,1.7,1.5)),ink=dict(cloth=(.72,.42,1),hair=(.72,.55,.92))),(2.75,0,0,.92,4.9,24,0),V_),
(static(golem,True),(-.45,.10,0,.78,4.4,30,0),I_),
(human('剑姬',CROUCH,'dagger',dict(cloth=(.30,.42,.32)),('hair',),hd((.018,.026,.020)),True),(.70,.10,0,.62,4.0,22,.05),E_),
(human('术师',SEAT,'-',dict(cloth=(4,5.6,7),hair=(14,15,16),skin=(2.9,2.4,2.2)),hat=crown,extra=throne),(.42,0,0,.88,4.8,24,0),I_),
(human('白狮',GUARD,'sword',dict(cloth=(1.3,.25,.6)),('fur','hair','skin','eye','face'),lambda m:helm(m,(.13,.010,.05)),ink=dict(cloth=(.42,.055,.13))),(.55,0,0,.92,5.0,25,0),V_),
(static(wolf,(.035,.032,.048),POUNCE,eye=(1,.62,.15)),(.78,0,0,.78,4.6,25,0),V_),
(static(eye),(.22,0,0,1.1,5.2,24,0),E_)]
if __name__=='__main__':
    if len(sys.argv)>3:Model.TOON=True
    out=pathlib.Path(sys.argv[1]);out.mkdir(exist_ok=True)
    for i in map(int,sys.argv[2].split(',')):
        f,cam,li=CARD[i];m,p=f();write(m,dict(idle=clip(m.r,[(0,p),(.5,p),(1,p)])) if p is not None else {},out/f'c{i}.glb');(out/f'c{i}.json').write_text(json.dumps([cam,li]))
