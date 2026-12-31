(function(root){
'use strict';
const R=root.ArcRules||require('./rules.js'), G=root.ArcGhost||require('./ghost.js'), T=root.ArcRig||require('./rig.js');
const routes=[
 [['风翼截击','XX40XX','抢一条线，火种点亮风翼，继续夺地。',0],['雷矛压阵','12XXXX','逼敌人来上路，用旌旗和雷矛扩大分差。',2]],
 [['三路合奏','XX43XX','先补齐上下路前槽，再用中路鸣铃给它们充能。',1],['镜阵爆发','XX35XX','保住中路魔晶，用棱镜放大每次连阵。',1]],
 [['月刃反攻','XX26XX','先削弱同路强敌，再从全场最强敌军吸取战力。',2],['霜城坚守','XX77XX','诱敌争中路，在魔晶上为霜城快速蓄力。',2]]
];
const places=['风门驿港','琥珀商道','赤焰斗场','星穹学宫','雾海船坞','黑羽要塞','白曜王庭'];
const events=[
 ['回收残骸','免费取得一件小型装备。'],
 ['押运契约','这一站拿不到金币，下一站抵达时收取 7 金。'],
 ['双人招募','本次可免费再换一张牌。'],
 ['巨械拍卖','花 3 金买下未拥有的大型装备。已有两件则获 4 金。'],
 ['停泊修理','恢复 1 点耐久。满耐久时改获 4 金。'],
 ['搜查武库','自选一件尚未拥有的装备。'],
 ['王庭密令','本次可免费再换一张牌，并获得 2 金。']
];
const paths4=[
 [['风翼截击','XX40XXXX','先用火种驱动风翼，开战后由中上路向外抢地。',0],['雷矛压阵','12XXXXXX','上路树旗，敌军压上时用雷矛反击。',2]],
 [['四路合奏','XX43XXXX','中上路落牌，鸣铃给相邻两路的前槽充能。',1],['镜阵爆发','XXXX35XX','从中下路积蓄共鸣，棱镜给整片连阵加分。',1]],
 [['月刃反攻','XXXX26XX','等对方铺开，用雷矛和月刃削去高分。',2],['霜城坚守','XX77XXXX','留一条路给霜城，待敌方压上时翻盘。',2]]
];
const lineup4=[
 ['12XXXXXX','XX401XXX','0142XXXX','1240XX9X','1240X39X','514023XX','51234088'],
 ['XX43XXXX','XX43X5XX','X143X5XX','X143X59X','8843X59X','8843059X','88430577'],
 ['XXXX26XX','XX77X2XX','XX7726XX','9X7726X1','X177269X','X1772695','88359126']
];
const bounties=[
 ['兵分三路','结算时己方至少三条路线领先。', (s,log,score)=>score.rows[0].filter((v,i)=>v>score.rows[1][i]).length>=3],
 ['连环点火','一手启动至少 2 件装置。',(_,log)=>log.some(x=>!x.p&&x.events.filter(e=>e.type==='fire').length>=2)],
 ['截断补给','在同一手夺走至少 2 格敌方空地。',(_,log)=>log.some(x=>!x.p&&x.seized>=2)],
 ['狭路相逢','结算时占住两座魔晶中的至少一座并赢下对应路线。',(s,_,score)=>[7,12].some((c,i)=>s.board[c]?.owner===0&&score.rows[0][i+1]>score.rows[1][i+1])],
 ['力挽狂澜','从总分落后至少 10 分追到领先。',(_,log)=>log.some((x,i)=>x.total[1]-x.total[0]>=10&&log.slice(i+1).some(z=>z.total[0]>z.total[1]))],
 ['同心协力','一次触发至少 5 张旧牌的共鸣。',(_,log)=>log.some(x=>!x.p&&x.links>=5)]
];
const poolOf=j=>j.four||j.cup?T.parts:T.parts.slice(0,9);

const members=r=>[...new Set([...r].filter(x=>x!=='X').map(Number))];
const range=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h;
function team(j){
 return G.encode({deck:j.deck,stance:j.stance,gear:[],roster:j.roster,rig:j.rig,stage:j.stage,seed:j.seed});
}
function launch(deck,route,seed,four=false,marketRun=false){
 if(marketRun&&!four)throw Error('市集只开放四路远征。');
 const [,rig,,stance]=(four?paths4:routes)[deck][route];
 return {long:true,...(four?{four}:{}),...(marketRun?{marketRun}:{}),deck,route,seed,rig,stance,roster:R.decks[deck].cards.slice(),owned:members(rig),gear:[],hp:4,gold:marketRun?5:3,stage:1,wins:0,history:[]};
}
function roll(j,n){
 j.rng=(Math.imul(1664525,j.rng)+1013904223)>>>0;
 return Math.floor((j.rng/4294967296)*n);
}
const pick=(j,x)=>x[roll(j,x.length)];
const opposition=[
 ['12XXXX','12XX0X','XX4012','064312','XX40XX','126077','014388'],
 ['XX43XX','XX35X4','X5431X','1X4388','2388XX','4123X5','154388'],
 ['XX26XX','77XX2X','XX7726','167724','XX260X','127743','437726']
];
function station(j){
 j.rng=(j.seed^Math.imul(j.stage,374761393))>>>0;
 j.foe=(j.deck+j.stage+Math.floor((j.stage-1)/3))%3;
 j.patrol=pick(j,[0,1,2].filter(x=>x!==j.foe));
 j.patrolSeed=roll(j,100000000);
 j.patrolRig=(j.four?paths4:routes)[j.patrol][roll(j,2)][1];
 const opponent=R.decks[j.foe].cards.slice();
 if(j.stage>=4)opponent[1]=[18,8,15][j.foe];
 if(j.stage>=6)opponent[2]=[13,19,14][j.foe];
 if(j.marketRun&&j.stage>=4){
  // The same run offers a different second hero on alternating gates.
  const guest=(j.foe+1+((j.seed+j.stage)%2))%3;
  opponent[3]=guest;
 }
 const rig=(j.four?lineup4:opposition)[j.foe][j.stage-1];
 j.npcCode=G.encode({deck:j.foe,gear:[],roster:opponent,rig,stage:j.stage,stance:j.foe,seed:roll(j,100000000)});
 j.trade=pick(j,[2,3,4]);
 j.prize=pick(j,poolOf(j).filter(a=>!j.owned.includes(a.id)&&a.size===(j.stage===4?2:1)).map(a=>a.id))??-1;
 if(j.four){
  j.contract=(j.seed+5*(j.stage-1)+j.deck)%bounties.length;
  if(j.contract===1&&j.owned.filter(i=>T.parts[i].size===1).length<2)j.contract=5;
 }
 j.drafts=j.marketRun?0:1;j.repaired=false;j.deposit=false;j.imported='';j.choices=[];j.stock=[];
 if(j.marketRun)(root.ArcMarket||require('./market.js')).open(j);
 return j;
}
function options(j,mode){
 const gear=mode==='gear';
 const pool=gear?poolOf(j).map(a=>a.id).filter(i=>!j.owned.includes(i)):R.cards.map(x=>x.id).filter(i=>i>=3&&!j.roster.includes(i));
 const result=[];
 const draw=target=>{
  if(!pool.length)return;
  const match=target.filter(i=>pool.includes(i));
  const id=pick(j,match.length?match:pool);pool.splice(pool.indexOf(id),1);result.push(id);
 };
 if(gear){
  const fav=[[0,1,4,2],[3,4,5,8],[2,6,7,1]][j.deck];
  draw(fav);draw([[7,2,6],[0,6,2],[5,4,8]][j.foe]);
 }else{
  const set=members(j.rig);
  draw(set.some(x=>[3,5,8].includes(x))?[8,10,13,14,15,17]:set.some(x=>[2,6,7].includes(x))?[5,18,19,20,21,22,23]:[3,4,6,7,11,21]);
  draw([[5,18,20,23],[17,19,20,22],[3,6,8,13]][j.foe]);
 }
 draw(pool);return result;
}
function acquire(j,id){
 if(!range(id,0,j.four||j.cup?9:8)||j.owned.includes(id))return false;
 j.owned.push(id);
 const free=(j.four?[2,3,4,5,0,1,6,7]:[2,3,0,1,4,5]).find(k=>j.rig[k]==='X'&&(T.parts[id].size===1||k%2===0&&j.rig[k+1]==='X'));
 if(free!==undefined)j.rig=T.put(j.rig,id,free,!!j.cup&&!j.four);
 return true;
}
function swap(j,id,out){
 if(!j.choices.includes(id)||!j.roster.includes(out)||out===j.deck||j.drafts<=0)return false;
 const next=j.roster.map(x=>x===out?id:x);if(!(j.four?R.four:R).validRoster(j.deck,next))return false;
 j.roster=next;j.drafts--;return true;
}
function record(j,info){
 if(j.history.length!==j.stage-1||j.hp<=0)return false;
 const [type,enemy,a,b]=info;
 if(a>b)j.wins++;
 if(a<b)j.hp--;
 j.history.push([type,enemy,a,b]);
 if(j.hp&&j.stage<7){
  j.stage++;j.gold+=2+(j.deposit?7:0);station(j);
 }
 return true;
}
// Checkpoints are only offered at station arrival, before any choices. No disk access.
function pack(j){
 const data=JSON.stringify([team(j),j.route,j.hp,j.gold,j.owned,j.history,...(j.marketRun?['market']:[])]);
 let n=0;for(const c of data)n=(n*31+c.charCodeAt(0))%65521;
 return (j.marketRun?'XV3-':j.four?'XV2-':'XV1-')+btoa(data)+'-'+n.toString(36);
}
function unpack(code){
 try{
  if(typeof code!=='string'||code.length>600||!/^XV[123]-[A-Za-z0-9+/]+=*-[a-z0-9]{1,4}$/.test(code))throw Error();
  const [raw,route,hp,gold,owned,history]=JSON.parse(atob(code.split('-')[1]));
  const t=G.decode(raw),marketRun=code.startsWith('XV3-'),four=marketRun||code.startsWith('XV2-');
  if(!marketRun&&raw.startsWith('AR4-'))throw Error();
  if((t.rig?.length===8)!==four)throw Error();
  if(!t.roster||t.gear.length||!range(route,0,1)||!range(hp,1,4)||!range(gold,0,250)||!range(t.seed,0,99999999)||
      !Array.isArray(history)||history.length!==t.stage-1||!history.every(z=>Array.isArray(z)&&z.length===4&&range(z[0],0,2)&&range(z[1],0,2)&&z.slice(2).every(n=>range(n,0,9999)))||
      !Array.isArray(owned)||new Set(owned).size!==owned.length||!owned.every(i=>range(i,0,four?9:8))||!members(t.rig).every(i=>owned.includes(i)))throw Error();
  const j={long:true,...(four?{four}:{}),...(marketRun?{marketRun}:{}),...t,route,hp,gold,owned,history,wins:history.filter(z=>z[2]>z[3]).length};
  if(pack(j)!==code)throw Error();
  return station(j);
 }catch{throw Error('无法读取进度。请粘贴完整的 XV1、XV2 或 XV3 续航码，保留大小写。')}
}
// Shared with the balance tests. Construct a fresh set so a lab cannot mutate a future voyage.
function plans(tuned=true){
const paths = [
  [0,0,'XX40XXXX','XX0543XX','77054388','34507788', [[5,14],[11,15],[12,20]]],
  [0,2,'12XXXXXX','12XX03X5','12880345','34120588', [[3,14],[11,15],[5,20]]],
  [1,1,'XX43XXXX','XX4305XX','88430577','34507788', [[11,8],[21,4],[12,6],[16,20],[13,7]]],
  [1,1,'XXXX35XX','XX0543XX','77884305','34507788', [[11,8],[21,4],[16,7],[13,20],[15,6]]],
  [2,2,'XXXX26XX','XX2645XX','77264588','64257788', [[3,8],[12,14],[19,17],[21,6],[23,7]]],
  [2,2,'XX77XXXX','XX7729X0','88297740','02947788', [[3,8],[11,14],[19,4],[21,17],[22,6]]]
];
// Freeze the original control. In the tuned experiment the second red route
// retains two piercers and only recruits twice. The same final devices are
// placed with the central spark and bell feeding a prism and an outer lance.
// Mature star routes use a territorial order to protect future links.
if (tuned) paths[1]=[0,2,'12XXXXXX','1243X5XX','12430588','34120588', [[5,14],[12,20]]];
return paths;
}
function trial(index,phase){
 const [deck,stance,opening,mid,full,,swaps]=plans()[index];
 const rig=[opening,mid,full][phase],roster=R.decks[deck].cards.slice();
 for(const [out,id] of swaps.slice(0,[0,2,swaps.length][phase]))roster[roster.indexOf(out)]=id;
 const cost=members(rig).reduce((n,i)=>n+T.parts[i].cost,0);
 return {deck,roster,rig,cost,stance:deck===1&&phase===2?0:stance};
}
const api=Object.freeze({plans,trial,paths4,poolOf,bounties,routes,places,events,members,launch,station,team,options,acquire,swap,record,pack,unpack});
root.ArcVoyage=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
