// Original district paintings from the M15 study. Only rendering lives here.
(function(){
'use strict'
const $=id=>document.getElementById(id)
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
const regions=['雾灯港','日轮温室','悬月大桥']
let site=-1, token=0, elapsed=0, last=0, advance, fgCtx, rain
// 雾灯港 | bridge, locks and a night ferry. Coordinates in stage space.

function harbor(ctx){
let c=ctx,seed=69113;
const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),
 T=Math.PI*2,S=Math.sin,C=Math.cos,D='#071321',B='#17354a',A='#ffab63',W='#ffe7a4',
 rect=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)},
 grad=(x,y,u,v,...a)=>{let g=c.createLinearGradient(x,y,u,v);a.forEach((k,i)=>g.addColorStop(i/(a.length-1),k));return g},
 line=(k,w,...a)=>{c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.lineWidth=w;c.strokeStyle=k;c.stroke()},
 poly=(k,...a)=>{line(k,.3,...a);c.fillStyle=k;c.fill()},
 dot=(x,y,d,k,w)=>{c.beginPath();c.arc(x,y,d,0,T);if(w){c.lineWidth=w;c.strokeStyle=k;c.stroke()}else{c.fillStyle=k;c.fill()}},
 fog=(x,y,w,h,k)=>{c.save();c.translate(x,y);c.scale(w,h);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,k);g.addColorStop(1,k.slice(0,7)+'00');rect(-1,-1,2,2,g);c.restore()},
 lamp=(x,y,d)=>{fog(x,y,d*12,d*11,'#ff783342');fog(x,y,d*4,d*5,'#ff9937a8');dot(x,y,d,A);dot(x,y,d*.65,W)},
 cable=(x,y,u,v,h,w,k=D)=>{c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+u)/2,(y+v)/2+h,u,v);c.lineWidth=w;c.strokeStyle=k;c.stroke()},
 flip=(i,f)=>{c.save();if(i){c.translate(1600,0);c.scale(-1,1)}f();c.restore()};
