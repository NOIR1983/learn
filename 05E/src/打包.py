"""把 game/（一个字不改）、05C 分层图、05D 的界面和主将，打成能直接双击打开的 05E/index.html 和 05E/heroes.js。
只改配置、换 GLB、换卡图：运行 python3 打包.py 就行，只要有 Python。
改了 主将.js 的代码：先装 npm i three@0.170.0 esbuild，再 THREE_MODULES=<node_modules> python3 打包.py"""
import re,os,io,gzip,json,base64,pathlib,subprocess
import 分层
here=pathlib.Path(__file__).resolve().parent;out=here.parent;root=out.parent;game=root/'game';art=root/'05D/素材' # 还没交付的牌和主将，先借 05D 的占位图和样模
PATCHES={
'district.js':[ # 原来的场景和棋盘材质不画了，只留归属信息交给 演出.js
 ("function tile(el,id,side,occupied,magic){","function tile(el,id,side,occupied,magic){\n return"),
 ("function render(","function render(){}\nfunction renderOld("),
 (" Craft.table();render(0);sync()"," render(0);sync()"),
 (" token=requestAnimationFrame(tick)\n}\ndocument."," \n}\ndocument."),
 ("function decorate(state,crystals){\n if(site<0)return","function decorate(state,crystals){\n if(site<0)return\n return window.Look.decorate(state,crystals)"),
 ("site=-1;sync();Craft.reset()","site=-1;sync();Craft.reset();window.Look.reset()"),
],
'ui.js':[
 ("'<div class=\"portrait art'+frame+' '+extra","'<div class=\"portrait art'+frame+' u'+id+' '+extra"), # 卡图按卡号认，不按占位图集的格子认
 # 出牌：先扣住旧局面，演完再往下走
 (" if(noPaint)return;\n paint();"," if(noPaint)return;\n const show=!a.pass&&document.body.hasAttribute('data-district');\n if(show)window.Look.hold(old);\n paint();"),
 (" message(brief+chainText(events));$('c'+a.cell).classList.add('lay');",""" if(show){
  const s=R.score(next),ep=epoch;
  const list=Object.assign(events.slice(),{final:s.total,rows:s.rows,land:next.land,powers:next.board.map(u=>u?u.power:null)});
  const ms=window.Look.strike({old,events:list,action:a,player:p,cards:R.cards,score:x=>R.score(x),
   skill:a.skill?R.decks[old.decks[p]].skill:'',quick:fast||rushing,audible:sound});
  message(team(p)+' · '+R.cards[id].name);
  window.Look.wait(Math.max(0,ms-330)).then(()=>{if(ep===epoch)message(brief+'<span class="full">'+chainText(events)+'</span>')});
  if(lock)notify(team(1-p)+'已无阵地，无法继续出牌');
  window.Look.wait(ms+(p===0?260:420)).then(()=>{if(ep===epoch)later(advance,0)});return
 }
 message(brief+chainText(events));$('c'+a.cell).classList.add('lay');"""),
 (" message((state.trail&&R.truce(state)?'整备 · 对敌效果暂停"," (document.body.hasAttribute('data-district')?h=>window.Look.tell({gain:delta[0]-prev[0],stolen:taken.filter(e=>e.stolen).length,lock:can(state,1)&&!can(result,1)},h):message)((state.trail&&R.truce(state)?'整备 · 对敌效果暂停"),
 ("message(R.cards[state.hands[0][selected]].name+(R.truce(state)","message('<em>'+R.cards[state.hands[0][selected]].name+'</em>'+window.Look.effect(selected)+(R.truce(state)"),
 ("openFour();\nif(!internal)roadUI.handle('trEntry');","openFour();\n/*STAGE*/"),
],
# 名字未定，界面上不出现
'trailview.js':[("icon('crest')+'星铸战线</span>'","icon('crest')+'</span>'")],
'playtest.js':[("'星铸战线 · 双盘试玩","'双盘试玩")],
}
b64=lambda b:base64.b64encode(b).decode()
def pic(p,q=90): # 图统一压成 webp，原图留在仓库里不动
    from PIL import Image
    im=p if isinstance(p,Image.Image) else Image.open(p);f=io.BytesIO();im.save(f,'WEBP',quality=q,method=6,**({} if im.width>700 else {'lossless':True}));return 'data:image/webp;base64,'+b64(f.getvalue())
