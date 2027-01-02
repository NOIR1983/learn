"""三渲二版三位主将。体型和剪影参考制作人给的概念图，不照抄：
赤羽把衣摆做成层叠红羽，去掉红日和武士刀鞘；星轨背后加大星环，正面也认得出；白狮基本保留。"""
import numpy as np
from 雕像 import *
from 人物 import X,cr,base,hand,ring,band,sheet,chains,strand,scalp,blade,swordswoman,astrologer
from 动作 import clip
import 人物
rng=np.random.default_rng(11)
C=lambda h:tuple(((int(h[i:i+2],16)/255)**2.2) for i in(0,2,4))
def face(m,skin,male=False):
    """脸只做大形，眼眉嘴由着色器画"""
    F=Field();a=lambda *x,**k:F.add('head',*x,**k);w=1.08 if male else 1
    a(ell((0,1.722,-.010),(.084*w,.092,.097)));a(ell((0,1.675,.030),(.066*w,.062,.062)),.03)
    a(cone((0,1.603 if not male else 1.596,.066),(0,1.64,.045),.0095 if not male else .019,.040*w),.035)
    for s in(1,-1):
        a(cone((s*.050*w,1.652,.018),(s*.012*w,1.606,.058),.022*w,.012 if not male else .019),.025);a(cone((s*.083*w,1.672,-.004),(s*.089*w,1.698,-.012),.006,.011,(.5,1,1)),.008)
    a(cone((0,1.672,.090),(0,1.654,.1015),.004,.0035 if not male else .0055),.014)
    k=1.32 if male else .86;F.add('neck',cone((0,1.47,-.020),(0,1.63,-.008),.050*k,.045*k),.022)
    m.field('face',F,(-.12,1.46,-.13),(.12,1.83,.13),.0045,skin,12000)
def cap(m,col,r=(.094,.100,.107),cut=(0,1.655,.090),cr_=(.074,.083,.080)):
    F=Field().add('head',ell((0,1.728,-.016),r));F.add('head',ell((0,1.675,-.045),(.083,.070,.070)),.03);F.add('head',ell(cut,cr_),.012,True);m.field('hair',F,(-.13,1.56,-.17),(.13,1.86,.12),.006,col,5000)
def lock(m,path,w,bones,col,flat=.42,n=16,nor=None,tip=.02,full=.35):
    """一大束头发：中段最宽，收尖"""
    P=cr(path,n);u=np.linspace(0,1,n);r=w*np.clip(np.sin(np.clip(u/full,0,1)*X/2*.75+.38),0,1)*np.clip((1-u)/(1-full),0,1)**.62;r=np.maximum(r,w*tip);up=nrm(P-V(0,1.69,-.02)) if nor is None else np.broadcast_to(nor,P.shape)
    k=np.array([b[1] for b in bones]);x=np.interp(u,k,np.arange(len(k))) if len(k)>1 else np.zeros(n);i=np.floor(x).astype(int);f=x-i;ids=np.array([b[0] for b in bones]);J=np.stack([ids[i],ids[np.minimum(i+1,len(ids)-1)]],1)
    m.tube('hair',P,r,(J,np.stack([1-f,f],1)),col,flat,up,10)
R0PT=lambda:人物.OPT.get('weapon')
GRIP=lambda d:bool(人物.OPT.get('grip',d))
def limbs(m,F,sk,g=1,arms='LR',legs=False,mus=0):
    r=m.r
    for q in arms:
        s=1 if q=='L' else -1;A,E,H=r['arm'+q],r['fore'+q],r['hand'+q];d=nrm(H-A)
        F.add('arm'+q,ell(A+V(s*.002,-.004,0),(.050*g,.056*g,.050*g)),.03);F.add('arm'+q,cone(A,E,.043*g,.034*g),.03);F.add('fore'+q,cone(E,H-d*.005,.034*g,.024*g),.02);F.add('fore'+q,ell(E+d*.07,(.036*g,.055*g,.036*g)),.03);F.add('chest',cone((s*.05,1.475,-.02),A+V(0,.004,0),.030*g,.038*g),.04)
        if mus:F.add('arm'+q,ell(A+d*.12+V(0,0,.018),(.046*g,.075*g,.040*g)),.025);F.add('arm'+q,ell(A+V(s*.012,.004,0),(.064*g,.060*g,.062*g)),.02)
def torso(m,F,b=1,waist=.86,bust=1):
    f=m.fem;F.add('chest',ell((0,1.330,0),(.138*b,.150,.095*b)));F.add('chest',cone((-m.sh*.70,1.435,-.014),(m.sh*.70,1.435,-.014),.052*b,.052*b,(1,.85,.9)),.05)
    if f:
        for s in(1,-1):F.add('chest',ell((s*.055,1.322,.066),(.055*bust,.054,.050)),.035)
    else:
        for s in(1,-1):F.add('chest',ell((s*.082,1.375,.070),(.092,.066,.050)),.03);F.add('chest',ell((s*.135,1.30,-.02),(.07,.13,.07)),.04)
    F.add('spine',ell((0,1.14,.002),(.112*b*waist,.15,.082*b*waist)),.05);F.add('hips',ell((0,.985,-.006),(.150*b*(1 if f else .95),.110,.108*b)),.05)
def legs(m,F,g=1):
    r=m.r;F.add('hips',ell((0,.975,-.008),(.146*m.bulk,.095,.106*m.bulk)))
    for q in'LR':
        L,S,T=r['leg'+q],r['shin'+q],r['foot'+q];F.add('leg'+q,cone(L,S,.084*g,.047*g),.03);F.add('shin'+q,cone(S,T,.046*g,.030*g),.02);F.add('shin'+q,ell(S+V(0,-.13,-.016),(.050*g,.10,.052*g)),.03)