c.save();rect(0,0,1600,900,grad(0,0,0,620,'#101f2b','#315866','#84b0ab','#ebd2a1'));
fog(789,360,566,420,'#9aefffb0');
for(let i=0;i<130;i++)fog(r()*1600,r()*450,60+r()*280,8+r()*53,i%4?'#bee5ec16':'#11365233');
fog(870,131,185,170,'#d6ffff4c');
dot(870,131,61,'#c1eeeb70');dot(884,116,55,'#457e9d');
for(let i=0;i<3;i++)dot(870,131,81+i*6,'#bbf6ff68',i===1?1:.4);
for(let i=0;i<64;i++)line('#bbf6ff92',1,870+C(i*T/64)*81,131+S(i*T/64)*81,870+C(i*T/64)*86,131+S(i*T/64)*86);
for(let l=0;l<3;l++){
 let k=['#50849a','#2b5a77','#173e58'][l];
 for(let x=0;x<1600;){
 let w=9+r()*36+l*10,y=445+l*50-r()*175-Math.abs(790-x)*.24;
 if(x>695&&x<953)y+=65;
 rect(x,y,w,600-y,k);rect(x+w*.8,y,w*.2,600-y,'#9bdfe51e');
 if(r()<.6){
 rect(x+w*.18,y-11,w*.64,11,k);
 poly(k,x+w*.18,y-10,x+w*.45,y-r()*150-20,x+w*.82,y-10);
 rect(x+w*.4,y-38,w*.2,31,k);
 }
 for(let j=0;j<26;j++)if(r()<.48)rect(x+3+r()*(w-6),y+6+r()*(590-y),1+w/26,2,'#ffdf9d88');
 x+=w-1;
 }
 fog(836,515,875,240,l===2?'#8ae3ef9c':'#95dfedad');
}
function tower(x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 rect(-37,0,74,480,grad(-37,0,37,0,D,B,'#254957',D));
 for(let i=-36;i<=36;i+=12){rect(i,108,5,375,D);rect(i+5,108,1,375,'#638194')}
 for(let i=-3;i<=3;i++)rect(i*10-2,125,4,42,i%3?'#d98458':D);
 poly(D,-50,0,-29,-29,-16,-81,0,-168,12,-71,30,-27,52,0);
 for(let u of [-1,1]){
 line('#416072',2,0,-154,17*u,-42,35*u,-2);
 poly(D,u*29,135,u*53,135,u*48,-6,u*41,-57,u*32,4);
 rect(u*41-9,18,18,3,'#456476');
 }
 for(let j of [0,93,105,182])rect(-54,j,108,6,D);
 for(let j of [0,93,182])rect(-54,j,108,1,'#699098');
 dot(0,47,36,D);dot(0,47,30,'#bc6740',2);
 fog(0,47,84,84,'#ff7e2660');
 for(let i=0;i<24;i++){let a=T*i/24;
 line(W,i%2?1:2,C(a)*27,47+S(a)*27,C(a)*(i%2?25:22),47+S(a)*(i%2?25:22))}
 line(W,2,-13,41,0,47,9,24);lamp(0,47,2);
 lamp(0,-161,2);c.restore();
}
tower(653,275,.55);
for(let q=0;q<3;q++){
 const x=982+32*q,y=183-q*26;
 rect(x,y,19,320,B);rect(x,y,4,301,'#37576d');
 for(let j of [0,9,55,152])rect(x-3,y+j,25,4,D);
 lamp(x+10,y,1.3);
 for(let i=0;i<12;i++)fog(x-i*8,y-6-i*6,15+i*4,15+i*2,'#58728642');
}
fog(761,522,615,196,'#9ff4ff95');
for(let i=0;i<14;i++)fog(450+r()*800,506+r()*110,230,11+r()*24,'#e1ffff25');
// Iron arch, hangers, truss plate and rivets.
for(let z=0;z<2;z++)flip(z,()=>{
 const y=x=>372+263*((x-800)/522)**2;
 for(let i=0;i<18;i++){
 let a=278+i*29,b=a+29;
 line(B,5,a,337,a,y(a),b,337);
 line(D,3,a,337,b,y(b));
 line(D,17,a-1,y(a),b+1,y(b));
 line('#446575',2,a,y(a)-7,b,y(b)-7);
 dot(a,y(a),3,'#456274');
 }
 rect(160,323,640,24,D);rect(160,325,640,2,'#50819a');
 for(let x=160;x<800;x+=15)rect(x,307,2,16,D);
 rect(150,307,650,2,D);
 for(let x=224;x<800;x+=96){rect(x,282,2,42,D);lamp(x,282,2.5)}
 rect(347,264,99,394,D);rect(347,276,99,3,'#4b7787');rect(433,279,10,270,B);
 for(let x of [350,444]){line(D,11,x,277,x,149);lamp(x,149,3)}
 line(D,12,351,188,444,188);
 for(let k=0;k<2;k++)cable(445,190+k*8,800,295+k*3,104,3);
});
fog(861,543,530,180,'#7cc8dd66');
rect(0,601,1600,299,grad(0,601,0,900,'#54889b','#16354a','#04101f'));
fog(810,640,475,235,'#6aa4aa88');
for(let i=0;i<2400;i++){
 let p=r(),x=r()*1600,y=602+295*p;
 rect(x,y,3+r()*51*p,p+1,i%4?'#051b303e':'#74aab338');
}
// A night shift changes over the bridge. Low vapor diffuses distant windows only.
for(const [x,y,w,h] of [[328,314,563,140],[927,399,746,185],[1048,174,429,79]]){
 fog(x,y,w,h,'#a3c3b645')
}
for(let j=0;j<8;j++){
 let x=633+j*40,y=320,h=9+(j%4)*1.3
 dot(x,y-h,2.15,D)
 poly(D,x-4,y,x-2,y-h+1,x+2,y-h+1,x+4,y)
 if(j===2||j===5){line(D,1.4,x,y-7,x+6,y-8);lamp(x+6,y-5,1.65)}
}
// Lamp lighter's pushcart at the center of the span. Wheels, pole and a spare lens on the bed.
for(const x of [747,779]){dot(x,317,6,D);dot(x,317,3,'#527074')}
line(D,3,732,311,785,311,798,304)
rect(738,297,43,13,'#132c38');rect(740,297,40,2,'#88613d')
rect(742,265,2,34,D);line(D,2,743,265,760,269,760,277)
poly('#1a3040',752,281,760,274,768,281)
rect(755,281,10,12,'#d4693a');lamp(760,286,3);rect(753,292,14,2,D)
poly(D,788,319,794,299,802,295,806,314,800,316,797,308,792,320)
dot(800,294,4,D);line(D,2,798,300,793,305,786,307)
rect(796,290,11,2,'#3a3834')
for(const [x,y] of [[472,346],[857,359],[1098,333]]){
 for(let i=0;i<3;i++){
  const u=x+16*i,v=y+(i===1?8:0)
  line('#1d3d49',1.45,u-5,v-3,u,v,u+6,v-4)
 }
}
// Draw the working ferry's haul line, cargo blocks and an oilskin bell hood against the water.
line('#24404c',2,512,471,1085,477)
line('#182e3a',1.4,512,474,1085,480)
for(const u of [581,1005]){
 rect(u,465,6,16,'#0d2937');line(D,1.2,u+3,479,u+3,506)
 rect(u-4,506,14,19,'#183649')
 poly('#6c4237',u-7,511,u+3,499,u+12,511)
 rect(u,513,6,9,'#ecad62')
 fog(u+2,516,25,24,'#f388323b')
}
const glints=[];
for(let side=0;side<2;side++)flip(side,()=>{
 // Storeys rise above the quays, with shutters and small shopfronts.
 function house(x,y,w,h,shade){
  c.save();c.translate(x,y);c.transform(1,(579-y-h*.5)/1600,0,1,0,0);
  rect(0,0,w,h,grad(0,0,w,0,shade,'#102536',shade));
  rect(w*.79,0,w*.21,h,'#00061067');
  for(let i=0;i<4;i++)rect(r()*(w-5),-8-r()*30,4,63,D);
  for(let i=0;i<3;i++)rect(-5,i*5,w+10,4,D);
  for(let j=18;j<h-7;j+=29){
   rect(-2,j,w+5,3,'#09131f');
   rect(1,j,w-2,.7,'#416071');
   for(let a=6;a<w-10;a+=16){
    let lit=r();
    rect(a-1,j+4,11,19,'#050f19');rect(a,j+5,9,16,lit<.63?'#162532':lit<.87?'#793a34':lit<.96?'#b26243':'#ffbd75');
    if(lit>.87)fog(a+5,j+11,28,29,'#ec471830');
    rect(a+4,j+5,1,17,D);rect(a,j+10,10,2,D);
    if(r()<.4)rect(a,j+5,10,r()*12,D);
    rect(a-2,j+21,13,2,D);
   }
   if(r()<.34){
    rect(-3,j+24,w+6,4,D);rect(-4,j+15,w+5,1.5,D);
    for(let u=0;u<w;u+=7)rect(u,j+15,1.5,10,D);
   }
  }
  for(let u of [0,w-4]){
   rect(u,0,4,h,D);rect(u+4,0,1,h,'#385161');
   for(let j=10;j<h;j+=60)rect(u-2,j,9,2,D);
  }
  c.restore();
 }
 let a=side?18:0;
 house(389,313+a,151,306,B);
 house(286,245+a,123,393,'#112638');
 house(119,70+a,188,597,B);
 house(80,30,124,690,D);
 if(side)tower(310,129,1.05);
 else{
  // Riveted pump station and dock crane.
  for(let j=0;j<3;j++){
   let x=180+j*41,y=184-j*52;
   line(D,28,x,375,x,y,x+12,y-12,x+68,y-12);
   line('#345064',3,x+8,375,x+8,y,x+14,y-5,x+68,y-5);
   for(let i=y+15;i<366;i+=48){rect(x-18,i,36,7,D);rect(x-18,i,35,1,'#667881')}
  }
  c.save();c.translate(42,4);c.scale(.61,.77);
  line(D,12,279,303,337,55,375,309);
  line(D,3,268,129,337,47,524,110,307,210);
  for(let i=0;i<10;i++)line(D,3,270+i*25,133-i*3,280+i*25,151-i*3,295+i*25,130-i*3);
  line(D,7,263,132,530,100);line(D,5,264,155,532,120);
  line(D,1.5,516,123,516,199,522,199,522,122);
  dot(519,199,7,D);lamp(337,49,2);lamp(530,98,2);c.restore();
 }
 house(195,side?398:305,136,side?272:375,D);
 house(-48,-60,185,790,'#122638');
 for(let j=0;j<7;j++){
  let y=-64+j*68;
  rect(0,y,106,9,D);rect(0,y,107,2,'#486473');
  line(D,8,34,y,93,y+68);
  line(D,2,5,y-17,102,y-17,102,y);
  for(let x=9;x<103;x+=8)rect(x,y-17,2,17,D);
 }
 // Cut off the feet of the buildings at the waterline.
 poly(D,0,607,547,600,547,628,0,786);
 for(let j=0;j<4;j++){
  let x=542-j*133,y=622+j*36;
  line('#3b4850',2,x,y-22,x-133,y+13);
  for(let i=0;i<6;i++){
    rect(x-i*22,y+i*6-28,7,36,D);
    rect(x-i*22,y+i*6-28,7,2,'#9b6b51');
  }
  let u=x-49;
  rect(u,y-88,4,80,D);
  poly(D,u-10,y-74,u+2,y-86,u+14,y-74);
  rect(u-5,y-74,14,22,'#ff9838');
  lamp(u+2,y-65,6);
  rect(u-9,y-53,22,3,D);
  glints.push([side?1598-u:u+2,y+20,17+j*5]);
 }
 // Canvas booths and lamps under iron chains.
 for(let j=0;j<(side?2:3);j++){
  let x=j*153-44,y=651-j*36;
  rect(x,y-56,147,68,D);
  for(let i=0;i<10;i++){
   let a=x+6+i*14;
   rect(a,y-44,11,35,i%4?'#894534':'#ef9650');
   rect(a,y-32,11,3,D);rect(a,y-21,11,1,D);
   poly(i%2?'#64252a':'#922e2b',a-8,y-65,a+6,y-65,a+17,y-37,a+2,y-37);
  }
  rect(x,y-39,149,5,D);
  for(let i=0;i<4;i++){
    let v=x+13+i*33;
    rect(v-4,y-35,8,15,'#ff5533');
    fog(v,y-27,24,29,'#ff793366');rect(v-3,y-33,6,10,'#ffa45a');
  }
  for(let k=0;k<5;k++){
   let a=x+14+r()*116,b=y+6;
   dot(a,b-19,3.2,D);poly(D,a-6,b,a-4,b-16,a+3,b-17,a+6,b);
  }
 }
 for(let k=0;k<4;k++){
  let y=-70+k*17;
  cable(-12,y,470,238+k*4,side?65:137,k===0?6:2);
 }
 cable(95,145,side?285:367,201,101,2);
 cable(-46,290,350,361,72,3);
 rect(0,0,69,720,grad(0,0,69,0,'#030b14','#0f1e2b','#040c13'));
 rect(69,0,3,703,'#344a55');
 for(let j=0;j<8;j++){
  let y=35+j*99;
  rect(0,y,80,10,D);rect(0,y,81,2,'#334958');
  dot(55,y+4,3,'#53606b');
 }
 // Storm lantern.
 // Keep the cage above the portraits, below the navigation and district name.
 c.save()
 let y=side?-6:-3;
 line(D,8,60,y+73,133,y,186,y);
 line('#2f4351',2,65,y+73,134,y+2,185,y+2);
 line(D,3,161,y,161,y+57);
 poly(D,130,y+67,161,y+40,193,y+67);
 rect(139,y+65,45,70,D);
 rect(144,y+67,35,60,grad(143,0,180,0,'#d14424','#ffca65','#d14424'));
 fog(161,y+91,116,154,'#f9823138');lamp(161,y+98,11);
 for(let x of [141,151,171,180])rect(x,y+66,3,66,D);
 rect(132,y+125,57,7,D);rect(135,y+74,52,4,D);
 poly(D,134,y+131,161,y+146,187,y+131);
 c.restore()
});
// Landing stage, moored skiff and passengers.
poly(D,1178,689,1408,682,1388,708,1204,709);
line('#965444',3,1189,695,1399,689);
rect(1250,660,104,26,D);
for(let j=0;j<7;j++)rect(1256+j*14,665,10,14,j===4?B:A);
rect(1242,654,121,8,D);
line(D,3,1214,684,1214,582);
line(D,1,1186,689,1214,594,1278,655);
poly('#81352a',1215,586,1215,601,1191,594);lamp(1214,583,2);
fog(1320,649,100,60,'#dc664220');
// Reflections. Precompute the taper and phase, keep the water surface alive.
const waves=[];
for(let [x,y,w] of glints){
 fog(x,y+48,w*2,104,'#ef5c1b26');
 for(let i=0;i<84;i++){
  let p=r(),a=(r()-.5)*(13+w*3*p);
  waves.push([x+a,y+157*p,w*(.2+r()*.97),r()*T,1+p*1.6,p]);
 }
}
for(let k=0;k<214;k++)waves.push([538+r()*556,610+r()*208,9+r()*55,r()*T,1.4,-1]);
for(let side=0;side<2;side++)flip(side,()=>{
 poly('#030c15',0,772,198,900,0,900);
 for(let x of [51,95,217]){
  let y=695+x*.45;
  rect(x-18,y,36,141,D);rect(x-24,y,48,15,D);
  rect(x-23,y,46,3,'#795547');
  rect(x+10,y+15,5,99,'#23333c');
  cable(x,y+19,x+92,y+66,70,9,'#050f1b');
 }
});
c.restore();return(g,t)=>{
 c=g;c.save();
 for(let [x,y,w,p,h,f] of waves){
  let v=S(t*2.2+p),a=.46+v*.23;
  c.globalAlpha=f<0?.17+v*.09:a*(1-.67*f);
  rect(x+v*6-w*.5,y+v*1.5,w*(1+.24*C(t+p)),h,f<0?'#b3ecfb':p<2?W:A);
 }
 c.globalAlpha=1;
 // The last ferry is taking on lamp bearers. Keep the mast clear of the reserve deck.
 const x=127+S(t*.18)*17;
 for(let j=0;j<16;j++){
  const u=j/16
  c.globalAlpha=.48*(1-u)
  rect(x-21+S(t*3+j)*6,751+j*5,28+C(t+j)*11,1.8,j%3?A:W)
 }
 c.globalAlpha=1
 c.translate(x,748+S(t*1.7)*2);c.scale(.78,.78);
 fog(-26,29,140,39,'#021120ce');
 for(let i=0;i<40;i++){
  let p=((i*.271+t*.2)%1);
  c.globalAlpha=(1-p)*.68;
  rect(-85-p*210,9+p*31+S(i)*10,20+36*S(i),1.8,'#94b5bd');
  rect(67+S(i)*p*29,9+p*88,7+p*15,2,A);
 }
 c.globalAlpha=1;
 for(let j=0;j<9;j++){
  let a=(j/9+t*.175)%1;
  c.globalAlpha=(1-a)*.62;
  fog(-32-a*167,-85-a*78+S(a*8)*8,17+a*43,24+a*22,'#64819290');
 }
 c.globalAlpha=1;
 poly(D,-108,-25,100,-25,81,5,-89,5);
 line('#b65d3a',3,-97,-5,86,-5);
 rect(-39,-86,20,53,D);rect(-39,-77,20,7,'#a33e31');rect(-42,-87,26,5,D);
 rect(-66,-44,125,22,D);rect(-72,-47,140,4,D);
 rect(9,-67,40,22,D);rect(3,-68,51,4,D);
 for(let i=-5;i<5;i++)rect(i*12,-40,8,10,i===-1?'#814637':A);
 for(let i=0;i<3;i++)rect(14+i*11,-62,8,9,W);
 rect(-1,-112,2,63,D);line(D,1,-64,-47,0,-103,84,-25);
 poly('#b34032',0,-108,-22,-104,0,-100);
 lamp(0,-112,2);lamp(74,-32,4);lamp(-68,-29,3);
 for(const [i,h] of [[-83,26],[70,23],[78,17]]){
   dot(i,-25-h,3.4,D);poly(D,i-5,-25,i-2,-22-h,i+2,-22-h,i+6,-25)
   if(h===26){line(D,2,i,-40,i-9,-39);lamp(i-9,-34,3)}
 }
 c.restore();
};
};


