// Alternate expedition format. The original cups, saved codes and rule sets stay separate.
(function(root){
'use strict';
const Base=root.ArcRules||require('./rules.js'),G=root.ArcGhost||require('./ghost.js');
const D=root.ArcRoad||require('./road.js'), F=root.ArcForge||require('./forge.js');
if(!root.ArcTrailSeries)require('./series.js');
const S=root.ArcTrailSeries, A=root.ArcAI;
const rules=j=>j.four?Base.trail4:Base.trail3;
const requireOk=x=>{if(!x)throw Error('行程状态不符，请检查出战阵容。')};
const series=j=>j.phase==='boss'&&j.longBoss;
const route=j=>j.phase==='hunt'||j.phase==='boss';
function start(opts){
 const {deck=0,route=0,seed=12,four=false,longBoss=true}=opts;
 requireOk(typeof longBoss==='boolean');
 const j=D.create({deck,route,seed,four});
 return Object.assign(j,{trail:true,longBoss,match:null,plan:null,cargo:[],stocked:-1,supply:-1});
}
// Statistically equal openings on the two boards. Differences in positions can still
// change which cards are spent, the winner and the following game's initiative.
function deal(j){
 return ((j.seed>>>0)+Math.imul(j.chapter,73009)+(j.phase==='hunt'?9917+137*j.step:0))%100000000;
}
function candidates(j){
 const cores=S.cores(j.deck,j.roster),pool=S.subs(j.roster);
 const start=(deal(j)*13)%pool.length;
 return {cores,subs:Array.from({length:Math.min(4,pool.length)},(_,i)=>pool[(start+i)%pool.length])};
}
function plan(j){
 requireOk(route(j));
 if(!j.plan){
  const {cores,subs}=candidates(j);
  const opts=A.rotation(j.deck,j.stance,j.roster,cores,subs);
  j.plan={...opts,burn:false};
 }
 return j.plan;
}
function slots(rig){
 const out=[];
 for(let k=0;k<rig.length;k++){
  const part=F.parts[F.id(rig[k])];
  if(part&&part.need>=2&&F.slot(rig,k)===k)out.push(k);
 }
 return out;
}
function canPledge(j,card){
 return card>=0&&j.match?.choices[0].includes(card)&&rules(j).tier(card)===0;
}
function enlist(j){
 requireOk(route(j)&&!j.match);
 const {core,sub,burn}=plan(j),enemy=j.enemy;
 const {deck,stance,rig,roster}=j;
 const seed=deal(j),first=Math.imul(seed,2654435761)>>>31;
 const me={core,sub,burn:series(j)&&burn,deck,stance,rig,roster};
 const m=S.create({four:j.four,teams:[me,enemy],seed,first});
 j.hold=-1;j.bind=-1;j.match=m;
 return m;
}
function pledge(j,p){
 const m=j.match;
 const card=p?S.autoKeep(m,1):j.hold;
 if(!p)return {card,vow:j.bind===-1?null:{card,slot:j.bind}};
 const valid=slots(m.teams[1].rig);
 // Only declare a public wager if the recommended opening card qualifies.
 const vow=card>=0&&!rules(j).tier(card)&&valid.length?{card,slot:valid[(m.seed+m.history.length)%valid.length]}:null;
 return {card,vow};
}
// Rival routes are public before commitment. Wildlife keeps its encounter rules.
function guardStyle(j){return j.four?[1,0,0][j.boss.deck]:-1}
function setup(j){
 const m=j.match||enlist(j);
 requireOk(route(j)&&!m.over&&F.members(j.rig).every(id=>j.owned.includes(id)));
 requireOk(j.bind===-1||(canPledge(j,j.hold)&&slots(j.rig).includes(j.bind)));
 const my=pledge(j,0),foe=pledge(j,1);
 const cfg=S.config(m,[my.card,foe.card],[j.rig,j.enemy.rig]);
 m.teams[0].stance=j.stance;
 requireOk(j.supply===-1||j.cargo.includes(j.supply));
 const extra=j.four&&!j.pair?{styles:[j.route,j.phase==='boss'?guardStyle(j):-1]}:{};
 return {...cfg,...extra,trail:true,supplies:[j.supply,-1],talents:[j.talents.slice(),j.enemy.talents.slice()],vows:[my.vow,foe.vow]};
}
function simulate(j,cfg){
 const f=rules(j),moves=[];
 let s=f.create(cfg);
 while(!s.over){
  const a=G.act(s,j.match.teams[s.turn].stance,1);
  moves.push(a);s=f.play(s,a).state;
  requireOk(moves.length<=50);
 }
 return moves;
}
function finish(j,state){
 const m=j.match;
 if(!m||m.over||!state?.trail||!state.over)return false;
 const cfg=setup(j);
 if(cfg.styles&&state.reply!==true)return false;
 for(const k of ['rigs','talents','vows','kept','styles'])if(JSON.stringify(cfg[k])!==JSON.stringify(state[k]))return false;
 if(state.supplies[1]!==-1||state.supplies[0]!==-1&&j.supply!==state.supplies[0]||!S.record(m,state))return false;
 if(j.supply!==-1){j.cargo.splice(j.cargo.indexOf(j.supply),1);j.supply=-1}
 if(!series(j)){m.over=true;m.winner=state.winner}
 if(!m.over){j.hold=S.autoKeep(m,0);j.bind=-1}
 return true;
}
function proceed(j){
 const m=j.match;
 requireOk(route(j)&&m?.over);
 const record={chapter:j.chapter,phase:j.phase,foe:j.enemy.name,wins:m.wins.slice(),games:m.history.length};
 requireOk(D.result(j,m.winner===-1?null:m.winner===0));
 j.match=null;j.plan=null;j.bind=-1;j.hold=-1;
 return record;
}
function signature(raw){
 let x=0;for(let i=0;i<raw.length;i++)x=(Math.imul(x,31)+raw.charCodeAt(i))>>>0;
 return x.toString(36);
}
function pack(j){
 requireOk(j.phase==='path'&&!j.match);
 const raw=JSON.stringify([j.longBoss,D.snapshot(j),j.cargo,j.stocked]);
 const bytes=new TextEncoder().encode(raw);
 requireOk(bytes.length<12000);
 return 'TR1-'+btoa(String.fromCharCode(...bytes))+'-'+signature(raw);
}
function unpack(text){
 try{
  requireOk(typeof text==='string'&&text.length<=16100&&/^TR1-[A-Za-z0-9+/]+=*-[a-z0-9]+$/.test(text));
  const raw=new TextDecoder().decode(Uint8Array.from(atob(text.split('-')[1]),c=>c.charCodeAt(0)));
  requireOk(signature(raw)===text.split('-')[2]);
  const [longBoss,data,cargo,stocked]=JSON.parse(raw);requireOk(typeof longBoss==='boolean');
  const j=D.restore(data);requireOk(j?.phase==='path');
  requireOk(Array.isArray(cargo)&&cargo.length<=3&&new Set(cargo).size===cargo.length&&cargo.every(id=>Number.isInteger(id)&&id>=0&&id<64));
  requireOk(Number.isInteger(stocked)&&[-1,10,11,20,21,30,31].includes(stocked)&&stocked<=j.chapter*10+Math.floor(j.step/2));
  const x=Object.assign(j,{trail:true,longBoss,match:null,plan:null,cargo,stocked,supply:-1});
  requireOk(pack(x)===text);
  return x;
 }catch{throw Error('无法读取。请粘贴完整的 TR1 行程码。')}
}
const api=Object.freeze({start,rules,series,route,deal,candidates,plan,slots,canPledge,enlist,pledge,setup,simulate,finish,proceed,pack,unpack,guardStyle});
root.ArcTrail=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
