// 从网页原型导出 Unity 灰盒：node tools/export.js  （需要 playwright）
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const root = path.join(__dirname, '..'), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 64, height: 64 } });
  p.on('pageerror', e => { console.error(e); process.exitCode = 1; });
  await p.addInitScript(() => { window.__LOW = 1; });
  await p.goto('file://' + path.join(root, 'village/index.html')); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  const out = await p.evaluate(() => {
    window.__freeze = 1; const G = __dbg.G, R = (v, n = 3) => +v.toFixed(n), skip = new Set(['bamboo', 'grass', 'vine', 'paper']);
    const parts = {}, chunks = []; let bytes = 0; const g = { asset: { version: '2.0', generator: 'village export' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] };
    const push = (arr, target) => { const u = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - u.length % 4) % 4; g.bufferViews.push({ buffer: 0, byteOffset: bytes, byteLength: u.length, target }); chunks.push(u, new Uint8Array(pad)); bytes += u.length + pad; return g.bufferViews.length - 1; };
    const acc = (arr, type, ct, count, target, ex) => { g.accessors.push({ bufferView: push(arr, target), componentType: ct, count, type, ...ex }); return g.accessors.length - 1; };
    const base = { earth: [.42, .33, .22], plaster: [.5, .48, .42], stone: [.3, .29, .26], pave: [.32, .32, .3], cobble: [.33, .32, .29], wood: [.13, .09, .065], tile: [.1, .105, .11], ground: [.12, .1, .065], bark: [.14, .11, .085], prop: [.2, .17, .14], cloth: [.18, .1, .09], dark: [.004, .004, .004], lit: [1, .6, .3], tv: [.4, .6, 1], water: [.03, .04, .038] }, mi = {};
    const mat = k => mi[k] ?? (g.materials.push({ name: 'M_' + k, pbrMetallicRoughness: { baseColorFactor: [...(base[k] || [.5, .5, .5]), 1], metallicFactor: 0, roughnessFactor: k === 'water' ? .1 : .9 }, ...(k === 'lit' || k === 'tv' ? { emissiveFactor: base[k] } : {}), ...(k === 'cloth' ? { doubleSided: true } : {}) }), mi[k] = g.materials.length - 1);
    const prim = (k, pos, nor, uv, idx) => { const n = pos.length / 3, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { const c = i % 3; mn[c] = Math.min(mn[c], pos[i]); mx[c] = Math.max(mx[c], pos[i]); } return { material: mat(k), attributes: { POSITION: acc(new Float32Array(pos), 'VEC3', 5126, n, 34962, { min: mn.map(Math.fround), max: mx.map(Math.fround) }), NORMAL: acc(new Float32Array(nor), 'VEC3', 5126, n, 34962), TEXCOORD_0: acc(new Float32Array(uv), 'VEC2', 5126, n, 34962) }, indices: n < 65535 ? acc(new Uint16Array(idx), 'SCALAR', 5123, idx.length, 34963) : acc(new Uint32Array(idx), 'SCALAR', 5125, idx.length, 34963) }; };
    // 每个部件以自身底部中心为原点，方便在 Unity 里单栋替换
    const piv = {}; V.B.forEach(b => piv[b.key] = [b.x, b.y, b.z]); V.OVER.forEach(o => piv[o.key] = [o.x, o.y, o.z]);
    for (const k in G.geo) { if (skip.has(k)) continue; const ge = G.geo[k], ix = ge.index.array, P = ge.attributes.position.array, N = ge.attributes.normal.array, T = ge.attributes.uv.array, own = G.own[k];
      own.forEach(([s, o], i) => { const e = i + 1 < own.length ? own[i + 1][0] : ix.length; if (e <= s) return; const q = ((parts[o] = parts[o] || {})[k] = parts[o][k] || { p: [], n: [], t: [], i: [], m: new Map() }), c = piv[o] || [0, 0, 0]; for (let a = s; a < e; a++) { const v = ix[a]; let j = q.m.get(v); if (j === undefined) { j = q.p.length / 3; q.m.set(v, j); q.p.push(P[v * 3] - c[0], P[v * 3 + 1] - c[1], P[v * 3 + 2] - c[2]); let nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2]; const l = Math.hypot(nx, ny, nz); if (l < .5) { nx = nz = 0; ny = 1; } else { nx /= l; ny /= l; nz /= l; } q.n.push(nx, ny, nz); q.t.push(T[v * 2], 1 - T[v * 2 + 1]); } q.i.push(j); } }); }
    const node = (name, prims, t) => { const n = { name }; if (prims) { g.meshes.push({ name, primitives: prims }); n.mesh = g.meshes.length - 1; } if (t) n.translation = t; g.nodes.push(n); g.scenes[0].nodes.push(g.nodes.length - 1); };
    for (const o of Object.keys(parts).sort()) node(o, Object.entries(parts[o]).map(([k, q]) => prim(k, q.p, q.n, q.t, q.i)), piv[o]);
    // 平滑行走碰撞面：不含台阶棱
    { const st = .25, p = [], n = [], t = [], ix = [], id = new Map(), at = (i, j) => { const k = i + ',' + j; if (id.has(k)) return id.get(k); const x = i * st, z = j * st; p.push(x, V.walkY(x, z), z); n.push(0, 1, 0); t.push(x, z); id.set(k, p.length / 3 - 1); return p.length / 3 - 1; }; for (let i = -160; i < 160; i++) for (let j = -360; j < 60; j++) if (V.walkSd((i + .5) * st, (j + .5) * st) < .2) ix.push(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j)); node('COL_walk', [prim('dark', p, n, t, ix)]); }
    // 多层地面：每个体积一块碰撞面，留出楼梯洞；地下按可走范围铺
    { const p = [], n = [], t = [], ix = [], quad = q => { const s = p.length / 3; q.forEach(c => { p.push(...c); n.push(0, 1, 0); t.push(c[0], c[2]); }); ix.push(s, s + 1, s + 2, s, s + 2, s + 3); };
      const cell = (x, z, g, f, ok) => { if (ok(x + g / 2, z + g / 2)) quad([[x, f(x, z + g), z + g], [x + g, f(x + g, z + g), z + g], [x + g, f(x + g, z), z], [x, f(x, z), z]]); };
      const st = V.under.find(u => u.stair), g = .2;
      for (const v of V.vols) { const R = Math.hypot(v.w, v.d) / 2 + g, i0 = Math.floor((v.x - R) / g), i1 = Math.ceil((v.x + R) / g), j0 = Math.floor((v.z - R) / g), j1 = Math.ceil((v.z + R) / g); for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) cell(i * g, j * g, g, (x, z) => V.volY(v, x, z), (x, z) => V.rectSd(v, x, z) < .02 && !V.inHole(v, x, z)); }
      for (let i = -70; i < 90; i++) for (let j = -150; j < 12; j++) cell(i * g, j * g, g, V.underAt, (x, z) => V.underSd(x, z) < .12);
      for (const q of V.CX.bank) quad([[q.x - .6, q.y, q.z + .3], [q.x + .6, q.y, q.z + .3], [q.x + .6, q.y, q.z - .3], [q.x - .6, q.y, q.z - .3]]);
      node('COL_walk_layers', [prim('ground', p, n, t, ix)]); }
    node('MARK_X', null, [10, 0, 0]); node('MARK_Z', null, [0, 0, 10]);
    g.buffers.push({ byteLength: bytes }); const enc = new TextEncoder(); let js = enc.encode(JSON.stringify(g)); const jp = (4 - js.length % 4) % 4, J = new Uint8Array(js.length + jp).fill(32); J.set(js); const tot = 28 + J.length + bytes, O = new Uint8Array(tot), D = new DataView(O.buffer); D.setUint32(0, 0x46546C67, true); D.setUint32(4, 2, true); D.setUint32(8, tot, true); D.setUint32(12, J.length, true); D.setUint32(16, 0x4E4F534A, true); O.set(J, 20); let o = 20 + J.length; D.setUint32(o, bytes, true); D.setUint32(o + 4, 0x004E4942, true); o += 8; for (const c of chunks) { O.set(c, o); o += c.length; }
    let s = ''; for (let i = 0; i < O.length; i += 32768) s += String.fromCharCode(...O.subarray(i, i + 32768));
    const L = { version: 10, note: 'right-handed, metres, +x east, -z north; use MARK_X / MARK_Z in the glb to map axes', spawn: { x: .5, y: R(V.walkY(.5, 5) ), z: 5 },
      lanes: Object.entries(V.LANES).map(([k, l]) => ({ id: k, name: l.name, tier: l.tier, length: R(l.len, 1), points: l.S.filter((q, i) => i % 3 === 0 || i === l.S.length - 1).map(q => ({ x: R(q.x), y: R(q.y), z: R(q.z), width: R(q.r * 2, 2), surface: V.isStair(k, q.s) ? 'stair' : l.surf })) })),
      yards: V.YARDS.map(y => ({ id: y.id, x: y.x, y: R(y.h), z: y.z, radius: y.r })),
      houses: V.B.map(b => ({ node: b.key, name: b.id || '', kind: b.kind, lane: b.lane || '', filler: !!b.infill, x: R(b.x), y: R(b.y), z: R(b.z), fx: R(b.nx, 4), fz: R(b.nz, 4), width: R(b.w, 2), depth: R(b.d, 2), eave: R(b.wall, 2) })),
      overpasses: V.OVER.map(o => ({ node: o.key, x: R(o.x), y: R(o.y), z: R(o.z), fx: R(o.nx, 4), fz: R(o.nz, 4), width: R(o.w, 2), depth: R(o.d, 2) })),
      floors: V.vols.map(v => ({ x: R(v.x), z: R(v.z), fx: R(v.nx, 4), fz: R(v.nz, 4), width: R(v.w, 2), depth: R(v.d, 2), y0: R(v.y0), y1: R(v.y1), indoor: !!v.cover })),
      doors: V.doors.map(d => ({ id: d.id, name: d.name, x: R(d.px), y: R(d.y), z: R(d.pz), fx: R(d.axis === 'x' ? d.F.nz : d.F.nx, 4), fz: R(d.axis === 'x' ? -d.F.nx : d.F.nz, 4), side: d.side, width: d.grate ? 1.35 : 1.2, height: d.grate ? 1.75 : 2.02 })),
      links: V.links.map(l => ({ id: l.id, ax: R(l.a[0]), ay: R(l.a[1]), az: R(l.a[2]), bx: R(l.b[0]), by: R(l.b[1]), bz: R(l.b[2]) })),
      views: __dbg.VIEWS.map((v, i) => { const f = v.f(); return { id: 'V' + String(i + 1).padStart(2, '0'), name: v.n, x: R(f.x), y: R((f.y ?? V.walkY(f.x, f.z)) + 1.6), z: R(f.z), dx: R(-Math.sin(f.yaw) * Math.cos(f.pitch), 4), dy: R(Math.sin(f.pitch), 4), dz: R(-Math.cos(f.yaw) * Math.cos(f.pitch), 4) }; }),
      lights: G.glow.map(q => ({ x: R(q.p[0]), y: R(q.p[1]), z: R(q.p[2]), color: '#' + q.c.toString(16).padStart(6, '0'), range: q.r, tv: !!q.tv })),
      fogZones: [{ id: 'base', x: 0, y: 0, z: 0, inner: 0, outer: 0, scale: 1 }, { id: 'stage', x: R(V.stage.x), y: 0, z: R(V.stage.z), inner: 3.4, outer: 7, scale: .42 }, { id: 'approach', x: .5, y: 0, z: 8, inner: 9, outer: 22, scale: .62 }],
      redSpots: __dbg.SPOTS.map(q => ({ x: R(q.x), y: R(q.y), z: R(q.z) })) };
    return { glb: btoa(s), layout: L, stats: { nodes: g.nodes.length, tris: g.accessors.filter(a => a.type === 'SCALAR').reduce((s, a) => s + a.count / 3, 0), mb: tot / 1e6 } };
  });
  const d = path.join(root, 'unity/Village'); fs.writeFileSync(d + '/village_blockout.glb', Buffer.from(out.glb, 'base64')); fs.writeFileSync(d + '/layout.json', JSON.stringify(out.layout, null, 1)); console.log(out.stats); await b.close();
})();