// 日轮温室 · 独立水轮与引水渠
function garden(ctx){
let c=ctx,z=7401;
const rnd=()=>((z=z*16807%2147483647)/2147483647),r=(a,b)=>a+(b-a)*rnd(),pi=Math.PI,tau=pi*2,
pick=a=>a[Math.floor(rnd()*a.length)], rect=(k,...p)=>{c.fillStyle=k;c.fillRect(...p)},
grad=(g,a)=>{a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g},
sky=(a,b,...v)=>grad(c.createLinearGradient(0,a,0,b),v),
glow=(x,y,s,...v)=>rect(grad(c.createRadialGradient(x,y,0,x,y,s),v),x-s,y-s,s*2,s*2),
path=(k,w,...a)=>{c.beginPath();for(let j=0;j<a.length;j+=2)c.lineTo(a[j],a[j+1]);paint(k,w)},
paint=(k,w)=>{if(w){c.strokeStyle=k;c.lineWidth=w;c.stroke()}else{c.fillStyle=k;c.fill()}},
oval=(k,x,y,a,b=a,w=0,ang=0,end=tau)=>{c.beginPath();c.ellipse(x,y,a,b,ang,0,end);paint(k,w)},
gilt='#ffd680',iron='#18241e',black='#0c1917';
function ivy(x,y,l,d=1){
let u=x;
for(let a=0;a<l;a+=6){
let v=x+Math.sin(a*.045+x)*6*d;
path('#293820',d,u,y+a,v,y+a+7);
if(rnd()<.8)oval(pick(['#324326','#516122','#6d712a','#253524']),v,y+a,r(4,10)*d,r(1,4)*d,0,pick([.9,2.3]));
u=v
}}
function moss(x,y,w,h,n){
for(let i=0;i<n;i++){
let X=x+r(0,w),Y=y+r(-h,h*.5),s=r(.19,.68)*h;
oval(pick(['#192c20','#25381f','#31401f','#354721']),X,Y,s*1.4,s);
for(let j=0;j<12;j++){
let a=r(3.3,6.2);
oval(pick(['#46521f','#56611c','#697223','#9a8726','#344522']),X+Math.cos(a)*s*1.2,Y+Math.sin(a)*s,s*r(.09,.5),s*.18,0,a+.7)
}
}}
function tower(x,y,w,h,k,b){
let X=x+w*.5;
rect(k,x,y,w,h);
rect(b,X,y,w*.5,h);
for(let j=1;j<6;j++)rect('#181d191f',x+j*w/6,y,Math.max(1,w*.04),h);
for(let j=0;j<h*.79;j+=w*.61+9){
rect(k,x-3,y+j,w+6,5);
rect('#ffe19279',X,y+j,w*.53,1.5);
for(let i=0;i<4;i++)if(rnd()>.34){
let a=x+w*(.095+i*.23),t=y+j+12;
rect(pick(['#211c1740','#ffdd7790','#171e1866']),a,t,w*.052,w*.26)
}}
if(w>38){
oval(k,X,y,w*.45,w*.46,0,pi,pi);
for(let i=1;i<=4;i++)oval('#ffd98170',X,y,i*w*.11,w*.46,1.4,pi,pi);
rect(k,x-6,y-4,w+12,7);rect(b,X-4,y-w*.63,8,10);
}else rect(k,X-w*.24,y-w*.53,w*.48,w*.53);
path(k,0,X-4,y-w*.42,X,y-w*r(.9,1.6),X+4,y-w*.42);
}
function bridge(x,y,w,h,n,k,edge){
let a=w/n;
rect(k,x,y,w,h);
for(let i=0;i<=n;i++){
let X=x+i*a;
rect(k,X-a*.09,y,a*.18,850-y);
rect(edge,X+a*.05,y,a*.04,820-y);
rect(k,X-a*.13,y+h*1.5,a*.26,8);
if(i<n){
for(let [v,l] of [[k,a*.23],[edge,2]])
oval(v,X+a*.5,y+h+a*.44,a*.44,a*.49,l,pi,pi);
for(let j=.2;j<.9;j+=.15)rect(k,X+a*j,y-11,2,12)
}}
rect(k,x,y-12,w,2);rect(edge,x,y,w,3);rect('#171f1a42',x,y+h*.5,w,h*.3)
}
c.save();
rect(sky(0,930,'#8e7746','#f4bc59','#ffe19b','#839068','#1d3c33'),0,0,1600,900);
glow(1120,90,770,'#fffddb','#ffdd7ea8','#ffc35700');
for(let i=0;i<230;i++)oval('#fff2c21a',r(0,1600),r(40,520),r(16,174),r(1,10),0,-.09);
for(let i=0;i<3;i++){
let y=260+i*115;
for(let x=-65;x<1600;){
let w=r(12,56)+i*12,Y=y+r(-60,145)+Math.sin(x*.03)*55;
tower(x,Y,w,800,['#ca9052','#926633','#5e552e'][i],['#e7ac58','#bd8340','#987536'][i]);x+=w*.86
}
bridge(-60,y+43,1780,22+i*5,21-i*4,['#c28646','#986538','#665732'][i],'#ffe18688');
rect(sky(y-70,y+255,'#ffcf7900','#ffda88b8'),0,y-70,1600,900)
}
// Solar observatory, terraced basilica and the old elevated aqueduct.
for(let a=0;a<3;a++)oval('#7b582acf',829,324,184-a*14,184-a*14,a===1?6:2);
for(let j=0;j<36;j++){
c.save();c.translate(829,324);c.rotate(j*pi/18);rect('#805633',-2,-196,4,18);c.restore()
}
for(let i=-3;i<=3;i++)tower(787+89*i,292+Math.abs(i)*48,87,420,'#735a32','#b2833d');
bridge(-20,531,1630,49,10,'#6c542e','#edb85c');
rect(sky(330,765,'#dba85700','#ffe69ec9','#637955'),0,320,1600,550);

// A broken fan vault. Radial glazing converges above the sanctuary.
const arch=(a,q)=>[800+Math.cos(a)*q,583+Math.sin(a)*q*.91];
for(let j=0;j<34;j++){
let a=pi+j*pi/34,b=a+pi/34;
for(let q=507;q<1120;q+=109){
let A=arch(a,q),B=arch(b,q),C=arch(b,q+109),D=arch(a,q+109);
let v=rnd();
if(v<.72)path(pick(['#52735d50','#fcf3b132','#2a605c66','#446a673d','#a4aa6f48']),0,...A,...B,...C,...D);
else if(v<.9)path('#b2cd935c',0,...A,...B,(B[0]+C[0])*.5,(B[1]+C[1])*.5,...D);
if(v<.85)path('#fff5bf6e',1,...D,...A,...B);
}
path('#233a32b0',j%3?2:6,...arch(a,507),...arch(a,1150));
}
for(let q of [507,616,725,834]){
for(let d of [0,19]){
oval('#283932',800,583,q+d,(q+d)*.91,d?5:11,pi,pi);
oval('#e1af52',800,583,q+d-3,(q+d)*.91-4,1.7,pi,pi)
}
for(let a=pi;a<tau;a+=.044)path('#2d372b',3,...arch(a,q),...arch(a+.026,q+19))
}
for(let j=0;j<80;j++){
let a=pi+r(.1,3);
let [x,y]=arch(a,pick([507,616,725]));
if(y<0||y>322||x>950&&x<1240)continue;
moss(x-22,y,41,12,10);
ivy(x,y,r(21,135),.85)
}
glow(1120,95,417,'#ffffe3','#ffd96799','#ffbb2400');
oval('#fffde3',1120,95,44);
for(let i=0;i<28;i++){
let x=r(863,1320),w=r(2,90);
path(sky(15,880,'#fff6a426','#fff6c000'),0,x,0,x+w,0,x-790+2*w,890,x-790,890)
}
// Aqueduct and hanging conservatory, dark undercroft, bronze ribs.
for(let [x,y,w] of [[59,244,102],[195,280,51],[1445,233,104],[1376,266,58],[1288,305,84]]){
tower(x,y,w,520,'#374036','#796d39');
moss(x-7,y+37,w+18,12,22)
}
bridge(-38,369,600,57,3,'#303a2b','#957138');
bridge(1080,388,611,54,3,'#41452e','#bd8a39');
for(let [x,y,w] of [[-22,365,583],[1084,384,580]]){
for(let i=0;i<40;i++){
let X=x+r(0,w),h=r(20,85);
if(rnd()<.3)oval('#2d4027',X,y-h*.5,h*.09,h*.5,0,r(-.1,.1));
ivy(X,y,r(25,165),r(.5,1.2))
}
moss(x,y,w,19,150)
}
const falls=[[82,397,65],[309,405,39],[321,425,43],[1259,427,72],[1341,426,27],[1512,396,86]];
for(let [x,y,w] of falls){
path(sky(y,800,'#fee597aa','#9ac5adcd','#d1e6c958'),0,x,y,x+w,y,x+w*1.34,815,x-11,815);
for(let j=0;j<43;j++){
let X=x+r(0,w);
path(pick(['#fff2bd90','#fffdd54c','#0a5c542e']),r(.5,3),X,y+r(-2,26),X+r(-4,5),r(545,796))
}
oval('#ffdf8990',x+w*.5,y,w*.52,4);
glow(x,746,w*2.6,'#dfffe093','#c2dfca00')
}
for(let j=0;j<430;j++){
let x=r(0,1600),y=r(640,850);
oval('#e9f1bb11',x,y,r(10,115),r(1,21))
}
rect(sky(695,900,'#0a2b2800','#0d302ddd','#061510'),0,693,1600,210);
for(let i=0;i<580;i++)rect(pick(['#e9eeae4a','#5dcfb943','#1b67614f']),r(0,1600),r(775,890),r(2,78),r(.4,2));

// Foreground: two cast-iron flying buttresses with turned brass fittings.
for(let side of [0,1]){
c.save();
if(side){c.translate(1600,0);c.scale(-1,1)}
let X=side?90:34;
path(black,0,0,0,354,0,185,29,112,69,62,124,0,296);
for(let j=0;j<4;j++){
let q=j*13;
c.beginPath();c.moveTo(X-24+q,900);c.lineTo(X-24+q,463);c.bezierCurveTo(X-24+q,112,254,-7+q,428,-62+q);
paint(j%2?'#997133':iron,j%2?4:19)
}
for(let i=0;i<28;i++){
let x=X+r(45,285),y=146-.47*x;
ivy(x,y,r(22,154),r(.6,1.35))
}
moss(0,24,300,41,97);
moss(0,55,145,38,62);
if(side){
for(let i=0;i<4;i++)rect(i%2?'#594c27':black,X+i*16,289,16,530);
for(let y of [304,332,518,751]){
rect(iron,X-12,y,100,25);
rect('#b78935',X-12,y,100,2);
rect(black,X-12,y+14,100,11);
for(let i=0;i<5;i++)oval('#ad8839',X+4+i*16,y+10,3)
}
for(let i=0;i<8;i++)ivy(X+r(-7,69),299,r(44,272),r(.7,1.2))
}
rect(black,0,784,430,116);
path('#263223',0,0,729,444,779,402,805,0,790);
path('#ae8437',3,0,733,444,779,401,809,0,796);
for(let i=0;i<13;i++)rect('#091b16',i*32,802,23,110);
for(let j=0;j<3;j++){
let x=side?176+j*146:5+j*202,y=side?678+j*40:795+j*13;
moss(x-95,y+34,165,31,89);
for(let i=0;i<52;i++){
let a=r(3.45,6.03),d=r(15,side?118:67),u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;
oval(pick(['#193222','#264328','#152b1f','#0b211b','#415624']),u,v,d*.75,d*.13,0,a);
path('#99a24283',1,u,v,u+Math.cos(a)*d*.75,v+Math.sin(a)*d*.75)
}
for(let i=0;i<10;i++){
let X=x+r(-51,54),Y=y+r(-42,23);
for(let k=0;k<5;k++)oval(i%3?'#bf701e':'#f0be43',X,Y,8,3,0,k*pi/5);
oval('#fff7a1',X,Y,2)
}}
c.restore()
}
// Three broken suspension chains and a brass plumb bob.
for(let [x,y] of [[212,167],[1344,221],[1401,174]]){
for(let j=0;j<y;j+=10)oval(iron,x,j,j%20?2:4,7,2);
oval('#37311b',x,y,22,22,4);
oval(gilt,x,y,19,19,1);
path(iron,0,x,y-32,x-12,y,x,y+65,x+12,y);
path('#dda43f',0,x,y-17,x-7,y,x,y+40)
}
// Wheel support falls behind the moving paddles.
for(let a of [93,272]){
path(black,24,121,696,a-50,816);path('#a0844c',3,128,696,a-44,816)
}
for(let [x,y] of [[719,260],[690,235],[748,237],[794,264],[964,185],[1031,199]]){
path('#604923',2,x-12,y-5,x-4,y-4,x,y,x+5,y-6,x+13,y-8)
}
rect(grad(c.createRadialGradient(822,377,337,814,355,925),['#39290800','#1a1b0c16','#071812aa']),0,0,1600,900);
for(let i=0;i<5700;i++)rect(i%2?'#fff4cc0a':'#111a110a',r(0,1600),r(0,900),r(.5,2),1);
c.restore();
const motes=Array.from({length:78},()=>[r(0,1600),r(0,995),r(.4,2.3)]);
return (g,t)=>{
c=g;c.save();
for(let [x,y,w] of falls){
for(let j=0;j<12;j++){
let X=x+w*(.08+(j*17%31)/36),Y=y+16+(j*119+t*(123+j*7))%(680-y);
path('#fff7bd66',.7+j%2,X,Y,X+1,Y+17+7*(j%6))
}
}
c.save();c.translate(121,696);c.scale(.58,.66);c.rotate(t*.079);
for(let j=0;j<30;j++){
c.rotate(tau/30);
if(j%3===0){
path(iron,0,-16,-18,-4,-145,4,-145,16,-18);
path('#926130',2,12,-25,3,-145);
path('#273222',6,0,-83,79,-110)
}
path(black,0,-12,-165,10,-165,18,-146,-7,-141);
path('#a37535',2,-12,-165,10,-165,18,-146);
oval('#ffe38b',1,-152,1.9)
}
for(let [a,w,k] of [[145,13,black],[151,2,gilt],[140,3,'#ae7c35'],[124,6,iron],[120,1.8,'#d2a351'],[79,6,iron],[43,10,black],[42,3,'#8a6430']])
oval(k,0,0,a,a,w);
oval(iron,0,0,31);oval('#b78c43',0,0,27,27,3);oval('#6a481b',0,0,17);oval('#fcd677',0,0,12,12,1.6);
for(let i=0;i<10;i++){c.rotate(tau/10);oval('#d4aa55',0,22,1.7)}
c.restore();
for(let i=0;i<32;i++){
let u=t*.52+i*2.4;
oval('#eeffcd13',110+((i*177+u*39)%1380),760+Math.sin(u)*21,80+20*Math.cos(u),8+i%8)
}
for(let [x,y,a] of motes){
let u=(y+t*a*6)%975,X=x+17*Math.sin(y+.52*t),Y=940-u;
oval('#ffe688b3',X,Y,a,a*.8)
}
c.restore()
}
}