raw=lambda p,m:f'data:{m};base64,'+b64(p.read_bytes())
# ---- 样式：保留原来的基础样式和弹窗，把旧战场那一层整个拿掉，换成 台面.css ----
css=(game/'src/style.css').read_text();css=re.sub(r'/\*.*?\*/','',css,flags=re.S)
def strip(s):
    o='';i=0
    while i<len(s):
        j=s.find('{',i)
        if j<0:o+=s[i:];break
        d=1;k=j+1
        while d:d+={'{':1,'}':-1}.get(s[k],0);k+=1
        head=s[i:j];body=s[j+1:k-1]
        if head.strip().startswith('@media'):o+=head+'{'+strip(body)+'}'
        elif 'data-district' in head and not re.search(r'dialog|#modal|panorama',head):pass
        else:o+=head+'{'+body+'}'
        i=k
    return o
css=strip(css)
css=re.sub(r'url\(\.\./art/(\w+)\.webp\)',lambda m:f"url({raw(game/'art'/(m[1]+'.webp'),'image/webp')})",css)
look=((here/'台面.css').read_text()+(here/'漫画工业.css').read_text()).replace('@D ','html.d5 [data-district] ');look=re.sub(r'(-?[\d.]+)un\b',r'calc(\1*var(--p))',look)
look=look.replace('FONT_BLACK',raw(out/'素材/字体/黑体-900.woff2','font/woff2')).replace('FONT_BOLD',raw(out/'素材/字体/黑体-600.woff2','font/woff2')).replace('FONT_DIGITS',raw(art/'字体/digits.woff2','font/woff2'))
# ---- 卡图：先用占位图集，素材/卡牌/ 里放了正式图就自动换上 ----
look+=f"\nhtml.d5{{--card:url({pic(art/'占位-手牌.webp',86)});--unit:url({pic(art/'占位-棋子.webp',86)})}}"
look+=''.join(f'.d5 .art{i}{{--ux:{i%8*100/7:.3f}%;--uy:{i//8*20}%}}' for i in range(48))
# 手牌画面是横的 215×155，占位图是 3:4 竖图，往下错一点让脸露出来
look+=''.join(f'html.d5 [data-district] #hand .art{i}{{background-position:var(--ux) {100*(i//8*286.7+18)/(6*286.7-155):.2f}%!important}}' for i in range(48))
used=[]
for i,im in 分层.hands(): # 01B 交付的战斗近景。完整收藏图还没有，悬停大图先用同一张，按横图放
    look+=f"\nhtml.d5{{--n{i}:url({pic(im,90)})}}html.d5 [data-district] :is(#hand,#read5) .u{i}{{background:var(--n{i}) 50% 50%/cover!important}}html.d5 [data-district] #read5 .u{i}{{height:calc(242*var(--p))}}";used.append(f'hand-{i:02d}')
for i,im,w,x,y in 分层.units():
    look+=f"\nhtml.d5{{--b{i}:url({pic(im,90)})}}html.d5 [data-district] #field .unit .u{i}{{background:var(--b{i}) {x/(116-w)*100:.2f}% {y/(137-w*im.height/im.width)*100:.2f}%/{w/116*100:.2f}% auto no-repeat!important;transform:none!important}}";used.append(f'unit-{i}')
