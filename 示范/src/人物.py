"""三位主将的造型和动作。"""
import numpy as np
from 雕像 import *
from 动作 import clip, K0
X=np.pi
OPT={}   # 卡牌草模借用主将身体时的换装开关：weapon 兵器
def cr(P,n=24):
    """过点曲线"""
    from scipy.interpolate import CubicSpline
    P=np.array(P,float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];return CubicSpline(d,P)(np.linspace(0,d[-1],n))
def base(sh,bulk,fem):
    r=Rig(sh,bulk);m=Model(r);m.sh=sh;m.bulk=bulk;m.fem=fem;return r,m
def head(m,skin,lip,brow,iris,age=0,jaw=1.,scar=False,beard=False):
    F=Field();a=lambda *x,**k:F.add('head',*x,**k)
    a(ell((0,1.712,-.012),(.076,.092,.094)));a(ell((0,1.662,.022),(.060*jaw,.070,.066)),.03)
    a(cone((0,1.606,.066),(0,1.612,.060),.017*jaw,.02),.03)                       # 下巴
    for s in(1,-1):
        a(cone((s*.052*jaw,1.640,-.002),(s*.018*jaw,1.605,.058),.014,.015),.03)      # 下颌线
        a(ell((s*.044,1.668,.050),(.021,.014,.020)),.022)                             # 颧骨
        a(cone((s*.012,1.708,.079),(s*.046,1.711,.062),.0095,.008),.014)              # 眉弓
        a(ell((s*.032,1.691,.090),(.020,.0115,.017)),.014,True)                       # 眼窝
        a(ell((s*.031,1.690,.0615),(.0158,.0150,.0158)),.004);a(ell((s*.0315,1.6885,.0800),(.0128,.0048,.0095)),.0025,True)  # 眼皮、眼裂
        a(cone((s*.077,1.675,-.012),(s*.080,1.702,-.018),.007,.011,(.55,1,1)),.008)   # 耳
        a(ell((s*.0098,1.659,.090),(.0066,.0058,.008)),.007)                          # 鼻翼
    a(cone((0,1.703,.080),(0,1.665,.101),.0075,.0088),.012);a(ell((0,1.662,.103),(.0075,.0065,.0075)),.006)
    a(ell((0,1.640,.080),(.021,.013,.012)),.012);a(ell((0,1.6405,.0905),(.017,.0042,.0055)),.004);a(ell((0,1.6325,.0888),(.0145,.0050,.0058)),.004)
    a(cone((-.018,1.6366,.0955),(.018,1.6366,.0955),.0012,.0012),.003,True)
    if age:
        for s in(1,-1): a(cone((s*.021,1.663,.092),(s*.030,1.638,.082),.002,.0025),.007,True);a(cone((s*.012,1.728,.084),(s*.006,1.712,.090),.0016,.0016),.005,True)
        for y in(1.737,1.752): a(cone((-.03,y,.078),(.03,y,.078),.0012,.0012),.006,True)
    F.add('neck',cone((0,1.47,-.018),(0,1.62,-.008),.052*(1 if m.fem else 1.22),.044*(1 if m.fem else 1.22)),.025);F.add('chest',cone((-.06,1.455,-.015),(.06,1.455,-.015),.045,.045),.03)
    def paint(v,n,c):
        x,y,z=np.abs(v[:,0]),v[:,1],v[:,2];g=lambda cx,cy,rx,ry:np.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2)**1.5)
        fr=(z>.05)*1.;mix=lambda c,k,t:c*(1-t[:,None])+np.array(k)*t[:,None]
        c=mix(c,np.array(skin)*[1.02,.72,.66],.35*fr*g(.040,1.662,.02,.014));c=mix(c,np.array(skin)*[.62,.5,.5],.75*fr*g(.031,1.690,.021,.012))
        c=mix(c,lip,.85*fr*(y>1.6275)*g(0,1.6370,.019,.0085));c=mix(c,brow,.92*fr*np.exp(-((y-(1.7105+.05*(x-.012)-1.6*np.maximum(x-.036,0)**1*.35))/.0042)**2)*(x>.009)*(x<.052))
        c=mix(c,[.03,.02,.02],.9*fr*np.exp(-((y-(1.6938-9*(x-.031)**2))/.0021)**2)*(np.abs(x-.031)<.0175))
        if scar:c=mix(c,[.5,.12,.09],.8*fr*np.exp(-((v[:,0]-.030-.25*(y-1.69))/.003)**2)*(np.abs(y-1.69)<.045))
        return c
    m.field('skin',F,(-.115,1.45,-.12),(.115,1.82,.125),.0033,skin,26000,paint=paint)
    for s in(1,-1): # 眼球
        t,p=np.meshgrid(np.linspace(0,X,14),np.linspace(0,2*X,22),indexing='ij');n=np.stack([np.sin(t)*np.cos(p),np.sin(t)*np.sin(p),np.cos(t)],-1);c=V(s*.031,1.6890,.0612);P=c+n*.0138
        col=np.where((t<.46)[...,None],np.array(iris),np.array([.34,.31,.29]));col=np.where((t<.2)[...,None],[.01,.01,.01],col);i=np.arange(t.size).reshape(t.shape);q=np.stack([i[:-1,:-1],i[1:,:-1],i[:-1,1:],i[1:,1:]],-1).reshape(-1,4)
        m.put('eye',P.reshape(-1,3),n.reshape(-1,3),np.concatenate([q[:,[0,1,2]],q[:,[1,3,2]]]),m.one('head',t.size),col.reshape(-1,3))
    return F
def hand(m,q,col,grip=True,mat='leather'):
    r=m.r;w=r['hand'+q];s=1 if q=='L' else -1;d=nrm(w-r['fore'+q]);o=nrm(np.cross(d,V(0,0,1)))*s;o=o if o[0]*s>0 else -o   # o 指向手背外侧
    k=1 if m.fem else 1.2;c=w+d*.082*k;F=Field();b='hand'+q
    F.add(b,cone(w-d*.01,w+d*.03*k,.026*k,.027*k,(1,1,1.1)));f0=lambda z:w+d*.075*k+o*.016*k+V(0,0,z)
    F.add(b,cone(f0(.022*k)-d*.03,f0(-.022*k)-d*.03,.019*k,.019*k),.02);F.add(b,cone(f0(.027*k),f0(-.027*k),.0135*k,.0125*k),.012)
    for i,z in enumerate((.033,.011,-.011,-.032)):
        z*=k;L=(1,1.08,1.02,.84)[i]*k
        if grip: P=[f0(z)]+[c+V(0,0,z)+(np.cos(t)*o+np.sin(t)*d)*.0245*k for t in(.9,2.0,3.2,4.1)]
        else: sp=V(0,0,z*.55);P=[f0(z)]+[f0(z)+(d*x-o*y+sp*x/.08)*L for x,y in((.036,.004),(.062,.014),(.082,.028))]
        for a,e,x in zip(P,P[1:],(0,1,2,3)): F.add(b,cone(a,e,(.0112-.0009*x)*k,(.0105-.0009*x)*k),.005)
    T=[w+d*.03+V(0,0,.026)*k,c+V(0,0,.040)*k-o*.012-d*.02,c+V(0,0,.036)*k-o*.030+d*.012] if grip else [w+d*.025+V(0,0,.026)*k,w+d*.055+V(0,0,.055)*k-o*.012,w+d*.085+V(0,0,.066)*k-o*.022]
    F.add(b,cone(T[0],T[1],.0145*k,.012*k),.012);F.add(b,cone(T[1],T[2],.012*k,.0095*k),.006)
    m.field(mat,F,np.minimum(w,w+d*.2)-.075,np.maximum(w,w+d*.2)+.075,.0035,col,4500);return c,d,o