// 悬月大桥 · 云层上的塔桥
function bridge(c){
 let seed=473,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),r=(a,b)=>a+(b-a)*rand();
 let signals=[];
 const {sin,cos,PI}=Math;
 function paint(q,s){s.forEach((v,i)=>q.addColorStop(i/(s.length-1),v));return q}
 const grad=(a,b,...s)=>paint(c.createLinearGradient(0,a,0,b),s);
 function box(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function path(f,w,p,g=c){
  g.beginPath();g.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
  if(w){g.strokeStyle=f;g.lineWidth=w;g.stroke()}else{g.fillStyle=f;g.fill()}
 }
 const poly=(f,...a)=>path(f,0,a),line=(f,w,...a)=>path(f,w,a);
 function dot(x,y,d,f,g=c){g.fillStyle=f;g.beginPath();g.arc(x,y,d,0,PI*2);g.fill()}
 function halo(x,y,d,h,g=c){dot(x,y,d,paint(g.createRadialGradient(x,y,0,x,y,d),[h,h.slice(0,7)+'16',h.slice(0,7)+'00']),g)}
 c.save();
 box(0,0,1600,900,grad(0,900,'#0d1234','#282e64','#7276a6','#cad8f0','#6685aa','#293956','#0a1732'));
 for(let i=0;i<780;i++){
  let x=r(0,1600),y=r(0,345),a=r(.2,1.1);
  dot(x,y,a,'#bee7ff75');
  if(i%43===0){halo(x,y,8,'#87f5ff99');line('#b5fff9aa',.8,x,y-4,x,y+4);line('#a5fff688',.6,x-3,y,x+3,y)}
 }
 // Vertical folds of light, thinning to a fine edge
 function aurora(g,t,layer,dim){
  const y=x=>158-62*layer-55*sin(x/218+.55*layer)-16*sin(x/79+.2*t)-18*sin(x/121-.13*t)-x*.04;
  g.save();g.globalCompositeOperation='screen';
  for(let x=-10;x<1630;x+=3){
   const d=y(x),k=sin(x/43+.2*t),a=.46+.31*cos(x/154+.3*t)+.13*k+.06*sin(x/7);
   g.globalAlpha=dim*Math.max(0,a);
   let q=g.createLinearGradient(x,d,x-11,d-82-29*k);
   q.addColorStop(0,'#66f9ff00');q.addColorStop(.09,layer?'#bd85ff':'#6afed7');q.addColorStop(.34,'#638dfc8a');q.addColorStop(1,'#9862ff00');
   path(q,0,[x,d,x+3.3,y(x+3),x-8,d-132,x-11,d-132],g)
  }
  g.restore()
 }
 aurora(c,0,0,.46);aurora(c,0,1,.53);
 const mx=163,my=108;
 halo(mx,my,210,'#83c3ffa6');halo(mx,my,92,'#c6fbffe8');
 dot(mx,my,58,grad(70,195,'#ffffed','#c2ebff','#9eb9f1'));
 c.save();c.clip();
 for(let i=0;i<100;i++)dot(r(130,237),r(80,170),r(1,13),'#7989ae0a');
 c.restore();
 for(let j=0;j<42;j++){
  let x=r(-230,1560),d=r(46,460),y=r(142,339);
  poly('#dedbff18',x,y,x+d*.51,y-r(1,9),x+d,y-13,x+d*.46,y+1)
 }
 // Fractured snowfields and deep shadow planes
 function ridge(x,y,w,h,n,rock,ice,shade){
  let last=x,ly=y;
  for(let i=0;i<=n;i++){
   let a=i/n*2-1,u=x+w*a,v=y+h*(Math.pow(Math.abs(a),1.06+.29*cos(x))*(a<0?.68:.51)+r(-.055,.06)+.051*sin(i*.39+x)+.064*sin(i*.14));
   if(i===n/2)v=y-24;
   if(i){
    let foot=x+a*w*1.4-h*.38+r(-24,24);
    poly(rock,last,ly,u,v,foot,y+h+24,last-10,y+h+25);
    poly(rand()>.48?shade:'#24345c4f',last,ly,u,v,foot,y+h);
    if(v<ly+13||i<n*.5){
     const b=r(.06,.53),m=(last+u)/2;
     poly(ice,last,ly,u,v,u+(foot-u)*b,v+(y+h-v)*b,m-2,(ly+v)/2+8,last-7,ly+22)
    }
    line('#c3dcf957',1,last,ly,u,v)
   }
   last=u;ly=v
  }
 }
 for(let i=-1;i<8;i++)ridge(102+i*235+r(-64,79),r(152,331),r(230,383),470,44,'#667cab','#bfd6fc','#6680ac');
 box(0,205,1600,407,grad(205,612,'#9daaf100','#afa4da42','#9bbce8'));
 ridge(525,156,461,531,78,'#374c80','#a6c8ed','#536b9d');
 ridge(1151,232,520,542,78,'#3c4d78','#afcae9','#526393');
 ridge(1500,197,292,562,42,'#354571','#a2c5ee','#56679a');
 box(0,290,1600,610,grad(290,900,'#afbcfa00','#c5dcf098','#6989b7','#263357','#101b33'));
 halo(595,451,265,'#cce0ff9f');
 function lamp(x,y,large=false){
  halo(x,y,large?21:8,large?'#ff745bc0':'#ffba62ab');dot(x,y,large?2.3:1,'#fff3b4');
  if(large)signals.push([x,y])
 }
 const ink='#0a1630',steel='#203759',rim='#92c7f1';
 function tower(x,y,w,h,body,edge){
  const a=y-h,z=a-w*r(.8,1.5);
  box(x-w/2,a,w,h,body);box(x-w/2,a,w*.21,h,edge);
  poly(body,x-w*.61,a,x,z,x+w*.61,a);
  poly(edge,x-w*.61,a,x,z,x-w*.13,a);
  line('#a2cfeb94',1,x-w*.63,a,x+w*.51,a);
  if(w>17){line(edge,1,x,z+1,x,z-w*.6);if(rand()<.35)lamp(x,z-w*.52)}
  for(let i=0;i<4;i++)for(let j=1;j<h/10;j++)if(rand()<.3)
   box(x+w*(i/5-.3),a+j*9,Math.max(1,w*.056),r(2,5),rand()>.34?'#ffcf8eb3':'#91e3ff91')
 }
 function isle(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  for(let k=0;k<25;k++) {
   let a=r(-158,158),w=r(17,47),h=(180-Math.abs(a))*r(.5,1.45);
   poly(k%2?steel:ink,a,-7,a+w,-8,a+w*.45,h,a-4,h*.4);
   line('#6682af66',1.6,a,-5,a+w*.45,h)
  }
  for(let i=0;i<58;i++){
   let a=r(-145,148);
   tower(a,0,r(4,25),r(16,61)+(155-Math.abs(a))*r(0,1),i<24?'#304872':ink,steel)
  }
  box(-164,-8,340,12,ink);box(-164,-9,340,2,rim);
  for(let i=0;i<15;i++)lamp(i*21-144,-12);
  halo(18,115,71,'#54cdeab8');c.restore()
 }
 isle(923,335,.39);isle(678,406,.19);isle(1356,338,.35);
 box(0,302,1600,343,grad(302,645,'#becbf400','#adcaf09f','#7794bc00'));
 isle(72,470,1.5);isle(1546,461,1.72);
 // Mist dragged off the frozen underside of the islands
 for(let k=0;k<47;k++){
  c.save();c.translate(r(-120,1720),r(536,782));c.scale(r(7,20),1);
  halo(0,0,r(9,34),'#d6f5ff45');c.restore()
 }
 // Two hanging wire spans and their drop rods
 function cables(x,y,b,z,slack){
  const arc=t=>y+(z-y)*t+slack*4*t*(1-t);
  for(let k=0;k<2;k++){
   let p=[];
   for(let i=0;i<=96;i++){
    let t=i/96,u=x+t*(b-x),v=arc(t)+k*12;
    p.push(u,v);
    if(!k&&i%Math.max(2,Math.round(2240/(b-x)))===0){
     line('#243958ce',1.4,u,v,u,473);line('#abcad781',.8,u+2,v,u+2,469);
     if(!(i%6))box(u-3,v-3,6,16,steel)
    }
   }
   path(ink,k?2:4,p);
   path('#adcaea',.85,p.map((n,j)=>j%2?n-1.5:n))
  }
 }
 cables(-31,411,309,155,40);cables(309,155,1289,151,199);cables(1289,151,1658,382,46);
 // Repeating pointed Gothic arches, ice on the upper edges
 function arch(x,y,w,h,k,col){
  for(let d of [-1,1]){
   c.save();c.translate(x,y);c.scale(d,1);
   c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,h);
   c.lineTo(w-k,h);c.bezierCurveTo(w-k,h*.61,w*.6,h*.45,0,k);c.fillStyle=col;c.fill();
   c.beginPath();c.moveTo(w-k,h);c.bezierCurveTo(w-k,h*.61,w*.6,h*.45,0,k);
   c.strokeStyle='#52749a';c.lineWidth=1.3;c.stroke();c.restore()
  }
 }

 for(let i=0;i<17;i++){
  let x=33+94*i;
  arch(x,481,47,59,6,ink);dot(x+35,495,4,'#7391b8');
  line(steel,2,x-46,476,x-23,463,x,476,x+23,463,x+46,476);
  for(let j=0;j<8;j++)box(x-47+j*12,453,1.2,12,steel);
  box(x-46,433,2,31,ink);line(ink,2,x-46,434,x-40,430,x-34,434);lamp(x-34,436)
 }
 for(let [y,h,f] of [[452,2,rim],[462,4,ink],[466,1,'#e3e6ec'],[477,6,ink],[481,1,'#536784']])box(0,y,1600,h,f);
 function pier(x,y){
  arch(x,y+62,41,164,26,ink);arch(x,397,48,70,11,steel);
  poly(ink,x-47,481,x+47,481,x+17,549,x,684,x-17,549);
  poly(steel,x-44,481,x-7,481,x,684,x-16,547);
  for(let d of [-1,1]){
   let p=x+d*33;
   line(ink,9,p,y+20,p+d*4,471,p+d*10,490,p,533,x,620);
   line('#587ba8',2,p-4,y+31,p+d*4-5,467,p+d*10-5,490,p-4,533,x,620);
   tower(p,y+105,18,88,ink,steel);
   tower(p+d*9,466,18,125,ink,steel);
   line('#a7cce9',1,p-3,y-17,p-3,y+83);
   poly(ink,p-9,y+20,p,y-50,p+9,y+20);
   poly('#3f5d85',p-8,y+18,p,y-50,p,y+18);
   line('#b7ddff',1,p-9,y+18,p,y-50);
   for(let f of [28,56,98,245,312,325]){
    box(p-12,y+f,24,6,ink);box(p-12,y+f,24,1.6,rim)
   }
   lamp(p,y-50,true);
  }
  poly(ink,x-35,y+86,x-25,y+49,x,y-12,x+25,y+49,x+35,y+86);
  line('#8baed5',1.5,x-30,y+85,x,y+5,x+30,y+85);
  dot(x,y+54,13,'#59799f');dot(x,y+54,11,ink);
  poly('#e9dca6',x,y+38,x+3,y+51,x+11,y+54,x+3,y+57,x,y+70,x-3,y+57,x-11,y+54,x-3,y+51);
  halo(x,y+54,32,'#ffc63a85');line(ink,2,x,y,x,y-83);
  lamp(x,y-83,true);
  line('#91c8dd',2,x,528,x,668);halo(x,661,44,'#38bbff90')
 }
 pier(309,151);pier(1289,149);
 // Suspended ballast with brass collars
 for(let x of [309,1289]){
  for(let d of [-1,1]){
   line(ink,1,x+16*d,540,x,647);line('#a5c3e8',1,x+d*5,581,x,648)
  }
  for(let y of [570,588,640]){box(x-6,y,12,4,ink);box(x-6,y,12,1,'#dec995')}
  poly(steel,x,634,x-11,659,x,693,x+11,659);
  poly(rim,x,645,x-6,659,x,677,x+6,659);
  halo(x,660,30,'#81faffde')
 }
 // High viaduct curving across the chasm
 function rail(left){
  c.save();if(!left){c.translate(1600,22);c.scale(-1,1)}
  let f=t=>[731-828*t,549+86*t+249*t*t],p=[];
  for(let k=0;k<=100;k++){
   let t=k*.01,[u,v]=f(t),d=4+35*t*t;p.push(u,v);
   line(ink,1.3+t*6,u,v,u+6*t,v+d);
   if(k%7===0){
    line(ink,d*.35,u,v,u+9*t,v+d*5);
    line(steel,d*.1,u,v,u+8*t,v+d*5);lamp(u,v-4)
   }
  }
  for(let [w,h,f] of [[6,0,ink],[2,-2,rim],[2,-10,'#5c839f'],[4,11,steel],[3,15,ink]]){
   path(f,w,p.map((n,i)=>i%2?n+h*i/91:n))
  }
  for(let k=0;k<9;k++){
   let t=.676+k*.036,[u,v]=f(t),y=v-12;
   line(ink,2,u,y,u,v);
   if(k%3===0){
    line(ink,4,u,y-49,u,v+20);
    poly(ink,u-12,y-45,u,y-62,u+12,y-45,u,y-33);
    halo(u,y-46,24,'#ffc055b3');dot(u,y-46,4,'#ffcd82')
   }
  }
  for(let k=6;k<29;k++){
   let x=1647/k-24;
   if(x>200)continue;
   tower(x,930,r(25,54),r(90,217),k%3?'#061123':ink,steel)
  }
  c.restore()
 }
 rail(false);rail(true);
 // Perspective track ends recede together into a drifting bank of low cloud.
 for(let i=0;i<6;i++){
  c.save();c.translate(805+i*14,550+i*3);c.scale(5.2-i*.41,.62)
  halo(0,0,107,'#a7b9d6cf');c.restore()
 }
 for(let i=0;i<55;i++){
  c.save();c.translate(r(479,1167),r(536,589));c.scale(r(3,6),.36);
  halo(0,0,r(19,52),'#eef0fe34');c.restore()
 }
 box(0,637,1600,263,grad(637,900,'#0a173000','#040a1e98'));
 c.restore();
 return (g,t)=>{
  g.save();g.globalCompositeOperation='screen';
  for(let k=0;k<5;k++){
   let p=[],a=sin(t*.2+k*.22);
   for(let x=-10;x<=1610;x+=10)p.push(x,77+35*sin(x/189+.21*t)+22*sin(x/83-.18*t)-k*5+18*a);
   path(k?'#947fff0c':'#5fffea16',2+k*2,p,g)
  }
  for(const [x,y] of signals){
   g.globalAlpha=.18+.8*Math.pow(.5+.5*cos(t*2.3+x*.01),5);
   halo(x,y,26,'#ff6b42de',g);dot(x,y,2.4,'#fff2bf',g)
  }
  g.restore()
 }
}

