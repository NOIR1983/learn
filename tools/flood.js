// 多层连通检查：node tools/flood.js
const V = require('../village/layout.js'), g = .15;
const T = { 村口: [.5, -5], 酒坊一层: [...V.CX.A.at(-3, 3), V.CX.A.L0], 酒坊天井: [...V.CX.A.at(-4, -3), V.CX.A.L0], 酒坊二层: [...V.CX.A.at(-3, 3), V.CX.A.L1], 酒坊阁楼: [...V.CX.A.at(2, -3), V.CX.A.L2], 跨街阁: [-4, -36.4, V.CX.D.L], 酒窖: [...V.CX.A.at(-3, -3), V.CX.A.C], 蓄水池: [5, -20, -.1], 井底: [13.25, -16.15, .1], 排水口外: [3.4, 2.7], 大屋一层: [...V.CX.C.at(-3, 5), V.CX.C.L0], 大屋天井: [...V.CX.C.at(0, 0), V.CX.C.L0], 大屋二层: [...V.CX.C.at(-3, 5), V.CX.C.L1], 大屋后房: [...V.CX.C.at(2, -5), V.CX.C.L1], 大屋顶层: [...V.CX.C.at(2, -5), V.CX.C.L2], 冷饭屋: [V.rects[2].x, V.rects[2].z], 主巷上段: [5, -45.4], 戏台: [0, -78] };
V.flood = (open, wells = true) => {
  V.doors.forEach(d => d.open = open === true || (open || []).includes(d.id));
  const s = [.5, -5].map((v, i) => i ? 5 : .5), y0 = V.laneY(s[0], s[1]), key = (i, j, y) => i + ',' + j + ',' + Math.round(y / .8), seen = new Map(), q = [[Math.round(s[0] / g), Math.round(s[1] / g), y0]]; seen.set(key(...q[0]), y0); const add = (i, j, y) => { const k = key(i, j, y); if (seen.has(k)) return; seen.set(k, y); q.push([i, j, y]); }; let up = {};
  while (q.length) { const [i, j, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const f = V.floorAt((i + a) * g, (j + b) * g, y); if (f !== null) add(i + a, j + b, f); }
    if (wells) for (const l of V.links) for (const [m, n] of [[l.a, l.b], [l.b, l.a]]) if (Math.hypot(i * g - m[0], j * g - m[2]) < .9 && Math.abs(y - m[1]) < .8) add(Math.round(n[0] / g), Math.round(n[2] / g), n[1]); }
  const has = t => { const y = t[2] ?? V.walkY(t[0], t[1]); for (let a = -4; a < 5; a++) for (let b = -4; b < 5; b++) for (let d = -1; d < 2; d++) if (seen.has(key(Math.round(t[0] / g) + a, Math.round(t[1] / g) + b, y + d * .4))) return true; return false; };
  return { cells: seen.size, seen, reach: Object.fromEntries(Object.entries(T).map(([k, t]) => [k, has(t)])) };
};
if (require.main === module) {
  const a = V.flood([]), b = V.flood(true), c = V.flood([], false);
  for (const k in T) console.log(k.padEnd(6, '　'), '关门', a.reach[k] ? '可' : '—', ' 不下井', c.reach[k] ? '可' : '—', ' 全开', b.reach[k] ? '可' : '✗');
  console.log('可走面积 ㎡', (a.cells * g * g).toFixed(0), (b.cells * g * g).toFixed(0));
  const miss = V.S.filter(q => q.lane && !b.seen.has([Math.round(q.x / g), Math.round(q.z / g), Math.round(q.y / .8)].join()) && V.floorAt(q.x, q.z, q.y) === null); console.log('断开的巷点', miss.length);
}
module.exports = V;
