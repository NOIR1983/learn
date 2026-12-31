// 经典三路、四路和系列赛三路分别构建，旧战码不会因新赛制改变。
(function (root, buildRules) {
  'use strict';
  let trail3, trail4;
  const api = Object.freeze({
    ...buildRules(root, 'classic'), four: buildRules(root, 'four'), series: buildRules(root, 'series'),
    get trail3() { return trail3 ||= buildRules(root, 'trail3'); },
    get trail4() { return trail4 ||= buildRules(root, 'trail4'); }
  });
  root.ArcRules = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis, function buildRules(root, mode) {
  'use strict';
  const trail = mode === 'trail3' || mode === 'trail4';
  const four = mode === 'four' || mode === 'trail4', series = mode === 'series' || mode === 'trail3';
  const modern = four || series;
  const frontier = trail && (root.ArcFrontier || require('./frontier.js'));
  const forge = () => root.ArcForge || require('./forge.js');

  const W = four ? 5 : 6, H = four ? 4 : 3, N = W * H;
  const CRYSTALS = four ? [7, 12] : [8, 9];
  const CRYSTAL_BONUS = 3;
  const ROW_BONUS = 6;
  const HAND = 4;
  const range = {
    wedge: [[1, 0], [1, -1], [1, 1]],
    pierce: [[1, 0], [2, 0]],
    spread: [[1, 0], [0, -1], [0, 1]],
    leap: [[1, 0], [2, -1], [2, 1]],
    one: [[1, 0]],
  };
  const cards = [
    ['赤羽剑姬', 6, 'wedge',  '每夺取 1 格敌方空地，自身 +4。'],
    ['星轨术师', 4, 'spread', '所在连阵全员 +2。'],
    ['白狮将军', 8, 'spread', '同路全体友军 +3，含自身。'],
    ['疾风隼',   4, 'pierce', '落在敌方半场时，自身 +5。'],
    ['苍狼骑兵', 5, 'wedge',  '每占领 1 格新地，自身 +2。'],
    ['火枪斥候', 5, 'pierce', '同路前方最近的敌军 −5。'],
    ['破阵机甲', 7, 'leap',   '每有 1 张相邻敌军，自身 +4。'],
    ['黄金狮鹫', 7, 'wedge',  '落在中路时，自身 +5。'],
    ['雷翼龙',   8, 'wedge',  '每当共鸣，同路最强敌军 −2。'],
    ['熔炉卫士', 7, 'spread', '每当共鸣，自身额外 +2。'],
    ['风铃妖精', 4, 'wedge',  '每当共鸣，新登场的友军 +2。'],
    ['天际信使', 5, 'pierce', '落在上路或下路时，自身 +4。'],
    ['白塔祭司', 5, 'wedge',  '同列全体友军 +3，含自身。'],
    ['绯晶凤凰', 5, 'one',    '连阵达到 4 张时，入场让连阵全员 +4。'],
    ['星灯灵狐', 5, 'pierce', '每当共鸣，连阵已有 4 张时自身额外 +4。'],
    ['雷鸣乐师', 4, 'wedge',  '每当共鸣，同路其他友军 +2。'],
    ['辉光魔偶', 4, 'spread', '入场追加连阵中最强其他友军一半战力，向下取整。'],
    ['紫电魔女', 5, 'wedge',  '每当共鸣，全场最强敌军 −2。'],
    ['冰晶巨像', 9, 'wedge',  '同路已有敌军时，自身 +5。'],
    ['夜幕刺客', 6, 'pierce', '全场最强敌军战力减半，向上取整。'],
    ['凛冬女王', 6, 'wedge',  '全场敌军 −2。'],
    ['黑曜重骑', 8, 'pierce', '同路每有 1 张敌军，自身 +3。'],
    ['月蚀魔狼', 6, 'wedge',  '从同路最强敌军吸收至多 6 点战力。'],
    ['虚空魔眼', 6, 'spread', '所有相邻敌军 −7。']
  ].map(([name, power, shape, desc], id) => ({ id, name, power, desc, range: range[shape] }));

  if (trail) cards.push(...frontier.cards);
  const decks = [
    {
      name: '赤羽突袭', leader: '赤羽剑姬', portrait: 0, skill: '破风',
      desc: '越过前线，切断敌方的落点。',
      skillDesc: modern ? '额外夺取本路及相邻路线前方一列的空格。' : '额外夺取出牌位置前方紧邻一整列的空格。',
      cards: [0, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 17]
    },
    {
      name: '星轨共鸣', leader: '星轨术师', portrait: 1, skill: '星潮',
      desc: '连接友军，蓄力爆发高分连锁。',
      skillDesc: '所在连阵每张牌加上连阵总张数，含新牌。',
      cards: [1, 3, 9, 10, 11, 12, 13, 14, 15, 16, 17, 21]
    },
    {
      name: '白狮禁卫', leader: '白狮将军', portrait: 2, skill: '霜降',
      desc: '压低敌方战力，逆转关键战线。',
      skillDesc: modern ? '额外夺取正前方第 2 格空地。同路敌军各 −5，无敌军时改为新牌 +5。' : '同路敌军各 −5，无敌军时改为新牌 +5。',
      cards: [2, 3, 9, 10, 11, 12, 18, 19, 20, 21, 22, 23]
    }
  ];

  // 装备跟随领袖，不改公用牌表。按规则阶段触发，不受购买顺序影响。
  const items = [
    ['飞羽靴',   6, '首张牌额外占领正前方第 2 格空地，与原范围重合时不延伸。'],
    ['赤铜战旗', 4, '每夺取 1 格敌方空地，新牌 +3。'],
    ['边境长枪', 4, '落在敌方半场时，新牌 +6。'],
    ['共鸣铃',   6, '每张触发共鸣的旧友军额外 +1。'],
    ['星砂戒',   5, '每有 1 张友军共鸣，新牌 +1。'],
    ['白塔棱镜', 4, '发动领袖技能时，连阵全员 +2。'],
    ['夜蚀吊坠', 4, '本手每实际削弱 1 张不同敌军，新牌 +4。'],
    ['玄铁战甲', 6, '己方每张牌每次受到的削弱减少 1 点。'],
    ['魔晶罗盘', 3, '在魔晶格部署时，新牌额外 +6。']
  ].map(([name, cost, desc], id) => ({ id, name, desc, cost }));

  const all = Array.from({ length: N }, (_, i) => i);
  const row = i => Math.floor(i / W);
  const col = i => i % W;
  const middle = i => row(i) > 0 && row(i) < H - 1;
  const inEnemyHalf = (i, p) => p ? col(i) < Math.floor(W / 2) : col(i) >= Math.ceil(W / 2);
  const truce = s => modern && s.moves < 4;
  const home = (cell, p) => p ? col(cell) >= W - 2 : col(cell) < 2;
  const valid = (n, max) => Number.isInteger(n) && n >= 0 && n < max;

  // 始终先检查行列边界，避免一行末尾与下一行开头穿越相连。
  function at(cell, dx, dy, side) {
    const x = col(cell) + (side ? -dx : dx), y = row(cell) + dy;
    return x < 0 || x >= W || y < 0 || y >= H ? -1 : y * W + x;
  }
  // 同时触发按本方视角处理。交换双方并镜像棋盘，整条事件序列也应镜像。
  const order = [all, all.map(i => row(i) * W + (W - 1 - col(i)))];
  const adjacent = [0, 1].map(owner => all.map(i => [[0, -1], [0, 1], [-1, 0], [1, 0]]
    .map(([dx, dy]) => at(i, dx, dy, owner)).filter(c => c !== -1)));

  // BFS 只通过实牌传播，一张旧牌只入队一次。额外重奏不重复计入悬赏。
  function group(s, cell) {
    const unit = s.board[cell];
    if (!unit) return [];
    const queue = [cell];
    let seen = 1 << cell;
    for (let i = 0; i < queue.length; i++) {
      for (const other of adjacent[unit.owner][queue[i]]) {
        if (seen & (1 << other) || s.board[other]?.owner !== unit.owner) continue;
        queue.push(other);
        seen |= 1 << other;
      }
    }
    return queue;
  }

  function targets(id, cell, side, skill = false, deck = -1) {
    const offsets = cards[id].range;
    const result = [];
    for (const [dx, dy] of offsets) {
      const c = at(cell, dx, dy, side);
      if (c !== -1) result.push(c);
    }
    if (skill && deck === 0) {
      for (let y = 0; y < H; y++) {
        if (modern && Math.abs(y - row(cell)) > 1) continue;
        const c = at(cell, 1, y - row(cell), side);
        if (c !== -1 && !result.includes(c)) result.push(c);
      }
    } else if (modern && skill && deck === 2) {
      const c = at(cell, 2, 0, side);
      if (c !== -1 && !result.includes(c)) result.push(c);
    }
    return result;
  }

  function equipped(s, owner, id) {
    return s.gear?.[owner]?.includes(id) ?? false;
  }

  function footprint(s, action) {
    if (action.pass) return [];
    const p = s.turn;
    const cells = targets(s.hands[p][action.slot], action.cell, p, action.skill, s.decks[p]);
    if (equipped(s, p, 0) && !s.board.some(u => u?.owner === p)) {
      const c = at(action.cell, 2, 0, p);
      if (c !== -1 && !cells.includes(c)) cells.push(c);
    }
    // 保护期连穿刺和飞羽靴也只能触及己方半场。预览和执行共用此范围。
    return truce(s) ? cells.filter(i => home(i, p)) : cells;
  }

  // 品质仅影响招募和协同条件，不给任何卡牌直接加战力。
  const fine = [8, 13, 14, 16, 17, 19, 20, 22];
  function tier(id) {
    if (!valid(id, cards.length)) return -1;
    return id < decks.length ? 2 : (id >= 110 || (id >= 44 && id < 60) || fine.includes(id)) ? 1 : 0;
  }
  const passive = id => [8,9,10,14,15,17,29,31,40,46,48,52].includes(id) || cards[id]?.phase === 'echo';
  const mercenaries = [
    {id: 0, name: '追风令', partners: [4, 6, 7],
      desc: '第 5 手起登场，本手每夺取 1 格敌方空地，连阵全员 +3。含风翼，最多计 2 格。'},
    {id: 1, name: '重奏', partners: [9, 10, 15],
      desc: '第 5 手起登场，连阵达 4 张时，阵中普通和精良旧牌各再共鸣一次，含共鸣被动。'},
    {id: 2, name: '反攻', partners: [5, 18, 23],
      desc: '第 5 手起，在落子前战力落后的路线登场。连阵里有普通牌的每条路线，最弱友军 +6，最强敌军 −6。'}
  ];
  function mercenary(deck, roster) {
    if (!modern || !valid(deck, decks.length) || !Array.isArray(roster)) return -1;
    return roster.find(id => tier(id) === 2 && id !== deck) ?? -1;
  }

  // 公开原始牌序只描述构筑，实战手牌和未抽牌堆是另外两份私有数据。
  function validRoster(deck, roster) {
    if (!valid(deck, decks.length) || !Array.isArray(roster) || roster.length !== 12) return false;
    const seen = new Set();
    let guests = 0;
    for (let i = 0; i < roster.length; i++) {
      const id = Object.getOwnPropertyDescriptor(roster, i)?.value;
      if (!valid(id, cards.length) || Object.is(id, -0) || seen.has(id)) return false;
      if (id < decks.length && id !== deck && (!modern || ++guests > 1)) return false;
      seen.add(id);
    }
    return seen.has(deck);
  }

  // 每行各两个槽。7、8 占据同行两个槽，同一装置只能出现一次。
  function validRig(rig) {
    if (trail) return forge().validRig(rig, four);
    const format = four ? /^[0-9X]{8}$/ : series ? /^[0-9X]{6}$/ : /^[0-8X]{6}$/;
    if (typeof rig !== 'string' || !format.test(rig)) return false;
    const used = new Set();
    for (let i = 0; i < rig.length; i++) {
      const id = rig[i];
      if (id === 'X') continue;
      if (used.has(id)) return false;
      used.add(id);
      if (id === '7' || id === '8') {
        if (i % 2 || rig[i + 1] !== id) return false;
        i++;
      }
    }
    return true;
  }

  // 系列赛标记只描述入场效果。支付、退场和轮休由赛制模块决定。
  function entrantPair(ids) {
    if (!Array.isArray(ids) || ids.length !== 2) throw Error('传承或燃魂配置无效');
    return [0,1].map(p => {
      const id = Object.getOwnPropertyDescriptor(ids, p)?.value;
      if (id !== -1 && (!valid(id, cards.length) || Object.is(id, -0))) throw Error('传承或燃魂卡号无效');
      return id;
    });
  }

  function expedition(rigs, rosters, talents = [[], []], vows = [null, null], supplies = [-1, -1]) {
    const pair = a => Array.isArray(a) && a.length === 2;
    if (!pair(talents) || !pair(vows)) throw Error('远征技能或约战配置无效');
    if (!pair(supplies)) throw Error('双方道具配置无效');
    const result = {trail:true, talents:[], vows:[], supplies:[]};
    const module = forge();
    for (const p of [0,1]) {
      const chosen = talents[p], vow = vows[p];
      const supply = Object.getOwnPropertyDescriptor(supplies,p)?.value;
      if (supply !== -1 && (!valid(supply, 64) || Object.is(supply, -0))) throw Error('道具编号无效');
      result.supplies.push(supply);
      if (!module.validTalents(chosen)) throw Error('技能最多三项，不可重复');
      if (!module.validVow(vow, rigs[p]) ||
          (vow && (tier(vow.card) !== 0 || !rosters[p].includes(vow.card)))) {
        throw Error('约战需要本局普通队员和可蓄力装置');
      }
      result.talents.push(chosen.slice());
      result.vows.push(vow === null ? null : {card: vow.card, slot: vow.slot});
    }
    return result;
  }

  // 只有开局洗牌消耗局内随机源。换牌顺序由原手牌位置决定。
  function create({seed = 1, decks: choice = [0, 1], first = 0, gear = [[], []],
                   reverseDeal = false, rosters: lists = [null, null], rigs = [null, null], kept, legacy, burn, talents, vows, supplies, styles, reply=true, portFlow=true} = {}) {
    if (typeof reverseDeal !== 'boolean' || !Number.isSafeInteger(seed) ||
        !valid(first, 2) || !Array.isArray(choice) ||
        choice.length !== 2 || !valid(choice[0], decks.length) || !valid(choice[1], decks.length)) {
      throw Error('对局配置无效');
    }
    if (!Array.isArray(gear) || gear.length !== 2 || ![...gear].every(g =>
      Array.isArray(g) && g.length <= 3 && new Set(g).size === g.length &&
      [...g].every(id => valid(id, items.length)))) {
      throw Error('每位领袖最多装备三件不同的有效装备');
    }
    if (!Array.isArray(rigs) || rigs.length !== 2 ||
        ![0, 1].every(p => rigs[p] === null || validRig(rigs[p]))) {
      throw Error('魔导装置摆位无效');
    }
    if (!Array.isArray(lists) || lists.length !== 2) throw Error('对局应配置双方的牌组');
    const rosters = choice.map((deck, p) => {
      const list = lists[p];
      if (list === null) return decks[deck].cards.slice();
      if (!validRoster(deck, list)) throw Error(modern
        ? '牌组需含本命领袖，共 12 张不同卡，最多 1 位副英雄'
        : '牌组需要本阵领袖和 11 张不同的非领袖卡');
      return Array.from({length: 12}, (_, i) => list[i]);
    });
    if (trail && four && styles!==undefined) {
      if (!Array.isArray(styles)||styles.length!==2||typeof reply!=='boolean'||typeof portFlow!=='boolean'||
          ![0,1].every(i=>{const v=Object.getOwnPropertyDescriptor(styles,i)?.value;return v===-1||valid(v,4)})) throw Error('四路流派无效');
    }
    if (trail) rigs = rigs.map(rig => rig ?? 'X'.repeat(H * 2));
    let z = seed >>> 0;
    function shuffle(source) {
      const pile = source.slice();
      for (let i = pile.length - 1; i > 0; i--) {
        z = (z + 0x6D2B79F5) >>> 0;
        let t = Math.imul(z ^ (z >>> 15), 1 | z);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
        const j = Math.floor(((t ^ (t >>> 14)) >>> 0) * (i + 1) / 4294967296);
        [pile[i], pile[j]] = [pile[j], pile[i]];
      }
      return pile;
    }
    // 对调座位时仍按原领袖次序发牌。牌堆、手牌与所有真实状态仍按座位索引。
    const piles = [[], []];
    for (const side of reverseDeal ? [1, 0] : [0, 1]) {
      piles[side] = shuffle(rosters[side]);
    }
    // 先完成双方洗牌，再把上盘留牌移到第一格。其余 11 张的相对顺序及对手发牌不变。
    if (modern && kept !== undefined) {
      if (!Array.isArray(kept) || kept.length !== 2) throw Error('双方留牌配置无效');
      for (const p of [0, 1]) {
        const id = Object.getOwnPropertyDescriptor(kept, p)?.value;
        if (id === -1) continue;
        const pos = piles[p].indexOf(id);
        if (pos < 0 || Object.is(id, -0)) throw Error('留牌不在本盘牌组');
        if (pos > 0) piles[p].unshift(piles[p].splice(pos, 1)[0]);
      }
    }
    return {
      ...(series ? {series: true} : {}),
      ...(trail ? expedition(rigs, rosters, talents, vows, supplies) : {}),
      ...(trail && four && styles!==undefined ? {styles:styles.slice(),marks:[0,0],reply} : {}),
      // Each bit represents a source lane. It resets between battles, including BO3 rounds.
      ...(trail && four && portFlow && styles && [0,1].some(p=>choice[p]===1 && styles[p]===3)
        ? {ports:[0,0]} : {}),
      ...(modern && kept !== undefined ? {kept: kept.slice()} : {}),
      ...(modern && legacy !== undefined ? {legacy: entrantPair(legacy)} : {}),
      ...(modern && burn !== undefined ? {burn: entrantPair(burn)} : {}),
      seed, turn: first, gear: gear.map(g => g.slice()), decks: choice.slice(), used: [false, false], swapped: [false, false],
      board: Array(N).fill(null), land: all.map(i => col(i) === 0 ? 0 : col(i) === W - 1 ? 1 : -1),
      hands: piles.map(p => p.splice(0, HAND)), piles, rosters,
      rigs: rigs.slice(), charges: [Array(H * 2).fill(0), Array(H * 2).fill(0)],
      moves: 0, passes: 0, over: false, winner: -1
    };
  }

  function copy(s) {
    return { ...s, gear: [0, 1].map(p => s.gear?.[p]?.slice() ?? []), decks: s.decks.slice(), used: s.used.slice(), swapped: s.swapped.slice(),
      rigs: s.rigs?.slice() ?? [null, null],
      ...(trail && four && s.styles ? {styles:s.styles.slice(),marks:s.marks.slice()} : {}),
      ...(trail && four && s.ports ? {ports:s.ports.slice()} : {}),
      ...(trail ? {trail: true, talents: s.talents.map(a => a.slice()), vows: s.vows.map(v => v && {...v}),
        supplies: s.supplies?.slice() ?? [-1, -1]} : {}),
      ...(modern && s.kept ? {kept: s.kept.slice()} : {}),
      ...(modern && s.legacy ? {legacy: s.legacy.slice()} : {}),
      ...(modern && s.burn ? {burn: s.burn.slice()} : {}),
      charges: [0, 1].map(p => s.charges?.[p]?.slice() ?? Array(H * 2).fill(0)),
      rosters: s.decks.map((deck, p) => (s.rosters?.[p] ?? decks[deck].cards).slice()),
      board: s.board.map(u => u && {...u}), land: s.land.slice(),
      hands: s.hands.map(h => h.slice()), piles: s.piles.map(p => p.slice()) };
  }

  function swap(s, owner, slots) {
    if (!valid(owner, 2) || s.moves !== 0 || s.over || s.swapped[owner] ||
        !Array.isArray(slots) || slots.length > s.piles[owner].length ||
        new Set(slots).size !== slots.length || ![...slots].every(i => valid(i, s.hands[owner].length))) {
      throw Error('开局换牌无效');
    }
    const next = copy(s), pile = next.piles[owner], hand = next.hands[owner];
    for (const i of slots.slice().sort((a, b) => a - b)) {
      pile.push(hand[i]);
      hand[i] = pile.shift();
    }
    next.swapped[owner] = true;
    return next;
  }

  function open(s, p, cell) {
    return s.land[cell] === p && !s.board[cell] && (!series || !truce(s) || home(cell, p));
  }
  function canPlay(s, p) {
    return s.hands[p].length > 0 && all.some(c => open(s, p, c));
  }
  function legal(s) {
    if (s.over) return [];
    const p = s.turn, actions = [];
    for (const cell of all) {
      if (!open(s, p, cell)) continue;
      for (let slot = 0; slot < s.hands[p].length; slot++) {
        actions.push({slot, cell, skill: false});
        if (!s.used[p] && !truce(s)) actions.push({slot, cell, skill: true});
      }
    }
    return actions.length ? actions : [{pass: true}];
  }

  function score(s) {
    const rows = [Array(H).fill(0), Array(H).fill(0)], total = [0, 0];
    for (const i of all) {
      const u = s.board[i];
      if (u) rows[u.owner][row(i)] += u.power;
    }
    for (let r = 0; r < H; r++) {
      total[0] += rows[0][r];
      total[1] += rows[1][r];
      if (rows[0][r] !== rows[1][r]) total[Number(rows[1][r] > rows[0][r])] += ROW_BONUS;
    }
    return {rows, total};
  }

  // 只比较入场前该路的战力，不计路线胜利奖励。前槽补能还要求本手夺地。
  function laneGap(s, cell) {
    const start = row(cell) * W;
    let gap = 0;
    for (let i = start; i < start + W; i++) {
      const u = s.board[i];
      if (u) gap += u.owner === s.turn ? -u.power : u.power;
    }
    return gap;
  }
  function counterReady(s, cell) {
    return modern && s.moves >= 8 && valid(cell, N) && laneGap(s, cell) >= 10;
  }

  function resolve(s, action, events) {
    const {slot, cell, skill} = action;
    const p = s.turn, deck = s.decks[p], board = s.board;
    const hand = s.hands[p], pile = s.piles[p];
    const terrain = footprint(s, action);
    const guarded = truce(s), counter = counterReady(s, cell);
    const beforeGap = s.styles ? laneGap(s,cell) : 0;
    const id = hand.splice(slot, 1)[0], card = cards[id];
    // 主动技永远属于本命。副英雄身份直接由公开牌组决定，无额外存档字段。
    const guest = modern && !guarded && id < decks.length && id !== deck && s.rosters[p].includes(id);
    const behind = ((guest && id === 2) || (trail && (id === 35 || id === 53))) && laneGap(s, cell) > 0;
    if (pile.length) hand.push(pile.shift());
    board[cell] = {id, owner: p, power: card.power};
    events.push({type: 'place', cell, owner: p, text: card.name, delta: card.power});
    if (modern && s.legacy?.[p] === id) change(cell, 3, '传承');
    if (modern && s.burn?.[p] === id) change(cell, 6, '燃魂');
    if (skill) {
      s.used[p] = true;
      events.push({type: 'skill', cell, owner: p, text: decks[deck].skill});
    }

    function gearEvent(item, i, delta = 0) {
      const owner = board[i]?.owner ?? p;
      events.push({type: 'gear', cell: i, owner, item, delta,
        text: items[item].name + (delta ? ' +' + delta : '')});
    }
    function gearBuff(item, i, amount) {
      if (amount && equipped(s, p, item)) {
        board[i].power += amount;
        gearEvent(item, i, amount);
      }
    }

    const standard = equipped(s, p, 0) ? targets(id, cell, p, skill, deck) : terrain;
    let gained = 0, taken = 0;
    for (const c of terrain) {
      if (board[c] || s.land[c] === p) continue;
      const stolen = s.land[c] === 1 - p;
      gained++;
      if (stolen) taken++;
      s.land[c] = p;
      if (!standard.includes(c)) gearEvent(0, c);
      events.push({type: 'land', cell: c, owner: p, text: stolen ? '夺取' : '展开', stolen});
    }

    const chain = group(s, cell), allied = i => board[i]?.owner === p;
    const enemy = i => !guarded && board[i]?.owner === 1 - p;
    const enemies = order[p].filter(enemy);
    const rivals = enemies.filter(i => row(i) === row(cell));
    // 多张最强牌并列时，按战线上到下、离我方本阵近到远选择。
    function strongest(list) {
      let pick = -1;
      for (const i of list) {
        if (pick === -1 || board[i].power > board[pick].power ||
          (board[i].power === board[pick].power && (row(i) < row(pick) ||
            (row(i) === row(pick) && (p ? i > pick : i < pick))))) pick = i;
      }
      return pick;
    }

    let weakened = 0;
    function change(i, amount, label, type) {
      if (i === -1 || !amount) return 0;
      const target = board[i];
      let delta = Math.max(1 - target.power, amount);
      if (delta < 0 && equipped(s, target.owner, 7)) {
        const blocked = Math.max(1 - target.power, amount + 1);
        if (blocked !== delta) gearEvent(7, i);
        delta = blocked;
      }
      if (delta < 0 && enemy(i)) weakened |= 1 << i;
      if (delta) {
        target.power += delta;
        events.push({type: type || (delta > 0 ? 'buff' : 'debuff'),
          cell: i, owner: target.owner, text: label + (delta > 0 ? ' +' : ' ') + delta, delta});
      }
      return delta;
    }
    const gain = amount => change(cell, amount, card.name);
    const empower = amount => chain.forEach(i => change(i, amount, card.name));

    if (CRYSTALS.includes(cell)) {
      change(cell, CRYSTAL_BONUS, '魔晶');
      gearBuff(8, cell, 6);
    }
    gearBuff(1, cell, taken * 3);
    if (inEnemyHalf(cell, p)) gearBuff(2, cell, 6);
    const near = adjacent[p][cell].filter(enemy);
    // 入场只执行一次。共鸣能力在其后的连阵扫描中由旧牌触发。
    switch (id) {
      case 0: gain(taken * 4); break;
      case 1: empower(2); break;
      case 2: order[p].filter(i => allied(i) && row(i) === row(cell)).forEach(i => change(i, 3, card.name)); break;
      case 3: if (inEnemyHalf(cell, p)) gain(5); break;
      case 4: gain(gained * 2); break;
      case 5: {
        for (let d = 1; d < W; d++) {
          const i = at(cell, d, 0, p);
          if (enemy(i)) { change(i, -5, card.name); break; }
        }
        break;
      }
      case 6: gain(near.length * 4); break;
      case 7: if (middle(cell)) gain(5); break;
      case 11: if (!middle(cell)) gain(4); break;
      case 12: order[p].filter(i => allied(i) && col(i) === col(cell)).forEach(i => change(i, 3, card.name)); break;
      case 13: if (chain.length >= 4) empower(4); break;
      case 16: {
        const best = strongest(chain.slice(1));
        if (best !== -1) gain(Math.floor(board[best].power / 2));
        break;
      }
      case 18: if (rivals.length) gain(5); break;
      case 19: {
        const best = strongest(enemies);
        if (best !== -1) change(best, -Math.floor(board[best].power / 2), card.name);
        break;
      }
      case 20: enemies.forEach(i => change(i, -2, card.name)); break;
      case 21: gain(rivals.length * 3); break;
      case 22: gain(-change(strongest(rivals), -6, card.name)); break;
      case 23: near.forEach(i => change(i, -7, card.name)); break;
    }

    const extra = trail && (id >= 24 || chain.some(i => board[i].id >= 24)) && frontier.effect({
      cell, id, p, chain, row, col, neighbors: adjacent[p][cell], board, land: s.land,
      charges: s.charges[p], rig: s.rigs[p], order: order[p], enemies, allied, events,
      taken, gained, behind, crystals: CRYSTALS, tier, strongest, change, W, H, deck, used: s.used,
      skill, enemyRig: s.rigs[1-p], enemyCharges: s.charges[1-p], talents: s.talents[p], passive, forge: forge()
    });
    if (extra) extra.enter();

    function resonate(i, echo = false) {
      const other = cards[board[i].id];
      change(i, 1, echo ? '重奏' : '共鸣', echo ? 'echo' : 'link');
      if (!echo) gearBuff(3, i, 1);
      switch (other.id) {
        case 8: change(strongest(enemies.filter(c => row(c) === row(i))), -2, other.name); break;
        case 9: change(i, 2, other.name); break;
        case 10: change(cell, 2, other.name); break;
        case 14: if (chain.length >= 4) change(i, 4, other.name); break;
        case 15: order[p].filter(c => c !== i && allied(c) && row(c) === row(i))
          .forEach(c => change(c, 2, other.name)); break;
        case 17: change(strongest(enemies), -2, other.name); break;
        default: if (other.id >= 24 && extra) extra.resonate(i);
      }
    }

    for (const i of chain.slice(1)) resonate(i);
    gearBuff(4, cell, chain.length - 1);
    if (skill && deck === 1) {
      chain.forEach(i => change(i, chain.length, decks[deck].skill));
    } else if (skill && deck === 2) {
      if (rivals.length) rivals.forEach(i => change(i, -5, decks[deck].skill));
      else change(cell, 5, decks[deck].skill);
    }
    if (skill && equipped(s, p, 5)) chain.forEach(i => gearBuff(5, i, 2));
    if (weakened && equipped(s, p, 6)) {
      const count = enemies.filter(i => weakened & (1 << i)).length;
      gearBuff(6, cell, count * 4);
    }
    if (s.rigs?.[p]) {
      const devices = trail ? forge() : (root.ArcRig || require('./rig.js'));
      devices.fire({s, p, cell, chain, taken, events, change, guarded, counter, order: order[p], tier, passive});
    } else if (s.rigs?.[1 - p]) {
      const devices = trail ? forge() : (root.ArcRig || require('./rig.js'));
      devices.drain(s, p, events);
    }
    if (extra) extra.finish();
    // Hand six belongs to the second player on a normal opening. Only the
    // original three units can benefit, before supply or route follow-ups.
    if (trail && four && s.reply && s.moves===5) {
      events.push({type:'reply',owner:p,cell,text:'后援 · '+chain.length+' 人',amount:chain.length*3});
      for(const i of chain)change(i,3,'后援');
    }
    if (trail && s.supplies[p] >= 0) {
      (root.ArcSupply || require('./supply.js')).apply({s,p,cell,chain,events,change,guarded});
    }

    if (trail && four && s.styles && s.styles[p]>=0 && !guarded) {
      (root.ArcDoctrine || require('./doctrine.js')).apply({
        s,p,cell,chain,events,change,guarded,order:order[p],tier,passive,beforeGap,skill:!!skill
      });
    }
    // 副英雄在本手常规落子、领袖技和装置之后结算一次。既不重放入场，也不再次点火。
    if (!guest) return;
    const label = mercenaries[id].name;
    const announce = () => events.push({type: 'merc', hero: id, cell, owner: p, text: card.name + ' · ' + label});
    if (id === 0) {
      const captures = events.filter(e => e.type === 'land' && e.stolen).length;
      if (!captures) return;
      announce();
      for (const i of chain) change(i, 3 * Math.min(2, captures), label);
    } else if (id === 1 && chain.length >= 4) {
      announce();
      for (const i of chain) if (tier(board[i].id) < 2) resonate(i, true);
    } else if (behind) {
      const lanes = new Set(chain.filter(i => tier(board[i].id) === 0).map(row));
      if (!lanes.size) return;
      announce();
      for (const y of lanes) {
        const allies = order[p].filter(i => row(i) === y && allied(i));
        const weakest = allies.reduce((a, b) => board[b].power < board[a].power ? b : a);
        change(weakest, 6, label);
        change(strongest(enemies.filter(i => row(i) === y)), -6, label);
      }
    }
  }

  function play(s, action) {
    if (s.over || !action || typeof action !== 'object') throw Error('现在无法行动');
    const p = s.turn;
    if (action.pass === true) {
      if (canPlay(s, p) || action.slot !== undefined || action.cell !== undefined || action.skill) {
        throw Error('尚有可以部署的牌');
      }
    } else if (action.pass !== undefined || !valid(action.cell, N) || !valid(action.slot, s.hands[p].length) ||
               !open(s, p, action.cell) || (action.skill !== undefined && typeof action.skill !== 'boolean') ||
               (action.skill && (s.used[p] || truce(s)))) {
      throw Error('无法部署到此格或领袖技能已使用');
    }
    const state = copy(s), events = [];
    if (action.pass) {
      state.passes++;
      events.push({type: 'pass', cell: -1, owner: p, text: s.hands[p].length ? '阵地遭封锁' : '手牌已用尽'});
    } else {
      state.passes = 0;
      resolve(state, action, events);
    }
    state.moves++;
    state.turn = 1 - p;
    if (state.passes >= 2 || state.board.every(Boolean)) {
      state.over = true;
      const {total} = score(state);
      state.winner = total[0] === total[1] ? -1 : Number(total[1] > total[0]);
    }
    return {state, events};
  }

  // 静态数据只读。状态和事件可 JSON 序列化，重放只需种子、牌组及操作序列。
  function freeze(obj) {
    if (!obj || typeof obj !== 'object' || Object.isFrozen(obj)) return obj;
    Object.values(obj).forEach(freeze);
    return Object.freeze(obj);
  }
  return freeze({ cards, decks, items, create, copy, validRoster, validRig, swap, legal, play, score, group, targets, footprint,
    ...(modern ? {tier, mercenaries, mercenary} : {}),
    ...(trail ? {passive} : {}),
    truce, counterReady, CRYSTALS, CRYSTAL_BONUS, ROW_BONUS, W, H });
});
