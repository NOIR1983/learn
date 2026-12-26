// 掏空的屋：内墙、楼板、楼梯、过道、门洞窗洞和占位家具。数据全部来自 layout.js 的 V.rooms / V.passes
// 整段在 V.quiet 里跑，不动公用随机数。乙要换家具：G.roomProp[k] = (R, p, kit) => {…}，有登记的就不画占位
{
  const { mix, clamp, noise, rooms, passes, carve, B, doors, laneY, rectSd } = V, { surf, quad, box, tube, pot, v3, K } = G.kit;
  G.roomProp = {};
  const WALL = { plaster: [.6, .57, .52], earth: [.72, .66, .58], wood: [.6, .5, .42], stone: [.6, .61, .58] }, WD = [.5, .42, .35], SDV = { 前: [0, 1], 后: [0, -1], 右: [1, 0], 左: [-1, 0] };
  const loc = (F, x, z) => { const dx = x - F.x, dz = z - F.z; return [dx * F.nz - dz * F.nx, dx * F.nx + dz * F.nz]; }, inR = (c, x, z, m = 0) => { const [a, b] = loc(c.F, x, z); return a > c.x0 - m && a < c.x1 + m && b > c.z0 - m && b < c.z1 + m; };
  // 地形：屋底压低，门口那一小段也压到门槛以下
  const HR = Object.values(rooms).filter(R => !R.ug).map(R => { const p = passes.filter(q => !q.ug && (q.a === R.id || q.b === R.id) && q.kind === 'pass'); return { b: R.b, y: Math.min(R.L, ...p.map(q => q.a === R.id ? q.y0 : q.y1)) - .45 }; });
  G.digRoom = (x, z, y) => { for (const h of HR) if (rectSd(h.b, x, z) < .7) y = Math.min(y, h.y); { const inLane = V.laneSd(x, z) < -.12, y0 = y; for (const c of carve) if (inR(c, x, z, .75)) y = Math.min(y, inLane ? y0 - .16 : c.y - .4); if (inLane && inR(carve[carve.length - 1], x, z, 2.4)) y = Math.min(y, y0 - .5); } for (const p of passes) { const c = [0, 1].map(i => (p.A[0][i] + p.A[1][i] + p.B[0][i] + p.B[1][i]) / 4); if (p.kind === 'pass' && !p.ug && Math.hypot(x - c[0], z - c[1]) < 1.6) y = Math.min(y, Math.min(p.y0, p.y1) - .4); } return y; };
  const cells = (a, s) => { a = [...new Set(a.map(v => +v.toFixed(3)))].sort((p, q) => p - q); const r = [a[0]]; for (let i = 1; i < a.length; i++) { const n = Math.max(1, Math.ceil((a[i] - a[i - 1]) / s - .01)); for (let k = 1; k <= n; k++) r.push(mix(a[i - 1], a[i], k / n)); } return r; };
  const two = (m, a, b, c, d, t, xf, uv) => { quad(m, a, b, c, d, t, xf, uv); quad(m, d, c, b, a, t, xf, uv && ((u, v) => uv(u, 1 - v))); };

  const build = () => {
    const light = G.lights;
    for (const R of Object.values(rooms)) {
      G.owner = R.b.key; const F = R.F, xf = (x, y, z) => { const p = F.at(x, z); return [p[0], y, p[1]]; }, top = R.L + R.H, tn = WALL[R.mat], sc = 3;
      const len = { 前: [R.x0, R.x1], 后: [R.x0, R.x1], 左: [R.z0, R.z1], 右: [R.z0, R.z1] }, pt = (s, t, y, o = 0) => { const q = SDV[s]; return q[0] ? [(q[0] > 0 ? R.x1 : R.x0) + q[0] * o, y, t] : [t, y, (q[1] > 0 ? R.z1 : R.z0) + q[1] * o]; };
      // 顶在哪：有上层的屋，墙一直到最上一层的顶
      const wt = Math.max(top, ...R.floors.map(f => f.L + f.H)), lo = Math.min(R.L, ...R.stairs.filter(() => R.pit).map(s => Math.min(s.y0, s.y1)));
      const pitAt = s => { const q = SDV[s], i = q[0] ? q[0] > 0 ? 1 : 0 : q[1] > 0 ? 3 : 2; return s !== R.pitTop && Math.abs(R.pit[i] - R[['x0', 'x1', 'z0', 'z1'][i]]) < .08; };      // 梯坑的这一边贴着屋墙：屋墙往下砌到坑底
      const bar = (s, t, y, w, h, o = 0, c = WD, th = .16) => { const p = pt(s, t, y, o), a = SDV[s][0]; box('wood', p[0], y, p[2], a ? th : w, h, a ? w : th, c, xf); };
      for (const s of ['前', '右', '后', '左']) {
        const [a, b] = len[s], ops = R.ops.filter(o => o.s === s), X = cells([a, b, ...ops.flatMap(o => [Math.max(a, o.c - o.w / 2), Math.min(b, o.c + o.w / 2)]), ...(R.pitTop && pitAt(s) ? SDV[s][0] ? R.pit.slice(2) : R.pit.slice(0, 2) : [])], 1), y0 = lo < R.L && (R.pitTop ? pitAt(s) : s === '左') ? lo : R.L, Y = cells([y0, wt, R.L, ...ops.flatMap(o => [o.y0, o.y1])], .8).filter(y => y > y0 - .002 && y < wt + .002), fl = s === '前' || s === '左' ? -1 : 1;
        for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1; i++) {
          const mx = (X[i] + X[i + 1]) / 2, my = (Y[j] + Y[j + 1]) / 2; if (ops.some(o => Math.abs(mx - o.c) < o.w / 2 && my > o.y0 && my < o.y1)) continue; if (my < R.L - .01 && !(R.pit && (SDV[s][0] ? mx > R.pit[2] && mx < R.pit[3] : mx > R.pit[0] && mx < R.pit[1]))) continue;
          const l = fl > 0 ? X[i] : X[i + 1], r = fl > 0 ? X[i + 1] : X[i], g = q => { const k = clamp((q[1] - R.L) / 1.1 + .5 * noise(q[0] * 1.7 + R.id, q[2] * 1.7), 0, 1); return tn.map((c, i) => c * mix(.5, 1, k) * [.95, 1, .95][i] ** (1 - k)); };
          surf(R.mat, 1, 1, (u, v) => pt(s, mix(l, r, u), mix(Y[j], Y[j + 1], v)), (u, v) => [(mix(l, r, u) + R.id) / sc, mix(Y[j], Y[j + 1], v) / sc], (u, v, q) => g(q), xf);
        }
        // 洞口：临巷的门窗自己画洞壁；过道的洞壁在下面按两头连
        for (const o of ops) {
          const l = o.c - o.w / 2, r = o.c + o.w / 2; if (o.kind !== 'home') { bar(s, o.c, o.y1 + .08, o.w + .36, .17, .04); if (o.kind !== 'win') for (const t of [l - .05, r + .05]) bar(s, t, (o.y0 + o.y1) / 2, .1, o.y1 - o.y0, .04); }
          if (o.link || o.kind === 'home') { if (o.kind === 'home') { light.push([...(p => [p[0], o.y0 + 1.2, p[2]])(xf(...pt(s, o.c, 0))), .2]); } continue; }
          const dr = o.kind === 'door', D = dr ? .38 + .24 : .6, yo = dr ? R.b.y + R.dw[1] : o.y0, c = [.46, .4, .35], P = (t, y, k) => pt(s, t + (o.skew || 0) * k, y, k * D), m = dr ? R.mat : 'wood', q = [[l, o.y0, l, o.y1], [r, o.y1, r, o.y0], [l, o.y1, r, o.y1], [r, o.y0, l, o.y0]];
          for (const [t0, a0, t1, a1] of q) { const oy = y => y === o.y0 ? yo : y; two(t0 !== t1 && a0 === o.y0 ? dr ? 'pave' : 'wood' : m, P(t0, a0, 0), P(t0, oy(a0), 1), P(t1, oy(a1), 1), P(t1, a1, 0), c, xf, (u, v) => [u * .3, v * .4]); }
          const w = xf(...pt(s, o.c, 0)); light.push([w[0], (o.y0 + o.y1) / 2, w[2], dr ? .28 : .42]);
          if (o.bars) { const n = Math.round(o.w / .13); for (let i = 1; i < n; i++) bar(s, l + i * o.w / n, (o.y0 + o.y1) / 2, .04, o.y1 - o.y0, .3, WD, .04); }
        }
      }
      // 楼地面、楼板、顶
      const slab = (m, y, r, holes, c, dn) => { const X = cells([r[0], r[1], ...holes.flatMap(h => [clamp(h[0], r[0], r[1]), clamp(h[1], r[0], r[1])])], 1), Z = cells([r[2], r[3], ...holes.flatMap(h => [clamp(h[2], r[2], r[3]), clamp(h[3], r[2], r[3])])], 1); for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) { const mx = (X[i] + X[i + 1]) / 2, mz = (Z[j] + Z[j + 1]) / 2; if (holes.some(h => mx > h[0] && mx < h[1] && mz > h[2] && mz < h[3])) continue; const a = [X[i], y, Z[j]], b = [X[i + 1], y, Z[j]], e = [X[i + 1], y, Z[j + 1]], f = [X[i], y, Z[j + 1]]; quad(m, ...(dn ? [a, b, e, f] : [f, e, b, a]), c, xf, (u, v) => [mix(X[i], X[i + 1], u) / 1.7, mix(Z[j], Z[j + 1], dn ? v : 1 - v) / 1.7]); } };
      const all = [R.x0, R.x1, R.z0, R.z1], hs = R.pit ? [R.pit] : []; slab(R.floor === 'wood' ? 'wood' : R.floor, R.L, all, hs, R.floor === 'wood' ? [.7, .6, .5] : R.floor === 'ground' ? [1.1, 1, .85] : [.78, .77, .72]);
      const joist = (y, r, holes, dy) => { for (let x = r[0] + .35; x < r[1]; x += .8) { let a = r[2]; for (const h of [...holes.filter(h => x > h[0] - .08 && x < h[1] + .08).sort((p, q) => p[2] - q[2]), [0, 0, r[3]]]) { if (h[2] - a > .1) box('wood', x, y - dy, (a + h[2]) / 2, .13, .16, h[2] - a, WD, xf); a = h[3]; } } };
      slab('wood', wt, all, [], [.42, .36, .31], 1); joist(wt, all, [], .08);
      for (const f of R.floors) { const r = [f.x0, f.x1, f.z0, f.z1]; slab('wood', f.L, r, f.holes, [.74, .63, .53]); slab('wood', f.L - .1, r, f.holes, [.42, .36, .31], 1); joist(f.L - .1, r, f.holes, .08); if (f.z1 < R.z1 - .1) box('wood', (f.x0 + f.x1) / 2, f.L - .09, f.z1, f.x1 - f.x0, .2, .12, WD, xf); for (const h of f.holes) for (const [x, z, w, d] of [[(h[0] + h[1]) / 2, h[2], h[1] - h[0], .1], [(h[0] + h[1]) / 2, h[3], h[1] - h[0], .1], [h[0], (h[2] + h[3]) / 2, .1, h[3] - h[2]], [h[1], (h[2] + h[3]) / 2, .1, h[3] - h[2]]]) if (x > r[0] + .05 && x < r[1] - .05 && z > r[2] + .05 && z < r[3] - .05) box('wood', x, f.L - .08, z, w, .2, d, WD, xf); }
      const rail = (x0, z0, x1, z1, y) => { const L = Math.hypot(x1 - x0, z1 - z0), h = Math.abs(x1 - x0) > Math.abs(z1 - z0); for (const [e, k] of [[.9, .07], [.16, .05]]) box('wood', (x0 + x1) / 2, y + e, (z0 + z1) / 2, h ? L : k, k, h ? k : L, [.62, .52, .43], xf); const n = Math.max(2, Math.round(L / .26)); for (let i = 0; i <= n; i++) box('wood', mix(x0, x1, i / n), y + .47, mix(z0, z1, i / n), .045, .9, .045, [.6, .5, .42], xf); };
      // 梯
      for (const s of R.stairs) {
        const dy = Math.abs(s.y1 - s.y0), n = Math.max(2, Math.round(dy / .19)), x = s.ax === 'x', a = x ? s.x0 : s.z0, b = x ? s.x1 : s.z1, w = x ? s.z1 - s.z0 : s.x1 - s.x0, c = x ? (s.z0 + s.z1) / 2 : (s.x0 + s.x1) / 2, up = s.y1 > s.y0, pit = !!R.pit, y00 = Math.min(s.y0, s.y1), st = pit || dy < 1.6, rn = (b - a) / n;
        for (let i = 0; i < n; i++) { const m = a + (i + .5) * rn, y = mix(s.y0, s.y1, (up ? i + 1 : i) / n), h = st ? y - y00 + .06 : .055; box(st ? 'pave' : 'wood', x ? m : c, y - h / 2, x ? c : m, x ? rn + .03 : w - .02, h, x ? w - .02 : rn + .03, st ? [.8, .79, .74] : [.72, .61, .51], xf, st ? .6 : 1); }
        if (!st) for (const e of [-1, 1]) { const o = c + e * (w / 2 - .02), P = (t, d) => { const m = mix(a, b, t), y = mix(s.y0, s.y1, t) + d; return x ? [m, y, o] : [o, y, m]; }, G0 = t => { const m = mix(a, b, t); return x ? [m, y00, o] : [o, y00, m]; }; for (let i = 0; i < 8; i++) { const t = i / 8, u = (i + 1) / 8; two('wood', P(t, -.2), P(u, -.2), P(u, .06), P(t, .06), [.55, .46, .38], xf, (u, v) => [u, v * .2]); two('wood', G0(t), G0(u), P(u, -.18), P(t, -.18), [.45, .38, .32], xf, (p, v) => [p * .4 + i * .4, v]); } }
      }
      if (R.pitTop) { const p = R.pit; for (const s of ['前', '右', '后', '左']) { if (s === R.pitTop || pitAt(s)) continue; const q = SDV[s], e = q[0] ? [[p[q[0] > 0 ? 1 : 0], p[2]], [p[q[0] > 0 ? 1 : 0], p[3]]] : [[p[0], p[q[1] > 0 ? 3 : 2]], [p[1], p[q[1] > 0 ? 3 : 2]]]; two('stone', [e[0][0], lo, e[0][1]], [e[1][0], lo, e[1][1]], [e[1][0], R.L, e[1][1]], [e[0][0], R.L, e[0][1]], [.6, .62, .58], xf, (u, v) => [u * 1.2, v]); if (R.id !== 9) rail(...e[0], ...e[1], R.L); } }
      else if (R.pit) { const p = R.pit, y = lo; for (const z of [p[2], p[3]]) if (z > R.z0 + .05 && z < R.z1 - .05) { two(R.mat === 'plaster' ? 'stone' : 'stone', [p[0], y, z], [p[1], y, z], [p[1], R.L, z], [p[0], R.L, z], [.6, .62, .58], xf, (u, v) => [u * .6, v * .5]); rail(p[0], z, p[1], z, R.L); } else two('stone', [p[0], y, z], [p[1], y, z], [p[1], R.L, z], [p[0], R.L, z], [.6, .62, .58], xf, (u, v) => [u * .6, v * .5]); }
      if (R.id === 16) { const f = R.floors[0], h = f.holes[0]; rail(R.x0, f.z1, h[0], f.z1, f.L); rail(h[0], h[2], h[0], f.z1, f.L); }
      if (R.id === 10) { const f = R.floors[0], h = f.holes[0]; rail(h[0], h[3], h[1], h[3], f.L); rail(h[1], h[2], h[1], h[3], f.L); }
      // 门前隔着院墙的，砌两道短墙把门口和巷子接上
      if (R.porch) { const q = R.porch, D = R.b.d / 2, z0 = D + .02, Z1 = [-1, 1].map(s => { const X = q.dx + s * (q.w / 2 + .15); let z = D + .3; while (z < D + q.d + .12 && [-.17, .17].every(e => V.laneSd(...F.at(X + e, z)) > .05)) z += .04; return z; }), z1 = Math.max(...Z1), yb = Math.min(q.y0, q.y1) - .9, h = Math.max(q.y0, q.y1) + 2.35; for (const s of [-1, 1]) { const x = q.dx + s * (q.w / 2 + .15), z1 = Z1[(s + 1) / 2]; box('stone', x, (yb + yb + 1.7) / 2, (z0 + z1) / 2, .32, 1.7, z1 - z0, [.8, .82, .78], xf, .45); box(R.b.zone === 'high' || R.mat === 'earth' ? 'earth' : 'plaster', x, (yb + 1.7 + h) / 2, (z0 + z1) / 2, .3, h - yb - 1.7, z1 - z0, [.7, .66, .6], xf, .33); box('tile', x, h + .05, (z0 + z1) / 2, .5, .1, z1 - z0 + .12, [.75, .75, .78], xf); } box('wood', q.dx, h - .1, z1 - .1, q.w + .5, .2, .3, WD, xf); surf('tile', 28, 3, (u, v) => [q.dx + (u - .5) * (q.w + .7), h + .06 + .28 * Math.sin(v * Math.PI) + .035 * Math.abs(Math.sin(u * 22)), z1 + .28 - v * .75], (u, v) => [u * 1.1, v * .5], [.8, .8, .82], xf); surf('wood', 2, 1, (u, v) => [q.dx - (u - .5) * (q.w + .7), h + .03, z1 + .28 - v * .75], (u, v) => [u, v * .4], [.45, .4, .35], xf); }
      if (R.dw) { const D = R.b.d / 2 + .24, y0 = R.b.y + R.dw[1], z1 = R.b.d / 2 + (R.porch ? R.porch.d + .35 : .75), p = F.at(R.dw[0], z1), y1 = laneY(...p), w = R.porch ? R.porch.w + .1 : 1.2, n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / .17)), m = Math.max(n, Math.round((z1 - D) / .5)); for (let i = 0; i < m; i++) { const y = mix(y0, y1, (i + .5) / m); for (let c = 0; c < 5; c++) { const x = R.dw[0] + (c - 2) * w / 5, z = mix(D, z1, (i + .5) / m); if (V.laneSd(...F.at(x, z)) > -.05) box('pave', x, y - .3, z, w / 5 + .004, .6, (z1 - D) / m + .01, [.82, .82, .78], xf, .6); } } }
      // 地下：三道石肋托着上头的墙基；腌窖的梁、钩、吊物
      if (R.ug) { const lz = R.z1 - R.z0 > R.x1 - R.x0; for (const t of [.2, .5, .8]) lz ? box('stone', (R.x0 + R.x1) / 2, top - .09, mix(R.z0, R.z1, t), R.x1 - R.x0, .18, .3, [.7, .7, .66], xf) : box('stone', mix(R.x0, R.x1, t), top - .09, (R.z0 + R.z1) / 2, .3, .18, R.z1 - R.z0, [.7, .7, .66], xf);
        if (R.hooks) { for (const e of [-1, 1]) box('wood', (R.x0 + R.x1) / 2 + e * .35, top - .24, (R.z0 + R.z1) / 2, .1, .12, R.z1 - R.z0, WD, xf); for (const h of R.hooks) { box('prop', h.x, top - .38, h.z, .02, .18, .02, [.05, .05, .05], xf); if (!h.empty) box('prop', h.x, R.L + .98, h.z, .3, 1.3, .3, [.42, .38, .32], xf); } } }
      // 占位家具
      for (const p of R.props) { if (G.roomProp[p.k]) { G.roomProp[p.k](R, p, { ...G.kit, xf }); continue; } G.tag = p.tag || 0; prop(R, p, xf); G.tag = 0; }
      for (const l of R.lamps) { light.push([...l.p, .5]); G.glow.push({ p: l.p, c: l.c, i: l.i, r: l.r, s: l.k === '油灯' || l.k === '吊灯' || l.k === '灶火' ? .22 : .01, pr: [43, 16, 24, 26, 37].includes(R.id) ? .7 : 1.5, room: R.id }); if (l.k === '吊灯') box('prop', l.x, (l.y - .1 + wt) / 2, l.z, .012, wt - l.y + .1, .012, [.05, .05, .05], xf); if (l.k === '油灯' || l.k === '吊灯') { box('prop', l.x, l.y - .16, l.z, .1, .07, .1, [.1, .08, .06], xf); box('lit', l.x, l.y - .08, l.z, .035, .08, .035, [1, .75, .4], xf); } }
    }
    for (const p of passes) {
      const ra = rooms[p.a], rb = rooms[p.b], [A0, A1] = p.A, [B0, B1] = p.B, P = (q, y) => [q[0], y, q[1]], h = p.h, m = p.kind === 'win' ? 'wood' : (ra || rb).mat, c = [.5, .45, .4], n = Math.abs(p.y1 - p.y0) > .22 ? Math.ceil(Math.abs(p.y1 - p.y0) / .19) : 0; G.owner = (rb || ra).b.key;
      for (const [a, b] of [[A0, B0], [A1, B1]]) two(m, P(a, p.y0 - .05), P(b, p.y1 - .05), P(b, p.y1 + h), P(a, p.y0 + h), c, undefined, (u, v) => [u * .35, v * .6]);
      two('wood', P(A0, p.y0 + h), P(B0, p.y1 + h), P(B1, p.y1 + h), P(A1, p.y0 + h), [.42, .36, .31], undefined, (u, v) => [u * .6, v * .5]);
      if (!n) two(m === 'wood' ? 'wood' : 'pave', P(A0, p.y0 + .004), P(B0, p.y1 + .004), P(B1, p.y1 + .004), P(A1, p.y0 + .004), [.75, .74, .7], undefined, (u, v) => [u * .6, v * .6]);
      else for (let i = 0; i < n + 1; i++) { const t0 = i / (n + 1), t1 = (i + 1) / (n + 1), y = mix(p.y0, p.y1, i / n), g = (a, b, t) => [mix(a[0], b[0], t), y, mix(a[1], b[1], t)], q = [g(A0, B0, t0), g(A0, B0, t1), g(A1, B1, t1), g(A1, B1, t0)]; two('pave', ...q, [.75, .74, .7], undefined, (u, v) => [u * .2, v * .6]); if (i) two('pave', q[0], q[3], ...[q[3], q[0]].map(e => [e[0], y + (p.y0 - p.y1) / n, e[2]]), [.5, .5, .47], undefined, (u, v) => [u * .6, v * .1]); }
      if (p.bars && p.a !== 'C') for (const [a, b] of [[A0, A1]]) for (let i = 1; i < 7; i++) { const x = mix(a[0], b[0], i / 7), z = mix(a[1], b[1], i / 7); box('wood', x, p.y0 + h / 2, z, .04, h, .04, WD); }
      const c0 = [(A0[0] + A1[0]) / 2, (A0[1] + A1[1]) / 2]; if (p.a === 'C' || p.b === 'C') light.push([c0[0], p.y0 + h / 2, c0[1], .3]);
    }
    feast();
    for (const d of doors) if (d.room) { const p = d.F.at(d.lx, d.lz); d.px = p[0]; d.pz = p[1]; G.leaf.push(d); }
  };
  // 粗家具：桌案是板加腿，箱柜是整块，灶台多两口锅
  const prop = (R, p, xf) => {
    const { k, x, z, w, d, h, y } = p, c = [.62, .52, .43], c2 = [.46, .38, .32]; if (!h) return; if (k === '隔板' || k === '药柜') return void box('wood', x, y + h / 2, z, w, h, d, c, xf);
    const legs = (t = .05, yy = h) => { box('wood', x, y + yy - t / 2, z, w, t, d, c, xf); for (const i of [-1, 1]) for (const j of [-1, 1]) box('wood', x + i * (w / 2 - .06), y + (yy - t) / 2, z + j * (d / 2 - .06), .07, yy - t, .07, c2, xf); };
    if (k === '灶台') { box('earth', x, y + h / 2 - .04, z, w, h - .08, d, [.6, .55, .5], xf, .5); box('stone', x, y + h - .04, z, w + .06, .08, d + .06, [.6, .6, .57], xf, .5); for (const s of [-.3, .3]) surf('prop', 14, 2, (u, v) => { const a = -u * 6.28318, r = [.25, .2, 0][Math.round(v * 2)]; return [x + s + Math.cos(a) * r, y + h + [.015, -.01, -.03][Math.round(v * 2)] + .01, z + Math.sin(a) * r]; }, (u, v) => [u, v], [.05, .05, .05], xf); const f = z > 0 ? z - d / 2 - .012 : z + d / 2 + .012; for (const s of [-.3]) box('lit', x + s, y + .24, f, .26, .2, .02, [.9, .32, .08], xf); }
    else if (k === '水缸') { const q = xf(x, y, z); pot(q[0], y, q[2], w / 2, h, [.06, .046, .036]); }
    else if (k === '石槽') { box('stone', x, y + h / 2, z, w, h, d, [.75, .78, .74], xf, .5); box('prop', x, y + h + .004, z, w - .16, .01, d - .14, [.02, .025, .012], xf); }
    else if (k === '牛桩') tube('bark', v3(...xf(x, y - .1, z)), v3(...xf(x, y + h, z)), .08, .07, [.6, .52, .42], 7);
    else if (k === '货架' || k === '布架') { for (const s of [-1, 1]) for (const j of [-1, 1]) box('wood', x + s * (w / 2 - .04), y + h / 2, z + j * (d / 2 - .04), .06, h, .06, c2, xf); for (let i = 0; i < 4; i++) box('wood', x, y + .2 + i * (h - .25) / 3, z, w, .035, d, c, xf); }
    else if (k === '晾布的竹竿') { for (const s of [-1, 1]) tube('bark', v3(...xf(x + s * w / 2, y, z)), v3(...xf(x + s * (w / 2 - .05), y + h, z)), .03, .025, [.95, .9, .6], 6); tube('bark', v3(...xf(x - w / 2 - .1, y + h - .04, z)), v3(...xf(x + w / 2 + .1, y + h - .04, z)), .025, .02, [.95, .9, .6], 6); }
    else if (k === '绞架') { for (const s of [-1, 1]) { for (const j of [-1, 1]) tube('bark', v3(...xf(x + s * w / 2, y, z + j * d / 2)), v3(...xf(x + s * w / 2, y + h, z)), .045, .04, [.62, .52, .42], 6); box('wood', x + s * w / 2, y + h - .1, z, .07, .5, .4, c, xf); } box('wood', x, y + .12, z, w, .09, .1, c2, xf); }
    else if (k === '竹篾架子') { for (const s of [-1, 1]) tube('bark', v3(...xf(x + s * w / 2, y, z + .15)), v3(...xf(x + s * w / 2, y + h * .75, z - .1)), .025, .02, [.9, .85, .58], 5); tube('bark', v3(...xf(x - w / 2, y + h * .6, z - .05)), v3(...xf(x + w / 2, y + h * .6, z - .05)), .02, .02, [.9, .85, .58], 5); }
    else if (k === '床架') { legs(.06); for (const s of [-1, 1]) box('wood', x + s * (w / 2 - .04), y + h + .22, z, .06, .45, d, c2, xf); }
    else if (k === '麻袋' || k === '箩筐') { box('cloth', x, y + h / 2, z, w, h, d, [.1, .08, .05], xf); }
    else if (k === '柜台' || k === '登记台' || k === '供桌' && 0) { box('wood', x, y + h / 2 - .03, z, w, h - .06, d, c2, xf); box('wood', x, y + h - .025, z, w + .1, .05, d + .1, c, xf); }
    else if (k === '箱笼' || k === '谷箱') { box('wood', x, y + h / 2, z, w, h, d, c, xf); box('wood', x, y + h + .02, z, w + .05, .05, d + .05, c2, xf); }
    else legs();
  };
  // ---------- 戏台坪：上山是喜宴，下山是四副条凳 ----------
  const feast = () => {
    const f = V.story.feast, Y = f.y, h = V.hash, bench = (x, z, a, dy = 0) => { const X = (p, q, r) => [x + p * Math.cos(a) + r * Math.sin(a), Y + q, z - p * Math.sin(a) + r * Math.cos(a)]; box('wood', 0, .46, 0, f.bl, .06, .27, [.8, .66, .54], X); for (const q of [-.41, .41]) box('wood', q, .22, 0, .07, .46, .22, [.55, .45, .38], X); };
    G.owner = 'STORY'; V.story.benches.forEach(([x, z, a], i) => { G.tag = i === 5 || i === 7 ? 'benchEmpty' : 'benchRow'; bench(x, z, a + .05 * (h(i, 3) - .5)); });
    G.tag = 'feast'; const red = [.15, .012, .009], W = f.w, H = f.h, disc = (x, y, z, r, c, m = 'prop') => surf(m, 14, 1, (u, v) => { const a = -u * 6.28318, k = mix(r, 0, v); return [x + Math.cos(a) * k, y, z + Math.sin(a) * k]; }, (u, v) => [u, v], c);
    f.tables.forEach((t, ti) => {
      const X = (p, q, r) => [t.x + p, Y + q, t.z + r]; box('wood', 0, H - .03, 0, W, .05, W, [.5, .36, .26], X); for (const i of [-1, 1]) for (const j of [-1, 1]) box('wood', i * (W / 2 - .07), H / 2 - .03, j * (W / 2 - .07), .08, H - .05, .08, [.45, .32, .24], X);
      // 一次性的红塑料薄膜桌布：四边垂下来，起皱
      surf('prop', 10, 10, (u, v) => X((u - .5) * (W + .02), H + .004 + .003 * noise(u * 9, v * 9 + ti), (.5 - v) * (W + .02)), (u, v) => [u, v], red); for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) surf('prop', 16, 3, (u, v) => { const p = (u - .5) * (W + .02), d = W / 2 + .012 + (1 - v) * (.03 + .03 * Math.sin(u * 23 + ti * 2 + a)), y = H + .004 - (1 - v) * (.2 + .05 * noise(u * 5, a + ti)); return a ? X(a * d, y, -a * p) : X(b * p, y, b * d); }, (u, v) => [u, v], (u, v) => red.map(c => c * mix(.55, 1, v)));
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ang = a ? Math.PI / 2 : 0; bench(t.x + a * f.off, t.z + b * f.off, ang);
        for (const k of [-1, 1]) {      // 每边两个位子：碗、筷子并齐搁在碗上、酒杯杯齐沿
          const mv = f.moved.table === ti && f.moved.side[0] === a && f.moved.side[1] === b && f.moved.k === k, d = .37, e = k * .21, px = a * d + b * e, pz = b * d + a * e, q = X(px, H + .006, pz); pot(q[0], q[1], q[2], .055, .05, [.62, .62, .57]); disc(q[0], q[1] + .038, q[2], .045, [.3, .3, .27]);
          const cx = px - a * .06 + b * .115, cz = pz - b * .06 + a * .115, c = X(cx, H + .006, cz); pot(c[0], c[1], c[2], .024, .042, [.6, .6, .56]); disc(c[0], c[1] + (mv ? .024 : .041), c[2], .021, [.3, .19, .04]);
          if (mv) { surf('prop', 16, 1, (u, v) => { const g = -u * 6.28318, r = mix(.045, .036, v); return [c[0] + .012 + Math.cos(g) * r, c[1] + .002, c[2] + Math.sin(g) * r]; }, (u, v) => [u, v], [.08, .006, .004]); for (const o of [0, 1]) { const p = [t.x + a * f.off + b * (e + .04), t.z + b * f.off + a * (e + .04)]; tube('bark', v3(p[0] - .1 + .03 * o, Y + .497, p[1] - .04 + .05 * o), v3(p[0] + .12, Y + .497, p[1] + .03 - .02 * o), .0045, .0035, [.55, .3, .13], 4); } }
          else for (const o of [-.008, .008]) { const m = [px + a * o, pz + b * o], dx = b * .11, dz = a * .11; tube('bark', v3(...X(m[0] - dx, H + .062, m[1] - dz)), v3(...X(m[0] + dx, H + .062, m[1] + dz)), .0045, .0035, [.75, .3, .16], 4); }
        }
      }
      // 当中：整鱼、几盘菜、啤酒和汽水的玻璃瓶
      { const s = f.moved.table === ti; surf('prop', 18, 2, (u, v) => { const g = -u * 6.28318, r = [1, .72, 0][Math.round(v * 2)]; return X(Math.cos(g) * .185 * r, H + [.028, .012, .012][Math.round(v * 2)], Math.sin(g) * .105 * r); }, (u, v) => [u, v], [.6, .6, .56]);
        surf('prop', 14, 8, (u, v) => { const l = (u - .5) * 2, g = -v * 6.28318, r = .042 * Math.pow(Math.max(0, 1 - Math.abs(l) ** 2.2), .6) + .003, bite = s && Math.sin(g) < 0 && Math.abs(l + .1) < .32 ? .45 : 1; return X(l * .145, H + .034 + Math.cos(g) * r * .75, Math.sin(g) * r * bite); }, (u, v) => [u, v], (u, v, q) => s && q[2] < t.z - .001 && Math.abs((u - .5) * 2 + .1) < .34 ? [.5, .42, .3] : [.17, .075, .025]); surf('prop', 1, 1, (u, v) => X(.14 + u * .05, H + .035 + (v - .5) * .06 * u, 0), (u, v) => [u, v], [.15, .07, .03]);
        for (const [x, z, c] of [[-.17, -.17, [.16, .04, .02]], [.18, -.16, [.12, .15, .03]], [-.18, .17, [.35, .25, .09]], [.17, .17, [.2, .08, .03]]]) { const q = X(x, H + .006, z); pot(q[0], q[1], q[2], .075, .03, [.6, .6, .56]); surf('prop', 10, 3, (u, v) => { const g = -u * 6.28318, r = .06 * (1 - v); return [q[0] + Math.cos(g) * r, q[1] + .024 + .025 * v ** .6 + .006 * h(u * 40, v * 9), q[2] + Math.sin(g) * r]; }, (u, v) => [u, v], c); }
        for (const [x, z, c, l] of [[0, -.21, [.03, .1, .035], .25], [.015, .215, [.3, .12, .02], .21]]) { const q = X(x, H + .006, z); surf('prop', 10, 5, (u, v) => { const g = -u * 6.28318, r = [.031, .032, .031, .013, .012, .0][Math.round(v * 5)]; return [q[0] + Math.cos(g) * r, q[1] + l * [0, .3, .6, .78, 1, 1][Math.round(v * 5)], q[2] + Math.sin(g) * r]; }, (u, v) => [u, v], c); box('prop', q[0], q[1] + l * .4, q[2], .05, .06, .05, [.5, .45, .3]); } }
    });
    G.tag = 0;
  };
  { const d0 = G.depth; G.depth = () => { d0(); V.quiet(build); G.owner = 'PASS'; }; }
  // 梯坑上头的地皮剪掉：地形格 1 米，压低会连屋外一起塌，所以照坑口把三角片裁开
  { const P0 = Object.values(rooms).filter(R => R.pitTop), s = G.steps.find(q => q[0] === '铺山坡'), f = s[1]; s[1] = () => { f(); const b = K.ground; if (!b) return; const C = [];
      for (const R of P0) { const p = R.pit; C.push(q => { const [x, z] = loc(R.F, q[0], q[2]); return [p[0] - .02 - x, x - p[1] - .02, p[2] - .02 - z, z - p[3] - .02]; }); }
      const at = i => [b.p.slice(i * 3, i * 3 + 3), b.u.slice(i * 2, i * 2 + 2), b.c.slice(i * 3, i * 3 + 3)], cut = (T, c, k, out) => { const o = []; for (let i = 0; i < T.length; i++) { const A = T[i], B = T[(i + 1) % T.length], a = c(A[0])[k] * (out ? 1 : -1), d = c(B[0])[k] * (out ? 1 : -1); if (a >= 0) o.push(A); if (a * d < 0) { const t = a / (a - d); o.push(A.map((v, j) => v.map((e, m) => mix(e, B[j][m], t)))); } } return o; };
      for (const [ci, c] of C.entries()) { const R = P0[ci], [cx, cz] = R.F.at((R.pit[0] + R.pit[1]) / 2, (R.pit[2] + R.pit[3]) / 2); for (let i = 0, n1 = b.i.length; i < n1; i += 3) { const id = [b.i[i], b.i[i + 1], b.i[i + 2]], x = b.p[id[0] * 3], z = b.p[id[0] * 3 + 2]; if (Math.hypot(x - cx, z - cz) > 4 || b.p[id[0] * 3 + 1] > R.L + 1 || b.p[id[0] * 3 + 1] < R.L - 2) continue; let T = id.map(at); const keep = []; for (let k = 0; k < 4 && T.length > 2; k++) { const o = cut(T, c, k, true); if (o.length > 2) keep.push(o); T = cut(T, c, k, false); }
        if (T.length < 3) continue; b.i[i] = b.i[i + 1] = b.i[i + 2] = id[0]; for (const o of keep) { const m = b.n; for (const v of o) { b.p.push(...v[0]); b.u.push(...v[1]); b.c.push(...v[2]); b.n++; } for (let j = 1; j < o.length - 1; j++) b.i.push(m, m + j, m + j + 1); } } } }; }
  // 巷墙让开门口：照旧砌一遍（随机数不变），再把门洞那段的面片拿掉
  { const w = V.rooms[24], o = w && w.ops.find(q => q.kind === 'win' && q.s === '前'), R24 = o && { F: w.F, x0: o.c - o.w / 2 - .16, x1: o.c + o.w / 2 + .16, z0: w.b.d / 2 - .1, z1: w.b.d / 2 + 1.1 };      // 仓库的窗正被巷墙挡着，这一段也让开
    const s = G.steps.find(q => q[0] === '封死巷子两侧'), f = s[1]; s[1] = () => { const n0 = {}; for (const k in K) n0[k] = K[k].i.length; f(); for (const k in K) { const b = K[k], a = n0[k] || 0, t = b.i.splice(a, b.i.length - a); for (let i = 0; i < t.length;) { const q = i + 5 < t.length && [3, 4, 5].filter(j => [0, 1, 2].some(m => t[i + m] === t[i + j])).length === 2 ? 6 : 3; let x = 0, z = 0; for (let j = 0; j < q; j++) { x += b.p[t[i + j] * 3] / q; z += b.p[t[i + j] * 3 + 2] / q; } if (!carve.some(c => c.wall && inR(c, x, z, .12)) && !(R24 && inR(R24, x, z, 0))) for (let j = 0; j < q; j++) b.i.push(t[i + j]); i += q; } } }; }
}