def suit(m,col,pants,boot,fold=.0035,waist=1.,chestr=1.,puff=0):
    """躯干、手臂、腿、靴。返回布料距离场，后面贴带子用"""
    r=m.r;f=m.fem;b=m.bulk;F=Field()
    F.add('chest',ell((0,1.335,.0),(.152*b*chestr,.150,.105*b*chestr)));F.add('chest',cone((-m.sh*.72,1.435,-.014),(m.sh*.72,1.435,-.014),.062*b,.062*b,(1,.85,.9)),.05)
    if f:
        for s in(1,-1):F.add('chest',ell((s*.062,1.318,.072),(.062,.060,.050)),.05)
    F.add('spine',ell((0,1.14,.004),(.118*b*waist,.15,.088*b*waist)),.05);F.add('hips',ell((0,.985,-.006),(.155*(1.03 if f else .98)*b,.115,.112*b)),.05)
    for q,s in(('L',1),('R',-1)):
        A,E,H=r['arm'+q],r['fore'+q],r['hand'+q];g=1 if f else 1.28;d=nrm(H-A)
        F.add('arm'+q,ell(A+V(s*.004,0,0),(.058*g,.062*g,.058*g)),.045);F.add('arm'+q,cone(A,E,.050*g+puff,.040*g+puff*.5),.03);F.add('fore'+q,cone(E,H-d*.012,.040*g,.031*g),.02)
        F.add('chest',cone((s*.05,1.475,-.02),A+V(0,.012,0),.036*g,.045*g),.04)
    wr=lambda p:np.sin(p[:,1]*74+np.sin(p[:,0]*31)*1.6+p[:,2]*26)*.55+np.sin(p[:,1]*41-p[:,0]*57+1.3)*.45
    def post(p):
        mask=np.zeros(len(p))
        for q in'LR':
            for j,s0 in(('fore',.10),('arm',.09)): mask=np.maximum(mask,np.exp(-(np.linalg.norm(p-r[j+q],axis=1)/s0)**2))
        mask=np.maximum(mask,.7*np.exp(-((p[:,1]-1.13)/.07)**2));return -fold*wr(p)*(.25+1.5*mask)
    F.post=post;m.field('cloth',F,(-.56,.84,-.2),(.56,1.56,.2),.0075,col,24000)
    G=Field();G.add('hips',ell((0,.985,-.006),(.150*b,.105,.106*b)))
    for q,s in(('L',1),('R',-1)):
        L,S,T=r['leg'+q],r['shin'+q],r['foot'+q];g=1 if f else 1.16
        G.add('leg'+q,cone(L,S+V(0,.02,.004),.086*g,.054*g),.03);G.add('shin'+q,cone(S,S+V(0,-.15,-.01),.052*g,.054*g),.03)
    G.post=lambda p:-fold*.8*wr(p)*np.exp(-((p[:,1]-.52)/.12)**2);m.field('cloth',G,(-.26,.32,-.18),(.26,1.09,.18),.009,pants,9000)
    B=Field()
    for q,s in(('L',1),('R',-1)):
        S,T=r['shin'+q],r['foot'+q];g=1 if f else 1.18;x=T[0]
        B.add('shin'+q,cone(S+V(0,-.03,.002),S+V(0,-.17,-.014),.060*g,.063*g),.02);B.add('shin'+q,cone(S+V(0,-.17,-.014),T+V(0,.03,-.004),.062*g,.042*g),.03)
        B.add('shin'+q,cone(S+V(0,-.035,.002),S+V(0,-.055,.002),.066*g,.066*g),.006);B.add('shin'+q,ell(S+V(0,.02,.045),(.045*g,.062,.028)),.018)
        B.add('foot'+q,cone((x,.062,-.035),(x,.050,.10),.036*g,.031*g,(1,.95,1)),.03);B.add('foot'+q,cone((x,.045,.10),(x,.040,.155),.032*g,.018*g,(1.1,.75,1)),.03);B.add('foot'+q,cone((x,.024,-.052),(x,.05,-.045),.024*g,.030*g),.012)
        B.add('foot'+q,cone((x,.016,-.02),(x,.014,.135),.030*g,.024*g,(1.25,.55,1)),.012)
    B.post=lambda p:-.0022*np.sin(p[:,1]*95+p[:,2]*30)*np.exp(-((p[:,1]-.15)/.07)**2);m.field('leather',B,(-.27,-.004,-.13),(.27,.62,.22),.0075,boot,14000)
    return F
def band(m,F,pts,w,mat,col,off=.006,n=48,flat=.22,F2=None):
    """贴着身体走的带子、滚边"""
    p=cr(pts,n);p=F.snap(p,off);up=F.grad(p);m.tube(mat,p,w,m.near(F,p),col,flat,up,8);return p
def ring(m,F,y,w,mat,col,off=.007,tilt=0,flat=.2,rx=.2,n=64):
    t=np.linspace(0,2*X,n);p=np.stack([np.sin(t)*rx,y+tilt*np.sin(t),np.cos(t)*rx],1)
    for _ in range(9): g=F.grad(p);g[:,1]=0;g=nrm(g);p=p-g*np.clip(F.d(p)-off,-.05,.05)[:,None]
    m.tube(mat,p,w,m.near(F,p),col,flat,g,8);return p
def chains(m,pre,th,top,R,drop,n,par,cz=0):
    """衣摆骨骼：spring_ 开头的骨骼在游戏里按惯性自己甩"""
    for i,t in enumerate(th):
        for j in range(n):
            u=j/n;rx,rz=R(u);m.r.add(f'spring_{pre}{i}_{j}',(np.sin(t)*rx,top-drop*u,np.cos(t)*rz+cz),par if j==0 else f'spring_{pre}{i}_{j-1}')
def sheet(m,pre,th,top,R,drop,n,par,mat,col,a0,a1,fold,nf,cz=0,nu=26,nv=90,hem=.02,torn=0,edge=None,seed=1,inner=None):
    chains(m,pre,th,top,R,drop,n,par,cz);u=np.linspace(0,1,nu);v=np.linspace(a0,a1,nv);U,T=np.meshgrid(u,v,indexing='ij');rx,rz=R(U);g=np.random.default_rng(seed);ph=g.random(3)*6
    ff=fold*U**.8*(np.sin(nf*T+ph[0]+1.1*np.sin(U*2.1))+.45*np.sin(nf*2.3*T+ph[1]))
    h=1+hem*np.sin(3*T+ph[2])*U;rag=torn*np.interp(v,np.linspace(a0,a1,46),g.random(46))[None]*U**6
    P=np.stack([np.sin(T)*(rx+ff),top-drop*U*(h-rag),np.cos(T)*(rz+ff)+cz],-1)
    th=np.array(th);x=np.interp(T,th,np.arange(len(th)));i0=np.clip(np.floor(x).astype(int),0,len(th)-2);fx=x-i0;y=U*n-.5;j0=np.clip(np.floor(y).astype(int),-1,n-1);fy=np.clip(y-j0,0,1);J=[];W=[]
    B=lambda i,j:np.vectorize(lambda a,b:m.r.i(par) if b<0 else m.r.i(f'spring_{pre}{a}_{min(b,n-1)}'))(i,j)
    for di,wi in((0,1-fx),(1,fx)):
        for dj,wj in((0,1-fy),(1,fy)):J.append(B(i0+di,j0+dj));W.append(wi*wj)
    w=(np.stack(J,-1),np.stack(W,-1));sh=.42+.58*np.clip(.55+ff/max(fold,1e-6)*.55,0,1);sh=sh*(.62+.38*U**.5)
    m.grid(mat,P,w,col,shade=sh)
    if edge:
        k,cc,r=edge
        for s in(0,-1):
            m.tube(k,P[:,s],r,(w[0][:,s],w[1][:,s]),cc,None,None,6)
        m.tube(k,P[-1],r,(w[0][-1],w[1][-1]),cc,None,None,6)
    return P,w
