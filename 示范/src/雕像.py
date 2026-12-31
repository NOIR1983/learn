"""主将 3D 样模：用距离场雕身体，用曲面做衣摆、头发、毛领、兵器，绑骨、摆动作，直接写出标准 GLB。
运行: python3 雕像.py 剑姬|术师|白狮 [输出目录]。正式建模到位后，按同样的骨骼前缀和动作名导出 GLB 就能替换。"""
import sys, json, struct, pathlib, numpy as np
from scipy.ndimage import zoom
from skimage.measure import marching_cubes
import fast_simplification as fs
V=lambda *a:np.array(a,float)
nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
rng=np.random.default_rng(7)
# ---------- 一、骨架 ----------
class Rig:
    def __init__(s,sh,bulk):
        s.n=[];s.p=[];s.par=[];a=V(.52,-.854,0)
        def b(n,p,par): s.n.append(n);s.p.append(V(*p));s.par.append(s.n.index(par) if par else -1)
        b('root',(0,0,0),None);b('hips',(0,.98,0),'root');b('spine',(0,1.10,.004),'hips');b('chest',(0,1.27,0),'spine');b('neck',(0,1.50,-.012),'chest');b('head',(0,1.585,.004),'neck')
        for q,m in(('L',1),('R',-1)):
            S=V(m*sh,1.447,-.012);d=V(m*a[0],a[1],0)
            b('arm'+q,S,'chest');b('fore'+q,S+d*.275,'arm'+q);b('hand'+q,S+d*.53,'fore'+q)
            b('leg'+q,(m*.092*bulk,.945,0),'hips');b('shin'+q,(m*.098*bulk,.52,.008),'leg'+q);b('foot'+q,(m*.100*bulk,.088,-.012),'shin'+q)
        s.add=b
    def __getitem__(s,n): return s.p[s.n.index(n)]
    def i(s,n): return s.n.index(n)
# ---------- 二、距离场 ----------
def cone(a,b,r1,r2,sc=(1,1,1)):
    a,b,sc=np.array(a,float),np.array(b,float),np.array(sc,float)
    def f(p):
        q=(p-a)/sc;d=(b-a)/sc;t=np.clip((q@d)/(d@d),0,1);return (np.linalg.norm(q-t[:,None]*d,axis=1)-(r1+(r2-r1)*t))*sc.min()
    return f
def ell(c,r):
    c,r=np.array(c,float),np.array(r,float)
    def f(p): q=(p-c)/r;k=np.linalg.norm(q,axis=1);g=np.linalg.norm(q/r,axis=1);return k*(k-1)/np.maximum(g,1e-6)
    return f
class Field:
    def __init__(s): s.l=[];s.post=None
    def add(s,bone,f,k=.02,sub=False): s.l.append((bone,f,k,sub));return s
    def d(s,p,w=False):
        o=np.full(len(p),9.);W={}
        for b,f,k,sub in s.l:
            q=f(p)
            if sub: h=np.maximum(k-np.abs(-q-o),0)/k;o=np.maximum(o,-q)+h*h*k*.25;continue
            h=np.maximum(k-np.abs(q-o),0)/k;o=np.minimum(o,q)-h*h*k*.25
            if w: W[b]=np.minimum(W.get(b,9.),q)
        if s.post: o=o+s.post(p)
        return (o,W) if w else o
    def grad(s,p,e=.002): return nrm(np.stack([s.d(p+np.eye(3)[i]*e)-s.d(p-np.eye(3)[i]*e) for i in range(3)],1))
    def snap(s,p,off=0,n=5):
        p=np.array(p,float)
        for _ in range(n): p=p-s.grad(p)*(s.d(p)-off)[:,None]
        return p
    def mesh(s,lo,hi,h,faces=None):
        lo,hi=np.array(lo,float),np.array(hi,float);n=(np.ceil((hi-lo)/h/4).astype(int)+1);H=h*4
        ax=[lo[i]+np.arange(n[i])*H for i in range(3)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
        c=s.d(g).reshape(n);m=(n-1)*4+1;D=zoom(c,m/n,order=1,grid_mode=False).astype(np.float32);near=np.abs(D)<H*1.5
        ix=np.argwhere(near)
        for j in range(0,len(ix),200000): q=ix[j:j+200000];D[tuple(q.T)]=s.d(lo+q*h)
        v,f,_,_=marching_cubes(D,0,spacing=(h,)*3);v=v+lo
        if faces and len(f)>faces: v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=faces)
        v=v.astype(float);f=f[:,::-1];N=s.grad(v)
        a,b,c=(v[f[:,i]] for i in range(3));
        if (np.cross(b-a,c-a)*N[f[:,0]]).sum()<0: f=f[:,::-1]
        # 沿法线探一探，凹处压暗
        ao=np.ones(len(v))
        for r,w in((.012,.35),(.035,.35),(.08,.3)): ao-=w*np.clip(1-s.d(v+N*r)/r,0,1)
        return v,N,f,np.clip(ao,.18,1)
