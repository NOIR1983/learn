// Atlas expansion. Card IDs, text, footprint and timing are shared by both trail sizes.
(function(root){
'use strict';
const shapes={
  march:[[1,0],[1,-1],[1,1]], pike:[[1,0],[2,0]], cross:[[1,0],[0,1],[0,-1]],
  hawk:[[1,0],[2,-1],[2,1]], thread:[[2,0],[1,-1],[1,1]], bend:[[1,0],[0,1],[1,-1]],
  sweep:[[1,0],[0,-1],[1,1]], fork:[[1,1],[1,-1]], point:[[1,0]],
  hook:[[1,0],[-1,-1],[-1,1]], net:[[0,-1],[0,1],[2,0]], eye:[[1,0],[0,-1],[0,1],[-1,0]],
  north:[[1,0],[1,-1],[2,-1]], south:[[1,0],[1,1],[2,1]],
  rise:[[1,0],[0,-1],[2,0]], fall:[[1,0],[0,1],[2,0]],
  wing:[[1,-1],[1,1],[-1,0]], shield:[[1,0],[-1,0],[0,1]], bow:[[1,0],[-1,0],[0,-1]]
};
const cards=[];
function card(id,name,power,shape,desc,phase='entry'){
  if(id!==cards.length+60||!shapes[shape]) throw Error('图鉴编号或射程有误');
  cards.push({id,name,power,range:shapes[shape],desc,phase});
}
// 60–69 Frontiers and routes.
card(60,'黑檐哨兵',6,'rise','本牌占下本路最后一格中立地时，自身 +8。');
card(61,'白帆旗手',5,'march','每向其他路线拓地一次，该路最前友军 +5。');
card(62,'垂风弓手',5,'pike','本牌正前第 2 格夺得敌地时，本路最强敌军 −8。');
card(63,'返航海燕',6,'hook','本牌夺回身后的敌地时，自身和身后同路友军各 +4。');
card(64,'棱岸卫兵',6,'fork','若本路两端都归己方，本路友军各 +4。');
card(65,'赤沙旅人',5,'bend','本牌未占到新地时，自身 +8。');
card(66,'岬角骑手',5,'north','在最下路登场，向上一条路拓地时，该路友军各 +3。');
card(67,'暮潮引灯人',4,'south','每当共鸣，若新牌占到中立地，本卡所在路最前友军 +3。','echo');
card(68,'冰河浮标',6,'net','本牌抢走敌方魔晶空地时，另一格魔晶上的友军 +10。');
card(69,'山隘信鸽',5,'sweep','若本牌拓地后敌方只剩一个空落点，自身 +9。');
// 70–79 Bridges, gradients and resonance.
card(70,'织灯人',4,'cross','首次把两片未连接的友军接在一起时，相邻友军各 +5。');
card(71,'桐木笛手',5,'bow','每当共鸣，新牌战力低于本卡时，新牌 +3。','echo');
card(72,'青穗牧者',5,'hook','阵中不高于 6 战力的旧友军各 +4。');
card(73,'双翼驮兽',6,'cross','若正上与正下都有友军，两名友军各 +6。');
card(74,'折光学士',5,'thread','若连阵横跨至少三列，阵中最后方的一列友军各 +4。');
card(75,'晚钟修士',5,'point','自身失去至多 4 点战力，阵中最弱旧友军获得双倍。无旧友军则不发动。');
card(76,'沼泽行者',6,'fall','没有连接友军时，最近的一名异路友军 +8。');
card(77,'摇篮歌者',4,'shield','每当共鸣，若新牌恰好连接两名友军，本卡和新牌各 +2。','echo');
card(78,'银线偶师',5,'net','本路最强友军比最弱友军高至少 8 点时，最弱友军 +9。');
card(79,'薄暮舞者',5,'bend','连阵恰有两张或四张牌时，阵中其他友军各 +4。');
// 80–89 Pressure and responses.
card(80,'烈酒拳师',7,'point','正前方有敌军时，双方各 −4，本路其他友军各 +5。');
card(81,'迎霜刀客',5,'sweep','对本路最靠近己方的敌军造成其战力三分之一的削弱，最多 9 点，向下取整。');
card(82,'崖顶弩手',6,'south','正下方斜前两格内的敌军各 −5。');
card(83,'破盾战犬',6,'north','相邻最强敌军 −5。若它仅剩 1 点，自身 +5。');
card(84,'乌银判官',5,'cross','本路有敌军且全部为普通牌时，每名敌军 −5。');
card(85,'寒鸦游侠',4,'pike','每当共鸣，若新牌与敌军相邻，削弱其中最强者 3 点。','echo');
card(86,'沧浪刺客',5,'thread','从敌方魔晶上的最强敌军吸收至多 6 点。');
card(87,'熄炬术士',6,'wing','本路拥有共鸣被动的敌军各 −6。');
card(88,'渡口守将',6,'rise','若本路敌军比友军多，敌军各 −3。');
card(89,'白霜信使',5,'bend','敌方占优的每条路线中，最弱敌军各 −3。');
// 90–99 Charge, discharge and disruption.
card(90,'砺刃学徒',5,'march','本路前槽小装置点火后，本路最前友军 +7。','finish');
card(91,'风炉技工',5,'cross','点火后，给相邻两路未点火的前槽各补 1 电，最多充至差 1 点。','finish');
card(92,'残火拾荒者',5,'sweep','本路有装置却未点火时，每个空槽令自身 +7。','finish');
card(93,'航灯侍从',4,'pike','每当共鸣，新牌落在双槽大装置所在路时，新牌 +3。','echo');
card(94,'雷阵旗兵',5,'fall','若本手第一件点火装置在后槽，同列其他友军各 +4。','finish');
card(95,'机巧果农',5,'hook','本手没有点火时，其他各路有电的后槽使自身各 +4。','finish');
card(96,'海雾拆弹手',6,'fork','本牌夺地的路线中，敌前槽原本有电则该路最强敌军 −5。');
card(97,'熔岩矿工',5,'bow','本手有大装置点火时，自身 +5，阵中最弱旧友军 +5。','finish');
card(98,'风车童子',4,'cross','本手有异路装置点火时，相邻友军各 +4。','finish');
card(99,'虚火乐师',5,'shield','若己方本路前后槽各有一件小装置，两件均有电时，本路友军各 +3。');
// 100–109 Common specialists and alternate engines.
card(100,'军校记录员',5,'march','本命领袖在连阵中时，给它 +6，自身 +3。');
card(101,'晨星译官',5,'rise','己方副英雄已在场时，副英雄和自身各 +5。');
card(102,'王庭扈从',6,'pike','发动领袖技能登场时，为本路两端的友军各 +6。');
card(103,'镜石铁匠',4,'eye','每当共鸣，若新牌为精良牌，本卡所在列最弱友军 +4。','echo');
card(104,'野火厨师',5,'point','连阵里没有精良牌时，阵中普通牌各 +2。');
card(105,'迁星侦察员',5,'south','己方已经发动领袖技能且本手没有发动时，自身 +8。');
card(106,'禁书抄写员',6,'hook','同列每有一张带共鸣被动的友军，自身 +4。');
card(107,'夜市药师',5,'bend','与英雄相邻时，为所有相邻普通友军各 +6。');
card(108,'青瓷侍卫',6,'sweep','己方已掌握至少两项天赋时，本路最弱旧友军 +8。');
card(109,'星砂邮差',5,'north','本手达成约战时，阵中其他普通牌各 +4。','finish');
// 110–117 Elite vanguards.
card(110,'昼夜领航使',6,'thread','本牌同时夺取敌地与中立地时，连阵中最前一列的友军各 +7。');
card(111,'浮空渡船',5,'hawk','本牌新占的空地每与一名敌军相邻，令该敌军 −4，每名只计一次。');
card(112,'边城女侯',7,'shield','本牌拓地后，本路再无敌方空地时，本路友军各 +5。');
card(113,'碧海龙驭',6,'fall','本牌夺取本路敌地时，把本路最后方友军战力的一半加给自身，最多 +14。');
card(114,'银月围猎者',5,'sweep','本牌在上下相邻两路都夺得敌地时，三路的最强敌军各 −6。');
card(115,'赤土开拓者',5,'eye','每当共鸣，新牌占到至少两格新地时，连阵最靠前的友军 +5。','echo');
card(116,'琥珀伏骑',6,'net','若本牌占到一条原本没有己方实牌的异路，该路最强敌军 −8。');
card(117,'流光天隼',6,'thread','本手夺取敌地后，站在敌方半场的己方普通牌各 +5。','finish');
// 118–125 Elite conductors.
card(118,'绣星织女',5,'point','接通两片原本分离的友军时，连阵中每张旧牌 +3。');
card(119,'金叶鼓手',4,'bow','每当共鸣，阵中若有至少三张普通牌，最弱普通牌 +5。','echo');
card(120,'星海调律师',5,'march','连阵至少含两张有共鸣被动的旧牌时，这些旧牌各 +6。');
card(121,'深翠树王',7,'cross','阵中距自己至少三格的友军各 +5，距离按横竖相加计算。');
card(122,'琉璃剑舞团',5,'hook','若同路左右紧邻都是友军，将两者战力差加给较弱者，最多 +16。');
card(123,'双月祭官',5,'point','连阵含两格魔晶上的友军时，全员 +4。');
card(124,'风琴海妖',4,'south','每当共鸣，若新牌与至少三名友军相邻，新牌 +8。','echo');
card(125,'曙光传承者',6,'wing','连阵最强旧牌让出至多 5 点战力，其他旧牌各获得等量战力。');
// 126–133 Elite suppressors.
card(126,'烬冠行刑官',6,'bend','本路有战力不高于 3 的敌军时，从本路另一名最强敌军吸收至多 8 点。');
card(127,'极夜女巫',5,'fork','敌方连成一片的最大队伍中，每张 −2，并列选最靠上、靠近我方者。');
card(128,'孤岛掠袭者',7,'pike','场上没有相邻同伴的敌军各 −5。');
card(129,'碎星长弓',5,'rise','本路最强敌军 −6，若仍强于自己，其他路线最强的一名敌军也 −6。');
card(130,'雷鸣审判者',5,'net','每当共鸣，新牌与本卡在不同路线时，本卡正前方第一名敌军 −4。','echo');
card(131,'静海刃客',6,'sweep','从同列最强敌军吸收至多 8 点，交给本路最弱友军。');
card(132,'无灯猎手',5,'hawk','至少两名敌军与本卡相邻时，最强者 −10，其余各 −3。');
card(133,'驭冰导师',6,'shield','敌军占优且领跑至少 10 点的每路，最强敌军各 −5。');
// 134–141 Elite artificers.
card(134,'开炉司命',6,'point','本手点火后，所有未点火路线的后槽各补 1 电，最多充至差 1 点。','finish');
card(135,'绯色熔芯',5,'cross','本路大装置点火时，连阵中有共鸣被动的友军各 +5。','finish');
card(136,'磁云术师',5,'sweep','点火后，其他路线中有电的己方前槽各失去 1 电，每抽取 1 点为连阵全员 +2。','finish');
card(137,'失落城主',6,'march','若本手仅点火一件装置，其所在路每名友军 +4。','finish');
card(138,'远洋锻师',6,'thread','本手至少两路装置点火时，未点火路线的最强友军各 +7。','finish');
card(139,'观象台长',6,'hook','每当共鸣，若新牌落在魔晶，则相邻路线的最弱友军各 +3。','echo');
card(140,'潮汐执灯人',6,'bow','本手干扰敌装置后，被干扰路线的最弱友军各 +5，最强敌军各 −4。','finish');
card(141,'裂空技师',5,'fall','本手至少两件装置点火时，每件小装置使新牌 +3，每件大装置使本路敌军各 −4。','finish');
// 142–149 Elite specialists.
card(142,'巡礼骑士长',6,'pike','发动领袖技登场后，阵中战力最低的两名普通队员各 +8。','finish');
card(143,'万象书记官',5,'cross','若连阵兼有普通、精良、英雄三类牌，阵中普通牌各 +4。');
card(144,'暮星女将',6,'bend','己方主将和副英雄都在场时，二者各 +8。');
card(145,'破晓吟游者',5,'eye','每当共鸣，若登场的是英雄，则给它 +6，本卡 +3。','echo');
card(146,'星纱傀儡师',6,'point','有英雄相邻时，额外获得相邻最强普通友军的战力，最多 +18。');
card(147,'寒星参谋',6,'sweep','敌方已发动领袖技，本手未发动己方领袖技时，敌方场上英雄各 −8。');
card(148,'远征旗主',5,'wing','本手触发至少两种不同天赋时，同列友军各 +5。','finish');
card(149,'黄昏祈愿师',5,'hook','本手天赋与装置均触发时，每条有普通连阵成员的路线最弱友军 +6。','finish');

function effect(ctx) {
  const {cell,id,p,chain,row,col,neighbors,board,land,charges,rig,order,enemies,allied,events,
    taken,gained,crystals,tier,strongest,change,W,H,deck,used,skill,enemyRig,enemyCharges,
    talents,passive,forge} = ctx;
  const own=order.filter(allied), old=chain.slice(1), y=row(cell), x=col(cell);
  const lanes=Array.from({length:H},(_,i)=>i), same=(list,k=y)=>list.filter(i=>row(i)===k);
  const friends=same(own), rivals=same(enemies), close=neighbors.filter(allied);
  const near=neighbors.filter(i=>enemies.includes(i)), base=2*y, label=cards[id-60]?.name;
  const depth=i=>p ? W-1-col(i) : col(i);
  const distance=(a,b)=>Math.abs(row(a)-row(b))+Math.abs(col(a)-col(b));
  const atEdge=i=>col(i)===0||col(i)===W-1;
  const power=i=>board[i].power, rank=i=>tier(board[i].id), common=i=>rank(i)===0;
  const hero=i=>rank(i)===2, hasEcho=i=>passive(board[i].id), lead=i=>board[i].id===deck;
  const compare=(a,b)=>power(a)-power(b)||row(a)-row(b)||depth(a)-depth(b);
  const weak=list=>list.reduce((a,b)=>a===-1||compare(b,a)<0?b:a,-1);
  const sum=list=>list.reduce((n,i)=>n+power(i),0);
  const gap=k=>sum(same(enemies,k))-sum(same(own,k));
  const buff=(i,n)=>change(i??-1,n,label), gain=n=>buff(cell,n);
  const all=(list,n)=>list.forEach(i=>buff(i,n));
  const claims=events.filter(e=>e.type==='land'), raids=claims.filter(e=>e.stolen);
  const routes=list=>new Set(list.map(e=>row(e.cell)));
  const kind=(k,r=rig)=>forge.parts[forge.id(r[k])];
  const front=k=>same(own,k).at(-1);
  // Flood fill in perspective order. Removing the new cell distinguishes a true
  // bridge from a deployment beside two members of the same existing formation.
  function groups(list) {
    const left=new Set(list), result=[];
    for(const first of left) {
      const group=[first];
      left.delete(first);
      for(const i of group) for(const j of left) if(distance(i,j)===1) {
        group.push(j);
        left.delete(j);
      }
      result.push(group);
    }
    return result;
  }
  function enter() {
    switch(id) {
      case 60: if(claims.some(e=>!e.stolen&&row(e.cell)===y)&&!land.some((v,i)=>row(i)===y&&v===-1)) gain(8); break;
      case 61: for(const {cell:i} of claims) if(row(i)!==y) buff(front(row(i)),5); break;
      case 62: if(raids.some(e=>row(e.cell)===y&&depth(e.cell)===depth(cell)+2)) buff(strongest(rivals),-8); break;
      case 63: if(raids.some(e=>depth(e.cell)<depth(cell))) {
        gain(4);
        all(friends.filter(i=>depth(i)<depth(cell)),4);
      } break;
      case 64: if(land[y*W]===p&&land[y*W+W-1]===p) all(friends,4); break;
      case 65: if(!gained) gain(8); break;
      case 66: if(y===H-1&&routes(claims).has(y-1)) all(same(own,y-1),3); break;
      case 68: if(raids.some(e=>crystals.includes(e.cell))) all(crystals.filter(allied),10); break;
      case 69: if(gained&&land.filter((l,i)=>!board[i]&&l===1-p).length===1) gain(9); break;
      case 70: if(groups(old).length>1) all(close,5); break;
      case 72: all(old.filter(i=>power(i)<=6),4); break;
      case 73: if(allied(cell-W)&&allied(cell+W)) all([cell-W,cell+W],6); break;
      case 74: {
        const d=chain.map(depth), back=Math.min(...d);
        if(Math.max(...d)-back>=2) all(chain.filter(i=>depth(i)===back),4);
        break;
      }
      case 75: if(old.length) buff(weak(old),-2*gain(-4)); break;
      case 76: if(!old.length) buff(own.filter(i=>row(i)!==y).sort((a,b)=>distance(cell,a)-distance(cell,b))[0],8); break;
      case 78: if(power(strongest(friends))-power(weak(friends))>=8) buff(weak(friends),9); break;
      case 79: if(chain.length===2||chain.length===4) all(old,4); break;
      case 80: if(rivals.some(i=>depth(i)===depth(cell)+1)) {
        gain(-4);
        buff(rivals.find(i=>depth(i)===depth(cell)+1),-4);
        all(friends.filter(i=>i!==cell),5);
      } break;
      case 81: if(rivals.length) buff(rivals[0],-Math.min(9,Math.floor(power(rivals[0])/3))); break;
      case 82: all(same(enemies,y+1).filter(i=>[1,2].includes(depth(i)-depth(cell))),-5); break;
      case 83: if(near.length) {
        const target=strongest(near);
        buff(target,-5);
        if(power(target)===1) gain(5);
      } break;
      case 84: if(rivals.every(common)) all(rivals,-5); break;
      case 86: gain(-buff(strongest(enemies.filter(i=>crystals.includes(i))),-6)); break;
      case 87: all(rivals.filter(hasEcho),-6); break;
      case 88: if(rivals.length>friends.length) all(rivals,-3); break;
      case 89: for(const k of lanes) if(gap(k)>0) buff(weak(same(enemies,k)),-3); break;
      case 96: for(const k of routes(raids)) if(enemyCharges[forge.slot(enemyRig,2*k+1)]>0) buff(strongest(same(enemies,k)),-5); break;
      case 99: if(charges[base]&&charges[base+1]) all(friends,3); break;
      case 100: if(old.some(lead)) { buff(old.find(lead),6); gain(3); } break;
      case 101: {
        const deputy=own.find(i=>hero(i)&&!lead(i));
        if(deputy!==undefined) { buff(deputy,5); gain(5); }
        break;
      }
      case 102: if(skill) all(friends.filter(atEdge),6); break;
      case 104: if(!old.some(i=>rank(i)===1)) all(chain.filter(common),2); break;
      case 105: if(used[p]&&!skill) gain(8); break;
      case 106: gain(4*own.filter(i=>col(i)===x&&hasEcho(i)).length); break;
      case 107: if(close.some(hero)) all(close.filter(common),6); break;
      case 108: if(talents.length>=2) buff(weak(friends.filter(i=>i!==cell)),8); break;
      case 110: if(taken&&gained>taken) {
        const limit=Math.max(...chain.map(depth));
        all(chain.filter(i=>depth(i)===limit),7);
      } break;
      case 111: all(enemies.filter(i=>claims.some(e=>distance(e.cell,i)===1)),-4); break;
      case 112: if(gained&&!land.some((l,i)=>row(i)===y&&l===1-p&&!board[i])) all(friends,5); break;
      case 113: if(routes(raids).has(y)) gain(Math.min(14,Math.floor(power(friends[0])/2))); break;
      case 114: {
        const lanesHit=routes(raids);
        if(lanesHit.has(y-1)&&lanesHit.has(y+1)) {
          for(const k of [y-1,y,y+1]) buff(strongest(same(enemies,k)),-6);
        }
        break;
      }
      case 116: for(const k of routes(claims)) if(k!==y&&!same(own,k).length) buff(strongest(same(enemies,k)),-8); break;
      case 118: if(groups(old).length>1) all(old,3); break;
      case 120: {
        const choir=old.filter(hasEcho);
        if(choir.length>=2) all(choir,6);
        break;
      }
      case 121: all(old.filter(i=>distance(i,cell)>=3),5); break;
      case 122: {
        const around=same(close);
        if(around.length===2) buff(weak(around),Math.min(16,Math.abs(power(around[0])-power(around[1]))));
        break;
      }
      case 123: if(crystals.every(i=>chain.includes(i))) all(chain,4); break;
      case 125: if(old.length>=2) {
        const source=strongest(old);
        all(old.filter(i=>i!==source),-buff(source,-5));
      } break;
      case 126: if(rivals.some(i=>power(i)<=3)) gain(-buff(strongest(rivals.filter(i=>i!==weak(rivals))),-8)); break;
      case 127: all(groups(enemies).sort((a,b)=>b.length-a.length)[0]||[],-2); break;
      case 128: all(enemies.filter(i=>!enemies.some(j=>distance(i,j)===1)),-5); break;
      case 129: if(rivals.length) {
        const target=strongest(rivals);
        buff(target,-6);
        if(power(target)>power(cell)) buff(strongest(enemies.filter(i=>row(i)!==y)),-6);
      } break;
      case 131: buff(weak(friends),-buff(strongest(enemies.filter(i=>col(i)===x)),-8)); break;
      case 132: if(near.length>=2) {
        const target=strongest(near);
        buff(target,-10);
        all(near.filter(i=>i!==target),-3);
      } break;
      case 133: for(const k of lanes) if(gap(k)>=10) buff(strongest(same(enemies,k)),-5); break;
      case 143: if(chain.some(hero)&&chain.some(common)) all(chain.filter(common),4); break;
      case 144: if(own.some(lead)&&own.some(i=>hero(i)&&!lead(i))) all(own.filter(hero),8); break;
      case 146: if(close.some(hero)&&close.some(common)) gain(Math.min(18,power(strongest(close.filter(common))))); break;
      case 147: if(used[1-p]&&!skill) all(enemies.filter(hero),-8); break;
    }
  }

  function resonate(i) {
    const oldId=board[i].id, lane=row(i);
    const add=(target,n)=>change(target??-1,n,cards[oldId-60].name);
    switch(oldId) {
      case 67: if(gained>taken) add(front(lane),3); break;
      case 71: if(power(cell)<power(i)) add(cell,3); break;
      case 77: if(close.length===2) { add(i,2); add(cell,2); } break;
      case 85: add(strongest(near),-3); break;
      case 93: if(kind(base)?.size===2) add(cell,3); break;
      case 103: if(tier(id)===1) add(weak(own.filter(j=>col(i)===col(j))),4); break;
      case 115: if(gained>=2) add(chain.slice().sort((a,b)=>depth(b)-depth(a)||row(a)-row(b))[0],5); break;
      case 119: {
        const commons=chain.filter(common);
        if(commons.length>=3) add(weak(commons),5);
        break;
      }
      case 124: if(close.length>=3) add(cell,8); break;
      case 130: if(lane!==y) add(same(enemies,lane).find(j=>depth(j)>depth(i)),-4); break;
      case 139: if(crystals.includes(cell)) for(const k of [y-1,y+1]) add(weak(same(own,k)),3); break;
      case 145: if(hero(cell)) { add(cell,6); add(i,3); } break;
    }
  }
  // Only change the banked charge. Never pulse a second time this turn. Resolve
  // a double-width device by its back slot even if the card targets the front.
  function finish() {
    if(cards[id-60]?.phase!=='finish') return;
    const fires=events.filter(e=>e.type==='fire'), sparked=new Set(fires.map(e=>e.slot>>1));
    const large=fires.filter(e=>forge.parts[e.part].size===2);
    function store(k,amount) {
      k=forge.slot(rig,k);
      if(k<0||charges[k]+amount<0||charges[k]+amount>=kind(k).need||fires.some(e=>e.slot===k)) return 0;
      charges[k]+=amount;
      events.push({type:'charge',owner:p,cell,slot:k,amount,text:label+(amount>0?' +1 充能':' −1 充能')});
      return 1;
    }
    switch(id) {
      case 90: if(fires.some(e=>e.slot===base+1)) buff(front(y),7); break;
      case 91: if(fires.length) for(const k of [y-1,y+1]) store(2*k+1,1); break;
      case 92: if(!sparked.has(y)&&Boolean(kind(base))!==Boolean(kind(base+1))) gain(7); break;
      case 94: if(fires.length&&fires[0].slot%2===0) all(own.filter(i=>i!==cell&&col(i)===x),4); break;
      case 95: if(!fires.length) gain(4*lanes.filter(k=>k!==y&&charges[2*k]).length); break;
      case 97: if(large.length) { gain(5); buff(weak(old),5); } break;
      case 98: if(fires.some(e=>(e.slot>>1)!==y)) all(close,4); break;
      case 109: if(events.some(e=>e.type==='vow')) all(old.filter(common),4); break;
      case 117: if(events.some(e=>e.type==='land'&&e.stolen)) all(own.filter(i=>common(i)&&depth(i)>=Math.ceil(W/2)),5); break;
      case 134: if(fires.length) for(const k of lanes) if(!sparked.has(k)) store(2*k,1); break;
      case 135: if(large.some(e=>e.slot===base)) all(chain.filter(hasEcho),5); break;
      case 136: if(fires.length) {
        let n=0;
        for(const k of lanes) if(k!==y) n+=store(2*k+1,-1);
        all(chain,2*n);
      } break;
      case 137: if(fires.length===1) all(same(own,fires[0].slot>>1),4); break;
      case 138: if(sparked.size>=2) for(const k of lanes) if(!sparked.has(k)) buff(strongest(same(own,k)),7); break;
      case 140: for(const k of new Set(events.filter(e=>e.type==='jam').map(e=>e.slot>>1))) {
        buff(weak(same(own,k)),5);
        buff(strongest(same(enemies,k)),-4);
      } break;
      case 141: if(fires.length>=2) {
        gain(3*(fires.length-large.length));
        all(rivals,-4*large.length);
      } break;
      case 142: if(skill) all(chain.filter(common).sort(compare).slice(0,2),8); break;
      case 148: if(new Set(events.filter(e=>e.type==='talent').map(e=>e.talent)).size>=2) all(own.filter(i=>col(i)===x),5); break;
      case 149: if(fires.length&&events.some(e=>e.type==='talent')) {
        for(const k of new Set(chain.filter(common).map(row))) buff(weak(same(own,k)),6);
      } break;
    }
  }
  return {enter,resonate,finish};
}
const api=Object.freeze({cards,effect});
root.ArcAtlas=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
