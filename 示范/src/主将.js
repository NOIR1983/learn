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
export class Hero{
 constructor(gltf,rim){this.root=clone(gltf.scene);this.rim=new T.Color(rim)
  this.root.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=o.receiveShadow=true;o.material=dress(o.material.clone(),this.rim)}})
  this.mix=new T.AnimationMixer(this.root);this.act={};for(const c of gltf.animations)this.act[c.name]=this.mix.clipAction(c)
  this.now=this.act.idle;this.now.play();this.now.time=Math.random()*2
  this.springs=[];this.root.traverse(o=>{if(o.name.startsWith('spring_')){const kid=o.children.find(c=>c.name.startsWith('spring_'));const tip=kid?kid.position.clone():(o.parent.name.startsWith('spring_')?o.position.clone():new T.Vector3(0,-.1,0));this.springs.push({o,tip,rest:tip.clone().normalize(),len:tip.length(),p:null,v:new T.Vector3(),hair:/_(h|s)/.test(o.name),skirt:/_(coat|lin|gown|tab|cape\d)/.test(o.name)})}});this.t=0;this.wind=1;const g=n=>this.root.getObjectByName(n);this.legs=['L','R'].flatMap(q=>[[g('leg'+q),g('shin'+q),.135],[g('shin'+q),g('foot'+q),.105]]);this.orbit=[0,1,2].map(i=>g('orbit_'+i)).filter(Boolean)}
 play(n){const a=this.act[n];if(!a)return;if(a===this.now&&n==='idle')return;a.reset();a.setLoop(T.LoopOnce);a.clampWhenFinished=true;a.setEffectiveWeight(1);a.play();a.crossFadeFrom(this.now,this.now===a?0:.09,false);this.now=a}
 update(dt){this.t+=dt;const a=this.now;if(a!==this.act.idle&&a.time>a.getClip().duration-.22){const i=this.act.idle;i.reset();i.time=0;i.setEffectiveWeight(1);i.play();i.crossFadeFrom(a,.22,false);this.now=i}
  this.mix.update(dt);this.orbit.forEach((o,i)=>{o.rotation.y+=dt*(.5+.35*i)*(i%2?-1:1);o.rotation.x+=dt*.22*(i+1)});this.root.updateMatrixWorld(true);this.sway(Math.min(dt,.05))}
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