def shoes(m,col,sole,top=.24,g=1,heel=False):
    B=Field();Z=Field()
    for q in'LR':
        x=m.r['foot'+q][0];B.add('shin'+q,cone((x,top,-.012),(x,.10,-.014),.046*g,.040*g));B.add('foot'+q,cone((x,.070,-.03),(x,.046,.105),.038*g,.028*g),.03);B.add('foot'+q,ell((x,.040,.125),(.036*g,.026*g,.045*g)),.02);B.add('shin'+q,cone((x,top-.006,-.012),(x,top+.004,-.012),.051*g,.051*g),.004)
        Z.add('foot'+q,ell((x,.014,.095),(.041*g,.014,.082*g)));Z.add('foot'+q,cone((x,.034,-.045),(x,.006,-.047),.030*g,.024*g if not heel else .009),.006)
    m.field('cloth',B,(-.24,.0,-.12),(.24,top+.07,.2),.0065,col,7000);m.field('cloth',Z,(-.24,-.012,-.12),(.24,.09,.2),.006,sole,3000)
def cuffs(m,q,a,b,r0,r1,col,mat='cloth',n=14,wrap=0):
    A,B=m.r['fore'+q],m.r['hand'+q];d=nrm(B-A);e1=nrm(np.cross(d,V(0,0,1)));e2=np.cross(d,e1);t=np.linspace(0,2*X,28);k=np.linspace(0,1,n);L=np.linalg.norm(B-A)
    P=np.stack([A+d*L*(a+(b-a)*u)+(np.cos(t)[:,None]*e1+np.sin(t)[:,None]*e2)*(r0+(r1-r0)*u+wrap*(i%2)) for i,u in enumerate(k)]);w=(np.full(P.shape[:2]+(1,),m.r.i('fore'+q)),np.ones(P.shape[:2]+(1,)));m.grid(mat,P,w,col);return P,w
def trail(m,pre,p0,dirs,w,n,par,col,tip=None,rows=26,line=None,wide=1.5,nor=(0,0,-1)):
    """一条飘带或燕尾：中线 p0+dirs，宽 w→尖"""
    path=cr([p0]+[V(*p0)+V(*d) for d in dirs],rows)
    for j in range(n):m.r.add(f'spring_{pre}_{j}',path[int((rows-1)*j/n)],par if j==0 else f'spring_{pre}_{j-1}')
    u=np.linspace(0,1,rows);ww=w*(np.interp(u,[0,.55,.86,1],[.62,wide,wide*.72,.03]));sd=nrm(np.cross(np.gradient(path,axis=0),V(*nor)));v=np.linspace(-1,1,13);P=path[:,None]+sd[:,None]*(ww[:,None]*v[None])[...,None]+V(*nor)*(-.018*np.cos(v*X*1.5)*np.minimum(u*3,1)[:,None])[...,None]
    y=u*n-.5;j0=np.clip(np.floor(y).astype(int),-1,n-1);fy=np.clip(y-j0,0,1);b=lambda j:np.array([m.r.i(par) if x<0 else m.r.i(f'spring_{pre}_{min(x,n-1)}') for x in j]);J=np.stack([b(j0),b(j0+1)],1);W=np.stack([1-fy,fy],1)
    c=np.array(col)*np.ones((rows,13,1))
    if tip is not None:m2=(u[:,None]+.10*np.abs(v)[None]*-1>.76);c=np.where(m2[...,None],np.array(tip),c)
    m.grid('cloth',P,(np.repeat(J[:,None],13,1),np.repeat(W[:,None],13,1)),c.reshape(-1,3),line=line)
