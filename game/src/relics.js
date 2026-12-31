// The frontier arsenal combines battlefield predicates with targeting patterns.
// IDs and sequence are save data. Append variants rather than reordering rows.
(function(root) {
  'use strict';
  const tests = [
    ['并肩','落点紧邻至少两名友军', x=>x.friendly.filter(x.close).length>=2],
    ['接敌','落点紧邻敌军', x=>x.enemies.some(x.close)],
    ['长歌','连阵至少四张', x=>x.chain.length>=4],
    ['织网','连阵横跨多路', x=>x.routes.length>=2],
    ['结义','连阵中普通牌至少两张', x=>x.chain.filter(i=>x.rank(i)===0).length>=2],
    ['王庭','有英雄参加连阵', x=>x.chain.some(i=>x.rank(i)===2)],
    ['银徽','有精良队员参加连阵', x=>x.chain.some(i=>x.rank(i)===1)],
    ['回响','有共鸣被动牌参加连阵', x=>x.chain.some(x.passive)],
    ['方阵','与其他友军同列落子', x=>x.friendly.some(i=>i!==x.cell&&x.axis(i))],
    ['列队','落子路至少两名友军', x=>x.own.length>=2],
    ['交锋','落子路有敌军', x=>x.foes.length>0],
    ['名将','场上有战力至少 15 的友军', x=>x.friendly.some(i=>x.power(i)>=15)],
    ['晶脉','落在魔晶', x=>x.crystal],
    ['边塞','落在最上路或最下路', x=>x.row===0||x.row===x.rows-1],
    ['远征','本手开拓了中立地', x=>x.events.some(e=>e.type==='land'&&!e.stolen)],
    ['攻城','本手夺取了敌地', x=>x.stolen()>0],
    ['出阵','落在己方前两列以外', x=>x.depth(x.cell)>=2],
    ['破关','已有友军进入敌半场', x=>x.friendly.some(x.away)],
    ['暮色','第 9 手起', x=>x.s.moves>=8],
    ['错锋','连阵最强与最弱战力相差至少 8', x=>{const a=x.chain.map(x.power);return Math.max(...a)-Math.min(...a)>=8;}],
    ['逆旅','落子路当前战力落后', x=>x.sum(x.own)<x.sum(x.foes)],
    ['弑王','场上有战力至少 18 的敌军', x=>x.enemies.some(i=>x.power(i)>=18)],
    ['孤城','落子路敌军人数不少于友军', x=>x.foes.length>=x.own.length],
    ['军团','连阵战力合计达到 40', x=>x.sum(x.chain)>=40],
    ['勇冠','连阵中有战力至少 20 的队员', x=>x.chain.some(i=>x.power(i)>=20)],
    ['归巢','己方底线有至少两名友军', x=>x.friendly.filter(i=>!x.depth(i)).length>=2],
    ['幼狮','有战力不超过 9 的友军', x=>x.friendly.some(i=>x.power(i)<=9)],
    ['对峙','落点同列有敌军', x=>x.enemies.some(x.axis)],
    ['围城','至少三路有敌军', x=>new Set(x.enemies.map(x.lane)).size>=3],
    ['全军','至少三路有友军', x=>new Set(x.friendly.map(x.lane)).size>=3],
    ['王命','己方已用领袖技', x=>x.s.used[x.p]],
    ['据点','场上已有友军驻守魔晶', x=>x.friendly.some(x.gem)]
  ];
  // Each row specifies its family, shop cost, and small/large or passive/gear payoff.
  // Family 0 expansion, 1 link, 2 disruption, 3 energy, 4 defence, 5 vanguard.
  const effects = [
    ['守炬',4,5,'落子路最弱友军 +4','落子路最弱友军 +9'],
    ['战鼓',1,5,'连阵旧队员各 +1','连阵旧队员各 +2'],
    ['黑弓',2,5,'离落点最近的敌军 −4','离落点最近的敌军 −9'],
    ['明灯',3,4,'相邻路后槽各蓄 1','相邻路后槽各蓄 1，新牌 +4'],
    ['界桩',0,5,'将己方前两列最近的中立地纳入版图','将己方前两列最近的中立地纳入版图，新牌 +4'],
    ['号角',5,5,'最前方友军 +4','最前方友军 +10'],
    ['星杖',1,5,'连阵中普通队员各 +1','连阵中普通队员各 +2'],
    ['冰针',2,4,'同列最强敌军 −5','同列最强敌军 −11'],
    ['石垒',4,5,'己方前两列友军各 +1','己方前两列友军各 +2'],
    ['鹰旗',5,5,'敌半场友军各 +2','敌半场友军各 +4'],
    ['磁石',3,4,'最近可蓄能前槽蓄 1','最近可蓄能前槽蓄 1，新牌 +4'],
    ['玉玺',5,4,'场上己方英雄各 +3','场上己方英雄各 +6'],
    ['天弦',1,5,'连阵最强旧队员 +4','连阵最强旧队员 +10'],
    ['哨塔',0,5,'魔晶上的友军各 +3','魔晶上的友军各 +6'],
    ['惩戒',2,5,'战力最高的敌军 −3，最弱友军 +1','战力最高的敌军 −7，最弱友军 +3'],
    ['烟幕',4,4,'最远的友军 +4','最远的友军 +10'],
    ['弯刀',5,5,'新牌按同路敌人数每名 +2，最多 +5','新牌按同路敌人数每名 +4，最多 +12'],
    ['雪砾',2,5,'相邻路敌军各 −1','相邻路敌军各 −2'],
    ['风帆',0,5,'紧邻中立地的最强友军 +4','紧邻中立地的最强友军 +10'],
    ['花冠',1,5,'连阵中有共鸣被动的队员各 +2','连阵中有共鸣被动的队员各 +4'],
    ['沙漏',3,5,'充能最少的后槽蓄 1','充能最少的后槽蓄 1，新牌 +5'],
    ['灵桥',1,6,'连阵跨过的每路最强队员各 +4'],
    ['岚刃',2,6,'最远的敌军 −8，新牌 +3'],
    ['圣杯',4,5,'友军最少的非空路线全员 +5'],
    ['贯枪',5,5,'新牌正前方最近一名敌军 −8，新牌 +3'],
    ['锁链',2,5,'连阵中每张精良牌令最强敌军 −4，最多 −12'],
    ['行军旗',0,6,'夺取落子路己方半场最近一格敌方空地，新牌 +5'],
    ['聚雷瓶',3,5,'相邻路前槽各充 1，新牌 +3'],
    ['守夜人',4,5,'每路最后方友军各 +3'],
    ['狮心',5,6,'落子路最强友军 +7，同路最强敌军 −4'],
    ['霜轮',2,5,'落点紧邻敌军各 −5'],
    ['夜莺',1,6,'连阵最强与最弱队员各 +5'],
    ['玄门',0,6,'拓展落点同列最近一格中立地，新牌 +5'],
    ['雷云',3,6,'充能最多的未点火前槽充 1，新牌 +4'],
    ['花墙',4,7,'友军战力合计最低的非空路线全员 +7'],
    ['烈阳',5,8,'每路最前友军各 +6'],
    ['银铃',1,7,'连阵中每张旧牌使新牌 +3，最多 +18'],
    ['黑潮',2,8,'每路最强敌军各 −6'],
    ['潮汐门',0,8,'夺取相邻路最近一格己方半场的敌方空地，同路友军各 +4'],
    ['雷心',3,7,'其他路线后槽各充 1，新牌 +6'],
    ['晨曦盾',4,7,'己方底线友军各 +7'],
    ['断魂镰',2,8,'从最近的两名敌军各吸取至多 5 战力给新牌'],
    ['远星镜',1,8,'连阵每路最远队员各 +6']
  ];
  // Routes always originate at the device being fired, even when the card was
  // played on a different lane. Without a fired set, report potential recipients.
  const relayEffects=Object.freeze(effects.map((_,i)=>({
    3:'向相邻路的异列各传 1 电（后传前、前传后），可点火。新牌 +4',
    10:'给同路搭档传 1 电。若搭档本手已点火，改给相邻路前槽各传 1 电。可点火，新牌 +4',
    20:'后槽向上、前槽向下，给同列最近的未点火装置传 1 电，优先已有电的装置。可点火，新牌 +5'
  })[i]||null));
  function links(r,k,effect,slot,fired,charges) {
    if (r.length!==8 || k<0 || k>=8 || !relayEffects[effect]) return [];
    const row=k>>1, side=k%2;
    const available=i=>i>=0 && i!==k && !fired?.has(i);
    const adjacent=col=>[row-1,row+1].map(y=>slot(r,2*y+col)).filter(available);
    if(effect===3) return adjacent(1-side);
    if(effect===10) {
      const partner=slot(r,k^1);
      if(partner<0 || partner===k) return [];
      if(!fired) return [partner,...adjacent(1)];
      return fired.has(partner)?adjacent(1):[partner];
    }
    const order=[];
    for(let i=k+(side?2:-2);i>=0&&i<r.length;i+=side?2:-2) {
      const j=slot(r,i);
      if(available(j)) order.push(j);
    }
    if(!fired || !order.length) return order;
    return [order.find(i=>charges[i]>0)??order[0]];
  }
  // Stable family labels drive the catalog; trigger records the exact merchant condition.
  const labels=Object.freeze({
    relayEffects,
    conditions:Object.freeze(tests.map(t=>t[1])),
    effects:Object.freeze(effects.map(t=>t[0])),
    equipmentEffects:Object.freeze(effects.map(t=>(t[4]||t[3]).replace('蓄 1','蓄 1（不点火）'))),
    talentEffects:Object.freeze(effects.slice(0,21).map(t=>t[3].replace('蓄 1','蓄 1（不点火）')))
  });
  const crystalLink='连阵有队员驻守魔晶';
  const tuned={
    541:[crystalLink,'这些魔晶所在路的阵中旧队员各 +3，落在魔晶时新牌另 +3'],
    547:[crystalLink,'距阵中魔晶最近的敌军 −8（限两格内），若站在魔晶则改为 −12'],
    566:[crystalLink,'夺取与阵中魔晶同列且距落点最近的一格敌方空地，新牌 +4'],
    627:[tests[14][1],'每格新地使新牌和距该地最近的阵中旧队员各 +4，最多结算前两格'],
    652:[tests[14][1],'夺取紧邻新地且距落点最近的一格敌方空地（仅己方半场与魔晶列），新牌 +4']
  };
  // Only four-lane equipment changes. Keep the shared condition, rarity and
  // price, and keep the original card text for three-lane saves and talents.
  const fourEffects = {
    174:'若新牌接通原本分开的友阵，每阵最弱的旧牌各 +8',
    286:'第 5 手起普通新牌借用阵中最近精良牌的图案，多占最近 1 格空地（优先敌地，不夺敌方最后一格）',
    394:'第 9 手起夺同列最近一格敌方空地并给新牌 +5（不夺敌方最后一格）',
    610:'第 5 手起普通新牌直接点燃相邻路的前槽（含大件，本手已点火则跳过）',
    884:'第 5 手起普通新牌与其他路最强友军交换战力，仅在能反超本路时交换',
    941:'将落子路最强敌军战力压低至新牌当前战力，最多削减 16'
  };
  function make(talent) {
    const width=talent?21:43;
    return Object.freeze(Array.from({length:talent?504:1376},(_,n)=>{
      const condition=Math.floor(n/width),effect=n%width;
      const [prefix,normal]=tests[condition];
      const special=talent?undefined:tuned[n+24];
      const trigger=special?special[0]:normal;
      const [title,group,cost,a,b]=effects[effect];
      const size=cost>=7?2:1;
      const name=prefix+'·'+title+(talent?'诀':'');
      const primary=(special?special[1]:talent?a:b||a).replace('蓄 1','蓄 1（不点火）');
      // A minimal successful rally should never award less than a miss.
      const minimum={1:2,6:2,8:2,17:2,36:3}[effect];
      const fallback=talent ? 1 : minimum ?? (size===2?5:3);
      const describe=text=>trigger+'，'+text+'。未生效时，新牌 +'+fallback+'。';
      const desc=describe(primary);
      const relay=!talent && (n+24===566?
        '夺取与阵中魔晶同列且距落点最近的一格敌方空地。夺最后一格须本手落在魔晶。新牌 +4':
        relayEffects[effect]);
      return Object.freeze({id:n+24,name,desc,condition,effect,group,fallback,trigger,...(special?{special:true}:{}),
        ...(!talent && fourEffects[n+24]?{fourText:describe(fourEffects[n+24])}:{}),
        ...(relay?{relayText:describe(relay)}:{}),...(talent?{}:{cost,size,need:size+1})});
    }));
  }
  const parts=make(false),talents=make(true);

  // Ties retain the rules engine's owner-relative order, even when mirrored.
  function context(x) {
    const {board,cell,depth,width,lane,col,row,tier,hasPassive,on,friendly,enemies}=x;
    const power=i=>board[i].power;
    const gem=width===5 ? i=>i===7||i===12 : i=>i===8||i===9;
    const axis=i=>col(i)===col(cell);
    const dist=i=>Math.abs(lane(i)-row)+Math.abs(col(i)-col(cell));
    const rank=i=>tier(board[i].id);
    return Object.assign(x,{
      power,gem,axis,dist,rank,passive:i=>hasPassive(board[i].id),
      sum:list=>list.reduce((v,i)=>v+power(i),0),
      away:i=>depth(i)>=Math.ceil(width/2),
      own:on(friendly,row),foes:on(enemies,row)
    });
  }
  function first(list,value) {
    let best=-1,score=-Infinity;
    for (const i of list) {
      const n=value(i);
      if (n>score) { best=i; score=n; }
    }
    return best;
  }
  // Removing just the landing card recovers the original groups. Two
  // neighbours already joined around the back count as a single group.
  function bridgeEnds({chain,cell,lane,col,power,order}) {
    const remaining=new Set(chain);
    remaining.delete(cell);
    const ends=[];
    for(const start of order) {
      if(!remaining.delete(start)) continue;
      const group=[start];
      for(const i of group) {
        for(const j of remaining) {
          if(Math.abs(lane(i)-lane(j))+Math.abs(col(i)-col(j))!==1) continue;
          remaining.delete(j);
          group.push(j);
        }
      }
      // Use the same owner-relative tie order as other power effects.
      ends.push(first(order.filter(i=>group.includes(i)),i=>-power(i)));
    }
    return ends;
  }
  function resolve(x,item,skill) {
    const {s,p,cell,chain,events,change,guarded,board,width,rows,row,base,r,charges,
      friendly,enemies,on,lane,col,depth,pick,neighbors,routes,claim,pulse,fired,
      parts,slot,id,order,rank,power,axis,dist,own,foes,sum}=x;
    const label=item.name;
    const crystals=item.special&&item.condition===12 ? chain.filter(x.gem) : null;
    const ready=crystals ? crystals.length>0 : tests[item.condition][2](x);
    const source=events.at(-1);
    source.condition=item.condition;
    source.effect=item.effect;
    source.ready=ready;
    let changed=false;
    function give(i,value) {
      if (i<0 || !value) return 0;
      const delta=change(i,value,label);
      if (delta) changed=true;
      return delta;
    }
    function each(list,value) { for (const i of list) give(i,value); }
    function fallback() { source.fallback=true; give(cell,item.fallback); }
    if (!ready) { fallback(); return; }
    const by=(a,b)=>skill?a:b;
    const far=list=>first(list,dist);
    const near=list=>first(list,i=>-dist(i));
    const adjacent=i=>Math.abs(lane(i)-row)===1;
    const ranks=()=>Array.from({length:rows},(_,i)=>i);
    const lines=(list,which,value)=>{
      for (const y of ranks()) give(which(on(list,y)),value);
    };
    // Capture is restricted to empty cells. During setup neither side can
    // contest the centre or use a pattern to reach the opposing home zone.
    function occupy(want,filter) {
      const targets=order.filter(i=>!board[i] && s.land[i]===want && filter(i) &&
        (!guarded || (want===-1 && depth(i)<2)));
      const i=near(targets);
      if (i<0) return;
      changed=true;
      claim(i,label);
    }
    // Stored energy deliberately stops short of release. Live pulses instead
    // share the parent's fired set, so a relay cannot trigger itself twice.
    const available=k=>k>=0&&slot(r,k)===k&&!fired.has(k);
    const canStore=k=>available(k)&&charges[k]<parts[id(r[k])].need-1;
    function store(k) {
      if (!canStore(k)) return;
      charges[k]++;
      events.push({type:'store',cell,owner:p,slot:k,text:label+' · '+parts[id(r[k])].name+' 蓄能 +1'});
      changed=true;
    }
    function release(k,amount=1) {
      if (available(k)) {
        (source.relay ||= []).push(k);
        changed=true;
        pulse(k,amount);
      }
    }
    const side=(y,front)=>slot(r,2*y+front);
    if(!skill && width===5 && relayEffects[item.effect]) {
      for(const k of links(r,source.slot,item.effect,slot,fired,charges)) release(k);
      give(cell,item.effect===20?5:4);
      return;
    }
    if(!skill && width===5 && Object.hasOwn(fourEffects,item.id)) {
      switch(item.id) {
        case 174: {
          const ends=bridgeEnds(x);
          if(ends.length>1) each(ends,8);
          break;
        }
        case 286: {
          if(guarded || s.moves<4 || rank(cell)!==0) break;
          const guide=near(order.filter(i=>chain.includes(i)&&rank(i)===1));
          // Read only the guide's printed pattern, centred on the new card.
          // Skill, equipment, terrain and on-play effects are never copied.
          const rules=(root.ArcRules||require('./rules.js')).trail4;
          const pattern=rules.targets(board[guide].id,cell,p);
          const matches=i=>pattern.includes(i);
          if(order.filter(i=>!board[i]&&s.land[i]===1-p).length>1) occupy(1-p,matches);
          if(!changed) occupy(-1,matches);
          if(changed) source.guide=guide;
          break;
        }
        case 394:
          if(s.moves>=8 && order.filter(i=>!board[i]&&s.land[i]===1-p).length>1) {
            occupy(1-p,axis);
            if(changed) give(cell,5);
          }
          break;
        case 610: {
          if(guarded || s.moves<4 || rank(cell)!==0) break;
          // The landing lane (not the bottle's slot) determines the target.
          // slot() maps the front of a two-slot device to its only charge bank.
          const k=side(row===0?1:rows-2,1);
          if(available(k)) release(k,parts[id(r[k])].need-charges[k]);
          break;
        }
        case 884: {
          if(guarded || s.moves<4 || rank(cell)!==0) break;
          const donor=pick(friendly.filter(i=>lane(i)!==row));
          if(donor<0) break;
          const diff=power(donor)-power(cell);
          if(sum(own)+diff<=sum(foes)) break;
          // An exchange is not damage. A shield must never absorb the cost
          // and leave a duplicated point on the donor.
          source.donor=donor;
          board[donor].power=power(cell);
          events.push({type:'debuff',cell:donor,owner:p,text:label+' -'+diff,delta:-diff});
          give(cell,diff);
          break;
        }
        case 941: {
          const target=pick(foes);
          if(target>=0 && power(target)>power(cell))
            give(target,-Math.min(16,power(target)-power(cell)));
          break;
        }
      }
      if(!changed) fallback();
      return;
    }
    // These five recipes retain their family, price and footprint. No hidden state
    // is carried across turns, and the order of expansion matches the event log.
    if (item.special) {
      const distance=(i,j)=>Math.abs(lane(i)-lane(j))+Math.abs(col(i)-col(j));
      const veterans=chain.filter(i=>i!==cell);
      const opened=events.filter(e=>e.type==='land'&&!e.stolen).map(e=>e.cell);
      switch (item.id) {
        case 541:
          each(veterans.filter(i=>crystals.some(g=>lane(i)===lane(g))),3);
          if(x.crystal) give(cell,3);
          break;
        case 547: {
          const reach=i=>Math.min(...crystals.map(g=>distance(i,g)));
          const target=first(enemies.filter(i=>reach(i)<=2),i=>-reach(i));
          if(target>=0) give(target,x.gem(target)?-12:-8);
          break;
        }
        case 566:
          // Require a direct crystal landing for a last-square capture on four lanes.
          if(width!==5 || x.crystal || order.filter(i=>!board[i]&&s.land[i]===1-p).length>1)
            occupy(1-p,i=>crystals.some(g=>col(g)===col(i)));
          give(cell,4);
          break;
        case 627:
          for(const ground of opened.slice(0,2)) {
            give(cell,4);
            give(first(veterans,i=>-distance(ground,i)),4);
          }
          break;
        case 652:
          occupy(1-p,i=>depth(i)<=Math.floor(width/2)&&opened.some(g=>distance(g,i)===1));
          give(cell,4);
          break;
      }
      if(!changed) fallback();
      return;
    }
    switch (item.effect) {
      case 0: give(pick(own,true),by(4,9)); break;
      case 1: each(chain.filter(i=>i!==cell),by(1,2)); break;
      case 2: give(near(enemies),by(-4,-9)); break;
      case 3: for(const y of neighbors(row)) store(2*y); if(!skill) give(cell,4); break;
      case 4: occupy(-1,i=>depth(i)<2); if(!skill) give(cell,4); break;
      case 5: give(first(friendly,depth),by(4,10)); break;
      case 6: each(chain.filter(i=>rank(i)===0),by(1,2)); break;
      case 7: give(pick(enemies.filter(axis)),by(-5,-11)); break;
      case 8: each(friendly.filter(i=>depth(i)<2),by(1,2)); break;
      case 9: each(friendly.filter(x.away),by(2,4)); break;
      case 10: store(first(ranks().map(y=>side(y,1)).filter(canStore),k=>-Math.abs(row-(k>>1)))); if(!skill) give(cell,4); break;
      case 11: each(friendly.filter(i=>rank(i)===2),by(3,6)); break;
      case 12: give(pick(chain.filter(i=>i!==cell)),by(4,10)); break;
      case 13: each(friendly.filter(x.gem),by(3,6)); break;
      case 14: give(pick(enemies),by(-3,-7)); give(pick(friendly,true),by(1,3)); break;
      case 15: give(far(friendly),by(4,10)); break;
      case 16: give(cell,Math.min(by(5,12),foes.length*by(2,4))); break;
      case 17: each(enemies.filter(adjacent),by(-1,-2)); break;
      case 18: {
        const frontier=friendly.filter(i=>neighborsOf(i).some(k=>s.land[k]===-1));
        function neighborsOf(i) {
          return order.filter(j=>Math.abs(lane(i)-lane(j))+Math.abs(col(i)-col(j))===1);
        }
        give(pick(frontier),by(4,10)); break;
      }
      case 19: each(chain.filter(x.passive),by(2,4)); break;
      case 20: store(first(ranks().map(y=>2*y).filter(canStore),k=>-charges[k])); if(!skill) give(cell,5); break;
      case 21: for(const y of routes) give(pick(on(chain,y)),4); break;
      case 22: give(far(enemies),-8); give(cell,3); break;
      case 23: {
        const occupied=ranks().filter(y=>on(friendly,y).length);
        each(on(friendly,first(occupied,y=>-on(friendly,y).length)),5); break;
      }
      case 24: give(near(foes.filter(i=>depth(i)>depth(cell))),-8); give(cell,3); break;
      case 25: give(pick(enemies),-Math.min(12,4*chain.filter(i=>rank(i)===1).length)); break;
      case 26: occupy(1-p,i=>lane(i)===row&&depth(i)<Math.floor(width/2)); give(cell,5); break;
      case 27: for(const y of neighbors(row)) release(side(y,1)); give(cell,3); break;
      case 28: lines(friendly,list=>first(list,i=>-depth(i)),3); break;
      case 29: give(pick(own),7); give(pick(foes),-4); break;
      case 30: each(enemies.filter(x.close),-5); break;
      case 31: {
        const strong=pick(chain),weak=pick(chain,true);
        give(strong,5); give(weak,5); break;
      }
      case 32: occupy(-1,axis); give(cell,5); break;
      case 33: release(first(ranks().map(y=>side(y,1)).filter(available),k=>charges[k])); give(cell,4); break;
      case 34: {
        const occupied=ranks().filter(y=>on(friendly,y).length);
        each(on(friendly,first(occupied,y=>-sum(on(friendly,y)))),7); break;
      }
      case 35: lines(friendly,list=>first(list,depth),6); break;
      case 36: give(cell,Math.min(18,(chain.length-1)*3)); break;
      case 37: lines(enemies,list=>pick(list),-6); break;
      case 38: occupy(1-p,i=>adjacent(i)&&depth(i)<Math.floor(width/2)); each(own,4); break;
      case 39: for(const y of ranks()) if(y!==row) release(2*y); give(cell,6); break;
      case 40: each(friendly.filter(i=>depth(i)===0),7); break;
      case 41: for(const i of enemies.slice().sort((a,b)=>dist(a)-dist(b)).slice(0,2)) give(cell,-give(i,-5)); break;
      case 42: for(const y of routes) give(far(on(chain,y)),6); break;
      default: throw Error('未知遗物效果。');
    }
    if(!changed) fallback();
  }
  const api=Object.freeze({parts,talents,context,resolve,labels,links,conditions:tests.length,effects:effects.length});
  root.ArcRelics=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(globalThis);