def strand(m,root,path,wid,bones,col,mat='hair',flat=.17,sides=5,n=14,c0=(0,1.70,-.01),tip=.06,nor=None):
    """一缕头发。bones: [(骨号, 起点弧长比例)] 依次接管"""
    P=cr([root]+list(path),n);u=np.linspace(0,1,n);r=wid*np.maximum(np.sin(np.clip(u*1.25+.28,0,X/2))*(1-u**3.2),tip);up=nrm(P-np.array(c0)) if nor is None else np.broadcast_to(nor,P.shape);k=np.array([b[1] for b in bones]);x=np.interp(u,k,np.arange(len(k))) if len(k)>1 else np.zeros(n)
    i=np.floor(x).astype(int);f=x-i;ids=np.array([b[0] for b in bones]);J=np.stack([ids[i],ids[np.minimum(i+1,len(ids)-1)]],1);W=np.stack([1-f,f],1)
    m.tube(mat,P,r,(J,W),np.array(col)*rng.uniform(.72,1.2),flat,up,sides,.35+.65*np.clip(u*1.6+.12,0,1))
def hairbase(m,col,back=-.02,low=1.62):
    F=Field().add('head',ell((0,1.722,-.022),(.086,.094,.096)));F.add('head',ell((0,1.66,-.045),(.072,.08,.066)),.03);F.add('head',ell((0,1.668,.055),(.064,.062,.09)),.02,True)
    m.field('hair',F,(-.11,1.55,-.15),(.11,1.84,.09),.006,np.array(col)*.45,2600);return F
def scalp(a,e,r=(.082,.092,.098)):
    """a: 绕头角度(0 正前)，e: 仰角"""
    return V(np.sin(a)*np.cos(e)*r[0],1.722+np.sin(e)*r[1],-.018+np.cos(a)*np.cos(e)*r[2])
def spin(p,ang,ax): 
    from scipy.spatial.transform import Rotation as Ro
    return Ro.from_rotvec(np.array(ax,float)*ang).apply(p)
def blade(m,bone,c,z,L,w,th,col,guard,hold=.12,mat='metal'):
    """剑：沿 z 方向，从护手 c 伸出 L"""
    u=np.r_[np.linspace(0,.86,16),np.linspace(.88,1,8)];tp=np.where(u<.86,1-u*.25,(1-.86*.25)*np.sqrt(np.clip((1-u)/.14,0,1)));P=[]
    for k,t in zip(u,tp):
        W=w*max(t,.02);H=th*max(t,.05);P.append([[W,0,k*L],[W*.35,H,k*L],[W*.18,H*.55,k*L],[-W*.18,H*.55,k*L],[-W*.35,H,k*L],[-W,0,k*L],[-W*.35,-H,k*L],[-W*.18,-H*.55,k*L],[W*.18,-H*.55,k*L],[W*.35,-H,k*L]])
    P=np.array(P)@np.stack([V(0,1,0),V(1,0,0),V(0,0,1)]);P=P+c+V(0,0,z);n=P.shape[:2]
    m.grid(mat,P,(np.full(n+(1,),m.r.i(bone)),np.ones(n+(1,))),col,True)
    o=lambda k:(np.full((k,1),m.r.i(bone)),np.ones((k,1)));m.tube('leather',cr([c+V(0,0,-hold*.5),c,c+V(0,0,z)],20),.0125+.0014*(np.arange(20)%2),o(20),(.11,.05,.035),sides=9);m.box(mat,c+V(0,0,-hold*.5-.016),(.017,.017,.018),bone,guard,bev=.6)