// M16, adapted from M15. Procedural walnut, chased metal, mineral inlay and nautical bas-relief.
// The material swatches are created in memory once per page. No texture files or network.
const Craft=(()=>{
const {sin,cos,abs,floor,pow,sqrt,max,min,PI,exp}=Math,TAU=2*PI
let seed=121680
const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
const field=Float32Array.from({length:65536},()=>random()-.5)
function noise(x,y){
 let u=floor(x),v=floor(y),a=x-u,b=y-v
 a=a*a*(3-2*a);b=b*b*(3-2*b)
 let i=(v&255)*256,j=((v+1)&255)*256
 let k=u&255,l=(u+1)&255
 return (field[i+k]*(1-a)+field[i+l]*a)*(1-b)+(field[j+k]*(1-a)+field[j+l]*a)*b
}
const fb=(x,y)=>noise(x,y)+.52*noise(2.27*x-11,2.27*y+18)+.23*noise(x*5.6,y*5.6)+.1*noise(x*14,y*14)
function layer(w,h,r=1){
 const c=document.createElement('canvas');c.width=Math.round(r*w);c.height=Math.round(r*h)
 const g=c.getContext('2d');g.scale(r,r)
 return g
}
const ramp=(g,x,y,x1,y1,...cs)=>{const t=g.createLinearGradient(x,y,x1,y1);cs.forEach((c,i)=>t.addColorStop(i/(cs.length-1),c));return t}
function glow(g,x,y,r,a,b='#0000'){const t=g.createRadialGradient(x,y,0,x,y,r);t.addColorStop(0,a);t.addColorStop(1,b);g.fillStyle=t;g.fillRect(x-r,y-r,2*r,2*r)}
function shadow(g,x,y,s,c='#000b'){g.shadowColor=c;g.shadowBlur=s*1.65;g.shadowOffsetX=x*1.65;g.shadowOffsetY=y*1.65}
function clear(g){g.shadowColor='transparent'}
function shape(g,p,fill,stroke,l=1){
 if(typeof p==='string')p=new Path2D(p)
 if(fill){g.fillStyle=fill;g.fill(p)}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=l;g.stroke(p)}
 return p
}
function rect(g,x,y,w,h,k,c,s,l=1){const p=new Path2D();p.roundRect(x,y,w,h,k);return shape(g,p,c,s,l)}
function oct(g,x,y,w,h,k,c,s,l=1){
 const p=new Path2D();p.moveTo(x+k,y);p.lineTo(x+w-k,y);p.lineTo(x+w,y+k);p.lineTo(x+w,y+h-k);p.lineTo(x+w-k,y+h);p.lineTo(x+k,y+h);p.lineTo(x,y+h-k);p.lineTo(x,y+k);p.closePath();return shape(g,p,c,s,l)
}
function circ(g,x,y,r,c,s,l=1){
 const p=new Path2D();p.arc(x,y,r,0,TAU);return shape(g,p,c,s,l)
}
function rel(g,x,y,angle,s,fn){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(s,s);fn(g);g.restore()
}
function rivet(g,x,y,r){
 circ(g,x,y+1,r+1,'#190e09')
 circ(g,x,y,r,ramp(g,x-r*.6,y-r,x+r*.6,y+r,'#fff5bb','#d09e55','#5d351a','#c19955'),'#55321d',.6)
 circ(g,x-r*.32,y-r*.38,r*.25,'#fff8c5')
}
function dial(g,x,y,r,c='#c4a264'){
 circ(g,x,y,r,null,c);circ(g,x,y,r*.92,null,c,.65)
 for(let j=0;j<120;j++){
 const a=j*TAU/120,h=j%10?j%5?.97:.94:.9
 const p=new Path2D();p.moveTo(x+cos(a)*r,y+sin(a)*r);p.lineTo(x+cos(a)*r*h,y+sin(a)*r*h)
 shape(g,p,null,c,j%5?.63:1.45)}
}
function compass(g,x,y,r,c){
 dial(g,x,y,r,c);circ(g,x,y,r*.73,null,c,.7)
 for(let i=0;i<16;i++)rel(g,x,y,i*PI/8,r/100*(i%2?.45:i%4?.78:1),g=>{
 shape(g,'M0 -90L-8 -10L0 1Z',c);shape(g,'M0 -90L8 -10L0 1Z',null,c,.95)
 })
}
// Harbor watch desk. The sloped braces land on the same worn boards as the hand of cards.
// It is part of the table canvas so it disappears when the player looks out over the harbor.
function watchDesk(g){
 for(const flip of [false,true]){
  g.save()
  if(flip){g.translate(1600,0);g.scale(-1,1)}
  shape(g,'M232 828L257 775L474 623H522L421 804Z','#101619','#071014',5)
  shape(g,'M246 806L260 773L437 637H484L292 806Z','#443025')
  shape(g,'M259 777L433 644H452L274 787Z','#795039')
  shape(g,'M309 770L418 682L457 681L342 776Z','#30241e')
  shape(g,'M336 727L385 689L413 717L365 753Z','#3e4541','#171a17',2)
  for(let x=0;x<3;x++)rivet(g,354+x*14,727-x*11,3.8)
  g.restore()
 }
 const lip='M-10 895L96 758H1504L1610 895V963H-10Z'
 g.save()
 shadow(g,1,1,6)
 g.clip(shape(g,lip,'#2f2420','#101515',5));clear(g)
 shape(g,'M96 758H1504',null,'#ae7852',6)
 for(const y of [784,826,876,937]){
  shape(g,'M0 '+y+'h1600',null,'#120f0d',4)
  shape(g,'M0 '+(y+3)+'h1600',null,'#8c674949',2)
 }
 for(let i=0;i<550;i++){
  const x=field[i]*1690+800,y=field[i+739]*203+859
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+60,y+field[i+995]*7,x+117,y+field[i+877]*3)
  g.strokeStyle=i%4?'#170f0c54':'#a8784b3b';g.lineWidth=.6+field[i+182]*.7;g.stroke()
 }
 // Reflected window light, interrupted by the black cast shadow of the cards.
 glow(g,205,855,215,'#c9814140');glow(g,1392,838,177,'#a0643436')
 rect(g,304,750,998,193,18,'#0b0f11b3')
 g.restore()
 for(const side of [0,1]){
  g.save()
  if(side){g.translate(1600,0);g.scale(-1,1)}
  shape(g,'M-10 840L96 757L126 757L-10 866Z','#162120','#080e0f',3)
  shape(g,'M0 835L98 758H123',null,'#916c47',3.5)
  shape(g,'M0 857L125 758',null,'#58472e',2)
  for(const [x,y] of [[32,820],[94,771]])rivet(g,x,y,5.7)
  g.restore()
 }
}

