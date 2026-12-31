// Four-lane expedition only. Choices derive from the arrival, not the shop or battle RNG.
(function (root) {
  'use strict';
  const F = (root.ArcRules || require('./rules.js')).four;
  const T = root.ArcRig || require('./rig.js');
  const tier = id => ['普通', '精良', '英雄'][F.tier(id)];
  const names = id => F.cards[id].name;
  const cost = [2, 4, 6];
  const traders = [
    {name: '风门驿站', desc: '擅长抢占中轴，带穿刺和跨路突袭的兵种。', cards: [6, 4, 7, 11, 8, 14, 22]},
    {name: '星弦乐坊', desc: '擅长连阵，优先招揽能反复共鸣的伙伴。', cards: [9, 10, 15, 13, 14, 16, 17]},
    {name: '夜猎行会', desc: '专门猎杀高战力敌军，兼有近身压制和全场削弱。', cards: [5, 18, 23, 19, 20, 22, 8]}
  ];
  const deals = [
    '同站买普通牌和副英雄，返 2 金。', '同站买普通牌和精良牌，返 2 金。', '狩猎获胜后买精良牌，返 2 金。'
  ];
  // One payback per stop. Record paid purchases, never a gifted card or a trophy.
  function refund(m, item) {
    if (!item || !item.cost || m.paidBack) return false;
    const tiers = new Set([...m.purchases, F.tier(item.id)]);
    return m.trader === 0 ? tiers.has(0) && tiers.has(2) :
      m.trader === 1 ? tiers.has(0) && tiers.has(1) : !!m.prey && tiers.has(1);
  }
  const counters = [
    {cards: [6, 11, 21], hint: '对赤羽 · 从侧翼穿插，或借密集敌阵反攻。'},
    {cards: [19, 20, 23], hint: '对星轨 · 留至后半局，削弱聚集的强敌。'},
    {cards: [9, 13, 14], hint: '对白狮 · 靠反复共鸣抵消削弱。'}
  ];
  // Each hunt scales its own loadout. The displayed creature is always in its pack.
  const packs = [
    {name: '逐风狮鹫', face: 7, deck: 0, desc: '中路俯冲抢地，抢先占住第二列，别让它连过两线。',
      roster: [0,7,3,4,6,8,11,12,14,18,21,22], rigs: ['XX1X0XXX','XX4012XX','1240X39X']},
    {name: '镜湖灵狐', face: 14, deck: 1, desc: '连成四张后灵狐会持续变强，优先切开它的两条中路。',
      roster: [1,14,8,9,10,12,13,15,16,17,4,6], rigs: ['XXXX35XX','X143X5XX','8843X59X']},
    {name: '噬月狼群', face: 22, deck: 2, desc: '专挑战力最高的猎物，分散火力能削减月刃的收益。',
      roster: [2,22,5,8,17,18,19,20,21,23,3,4], rigs: ['XXXX26XX','X126XX9X','X126774X']},
    {name: '冻土巨像', face: 18, deck: 2, desc: '霜城压制中上路，避开正面，从边路合围。',
      roster: [2,18,6,7,9,11,12,15,16,20,21,23], rigs: ['XX77XXXX','X177X2XX','9177X288']}
  ];

  // A separate deterministic stream for each decision keeps a shop refresh from rerolling a hunt.
  function drawFrom(j, stream) {
    let n = (j.seed ^ Math.imul(j.stage, 0x9e3779b1) ^ Math.imul(stream, 0x85ebca6b)) >>> 0;
    return list => {
      n = (n + 0x6d2b79f5) >>> 0;
      let t = Math.imul(n ^ (n >>> 15), 1 | n);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return list[Math.floor(((t ^ (t >>> 14)) >>> 0) * list.length / 4294967296)];
    };
  }
  // Draw without replacement. Rebuild the short itinerary from the seed so
  // reloading an arrival never needs to serialize a separate random cursor.
  function itinerary(j, count, stream) {
    const pick = drawFrom({...j, stage: 1}, stream);
    const order = [];
    while (order.length < 7) {
      const bag = Array.from({length: count}, (_, i) => i);
      while (bag.length) {
        const item = pick(bag.filter(i => i !== order.at(-1)));
        order.push(item);
        bag.splice(bag.indexOf(item), 1);
      }
    }
    return order;
  }

  function stock(j, m) {
    const pick = drawFrom(j, 100 + m.refreshes);
    const store = traders[m.trader], threat = counters[j.foe];
    const kept = m.offers.filter(x => x.loot);
    const previous = m.offers.map(x => x.id);
    let available = F.cards.map(c => c.id).filter(id => !j.roster.includes(id) &&
      !kept.some(x => x.id === id) && (m.route || id !== m.monster.drop));
    const select = (list, target = []) => {
      const preferred = list.filter(i => target.includes(i));
      const pool = preferred.length ? preferred : list;
      const fresh = pool.filter(i => !previous.includes(i));
      const id = pick(fresh.length ? fresh : pool);
      available.splice(available.indexOf(id), 1);
      return id;
    };
    const offer = (id, hint) => {
      const rank = F.tier(id);
      return {id, tier: tier(id), cost: m.discount && rank > 0 ? 2 : cost[rank], hint};
    };
    const hero = select(available.filter(i => F.tier(i) === 2));
    available = available.filter(i => F.tier(i) !== 2);
    const buddy = F.mercenaries[hero];
    const commons = available.filter(i => F.tier(i) === 0);
    const basic = select(commons, commons.some(id => buddy.partners.includes(id)) ? buddy.partners : store.cards);
    const fine = available.filter(i => F.tier(i) === 1);
    const featured = select(fine.length ? fine : available, store.cards);
    // The vice-hero may already be fixed. A paid refresh must still change stock.
    const repeat = [hero, basic, featured].every(id => previous.includes(id));
    const answer = select(repeat ? available.filter(i => !previous.includes(i)) : available, threat.cards);
    return [...kept, offer(basic, buddy.partners.includes(basic) ? '配合' + names(hero) + ' · ' + buddy.name : '普通支援'),
      offer(featured, store.name + '推荐'), offer(answer, threat.cards.includes(answer) ? threat.hint : '跨阵招募'),
      offer(hero, '副英雄 · ' + buddy.name)];
  }

  function encounter(j) {
    const pick = drawFrom(j, 12);
    const group = packs[itinerary(j, packs.length, 13)[j.stage - 1]];
    const roster = group.roster.slice();
    const possible = id => id >= 3 && !j.roster.includes(id);
    let drop = group.face;
    if (!possible(drop)) drop = pick(roster.filter(possible));
    if (drop === undefined) {
      // A matching player build may already own every specialist in the enemy pack.
      drop = pick(F.cards.map(c => c.id).filter(possible));
      roster[roster.length - 1] = drop;
    }
    return {name: group.name, desc: group.desc, face: group.face, deck: group.deck, roster,
      rig: group.rigs[j.stage < 3 ? 0 : j.stage < 6 ? 1 : 2], seed: j.patrolSeed, drop};
  }

  function incident(j, m) {
    const pick = drawFrom(j, 23);
    const owned = size => j.owned.filter(id => T.parts[id].size === size);
    const missing = size => T.parts.filter(p => p.size === size && !j.owned.includes(p.id)).map(p => p.id);
    const scene = (type, name, desc, reason = '', extra = {}) => ({type, name, desc, enabled: !reason, reason, ...extra});
    const order = itinerary(j, 7, 24);
    // Move deferred wages off the last stop and repair off the full-health start.
    if (j.cup && order[2] === 0) [order[2], order[3]] = [order[3], order[2]];
    if (order[6] === 0) [order[5], order[6]] = [order[6], order[5]];
    if (order[0] === 3) [order[0], order[1]] = [order[1], order[0]];
    switch (order[j.stage - 1]) {
      case 0: return scene('deposit', '远洋押运', '本站没有收入，到下一站时额外领取 7 金。');
      case 1: return scene('discount', '赤焰契约', '消耗 1 耐久。本站精良牌和副英雄均只需 2 金，刷新后仍有效。',
        j.hp > 1 ? '' : '至少需要 2 耐久');
      case 2: {
        const give = pick(owned(1)), take = pick(missing(2));
        const reason = give === undefined ? '需要一件小型装置' : take === undefined ? '已集齐大型装置' : '';
        return scene('exchange', '巨械拆装场', reason ? '交出一件小型装置换取一件大型装置。' :
          '交出' + T.parts[give].name + '，换取大型装置' + T.parts[take].name + '。', reason, {give, take});
      }
      case 3: return scene('repair', '返航船坞', '支付 2 金恢复 1 耐久。', j.hp >= (j.cup ? 3 : 4) ? '耐久已满' : j.gold < 2 ? '需要 2 金' : '');
      case 4: {
        const take = pick(missing(1));
        return scene('salvage', '坠舰残骸', take === undefined ? '回收一件小型装置。' :
          '免费回收小型装置' + T.parts[take].name + '。', take === undefined ? '已集齐小型装置' : '', {take});
      }
      case 5: {
        const id = m.offers[1].id;
        return scene('sponsor', '旅团引荐', '本站免费招募' + names(id) + '，刷新货架后失效。', '', {id});
      }
      default: {
        const give = pick(j.owned);
        const pay = T.parts[give]?.size === 2 ? 9 : 7;
        return scene('sale', '紧急征购', give === undefined ? '出售一件装置。' :
          '售出' + T.parts[give].name + '，获得 ' + pay + ' 金。', give === undefined ? '没有可出售的装置' : '', {give, pay});
      }
    }
  }
  function live(j) {
    return !!((j?.four || j?.cup) && j.marketRun && j.hp > 0 && j.stage >= 1 && j.stage <= 7 && j.history.length === j.stage - 1);
  }
  function open(j) {
    if (!live(j)) return null;
    if (j.market?.stage === j.stage) return j.market;
    const trader = itinerary(j, traders.length, 3)[j.stage - 1], {name, desc} = traders[trader];
    const m = {stage: j.stage, trader, name, desc, deal: deals[trader], purchases: [], route: '', message: '', refreshes: 0, offers: []};
    m.monster = encounter(j);
    m.offers = stock(j, m);
    m.event = incident(j, m);
    j.market = m;
    return m;
  }
  function active(j, chosen) {
    return live(j) && j.market?.stage === j.stage && !!j.market.route === chosen ? j.market : null;
  }
  function trade(j) {
    const m = active(j, false);
    if (!m) return false;
    j.gold += j.trade;
    m.route = 'trade';
    m.message = '护送商船，获得 ' + j.trade + ' 金。';
    return true;
  }
  function hunt(j, winner) {
    const m = active(j, false);
    if (!m || ![-1, 0, 1].includes(winner)) return false;
    const id = m.monster.drop;
    m.route = 'hunt';
    j.gold += winner === 1 ? 1 : 2;
    if (winner === 0) {
      m.prey = true;
      m.offers.unshift({id, tier: tier(id), cost: 0, loot: true, hint: m.monster.name + '战利品'});
      m.message = '狩猎成功，获得 2 金。' + names(id) + '可免费入队或折换 2 金。';
    } else m.message = winner === 1 ? '狩猎失利，获得 1 金。' : '双方撤退，获得 2 金。';
    return true;
  }
  function event(j) {
    const m = active(j, false);
    if (!m || !m.event.enabled) return false;
    const e = m.event;
    if (e.give !== undefined && !j.owned.includes(e.give)) return false;
    switch (e.type) {
      case 'deposit': j.deposit = true; break;
      case 'discount':
        if (j.hp <= 1) return false;
        j.hp--;
        m.discount = true;
        m.offers.forEach(o => { o.cost = 2; });
        break;
      case 'repair':
        if (j.hp >= (j.cup ? 3 : 4) || j.gold < 2) return false;
        j.gold -= 2;
        j.hp++;
        break;
      case 'sponsor': m.offers.find(o => o.id === e.id).cost = 0; break;
      case 'salvage':
      case 'exchange':
      case 'sale': {
        const V = root.ArcVoyage || require('./voyage.js');
        if (e.take !== undefined && j.owned.includes(e.take)) return false;
        if (e.give !== undefined) {
          j.owned = j.owned.filter(id => id !== e.give);
          j.rig = j.rig.replaceAll(String(e.give), 'X');
        }
        if (e.take !== undefined) V.acquire(j, e.take);
        if (e.pay) j.gold += e.pay;
        break;
      }
      default: return false;
    }
    m.route = 'event';
    m.message = e.name + ' · ' + e.desc;
    return true;
  }
  function buy(j, id, out) {
    const m = active(j, true);
    const item = m && m.offers.find(o => o.id === id);
    if (!item || out === j.deck || j.gold < item.cost || !j.roster.includes(out)) return false;
    const next = j.roster.map(card => card === out ? id : card);
    if (!F.validRoster(j.deck, next)) return false;
    j.gold -= item.cost;
    const rebate = refund(m, item);
    if (item.cost) m.purchases.push(F.tier(item.id));
    if (rebate) {
      j.gold += 2;
      m.paidBack = true;
    }
    j.roster = next;
    if (j.cup && j.legacy === out) j.legacy = -1;
    m.offers = m.offers.filter(o => o.id !== id);
    m.message = names(id) + '替换' + names(out) + (item.cost ? '，花费 ' + item.cost + ' 金。' : '，免费入队。') + (rebate ? '商人返还 2 金。' : '');
    return true;
  }
  function cash(j) {
    const m = active(j, true);
    if (!m || !m.offers.some(o => o.loot)) return false;
    j.gold += 2;
    m.offers = m.offers.filter(o => !o.loot);
    m.message = '战利品已折换 2 金。';
    return true;
  }
  function refresh(j) {
    const m = active(j, true);
    if (!m || j.gold < 1) return false;
    j.gold--;
    m.refreshes++;
    m.offers = stock(j, m);
    m.message = '更换货架，花费 1 金。';
    return true;
  }
  const api = Object.freeze({open, tier, trade, hunt, event, buy, cash, refresh, refund});
  root.ArcMarket = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
