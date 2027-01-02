// 05D 的棋盘、机械翻牌和出牌演出。只管画面，不碰规则。
// 由 打包.py 插在 ui.js 之前；ui.js / district.js 里的接线点都写在 打包.py 的 PATCHES 里。
(()=>{
'use strict'
const L=window.Look={on:true,rate:1,pressure:[0,0]},ART=window.D5_ART,html=document.documentElement
html.classList.add('d5')
document.head.insertAdjacentHTML('beforeend','<style>html.d5{'+Object.entries(ART).map(([k,v])=>'--l-'+k+':url('+v+')').join(';')+'}</style>')
const $=id=>document.getElementById(id),calm=matchMedia('(prefers-reduced-motion: reduce)')
const {sin,cos,abs,min,max,PI,hypot,atan2,floor}=Math
// 颜色规矩：青=我方，红=敌方，黄铜=机械和装置，米黄=字。红色不给别的东西用
const C={ink:'#0a1013',teal:'#5fe0cc',tealD:'#12565a',red:'#ff7350',redD:'#8a2f22',gold:'#e9b765',white:'#fff4e2'}
const side=p=>p?C.red:C.teal, deep=p=>p?C.redD:C.tealD
let sd=9
const rnd=()=>(sd=sd*16807%2147483647)/2147483647, span=(a,b)=>a+(b-a)*rnd()
const N=Float32Array.from({length:65536},rnd)
const noise=(x,y)=>{const u=floor(x),v=floor(y);let a=x-u,b=y-v;a=a*a*(3-2*a);b=b*b*(3-2*b)
 const k=(i,j)=>N[((v+j&255)<<8)+(u+i&255)];return (k(0,0)*(1-a)+k(1,0)*a)*(1-b)+(k(0,1)*(1-a)+k(1,1)*a)*b}

/* ---------- 一、蓝图棋盘：底、格线用 05C 分层图，这里画归属、格号、徽记、魔晶、战线 ---------- */
const M=5,W=690,H=644,Q=1.6,cw=138,ch=161
let chart,land=Array(20).fill(-1),anim=[],occupied=Array(20).fill(false);const crystalSet=new Set(),img={}
for(const k of ['cell-0','cell-1','tile-0','tile-1','crystal']){img[k]=new Image;img[k].onload=()=>drawChart();img[k].src=ART[k]}
document.fonts.load('20px D5Digits').then(()=>drawChart())
const cellPath=i=>[(i%5)*cw,floor(i/5)*ch]
function blob(g,i,t=1,dir=null){ // 归属从来路漫过去，前沿参差
 const [x,y]=cellPath(i);g.beginPath();if(t>=1||!dir){g.rect(x,y,cw,ch);return}
 const cx=x+cw/2,cy=y+ch/2,L0=cw*abs(dir[0])/2+ch*abs(dir[1])/2,P=(cw*abs(dir[1])+ch*abs(dir[0]))/2,f=-L0+t*(2*L0+34),nx=-dir[1],ny=dir[0]
 g.moveTo(cx-dir[0]*L0-nx*P,cy-dir[1]*L0-ny*P)
 for(let k=0;k<=18;k++){const s=-P+2*P*k/18,q=min(L0,f-34*noise(k*.9+i*7,3));g.lineTo(cx+dir[0]*q+nx*s,cy+dir[1]*q+ny*s)}
 g.lineTo(cx-dir[0]*L0+nx*P,cy-dir[1]*L0+ny*P);g.closePath()
}
function paintLand(g,p,i,t,dir){
 const [x,y]=cellPath(i);g.save();blob(g,i,t,dir);g.clip()
 const im=img[(occupied[i]||crystalSet.has(i)?'tile-':'cell-')+p];if(im.complete)g.drawImage(im,x,y,cw,ch);g.restore()
}
const shape=(g,p)=>{g.beginPath();for(const s of p){s.forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.closePath()}}
const MARK=[[[[0,-15],[5,-5],[3,13],[0,17],[-3,13],[-5,-5]],[[-22,-13],[-6,1],[-5,12],[-15,5]],[[22,-13],[6,1],[5,12],[15,5]]],[[[-19,-11],[-9,-1],[0,-15],[9,-1],[19,-11],[15,9],[-15,9]],[[-15,12],[15,12],[15,15],[-15,15]]]]
function mark(g,x,y,p,k=1,ring=true){g.save();g.translate(x,y);g.scale(k,k);g.globalAlpha=.62;g.fillStyle=g.strokeStyle=p?'#ff9774':'#8cdbcf';if(ring){g.lineWidth=1;g.globalAlpha=.4;g.beginPath();g.arc(0,0,27,0,7);g.stroke();g.globalAlpha=.62}shape(g,MARK[p]);g.fill();g.restore()}
function gem(g,x,y){ // 魔晶：切面菱形
 g.save();g.translate(x,y);const f=(c,p)=>{g.fillStyle=c;shape(g,[p]);g.fill()};const q=g.createRadialGradient(0,0,4,0,0,52);q.addColorStop(0,'#a8dff055');q.addColorStop(1,'#a8dff000');g.fillStyle=q;g.fillRect(-60,-60,120,120)
 f('#f6f0dc',[[0,-32],[0,32],[-16,2]]);f('#1d6a80',[[0,-32],[16,2],[0,32]]);f('#cfe6e6',[[0,-32],[-16,2],[-4,4]]);f('#3f94a6',[[0,-32],[5,5],[16,2]]);g.strokeStyle='#f6ecd0';g.lineWidth=1.4;shape(g,[[[0,-32],[16,2],[0,32],[-16,2]]]);g.stroke();g.restore()}
function edges(g,p){ // 战线：只描连片领地的外缘，粗一档，敌我交界最醒目
 const own=(c,r)=>c>=0&&r>=0&&c<5&&r<4&&land[r*5+c]===p,seg=[]
 for(let r=0;r<4;r++)for(let c=0;c<5;c++)if(own(c,r)){const foe=(a,b)=>a>=0&&b>=0&&a<5&&b<4&&land[b*5+a]===1-p
  for(const [a,b,x,y,u,v,ix,iy] of [[c-1,r,c*cw,r*ch,c*cw,(r+1)*ch,1,0],[c+1,r,(c+1)*cw,r*ch,(c+1)*cw,(r+1)*ch,-1,0],[c,r-1,c*cw,r*ch,(c+1)*cw,r*ch,0,1],[c,r+1,c*cw,(r+1)*ch,(c+1)*cw,(r+1)*ch,0,-1]])if(foe(a,b))seg.push([x,y,u,v,ix,iy])}
 g.save();g.lineCap='square';for(const [w,o,al] of [[9,4.5,.22],[2.8,1.6,1]]){g.strokeStyle=p?'#ff7a5a':'#74e6da';g.globalAlpha=al;g.lineWidth=w;g.beginPath();for(const [x,y,u,v,ix,iy] of seg){g.moveTo(x+ix*o,y+iy*o);g.lineTo(u+ix*o,v+iy*o)}g.stroke()}g.restore()
}
function drawChart(){
 if(!chart)return
 const g=chart.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,chart.width,chart.height);g.setTransform(Q,0,0,Q,M*Q,M*Q)
 const busy=new Set(anim.map(a=>a.i))
 // 中立地没有单独的图：拿空底板去色压暗
 for(let i=0;i<20;i++){if(land[i]<0||busy.has(i)){const [x,y]=cellPath(i);if(img['tile-0'].complete){g.filter='saturate(.1) brightness(.62)';g.drawImage(img['tile-0'],x,y,cw,ch);g.filter='none'}}if(land[i]>=0&&!busy.has(i))paintLand(g,land[i],i)}
 for(const a of anim){if(a.from>=0)paintLand(g,a.from,a.i);if(a.t>0)paintLand(g,land[a.i],a.i,a.t,a.dir)}
 if(!anim.length){edges(g,0);edges(g,1)}
 for(let i=0;i<20;i++){const [x,y]=cellPath(i);if(occupied[i])continue
  if(crystalSet.has(i)&&img.crystal.complete)g.drawImage(img.crystal,x+cw/2-43,y+ch/2-60.5,86,125)}
}
L.reset=()=>{chart=null}
L.decorate=(state,crystals)=>{
 if(!chart||!chart.isConnected){$('chart')?.remove();chart=document.createElement('canvas');chart.id='chart';chart.width=(W+2*M)*Q;chart.height=(H+2*M)*Q;$('field').before(chart)}
 crystalSet.clear();crystals.forEach(i=>crystalSet.add(i));occupied=state.board.map(u=>!!u)
 if(!held){land=state.land.slice();anim=[]}
 drawChart()
 document.querySelectorAll('#field .cell').forEach((el,i)=>{const u=state.board[i];if(!u)return
  el.insertAdjacentHTML('beforeend','<i class="no">'+String(i+1).padStart(2,'0')+'</i>')
  for(const d of [1,5]){if(d===1&&i%5===4||state.board[i+d]?.owner!==u.owner)continue
   el.insertAdjacentHTML('beforeend','<i class="tie '+(d===5?'down':'over')+(u.owner?' r':'')+'"></i>')}})
}

/* ---------- 机械翻牌：盯着原界面的数字，变了就翻，规则和原界面都不用改 ---------- */
const leaf=(cls,c)=>{const e=document.createElement('i');e.className=cls;const b=document.createElement('b');b.textContent=c;e.append(b);return e}
class Drum{ // 一位数字
 constructor(c){this.c=c;this.el=document.createElement('span');this.el.className='drum';this.hi=leaf('hi',c);this.lo=leaf('lo',c);this.el.append(this.hi,this.lo)}
 flip(c,ms){const was=this.c;this.c=c;const a=leaf('hi fly',was),b=leaf('lo fly',c);this.hi.firstChild.textContent=c;this.el.append(a,b)
  const x=a.animate([{transform:'rotateX(0)',filter:'brightness(1)'},{transform:'rotateX(-90deg)',filter:'brightness(.35)'}],{duration:ms*.5,easing:'ease-in',fill:'both'}),y=b.animate([{transform:'rotateX(90deg)',filter:'brightness(1.5)'},{transform:'rotateX(0)',filter:'brightness(1)'}],{duration:ms*.5,delay:ms*.5,easing:'cubic-bezier(.3,1.5,.6,1)',fill:'both'})
  return y.finished.catch(()=>{}).then(()=>{this.lo.firstChild.textContent=c;a.remove();b.remove();sound('flap',this.loud)})}
}
class Flap{
 constructor(kind,p,r){this.kind=kind;this.v=null;this.want=null;this.el=document.createElement('div');this.el.className='flap k-'+kind+(p?' rival':' ally');this.el.style.setProperty('--r',r);this.box=document.createElement('div');this.box.className='drums';this.tag=document.createElement('em');this.el.append(this.box,this.tag)}
 set(v,now){if(this.kind==='total')return this.stampTo(v,now);this.want=v;if(now||this.v===null||calm.matches){this.build(String(v));this.v=v;return}if(!this.going)this.run()}
 // 总分是刷在斜牌上的黑字，不翻片：数字快速滚过去，到位时一顿
 stampTo(v,now){if(v===this.want)return;const a=this.v??v,b=this.box;this.want=this.v=v;cancelAnimationFrame(this.raf);b.dataset.n=String(v).length;if(now||calm.matches||a===v){b.textContent=v;return}
  const t0=performance.now(),D=(180+min(260,abs(v-a)*9))/max(.05,L.rate),go=t=>{const k=min(1,max(0,(t-t0)/D));b.textContent=Math.round(a+(v-a)*(1-(1-k)**2));if(k<1){if(floor(k*6)!==this.tick){this.tick=floor(k*6);sound('flap',.7)}this.raf=requestAnimationFrame(go)}else{sound('slam',.45);play(b,[{scale:1.26},{scale:.95,offset:.5},{scale:1}],{duration:240,easing:'ease-out'})}};this.raf=requestAnimationFrame(go)}
 build(s){this.drums=[...s].map(c=>new Drum(c));this.box.replaceChildren(...this.drums.map(d=>d.el));this.el.dataset.n=s.length;for(const d of this.drums)d.loud=.6}
 async run(){this.going=true
  while(this.v!==this.want){const to=this.want,up=to>this.v,s=String(to),n=max(s.length,String(this.v).length),old=String(this.v).padStart(n,' ')
   if(this.drums.length!==n)this.build(old)
   const ms=120/max(.05,L.rate)
   await Promise.all(this.drums.map(async(d,i)=>{const t=s.padStart(n,' ')[i];if(d.c===t)return
    // 经过中间的数字一格格翻，最多四下
    const a=d.c===' '?0:+d.c,b=t===' '?0:+t,k=min(2,max(1,(up?b-a+10:a-b+10)%10||1));for(let j=1;j<=k;j++){const m=j===k?t:String(((up?b-(k-j):b+(k-j))%10+10)%10);await d.flip(m,ms)}}))
   if(s.length!==n)this.build(s);this.v=to}
  this.going=false}
}
let flaps
/* ---------- 阅读卡与落子预览 ---------- */
let readT=0
function read(card){
 clearTimeout(readT);const b=$('read5');if(!b)return;if(!card||$('arena').classList.contains('dragging')){b.classList.remove('on');return}
 readT=setTimeout(()=>{if(!card.isConnected)return;const q=s=>card.querySelector(s),p=q('.portrait');if(!p)return
  const art=document.createElement('div');art.className=p.className;const hd=document.createElement('div'),tx=document.createElement('div'),n=document.createElement('b');hd.className='hd';tx.className='txt';n.textContent=q('.name').textContent;hd.append(n)
  for(const s of ['.rank','.pattern'])if(q(s))hd.append(q(s).cloneNode(true));tx.append(hd,q('.desc').cloneNode(true));b.replaceChildren(art,q('.power').cloneNode(true),tx)
  const A=$('arena').getBoundingClientRect(),c=card.getBoundingClientRect(),k=1920/A.width,x=(c.x+c.width/2-A.x)*k-168;b.style.left='calc('+max(486,min(1098,x)).toFixed(1)+'*var(--p))';b.classList.add('on')},b.classList.contains('on')?0:110)}
function mountRead(a){
 const b=document.createElement('div');b.id='read5';b.setAttribute('aria-hidden','true');a.append(b);const hand=$('hand')
 hand.addEventListener('pointerover',e=>{if(e.pointerType!=='touch'&&!e.buttons)read(e.target.closest('.card'))});hand.addEventListener('pointerleave',()=>read(null))
 hand.addEventListener('focusin',e=>{const c=e.target.closest('.card');if(c?.matches(':focus-visible'))read(c)});hand.addEventListener('focusout',()=>read(null));addEventListener('pointerdown',()=>read(null),true);addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '||e.key==='Escape')read(null)},true)
 // 按住 Shift 临时看明细；对局选项里可以常开
 addEventListener('keydown',e=>{if(e.key==='Shift')html.classList.add('detail')});const off=e=>{if(e.type==='blur'||e.key==='Shift')html.classList.toggle('detail',!!L.detail)};addEventListener('keyup',off);addEventListener('blur',off)}
L.keep=on=>{L.detail=on;html.classList.toggle('detail',on)}
L.effect=i=>{const d=document.querySelector('#hand .card:nth-child('+(i+1)+') .desc');return d?'　'+[...d.childNodes].map(n=>n.textContent).join(''):''}
// 预览只先说三件事：赚多少、夺几格、（棋盘上标着）谁受影响。原来那一长串收进明细
L.tell=(o,full)=>{$('message').innerHTML='<span class="sum'+(o.gain<0?' bad':'')+'"><b>'+(o.gain<0?'−':'+')+abs(o.gain)+'</b>'+(o.stolen?'<span>夺 '+o.stolen+' 格</span>':'')+(o.lock?'<span>封锁对方</span>':'')+'<kbd>Shift 明细</kbd></span><span class="full">'+full+'</span>'}
function mountRig(){
 const a=$('arena'),port=document.createElement('div');port.id='port';port.setAttribute('aria-hidden','true');a.prepend(port);port.innerHTML='<i class="sky"></i>';window.Harbor.mount(port);port.insertAdjacentHTML('beforeend','<i class="stamp s0"></i><i class="stamp s1"></i><i class="siege s0"></i><i class="siege s1"></i>')
 const rig=document.createElement('div');rig.id='rig5';rig.setAttribute('aria-hidden','true');document.querySelector('main').before(rig)
 const ui=document.createElement('div');ui.id='ui5';ui.setAttribute('aria-hidden','true');ui.innerHTML=['fade','name','wire'].map(k=>'<i class="'+k+' s0"></i><i class="'+k+' s1"></i>').join('')+'<i class="hd l"></i><i class="hd c"></i><i class="hd r"></i>';a.querySelector('header').before(ui)
 flaps=[0,1].map(p=>({total:new Flap('total',p,0),rows:[0,1,2,3].map(r=>new Flap('row',p,r))}));for(const f of flaps)rig.append(f.total.el,...f.rows.map(x=>x.el))
 let fresh=true
 const sync=()=>{if($('arena').querySelector('.card.dragging'))read(null);if(!document.body.hasAttribute('data-district')){fresh=true;return}
  const T=[0,1].map(p=>{const t=$('hero'+p).querySelector('.total'),f=flaps[p].total;if(!t)return null;const v=parseInt(t.textContent)||0,est=t.classList.contains('estimate');if(!est)f.set(v,fresh);f.el.classList.toggle('est',est);if(est)f.tag.textContent='→ '+v
   else{const won=[...$('rows'+p).children].slice(0,4).reduce((n,s)=>n+(parseInt(s.textContent)||0),0);f.tag.textContent=held||v<=won?'':won+' ＋ '+(v-won)}
   ;[...$('rows'+p).children].slice(0,4).forEach((s,r)=>{const f=flaps[p].rows[r],n=parseInt(s.textContent)||0,pre=s.classList.contains('projected'),win=s.classList.contains('winning');if(!pre)f.set(n,fresh);if(!pre)f.el.classList.toggle('lead',win);f.el.classList.toggle('est',pre);f.tag.textContent=pre?'→ '+n:win?'+6':''});return est?null:v})
  fresh=false
  if(T[0]!==null&&T[1]!==null)for(const p of [0,1]){L.pressure[p]=max(0,min(1,(T[1-p]-T[p]-4)/16));window.Heroes?.press(p,L.pressure[p]);port.querySelector('.siege.s'+p).style.setProperty('--k',L.pressure[p])}
  const m=($('round').textContent.match(/第\s*(\d+)\s*手/)||[])[1]??'–';const st=$('stampNo');if(st&&st.textContent!==m){st.textContent=m;st.parentNode.animate?.([{scale:1.35},{scale:1}],{duration:190,easing:'ease-in'})}
  document.querySelectorAll('.meter .module').forEach(m=>{m.dataset.kit=m.querySelector('small')?.textContent??''})
  const ch=$('chapter5');if(ch)ch.textContent=$('round').textContent.replace(/[·\s]*第\s*\d+\s*手/,'').replace(/^.*第\s*(\d+)\s*章/,(_,n)=>'第'+'一二三四五'[n-1]+'章')
  const foe=/对手/.test($('turn').textContent);a.classList.toggle('foeTurn',foe)}
 const o=new MutationObserver(sync);for(const id of ['hero0','hero1','rows0','rows1','round','turn'])o.observe($(id),{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']})
 $('round').insertAdjacentHTML('beforebegin','<div id="stamp5"><small>第</small><b id="stampNo">1</b><small>手</small></div>');document.querySelector('.brand h1').insertAdjacentHTML('afterend','<span id="chapter5"></span>')
 mountRead(a)
 // 手牌每次重画后补短句，长名字缩一号
 const brief=()=>{document.querySelectorAll('#hand .card').forEach(c=>{c.classList.toggle('long',c.querySelector('.name').textContent.length>4);const d=c.querySelector('.desc'),s=window.D5_SHORT[(c.querySelector('.portrait').className.match(/\bu(\d+)/)||[])[1]];if(s&&!c.querySelector('.brief')){const b=document.createElement('span');b.className='brief';for(const t of s){const e=document.createElement('span');e.textContent=t;b.append(e)}d.after(b)}})}
 new MutationObserver(brief).observe($('hand'),{childList:true});brief()
 // 主将的视线：我方跟着指针，敌方看向自己刚盯上的格子
 a.addEventListener('pointermove',e=>{const b=a.getBoundingClientRect(),x=(e.clientX-b.x)/b.width,y=(e.clientY-b.y)/b.height;window.Heroes?.look(0,max(-.5,min(.28,(x-.52)*.75)),max(-.12,min(.24,(y-.28)*.4)))})
 addEventListener('pointerdown',()=>L.skip(),true);addEventListener('keydown',()=>L.skip(),true)
 sync()
}
// 等演出：按演出自己的时钟算，机器慢就多等，不会没演完就轮到下一手。窗口切到后台时用定时器兜底
let waits=[]
const done=w=>{clearTimeout(w.id);waits=waits.filter(x=>x!==w);w.r()}
L.wait=ms=>new Promise(r=>{const w={r,at:ms};w.id=setTimeout(()=>done(w),ms*5/max(.05,L.rate)+800);waits.push(w);if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}})
// 点一下或按任意键，可以跳过正在放的领袖技
L.skip=()=>{if(!L.skill||!held)return;L.skill=false;L.fast=true}
document.readyState==='loading'?addEventListener('DOMContentLoaded',mountRig):mountRig()

/* ---------- 二、出牌演出 ---------- */
const wide=(p,on)=>{html.classList.toggle('wide'+p,!!on);window.Heroes?.wide(p,on)}
let held=null,run=0,fx,fg,parts=[],clock=0,jobs=[],raf=0,last=0,kick=0,kickDir=[0,0]
L.hold=old=>{L.stop();held=old;land=old.land.slice();anim=[]}
L.now=()=>raf?clock:-1
L.stop=()=>{run++;jobs=[];for(const w of waits)clearTimeout(w.id);waits=[];parts=[];anim=[];held=null;kick=0;cancelAnimationFrame(raf);raf=0;fg?.clearRect(0,0,2000,1200);L.skill=L.fast=false;wide(0);wide(1);const t=document.querySelector('main .table');if(t)t.style.translate='';document.querySelectorAll('.cutin').forEach(e=>e.remove())}
function stage(){
 const a=$('arena');if(!fx||!fx.isConnected){fx=document.createElement('canvas');fx.id='ink';a.append(fx);fg=fx.getContext('2d')}
 const r=min(2,devicePixelRatio||1);if(fx.width!==floor(a.clientWidth*r)){fx.width=floor(a.clientWidth*r);fx.height=floor(a.clientHeight*r)}
 fg.setTransform(fx.width/1600,0,0,fx.width/1600,0,0)
}
const at=el=>{const a=$('arena').getBoundingClientRect(),b=el.getBoundingClientRect(),k=1600/a.width;return {x:(b.x-a.x+b.width/2)*k,y:(b.y-a.y+b.height/2)*k,w:b.width*k,h:b.height*k}}
const ease=t=>1-(1-t)**3, clamp=t=>max(0,min(1,t))
const add=(life,draw)=>parts.push({t0:clock,life,draw})
const poly=(g,p)=>{g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.closePath()}
// 光斑贴图：先画好再贴，比每帧模糊便宜得多
const glow={}
const orb=(g,x,y,r,col,a=1)=>{let c=glow[col];if(!c){c=glow[col]=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),t=q.createRadialGradient(32,32,0,32,32,32);t.addColorStop(0,col);t.addColorStop(.35,col+'66');t.addColorStop(1,col+'00');q.fillStyle=t;q.fillRect(0,0,64,64)}
 g.globalAlpha=a;g.drawImage(c,x-r,y-r,2*r,2*r);g.globalAlpha=1}
// 火星：飞出去会减速、会落、会冷却变暗
function splat(x,y,col,n,force,dir=null,spread=PI){
 const d=Array.from({length:floor(n*1.7)},()=>{const a=(dir===null?-PI/2:dir)+span(-spread,spread),v=force*span(.35,2.1);return [cos(a)*v,sin(a)*v*.8,span(.8,2.6),span(.45,1)]})
 add(720,(g,t)=>{g.globalCompositeOperation='lighter';g.lineCap='round'
  for(const [u,v,w,l] of d){const q=t/l;if(q>=1)continue;const f=k=>[x+u*(1-(1-k)**2.6),y+v*(1-(1-k)**2.6)+95*k*k],[a,b]=f(q),[c,e]=f(max(0,q-.09))
   g.globalAlpha=(1-q)**.7;g.strokeStyle=q<.3?C.white:col;g.lineWidth=w*(1-q*.6);g.beginPath();g.moveTo(c,e);g.lineTo(a,b);g.stroke()}})
}
// 碎片：对方的珐琅被掀飞，带受光边
function scraps(x,y,col,n,dir){
 const d=Array.from({length:n},()=>[span(-70,70),span(-44,44),dir[0]*span(50,230)+span(-50,50),dir[1]*span(40,120)-span(40,150),span(8,24),span(6,15),span(0,6),span(-8,8)])
 add(760,(g,t)=>{for(const [u,v,p,q,w,h,a,s] of d){g.save();g.translate(x+u+p*ease(t),y+v+q*ease(t)+240*t*t);g.rotate(a+s*t);g.scale(1,cos(a+s*t*2));g.globalAlpha=1-clamp((t-.6)/.4)
  g.fillStyle=deep(col===C.red?1:0);poly(g,[[-w/2,-h/2],[w/2,-h/3],[w/3,h/2],[-w/3,h/3]]);g.fill();g.strokeStyle=col;g.lineWidth=1.3;g.stroke();g.restore()}})
}
// 光刃：细、快、中间白热；尾巴断成几缕
function brush(a,b,col,w=15,life=330,bend=.1){
 const dx=b.x-a.x,dy=b.y-a.y,len=hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,mx=(a.x+b.x)/2+nx*len*bend,my=(a.y+b.y)/2+ny*len*bend
 const pt=(t,o)=>{const q=1-t,X=q*q*a.x+2*q*t*mx+t*t*b.x,Y=q*q*a.y+2*q*t*my+t*t*b.y;return [X+nx*o,Y+ny*o]}
 const wisps=Array.from({length:6},()=>[span(-1,1),span(0,.25),span(.75,1)])
 add(life,(g,t)=>{const h=ease(clamp(t/.4)),e=clamp((t-.32)/.68)**1.3;g.globalCompositeOperation='lighter'
  const rib=(k,c,al)=>{g.globalAlpha=al*(1-e*.7);g.fillStyle=c;g.beginPath();for(let i=0;i<=16;i++){const q=e+(h-e)*i/16;g.lineTo(...pt(q,w*k*sin(PI*i/16)**.8*(.25+.75*i/16)))}for(let i=16;i>=0;i--){const q=e+(h-e)*i/16;g.lineTo(...pt(q,-w*k*sin(PI*i/16)**.8*(.25+.75*i/16)))}g.fill()}
  if(h>e){rib(1.5,col,.14);rib(.75,col,.4);rib(.2,C.white,1)
   g.strokeStyle=col;g.lineWidth=1.2;for(const [o,s,m] of wisps){g.globalAlpha=.6*(1-e);g.beginPath();for(let i=0;i<=10;i++){const q=max(e,s*h)+(h*m-max(e,s*h))*i/10;g.lineTo(...pt(q,o*w*(1+t)))}g.stroke()}
   const [X,Y]=pt(h,0);orb(g,X,Y,w*2.6*(1-e),col,.9)}})
}
// 斩痕：先一道黑，再一道白热。黑的那一层是力量感的来源
function slash(x,y,ang,len,col){
 add(330,(g,t)=>{const h=clamp(t/.16),e=clamp((t-.3)/.7)**1.4,w=20*(1-e);g.translate(x,y);g.rotate(ang)
  const a=-len+2*len*e*.55,b=-len+2*len*h,cut=(k,c,al)=>{g.globalAlpha=al;g.fillStyle=c;g.beginPath();g.moveTo(a,0);g.quadraticCurveTo((a+b)/2,-w*k,b,0);g.quadraticCurveTo((a+b)/2,w*k*.5,a,0);g.fill()}
  cut(1.25,'#000',.92);g.globalCompositeOperation='lighter';cut(1.9,col,.2);cut(.85,col,.95);cut(.4,C.white,1);orb(g,0,0,len*.7*(1-e),col,.5)})
}
// 撞击：一帧白，一圈冲击波，一条横向镜头光
function burst(x,y,r,col){
 add(300,(g,t)=>{g.globalCompositeOperation='lighter';const o=1-ease(t);orb(g,x,y,r*(1.3+.7*t),col,.85*o);orb(g,x,y,r*.75,C.white,clamp(1-t*4))
  g.strokeStyle=col;g.globalAlpha=o;g.lineWidth=7*o;g.beginPath();g.ellipse(x,y,r*(.7+1.15*ease(t)),r*(.52+.8*ease(t)),0,0,7);g.stroke()
  g.fillStyle=C.white;g.globalAlpha=o*.9;g.beginPath();g.ellipse(x,y,r*2.5*ease(clamp(t*3)),2.6*o,0,0,7);g.fill()})
}
// 砸牌的尘：贴着桌面往外滚
function press(c){
 const d=Array.from({length:18},(_,i)=>{const a=i/18*2*PI+span(-.1,.1);return [cos(a),sin(a),span(24,60),span(16,34)]})
 add(620,(g,t)=>{for(const [u,v,p,r] of d){const m=ease(t);orb(g,c.x+u*(c.w*.46+p*m),c.y+v*(c.h*.46+p*.6*m),r*(.6+m),'#8d8272',.22*(1-t))}})
}
function figure(x,y,text,col,big){
 add(big?760:640,(g,t)=>{const s=t<.08?.6:t<.17?1.28:1,y1=y-26*ease(clamp((t-.17)/.5));g.save();g.translate(x,y1);g.scale(s,s);g.globalAlpha=1-clamp((t-.82)/.18)
  g.font=(big?52:40)+'px D5Digits,Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle=C.ink;g.lineWidth=11;g.strokeText(text,0,0);g.fillStyle=col;g.fillText(text,0,0);g.restore()})
}
function frame(now){
 const dt=min(50,now-last)*L.rate*(L.fast?7:1);last=now;clock+=dt
 while(jobs.length&&jobs[0].t<=clock){const j=jobs.shift();try{j.f()}catch(e){console.error(e)}}
 fg.clearRect(0,0,1600,1000)
 parts=parts.filter(p=>clock-p.t0<p.life)
 for(const p of parts){fg.save();p.draw(fg,clamp((clock-p.t0)/p.life));fg.restore()}
 let dirty=false
 for(const a of anim)if(clock>=a.t0){a.t=ease(clamp((clock-a.t0)/a.d));dirty=true}
 if(anim.length&&anim.every(a=>clock>=a.t0+a.d)){anim=[];dirty=true}
 if(dirty)drawChart()
 const t=document.querySelector('main .table')
 kick*=Math.exp(-dt/52);if(kick>.4){const s=floor(clock/33)%2?1:-1;t.style.translate=(kickDir[0]*kick*s)+'px '+(kickDir[1]*kick*s)+'px'}else if(kick){kick=0;t.style.translate=''}
 for(const w of [...waits])if(clock>=w.at)done(w)
 if(!jobs.length)L.fast=false
 raf=waits.length||jobs.length||parts.length||anim.length||kick?requestAnimationFrame(frame):0
}
// 领袖技砸下去的那一下：由主将动作的命中帧触发
L.impact=p=>{if(!L.skill||calm.matches)return;stage();const c={x:p?1600-213:213,y:712};sound('slam');kick=max(kick,9);kickDir=[.5,1];burst(c.x,c.y,150,side(p));splat(c.x,c.y,side(p),30,330,-PI/2,1.5);press({x:c.x,y:c.y,w:260,h:40})
 const d=Array.from({length:22},()=>[span(0,2*PI),span(.55,1),span(1,3.4)]);add(380,(g,t)=>{g.globalCompositeOperation='lighter';g.strokeStyle=side(p);g.lineCap='round';for(const [a,l,w] of d){const r0=190+330*ease(t),r1=r0+150*l*(1-t);g.globalAlpha=.75*(1-t);g.lineWidth=w;g.beginPath();g.moveTo(c.x+cos(a)*r0,c.y-250+sin(a)*r0);g.lineTo(c.x+cos(a)*r1,c.y-250+sin(a)*r1);g.stroke()}})
 if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}}
const play=(el,kf,o)=>{if(!el)return;const a=el.animate(kf,o);a.playbackRate=L.rate;return a}

/* ---------- 三、声音：铁、尘、刃，全部现合成 ---------- */
let ac,nb
function sound(kind,v=1){
 if(!L.audible||!window.AudioContext)return
 try{ac=ac||new AudioContext();if(ac.state==='suspended'){ac.resume().catch(()=>{});if(ac.state==='suspended'&&!navigator.userActivation?.hasBeenActive)return}
  if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1}
  const t=ac.currentTime+.004
  const hiss=(type,f0,f1,d,g,q=.8)=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=nb;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);a.gain.setValueAtTime(g*v,t);a.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(f).connect(a).connect(ac.destination);s.start(t,rnd()*.5);s.stop(t+d+.02)}
  const tone=(type,f0,f1,d,g)=>{const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);a.gain.setValueAtTime(g*v,t);a.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.02)}
  if(kind==='slam'){tone('sine',150,42,.2,.42);hiss('lowpass',2600,300,.085,.38);hiss('bandpass',900,500,.05,.3,2)}
  if(kind==='wash')hiss('bandpass',700,2400,.21,.13,1.1)
  if(kind==='rip'){hiss('highpass',1700,4200,.13,.16);tone('triangle',210,70,.12,.16)}
  if(kind==='link')tone('triangle',330*v,350*v,.1,.09)
  if(kind==='cut'){hiss('highpass',3800,1200,.09,.2);tone('square',120,48,.09,.05)}
  if(kind==='fire'){tone('square',180,90,.05,.07);tone('sine',920,610,.26,.08);hiss('bandpass',2400,900,.07,.16,3)}
  if(kind==='flap'){hiss('bandpass',2900,1500,.028,.20,3);tone('square',210,120,.022,.05)}
  if(kind==='hero'){hiss('bandpass',300,1900,.3,.2,.7);tone('sawtooth',98,147,.34,.05)}
 }catch{}
}