// Each score tray sits on the same cast-iron upright, bolted to the board at four heights.
function brackets(g){
 for(let k=0;k<2;k++){
  g.save()
  if(k){g.translate(1600,0);g.scale(-1,1)}
  shadow(g,1,5,6)
  rect(g,280,146,23,491,5,'#121b1d','#080f13',2)
  clear(g)
  shape(g,'M283 623V153H300V622',null,'#625443',2)
  shape(g,'M299 155V623',null,'#a67c4e',1.2)
  for(const y of [179,316,453,590]){
   g.save();g.translate(292,y)
   shape(g,'M-74 29H78V42H5V51H-10V42H-59Z','#1e2725','#0e1717',2)
   shape(g,'M-55 38H70',null,'#604731',2.3)
   rivet(g,-1,44,3.1)
   g.restore()
  }
  g.restore()
 }
}
function table(){
 const g=$('chassis').getContext('2d');g.scale(1.5,1.5)
 if(site===0)watchDesk(g)
 brackets(g)
 g.save();g.translate(160,0);g.scale(.8,1)
 // Stained oak rails, lit by the opening above the quay. The inset catches the lower bounce.
 shadow(g,4,13,16,'#020909dd')
 oct(g,260,98,1080,584,27,'#120f0d','#0c1214',3)
 clear(g)
 oct(g,259,90,1082,589,27,ramp(g,0,661,0,681,'#41271c','#693e25','#241c16'))
 const rail=oct(g,259,87,1082,587,26,ramp(g,287,84,403,673,'#95623d','#50342a','#2e2521','#503320','#72442b'),'#100f11',1.4)
 g.save();g.clip(rail)
 // End grain stops at each mitre. Keep the streaks at the scale of the timber.
 for(let i=0;i<4;i++){
  g.save();g.translate(i===1||i===2?1341:259,i>1?674:87);g.rotate(i*PI/2)
  const span=i%2?587:1082
  for(let j=0;j<60;j++){
   let x=(field[371*i+j]+.5)*span,y=(field[3800+j*19+i]+.5)*19
   g.lineWidth=.45+field[j+7]*.6
   g.strokeStyle=j%3?'#1d121161':'#e6ac7544'
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+63,y+field[j+41]*4,x+113,y+.25);g.stroke()
  }
  g.restore()
 }
 g.restore()
 shape(g,'M260 650V114L285 88H1315L1340 114',null,'#e2c28ec2',1.9)
 shape(g,'M272 652V111L284 101H1316L1328 115V652',null,'#211911',3.4)
 oct(g,277,104,1046,555,15,'#0d1417','#150e09',3.5)
 shape(g,'M283 659H1317',null,'#b07e50',2)
 if(site===0){
  g.save();g.clip(rail)
  for(let x of [282,1318])glow(g,x,681,178,'#f2863655')
  g.restore()
 }
 for(let i=0;i<4;i++){
  g.save();g.translate(i%2?1341:259,i>=2?674:87);g.scale(i%2?-1:1,i>=2?-1:1)
  const plate='M0 76V26L26 0H92V15H34L16 33V76Z'
  shadow(g,1,2,2,'#140c08b0')
  shape(g,plate,ramp(g,7,0,46,60,'#7b5136','#dcc18b','#917044','#543a23'),'#241810',1.5)
  clear(g)
  shape(g,'M2 76V27L27 2H91',null,i<2?'#ffe5ae':'#bda476',1.65)
  shape(g,'M11 60V31L32 11H73',null,'#42372695',1.25)
  for(const [x,y] of [[21,21],[8,66],[81,7]])rivet(g,x,y,3.5)
  g.restore()
 }
 g.restore()
}
// Directional shading of the bevel and the stone surface. The field is continuous across tiles.
const swatches=new Map()
function stone(id,side){
 const code=id+20*side+60*Number(site||0)
 if(swatches.has(code))return swatches.get(code)
 const w=202,h=132.5,g=layer(w,h),p=g.createImageData(202,133),d=p.data
 const col=[[24,83,85],[116,53,42],[45,58,63]][side]
 const ox=id%5*206,oy=(id/5|0)*136.5
 for(let y=0,i=0;y<133;y++)for(let x=0;x<202;x++,i+=4){
  let X=ox+x,Y=oy+y
  let u=X*.012+1,v=Y*.015
  const cloud=fb(u,v),ridge=fb(u*1.6+cloud*1.6,v+cloud)
  const wave=abs(noise(u*.8+.47*ridge,v+cloud*.57+6)+.22*ridge+.05*cloud)
  const vein=max(0,1-wave*82)
  const rough=noise(u*33,v*31)*.023+field[((i>>2)+id*12441)&65535]*.018
  const light=1.18-.28*Y/546-.16*X/1030
  const f=light*(.98+cloud*.39+ridge*.21+rough+.08*vein)+.056*max(0,1-wave*7)
  const sky=exp(-((X+Y*.8-390)**2/45440))*(1.02-Y/890)*.56
  const edge=min(x,202-x,y,133-y)
  const ao=min(1,.44+.56*edge/7)
  const glint=sky*14+max(0,.045-wave)*84+vein*8+rough*157
  d[i]=(col[0]*f+glint*.83)*ao;d[i+1]=(col[1]*f+glint)*ao;d[i+2]=(col[2]*f+glint*1.2)*ao;d[i+3]=255
 }
 g.putImageData(p,0,0)
 g.save()
 const key=Number(site||0)
 if(key===1)g.fillStyle=ramp(g,0,0,w,h,'#ff952832','#ffb9610b')
 if(key===2)g.fillStyle=ramp(g,0,0,w,h,'#6077d32b','#71489c12')
 if(key===0)g.fillStyle=ramp(g,0,0,w,h,'#699fac1c','#020e1f0e')
 g.fillRect(0,0,w,h)
 g.translate(-ox,-oy);g.globalAlpha=.2
 const ink=side==0?'#81c5bb':side==1?'#fca886':'#adc7d7'
 // A single chart spans the whole table, instead of 20 repeated icons.
 for(const [x,y,r] of [[87,76,134],[220,485,178],[792,58,108],[956,368,166],[570,326,233]]){
  const dx=x-ox,dy=y-oy
  if(dx< -r*1.33||dx>202+r*1.33||dy< -r*1.33||dy>133+r*1.33)continue
  for(let z=0;z<7;z++){
   const p=new Path2D()
   for(let j=0;j<216;j++){
    const a=j/216*TAU,c=cos(a),s=sin(a)
    const wave=.61+.34*fb(4*c+x,3*s+z*.044)+.046*sin(5*a+y)
    const rr=r*wave+z*4
    p.lineTo(x+c*rr,y+s*rr*.82)
   }
   p.closePath();shape(g,p,z===0?ink+'46':null,ink,z===0?1.2:.44)
  }
 }
 g.globalAlpha=.25
 for(let step=0;step<16;step++)rel(g,515,273,step*PI/8,1,g=>shape(g,'M0 0V-800',null,ink,.46))
 for(const r of [132,293,490])circ(g,515,273,r,null,ink,.8)
 g.restore()
 // Chamfered edges with one skylight. Leave room for play, selection and capture outlines.
 g.fillStyle=ramp(g,0,0,w*.07,h,'#07131829','#06151800','#090a1336')
 g.fillRect(0,0,w,h)
 shape(g,'M1 131V1H201L196 6H6V126Z',side===2?'#b6d1c62e':'#e0ddab45')
 shape(g,'M201 1V132H1L6 126H196V6Z','#050f1394')
 shape(g,'M5 125H196V6',null,'#07090b7a',1.2)
 shape(g,'M4 126V4H197',null,'#fff1c84a',.85)
 swatches.set(code,g.canvas);return g.canvas
}
function crest(g,side,id){
 const bright=['#abe1cc','#f7be95'][side]
 const base=['#65b9ad','#c66d4e'][side]
 const dark=['#15555b','#722e27'][side]
 if(side===2){
  // Only the chart's origin carries the compass rose.
  g.globalAlpha=.46
  if(id===12)compass(g,0,0,25,'#9db2b9')
  else shape(g,'M-6 0H6M0 -6V6',null,'#aac0bf',1.15)
  return
 }
 let d=side?'M-28 -15L-9 -5L0 -23L9 -5L28 -15L14 19L0 11L-14 19Z':'M0 -30L11 -7L30 11L8 6L0 25L-8 6L-30 11L-11 -7Z'
 shadow(g,1.3,2.7,3,'#000e')
 shape(g,d,'#030e11','#131514',3);clear(g)
 shape(g,d,ramp(g,-26,-20,14,25,bright,base,dark),bright,1)
 if(!side){
 shape(g,'M0 -28L0 0L-27 10L-10 -6Z',bright+'b8')
 shape(g,'M0 -28L0 0L27 10L10 -6Z',dark+'bf')
 shape(g,'M0 -13L7 3L0 22L-7 3Z','#103138',bright,.65)
 shape(g,'M0 -7L3 4L0 12L-3 4Z',bright)
 }else{
 shape(g,'M-24 -11L-9 0L0 -19L8 1L24 -11L12 16L0 8L-12 16Z','#451b1e')
 shape(g,'M-17 -3L-6 4L-12 11ZM17 -3L6 4L12 11ZM0 -13L5 0L0 7L-5 0Z',bright)
 }
}
function crystal(g){
 glow(g,0,0,69,'#79d4ff9d')
 dial(g,0,0,34,'#c7a366');circ(g,0,0,28,'#1233558f','#87b6dd',1)
 shadow(g,0,0,13,'#689dff')
 const facets=['#88b5ff','#caffff','#b0b9ff','#4d53bd','#3965cd','#83ddff','#dfffff','#8f8afa']
 const points=[[0,-38],[17,-7],[12,11],[0,37],[-12,11],[-17,-7]]
 shape(g,'M0 -38L17 -7L12 11L0 37L-12 11L-17 -7Z','#99ffff','#eefcff',2);clear(g)
 for(let i=0;i<6;i++)shape(g,'M-5 -3L'+points[i].join(' ')+'L'+points[(i+1)%6].join(' ')+'Z',facets[i],'#f7eaff88',.7)
 shape(g,'M0 -38L-5 -3L0 37L7 -6Z','#fffaffaa','#fff',.8)
 glow(g,-6,-6,18,'#fff')
}

