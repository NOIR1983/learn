// Offline policy. Its whole information set is built in observe(), before any rule calls.
(function (root) {
  'use strict';

  const rules = root.ArcRules || require('./rules.js');
  function layout(R) {
    const W = R.W, N = W * R.H;
    const neighbours = Array.from({length: N}, (_, i) => {
      const col = i % W;
      return [i - W, i + W, col ? i - 1 : -1, col + 1 < W ? i + 1 : -1]
        .filter(c => c >= 0 && c < N);
    });
    return {R, W, N, neighbours};
  }
  const classic = layout(rules), four = rules.four && layout(rules.four);
  const series = rules.series && layout(rules.series);
  const trail3 = rules.trail3 && layout(rules.trail3), trail4 = rules.trail4 && layout(rules.trail4);

  // Never spread the live state, inspect the opponent's hand, call swap or read
  // either pile. Even the shuffle seed is hidden. R.play copies only this view.
  function observe(s, R) {
    const p = s.turn, hands = [[], []];
    hands[p] = s.hands[p].slice();
    return {
      turn: p, seed: 0, board: s.board, land: s.land, series: s.series === true,
      used: s.used, decks: s.decks, gear: s.gear || [[], []], swapped: [true, true],
      moves: s.moves, passes: s.passes, over: s.over, winner: s.winner,
      ...(s.trail?{trail:true,styles:s.styles,marks:s.marks,ports:s.ports,reply:s.reply,talents:s.talents,vows:s.vows,supplies:s.supplies}:{}),
      rigs: s.rigs, charges: s.charges, legacy: s.legacy, burn: s.burn,
      rosters: s.rosters || s.decks.map(deck => R.decks[deck].cards),
      hands, piles: [[], []]
    };
  }

  // Derive variation from the visible position, so saves and previews consume
  // no random state and the same public move sequence always gives the same AI.
  function variation(s) {
    let x = 0x73e9ac15 ^ s.turn;
    for (let i = 0; i < s.board.length; i++) {
      const u = s.board[i];
      x = Math.imul(x ^ (u ? (u.id + 1) * 256 + u.power + u.owner * 8192 : 2 + s.land[i]), 16777619);
    }
    return () => {
      x = (Math.imul(1664525, x) + 1013904223) >>> 0;
      return x / 4294967296;
    };
  }

  // Three leader styles: the vanguard values frontiers, the conductor builds
  // connected units, the guard looks for score swings on contested rows.
  const starterLand = [7.8, 6.5, 6.9];
  const landWeight = [11, 14, 14];
  const linkWeight = [1.0, 1.55, 1.15];
  const resonance = {8: 1.4, 9: 2, 10: 2, 14: 3.6, 15: 3, 17: 2};

  for (const c of (rules.trail3?.cards || []).slice(24)) {
    if (/共鸣时|每当共鸣|每次共鸣/.test(c.desc)) resonance[c.id] = 1.7;
  }

  function evaluate(s, player, level, {R, W, N, neighbours}) {
    const enemy = 1 - player;
    const {rows, total} = R.score(s);
    const count = [0, 0], space = [0, 0], reach = [0, 0], potential = [0, 0];
    let empty = 0;
    for (let i = 0; i < N; i++) {
      const unit = s.board[i];
      if (unit) {
        const p = unit.owner;
        count[p]++;
        potential[p] += resonance[unit.id] || 0;
        if (i % W && s.board[i - 1]?.owner === p) potential[p] += 0.65;
        if (i >= W && s.board[i - W]?.owner === p) potential[p] += 0.65;
        continue;
      }
      empty++;
      const p = s.land[i];
      if (p < 0) continue;
      space[p]++;
      const depth = p ? W - 1 - i % W : i % W;
      const linked = neighbours[i].some(n => s.board[n]?.owner === p);
      reach[p] += Math.min(depth, 3) * (level ? 2 : 0.8) + (linked ? 1.7 : 0);
      if (R.CRYSTALS.includes(i)) reach[p] += 1.7;
    }

    // Every unit consumes one card irreversibly. Remaining counts are public
    // because both rosters are public and no card can be burned or removed.
    const left = count.map((n, p) => s.rosters[p].length - n);
    const active = space.map((n, p) => n > 0 && left[p] > 0);
    const diff = total[player] - total[enemy];
    if (!active[0] && !active[1]) {
      return diff + Math.sign(diff) * (level ? 250 : 20);
    }

    function value(p) {
      const q = 1 - p, kind = s.decks[p];
      const raw = rows[p].reduce((sum, n) => sum + n, 0);
      const endWeight = empty <= 2 ? 1 : 0.25 + (N - empty) / (1.5 * N);
      const laneWeight = kind === 2 ? Math.min(1, endWeight + 0.12) : endWeight;
      let points = raw + (total[p] - raw) * laneWeight;
      if (!active[p]) return points;

      const turns = Math.min(left[p], active[q] ? Math.ceil(empty / 2) : empty);
      const future = Math.min(1, turns / 3);
      // Preserve the option to deploy on the next turn. An opponent with
      // zero open tiles cannot expand again in the current rules.
      const ground = Math.min(left[p], space[p]) * (level ? landWeight : starterLand)[kind] + reach[p];
      const locked = !active[q] ? Math.min(4, turns) * 14 : 0;
      const links = potential[p] * linkWeight[kind] * Math.min(3.5, turns);
      const tactical = level === 0 ? 0.19 : 1;
      points += tactical * (ground + links + locked);

      // Reserve a one-use skill for a useful moment. A forced final move
      // leaves no reserve value. Capping the combo forecast avoids saving
      // the burst forever while the rival steals the last few deployment cells.
      if (!s.used[p]) {
        if (kind === 0) points += (level ? 9 : 4) * future;
        if (kind === 1) {
          const limit = count[p] + Math.min(turns, space[p] + (level ? 0 : 1));
          points += limit * limit * (level ? 0.72 : 0.35);
        }
        if (kind === 2) points += (level ? 10 : 7) * (0.55 + 0.45 * future);
      }
      return points;
    }
    return value(player) - value(enemy);
  }

  // Approximate the strongest reply from four unseen cards without assuming
  // that the rival actually holds the best card left in their entire deck.
  function replyValue(state, p, unseen, grid) {
    const {R} = grid;
    if (state.over || !unseen.length) return evaluate(state, p, 2, grid);
    state.hands[1 - p] = unseen;
    const actions = R.legal(state);
    if (actions[0].pass) return evaluate(state, p, 2, grid);
    const scores = unseen.map(() => Infinity);
    for (const a of actions) {
      const next = R.play(state, a).state;
      scores[a.slot] = Math.min(scores[a.slot], evaluate(next, p, 2, grid));
    }
    scores.sort((a, b) => a - b);
    const inHand = Math.min(4, unseen.length);
    let remaining = 1, result = 0;
    for (let rank = 0; rank <= scores.length - inHand; rank++) {
      const chance = remaining * inHand / (scores.length - rank);
      result += chance * scores[rank];
      remaining -= chance;
    }
    return result;
  }

  // Optional public formation order for ghost teams. Ordinary AI uses only its
  // preset, difficulty and position. Count resolved events, including gear,
  // instead of crediting impossible captures or damage stopped by armour.
  function orderBonus(view, action, state, events, stance, {R, W}) {
    if (stance === undefined) return 0;
    const p = view.turn;
    let claims = 0, steals = 0, links = 0, damage = 0;
    for (const e of events) {
      if (e.type === 'land') { claims++; if (e.stolen) steals++; }
      if (e.type === 'link') links++;
      if (e.type === 'debuff' && e.owner !== p) damage -= e.delta;
    }
    const col = action.cell % W, depth = p ? W - 1 - col : col;
    if (stance === 0) {
      const breach = action.skill && steals >= 2 ? 8 : 0;
      return claims * 7 + steals * 14 + depth * 4 + breach;
    }
    if (stance === 1) {
      const engine = resonance[view.hands[p][action.slot]] || 0;
      const preparation = state.board.filter(Boolean).length < 12;
      const preserve = action.skill && preparation && links < 3 ? 7 : 0;
      return links * 4 + (preparation ? engine * 5 : 0) - preserve;
    }
    const row = Math.floor(action.cell / W), opponent = 1 - p;
    const before = R.score(view).rows;
    const after = R.score(state).rows;
    const swing = Math.sign(after[p][row] - after[opponent][row]) -
      Math.sign(before[p][row] - before[opponent][row]);
    const ambush = action.skill && swing > 0 && before[opponent][row] > 0 ? 4 : 0;
    return damage * 2.4 + swing * 6 + (before[opponent][row] > 0 ? 4 : 0) + ambush;
  }

  function choose(s, difficulty = 1, stance) {
    if (s.over) return null;
    // The six-column series and classic board have the same dimensions.
    const grid = s.trail ? (s.series ? trail3 : trail4) : s.series === true ? series : s.board.length === 20 ? four : classic;
    const {R} = grid, view = observe(s, R), p = view.turn;
    const actions = R.legal(view);
    if (actions.length === 1) return actions[0];
    const level = difficulty === 0 || difficulty === 2 ? difficulty : 1;
    const noise = variation(view);
    const candidates = actions.map(action => {
      const {state: next, events} = R.play(view, action);
      let bonus = orderBonus(view, action, next, events, stance, grid);
      // Published wagers are visible to either side. Ignore hidden reserved cards.
      if (view.trail) {
        const wager=view.vows?.[p], threat=view.vows?.[1-p];
        if (wager && view.hands[p][action.slot]===wager.card && view.moves<4) bonus-=10;
        if (threat && events.some(e=>e.type==='jam' && e.owner!==p && e.slot===threat.slot)) bonus+=5;
      }
      const score = evaluate(next, p, level, grid) + noise() * [17, 3, 0.08][level] + bonus;
      return {action, next, score, bonus};
    });
    candidates.sort((a, b) => b.score - a.score);
    if (level < 2) return candidates[0].action;

    const seen = view.board.filter(u => u?.owner === 1 - p).map(u => u.id);
    const unseen = view.rosters[1 - p].filter(id => !seen.includes(id));
    let best = -Infinity, selected = candidates[0].action;
    for (const c of candidates.slice(0, 8)) {
      const value = c.score * 0.22 + (replyValue(c.next, p, unseen, grid) + c.bonus) * 0.78;
      if (value > best) {
        selected = c.action;
        best = value;
      }
    }
    return selected;
  }

  // Series decisions take only eligible cards and public lineups. Do not pass
  // the series object, reserve piles, opponent's locked card or the next seed.
  const blueprints = rules.trail3?.cards || rules.cards;
  const reaches = id => blueprints[id].range.some(([x]) => x === 2);
  const fans = id => blueprints[id].range.filter(([x]) => x > 0).length >= 3;

  function openingValue(id, deck, stance, roster, enemyRoster) {
    const engine = resonance[id] || 0;
    const reach = roster.filter(reaches).length;
    const rush = enemyRoster.filter(fans).length >= 5;
    // A wide opener secures several second-column cells during preparation.
    // Sustained effects are more valuable the earlier they start.
    let value = blueprints[id].power * 0.4;
    if (fans(id)) value += stance === 0 || rush ? 4 : 2.5;
    if (reaches(id)) value += reach <= 2 ? 3.5 : 1;
    if (engine) value += 2 + engine * (stance === 1 ? 1.9 : 1.3);
    if (stance === 2 && (id === 8 || id === 17)) value += 2;
    if (deck === 1 && engine) value += 1;
    if (deck === 0 && reaches(id)) value += 1;
    // Finishers need a large chain or a high-value enemy. The guest cannot
    // trigger in the first four turns; don't clog the opening with those cards.
    if ([13,16,19,20].includes(id)) value -= 3;
    if (id < 3 && id !== deck) value -= 4;
    return value;
  }

  function keep(ids, deck, stance, roster, enemyRoster = [], legacy = -1, burn = -1) {
    if (!ids.length || !roster.length) return -1;
    const score = id => openingValue(id, deck, stance, roster, enemyRoster) +
      (id === legacy ? 3 : 0) + (id === burn ? 2 : 0);
    // Reserving a card displaces an ordinary random draw. Leave the slot
    // open when the remaining hand offers nothing better than that draw.
    let best = roster.reduce((sum,id) => sum + score(id), 0) / roster.length;
    let selected = -1;
    for (const id of ids) {
      if (!roster.includes(id)) continue;
      const value = score(id);
      if (value > best) { best = value; selected = id; }
    }
    return selected;
  }

  function rotation(deck, stance, roster, cores, subs) {
    // Compare legal pairs, never dropping the only two-cell attack or a
    // repeatable support without considering how the substitute fills in.
    let best = -Infinity, selected = {core: cores[0] ?? -1, sub: subs[0] ?? -1};
    for (const core of cores) for (const sub of subs) {
      if (core < 0 || sub < 0) continue;
      const next = roster.map(id => id === core ? sub : id);
      const reach = Math.min(next.filter(reaches).length, 3);
      const spread = Math.min(next.filter(fans).length, 4);
      const engines = Math.min(next.filter(id => resonance[id]).length, 4);
      const value = reach * 6 + spread * (stance === 0 ? 6 : 4) +
        engines * (deck === 1 || stance === 1 ? 5 : 3) +
        openingValue(sub, deck, stance, next, []) - (resonance[core] || 0);
      if (value > best) { best = value; selected = {core, sub}; }
    }
    return selected;
  }

  const api = Object.freeze({choose, keep, rotation});
  root.ArcAI = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