/* 把规则给的事件，按先后排成看得懂的一串：出手 → 命中 → 连阵 → 夺地 → 装置 → 记分 */
L.strike=({old,events,action,player:p,cards,score,face,skill,quick,audible})=>{
 stage();L.audible=audible
 const id=++run,cell=action.cell,K=quick?.45:1,shown=old.board.map(u=>u?u.power:null)
 const el=i=>$('c'+i),pos=i=>at(el(i)),foe=1-p
 const card=el(cell).querySelector('.unit')
 const num=(i,v)=>{const b=el(i).querySelector('.power');if(b)b.textContent=v}
 const socket=(o,k)=>document.querySelector('[data-socket="'+o+'-'+k+'"]')
 old.board.forEach((u,i)=>{if(u)num(i,u.power)})
 num(cell,cards[old.hands[p][action.slot]].power);shown[cell]=cards[old.hands[p][action.slot]].power
 // 分数先退回旧值，等牌落稳了再跳
 const owner=old.board.map(u=>u?u.owner:null);owner[cell]=p
 const rowsNow=()=>{for(const o of [0,1])[...$('rows'+o).children].forEach((s,r)=>{let n=0;for(let c=0;c<5;c++){const i=r*5+c;if(owner[i]===o&&shown[i])n+=shown[i]}if(s.textContent!==''+n){s.textContent=n}})}
 const before=score(old).total,after=events.final
 const total=o=>$('hero'+o).querySelector('.total')
 ;[0,1].forEach(o=>total(o).textContent=before[o])
 $('turn').textContent=p?'对手出牌':'战力结算'
 for(const o of [0,1])[...$('rows'+o).children].forEach((s,r)=>{let n=0;for(let c=0;c<5;c++){const u=old.board[r*5+c];if(u&&u.owner===o)n+=u.power}s.textContent=n;s.classList.toggle('winning',score(old).rows[o][r]>score(old).rows[1-o][r])})
 card.style.visibility='hidden'
 let T=30;const q=[],go=(t,f)=>q.push({t,f:()=>{if(id===run)f()}})
 if(calm.matches){card.style.visibility='';held=null;land=events.land.slice();drawChart();[0,1].forEach(o=>total(o).textContent=after[o]);events.powers.forEach((v,i)=>v!=null&&num(i,v));return 420}
 // 0 领袖技：镜头拉远到全身，名牌砸在主将脚下，不盖棋盘。点一下可跳过
 const solid=html.classList.contains('solid'+p)
 if(skill){const D=solid?1040:620;L.skill=true;go(T,()=>{sound('hero');wide(p,1);$('arena').insertAdjacentHTML('beforeend','<div class="cutin '+(p?'r':'')+'"><small>领袖技</small><b>'+skill+'</b></div>');document.querySelectorAll('.cutin *').forEach(e=>e.getAnimations().forEach(a=>a.playbackRate=L.rate))});T+=D;go(T+40,()=>{L.skill=false;wide(p,0);document.querySelector('.cutin')?.remove()})}
 // 主将先动手，牌随后到
 const hurt=events.some(e=>(e.delta<0)||(e.type==='land'&&e.stolen)),act=(o,n,k)=>window.Heroes?.act(o,n,k)
 if(window.Heroes&&!quick){if(skill)go(30,()=>act(p,'skill',1.35));else{go(T,()=>act(p,'play',1.25));T+=130}}
 go(20,()=>{const e=el(cell);if(p&&e)window.Heroes?.look(1,max(-.3,min(.2,(cell%5-4)*.07)),(floor(cell/5)-1)*.07)})
 // 1 落牌：加速砸下，停两格，桌子才震
 const P=pos(cell)
 go(T,()=>{card.style.visibility='';el(cell).style.zIndex=9;play(card,[{transform:'translate('+(p?46:-46)+'%,-88%) scale(1.62) rotate('+(p?9:-9)+'deg)',filter:'brightness(1.12)',opacity:.2},{opacity:1,offset:.3},{transform:'translate(0,0) scale(1.03) rotate(0)',filter:'none'}],{duration:165,easing:'cubic-bezier(.6,0,.95,.6)'})})
 T+=165
 go(T,()=>{sound('slam');kick=quick?3:7;kickDir=[.35,1];burst(P.x,P.y,92,side(p));press(P);play(card,[{scale:'1.08 .9'},{scale:'.97 1.04',offset:.55},{scale:'1 1'}],{duration:190});el(cell).style.zIndex='';splat(P.x,P.y+P.h*.3,side(p),16,150)})
 T+=quick?70:125
 let struck=false
 if(window.Heroes&&!quick&&hurt){go(T-60,()=>act(p,'slash',1.3));T+=215}
 const reel=()=>{if(!struck){struck=true;act(foe,'hit',1)}}
 // 2 之后每个事件都要有来处、有落点
 let src='card',lk=0,ls=0,hits=0
 const step=n=>{T+=n*K}
 for(const e of events){
  if(e.type==='land'){
   const i=e.cell,x=i%5-cell%5,y=floor(i/5)-floor(cell/5),dir=abs(x)>=abs(y)?[Math.sign(x)||1,0]:[0,Math.sign(y)]
   const t0=T,org=src,d=e.stolen?250:210
   go(t0,()=>{anim.push({i,from:land[i],t:0,t0:clock,d,dir});land[i]=p;const c=pos(i)
    if(e.stolen){reel();sound('rip');brush(org==='card'?P:at(org),c,side(p),24,320,.05);slash(c.x,c.y,-.5,96,side(p));scraps(c.x,c.y,side(foe),13,dir);splat(c.x-dir[0]*60,c.y-dir[1]*40,side(p),14,150,atan2(dir[1],dir[0]),.7);kick=max(kick,3.4);kickDir=[abs(dir[0]),abs(dir[1])]}
    else sound('wash',.8)})
   step(e.stolen?135:80);ls++;continue}
  if(e.type==='fire'||e.type==='port'){
   const s=socket(e.owner,e.slot);if(!s)continue
   const f=e.type==='fire';step(f?70:20)
   go(T,()=>{const c=at(s);sound('fire');s.classList.add('stamp');play(s,[{scale:.86},{scale:1.26,offset:.3},{scale:1}],{duration:260,easing:'ease-out'});burst(c.x,c.y,34,C.gold);if(f)brush(c,pos(e.cell),C.gold,13,360,e.owner?-.12:.12)})
   src=s;step(f?150:60);continue}
  if(e.type==='jam'){go(T,()=>{const s=socket(e.owner,e.slot);if(!s)return;const c=at(s);sound('cut',.7);slash(c.x,c.y,-.6,52,side(p));play(s,[{translate:'-5px'},{translate:'5px'},{translate:'-3px'},{translate:0}],{duration:190})});step(70);continue}
  if(!e.delta||e.type==='place')continue
  const i=e.cell,d=e.delta,origin=src
  shown[i]+=d;const v=shown[i],snap=shown.slice()
  const show=big=>{const c=pos(i);num(i,v);for(let k=0;k<20;k++)shown[k]=snap[k];rowsNow();figure(c.x,c.y+4,(d>0?'+':'−')+abs(d),d<0?side(p):C.white,big)
   const b=el(i).querySelector('.power');play(b,[{scale:1.55},{scale:.94,offset:.5},{scale:1}],{duration:230,easing:'ease-out'})}
  if(d<0){
   go(T,()=>{const c=pos(i),o=origin==='card'?P:at(origin),a=atan2(c.y-o.y,c.x-o.x);if(hypot(c.x-o.x,c.y-o.y)>150)brush(o,{x:c.x-cos(a)*46,y:c.y-sin(a)*36},side(p),12,240,.06)})
   go(T+95,()=>{const c=pos(i),h=min(1,.5+abs(d)/12);reel();sound('cut',h);slash(c.x,c.y,hits++%2?-.62:.62,118,side(p));splat(c.x,c.y,side(p),9+abs(d),150);kick=max(kick,2+3*h);kickDir=[1,.4]
    play(el(i).querySelector('.unit'),[{filter:'brightness(2.1) saturate(.2)',translate:0},{filter:'brightness(.55)',translate:'5px 2px',offset:.25},{translate:'-4px 0',offset:.5},{filter:'none',translate:0}],{duration:240});show(abs(d)>=6)})
   step(125)
  }else if(e.type==='link'&&i!==cell){
   const n=lk++;go(T,()=>{const c=pos(i);sound('link',1+n*.12);brush(P,c,side(p),17,300,n%2?.08:-.08)});go(T+70,()=>{play(el(i).querySelector('.unit'),[{translate:'0 0'},{translate:'0 -5px',offset:.35},{translate:'0 0'}],{duration:200});show(false)});step(max(48,95-n*9))
  }else{go(T+30,()=>show(d>=6));step(i===cell?80:62)}
 }
 // 3 记分：全场停住，只让两边大数字动
 step(110)
 if(!quick){const was=score(old).rows,fly=[];for(const o of [0,1]){if(before[o]===after[o])continue;for(let r=0;r<4;r++)if(was[o][r]!==events.rows[o][r]||(was[o][r]>was[1-o][r])!==(events.rows[o][r]>events.rows[1-o][r]))fly.push([o,r])}
  fly.forEach(([o,r],n)=>go(T+n*62,()=>{const a=flaps[o].rows[r].el,c=at(a),d=at(flaps[o].total.el);play(a,[{filter:'brightness(1.9)',scale:1.14},{filter:'none',scale:1}],{duration:260,easing:'ease-out'});brush(c,d,side(o),13,330,o?.16:-.16);sound('link',1+n*.1)}))
  if(fly.length)T+=fly.length*62+170
  for(const o of [0,1]){const d=after[o]-before[o];if(d)go(T+40,()=>{const c=at(flaps[o].total.el);burst(c.x,c.y,46,side(o));figure(c.x+(o?-20:20),c.y-62,(d>0?'+':'−')+abs(d),side(o),true)})}}
 go(T,()=>{held=null;for(const o of [0,1]){const a=before[o],b=after[o],t=total(o);if(a===b)continue
   t.textContent=b}
  for(const o of [0,1])[...$('rows'+o).children].forEach((s,r)=>{const w=events.rows[o][r]>events.rows[1-o][r];s.textContent=events.rows[o][r];s.classList.toggle('winning',w)})
  events.powers.forEach((v,i)=>v!=null&&num(i,v))})
 q.sort((a,b)=>a.t-b.t)
 clock=0;last=performance.now();jobs=q;if(!raf)raf=requestAnimationFrame(frame)
 return T+(quick?120:330)
}
})()
