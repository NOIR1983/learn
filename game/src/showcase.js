// Public record of a match played by two coaches. No hidden draws are supplied to the UI.
(function(root){
 'use strict';
 const R=(root.ArcRules||require('./rules.js')).four;
 const match={"cfg":{"decks":[0,1],"seed":20261230,"first":0,"four":true,"rigs":["51234088","88430577"],"rosters":[[0,3,4,6,7,8,9,10,12,14,15,17],[1,3,4,6,7,8,9,10,14,15,17,20]]},"moves":[[17,10],[17,9],[8,5],[8,14],[10,6],[7,8],[6,11,1],[10,13],[0,16],[9,7],[3,1],[14,4],[14,17],[6,12],[12,0],[15,3],[15,18],[1,2,1],[9,19],[20,15]]};
 const notes=[
 '赤羽带风翼与火种，星轨用鸣铃为两翼充能。双方先各下两张牌整备。',
 '赤羽先铺中下。火种立即点亮风翼，受整备限制，风翼改为增加战力。',
 '星轨从中上起手。鸣铃把第一点充能送到上下相邻路线。',
 '赤羽将雷翼龙与魔女相连，准备对同路和全场强敌施压。',
 '星轨也落雷翼龙，棱镜为两张相连的队员加分。下一手开放中轴。',
 '风铃妖精抢下两处魔晶，雷矛将对面的魔女压到 1 点。',
 '狮鹫反夺中轴三格，干扰两件前槽装备，星轨重新领先。',
 '赤羽交出破风，机甲夺回两处魔晶，并在下路抢到敌后落点。',
 '星轨先不交技能。风铃妖精连成四张，风翼和棱镜接连点火。',
 '赤羽剑姬夺回两格，接上机甲，开始为下路星核蓄力。',
 '熔炉卫士占住魔晶，火种带动鸣铃。上路星核点火，五张连阵一起加分。',
 '疾风隼穿刺夺两格，棱镜与旌旗把分差追到 1 分，却给对方留下反击机会。',
 '星轨在落后的上路反夺两格，凭反击多充 1 点，正好引爆星核。',
 '赤羽用灵狐抢下对方底线，下路星核引爆。赤羽重回领先。',
 '机甲越过实牌抢下左下角。赤羽少了一个充能落点，下路星核没能再次点火。',
 '祭司守住左上角，三名同列友军一起获得加成。',
 '乐师连接上路。星轨留着中央的空格，等下一次九张连阵。',
 '赤羽先向下路补乐师，为最后一手整排共鸣做准备。',
 '星轨术师与星潮一起发动。九张连阵，单手增加 129 分。',
 '赤羽在最后一个可用格部署卫士。下路星核只差 1 点充能。',
 '凛冬女王在机甲抢来的孤立落点登场，削弱全场敌军。复盘时可退回任意一步接管。'
 ];
 // An analysis branch, separate from the recorded players' choices.
 const alternative=match.moves.slice(0,13).concat([[1,12,1],[15,18],[20,3],[9,0],[6,2],[12,15],[],[7,19]]);
 const altNotes=[
  '和实战相同。接下来试试让星轨提前打出星潮，放弃用机甲跨格夺地。',
  '星轨在魔晶上打出星潮，反超 123 分。但机甲原本要抢的左下角还在赤羽手里。',
  '赤羽把乐师放到灵狐身边，为下路星核积攒充能。',
  '星轨派凛冬女王压制强敌。上路只剩一格能下牌。',
  '赤羽把卫士放到左上角，留下两个下路落点。',
  '机甲占住最后一个上路落点。这次它够不到左下角，星轨已无地可落。',
  '白塔祭司占住实战中被机甲抢走的左下角。赤羽仍落后 101 分。',
  '星轨手里还有牌，却没有落点。赤羽再下一手。试着接管赤羽，选出能翻盘的牌。',
  '黄金狮鹫点亮下路星核，赤羽加 99 分，星轨少 4 分。赤羽以 2 分险胜。'
 ];
 const mirror=i=>i+4-2*(i%5);
 function read(n,flip=false,branch=false){
  const moves=branch?alternative:match.moves;
  if(!Number.isInteger(n)||n<0||n>moves.length)throw Error('手数越界');
  const cfg={...match.cfg};
  if(flip){
   for(const k of ['decks','rigs','rosters'])cfg[k]=cfg[k].slice().reverse();
   cfg.first=1;cfg.reverseDeal=true;
  }
  let s=R.create(cfg),events=[],actions=[];
  for(const [id,c,skill] of moves.slice(0,n)){
   const action=id===undefined?{pass:true}:{slot:s.hands[s.turn].indexOf(id),cell:flip?mirror(c):c,skill:!!skill};
   const out=R.play(s,action);
   actions.push(action);s=out.state;events=out.events;
  }
  return {cfg,actions,state:s,events,total:R.score(s).total,cell:actions.at(-1)?.cell,note:branch&&n>=13?altNotes[n-13]:notes[n]};
 }
 // Forecast public movement patterns, never the rival's cards in hand.
 function risks(s,grid=R){
  if(s.over||grid.truce(s))return [];
  const p=s.turn,seen=new Set(s.board.filter(u=>u?.owner===p).map(u=>u.id));
  const cards=s.rosters[p].filter(id=>!seen.has(id)&&grid.cards[id].range.some(([x])=>x===2));
  const atRisk=new Set();
  s.land.forEach((owner,i)=>{
   if(owner!==p||s.board[i])return;
   for(const id of cards)for(const k of grid.targets(id,i,p)){
    if(Math.abs(k%grid.W-i%grid.W)===2&&!s.board[k]&&s.land[k]===1-p)atRisk.add(k);
   }
  });
  return [...atRisk];
 }
 const api=Object.freeze({read,risks,length:match.moves.length,altLength:alternative.length});
 root.ArcMatch=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