# ================= 赤羽 =================
def akaha():
    r,m=base(.150,.92,True);sk=C('f0cdb6');white=C('efe9e2');blk=C('26262c');red=C('e8402a');dred=C('a01c22');navy=C('232a44');org=C('ea6a20');gold=C('c79a4a')
    face(m,sk);W=R0PT();S0=Field();S0.add('chest',cone((-.10,1.445,-.014),(.10,1.445,-.014),.044,.044,(1,.85,.9)));limbs(m,S0,sk,.92);m.field('skin',S0,(-.5,.95,-.17),(.5,1.52,.17),.0075,sk,11000)
    hc,hd,_=hand(m,'R',sk,True,'skin');hand(m,'L',sk,GRIP(False),'skin');L=Field();legs(m,L,.92);m.field('cloth',L,(-.22,.08,-.17),(.22,1.08,.17),.008,C('2b2b33'),9000);shoes(m,blk,red,.26,.95)
    # 白上衣：无右袖，交领，前后短摆
    T=Field();torso(m,T,.99,.95);T.add('chest',cone((.05,1.472,-.02),(.150,1.452,-.012),.040,.046),.04);T.add('armL',ell(r['armL'],(.055,.058,.055)),.03);T.add('neck',cone((0,1.50,0),(0,1.62,.03),.050,.075),.012,True);T.add('chest',cone((-.004,1.47,.12),(0,1.38,.16),.035,.012),.01,True);T.add('armR',ell(r['armR']+V(-.012,-.012,0),(.056,.085,.075)),.01,True);T.add('hips',cone((-.3,.94,0),(.3,.94,0),.045,.045),.005,True)
    m.field('cloth',T,(-.22,.90,-.17),(.24,1.54,.18),.0062,white,15000)
    for pts,c in (([(-.075,1.50,-.01),(-.058,1.46,.07),(-.018,1.40,.2),(.045,1.30,.2),(.085,1.18,.2)],white),([(.075,1.50,-.01),(.058,1.46,.07),(.018,1.40,.2),(-.03,1.33,.2)],white)):band(m,T,pts,.017,'cloth',c,.004,flat=.28)
    N=Field().add('neck',cone((0,1.475,-.018),(0,1.535,-.014),.060,.049));N.add('chest',cone((0,1.47,.03),(0,1.40,.085),.03,.012),.02);m.field('cloth',N,(-.09,1.36,-.10),(.09,1.60,.13),.0055,blk,3000)
    t=np.linspace(0,2*X,48);w1=lambda y,rx,rz,b,c,rad,fl=.3:m.tube('cloth',np.stack([np.sin(t)*rx,y+0*t,np.cos(t)*rz],1),rad,m.one(b,48),c,fl,np.stack([np.sin(t),0*t,np.cos(t)],1),10)
    O=Field().add('spine',cone((0,1.085,.002),(0,1.165,.002),.112,.110,(1,1,.80)));m.field('cloth',O,(-.15,.96,-.14),(.15,1.29,.14),.0065,blk,4000);O=None
    for y,k in((1.112,.0065),(1.130,.0065)):w1(y,.122,.099,'spine',org,k,1)
    for a in(-.9,.9,2.5,-2.5):m.tube('cloth',cr([(0,1.12,.105),(np.sin(a)*.035,1.12+np.cos(a)*.030,.118),(np.sin(a)*(.055 if abs(a)<2 else .032),1.12+np.cos(a)*(.028 if abs(a)<2 else .085),.112)],10),np.linspace(.006,.011,10),m.one('spine',10),org,.5)
    sheet(m,'tuna',np.linspace(-.55,1.75,4),1.075,lambda u:(.118+.095*u,.096+.10*u),.27,2,'hips','cloth',white,-.55,1.75,.007,7,0,nu=16,nv=44,torn=0,seed=2,hem=.0)
    sheet(m,'tunb',np.linspace(-1.9,-.25,3),1.072,lambda u:(.115+.090*u,.093+.09*u),.23,2,'hips','cloth',white,-1.9,-.25,.007,7,0,nu=16,nv=36,seed=4,hem=.0);sheet(m,'tunc',np.linspace(1.8,2*X-1.95,4),1.075,lambda u:(.118+.09*u,.096+.09*u),.22,2,'hips','cloth',white,1.8,2*X-1.95,.006,7,0,nu=14,nv=44,seed=5,hem=0)
    for q,s in(('L',1),('R',-1)): # 百褶短裤
        Q=r['leg'+q];tt=np.linspace(0,2*X,61);U=np.linspace(0,1,10);P=np.stack([np.stack([Q[0]*(1-.0*u)+np.cos(tt)*(.088+.030*u)*(1+.05*np.sign(np.sin(tt*12))),.965-.235*u+0*tt,-.004+np.sin(tt)*(.100+.026*u)*(1+.05*np.sign(np.sin(tt*12)))],1) for u in U]);w=(np.stack([np.full(P.shape[:2],r.i('leg'+q)),np.full(P.shape[:2],r.i('hips'))],-1),np.stack([np.repeat(np.clip(U*1.4,0,1)[:,None],61,1),1-np.repeat(np.clip(U*1.4,0,1)[:,None],61,1)],-1));m.grid('cloth',P,w,C('2f2f38'),line=C('141418'))
    # 左宽袖：墨刷和红日
    A,E,H=r['armL'],r['foreL'],r['handL'];d=nrm(H-A);e1=nrm(V(.854,.52,0));e2=V(0,0,1);tt=np.linspace(0,2*X,72);U=np.linspace(0,1,40);ln=np.linalg.norm(H-A)*.90
    for j in range(3):r.add(f'spring_sleeve_{j}',E+d*.05*j-e1*(.03+.05*j),'foreL' if j==0 else f'spring_sleeve_{j-1}')
    P=np.stack([A+d*(ln*u-.01)+(np.cos(tt)[:,None]*e1*(np.where(np.cos(tt)>0,.058+.012*u,.056+.165*u**1.7))[:,None]+np.sin(tt)[:,None]*e2*(.058+.030*u)) for u in U]);lo=np.clip(-np.cos(tt),0,1)[None]*U[:,None];fa=np.clip((U*ln-.22)/.08,0,1)[:,None]*np.ones((1,72));w=(np.stack([np.full(P.shape[:2],r.i(b)) for b in('armL','foreL','spring_sleeve_1')],-1),np.stack([1-fa,fa*(1-lo*.8),fa*lo*.8],-1))
    yy=U[:,None]*ln;ang=np.arctan2(np.sin(tt),np.cos(tt))[None];col=np.array(white)*np.ones((40,72,1));st=np.abs(yy-.30-.035*np.sin(ang*1.0+.5))<.017*(1+.6*np.sin(ang*9+yy*90));st|=np.abs(yy-.345-.03*np.sin(ang+.2))<.007*(1+np.sin(ang*13));col[st]=blk
    edge=(U[:,None]>.93)*np.ones((1,72))>0;col[edge]=red;m.grid('cloth',P,w,col.reshape(-1,3),line=C('d8cfc8'))
    cuffs(m,'R',.22,1.02,.040,.029,blk,wrap=.0025,n=18);cuffs(m,'R',.96,1.10,.034,.036,red,n=4)
    # 燕尾：前后各一对
    # 赤羽：七片羽毛分三层，中间长、两侧短，羽尖发黑
    for k,(an,l,w) in enumerate(((X,.86,.070),(X-.42,.80,.066),(X+.42,.80,.066),(X-.86,.66,.060),(X+.86,.66,.060),(X-1.26,.50,.052),(X+1.26,.50,.052))):
        o=V(np.sin(an),0,np.cos(an));p=V(o[0]*.115,1.085,o[2]*.095);trail(m,f'tail{k}',p,[o*.09+V(0,-l*.32,0),o*.20+V(0,-l*.68,0),o*.34+V(0,-l,0)],w,4,'hips',red if k%2==0 else C('d2321f'),blk,rows=80,line=dred,nor=o,wide=1.35)
        q=cr([p,p+o*.09+V(0,-l*.32,0),p+o*.20+V(0,-l*.68,0),p+o*.34+V(0,-l,0)],30)+o*.022;y=np.linspace(0,4,30)-.5;j=np.clip(np.floor(y).astype(int),-1,3);f=np.clip(y-j,0,1);bb=lambda a:r.i('hips') if a<0 else r.i(f'spring_tail{k}_{min(a,3)}');m.tube('cloth',q,np.linspace(.0045,.001,30),(np.array([[bb(a),bb(a+1)] for a in j]),np.stack([1-f,f],1)),C('ffd9a8'),.6,o,6)
    # 刀鞘与刀
    if not W:
     blade(m,'handR',hc,.075,.86,.0200,.0035,C('dfe6f0'),gold,.20);tt=np.linspace(0,2*X,24);m.tube('metal',np.stack([hc[0]+np.cos(tt)*.030,hc[1]+np.sin(tt)*.030,hc[2]+.076+0*tt],1),.006,m.one('handR',24),gold)
     for k in range(4):
        for g in(1,-1):m.tube('cloth',cr([hc+V(0,0,.076),hc+V(0,g*(.040+.012*k),.070-.030*k),hc+V(0,g*(.070+.010*k),.030-.050*k)],10),.013*np.sin(np.linspace(.6,X,10))+.0008,m.one('handR',10),red if k%2 else blk,.3,(1,0,0))
    # 短发：外黑内红
    cap(m,navy,cut=(0,1.660,.095));hb=[(r.i('head'),0)]
    for n,p in(('hl',(.088,1.69,.0)),('hr',(-.088,1.69,.0)),('hm',(0,1.69,-.10))):r.add(f'spring_{n}_0',V(*p),'head');r.add(f'spring_{n}_1',V(*p)+V(0,-.06,0),f'spring_{n}_0')
    bn=lambda a:[(r.i('head'),0),(r.i('head'),.45),(r.i('spring_'+('hl' if np.sin(a)>.4 else 'hr' if np.sin(a)<-.4 else 'hm')+'_0'),.8),(r.i('spring_'+('hl' if np.sin(a)>.4 else 'hr' if np.sin(a)<-.4 else 'hm')+'_1'),1)]
    for k,(ly,rr,c,w) in enumerate(((1.555,.80,red,.030),(1.585,.96,navy,.036))):
        for i in range(19):
            a=.95+(2*X-1.9)*i/18;s,c0=np.sin(a),np.cos(a);j=.018*((i*7)%3-1);lock(m,[V(s*.050,1.812,c0*.055-.016),V(s*.099*rr,1.752,c0*.110*rr-.016),V(s*.108*rr,1.67,c0*.116*rr-.016),V(s*.100*rr,ly+j+.01*(c0>.1),c0*.106*rr-.012)],w,bn(a),c)
    # 斜刘海：盖右额，露左眼
    for x0,q,w in((.018,[(-.010,1.795,.088),(-.052,1.748,.105),(-.080,1.690,.088),(-.084,1.625,.062)],.034),(.020,[(-.002,1.790,.094),(-.030,1.742,.113),(-.052,1.700,.106),(-.062,1.665,.093)],.029),(.022,[(.008,1.788,.095),(-.008,1.742,.116),(-.024,1.706,.112)],.022),(.026,[(.034,1.790,.086),(.056,1.750,.098),(.070,1.712,.088)],.024),(.028,[(.052,1.785,.070),(.082,1.735,.078),(.093,1.665,.055),(.088,1.600,.040)],.027),(-.01,[(-.050,1.795,.066),(-.088,1.735,.068),(-.098,1.66,.046),(-.090,1.585,.036)],.030)):lock(m,[V(x0,1.822,.035)]+[V(*z) for z in q],w,hb,navy)
    for k in range(4):m.tube('cloth',cr([(.080,1.745,-.020),(.115+.012*k,1.775+.026*k,-.070-.010*k),(.130+.020*k,1.800+.045*k,-.150-.030*k)],14),(.017-.001*k)*np.sin(np.linspace(.35,X,14))+.0008,m.one('head',14),(red,C('d2321f'),blk,red)[k],.22,(1,.2,.3))
    m.box('metal',(.090,1.750,-.022),(.012,)*3,'head',gold,bev=.9)
    _,cl=swordswoman();return m,cl
