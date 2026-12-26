// 立体部分的几何：大屋、阁道、地下。数据全部来自 layout.js 里的 CX / vols / under
{
  const { clamp, mix, noise, rr, rnd, H, CX, vols, under, underSd, underAt, volY, rectSd, doors, obst, laneY } = V, { surf, quad, box, tube, pot, roof, v3 } = G.kit;
  const light = [];                               // 室内自然光来源：门口、天井边、窗
  G.lights = light; G.leaf = [];                                    // 会动的门扇，main.js 负责建网格
  const wob = (p, y) => [p[0] + .05 * Math.sin(y * 1.1 + p[1] * .7), y, p[1] + .05 * Math.sin(y * .9 + p[0] * .8)];
  const XF = F => (x, y, z) => wob(F.at(x, z), y);
  const TINT = { earth: [.98, .96, .92], plaster: [.8, .79, .75], stone: [.95, .95, .92], wood: [.7, .62, .55] };

  G.depth = () => {
    // 一面墙：洞口列表 ops=[中心, 宽, 底, 顶]，分上下两种材料
    const wall = (F, x0, z0, x1, z1, y0, y1, ops = [], m = 'earth', o = {}) => {
      const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, T = o.t || .13, xf = XF(F), xs = [0, L], ys = [y0, y1], base = o.base ?? y0;
      ops.forEach(p => { xs.push(p[0] - p[1] / 2, p[0] + p[1] / 2); ys.push(p[2], p[3]); }); if (base > y0 && base < y1) ys.push(base);
      const cut = (a, s) => { a = [...new Set(a.map(v => +v.toFixed(3)))].sort((p, q) => p - q); const r = [a[0]]; for (let i = 1; i < a.length; i++) { const n = Math.ceil((a[i] - a[i - 1]) / s); for (let k = 1; k <= n; k++) r.push(mix(a[i - 1], a[i], k / n)); } return r; };
      const X = cut(xs, 1), Y = cut(ys, .8);
      for (let j = 0; j < Y.length - 1; j++) { const mt = Y[j] < base - .01 ? 'stone' : m, sc = mt === 'stone' ? 2.2 : mt === 'wood' ? 1.8 : 3, t = TINT[mt];
        for (let i = 0; i < X.length - 1; i++) { const mx = (X[i] + X[i + 1]) / 2, my = (Y[j] + Y[j + 1]) / 2; if (ops.some(p => Math.abs(mx - p[0]) < p[1] / 2 && my > p[2] && my < p[3])) continue;
          for (const s of [1, -1]) { const P = (l, y) => [x0 + ux * l - uz * T * s, y, z0 + uz * l + ux * T * s], a = s > 0 ? X[i] : X[i + 1], b = s > 0 ? X[i + 1] : X[i]; quad(mt, P(a, Y[j]), P(b, Y[j]), P(b, Y[j + 1]), P(a, Y[j + 1]), q => { return t; }, xf, (u, v) => [(mix(a, b, u) + x0 + z0) / sc, mix(Y[j], Y[j + 1], v) / sc]); } } }
      // 洞口侧壁
      for (const p of ops) { const E = (l, y, s) => [x0 + ux * l - uz * T * s, y, z0 + uz * l + ux * T * s], a = p[0] - p[1] / 2, b = p[0] + p[1] / 2, c = [.5, .43, .37]; quad('wood', E(a, p[2], 1), E(a, p[2], -1), E(a, p[3], -1), E(a, p[3], 1), c, xf); quad('wood', E(b, p[2], -1), E(b, p[2], 1), E(b, p[3], 1), E(b, p[3], -1), c, xf); quad('wood', E(a, p[3], 1), E(a, p[3], -1), E(b, p[3], -1), E(b, p[3], 1), c, xf); quad('wood', E(a, p[2], -1), E(a, p[2], 1), E(b, p[2], 1), E(b, p[2], -1), c, xf);
        const bar = (l, y, w, h) => { const q = [x0 + ux * l, y, z0 + uz * l]; box('wood', q[0], q[1], q[2], Math.abs(ux) * w + Math.abs(uz) * .34, h, Math.abs(uz) * w + Math.abs(ux) * .34, c, xf); };
        bar(p[0], p[3] + .06, p[1] + .3, .14); bar(a - .05, (p[2] + p[3]) / 2, .1, p[3] - p[2]); bar(b + .05, (p[2] + p[3]) / 2, .1, p[3] - p[2]);
        if (p[3] - p[2] < 1.3) for (let i = 1; i < 6; i++) bar(a + i * p[1] / 6, (p[2] + p[3]) / 2, .035, p[3] - p[2]);
        if (!o.dim) { const q = F.at(x0 + ux * p[0], z0 + uz * p[0]); light.push([q[0], (p[2] + p[3]) / 2, q[1], p[3] - p[2] < 1.3 ? .3 : .5]); } }
    };
    // 楼板：上面是板，下面是梁
    const floor = (F, x0, x1, z0, z1, y, mt = 'wood', holes = [], o = {}) => {
      const xf = XF(F), nx = Math.ceil((x1 - x0) / .5), nz = Math.ceil((z1 - z0) / .5), sk = (u, v) => { const x = mix(x0, x1, u), z = mix(z1, z0, v); return holes.some(h => x > h[0] && x < h[1] && z > h[2] && z < h[3]); };
      surf(mt, nx, nz, (u, v) => [mix(x0, x1, u), y, mix(z1, z0, v)], (u, v, q) => mt === 'wood' ? [q[0] / 1.6, q[2] / 1.6] : [q[0] / 1.8, q[2] / 1.8], mt === 'wood' ? [.92, .82, .72] : [.9, .9, .86], xf, sk);
      if (o.solid) return;
      surf('wood', nx, nz, (u, v) => [mix(x0, x1, u), y - .12, mix(z0, z1, v)], (u, v, q) => [q[0] / 1.6, q[2] / 1.6], [.5, .44, .38], xf, (u, v) => sk(u, 1 - v));
      for (let z = z0 + .3; z < z1; z += .85) { let a = x0; const hs = holes.filter(h => z > h[2] - .1 && z < h[3] + .1).sort((p, q) => p[0] - q[0]); for (const h of [...hs, [x1]]) { if (h[0] - a > .1) box('wood', (a + h[0]) / 2, y - .22, z, h[0] - a, .2, .15, [.5, .42, .35], xf); a = h[1]; } }
      for (const h of holes) for (const [a, b, c, d] of [[h[0], h[0], h[2], h[3]], [h[1], h[1], h[2], h[3]]]) box('wood', a, y - .1, (c + d) / 2, .1, .26, d - c, [.55, .47, .4], xf);
    };
    const stairs = (F, x0, x1, z0, z1, y0, y1, ax, mt = 'wood') => { const xf = XF(F), n = Math.round(Math.abs(y1 - y0) / .19), t = mt === 'wood' ? [.85, .74, .64] : [.95, .95, .92]; for (let i = 0; i < n; i++) { const f = (i + .5) / n, y = mix(y0, y1, (y1 > y0 ? i + 1 : i) / n); box(mt, (x0 + x1) / 2, y - (mt === 'wood' ? .03 : .2), mix(z0, z1, f), x1 - x0, mt === 'wood' ? .06 : .4, (z1 - z0) / n + .05, t, xf); }
      if (mt === 'wood') for (const x of [x0, x1]) { const N = 8; surf('wood', N, 1, (u, v) => [x, mix(y0, y1, u) - .22 + v * .24, mix(z0, z1, u)], (u, v) => [u * 3, v * .2], [.6, .5, .42], xf); surf('wood', N, 1, (u, v) => [x, mix(y0, y1, 1 - u) - .22 + v * .24, mix(z0, z1, 1 - u)], (u, v) => [u * 3, v * .2], [.6, .5, .42], xf); } };
    const rail = (F, x0, z0, x1, z1, y) => { const xf = XF(F), L = Math.hypot(x1 - x0, z1 - z0), h = Math.abs(x1 - x0) > Math.abs(z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, c = [.66, .55, .46]; box('wood', mx, y + .95, mz, h ? L : .09, .08, h ? .09 : L, c, xf); box('wood', mx, y + .18, mz, h ? L : .06, .06, h ? .06 : L, c, xf); for (let i = 0; i <= L / .28; i++) { const f = i / Math.ceil(L / .28); if (rnd() < .1) continue; box('wood', mix(x0, x1, f), y + .55, mix(z0, z1, f), .045, .78, .045, c, xf); } };
    const post = (F, x, z, y0, y1) => box('wood', x, (y0 + y1) / 2, z, .2, y1 - y0, .2, [.62, .5, .42], XF(F), 1);
    const top = (F, x0, x1, z0, z1, ye, o = {}) => { const c = F.at((x0 + x1) / 2, (z0 + z1) / 2), t = o.turn, b = { x: c[0], z: c[1], nx: t ? F.nz : F.nx, nz: t ? -F.nx : F.nz, y: ye }, w = t ? z1 - z0 : x1 - x0, d = t ? x1 - x0 : z1 - z0, pr = roof(b, w, d, 0, (x, y, z) => [b.x + b.nz * x + b.nx * z, b.y + y, b.z - b.nx * x + b.nz * z], { pitch: .56, front: .5, back: .5, side: .3, ...o });
      const ux = (x, y, z) => [b.x + b.nz * x + b.nx * z, b.y + y, b.z - b.nx * x + b.nz * z]; for (let i = 0; i <= w / .55; i++) { const x = -w / 2 + .12 + i * .55; if (x > w / 2 - .08) break; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const z = s * d / 2 * (k + .5) / 4, za = s * d / 2 * k / 4, zb = s * d / 2 * (k + 1) / 4, P = (dx, z, dy) => [x + dx, pr(z) - .1 + dy, z]; for (const [l, r] of [[-.045, .045]]) { const f = [.62, .52, .44], q = s > 0 ? [za, zb] : [zb, za]; quad('wood', P(l, q[0], -.12), P(r, q[0], -.12), P(r, q[1], -.12), P(l, q[1], -.12), f, ux, (u, v) => [u * .1, v]); quad('wood', P(l, q[1], -.12), P(l, q[1], .06), P(l, q[0], .06), P(l, q[0], -.12), f, ux, (u, v) => [u * .15, v]); quad('wood', P(r, q[0], -.12), P(r, q[0], .06), P(r, q[1], .06), P(r, q[1], -.12), f, ux, (u, v) => [u * .15, v]); } } }
      for (const f of [-.55, 0, .55]) box('wood', 0, pr(f * d / 2) - .28, f * d / 2, w - .1, .15, .15, [.55, .46, .39], ux);
      for (const s of [1, -1]) surf(o.gable || 'earth', 8, 2, (u, v) => { const z = (u - .5) * d * -s; return [s * w / 2, v * Math.max(0, pr(z) - .04) - .1 * (1 - v), z]; }, (u, v, q) => [q[2] / 3, q[1] / 3], TINT[o.gable || 'earth'], ux), surf(o.gable || 'earth', 8, 2, (u, v) => { const z = (u - .5) * d * s; return [s * (w / 2 - .22), v * Math.max(0, pr(z) - .04) - .1 * (1 - v), z]; }, (u, v, q) => [q[2] / 3, q[1] / 3], [.7, .68, .64], ux); };
    const leaf = d => { const F = d.F, th = d.grate; G.leaf.push(d); const p = F.at(d.lx, d.lz); d.px = p[0]; d.y ??= d.v.y1; d.pz = p[1]; };
    const jar = (F, x, z, y, r) => { const p = F.at(x, z); pot(p[0], y, p[1], r, r * 2, [.085 + rnd() * .03, .064, .048]); obst.push({ x: p[0], z: p[1], y, r: r * .9 }); };
    const crate = (F, x, y, z, w, h, d, c = [.7, .6, .5]) => { box('wood', x, y + h / 2, z, w, h, d, c, XF(F)); const p = F.at(x, z); obst.push({ x: p[0], z: p[1], y, r: Math.min(.7, Math.max(w, d) * .5) }); };
    const lamp = (F, x, y, z, c = 0xc98a4a, i = 3) => { const p = F.at(x, z); G.glow.push({ p: [p[0], y, p[1]], c, i, r: 6, s: .5 }); box('lit', x, y, z, .07, .1, .07, [1, .8, .5], XF(F)); box('prop', x, y + .4, z, .015, .7, .015, [.05, .05, .05], XF(F)); };

    // ===== 酒坊 A =====
    {
      G.owner = 'CX_A'; const F = CX.A, { L0, L1, L2 } = F, lo = L0 - 1.2, e1 = L1 + 2.45, e2 = L2 + 2.3;
      wall(F, -5.5, 5.9, 5.5, 5.9, lo, e1, [[5.5, 1.2, L0, L0 + 2.05], [2.2, .9, L1 + .9, L1 + 1.7], [8.6, .9, L1 + .9, L1 + 1.7]], 'earth', { base: L0 + 1.3 });
      wall(F, 5.5, 5.9, 5.5, 0, lo, e1, [[3, .8, L1 + .9, L1 + 1.6]], 'earth', { base: L0 + 1.6 }); wall(F, 5.5, 0, 5.5, -5.9, lo, e2, [[3, .8, L2 + .8, L2 + 1.5]], 'earth', { base: L1 + .4 });
      wall(F, 5.5, -5.9, 0, -5.9, lo, e2, [[2.9, 1.15, L1, L1 + 2.0], [4.4, 1.5, L2, L2 + 2.0]], 'plaster', { base: L1 + .5 }); wall(F, 0, -5.9, -5.5, -5.9, lo, L1 + 1.4, [], 'stone');
      wall(F, -5.5, -5.9, -5.5, 5.9, lo, L1 + 1.4, [], 'earth', { base: L0 + 1.7 }); wall(F, -5.5, 0, -5.5, 5.9, L1 + 1.4, e1, [[3, .8, L1 + 1.5, L1 + 2.1]], 'earth');
      wall(F, -5.5, 0, 0, 0, L0, L1, [[2.6, 1.5, L0, L0 + 2.1]], 'wood'); wall(F, 0, 0, 5.5, 0, L0, L1, [], 'stone', { dim: 1 }); wall(F, 0, -5.9, 0, -.0, L0, L1, [], 'stone');
      wall(F, 0, -5.9, 0, 0, L1, e2, [[.65, 1.1, L1, L1 + 2.0], [3, 1, L2 + .8, L2 + 1.6]], 'plaster'); wall(F, -5.5, 0, 0, 0, L1, e1, [[1.4, .9, L1 + .9, L1 + 1.7], [3.8, .9, L1 + .9, L1 + 1.7]], 'wood'); wall(F, 0, 0, 5.5, 0, L1, e2, [[2.15, 1.15, L1, L1 + 2.05], [2.6, 1.2, L2 + .8, L2 + 1.7]], 'plaster', { dim: 1 });
      floor(F, -5.5, 5.5, 0, 5.9, L0, 'pave', [[3.2, 4.6, .4, 5.2]], { solid: 1 }); floor(F, -5.5, 0, -5.9, 0, L0, 'pave', [], { solid: 1 }); floor(F, -5.5, 5.5, 0, 5.9, L1); floor(F, 0, 5.5, -5.9, 0, L1); floor(F, 0, 5.5, -5.9, 0, L2, 'wood', [[3.9, 5.1, -5.2, -.6]]);
      stairs(F, -1.2, 0, -.7, -4.8, L0, L1); floor(F, -1.2, .02, -5.88, -4.75, L1); stairs(F, 3.9, 5.1, -.7, -5.1, L1, L2); rail(F, 3.85, -5.2, 3.85, -.6, L2); rail(F, -1.25, -5.8, -1.25, -4.8, L1);
      rail(F, 3.15, .4, 3.15, 5.2, L0); rail(F, 3.15, .38, 4.6, .38, L0);
      top(F, -5.5, 0, 0, 5.9, e1); top(F, 0, 5.5, 0, 5.9, e1, { back: .05, side: .1 }); top(F, 0, 5.5, -5.9, 0, e2, { turn: 0 });
      for (const [x, z] of [[-4.6, 5], [-3.4, 5.1], [-4.7, 3.9]]) jar(F, x, z, L0, .42); crate(F, 1.6, L0, 1.0, 1.6, .85, 1.1, [.6, .5, .42]); crate(F, -4.7, L0, -4.9, 1.1, .7, 1.1); crate(F, -4.4, L1, 4.6, 1.9, .5, 1.3); crate(F, 4.6, L1, 4.8, 1.1, 1.5, .6); crate(F, 1, L2, -1.0, 1.0, .6, .6); lamp(F, -1, L0 + 2.3, 3.4);
      leaf(doors.find(d => d.id === '酒坊上门'));
    }
    // ===== 叠院大屋 C =====
    {
      G.owner = 'CX_C'; const F = CX.C, { L0, L1, L2 } = F, lo = L0 - 1.6, es = L1 + 2.45, en = L2 + 2.4, W = 5;
      wall(F, -W, 7.5, W, 7.5, lo, es, [[5, 1.25, L0, L0 + 2.05], [2, .9, L1 + .9, L1 + 1.7], [8, .9, L1 + .9, L1 + 1.7]], 'earth', { base: L0 + 1.7 });
      wall(F, W, 7.5, W, -2.5, lo, es, [[2.6, .8, L1 + .9, L1 + 1.6]], 'earth', { base: L0 + 1.2 }); wall(F, -W, -2.5, -W, 7.5, lo, es, [[1.9, 1.15, L1, L1 + 1.95]], 'earth', { base: L0 + 1.2 });
      wall(F, W, -2.5, W, -7.5, lo, en, [[2.5, .8, L2 + .8, L2 + 1.5]], 'earth', { base: L1 + .8 }); wall(F, -W, -7.5, -W, -2.5, lo, en, [], 'earth', { base: L1 + .8 }); wall(F, W, -7.5, -W, -7.5, lo, en, [[5, 1.2, L2, L2 + 2.0]], 'plaster', { base: L2 - .3 });
      wall(F, -W, 2, W, 2, L0, L1, [[5, 3, L0, L0 + 2.3]], 'wood'); wall(F, -W, -2.5, W, -2.5, L0, L1, [], 'stone');
      wall(F, -W, 2, W, 2, L1, es, [[.7, 1.1, L1, L1 + 2], [9.3, 1.1, L1, L1 + 2], [5, 3.4, L1 + .9, L1 + 1.8]], 'wood'); wall(F, -W, -2.5, W, -2.5, L1, L2, [[.7, 1.1, L1, L1 + 2], [9.3, 1.1, L1, L1 + 2], [7.9, 1.2, L1, L1 + 2], [4.2, 1.6, L1 + .9, L1 + 1.8]], 'plaster');
      wall(F, -W, -2.5, W, -2.5, L2, en, [[5, 5.4, L2 + .95, L2 + 1.95]], 'wood'); 
      floor(F, -W, W, 2, 7.5, L0, 'pave', [], { solid: 1 }); floor(F, -W, W, -2.5, 2, L0, 'pave', [], { solid: 1 }); floor(F, -W, W, 2, 7.5, L1); floor(F, -W, -3.6, -2.5, 2, L1); floor(F, 3.6, W, -2.5, 2, L1); floor(F, -W, W, -7.5, -2.5, L1); floor(F, -W, W, -7.5, -2.5, L2, 'wood', [[-4.9, -3.5, -6.6, -2.6]]);
      for (const x of [-3.6, 3.6]) { for (const z of [-2.3, -.2, 1.8]) post(F, x, z, L0, L1 + 2.3); rail(F, x, -2.4, x, 1.9, L1); }
      for (const s of [-1, 1]) { const xf = XF(F); surf('tile', 40, 3, (u, v) => { const z = mix(-2.7, 2.2, s > 0 ? 1 - u : u), x = s * mix(3.1, 5, v); return [x, L1 + 2.25 + v * .75 + .05 * Math.abs(Math.sin(u * 20 * 3.1416)), z]; }, (u, v) => [u * 1.4, v], [.85, .85, .87], xf); surf('wood', 6, 2, (u, v) => { const z = mix(-2.7, 2.2, s > 0 ? u : 1 - u), x = s * mix(3.1, 5, v); return [x, L1 + 2.2 + v * .75, z]; }, (u, v) => [u * 2, v], [.5, .44, .38], xf); }
      stairs(F, 2.3, 3.5, 1.4, -2.45, L0, L1); stairs(F, -4.8, -3.6, -3.1, -6.7, L1, L2); rail(F, -3.45, -6.6, -3.45, -2.7, L2);
      top(F, -W, W, 2, 7.5, es); top(F, -W, W, -7.5, -2.5, en);
      crate(F, -3.4, L0, 5.6, 1.8, .7, 1.0); crate(F, 3.6, L0, 6.3, 1.2, 1.1, .8); jar(F, -.6, -.6, L0, .5); crate(F, 0, L1, 5.4, 1.1, .74, 1.1, [.75, .62, .5]); crate(F, 3.8, L1, -6.4, 1.4, .5, 1.9); crate(F, 1.8, L1, -6.9, .9, 1.7, .5);
      // 顶层阁楼：寿材。老山村家家备着，不是道具
      { const xf = XF(F); for (const z of [-5.9, -4.1]) box('wood', 2.6, L2 + .2, z, 1.0, .4, .12, [.6, .5, .42], xf); surf('wood', 1, 1, (u, v) => [0, 0, 0], () => [0, 0], [0, 0, 0], xf); box('prop', 2.6, L2 + .72, -5, .78, .62, 2.25, [.026, .02, .015], xf); box('prop', 2.6, L2 + 1.09, -5, .92, .16, 2.45, [.032, .024, .018], xf); for (const z of [-5.8, -5, -4.2]) { const p = F.at(2.6, z); obst.push({ x: p[0], z: p[1], y: L2, r: .5 }); } }
      lamp(F, 0, L1 + 2.0, 4.7, 0xb8863f, 2.6);
      leaf(doors.find(d => d.id === '大屋顶门')); leaf(doors.find(d => d.id === '墙洞门'));
    }
    // ===== 跨街阁 D =====
    {
      G.owner = 'CX_D'; const F = CX.D, L = F.L, lo = L - 3.6, e = L + 2.15, bx = CX.bx - F.x, z0 = 2.6, A = CX.A, sA = A.at(1.1, -5.9), z1 = sA[1] + 36.2;
      wall(F, -2, -2.6, -2, 2.6, lo, e, [[1.1, 1.1, L, L + 1.95]], 'earth', { base: L - .4 }); wall(F, 2, 2.6, 2, -2.6, lo, e, [[2.6, .8, L + .8, L + 1.5]], 'earth', { base: L - .4 }); wall(F, 2, -2.6, -2, -2.6, lo, e, [], 'earth', { base: L - .4 }); wall(F, -2, 2.6, 2, 2.6, lo, e, [[bx + 2, 1.4, L, L + 1.95]], 'earth', { base: L - .4 });
      floor(F, -2, 2, -2.6, 2.6, L); top(F, -2, 2, -2.6, 2.6, e, { turn: 1 }); crate(F, -1.2, L, .9, .9, .55, .9);
      // 阁道：楼板有缝，看得见脚下的巷子；两侧半墙留窄窗
      const xa = bx - .85, xb = bx + .85, xf = XF(F), n = Math.floor((z1 - z0) / .24);
      for (let i = 0; i < n; i++) { if (i % 9 === 5) continue; const z = mix(z0, z1, (i + .5) / n); box('wood', bx + rr(-.02, .02), L - .03 + rr(-.012, .012), z, 1.72, .05, .2, [rr(.7, 1), .75, .64], xf); }
      for (const x of [xa, xb]) { box('wood', x, L - .18, (z0 + z1) / 2, .16, .26, z1 - z0, [.55, .46, .39], xf); wall(F, x, x === xa ? z1 : z0, x, x === xa ? z0 : z1, L, e, [[(z1 - z0) / 2 - 1.2, 1.1, L + .9, L + 1.55], [(z1 - z0) / 2 + 1.2, 1.1, L + .9, L + 1.55]], 'wood', { t: .04 }); }
      top(F, xa, xb, z0, z1, e, { turn: 1, side: .1, front: .35, back: .35, gable: 'wood' });
      { const y = doors.find(d => d.id === '阁楼侧门').v.y0; for (let i = 0; i < 3; i++) box('pave', -2.35 - i * .42, mix(L, y, (i + .6) / 3) - .4, -1.5, .46, .8, 1.3, [.9, .9, .86], xf); }
      leaf(doors.find(d => d.id === '阁楼侧门'));
    }
    // ===== 地下：对可走范围求轮廓，拱顶随距离起拱 =====
    {
      G.owner = 'UNDER'; const x0 = -12, x1 = 16.5, z0 = -29, z1 = 2, g = .3, nx = Math.round((x1 - x0) / g), nz = Math.round((z1 - z0) / g), f = [];
      const st = under.find(u => u.stair), inShaft = (x, z) => rectSd(st, x, z) < .02 && volY(st, x, z) > CX.A.C + 1.0;
      const nearShaft = (x, z) => rectSd(st, x, z) < .7 && underAt(x, z) > CX.A.C + .7;
      const roofY = (x, z) => { if (nearShaft(x, z)) return Math.min(CX.A.L0 - .06, underAt(x, z) + 2.4); const s = underSd(x, z), h = underAt(x, z, 'h'); return underAt(x, z) + h * (.62 + .38 * Math.sqrt(clamp(-s / .75, 0, 1))); };
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) f.push(underSd(x0 + i * g, z0 + j * g));
      const at = (i, j) => f[j * (nx + 1) + i];
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const X = x0 + i * g, Z = z0 + j * g, P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], p = [], any = P.some(q => at(...q) < .32); if (!any) continue;
        for (let e = 0; e < 4; e++) { const a = P[e], b = P[(e + 1) % 4], va = at(...a), vb = at(...b); if ((va < 0) !== (vb < 0)) { const t = va / (va - vb); p.push([x0 + mix(a[0], b[0], t) * g, z0 + mix(a[1], b[1], t) * g]); } }
        for (let e = 0; e + 1 < p.length; e += 2) { let [a, b] = [p[e], p[e + 1]]; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (mz > 1.35) continue; const ox = underSd(mx + .1, mz) - underSd(mx - .1, mz), oz = underSd(mx, mz + .1) - underSd(mx, mz - .1); if ((b[0] - a[0]) * oz - (b[1] - a[1]) * ox > 0) [a, b] = [b, a]; const sh = inShaft(mx, mz), tp = q => sh || nearShaft(q[0], q[1]) ? CX.A.L0 - .02 : roofY(q[0], q[1]) + .3, k = Math.abs(ox) > Math.abs(oz) ? 1 : 0;
          surf('stone', 1, 4, (u, v) => { const x = mix(a[0], b[0], u), z = mix(a[1], b[1], u); return [x, mix(underAt(x, z) - .15, tp([x, z]), v), z]; }, (u, v, q) => [(k ? q[2] : q[0]) / 2, q[1] / 2], (u, v, q) => { const c = mix(.55, .95, v), f = underAt(q[0], q[2]), w = f < .9 ? .55 + .45 * V.smooth(f + .7, f + 1, q[1]) : 1; return [c * .95 * w, c * w, c * .9 * w]; }); if (underAt(mx, mz) < .9) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, X = -(b[1] - a[1]) / l * .02, Z = (b[0] - a[0]) / l * .02, w = p => { const f = underAt(p[0], p[1]); return Math.min(.62, f + .92); }; surf('scum', 1, 1, (u, v) => { const p = u ? b : a, h = w(p) + (v - .5) * (.02 + .05 * noise(p[0] * 4, p[1] * 4)); return [p[0] + X, h + .012 * noise(p[0] * 5, p[1] * 5), p[1] + Z]; }, (u, v) => [u, v], [.26, .26, .21]); } }   // 旧水痕：水曾经到过这里
        const C = P.map(q => [x0 + q[0] * g, z0 + q[1] * g]), mx = X + g / 2, mz = Z + g / 2; if (Z + g > 1.7) continue;
        if (!(rectSd(st, mx, mz) < -.05 && volY(st, mx, mz) > CX.A.C + .05)) surf('pave', 1, 1, (u, v) => { const x = X + u * g, z = Z + g - v * g; return [x, underAt(x, z) + .02 * noise(x * 3, z * 3), z]; }, (u, v, q) => [q[0] / 1.7, q[2] / 1.7], [.6, .64, .58]);
        if (!inShaft(mx, mz) && !(rectSd(st, mx, mz) < .1 && nearShaft(mx, mz))) surf('stone', 1, 1, (u, v) => { const x = X + u * g, z = Z + v * g; return [x, roofY(x, z), z]; }, (u, v, q) => [q[0] / 2, q[2] / 2], [.7, .72, .68]);
      }
      const A = CX.A; stairs(A, 3.3, 4.5, .55, 5.05, A.C, A.L0, 0, 'pave');
      // 酒窖：半人高的酒坛排成弯路
      for (const [z, a, b] of [[-3.9, -4.4, 1.6], [-1.9, -2.6, 4.2]]) for (let x = a; x <= b; x += .98) jar(A, x + rr(-.06, .06), z + rr(-.08, .08), A.C, rr(.42, .5));
      for (const x of [-2.2, 1.8]) box('wood', x, A.C + 1.4, -2.8, .24, 2.8, .24, [.6, .5, .42], XF(A)); { const dx = 0 - A.x, dz = -21.7 - A.z; lamp(A, dx * A.nz - dz * A.nx, 2.7, dx * A.nx + dz * A.nz, 0xc07a35, 6.5); light.push([0, 2.4, -21.7, .7]); }   // 灯挂在通蓄水池的洞口
      // 蓄水池：四根石柱，水面贴着脚背
      const T = CX.T; for (const x of [-1.6, 1.6]) for (const z of [-1.1, 1.1]) { box('stone', x, 1.6, z, .5, 3.6, .5, [.8, .85, .78], XF(T), .5); const p = T.at(x, z); obst.push({ x: p[0], z: p[1], y: -.1, r: .34 }); }
      surf('water', 8, 8, (u, v) => [T.x - 3.6 + u * 7.2, 0, T.z + 3.2 - v * 6.4], (u, v) => [u, v], [1, 1, 1]);
      // 井壁铁蹬
      for (let i = 0; i < 8; i++) box('prop', 12.42, .5 + i * .36, -16.45, .3, .03, .12, [.12, .07, .05]);
      light.push([13.25, 2.6, -16.15, .8], [3.9, -.5, 1.4, .8]);
      // 排水口石砌门脸
      const c = [.85, .9, .82], zf = 1.45; box('stone', 2.55, -.55, zf, 1.4, 3.2, .7, c, undefined, .45); box('stone', 5.25, -.55, zf, 1.4, 3.2, .7, c, undefined, .45); box('stone', 3.9, .85, zf, 4.1, .75, .74, c, undefined, .45); box('stone', 3.9, .86, .4, 3.4, .5, 1.9, c, undefined, .45); for (const x of [2.6, 5.2]) box('stone', x, -.6, .4, 1.1, 2.9, 1.8, c, undefined, .45);
      for (const [a, b] of [[0, 6], [6, 12], [12, 17]]) { const p = CX.bank[a], q = CX.bank[b], l = Math.hypot(q.x - p.x, q.z - p.z), nx = -(q.z - p.z) / l, nz = (q.x - p.x) / l, W = 1.0; surf('ground', 2, 6, (u, v) => { const k = (u * 2 - 1) * W, f = mix(-.12, 1.12, v); return [mix(p.x, q.x, f) + nx * k, mix(p.y, q.y, f) - .03, mix(p.z, q.z, f) + nz * k]; }, (u, v, q) => [q[0] / 2, q[2] / 2], [.8, .8, .7]); }
      for (let i = 0; i < CX.bank.length; i += 2) { const q = CX.bank[i], w = rr(.35, .5), k = rr(.75, 1.05); quad('pave', [q.x - w, q.y + .02, q.z + .3], [q.x + w, q.y + .03, q.z + .3], [q.x + w, q.y + .02, q.z - .3], [q.x - w, q.y + .03, q.z - .3], [k, k, k]); }
      leaf(CX.grate);
    }
    // 门洞到巷子之间的短过道：铺地、两侧砌墙，一直砌到巷边
    G.owner = 'PASS';
    for (const v of vols) if (v.pass) {
      const P = (s, l) => [v.x + v.nz * s + v.nx * l, v.z - v.nx * s + v.nz * l], ins = p => V.B.some(b => b.kind === 'cx' && rectSd(b, p[0], p[1]) < -.05), hw = v.w / 2 + .1, N = Math.round(v.d / .2);
      surf('pave', 3, N, (u, w) => { const p = P((u * 2 - 1) * hw, (.5 - w) * v.d); return [p[0], volY(v, ...p) - (ins(p) || V.laneSd(...p) < .1 ? .07 : 0), p[1]]; }, (u, w, q) => [q[0] / 1.7, q[2] / 1.7], [.95, .95, .92]);
      for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const a = (i / N - .5) * v.d, b = ((i + 1) / N - .5) * v.d, m = P(s * hw, (a + b) / 2); if (ins(m) || V.laneSd(...m) < -.02) continue; const y = volY(v, ...m), A = P(s * hw, a), Q = P(s * hw, b), A2 = P(s * (hw + .3), a), Q2 = P(s * (hw + .3), b), h = y + 2.5, c = [.9, .92, .88], uv = (u, w) => [(i + u) * .1, w * 1.6], [e, f, e2, f2] = s > 0 ? [A, Q, A2, Q2] : [Q, A, Q2, A2], pt = (p, y) => [p[0], y, p[1]];
        quad('stone', pt(f, y - .9), pt(e, y - .9), pt(e, h), pt(f, h), c, undefined, uv); quad('stone', pt(e, y - .9), pt(f, y - .9), pt(f, h), pt(e, h), c, undefined, uv); quad('stone', pt(f, h), pt(e, h), pt(e2, h), pt(f2, h), c, undefined, uv); quad('stone', pt(e, h), pt(f, h), pt(f2, h), pt(e2, h), c, undefined, uv); quad('stone', pt(e2, y - .9), pt(f2, y - .9), pt(f2, h), pt(e2, h), c, undefined, uv); quad('stone', pt(f2, y - .9), pt(e2, y - .9), pt(e2, h), pt(f2, h), c, undefined, uv); quad('stone', pt(e, y - .9), pt(e2, y - .9), pt(e2, h), pt(e, h), c, undefined, uv); quad('stone', pt(f2, y - .9), pt(f, y - .9), pt(f, h), pt(f2, h), c, undefined, uv); quad('stone', pt(e2, y - .9), pt(e, y - .9), pt(e, h), pt(e2, h), c, undefined, uv); quad('stone', pt(f, y - .9), pt(f2, y - .9), pt(f2, h), pt(f, h), c, undefined, uv); }
    }
    // 天井本身很亮，往屋里漏
    for (const [F, x, z, y] of [[CX.A, -3, -1, CX.A.L0 + 1.5], [CX.A, -3, -1, CX.A.L1 + 1.4], [CX.C, 0, 1.6, CX.C.L0 + 1.4], [CX.C, -3.3, 1.8, CX.C.L1 + 1.3], [CX.C, 3.3, 1.8, CX.C.L1 + 1.3], [CX.C, 0, -2.6, CX.C.L1 + 1.3], [CX.C, 0, -2.6, CX.C.L2 + 1.4]]) { const p = F.at(x, z); light.push([p[0], y, p[1], .6]); }
    for (const o of obst) if (o.y === undefined) o.y = V.walkY(o.x, o.z);
  };
  // 挖地基、堆出排水口上方的土坡
  G.dig = (x, z, y) => {
    for (const [F, x0, x1, z0, z1, h] of [[CX.A, -5.5, 5.5, -5.9, 5.9, CX.A.L0], [CX.C, -5, 5, -7.5, 7.5, CX.C.L0]]) { const dx = x - F.x, dz = z - F.z, lx = dx * F.nz - dz * F.nx, lz = dx * F.nx + dz * F.nz; if (lx > x0 - 2.1 && lx < x1 + 2.1 && lz > z0 - 2.1 && lz < z1 + 2.1) y = Math.min(y, h - .35); }
    if (z > .9) { for (const q of CX.bank) { const d = Math.hypot(x - q.x, z - q.z); if (d < 1.9) y = Math.min(y, q.y - .06 + Math.max(0, d - .8) * .9); } }
    else if (z > -9) { const s = underSd(x, z); if (s < 2.2) y = Math.max(y, underAt(x, z) + 1.95 - Math.max(0, s - 1.5) * .6); }
    if (Math.hypot(x - 4, z + 36.2) < 0) y = 0; return y;
  };
  // 脚下在地下时，头顶净高（拱顶两侧更低，镜头要跟着低头）
  G.headroom = (x, z, y) => { const s = underSd(x, z); if (s > 0 || Math.abs(underAt(x, z) - y) > .5 || z > 1.4 || y > H(x, z) - .5) return null; const st = under.find(u => u.stair); if (rectSd(st, x, z) < 0) return 2.4; return underAt(x, z, 'h') * (.62 + .38 * Math.sqrt(clamp(-s / .75, 0, 1))); };
  // 室内亮度：离洞口越远越黑。返回 null 表示在室外
  G.indoor = (x, y, z) => {
    let under_ = z < 1.4 && y < 4.95 && underSd(x, z) < .35 && y < underAt(x, z) + 5 && y > underAt(x, z) - .5 && y < H(x, z) - .1, cov = under_;
    if (!cov) for (const v of vols) if (v.cover && y > Math.min(v.y0, v.y1) - .32 && y < Math.max(v.y0, v.y1) + 3.6 && rectSd(v, x, z) < -.02) { cov = true; break; }
    if (!cov) return null; let a = under_ ? .13 : .2; for (const l of light) { const d = Math.hypot(x - l[0], (y - l[1]) * .9, z - l[2]); if (d < 9) a += l[3] * Math.exp(-d / 1.9); } return Math.min(.85, a);
  };
}