# ================= 赤羽剑姬 =================
def swordswoman():
    r,m=base(.168,1.0,True);gold=(.62,.38,.13);crim=(.085,.008,.010);dark=(.014,.013,.017);H=(.20,.018,.008)
    m.fieldhead=head(m,(.52,.30,.21),(.26,.05,.045),(.07,.015,.008),(.10,.16,.06),jaw=.90);F=suit(m,crim,dark,(.030,.015,.010),waist=.92)
    hc,hd,ho=hand(m,'R',(.018,.011,.009));hand(m,'L',(.018,.011,.009),bool(OPT.get('grip')))
    # 衣襟、滚边、腰带、斜挎带
    for s in(1,-1):
        band(m,F,[(s*.012,1.07,.2),(s*.02,1.2,.2),(s*.045,1.34,.2),(s*.075,1.45,.12)],.0055,'metal',gold)
        band(m,F,[(s*.03,1.12,.2),(s*.052,1.24,.2),(s*.072,1.33,.2),(s*.092,1.42,.2)],.017,'cloth',(.045,.004,.006),.001,flat=.12)
        for k in range(4): p=F.snap(np.array([[s*(.052+.016*k),1.13+.075*k,.2]]),.011)[0];m.box('metal',p,(.0085,.0085,.005),'chest' if k>1 else 'spine',gold,bev=.8)
    m.tube('cloth',cr([(-.02,1.475,.055),(.012,1.44,.095),(-.004,1.38,.125),(.006,1.33,.135)],16),np.linspace(.026,.034,16)*(1+.25*np.sin(np.arange(16)*1.9)),m.near(F,cr([(-.02,1.475,.055),(.012,1.44,.095),(-.004,1.38,.125),(.006,1.33,.135)],16)),(.34,.30,.25),.3)
    ring(m,F,1.075,.024,'leather',(.022,.011,.007),.010);ring(m,F,1.045,.017,'leather',(.034,.017,.010),.016,tilt=.03)
    p=F.snap(np.array([[0,1.075,.2]]),.02)[0]
    for a in((.026,0,.004,.022),(-.026,0,.004,.022),(0,.02,.026,.004),(0,-.02,.026,.004)):m.box('metal',p+V(a[0],a[1],0),(a[2],a[3],.004),'spine',gold)
    band(m,F,[(.12,1.47,.1),(.04,1.34,.2),(-.06,1.2,.2),(-.14,1.08,.1)],.015,'leather',(.030,.015,.010),.009)
    # 立领
    t=np.linspace(.62,2*X-.62,40);u=np.linspace(0,1,8);U,T=np.meshgrid(u,t,indexing='ij');q=.062+.026*U+.012*np.cos(T)*-U;P=np.stack([np.sin(T)*q*1.05,1.468+U*(.082-.022*np.cos(T-X)**2*0),np.cos(T)*q-.022-.012*U],-1);w=(np.full((8,40,1),r.i('chest')),np.ones((8,40,1)))
    m.grid('cloth',P,w,(.055,.005,.007),shade=.55+.45*U);m.tube('metal',P[-1],.004,(w[0][-1],w[1][-1]),gold)
    # 单肩甲：三片叠甲
    S=r['armL']
    for k in range(4):
        th=np.linspace(-1.25,1.25,16);uu=np.linspace(0,1,7);U,T=np.meshgrid(uu,th,indexing='ij');R0=.083+.007*k;q=nrm(np.stack([np.cos(T)*np.cos(.95-k*.42-U*.52),np.sin(.95-k*.42-U*.52)*np.ones_like(T),np.sin(T)*np.cos((.95-k*.42-U*.52)*.6)],-1));P=S+V(.004,-.006,0)+q*(R0-.006*U)[...,None]*[1,1,.95]
        w=(np.stack([np.full(P.shape[:2],r.i('armL')),np.full(P.shape[:2],r.i('chest'))],-1),np.stack([np.full(P.shape[:2],.35+.15*k),np.full(P.shape[:2],.65-.15*k)],-1));m.grid('metal',P,w,(.16,.14,.135),shade=.55+.45*U);m.tube('metal',P[-1],.0032,(w[0][-1],w[1][-1]),gold)
    # 袖口
    for s in'LR':
        A,B=r['fore'+s],r['hand'+s];d=nrm(B-A);C=B-d*.07;t=np.linspace(0,2*X,24);e1=nrm(np.cross(d,V(0,0,1)));e2=np.cross(d,e1);P=np.stack([C+d*(.06*k)+(np.cos(t)[:,None]*e1+np.sin(t)[:,None]*e2)*(.042+.013*k) for k in(0,.5,1)]);w=(np.full((3,24,1),r.i('fore'+s)),np.ones((3,24,1)));m.grid('cloth',P,w,(.045,.004,.006));m.tube('metal',P[-1],.0035,(w[0][-1],w[1][-1]),gold)
    # 长衣摆：前开、后开衩、下沿撕裂
    Rf=lambda u:(.148+.24*u**.85,.118+.29*u**.85)
    for k,(a0,a1) in enumerate(((.42,X-.03),(X+.03,2*X-.42))):
        sheet(m,'coat'+'ab'[k],np.linspace(a0,a1,4),1.085,Rf,.74,4,'hips','cloth',crim,a0,a1,.022,7,-.006,nv=64,torn=.20,edge=('metal',gold,.0038),seed=k+3)
        P,_=sheet(m,'lin'+'ab'[k],np.linspace(a0,a1,3),1.08,lambda u:(.118+.19*u**.85,.092+.235*u**.85),.66,3,'hips','cloth',(.020,.004,.005),a0,a1,.012,7,-.006,nu=14,nv=44,torn=.16,seed=k+3)
    # 头发：向后甩的大束红发
    hairbase(m,H);b=[];C=[('hm',0,(0,1.66,-.10),(0,-.10,-.075)),('hl',1,(.06,1.66,-.085),(.035,-.10,-.06)),('hr',2,(-.06,1.66,-.085),(-.035,-.10,-.06)),('sl',3,(.078,1.66,.02),(.012,-.075,-.004)),('sr',4,(-.078,1.66,.02),(-.012,-.075,-.004))]
    for n,_,p,d in C:
        for j in range(5): r.add(f'spring_{n}_{j}',V(*p)+V(*d)*j,'head' if j==0 else f'spring_{n}_{j-1}')
    ch=lambda n:[(r.i('head'),0),(r.i('head'),.1)]+[(r.i(f'spring_{n}_{j}'),.24+.17*j) for j in range(5)]
    for i in range(170):
        a=rng.uniform(.75,2*X-.75);e=rng.uniform(-.15,1.35);p=scalp(a,e);sd=np.sin(a);n='hl' if sd>.4 else 'hr' if sd<-.4 else 'hm';L=rng.uniform(.55,1.15);z=rng.uniform(-1,1)
        out=nrm(p-V(0,1.70,-.02));q1=p+out*.014+V(0,.004,-.026);q2=V(p[0]*1.15+sd*.02,1.62+rng.uniform(-.03,.03),-.135+rng.uniform(-.02,.02));q3=V(sd*.12*L+z*.03,1.62-.24*L,-.20-.07*L+.03*np.sin(i));q4=V(sd*.17*L+z*.06,1.62-.42*L+.03*np.sin(i*2.1),-.24-.17*L)
        strand(m,p,[q1,q2,q3,q4],rng.uniform(.020,.036),ch(n),H,n=22)
    for i in range(96): # 鬓发和刘海
        s=1 if i%2 else -1;a=s*rng.uniform(.12,1.35);e=rng.uniform(.85,1.2);p=scalp(a,e);f=abs(a)/1.35
        if f>.45: strand(m,p,[V(s*.080,1.735,.055-.05*f),V(s*(.084+.012*rng.random()),1.68,.055-.05*f),V(s*(.082+.02*rng.random()),1.60,.05-.05*f),V(s*(.095+.03*rng.random()),1.50-.06*rng.random(),.03-.05*f)],rng.uniform(.011,.018),ch('sl' if s>0 else 'sr'),H,n=16)
        else: k=rng.random();strand(m,p,[V(s*(.014+.05*f),1.803,.052),V(s*(.018+.075*f+.012*k),1.768,.090),V(s*(.026+.085*f+.018*k),1.712-.012*k,.093-.03*f)],rng.uniform(.013,.020),[(r.i('head'),0)],H,n=12)
    # 金羽
    for k in range(9): u=k/8;c=V(.088,1.715+.012*k*.6,.01-.013*k);m.tube('metal',cr([c,c+V(.012,.016-.01*u,-.03),c+V(.010,.022-.03*u,-.062)],8),np.array([.002,.006,.0075,.007,.006,.0045,.003,.0008]),m.one('head',8),gold,.2,(1,0,0))
    # 细剑和护手
    if OPT.get('weapon'): return m,{}
    blade(m,'handR',hc,.062,.92,.0125,.0045,(.80,.83,.88),gold,.13)
    for k in range(3):
        t=np.linspace(0,2*X,30);R0=(.055,.043,.028)[k];m.tube('metal',np.stack([hc[0]+np.cos(t)*R0,hc[1]+np.sin(t)*R0,hc[2]+.058+.012*k+0*t],1),.0034,m.one('handR',30),gold)
    m.tube('metal',cr([hc+V(0,0,.06),hc+hd*.062+V(0,0,.03),hc+hd*.056+V(0,0,-.04),hc+V(0,0,-.078)],20),.0036,m.one('handR',20),gold)
    I=dict(hip=(-.025,-.012,0),hipr=(0,8,3),spine=(2,-3,-3),chest=(0,-8,-3),neck=(-2,4,1),head=(4,12,2),hr=(-.35,.93,.17),wr=(-.32,-.72,.62),er=(-.6,0,-1),hl=(.225,1.035,.055),el=(1,.05,-.55),wl=(-.4,-.2,1),fl=(.155,.088,.10),fr=(-.10,.088,-.05),tl=(.35,0,1),tr=(-.45,0,1))
    def J(**k): return {**I,**k}
    idle=[(0,I),(1.1,J(hip=(-.029,-.004,.004),spine=(-.5,-2,-3),chest=(-3,-7,-3),head=(5,14,2),hr=(-.36,.945,.165),hl=(.228,1.045,.05))),(2.2,J(hip=(-.022,-.013,.002),chest=(.5,-9,-2),head=(3,9,1),wr=(-.36,-.70,.62))),(3.4,J(hip=(-.016,-.004,0),spine=(-.5,-3,-2),chest=(-3,-8,-2),head=(4,7,3),hr=(-.362,.944,.175))),(4.6,I)]
    play=[(0,I),(.18,J(hipr=(0,-14,3),chest=(4,-20,-3),hl=(.10,1.24,.20),el=(1,-.3,-.2),head=(2,18,0),hip=(-.03,-.03,-.02))),(.36,J(hipr=(2,16,0),spine=(4,8,0),chest=(5,20,0),head=(3,-14,0),hl=(.20,1.46,.60),wl=(0,.7,.7),el=(1,-.4,-.3),hip=(.0,-.045,.09),hr=(-.42,.98,-.10),wr=(-.4,-.8,.1))),(.62,J(hipr=(2,15,0),spine=(4,7,0),chest=(4,18,0),head=(3,-12,0),hl=(.21,1.45,.59),wl=(0,.75,.65),el=(1,-.4,-.3),hip=(0,-.043,.085),hr=(-.42,.98,-.08),wr=(-.4,-.8,.15))),(1.15,I)]
    W=J(hip=(-.05,-.06,-.07),hipr=(0,-30,3),spine=(-4,-14,0),chest=(-6,-22,-6),head=(2,34,0),hr=(-.36,1.70,-.20),er=(-1,.2,-.3),wr=(-.2,.65,-.75),hl=(.18,1.30,.42),wl=(0,.4,1),el=(1,-.5,0),fr=(-.16,.088,-.20),fl=(.15,.088,.20))
    Z=J(hip=(.05,-.13,.20),hipr=(8,26,0),spine=(12,14,0),chest=(8,26,4),head=(-12,-34,0),hr=(.28,1.00,.55),er=(-.6,-.5,-.5),wr=(.88,-.25,.40),hl=(.42,1.05,-.22),wl=(.5,-.5,0),el=(1,.3,-1),fl=(.16,.088,.46),fr=(-.18,.088,-.28),tr=(-.7,0,.8))
    slash=[(0,I),(.22,W),(.30,{**W,'hr':(-.40,1.68,-.22)}),(.40,Z),(.66,{**Z,'hr':(.31,.97,.52),'wr':(.93,-.28,.28)}),(1.25,I)]
    hit=[(0,I),(.09,J(hip=(-.03,-.05,-.12),hipr=(-8,-12,0),spine=(-9,-6,0),chest=(-14,-12,6),head=(16,20,6),hr=(-.46,1.05,.12),hl=(.36,1.18,.20),wl=(0,0,1))),(.24,J(hip=(-.03,-.07,-.09),hipr=(4,-10,0),spine=(10,-4,0),chest=(10,-8,2),head=(-2,10,0),hr=(-.42,1.0,.14),hl=(.16,1.16,.20))),(.85,I)]
    U=J(hip=(0,.0,0),chest=(-10,0,0),spine=(-4,0,0),head=(-8,0,0),hr=(-.12,1.86,.16),er=(-1,0,-.2),wr=(0,1,.05),hl=(.40,1.02,-.05),el=(1,0,-.6),wl=(.3,-.8,.3))
    T=J(hip=(.02,-.20,.30),hipr=(14,30,0),spine=(10,16,0),chest=(6,22,0),head=(-16,-44,0),hr=(-.02,1.36,.92),er=(-.6,-.8,-.2),wr=(.02,.0,1),hl=(.46,1.18,-.30),wl=(.5,.2,-.5),el=(.6,.4,-1),fl=(.15,.088,.58),fr=(-.20,.088,-.38),tr=(-.8,0,.6))
    skill=[(0,I),(.28,U),(.62,{**U,'hip':(0,.012,0)}),(.76,T),(1.15,{**T,'hr':(-.02,1.35,.90)}),(1.8,I)]
    return m,dict(idle=clip(r,idle,True),play=clip(r,play),slash=clip(r,slash),hit=clip(r,hit),skill=clip(r,skill))

