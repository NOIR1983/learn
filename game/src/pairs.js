// Four-lane practice builds. Both choices have the same captain, guest draw
// slot, stance, purchased device pool and total spend. No shop RNG is used.
(function(root) {
  'use strict';
  const R = (root.ArcRules || require('./rules.js')).four;
  const T = root.ArcRig || require('./rig.js');
  // Purchases replace card IDs in place, exactly as in the caravan market.
  const examples = [
    {deck:0, stance:0, start:'XX40XXXX',
      fit:['赤羽 · 星火重奏','884305XX',[[12,1],[11,14],[4,15],[7,13]],
        '先连起卫士、风铃和乐师。第 5 手起，凑齐四连再下星轨，让共鸣被动再响一次。'],
      miss:['赤羽 · 孤铃','34XX0588',[[12,1],[9,16],[10,18],[5,22]],
        '换走卫士和风铃，鸣铃旁又空了一路。星轨仍能重奏，可重复的共鸣被动更少。']},
    {deck:1, stance:1, start:'XX43XXXX',
      fit:['星轨 · 四路反攻','774329XX',[[16,2],[13,8],[12,6],[21,20]],
        '把普通牌连到不同路线。第 5 手起，在落后路下白狮，让有普通连阵成员的路线一起反击。'],
      miss:['星轨 · 断桥','34XX2977',[[16,2],[9,19],[10,23],[15,22]],
        '用单次削弱换掉三位普通共鸣伙伴。精良牌能连阵，却不能单独帮白狮点亮一路。']},
    {deck:2, stance:1, start:'XXXX26XX',
      fit:['白狮 · 追风突围','XX403526',[[23,0],[19,14],[12,6],[22,8]],
        '先用机甲和穿刺牌留出中轴落点。第 5 手起，赤羽一手反夺两格敌方空地，整片连阵每张 +6。'],
      miss:['白狮 · 短锋','34XX0526',[[23,0],[3,16],[11,7],[21,13]],
        '换走三张穿刺牌后，赤羽难找到能反夺两格的位置。只占中立地不会触发追风令。']}
  ];

  function pair(index,good=true) {
    if (!Number.isInteger(index) || !examples[index] || typeof good!=='boolean') {
      throw Error('请选择有效的演练阵容');
    }
    const {deck,stance,start,fit,miss}=examples[index];
    const [name,rig,buys,tip]=good?fit:miss;
    const roster=R.decks[deck].cards.slice();
    // Cost excludes the free starter kit, rerolls and random discounts.
    let cost=0;
    for (const [old,id] of buys) {
      roster[roster.indexOf(old)]=id;
      cost += [2,4,6][R.tier(id)];
    }
    for (const id of new Set(rig)) {
      if (id!=='X' && !start.includes(id)) cost+=T.parts[id].cost;
    }
    return {deck,roster,stance,rig,cost,name,tip};
  }
  const api=Object.freeze({pair,count:examples.length});
  root.ArcPairs=api;
  if (typeof module!=='undefined'&&module.exports) module.exports=api;
})(globalThis);