// 只给三位样模用：五官是画在着色器里的，换正式模型后这个文件可以删。
import * as T from 'three'
// ---------- 三渲二 ----------
// 两段明暗、硬边高光、描线。脸不打复杂影子，眼睛眉毛嘴直接在着色器里画，拉近也不糊
const FACE={akaha:{eye:0xd8a022,brow:0x1c2238,lip:0xb8514a,male:0,slant:.20,h:1},hoshi:{eye:0x6f63d6,brow:0x9d92b8,lip:0x8a4a48,male:0,slant:.12,h:.92},shiro:{eye:0x3f8f6c,brow:0xcfcad0,lip:0x9a5a42,male:1,slant:.26,h:.80}}
export function toon(o,rim,who,light){
 const kind=o.material.name,F=FACE[who],U={key:{value:light.key},rimC:{value:rim},amb:{value:light.amb??1},lift:{value:light.lift??1},eyeC:{value:new T.Color(F?.eye??0)},browC:{value:new T.Color(F?.brow??0)},lipC:{value:new T.Color(F?.lip??0)},fp:{value:new T.Vector4(F?.male??0,F?.slant??0,F?.h??1,0)},blink:light.blink,frown:light.frown,time:{value:0},...light.env}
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
  float top=(mix(.0112,.0076,M)*(1.-.55*t*t)+t*fp.y*.012)*fp.z*(1.-blink*.93)*(1.-frown*.22),bot=-(mix(.0088,.0046,M)*(1.-.75*t*t)-t*fp.y*.010)*fp.z;float in_=smoothstep(-px,px,top-y)*smoothstep(-px,px,y-bot)*smoothstep(-px,px,hw-abs(d));
  vec3 e=mix(vec3(.86,.87,.92),vec3(.55,.55,.68),smoothstep(top-.0052,top-.0030,y));vec2 q=vec2(d+.0015,y-.0005)/vec2(mix(.0078,.0062,M),mix(.0108,.0078,M));float R=length(q);vec3 ir=eyeC*mix(1.25,.28,smoothstep(-.7,.75,q.y));ir=mix(ir,eyeC*.12,smoothstep(.78,.90,R));ir=mix(ir,vec3(.012),smoothstep(.44,.34,length(q*vec2(1.25,1.))));e=mix(e,ir,smoothstep(1.03,.95,R));
  e=mix(e,vec3(1.),smoothstep(1.1,.8,length((vec2(r.x-s*c.x+.0032,y-.0042))/vec2(.0024,.0029)))*step(blink,.4));e=mix(e,mix(eyeC,vec3(1.),.5),.7*smoothstep(1.1,.7,length((vec2(r.x-s*c.x-.0022,y+.0055))/vec2(.0020,.0016)))*step(blink,.4));base=mix(base,e,in_);
  float th=mix(.0021,.0018,M)*(1.1+1.0*clamp(t,0.,1.)),la=smoothstep(-px,px,th-abs(y-top-th*.6))*smoothstep(hw+.0045,hw+.0030,d)*smoothstep(-hw-.001,-hw+.0015,d);base=mix(base,vec3(.035,.022,.032),la);
  float lo=smoothstep(px,-px,abs(y-bot)-.0006)*smoothstep(-.1,.35,t)*step(t,1.02);base=mix(base,vec3(.12,.055,.055),lo*.85);float cr=smoothstep(px,-px,abs(y-top-.0062)-.0004)*step(abs(t-.05),.72);base=mix(base,base*.55,cr*.8);
  float by=mix(.0225,.0165,M)-frown*.0032+(fp.y+frown*.30)*(d+.010)*.62-10.*(d-.004)*(d-.004)*(1.-M*.4),bw=mix(.0014,.0031,M)*smoothstep(.0215,.004,abs(d-.0015)+max(d,0.)*.35);base=mix(base,browC,smoothstep(px,-px,abs(y-by)-bw)*step(abs(d-.0015),.0215));
  float my=r.y-mix(1.6290,1.6275,M),mx=r.x;float ml=smoothstep(px,-px,abs(my-.6*mx*mx*9.*(1.-2.*M)*.35)-.00055*(1.2-abs(mx)/.02))*step(abs(mx),mix(.0125,.0165,M));base=mix(base,vec3(.16,.045,.045),ml);base=mix(base,lipC,.45*(1.-M)*smoothstep(1.15,.8,length(vec2(mx/.0095,(my+.0028)/.0026))));base=mix(base,base*.62,smoothstep(1.1,.7,length(vec2(mx/.007,(my+.0088)/.0011))));
  base=mix(base,base*.58,smoothstep(1.1,.75,length(vec2((mx-.0012)/.0030,(r.y-1.6500)/.0013))));base=mix(base,base*vec3(1.,.72,.66),.42*(1.-M)*smoothstep(1.2,.2,length(vec2((ax-.045)/.016,(r.y-1.658)/.0065))));return base;}`
 const fs=`#include <common>
