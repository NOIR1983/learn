// 主将 3D：左右各一位，待机呼吸，出牌、斩击、受击、领袖技换动作。模型是 GLB，换文件即可换人。
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'
const B64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer
// 布纹、皮纹、拉丝都在着色器里算，不靠贴图
const NOISE=`
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`
const DETAIL={cloth:['n3(q*46.)*.5+n3(q*150.)*.22+n3(q*vec3(520.,520.,520.))*.12','.0015',.10],leather:['n3(q*90.)*.6+n3(q*260.)*.4','.0012',.20],metal:['n3(q*vec3(60.,420.,60.))*.35+n3(q*38.)*.5','.0011',.30],skin:['n3(q*420.)','.0001',.08],hair:['n3(q*vec3(210.,26.,210.))','.0012',.10],fur:['n3(q*vec3(260.,60.,260.))','.0009',.1]}
function dress(m,rim){
 const d=DETAIL[m.name],glow=m.name==='glow';if(m.name==='metal'){m.envMapIntensity=1.5}if(m.name==='hair'){m.roughness=.5}
 m.onBeforeCompile=s=>{s.uniforms.rimC={value:rim}
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;uniform vec3 rimC;'+NOISE)
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb*=.3;')
  if(d)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec3 q=vRest;float H=(${d[0]})*${d[1]};vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition);vec3 r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);vec3 g=sign(dt)*(dFdx(H)*r1+dFdy(H)*r2);normal=normalize(abs(dt)*normal+g*faceDirection*-1.);}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(n3(vRest*31.)-.5)*${(d[2]*2).toFixed(2)},.08,1.);`)
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`${glow?'outgoingLight=vColor.rgb*2.6;':`float fr=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.2);outgoingLight+=rimC*fr*smoothstep(-.35,.8,normal.y*.55+abs(normal.x)*.6)*(.25+diffuseColor.rgb*1.6)*(gl_FrontFacing?1.:.15);`}\n#include <opaque_fragment>`)}
 m.customProgramCacheKey=()=>m.name;return m}