def tufts(m,pts,nor,flow,L,w,col,bones,mat='fur',curl=.4):
    """毛领、胡须：一簇簇尖毛"""
    for p,n,f in zip(pts,nor,flow):
        l=L*rng.uniform(.65,1.3);strand(m,p-n*.006,[p+n*l*.42+f*l*.18,p+n*l*(.62-curl*.3)+f*l*.62,p+n*l*(.55-curl*.6)+f*l],w*rng.uniform(.7,1.3),bones,col,mat,.45,4,8,p-n*.2,.03,n)
# ================= 星轨术师 =================
def astrologer():
    r,m=base(.162,.98,True);gold=(.62,.38,.12);robe=(.010,.040,.034);dark=(.012,.013,.018);H=(.010,.013,.030);skin=(.20,.095,.055)
    head(m,skin,(.12,.03,.03),(.008,.007,.010),(.30,.16,.03));F=suit(m,(.014,.022,.028),dark,(.016,.012,.011),waist=.92)
    hc,hd,ho=hand(m,'R',skin,bool(OPT.get('grip')),'skin');lc,ld,lo=hand(m,'L',skin,False,'skin')
    for q,c,d in(('R',hc,hd),('L',lc,ld)):
        A,B=r['fore'+q],r['hand'+q];e1=nrm(np.cross(d,V(0,0,1)));e2=np.cross(d,e1);t=np.linspace(0,2*X,30)
        # 喇叭袖
        P=np.stack([A+d*(.03+.245*k)+(np.cos(t)[:,None]*e1+np.sin(t)[:,None]*e2)*(.046+.052*k**2+.006*k*np.sin(5*t)[:,None]) for k in np.linspace(0,1,10)]);w=(np.full(P.shape[:2]+(1,),r.i('fore'+q)),np.ones(P.shape[:2]+(1,)));m.grid('cloth',P,w,robe,shade=np.linspace(.6,1,10)[:,None]*np.ones((1,30)));m.tube('metal',P[-1],.004,(w[0][-1],w[1][-1]),gold)
        for k in(0,.012): m.tube('metal',B-d*(.012+k)+(np.cos(t)[:,None]*e1+np.sin(t)[:,None]*e2)*.034,.0035,m.one('fore'+q,30),gold)
    ring(m,F,1.10,.03,'leather',(.05,.028,.012),.009);ring(m,F,1.10,.006,'metal',gold,.016);ring(m,F,1.125,.004,'metal',gold,.013);ring(m,F,1.075,.004,'metal',gold,.013)
    p=F.snap(np.array([[0,1.10,.2]]),.02)[0];t=np.linspace(0,2*X,30)
    for R0 in(.036,.026):m.tube('metal',np.stack([p[0]+np.cos(t)*R0,p[1]+np.sin(t)*R0,p[2]+0*t],1),.0035,m.one('spine',30),gold)
    for k in range(8):a=k*X/4;m.tube('metal',[p+V(np.cos(a),np.sin(a),0)*.008,p+V(np.cos(a),np.sin(a),0)*(.05 if k%2==0 else .034)],[.004,.0008],m.one('spine',2),gold)
    for s in(1,-1):
        band(m,F,[(s*.008,1.13,.2),(s*.03,1.25,.2),(s*.06,1.37,.2),(s*.05,1.46,.12)],.006,'metal',gold)
        band(m,F,[(s*.05,1.13,.2),(s*.085,1.25,.2),(s*.115,1.38,.2)],.0035,'metal',gold)
    # 双层长裙，前面高开衩
    Rf=lambda u:(.145+.20*u,.115+.22*u)
    P,_=sheet(m,'gown',np.linspace(.30,2*X-.30,8),1.09,Rf,.98,4,'hips','cloth',robe,.30,2*X-.30,.020,9,-.004,nv=130,edge=('metal',gold,.0042),seed=5)
    sheet(m,'tab',np.linspace(-.26,.26,2),1.085,lambda u:(.148+.13*u,.122+.13*u),.86,4,'hips','cloth',(.05,.030,.012),-.26,.26,.006,5,-.002,nv=16,edge=('metal',gold,.0035),seed=8,hem=.0)
    # 斗篷：高翻领加长披风
    Rc=lambda u:(.205+.33*u**.9,.135+.36*u**.9)
    sheet(m,'cape',np.linspace(X-1.75,X+1.75,8),1.485,Rc,1.36,5,'chest','cloth',(.008,.030,.027),X-1.75,X+1.75,.034,10,-.02,nu=34,nv=150,edge=('metal',gold,.005),seed=11)
    sheet(m,'capelet',np.linspace(X-2.35,X+2.35,8),1.505,lambda u:(.085+.18*u**.55,.075+.125*u**.6),.27,2,'chest','cloth',(.013,.050,.042),X-2.35,X+2.35,.010,13,-.02,nu=18,nv=120,edge=('metal',gold,.004),seed=12)
    t=np.linspace(.75,2*X-.75,44);u=np.linspace(0,1,9);U,T=np.meshgrid(u,t,indexing='ij');q=.066+.075*U**1.3;P=np.stack([np.sin(T)*q,1.475+U*(.10+.06*np.cos((T-X)/2)**2),np.cos(T)*q*.9-.022-.02*U],-1);w=(np.full((9,44,1),r.i('chest')),np.ones((9,44,1)));m.grid('cloth',P,w,(.012,.044,.038),shade=.5+.5*U);m.tube('metal',P[-1],.0045,(w[0][-1],w[1][-1]),gold)
    # 齐颌短发
    hairbase(m,H)
    for n,p in(('hl',(.082,1.66,.0)),('hr',(-.082,1.66,.0)),('hm',(0,1.65,-.10))):
        for j in range(2): r.add(f'spring_{n}_{j}',V(*p)+V(0,-.06,0)*j,'head' if j==0 else f'spring_{n}_{j-1}')
    for i in range(150):
        a=rng.uniform(.5,2*X-.5);e=rng.uniform(.15,1.4);p=scalp(a,e);x,z=np.sin(a),np.cos(a);n='hl' if x>.35 else 'hr' if x<-.35 else 'hm';k=rng.uniform(.92,1.08);b=1.603+.02*rng.random()+(.03 if z>0 else -.01)
        strand(m,p,[V(x*.094*k,1.755,-.018+z*.102*k),V(x*.108*k,1.69,-.018+z*.110*k),V(x*.108*k,1.64,-.014+z*.106*k),V(x*.088*k,b,-.002+z*.086*k)],rng.uniform(.018,.030),[(r.i('head'),0),(r.i('head'),.4),(r.i(f'spring_{n}_0'),.75),(r.i(f'spring_{n}_1'),1)],H,n=13)
    for i in range(34):
        s=1 if i%3 else -1;f=rng.random();p=scalp(s*(.1+.4*f),1.05);strand(m,p,[V(s*(.022+.05*f),1.80,.058),V(s*(.034+.054*f),1.765,.090-.02*f),V(s*(.046+.05*f),1.722-.05*f,.090-.03*f),V(s*(.058+.045*f),1.70-.075*f,.082-.03*f)],rng.uniform(.012,.018),[(r.i('head'),0)],H,n=12)
    # 月牙额冠、耳坠
    t=np.linspace(-X*.95,X*.95,40);m.tube('metal',np.stack([np.sin(t)*.094,1.752-.012*np.cos(t),np.cos(t)*.108-.016],1),.0035,m.one('head',40),gold)
    t=np.linspace(-2.2,2.2,20);m.tube('metal',np.stack([np.sin(t)*.026,1.783-np.cos(t)*.026,.093+0*t],1),.0075*np.cos(t/2.25)**.7,m.one('head',20),gold,.5)
    for s in(1,-1):m.tube('metal',[(s*.084,1.655,-.012),(s*.086,1.63,-.010),(s*.087,1.605,-.008)],[.002,.007,.0015],m.one('head',3),gold)
    if OPT.get('weapon'): return m,{}
    # 星盘：悬在左手前上方，自己转。orbit_ 骨骼由游戏转动
    r.add('orbit',(.30,1.42,.42),'chest');O=r['orbit']
    for k,(R0,ax) in enumerate(((.20,(0,0,1)),(.165,(1,.3,0)),(.13,(.2,1,.5)))):
        r.add(f'orbit_{k}',O,'orbit');t=np.linspace(0,2*X,56);e=nrm(V(*ax));a=nrm(np.cross(e,V(.3,.8,.5)));b=np.cross(e,a);q=O+(np.cos(t)[:,None]*a+np.sin(t)[:,None]*b)*R0
        m.tube('metal',q,.0065,m.one(f'orbit_{k}',56),gold,.5,q-O);m.tube('glow',q*1+0,.0022,m.one(f'orbit_{k}',56),(.95,.62,.22),1,q-O,5) if k!=1 else None
        for j in range(24):c=np.cos(j*X/12)*a+np.sin(j*X/12)*b;m.tube('metal',[O+c*R0*.93,O+c*R0*1.0],.0018,m.one(f'orbit_{k}',2),gold,sides=4)
        for j in range(2+k):c=np.cos(j*2.4+k)*a+np.sin(j*2.4+k)*b;m.box('glow',O+c*R0,(.011,.011,.011),f'orbit_{k}',(1,.75,.38),bev=.95)
    m.box('glow',O,(.026,.026,.026),'orbit',(1,.80,.45),bev=.98)
    I=dict(hip=(.018,-.008,0),hipr=(0,-8,-2),spine=(0,3,2),chest=(-1,5,2),neck=(0,-2,0),head=(5,-6,-3),hl=(.31,1.25,.33),el=(1,-.5,-.6),wl=(-1,.1,.1),hr=(-.33,.99,.14),er=(-.7,0,-1),wr=(1,0,.6),fl=(.08,.088,.09),fr=(-.12,.088,-.05),tl=(.15,0,1),tr=(-.45,0,1))
    def J(**k):return {**I,**k}
    idle=[(0,I),(1.3,J(hip=(.021,0,.003),chest=(-4,4,2),head=(7,-8,-4),hl=(.31,1.275,.33),hr=(-.34,1.01,.15))),(2.6,J(hip=(.014,-.009,0),chest=(0,6,1),head=(4,-3,-2),hl=(.30,1.245,.34))),(3.9,J(hip=(.012,-.001,0),chest=(-4,5,1),head=(6,-2,-3),hl=(.305,1.27,.335),hr=(-.335,1.005,.13))),(5.2,I)]
    play=[(0,I),(.2,J(hipr=(0,-16,-2),chest=(4,-14,2),hr=(-.10,1.18,.20),er=(-1,-.2,-.1),wr=(1,.3,.2))),(.40,J(hipr=(2,10,0),chest=(3,14,0),head=(4,-12,0),hip=(0,-.03,.06),hr=(-.20,1.42,.60),wr=(1,.2,-.2),er=(-1,-.3,-.2),hl=(.36,1.30,.18))),(.66,J(hipr=(2,9,0),chest=(3,12,0),head=(4,-11,0),hip=(0,-.028,.055),hr=(-.20,1.41,.59),wr=(1,.25,-.2),er=(-1,-.3,-.2),hl=(.36,1.30,.18))),(1.2,I)]
    W=J(hip=(-.02,-.04,-.06),hipr=(0,-24,0),chest=(-6,-20,0),head=(4,30,0),hr=(-.46,1.46,-.18),er=(-.5,-.5,-1),wr=(0,1,.3),hl=(.16,1.36,.42),wl=(-1,.5,0),fr=(-.15,.088,-.20));Z=J(hip=(.03,-.07,.13),hipr=(6,20,0),spine=(6,10,0),chest=(6,20,0),head=(-6,-30,0),hr=(-.04,1.38,.74),er=(-1,-.4,0),wr=(.3,1,0),hl=(.46,1.22,-.05),wl=(-1,0,0),fl=(.12,.088,.36),fr=(-.18,.088,-.22))
    slash=[(0,I),(.24,W),(.32,W),(.43,Z),(.70,Z),(1.3,I)]
    hit=[(0,I),(.09,J(hip=(0,-.03,-.10),hipr=(-8,0,0),chest=(-14,8,-5),head=(16,-10,-5),hr=(-.42,1.2,.10),hl=(.38,1.36,.24))),(.26,J(hip=(0,-.05,-.07),spine=(9,0,0),chest=(9,3,0),head=(0,0,0),hr=(-.20,1.12,.24),er=(-1,0,-.4),hl=(.30,1.22,.30))),(.9,I)]
    U=J(hip=(0,.0,.02),spine=(-5,0,0),chest=(-12,0,0),head=(-14,0,0),hl=(.40,1.80,.12),hr=(-.40,1.80,.12),el=(1,-.2,-.4),er=(-1,-.2,-.4),wl=(-1,0,.3),wr=(1,0,.3),fl=(.12,.088,.04),fr=(-.12,.088,.0))
    skill=[(0,I),(.35,J(hip=(0,-.08,0),spine=(8,0,0),chest=(12,0,0),head=(8,0,0),hl=(.16,1.08,.32),hr=(-.16,1.08,.32),el=(1,0,-.4),er=(-1,0,-.4))),(.75,U),(1.35,{**U,'hl':(.44,1.78,.10),'hr':(-.44,1.78,.10)}),(2.0,I)]
    return m,dict(idle=clip(r,idle,True),play=clip(r,play),slash=clip(r,slash),hit=clip(r,hit),skill=clip(r,skill))