function tile(el,id,side,occupied,magic){
 let canvas=floors[id]
 if(!canvas){
  canvas=floors[id]=document.createElement('canvas')
  canvas.className='enamel'
  canvas.width=303;canvas.height=199
  canvas.setAttribute('aria-hidden','true')
 }
 const key=[side,occupied,magic].join('/')
 if(canvas.dataset.tile!==key){
  canvas.dataset.tile=key
  const g=canvas.getContext('2d')
  g.drawImage(stone(id,side),0,0,303,199)
  if(!occupied){
   g.save();g.scale(1.5,1.5);g.translate(101,magic?51:66);g.scale(1.19,.96)
   if(magic)crystal(g)
   else crest(g,side,id)
   g.restore()
  }
 }
 el.prepend(canvas)
}
const floors=[]
return {table,tile,reset(){swatches.clear();floors.length=0}}
})()
// The same courier sails through all three local skies, always behind the table.
function courier(g,t){
 const tau=Math.PI*2,shifts=[.21,.68,.19],speed=site===2?.026:.021
 const phase=(t*speed+shifts[site])%1
 const panorama=$('modal').open&&$('modal').querySelector('.panorama')
 const x=panorama?phase*1810-105:495+Math.sin(t*.062)*79
 const y=(panorama?[490,322,280][site]+Math.sin(phase*tau+.6)*32:46)+Math.sin(t*.72)*3
 const z=.45+.2*Math.cos(phase*tau+.7)
 g.save();g.translate(x,y);g.scale(z,z)
 const tones=['#13202b','#3d2b24','#1b2037'],ink=tones[site]
 function p(d,col,line,w){const a=new Path2D(d);if(col){g.fillStyle=col;g.fill(a)}if(line){g.lineWidth=w||1;g.strokeStyle=line;g.stroke(a)}}
 let gradient=g.createLinearGradient(0,-58,0,23)
 for(const [n,c] of [[0,'#f0c179'],[.13,'#86352a'],[.56,'#622d28'],[.65,ink],[1,'#050b11']])gradient.addColorStop(n,c)
 for(const j of [0,1]){
  let a=new Path2D(),ys=12*j
  a.moveTo(-75,ys-12)
  for(let t0=1;t0<=65;t0++)a.lineTo(-75-t0,ys-11+Math.sin(t0/11+t*3+j*.3)*t0*.14)
  g.strokeStyle=j?'#be9564':'#a83227';g.lineWidth=j?2.2:5;g.stroke(a)
 }
 p('M-70 -20L-104 -48L-94 -8L-109 4L-59 -4Z',ink,'#bb905e',1.4)
 p('M-86 -13C-28 -85 80 -51 96 -9C78 21 -27 38 -86 -13Z',gradient,'#d2af76',1.7)
 for(let j=0;j<5;j++){
 const a=-47+j*28,b=[-41,-50,-51,-46,-35][j],e=[6,13,14,10,6][j]
 p('M'+a+' '+b+'Q'+(a-16)+' -15 '+a+' '+e+'L'+(a*.55)+' 42',null,'#be995f',1.6)}
 p('M-79 -13Q8 -7 94 -10M-71 0Q15 -1 87 -3',null,'#dbad61',1.45)
 p('M-4 -41Q-15 -17 14 -23Q-12 -8 -4 -41Z','#ffe8ad')
 p('M-59 30L-47 40H33L56 29L35 49H-37Z',ink,'#c69f62',1.5)
 for(let j=0;j<7;j++){g.fillStyle='#ffda8a';g.fillRect(-33+j*10,38,6,3)}
 g.fillStyle='#ffdea0';g.shadowColor='#ff8b23';g.shadowBlur=13;g.beginPath();g.arc(52,31,3,0,tau);g.fill()
 g.restore()
}
function render(t){
 fgCtx.save();fgCtx.clearRect(0,0,1600,900);advance(fgCtx,t);fgCtx.restore();courier(fgCtx,t)
 rain.clearRect(0,0,1600,900)
 const n=[190,42,100][site]
 for(let i=0;i<n;i++){
 const m=(i*17%47)/47,x0=i*823.41%1780-70,y0=i*53.67%962
 if(site===0){
 const x=(x0+1820-83*t+1820*Math.ceil(t/20))%1820-90,y=(y0+(545+m*394)*t)%962-32
 rain.beginPath();rain.moveTo(x,y);rain.lineTo(x-1.4-m*2.2,y+7+m*17)
 rain.strokeStyle='rgba(186,218,241,'+(.05+.23*m)+')';rain.lineWidth=.52+.56*m;rain.stroke()
 }else if(site===1){
 const x=(x0+37*t+1970)%1760-80,y=(y0+t*(24+m*16))%962-30
 rain.beginPath();rain.ellipse(x,y,m*5+.8,1+m*Math.sin(t+i),Math.cos(i+t)*2,0,Math.PI*2)
 rain.fillStyle='rgba(255,205,101,'+(.23+m*.52)+')';rain.fill()
 }else{
 const x=(x0+39*t+Math.sin(i+1.2*t)*15+1860)%1780-90,y=(y0+(19+m*45)*t)%962-30
 rain.beginPath();rain.arc(x,y,.6+m*m*1.65,0,Math.PI*2);rain.fillStyle='rgba(224,243,255,'+(.15+m*.61)+')';rain.fill()
 }
 }
}

