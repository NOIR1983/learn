// ArcRoad owns only the expedition. Combat and shuffling have separate state.
(function(root) {
'use strict';
const Base = root.ArcRules || require('./rules.js');
const F = root.ArcForge || require('./forge.js');
const rule = j => j.four ? Base.trail4 : Base.trail3;
const int = (x,a,b) => Number.isInteger(x) && x >= a && x <= b;
const ids = n => Array.from({length:n},(_,i)=>i);
const expand = (rig,four) => four ? rig + 'XX' : rig;
const team = (deck,extra) => [...new Set([deck,...extra,...Base.trail3.decks[deck].cards])].slice(0,12);
// The first hunt plays the real second encounter first. At the returned fork
// the progress counter stays at one, but content uses the original first stop.
const stop=j=>j.firstHunt==='return'&&j.step===1?0:j.step;
// Each channel depends on location only. Refreshing stock cannot reroll an encounter.
function random(j,channel) {
  let x = (j.seed + Math.imul(65537,j.chapter*8+stop(j)) + Math.imul(0x9e3779b9,channel)) >>> 0;
  return n => {
    x = (x + 0x6D2B79F5) >>> 0;
    let v = Math.imul(x ^ x>>>15, x|1);
    v ^= v + Math.imul(v ^ v>>>7, v|61);
    return Math.floor(((v ^ v>>>14)>>>0) * n / 4294967296);
  };
}
function draw(j,channel,count,index) {
  const roll=random({seed:j.seed,chapter:0,step:0},channel+Math.floor(index/count)),pool=ids(count);
  for(let i=0;i<index%count;i++) pool.splice(roll(pool.length),1);
  return pool[roll(pool.length)];
}
const routes = [
  [
    ['破阵骑','以火种催动风翼，截断中轴。','XX40XX',0,24,26,39],
    ['猎旗队','从边路夺地，以追猎弩累积战力。','A1XXXX',0,25,28,42],
    ['巡晶使','直取魔晶，逐次增强前线。','XXLLXX',2,27,24,31],
    ['浮桥营','让多路友军同列推进。','XXBDXX',1,28,25,34]
  ],[
    ['铃谷乐师','连续点火，给相邻路线蓄能。','XX43XX',1,29,30,39],
    ['镜中月','用已养成的队友抬高新牌。','XXC5XX',1,31,32,40],
    ['银枝旅团','让弱小友军也能借跨路连阵成长。','XXKKXX',1,33,29,32],
    ['星港佣兵','留出空槽，伺机从侧翼突破。','GIXXXX',0,41,31,25]
  ],[
    ['白塔雷卫','在同路交锋，用雷矛与月刃压制对手。','XX26XX',2,36,34,38],
    ['霜门巡夜','用棘盾与落后增益守住薄弱路线。','XX9HXX',2,35,37,42],
    ['日蚀猎手','压低敌军，留意敌方英雄入场。','XXMMXX',2,37,38,34],
    ['雪岭工团','借邻路充能制造连续点火。','XXEFXX',0,35,39,43]
  ]
].map((rows,deck)=>rows.map(([name,desc,rig,stance,...extra])=>({name,desc,rig,stance,roster:team(deck,extra)})));
const shops = [
  ['风行驿','夺地与越境',[3,4,6,24,26,28,8,44,45,46],[0,1,10,21]],
  ['弦月剧院','多路连阵',[9,10,29,30,31,33,14,48,49,51],[3,12,16,20]],
  ['铁雪军库','削弱与追击',[18,21,34,36,38,19,22,52,54],[2,6,15,22]],
  ['鸣炉工坊','点火与充能',[11,39,40,42,43,56,57,58,59],[4,9,14,19]],
  ['云海港','魔晶与侧翼',[5,7,12,25,27,41,16,17,47,53],[5,8,13,23]],
  ['雇佣公会','普通牌与反制',[15,23,32,35,37,13,20,50,55],[7,11,17,18]]
];
const wild = [
  ['风崖狼群',0,'XX0XXX',0,24,26,44],['霞尾隼',0,'A1XXXX',0,25,28,45],
  ['晶角兽',0,'XXLLXX',2,27,31,47],['裂岸蜥',0,'XXNNXX',0,24,42,46],
  ['铃谷蜂后',1,'XX3IXX',1,29,30,48],['枝冠鹿',1,'XXKKXX',1,32,33,49],
  ['镜鳞蛇',1,'XXCXXX',1,31,40,51],['炉心傀儡',1,'XX4EXX',0,39,43,56],
  ['白霜猿',2,'XXFHXX',2,35,38,52],['沉雷鳐',2,'XX2DXX',2,34,36,53],
  ['雾港亡魂',2,'XXMMXX',2,37,41,55],['断钟卫士',2,'XX9JXX',0,40,42,59]
];
const leaders = [
  ['鎏金先锋','争先越境，以夺地增幅。',['XXA1XX','A140XX','A140LL'],[24,27,28,44,45,46],[0,2,3],0],
  ['长夜乐团','让旧牌反复共鸣，跨路增长。',['XX3IXX','GI43XX','GI43KK'],[29,30,31,48,49,50],[4,5,6],1],
  ['寒潮守军','追击薄弱线，压低全场战力。',['XX2FXX','9F26XX','9F26MM'],[34,35,37,52,54,55],[8,9,10],2]
];
const bossDeck = (seed,chapter) => (seed+chapter-1)%3;
function chief(j) {
  const n=j.chapter,deck=bossDeck(j.seed,n);
  const [name,desc,rigs,extra,skills,stance]=leaders[deck];
  const cards=extra.slice(0,n+3);
  if(n>1) cards.unshift((deck+n-1)%3);
  return {deck,name,desc,stance,rig:expand(rigs[n-1],j.four),roster:team(deck,cards),talents:skills.slice(0,n),seed:random({...j,step:4},7)(2147483646)+1};
}
function monster(j) {
  const id=draw(j,60,monsters.length,2*(j.chapter-1)+(j.step===3?1:0));
  const t=monsters[id];
  return {...t,rig:expand(t.rig,j.four),roster:t.roster.slice(),talents:t.talents.slice(0,j.chapter-1),seed:random(j,8)(2147483646)+1};
}
// Signed prices and repair amounts take effect before travel pay. Gifts have no resale value.
const stories = [
  ['断桥',['渡船',-1,1],['搬运石料',3,-1]],
  ['沉船',['打捞弩机',0,-1,10],['出售海图',1,0]],
  ['荒原驿站',['雇用护卫',-3,2],['夜行送信',2,0]],
  ['古塔残镜',['修复双生镜',-3,0,12],['出售镜片',2,0]],
  ['风暴前夜',['冒险护船',5,-2],['入港休整',0,1]],
  ['山谷钟声',['拆下电桅',-2,0,19],['攀塔取钟',4,-1]],
  ['失落星港',['搬走星核',-3,-1,8],['接受救济',1,1]],
  ['雾中哨兵',['换取棘盾',-2,0,17],['探明近路',3,0]],
  ['铁匠遗愿',['继承火种',-1,-1,4],['修补甲胄',-2,2]],
  ['银枝祭典',['购入谐振桥',-5,0,20],['借宿林间',0,2]],
  ['冰河矿井',['取出霜印',-1,-1,15],['深入采矿',6,-2]],
  ['雷雨关口',['重装雷轨',-3,0,13],['护送医师',2,1]]
];
const atlas=(root.ArcIslands||require('./islands.js')).build({shops,wild,stories,team});
const {events,monsters,merchants,trainers,allCards,allParts,allSkills}=atlas;
const story = j => {
  const scene=events[draw(j,40,events.length,(j.chapter-1)*4+stop(j))];
  return j.four&&scene.four||scene;
};
const teacher = j => trainers[draw(j,70,trainers.length,(j.chapter-1)*2+(stop(j)===2?1:0))];
function options(j) {
  const scene=story(j);
  let choices;
  if(scene.id>=stories.length) {
    choices=scene.options.map((o,i)=>atlas.resolve(j,o,random(j,80+i)));
  } else {
    choices=stories[scene.id].slice(1).map(([name,gold,hp,part],i)=>{
      const detail = [gold && (gold>0?'+':'')+gold+' 金',hp && '耐久 '+(hp>0?'+':'')+hp,part!==undefined && F.parts[part].name+'（不可回收）'].filter(Boolean);
      const ok = j.gold+gold>=0 && j.hp+hp>0 && !j.owned.includes(part) && (gold>0 || part!==undefined || j.hp<4);
      if(!ok) {
        const why=j.gold+gold<0?'金币不足':j.hp+hp<=0?'耐久不足':j.owned.includes(part)?'已有此装置':'耐久已满';
        return {name:i?'看护船只':'码头帮工',desc:why+'，改做帮工得 1 金。',ok:true,enabled:true,gold:1,hp:0};
      }
      return {name,desc:detail.join(' · '),ok,enabled:ok,gold,hp,part};
    });
  }
  // With no merchant left, a cash-only contract also supplies a recruit. If two
  // conditions resolve to the same payoff, the relief team offers a lesson instead.
  const offered=new Set();
  const key=o=>JSON.stringify([o.gold,Math.min(4-j.hp,o.hp),o.part,(o.loot||[]).slice().sort(),(o.skills||[]).slice().sort()]);
  for(const [i,o] of choices.entries()){
    if(j.chapter===3&&j.step===3&&o.part===undefined&&!o.loot?.length&&!o.skills?.length){
      const group=scene.options[i].group??(i?j.boss.deck:j.deck);
      const pool=merchants[group].cards.filter(id=>!j.roster.includes(id)&&!offered.has(id));
      if(!pool.length)pool.push(...allCards.filter(id=>!j.roster.includes(id)&&!offered.has(id)));
      const recruit=pool[random(j,84+i)(pool.length)];
      offered.add(recruit);o.loot=[recruit];o.desc+=' · 决赛可招'+rule(j).cards[recruit].name;
    }
  }
  if(key(choices[0])===key(choices[1])){
    if(choices[1].loot?.length) {
      const other=allCards.filter(id=>!j.roster.includes(id)&&!choices[0].loot.includes(id));
      const extra=other[random(j,83)(other.length)];
      choices[1].loot.push(extra);choices[1].desc+=' / '+rule(j).cards[extra].name;
    } else {
      const skills=allSkills.filter(id=>!j.talents.includes(id)&&!choices[0].skills?.includes(id));
      const extra=skills[random(j,82)(skills.length)];
      choices[1].skills=[...(choices[1].skills||[]),extra];choices[1].desc+=' · 另可学'+F.talents[extra].name;
    }
  }
  return choices;
}

// Four-lane expeditions can exchange their original kit once at a chapter-two
// crossroads. The current roster and paid inventory survive except as listed below.
const trainingCards=[[39,25,27,28],[39,32,33,41],[36,35,37,43]];
const canPivot=j=>j.four===true&&j.chapter===2&&j.phase==='path'&&int(j.step,0,3)&&
  j.history.length===1&&j.pivotFrom===undefined&&!j.match&&!j.enemy;
// The quote and checkout share one cap. Locking a paid device into the new
// starter kit always removes its entire resale right, even when a voucher pays.
function pivotPrice(j,route,useCoupon) {
  const add=F.members(routes[j.deck][route].rig);
  const bind=add.filter(id=>j.owned.includes(id)&&j.paid[id]>0);
  const value=bind.reduce((n,id)=>n+refund(j,id),0);
  const discount=useCoupon?2:0;
  const credit=Math.min(2-discount,value);
  return {add,bind,value,credit,discount,cost:3-discount-credit,lost:value-credit};
}
function huntQuotes(j) {
  if(!j.four||j.chapter!==2||j.pivotFrom!==undefined)return [];
  const before=j.phase==='path'&&j.step===1&&!j.hunted;
  const resolving=['hunt','loot'].includes(j.phase)&&j.step===1&&j.hunted&&j.enemy;
  const held=j.phase==='path'&&j.discount===2&&j.hunted&&int(j.step,2,3);
  if(!before&&!resolving&&!held)return [];
  return routes[j.deck].flatMap(({name},route)=>{
    if(route===j.route)return [];
    const plain=pivotPrice(j,route,false),coupon=pivotPrice(j,route,true);
    return [{route,name,normal:plain.cost,discounted:coupon.cost,saving:plain.cost-coupon.cost,
      bind:plain.bind,value:plain.value,credit:plain.credit,lost:plain.lost,lostWithCoupon:coupon.lost}];
  });
}
function pivots(j) {
  if(!canPivot(j))return [];
  const from=F.members(routes[j.deck][j.route].rig),active=F.members(j.rig);
  if(!from.every(id=>j.owned.includes(id)&&j.paid[id]===0))return [];
  return routes[j.deck].flatMap((to,route)=>{
    if(route===j.route)return [];
    const {add,bind,value,credit,discount,cost,lost}=pivotPrice(j,route,j.discount===2);
    const remove=from.filter(id=>!add.includes(id));
    const keep=j.owned.filter(id=>!remove.includes(id));
    let rig=j.rig;
    for(const id of remove.concat(add))rig=F.remove(rig,id);
    for(const id of add)rig=F.put(rig,id,to.rig.indexOf(F.code(id)));
    const after=F.members(rig),stow=active.filter(id=>keep.includes(id)&&!after.includes(id));
    const primary=trainingCards[j.deck][route];
    const cards=[...new Set([primary,...to.roster.slice(1,4)])].filter(id=>!j.roster.includes(id));
    const outs=j.roster.filter(id=>id>=3);
    const unlock=j.locked?.type==='part'&&add.includes(j.locked.id);
    return [{route,name:to.name,desc:to.desc,stance:to.stance,cost,ok:j.gold>=cost,remaining:j.gold-cost,
      credit,discount,value,lost,remove,keep,add,bind,stow,cards,outs,rig,unlock}];
  });
}
function pivot(j,route,id=-1,out=-1) {
  const p=pivots(j).find(x=>x.route===route);
  if(!p?.ok)return false;
  const roster=j.roster.slice();
  if(id!==-1||out!==-1){
    if(!p.cards.includes(id)||!p.outs.includes(out))return false;
    roster[roster.indexOf(out)]=id;
    if(!rule(j).validRoster(j.deck,roster))return false;
  }
  const owned=[...new Set([...p.keep,...p.add])],paid=j.paid.slice();
  for(const n of p.remove.concat(p.add))paid[n]=0;
  if(!F.validRig(p.rig,true)||F.members(p.rig).some(n=>!owned.includes(n)))return false;
  const origin=j.route;
  Object.assign(j,{roster,owned,paid,rig:p.rig,pivotFrom:origin,route,stance:p.stance,gold:j.gold-p.cost});
  delete j.discount;
  if(p.unlock)j.locked=null;
  if(id!==-1)release(j,'card',id);
  j.message='转入'+p.name+'，花费 '+p.cost+' 金。'+(p.stow.length?'冲突的装备已放回库存。':'');
  path(j);
  return true;
}

// The second premium slot, not the merchant's specialty slot, answers the visible
// chapter boss. The card still has to be bought and replace an existing recruit.
const counters=[
  [45,111,112,113,114,116,128],
  [17,19,20,55,127,129,132],
  [48,49,50,118,119,122,125]
];
const counterTips={
  45:'多路拓地，补强被突袭的薄弱线。',111:'夺回前线空地，打击紧邻的突进队员。',112:'夺尽本路空地后巩固战线。',
  113:'抢回本路，借后排力量迎击。',114:'趁对手铺开两翼，夺地压低三路。',116:'从邻路打击深入空线的对手。',
  128:'趁敌军突前落单，在合阵前削弱。',
  17:'早入阵，反复压低敌方最强者。',19:'留待星潮结束，削去敌方最高战力的一半。',
  20:'等对方铺场后再全场削弱。',55:'瞄准高战力扎堆的路线。',127:'专攻对方最大的连阵。',
  129:'压制本路王牌，争取再削另一线。',132:'切进敌方连阵，在接敌处反击。',
  48:'铺开三路，反复扶起被削弱的队员。',49:'让跨路连阵一起补回损失。',50:'保留普通牌，成阵后一起回补。',
  118:'被压成两段时，用一手接回连阵。',119:'保留三张普通牌，持续扶起弱员。',
  122:'两名队员之间留一格，补回战力差。',125:'分摊高战力，减少被单点压制的损失。'
};
function counterAt(j,refreshes) {
  if(!j.four||j.chapter!==2||!j.boss)return {id:-1,tip:''};
  const stock=counters[j.boss.deck];
  const pool=stock.filter(id=>!j.roster.includes(id)&&!same(j.locked,{type:'card',id}));
  const fresh=pool.filter(id=>!j.shop?.offers.some(o=>same(o,{type:'card',id})));
  const available=fresh.length?fresh:pool;
  if(!available.length)return {id:-1,tip:''};
  const id=available[random(j,310+refreshes)(available.length)];
  return {id,tip:counterTips[id]};
}
function counter(j) {
  if(j.phase==='shop'){
    const o=j.shop.offers.find(o=>o.counter);
    return o?{id:o.id,tip:o.tip}:{id:-1,tip:''};
  }
  return j.phase==='path'&&j.choices.some(c=>c.type==='shop')?counterAt(j,0):{id:-1,tip:''};
}
function drops(j,enemy=j.enemy) {
  if(!enemy)return [];
  const cards=enemy.roster.filter(id=>id>=3&&!j.roster.includes(id))
    .sort((a,b)=>rule(j).tier(b)-rule(j).tier(a));
  // Deferred opening saves replay the exact original hire. Preserve every
  // old offer and surface one common only when the top three hid them all.
  const picks=cards.slice(0,3);
  if(j.four&&!j.pair&&picks.length===3&&picks.every(id=>rule(j).tier(id)>0)){
    const reserve=cards.slice(3).find(id=>rule(j).tier(id)===0);
    if(reserve!==undefined)picks.push(reserve);
  }
  return picks;
}
const discountWindow=j=>j.four&&j.chapter===2&&j.step===1&&j.pivotFrom===undefined;
const huntCredit=j=>discountWindow(j)&&j.phase==='loot'&&j.enemy&&j.hunted?2:0;
// Inventory only. The fee pays for dismantling rather than ownership at retail;
// the recovered item receives no sale value or paid-kit credit in later shops.
function salvageOptions(j,enemy=j.enemy) {
  if(!j.four||!['path','hunt','loot'].includes(j.phase)||![1,3].includes(j.step)||j.owned.length>=64)return [];
  if(j.phase==='path'){
    if(j.hunted)return [];
    enemy??=j.choices?.find(c=>c.type==='hunt')?.enemy;
  }else if(!j.hunted||!j.enemy||j.enemy.id!==enemy?.id||j.enemy.rig!==enemy?.rig)return [];
  const source=monster(j);
  if(!enemy||enemy.id!==source.id||enemy.rig!==source.rig)return [];
  const budget=j.gold+(j.phase==='loot'?0:3);
  return F.members(source.rig).filter(id=>!j.owned.includes(id)).map(id=>{
    const part=F.parts[id],cost=part.size===2?3:2;
    return {id,name:part.name,slot:source.rig.indexOf(F.code(id)),cost,ok:budget>=cost,remaining:budget-cost,
      unlock:!!same(j.locked,{type:'part',id})};
  });
}
function salvage(j,id) {
  if(j.phase!=='loot'||!int(id,0,F.parts.length-1)||Object.is(id,-0))return false;
  const o=salvageOptions(j).find(x=>x.id===id);
  if(!o?.ok)return false;
  grant(j,id,0,true);
  j.gold-=o.cost;
  j.message='已花 '+o.cost+' 金拆取'+o.name+'，仅入库，不可出售。'+(o.unlock?'重复锁货已解除。':'');
  return advance(j,false);
}
function huntTip(j,enemy=j.enemy) {
  const loot=drops(j,enemy).map(id=>rule(j).cards[id].name).join('、');
  const choices=[];
  if(loot)choices.push('招募 '+loot);
  const gear=salvageOptions(j,enemy);
  if(gear.length)choices.push('拆取一件入库（'+gear.map(o=>o.name+' '+o.cost+' 金').join('、')+'，不可售）');
  if(huntQuotes(j).length)choices.push('转型券（本章转型价 1 金）');
  return '胜得 3 金，败损 1 耐久。'+(choices.length>1?'另选一项 · ':'')+choices.join(' / ');
}
function takeCredit(j) {
  if(!huntCredit(j))return;
  j.discount=2;
  j.message='已领取转型券。本章转型价 1 金。';
}

function path(j) {
  j.phase='path';
  j.boss=chief(j);
  const m=merchants[merchant(j)],t=teacher(j),scene=story(j);
  const shop={type:'shop',id:m.id,name:m.name,desc:m.desc+(j.chapter>1?' · 增售精良':'')};
  const reply=counterAt(j,0);
  if(reply.id>=0)shop.desc+=' · '+rule(j).cards[reply.id].name+' 4 金';
  const mentor={type:'mentor',id:t.id,name:t.name,desc:t.desc+' 免费学一门。'};
  const event={type:'event',id:scene.id,name:scene.name,desc:scene.desc};
  const enemy=monster(j), hunt={type:'hunt',id:enemy.id,name:enemy.name,desc:j.four?huntTip(j,enemy):'胜得 3 金和阵中牌，败损 1 耐久。'+enemy.desc,enemy};
  j.choices=[[shop,mentor,event],[hunt,event,shop],[mentor,event],j.hunted?[shop,event]:[shop,hunt,event]][stop(j)];
  return j;
}
function create({deck=0,route=0,seed=1,four=false}={}) {
  if(!int(deck,0,2)||!int(route,0,3)||!int(seed,0,4294967295)||typeof four!=='boolean') throw Error('行程设置无效');
  const t=routes[deck][route], rig=expand(t.rig,four);
  return path({deck,route,seed,four,rig,roster:t.roster.slice(),owned:F.members(rig),talents:[],stance:t.stance,
    chapter:1,step:0,hp:4,gold:5,history:[],wins:0,champion:false,hunted:false,locked:null,paid:Array(F.parts.length).fill(0),
    enemy:null,shop:null,skills:[],options:[],loot:[],message:''});
}

// Only an untouched opening may switch order. Reuse the enemy selection,
// draw seed, first player and battle rewards of the regular step-one hunt.
function firstHunt(j) {
  if(j?.four!==true||j.phase!=='path'||j.chapter!==1||j.step!==0||j.hunted!==false||
     j.firstHunt||j.match||j.pair||j.locked||j.hp!==4||j.gold!==5||j.history?.length||
     j.talents?.length||j.cargo?.length||(j.stocked!==undefined&&j.stocked!==-1))return false;
  const kit=routes[j.deck]?.[j.route];
  if(!kit||!int(j.seed,0,4294967295)||j.rig!==expand(kit.rig,true)||
     !j.roster||j.roster.length!==12||!kit.roster.every((id,i)=>j.roster[i]===id))return false;
  const owned=F.members(j.rig);
  if(j.owned?.length!==owned.length||!owned.every((id,i)=>j.owned[i]===id&&j.paid?.[id]===0))return false;
  j.firstHunt='battle';
  j.step=1;
  path(j);
  return pick(j,j.choices.findIndex(o=>o.type==='hunt'));
}
function advance(j,pay=true) {
  if(pay) {j.gold+=2;j.message='已领取路费 2 金。';}
  if(j.firstHunt==='battle')j.firstHunt='return';
  else {
    if(j.firstHunt==='return'){delete j.firstHunt;delete j.firstResult;}
    j.step++;
  }
  delete j.lessonHints;
  Object.assign(j,{enemy:null,loot:[],skills:[],options:[],shop:null});
  if(!j.hp) j.phase='end';
  else if(j.step===4) {delete j.discount;j.phase='boss'; j.enemy=j.boss;}
  else path(j);
  return true;
}
const merchant = j => draw(j,50,merchants.length,(j.chapter-1)*3+[0,1,1,2][stop(j)]);
const price = (j,type,id) => type==='card'?[2,4,6][rule(j).tier(id)]:F.parts[id].cost;
const same = (a,b) => a && b && a.type===b.type && a.id===b.id;

// Original equipment and talents have no generated condition ID. Pair each with a
// complementary situation, without changing the effect or trigger used in battle.
const pairPart=[14,9,10,3,9,2,21,10,23,22,15,29,11,27,3,28,3,20,7,29,3,16,28,15];
const pairTalent=[15,14,17,15,0,2,3,13,1,10,22,20,9,23,18,12,4,5,5,4,12,13,8,18];
const orderGroups=[];
for(const p of F.parts) if(Number.isInteger(p.condition)) (orderGroups[p.condition]??=[]).push(p);
const conditionOf=(item,type)=>item.condition??(type==='part'?pairPart:pairTalent)[item.id];
const triggerOf=(item,type)=>{
  const condition=conditionOf(item,type);
  return item.trigger??F.labels?.conditions?.[condition]??orderGroups[condition][0].desc.split('，')[0];
};
const anchorIds=j=>F.members(j.rig).filter(id=>j.owned.includes(id));
function sources(j) {
  if(j.phase!=='shop'||j.shop.ordered) return [];
  const entries=[];
  for(const type of ['part','talent']){
    for(const id of type==='part'?anchorIds(j):j.talents){
      const item=(type==='part'?F.parts:F.talents)[id],condition=conditionOf(item,type);
      const trigger=triggerOf(item,type);
      entries.push({type,id,name:item.name,desc:item.desc,condition,trigger});
    }
  }
  return entries;
}
// Prices and candidates come from the existing equipment catalogue. A quote is
// fixed by location and condition, not by the sacrificed shelf slot or rerolls.
function orderContext(j,offers) {
  const members=j.owned.map(id=>F.parts[id]).concat(j.talents.map(id=>F.talents[id]));
  return {
    blocked:j.owned.concat(offers.filter(o=>o.type==='part').map(o=>o.id)),
    effects:members.filter(x=>Number.isInteger(x.effect)).map(x=>x.effect)
  };
}
function quote(j,source) {
  const {blocked,effects}=j.shop.orderContext;
  const pool=orderGroups[source.condition].filter(p=>triggerOf(p,'part')===source.trigger&&!blocked.includes(p.id)&&!effects.includes(p.effect));
  if(!pool.length)return -1;
  const p=pool[random(j,200+source.condition)(pool.length)];
  // A regular refresh can independently deliver the named item. It cannot be
  // duplicated via a second slot or exchanged for another quote.
  if(j.owned.includes(p.id)||j.shop.offers.some(o=>o.type==='part'&&o.id===p.id))return -1;
  return p.id;
}
const orderSlot=o=>o?.type==='part'&&!o.locked;
function orderCost(j) {
  return j.phase==='shop'&&!j.shop.ordered&&j.shop.offers.some(orderSlot)&&sources(j).some(s=>quote(j,s)>=0)?2:-1;
}
function preview(j,type,id) {
  const source=sources(j).find(s=>s.type===type&&s.id===id);
  return source?quote(j,source):-1;
}
function canOrder(j,i,type,id) {
  if(j.phase!=='shop'||!int(i,0,j.shop.offers.length-1)||!orderSlot(j.shop.offers[i]))return false;
  const cost=orderCost(j);
  if(cost<0||j.gold<cost)return false;
  const target=preview(j,type,id);
  if(target<0)return false;
  const budget=j.gold-cost+j.owned.reduce((sum,n)=>sum+refund(j,n),0);
  return budget>=F.parts[target].cost||(!j.locked&&!(j.chapter===3&&j.step===3)&&budget>=1);
}
function order(j,i,type,id) {
  if(!canOrder(j,i,type,id))return false;
  const target=preview(j,type,id);
  j.gold-=orderCost(j);
  j.shop.offers[i]={type:'part',id:target,cost:F.parts[target].cost,locked:false,ordered:true};
  j.shop.ordered=true;
  return true;
}

// Keep the original selection stream. A duplicate generated payoff alone invokes
// the correction. The initial, hand-authored talents have different effects.
const legacySchool=[0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,5,5,5,5,4,4,4,4];
const payoff=id=>F.talents[id].effect??(-1-id);
const schoolOf=id=>F.talents[id].group??legacySchool[id];
function varyLessons(j,pools) {
  const fitted=new Set(anchorIds(j).map(id=>triggerOf(F.parts[id],'part')));
  const counter=[4,2,1][j.boss.deck];
  const seen=new Set();
  for(let k=0;k<j.skills.length;k++){
    const original=j.skills[k],effect=payoff(original);
    if(!seen.has(effect)){seen.add(effect);continue;}
    const other=j.skills.filter((_,i)=>i!==k);
    const allowed=id=>!j.talents.includes(id)&&!other.some(x=>payoff(x)===payoff(id));
    const tests=[
      [id=>fitted.has(triggerOf(F.talents[id],'talent')),'配合当前布阵'],
      [id=>schoolOf(id)===counter,'针对章末守关者'],
      [id=>other.every(x=>schoolOf(x)!==schoolOf(id)),'跨流派备选'],
      [()=>true,'同门选修']
    ];
    // The last slot is the teacher's elective. Keep that route to a pivot open.
    if(k===2)tests.unshift(...tests.splice(2,1));
    const roll=random(j,100+k);
    find:for(const pool of [pools[k],allSkills]){
      const legal=pool.filter(allowed);
      for(const [matches,reason] of tests){
        const candidates=legal.filter(matches);
        if(!candidates.length)continue;
        const id=candidates[roll(candidates.length)];
        j.skills[k]=id;
        (j.lessonHints??={})[id]=reason;
        break find;
      }
    }
    seen.add(payoff(j.skills[k]));
  }
}

function stock(j,refreshes) {
  const {id,name,desc,cards,parts,style,group}=merchants[merchant(j)], roll=random(j,20+refreshes);
  const partner=style===6?merchants[(group+2)%6]:null;
  const reply=counterAt(j,refreshes);
  const offers=j.locked?[{...j.locked,locked:!!refreshes}]:[];
  if(!refreshes) j.locked=null;
  function add(type,primary,pool) {
    const allowed=id=>!(type==='card'&&reply.id===id)&&!(type==='card'?j.roster:j.owned).includes(id)&&!offers.some(o=>same(o,{type,id}));
    const fresh=id=>allowed(id)&&!j.shop?.offers.some(o=>same(o,{type,id}));
    let list=primary.filter(fresh);
    if(!list.length) list=pool.filter(fresh);
    if(!list.length) list=pool.filter(allowed);
    if(!list.length) return;
    const id=list[roll(list.length)];
    offers.push({type,id,cost:price(j,type,id),locked:false});
  }
  // Chapter two adds a second premium alternative without removing the inexpensive card.
  const tiers=j.chapter>1?[0,1,1]:[0,1];
  if(style===1) tiers.push(0);
  if(style===2) tiers.push(1);
  for(const [k,tier] of tiers.entries()) {
    if(k===2&&reply.id>=0){
      offers.push({type:'card',id:reply.id,cost:price(j,'card',reply.id),locked:false,counter:true,tip:reply.tip});
      continue;
    }
    const isTier=id=>rule(j).tier(id)===tier;
    const broad=allCards.filter(isTier);
    add('card',roll(8)===0?broad:cards.filter(isTier),broad);
  }
  if(partner) add('card',partner.cards.filter(id=>rule(j).tier(id)===1),allCards.filter(id=>rule(j).tier(id)===1));
  add('card',ids(3),ids(3));
  if(style===3) add('card',ids(3),ids(3));
  const size=style===4?2:style===5?1:0;
  const local=size?parts.filter(id=>F.parts[id].size===size):parts;
  const broad=size?allParts.filter(id=>F.parts[id].size===size):allParts;
  add('part',local,broad);
  add('part',partner?partner.parts:style===0||roll(4)===0?broad:local,broad);
  if(style===7) add('part',ids(24),allParts);
  j.shop={id,name,desc,offers,refreshes,limit:style===8?2:1,
    ordered:j.shop?.ordered??false,orderContext:j.shop?.orderContext??orderContext(j,offers)};
}
function pick(j,i) {
  if(j.phase!=='path'||!int(i,0,j.choices.length-1)) return false;
  const c=j.choices[i];
  j.phase=c.type; j.choices=[]; j.message='';
  if(c.type==='shop') stock(j,0);
  if(c.type==='mentor') {
    const t=teacher(j),roll=random(j,30);
    j.skills=[];
    const pools=[t.skills,t.skills,roll(5)===0?allSkills:t.elective];
    for(const pool of pools){
      const available=id=>!j.talents.includes(id)&&!j.skills.includes(id);
      let list=pool.filter(available);
      if(!list.length)list=allSkills.filter(available);
      j.skills.push(list[roll(list.length)]);
    }
    varyLessons(j,pools);
  }
  if(c.type==='hunt') {j.enemy=c.enemy; j.hunted=true;}
  if(c.type==='event') j.options=options(j);
  return true;
}
function leave(j) {
  if(!['shop','mentor','event','loot'].includes(j.phase)) return false;
  if(j.phase==='loot')takeCredit(j);
  return advance(j,j.phase!=='loot');
}
const refreshCost = j => j.phase==='shop' && j.shop.refreshes<j.shop.limit ? 1 : -1;
function refresh(j) {
  if(refreshCost(j)!==1 || j.gold<1) return false;
  j.gold--; stock(j,j.shop.refreshes+1); return true;
}
function lock(j,i) {
  if(j.phase!=='shop'||j.chapter===3&&j.step===3||j.locked||!int(i,0,j.shop.offers.length-1)||j.gold<1) return false;
  const o=j.shop.offers[i]; o.locked=true; j.locked={type:o.type,id:o.id,cost:o.cost,locked:true}; j.gold--; return true;
}
function release(j,type,id) {
  if(same(j.locked,{type,id})) j.locked=null;
}
// A large part always occupies one lane. A gap across lanes is not a socket.
function vacancy(rig,id) {
  if(!int(id,0,F.parts.length-1)||!F.validRig(rig,rig?.length===8))return -1;
  const size=F.parts[id].size;
  for(let k=0;k<rig.length;k+=size)if(rig.slice(k,k+size)==='X'.repeat(size))return k;
  return -1;
}
function grant(j,id,cost,storeOnly=false) {
  j.owned.push(id); j.paid[id]=cost; release(j,'part',id);
  if(j.four&&storeOnly)return;
  const k=vacancy(j.rig,id);
  if(k>=0)j.rig=F.put(j.rig,id,k);
}
function replace(j,id,out) {
  const k=j.roster.indexOf(out);
  if(k<0||out===j.deck||j.roster.includes(id)) return false;
  const next=j.roster.slice(); next[k]=id;
  if(!rule(j).validRoster(j.deck,next)) return false;
  j.roster=next; release(j,'card',id); return true;
}
function buy(j,i,out=-1,storeOnly=false) {
  if(typeof storeOnly!=='boolean'||j.phase!=='shop'||!int(i,0,j.shop.offers.length-1)) return false;
  const o=j.shop.offers[i];
  if(o.cost>j.gold) return false;
  if(o.type==='card') {if(!replace(j,o.id,out)) return false;}
  else grant(j,o.id,o.cost,storeOnly);
  j.gold-=o.cost; j.shop.offers.splice(i,1); return true;
}
const refund=(j,id)=>int(id,0,F.parts.length-1)&&j.owned.includes(id)?Math.floor(j.paid[id]/2):0;
// A recruit's kit follows their printed pattern, even after locking or
// changing shops. It never consumes a random draw or a free hunt reward.
function companion(id) {
  if(!int(id,3,Base.trail4.cards.length-1)||Base.trail4.tier(id)!==0)return -1;
  const range=Base.trail4.cards[id].range;
  return range.some(([x])=>x>=2)?286:range.some(([x])=>x<=0)?884:610;
}
function armament(j,i) {
  if(!j.four||j.pair||j.phase!=='shop'||!int(i,0,j.shop.offers.length-1)||j.owned.length>=64)return null;
  const o=j.shop.offers[i];
  if(o.type!=='card')return null;
  const card=o.id,id=companion(card);
  if(id<0||j.owned.includes(id)||j.roster.includes(card))return null;
  const target={type:'part',id};
  if(same(j.locked,target)||j.shop.offers.some(x=>same(x,target)))return null;
  const cost=o.cost+F.parts[id].cost;
  return {id,card,cost,ok:j.gold>=cost};
}
function enlistArmed(j,i,out) {
  const kit=armament(j,i);
  if(!kit?.ok||!buy(j,i,out))return false;
  const cost=F.parts[kit.id].cost;
  j.gold-=cost;
  grant(j,kit.id,cost,true);
  return true;
}
function sell(j,id) {
  const amount=refund(j,id);
  if(j.phase!=='shop'||!amount) return false;
  j.gold+=amount; j.rig=F.remove(j.rig,id); j.owned.splice(j.owned.indexOf(id),1); j.paid[id]=0;
  return true;
}
function event(j,i) {
  if(j.phase!=='event'||!int(i,0,1)) return false;
  const o=options(j)[i];
  if(!o.ok) return false;
  j.gold+=o.gold; j.hp=Math.min(4,j.hp+o.hp);
  if(o.part!==undefined) grant(j,o.part,0);
  if(o.loot?.length){
    j.gold+=2; j.message=o.name+' · 已领取路费 2 金，任选一人入队。';
    j.phase='loot'; j.loot=o.loot; j.options=[]; return true;
  }
  if(o.skills?.length){
    j.phase='mentor'; j.skills=o.skills; j.options=[]; j.message=o.name+' · 免费选学一门。'; return true;
  }
  return advance(j);
}
function learn(j,id,out=-1) {
  if(j.phase!=='mentor'||!j.skills.includes(id)) return false;
  if(j.talents.length<3) j.talents.push(id);
  else {
    const k=j.talents.indexOf(out);
    if(k<0) return false;
    j.talents[k]=id;
  }
  return advance(j);
}
function claim(j,id,out) {
  if(j.phase!=='loot'||!j.loot.includes(id)||!replace(j,id,out)) return false;
  return advance(j,false);
}
function result(j,won) {
  if(!['hunt','boss'].includes(j.phase)||![true,false,null].includes(won)) return false;
  const hunt=j.phase==='hunt', prize=hunt?3:4;
  j.message=won===null?'平局，无损失。':won?'胜利，获得 '+prize+' 金。':'失利，耐久 −1。';
  if(won===false) j.hp--;
  if(won) j.gold+=prize;
  if(hunt) {
    if(j.firstHunt==='battle')j.firstResult=won;
    if(!won) return advance(j,false);
    j.phase='loot'; j.loot=drops(j);
    if(!j.loot.length&&!salvageOptions(j).length){takeCredit(j);return advance(j,false);}
    return true;
  }
  delete j.discount;
  j.history.push({chapter:j.chapter,deck:j.enemy.deck,won});
  if(won) j.wins++;
  j.enemy=null;
  if(j.chapter===3||!j.hp) {j.phase='end';j.champion=j.chapter===3&&won===true;}
  else {j.chapter++;j.step=0;j.hunted=false;path(j);}
  return true;
}
// No labels or executable state are serialized. The catalogue supplies every string.
function snapshot(j) {
  if(j.phase!=='path') throw Error('只能在路口保存');
  // Version four exists at exactly one fork. Persist only the fight result
  // and chosen reward. Replay reconstructs gold, health and ownership.
  if(j.firstHunt==='return'){
    const start=routes[j.deck][j.route];
    const k=start.roster.findIndex((id,i)=>id!==j.roster[i]);
    const hire=k<0?null:[j.roster[k],start.roster[k]];
    const part=j.owned[F.members(start.rig).length]??null;
    return [4,j.deck,j.route,j.seed,j.stance,j.rig,j.firstResult,hire,part];
  }
  const extra=j.pivotFrom!==undefined||j.discount===2;
  const data=[extra?3:2,j.deck,j.route,j.seed,j.four,j.chapter,j.step,j.hp,j.gold,j.stance,j.hunted,j.rig,
    j.roster.slice(),j.talents.slice(),j.owned.map(id=>[id,j.paid[id]]),j.history.map(h=>h.won),
    j.locked?[Number(j.locked.type==='part'),j.locked.id]:null];
  if(extra)data.push(j.pivotFrom??-1,j.discount??0);
  return data;
}
function restore(data) {
  const check=ok=>{if(!ok) throw Error('行程记录无效');};
  const list=(a,min,max=min)=>Array.isArray(a)&&int(a.length,min,max)&&Reflect.ownKeys(a).length===a.length+1&&
    ids(a.length).every(i=>Object.getOwnPropertyDescriptor(a,i)?.value!==undefined);
  if(list(data,9)&&data[0]===4){
    const [,deck,route,seed,stance,rig,won,hire,part]=data;
    const j=create({deck,route,seed,four:true});
    check(int(stance,0,2)&&firstHunt(j)&&result(j,won));
    if(hire!==null)check(part===null&&list(hire,2)&&claim(j,hire[0],hire[1]));
    else if(part!==null)check(salvage(j,part));
    else if(j.phase==='loot')check(leave(j));
    check(j.phase==='path'&&j.firstHunt==='return'&&F.validRig(rig,true)&&F.members(rig).every(id=>j.owned.includes(id)));
    return Object.assign(j,{rig,stance,message:''});
  }
  check((list(data,17)&&data[0]===2)||(list(data,19)&&data[0]===3));
  const [,deck,route,seed,four,chapter,step,hp,gold,stance,hunted,rig,roster,talents,owned,history,lock]=data;
  const j=create({deck,route,seed,four});
  check(int(chapter,1,3)&&int(step,0,3)&&int(hp,1,4)&&int(gold,0,5+(chapter-1)*44+step*10)&&int(stance,0,2)&&typeof hunted==='boolean'&&(!hunted||step>=2));
  if(data[0]===3){
    const from=data[17],discount=data[18];
    check(four&&chapter>=2);
    if(from===-1){
      check(discount===2&&chapter===2&&step>=2&&hunted);
      j.discount=2;
    }else{
      check(int(from,0,3)&&from!==route&&discount===0);
      j.pivotFrom=from;
    }
  }
  check(list(roster,12)&&roster.every(id=>int(id,0,rule(j).cards.length-1))&&rule(j).validRoster(deck,roster));
  check(list(talents,0,3)&&F.validTalents(talents)&&list(owned,0,64));
  const initial=j.owned;
  j.owned=[];
  for(const pair of owned) {
    check(list(pair,2));
    const [id,cost]=pair;
    check(int(id,0,F.parts.length-1)&&!j.owned.includes(id)&&(cost===0||cost===F.parts[id].cost));
    j.owned.push(id);j.paid[id]=cost;
  }
  check(initial.every(id=>j.owned.includes(id)&&!j.paid[id]));
  check(typeof rig==='string'&&rig.length===(four?8:6)&&F.validRig(rig,four)&&F.members(rig).every(id=>j.owned.includes(id)));
  check(list(history,chapter-1)&&history.every(w=>[true,false,null].includes(w)));
  j.history=history.map((won,i)=>({chapter:i+1,deck:bossDeck(seed,i+1),won}));
  j.wins=history.filter(Boolean).length;
  if(lock!==null) {
    check(list(lock,2)&&int(lock[0],0,1)&&int(lock[1],0,lock[0]?F.parts.length-1:rule(j).cards.length-1));
    const type=lock[0]?'part':'card',id=lock[1];
    check(!(lock[0]?j.owned:roster).includes(id));
    j.locked={type,id,cost:price(j,type,id),locked:true};
  }
  return path(Object.assign(j,{chapter,step,hp,gold,stance,hunted,rig,roster:roster.slice(),talents:talents.slice()}));
}
const api=Object.freeze({create,firstHunt,pick,buy,vacancy,companion,armament,enlistArmed,sell,lock,refresh,refreshCost,refund,event,learn,claim,result,leave,routes,snapshot,restore,events,monsters,merchants,trainers,sources,orderCost,order,preview,canOrder,pivots,pivot,counter,drops,huntTip,huntCredit,huntQuotes,salvageOptions,salvage});
root.ArcRoad=api;
if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(globalThis);
