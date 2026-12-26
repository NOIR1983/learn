// 多层连通检查：node tools/flood.js
const V = require('../village/layout.js'), g = .15;
const T = { 村口: [.5, -5], 酒坊一层: [...V.CX.A.at(-3, 3), V.CX.A.L0], 酒坊天井: [...V.CX.A.at(-4, -3), V.CX.A.L0], 酒坊二层: [...V.CX.A.at(-3, 3), V.CX.A.L1], 酒坊阁楼: [...V.CX.A.at(2, -3), V.CX.A.L2], 跨街阁: [-4, -36.4, V.CX.D.L], 酒窖: [...V.CX.A.at(-3, -3), V.CX.A.C], 蓄水池: [5, -20, -.1], 井底: [13.25, -16.15, .1], 排水口外: [3.4, 2.7], 大屋一层: [...V.CX.C.at(-3, 5), V.CX.C.L0], 大屋天井: [...V.CX.C.at(0, 0), V.CX.C.L0], 大屋二层: [...V.CX.C.at(-3, 5), V.CX.C.L1], 大屋后房: [...V.CX.C.at(2, -5), V.CX.C.L1], 大屋顶层: [...V.CX.C.at(2, -5), V.CX.C.L2], 过街楼上: [...V.CX.E.at(-.5, -.3), V.CX.E.L], 台后: [0, -81.75, V.CX.S.L], 祠堂: [...V.CX.G.at(-1, 0), V.CX.G.L], 祠后巷: [13.4, -65.9], 老树: [-18, -41.5], 冷饭屋: [...V.CX.R.at(-.9, 1.2), V.CX.R.L], 主巷上段: [5, -45.4], 闸板东半: [...V.CX.E.at(-.7, 1.2), V.CX.E.L], 戏台: [0, -78] };
const GOAL = [[.5, 5, V.laneY(.5, 5)], [0, -70, V.YARDS[2].h]];       // 村口、戏台坪
V.flood = (open, wells = true, from, stop) => {
  V.doors.forEach(d => d.open = open === true || (open || []).includes(d.id));
  const s = from || [.5, 5], y0 = from ? from[2] : V.laneY(s[0], s[1]), key = (i, j, y) => i + ',' + j + ',' + Math.round(y / .8), seen = new Map(), q = [[Math.round(s[0] / g), Math.round(s[1] / g), y0]]; seen.set(key(...q[0]), y0); const add = (i, j, y) => { const k = key(i, j, y); if (seen.has(k)) return; seen.set(k, y); q.push([i, j, y]); }; let up = {};
  const goal = new Set(); while (q.length) { const [i, j, y] = q.pop(); if (stop) { GOAL.forEach(([x, z, h], n) => { if (Math.abs(i * g - x) < .3 && Math.abs(j * g - z) < .3 && Math.abs(h - y) < .8) goal.add(n); }); if (goal.size === 2) return { ok: true, seen }; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const f = V.floorAt((i + a) * g, (j + b) * g, y); if (f !== null) add(i + a, j + b, f); }
    if (wells) for (const l of V.links) for (const [m, n] of l.oneway ? [[l.a, l.b]] : [[l.a, l.b], [l.b, l.a]]) if (Math.hypot(i * g - m[0], j * g - m[2]) < .9 && Math.abs(y - m[1]) < .8) add(Math.round(n[0] / g), Math.round(n[2] / g), n[1]); }
  const has = t => { const y = t[2] ?? V.walkY(t[0], t[1]); for (let a = -4; a < 5; a++) for (let b = -4; b < 5; b++) for (let d = -1; d < 2; d++) if (seen.has(key(Math.round(t[0] / g) + a, Math.round(t[1] / g) + b, y + d * .4))) return true; return false; };
  return { cells: seen.size, seen, reach: Object.fromEntries(Object.entries(T).map(([k, t]) => [k, has(t)])) };
};
// 防锁死：从 from 出发，只开“摸得到、又站对了边”的门，反复扩张，返回最终能到的地方和开门顺序
V.escape = (from, open = []) => {
  open = open.slice(); for (;;) {
    const r = V.flood(open, true, from, true); if (r.ok) return { ...r, open }; let n = 0;
    for (const d of V.doors) { if (open.includes(d.id)) continue; const F = d.F, X = F.at(d.lx, d.lz), y = d.y ?? d.v.y1; for (const [k, h] of r.seen) { const [i, j] = k.split(','), dx = i * g - X[0], dz = j * g - X[1]; if (Math.hypot(dx, dz) > 1.6 || Math.abs(h - y) > 1.1) continue; const l = d.axis === 'x' ? dx * F.nz - dz * F.nx : dx * F.nx + dz * F.nz; if (!d.side || l * d.side > 0) { open.push(d.id); n++; break; } } }
    if (!n) return { ...r, ok: false, open };
  }
};
if (require.main === module) {
  const a = V.flood([]), b = V.flood(true), c = V.flood([], false);
  for (const k in T) console.log(k.padEnd(6, '　'), '关门', a.reach[k] ? '可' : '—', ' 不下井', c.reach[k] ? '可' : '—', ' 全开', b.reach[k] ? '可' : '✗');
  console.log('可走面积 ㎡', (a.cells * g * g).toFixed(0), (b.cells * g * g).toFixed(0));
  const miss = V.S.filter(q => q.lane && !b.seen.has([Math.round(q.x / g), Math.round(q.z / g), Math.round(q.y / .8)].join()) && V.floorAt(q.x, q.z, q.y) === null); console.log('断开的巷点', miss.length);
  // 隘门断面：在门前后 5 米内局部扩散，关着必须过不去，开着必须过得去
  for (const d of V.bars) { if (d.slab) continue; const t = [0, 1].map(o => { V.doors.forEach(e => e.open = false); d.open = !!o; const q0 = d.F.at(0, -.9), q = [[Math.round(q0[0] / .1), Math.round(q0[1] / .1), V.laneY(...q0)]], seen = new Set([q[0][0] + ',' + q[0][1]]); let hit = false; while (q.length) { const [i, j, y] = q.pop(); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const x = (i + a) * .1, z = (j + b) * .1, k = (i + a) + ',' + (j + b); if (seen.has(k) || Math.hypot(x - d.x, z - d.z) > 5) continue; const f = V.floorAt(x, z, y); if (f === null) continue; seen.add(k); q.push([i + a, j + b, f]); if ((x - d.x) * d.F.nx + (z - d.z) * d.F.nz > .9 && V.LANES[d.lane].S.some(s => Math.hypot(s.x - x, s.z - z) < s.r)) hit = true; } } return hit; }); console.log(d.id, '关着', t[0] ? '✗能过' : '挡住', ' 开着', t[1] ? '能过' : '✗过不去', ' 门洞净宽', (2 * d.ow).toFixed(2)); }
  // 闸板：两层各自的断面。升＝楼面断、街面通；落＝楼面通、街面断
  const cross = (lvl) => { const E = V.CX.E, G = E.gate, y0 = lvl ? E.L : G.lo, q0 = E.at(-.1, -.7), q = [[Math.round(q0[0] / .1), Math.round(q0[1] / .1), lvl ? y0 : V.laneY(...q0)]], seen = new Set([q[0][0] + ',' + q[0][1]]); while (q.length) { const [i, j, y] = q.pop(); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const x = (i + a) * .1, z = (j + b) * .1, k = (i + a) + ',' + (j + b); if (seen.has(k) || Math.hypot(x - G.x, z - G.z) > 3.2) continue; const f = V.floorAt(x, z, y); if (f === null || Math.abs(f - y0) > .9) continue; seen.add(k); q.push([i + a, j + b, f]); if ((x - G.x) * G.nx + (z - G.z) * G.nz > .6) return true; } } return false; };
  for (const [g, a, b] of [['up', false, true], ['down', true, false]]) { V.story.set(0, g); const u = cross(1), d = cross(0); console.log('闸板', g === 'up' ? '升' : '落', ' 楼面', u ? '通' : '断', ' 街面', d ? '通' : '断', u === a && d === b ? '对' : '✗'); }
  // 不同屋子的可站区不得直接相连（过道、门、阁道除外）
  { let bad = new Map(); for (const st of [0, 1, 2]) { V.story.set(st); const f = V.flood(true); for (const [k, y] of f.seen) { const [i, j] = k.split(',').map(Number), h = V.homesAt(i * g, j * g, y); if (h.length > 1) bad.set('重叠 ' + h.join('/'), [i * g, j * g, y]); if (!h.length) continue; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const y2 = V.floorAt((i + a) * g, (j + b) * g, y); if (y2 === null) continue; const h2 = V.homesAt((i + a) * g, (j + b) * g, y2); if (h2.length && !h2.some(q => h.includes(q))) bad.set(h + '→' + h2, [i * g, j * g, y]); } } } console.log('屋子之间意外相连', bad.size ? '✗ ' + JSON.stringify([...bad]) : '无'); }
  // 三种剧情状态 × 闸板两态 × 各起点：都要能回到村口和戏台坪，且除锁着的祠后巷外处处可达
  for (const st of [0, 1, 2]) for (const gt of ['up', 'down']) { V.story.set(st, gt); const out = []; for (const k in T) { if (['村口', '台后', '祠堂', '祠后巷', '过街楼上', '老树', '主巷上段', '蓄水池', '冷饭屋', '大屋一层', '大屋天井', '大屋顶层'].indexOf(k) < 0) continue; const p = T[k], y = p[2] ?? V.walkY(p[0], p[1]), s = [0, .15, -.15, .3, -.3].flatMap(a => [0, .15, -.15].map(b => [p[0] + a, p[1] + b])).find(q => V.floorAt(...q, y) !== null), r = V.escape([...s, y], st ? ['大屋顶门'] : []); if (!r.ok) out.push(k); }
    const E = V.CX.E, t = E.at(...E.trap), r = V.escape([Math.round(t[0] / g) * g, Math.round(t[1] / g) * g, E.L]); if (!r.ok) out.push('活板那半'); const v = V.flood(st ? ['大屋顶门'] : []); console.log(['初始', '开过顶门', '上过戏台'][st], '闸板' + (gt === 'up' ? '升' : '落'), out.length ? '✗锁死 ' + out : '各起点都出得去', ' 不开门到不了：' + (Object.keys(T).filter(k => !v.reach[k]).join('、') || '无')); }
  V.story.set(0);
}
module.exports = V;