// ---------- 三渲二 ----------
// 两段明暗、硬边高光、描线。脸不打复杂影子，眼睛眉毛嘴直接在着色器里画，拉近也不糊
const FACE={akaha:{eye:0xd8a022,brow:0x1c2238,lip:0xb8514a,male:0,slant:.20,h:1},hoshi:{eye:0x6f63d6,brow:0x9d92b8,lip:0x8a4a48,male:0,slant:.12,h:.92},shiro:{eye:0x3f8f6c,brow:0xcfcad0,lip:0x9a5a42,male:1,slant:.26,h:.80}}
export function toon(o,rim,who,light){
 const kind=o.material.name,F=FACE[who],U={key:{value:light.key},rimC:{value:rim},amb:{value:light.amb??1},lift:{value:light.lift??1},eyeC:{value:new T.Color(F?.eye??0)},browC:{value:new T.Color(F?.brow??0)},lipC:{value:new T.Color(F?.lip??0)},fp:{value:new T.Vector4(F?.male??0,F?.slant??0,F?.h??1,0)},blink:light.blink,time:{value:0}}
 const vs=w=>`#include <common>
#include <skinning_pars_vertex>
attribute vec4 color;varying vec4 vC;varying vec3 vN,vP,vR,vH;
void main(){vC=color;vR=position;
#include <skinbase_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
mat4 hb=boneMatX;vec3 up=normalize((bindMatrixInverse*hb*(bindMatrix*vec4(0.,1.,0.,0.))).xyz);vH=normalize(mat3(modelMatrix)*up);
vN=normalize(mat3(modelMatrix)*objectNormal);vec4 W=modelMatrix*vec4(transformed,1.);${w?`float dz=length(cameraPosition-W.xyz);W.xyz+=vN*${w}*dz;`:''}vP=W.xyz;gl_Position=projectionMatrix*viewMatrix*W;${w?'gl_Position.z+=.0006*gl_Position.w;':''}}`
 const face=`
 vec3 paint(vec3 base,vec3 r){float ax=abs(r.x),s=sign(r.x),px=fwidth(r.y)*.8+1e-6;if(r.z<.03)return base;float M=fp.x;vec2 c=vec2(mix(.0335,.0325,M),mix(1.6790,1.6815,M));float d=ax-c.x,y=r.y-c.y,hw=mix(.0180,.0160,M),t=d/hw;
  float top=(mix(.0112,.0076,M)*(1.-.55*t*t)+t*fp.y*.012)*fp.z*(1.-blink*.93),bot=-(mix(.0088,.0046,M)*(1.-.75*t*t)-t*fp.y*.010)*fp.z;float in_=smoothstep(-px,px,top-y)*smoothstep(-px,px,y-bot)*smoothstep(-px,px,hw-abs(d));
  vec3 e=mix(vec3(.86,.87,.92),vec3(.55,.55,.68),smoothstep(top-.0052,top-.0030,y));vec2 q=vec2(d+.0015,y-.0005)/vec2(mix(.0078,.0062,M),mix(.0108,.0078,M));float R=length(q);vec3 ir=eyeC*mix(1.25,.28,smoothstep(-.7,.75,q.y));ir=mix(ir,eyeC*.12,smoothstep(.78,.90,R));ir=mix(ir,vec3(.012),smoothstep(.44,.34,length(q*vec2(1.25,1.))));e=mix(e,ir,smoothstep(1.03,.95,R));
  e=mix(e,vec3(1.),smoothstep(1.1,.8,length((vec2(r.x-s*c.x+.0032,y-.0042))/vec2(.0024,.0029)))*step(blink,.4));e=mix(e,mix(eyeC,vec3(1.),.5),.7*smoothstep(1.1,.7,length((vec2(r.x-s*c.x-.0022,y+.0055))/vec2(.0020,.0016)))*step(blink,.4));base=mix(base,e,in_);
  float th=mix(.0021,.0018,M)*(1.1+1.0*clamp(t,0.,1.)),la=smoothstep(-px,px,th-abs(y-top-th*.6))*smoothstep(hw+.0045,hw+.0030,d)*smoothstep(-hw-.001,-hw+.0015,d);base=mix(base,vec3(.035,.022,.032),la);
  float lo=smoothstep(px,-px,abs(y-bot)-.0006)*smoothstep(-.1,.35,t)*step(t,1.02);base=mix(base,vec3(.12,.055,.055),lo*.85);float cr=smoothstep(px,-px,abs(y-top-.0062)-.0004)*step(abs(t-.05),.72);base=mix(base,base*.55,cr*.8);
  float by=mix(.0225,.0165,M)+fp.y*(d+.010)*.62-10.*(d-.004)*(d-.004)*(1.-M*.4),bw=mix(.0014,.0031,M)*smoothstep(.0215,.004,abs(d-.0015)+max(d,0.)*.35);base=mix(base,browC,smoothstep(px,-px,abs(y-by)-bw)*step(abs(d-.0015),.0215));
  float my=r.y-mix(1.6290,1.6275,M),mx=r.x;float ml=smoothstep(px,-px,abs(my-.6*mx*mx*9.*(1.-2.*M)*.35)-.00055*(1.2-abs(mx)/.02))*step(abs(mx),mix(.0125,.0165,M));base=mix(base,vec3(.16,.045,.045),ml);base=mix(base,lipC,.45*(1.-M)*smoothstep(1.15,.8,length(vec2(mx/.0095,(my+.0028)/.0026))));base=mix(base,base*.62,smoothstep(1.1,.7,length(vec2(mx/.007,(my+.0088)/.0011))));
  base=mix(base,base*.58,smoothstep(1.1,.75,length(vec2((mx-.0012)/.0030,(r.y-1.6500)/.0013))));base=mix(base,base*vec3(1.,.72,.66),.42*(1.-M)*smoothstep(1.2,.2,length(vec2((ax-.045)/.016,(r.y-1.658)/.0065))));return base;}`
 const fs=`#include <common>
varying vec4 vC;varying vec3 vN,vP,vR,vH;uniform vec3 key,rimC,eyeC,browC,lipC;uniform float amb,blink,lift;uniform vec4 fp;${kind==='face'?face:''}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP),b=pow(vC.rgb,vec3(lift));if(!gl_FrontFacing)N=-N;float ao=vC.a;
 ${kind==='face'?'vec3 fn=normalize(vec3(vR.x,(vR.y-1.69)*.25,vR.z+.04));':''}
 float nl=dot(N,key);${kind==='glow'?'gl_FragColor=vec4(b*1.35,1.);':`
 float w=max(fwidth(nl)*.9,.012),lit=smoothstep(.06-w,.06+w,nl+(ao-1.)*${kind==='face'?'.25':'.62'});float deep=smoothstep(-.52-w,-.52+w,nl+(ao-1.)*.5);
 ${kind==='face'?'b=paint(b,vR);lit=max(lit,smoothstep(.015,.03,vR.z)*step(1.612,vR.y)*smoothstep(-.42,-.36,nl));':''}
 vec3 sh=${kind==='face'||kind==='skin'?'b*vec3(.74,.50,.50)':'b*vec3(.50,.45,.60)'};vec3 dk=sh*vec3(.66,.62,.76);vec3 c=mix(mix(dk,sh,deep),b,lit);
 ${kind==='hair'?'float h=dot(normalize(vH-N*dot(vH,N)),normalize(key+V));float band=dot(N,normalize(V+vH*.62));float z=sin(vR.x*260.)*.018+sin(vR.z*210.)*.018;c=mix(c,min(b*1.7+.035,vec3(1.)),lit*smoothstep(.950,.957,band+z)*step(1.62,vR.y));':''}
 ${kind==='metal'?'float m=dot(N,normalize(V+key));c=mix(b*.38,b*1.05,smoothstep(.25,.29,nl*.5+N.y*.35+.25));c=mix(c,min(b*1.7+.18,vec3(1.)),smoothstep(.90,.92,m));':''}
 ${kind==='eye'?'c=mix(c,vec3(1.),smoothstep(.93,.95,dot(N,normalize(V+key))));':''}
 float fr=1.-max(dot(N,V),0.);c+=rimC*step(.80,fr)*smoothstep(.05,.25,-dot(N,normalize(vec3(key.x,0.,key.z))))*(.35+.65*ao)*${kind==='cloth'?'.4':'1.'};gl_FragColor=vec4(c*amb,1.);`}
 #include <colorspace_fragment>
}`
 o.material=new T.ShaderMaterial({name:kind,uniforms:U,vertexShader:vs(0),fragmentShader:fs,side:T.DoubleSide});if(kind==='glow')return[]
 const l=new T.SkinnedMesh(o.geometry,new T.ShaderMaterial({name:'line',uniforms:U,vertexShader:vs(kind==='face'?'.00042':kind==='hair'?'.00062':'.00075'),fragmentShader:'varying vec4 vC;uniform float amb;void main(){gl_FragColor=vec4(vC.rgb*vC.rgb*.16*amb,1.);\n#include <colorspace_fragment>\n}',side:T.BackSide}));l.bind(o.skeleton,o.bindMatrix);l.frustumCulled=false;return[l]}
