"""把 素材/01B 里的整张图裁成界面要用的小件。原图不动，坐标按 1920×1080 目标稿。"""
import json,pathlib
from PIL import Image,ImageDraw
B=pathlib.Path(__file__).resolve().parent.parent/'素材/01B'
op=lambda n:Image.open(B/(n+'.png')).convert('RGBA')
# 棋子取景：layout.json 的 focus（横锚点、纵锚点、相对 124 的宽度倍率）再加一个按 board-ref 量出来的纵向修正；后三个是还没有标准取景的牌，先估的
NUDGE={2:-8,3:-8,6:0,8:-2,10:-6,12:-16,18:-6,38:-22,49:-14,94:-6}
GUESS={9:[.5,.28,1.5],19:[.56,.24,1.55],20:[.5,.27,1.5]}
def wipe(im,*boxes):
    for b in boxes:im.paste((0,0,0,0),b)
    return im
def cut():
    L={};h=op('header')
    for b,c in(((1640,20,1755,62),(1660,64)),):h.paste(h.getpixel(c),b)          # 喇叭有开关两种状态，滑杆跟着按钮走，都由界面自己画
    L['head-l']=h.crop((0,0,470,95));L['head-c']=h.crop((660,0,1260,95));L['head-r']=h.crop((1560,0,1920,95))
    L['ic-tune']=op('header').crop((1720,24,1752,56))
    n=op('names');y=570                                                          # 装置、领袖技图标要随卡组变，先从底图里取出来
    for k,x in(('spear',66),('moon',162),('glass',1682),('crown',1779)):L['ic-'+k]=n.crop((x,805-y,x+24,836-y))
    L['ic-crest']=n.crop((264,800-y,302,840-y));n=wipe(n,(50,790-y,450,850-y),(1480,790-y,1900,850-y))
    L['name-0']=n.crop((0,0,490,290));L['name-1']=n.crop((1420,0,1920,290))
    c=op('controls');y=850;k=c.crop((162,880-y,314,1046-y));[ImageDraw.floodfill(k,q,(0,0,0,0),thresh=60) for q in((0,0),(151,0),(0,165),(151,165)) if k.getpixel(q)[3]];L['deck']=k;L['ic-star']=c.crop((1574,908-y,1624,954-y));L['btn']=c.crop((1528,901-y,1826,961-y))
    d=ImageDraw.Draw(L['btn']);d.rectangle((30,8,110,48),fill=L['btn'].getpixel((200,28)))
    w=wipe(c.copy(),(160,878-y,320,1050-y),(1520,902-y,1830,1030-y));L['wire-0']=w.crop((0,0,560,60));L['wire-1']=w.crop((1360,0,1920,60))
    for k in('board-frame','cell-0','cell-1','tile-0','tile-1','crystal','unit-back-0','unit-back-1','unit-front-0','unit-front-1','row-double','row-single','row-win-0','row-win-1','card-frame'):L[k]=op(k)
    face=op('row-single').crop((16,15,74,75))                                    # 一位数赢下本行：包里只有两位数的外壳，用单格牌面拼一张
    for p in'01':v=op('row-win-'+p);v.paste(face,(16,15));L['row-win1-'+p]=v
    f=op('fade');L['fade-0']=f.crop((0,350,560,840));L['fade-1']=f.crop((1360,350,1920,840))
    return L
focus={int(k):v for k,v in json.load(open(B/'layout.json'))['focus'].items()}|GUESS
def units():
    for i,(ax,ay,s) in focus.items():
        im=op(f'unit-{i}');w=124*s;h=w*im.height/im.width;k=min(1,2.2*w/im.width)
        yield i,im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS),w,58-ax*w,68.5-ay*h+NUDGE.get(i,0)   # 相对 116×137 人物窗
def hands():
    for p in sorted(B.glob('hand-*.png')):yield int(p.stem[5:]),Image.open(p).convert('RGB')