# ---------- 三、网格收集 ----------
class Model:
    DROP=();TINT={};TOON=False   # TOON：三渲二，阴影不烤进颜色，单层布做成有厚度的双面
    def __init__(s,rig): s.r=rig;s.parts={};s.drop=Model.DROP;s.tint=Model.TINT
    def put(s,mat,v,n,f,w,col):
        """w: (N,k) 骨号, (N,k) 权重；col: (N,3) 或三元组"""
        if mat in s.drop:return
        if mat in s.tint:c=np.array(col,float);c=np.broadcast_to(c,(len(v),c.shape[-1]));k=c[:,:3].max(1,keepdims=True)*np.array(s.tint[mat]);col=np.c_[k,c[:,3:]]
        J,W=w;J=np.asarray(J);W=np.asarray(W,float)
        if W.shape[1]<4: J=np.pad(J,((0,0),(0,4-J.shape[1])));W=np.pad(W,((0,0),(0,4-W.shape[1])))
        n=nrm(n);fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);bad=(fn*n[f].sum(1)).sum(1)<0;f=np.array(f);f[bad]=f[bad][:,[0,2,1]]
        o=np.argsort(-W,1)[:,:4];J=np.take_along_axis(J,o,1);W=np.take_along_axis(W,o,1);W/=np.maximum(W.sum(1,keepdims=True),1e-9)
        s.parts.setdefault(mat,[]).append((v,nrm(n),f,J,W,np.broadcast_to(np.array(col,float),(len(v),np.shape(col)[-1]))))
    def one(s,b,n): return np.full((n,1),s.r.i(b)),np.ones((n,1))
    def field(s,mat,F,lo,hi,h,col,faces=None,soft=.02,paint=None):
        v,n,f,ao=F.mesh(lo,hi,h,faces);_,W=F.d(v,True);k=list(W);D=np.stack([W[b] for b in k],1);w=np.exp(-(D-D.min(1,keepdims=True))/soft)
        c=np.array(col,float)*np.ones((len(v),1));c=paint(v,n,c) if paint else c
        s.put(mat,v,n,f,(np.array([s.r.i(b) for b in k])*np.ones((len(v),1),int),w),np.c_[c,ao] if Model.TOON else c*ao[:,None]);return v
    def grid(s,mat,P,w,col,closed=False,shade=None,line=None,thick=.006):
        """P: (a,b,3) 曲面网格；w: (a,b,k) 骨号和权重"""
        if Model.TOON:shade=None
        a,b,_=P.shape;du=np.gradient(P,axis=0);dv=np.gradient(P,axis=1)
        if closed: dv=(np.roll(P,-1,1)-np.roll(P,1,1))/2
        n=nrm(np.cross(dv,du));o=P-P.mean(1,keepdims=True) if closed else P*[1,0,1];n=n*np.where((n*o).sum((1,2) if closed else (0,1,2),keepdims=True)<0,-1,1);n=n.reshape(-1,3);i=np.arange(a*b).reshape(a,b);j=np.roll(i,-1,1) if closed else i[:,1:];i0=i if closed else i[:,:-1]
        q=np.stack([i0[:-1],j[:-1],i0[1:],j[1:]],-1).reshape(-1,4);f=np.concatenate([q[:,[0,1,2]],q[:,[1,3,2]]])
        c=np.array(col,float)*np.ones((a*b,1));c=c*shade.reshape(-1,1) if shade is not None else c
        W=(w[0].reshape(a*b,-1),w[1].reshape(a*b,-1));s.put(mat,P.reshape(-1,3),n,f,W,c)
        if Model.TOON and not closed:
            Q=P.reshape(-1,3)-n*thick;s.put(mat,Q,-n,f,W,c*.8 if line is None else np.broadcast_to(np.array(line,float),c.shape))
            e=np.concatenate([i[0],i[1:,-1],i[-1,::-1][1:],i[::-1,0][1:]]);m=len(e);V2=np.concatenate([P.reshape(-1,3)[e],Q[e]]);k=np.arange(m-1);F2=np.concatenate([np.stack([k,k+1,k+m],1),np.stack([k+1,k+1+m,k+m],1)]);ct=P.reshape(-1,3).mean(0);N2=np.tile(nrm(P.reshape(-1,3)[e]-ct),(2,1));s.put(mat,V2,N2,F2,(np.tile(W[0][e],(2,1)),np.tile(W[1][e],(2,1))),np.tile(c[e],(2,1)))
    def tube(s,mat,path,r,w,col,flat=None,up=None,sides=7,shade=None):
        """沿路径的管子或扁带。r: 每点半径；flat: 厚度比例；up: 每点的外法线"""
        path=np.array(path,float);m=len(path);T=nrm(np.gradient(path,axis=0));up=np.broadcast_to(np.array(up if up is not None else (0,0,1),float),path.shape)
        B=nrm(np.cross(T,up)+1e-6);U=nrm(np.cross(B,T));r=np.broadcast_to(np.array(r,float),(m,));t=np.linspace(0,2*np.pi,sides,endpoint=False);fl=1 if flat is None else flat
        P=path[:,None]+(np.cos(t)[None,:,None]*B[:,None]+np.sin(t)[None,:,None]*U[:,None]*fl)*r[:,None,None]
        J=np.repeat(np.asarray(w[0])[:,None],sides,1);W=np.repeat(np.asarray(w[1])[:,None],sides,1)
        s.grid(mat,P,(J,W),col,True,None if shade is None else np.repeat(shade[:,None],sides,1))
    def near(s,F,p):
        _,W=F.d(np.array(p,float),True);k=list(W);D=np.stack([W[b] for b in k],1);w=np.exp(-(D-D.min(1,keepdims=True))/.02);o=np.argsort(-w,1)[:,:4]
        return np.array([s.r.i(b) for b in k])[o],np.take_along_axis(w,o,1)
    def box(s,mat,c,h,bone,col,R=None,bev=.25):
        """倒角盒子"""
        c,h=np.array(c,float),np.array(h,float);u=np.linspace(-1,1,6);fs_=[]
        for ax in range(3):
            for sg in(-1,1):
                a,b=np.meshgrid(u,u,indexing='ij');q=np.zeros((6,6,3));q[...,ax]=sg;q[...,(ax+1)%3]=a;q[...,(ax+2)%3]=b*sg
                e=min(h)*bev;k=np.clip(q*h,-(h-e),h-e);n=nrm(q*h-k+1e-9);P=k+n*e
                if R is not None:P=P@R.T;n=n@R.T
                i=np.arange(36).reshape(6,6);qd=np.stack([i[:-1,:-1],i[1:,:-1],i[:-1,1:],i[1:,1:]],-1).reshape(-1,4)
                s.put(mat,(P+c).reshape(-1,3),n.reshape(-1,3),np.concatenate([qd[:,[0,1,2]],qd[:,[1,3,2]]]),s.one(bone,36),col)