# ================= 星轨 =================
def hoshi():
    r,m=base(.150,.92,True);sk=C('b98566');nv=C('2d2850');lav=C('9c86cf');sil=C('dcd4e4');gold=C('c9a25c');gem=C('2c30b4')
    face(m,sk);W=R0PT();S0=Field();S0.add('chest',cone((-.10,1.445,-.014),(.10,1.445,-.014),.044,.044,(1,.85,.9)));limbs(m,S0,sk,.90);L=Field();legs(m,L,.92);m.field('skin',S0,(-.5,1.0,-.17),(.5,1.52,.17),.0075,sk,11000);m.field('cloth',L,(-.22,.08,-.17),(.22,1.08,.17),.008,C('2b2648'),8000);shoes(m,nv,gold,.24,.86,True)
    hc,hd,_=hand(m,'R',nv,GRIP(False),'cloth');hand(m,'L',nv,False,'cloth')
    for q in'LR':
        A,E,H=r['arm'+q],r['fore'+q],r['hand'+q];d=nrm(H-A);G=Field();G.add('arm'+q,cone(E-d*.075,E,.046,.042));G.add('fore'+q,cone(E,H+d*.01,.042,.030),.02);G.add('fore'+q,ell(E+d*.07,(.042,.062,.042)),.03);G.add('arm'+q,cone(E-d*.085,E-d*.080,.052,.052),.003);m.field('cloth',G,np.minimum(E-d*.1,H)-.07,np.maximum(E-d*.1,H)+.07,.0065,nv,5000)
    D=Field();torso(m,D,.97,.95,1.04)
    for s in(1,-1):D.add('chest',cone((s*.165,1.54,0),(s*.150,1.40,0),.066,.030,(1,1,1.7)),.02,True)
    D.add('neck',cone((0,1.45,-.016),(0,1.545,-.012),.062,.050),.025);m.field('cloth',D,(-.2,.88,-.16),(.2,1.60,.17),.0062,nv,14000);m.tube('metal',np.stack([np.sin(t:=np.linspace(0,2*X,40))*.052,1.548+0*t,np.cos(t)*.052-.012],1),.0035,m.one('neck',40),gold)
    # 高开衩长裙：左右两片，淡紫里衬，金线
    Rf=lambda u:(.146+.20*u**1.15,.112+.23*u**1.15)
    for k,(a0,a1) in enumerate(((-1.02,1.02),(1.42,2*X-1.42))):
        P,w=sheet(m,'gown'+'ab'[k],np.linspace(a0,a1,5),1.03,Rf,.86,4,'hips','cloth',nv,a0,a1,.024,6,-.004,nu=34,nv=90,seed=6+k,hem=.03)
        j=28;m.tube('metal',P[j]+nrm(P[j]*[1,0,1])*.004,.0045,(w[0][j],w[1][j]),gold);g=P[j][62 if k==0 else 45];m.box('eye',g+nrm(g*[1,0,1])*.008,(.019,.019,.012),'hips',gem,bev=.95) if 0 else m.tube('eye',[g*[1.02,1,1.02],g*[1.05,1,1.05]],[.020,.014],(w[0][j][[62 if k==0 else 45]*2],w[1][j][[62 if k==0 else 45]*2]),gem,sides=14)
    for s in(1,-1):sheet(m,'lin'+('a' if s>0 else 'b'),np.linspace(s*X/2-.42,s*X/2+.42,3),1.01,lambda u:(.128+.17*u,.10+.20*u),.80,3,'hips','cloth',lav,s*X/2-.42,s*X/2+.42,.012,6,-.004,nu=22,nv=30,seed=14)
    # 斜披肩带绕胯
    t=np.linspace(0,2*X,70);w0=(np.full((70,1),r.i('hips')),np.ones((70,1)))
    for k in range(4):m.tube('cloth',np.stack([np.sin(t)*(.163+.004*k),1.025+.055*np.sin(t+.3)-.034*k+.012*k*np.cos(t),np.cos(t)*(.128+.006*k)-.004],1),.024,w0,np.array(lav)*(1-.10*(k%2)),.55,np.stack([np.sin(t),0*t,np.cos(t)],1),10)
    trail(m,'sash',V(-.155,.99,.02),[(-.05,-.22,.01),(-.10,-.46,-.02),(-.14,-.70,-.05)],.060,4,'hips',lav,rows=26,line=C('75609f'),nor=(-1,0,.25))
    # 分节长辫
    cap(m,sil,cut=(0,1.660,.098),cr_=(.070,.084,.080));hb=[(r.i('head'),0)];pts=[V(0,1.70,-.13),V(0,1.56,-.175),V(0,1.36,-.205),V(0,1.15,-.215),V(0,.94,-.21),V(0,.62,-.20)]
    for j in range(5):r.add(f'spring_h_{j}',pts[j],'head' if j==0 else f'spring_h_{j-1}')
    for j in range(5):
        a,b=pts[j],pts[j+1];n=22;u=np.linspace(0,1,n);R0=(.064,.074,.078,.072,.050)[j];rad=np.maximum(R0*np.sin(X*np.clip(u*.94+.03,0,1))**.55,.017) if j<4 else np.maximum(R0*np.interp(u,[0,.06,.25,1],[.35,.75,1,.0]),.0015);th=np.linspace(0,2*X,40,endpoint=False);P=(a+(b-a)*u[:,None])[:,None]+(np.stack([np.cos(th),0*th,np.sin(th)*.92],1)[None]*(1+.07*np.abs(np.sin(th*4))[None]-.03)[...,None])*rad[:,None,None]
        c=np.array(sil)*np.ones((n,40,1));
        if j==4:c=c*(1-np.clip((u-.45)/.3,0,1))[:,None,None]+np.array(gem)*np.clip((u-.45)/.3,0,1)[:,None,None]
        i=r.i(f'spring_h_{j}');m.grid('hair',P,(np.full((n,40,1),i),np.ones((n,40,1))),c.reshape(-1,3),True);t=np.linspace(0,2*X,24);m.tube('metal',np.stack([np.sin(t)*.024,b[1]+0*t,b[2]+np.cos(t)*.024],1),.0095,m.one(f'spring_h_{min(j+1,4)}',24),gold) if j<4 else None
    # 中分刘海、脸侧大波
    for s in(1,-1):
        for q,w in(([(.030,1.806,.080),(.066,1.775,.098),(.092,1.722,.080),(.100,1.680,.052)],.036),([(.020,1.800,.090),(.046,1.768,.108),(.074,1.736,.102),(.100,1.728,.080)],.022),([(.055,1.800,.050),(.098,1.745,.052),(.112,1.670,.030),(.092,1.600,.034),(.104,1.560,.040)],.034),([(.060,1.790,.0),(.104,1.735,-.02),(.100,1.665,-.055),(.040,1.655,-.125)],.044),([(.045,1.815,-.04),(.086,1.780,-.075),(.075,1.720,-.115),(.018,1.690,-.135)],.044)):lock(m,[V(s*.006,1.826,.040)]+[V(s*a,b,c) for a,b,c in q],w,hb,sil,flat=.5)
        m.tube('metal',[(s*.092,1.655,-.004),(s*.094,1.60,-.002),(s*.094,1.565,0)],[.0025,.0065,.001],m.one('head',3),gold)
    # 腕上金环和浮空星环
    A,B=r['foreL'],r['handL'];d=nrm(B-A);c=A+d*.13;e1=nrm(np.cross(d,V(.2,.4,1)));e2=nrm(np.cross(d,e1));t=np.linspace(0,2*X,40);tl=nrm(e2+d*.35);m.tube('metal',c+(np.cos(t)[:,None]*e1+np.sin(t)[:,None]*tl)*.088,.0065,m.one('foreL',40),gold);m.tube('eye',[c+e1*.074,c+e1*.088,c+e1*.102],[.006,.017,.006],m.one('foreL',3),gem,sides=14)
    if not W:
        r.add('orbit',(.52,1.28,.20),'chest');O=r['orbit']
        for k,(R0,ax) in enumerate(((.17,(0,0,1)),(.13,(1,.3,.2)))):
            r.add(f'orbit_{k}',O,'orbit');e=nrm(V(*ax));a=nrm(np.cross(e,V(.3,.8,.5)));b=np.cross(e,a);q=O+(np.cos(t)[:,None]*a+np.sin(t)[:,None]*b)*R0;m.tube('metal',q,.0065,m.one(f'orbit_{k}',40),gold,.6,q-O)
            for j in range(3):p=O+(np.cos(j*2.1+k)*a+np.sin(j*2.1+k)*b)*R0;m.box('glow',p,(.012,)*3,f'orbit_{k}',C('8f9dff'),bev=.95)
        m.box('glow',O,(.026,)*3,'orbit',C('aab4ff'),bev=.98)
    # 背后大星环：正面看就是她的标记
    if W:return m,{}
    r.add('orbit_2',(0,1.50,-.24),'chest');O=r['orbit_2'];t=np.linspace(0,2*X,90);u3=np.stack([np.cos(t),np.sin(t),0*t],1)
    for R0,k in((.44,.0085),(.405,.004)):m.tube('metal',O+u3*R0,k,m.one('orbit_2',90),gold,.6,u3)
    for k in range(12):a=k*X/6;d=V(np.cos(a),np.sin(a),0);L=.085 if k%3==0 else .04;m.tube('metal',[O+d*.43,O+d*(.44+L*.35),O+d*(.44+L)],[.004,.013 if k%3==0 else .008,.0006],m.one('orbit_2',3),gold,.5,(0,0,1));k%3==0 and m.box('glow',O+d*.422,(.017,)*3,'orbit_2',C('8f9dff'),bev=.95)
    _,cl=astrologer();return m,cl
