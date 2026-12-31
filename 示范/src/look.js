// 新版战场外观与出牌演出。只管画面，不碰规则。
// 由 build.py 插在 ui.js 之前；ui.js / district.js 里的接线点都写在 build.py 的 PATCHES 里。
(()=>{
'use strict'
const on=location.hash.includes('new')
const L=window.Look={on,rate:1}
if(!on)return
document.documentElement.classList.add('look')
if(!location.hash.includes('real'))document.documentElement.classList.add('toon')
L.style=v=>{document.documentElement.classList.toggle('toon',v==='toon');window.Heroes?.style()}
if(!location.hash.includes('flat'))document.documentElement.classList.add('pose')
L.pose=v=>document.documentElement.classList.toggle('pose',v)
const $=id=>document.getElementById(id)
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const {sin,cos,abs,min,max,PI,hypot,atan2,floor}=Math
// 全场只有三种光：我方魔晄青、对方余烬红、装置的钨丝金。其余都是暗金属
const C={ink:'#07080b',teal:'#38d6c4',tealD:'#0d5a5a',red:'#ff5a36',redD:'#7a1d14',gold:'#ffc46b',white:'#fff4e2'}
const side=p=>p?C.red:C.teal, deep=p=>p?C.redD:C.tealD
// 自带随机数，不动游戏的 Math.random
let sd=9
const rnd=()=>(sd=sd*16807%2147483647)/2147483647, span=(a,b)=>a+(b-a)*rnd()
const N=Float32Array.from({length:65536},rnd)
const noise=(x,y)=>{const u=floor(x),v=floor(y);let a=x-u,b=y-v;a=a*a*(3-2*a);b=b*b*(3-2*b)
 const k=(i,j)=>N[((v+j&255)<<8)+(u+i&255)];return (k(0,0)*(1-a)+k(1,0)*a)*(1-b)+(k(0,1)*(1-a)+k(1,1)*a)*b}
const fb=(x,y)=>.55*noise(x,y)+.28*noise(x*2.1+7,y*2.1)+.17*noise(x*4.7,y*4.7+3)

/* ---------- 一、棋盘：一整块蚀刻战术台 ---------- */
const M=30,W=940,H=1004,Q=1.4           // 格子是竖的 188×251（3:4），和立绘同比例；四边各留 M 的外框
const layer=()=>{const c=document.createElement('canvas');c.width=(W+2*M)*Q;c.height=(H+2*M)*Q;const g=c.getContext('2d');g.scale(Q,Q);g.translate(M,M);return g}
const cw=W/5,ch=H/4
let base,wash,chart,land=Array(20).fill(-1),anim=[],site=0,built=-1
const coastAt=(x,y)=>fb(x/170+site*9,y/170+4)
function plate(tint){ // null 裸铁 / 0 我方珐琅 / 1 对方珐琅。先造高低，再用同一盏灯打亮
 const g=layer(),w=g.canvas.width,h=g.canvas.height,s=2,sw=w/s|0,sh=h/s|0
 const t=document.createElement('canvas');t.width=sw;t.height=sh
 const tg=t.getContext('2d'),im=tg.createImageData(sw,sh),d=im.data,z=new Float32Array(sw*sh)
 for(let y=0,i=0;y<sh;y++)for(let x=0;x<sw;x++,i++){const X=x*s/Q,Y=y*s/Q
  z[i]=5*fb(X/90,Y/90)+.45*noise(X/11,Y/11)+.34*noise(X/2.2,Y/2.2)+.3*noise(X/90,Y/3.2)
  // 砸出来的凹痕与划痕
  const q=noise(X/24+9,Y/24+3);if(q>.86)z[i]-=(q-.86)*9
  const c=abs(noise(X/160+Y/90,Y/200-X/140)-.5);if(c<.004)z[i]-=1.2}
 const col=tint===null?[50,52,56]:tint?[86,27,21]:[14,64,67], warm=[[1.12,1,.84],[1.16,1.02,.76],[.92,.98,1.14]][site]
 for(let y=0,i=0;y<sh;y++)for(let x=0;x<sw;x++,i++){
  const X=x*s/Q-M,Y=y*s/Q-M,zx=z[i]-z[max(0,i-1)],zy=z[i]-z[max(0,i-sw)]
  const inv=1/Math.sqrt(zx*zx+zy*zy+1),nx=-zx*inv,ny=-zy*inv
  const dif=max(0,-nx*.55-ny*.6+inv*.58)
  // 吊灯在左上方，远端自然沉下去
  const lamp=.36+1.02*Math.exp(-(((X-330)/520)**2+((Y-300)/620)**2))
  const sheen=max(0,-nx*.5-ny*.5+inv*.72)**(tint===null?20:26)*(tint===null?46:62)
  const wear=tint===null?0:max(0,fb(X/48+40*tint,Y/48+8)-.6)*2.6, e=min(X+M,Y+M,W+M-X,H+M-Y),ed=min(1,.35+e/44)
  for(let c=0;c<3;c++){const b=col[c]+([64,60,56][c]-col[c])*min(1,wear);d[i*4+c]=(b*dif*1.25+sheen*warm[c])*lamp*warm[c]*ed}
  d[i*4+3]=255}
 tg.putImageData(im,0,0)
 g.save();g.setTransform(1,0,0,1,0,0);g.imageSmoothingQuality='high';g.drawImage(t,0,0,w,h);g.restore()
 return g
}
function etch(g,ink,a){ // 蚀刻海图：三块底板共用同一套线，跨格连续
 g.save();g.strokeStyle=ink;g.fillStyle=ink;const st=8
 for(const [lv,lw,al] of [[.43,.7,.35],[.5,1.3,.8],[.56,.7,.35]]){
  g.globalAlpha=a*al;g.lineWidth=lw;g.beginPath()
  for(let y=0;y<H;y+=st)for(let x=0;x<W;x+=st){
   const v=[coastAt(x,y),coastAt(x+st,y),coastAt(x+st,y+st),coastAt(x,y+st)].map(n=>n-lv),p=[]
   const cut=(i,j,x0,y0,x1,y1)=>{if(v[i]*v[j]<0){const t=v[i]/(v[i]-v[j]);p.push([x0+(x1-x0)*t,y0+(y1-y0)*t])}}
   cut(0,1,x,y,x+st,y);cut(1,2,x+st,y,x+st,y+st);cut(2,3,x+st,y+st,x,y+st);cut(3,0,x,y+st,x,y)
   for(let i=0;i+1<p.length;i+=2){g.moveTo(...p[i]);g.lineTo(...p[i+1])}}
  g.stroke()}
 g.globalAlpha=a*.28;g.lineWidth=.7
 for(const r of [150,290,470]){g.beginPath();g.arc(W/2,H/2,r,0,7);g.stroke()}
 g.restore()
}
const cellPath=i=>[(i%5)*cw,floor(i/5)*ch]
function build(){
 built=site;sd=77+site
 base=plate(null);etch(base,'#c9a878',.42)
 wash=[0,1].map(p=>{const g=plate(p);etch(g,p?'#ffb08a':'#9af2e2',.34)
  // 双方底纹方向不同，色弱也分得清
  g.save();g.beginPath();g.rect(0,0,W,H);g.clip();g.globalAlpha=.16;g.strokeStyle='#000';g.lineWidth=2
  for(let x=-H;x<W+H;x+=11){g.beginPath();g.moveTo(x,0);g.lineTo(x+(p?H:0),H);g.stroke()}
  g.restore();return g})
 const g=base;g.save()
 // 外框：一道黑铁，一道磨亮的铜，没有卡通角花
 g.strokeStyle='#050608';g.lineWidth=20;g.strokeRect(-17,-17,W+34,H+34)
 const t=g.createLinearGradient(0,0,W,H);t.addColorStop(0,'#e8c48a');t.addColorStop(.35,'#7d5f3a');t.addColorStop(1,'#33281d')
 g.strokeStyle=t;g.lineWidth=2.4;g.strokeRect(-6,-6,W+12,H+12);g.lineWidth=1.2;g.strokeRect(-27,-27,W+54,H+54)
 g.fillStyle=t;for(let i=0;i<=20;i++){const l=i%4?6:13;g.fillRect(i*W/20-.7,-8-l,1.4,l);g.fillRect(i*W/20-.7,H+8,1.4,l)}
 for(let i=0;i<=16;i++){const l=i%4?6:13;g.fillRect(-8-l,i*H/16-.7,l,1.4);g.fillRect(W+8,i*H/16-.7,l,1.4)}
 g.restore()
}
// 沿格边走的毛边：同一条边两侧用同一份抖动，接缝不会裂
const wob=(x,y)=>(noise(x/13+50,y/13)-.5)*7+(noise(x/3.1,y/3.1+90)-.5)*2.4
function blob(g,i,t=1,dir=null){
 const [x,y]=cellPath(i);g.beginPath()
 if(t>=1||!dir){g.rect(x-.5,y-.5,cw+1,ch+1);return}
 // 珐琅从来路漫过去，前沿参差
 const cx=x+cw/2,cy=y+ch/2,L0=cw*abs(dir[0])/2+ch*abs(dir[1])/2,P=(cw*abs(dir[1])+ch*abs(dir[0]))/2
 const f=-L0+t*(2*L0+46), nx=-dir[1],ny=dir[0]
 g.moveTo(cx-dir[0]*L0-nx*P,cy-dir[1]*L0-ny*P)
 for(let k=0;k<=22;k++){const s=-P+2*P*k/22,q=min(L0,f-46*noise(k*.9+i*7,3)-12*noise(k*3.1,i))
  g.lineTo(cx+dir[0]*q+nx*s,cy+dir[1]*q+ny*s)}
 g.lineTo(cx-dir[0]*L0+nx*P,cy-dir[1]*L0+ny*P);g.closePath()
 for(let k=0;k<9;k++){const s=(noise(k*5,i)-.5)*2*P,q=f+8+26*noise(k,i+40);if(q<L0-6&&q>-L0){const r=1.5+5*noise(k+9,i*3),a=cx+dir[0]*q+nx*s,b=cy+dir[1]*q+ny*s;g.moveTo(a+r,b);g.arc(a,b,r,0,7)}}
}
const crystalSet=new Set()
let occupied=Array(20).fill(false)
function star(g,x,y,r){ // 魔晶：嵌在铁里的一块冷光，亮度压在牌面之下
 g.save();g.translate(x,y);r*=.86
 let q=g.createRadialGradient(0,0,r*.2,0,0,r*1.5);q.addColorStop(0,'#000d');q.addColorStop(.75,'#0008');q.addColorStop(1,'#0000');g.fillStyle=q;g.fillRect(-2*r,-2*r,4*r,4*r)
 g.strokeStyle='#a98552';g.lineWidth=1.6;g.beginPath();g.arc(0,0,r*1.06,0,7);g.stroke();g.lineWidth=.8;g.beginPath();g.arc(0,0,r*.94,0,7);g.stroke()
 g.globalCompositeOperation='lighter';q=g.createRadialGradient(0,0,0,0,0,r*1.2);q.addColorStop(0,'#bfe6ff66');q.addColorStop(1,'#0000');g.fillStyle=q;g.fillRect(-2*r,-2*r,4*r,4*r);g.globalCompositeOperation='source-over'
 const f=(c,k)=>{g.fillStyle=c;g.beginPath();k.forEach(([a,b],i)=>g[i?'lineTo':'moveTo'](a*r,b*r));g.closePath();g.fill()}
 f('#e9f6ff',[[-.03,-.86],[.06,-.12],[-.28,-.2]]);f('#7fa6c4',[[-.03,-.86],[.3,-.26],[.06,-.12]]);f('#b9d8ea',[[-.28,-.2],[.06,-.12],[.02,.8]]);f('#36566f',[[.06,-.12],[.3,-.26],[.25,.2],[.02,.8]])
 f('#dcefff',[[-.36,.1],[-.27,.12],[-.2,.62]]);f('#5d8199',[[.4,.02],[.47,.22],[.24,.6]])
 g.restore()
}
function mark(g,i,p){ // 占领记号：盖章大小，不抢牌
 const [x,y]=cellPath(i);g.save();g.translate(x+cw/2,y+ch/2);g.scale(.9,.9);g.globalAlpha=.62;g.strokeStyle=p?'#ff9a72':'#8ff0df';g.fillStyle='#0007';g.lineWidth=2;g.beginPath()
 const s=p?[[-26,-15],[-10,-3],[0,-21],[10,-3],[26,-15],[16,18],[-16,18]]:[[0,-28],[24,20],[0,8],[-24,20]]
 s.forEach((q,k)=>g[k?'lineTo':'moveTo'](...q));g.closePath();g.fill();g.stroke();g.restore()
}
function edges(g,p,a){ // 战线：只描连片领地的外缘
 g.save();g.globalAlpha=a;g.lineJoin=g.lineCap='round'
 const own=(c,r)=>c>=0&&r>=0&&c<5&&r<4&&land[r*5+c]===p, seg=[]
 for(let r=0;r<4;r++)for(let c=0;c<5;c++)if(own(c,r)){
  if(c>0&&!own(c-1,r))seg.push([c*cw,r*ch,c*cw,(r+1)*ch,1,0]);if(c<4&&!own(c+1,r))seg.push([(c+1)*cw,r*ch,(c+1)*cw,(r+1)*ch,-1,0])
  if(r>0&&!own(c,r-1))seg.push([c*cw,r*ch,(c+1)*cw,r*ch,0,1]);if(r<3&&!own(c,r+1))seg.push([c*cw,(r+1)*ch,(c+1)*cw,(r+1)*ch,0,-1])}
 g.globalCompositeOperation='lighter'
 for(const [w,al,off] of [[26,.10,13],[13,.17,7],[5,.5,3.5],[1.6,1,3]]){
  g.strokeStyle=w<2?(p?'#ffd3b8':'#d6fff6'):side(p);g.lineWidth=w;g.globalAlpha=a*al;g.beginPath()
  for(const [x,y,u,v,ix,iy] of seg){for(let k=0;k<=8;k++){const X=x+(u-x)*k/8,Y=y+(v-y)*k/8,q=wob(X,Y)*.16;g[k?'lineTo':'moveTo'](X+ix*(off+q),Y+iy*(off+q))}}
  g.stroke()}
 g.restore()
}
function drawChart(){
 if(!chart||!base)return
 const g=chart.getContext('2d');g.setTransform(1,0,0,1,0,0);g.drawImage(base.canvas,0,0);g.setTransform(Q,0,0,Q,M*Q,M*Q)
 const put=(p,i,t,d)=>{g.save();blob(g,i,t,d);g.clip();g.setTransform(1,0,0,1,0,0);g.drawImage(wash[p].canvas,0,0);g.restore()}
 const busy=new Set(anim.map(a=>a.i))
 for(let i=0;i<20;i++)if(land[i]>=0&&!busy.has(i))put(land[i],i)
 for(const a of anim){if(a.from>=0)put(a.from,a.i);if(a.t>0)put(land[a.i],a.i,a.t,a.dir)}
 // 格线是刻进去的：一道暗、一道受光
 for(const [o,col,al] of [[0,'#000',.85],[1.6,'#ffe2b4',.17]]){
 g.strokeStyle=col;g.globalAlpha=al;g.lineWidth=o?1:2.4;g.save();g.translate(o,o)
 for(let c=1;c<5;c++){g.beginPath();g.moveTo(c*cw,0);g.lineTo(c*cw,H);g.stroke()}
 for(let r=1;r<4;r++){g.beginPath();g.moveTo(0,r*ch);g.lineTo(W,r*ch);g.stroke()}
 g.restore()}
 g.globalAlpha=1
 const settle=anim.length?.25:1;edges(g,0,settle);edges(g,1,settle)
 for(let i=0;i<20;i++){if(occupied[i])continue
  const [x,y]=cellPath(i)
  if(crystalSet.has(i))star(g,x+cw/2,y+ch*.44,52)
  else if(land[i]>=0&&!busy.has(i))mark(g,i,land[i])}
}
L.reset=()=>{built=-1;chart=null}
L.decorate=(state,crystals,k)=>{
 site=k
 if(built!==site)build()
 if(!chart||!chart.isConnected){$('chart')?.remove();chart=document.createElement('canvas');chart.id='chart';chart.width=base.canvas.width;chart.height=base.canvas.height;$('field').before(chart)}
 crystalSet.clear();crystals.forEach(i=>crystalSet.add(i))
 occupied=state.board.map(u=>!!u)
 if(!held){land=state.land.slice();anim=[]}
 drawChart()
 // 连阵：两张牌之间的一道焊缝
 document.querySelectorAll('#field .cell').forEach((el,i)=>{const u=state.board[i];if(!u)return
  for(const d of [1,5]){if(d===1&&i%5===4||state.board[i+d]?.owner!==u.owner)continue
   el.insertAdjacentHTML('beforeend','<i class="tie '+(d===5?'down':'over')+(u.owner?' r':'')+'"></i>')}})
}

/* ---------- 二、出牌演出 ---------- */
let held=null,run=0,fx,fg,parts=[],clock=0,jobs=[],raf=0,last=0,kick=0,kickDir=[0,0]
L.hold=old=>{L.stop();held=old;land=old.land.slice();anim=[]}
L.now=()=>raf?clock:-1
L.stop=()=>{run++;jobs=[];parts=[];anim=[];held=null;kick=0;cancelAnimationFrame(raf);raf=0;fg?.clearRect(0,0,2000,1200);const t=document.querySelector('main .table');if(t)t.style.translate='';document.querySelectorAll('.cutin').forEach(e=>e.remove())}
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
  g.font='900 '+(big?50:38)+'px Georgia,"STZhongsong",serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle=C.ink;g.lineWidth=11;g.strokeText(text,0,0);g.fillStyle=col;g.fillText(text,0,0);g.restore()})
}
function frame(now){
 const dt=min(50,now-last)*L.rate;last=now;clock+=dt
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
 raf=jobs.length||parts.length||anim.length||kick?requestAnimationFrame(frame):0
}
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
 const rowsNow=()=>{for(const o of [0,1])[...$('rows'+o).children].forEach((s,r)=>{let n=0;for(let c=0;c<5;c++){const i=r*5+c;if(owner[i]===o&&shown[i])n+=shown[i]}if(s.textContent!==''+n){s.textContent=n;play(s,[{scale:1.3},{scale:1}],{duration:170,easing:'ease-out'})}})}
 const before=score(old).total,after=events.final
 const total=o=>$('hero'+o).querySelector('.total')
 ;[0,1].forEach(o=>total(o).textContent=before[o])
 for(const o of [0,1])[...$('rows'+o).children].forEach((s,r)=>{let n=0;for(let c=0;c<5;c++){const u=old.board[r*5+c];if(u&&u.owner===o)n+=u.power}s.textContent=n;s.classList.toggle('winning',score(old).rows[o][r]>score(old).rows[1-o][r])})
 card.style.visibility='hidden'
 let T=30;const q=[],go=(t,f)=>q.push({t,f:()=>{if(id===run)f()}})
 if(calm.matches){card.style.visibility='';held=null;land=events.land.slice();drawChart();[0,1].forEach(o=>total(o).textContent=after[o]);events.powers.forEach((v,i)=>v!=null&&num(i,v));return 420}
 // 0 领袖技：半身像横切进来，压住全场
 if(skill){go(T,()=>{sound('hero');$('arena').insertAdjacentHTML('beforeend','<div class="cutin '+(p?'r':'')+'"><div class="strip">'+face+'<b>'+skill+'</b></div></div>');document.querySelectorAll('.cutin,.cutin *').forEach(e=>e.getAnimations().forEach(a=>a.playbackRate=L.rate))});T+=640;go(T+60,()=>document.querySelector('.cutin')?.remove())}
 // 主将先动手，牌随后到
 const hurt=events.some(e=>(e.delta<0)||(e.type==='land'&&e.stolen)),act=(o,n,k)=>window.Heroes?.act(o,n,k)
 if(window.Heroes&&!quick){if(skill)go(30,()=>act(p,'skill',1.35));else{go(T,()=>act(p,'play',1.25));T+=130}}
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
  const show=big=>{const c=pos(i);num(i,v);for(let k=0;k<20;k++)shown[k]=snap[k];rowsNow();figure(c.x,c.y+4,(d>0?'+':'−')+abs(d),d<0?'#ff8468':C.white,big)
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
 go(T,()=>{held=null;for(const o of [0,1]){const a=before[o],b=after[o],t=total(o);if(a===b)continue
   const N0=9;for(let k=1;k<=N0;k++)jobs.push({t:clock+k*26,f:()=>{if(id===run)t.textContent=Math.round(a+(b-a)*ease(k/N0))}});jobs.sort((x,y)=>x.t-y.t)
   play(t,[{scale:1},{scale:b>a?1.22:.86,offset:.45},{scale:1}],{duration:330,easing:'ease-out'})}
  for(const o of [0,1])[...$('rows'+o).children].forEach((s,r)=>{const w=events.rows[o][r]>events.rows[1-o][r],was=s.classList.contains('winning');s.textContent=events.rows[o][r];s.classList.toggle('winning',w);if(w&&!was)play(s,[{scale:1.5},{scale:1}],{duration:260,easing:'cubic-bezier(.2,1.6,.4,1)'})})
  events.powers.forEach((v,i)=>v!=null&&num(i,v))})
 q.sort((a,b)=>a.t-b.t)
 clock=0;last=performance.now();jobs=q;if(!raf)raf=requestAnimationFrame(frame)
 return T+(quick?120:330)
}
})()
