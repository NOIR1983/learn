// Local, versioned, data-only formation codes. No storage or network access.
(function (root) {
  'use strict';
  const R = root.ArcRules || require('./rules.js');
  const AI = root.ArcAI || require('./ai.js');
  const fields = ['deck', 'gear', 'stance', 'stage', 'seed'];
  const integer = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
  const code36 = n => n.toString(36).toUpperCase();

  // For accidental copy errors only. A local formation code is not proof of
  // a legitimate run and must never confer rank or rewards on its own.
  function check(text) {
    let n = 0;
    for (const c of text) n = (n * 37 + c.charCodeAt(0)) % 1291;
    return code36(n).padStart(2, '0');
  }
  function assertValid(ok) {
    if (!ok) throw Error('战码无效，请检查版本、装备和完整的英文大写字符。');
  }
  function dataProperty(obj, name) {
    const descriptor = Object.getOwnPropertyDescriptor(obj, name);
    assertValid(descriptor && Object.hasOwn(descriptor, 'value'));
    return descriptor.value;
  }

  function encode(team) {
    assertValid(team && typeof team === 'object' &&
      [null, Object.prototype].includes(Object.getPrototypeOf(team)));
    const custom = Object.hasOwn(team, 'roster');
    const hasRig = Object.hasOwn(team, 'rig');
    assertValid((custom || !hasRig) &&
      Reflect.ownKeys(team).length === fields.length + Number(custom) + Number(hasRig));
    const [deck, gear, stance, stage, seed] = fields.map(name => dataProperty(team, name));
    assertValid(integer(deck, 0, 2) && integer(stance, 0, 2) &&
      integer(stage, 1, custom ? 7 : 3) && Number.isSafeInteger(seed) && !Object.is(seed, -0));
    assertValid(Array.isArray(gear) && gear.length <= 3 &&
      Reflect.ownKeys(gear).length === gear.length + 1);
    let items = '';
    for (let i = 0; i < gear.length; i++) {
      const id = dataProperty(gear, i);
      assertValid(integer(id, 0, 8) && !items.includes(String(id)));
      items += id;
    }
    // A roster with eight slots identifies the four-lane format. It cannot
    // include legacy leader equipment, even when every slot is empty.
    const rig = hasRig ? dataProperty(team, 'rig') : 'XXXXXX';
    const four = typeof rig === 'string' && rig.length === 8;
    const rules = four ? R.four : R;
    assertValid(!four || gear.length === 0);
    let head = (four ? 'AR3-' : custom ? 'AR2-' : 'AR1-') + deck + stance + stage + items.padEnd(3, 'X') +
      '-' + (seed < 0 ? 'M' : 'P') + code36(Math.abs(seed));
    if (custom) {
      const roster = dataProperty(team, 'roster');
      assertValid(rules.validRoster(deck, roster) && Reflect.ownKeys(roster).length === 13 && rules.validRig(rig));
      // One base-36 symbol per card, in the exact order fed to the shuffle.
      if(four&&!R.validRoster(deck,roster))head='AR4-'+head.slice(4);
      head += '-';
      for (let i = 0; i < 12; i++) head += code36(dataProperty(roster, i));
      head += '-' + rig;
    }
    return head + '-' + check(head);
  }

  function decode(code) {
    assertValid(typeof code === 'string' && code.length >= 16 && code.length <= 48);
    const four = /^AR[34]-/.test(code);
    const custom = four || code.startsWith('AR2-');
    const pattern = four
      ? /^AR[34]-([012])([012])([1-7])(XXX)-([MP])([0-9A-Z]{1,11})-([0-9A-N]{12})-([0-9X]{8})-([A-Z0-9]{2})$/
      : custom
      ? /^AR2-([012])([012])([1-7])([0-8X]{3})-([MP])([0-9A-Z]{1,11})-([0-9A-N]{12})-([0-8X]{6})-([A-Z0-9]{2})$/
      : /^AR1-([012])([012])([123])([0-8X]{3})-([MP])([0-9A-Z]{1,11})-([A-Z0-9]{2})$/;
    const match = pattern.exec(code);
    assertValid(match && check(code.slice(0, -3)) === match[custom ? 9 : 7]);
    const team = {
      deck: Number(match[1]),
      gear: match[4].replace(/X+$/, '').split('').map(Number),
      stance: Number(match[2]),
      stage: Number(match[3]),
      seed: (match[5] === 'M' ? -1 : 1) * parseInt(match[6], 36)
    };
    if (custom) {
      team.roster = Array.from(match[7], c => parseInt(c, 36));
      team.rig = match[8];
    }
    // One representation only. Reject negative zero, extra leading zeroes,
    // duplicated equipment, non-trailing padding and integer overflows.
    assertValid(encode(team) === code);
    return team;
  }

  function act(s, stance, difficulty = 1) {
    assertValid(integer(stance, 0, 2) && integer(difficulty, 0, 2));
    if (s.over) return null;
    if (s.turn === 0) return AI.choose(s, difficulty, stance);
    // Act from left to right in both seats, including move ordering and
    // deterministic tie breaks. Never remap or copy the hidden opponent hand.
    const width = s.board.length === R.four.W * R.four.H ? R.four.W : R.W;
    const mirror = i => i + width - 1 - 2 * (i % width);
    const self = {
      turn: 0, series: s.series === true, board: s.board.map((_, i) => {
        const u = s.board[mirror(i)];
        return u ? {...u, owner: 1 - u.owner} : null;
      }),
      land: s.land.map((_, i) => {
        const owner = s.land[mirror(i)];
        return owner < 0 ? -1 : 1 - owner;
      }),
      hands: [s.hands[1], []], decks: s.decks.slice().reverse(),
      rosters: s.rosters?.slice().reverse(), rigs: s.rigs?.slice().reverse(),
      charges: s.charges?.slice().reverse(),
      ...(s.trail?{trail:true,styles:s.styles?.slice().reverse(),marks:s.marks?.slice().reverse(),ports:s.ports?.slice().reverse(),reply:s.reply,supplies:s.supplies?.slice().reverse(),talents:s.talents.slice().reverse(),vows:s.vows.slice().reverse()}:{}),
      legacy: s.legacy?.slice().reverse(), burn: s.burn?.slice().reverse(),
      used: s.used.slice().reverse(), gear: (s.gear || [[], []]).slice().reverse(),
      moves: s.moves, passes: s.passes, over: false, winner: -1
    };
    const action = AI.choose(self, difficulty, stance);
    return action.pass ? action : {...action, cell: mirror(action.cell)};
  }

  function duel(code1, code2) {
    const teams = [decode(code1), decode(code2)];
    const four = teams[0].rig?.length===8;
    if (four !== (teams[1].rig?.length===8)) throw Error('三路和四路战码不能混用。');
    const rules = four ? R.four : R;
    // AR2 through AR4: keep the deal stable when only the loadout or orders change.
    // Preserve AR1 replays. Full code only breaks ties on equal identities.
    const identities = teams.some(t => t.roster)
      ? teams.map(t => [t.seed,t.deck,t.stage].join('.')) : [code1,code2];
    const [left, right] = identities;
    const reverseDeal = left === right ? code1 > code2 : left > right;
    const key = reverseDeal ? right + '/' + left : left + '/' + right;
    let seed = 31;
    for (const c of key) seed = (Math.imul(seed, 1664525) + c.charCodeAt(0) + 1013904223) >>> 0;
    const config = {
      seed, decks: teams.map(t => t.deck), gear: teams.map(t => t.gear),
      first: (seed >>> 31) ^ Number(reverseDeal), reverseDeal
    };
    if (four) config.four = true;
    // AR1+AR1 retains the original replay configuration, including its shape.
    if (teams.some(t => t.roster)) {
      config.rosters = teams.map(t => t.roster ?? rules.decks[t.deck].cards.slice());
      config.rigs = teams.map(t => t.rig ?? null);
    }
    const actions = [];
    let state = rules.create(config);
    while (!state.over) {
      const action = act(state, teams[state.turn].stance);
      actions.push(action);
      state = rules.play(state, action).state;
    }
    return {config, actions, winner: state.winner};
  }

  const api = Object.freeze({encode, decode, act, duel});
  root.ArcGhost = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