# ================= 白狮 =================
def shiro():
    r,m=base(.212,1.20,False);sk=C('d9a077');blk=C('2b2a30');bone=C('ece5da');grn=C('235c41');dgr=C('174330');gold=C('8a6a3c');hw=C('e6e3e8')
    face(m,sk,True);S0=Field();limbs(m,S0,sk,1.38,mus=1);S0.add('chest',cone((-.12,1.44,-.015),(.12,1.44,-.015),.06,.06));m.field('skin',S0,(-.6,.95,-.18),(.6,1.56,.18),.0085,sk,12000)
    hand(m,'R',sk,True,'skin');hand(m,'L',bone,True,'cloth')
    T=Field();torso(m,T,1.24,.98);T.add('neck',cone((0,1.45,-.016),(0,1.565,-.010),.082,.066),.03)
    for s in(1,-1):T.add('chest',cone((s*.262,1.56,0),(s*.236,1.35,0),.050,.040,(1,1,2.2)),.015,True)
    m.field('cloth',T,(-.27,.92,-.2),(.27,1.62,.22),.0062,blk,20000)
    # 灯笼裤、护胫、靴
    for q,s in(('L',1),('R',-1)):
        L,K=r['leg'+q],r['shin'+q];tt=np.linspace(0,2*X,80);U=np.linspace(0,1,34);P=[]
        for u in U:
            y=1.035-.70*u;c=np.array([np.interp(y,[.088,.52,.945],[r['foot'+q][0],K[0],L[0]]),y,0]);R0=np.interp(u,[0,.15,.45,.78,.93,1],[.100,.122,.140,.150,.115,.066]);f=.010*np.sin(tt*9+np.sin(u*3))*np.sin(u*X)**.6;P.append(np.stack([c[0]+np.cos(tt)*(R0+f)+s*.018*np.sin(u*X),y+0*tt,np.sin(tt)*(R0*1.08+f)-.004],1))
        P=np.array(P);y=P[...,1];k=np.clip((y-.44)/.16,0,1);h=np.clip((y-.90)/.10,0,1);w=(np.stack([np.full(k.shape,r.i('leg'+q)),np.full(k.shape,r.i('shin'+q)),np.full(k.shape,r.i('hips'))],-1),np.stack([k*(1-h),1-k,h],-1));m.grid('cloth',P,w,C('302e35'),line=C('17161a'),thick=.004)
        x=r['foot'+q][0];G=Field().add('shin'+q,cone((x,.36,-.012),(x,.12,-.012),.062,.050));m.field('cloth',G,(x-.1,.05,-.1),(x+.1,.45,.1),.0085,blk,2500)
        U,A=np.meshgrid(np.linspace(0,1,12),np.linspace(-1.05,1.05,17),indexing='ij');R0=.073-.014*U;yy=.375-.26*U+.045*np.cos(A*1.5)*(U<.2)*(1-U*5)-.0*U;m.grid('cloth',np.stack([x+np.sin(A)*R0,yy,np.cos(A)*R0*1.12-.012+.012*np.cos(A*3)*(1-U)],-1),(np.full((12,17,1),r.i('shin'+q)),np.ones((12,17,1))),bone,thick=.012)
    shoes(m,blk,C('1a1a1e'),.14,1.28)
    # 腰带、方扣、后飘带
    t=np.linspace(0,2*X,60);w0=(np.full((60,1),r.i('hips')),np.ones((60,1)));u3=np.stack([np.sin(t),0*t,np.cos(t)],1)
    for y,c,k in((1.105,bone,.018),(1.078,grn,.024),(1.045,dgr,.022),(1.015,grn,.024),(.985,bone,.014)):m.tube('cloth',np.stack([np.sin(t)*(.172),y+.010*np.sin(t*2),np.cos(t)*.138-.002],1),k,w0,c,.6,u3,10)
    m.box('metal',(.03,1.045,.156),(.040,.038,.008),'hips',gold);m.box('cloth',(.03,1.045,.163),(.024,.022,.006),'hips',dgr)
    for s in(1,-1):trail(m,'sash'+('a' if s>0 else 'b'),V(s*.035,1.05,-.145),[(s*.05,-.24,-.07),(s*.09,-.46,-.11),(s*.12,-.70,-.15)],.062,4,'hips',grn,rows=26,line=dgr,wide=1.25,nor=(0,0,-1))
    for a in(-1.3,1.3):m.tube('cloth',cr([(0,1.05,-.15),(np.sin(a)*.06,1.05+np.cos(a)*.04,-.185),(np.sin(a)*.10,1.03,-.165)],10),np.linspace(.016,.026,10),m.one('hips',10),grn,.5)
    # 狮头肩甲
    S=r['armL']+V(.020,.030,0);F=Field();b='armL';F.add(b,ell(S,(.108,.092,.112)));F.add(b,cone(S+V(.045,.015,.050),S+V(.075,-.040,.130),.058,.036),.025);F.add(b,ell(S+V(.062,.040,.085),(.034,.022,.040)),.015);F.add(b,cone(S+V(.055,-.058,.050),S+V(.075,-.085,.105),.030,.022),.012);F.add(b,cone(S+V(-.05,-.05,.03),S+V(.12,-.07,.12),.010,.006),.004,True)
    m.field('cloth',F,S-.19,S+V(.2,.15,.22),.006,bone,9000)
    for k in range(5):
        a=.1+.42*k;p=S+V(-.045+.012*k,.058-.030*k,.02-.012*k)
        for z in(-.075,-.02,.035):m.tube('cloth',cr([p+V(0,.0,z),p+V(.052,.050-.012*k,z-.045),p+V(.105,.028-.034*k,z-.125)],12),.030*np.sin(np.linspace(.6,X,12))**.8+.001,m.one(b,12),bone,.45,(.4,1,.2),8)
    for k,(dy,R0) in enumerate(((-.085,.098),(-.140,.086))):
        U,A=np.meshgrid(np.linspace(0,1,8),np.linspace(-1.9,1.9,26),indexing='ij');d=nrm(r['foreL']-r['armL']);e1=nrm(V(.854,.52,0));P=r['armL']+d*(-dy+.05*U)[...,None]+(np.cos(A)[...,None]*e1+np.sin(A)[...,None]*V(0,0,1))*(R0-.012*U)[...,None];m.grid('cloth',P,(np.full((8,26,1),r.i(b)),np.ones((8,26,1))),bone,thick=.010)
    q=S+V(.079,.022,.118);m.tube('glow',cr([q+V(-.022,.004,-.012),q,q+V(.014,-.002,-.016)],6),[.001,.0055,.006,.0055,.004,.001],m.one(b,6),C('4fd39a'),.7)
    # 左重臂铠
    A,B=r['foreL'],r['handL'];d=nrm(B-A);e1=nrm(V(.854,.52,0));e2=V(0,0,1);tt=np.linspace(0,2*X,40);U=np.linspace(0,1,22);P=[]
    for u in U:R0=np.interp(u,[0,.12,.75,1],[.098,.092,.066,.074]);P.append(A+d*(-.035+.29*u)+(np.cos(tt)[:,None]*e1*(1+.28*np.clip(np.cos(tt),0,1)*(1-u))[:,None]+np.sin(tt)[:,None]*e2)*R0)
    P=np.array(P);c=np.array(bone)*np.ones((22,40,1));ph=(np.arctan2(np.sin(tt),np.cos(tt))[None]-(.95-1.2*U[:,None]));c[(np.abs(ph)<.24*np.sin(U*X)[:,None])]=grn;m.grid('cloth',P,(np.full((22,40,1),r.i('foreL')),np.ones((22,40,1))),c.reshape(-1,3),thick=.012,line=C('8f887c'));cuffs(m,'R',.30,1.03,.052,.040,blk,wrap=.003,n=16)
    # 乱发
    cap(m,hw,r=(.096,.102,.110),cut=(0,1.655,.100),cr_=(.078,.082,.082))
    for n,p in(('hm',(0,1.70,-.10)),('hl',(.09,1.70,-.04)),('hr',(-.09,1.70,-.04))):r.add(f'spring_{n}_0',V(*p),'head');r.add(f'spring_{n}_1',V(*p)+V(0,-.05,-.04),f'spring_{n}_0')
    for i in range(64):
        a=.70+(2*X-1.4)*((i*.618034)%1);e=-.75+2.0*((i+.5)/64);p=scalp(a,e,(.088,.090,.100));o=nrm(p-V(0,1.71,-.01));s,z=np.sin(a),np.cos(a);n='hl' if s>.45 else 'hr' if s<-.45 else 'hm';Lk=.8+.5*((i*.77)%1);lock(m,[p-o*.01,p+o*.034+V(0,.006,-.010),p+o*.062*Lk+V(s*.012,-.028,-.030*Lk),p+o*.080*Lk+V(s*.040,-.075*Lk+.050*(e>.95),-.050*Lk)],.030,[(r.i('head'),0),(r.i('head'),.5),(r.i(f'spring_{n}_0'),1)],hw)
    for q,w in(([(.022,1.835,.080),(-.010,1.790,.118),(-.034,1.735,.112),(-.040,1.690,.100)],.027),([(.040,1.830,.076),(.030,1.785,.118),(.012,1.735,.118),(.006,1.700,.108)],.023),([(.058,1.825,.066),(.070,1.775,.100),(.062,1.725,.100),(.050,1.698,.096)],.024),([(-.030,1.828,.074),(-.060,1.780,.098),(-.078,1.722,.088),(-.080,1.655,.066)],.028),([(.070,1.810,.040),(.102,1.755,.062),(.106,1.695,.050),(.096,1.630,.040)],.028),([(-.060,1.812,.036),(-.106,1.755,.050),(-.114,1.690,.034),(-.104,1.620,.026)],.029)):lock(m,[V(.015,1.822,.03)]+[V(*z) for z in q],w,[(r.i('head'),0)],hw)
    I=dict(hip=(0,-.055,0),hipr=(0,-18,0),spine=(4,-4,0),chest=(3,-8,0),head=(2,26,0),hl=(.40,1.02,.24),el=(1,-.2,-.6),wl=(.2,1,.4),hr=(-.36,.98,.14),er=(-1,-.1,-.8),wr=(-.1,1,.3),fl=(.20,.088,.17),fr=(-.22,.088,-.13),tl=(.30,0,1),tr=(-.75,0,.7),kl=(.3,0,1),kr=(-.5,0,1))
    J=lambda **k:{**I,**k}
    idle=[(0,I),(1.2,J(hip=(0,-.044,0),spine=(1,-4,0),chest=(-2,-8,0),head=(5,27,0),hl=(.41,1.045,.24),hr=(-.37,1.0,.14))),(2.4,J(hip=(.004,-.057,0),chest=(3,-7,0),head=(1,24,0))),(3.6,J(hip=(.002,-.045,0),spine=(1,-3,0),chest=(-2,-7,0),head=(5,25,0),hl=(.408,1.04,.245),hr=(-.37,1.0,.15))),(4.8,I)]
    play=[(0,I),(.18,J(chest=(6,-18,0),hr=(-.14,1.18,.26))),(.36,J(hipr=(0,8,0),chest=(4,16,0),head=(2,-8,0),hip=(0,-.08,.06),hr=(-.20,1.40,.64),wr=(.4,1,0),er=(-1,-.4,-.1),hl=(.46,1.0,.02))),(.64,J(hipr=(0,8,0),chest=(4,15,0),head=(2,-8,0),hip=(0,-.08,.06),hr=(-.20,1.39,.63),wr=(.4,1,0),er=(-1,-.4,-.1),hl=(.46,1.0,.02))),(1.15,I)]
    W=J(hip=(-.02,-.12,-.08),hipr=(0,28,0),spine=(4,10,0),chest=(4,22,0),head=(0,-36,0),hl=(.36,1.16,-.20),el=(1,.2,-1),wl=(0,1,0),hr=(-.10,1.36,.42),wr=(0,1,.2));Z=J(hip=(.02,-.20,.28),hipr=(12,-34,0),spine=(10,-14,0),chest=(6,-20,0),head=(-14,50,0),hl=(.10,1.30,.95),el=(1,-.3,-.2),wl=(.3,1,0),hr=(-.42,1.05,-.12),er=(-.8,.2,-1),fl=(.20,.088,.52),fr=(-.24,.088,-.36),tr=(-.8,0,.6))
    slash=[(0,I),(.24,W),(.32,W),(.41,Z),(.72,{**Z,'hl':(.10,1.29,.93)}),(1.3,I)]
    hit=[(0,I),(.09,J(hip=(0,-.08,-.10),spine=(-8,0,0),chest=(-10,-14,6),head=(16,20,0),hl=(.44,1.12,.16))),(.27,J(hip=(0,-.11,-.05),spine=(12,0,0),chest=(12,-6,0),head=(-4,16,0),hl=(.22,1.25,.34),hr=(-.20,1.22,.30))),(.9,I)]
    U=J(hip=(0,-.02,-.02),hipr=(0,14,0),spine=(-6,4,0),chest=(-10,10,0),head=(-2,-10,0),hl=(.30,1.92,.02),el=(1,0,-.4),wl=(0,.2,1),hr=(-.40,1.12,.22));D2=J(hip=(0,-.36,.16),hipr=(26,-12,0),spine=(20,-6,0),chest=(14,-8,0),head=(-34,18,0),hl=(.12,.52,.70),el=(1,.2,-.2),wl=(0,.3,1),hr=(-.46,1.0,-.12),er=(-.8,.3,-1),fl=(.26,.088,.36),fr=(-.26,.088,-.36),tr=(-.8,0,.6))
    skill=[(0,I),(.34,U),(.68,{**U,'hip':(0,-.005,-.03)}),(.82,D2),(1.3,D2),(2.0,I)]
    return m,dict(idle=clip(r,idle,True),play=clip(r,play),slash=clip(r,slash),hit=clip(r,hit),skill=clip(r,skill))
