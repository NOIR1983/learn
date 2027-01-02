// 动态主将系统。任何标准 GLB 都能放进来；换人、换动作名、换取景都在 主将配置.js 里改。
// 对外接口 window.Heroes：act(哪边,'play'|'slash'|'hit'|'skill')、press(哪边,0~1)、look(哪边,x,y)、tryOn(哪边,ArrayBuffer,配置)
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'
import {toon as sampleToon} from './样模材质.js'
const calm=matchMedia('(prefers-reduced-motion: reduce)'),{min,max,sin,PI,abs}=Math
const KEY=new T.Vector3(-.38,.62,.72).normalize()                       // 全场同一盏主光：左上方
const RIM=[new T.Color(0x38c9b8),new T.Color(0xe8694a)]
// 港口环境光：桥灯和炉火从棋盘那侧的背后打过来（跟着炉火忽明忽暗），雨雾压一层冷色，脚下反阵营色
const FIRE={value:.6},env=side=>({uLamp:{value:new T.Color(0xff8a3a)},uFire:FIRE,uIn:{value:side?-1:1},uCamp:{value:RIM[side].clone()},uFog:{value:.055},uHot:{value:0}})
// 漫画上墨的参数，面板上都能调。edge 外轮廓粗细、ring 阵营色描边、dots 网点深浅、pitch 网点间距、flat 明暗压平、inner 内部线条、grain 干笔颗粒；长度单位是 1080 高画面的像素
const INKDEF={edge:7,ring:3,dots:.22,pitch:5.4,flat:.5,inner:.8,grain:.35}
const DEF={...INKDEF,material:'toon',yaw:.5,zoom:1,x:0,y:0,line:.9,shade:[.52,.47,.62],steps:2,clips:{},height:1.8}
// ---------- 通用三渲二：保留模型自己的贴图，只换明暗、高光和描边 ----------
const ramp=n=>{const d=new Uint8Array(n===3?[90,170,255]:[110,255]),t=new T.DataTexture(d,d.length,1,T.RedFormat);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t}
function inked(m,cfg,rim,E){
 const metal=m.metalness>.5&&!m.metalnessMap?1:0
 const o=new T.MeshToonMaterial({name:m.name,color:m.color,map:m.map,normalMap:m.normalMap,normalScale:m.normalScale?.clone().multiplyScalar(.5),alphaMap:m.alphaMap,alphaTest:m.alphaTest,transparent:m.transparent,opacity:m.opacity,side:m.side,vertexColors:m.vertexColors,emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity,gradientMap:ramp(cfg.steps)})
 o.toneMapped=false
 o.onBeforeCompile=s=>{Object.assign(s.uniforms,E,{uRim:{value:rim},uKey:{value:KEY},uSh:{value:new T.Vector3(...cfg.shade)},uMetal:{value:metal}})
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uRim,uKey,uSh;uniform float uMetal,uFire,uIn,uFog,uHot;uniform vec3 uLamp,uCamp;')
   .replace('#include <opaque_fragment>',`{vec3 nn=normalize(normal),vv=normalize(vViewPosition),kk=normalize((viewMatrix*vec4(uKey,0.)).xyz);float nl=dot(nn,kk),w=max(fwidth(nl),.012);
    float sh=1.;
    #if NUM_DIR_LIGHT_SHADOWS>0 && defined(USE_SHADOWMAP)
     sh=min(1.,dot(reflectedLight.directDiffuse,vec3(1.))/max(dot(diffuseColor.rgb,vec3(1.)),.001)*.9);sh=smoothstep(.45,.55,sh);
    #endif
    float lit=min(smoothstep(.04-w,.04+w,nl),sh);vec3 b=diffuseColor.rgb;vec3 c=mix(b*uSh,b,lit);
    float hi=dot(nn,normalize(kk+vv));c+=mix(0.,1.,uMetal)*b*1.4*smoothstep(.90,.92,hi);
    float fr=1.-max(dot(nn,vv),0.);c+=uRim*step(.78,fr)*smoothstep(.1,.3,-nl+.15)*.5;
    vec3 WN=inverseTransformDirection(nn,viewMatrix);float WV=dot(nn,vv);c*=mix(vec3(.84,.74,.70),vec3(.90,1.0,1.04),WN.y*.5+.5);float wf=1.-max(WV,0.);c+=uLamp*uFire*smoothstep(.56,.60,wf)*smoothstep(.24,.32,dot(WN,normalize(vec3(uIn,.25,-.35))))*.6;c+=uCamp*step(.55,-WN.y)*(.15+.5*c)*.35;c=mix(c,vec3(.16,.25,.27),uFog);c+=uCamp*uHot*smoothstep(.5,.62,wf);
    outgoingLight=c+totalEmissiveRadiance;}
   #include <opaque_fragment>`)}
 o.customProgramCacheKey=()=>'inked'+cfg.steps+metal;return o}