varying vec4 vC;varying vec3 vN,vP,vR,vH;uniform vec3 key,rimC,eyeC,browC,lipC;uniform float amb,blink,lift,frown;uniform float uFire,uIn,uFog,uHot;uniform vec3 uLamp,uCamp;uniform vec4 fp;${kind==='face'?face:''}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP),b=pow(vC.rgb,vec3(lift));if(!gl_FrontFacing)N=-N;float ao=vC.a;
 ${kind==='face'?'vec3 fn=normalize(vec3(vR.x,(vR.y-1.69)*.25,vR.z+.04));':''}
 float nl=dot(N,key);${kind==='glow'?'gl_FragColor=vec4(b*1.35,1.);':`
 float w=max(fwidth(nl)*.9,.012),lit=smoothstep(.06-w,.06+w,nl+(ao-1.)*${kind==='face'?'.25':'.62'});float deep=smoothstep(-.52-w,-.52+w,nl+(ao-1.)*.5);
 ${kind==='face'?'b=paint(b,vR);lit=max(lit,smoothstep(.015,.03,vR.z)*step(1.612,vR.y)*smoothstep(-.42,-.36,nl));':''}
 vec3 sh=${kind==='face'||kind==='skin'?'b*vec3(.74,.50,.50)':'b*vec3(.50,.45,.60)'};vec3 dk=sh*vec3(.66,.62,.76);vec3 c=mix(mix(dk,sh,deep),b,lit);
 ${kind==='hair'?'float h=dot(normalize(vH-N*dot(vH,N)),normalize(key+V));float band=dot(N,normalize(V+vH*.62));float z=sin(vR.x*260.)*.018+sin(vR.z*210.)*.018;c=mix(c,min(b*1.7+.035,vec3(1.)),lit*smoothstep(.950,.957,band+z)*step(1.62,vR.y));':''}
 ${kind==='metal'?'float m=dot(N,normalize(V+key));c=mix(b*.38,b*1.05,smoothstep(.25,.29,nl*.5+N.y*.35+.25));c=mix(c,min(b*1.7+.18,vec3(1.)),smoothstep(.90,.92,m));':''}
 ${kind==='eye'?'c=mix(c,vec3(1.),smoothstep(.93,.95,dot(N,normalize(V+key))));':''}
 float fr=1.-max(dot(N,V),0.);c+=rimC*step(.80,fr)*smoothstep(.05,.25,-dot(N,normalize(vec3(key.x,0.,key.z))))*(.35+.65*ao)*${kind==='cloth'?'.4':'1.'};vec3 WN=N;float WV=dot(N,V);c*=mix(vec3(.84,.74,.70),vec3(.90,1.0,1.04),WN.y*.5+.5);float wf=1.-max(WV,0.);c+=uLamp*uFire*smoothstep(.56,.60,wf)*smoothstep(.24,.32,dot(WN,normalize(vec3(uIn,.25,-.35))))*.6;c+=uCamp*step(.55,-WN.y)*(.15+.5*c)*.35;c=mix(c,vec3(.16,.25,.27),uFog);c+=uCamp*uHot*smoothstep(.5,.62,wf);gl_FragColor=vec4(c*amb,1.);`}
 #include <colorspace_fragment>
}`
 o.material=new T.ShaderMaterial({name:kind,uniforms:U,vertexShader:vs(0),fragmentShader:fs,side:T.DoubleSide});if(kind==='glow')return[]
 const l=new T.SkinnedMesh(o.geometry,new T.ShaderMaterial({name:'line',uniforms:U,vertexShader:vs(kind==='face'?'.00042':kind==='hair'?'.00062':'.00075'),fragmentShader:'varying vec4 vC;uniform float amb;void main(){gl_FragColor=vec4(vC.rgb*vC.rgb*.16*amb,1.);\n#include <colorspace_fragment>\n}',side:T.BackSide}));l.bind(o.skeleton,o.bindMatrix);l.frustumCulled=false;return[l]}