export class Hero{
 constructor(gltf,rim,ink){this.root=clone(gltf.scene);this.rim=new T.Color(rim);this.ink=ink;this.blink={value:0};this.seed=.6+Math.random()*2.6;if(ink)ink.blink=this.blink;const ms=[],add=[]
  this.root.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=o.receiveShadow=true;ink?ms.push(o):o.material=dress(o.material.clone(),this.rim)}});for(const o of ms)for(const l of toon(o,this.rim,ink.who,ink))add.push([o.parent,l]);add.forEach(([p,l])=>p.add(l))
  this.mix=new T.AnimationMixer(this.root);this.act={};for(const c of gltf.animations)this.act[c.name]=this.mix.clipAction(c)
  this.now=this.act.idle;this.now.play();this.now.time=Math.random()*2
  this.springs=[];this.root.traverse(o=>{if(o.name.startsWith('spring_')){const kid=o.children.find(c=>c.name.startsWith('spring_'));const tip=kid?kid.position.clone():(o.parent.name.startsWith('spring_')?o.position.clone():new T.Vector3(0,-.1,0));this.springs.push({o,tip,rest:tip.clone().normalize(),len:tip.length(),p:null,v:new T.Vector3(),hair:/_(h|s)/.test(o.name),skirt:/_(coat|lin|gown|tab|cape\d|tun|tail|sash)/.test(o.name)})}});this.t=0;this.wind=1;const g=n=>this.root.getObjectByName(n);this.legs=['L','R'].flatMap(q=>[[g('leg'+q),g('shin'+q),.135],[g('shin'+q),g('foot'+q),.105]]);this.orbit=[0,1,2].map(i=>g('orbit_'+i)).filter(Boolean);if(ink&&this.orbit[2]){this.halo=this.orbit.pop()}}
 play(n){const a=this.act[n];if(!a)return;if(a===this.now&&n==='idle')return;a.reset();a.setLoop(T.LoopOnce);a.clampWhenFinished=true;a.setEffectiveWeight(1);a.play();a.crossFadeFrom(this.now,this.now===a?0:.09,false);this.now=a}
 update(dt){this.t+=dt;const bt=(this.t+this.seed)%4.3;this.blink.value=bt<.16?Math.sin(bt/.16*Math.PI):0;const a=this.now;if(a!==this.act.idle&&a.time>a.getClip().duration-.22){const i=this.act.idle;i.reset();i.time=0;i.setEffectiveWeight(1);i.play();i.crossFadeFrom(a,.22,false);this.now=i}
  this.mix.update(dt);if(this.halo)this.halo.rotation.z+=dt*.16;this.orbit.forEach((o,i)=>{o.rotation.y+=dt*(.5+.35*i)*(i%2?-1:1);o.rotation.x+=dt*.22*(i+1)});this.root.updateMatrixWorld(true);this.sway(Math.min(dt,.05))}
 sway(dt){const w=new T.Vector3(),e=new T.Vector3(),q=new T.Quaternion(),pq=new T.Quaternion(),d=new T.Vector3(),r=new T.Vector3(),n=Math.max(1,Math.ceil(dt/.012)),h=dt/n
  const L=this.legs.map(([a,b,R])=>({a:new T.Vector3().setFromMatrixPosition(a.matrixWorld),b:new T.Vector3().setFromMatrixPosition(b.matrixWorld),R})),ab=new T.Vector3(),ap=new T.Vector3()
  for(const s of this.springs){s.o.quaternion.identity();s.o.updateMatrix();s.o.matrixWorld.multiplyMatrices(s.o.parent.matrixWorld,s.o.matrix);w.setFromMatrixPosition(s.o.matrixWorld);s.o.parent.getWorldQuaternion(pq);r.copy(s.rest).applyQuaternion(pq);e.copy(r).multiplyScalar(s.len).add(w)
   if(!s.p)s.p=e.clone()
   const k=s.hair?95:70,c=s.hair?7.5:8.5,g=s.hair?.35:1.2,ph=w.x*5+w.y*3
   const wx=this.wind*(.55*Math.sin(this.t*1.15+ph)+.35*Math.sin(this.t*2.7+ph*1.7)),wz=this.wind*(.4*Math.sin(this.t*.9+ph*1.3)-.25)
   for(let i=0;i<n;i++){s.v.x+=(k*(e.x-s.p.x)-c*s.v.x+wx)*h;s.v.y+=(k*(e.y-s.p.y)-c*s.v.y-g)*h;s.v.z+=(k*(e.z-s.p.z)-c*s.v.z+wz)*h;s.p.addScaledVector(s.v,h)}
   if(s.skirt)for(const l of L){ab.copy(l.b).sub(l.a);ap.copy(s.p).sub(l.a);const u=Math.max(0,Math.min(1,ap.dot(ab)/ab.lengthSq()));ap.addScaledVector(ab,-u);const D=ap.length();if(D<l.R){s.p.addScaledVector(ap,(l.R-D)/Math.max(D,1e-4));s.v.multiplyScalar(.8)}}
   d.copy(s.p).sub(w).normalize();const an=r.angleTo(d);if(an>.95){d.lerpVectors(r,d,.95/an).normalize()}s.p.copy(w).addScaledVector(d,s.len)
   q.setFromUnitVectors(r,d);s.o.quaternion.copy(pq).invert().multiply(q).multiply(pq);s.o.updateMatrix();s.o.matrixWorld.multiplyMatrices(s.o.parent.matrixWorld,s.o.matrix)}
  }
}
export function studio(r,key,rim,o={}){const s=new T.Scene();const pm=new T.PMREMGenerator(r),e=new T.Scene();e.background=new T.Color(0x05070a);const box=(c,i,p,z)=>{const m=new T.Mesh(new T.PlaneGeometry(...z),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:2}));m.position.set(...p);m.lookAt(0,1,0);e.add(m)}
 box(key,7,[-4,5,4],[2.5,4]);box(rim,4,[5,3,-3],[1.2,6]);box(rim,2,[-5,2,-4],[1,5]);box(0x8a93a5,.5,[0,-3,2],[8,8]);s.environment=pm.fromScene(e,.03).texture;s.environmentIntensity=.55
 const k=new T.DirectionalLight(key,o.key??3.1);k.position.set(-1.9,3.3,2.5);k.target.position.set(0,1.1,0);k.castShadow=true;k.shadow.mapSize.set(1024,1024);Object.assign(k.shadow.camera,{left:-1.3,right:1.3,top:1.4,bottom:-1.4,near:.5,far:8});k.shadow.bias=-.0012;k.shadow.normalBias=.012;k.shadow.radius=4;s.add(k,k.target)
 const a=new T.DirectionalLight(rim,o.rim??3.4);a.position.set(2.6,2.4,-2.6);s.add(a);const b=new T.DirectionalLight(rim,(o.rim??3.4)*.5);b.position.set(-2.8,1.6,-2.2);s.add(b);return s}
export const load=b=>new GLTFLoader().parseAsync(typeof b==='string'?B64(b):b,'')
export function renderer(c,o={}){const r=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true,...o});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;return r}
export {T}