# ---------- 四、写 GLB ----------
MAT={'face':(.6,0,None),'skin':(.62,0,None),'cloth':(.86,0,None),'leather':(.5,.0,None),'hair':(.46,0,None),'metal':(.3,1,None),'fur':(.95,0,None),'eye':(.12,0,None),'glow':(.4,0,(1,.72,.35))}
def write(m,clips,path):
    r=m.r;buf=bytearray();views=[];acc=[]
    def put(a,ct,ty,tgt=None,norm=False,mm=False):
        while len(buf)%4:buf.append(0)
        o=len(buf);buf.extend(a.tobytes());v=dict(buffer=0,byteOffset=o,byteLength=a.nbytes);
        if tgt:v['target']=tgt
        views.append(v);d=dict(bufferView=len(views)-1,componentType=ct,count=len(a),type=ty)
        if norm:d['normalized']=True
        if mm:d['min']=np.atleast_1d(a.min(0)).tolist();d['max']=np.atleast_1d(a.max(0)).tolist()
        acc.append(d);return len(acc)-1
    prims=[];mats=[];tot=0
    for k,L in m.parts.items():
        o=0;F=[]
        for x in L:F.append(x[2]+o);o+=len(x[0])
        c=lambda i:np.concatenate([x[i] if i<5 or x[i].shape[1]==4 else np.c_[x[i],np.ones(len(x[i]))] for x in L]);v,n,J,W,C=c(0),c(1),c(3),c(4),c(5);F=np.concatenate(F);tot+=len(F)
        w=np.round(W*255);w[:,0]+=255-w.sum(1);n8=np.pad(np.round(n*127),((0,0),(0,1))).astype(np.int8);c8=np.round(np.clip(C,0,1)*255).astype(np.uint8)
        nv=put(n8[:,:4],5120,'VEC3',34962,True);views[-1]['byteStride']=4
        prims.append(dict(attributes=dict(POSITION=put(v.astype(np.float32),5126,'VEC3',34962,mm=True),NORMAL=nv,JOINTS_0=put(J.astype(np.uint8),5121,'VEC4',34962),WEIGHTS_0=put(w.astype(np.uint8),5121,'VEC4',34962,True),COLOR_0=put(c8,5121,'VEC4',34962,True)),indices=put(F.astype(np.uint32).reshape(-1),5125,'SCALAR',34963),material=len(mats)))
        ro,me,em=MAT[k];d=dict(name=k,doubleSided=k in('cloth','hair','fur'),pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],roughnessFactor=ro,metallicFactor=me))
        if em:d['emissiveFactor']=list(em)
        mats.append(d)
    N=[dict(name=n,translation=(p-(r.p[q] if q>=0 else 0)).tolist()) for n,p,q in zip(r.n,r.p,r.par)]
    for i,q in enumerate(r.par):
        if q>=0:N[q].setdefault('children',[]).append(i)
    ib=np.tile(np.eye(4),(len(N),1,1));ib[:,3,:3]=-np.array(r.p);N.append(dict(name='body',mesh=0,skin=0))
    sk=dict(joints=list(range(len(r.n))),inverseBindMatrices=put(ib.astype(np.float32).reshape(-1,16),5126,'MAT4'),skeleton=0);an=[]
    for name,(t,rot,hip) in clips.items():
        ti=put(t.astype(np.float32),5126,'SCALAR',mm=True);S=[];C=[]
        for b,q in rot.items():S.append(dict(input=ti,output=put(np.round(q*32767).astype(np.int16),5122,'VEC4',norm=True)));C.append(dict(sampler=len(S)-1,target=dict(node=r.i(b),path='rotation')))
        S.append(dict(input=ti,output=put(hip.astype(np.float32),5126,'VEC3')));C.append(dict(sampler=len(S)-1,target=dict(node=r.i('hips'),path='translation')));an.append(dict(name=name,samplers=S,channels=C))
    while len(buf)%4:buf.append(0)
    J=json.dumps(dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0,len(N)-1])],nodes=N,meshes=[dict(primitives=prims)],skins=[sk],materials=mats,animations=an,accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(buf))]),separators=(',',':')).encode();J+=b' '*(-len(J)%4)
    pathlib.Path(path).write_bytes(struct.pack('<III',0x46546C67,2,28+len(J)+len(buf))+struct.pack('<II',len(J),0x4E4F534A)+J+struct.pack('<II',len(buf),0x004E4942)+buf);print(path,tot,'面',round((28+len(J)+len(buf))/1e6,2),'MB')
if __name__=='__main__':
    who=sys.argv[1]
    if who.startswith('动漫'):
        import 雕像;雕像.Model.TOON=Model.TOON=True;from 动漫 import build
    else:from 人物 import build
    m,clips=build(who);write(m,clips,pathlib.Path(sys.argv[2] if len(sys.argv)>2 else '../模型')/f'{who}.glb')