# 受压循环：沉腰、弓背、收肩、抬臂护身，呼吸比待机急
TENSE={'动漫赤羽':dict(hip=(-.03,-.13,-.05),hipr=(0,16,2),spine=(15,6,-2),chest=(14,8,-2),neck=(-4,0,0),head=(-16,-10,0),hr=(-.20,1.10,.30),wr=(.55,.75,.35),er=(-.9,-.3,-.5),hl=(.20,1.14,.26),el=(1,-.2,-.4),wl=(-.5,.7,.5),fl=(.21,.088,.20),fr=(-.20,.088,-.18),tl=(.5,0,1),tr=(-.6,0,1)),
 '动漫星轨':dict(hip=(.03,-.11,-.06),hipr=(0,-14,0),spine=(13,-5,2),chest=(13,-7,2),neck=(-3,0,0),head=(-15,10,0),hl=(.17,1.30,.34),el=(1,-.5,-.3),wl=(-.3,1,.1),hr=(-.17,1.16,.27),er=(-1,-.3,-.4),wr=(.4,.9,.2),fl=(.17,.088,.16),fr=(-.17,.088,-.18),tl=(.4,0,1),tr=(-.5,0,1)),
 '动漫白狮':dict(hip=(0,-.17,-.06),hipr=(0,-14,0),spine=(17,0,0),chest=(14,8,0),head=(-18,12,0),hl=(.20,1.24,.38),el=(1,-.3,-.2),wl=(-.2,1,.15),hr=(-.20,1.06,.36),er=(-1,-.2,-.5),wr=(.1,1,.3),fl=(.26,.088,.24),fr=(-.26,.088,-.18),tl=(.35,0,1),tr=(-.8,0,.7),kl=(.3,0,1),kr=(-.5,0,1))}
def build(who):
    m,cl=dict(动漫赤羽=akaha,动漫星轨=hoshi,动漫白狮=shiro)[who]()
    if cl:
        A=TENSE[who];add=lambda k,d:tuple(x+y for x,y in zip(A[k],d))
        B={**A,'hip':add('hip',(0,.026,.012)),'chest':add('chest',(-6,0,0)),'spine':add('spine',(-3,0,0)),'head':add('head',(5,0,0)),'hl':add('hl',(.008,.03,.01)),'hr':add('hr',(-.008,.028,.01))}
        cl['press']=clip(m.r,[(0,A),(.55,B),(1.15,A),(1.7,B),(2.3,A)],True)
    return m,cl
