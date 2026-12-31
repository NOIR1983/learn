// 把 3D 主将接进战斗界面。对外只有 window.Heroes：act(哪边, 动作, 倍速) / ready
import {T,Hero,studio,load,renderer} from './主将.js'
const NAME=['剑姬','术师','白狮'],SIDE=[[0x2fc9b8,.62],[0xff6a3c,-.62]],calm=matchMedia('(prefers-reduced-motion: reduce)')
const bytes=async s=>new Response(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
async function boot(){
 const L=window.Look;if(!L?.on||!window.ARC_MODELS)return
 const c=document.createElement('canvas');c.id='heroes';document.querySelector('#arena').prepend(c)
 let r;try{r=renderer(c,{powerPreference:'high-performance'})}catch{c.remove();return}
 r.setClearColor(0,0);r.setScissorTest(true)
 const glb={},wait={},get=i=>wait[i]??=bytes(window.ARC_MODELS[NAME[i]]).then(load).then(g=>glb[i]=g)
 const scene=[0,1].map(p=>{const s=studio(r,p?0xffd9b0:0xffe2bd,SIDE[p][0]);const f=new T.Mesh(new T.CircleGeometry(1.5,40),new T.ShadowMaterial({opacity:.6}));f.rotation.x=-Math.PI/2;f.receiveShadow=true;s.add(f);return s}),cam=new T.PerspectiveCamera(24,1,.1,30)
 const now=[null,null],who=[-1,-1];let tier=0,slow=0,last=performance.now(),W=0,H=0,n=0,still=0
 const size=()=>{const b=document.querySelector('#arena').getBoundingClientRect(),d=[Math.min(devicePixelRatio,1.75),1,.6][tier];W=b.width;H=b.height;r.setPixelRatio(d);r.setSize(W,H,false)}
 const cast=p=>{const e=document.querySelector('#hero'+p+' .face .portrait');if(!e)return;const m=/\bart(\d+)\b/.exec(e.className),i=m?+m[1]:-1;if(i===who[p])return;who[p]=i
  if(now[p]){scene[p].remove(now[p].root);now[p]=null}document.documentElement.classList.toggle('solid'+p,false);if(i<0||i>2)return
  get(i).then(g=>{if(who[p]!==i)return;const h=new Hero(g,new T.Color(SIDE[p][0]).multiplyScalar(.2));h.root.rotation.y=SIDE[p][1];now[p]=h;scene[p].add(h.root);still=0;document.documentElement.classList.toggle('solid'+p,true)})}
 function frame(t){requestAnimationFrame(frame);const real=t-last;if(document.hidden||!document.body.hasAttribute('data-district')){last=t;return}
  if(n++%12===0){cast(0);cast(1);const b=document.querySelector('#arena');if(Math.abs(b.clientWidth-W)>1||Math.abs(b.clientHeight-H)>1){size();still=0}}
  if(calm.matches&&still>40)return;still++
  // 机器吃力就先降清晰度，再关阴影，不拖慢出牌
  if(real>34)slow++;else slow=Math.max(0,slow-.5);if(slow>40&&tier<2){tier++;slow=0;size();if(tier===2)r.shadowMap.enabled=false,scene.forEach(s=>s.traverse(o=>o.material&&(o.material.needsUpdate=true)))}
  last=t;const dt=Math.min(real/1000,.1)*(L.rate??1);r.setScissor(0,0,W,H);r.setViewport(0,0,W,H);r.clear()
  for(const p of [0,1]){const h=now[p];if(!h)continue;h.update(calm.matches?0:dt)
   // 每边占 36% 宽，人物站在外侧，动作往棋盘方向伸
   const w=W*.36,y=H*.24,hh=H*.76,x=p?W-w:0;r.setViewport(x,y,w,hh);r.setScissor(x,y,w,hh);cam.aspect=w/hh;const off=p?-.20:.20;cam.position.set(off,1.12,4.75);cam.lookAt(off,1.02,0);cam.updateProjectionMatrix();r.render(scene[p],cam)}
 }
 size();requestAnimationFrame(frame);[0,1,2].forEach(get)
 window.Heroes={act(p,name,k=1){const h=now[p];if(!h||calm.matches)return false;h.play(name);h.now.setEffectiveTimeScale(k);return true},get ready(){return now.every((h,p)=>h||who[p]>2)},info:()=>({who,tier,clip:now.map(h=>h?.now.getClip().name)})}
}
const go=()=>boot().catch(e=>console.error(e))
document.readyState==='complete'?go():addEventListener('load',go)