# ================= 白狮将军 =================
def general():
    r,m=base(.205,1.24,False);gold=(.50,.33,.13);coat=(.050,.007,.008);steel=(.17,.175,.19);H=(.50,.48,.44);skin=(.42,.235,.16)
    head(m,skin,(.25,.10,.08),(.40,.38,.35),(.06,.10,.13),age=1,jaw=1.16,scar=True);F=suit(m,coat,(.016,.014,.016),(.020,.013,.010),fold=.0045)
    hc,hd,ho=hand(m,'R',(.020,.013,.010));hand(m,'L',(.020,.013,.010),True)
    # 胸甲
    A=Field();A.add('chest',ell((0,1.335,.012),(.186,.140,.142)));A.add('spine',ell((0,1.20,.010),(.150,.10,.118)),.05);A.add('chest',cone((0,1.45,.150),(0,1.16,.158),.004,.004),.05)
    A.add('chest',ell((0,1.50,.0),(.115,.085,.16)),.02,True)
    for s in(1,-1):A.add('chest',ell((s*.235,1.36,0),(.085,.16,.16)),.02,True)
    m.field('metal',A,(-.23,1.08,-.18),(.23,1.50,.2),.0085,steel,9000)
    for y,o in((1.245,.004),(1.205,.004)):ring(m,A,y,.008,'metal',gold,o,rx=.22)
    for s in(1,-1):band(m,A,[(s*.02,1.42,.25),(s*.075,1.36,.25),(s*.115,1.27,.25),(s*.125,1.18,.25)],.0055,'metal',gold,.003)
    p=A.snap(np.array([[0,1.345,.25]]),.008)[0]
    for k in range(16):a=k*X/8;m.tube('metal',[p+V(np.cos(a),np.sin(a),0)*.010,p+V(np.cos(a),np.sin(a),0)*(.052 if k%2==0 else .034)+V(0,0,-.006)],[.0065,.001],m.one('chest',2),gold)
    m.box('metal',p,(.018,.018,.010),'chest',gold,bev=.9)
    ring(m,F,1.075,.034,'leather',(.022,.012,.008),.014);p=F.snap(np.array([[0,1.075,.25]]),.028)[0];m.box('metal',p,(.042,.036,.008),'spine',gold);m.box('leather',p+V(0,0,.006),(.026,.020,.006),'spine',(.02,.01,.008))
    # 双肩重甲
    for s,q in((1,'L'),(-1,'R')):
        S0=r['arm'+q]
        for k in range(4):
            U,T=np.meshgrid(np.linspace(0,1,8),np.linspace(-1.45,1.45,20),indexing='ij');an=1.05-k*.45-U*.62;d=nrm(np.stack([np.cos(T)*np.cos(an)*s,np.sin(an)*np.ones_like(T),np.sin(T)*np.cos(an*.6)],-1));P=S0+V(s*.012,.012,0)+d*(.125+.010*k-.010*U)[...,None]
            w=(np.stack([np.full(P.shape[:2],r.i('arm'+q)),np.full(P.shape[:2],r.i('chest'))],-1),np.stack([np.full(P.shape[:2],.3+.15*k),np.full(P.shape[:2],.7-.15*k)],-1));m.grid('metal',P,w,steel,shade=.5+.5*U);m.tube('metal',P[-1],.0045,(w[0][-1],w[1][-1]),gold)
        A0,B0=r['fore'+q],r['hand'+q];d=nrm(B0-A0);e1=nrm(np.cross(d,V(0,0,1)));e2=np.cross(d,e1);t=np.linspace(0,2*X,26)
        P=np.stack([A0+d*(.05+.175*k)+(np.cos(t)[:,None]*e1+np.sin(t)[:,None]*e2)*(.066-.012*k+.012*(k>.95)) for k in np.linspace(0,1,8)]);w=(np.full(P.shape[:2]+(1,),r.i('fore'+q)),np.ones(P.shape[:2]+(1,)));m.grid('metal',P,w,steel)
        for k in(0,-1):m.tube('metal',P[k],.0045,(w[0][k],w[1][k]),gold)
    # 军大衣下摆
    Rf=lambda u:(.195+.22*u**.9,.158+.25*u**.9)
    for k,(a0,a1) in enumerate(((.36,X-.02),(X+.02,2*X-.36))):sheet(m,'coat'+'ab'[k],np.linspace(a0,a1,4),1.09,Rf,.92,4,'hips','cloth',coat,a0,a1,.022,6,-.004,nv=66,torn=.05,edge=('metal',gold,.0045),seed=k+21)
    sheet(m,'tab',np.linspace(-.30,.30,2),1.07,lambda u:(.20+.05*u,.165+.09*u),.62,3,'hips','leather',(.026,.015,.011),-.30,.30,.004,4,0,nv=16,edge=('metal',gold,.004),seed=9,hem=0)
    # 披风
    sheet(m,'cape',np.linspace(X-1.35,X+1.35,7),1.47,lambda u:(.25+.24*u,.15+.32*u),1.34,5,'chest','cloth',(.040,.006,.008),X-1.35,X+1.35,.036,8,-.02,nu=32,nv=120,torn=.10,edge=None,seed=31)
    # 毛领
    N=620;t=rng.uniform(.35,2*X-.35,N);h=rng.uniform(0,1,N);R0=.105+.115*h;pts=np.stack([np.sin(t)*R0*1.18,1.535-.075*h+.03*np.cos((t-X)/2)**2,np.cos(t)*R0*.95-.02],1);nor=nrm(np.stack([np.sin(t)*h,1.15-h*.8,np.cos(t)*h],1));fl=nrm(np.stack([np.sin(t),-.55-h,np.cos(t)],1))
    tufts(m,pts,nor,fl,.095,.0125,(.44,.41,.36),[(r.i('chest'),0)])
    U,T=np.meshgrid(np.linspace(0,1,10),np.linspace(.35,2*X-.35,50),indexing='ij');q=.092+.135*U;P=np.stack([np.sin(T)*q*1.18,1.535-.085*U**1.5+.03*np.cos((T-X)/2)**2,np.cos(T)*q*.95-.02],-1);w=(np.full((10,50,1),r.i('chest')),np.ones((10,50,1)));m.grid('fur',P,w,(.16,.145,.125))
    # 狮鬃
    hairbase(m,H)
    for n,p,d in(('hm',(0,1.67,-.10),(0,-.07,-.05)),('hl',(.09,1.67,-.04),(.03,-.07,-.03)),('hr',(-.09,1.67,-.04),(-.03,-.07,-.03))):
        for j in range(3):r.add(f'spring_{n}_{j}',V(*p)+V(*d)*j,'head' if j==0 else f'spring_{n}_{j-1}')
    for i in range(210):
        a=rng.uniform(.35,2*X-.35);e=rng.uniform(-.25,1.35);p=scalp(a,e);x=np.sin(a);z=np.cos(a);n='hl' if x>.35 else 'hr' if x<-.35 else 'hm';o=nrm(p-V(0,1.70,-.02));L=rng.uniform(.6,1.15)
        strand(m,p,[p+o*.013+V(0,.002,-.020),p+o*.026+V(x*.012,-.020*L,-.052),p+o*.030+V(x*.030,-.085*L,-.078),p+o*.034+V(x*.050,-.185*L,-.085-.03*L)],rng.uniform(.016,.030),[(r.i('head'),0),(r.i('head'),.3)]+[(r.i(f'spring_{n}_{j}'),.5+.25*j) for j in range(3)],H,n=17)
    # 胡须：先铺底，再分缕
    B=Field().add('head',ell((0,1.605,.052),(.058,.050,.046)));B.add('head',ell((0,1.65,.02),(.066,.06,.05)),.02);B.add('head',ell((0,1.652,.105),(.028,.0165,.045)),.01,True);B.add('head',ell((0,1.72,.05),(.09,.058,.10)),.01,True);m.field('fur',B,(-.09,1.53,-.05),(.09,1.72,.12),.006,np.array(H)*.55,2200)
    for i in range(150):
        s=1 if i%2 else -1;f=rng.random();p=V(s*(.070*f+.002),1.625+.045*f**2,.094-.075*f**1.8);L=rng.uniform(.06,.12)*(1.15-.5*f);strand(m,p,[p+V(s*.008,-L*.35,.016),p+V(s*.008*f,-L*.7,.018),p+V(-s*.012*f,-L,.006)],rng.uniform(.008,.013),[(r.i('head'),0)],H,'hair',.4,5,9,(0,1.62,0),.03)
    for i in range(26):
        s=1 if i%2 else -1;f=rng.random();p=V(s*(.004+.012*f),1.650-.002*f,.103);strand(m,p,[p+V(s*.020,-.006,.004),p+V(s*.040,-.020,-.012),p+V(s*.050,-.046-.01*f,-.024)],rng.uniform(.006,.009),[(r.i('head'),0)],H,'hair',.5,5,9,(0,1.64,0),.03)
    for i in range(18):
        s=1 if i%2 else -1;f=rng.random();p=V(s*(.014+.030*f),1.7115+.003*f,.087-.014*f);strand(m,p,[p+V(s*.008,.004,.006),p+V(s*.020,.002,.002)],.0045,[(r.i('head'),0)],H,'hair',.6,4,6,(0,1.7,0),.03)
    if OPT.get('weapon'): return m,{}
    # 阔剑
    blade(m,'handR',hc,.10,1.06,.044,.0085,(.55,.57,.62),gold,.24);m.box('metal',hc+V(0,0,.088),(.125,.016,.016),'handR',gold,R=np.stack([V(0,1,0),V(1,0,0),V(0,0,1)],1)@np.eye(3) if 0 else np.array([[0,1,0],[1,0,0],[0,0,1.]]),bev=.5)
    G=dict(hr=(-.035,1.085,.42),wr=(.0,-1,.10),er=(-1,0,-.35),hl=(.035,1.165,.41),wl=(0,-1,.1),el=(1,0,-.35))
    I=dict(hip=(0,-.022,0),hipr=(0,0,0),spine=(4,0,0),chest=(5,0,0),neck=(4,0,0),head=(1,0,0),fl=(.19,.088,.05),fr=(-.19,.088,.0),tl=(.45,0,1),tr=(-.45,0,1),kl=(.35,0,1),kr=(-.35,0,1),**G)
    def J(**k):return {**I,**k}
    idle=[(0,I),(1.4,J(hip=(0,-.014,0),spine=(1,0,0),chest=(0,0,0),head=(5,3,0))),(2.8,J(hip=(.004,-.023,0),spine=(4,-1,0),chest=(5,0,0),head=(1,5,0))),(4.2,J(hip=(.003,-.014,0),spine=(1,-1,0),chest=(0,0,0),head=(5,1,0))),(5.6,I)]
    play=[(0,I),(.2,J(hipr=(0,-8,0),chest=(8,-14,0),hl=(.24,1.20,.26),wl=(0,0,1),el=(1,0,-.5))),(.40,J(hipr=(0,10,0),chest=(6,16,0),head=(2,-14,0),hip=(0,-.03,.05),hl=(.22,1.47,.62),wl=(-.6,.5,.2),el=(1,-.4,-.1),hr=(-.08,1.08,.42))),(.68,J(hipr=(0,9,0),chest=(6,15,0),head=(2,-13,0),hip=(0,-.03,.05),hl=(.22,1.46,.61),wl=(-.6,.5,.2),el=(1,-.4,-.1),hr=(-.08,1.08,.42))),(1.25,I)]
    W=J(hip=(-.04,-.06,-.08),hipr=(0,-32,0),spine=(-4,-14,0),chest=(-6,-20,0),head=(4,40,0),hr=(-.32,1.62,-.02),wr=(-.25,.75,-.75),er=(-1,-.3,-.2),hl=(-.18,1.54,.10),wl=(-.25,.75,-.75),el=(.6,-.8,.3),fr=(-.22,.088,-.26));Z=J(hip=(.05,-.17,.22),hipr=(12,26,0),spine=(16,12,0),chest=(12,20,0),head=(-20,-30,0),hr=(.16,.88,.62),wr=(.72,-.45,.55),er=(-1,-.2,-.2),hl=(.26,.95,.52),wl=(.72,-.45,.55),el=(1,.1,-.6),fl=(.22,.088,.48),fr=(-.24,.088,-.30),tr=(-.8,0,.7))
    slash=[(0,I),(.28,W),(.38,W),(.49,Z),(.80,Z),(1.5,I)]
    hit=[(0,I),(.09,J(hip=(0,-.04,-.07),spine=(-6,0,0),chest=(-7,6,0),head=(14,8,0))),(.28,J(hip=(0,-.07,-.03),spine=(12,0,0),chest=(12,3,0),head=(-6,3,0))),(.95,I)]
    U=J(hip=(0,.0,-.02),spine=(-6,0,0),chest=(-10,0,0),head=(-4,0,0),hr=(-.10,1.88,.10),wr=(0,1,-.25),er=(-1,0,.1),hl=(.06,1.80,.12),wl=(0,1,-.25),el=(1,0,.1));T=J(hip=(0,-.26,.12),hipr=(16,0,0),spine=(20,0,0),chest=(18,0,0),head=(-26,0,0),hr=(-.035,.78,.62),wr=(0,-.60,.80),hl=(.035,.87,.56),wl=(0,-.60,.80),fl=(.24,.088,.40),fr=(-.24,.088,-.24))
    skill=[(0,I),(.36,U),(.72,{**U,'hip':(0,.01,-.03)}),(.86,T),(1.35,T),(2.1,I)]
    return m,dict(idle=clip(r,idle,True),play=clip(r,play),slash=clip(r,slash),hit=clip(r,hit),skill=clip(r,skill))
def build(who): return {'剑姬':swordswoman,'术师':astrologer,'白狮':general}[who]()
