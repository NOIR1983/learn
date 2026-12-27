// 立体部分的几何：大屋、阁道、地下。数据全部来自 layout.js 里的 CX / vols / under
{
  const { clamp, mix, smooth, noise, rr, rnd, H, CX, vols, under, underSd, underAt, volY, rectSd, doors, obst, laneY, LANES } = V, { surf, quad, box, tube, pot, roof, v3, K: K0 } = G.kit;
  const light = [];                               // 室内自然光来源：门口、天井边、窗
  G.lights = light; G.leaf = [];                                    // 会动的门扇，main.js 负责建网格
  const wob = (p, y) => [p[0] + .05 * Math.sin(y * 1.1 + p[1] * .7), y, p[1] + .05 * Math.sin(y * .9 + p[0] * .8)];
  const XF = F => (x, y, z) => wob(F.at(x, z), y);
  const TINT = { earth: [.98, .96, .92], plaster: [.8, .79, .75], stone: [.95, .95, .92], wood: [.7, .62, .55] };

  G.depth = () => {
    // 一面墙：洞口列表 ops=[中心, 宽, 底, 顶]，分上下两种材料
    const wall = (F, x0, z0, x1, z1, y0, y1, ops = [], m = 'earth', o = {}) => {
      const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, T = o.t || .13, xf = XF(F), xs = [0, L], ys = [y0, y1], base = o.base ?? y0;
      if (F === CX.C && Math.abs(x0) === 5 && x0 === x1) ops = [...ops, ...V.passes.filter(p => p.a === 'C' && p.sa === (x0 > 0 ? '右' : '左')).map(p => { const c = [0, 1].map(i => (p.A[0][i] + p.A[1][i]) / 2), z = (c[0] - F.x) * F.nx + (c[1] - F.z) * F.nz; return [(z - z0) * uz, p.w, p.y0, p.y0 + p.h, 1]; }).filter(q => q[0] > 0 && q[0] < L && q[2] > y0 - .1 && q[3] < y1)];      // 通到掏空的屋的洞，框子不动公用随机数
      ops.forEach(p => { xs.push(p[0] - p[1] / 2, p[0] + p[1] / 2); ys.push(p[2], p[3]); }); if (base > y0 && base < y1) ys.push(base); const eye = o.eye || {}; for (const k in eye) { xs.push(eye[k][0], eye[k][1]); ys.push(eye[k][2], eye[k][3]); }
      const cut = (a, s) => { a = [...new Set(a.map(v => +v.toFixed(3)))].sort((p, q) => p - q); const r = [a[0]]; for (let i = 1; i < a.length; i++) { const n = Math.ceil((a[i] - a[i - 1]) / s); for (let k = 1; k <= n; k++) r.push(mix(a[i - 1], a[i], k / n)); } return r; };
      const X = cut(xs, 1), Y = cut(ys, .8), U0 = 13 * V.hash(x0 * 3.1 + x1 * 1.7 + (F.x || 0), z0 * 2.3 + z1 * 5.9), V0 = m === 'wood' ? 0 : 7 * V.hash(z0 * 1.3 + x1 * 4.1, x0 * 2.9 + z1);
      for (let j = 0; j < Y.length - 1; j++) { const mt = Y[j] < base - .01 ? 'stone' : m, sc = mt === 'stone' ? 2.2 : mt === 'wood' ? 1.8 : 3, t = TINT[mt];
        for (let i = 0; i < X.length - 1; i++) { const mx = (X[i] + X[i + 1]) / 2, my = (Y[j] + Y[j + 1]) / 2; if (ops.some(p => Math.abs(mx - p[0]) < p[1] / 2 && my > p[2] && my < p[3])) continue;
          for (const s of [1, -1]) { if (eye[s] && mx > eye[s][0] && mx < eye[s][1] && my > eye[s][2] && my < eye[s][3]) continue; const P = (l, y) => [x0 + ux * l - uz * T * s, y, z0 + uz * l + ux * T * s], a = s > 0 ? X[i] : X[i + 1], b = s > 0 ? X[i + 1] : X[i]; quad(mt, P(a, Y[j]), P(b, Y[j]), P(b, Y[j + 1]), P(a, Y[j + 1]), q => { return t; }, xf, (u, v) => [(mix(a, b, u) + U0) / sc, (mix(Y[j], Y[j + 1], v) + V0) / sc]); } } }
      // 洞口侧壁
      for (const p of ops) (p[4] ? V.quiet : f => f())(() => { const E = (l, y, s) => [x0 + ux * l - uz * T * s, y, z0 + uz * l + ux * T * s], a = p[0] - p[1] / 2, b = p[0] + p[1] / 2, c = [.5, .43, .37]; quad('wood', E(a, p[2], 1), E(a, p[2], -1), E(a, p[3], -1), E(a, p[3], 1), c, xf); quad('wood', E(b, p[2], -1), E(b, p[2], 1), E(b, p[3], 1), E(b, p[3], -1), c, xf); quad('wood', E(a, p[3], 1), E(a, p[3], -1), E(b, p[3], -1), E(b, p[3], 1), c, xf); quad('wood', E(a, p[2], -1), E(a, p[2], 1), E(b, p[2], 1), E(b, p[2], -1), c, xf);
        const TB = 2 * T + .08, bar = (l, y, w, h) => { const q = [x0 + ux * l, y, z0 + uz * l]; box('wood', q[0], q[1], q[2], Math.abs(ux) * w + Math.abs(uz) * TB, h, Math.abs(uz) * w + Math.abs(ux) * TB, c, xf); };
        bar(p[0], p[3] + .06, p[1] + .3, .14); bar(a - .05, (p[2] + p[3]) / 2, .1, p[3] - p[2]); bar(b + .05, (p[2] + p[3]) / 2, .1, p[3] - p[2]);
        if (p[3] - p[2] < 1.3) for (let i = 1; i < 6; i++) bar(a + i * p[1] / 6, (p[2] + p[3]) / 2, .035, p[3] - p[2]);
        if (!o.dim) { const q = F.at(x0 + ux * p[0], z0 + uz * p[0]); light.push([q[0], (p[2] + p[3]) / 2, q[1], p[3] - p[2] < 1.3 ? .3 : .5]); } });
    };
    // 墙角：两面墙各自是空心的，交角处要补一根实的，否则斜着看能看穿
    const quoin = (F, x, z, y0, y1, base, m = 'earth') => { for (const [a, b, k] of [[y0, base, 'stone'], [base, y1, m]]) if (b > a + .05) box(k, x, (a + b) / 2, z, .29, b - a, .29, TINT[k], XF(F), k === 'stone' ? .45 : .33); };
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
    const jar = (F, x, z, y, r, dim = 0) => { const p = F.at(x, z), c = [.085 + rnd() * .03, .064, .048]; if (!dim) { pot(p[0], y, p[1], r, r * 2, c); obst.push({ x: p[0], z: p[1], y, r: r * .9 }); return; }
      const Q = [[.55, 0], [.85, .25], [1, .55], [.85, .85], [.62, .95], [.72, 1], [.55, 1], [.5, .8]], part = (m, i0, i1, t) => surf(m, 14, i1 - i0, (u, v) => { const q = Q[i0 + Math.round(v * (i1 - i0))], a = -u * 6.28318; return [p[0] + Math.cos(a) * r * q[0], y + q[1] * r * 2, p[1] + Math.sin(a) * r * q[0]]; }, (u, v) => [u * 2, v], t);
      part('earth', 0, 4, (u, v) => { const k = mix(.1, .3, v); return [k, k * .86, k * .74]; }); part('prop', 4, 7, [c[0] * 1.9, c[1] * 1.3, c[2] * .8]);      // dim：身子沉在黑里，只有坛口接得住灯
      obst.push({ x: p[0], z: p[1], y, r: r * .9 }); };
    // 木箱：一块块拼的板，板缝里是黑的；木档、铁箍，盖板翘一块，正面缺一截
    let crn = 0; const crate = (F, x, y, z, w, h, d, c = [.7, .6, .5], plain = 0) => { const xf = XF(F), k = ++crn, X = (a, b, e) => xf(x + a, y + b, z + e), n = Math.max(3, Math.round(h / .17)), t = .028, hs = (i, j) => V.hash(k * 7.3 + i, j * 3.7 + k), rh = (h - .05) / n, dim = [.045, .038, .03], tone = i => c.map(v => v * (.74 + .4 * hs(i, 1)));
      box('prop', 0, h / 2, 0, w - .07, h - .05, d - .07, [.012, .011, .01], X);
      for (const s of [-1, 1]) { for (let i = 0; i < n; i++) { const yy = .02 + (i + .5) * rh, o = .006 * (hs(i, s + 4) - .5), miss = !plain && s > 0 && i === (k % (n - 1)) + 1 && w > .7, H = rh - .012;
          for (const e of [-1, 1]) { if (e > 0 && miss) { const m = -w / 2 + w * (.42 + .25 * hs(i, 9)); box('wood', (-w / 2 + m) / 2, yy, d / 2 - t / 2 + o, m + w / 2, H, t, tone(i), X); box('wood', m + .03, yy - H * .2, d / 2 - t / 2 + o, .07, H * .5, t, tone(i), X); box('wood', w / 2 - .06, yy, d / 2 - t / 2 + o, .1, H, t, tone(i + 3), X); } else if (s > 0) box('wood', 0, yy, e * (d / 2 - t / 2 + o), w - .01, H, t, tone(i + (e > 0 ? 0 : 9)), X); }
          box('wood', s * (w / 2 - t / 2 + o), yy, 0, t, H, d - .06, tone(i + 20 + s), X); }
        for (const e of [-1, 1]) box('wood', s * (w / 2 - .025), h / 2, e * (d / 2 - .025), .06, h, .06, c.map(v => v * .72), X);
        const bx = s * w * .3; for (const e of [-1, 1]) box('prop', bx, h / 2, e * (d / 2 + .003), .032, h - .02, .006, dim, X); box('prop', bx, h + (h > .6 ? .012 : 0), 0, .032, .006, d + .01, dim, X); for (const e of [-1, 1]) for (const q of [.12, .88]) box('prop', bx, h * q, e * (d / 2 + .008), .014, .014, .008, [.09, .05, .03], X); }
      const m = Math.max(3, Math.round(d / .19)), wb = d / m; for (let i = 0; i < m; i++) { const up = !plain && h > .6 && i === k % m ? .05 : 0, zz = -d / 2 + (i + .5) * wb; box('wood', 0, 0, 0, w + .03, .026, wb - .01, tone(i + 40), (a, b, e) => X(a + up * .8, h - (h > .6 ? .008 : .02) + b + up * (a / w + .5) * .9, zz + e + up * a * .35)); }
      const p = F.at(x, z); obst.push({ x: p[0], z: p[1], y, r: Math.min(.7, Math.max(w, d) * .5) }); };
    // 寿材：以长向为 z，y=0 是底面
    const coffin = X => {
      // 大头高、小头低；帮板外鼓，盖是一整块弧木，两头挑出来
      const hd = z => .03 * (z / 1.2 + 1), wd = z => .39 + .05 * z / 1.2, put = (k, nu, nv, fn, uv, c) => surf(k, nu, nv, fn, uv, c, X), b = [.022, .017, .013], S = [[-1, 0], [-1.06, .22], [-.98, .5], [-.96, .6]];
      for (const s of [-1, 1]) put('prop', 8, 3, (u, v) => { const z = (s > 0 ? .5 - u : u - .5) * 2.25, q = S[Math.round(v * 3)]; return [-s * q[0] * wd(z), q[1] * (1 + hd(z)), z]; }, (u, v) => [u, v], b);
      for (const s of [-1, 1]) put('prop', 4, 2, (u, v) => { const z = s * 1.1; return [(u - .5) * 2 * s * wd(z) * .97, v * .6 * (1 + hd(z)), z]; }, (u, v) => [u, v], b); put('prop', 1, 1, (u, v) => [(u - .5) * .74, 0, (v - .5) * 2.2], (u, v) => [u, v], b);
      const top = (u, z) => { const a = u * Math.PI, w = wd(z) + .07; return [Math.cos(a) * w, .6 * (1 + hd(z)) + .02 + .25 * Math.sin(a) ** .8 * (1 + hd(z) * .8), z]; }; put('prop', 12, 8, (u, v) => top(1 - u, (.5 - v) * 2.46), (u, v) => [u, v], [.042, .031, .024]);
      for (const s of [-1, 1]) put('prop', 12, 1, (u, v) => { const z = s * 1.23, p = top(s > 0 ? 1 - u : u, z); return v ? p : [p[0], .6 * (1 + hd(z)) + .02, z]; }, (u, v) => [u, v], [.034, .024, .018]); put('prop', 1, 8, (u, v) => { const z = (v - .5) * 2.46; return [(u - .5) * 2 * (wd(z) + .07), .6 * (1 + hd(z)) + .02, z]; }, (u, v) => [u, v], b);
    };
    // 一块屏门板：0.5 × 2.25，上半是格子，下半是实板
    const leafBoard = (X, full) => { const c = [.66, .55, .45]; for (const x of [-.215, .215]) box('wood', x, 1.125, 0, .065, 2.25, .045, c, X); for (const y of [.04, .95, 1.1, 2.21]) box('wood', 0, y, 0, .4, .075, .045, c, X); box('wood', 0, .5, 0, .37, .86, .02, [.5, .42, .35], X); for (let i = 1; i < 4; i++) box('wood', -.19 + i * .095, 1.65, 0, .018, 1.06, .02, c, X); for (let i = 1; i < 6; i++) box('wood', 0, 1.13 + i * .18, 0, .37, .018, .02, c, X); };
    const lamp = (F, x, y, z, c = 0xc98a4a, i = 3, hs = '从未') => { const p = F.at(x, z), T = V.story.house(hs, [p[0], p[1], y]); G.glow.push({ p: [p[0], y, p[1]], c, i: i > 4 ? 4.5 : i, r: 6, s: .5, tag: T }); G.tag = T; box('lit', x, y, z, .07, .1, .07, [1, .8, .5], XF(F)); G.tag = 0; box('prop', x, y, z, .066, .096, .066, [.2, .19, .16], XF(F)); box('prop', x, y + .4, z, .015, .7, .015, [.05, .05, .05], XF(F)); };

    // ===== 酒坊 A =====
    {
      G.owner = 'CX_A'; const F = CX.A, { L0, L1, L2 } = F, lo = L0 - 1.2, e1 = L1 + 2.45, e2 = L2 + 2.3;
      wall(F, -5.5, 5.9, 5.5, 5.9, lo, e1, [[5.5, 1.2, L0, L0 + 2.05], [2.2, .9, L1 + .9, L1 + 1.7], [8.6, .9, L1 + .9, L1 + 1.7], [10.25, 1.2, L1, L1 + 1.9]], 'earth', { base: L0 + 1.3 });
      wall(F, 5.5, 5.9, 5.5, 0, lo, e1, [[3, .8, L1 + .9, L1 + 1.6]], 'earth', { base: L0 + 1.6 }); wall(F, 5.5, 0, 5.5, -5.9, lo, e2, [[3, .8, L2 + .8, L2 + 1.5]], 'earth', { base: L1 + .4 });
      wall(F, 5.5, -5.9, 0, -5.9, lo, e2, [[2.9, 1.15, L1, L1 + 2.0], [4.4, 1.5, L2, L2 + 2.0]], 'plaster', { base: L1 + .5 }); wall(F, 0, -5.9, -5.5, -5.9, lo, L1 + 1.4, [], 'stone');
      wall(F, -5.5, -5.9, -5.5, 5.9, lo, L1 + 1.4, [], 'earth', { base: L0 + 1.7 }); wall(F, -5.5, 0, -5.5, 5.9, L1 + 1.4, e1, [[3, .8, L1 + 1.5, L1 + 2.1]], 'earth');
      wall(F, -5.5, 0, 0, 0, L0, L1, [[2.6, 1.5, L0, L0 + 2.1]], 'wood'); wall(F, 0, 0, 5.5, 0, L0, L1, [], 'stone', { dim: 1 }); wall(F, 0, -5.9, 0, -.0, L0, L1, [], 'stone');
      wall(F, 0, -5.9, 0, 0, L1, e2, [[.65, 1.1, L1, L1 + 2.0], [3, 1, L2 + .8, L2 + 1.6]], 'plaster'); wall(F, -5.5, 0, 0, 0, L1, e1, [[1.4, .9, L1 + .9, L1 + 1.7], [3.8, .9, L1 + .9, L1 + 1.7]], 'wood'); wall(F, 0, 0, 5.5, 0, L1, e2, [[2.15, 1.15, L1, L1 + 2.05], [2.6, 1.2, L2 + .8, L2 + 1.7]], 'plaster', { dim: 1 });
      floor(F, -5.5, 5.5, 0, 5.9, L0, 'pave', [[3.2, 4.6, .4, 5.2]], { solid: 1 }); floor(F, -5.5, 0, -5.9, 0, L0, 'pave', [], { solid: 1 }); floor(F, -5.5, 5.5, 0, 5.9, L1); floor(F, 0, 5.5, -5.9, 0, L1); floor(F, 0, 5.5, -5.9, 0, L2, 'wood', [[3.9, 5.1, -5.2, -.6]]);
      stairs(F, -1.2, 0, -.7, -4.8, L0, L1); floor(F, -1.2, .02, -5.88, -4.75, L1); stairs(F, 3.9, 5.1, -.7, -5.1, L1, L2); rail(F, 3.85, -5.2, 3.85, -.6, L2); rail(F, -1.25, -5.8, -1.25, -4.8, L1);
      rail(F, 3.15, .4, 3.15, 5.2, L0); rail(F, 3.15, .38, 4.6, .38, L0);
      top(F, -5.5, 0, 0, 5.9, e1); top(F, 0, 5.5, 0, 5.9, e1, { back: .05, side: .1 }); top(F, 0, 5.5, -5.9, 0, e2, { turn: 0 });
      for (const [x, z] of [[-4.6, 5], [-3.4, 5.1], [-4.7, 3.9]]) jar(F, x, z, L0, .42); crate(F, 1.6, L0, 1.0, 1.6, .85, 1.1, [.6, .5, .42]); crate(F, -4.7, L0, -4.9, 1.1, .7, 1.1); crate(F, -4.4, L1, 4.6, 1.9, .5, 1.3); crate(F, 1.0, L1, 5.4, 1.1, 1.5, .6); crate(F, 1, L2, -1.0, 1.0, .6, .6); lamp(F, -1, L0 + 2.3, 3.4);
      // 办喜酒的酒：封到一半。四坛扎好了红纸，第五坛敞着口，红纸搭在坛沿上，草绳绕了一圈没打结
      { const xf = XF(F), H = (i, j) => V.hash(i * 3.1 + 7, j * 1.7 + 2), RED = [.2, .022, .018], N = (a, r) => [Math.cos(-a * 6.28318) * r, Math.sin(-a * 6.28318) * r], bx = 1.35, bz = -.75; for (const e of [-1, 1]) box('wood', bx, L1 + .13, bz + e * .16, 2.3, .06, .26, [.6, .5, .4], xf); for (const e of [-1, 1]) box('wood', bx + e * .9, L1 + .05, bz, .1, .1, .62, [.45, .37, .3], xf);
        for (let i = 0; i < 5; i++) { const x = bx - .86 + i * .43 + .03 * (H(i, 1) - .5), z = bz + .06 * (H(i, 2) - .5), y = L1 + .16, pr = [[.1, 0], [.15, .06], [.185, .17], [.175, .28], [.12, .36], [.085, .385], [.09, .41], [.1, .42]], s = .96 + .08 * H(i, 3); surf('prop', 18, 7, (u, v) => { const q = pr[Math.round(v * 7)], [a, b] = N(u, q[0] * s); return [x + a, y + q[1] * s, z + b]; }, (u, v) => [u, v], (u, v) => { const k = .7 + .5 * noise(u * 6 + i, v * 5); return [.055 * k, .032 * k, .02 * k]; }, xf);
          if (i < 4) { surf('cloth', 18, 4, (u, v) => { const g = v * 4, r = [0, .07, .103, .1, .125][Math.round(g)] * s + (g > 3.5 ? .014 * Math.sin(u * 44 + i) : 0), h = [.445, .442, .43, .385, .33][Math.round(g)] * s + (g > 3.5 ? .02 * Math.sin(u * 31 + i * 2) : 0), [a, b] = N(1 - u, r); return [x + a, y + h, z + b]; }, (u, v) => [u, v], (u, v) => RED.map(c => c * (.6 + .6 * noise(u * 9 + i, v * 6)) * (v > .6 ? .75 : 1)), xf); for (const h of [.382, .392]) for (let k = 0; k < 14; k++) { const [a, b] = N(k / 14, .106 * s), [c, d] = N((k + 1) / 14, .106 * s); tube('bark', v3(...xf(x + a, y + h * s, z + b)), v3(...xf(x + c, y + h * s, z + d)), .006, .006, [.7, .55, .3], 4); } }
          else { surf('prop', 16, 1, (u, v) => { const [a, b] = N(1 - u, .088 * v); return [x + a, y + .37, z + b]; }, (u, v) => [u, v], [.006, .005, .004], xf); surf('cloth', 6, 6, (u, v) => { const a = (u - .5) * .3, b = v * .34, o = Math.max(0, b - .1); return [x - .02 + a, y + .425 - Math.min(o, .22) * .95 + .008 * Math.sin(u * 12), z + .02 + Math.min(b, .1) + .06 * smooth(0, .24, o) + .006 * Math.sin(u * 9 + v * 4)]; }, (u, v) => [u, v], (u, v) => RED.map(c => c * (.7 + .5 * noise(u * 5, v * 5))), xf); surf('cloth', 6, 6, (u, v) => { const a = (.5 - u) * .3, b = v * .34, o = Math.max(0, b - .1); return [x - .02 + a, y + .423 - Math.min(o, .22) * .95 + .008 * Math.sin((1 - u) * 12), z + .017 + Math.min(b, .1) + .06 * smooth(0, .24, o) + .006 * Math.sin((1 - u) * 9 + v * 4)]; }, (u, v) => [u, v], RED.map(c => c * .5), xf);
            let P = null; for (let k = 0; k <= 34; k++) { const a = k / 14 * 6.28318, r = k < 16 ? .1 : .1 + (k - 16) * .02, q = [x + Math.cos(a) * r, k < 16 ? y + .385 : Math.max(L1 + .012, y + .385 - (k - 16) * .055), z + Math.sin(a) * (r + (k > 16 ? .04 : 0))]; if (P) tube('bark', v3(...xf(...P)), v3(...xf(...q)), .006, .006, [.7, .55, .3], 4); P = q; } } const p = F.at(x, z); if (i % 2 === 0) obst.push({ x: p[0], z: p[1], y: L1, r: .24 }); }
        // 矮凳推开了，凳上一叠裁好的红纸，最上一张压着剪子；地上掉了一张
        const sx = 1.95, sz = -1.55, X = (a, b, e) => xf(sx + a * .92 + e * .38, L1 + b, sz - a * .38 + e * .92); box('wood', 0, .3, 0, .46, .035, .28, [.6, .5, .4], X); for (const a of [-1, 1]) for (const b of [-1, 1]) box('wood', a * .18, .145, b * .1, .035, .29, .035, [.5, .4, .32], X); for (let i = 0; i < 6; i++) box('cloth', -.05 + .01 * (H(i, 6) - .5), .321 + i * .0035, .006 * (H(i, 7) - .5), .22, .003, .22, RED.map(c => c * (.7 + .5 * H(i, 8))), X);
        for (const e of [-1, 1]) { tube('prop', v3(...X(.02, .346, 0)), v3(...X(.12, .346, e * .028)), .003, .005, [.05, .048, .045], 4); tube('prop', v3(...X(.02, .346, 0)), v3(...X(-.07, .346, e * -.02)), .004, .004, [.03, .028, .026], 4); } surf('cloth', 4, 4, (u, v) => xf(2.42 + (u - .5) * .22, L1 + .01 + .02 * Math.sin(u * 3) * v, -1.95 - (v - .5) * .22), (u, v) => [u, v], RED.map(c => c * .7)); }
      quoin(F, 5.5, 5.9, lo, e1, L0 + 1.3); quoin(F, -5.5, 5.9, lo, e1, L0 + 1.3); quoin(F, 5.5, -5.9, lo, e2, L1 + .5); quoin(F, 0, -5.9, lo, e2, L1 + .5, 'plaster'); quoin(F, -5.5, -5.9, lo, L1 + 1.4, L1 + 1.4); quoin(F, 5.5, 0, lo, e2, L0 + 1.6);
      leaf(doors.find(d => d.id === '酒坊上门'));
    }
    // ===== 叠院大屋 C =====
    {
      G.owner = 'CX_C'; const F = CX.C, { L0, L1, L2 } = F, lo = L0 - 1.6, es = L1 + 2.45, en = L2 + 2.4, W = 5;
      wall(F, -W, 7.5, W, 7.5, lo, es, [[5, 1.25, L0, L0 + 2.05], [2, .9, L1 + .9, L1 + 1.7], [8, .9, L1 + .9, L1 + 1.7]], 'earth', { base: L0 + 1.7 });
      wall(F, W, 7.5, W, -2.5, lo, es, [[2.6, .8, L1 + .9, L1 + 1.6]], 'earth', { base: L0 + 1.2 }); wall(F, -W, -2.5, -W, 7.5, lo, es, [[1.9, 1.15, L1, L1 + 1.95]], 'earth', { base: L0 + 1.2 });
      wall(F, W, -2.5, W, -7.5, lo, en, [[2.5, .8, L2 + .8, L2 + 1.5]], 'earth', { base: L1 + .8 }); const ey = CX.eye, em = (k, f) => { const m = [0, 1, 2].map(i => mix(ey.a[i], ey.b[i], f)); return [m[2] + 7.5 - ey.w, m[2] + 7.5 + ey.w, m[1] - ey.h, m[1] + ey.h]; }; wall(F, -W, -7.5, -W, -2.5, lo, en, [], 'earth', { base: L1 + .8, eye: { '-1': em(0, 0), 1: em(0, .26 / .31) } }); wall(F, W, -7.5, -W, -7.5, lo, en, [[5, 1.2, L2, L2 + 2.0]], 'plaster', { base: L2 - .3 });
      wall(F, -W, 2, W, 2, L0, L1, [[5, 3, L0, L0 + 2.3], [2, 1.1, L0, L0 + 2.05]], 'wood'); wall(F, -W, -2.5, W, -2.5, L0, L1, [], 'stone');
      wall(F, -W, 2, W, 2, L1, es, [[.7, 1.1, L1, L1 + 2], [9.3, 1.1, L1, L1 + 2], [5, 3.4, L1 + .9, L1 + 1.8]], 'wood'); wall(F, -W, -2.5, W, -2.5, L1, L2, [[.7, 1.1, L1, L1 + 2], [9.3, 1.1, L1, L1 + 2], [7.9, 1.2, L1, L1 + 2], [4.2, 1.6, L1 + .9, L1 + 1.8]], 'plaster');
      wall(F, -W, -2.5, W, -2.5, L2, en, [[5, 5.4, L2 + .95, L2 + 1.95]], 'wood'); 
      floor(F, -W, W, 2, 7.5, L0, 'pave', [], { solid: 1 }); floor(F, -W, W, -2.5, 2, L0, 'pave', [], { solid: 1 }); floor(F, -W, W, 2, 7.5, L1); floor(F, -W, -3.6, -2.5, 2, L1); floor(F, 3.6, W, -2.5, 2, L1); floor(F, -W, W, -7.5, -2.5, L1); floor(F, -W, W, -7.5, -2.5, L2, 'wood', [[-4.9, -3.5, -6.6, -2.6]]);
      for (const x of [-3.6, 3.6]) { for (const z of [-2.3, -.2, 1.8]) post(F, x, z, L0, L1 + 2.3); rail(F, x, -2.4, x, 1.9, L1); }
      for (const s of [-1, 1]) { const xf = XF(F); surf('tile', 40, 3, (u, v) => { const z = mix(-2.7, 2.2, s > 0 ? 1 - u : u), x = s * mix(2.55, 5, v); return [x, L1 + 2.13 + v * .87 - .06 * (1 - v) * Math.sin(u * 3.14) + .05 * Math.abs(Math.sin(u * 20 * 3.1416)), z]; }, (u, v) => [u * 1.4, v], [.85, .85, .87], xf); surf('wood', 6, 2, (u, v) => { const z = mix(-2.7, 2.2, s > 0 ? u : 1 - u), x = s * mix(2.55, 5, v); return [x, L1 + 2.08 + v * .87 - .06 * (1 - v) * Math.sin(u * 3.14), z]; }, (u, v) => [u * 2, v], [.5, .44, .38], xf); }
      stairs(F, 2.3, 3.5, 1.4, -2.45, L0, L1); stairs(F, -4.8, -3.6, -3.1, -6.7, L1, L2); rail(F, -3.45, -6.6, -3.45, -2.7, L2);
      // 楼梯底下用板封起来，钻不进去
      for (const o of [0, 1]) surf('wood', 12, 4, (u, v) => { const t = o ? 1 - u : u, z = mix(-3.3, -7.38, t), h = Math.min(L2 - L1 - .14, .05 + (L2 - L1) * clamp((-3.1 - z) / 3.6, 0, 1)); return [-3.52 - o * .05, L1 + v * h, z]; }, (u, v, q) => [q[2] / 1.6, q[1] / 1.6], [.6, .5, .42], XF(F));
      top(F, -W, W, 2, 7.5, es); top(F, -W, W, -7.5, -2.5, en);
      crate(F, -3.4, L0, 5.6, 1.8, .7, 1.0); crate(F, 3.6, L0, 6.3, 1.2, 1.1, .8); jar(F, -.6, -.6, L0, .5); crate(F, 0, L1, 5.4, 1.1, .74, 1.1, [.75, .62, .5]); crate(F, 3.8, L1, -6.4, 1.4, .5, 1.9); crate(F, 1.8, L1, -6.9, .9, 1.7, .5);
      // 前堂：做到一半的喜鞋。一只上好了帮，另一只还是光鞋底，锥子插在上头；线从笸箩里拖出去，拖到堂屋当中就断了
      { const xf = XF(F), wd = [.55, .45, .36], cx = 2.55, cz = 3.35, C2 = (a, b, e) => xf(cx + a * .8 - e * .6, L0 + b, cz + a * .6 + e * .8), RED = [.2, .02, .017], H = (i, j) => V.hash(i * 2.3 + 31, j * 1.9 + 5);
        for (const a of [-1, 1]) { for (const b of [-1, 1]) box('wood', a * .2, b < 0 ? .5 : .22, b * -.19 , .04, b < 0 ? 1.0 : .44, .04, wd, C2); box('wood', a * .2, .2, 0, .03, .03, .36, wd, C2); } box('wood', 0, .45, 0, .46, .035, .44, wd, C2); for (const y of [.68, .9]) box('wood', 0, y, .19, .4, .09, .022, wd, C2); { const p = xf(cx, 0, cz); obst.push({ x: p[0], z: p[2], y: L0, r: .3 }); }
        const S = (a, b, e) => xf(cx - .62 + a, L0 + b, cz - .1 + e); surf('bark', 26, 6, (u, v) => { const a = -u * 6.28318, r = [0, .17, .2, .225, .23, .215, .19][Math.round(v * 6)], h = [.31, .31, .33, .39, .4, .39, .325][Math.round(v * 6)]; return S(Math.cos(a) * r, h + (v > .4 ? .004 * (Math.round(u * 26) % 2) : 0), Math.sin(a) * r); }, (u, v) => [u * 6, v * 2], (u, v) => [.5 + .2 * (Math.round(u * 26) % 2), .4, .22]); surf('bark', 26, 1, (u, v) => { const a = u * 6.28318, r = .19 * v; return S(Math.cos(a) * r, .325, Math.sin(a) * r); }, (u, v) => [u * 4, v], [.36, .28, .16]);
        for (let i = 0; i < 4; i++) box('wood', (i % 2 - .5) * .24, .15, ((i >> 1) - .5) * .24, .035, .3, .035, wd, S); box('wood', 0, .295, 0, .32, .03, .32, wd, S); { const p = S(0, 0, 0); obst.push({ x: p[0], z: p[2], y: L0, r: .24 }); }
        // 鞋：底是一圈鞋样，帮子收向鞋头
        const sole = t => { const a = t * 6.28318, z = Math.cos(a), w = .036 + .008 * z; return [Math.sin(a) * w, z * .112]; }, shoe = (X, full) => { surf('cloth', 24, 3, (u, v) => { const [a, b] = sole(u), k = [1, 1, 1, 0][Math.round(v * 3)], y = [0, .006, .013, .013][Math.round(v * 3)]; return X(a * k, y, b * k); }, (u, v) => [u, v], (u, v) => v > .8 ? [.42, .4, .33] : [.34, .32, .26]); surf('cloth', 24, 1, (u, v) => { const [a, b] = sole(1 - u); return X(a * v, 0, b * v); }, (u, v) => [u, v], [.2, .19, .15]);
          if (full) for (const o of [0, 1]) surf('cloth', 24, 4, (u, v) => { const q = o ? 1 - u : u, [a, b] = sole(q), toe = smooth(.02, .1, b), h = .013 + v * (.045 - .012 * toe), k = 1 - v * (.12 + .75 * toe) - o * .03; return X(a * k, h, b - v * .035 * toe * (b > 0 ? 1 : 0)); }, (u, v) => [u, v], (u, v) => RED.map(c => c * (o ? .4 : .75 + .5 * noise(u * 14, v * 4)) * (v > .9 ? 1.5 : 1))); };
        shoe((a, b, e) => S(.04 + a, .327 + b, .02 + e), 1); shoe((a, b, e) => C2(-.02 + a * .9 + e * .4, .468 + b, e * .9 - a * .4), 0); { const A = [.0, .48, .03]; tube('prop', v3(...C2(...A)), v3(...C2(.02, .56, .05)), .0016, .0028, [.05, .048, .045], 4); tube('bark', v3(...C2(.02, .55, .05)), v3(...C2(.036, .61, .064)), .008, .01, [.5, .35, .2], 6); }
        const LT = [[1.93, .34, 3.24], [1.8, .3, 3.32], [1.7, .012, 3.5], [1.45, .008, 3.9], [1.05, .008, 3.95], [.8, .008, 4.35], [.95, .008, 4.75], [.6, .008, 5.05], [.2, .008, 4.95]]; for (let i = 1; i < LT.length; i++) { let P = LT[i - 1]; for (let k = 1; k <= 4; k++) { const t = k / 4, q = [0, 1, 2].map(j => mix(LT[i - 1][j], LT[i][j], t) + (j !== 1 && k < 4 ? .03 * (H(i * 4 + k, j) - .5) : 0)); tube('cloth', v3(...xf(P[0], L0 + P[1], P[2])), v3(...xf(q[0], L0 + q[1], q[2])), .0022, .0022, [.34, .03, .025], 4); P = q; } } }
      // 顶层阁楼：寿材。老山村家家备着，不是道具
      { const xf = XF(F); for (const z of [-5.9, -4.1]) box('wood', 2.6, L2 + .2, z, 1.0, .4, .12, [.6, .5, .42], xf);
        G.tag = 'cofA'; coffin((x, y, z) => xf(2.6 + x, L2 + .41 + y, -5 + z)); G.tag = 0; for (const z of [-5.8, -5, -4.2]) { const p = F.at(2.6, z); obst.push({ x: p[0], z: p[1], y: L2, r: .5, tag: 'cofA' }); } for (const z of [-5.9, -4.1]) { const p = F.at(2.6, z); obst.push({ x: p[0], z: p[1], y: L2, r: .3, tag: 'cofB' }); }
        // 拖痕：两道白茬，拐一个弯，出顶门
        G.tag = 'drag'; const Q = [[2.5, -5.2], [1.7, -5.9], [.8, -6.35], [.25, -6.9], [0, -7.6]]; for (const s of [-.26, .26]) for (let i = 0; i < Q.length - 1; i++) for (let k = 0; k < 4; k++) { if (rnd() < .1) continue; const a = Q[i], b = Q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, P = (f, w) => [mix(a[0], b[0], f) + nx * (s + w), L2 + .014, mix(a[1], b[1], f) + nz * (s + w)], f0 = k / 4, f1 = (k + 1.05) / 4, w0 = rr(.02, .05), w1 = rr(.02, .05), c = rr(1.5, 2.3); quad('wood', P(f0, -w0), P(f0, w0), P(f1, w1), P(f1, -w1), [c, c * .86, c * .68], xf); quad('wood', P(f1, -w1), P(f1, w1), P(f0, w0), P(f0, -w0), [c, c * .86, c * .68], xf); } G.tag = 0; }
      // 屏门：六块的位置只装了五块。板子尺寸与院门巷口那块踏板、戏台条凳上那些一模一样
      for (let i = 0; i < 6; i++) leafBoard((x, y, z) => XF(F)(-1.25 + i * .5 + x, L0 + .02 + y, 2 + z), 1);
      for (const y of [L0 + .015, L0 + 2.28]) box('wood', 0, y, 2, 3, .04, .2, [.4, .34, .28], XF(F));
      // 与冷饭屋共用的那堵墙：冷饭屋这面抹灰，斜凿一个眼
      { const xf = XF(F), y0 = CX.R.L, z0 = -9.2, z1 = -3.9, [ea, eb, e0, e1] = [ey.b[2] - ey.w, ey.b[2] + ey.w, ey.b[1] - ey.h, ey.b[1] + ey.h], zs = [z0, -8.2, -7.4, -6.7, ea, eb, -4.4, z1], ys = [y0 - .05, y0 + .8, e0, e1, y0 + 2.95];
        for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) if (!(i === 4 && k === 2)) quad('plaster', [-5.18, ys[k], zs[i]], [-5.18, ys[k], zs[i + 1]], [-5.18, ys[k + 1], zs[i + 1]], [-5.18, ys[k + 1], zs[i]], [.62, .56, .5], xf, (u, v) => [mix(zs[i], zs[i + 1], u) / 3, mix(ys[k], ys[k + 1], v) / 3]);
        wall(F, -W, z0, -W, -7.5, y0 - 1, y0 + V.B.find(b => b.kind === 'rice').wall, [], 'earth', { base: y0 + .5 });
        const M = (m, s, t) => [m[0], m[1] + t * ey.h, m[2] + s * ey.w]; for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) for (const r of [0, 1]) { const g = [M(ey.a, ...p), M(ey.a, ...q), M(ey.b, ...q), M(ey.b, ...p)]; if (r) g.reverse(); quad('earth', ...g, [.2, .18, .15], xf, (u, v) => [u * .1, v * .1]); }
        // 两片单面的薄片，只有冷饭屋那边看得见：平时黑，顶门开过以后透光。大屋这边始终能看穿
        const f = m => [M(m, -1, -1), M(m, 1, -1), M(m, 1, 1), M(m, -1, 1)], md = [0, 1, 2].map(i => mix(ey.a[i], ey.b[i], .8)); G.tag = 'eyeD'; quad('dark', ...f(md), [1, 1, 1], xf); G.tag = 'eyeL'; {
          // 透光：光从大屋那头斜着进来。底片深处偏一侧最亮、往边上暗下去；洞壁靠里亮、到冷饭屋这面就没了
          const lm = [0, 1, 2].map(i => mix(ey.a[i], ey.b[i], .45)), glow = (u, v) => { const d = Math.hypot((u - .5) * 1.1, (v - .68) * .9); return .03 + .62 * Math.exp(-d * d * 11) + .2 * Math.exp(-d * d * 2.4); };
          surf('gap', 10, 14, (u, v) => { const m = M(lm, u * 2 - 1, v * 2 - 1); return m; }, (u, v) => [u, v], (u, v) => { const g = glow(u, v) * (.75 + .5 * noise(u * 5 + 3, v * 7)); return [g * .8, g * .88, g * .9]; }, xf);
          for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) surf('gap', 4, 20, (u, v) => { const m = [0, 1, 2].map(i => mix(ey.a[i], ey.b[i], v)); return M(m, mix(q[0], p[0], u) * .985, mix(q[1], p[1], u) * .985); }, (u, v) => [u, v], (u, v) => { const a = mix(q[0], p[0], u) * .5 + .5, b = mix(q[1], p[1], u) * .5 + .5, g = (.05 + glow(a, b)) * .95 * (v < .45 ? .55 * smooth(0, .45, v) ** 1.6 + .45 * smooth(.4, .45, v) : ((1 - v) / .55) ** 1.5) * (.6 + .8 * noise(u * 4 + p[0], v * 6 + p[1])); return [g * .72 + .003, g * .8 + .003, g * .82 + .003]; }, xf);
        } G.tag = 0; }
      lamp(F, 0, L1 + 2.0, 4.7, 0xb8863f, 2.6);
      for (const s of [-W, W]) { quoin(F, s, 7.5, lo, es, L0 + 1.7); quoin(F, s, -7.5, lo, en, L1 + .8); quoin(F, s, -2.5, lo, en, L1 + .8); }
      leaf(doors.find(d => d.id === '大屋顶门')); leaf(doors.find(d => d.id === '墙洞门'));
    }
    // ===== 跨街阁 D =====
    {
      G.owner = 'CX_D'; const F = CX.D, L = F.L, lo = L - 3.6, e = L + 2.15, bx = CX.bx - F.x, z0 = 2.6, A = CX.A, sA = A.at(1.1, -5.9), z1 = sA[1] + 36.2;
      wall(F, -2, -2.6, -2, 2.6, lo, e, [[1.1, 1.1, L, L + 1.95]], 'earth', { base: L - .4 }); wall(F, 2, 2.6, 2, -2.6, lo, e, [[2.6, .8, L + .8, L + 1.5]], 'earth', { base: L - .4 }); wall(F, 2, -2.6, -2, -2.6, lo, e, [], 'earth', { base: L - .4 }); wall(F, -2, 2.6, 2, 2.6, lo, e, [[bx + 2, 1.4, L, L + 1.95]], 'earth', { base: L - .4 });
      floor(F, -2, 2, -2.6, 2.6, L); top(F, -2, 2, -2.6, 2.6, e, { turn: 1 }); crate(F, -1.2, L, .9, .9, .55, .9);
      // 阁道：楼板有缝，看得见脚下的巷子；两侧半墙留窄窗
      const xa = bx - .85, xb = bx + .85, xf = XF(F), n = Math.floor((z1 - z0) / .24);
      const gp = CX.gap;
      for (let i = 0; i < n; i++) { const z = mix(z0, z1, (i + .5) / n), cut = z > gp[2] && z < gp[3]; if (i % 9 === 5 && !cut) continue; const xe = cut ? gp[0] - .02 + rr(-.03, .12) : xb + .01, xs = xa - .01 + rr(-.02, .02); box('wood', (xs + xe) / 2, L - .03 + rr(-.012, .012), z, xe - xs, .05, .2, (c => [c, c * .97, c * .9])(rr(.86, 1.12)), xf); }   // 楼板落了一层灰，发白
      { const p = F.at((gp[0] + gp[1]) / 2, (gp[2] + gp[3]) / 2); light.push([p[0], L + .1, p[1], .9]); G.glow.push({ p: [p[0], L + .25, p[1]], c: 0xa6bfc2, i: 1.15, r: 4.2, s: .01 }); }   // 光从脚下的巷子透上来
      // 缺口：楼板朽掉半边，露出一根龙骨；挨着缺口的半墙也没了，能直接看到巷子
      box('wood', gp[0] - .06, L - .15, (gp[2] + gp[3]) / 2, .12, .16, gp[3] - gp[2] + .5, [.55, .46, .39], xf); quad('wood', [gp[0] + .1, L - .1, gp[2] + .12], [gp[0] + .22, L - .1, gp[2] + .1], [gp[0] + .34, L - .95, gp[2] + .16], [gp[0] + .22, L - 1.0, gp[2] + .18], [.6, .5, .42], xf); quad('wood', [gp[0] + .22, L - .1, gp[2] + .1], [gp[0] + .1, L - .1, gp[2] + .12], [gp[0] + .22, L - 1.0, gp[2] + .18], [gp[0] + .34, L - .95, gp[2] + .16], [.6, .5, .42], xf);
      for (const x of [xa, xb]) { box('wood', x, L - .18, (z0 + z1) / 2, .16, .26, z1 - z0, [.55, .46, .39], xf); wall(F, x, x === xa ? z1 : z0, x, x === xa ? z0 : z1, L, e, x === xb ? [[(gp[2] + gp[3]) / 2 - z0, gp[3] - gp[2], L, L + 1.6]] : [[(z1 - z0) / 2 - 1.2, 1.1, L + .9, L + 1.55], [(z1 - z0) / 2 + 1.2, 1.1, L + .9, L + 1.55]], 'wood', { t: .04 }); }
      top(F, xa, xb, z0, z1, e, { turn: 1, side: .1, front: .35, back: .35, gable: 'wood' });
      { const y = doors.find(d => d.id === '阁楼侧门').v.y0; for (let i = 0; i < 3; i++) box('pave', -2.35 - i * .42, mix(L, y, (i + .6) / 3) - .4, -1.5, .46, .8, 1.3, [.9, .9, .86], xf); }
      for (const x of [-2, 2]) for (const z of [-2.6, 2.6]) quoin(F, x, z, lo, e, L - .4);
      leaf(doors.find(d => d.id === '阁楼侧门'));
    }

    // ===== 过街楼上层 E：酒坊二层下三级，活板落回主巷 =====
    {
      G.owner = 'CX_E'; const F = CX.E, { L, x0, x1, D } = F, xf = XF(F), A = CX.A, e = L + 2.5, inv = (lx, lz) => { const p = A.at(lx, lz), dx = p[0] - F.x, dz = p[1] - F.z; return [dx * F.nz - dz * F.nx, dx * F.nx + dz * F.nz]; };
      const P3 = inv(5.5, 5.9), q = inv(0, 5.9), xw = P3[0] + (q[0] - P3[0]) * (-D - P3[1]) / (q[1] - P3[1]);     // 前墙一直顶到酒坊墙上
      const flat = (mt, y, up, c) => { for (const [a, b, d, f] of (([a, b, c, d]) => [[[x0, 0], [x1, 0], [xw, -D], [x0, -D]], ...[[x0, a, 0, D], [b, x1, 0, D], [a, b, 0, c], [a, b, d, D]].map(([p, q, r, t]) => [[p, t], [q, t], [q, r], [p, r]])])(F.hole)) { const g = up ? [a, b, d, f] : [b, a, f, d]; surf(mt, 8, 5, (u, v) => { const l = [0, 1].map(i => mix(mix(g[0][i], g[1][i], u), mix(g[3][i], g[2][i], u), v)); return [l[0], y, l[1]]; }, (u, v, w) => [w[0] / 1.6, w[2] / 1.6], c, xf); } };
      { const [a, b, c, d] = F.hole; flat('wood', L, 1, [.86, .76, .66]); flat('wood', L - .06, 0, [.5, .44, .38]); for (const [p, q, r, t] of [[a - .04, a - .04, c, d], [b + .04, b + .04, c, d]]) box('wood', p, L - .14, (r + t) / 2, .08, .26, t - r + .16, [.5, .42, .35], xf); for (const z of [c - .04, d + .04]) box('wood', (a + b) / 2, L - .14, z, b - a, .26, .08, [.5, .42, .35], xf); }
      for (let z = -D + .1; z <= D; z += .62) { const xe = z > 0 ? x1 : mix(x1, xw, -z / D); for (const [a, b] of z > F.hole[2] - .1 && z < F.hole[3] + .1 ? [[x0, F.hole[0]], [F.hole[1], xe]] : [[x0, xe]]) box('wood', (a + b) / 2, L - .12, z, b - a, .13, .13, [.5, .42, .35], xf); }
      const y0 = L - .19; wall(F, xw, -D, x0, -D, y0, e, [[xw - x0 - 1.4, .9, L + .85, L + 1.65]], 'wood', { t: .06 }); wall(F, x0, -D, x0, D, y0, e, [], 'wood', { t: .06 }); wall(F, x0, D, x1, D, y0, e, [[1.5, 1.1, L + .55, L + 1.87]], 'wood', { t: .06 }); wall(F, x1, D, x1, P3[1], y0, e, [], 'wood', { t: .06 });
      top(F, x0, x1, -D, D, e, { pitch: .42, side: .2, front: .45, back: .45, gable: 'wood' });
      // 楼与酒坊之间的三角，斜搭一片瓦
      { const a = [x1 - .1, e + .12, -D - .3], b = [xw + .15, e - .02, -D - .3], c = [P3[0], e + .06, P3[1]]; quad('tile', a, b, c, c, [.8, .8, .82], xf, (u, v) => [u * .3, v * .5]); quad('wood', [b[0], b[1] - .06, b[2]], [a[0], a[1] - .06, a[2]], [c[0], c[1] - .06, c[2]], [c[0], c[1] - .06, c[2]], [.5, .44, .38], xf, (u, v) => [u * .6, v]); }
      box('wood', x1 - .04, (y0 + e) / 2, P3[1] - .02, .26, e - y0, .3, [.6, .5, .42], xf); stairs(A, 4.15, 5.35, 6.0, 6.85, A.L1, L); box('wood', 4.75, A.L1 - .07, 5.92, 1.2, .14, .3, [.7, .6, .5], XF(A));
      // 活板：上下两面都看得出是块能掀的板
      { const [tx, tz] = F.trap; for (const y of [L + .015, L - .075]) { for (let i = 0; i < 4; i++) box('wood', tx - .33 + i * .22, y, tz, .2, .03, .9, [.62, .5, .4], xf); for (const z of [-.3, .3]) box('wood', tx, y + (y > L ? .03 : -.02), tz + z, .86, .03, .09, [.45, .37, .3], xf); } for (const s of [-1, 1]) { box('prop', tx + s * .49, L + .005, tz, .03, .012, 1.0, [.02, .02, .02], xf); box('prop', tx, L + .005, tz + s * .5, 1.0, .012, .03, [.02, .02, .02], xf); } box('prop', tx + .3, L + .06, tz, .04, .03, .16, [.12, .1, .09], xf); }
      crate(F, x0 + .4, L, -D + .5, .6, .5, .7); { const p = F.at(-.2, -D); light.push([p[0], L + 1.2, p[1], .4]); }
    }
    // ===== 会挪动的东西：巷里的寿材、踏板、条凳上的门板 =====
    {
      G.owner = 'STORY'; const at = (x, z, tx, tz) => (a, y, b) => [x - tz * a + tx * b, y, z + tx * a + tz * b], S = V.story.spot;
      { const [x, z] = S.coffin, q = LANES.main.S.reduce((a, b) => Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a), X = at(x, z, q.tx, q.tz), top = q.y + .36; G.tag = 'cofB'; { const Z = (a, y, b) => { const p = X(a, 0, b); return [p[0], top + y, p[2]]; }; coffin(Z);
          // 已经捆好、抬杠也上了：看得出是要抬走的
          for (const b of [-.62, .62]) for (const o of [-.05, .05]) { const R = [[-.47, .02], [-.5, .3], [-.5, .64], [-.38, .82], [-.16, .93], [.16, .93], [.38, .82], [.5, .64], [.5, .3], [.47, .02]].map(q => Z(q[0], q[1], b + o)); for (let i = 1; i < R.length; i++) tube('prop', v3(...R[i - 1]), v3(...R[i]), .018, .018, [.2, .16, .1], 5); }
          tube('bark', v3(...Z(0, 1.0, -1.95)), v3(...Z(0, 1.02, 1.95)), .055, .065, [.4, .33, .26], 7); }
        for (const b of [-.75, .75]) { const p = X(0, 0, b), y = laneY(p[0], p[2]); box('wood', 0, 0, 0, 1.0, .06, .2, [.7, .58, .47], (a, h, c) => { const r = X(a, 0, b + c); return [r[0], top - .035 + h, r[2]]; }); for (const s of [-.4, .4]) box('wood', s, 0, 0, .13, top - y, .2, [.55, .45, .38], (a, h, c) => { const r = X(a, 0, b + c); return [r[0], (top + y) / 2 - .05 + h, r[2]]; }); }
        G.tag = 0; for (const b of [-.95, -.32, .32, .95]) { const p = X(0, 0, b); obst.push({ x: p[0], z: p[2], y: q.y, r: .46, tag: 'cofB' }); } }
      // 三户：门洞后头是 0.8 米深的凹室。门板单独一件，在家时关着，后来躺在条凳上
      G.doorBoard ??= (X, i, home) => { for (let k = 0; k < 5; k++) box('wood', -.44 + k * .22, .99, 0, .212, 1.96, .045, [.62, .5, .4].map(c => c * (.9 + .05 * (k * 3 % 4))), X); for (const y of [.3, 1.62]) box('wood', 0, y, -.035, 1.02, .1, .05, [.45, .37, .3], X); };
      V.story.homes.forEach((q, i) => { const F = { at: q.at }, xf = (x, y, z) => { const p = q.at(x, z); return [p[0], q.y + y, p[1]]; }, w = q.w / 2, h = q.h, k = [.16, .14, .12], dk = [.46, .39, .33], bk = -q.depth;
        if (!q.room) quad('dark', [-w, 0, bk], [w, 0, bk], [w, h, bk], [-w, h, bk], [1, 1, 1], xf); quad('plaster', [-w, 0, 0], [-w, 0, bk], [-w, h, bk], [-w, h, 0], k, xf); quad('plaster', [w, 0, bk], [w, 0, 0], [w, h, 0], [w, h, bk], k, xf); quad('wood', [-w, h, 0], [-w, h, bk], [w, h, bk], [w, h, 0], k, xf); quad('pave', [-w, .01, 0], [w, .01, 0], [w, .01, bk], [-w, .01, bk], [.4, .4, .38], xf);
        const { bev } = G.kit; for (const s of [-1, 1]) bev('wood', s * (w + .06), h / 2 + .03, -.02, .15, h + .1, .3, dk, xf); bev('wood', 0, h + .08, 0, q.w + .42, .18, .34, dk, xf); bev('pave', 0, -.09, .04, q.w + .3, .2, .42, [.8, .8, .78], xf); box('wood', 0, h + .5, -.17, q.w + .16, .86, .1, dk.map(c => c * .8), xf); box('stone', 0, -.55, -.2, q.w + .16, .9, .24, [.7, .72, .68], xf, .45);
        G.tag = 'doorHome' + (i + 1); G.doorBoard((x, y, z) => xf(x, y + .02, z - .02), i, 1); G.tag = 0; });
      // 戏台坪补第四排条凳，凑成四对；三对上搁着门板，靠祠堂口那对空着
      { const Y = V.YARDS[2], kw = K0.wood.i.length; for (const [x, z] of V.story.benches.slice(6)) { box('wood', x, Y.h + .46, z, 1.7, .06, .27, [.8, .66, .54]); for (const q of [-.7, .7]) box('wood', x + q, Y.h + .22, z, .07, .46, .22, [.55, .45, .38]); } K0.wood.i.length = kw;
        V.story.boards.forEach((b, i) => { G.tag = 'doorBench' + (i + 1); const a = b.a; G.doorBoard((x, y, z) => { const l = y - .99; return [b.x + x * Math.cos(a) + l * Math.sin(a), b.y + .025 + z + (l + .6) * .12, b.z - l * Math.cos(a) + x * Math.sin(a)]; }, i, 0); }); G.tag = 0; }
      // 阁道缺口正下方：路心嵌着一扇旧磨盘。走过时踩着它，上了阁道一低头就认得出来
      { const g = CX.gap, D = CX.D, q = LANES.main.S.reduce((a, b) => { const f = p => Math.hypot(p.x - (D.x + (g[0] + g[1]) / 2), p.z - (D.z + (g[2] + g[3]) / 2)); return f(b) < f(a) ? b : a; }), cx = mix(q.x, D.x + (g[0] + g[1]) / 2, .85), cz = mix(q.z, D.z + (g[2] + g[3]) / 2, .85), Y = (x, z) => laneY(x, z) + .055; for (const [r0, r1, c] of [[0, .1, .06], [.1, .13, .5], [.13, .56, 1.3], [.56, .62, .45], [.62, .74, 1.05]]) surf('pave', 28, 2, (u, v) => { const a = -u * 6.28318, r = mix(r1, r0, v); return [cx + Math.cos(a) * r, Y(cx + Math.cos(a) * r, cz + Math.sin(a) * r), cz + Math.sin(a) * r]; }, (u, v) => { const a = u * 6.28318, r = mix(r1, r0, v); return [Math.cos(a) * r * .5, Math.sin(a) * r * .5]; }, [c, c, c * .96], undefined);
        for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28318, P = (r, w) => { const x = cx + Math.cos(a) * r - Math.sin(a) * w, z = cz + Math.sin(a) * r + Math.cos(a) * w; return [x, Y(x, z) + .006, z]; }; quad('prop', ...[P(.16, .012), P(.54, .012), P(.54, -.012), P(.16, -.012)].reverse(), [.05, .05, .045]); } }
    }
    // ===== 闸板的槽与辘轳 =====
    {
      G.owner = 'CX_E'; const g = CX.E.gate, xf = XF(g), L = CX.E.L, c = [.5, .42, .35]; for (const [x, w] of [[g.x0 - .1, .2], [g.x1 + .09, .16]]) for (const s of [-1, 1]) box('wood', x, (g.lo + L - .2) / 2 - .1, s * .1, w, L - g.lo, .1, c, xf); for (const x of [g.x0 - .1, g.x1 + .03]) for (const s of [-1, 1]) box('wood', x, L + 1.25, s * .1, x < 0 ? .3 : .1, 2.5, .1, c, xf);
      box('wood', -.1, L + 2.62, 0, 2.7, .16, .2, c, xf); tube('bark', v3(...xf(g.x0, L + 2.45, 0)), v3(...xf(g.x1, L + 2.45, 0)), .06, .06, [.6, .5, .4], 8); for (const s of [-1, 1]) box('prop', 0, L + .006, s * .055, g.x1 - g.x0, .012, .02, [.02, .02, .02], xf);
      // 四处绳柄：街面两侧、楼上两侧，绳尾坠石
      for (const h of g.handles) { const u = h.fy > L - 1, y = h.y, t = u ? L + 2.4 : L - .2; tube('bark', v3(h.x, y, h.z), v3(h.x, t, h.z), .014, .014, [1, .9, .7], 5); box('stone', h.x, y - .1, h.z, .13, .2, .13, [.9, .9, .86], undefined, .8); }
    }
    // ===== 隘门与柴门 =====
    for (const d of V.bars) { if (d.slab) continue;
      G.owner = 'GATE_' + V.bars.filter(q => !q.slab).indexOf(d); d.node = G.owner; const F = d.F, xf0 = XF(F), g = CX.G, xf = Math.hypot(d.x - g.x, d.z - g.z) > 5 ? xf0 : (x, yy, z) => { const p = xf0(x, yy, z), k = g.D + .15 - (p[0] - g.x) * g.nx - (p[2] - g.z) * g.nz; if (k > 0) { p[0] += g.nx * k; p[2] += g.nz * k; } return p; }, y = d.y, dk = [.5, .42, .35];      // 坪门挨着祠堂：柱和小檐截在外墙面上，不戳进屋里
      if (d.big) {
        const h = 2.45, W = d.hw + .12; for (const s of [-1, 1]) { const w = W - d.ow - .08; box('stone', s * (d.ow + .08 + w / 2), y + .1, 0, w, 3.1, .62, [.92, .94, .9], xf, .45, 2); box('earth', s * (d.ow + .08 + w / 2), y + 2.25, 0, w, 1.2, .56, [.95, .92, .86], xf, .33, 2); box('wood', s * (d.ow + .06), y + h / 2 - .1, 0, .17, h + .2, .5, dk, xf); box('wood', s * (d.ow + .06), y + h / 2, .34, .2, h, .2, dk, xf); box('pave', s * (d.ow + .06), y + .08, .3, .34, .3, .4, [.85, .85, .82], xf); }
        box('wood', 0, y + h + .13, 0, 2 * W, .26, .5, dk, xf); box('wood', 0, y + h + .32, .34, 2 * W, .16, .2, dk, xf); for (let i = 0; i < 9; i++) box('wood', mix(-d.ow, d.ow, i / 8), y + h + .55, 0, .05, .5, .06, dk, xf); box('wood', 0, y + h + .82, 0, 2 * W, .14, .3, dk, xf);
        box('pave', 0, y - .06, 0, 2 * d.ow, .2, .5, [.88, .88, .85], xf); top(F, -W, W, -.72, .72, y + h + .85, { pitch: .7, side: .22, front: .32, back: .32, gable: 'wood' });
      } else { const W = d.hw; for (const s of [-1, 1]) { box('wood', s * (d.ow + .05), y + 1.0, 0, .14, 2.5, .14, dk, xf); box('stone', s * (d.ow + .07 + (W - d.ow) / 2), y + .6, 0, W - d.ow, 2.9, .4, [.9, .92, .88], xf, .45); } box('wood', 0, y + 2.16, 0, 2 * W, .16, .16, dk, xf); 
        // 小破檐：两坡小瓦压一道脊，斜撑挑出来，一头塌下去，前坡缺了几片露着椽子
        const e = W + .2, tl = .11, rise = .4, dp = .62, Y = (x, v) => y + 2.27 + rise * v + tl * x / e - .05 * Math.cos(x / e * 1.5);
        for (const f of [1, -1]) { const pt = (u, v, o) => { const x = (u - .5) * 2 * e * f; return [x, Y(x, v) + o, f * dp * (1 - v)]; }, n = 8, hole = (u, v) => f > 0 ? u > .56 && u < .9 && v < .72 - 1.2 * Math.abs(u - .72) : u < .16 && v < .4;
          surf('tile', n * 4, 6, (u, v) => pt(u, v, .055 + .05 * Math.abs(Math.sin(u * n * Math.PI))), (u, v) => [u * n / 16, v * .35], (u, v) => { const k = .6 + .4 * Math.abs(Math.sin(u * n * Math.PI)); return [k, k, k]; }, xf, hole); surf('wood', n * 2, 4, (u, v) => pt(1 - u, v, 0), (u, v) => [u, v * .4], [.45, .4, .35], xf, (u, v) => hole(1 - u, v));
          surf('tile', n * 4, 1, (u, v) => { const p = pt(u, 0, v ? .055 + .05 * Math.abs(Math.sin(u * n * Math.PI)) : -.02); return p; }, (u, v) => [u * n / 16, v * .1], [.5, .5, .5], xf, (u, v) => hole(u, 0));
          for (let i = 0; i < 6; i++) { const x = mix(-e + .1, e - .1, i / 5); box('wood', 0, 0, 0, .05, .06, dp + .08, [.55, .47, .4], (a, h, b) => { const v = .5 - f * b / dp; return xf(x + a, Y(x, v) - .05 + h, f * dp / 2 + b); }); }
          for (const s of [-1, 1]) box('wood', 0, 0, 0, .07, .07, .62, dk, (a, h, b) => xf(s * (d.ow + .05) + a, y + 2.02 + h + b * .62, f * .3 + f * b * .75)); box('wood', 0, 0, 0, 2 * e - .06, .08, .08, dk, (a, h, b) => xf(a, Y(a, 0) - .07 + h, f * (dp - .1) + b)); }
        box('tile', 0, 0, 0, 2 * e, .1, .15, [.7, .7, .7], (a, h, b) => xf(a, Y(a, 1) + .1 + h, b)); for (let i = 0; i < 5; i++) box('tile', rr(.1, W), y + .03, rr(.45, .95), .15, .025, .17, [.75, .75, .75], xf);
       }
      leaf(d);
    }
    // ===== 塌方：倒下来的土墙压掉半边路 =====
    for (const o of V.slides) {
      G.owner = 'SLIDE'; const n = o.L.length - 1, at = v => { const i = Math.min(n - 1, Math.floor(v * n)), f = v * n - i, a = o.L[i], b = o.L[i + 1], r = {}; for (const k in a) r[k] = mix(a[k], b[k], f); return r; }, P = (q, l) => [q.x - q.tz * l * o.side, q.z + q.tx * l * o.side];
      const hh = (q, u, p) => q.f * o.h * (.3 * smooth(0, .16, u) + .7 * u ** 1.15) * (.62 + .55 * noise(p[0] * 1.6, p[1] * 1.6) + .3 * noise(p[0] * 5, p[1] * 5)), put = (v, u) => { const q = at(v), l = mix(q.in + .03, q.r0 + .5, u), p = P(q, l); return [p[0], q.y - .06 + hh(q, u, p), p[1]]; }, fl = o.side > 0;
      surf('earth', n * 2, 9, (u, v) => put(u, fl ? 1 - v : v), (u, v, q) => [q[0] / 1.6, (q[2] + q[1]) / 1.6], (u, v, q) => { const c = .62 + .45 * noise(q[0] * 2.3, q[2] * 2.3); return [c, c * .96, c * .88]; });
      for (let i = 0; i < 95; i++) { const u = rr(.04, .98) ** .8, v = rr(.12, .88), p = put(v, u), q = at(v), w = rr(.1, .3) * (.6 + .4 * u); if (q.f < .25) continue; const a = rr(0, 3), t = rr(-.5, .5), c = rr(.65, 1.05), sub3 = (m, n) => [m[0] - n[0], m[1] - n[1], m[2] - n[2]], cr3 = (m, n) => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], nm3 = m => { const l = Math.hypot(...m) || 1; return m.map(q => q / l); };
        // 顺着坡面躺，陷进土里三成：低的那头也落在土上，不悬着
        let N3 = nm3(cr3(sub3(put(v, Math.min(1, u + .04)), put(v, Math.max(0, u - .04))), sub3(put(Math.min(1, v + .03), u), put(Math.max(0, v - .03), u)))); if (N3[1] < 0) N3 = N3.map(q => -q); const T3 = nm3(cr3([Math.sin(a), 0, Math.cos(a)], N3)), B3 = cr3(N3, T3), low = w * .16, X = (x, y, z) => { const y1 = (y - low) * Math.cos(t * .4) - x * Math.sin(t * .4), x1 = x * Math.cos(t * .4) + (y - low) * Math.sin(t * .4); return [0, 1, 2].map(k => p[k] + T3[k] * x1 + N3[k] * y1 - B3[k] * z); }; { const a0 = rnd() * 3, k = i % 5 ? (i % 2 ? 'stone' : 'pave') : 'earth'; surf(k, 7, 4, (x, y) => { const g = -x * 6.28318, e = (y - .5) * 3.14159, r = .66 + .62 * V.hash(Math.round(x * 7) % 7 + i * 9, y < .1 ? 0 : y > .9 ? 1 : 2 + Math.round(y * 4)); return X(Math.cos(g) * Math.cos(e) * w * .86 * r, .02 + Math.sin(e) * w * .4 * r, Math.sin(g) * Math.cos(e) * w * .66 * r); }, (x, y) => [a0 + x * w * 1.6, a0 + y * w * .8], [c, c, c * .94]); } }   // 塌下来的石头，磨圆了棱
      if (o.id === '塌坎') surf('ground', n * 2, 6, (u, v) => { const q = at(u), l = mix(q.r0 + .15, -q.r0 - .15, v), p = [q.x - q.tz * l, q.z + q.tx * l]; return [p[0], q.y - .1 + .1 * noise(p[0] * 4, p[1] * 4), p[1]]; }, (u, v, q) => [q[0] / 1.6, (q[2] + q[1]) / 1.6], [.62, .58, .5]);
      for (let i = 0; i < 26; i++) { const v = rr(.05, .95), q = at(v), l = rr(-q.r0, q.in), p = P(q, l), w = rr(.03, .08), c = rr(.6, 1); box('stone', p[0], q.y + .012, p[1], w * 1.4, w * .8, w, [c, c, c * .95]); }
      // 断椽、碎瓦：说明塌的是房子，不是山
      for (let i = 0; i < 5; i++) { const a = put(rr(.25, .75), rr(.35, .6)), b = put(rr(.2, .8), rr(.8, 1)); tube('bark', v3(a[0], a[1] + .05, a[2]), v3(b[0], b[1] + rr(.3, .9), b[2]), .05, .045, [.6, .5, .42], 6); }
      for (let i = 0; i < 30; i++) { const p = put(rr(.2, .8), rr(.15, .95)), a = rr(0, 3), w = .1, c = rr(.6, .9); quad('tile', ...[[-w, w], [w, w], [w, -w], [-w, -w]].map(([x, z], k) => [p[0] + x * Math.cos(a) + z * Math.sin(a), p[1] + .05 + (k % 2) * .05, p[2] - x * Math.sin(a) + z * Math.cos(a)]), [c, c, c], undefined, (u, v) => [u * .05, v * .08]); }
    }
    // ===== 戏台台阶两侧加宽到三米；台口柱有实体 =====
    { G.owner = 'CX_S'; const T = V.B.find(b => b.kind === 'stage'), xf = (x, y, z) => [T.x + x, T.y + y, T.z + z], D = T.d / 2, W = T.w / 2; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box('pave', s * 1.25, .21 + i * .42 - .3, D + 1.35 - i * .45, .62, 1.02, .46, [.93, .95, .92], xf); for (const x of [-W + .2, -W * .36, W * .36, W - .2]) obst.push({ x: T.x + x, z: T.z + D - .2, y: T.y + 1.26, r: .12 });
      box('pave', 0, .74, D + .1, 3.12, 1.02, .28, [.93, .95, .92], xf);
      // 台口两侧一道矮栏：台沿落差一米二，看得出下不去，也不挡屋海
      for (const s of [-1, 1]) { const x0 = 1.62, x1 = W - .2, c = (x0 + x1) / 2, z = D - .12; for (const y of [1.66, 1.42]) box('wood', s * c, y, z, x1 - x0, .06, .07, [.8, .62, .5], xf); for (const x of [x0, c]) box('wood', s * x, 1.48, z, .08, .46, .08, [.75, .58, .46], xf); }
      // “出将”：两扇关死的木门，横一道闩，再钉两根板条
      { const z = -D + 1.47, c = [3.0, 2.3, 1.7]; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box('wood', -2.4 + s * (.095 + i * .18), 2.3, z, .172, 2.08, .05, c.map(v => v * (.8 + .1 * (i * 2 % 3))), xf); box('prop', -2.4, 2.3, z + .02, .02, 2.08, .02, [.02, .02, .02], xf);
        for (const s of [-1, 1]) { box('wood', -2.4 + s * .6, 2.33, z, .12, 2.2, .14, [1.5, 1.05, .8], xf); for (const y of [1.55, 3.05]) box('wood', -2.4 + s * .28, y, z + .035, .5, .09, .04, [1.7, 1.3, 1], xf); } box('wood', -2.4, 3.42, z, 1.34, .14, .16, [1.5, 1.05, .8], xf); box('wood', -2.4, 2.32, z + .07, 1.0, .11, .08, [4, 3.2, 2.4], xf); for (const s of [-1, 1]) box('prop', -2.4 + s * .42, 2.32, z + .08, .05, .2, .12, [.12, .1, .09], xf); }
      // 戏台西侧那道看着像路的缝，砌死
      const F = { x: T.x, z: T.z, nx: 0, nz: 1, at: (x, z) => [T.x + x, T.z + z] }, y = T.y - .4, h = T.y + 3.1; wall(F, -W - 2.6, D - .7, -W + .06, D - .7, y, h, [], 'earth', { base: T.y + 1.25, t: .2 }); box('tile', -W - 1.28, h + .06, D - .7, 2.7, .12, .62, [.75, .75, .75], XF(F)); }
    // ===== 社坛：全村最高处。矮石坛、绳桩、一棵歪树 =====
    {
      G.owner = 'CX_H'; const F = CX.H, L = F.L, R = F.R, xf = XF(F), p = V.shrine.post, st = [.92, .95, .9];
      for (const [x, z, w, d] of [[0, R + .1, 2 * R + .5, .34], [0, -R - .1, 2 * R + .5, .34], [R + .1, 0, .34, 2 * R]]) { box('stone', x, L - 1.05, z, w, 2.1, d, st, xf, .45); box('pave', x, L + .06, z, w + .06, .14, d + .08, [.9, .9, .86], xf); }
      floor(F, -R - .3, R + .1, -R, R, L, 'pave', [], { solid: 1 });
      // 西侧只留石阶上来的那一个口，其余砌成齐胸石墙，人和眼睛都不会往墙外去
      for (const [x, z, w, d] of [[-R - .12, .92, .42, 2.36], [-R - .05, -R - .12, .9, .42]]) { box('stone', x, L - .55, z, w, 3.3, d, st, xf, .45); box('pave', x, L + 1.14, z, w + .1, .12, d + .1, [.9, .9, .86], xf); }
      box('stone', .55, L + .2, -.75, 1.15, .42, .75, st, xf, .5); box('pave', .55, L + .45, -.75, 1.35, .1, .92, [.9, .9, .86], xf); box('stone', .55, L + .82, -1.02, .42, .66, .16, [.8, .82, .78], xf, .5); box('stone', .55, L + 1.2, -1.02, .56, .12, .26, [.8, .82, .78], xf, .5); { const q = F.at(.55, -.6); pot(q[0], L + .5, q[1], .11, .12, [.2, .19, .17]); }
      tube('bark', v3(p[0], L - .3, p[1]), v3(p[0] - .1, L + 1.35, p[1] + .12), .12, .1, [.75, .68, .6], 8); for (const y of [1.0, 1.05, 1.1]) tube('bark', v3(p[0] - .19, L + y, p[1] + .1), v3(p[0] + .03, L + y + .02, p[1] + .1), .125, .125, [.9, .8, .6], 8);
      { const t = F.at(1.45, -1.35), P = (x, y, z) => v3(t[0] + x, L + y, t[1] + z), c = [.6, .57, .5], T = [[0, -.2, 0], [.12, .9, -.1], [-.15, 1.8, -.3], [-.7, 2.6, -.35], [-1.5, 3.1, -.2], [-2.4, 3.3, .1]]; for (let i = 1; i < T.length; i++) tube('bark', P(...T[i - 1]), P(...T[i]), [.2, .17, .14, .1, .07, .04][i], [.2, .2, .17, .14, .1, .07][i], c, 7);
        for (const [a, b] of [[[-.15, 1.8, -.3], [.5, 2.9, -.7]], [[.5, 2.9, -.7], [.7, 3.8, -.5]], [[-.7, 2.6, -.35], [-.9, 3.7, -.8]], [[-1.5, 3.1, -.2], [-1.9, 3.8, -.6]], [[.5, 2.9, -.7], [1.2, 3.3, -1.1]], [[-.9, 3.7, -.8], [-1.3, 4.3, -1]]]) tube('bark', P(...a), P(...b), .035, .07, c, 5); }
    }
    // ===== 台后：戏箱、褪色的行头 =====
    {
      G.owner = 'CX_S'; const F = CX.S, L = F.L, xf = XF(F); for (const [x, w] of [[-3.5, 1.1], [-2.2, .9], [-.9, 1.1]]) crate(F, x, L, -2.42, w, .62, .5, [.55, .42, .34]); tube('bark', v3(...xf(-4.1, L + 2.0, -2.5)), v3(...xf(1.5, L + 2.0, -2.5)), .03, .03, [.6, .55, .4], 5);
      for (let i = 0; i < 4; i++) { const X = -3.6 + i * 1.25, c = [[.2, .2, .19], [.16, .19, .2], [.24, .2, .15], [.18, .18, .17]][i]; surf('cloth', 8, 6, (u, v) => { const w = v > .75 ? .62 : .26 + .08 * (1 - v); return [X + (u * 2 - 1) * w, L + 2.0 - (1 - v) * 1.35, -2.5 + .05 * Math.sin(u * 14 + v * 2)]; }, (u, v) => [u, v], c, xf); }
      { const p = F.at(4.2, -2.1); light.push([p[0], L + 1.2, p[1], .95]); const r = F.at(2.4, -1.3); light.push([r[0], L + 1.2, r[1], .3]); }
      { const p = F.at(4.7, -1.75), q = F.at(3.7, -1.9); G.glow.push({ p: [p[0], L + 1.5, p[1]], c: 0x9db9bf, i: 8, r: 6, s: .01, pr: .4 }); light.push([q[0], L + 1.3, q[1], .8]); const n = F.at(2.75, -2.2); light.push([n[0], L + 1.3, n[1], .5]); } quad('pave', [4.0, L + .045, -1.45], [5.45, L + .045, -1.45], [5.45, L + .045, -2.8], [4.0, L + .045, -2.8], [.95, .95, .92], xf);
    }
    // ===== 祠堂 G：从后墙进，从正对戏台坪的大门出 =====
    {
      G.owner = 'CX_G'; const F = CX.G, { W, D, L } = F, xf = XF(F), lo = L - 1, e = L + 3.1;
      wall(F, -W, D, W, D, lo, e, [[W - .75, .9, L + 1.1, L + 1.9], [W + .6, .9, L + 1.1, L + 1.9], [W + 3, .8, L + 1.1, L + 1.9]], 'plaster', { base: L + .7 }); wall(F, W, D, W, -D, lo, e, [], 'earth', { base: L + 1.1 }); wall(F, W, -D, -W, -D, lo, e, [[W + 2.9, 1.2, L, L + 1.95]], 'earth', { base: L + 2.0 });
      wall(F, -W, -D, -W, D, lo, e, [[D + .9, 1.3, L, L + 2.1]], 'plaster', { base: L + 1.2 });
      floor(F, -W, W, -D, D, L, 'pave', [], { solid: 1 }); top(F, -W, W, -D, D, e, { pitch: .6 });
      for (const x of [-1.5, 2.6]) for (const z of [-1.0, 1.3]) { post(F, x, z, L, e + .3); box('stone', x, L + .1, z, .36, .22, .36, [.9, .9, .86], xf, .6); const p = F.at(x, z); obst.push({ x: p[0], z: p[1], y: L, r: .16 }); } for (const z of [-1.0, 1.3]) box('wood', 0, e - .15, z, 2 * W, .24, .17, [.55, .46, .39], xf); for (const x of [-1.5, 2.6]) box('wood', x, e - .4, 0, .16, .22, 2 * D, [.55, .46, .39], xf);
      // 神龛：牌位一层层，最上一排空着一个
      crate(F, .6, L, -D + .55, 2.5, .95, .7, [.5, .38, .3], 1); for (const x of [-.3, 1.5]) { const p = F.at(x, -D + .55); obst.push({ x: p[0], z: p[1], y: L, r: .42 }); }
      for (let r = 0; r < 4; r++) { box('wood', .6, L + 1.0 + r * .3, -D + .62 - r * .14, 2.3, .04, .2, [.42, .32, .26], xf); for (let i = 0; i < 11; i++) { if (r === 3 && i === 5) continue; box('wood', .6 - 1.05 + i * .21, L + 1.13 + r * .3 + rr(-.01, .01), -D + .62 - r * .14, .1, rr(.2, .25), .035, [rr(.2, .34), .2, .16], xf); } }
      for (const s of [-1, 1]) box('wood', .6 + s * 1.3, L + 1.35, -D + .4, .12, 2.7, .5, [.42, .32, .26], xf); box('wood', .6, L + 2.6, -D + .5, 2.9, .3, .3, [.42, .32, .26], xf);
      for (const s of [-.9, .9]) { const p = F.at(.6 + s, -D + .8); pot(p[0], L + .95, p[1], .06, .16, [.3, .3, .28]); } lamp(F, .6, L + 1.5, -D + 1.05, 0xb8863f, 1.6);
      { const p = F.at(-2.9, -D); light.push([p[0], L + 1.2, p[1], .4]); const r = F.at(-W, .9); light.push([r[0], L + 1.2, r[1], .4]); }
      for (const x of [-W, W]) for (const z of [-D, D]) quoin(F, x, z, lo, e, L + 1.2);
      leaf(doors.find(d => d.id === '祠堂大门'));
      { const p = F.at(-.75, D - 1.15); G.glow.push({ p: [p[0], L + .7, p[1]], c: 0x9fb4b8, i: 1.7, r: 2.1, s: .01 }); }      // 窗光只落在中间那扇窗下的地上，一片软的，两米内散完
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
      for (const [z, a, b] of [[-3.9, -4.4, 1.6], [-1.9, -2.6, 4.2]]) for (let x = a; x <= b; x += .98) jar(A, x + rr(-.06, .06), z + rr(-.08, .08), A.C, rr(.42, .5), 1);
      for (const x of [-2.2, 1.8]) box('wood', x, A.C + 1.4, -2.8, .24, 2.8, .24, [.6, .5, .42], XF(A)); { const dx = 0 - A.x, dz = -21.7 - A.z; lamp(A, dx * A.nz - dz * A.nx, 2.7, dx * A.nx + dz * A.nz, 0xc07a35, 6.5, '酒窖'); light.push([0, 2.4, -21.7, .7]); }   // 灯挂在通蓄水池的洞口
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
      // 小坪入口：两根刷了石灰的木桩，一根横杆一头还在桩上、一头耷到地上，旁边堆着清沟扒上来的烂泥和破桶——是沟口，不是路
      { const y = -.56, LM = [.95, .93, .85], W = [.5, .42, .34], P = [[1.62, 3.02], [1.98, 1.86]]; for (const [i, [x, z]] of P.entries()) { box('bark', x, y + .3, z, .11, 1.05, .11, W); box('plaster', x, y + .3, z, .118, .72, .118, LM); obst.push({ x, z, y, r: .1 }); }
        for (const [h, e] of [[.74, .74], [.42, .52]]) { tube('bark', v3(1.6, y + h, 3.08), v3(1.6 + .3 * e, y + h - .05, 3.08 - e), .036, .03, [.6, .54, .45], 6); tube('bark', v3(1.6 + .3 * e, y + h - .05, 3.08 - e), v3(1.6 + .32 * e, y + h - .02, 3.03 - e), .024, .006, [.75, .65, .5], 5); } tube('plaster', v3(1.52, y + .05, 2.5), v3(2.06, y + .06, 1.98), .034, .03, LM, 6); for (const [i, [x, z, w]] of [[1.36, 2.98, .15], [1.5, 2.5, .12], [1.72, 2.2, .1]].entries()) surf('plaster', 8, 5, (u, v) => { const a = -u * 6.28318, g = (v - .5) * 3.14159, q = w * (.85 + .3 * V.hash(Math.round(u * 8) % 8 + i * 9, v < .1 ? 0 : v > .9 ? 1 : 2 + Math.round(v * 5))); return [x + Math.cos(a) * Math.cos(g) * q, y + .02 + Math.sin(g) * q * .75, z + Math.sin(a) * Math.cos(g) * q]; }, (u, v) => [u * .4, v * .3], LM); obst.push({ x: 1.68, z: 2.76, y, r: .16 });
        surf('ground', 14, 5, (u, v) => { const a = -u * 6.28318, r = .6 * (1 - v) * (1 + .5 * (noise(Math.cos(a) * 2, Math.sin(a) * 2) - .5)), x = 1.42 + Math.cos(a) * r * .8, z = 2.62 + Math.sin(a) * r * .55; return [x, y - .1 + (.12 + .2 * v) * smooth(0, .5, v) * (.7 + .6 * noise(x * 6, z * 6)), z]; }, (u, v, q) => [q[0] / 1.2, q[2] / 1.2], [.7, .64, .52]); }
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
    for (const [F, x0, x1, z0, z1, h] of [[CX.A, -5.5, 5.5, -5.9, 5.9, CX.A.L0], [CX.C, -5, 5, -7.5, 7.5, CX.C.L0], [CX.G, -CX.G.W, CX.G.W, -CX.G.D, CX.G.D, CX.G.L]]) { const dx = x - F.x, dz = z - F.z, lx = dx * F.nz - dz * F.nx, lz = dx * F.nx + dz * F.nz; if (lx > x0 - 2.1 && lx < x1 + 2.1 && lz > z0 - 2.1 && lz < z1 + 2.1) y = Math.min(y, h - .35); }
    if (z > .9) { for (const q of CX.bank) { const d = Math.hypot(x - q.x, z - q.z); if (d < 1.2) y = Math.min(y, q.y - .1 + Math.max(0, d - .8) * .9); } }
    else if (z > -9) { const s = underSd(x, z); if (s < 2.2) y = Math.max(y, underAt(x, z) + 1.95 - Math.max(0, s - 1.5) * .6); }
    if (z > .4 && z < 13) { const A = V.approach, s = A.sd(x, z); if (s < 1.1 && V.land(x, z).kind !== 'bed') y = Math.min(y, A.y(x, z) - .2 + .25 * Math.max(0, s - .3)); }
    if (z < -80) { const h = CX.H, s = rectSd({ ...h, w: 4, d: 4 }, x, z); if (s < .9) y = Math.min(y, h.L - .3); for (const q of LANES.altar.S) if (Math.hypot(q.x - x, q.z - z) < q.r + 1.1) y = Math.min(y, q.y - .35); }
    return y;
  };
  // 脚下在地下时，头顶净高（拱顶两侧更低，镜头要跟着低头）
  G.headroom = (x, z, y) => { const s = underSd(x, z); if (s > 0 || Math.abs(underAt(x, z) - y) > .5 || z > 1.4 || y > H(x, z) - .5) return null; const st = under.find(u => u.stair); if (rectSd(st, x, z) < 0) return 2.4; return underAt(x, z, 'h') * (.62 + .38 * Math.sqrt(clamp(-s / .75, 0, 1))); };
  // 室内亮度：离洞口越远越黑。返回 null 表示在室外
  G.indoor = (x, y, z) => {
    let under_ = z < 1.4 && y < 4.95 && underSd(x, z) < .35 && y < underAt(x, z) + 5 && y > underAt(x, z) - .5 && y < H(x, z) - .1, cov = under_;
    if (!cov) for (const v of vols) if (v.cover && (x - v.x) ** 2 + (z - v.z) ** 2 < (v.w * v.w + v.d * v.d) / 4 + .01 && y > Math.min(v.y0, v.y1) - .32 && y < Math.max(v.y0, v.y1) + (v.ug ? 2.3 : 3.6) && rectSd(v, x, z) < -.02) { cov = true; break; }
    if (!cov) return null; let a = under_ ? .13 : .2; for (const l of light) { if (Math.abs(x - l[0]) > 9 || Math.abs(z - l[2]) > 9) continue; const d = Math.hypot(x - l[0], (y - l[1]) * .9, z - l[2]); if (d < 9) a += l[3] * Math.exp(-d / 1.9); } return Math.min(.85, a);
  };
  // 主巷伸到溪边那截改成了桥。铺路照旧按原来的高度铺一遍（随机数一个不差，村里的摆设不动），再把桥那段的面片拿掉
  { const f = G.steps[0][1]; G.steps[0][1] = () => { const K = G.kit.K, n0 = {}; for (const k in K) n0[k] = K[k].i.length; const y = V.oldSouth.map(([q]) => q.y); V.oldSouth.forEach(([q, o]) => q.y = o); f(); V.oldSouth.forEach(([q], i) => q.y = y[i]);
    for (const k in K) { const b = K[k], a = n0[k] || 0, t = b.i.splice(a, b.i.length - a); for (let i = 0; i < t.length; i += 3) if (Math.min(b.p[t[i] * 3 + 2], b.p[t[i + 1] * 3 + 2], b.p[t[i + 2] * 3 + 2]) < .45) b.i.push(t[i], t[i + 1], t[i + 2]); } }; }
  // ---------- 桥、桥台、碇步、岸路、车头前的条凳 ----------（只用坐标散列，不动 rnd）
  { const d0 = G.depth; G.depth = () => { d0(); V.quiet(south); G.owner = 'PASS'; };
    const h = V.hash, south = () => {
      const A = V.approach, Br = A.bridge, st = V.stream, D = Br.deck.slice().sort((a, b) => b.z - a.z), cx = z => { let j = D.findIndex(q => q.z <= z); if (j < 0) j = D.length - 1; const b = D[j], a = D[Math.max(0, j - 1)]; return a.z === b.z ? a.x : mix(a.x, b.x, clamp((a.z - z) / (a.z - b.z), 0, 1)); }, y = Br.at, w = Br.w / 2 + .12, gray = k => [k, k, k * .97]; G.owner = 'LAND_BRIDGE';
      // 两跨石板，各四块并排；边石只高 15 厘米
      for (const [a, b] of [[Br.z0 - .25, Br.pier], [Br.pier, Br.z1 + .3]]) for (let i = 0; i < 4; i++) { const m = (a + b) / 2, l = b - a - .03, x = (i - 1.5) * w / 2, k = .82 + .22 * h(i, a), sl = (y(b) - y(a)) / (b - a), sk = (cx(b) - cx(a)) / (b - a), dy = .012 * (h(i, a + 3) - .5); box('pave', x, -.15 + dy, 0, w / 2 - .025, .3, l, gray(k), (X, Y, Z) => [cx(m) + X + sk * Z, y(m) + Y + sl * Z, m + Z], .4); }
      for (const s of [-1, 1]) for (let z = .75, i = 0; z < Br.z1 + .3; i++) { const l = .95 + .3 * h(i, s), e = Math.min(z + l, Br.z1 + .3), m = (z + e) / 2, o = m < Br.z0 ? 1.42 : w - .09; if (s > 0 && m > 1.6 && m < 3.05) { z = e; continue; } box('stone', cx(m) + s * o, y(m) + .06, m, .18, .2, e - z - .03, gray(.85 + .2 * h(i, 5 + s)), undefined, .5); z = e; }
      // 分水墩：迎水那头（西边）砌成尖的
      { const x = cx(Br.pier), z = Br.pier, b = st.bed(x) - .3, t = y(z) - .3, P = [[-2.15, 0], [-1.45, .42], [1.5, .42], [1.5, -.42], [-1.45, -.42]], n = P.length; surf('stone', n, 3, (u, v) => { const p = P[Math.round(u * n) % n], k = 1.08 - .08 * v; return [x + p[0] * k, mix(b, t, v), z + p[1] * k]; }, (u, v) => [u * 3.4, v * 1.1], gray(.8)); quad('pave', [x - 1.45, t, z + .42], [x + 1.5, t, z + .42], [x + 1.5, t, z - .42], [x - 1.45, t, z - .42], gray(.8)); quad('pave', [x - 2.15, t, z], [x - 1.45, t, z + .42], [x - 1.45, t, z - .42], [x - 2.15, t, z], gray(.8)); box('stone', x, t - .06, z, 3.2, .14, 1.02, gray(.9), undefined, .5); }
      // 南北桥台：北台宽出一截，让岸路从东侧接上来
      { const n0 = .45, n1 = Br.z0, m = (n0 + n1) / 2, x = cx(m), b = st.bed(x) - .3; box('stone', x, (b + y(m)) / 2 - .16, m, 2.9, y(m) - b - .2, n1 - n0, gray(.85), undefined, .45); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const z = n0 + (j + .5) * (n1 - n0) / 4, X = cx(z) - 1.45 + (i + .5) * .73, k = .78 + .3 * h(i, j + 40); box('pave', X, y(z) - .05, z, .715, .12, (n1 - n0) / 4 - .015, gray(k), undefined, .4); }
        const z = Br.z1 + .55, X = cx(z), b2 = st.bed(X) - .2; box('stone', X, (b2 + y(z)) / 2 - .13, z, 3.0, y(z) - b2 - .16, 1.3, gray(.85), undefined, .45); for (const s of [-1, 1]) box('stone', X + s * 2.0, (b2 - 1.0) / 2 - .35, z + .35, 1.3, -1.0 - b2 - .3, .7, gray(.78), (a, c, e) => [a, c - .25 * Math.abs(a - X - s * 1.4), e + .35 * Math.abs(a - X - s * 1.4)], .45); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { const q = Br.z1 + .3 + (j + .5) * .52, k = .75 + .3 * h(i, j + 60); box('pave', cx(q) - 1.3 + (i + .5) * .65, y(q) - .06 + .015 * h(j, i), q, .63, .12, .5, gray(k), undefined, .4); } }
      // 碇步：两头是石级，中间一步一块，缝里走水
      { const F = A.ford; let s = .1, i = 0; const L = F[F.length - 1].s, at = q => { let j = F.findIndex(p => p.s >= q); if (j < 0) j = F.length - 1; const b = F[j], a = F[Math.max(0, j - 1)], f = b.s > a.s ? (q - a.s) / (b.s - a.s) : 0, o = {}; for (const k of ['x', 'z', 'r', 'y', 'tx', 'tz']) o[k] = mix(a[k], b[k], clamp(f, 0, 1)); return o; };
        while (s < L - .2) { const q = at(s + .25), a = at(s), b = at(s + .5), wet = V.land(q.x, q.z).kind === 'bed' || q.y < -2.2, run = wet ? .52 : Math.abs(b.y - a.y) > .12 ? .3 : .55, m = at(s + run / 2), l = Math.hypot(m.tx, m.tz) || 1, tx = m.tx / l, tz = m.tz / l, k = .8 + .3 * h(i, 71), W = m.r * 2 + (wet ? .02 : .12), bot = wet ? st.bed(m.x) - .2 : m.y - .5, tw = .1 * (h(i, 72) - .5); box('stone', 0, (m.y + bot) / 2, 0, W, m.y - bot, run - (wet ? .09 : .02), gray(k), (X, Y, Z) => { const o = X, f = Z + X * tw; return [m.x - tz * o + tx * f, Y + .012 * (h(i, 73) - .5), m.z + tx * o + tz * f]; }, .5); s += run; i++; } }
      // 岸路外沿护石
      { const B = CX.bank; for (let i = 0; i < B.length; i += 2) { const q = B[i], n = B[Math.min(i + 1, B.length - 1)], p = B[Math.max(0, i - 1)], l = Math.hypot(n.x - p.x, n.z - p.z) || 1, tx = (n.x - p.x) / l, tz = (n.z - p.z) / l; box('stone', 0, q.y - 1.0, 0, 1.5, 2.0, .62, gray(.78 + .15 * h(i, 81)), (X, Y, Z) => [q.x - tz * X + tx * Z, Y, q.z + tx * X + tz * Z], .5); } }
      // 车头前那对条凳
      G.owner = 'STORY'; G.tag = 'benchCar'; for (const q of A.benches) { const f = (x, Y, z) => [q.x + q.nz * x + q.nx * z, q.y + Y, q.z - q.nx * x + q.nz * z]; G.benchMesh(f, V.story.feast.bl, .5, 1); } G.tag = 0;
      // 车灯：两团光晕由 main.js 画，这里只登记照到条凳上的光
      const c = A.car.look; G.glow.push({ p: [c.x + c.nx * 2.7, c.y + .8, c.z + c.nz * 2.7], c: 0xffe2b0, i: 1.2, r: 9, s: .01, pr: .5, tag: 'carLit' }, { p: [c.x + c.nx * 5.6, c.y + .7, c.z + c.nz * 5.6], c: 0xffe2b0, i: .9, r: 8, s: .01, pr: .6, tag: 'carLit' });
    }; }
}
