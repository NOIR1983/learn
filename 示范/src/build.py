"""把 game/ 原样打包成 示范/stage.html，并按 PATCHES 接上新版外观。game/ 里的文件一个字都不改。
PATCHES 就是正式接入时要改的全部位置。运行: python3 build.py"""
import re, base64, pathlib
here=pathlib.Path(__file__).parent; root=here.parent.parent; game=root/'game'
PATCHES={
'district.js':[
 ("function tile(el,id,side,occupied,magic){","function tile(el,id,side,occupied,magic){\n if(window.Look.on)return"),
 (" rect(g,304,750,998,193,18,'#0b0f11b3')"," if(!window.Look.on)rect(g,304,750,998,193,18,'#0b0f11b3')"),
 (" brackets(g)\n g.save();"," if(window.Look.on)return\n brackets(g)\n g.save();"),
 ("  if(!u)continue\n  for(const d of [1,5]){","  if(!u||window.Look.on)continue\n  for(const d of [1,5]){"),
 ("function pulse(cell,events){"," function finishLook(state,crystals){if(window.Look.on)window.Look.decorate(state,crystals,site)}\nfunction pulse(cell,events){"),
 ("function decorate(state,crystals){\n if(site<0)return","function decorate(state,crystals){\n if(site<0)return\n queueMicrotask(()=>0);finishLook(state,crystals)"),
 ("site=-1;sync();Craft.reset()","site=-1;sync();Craft.reset();window.Look.reset?.()"),
],
'ui.js':[
 # 出牌：先扣住旧局面，演完再放
 (" if(noPaint)return;\n paint();"," if(noPaint)return;\n if(p===0&&battle==='manual'&&!a.pass)window.Stage?.act(a,old.moves);\n const show=window.Look.on&&!a.pass&&document.body.hasAttribute('data-district');\n if(show)window.Look.hold(old);\n paint();"),
 (" message(brief+chainText(events));$('c'+a.cell).classList.add('lay');",""" if(show){
  const s=R.score(next);
  const list=Object.assign(events.slice(),{final:s.total,rows:s.rows,land:next.land,powers:next.board.map(u=>u?u.power:null)});
  const ms=window.Look.strike({old,events:list,action:a,player:p,cards:R.cards,score:x=>R.score(x),face:portrait(R.decks[old.decks[p]].portrait),
   skill:a.skill?R.decks[old.decks[p]].skill:'',quick:fast||rushing,audible:sound});
  message(team(p)+' · '+R.cards[id].name);
  later(()=>message(brief+chainText(events)),Math.max(0,ms-330));
  if(lock)notify(team(1-p)+'已无阵地，无法继续出牌');
  later(advance,ms+(p===0?260:420));return
 }
 message(brief+chainText(events));$('c'+a.cell).classList.add('lay');"""),
 ("fn()},ms);","fn()},ms/window.Look.rate);"),
 ("selected=selected===i?-1:i;paint();effect('tap')","selected=selected===i?-1:i;paint();effect('tap');window.Stage?.pick()"),
 (" paintCells();focus=i;"," paintCells();focus=i;window.Stage?.see(i);"),
 ("function unpreview(){if(focus>=0){","function unpreview(){if(focus>=0){window.Stage?.see(-1);"),
 ("openFour();\nif(!internal)roadUI.handle('trEntry');","openFour();\n/*STAGE*/"),
]}
uri=lambda p:'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode()
css=(game/'src/style.css').read_text()
css=re.sub(r'url\(\.\./art/(\w+)\.webp\)',lambda m:f"url({uri(game/'art'/(m[1]+'.webp'))})",css)
css+='\n'+(here/'look.css').read_text()+'\nhtml.look{'+''.join(f"--{n}:url({uri(here.parent/'art'/(n+'.webp'))});" for n in ['dawn','dusk','pier','weft'])+'}\n'
# 竖卡取景：现有图是方的，竖格只能留 3/4 宽，每张按脸的位置单独对中（0 左 1 右）
FOCUS={0:.62,1:.5,2:.62,3:.72,4:.62,5:.55,6:.6,7:.6,8:.62,9:.45,10:.72,11:.75,12:.5,13:.6,14:.5,15:.6,16:.5,17:.6,18:.55,19:.6,20:.55,21:.6,22:.7,23:.5,24:.75,25:.55,26:.6,27:.6,28:.6,29:.5,30:.55,31:.6,32:.6,33:.7,34:.6,35:.45,36:.5,37:.55,38:.5,39:.6,40:.5,41:.5,42:.3,43:.7,44:.6,45:.6,46:.6,47:.6}
# 前 24 格一张一个动作草模（卡牌草模.py 出图），后 24 格先借用最接近的
POSE=[*range(24), 11,5,15,4,0,9,21,19,22,22,14,8, 20,12,19,5,9,15,7,6,3,18,6,17]
css+=''.join(f'.look .art{i}{{--fx:{(1-FOCUS[i])*2-1:.2f};--px:{POSE[i]%6*20}%;--py:{POSE[i]//6*100/3:.3f}%}}' for i in range(48))+f"\n.look{{--pose:url({uri(here.parent/'art/pose.webp')})}}\n.look.toon{{--pose:url({uri(here.parent/'art/toon.webp')})}}\n"
html=(game/'index.html').read_text()
html=html.replace('<link rel="stylesheet" href="src/style.css">','<style>'+css+'</style>')
def js(m):
    n=m[1]; s=(game/'src'/n).read_text()
    for a,b in PATCHES.get(n,[]):
        assert s.count(a)==1,(n,s.count(a),a[:60]); s=s.replace(a,b)
    if n=='ui.js': s=s.replace('/*STAGE*/',(here/'stage.js').read_text())
    pre='<script>\n'+(here/'look.js').read_text()+'</script>\n' if n=='rig.js' else ''
    return pre+'<script>\n'+s.replace('</script','<\\/script')+'</script>'
html=re.sub(r'<script src="src/([\w]+\.js)"></script>',js,html)
html=html.replace('</body>','<script>if(window.Look.on){const s=document.createElement("script");s.src="heroes.js";document.head.append(s)}</script>\n</body>')
(here.parent/'stage.html').write_text(html); print(round(len(html)/1e6,2),'MB')
