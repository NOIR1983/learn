"""把现有立绘临时拉向电影光。这是占位图：能换掉平涂背景和纸纹，换不出完整身段，正式立绘要按《立绘重做单》重画。
用法: python3 电影光.py ../../game/art ../art     需要: pip install opencv-python-headless numpy scipy pillow"""
import sys, pathlib, cv2, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
def fbm(h, w, seed):
    r = np.random.default_rng(seed); o = np.zeros((h,w),np.float32)
    for k,a in ((4,.5),(9,.28),(20,.15),(45,.07)):
        o += a*cv2.resize(r.random((k,k)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)
    return np.clip(o,0,1)
# 帽子、羽毛顶到画边的几张，自动取背景色会认错，手工点出背景位置（画格内比例坐标）
SEED = {10:[(.95,.55),(.93,.12),(.97,.8)],20:[(.08,.1),(.93,.15)],21:[(.9,.1),(.95,.45),(.06,.75)],23:[(.1,.12),(.9,.1)],
 24:[(.9,.1),(.93,.6),(.8,.25)],25:[(.62,.2),(.72,.75),(.95,.3)],27:[(.75,.3),(.97,.02),(.7,.03)],35:[(.06,.45),(.95,.6),(.1,.66)],
 36:[(.95,.2),(.8,.05)],38:[(.15,.15),(.05,.3)],42:[(.1,.2),(.12,.55),(.6,.05)],43:[(.05,.3),(.93,.75)],46:[(.85,.35),(.95,.12)]}
def seeded(im,pts):
    h,w = im.shape[:2]; s = cv2.bilateralFilter(im,9,40,9); L = cv2.cvtColor(s,cv2.COLOR_RGB2LAB).astype(np.float32)
    c = [np.median(L[max(0,int(y*h)-6):int(y*h)+6,max(0,int(x*w)-6):int(x*w)+6].reshape(-1,3),axis=0) for x,y in pts]
    f = (np.min([np.linalg.norm(L-k,axis=2) for k in c],axis=0)>19).astype(np.uint8)
    for v in (1,0):                                         # 先去散点，再补洞
        k,lb,st,_ = cv2.connectedComponentsWithStats((f==v).astype(np.uint8))
        for i in range(1,k):
            if st[i,4]<h*w*(.004 if v else .006): f[lb==i]=1-v
    return blur(f.astype(np.float32),1.2)
def cut(im):
    """前景：四角的背景色 + 居中先验，交给 grabCut。"""
    h,w = im.shape[:2]; m = np.full((h,w),cv2.GC_PR_FGD,np.uint8)
    yy,xx = np.mgrid[:h,:w]; x=(xx/w-.5); y=yy/h
    L = cv2.cvtColor(im,cv2.COLOR_RGB2LAB).astype(np.float32)
    edge = np.concatenate([L[:h//3,:10].reshape(-1,3),L[:h//3,-10:].reshape(-1,3),L[:7].reshape(-1,3)])
    _,lb,c = cv2.kmeans(edge,4,None,(3,20,1.),3,cv2.KMEANS_PP_CENTERS)
    n = np.bincount(lb.ravel(),minlength=4)/len(lb); d = np.min([np.linalg.norm(L-c[i],axis=2) for i in range(4) if n[i]>.2] or [np.full((h,w),99.)],axis=0)
    ell = (x/.52)**2+((y-.62)/.66)**2
    m[(d<16)&(ell>.45)] = cv2.GC_PR_BGD; m[(d<11)&(ell>.8)] = cv2.GC_BGD
    m[(x/.2)**2+((y-.62)/.33)**2<1] = cv2.GC_FGD
    try: cv2.grabCut(im,m,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
    except cv2.error: return np.ones((h,w),np.float32)
    f = ((m==1)|(m==3)).astype(np.uint8)
    k,lb,st,_ = cv2.connectedComponentsWithStats(f); 
    for i in range(1,k):
        if st[i,4]<h*w*.012: f[lb==i]=0
    k,lb,st,_ = cv2.connectedComponentsWithStats(1-f)
    for i in range(1,k):
        if st[i,4]<h*w*.003: f[lb==i]=1
    return blur(f.astype(np.float32),1.3)
def relight(a):
    im,seed = a; h,w = im.shape[:2]; m = (np.ones(im.shape[:2],np.float32) if seed==3 else seeded(im,SEED[seed]) if seed in SEED else cut(im))[...,None]; yy,xx = np.mgrid[:h,:w]; x=xx/w; y=yy/h
    # 抹掉纸纹和细排线，保住大轮廓
    s = cv2.bilateralFilter(cv2.bilateralFilter(im,7,26,5),9,22,7).astype(np.float32)/255
    s = .8*s+.2*im/255.
    lum = s@np.array([.3,.59,.11],np.float32); lum=lum[...,None]
    s = lum+(s-lum)*.72                                  # 收饱和
    # 用轮廓和明暗估一个粗略起伏，再打一盏左上主光、一盏右后轮廓光
    z = blur(m[...,0],18)*1.6+blur(lum[...,0],5)*.55; gy,gx = np.gradient(z); nz=.02
    nn = np.sqrt(gx**2+gy**2+nz**2); key = np.clip((-gx*.62-gy*.6+nz*.5)/nn,0,1); rim = np.clip((gx*.85-gy*.35-nz*.18)/nn,0,1)
    fall = np.clip(1.18-.75*y-.18*np.abs(x-.45),.25,1.2)
    lit = (.36+.92*blur(key,4))*fall
    c = s**1.22*lit[...,None]*np.array([1.1,1.0,.9])
    c += (1-lum)*np.array([.012,.02,.035])                # 暗部偏冷
    edge = np.clip(blur(m[...,0],1)-blur(m[...,0],7),0,1)*2.6
    c += (edge*rim*np.clip(1.2-y,0,1))[...,None]*np.array([.34,.62,.66])*(.35+lum)
    # 背景：烟、逆光、暗，不再是一块平涂橙或平涂青
    f = fbm(h,w,seed); g = np.exp(-(((x-.72)/.42)**2+((y-.3)/.42)**2))
    tone = im[np.where(m[...,0]<.1)].mean(0)/255 if (m<.1).sum()>400 else np.array([.3,.4,.45])
    tone = tone/max(tone.max(),.2); warm = tone[0]>tone[2]*1.25
    hue = np.array([.62,.25,.13]) if warm else np.array([.16,.40,.44])
    b = (.05+.75*g*(.35+f)+.13*f)[...,None]*hue
    b = b*.86+cv2.GaussianBlur(im,(0,0),7).astype(np.float32)/255*np.array([.10,.10,.11])
    o = c*m+b*(1-m); o = o*(1-.42*np.clip((y-.62)/.38,0,1)[...,None])
    o = np.clip(o*1.42,0,None); o = o*(1+.12*o)/(1+.34*o)     # 压高光
    return (np.clip(o,0,1)*255).astype(np.uint8)
if __name__=='__main__':
    src,dst = map(pathlib.Path,sys.argv[1:3]); dst.mkdir(exist_ok=True); jobs=[];sh={}
    for q,name in enumerate(['dawn','dusk','pier','weft']):
        im = np.array(Image.open(src/f'{name}.webp').convert('RGB')); sh[name]=im.copy(); h,w=im.shape[:2]
        for r in range(3):
            for c in range(4): jobs.append((name,np.s_[round(h*r/3):round(h*(r+1)/3),round(w*c/4):round(w*(c+1)/4)],q*12+r*4+c,im))
    with ProcessPoolExecutor() as ex:
        for (n,s,_,_),o in zip(jobs,ex.map(relight,[(im[s],i) for _,s,i,im in jobs])): sh[n][s]=o
    for n,o in sh.items(): Image.fromarray(o).save(dst/f'{n}.webp',quality=90,method=6)
