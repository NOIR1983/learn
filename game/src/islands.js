// Expedition catalogue. The six schools are the shared vocabulary for equipment,
// cards, mentors and creatures. IDs are stable; only the local offers are shuffled.
(function(root){
'use strict';
const R=(root.ArcRules || require('./rules.js')).trail3;
const F=root.ArcForge || require('./forge.js');
const range=(start,n)=>Array.from({length:n},(_,i)=>start+i);
const unique=xs=>[...new Set(xs)];
const schools=['夺地越境','跨路连阵','弱化追击','装置点火','守线反击','英雄协同'];
const oldParts=[[0,1,10,21],[3,12,16,20],[2,6,15,22],[4,9,14,19],[5,8,13,23],[7,11,17,18]];
const oldTalents=[[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15],[20,21,22,23],[16,17,18,19]];
const extensions=[
  [...range(60,10),...range(110,8)],
  [...range(70,10),...range(118,8)],
  [...range(80,10),...range(126,8)],
  [...range(90,10),...range(134,8)],
  [25,27,32,35,37,41,46,47,50,52,55,...range(100,6),...range(142,4)],
  [24,30,34,36,38,40,45,48,51,54,56,...range(104,6),...range(146,4)]
];
const brokers=[
  ['疾风车行','铜蹄竞场','边陲盟馆','前线要塞','飞索摊','横潮行','旧路哨所','拓海船长'],
  ['合唱书院','银弦乐社','星轨客栈','七弦钟塔','丝竹铺','歌者渡船','古调琴坊','吟游商队'],
  ['冰港卫所','角斗厅','破甲行会','断刃兵厂','霜针铺','剑客商团','旧军库','铁骑驮队'],
  ['炉前学舍','精工会馆','百工会盟','热铸机坊','走针铺','水轮船坞','旧件仓','巡回技师'],
  ['哨楼营房','山门试场','盾卫公所','白岩石场','短弓架','双城集','旧城杂货','巡岸驳船'],
  ['佣兵学徒馆','群星酒馆','三旗议会','城主军械库','旅团工匠','枫海商船','古物商','行脚使团']
];
const shopStyles=[
  '本业货架，另带一件外地装置。','招募两名普通队员供挑选。','多展示一位精良队员。',
  '优先邀请两位可雇英雄。','两件装置优先展示大型。','两件装置优先展示小型。',
  '搭售另一行会的精良队员与装置。','另售一件传统装置。','本店可额外刷新一次。'
];
const faculty=[
  ['开路人 岚','驿骑长 隼','斥候 尼娅','海图师 安诺'],
  ['乐正 澄音','领唱 伊芙','琴童 秋梨','巡演者 罗'],
  ['武师 白砚','执刑官 茜','猎头 铁杉','游侠 悠'],
  ['炉匠 炽','机师 云起','修械师 弥雅','钟表匠 莫利'],
  ['戍卫长 洛川','盾士 诺玛','守关者 岩','军医 乔尔'],
  ['教官 阿隼','团长 弥生','副官 修','招募官 柏']
];
const species=['锋喙鹫','潮歌鲸','噬光兽','铜甲螯','磐石龙','缚旗狼'];
// Roles select the leader, opening stance, second school, equipment lane and team shape.
// Spreading + charging, or adjacent + cross-lane, changes the opponent's actual turns.
const behavior=[
  ['猎风',0,0,3,0],['食晶',1,1,4,1],['破阵',2,2,0,2],['追电',0,0,2,1],
  ['月影',1,1,5,0],['逐浪',2,0,1,2],['回音',0,1,4,1],['断角',1,2,0,2],
  ['栖木',2,1,3,0],['潮汐',0,0,1,2],['银背',1,1,3,1],['猎首',2,2,5,1],
  ['焚林',0,2,1,0],['弃巢',1,0,2,2],['冰脉',2,2,4,1],['披甲',0,1,5,0],
  ['群聚',1,1,4,2],['蛰伏',2,0,5,0],['探海',0,0,3,2],['逆鳞',1,2,5,0],
  ['灼痕',2,2,0,1],['登崖',0,2,4,2],['迷雾',1,0,1,1],['镜瞳',2,1,2,1]
];
// Two competing jobs at each crossing. The local client determines the first option,
// the emergency offshore determines the second. No gold, talent or card is granted twice.
const ports=[
  ['渡鸦驿','驿队缺人开路','护送骑手','draft',0,'从三张普通夺地牌中招募一张。'],
  ['琴瑟宫','宫廷乐师正在试音','参加合奏','study',1,'从三门连阵专长中选学一门。'],
  ['铁锤山','铁匠在招试锋人','试穿军械','small',2,'获一件压制小件，不能回收。'],
  ['风箱峡','炉工召集点火能手','唤醒熔炉','elite',3,'从两张精良装置牌中招募一张。'],
  ['月岩关','城门缺守卫值夜','轮值哨楼','fort',4,'修复 1 耐久，获一张守线队员的入队邀请。'],
  ['红枫城','领主为远航招集副官','拜会盟友','hero',5,'免费招募一位尚未入队的副英雄。'],
  ['星槎港','航路图上缺少暗礁的位置','标出浅滩','chart',0,'按装备覆盖的路线收取报酬，每路 1 金，至少 1 金。'],
  ['夜莺林','幼鸟需要有人教唱','照看幼鸟','chorus',1,'每有三张普通队员牌得 1 金，另修复 1 耐久。'],
  ['暮雪堡','城防要测算弓手射程','布设靶场','study',2,'从三门压制专长中选学一门。'],
  ['白釉镇','窑场需要有人测试新炉','守窑','small',3,'获一件充能小件，不能回收。'],
  ['磐龙坞','旧城墙需要补上缺口','修理城墙','salvage',4,'每条空置整路得 2 金，没有空路则修复 1 耐久。'],
  ['金狮台','领主在招募仪仗队','陪同巡游','escort',5,'有副英雄得 4 金，否则学一门英雄协同专长。'],
  ['长风角','前哨需要两名斥候侦察','随队侦察','elite',0,'从两张精良夺地牌中招募一张。'],
  ['万籁桥','新造的琴桥有待试奏','试奏琴桥','bridge',1,'连阵大型装置入库，耐久 −1。耐久不足改领连阵小件。'],
  ['铸剑谷','旧日军团寻找战术教官','指点剑术','tutor',2,'每有一门专长得 1 金，另得一张压制队员的入队邀请。'],
  ['浮灯塔','守塔人想让你检修电路','检修电路','circuit',3,'每带一件两槽装置得 2 金，没有则学一门充能专长。'],
  ['深湾营','港湾需要结阵防御','加固船身','dock',4,'修复 2 耐久。满耐久时改领一件守线小件。'],
  ['百旗岛','各路领袖正招聚新秀','组织试训','draft',5,'从三张普通支援牌中招募一张。']
];
const incidents=[
  ['暗礁破船','一艘货船搁浅','拖回货船','wreck',0,'获 4 金并损失 1 耐久。耐久不足时仅得 1 金。'],
  ['流亡乐手','一队乐手失去领唱','护送乐团','duet',1,'获得一普通、一精良连阵牌的招募机会，二选一。'],
  ['盐盗出没','盐商遭到袭击','驱散盐盗','bounty',2,'本章已狩猎则得 4 金，否则免费学一门压制或夺地专长。'],
  ['失火货舱','装置舱燃起大火','抢救货物','reserve',3,'获得一件传统小件，额外每件库存未装设备得 1 金，最多 2 金。'],
  ['求救信标','邻队正等待救援','接应伤员','medic',4,'耐久低于 3 时补至 3，否则得 2 金。'],
  ['无主战旗','战场遗下英雄的旗帜','送回旗帜','flag',5,'在英雄协同与本命所属领域各选出一门供学习，二选一。'],
  ['迷路的商队','一队商人找不到海路','为商队引航','route',0,'有空槽则得一件夺地小件，否则修复 1 耐久并得 1 金。'],
  ['深夜回声','海上传来陌生旋律','循声寻找','listen',1,'装备覆盖至少两路则获得连阵小件，否则获得两张普通连阵牌的招募机会。'],
  ['刺客密信','信使带来刺客警告','调查线报','spy',2,'按章末对手挑选三张克制用牌，免费招一张。'],
  ['漏电浮标','浮标连片熄灭','重启浮标','spark',3,'每件上阵小件得 1 金，最多 4 金。未装小件改领一件充能小件。'],
  ['逃难车队','难民等待边境放行','护送难民','refuge',4,'获得两张普通守线牌的招募机会。若曾输掉章末战，另修复 2 耐久。'],
  ['失散新兵','新兵与主队走散','收留新兵','cadet',5,'从主将专长方向的两张普通牌中选一张，已有副英雄则再加两名候选。'],
  ['海上决斗','海盗船长邀你赌斗','接受邀战','duel',0,'耐久高于 2 时损失 1 耐久并三选一招精良。否则学一门夺地专长。'],
  ['银潮祭礼','海面升起祭礼银灯','献上灯火','lights',1,'在连阵与守线中各选一件专长供学习，另修复 1 耐久。'],
  ['武库失窃','武库丢失一批盔甲','追查赃物','raid',2,'有回收价值的装备达到两件则获压制大型装置，否则得 3 金。'],
  ['倒转沙漏','时间商人摆开了牌局','调整沙漏','timer',3,'从一张普通装置牌和一张精良支援牌中招一张，另得 1 金。'],
  ['山崖落石','通往港口的山路塌方','开凿山路','quarry',4,'拥有守线装置则得 3 金并修复 1 耐久，否则学一门守线专长。'],
  ['密使来访','密使带来盟军委托','接受密令','envoy',5,'学一门与章末对手同属领域的专长，若有锁货再得 2 金。']
];

const schoolOf=id=>id<24?oldParts.findIndex(row=>row.includes(id)):F.parts[id].group;
function build({shops,wild,stories,team}) {
  const allCards=R.cards.map(c=>c.id).filter(id=>id>=3);
  const allParts=F.parts.map(p=>p.id), allSkills=F.talents.map(s=>s.id);
  const bySchool=schools.map((_,group)=>({
    cards:unique([...shops[group][2],...extensions[group]]).filter(id=>id<R.cards.length),
    parts:allParts.filter(id=>schoolOf(id)===group),
    skills:allSkills.filter(id=>id<24?oldTalents[group].includes(id):F.talents[id].group===group)
  }));
  const merchants=[];
  for(let style=0;style<9;style++) for(let group=0;group<6;group++){
    const school=bySchool[group],loans=bySchool[(group+style%5+1)%6];
    // One line in four is a signature pick. Different specialties rotate the other lines.
    const parts=unique([...oldParts[group],...school.parts.filter((id,k)=>k%9===style||k%9===(style+1)%9)]);
    const cards=unique([...shops[group][2],...school.cards.filter((id,k)=>(k+style)%3!==0)]);
    if(style===6){cards.push(...loans.cards.filter(id=>R.tier(id)===1));parts.push(...loans.parts.slice(-8));}
    const name=style?brokers[group][style-1]:shops[group][0];
    merchants.push({id:merchants.length,group,style,name,desc:schools[group]+' · '+shopStyles[style],cards:unique(cards),parts:unique(parts)});
  }
  const trainers=[];
  for(let group=0;group<6;group++)for(let section=0;section<4;section++){
    const secondary=(group+section+1)%6;
    const skills=bySchool[group].skills.filter((id,k)=>k%4===section);
    const elective=bySchool[secondary].skills.filter((id,k)=>k%4===(section+1)%4);
    trainers.push({id:trainers.length,name:faculty[group][section],group,secondary,
      desc:schools[group]+'为主，兼授'+schools[secondary]+'。',skills,elective});
  }
  const monsters=[];
  function add(name,deck,rig,stance,extra,skills) {
    const roster=team(deck,extra);
    const desc=['抢地','连阵','压制'][stance]+' · '+roster.slice(1,4).map(id=>R.cards[id].name).join('、');
    monsters.push({id:monsters.length,name,deck,rig,stance,roster,talents:skills,desc});
  }
  for(const [name,deck,rig,stance,...extra] of wild)
    add(name,deck,rig,stance,extra,[deck*4,deck*4+1]);
  for(let group=0;group<6;group++)behavior.forEach(([prefix,deck,stance,ally,lane],role)=>{
    const main=bySchool[group],side=bySchool[ally];
    const common=main.cards.filter(id=>!R.tier(id)), rare=main.cards.filter(id=>R.tier(id)===1);
    const support=side.cards.filter(id=>id>=24);
    const cards=[rare[(role*5+group)%rare.length],common[role%common.length],common[(role+3)%common.length],
      support[(role*3+group)%support.length],support[(role*3+group+2)%support.length]];
    const device=main.parts[(role*7+group)%main.parts.length];
    let rig=F.put('XXXXXX',device,2*lane);
    if(F.parts[device].size===1){
      const partner=side.parts.filter(id=>id!==device&&F.parts[id].size===1);
      rig=F.put(rig,partner[(role*13+group)%partner.length],lane*2+1);
    }
    const first=main.skills[role%main.skills.length],second=side.skills.filter(id=>id!==first);
    add(prefix+species[group],deck,rig,stance,cards,[first,second[role%second.length]]);
  });
  const events=stories.map(([name,...lines],id)=>({id,name,desc:lines.map(x=>x[0]).join(' / '),options:lines.map(([label,g,h,p])=>({
    name:label,desc:[g&&g+' 金',h&&'耐久 '+h,p!==undefined&&F.parts[p].name].filter(Boolean).join(' · ')
  }))}));
  const option=([,,name,kind,group,desc])=>({name,kind,group,desc});
  for(const port of ports)for(const emergency of incidents)events.push({
    id:events.length,name:port[0]+' · '+emergency[0],desc:port[1]+'，但'+emergency[1]+'。',options:[option(port),option(emergency)]
  });
  // A four-lane crossing takes the same chart position and ID as its older
  // counterpart. Three-lane codes still see the original jobs and random draws.
  function crossing(id,name,desc,left,right) {
    const base=events[id];
    base.four={id,name,desc,options:[left,right].map(([name,kind,desc],i)=>
      ({name,kind,desc,group:base.options[i].group}))};
  }
  crossing(23,'渡鸦驿 · 倒走的脚印','雪里有两行脚印。一行照着我们的靴印踩，另一行倒着走进了林子。',
    ['沿着旧印','tracks','招一名与队中任一张牌射程图案相同的普通队员，另得 2 金。'],
    ['进林子','pioneer','招一名精良队员，优先挑队中没有的射程图案。']);
  crossing(37,'琴瑟宫 · 第十三把椅子','排练厅里坐满了人。帘后，一把空椅子在跟着节拍轻轻挪动。',
    ['并进合唱席','choir','招一名普通队员，优先有共鸣被动者。队中每有两张共鸣牌，再得 1 金。'],
    ['把帘拉开','solo','招一名精良队员，优先有共鸣被动者。']);
  crossing(51,'铁锤山 · 双底货箱','火舌刚舔到库房。老船匠说，底下那层得连箱子一起抬。',
    ['扛走整箱','crate','耐久 −1，得一件与首件上阵装置同领域的大型装置。仅余 1 耐久时取小件。'],
    ['撬开上层','tools','请一名装置工上船，每有一件未上阵装置得 1 金，最多 3 金。']);
  crossing(75,'风箱峡 · 不肯熄的灯','峡里的浮灯全灭了，只剩一盏。每当你拨动船上的开关，它也跟着闪。',
    ['连灯拆走','beacon','得一盏明灯。优先匹配上阵装置的触发条件。'],
    ['记下闪法','rhythm','学一门点火专长。每有一路装着两件小装置，另得 1 金。']);
  crossing(94,'月岩关 · 车厢里的敲门声','空车过关时，车底响起三声。孩子们把最后一匹驮兽藏在了下面。',
    ['把驮兽牵上船','caravan','得一件守线小装置，招一名擅长近身配合的队员。耐久高于 1 时损失 1 耐久。'],
    ['送他们过关','shelter','修复 2 耐久，每点未用完的修复量折为 2 金。']);
  crossing(107,'红枫城 · 无人认领的旗','副官把一面无字旗摊在桌上。城外的两支队伍，都在等旗升起来。',
    ['升旗迎客','banner','招一名副英雄。已有副英雄时，改由两位英雄的随员应招，另得 2 金。'],
    ['缝上本家纹章','crest','学一门本命或英雄协同专长，另得 2 金。']);
  crossing(126,'星槎港 · 雾里点名','领航员隔着浓雾挨船点名。每听到一声应答，就点亮一扇舷窗。',
    ['让空船答话','lanterns','每条全空路得 1 金，另招一名机动队员。'],
    ['借道穿雾','convoy','得一件小装置。上路或下路装有设备时，改为传电沙漏。']);
  crossing(164,'暮雪堡 · 密信的反面','蜡封里有两张纸。正面是对岸的花名册，背面是几枚暗红的指印。',
    ['照名单挖人','turncoat','从章末对手公开阵容中招一名非英雄。没有人选时改招压制队员。'],
    ['按指印追查','intercept','依章末对手的装置，学一门专长，另得 2 金。']);
  crossing(189,'白釉镇 · 釉里的昨日','杯底浮出你上一笔没有做完的买卖。窑工把杯子递到你手里。',
    ['敲开杯底','receipt','预付锁货价的一半，向上取整，取装置或招募锁定队员。没有合适订单时，优先邀本命牌组的旧友。'],
    ['回炉烧制','glaze','得一件与已学专长触发条件相同的小装置。没有匹配时改得充能小件。']);
  crossing(227,'金狮台 · 一封迟到的捷报','传令兵淋着雨赶来，卷轴上的日期却是去年的今天。',
    ['设宴庆功','banquet','得 1 金，每场已胜的章末战另得 2 金。招一名领袖随员。'],
    ['补上阵亡者的名字','rollcall','每场失利的章末战修复 1 耐久，学一门守线专长。']);
  crossing(295,'浮灯塔 · 海上的第二轮月','海里的月亮先升了起来。守塔人说，昨夜他也见到了另一座灯塔。',
    ['往海里照','reflection','按阵中首件有触发条件的小装置，取同款不同触发条件的小件。无匹配时得连阵小件。'],
    ['往天上照','zenith','招一名队员，优先挑与魔晶有关者。双中路均有装置时，另得 2 金。']);
  crossing(329,'百旗岛 · 剪下的旗角','新兵们把家乡的旗帜剪成小块，等一个愿意缝上它们的人。',
    ['把旗缝在一起','patchwork','每种已上阵的装置领域得 1 金，最多 4 金。另招一名普通队员。'],
    ['留一面素旗','plain','招一名精良队员，优先挑擅长带领普通队员者。队中有至少七名普通队员时，修复 1 耐久。']);
  const pick=(list,n,roll)=>{
    const pool=unique(list),result=[];
    while(result.length<n&&pool.length) result.push(pool.splice(roll(pool.length),1)[0]);
    return result;
  };
  // Preview and selection run this function with identical public state and seed.
  // A selected invitation permits a replacement but never evicts a player card automatically.
  function resolve(j,o,roll) {
    const g=o.group, school=bySchool[g], foe=j.boss.deck;
    const rows=j.rig.match(/../g).filter(row=>row!=='XX').length;
    const hand=F.members(j.rig), small=hand.filter(id=>F.parts[id].size===1).length;
    let gold=0,hp=0,part,loot=[],skills=[];
    function draw(pool,seen,n) {return pick(pool.filter(id=>!seen.includes(id)),n,roll);}
    function recruit(group,tier,n){
      const fits=id=>(tier<0||R.tier(id)===tier)&&!j.roster.includes(id)&&!loot.includes(id);
      const local=bySchool[group].cards.filter(fits);
      loot.push(...pick(local,n,roll));
      if(local.length<n) loot.push(...pick(allCards.filter(fits),n-local.length,roll));
    }
    function study(group,n) {
      skills.push(...draw(bySchool[group].skills,[...j.talents,...skills],n));
    }
    function grant(size,old=false){
      const candidates=pool=>pool.filter(id=>!j.owned.includes(id)&&F.parts[id].size===size);
      const local=candidates(old?range(0,24):school.parts);
      const list=local.length?local:candidates(allParts);
      if(list.length)part=list[roll(list.length)];
      else gold+=2;
    }
    // A crossing always settles through the normal gift, recruitment or lesson
    // path. Never promise two follow-up screens (the first would hide the other).
    const spare=ids=>ids.filter(id=>!j.roster.includes(id));
    const choose=(pool,n=2)=>{loot=pick(spare(pool),n,roll);};
    const lessons=ids=>{skills=draw(ids,j.talents,3);};
    function device(pool,fallback) {
      const available=ids=>ids.filter(id=>!j.owned.includes(id)&&
        !(j.locked?.type==='part'&&j.locked.id===id));
      const list=available(pool);
      const ids=list.length?list:available(fallback);
      if(ids.length&&j.owned.length<64)part=ids[roll(ids.length)];
      else gold+=3;
    }
    const locals=(group,size=1)=>bySchool[group].parts.filter(id=>F.parts[id].size===size);
    const shapes=id=>R.cards[id].range.map(([dx,dy])=>dx+','+dy).sort().join('|');
    const covered=row=>j.rig.slice(2*row,2*row+2)!=='XX';
    const ordinary=id=>R.tier(id)===0, elite=id=>R.tier(id)===1;
    switch(o.kind){
      case 'tracks':
      case 'pioneer': {
        const tracks=o.kind==='tracks',known=new Set(j.roster.map(shapes));
        const pool=allCards.filter(id=>(tracks?ordinary:elite)(id));
        const matches=spare(pool).filter(id=>known.has(shapes(id))===tracks);
        // A late roster can cover every elite pattern.
        choose(matches.length?matches:pool,tracks?2:3);
        if(tracks)gold=2;
        break;
      }
      case 'choir':
      case 'solo': {
        const choir=o.kind==='choir';
        choose(allCards.filter(id=>R.passive(id)&&(choir?ordinary:elite)(id)));
        if(!loot.length)recruit(1,choir?0:1,2);
        if(choir)gold=Math.floor(j.roster.filter(id=>R.passive(id)).length/2);
        break;
      }
      case 'crate': {
        const size=j.hp>1?2:1;
        device(locals(hand.length?schoolOf(hand[0]):3,size),locals(3,size));
        if(size===2&&part!==undefined)hp=-1;
        break;
      }
      case 'tools':
        choose(range(90,10));if(!loot.length)recruit(3,0,2);
        gold=Math.min(3,j.owned.length-hand.length);
        break;
      case 'beacon': {
        const lamps=allParts.filter(id=>F.parts[id].relayText&&F.parts[id].effect===3);
        const triggers=hand.map(id=>F.parts[id].trigger).filter(Boolean);
        device(lamps.filter(id=>triggers.includes(F.parts[id].trigger)),lamps);
        break;
      }
      case 'rhythm':
        lessons([12,13,14,15]);
        gold=range(0,4).filter(row=>F.slot(j.rig,row*2)===row*2&&F.slot(j.rig,row*2+1)===row*2+1).length;
        break;
      case 'caravan':
        device(locals(4),locals(1));
        choose([73,70,30,26,6,23,83,85,107,124,132,146]);
        if(j.hp>1&&part!==undefined)hp=-1;
        break;
      case 'shelter':
        hp=Math.min(2,4-j.hp);gold=(2-hp)*2;
        break;
      case 'banner':
        if(j.roster.some(id=>id<3&&id!==j.deck)){
          choose([101,144,145,146,107,100,102,142]);
          if(!loot.length)recruit(5,1,2);
          gold=2;
        }else choose([0,1,2]);
        break;
      case 'crest':
        lessons([17,16,19,18]);gold=2;
        break;
      case 'lanterns':
        gold=4-rows;choose([41,92,76,63]);
        if(!loot.length)recruit(0,0,2);
        break;
      case 'convoy':
        device(covered(0)||covered(3)?allParts.filter(id=>F.parts[id].relayText&&F.parts[id].effect===20):locals(0),locals(0));
        break;
      case 'turncoat':
        choose(j.boss.roster.filter(id=>id>=3),3);
        if(!loot.length)recruit(2,-1,2);
        break;
      case 'intercept': {
        const enemy=F.members(j.boss.rig);
        lessons(enemy.includes(0)||enemy.includes(10)?[11,10,8,21]:
          enemy.some(id=>F.parts[id].size===2)?[0,2,3,15]:[1,6,20,22]);
        gold=2;
        break;
      }
      case 'receipt': {
        const lock=j.locked;
        if(lock&&j.gold>=Math.ceil(lock.cost/2)&&(lock.type!=='part'||j.owned.length<64)){
          gold=-Math.ceil(lock.cost/2);
          if(lock.type==='part')part=lock.id;
          else loot=[lock.id];
        }else{
          choose(R.decks[j.deck].cards);
          if(!loot.length)recruit(j.deck,1,2);
        }
        break;
      }
      case 'glaze': {
        const triggers=j.talents.map(id=>F.talents[id].trigger).filter(Boolean);
        device(allParts.filter(id=>F.parts[id].size===1&&triggers.includes(F.parts[id].trigger)),locals(3));
        break;
      }
      case 'banquet':
        gold=1+j.history.filter(h=>h.won===true).length*2;
        choose([100,101,102,105,107,142,144,145,146]);
        if(!loot.length)recruit(5,0,2);
        break;
      case 'rollcall':
        hp=j.history.filter(h=>h.won===false).length;
        lessons([20,21,22,23]);
        break;
      case 'reflection': {
        const mirror=hand.map(id=>F.parts[id]).find(item=>item.size===1&&Number.isInteger(item.effect));
        device(mirror?allParts.filter(id=>{
          const p=F.parts[id];
          return p.size===1&&p.effect===mirror.effect&&p.trigger!==mirror.trigger;
        }):[],locals(1));
        break;
      }
      case 'zenith':
        choose([27,47,68,86,123,139]);
        if(!loot.length)recruit(4,1,2);
        if(covered(1)&&covered(2))gold=2;
        break;
      case 'patchwork':
        gold=Math.min(4,new Set(hand.map(schoolOf)).size);
        recruit(g,0,2);
        break;
      case 'plain':
        choose([50,117,119,142,143,146,149]);
        if(!loot.length)recruit(5,1,2);
        if(j.roster.filter(ordinary).length>=7)hp=1;
        break;
      case 'draft':recruit(g,0,3);break;
      case 'study':study(g,3);break;
      case 'small':grant(1);break;
      case 'elite':recruit(g,1,2);break;
      case 'fort':hp=1;recruit(g,-1,1);break;
      case 'hero':loot=[0,1,2].filter(id=>!j.roster.includes(id));break;
      case 'chart':gold=Math.max(1,rows);break;
      case 'chorus':gold=Math.floor(j.roster.filter(id=>R.tier(id)===0).length/3);hp=1;break;
      case 'salvage':gold=(j.rig.length/2-rows)*2;if(!gold)hp=1;break;
      case 'escort':if(j.roster.some(id=>id<3&&id!==j.deck))gold=4;else study(g,3);break;
      case 'bridge':if(j.hp>1){hp=-1;grant(2);}else grant(1);break;
      case 'tutor':gold=j.talents.length;recruit(g,-1,1);break;
      case 'circuit':gold=2*(hand.length-small);if(!gold)study(g,3);break;
      case 'dock':if(j.hp===4)grant(1);else hp=2;break;
      case 'wreck':if(j.hp>1){gold=4;hp=-1;}else gold=1;break;
      case 'duet':recruit(g,0,1);recruit(g,1,1);break;
      case 'bounty':if(j.hunted)gold=4;else{study(g,2);study(0,1);}break;
      case 'reserve':grant(1,true);gold=Math.min(2,j.owned.length-hand.length);break;
      case 'medic':if(j.hp<3)hp=3-j.hp;else gold=2;break;
      case 'flag':study(g,1);study(j.deck,1);break;
      case 'route':if(j.rig.includes('X'))grant(1);else{hp=1;gold=1;}break;
      case 'listen':if(rows>=2)grant(1);else recruit(g,0,2);break;
      case 'spy':recruit([4,2,1][foe],-1,3);break;
      case 'spark':if(small)gold=Math.min(4,small);else grant(1);break;
      case 'refuge':recruit(g,0,2);if(j.history.some(h=>h.won===false))hp=2;break;
      case 'cadet':recruit(j.deck,0,j.roster.some(id=>id<3&&id!==j.deck)?4:2);break;
      case 'duel':if(j.hp>2){hp=-1;recruit(g,1,3);}else study(g,3);break;
      case 'lights':study(g,1);study(4,1);hp=1;break;
      case 'raid':if(j.paid.filter(x=>x>0).length>=2)grant(2);else gold=3;break;
      case 'timer':recruit(g,0,1);recruit(5,1,1);gold=1;break;
      case 'quarry':if(j.owned.some(id=>schoolOf(id)===g)){gold=3;hp=1;}else study(g,3);break;
      case 'envoy':study(foe,3);if(j.locked)gold=2;break;
      default:throw Error('未知委托');
    }
    hp=Math.min(4-j.hp,hp);
    if(!gold&&!hp&&part===undefined&&!loot.length&&!skills.length)gold=1;
    const desc=[gold&&(gold>0?'+'+gold+' 金':loot.length?'预付 '+(-gold)+' 金（放弃不退）':'−'+(-gold)+' 金'),hp&&'耐久 '+(hp>0?'+':'')+hp,
      part!==undefined&&F.parts[part].name+'（不可回收）',
      loot.length&&'招一人 · '+loot.map(id=>R.cards[id].name).join(' / '),
      skills.length&&'学一门 · '+skills.map(id=>F.talents[id].name).join(' / ')].filter(Boolean).join(' · ');
    return {name:o.name,desc,ok:true,enabled:true,gold,hp,part,loot,skills};
  }
  return {events,merchants,trainers,monsters,allParts,allCards,allSkills,resolve};
}
root.ArcIslands=Object.freeze({build});
if(typeof module!=='undefined'&&module.exports) module.exports=root.ArcIslands;
})(globalThis);