function tick(now){
 if(!last||now-last>=1000/24){
  elapsed+=last?Math.min(.125,(now-last)/1000):0
  render(elapsed);last=now
 }
 token=requestAnimationFrame(tick)
}
function sync(){
 if(token)cancelAnimationFrame(token)
 token=last=0
 if(site<0||document.hidden)return
 if(quiet.matches){render(elapsed);return}
 if($('modal').open&&!$('modal').querySelector('.panorama'))return
 token=requestAnimationFrame(tick)
}
document.addEventListener('visibilitychange',sync)
quiet.addEventListener('change',sync)
function canvas(parent,id,w,h){
 const c=document.createElement('canvas')
 c.id=id;c.width=w;c.height=h;c.setAttribute('aria-hidden','true')
 parent.prepend(c)
 return c.getContext('2d')
}
function leave(){
 if(site<0)return
 site=-1;sync();Craft.reset()
 advance=fgCtx=rain=null
 $('district').remove();$('chassis').remove()
 document.querySelectorAll('#field .enamel,#field .clasp,#field .pennant').forEach(e=>e.remove())
 delete document.body.dataset.district
 $('portName').textContent=''
}
function enter(j){
 const k=j?.four&&!j.lab&&!j.pair?j.chapter-1:-1
 if(k===site&&site>=0)return
 leave()
 const scenes=[harbor,garden,bridge]
 if(!scenes[k])return
 site=k;elapsed=0
 document.body.dataset.district=k
 $('portName').textContent=regions[k]
 const bg=document.createElement('div');bg.id='district';bg.setAttribute('aria-hidden','true')
 document.body.prepend(bg)
 rain=canvas(bg,'weather',1280,720);rain.scale(.8,.8)
 fgCtx=canvas(bg,'passing',1280,720);fgCtx.scale(.8,.8)
 const ctx=canvas(bg,'skyline',2400,1350)
 ctx.scale(1.5,1.5)
 advance=scenes[k](ctx)
 canvas($('arena'),'chassis',2400,k===0?1440:1350)
 Craft.table();render(0);sync()
}
function decorate(state,crystals){
 if(site<0)return
 for(let i=0;i<20;i++){
  const el=$('c'+i),u=state.board[i],land=state.land[i]
  Craft.tile(el,i,land<0?2:land,!!u,crystals.includes(i))
  if(u||land>=0&&crystals.includes(i)){
   el.insertAdjacentHTML('beforeend','<i class="pennant" aria-hidden="true"></i>')
  }
  if(!u)continue
  for(const d of [1,5]){
   if(d===1&&i%5===4||state.board[i+d]?.owner!==u.owner)continue
   el.insertAdjacentHTML('beforeend','<i class="clasp '+(d===5?'across':'down')+'" data-end="'+(i+d)+'" aria-hidden="true"></i>')
  }
 }
}
function pulse(cell,events){
 if(site<0||quiet.matches)return
 const reached=new Set([cell])
 for(const e of events){
  if(e.type==='link')reached.add(e.cell)
  if(e.type==='land'){
   const el=$('c'+e.cell)
   el.classList.add(e.stolen?'turned':'opened')
   if(e.stolen)el.insertAdjacentHTML('beforeend','<i class="oldSeal" aria-hidden="true"></i>')
  }
 }
 for(const i of reached){
  for(const c of $('c'+i).querySelectorAll('.clasp'))if(reached.has(+c.dataset.end))c.classList.add('conduct')
 }
}
window.ArcDistrict={enter,leave,decorate,pulse,sync,regions}
})()