for i in range(48):
    find=lambda k:next((p for e in('webp','png','jpg') if (p:=art/'卡牌'/f'{i:02d}-{k}.{e}').exists()),None)
    full=find('full');hand=find('hand') or full;unit=find('board') or find('cutout')
    if hand:look+=f"\nhtml.d5{{--h{i}:url({pic(hand)})}}html.d5 [data-district] #hand .art{i}{{background:var(--h{i}) 50% 0/cover!important}}html.d5 [data-district] #read5 .art{i}{{background:{f'url({pic(full)})' if full and full!=hand else f'var(--h{i})'} 50% 0/cover!important}}";used.append(hand.name);full and full!=hand and used.append(full.name)
    if unit:look+=f"\nhtml.d5 [data-district] #field .unit .art{i}{{background:url({pic(unit)}) 50% 0/{'cover' if find('board') else 'auto 150%'} no-repeat!important}}";used.append(unit.name)
# ---- 港口底图和 01B 分层 ----
layers={'port':pic(out/'素材/01B/port.png',92)}|{k:pic(v,92) for k,v in 分层.cut().items()}
html=(game/'index.html').read_text()
html=html.replace('<link rel="stylesheet" href="src/style.css">','<style>'+css+'\n'+look+'</style>')
html=html.replace(',viewport-fit=cover','')
html=html.replace('<title>星铸战线 · 魔导对决</title>','<title>雾灯港 · 05E 可玩样板</title>\n<meta name="claude:search" content="四行五列占地卡牌对战的可玩样板：拖牌或点牌落子，两侧粗墨线漫画风主将会待机、出牌、受压、放领袖技，黑金手牌，左青右橙的雨夜工业港。">').replace('<h1>星铸战线</h1>','<h1></h1>').replace('<small>ASTRAL FRONT</small>','')
def js(m):
    n=m[1];s=(game/'src'/n).read_text()
    for a,b in PATCHES.get(n,[]):
        assert s.count(a)==1,(n,s.count(a),a[:60]);s=s.replace(a,b)
    if n=='ui.js':s=s.replace('/*STAGE*/',(here/'样板.js').read_text())
    pre='<script>\nwindow.D5_ART='+json.dumps(layers)+';\n'+(here/'短牌效.js').read_text()+';\n'+(here/'场景.js').read_text()+';\n'+(here/'演出.js').read_text()+'</script>\n' if n=='rig.js' else ''
    return pre+'<script>\n'+s.replace('</script','<\\/script')+'</script>'
html=re.sub(r'<script src="src/([\w]+\.js)"></script>',js,html)
html=html.replace('</body>','<script src="heroes.js" defer></script>\n</body>')
assert not re.search('星铸战线|ASTRAL|逐风行纪',html),'界面里还有游戏名'
(out/'index.html').write_text(html);print('index.html',round(len(html)/1e6,2),'MB','正式卡图:',used or '还没有，用占位')
# ---- 主将：代码 + 配置 + 配置里点到名的 GLB ----
bundle=here/'主将.bundle.js'
if os.environ.get('THREE_MODULES'):
    nm=os.environ['THREE_MODULES'];r=subprocess.run([nm+'/.bin/esbuild',str(here/'主将.js'),'--bundle','--minify','--format=iife','--legal-comments=inline','--charset=utf8'],capture_output=True,text=True,env={**os.environ,'NODE_PATH':nm})
    assert not r.returncode,r.stderr
    bundle.write_text(r.stdout)
cfg=(here/'主将配置.js').read_text();names=dict.fromkeys(re.findall(r"^\s*\d:\{file:'([^']+)'",cfg,re.M))
glb=','.join(json.dumps(n,ensure_ascii=False)+':"'+b64(gzip.compress(next(p for p in(out/'模型'/n,root/'05D/模型'/n) if p.exists()).read_bytes(),9,mtime=0))+'"' for n in names)
(out/'heroes.js').write_text('window.D5_GLB={'+glb+'};\n'+cfg+';\n'+bundle.read_text());print('heroes.js',round((out/'heroes.js').stat().st_size/1e6,2),'MB',list(names))
