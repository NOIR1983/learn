// One best-of-three. Shops, hull, checkpoint and UI remain outside this module.
(function (root) {
  'use strict';
  const R = root.ArcRules || require('./rules.js');
  const A = root.ArcAI || require('./ai.js');
  function collection(F, three) {
  const seats = [0, 1];
  const pair = a => Array.isArray(a) && a.length === 2 && Object.hasOwn(a, 0) && Object.hasOwn(a, 1);
  const equal = (a, b) => Array.isArray(a) && a.length === b.length && b.every((id, i) => a[i] === id);
  const leader = deck => [0,1,2].includes(deck);
  const valid = (ok, message) => { if (!ok) throw Error(message); };
  const rules = four => four ? F : three;

  function cores(deck, roster) {
    valid(F.validRoster(deck, roster), '轮换需要合法的十二张主牌。');
    const hero = F.mercenary(deck, roster);
    if (hero !== -1) return [hero];
    const fine = roster.filter(id => F.tier(id) === 1);
    return fine.length ? fine : [-1];
  }
  function subs(roster) {
    return F.cards.map(c => c.id).filter(id => F.tier(id) === 0 && !roster.includes(id));
  }

  function prepare(t, four) {
    valid(t && F.validRoster(t.deck, t.roster) && rules(four).validRig(t.rig) && leader(t.stance),
      '参赛阵容、战术或装置不适用于本场。');
    const {deck, rig, stance, burn = false, legacy = -1} = t;
    const roster = t.roster.slice();
    const choices = cores(deck, roster), reserves = subs(roster);
    valid((t.core === undefined || choices.includes(t.core)) && (t.sub === undefined || reserves.includes(t.sub)),
      '请选择有效的轮换核心和一张未入队的普通替补。');
    const {core, sub} = t.core !== undefined && t.sub !== undefined ? t
      : A.rotation(deck, stance, roster, t.core === undefined ? choices : [t.core], t.sub === undefined ? reserves : [t.sub]);
    valid(typeof burn === 'boolean' && (legacy === -1 || (roster.includes(legacy) && F.tier(legacy) === 0)),
      '燃魂或传承指定的牌无效。');
    return {deck, roster, rig, stance, core, sub, burn: burn && core !== -1, legacy};
  }

  function create({teams, seed, four = false, first, rotation = true, loserFirst = true} = {}) {
    valid(pair(teams) && Number.isSafeInteger(seed) && (first === undefined || seats.includes(first)) &&
      [four, rotation, loserFirst].every(x => typeof x === 'boolean'), '系列赛配置无效。');
    // The run supplies a random seed. Initiative and all three deals can be replayed.
    first ??= Math.imul(seed ^ (seed >>> 16), 0x9e3779b1) >>> 31;
    return {teams: teams.map(t => prepare(t, four)), seed, four, first, rotation, loserFirst,
      wins: [0, 0], history: [], rest: [false, false], choices: [[], []], over: false, winner: -1};
  }

  function lineup(m, p) {
    const {roster, core, sub} = m.teams[p];
    return m.rest[p] ? roster.map(id => id === core ? sub : id) : roster.slice();
  }
  const burning = (m, p) => m.teams[p].burn && !m.rest[p] ? m.teams[p].core : -1;
  const roundSeed = m => m.history.length ? ((m.seed >>> 0) + m.history.length * 1000) >>> 0 : m.seed;
  const eligible = (m, cards) => pair(cards) && seats.every(p =>
    !Object.is(cards[p], -0) && (cards[p] === -1 || m.choices[p].includes(cards[p])));

  // Pure preview. Inventory ownership is enforced by the voyage; a trial may use empty slots.
  function config(m, kept = [-1, -1], rigs = m.teams.map(t => t.rig)) {
    valid(!m.over, '本场系列赛已结束。');
    valid(eligible(m, kept), '只能从上一盘的剩余手牌中保留一张，替补不能保留。');
    valid(pair(rigs) && rigs.every(rules(m.four).validRig), '两方装置需符合本场的槽位规则。');
    const cfg = {series: !m.four, four: m.four, seed: roundSeed(m), first: m.first,
      decks: m.teams.map(t => t.deck), rosters: seats.map(p => lineup(m, p)),
      rigs: rigs.slice(), kept: kept.slice()};
    const burn = seats.map(p => burning(m, p)), legacy = m.teams.map(t => t.legacy);
    if (burn.some(id => id !== -1)) cfg.burn = burn;
    if (legacy.some(id => id !== -1)) cfg.legacy = legacy;
    return cfg;
  }

  function autoKeep(m, p) {
    valid(seats.includes(p), '留牌方无效。');
    if (m.over || !m.choices[p].length) return -1;
    const {deck, stance, legacy} = m.teams[p];
    // Give the AI its own remaining hand and only the public next-round roster of its rival.
    return A.keep(m.choices[p].slice(), deck, stance, lineup(m, p), lineup(m, 1 - p), legacy, burning(m, p));
  }

  function terminal(m, s) {
    if (s?.over !== true || m.over || s.seed !== roundSeed(m) || Boolean(s.series) === m.four ||
        !Number.isSafeInteger(s.moves) || s.moves <= 0 || !seats.includes(s.turn) || (s.turn ^ (s.moves % 2)) !== m.first ||
        !pair(s.decks) || !pair(s.rigs) || !pair(s.rosters) || !pair(s.hands) || !eligible(m, s.kept) ||
        !Array.isArray(s.board) || s.board.length !== (m.four ? 20 : 18) ||
        !s.board.every(u => u === null || u && seats.includes(u.owner) && Number.isSafeInteger(u.power) && u.power > 0) ||
        !(s.passes === 2 || s.board.every(Boolean))) return false;
    const cfg = config(m, s.kept);
    if (!equal(s.burn ?? [-1, -1], cfg.burn ?? [-1, -1]) ||
        !equal(s.legacy ?? [-1, -1], cfg.legacy ?? [-1, -1])) return false;
    return seats.every(p => {
      if (s.decks[p] !== cfg.decks[p] || !equal(s.rosters[p], cfg.rosters[p]) ||
          !rules(m.four).validRig(s.rigs[p]) || !Array.isArray(s.hands[p]) || s.hands[p].length > 4) return false;
      const visible = s.board.filter(u => u?.owner === p).map(u => u.id).concat(s.hands[p]);
      return new Set(visible).size === visible.length && visible.every(id => cfg.rosters[p].includes(id));
    });
  }
  function record(m, s) {
    if (!terminal(m, s)) return false;
    const {total} = rules(m.four).score(s);
    const winner = total[0] === total[1] ? -1 : Number(total[1] > total[0]);
    if (winner !== s.winner) return false;
    const played = seats.map(p => s.board.some(u => u?.owner === p && u.id === m.teams[p].core));
    m.history.push({first: m.first, seed: s.seed, winner, total, played,
      kept: s.kept.slice(), rigs: s.rigs.slice(), rest: m.rest.slice()});
    if (winner !== -1) m.wins[winner]++;
    m.over = m.history.length === 3 || m.wins.includes(2);
    if (m.over && m.wins[0] !== m.wins[1]) m.winner = Number(m.wins[1] > m.wins[0]);
    for (const p of seats) {
      const t = m.teams[p];
      t.rig = s.rigs[p];
      // Ordinary rotation expires after one game. A burned core never returns in this series.
      m.rest[p] = !m.over && (t.burn ? m.rest[p] || played[p] : m.rotation && played[p]);
      m.choices[p] = m.over ? [] : s.hands[p].filter(id => id !== t.sub);
    }
    if (!m.over) m.first = m.loserFirst && winner !== -1 ? 1 - winner : 1 - m.first;
    return true;
  }

  // Use the existing synergy rosters. The three-lane variant has a dedicated six-slot plan.
  function preset(deck, four = false) {
    valid(leader(deck) && typeof four === 'boolean', '试炼阵容无效。');
    const P = root.ArcPairs || require('./pairs.js');
    const t = P.pair(deck);
    t.rig = (four ? ['884305XX', '774305XX', 'XX403526'] : ['884305', '774305', '403526'])[deck];
    t.stance = (four ? [1,0,2] : [0,0,2])[deck];
    return prepare(t, four);
  }
  function opponent(deck, stage, four = false) {
    valid(leader(deck) && [1,2,3].includes(stage) && typeof four === 'boolean', '守关阵容无效。');
    const full = preset(deck, four);
    if (stage === 3) return full;
    const roster = F.decks[deck].cards.slice();
    if (stage === 2) {
      roster[full.roster.indexOf(full.core)] = full.core;
      // Four lanes need an extra way to contest the axis. Recruit the mech one stop early.
      if (four && deck === 1) roster[roster.indexOf(12)] = 6;
    }
    const kits = four
      ? [['XX40XXXX','XX4305XX'], ['XX43XXXX','X143X5XX'], ['XXXX26XX','XX9X261X']]
      : [['XX40XX','XX4305'], ['XX43XX','X143X5'], ['XX26XX','9X261X']];
    const stances = stage === 1 ? [0,1,1] : four ? [1,0,1] : [1,1,1];
    return prepare({deck, roster, rig: kits[deck][stage - 1], stance: stances[deck]}, four);
  }

  return Object.freeze({create, config, record, autoKeep, cores, subs, preset, opponent});
  }
  const api=collection(R.four,R.series);
  if (R.trail4) root.ArcTrailSeries=collection(R.trail4,R.trail3);
  root.ArcSeries = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
