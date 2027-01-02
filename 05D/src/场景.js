// 雨夜工业港：底图是 05C 分层素材，这里只加会动的东西——雨、炉火、桥灯、烟。坐标按 1920×1080 底图量的，换底图要重量一遍。
(()=>{
const calm=matchMedia('(prefers-reduced-motion: reduce)'),{sin,random:rnd,PI}=Math,S=(a,b)=>a+(b-a)*rnd()
const LAMPS=[[480,129,1.1],[459,184,1.2],[1448,140,1],[1492,176,.9],[1530,186,.9],...Array.from({length:11},(_,i)=>[16+48*i,375-7.3*i,1]),...Array.from({length:11},(_,i)=>[1904-48*i,375-7.3*i,1])]
const K=.5,spot=(c)=>{const e=document.createElement('canvas');e.width=e.height=64;const g=e.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,c+'ff');q.addColorStop(.3,c+'66');q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(0,0,64,64);return e}
window.Harbor={fire:.5,front(after){ // 人物身前的雨和水汽，让人站在港口里，不是贴在港口上
 const c=document.createElement('canvas');c.id='front5';c.width=960;c.height=540;after.after(c);const g=c.getContext('2d'),D=Array.from({length:34},(_,i)=>[S(0,620)+(i%2?1300:0),S(-60,1080),S(1.1,1.7)]);let last=0
 const draw=dt=>{g.setTransform(.5,0,0,.5,0,0);g.clearRect(0,0,1920,1080);g.strokeStyle='#dcefe9';g.lineCap='round';g.globalAlpha=.26;g.lineWidth=2.2;g.beginPath();for(const d of D){d[1]+=1250*d[2]*dt;d[0]-=290*d[2]*dt;if(d[1]>900){d[1]=-70;d[0]=S(0,760)+(rnd()<.5?1300:0)}const l=46*d[2];g.moveTo(d[0],d[1]);g.lineTo(d[0]+l*.23,d[1]-l)}g.stroke()}
 const go=t=>{requestAnimationFrame(go);if(document.hidden||t-last<31)return;const dt=Math.min(.06,(t-last)/1000);last=t;draw(dt)};draw(.016);if(!calm.matches)requestAnimationFrame(go)},mount(host){
 const c=document.createElement('canvas');c.id='weather5';c.width=1920*K;c.height=1080*K;host.append(c);const g=c.getContext('2d'),warm=spot('#ff9a3c'),hot=spot('#ff6a22'),fog=spot('#8fa9a4')
 const drops=Array.from({length:190},(_,i)=>[S(0,2200),S(-60,1080),i%3?S(.5,.8):S(.95,1.35)]),puff=Array.from({length:16},(_,i)=>({t:i/16,s:S(.8,1.2),d:S(-14,14)})),ash=Array.from({length:22},()=>({t:rnd(),x:S(1405,1530),v:S(.7,1.3),w:S(0,6)})),splash=[]
 let last=0,T=0
 const draw=dt=>{T+=dt;g.setTransform(K,0,0,K,0,0);g.clearRect(0,0,1920,1080)
  const dot=(im,x,y,r,a)=>{if(a<=0)return;g.globalAlpha=Math.min(1,a);g.drawImage(im,x-r,y-r,2*r,2*r)}
  for(const p of puff){p.t+=dt*.055*p.s;if(p.t>1)p.t-=1;const t=p.t,x=1440-230*t**1.25+p.d*t,y=132-118*t+6*sin(T*.5+p.d);dot(fog,x,y,16+74*t,.30*sin(PI*Math.min(1,t*1.15)))}
  g.globalCompositeOperation='lighter'
  // 炉火：两种频率叠起来忽明忽暗，偶尔一阵旺火
  const f=.5+.22*sin(T*2.3)+.16*sin(T*7.1+1)+.10*sin(T*17.3)+.5*Math.max(0,sin(T*.41))**9;Harbor.fire=f;dot(hot,1469,272,190,.34*f);dot(warm,1469,272,86,.5*f);for(let i=0;i<10;i++)dot(warm,1416+i*12,271,13,.55*Math.max(0,f+.35*sin(T*5+i*2.1)))
  for(const a of ash){a.t+=dt*.28*a.v;if(a.t>1){a.t=0;a.x=S(1405,1530)}const y=262-190*a.t,x=a.x-52*a.t**1.4+7*sin(T*2+a.w);g.globalAlpha=(1-a.t)*.85;g.fillStyle=a.t<.4?'#ffcf8a':'#ff7a2e';g.fillRect(x,y,2.6,2.6)}
  LAMPS.forEach(([x,y,k],i)=>{let a=.34+.10*sin(T*1.3+i*1.7);if(i===9||i===22)a*=sin(T*23+i)*sin(T*3.1)>.55?.1:1;dot(warm,x,y,44*k,a)})
  g.globalCompositeOperation='source-over'
  g.strokeStyle='#d6e6df';g.lineCap='round'
  for(const n of [0,1]){g.lineWidth=n?1.9:1.2;g.globalAlpha=n?.30:.17;g.beginPath();for(const d of drops){if((d[2]>.9)!==!!n)continue;d[1]+=1080*d[2]*dt;d[0]-=250*d[2]*dt;if(d[1]>(n?1080:660)){if(n&&splash.length<26)splash.push([d[0],S(700,1070),0]);d[1]=-40;d[0]=S(0,2200)}const l=34*d[2];g.moveTo(d[0],d[1]);g.lineTo(d[0]+l*.23,d[1]-l)}g.stroke()}
  for(let i=splash.length;i--;){const s=splash[i];s[2]+=dt*3.6;if(s[2]>1){splash.splice(i,1);continue}g.globalAlpha=.34*(1-s[2]);g.lineWidth=1.4;g.beginPath();g.ellipse(s[0],s[1],3+13*s[2],1+4*s[2],0,0,7);g.stroke()}
  g.globalAlpha=1}
 const go=t=>{requestAnimationFrame(go);if(document.hidden||!document.body.hasAttribute('data-district')||t-last<31)return;const dt=Math.min(.06,(t-last)/1000);last=t;draw(dt)}
 draw(.016);if(!calm.matches)requestAnimationFrame(go)}}
})()
