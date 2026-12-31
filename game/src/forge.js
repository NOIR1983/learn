// Trail-only equipment. Slots run from top to bottom, back then front in each lane.
// Loaded before the rules; every trigger reads only the current public board and this move.
(function (root) {
  'use strict';
  const T = root.ArcRig || require('./rig.js');
  const relics = root.ArcRelics || require('./relics.js');
  // Transient replay annotations must never enter save codes or the shared event format.
  const pulses = new WeakMap();
  const lastPulse = event => pulses.get(event);
  const added = [
    ['追猎弩',4,'本手每夺一格敌地，新牌 +4，最多 +12。未夺地时 +3。'],
    ['望塔',5,'相邻路线各一名最弱友军 +5。都没有友军时新牌 +4。'],
    ['双生镜',5,'新牌获得连阵中最强旧友军一半战力，最多 +12。无旧友军时 +4。'],
    ['雷轨',5,'落点同列的友军各 +3，敌军各 −5。'],
    ['分流器',5,'新牌 +2。相邻路线的前槽各充能 1，无论此装置在前还是后。'],
    ['霜印',5,'相邻路线各一名最强敌军 −5。都没有敌军时新牌 +4。'],
    ['聚光石',4,'本手连阵每跨入一条路线，新牌 +3，含落子路线。'],
    ['棘盾',4,'本路最弱友军 +8。若本路战力暂时落后，改为 +12。'],
    ['回音匣',5,'本手共鸣的旧牌中，有共鸣被动者各 +4。没有时新牌 +4。'],
    ['电桅',5,'新牌 +4。其他路线未点火的后槽中，充能最多的一件再充 1，平手取上方。'],
    ['谐振桥',7,'连阵所在的每条路线，各选一张阵中最弱牌 +8。'],
    ['天关',8,'站在中轴或敌方半场的友军各 +6。尚未抵达时新牌 +5。'],
    ['日蚀炮',8,'全场敌军各 −3，无目标时新牌 +6。'],
    ['风暴眼',7,'夺取本路最前友军紧邻的前方空地，本路友军各 +4。'],
  ].map(([name,cost,desc], i) => Object.freeze({id:i+10, name, desc, cost, size:i<10?1:2, need:i<10?2:3}));
  const parts = Object.freeze([...T.parts, ...added, ...relics.parts]);
  const talents = Object.freeze([
    ['缴获','本手夺取敌方空地，新牌 +4。'],
    ['拓荒','本手占领至少两格空地，新牌 +3。'],
    ['越境','新牌落在敌方半场时 +7。'],
    ['破竹','本手夺走至少两格敌方空地，同路友军各 +3。'],
    ['合围','紧邻至少两名友军落牌，新牌 +5。'],
    ['接力','连阵达到五张，阵中最弱牌 +5。'],
    ['联防','连阵覆盖至少三路，各路阵中最弱牌 +2。'],
    ['独行','新牌未连接友军时 +4。'],
    ['截击','落点紧邻的最强敌军 −4。'],
    ['追伤','本手结算天赋前已削弱敌军，新牌 +3。'],
    ['伏兵','同路至少有两名敌军时，其中最强者 −5。'],
    ['破锋','第 9 手起，在原本落后至少 10 点的路线出牌，同路最强敌军 −6。'],
    ['余温','本手每点火一件装置，新牌 +2，最多 +6。'],
    ['合拍','本手至少点火两件装置，连阵最强牌 +4。'],
    ['蓄势','本手没有点火且本路后槽已有电，新牌 +3。'],
    ['导流','落在魔晶时，相邻路线后槽各充能 1。'],
    ['轻装','普通牌登场时 +2。'],
    ['军令','本命领袖登场，同路友军各 +3。'],
    ['援将','副英雄登场时 +6。'],
    ['同袍','连阵中至少三张普通牌，新牌 +4。'],
    ['镇晶','落在魔晶时，新牌 +5。'],
    ['前哨','在上路或下路部署本路首张友军时，新牌 +5。'],
    ['列阵','与友军同列落牌，该列其他友军各 +2。'],
    ['坚壁','第 13 手起，落牌填满一条路线时，新牌 +6。'],
  ].map(([name,desc],id) => Object.freeze({id,name,desc})).concat(relics.talents));
  const vowText = Object.freeze([
    '夺取同路正前方最近一格敌方空地。没有目标时新牌 +12。',
    '本手连阵全员 +3。',
    '同路敌军各 −6，新牌 +6。'
  ]);
  const symbols = '0123456789ABCDEFGHIJKLMN';
  const validId = n => Number.isInteger(n) && n >= 0 && n < parts.length && !Object.is(n,-0);
  const code = n => !validId(n) ? 'X' : n<24 ? symbols[n] : String.fromCharCode(0xe000+n);
  function id(c) {
    if (typeof c !== 'string' || c.length !== 1) return -1;
    const n = c.charCodeAt(0)-0xe000;
    return n>=24 && n<parts.length ? n : symbols.indexOf(c);
  }
  const inRig = (rig,k) => typeof rig === 'string' && Number.isInteger(k) && k >= 0 && k < rig.length;
  function slot(rig,k) {
    if (!inRig(rig,k)) return -1;
    const part = parts[id(rig[k])];
    return part ? (part.size === 2 ? k-k%2 : k) : -1;
  }
  function validRig(rig, four) {
    if (typeof rig !== 'string' || rig.length !== (four ? 8 : 6)) return false;
    const used = new Set();
    for (let k=0; k<rig.length; k++) {
      if (rig[k] === 'X') continue;
      const n = id(rig[k]);
      if (n < 0 || used.has(n)) return false;
      used.add(n);
      if (parts[n].size === 2) {
        if (k%2 || rig[k+1] !== rig[k]) return false;
        k++;
      }
    }
    return true;
  }
  const members = rig => [...new Set([...rig].map(id).filter(n => n >= 0))];
  function remove(rig,n) {
    if (!validRig(rig,rig?.length===8) || !validId(n)) throw Error('装置或阵列无效。');
    return rig.replaceAll(code(n),'X');
  }
  function put(rig,n,k) {
    if (!inRig(rig,k)) throw Error('装置槽位无效。');
    rig = remove(rig,n);
    const count = parts[n].size;
    if (count === 2) k -= k%2;
    for (let i=k; i<k+count; i++) if (rig[i] !== 'X') rig = remove(rig,id(rig[i]));
    return rig.slice(0,k) + code(n).repeat(count) + rig.slice(k+count);
  }
  // UI preview from a device's own lane. The actual fire event lists only
  // live releases. A rear small device also energizes its front partner.
  function targets(rig,k) {
    if(!validRig(rig,rig?.length===8)) return [];
    k=slot(rig,k);
    if(k<0) return [];
    const item=parts[id(rig[k])], row=k>>1, size=rig.length>>1;
    const out=new Set();
    function add(i) {
      const start=slot(rig,i);
      if(start>=0 && start!==k) out.add(start);
    }
    function adjacent(col) {
      add((row-1)*2+col);
      add((row+1)*2+col);
    }
    if(item.id===3) adjacent(k%2);
    // The edge bottle follows the played card even if another relay lit it.
    if(item.id===610&&rig.length===8){add(3);add(5);}
    else if(item.id===14 || item.effect===27) adjacent(1);
    if(item.id===19 || item.effect===39)
      for(let y=0;y<size;y++) if(y!==row) add(y*2);
    if(item.effect===33)
      for(let y=0;y<size;y++) add(y*2+1);
    for(const i of relics.links(rig,k,item.effect,slot)) add(i);
    if(k%2===0 && item.size===1) add(k+1);
    return [...out];
  }
  // Public preflight, in board order. A double-width device receives through
  // its front half but banks charge, fires and records events at its start slot.
  function portTargets(s,p,row) {
    if (!s?.trail || s.board?.length!==20 || s.over || !(s.moves>=4) ||
        (p!==0&&p!==1) || !Number.isInteger(row) || row<0 || row>3 ||
        s.decks[p]!==1 || s.styles?.[p]!==3 || !Number.isInteger(s.ports?.[p]) ||
        (s.ports[p] & (1<<row))) return [];
    const r=s.rigs?.[p];
    if (r?.length!==8 || r.slice(2*row,2*row+2)!=='XX') return [];
    return [row-1,row+1].map(y=>slot(r,2*y+1)).filter(k=>k>=0);
  }
  function validTalents(ids) {
    if (!Array.isArray(ids) || ids.length > 3) return false;
    const seen = new Set();
    for (let i=0; i<ids.length; i++) {
      const n = Object.getOwnPropertyDescriptor(ids,i)?.value;
      if (!validId(n) || n>=talents.length || seen.has(n)) return false;
      seen.add(n);
    }
    return true;
  }
  function validVow(vow,rig) {
    if (vow === null) return true;
    if (!vow || typeof vow !== 'object' || Reflect.ownKeys(vow).length !== 2 ||
        !validRig(rig,rig?.length===8)) return false;
    const card = Object.getOwnPropertyDescriptor(vow,'card')?.value;
    const k = Object.getOwnPropertyDescriptor(vow,'slot')?.value;
    return Number.isInteger(card) && card >= 3 && card < 150 && inRig(rig,k) && slot(rig,k) === k &&
      parts[id(rig[k])].need > 1;
  }
  const lanes = r => r.length === 8 ? ['上','中上','中下','下'] : ['上','中','下'];
  // A capture drains a front slot once per lane, even when a giant spans both slots.
  // The old valve stores energy after all drains; it cannot release on the opposing turn.
  function drain(s,p,events) {
    const owner = 1-p, r = s.rigs?.[owner];
    if (!r) return;
    const width = r.length === 8 ? 5 : 6;
    const charge = s.charges[owner], hit = new Set();
    let valve = -1;
    for (const e of events) {
      if (e.type !== 'land' || !e.stolen) continue;
      const base = 2*Math.floor(e.cell/width), k = slot(r,base+1);
      if (k < 0 || hit.has(k) || !charge[k]) continue;
      hit.add(k);
      charge[k]--;
      if (r[base] === '9' || r[base+1] === '9') valve = e.cell;
      events.push({type:'jam',owner,cell:e.cell,slot:k,text:parts[id(r[k])].name+' 失去 1 充能'});
    }
    if (valve < 0) return;
    const base = 2*Math.floor(valve/width);
    for (const k of [base-2,base+2]) {
      if (slot(r,k) < 0 || charge[k] >= parts[id(r[k])].need-1) continue;
      charge[k]++;
      events.push({type:'reflux',owner,cell:valve,slot:k,part:9,text:'逆流阀 · '+lanes(r)[k/2]+'路后槽 +1 充能'});
    }
  }

  function fire({s,p,cell,chain,taken,events,change,order,guarded=false,counter=false,tier,passive}) {
    const hasPassive=passive || root.ArcRules?.trail3?.passive;
    const board = s.board, width = board.length === 20 ? 5 : 6, rows = board.length/width;
    const lane = i => Math.floor(i/width), col = i => i%width, row = lane(cell), base = row*2;
    const r = s.rigs?.[p] || 'X'.repeat(rows*2), charges = s.charges[p];
    const vow = s.vows?.[p], skills = s.talents?.[p] || [], fired = new Set();
    const card = board[cell].id, crystal = width === 5 ? cell === 7 || cell === 12 : cell === 8 || cell === 9;
    // Read before any pulses. The current placement cannot pay for its own vow.
    let pledged = vow && vow.card === card && s.moves >= 4 && !guarded &&
      Math.floor(vow.slot/2) === row && charges[vow.slot] > 0 && parts[id(r[vow.slot])]?.need > 1;
    const friendly = order.filter(i => board[i]?.owner === p);
    const enemies = guarded ? [] : order.filter(i => board[i]?.owner === 1-p);
    const on = (list,y) => list.filter(i => lane(i) === y);
    const close = i => Math.abs(lane(i)-row) + Math.abs(col(i)-col(cell)) === 1;
    const depth = i => p ? width-1-col(i) : col(i);
    const pick = (list,weak=false) => list.reduce((a,b) => a < 0 ||
      (weak ? board[b].power < board[a].power : board[b].power > board[a].power) ? b : a, -1);
    const neighbors = y => [y-1,y+1].filter(i => i >= 0 && i < rows);
    const routes = [...new Set(chain.map(lane))];
    const weakestPerLane = () => routes.map(y => pick(on(chain,y),true));
    const stolen = () => events.filter(e => e.type === 'land' && e.stolen).length;
    function claim(i,label) {
      const captured = s.land[i] === 1-p;
      s.land[i] = p;
      events.push({type:'land',cell:i,owner:p,stolen:captured,text:label+(captured?'夺取':'拓地')});
    }
    function advance(list,y,wing,label) {
      if (!list.length) return false;
      const step = p ? -1 : 1;
      let i = list.at(-1) + step;
      if (wing && list.length >= 2 && lane(i) === y && !board[i] && s.land[i] === p &&
          s.land[i+step] === -1) i += step;
      if (lane(i) !== y || board[i] || s.land[i] === p || (guarded && depth(i) >= 2)) return false;
      claim(i,label);
      return true;
    }

    // The optional expansion receives only per-deployment helpers. No new save state.
    let scene;
    function variant(item, skill=false) {
      if (!scene) scene = relics.context({
        s,p,cell,chain,events,change,guarded,board,width,rows,row,base,r,charges,crystal,
        friendly,enemies,on,close,lane,col,depth,pick,neighbors,routes,stolen,claim,
        pulse,fired,parts,slot,id,order,tier,hasPassive
      });
      if (skill) announce(item.id);
      relics.resolve(scene,item,skill);
    }

    // Resolve relays depth-first. All paths share the same release set, including
    // the rear half of a giant, cross-lane batteries, talents and counter pulses.
    function pulse(k,n=1,source='联动') {
      k = slot(r,k);
      if (k < 0 || fired.has(k)) return;
      const part = id(r[k]), item = parts[part], y = Math.floor(k/2);
      charges[k] += n;
      if (charges[k] < item.need) return;
      charges[k] = 0;
      fired.add(k);
      const event = {type:'fire',cell,owner:p,part,slot:k,text:lanes(r)[y]+'路 · '+item.name};
      if (width === 5) pulses.set(event,Object.freeze({source,amount:n}));
      events.push(event);
      const allies = on(friendly,y), rivals = on(enemies,y);
      const apply = (i,amount) => change(i,amount,item.name);
      const gain = n => apply(cell,n);
      const each = (list,amount,fallback=0) => {
        if (!list.length && fallback) gain(fallback);
        for (const i of list) apply(i,amount);
      };
      switch (part) {
        case 0: if (!advance(allies,y,true,item.name)) gain(6); break;
        case 1: each(allies,5); break;
        case 2: rivals.length ? apply(pick(rivals),-12) : gain(6); break;
        case 3: gain(2); for (const j of neighbors(y)) pulse(2*j+k%2); break;
        case 4: gain(3); break;
        case 5: each(chain,3); break;
        case 6: if (enemies.length) gain(-apply(pick(enemies),-8)); break;
        case 7: each(rivals,-7); each(allies,5); break;
        case 8: each(chain,6); break;
        case 9: gain(5); break;
        case 10: gain(Math.min(12,stolen()*4) || 3); break;
        case 11: each(neighbors(y).map(j => pick(on(friendly,j),true)).filter(i => i >= 0),5,4); break;
        case 12: {
          const other = pick(chain.filter(i => i !== cell));
          gain(other < 0 ? 4 : Math.min(12,Math.floor(board[other].power/2)));
          break;
        }
        case 13: each(friendly.filter(i => col(i) === col(cell)),3); each(enemies.filter(i => col(i) === col(cell)),-5); break;
        case 14: gain(2); for (const j of neighbors(y)) pulse(2*j+1); break;
        case 15: each(neighbors(y).map(j => pick(on(enemies,j))).filter(i => i >= 0),-5,4); break;
        case 16: gain(routes.length*3); break;
        case 17: {
          const total = list => list.reduce((n,i) => n+board[i].power,0);
          if (allies.length) apply(pick(allies,true),total(allies)<total(rivals)?12:8);
          break;
        }
        case 18: each(chain.filter(i => i !== cell && hasPassive(board[i].id)),4,4); break;
        case 19: {
          gain(4);
          let best = -1;
          for (let j=0; j<r.length; j+=2) {
            if (j/2 === y || slot(r,j) < 0 || fired.has(j)) continue;
            if (best < 0 || charges[j] > charges[best]) best = j;
          }
          if (best >= 0) pulse(best);
          break;
        }
        case 20: each(weakestPerLane(),8); break;
        case 21: each(friendly.filter(i => depth(i) >= Math.floor(width/2)),6,5); break;
        case 22: each(enemies,-3,6); break;
        case 23: advance(allies,y,false,item.name); each(allies,4); break;
        default: variant(item);
      }
      if (k%2 === 0 && item.size === 1) pulse(k+1,1,item.name+'传导');
    }
    function settleVow() {
      if (!pledged || !fired.has(vow.slot)) return;
      pledged = false;
      const label = ['约战 · 突破','约战 · 和鸣','约战 · 寒锋'][s.decks[p]];
      events.push({type:'vow',cell,owner:p,card,slot:vow.slot,text:label});
      if (s.decks[p] === 0) {
        const target = order.find(i => lane(i) === row && depth(i) > depth(cell) && !board[i] && s.land[i] === 1-p);
        if (target === undefined) change(cell,12,label);
        else claim(target,label);
      } else if (s.decks[p] === 1) {
        for (const i of chain) change(i,3,label);
      } else {
        for (const i of on(enemies,row)) change(i,-6,label);
        change(cell,6,label);
      }
    }
    const announce = talent => events.push({type:'talent',cell,owner:p,talent,text:talents[talent].name});
    pulse(base,taken > 0 || crystal ? 2 : 1,crystal?'落牌与魔晶':taken>0?'落牌与夺地':'落牌');
    if (slot(r,base+1) === base+1) pulse(base+1,1,'落牌');
    // A vacant lane has no normal pulse. Send its charge before crystal
    // talents, in the same depth-first firing set. The first relay might have
    // fired the second target already, so only emit real transfers.
    if (!guarded && s.ports) for (const k of portTargets(s,p,row)) {
      if (fired.has(k)) continue;
      s.ports[p] |= 1<<row;
      events.push({type:'port',owner:p,cell,slot:k,part:id(r[k]),amount:1,
        text:'星港导流 · '+lanes(r)[k>>1]+'路 +1 充能'});
      pulse(k,1,'星港导流');
    }
    if (crystal && skills.includes(15)) {
      const adjacent = neighbors(row).map(y => 2*y).filter(k => slot(r,k) >= 0 && !fired.has(k));
      if (adjacent.length) announce(15);
      adjacent.forEach(k => pulse(k,1,'魔晶专长'));
    }
    settleVow();
    const front = slot(r,base+1);
    if (counter && front >= 0 && !fired.has(front) && stolen()) {
      events.push({type:'counter',cell,owner:p,slot:front,text:'反击 · 前槽 +1 充能'});
      pulse(front,1,'反击');
      settleVow();
    }

    if (skills.length) {
      // Resolve talents in fixed order; sourcing the same three talents in a different
      // order cannot turn one talent's debuff into a second talent's prerequisite.
      const own = on(friendly,row), foes = on(enemies,row), captures = stolen();
      const wounded = events.some(e => e.owner === 1-p && e.delta < 0);
      const rank = tier || root.ArcRules.trail3.tier;
      for (const n of skills.slice().sort((a,b) => a-b)) {
        const grant = (amount,list=[cell]) => {
          if (!list.length || list[0] < 0) return;
          announce(n);
          for (const target of list) change(target,amount,talents[n].name);
        };
        switch (n) {
          case 0: if (captures) grant(4); break;
          case 1: if (events.filter(e => e.type === 'land').length >= 2) grant(3); break;
          case 2: if (depth(cell) >= Math.ceil(width/2)) grant(7); break;
          case 3: if (captures >= 2) grant(3,own); break;
          case 4: if (friendly.filter(close).length >= 2) grant(5); break;
          case 5: if (chain.length >= 5) grant(5,[pick(chain,true)]); break;
          case 6: if (routes.length >= 3) grant(2,weakestPerLane()); break;
          case 7: if (chain.length === 1) grant(4); break;
          case 8: grant(-4,[pick(enemies.filter(close))]); break;
          case 9: if (wounded) grant(3); break;
          case 10: if (foes.length >= 2) grant(-5,[pick(foes)]); break;
          case 11: if (counter) grant(-6,[pick(foes)]); break;
          case 12: if (fired.size) grant(Math.min(6,2*fired.size)); break;
          case 13: if (fired.size >= 2) grant(4,[pick(chain)]); break;
          case 14: if (!fired.size && charges[base]) grant(3); break;
          case 15: break; // routed before the counter check
          case 16: if (rank(card) === 0) grant(2); break;
          case 17: if (card === s.decks[p]) grant(3,own); break;
          case 18: if (card < 3 && card !== s.decks[p]) grant(6); break;
          case 19: if (chain.filter(i => rank(board[i].id) === 0).length >= 3) grant(4); break;
          case 20: if (crystal) grant(5); break;
          case 21: if (own.length === 1 && (row === 0 || row === rows-1)) grant(5); break;
          case 22: grant(2,friendly.filter(i => i !== cell && col(i) === col(cell))); break;
          case 23: if (s.moves >= 12 && own.length + foes.length === width) grant(6); break;
          default: variant(talents[n],true);
        }
      }
    }
    drain(s,p,events);
  }
  const api = Object.freeze({parts,talents,labels:relics.labels,vowText,code,id,slot,targets,portTargets,members,remove,put,validRig,validTalents,validVow,fire,drain,lastPulse});
  root.ArcForge = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