function outline(o,wide){
 const src=Array.isArray(o.material)?o.material[0]:o.material;if(src.transparent||src.alphaTest>0)return null
 // 在世界坐标里外扩，模型原来按米还是厘米做都一样粗
 const m=new T.ShaderMaterial({side:T.BackSide,uniforms:{uW:wide},vertexShader:`uniform float uW;
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
void main(){
#include <skinbase_vertex>
#include <beginnormal_vertex>
#include <morphinstance_vertex>
#include <morphnormal_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
vec4 W=modelMatrix*vec4(transformed,1.);W.xyz+=normalize(mat3(modelMatrix)*objectNormal)*uW;gl_Position=projectionMatrix*viewMatrix*W;gl_Position.z+=.0004*gl_Position.w;}`,fragmentShader:'void main(){gl_FragColor=vec4(.045,.04,.06,1.);\n#include <colorspace_fragment>\n}'})
 const l=o.isSkinnedMesh?new T.SkinnedMesh(o.geometry,m):new T.Mesh(o.geometry,m);if(o.isSkinnedMesh)l.bind(o.skeleton,o.bindMatrix);if(o.morphTargetInfluences)l.morphTargetInfluences=o.morphTargetInfluences;l.frustumCulled=false;l.userData.line=true;return l}
// ---------- 一位主将 ----------
const GUESS={idle:/idle|stand|breath|待机|站立/i,play:/play|cast|point|order|出牌|指挥/i,press:/press|guard|defen|block|受压|格挡/i,skill:/skill|ult|special|burst|领袖|大招/i,slash:/slash|attack|斩|攻击/i,hit:/hit|hurt|damage|受击/i}
const BONE={head:/(?<!fore)head$|头$/i,chest:/(upper_?chest|spine_?0?[23]|chest|胸)$/i,spine:/(spine(_?0?1)?|waist|腰)$/i}
const E=new T.Euler(),Q=new T.Quaternion(),PQ=new T.Quaternion()
export class Hero{
 constructor(gltf,cfg,side){
  this.cfg=cfg={...DEF,...cfg};this.env=env(side);this.punch=0;this.side=side;this.root=new T.Group();this.body=clone(gltf.scene);this.root.add(this.body);this.t=Math.random()*3;this.seed=.6+Math.random()*2.6
  this.blink={value:0};this.frown={value:0};this.pressure=0;this.goal=0;this.jolt=0;this.lunge=0;this.eye=[0,0];this.aim=[0,0];this.report={bones:0,clips:gltf.animations.map(a=>a.name),tris:0}
  // 大小、脚底、居中自动对齐，不要求建模时先摆好
  this.body.updateMatrixWorld(true);let scale=1
  if(!cfg.raw){const b=new T.Box3().setFromObject(this.body,true),h=b.max.y-b.min.y;scale=cfg.height/max(h,1e-4);this.body.scale.multiplyScalar(scale);this.body.position.set(-(b.min.x+b.max.x)/2*scale,-b.min.y*scale,-(b.min.z+b.max.z)/2*scale)}
  this.scale=scale;const meshes=[],wide={value:cfg.line*.0014}
  this.body.traverse(o=>{if(o.isBone)this.report.bones++;if(o.isMesh){meshes.push(o);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;const g=o.geometry;this.report.tris+=(g.index?g.index.count:g.attributes.position.count)/3|0}})
  for(const o of meshes){
   if(cfg.material==='sample'){const ls=sampleToon(o,RIM[side].clone().multiplyScalar(.55),cfg.sample,{key:KEY,amb:.96,lift:.9,env:this.env,blink:this.blink,frown:this.frown});ls.forEach(l=>o.parent.add(l))}
   else if(cfg.material==='toon'){const l=cfg.line>0&&outline(o,wide);o.material=Array.isArray(o.material)?o.material.map(m=>inked(m,cfg,RIM[side],this.env)):inked(o.material,cfg,RIM[side],this.env);if(l)o.parent.add(l),l.position.copy(o.position),l.quaternion.copy(o.quaternion),l.scale.copy(o.scale)}
  }
  // 动作：先按配置里的名字找，找不到再猜；缺的动作用代码补，不会报错
  this.mix=new T.AnimationMixer(this.body);this.act={}
  for(const k in GUESS){const want=cfg.clips[k],c=gltf.animations.find(a=>a.name===want)||gltf.animations.find(a=>GUESS[k].test(a.name));if(c&&!(k!=='idle'&&c===this.act.idle?.getClip()))this.act[k]=this.mix.clipAction(c)}
  if(!this.act.idle&&gltf.animations.length===1)this.act.idle=this.mix.clipAction(gltf.animations[0])
  if(this.act.idle){this.now=this.act.idle;this.now.play();this.now.time=Math.random()*2}
  this.report.found=Object.keys(this.act)
  // 看向棋盘、受压前倾都叠在动作上面，用骨骼名字找头和胸
  this.bone={};const list=[];this.body.traverse(o=>o.isBone&&list.push(o))
  for(const k in BONE){const want=cfg.bones?.[k];this.bone[k]=want?list.find(b=>b.name===want):list.filter(b=>BONE[k].test(b.name)&&!/end|top|nub|spring/i.test(b.name)).at(k==='chest'?-1:0)}
  this.report.look=Object.keys(this.bone).filter(k=>this.bone[k]);this.rest=list.map(b=>[b,b.quaternion.clone(),b.position.clone()])
  // 头发衣摆：spring_ 开头的骨骼自动甩动；别的命名可以在配置里给 spring 正则
  const rx=cfg.spring?new RegExp(cfg.spring):/^spring_/;this.springs=[]
  for(const o of list)if(rx.test(o.name)){const kid=o.children.find(c=>c.isBone&&rx.test(c.name)),tip=kid?kid.position.clone():rx.test(o.parent.name)?o.position.clone():new T.Vector3(0,-.1/scale,0);if(tip.lengthSq()<1e-10)continue
   this.springs.push({o,q0:o.quaternion.clone(),rest:tip.clone().normalize().applyQuaternion(o.quaternion),len:tip.length()*scale,p:null,v:new T.Vector3(),hair:/_(h|s)|hair|发/i.test(o.name),skirt:/_(coat|lin|gown|tab|cape\d|tun|tail|sash)|skirt|cloth|衣|裙|披风/i.test(o.name)})}
  const g=n=>this.body.getObjectByName(n);this.legs=cfg.raw?['L','R'].flatMap(q=>[[g('leg'+q),g('shin'+q),.135],[g('shin'+q),g('foot'+q),.105]]).filter(a=>a[0]&&a[1]):[]
  this.orbit=[0,1].map(i=>g('orbit_'+i)).filter(Boolean);this.halo=g('orbit_2')
  this.yaw=this.root.rotation.y=side?-cfg.yaw:cfg.yaw;this.box={};for(const k of ['idle','skill'])this.box[k]=this.measure(meshes,k);this.hitAt=cfg.skillHit??this.box.skill?.hit??.8}
 // 量一遍动作真正扫到的范围（含武器），取景按它来定，换模型不用手调；顺便找出领袖技挥得最快的那一刻当命中帧
 measure(meshes,name){
  const a=this.act[name],v=new T.Vector3(),D=7,S=this.side?-1:1,N=name==='idle'?3:22,out=[];if(!a)return null
  const c=a.getClip(),m=new T.AnimationMixer(this.body);m.clipAction(c).play();let was=null,best=0,hit=0
  for(let j=0;j<N;j++){for(const [b,q,p] of this.rest){b.quaternion.copy(q);b.position.copy(p)}m.setTime(c.duration*j/N);this.root.updateMatrixWorld(true);const o={in:-9,out:-9,top:-9,low:9},now=[]
   for(const s of meshes){const t=s.geometry.attributes.position.count,st=max(1,t/(name==='idle'?900:220)|0);for(let i=0;i<t;i+=st){s.getVertexPosition(i,v);v.applyMatrix4(s.matrixWorld);now.push(v.x,v.y,v.z);const z=D/(D-v.z),y=1.25+(v.y-1.25)*z,w=v.x*z*S;if(name!=='idle'||v.y>1){o.in=max(o.in,w);o.out=max(o.out,-w)}o.top=max(o.top,y);o.low=min(o.low,y)}}
   if(was){let d=0;for(let i=0;i<now.length;i++)d+=abs(now[i]-was[i]);if(d>best){best=d;hit=j}}was=now;out.push(o)}
  m.stopAllAction();m.uncacheRoot(this.body);for(const [b,q,p] of this.rest){b.quaternion.copy(q);b.position.copy(p)}
  return {list:out,step:c.duration/N,hit:c.duration*hit/N}}
 // 一段时间里的总范围：往前多看一点，武器举起来之前镜头先让开
 reach(k,t0,t1){const m=this.box[k]??this.box.idle;if(!m)return {in:.5,out:.5,top:1.9,low:0};const o={in:-9,out:-9,top:-9,low:9},n=m.list.length,a=max(0,min(n-1,Math.floor(t0/m.step))),b=max(a,min(n-1,Math.ceil(t1/m.step)));for(let i=a;i<=b;i++){const q=m.list[i];o.in=max(o.in,q.in);o.out=max(o.out,q.out);o.top=max(o.top,q.top);o.low=min(o.low,q.low)}return o}
 // 两个机位：近景大半身（拳头、武器不碰行分）；领袖技全身，蓄力拉开、命中推近，武器整个在画面里。单位是 1080 高画面的像素
 frame(k,dt){
  const C=this.cfg,b=this.near??=this.reach('idle',0,99);let px=452*C.zoom,cx=248;const over=cx+b.in*px-476;if(over>0){const d=min(over,52);cx-=d;px*=min(1,(476-cx)/max(b.in*px,1))}
  const on=this.now&&this.now===this.act.skill,at=on?this.now.time:0,s=on?this.reach('skill',at-.06,at+.30):this.reach('idle',0,99),q=min(470,834/(s.top-s.low)/1.05,528/(s.in+s.out)/1.04),x=max(s.out*q*1.03+6,min(262,540-s.in*q*1.03)),y=866-(1.86-s.low)*q
  if(k<.02||!this.shot)this.shot=[q,y,x];else{const e=1-Math.exp(-dt*(q<this.shot[0]?16:9));[q,y,x].forEach((v,i)=>this.shot[i]+=(v-this.shot[i])*e)}
  const m=(a,b)=>a+(b-a)*k,w=this.shot;return [m(px,w[0])*(1+.06*this.punch),m(108+C.y,w[1]),m(cx+C.x,w[2])]}
 play(n){
  const a=this.act[n];if(!a){if(n==='hit')this.jolt=1;else this.lunge=1;return .9}   // 没有这个动作：用前倾或后仰代替
  if(n==='skill')this.struck=false;a.reset();a.setLoop(T.LoopOnce);a.clampWhenFinished=true;a.setEffectiveWeight(1);a.play();if(this.now)a.crossFadeFrom(this.now,this.now===a?0:.1,false);this.now=a;return a.getClip().duration}
 base(){return this.pressure>.2&&this.act.press?this.act.press:this.act.idle}
 update(dt){
  this.t+=dt;const bt=(this.t+this.seed)%4.3;this.blink.value=bt<.16?sin(bt/.16*PI):0
  const ease=1-Math.exp(-dt*3.2);this.pressure+=(this.goal-this.pressure)*ease;this.frown.value=this.pressure;for(const i of [0,1])this.eye[i]+=(this.aim[i]-this.eye[i])*(1-Math.exp(-dt*5))
  // 领袖技命中帧：镜头一顿、轮廓爆亮、桌子震
  this.punch*=Math.exp(-dt*7);if(this.now&&this.now===this.act.skill&&!this.struck&&this.now.time>=this.hitAt){this.struck=true;this.punch=1;window.Look?.impact?.(this.side)}this.env.uHot.value=this.punch*1.1
  this.jolt=max(0,this.jolt-dt*2.2);this.lunge=max(0,this.lunge-dt*1.5)
  for(const [b,q,p] of this.rest){b.quaternion.copy(q);b.position.copy(p)}
  const base=this.base(),a=this.now
  if(a&&base&&a!==base&&(a===this.act.idle||a===this.act.press||a.time>a.getClip().duration-.24)){base.reset();base.setLoop(T.LoopRepeat);base.setEffectiveWeight(1);base.play();base.crossFadeFrom(a,.25,false);this.now=base}
  this.mix.update(dt*(a===base?1+.45*this.pressure:1))
  const rest=!this.now||this.now===base,w=this.soft=(this.soft??1)+((rest?1:.25)-(this.soft??1))*(1-Math.exp(-dt*8))
  const br=sin(this.t*(1.5+this.pressure)),own=this.act.press?0:this.pressure
  const J=sin(this.jolt*PI)*.5,G=sin(this.lunge*PI)
  this.turn('spine',(.17*own+.14*G-.16*J)*1,0);this.turn('chest',own*.20+(this.act.idle?0:br*.018)+.12*G-.14*J,0)
  this.turn('head',-.20*own+this.eye[1]*w,this.eye[0]*w)
  this.root.position.z=-.14*own-.12*J+.12*G;this.root.position.y=this.act.idle?0:br*.004
  if(!this.bone.chest)this.body.rotation.x=own*.05+G*.08-J*.08
  if(this.halo)this.halo.rotation.z+=dt*.16;this.orbit.forEach((o,i)=>{o.rotation.y+=dt*(.5+.35*i)*(i%2?-1:1);o.rotation.x+=dt*.22*(i+1)})
  this.root.updateMatrixWorld(true);this.sway(min(dt,.05))}
 // 在人物自己的坐标里转，不管骨骼本身的轴向朝哪
 turn(k,x,y){const b=this.bone[k];if(!b||!(x||y))return;b.updateWorldMatrix(true,false);b.parent.getWorldQuaternion(PQ);const r=this.root.quaternion;Q.copy(r).multiply(new T.Quaternion().setFromEuler(E.set(x,y,0,'YXZ'))).multiply(r.clone().invert());b.quaternion.premultiply(PQ.clone().invert().multiply(Q).multiply(PQ))}
 sway(dt){
  const w=new T.Vector3(),e=new T.Vector3(),q=new T.Quaternion(),pq=new T.Quaternion(),d=new T.Vector3(),r=new T.Vector3(),n=max(1,Math.ceil(dt/.012)),h=dt/n
  const L=this.legs.map(([a,b,R])=>({a:new T.Vector3().setFromMatrixPosition(a.matrixWorld),b:new T.Vector3().setFromMatrixPosition(b.matrixWorld),R})),ab=new T.Vector3(),ap=new T.Vector3()
  for(const s of this.springs){s.o.quaternion.copy(s.q0);s.o.updateMatrix();s.o.matrixWorld.multiplyMatrices(s.o.parent.matrixWorld,s.o.matrix);w.setFromMatrixPosition(s.o.matrixWorld);s.o.parent.getWorldQuaternion(pq);r.copy(s.rest).applyQuaternion(pq);e.copy(r).multiplyScalar(s.len).add(w)
   if(!s.p||s.p.distanceToSquared(e)>1)s.p=e.clone()
   const k=s.hair?95:70,c=s.hair?7.5:8.5,g=s.hair?.35:1.2,ph=w.x*5+w.y*3,wx=.55*sin(this.t*1.15+ph)+.35*sin(this.t*2.7+ph*1.7),wz=.4*sin(this.t*.9+ph*1.3)-.25
   for(let i=0;i<n;i++){s.v.x+=(k*(e.x-s.p.x)-c*s.v.x+wx)*h;s.v.y+=(k*(e.y-s.p.y)-c*s.v.y-g)*h;s.v.z+=(k*(e.z-s.p.z)-c*s.v.z+wz)*h;s.p.addScaledVector(s.v,h)}
   if(s.skirt)for(const l of L){ab.copy(l.b).sub(l.a);ap.copy(s.p).sub(l.a);const u=max(0,min(1,ap.dot(ab)/ab.lengthSq()));ap.addScaledVector(ab,-u);const D=ap.length();if(D<l.R){s.p.addScaledVector(ap,(l.R-D)/max(D,1e-4));s.v.multiplyScalar(.8)}}
   d.copy(s.p).sub(w).normalize();const an=r.angleTo(d);if(an>.95)d.lerpVectors(r,d,.95/an).normalize();s.p.copy(w).addScaledVector(d,s.len)
   q.setFromUnitVectors(r,d);s.o.quaternion.copy(pq).invert().multiply(q).multiply(pq).multiply(s.q0);s.o.updateMatrix();s.o.matrixWorld.multiplyMatrices(s.o.parent.matrixWorld,s.o.matrix)}}
}
// ---------- 放进战场 ----------
const bytes=async s=>new Response(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
const loader=()=>{const l=new GLTFLoader();l.setMeshoptDecoder(MeshoptDecoder);return l}
const open=async f=>loader().parseAsync(window.D5_GLB?.[f]?await bytes(window.D5_GLB[f]):await(await fetch('模型/'+f)).arrayBuffer(),'')
const $port=()=>document.getElementById('port')
const INK=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:T.NoBlending,uniforms:{C:{value:null},D:{value:null},R:{value:new T.Vector2()},k:{value:1},ring:{value:new T.Color()},nf:{value:new T.Vector2()},o:{value:new T.Vector2()},face:{value:new T.Vector3()},...Object.fromEntries(Object.keys(INKDEF).map(k=>['i_'+k,{value:0}]))},
vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D C,D;uniform vec2 R,nf,o;uniform float k,i_edge,i_ring,i_dots,i_pitch,i_flat,i_inner,i_grain;uniform vec3 ring,face;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float z(vec2 p){float d=texture2D(D,p).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
float L(vec2 p){vec4 c=texture2D(C,p);return pow(dot(c.rgb,vec3(.3,.59,.11)),.4545);}
void main(){vec2 P=u*R/k,px=k/R;vec4 c=texture2D(C,u);float w1=i_edge*(.85+.35*n(P*.035)),w2=w1+i_ring,a1=c.a,a2=c.a;
 for(int i=0;i<28;i++){float a=float(i)*.22440;vec2 d=vec2(cos(a),sin(a));a1=max(a1,texture2D(C,u+d*w1*px).a);a1=max(a1,texture2D(C,u+d*w1*.5*px).a);a2=max(a2,texture2D(C,u+d*w2*px).a);}
 vec3 col=pow(max(c.rgb,0.),vec3(.4545));float l=dot(col,vec3(.3,.59,.11));
 // 脸：阴影放轻，不打网点、不起颗粒，网点只留在衣料上
 vec2 fd=(P-face.xy)/vec2(face.z*.86,face.z);float F=face.z>0.?smoothstep(1.15,.85,length(fd)):0.;col=mix(col,col*pow(max(l,.02),-.22),F);l=dot(col,vec3(.3,.59,.11));
 float g=(1.-F)*i_grain*((n(P*.45)-.5)*.16+(n(P*vec2(.10,.7))-.5)*.10)*smoothstep(.22,.42,l);float q=l+g;
 float s=smoothstep(.0,.02,q-.20)*.30+smoothstep(.0,.03,q-.40)*.32+smoothstep(0.,.03,q-.66)*.38;vec3 hue=col/max(l,.02);vec3 flat_=hue*mix(l,mix(.05,.93,s),i_flat*(1.-.75*F));
 vec2 m=(P-o)*mat2(.7071,-.7071,.7071,.7071)/i_pitch,f=fract(m)-.5;float tone=smoothstep(.84,.42,l)*smoothstep(.20,.34,l);float dots=smoothstep(.07,-.07,length(f)-.34*sqrt(tone))*step(.01,tone);flat_*=1.-i_dots*dots*(1.-.92*F);
 float e=0.,ec=0.,z0=z(u),in_=1.;for(int i=0;i<8;i++){float a=float(i)*.7854;in_=min(in_,texture2D(C,u+vec2(cos(a),sin(a))*px*4.5).a);}for(int i=0;i<4;i++){float a=float(i)*.7854;vec2 d=vec2(cos(a),sin(a))*px*1.5;float za=z(u+d),zb=z(u-d);e=max(e,abs(za+zb-2.*z0));ec=max(ec,abs(L(u+d)-L(u-d)));}
 float line=max(smoothstep(.014,.030,e),smoothstep(.20,.34,ec)*.75)*i_inner*smoothstep(.2,.9,in_);flat_=mix(flat_,vec3(.035,.035,.05),line);
 vec3 K=vec3(.028,.035,.05);vec3 body=mix(K,flat_,smoothstep(.45,.95,c.a));float A=max(a1,a2*.95);vec3 O=mix(ring,body,smoothstep(.35,.65,a1));
 gl_FragColor=vec4(O*A,A);}`})
const QUAD=new T.Scene(),QC=new T.OrthographicCamera(-1,1,1,-1,0,1);{const q=new T.Mesh(new T.PlaneGeometry(2,2),INK);q.frustumCulled=false;QUAD.add(q)}
let RT;const HV=new T.Vector3()
async function boot(){
 const L=window.Look,arena=document.querySelector('#arena'),html=document.documentElement;if(!window.D5_HEROES)return
 const c=document.createElement('canvas');c.id='heroes';$port().after(c);window.Harbor?.front?.(c)
 let r;try{r=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true,powerPreference:'high-performance'})}catch{c.remove();html.classList.add('no3d');return}
 r.setClearColor(0,0);r.setScissorTest(true);r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
 const scene=[0,1].map(p=>{const s=new T.Scene(),k=new T.DirectionalLight(0xfff0dc,3);k.position.copy(KEY).multiplyScalar(4);k.position.y+=1;k.target.position.set(0,1,0);k.castShadow=true;k.shadow.mapSize.set(1024,1024);Object.assign(k.shadow.camera,{left:-1.3,right:1.3,top:1.4,bottom:-1.4,near:.5,far:8});k.shadow.normalBias=.02;k.shadow.bias=-.001
  const b=new T.DirectionalLight(RIM[p],3);b.position.set(p?2.4:-2.4,2.2,-2.6);s.add(k,k.target,b,new T.HemisphereLight(0xa9c4cc,0x3a2a22,1.1));return s})
 const cam=new T.PerspectiveCamera(20,1,.1,40),now=[null,null],who=[-1,-1],cache={},over=[null,null],wide=[0,0],far=[0,0];let tier=0,slow=0,last=performance.now(),W=0,H=0,n=0,still=0
 const size=()=>{const b=arena.getBoundingClientRect();W=b.width;H=b.height;r.setPixelRatio([min(devicePixelRatio,1.75),1,.66][tier]);r.setSize(W,H,false)}
 const put=(p,g,cfg)=>{if(now[p])scene[p].remove(now[p].root);const h=new Hero(g,cfg,p);now[p]=h;h.goal=L.pressure?.[p]??0;scene[p].add(h.root);still=0;html.classList.add('solid'+p);html.classList.remove('wait'+p);return h}
 const cast=p=>{const i=+(document.querySelector('#hero'+p)?.dataset.leader??-1),wild=document.querySelector('#hero'+p+' .face .portrait')?.dataset.face,id=+wild>2?-1:i;if(id===who[p]||over[p])return;who[p]=id;if(now[p]){scene[p].remove(now[p].root);now[p]=null}html.classList.remove('solid'+p);const cfg=window.D5_HEROES[id];html.classList.toggle('wait'+p,!!cfg);if(!cfg)return
  ;(cache[cfg.file]??=open(cfg.file)).then(g=>{if(who[p]===id&&!over[p])put(p,g,cfg)}).catch(e=>{if(who[p]===id)html.classList.remove('wait'+p);console.error('主将模型没有加载到：'+cfg.file,e)})}
 function frame(t){requestAnimationFrame(frame);const real=t-last;if(document.hidden||!document.body.hasAttribute('data-district')){last=t;return}
  if(n++%3===0){cast(0);cast(1);if(abs(arena.clientWidth-W)>1||abs(arena.clientHeight-H)>1){size();still=0}}
  if(calm.matches&&still>40)return;still++
  // 机器吃力就先降清晰度，再关阴影，不拖慢出牌
  if(real>34)slow++;else slow=max(0,slow-.5);if(slow>40&&tier<2){tier++;slow=0;size();if(tier===2){r.shadowMap.enabled=false;scene.forEach(s=>s.traverse(o=>{for(const m of [o.material].flat())if(m)m.needsUpdate=true}))}}
  FIRE.value=.55+.6*(window.Harbor?.fire??.5);last=t;const dt=min(real/1000,.05)*(L.rate??1);r.setScissor(0,0,W,H);r.setViewport(0,0,W,H);r.clear()
  const view=W/2,f=Math.tan(cam.fov*PI/360)*2
  for(const p of [0,1]){const h=now[p];if(!h)continue;h.update(calm.matches?0:dt);far[p]+=(wide[p]-far[p])*(1-Math.exp(-dt*9))
   // 大半身：头顶到大腿。领袖技时镜头拉远，露出全身。取景单位是 1080 高画面里的像素
   const k=far[p],C=h.cfg,[px,top0,cx]=h.frame(k,dt),top=top0+9*h.punch*sin(h.t*70),d=1080/(px*f),vx=p?W-view:0;h.root.rotation.y=h.yaw+(p?1:-1)*.30*sin(PI*min(1,k))*(wide[p]?1:0)
   cam.aspect=view/H;cam.position.set(0,1.25,d);cam.lookAt(0,1.25,0);cam.updateProjectionMatrix();const sx=2*(cx/960)-1,wy=1.86,y0=540-(wy-1.25)*px,m=cam.projectionMatrix.elements;m[8]-=p?-sx:sx;m[9]-=-(top-y0)/540;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   r.setViewport(vx,0,view,H);r.setScissor(vx,0,view,H);{const q=r.getPixelRatio(),w=Math.round(view*q),hh=Math.round(H*q);if(!RT||RT.width!==w||RT.height!==hh){RT?.dispose();RT=new T.WebGLRenderTarget(w,hh,{samples:4,type:T.HalfFloatType});RT.depthTexture=new T.DepthTexture(w,hh)}
     r.setRenderTarget(RT);r.clear();r.render(scene[p],cam);r.setRenderTarget(null);const U=INK.uniforms,inkw=.55+.45*Math.min(1,Math.max(0,1-h.wide)); // 领袖技拉远时墨线跟着变细
     U.C.value=RT.texture;for(const q in INKDEF)U['i_'+q].value=C[q]*(q==='edge'||q==='ring'?inkw:1);U.D.value=RT.depthTexture;U.R.value.set(w,hh);U.k.value=hh/1080;U.nf.value.set(cam.near,cam.far);U.ring.value.set(...(p?[1,.60,.27]:[.42,.91,.83]));U.o.value.set(cx,1080-top);const hb=h.bone.head;if(hb){const v=HV.setFromMatrixPosition(hb.matrixWorld),z=d/(d-v.z);U.face.value.set((p?960-cx:cx)+v.x*px*z,1080-top-(1.86-v.y-.09)*px*z,.135*px*z)}else U.face.value.z=0;r.render(QUAD,QC)}}
 }
 size();requestAnimationFrame(frame)
 window.Heroes={
  act(p,name,k=1){const h=now[p];if(!h||calm.matches)return 0;const d=h.play(name);if(name==='skill'&&h.act.skill)k=max(.7,min(2.4,h.hitAt/.66));h.now?.setEffectiveTimeScale(k);return d/k},
  press(p,v){if(now[p])now[p].goal=v},wide(p,on){wide[p]=on&&!calm.matches?1:0},
  look(p,x,y){if(now[p])now[p].aim=[x,y]},
  async tryOn(p,buf,cfg={}){const g=await loader().parseAsync(buf,'');over[p]={g,cfg};const h=put(p,g,{...cfg});return h.report},
  tune(p,cfg,key){if(now[p]&&key in INKDEF){now[p].cfg[key]=cfg[key];if(over[p])over[p].cfg={...over[p].cfg,[key]:cfg[key]};still=0;return now[p].report}if(!over[p])return;over[p].cfg={...over[p].cfg,...cfg};return put(p,over[p].g,over[p].cfg).report},
  restore(p){over[p]=null;who[p]=-2;cast(p)},
  get ready(){return now.every((h,p)=>h||!window.D5_HEROES[who[p]])},
  info:()=>now.map((h,p)=>h&&({who:who[p],clip:Object.keys(h.act).find(k=>h.act[k]===h.now)??'代码补动作',pressure:+h.pressure.toFixed(2),wide:+far[p].toFixed(2),tier,hitAt:h.hitAt,...h.report}))}
}
const go=()=>boot().catch(e=>console.error(e));document.readyState==='complete'?go():addEventListener('load',go)
