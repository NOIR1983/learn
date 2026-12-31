// Three stops, each resolved as a series. Only arrival checkpoints cross a page reload.
(function(root){
'use strict';
const R=root.ArcRules||require('./rules.js'),G=root.ArcGhost||require('./ghost.js');
const S=root.ArcSeries||require('./series.js'),M=root.ArcMarket||require('./market.js'),V=root.ArcVoyage||require('./voyage.js');
const rules=j=>j.four?R.four:R.series;
const ok=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const ensure=x=>{if(!x)throw Error('试炼数据不完整，请检查赛程和牌组。')};
const stops=['风门预选','星桥交锋','王庭决战'];
const jobs=[
 ['逐风狮鹫',7,'一手夺走至少 2 格敌方空地。',(_,log)=>log.some(e=>!e.p&&e.seized>=2)],
 ['镜湖灵狐',14,'一手触发至少 5 张旧牌的共鸣。',(_,log)=>log.some(e=>!e.p&&e.links>=5)],
 ['噬月狼群',22,'一手让敌方至少两张实牌掉战力。',(_,log)=>log.some(e=>!e.p&&new Set(e.events.filter(x=>x.owner===1&&x.delta<0).map(x=>x.cell)).size>=2)],
 ['冻土巨像',18,'一盘结束时领先至少两路。',(result)=>result.rows[0].filter((v,i)=>v>result.rows[1][i]).length>=2]
];
function arrival(j){
 const {stage,seed,deck}=j;
 j.foe=(deck+stage)%3;
 j.rng=(seed^Math.imul(stage,374761393))>>>0;
 j.patrolSeed=j.rng%100000000;
 j.trade=3;
 j.stock=[];j.repaired=false;j.deposit=false;
 j.enemy=S.opponent(j.foe,stage,j.four);
 j.jobDone=false;j.match=null;j.plan=null;
 const m=M.open(j);
 j.job=jobs.findIndex(x=>x[1]===m.monster.face);
 if(m.trader===2)m.deal='签下悬赏后买精良牌，返 2 金。';
 return j;
}
function begin({deck=0,foe=1,route=0,four=false,campaign=false,seed=1}={}){
 ensure(ok(deck,0,2)&&ok(foe,0,2)&&ok(route,0,1)&&ok(seed,0,99999999)&&typeof four==='boolean'&&typeof campaign==='boolean');
 const a=campaign?V.launch(deck,route,seed,four):S.preset(deck,four);
 const j={cup:true,campaign,four,marketRun:campaign,long:true,seed,stage:1,hp:3,gold:10,deck,route,
   roster:a.roster.slice(),rig:a.rig,owned:V.members(a.rig),stance:a.stance,legacy:-1,foe,wins:0,history:[],over:false};
 if(campaign)return arrival(j);
 j.enemy=S.preset(foe,four);
 return j;
}
function signJob(j){
 if(!j.campaign||j.over||!j.market||j.market.route||j.match)return false;
 j.market.route='job';
 j.market.prey=true;
 j.gold++;
 j.market.message='接取'+jobs[j.job][0]+'悬赏，预付 1 金。任一盘完成，免除本场败北的耐久损失。';
 return true;
}
function seriesSeed(j){return j.seed+(j.stage-1)*100003}
function start(j,{core,sub,burn=false}={}){
 ensure(!j.over&&!j.match&&(!j.campaign||j.market?.route));
 const {deck,stance,rig,roster,legacy}=j;
 ensure(V.members(rig).every(x=>j.owned.includes(x)));
 const me={deck,stance,rig,roster:roster.slice(),legacy,burn};
 if(core!==undefined)me.core=core;
 if(sub!==undefined)me.sub=sub;
 const seed=seriesSeed(j);
 j.match=S.create({four:j.four,teams:[me,{...j.enemy}],seed,first:(Math.imul(seed,2654435761)>>>31)});
 return j.match;
}
function round(j,keep=-1){
 const m=j.match;ensure(m&&!m.over&&V.members(j.rig).every(x=>j.owned.includes(x)));
 return S.config(m,[keep,m.history.length?S.autoKeep(m,1):-1],[j.rig,m.teams[1].rig]);
}
function simulate(j,cfg){
 const f=rules(j),moves=[];
 let s=f.create(cfg);
 while(!s.over){
  const a=G.act(s,j.match.teams[s.turn].stance,1);
  moves.push(a);s=f.play(s,a).state;
 }
 return moves;
}
function complete(j,state,log){
 const m=j.match;
 if(!m||m.over||state?.rigs?.[0]!==j.rig||state.rigs[1]!==m.teams[1].rig||!Array.isArray(log))return false;
 if(log.some(e=>!e||!Array.isArray(e.events)||e.events.some(x=>!x||typeof x!=='object')))return false;
 if(!S.record(m,state))return false;
 if(j.campaign&&j.market.route==='job'&&!j.jobDone)
   j.jobDone=jobs[j.job][3](rules(j).score(state),log);
 return true;
}
function settle(j){
 const m=j.match;ensure(m?.over&&!j.over&&j.history.length===j.stage-1);
 const [a,b]=m.wins;
 if(m.winner===0)j.wins++;
 if(j.campaign&&m.winner===1&&!j.jobDone)j.hp--;
 j.history.push([j.foe,a,b,m.history.length,Number(!!j.jobDone)]);
 j.over=!j.campaign||j.stage===3||!j.hp;
 if(j.over){j.champion=j.campaign&&j.stage===3&&m.winner===0;return j}
 j.gold+=10+(j.deposit?7:0)+(j.jobDone?3:0);
 j.stage++;
 return arrival(j);
}
function mark(j,id){
 if(!j.campaign||j.over||j.stage<=1||j.match||j.market.route||!j.roster.includes(id)||R.four.tier(id)!==0)return false;
 j.legacy=id;
 return true;
}
// Only numbers and the validated equipment string are serialized. The shop is rebuilt from the seed.
function pack(j){
 ensure(j.campaign&&!j.over&&!j.market.route&&!j.match);
 const data=JSON.stringify([j.seed,j.deck,j.four?1:0,j.route,j.hp,j.gold,j.stance,j.roster,j.rig,j.owned,j.legacy,j.history]);
 let check=0;for(const c of data)check=(check*31+c.charCodeAt(0))%65521;
 return 'BT1-'+btoa(data)+'-'+check.toString(36);
}
function unpack(code){
 try{
  ensure(typeof code==='string'&&code.length<560&&/^BT1-[A-Za-z0-9+/]+=*-[a-z0-9]{1,4}$/.test(code));
  const [seed,deck,board,route,hp,gold,stance,roster,rig,owned,legacy,history]=JSON.parse(atob(code.split('-')[1]));
  ensure(ok(board,0,1)&&ok(hp,1,3)&&ok(gold,0,150)&&ok(stance,0,2));
  const four=!!board,f=four?R.four:R.series;
  ensure(f.validRoster(deck,roster)&&f.validRig(rig)&&Array.isArray(owned)&&owned.every(i=>ok(i,0,9))&&new Set(owned).size===owned.length&&V.members(rig).every(i=>owned.includes(i)));
  ensure(Array.isArray(history)&&history.length<=2&&history.every((x,k)=>Array.isArray(x)&&x.length===5&&x[0]===(deck+k+1)%3&&ok(x[1],0,2)&&ok(x[2],0,2)&&ok(x[3],2,3)&&x[1]+x[2]<=x[3]&&(x[3]===3||Math.max(x[1],x[2])===2)&&ok(x[4],0,1)));
  ensure(legacy===-1||(history.length&&R.four.tier(legacy)===0&&roster.includes(legacy)));
  const j=begin({deck,route,seed,campaign:true,four});
  if(history.length){
   Object.assign(j,{roster,rig,owned,legacy,history,hp,gold,stance,stage:history.length+1,wins:history.filter(x=>x[1]>x[2]).length});
   arrival(j);
  }
  else j.rig=rig;
  ensure(pack(j)===code);
  return j;
 }catch{throw Error('无法读取。请粘贴完整的 BT1 试炼到站码，保留大小写。')}
}
const api=Object.freeze({begin,signJob,stops,jobs,start,round,simulate,complete,settle,mark,pack,unpack});
root.ArcCup=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
