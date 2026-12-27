// 还原与旧痕：明圳、井架、柱础、灯、石篦、水痕。数据只读 layout.js，不改碰撞
{
  const { clamp, mix, smooth, hash, noise, H, LANES, S, B, YARDS, CX, vols, under, obst, laneY, laneAt, rectSd, volY } = V, { surf, quad, box, tube, v3 } = G.kit;
  const h = (i, k = 0) => hash(i * 3.17 + k * 11.3, k * 5.1 + i * .73), hr = (i, k, a, b) => a + (b - a) * h(i, k);   // 自己的随机，不动全局种子

  // ---------- 明圳：水从祠后巷下来，过主巷，走水圳路，到井坪落石篦 ----------
  const near = (k, x, z) => LANES[k].S.reduce((a, b) => Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a).s, W0 = .235, W1 = .1, DEEP = .35;
  const DIT = [['back', .6, LANES.back.len - 1], ['main', near('main', 10, -50.5), near('main', 7.6, -56.6)], ['ditch', .4, LANES.ditch.len - .2], ['main', near('main', 14.2, -19.6), near('main', 14.2, -23)]].map(([k, a, b]) => {
    let d = 0; for (let s = a; s < b; s += .5) { const q = laneAt(k, s); d += H(q.x - q.tz * (q.r + 1.4), q.z + q.tx * (q.r + 1.4)) - H(q.x + q.tz * (q.r + 1.4), q.z - q.tx * (q.r + 1.4)); }
    return { k, a, b, side: d > 0 ? 1 : -1, cover: [] };                                                               // side：上坡侧
  });
  const dp = (d, s, o) => { const q = laneAt(d.k, s), l = Math.hypot(q.tx, q.tz) || 1, e = (q.r + o) * d.side; return [q.x - q.tz / l * e, q.y, q.z + q.tx / l * e]; };
  const PTS = DIT.flatMap(d => { const r = []; for (let s = d.a; s <= d.b; s += .3) { const p = dp(d, s, -.08); r.push([p[0], p[2], p[1]]); } return r; });
  G.dit = {
    // 铺路时让出沟的位置：返回该处两侧的横向界限（以 R 为单位的系数）
    cut: (k, s, r, R) => { for (const d of DIT) if (d.k === k && s >= d.a && s <= d.b) return d.side > 0 ? [-1, (r - W0) / R] : [-(r - W0) / R, 1]; return [-1, 1]; },
    sd: (x, z) => { let m = 9; for (const p of PTS) { const d = Math.hypot(x - p[0], z - p[1]); if (d < m) m = d; } return m; },
    keep: [],                                                                                                          // 门前、水缸处要盖板
  };
  const ditch = () => {
    B.forEach(b => { if (b.door) { const p = b.xf(b.door[0], 0, b.d / 2 + .3); for (const o of [-.35, .35]) G.dit.keep.push([p[0] + b.nz * o, p[2] - b.nx * o]); } }); vols.forEach(v => { if (v.pass) for (const e of [-1, 1]) G.dit.keep.push([v.x + v.nx * v.d / 2 * e, v.z + v.nz * v.d / 2 * e]); });
    DIT.forEach((d, di) => {
      const n = Math.ceil((d.b - d.a) / .3), at = u => mix(d.a, d.b, u), strip = (k, o0, y0, o1, y1, tint, flip) => surf(k, n, 1, (u, v) => { const p = dp(d, at(u), v ? o1 : o0); p[1] += v ? y1 : y0; return p; }, (u, v) => [at(u) / 1.6, v * .25 + (y0 + o0)], tint, undefined);
      // 右手法则：side>0 时沿 s 增大、向外为正面朝上，另一侧反过来走
      const go = (k, o0, y0, o1, y1, tint) => d.side > 0 ? strip(k, o1, y1, o0, y0, tint) : strip(k, o0, y0, o1, y1, tint), dk = [.5, .55, .48], j = s => .03 * (noise(s * 1.7, di * 9) - .5);
      go('stone', -W0, -.03, -W0 + .015, -DEEP, dk); go('stone', -W0 + .015, -DEEP, W1 - .015, -DEEP, [.3, .33, .28]); go('stone', W1 - .015, -DEEP, W1, -.01, dk); go('pave', W1, -.01, W1 + .3, .01, [.7, .74, .66]); go('water', -W0 + .01, -DEEP + .07, W1 - .01, -DEEP + .07, [1, 1, 1]);
      surf('ground', n, 2, (u, v) => { const s = at(u), q = laneAt(d.k, s), w = d.side > 0 ? 1 - v : v, p = dp(d, s, mix(-W0, -2 * q.r - .22, w)); p[1] -= .19; return p; }, (u, v, q) => [q[0] / 3, q[2] / 3], [.8, .8, .74]);   // 路基，石缝里看见的是土
      // 盖一段露一段：岔口、门前、水缸边一定盖
      let run = .8, open = false;
      for (let s = d.a, i = 0; s < d.b - .15; i++) {
        const w = hr(i, di + 1, .38, .62), m = Math.min(s + w / 2, d.b), p = dp(d, m, -.08), must = s < d.a + .5 || d.b - s < .7 || S.some(q => q.lane !== d.k && Math.hypot(q.x - p[0], q.z - p[2]) < q.r + .2) || G.dit.keep.some(k => Math.hypot(k[0] - p[0], k[1] - p[2]) < .62);
        run -= w; if (run < 0) { open = !open; run = open ? hr(i, 31, 1.7, 3) : hr(i, 32, .7, 1.5); }
        if (must || !open) {
          const a = laneAt(d.k, m), l = Math.hypot(a.tx, a.tz) || 1, tx = a.tx / l, tz = a.tz / l, sl = (laneAt(d.k, Math.min(m + .3, d.b)).y - laneAt(d.k, Math.max(m - .3, d.a)).y) / .6, c = hr(i, 33, .72, 1.1), e = (a.r - (W0 - W1) / 2) * d.side, tw = hr(i, 34, -.07, .07), up = must ? .02 : .03 + .02 * h(i, 35);
          box('pave', 0, -.035 + up, 0, W0 + W1 + .1 + hr(i, 36, 0, .07), .07, w - .03, [c, c, c * .96], (x, y, z) => { const L = e + x + z * tw; return [a.x - tz * L + tx * z, a.y + y + sl * z, a.z + tx * L + tz * z]; }, .5);
        }
        s += w;
      }
    });
    // 井坪：一线盖板引到落水石篦，石篦正对底下的暗渠
    const y = YARDS[0], gx = 10.4, gz = -18.2, e = dp(DIT[3], DIT[3].a, -.08), L = Math.hypot(gx - e[0], gz - e[2]), a = Math.atan2(gx - e[0], gz - e[2]), c = Math.cos(a), n = Math.sin(a), n0 = Math.floor(L / .52);
    for (let i = 0; i < n0; i++) { const s = (i + .5) * L / n0, k = hr(i, 41, .62, .85); for (const o of [-.17, .17]) box('pave', o, .012, s, .3, .05, L / n0 - .03, [k, k * 1.02, k * .94], (x, y1, z) => { const X = e[0] + c * x + n * z, Z = e[2] - n * x + c * z; return [X, mix(laneY(X, Z), y.h, smooth(0, .6, s)) + y1, Z]; }, .5); }
    const G0 = laneY(gx, gz), X = (x, y1, z) => [gx + c * x + n * z, G0 + y1, gz - n * x + c * z]; quad('dark', [-.36, .022, .36], [.36, .022, .36], [.36, .022, -.36], [-.36, .022, -.36], [1, 1, 1], X);
    for (let i = 0; i < 5; i++) box('stone', -.32 + i * .16, .035, 0, .085, .05, .72, [.95, .98, .9], X, .5); for (const s of [-1, 1]) { box('stone', s * .41, .03, 0, .12, .075, .94, [1, 1, .95], X, .5); box('stone', 0, .03, s * .41, .72, .075, .12, [1, 1, .95], X, .5); }
    // 从暗渠里看：石缝漏下的天光
    const cy = V.underAt(gx, gz) + V.underAt(gx, gz, 'h') - .035; for (let i = 0; i < 4; i++) quad('gap', [-.27 + i * .16, 0, -.3], [-.21 + i * .16, 0, -.3], [-.21 + i * .16, 0, .3], [-.27 + i * .16, 0, .3], [1, 1, 1], (x, y1, z) => [gx + c * x + n * z, cy, gz - n * x + c * z]);
    G.glow.push({ p: [gx, 1.35, gz], c: 0x9fc4c0, i: .8, r: 4.5, s: .01 });
  };

  // ---------- 水井：歪木井架、破瓦披檐、压着半块石板 ----------
  const well = () => {
    const w = YARDS[0], x = w.x + .75, z = w.z + .85, a = .5, c = Math.cos(a), s = Math.sin(a), X = (px, py, pz) => { const l = .07 * py * py * .5; return [x + c * (px + l) + s * (pz - .04 * py), w.h + py, z - s * (px + l) + c * (pz - .04 * py)]; }, wd = [.8, .7, .6];
    // 半块石板，断口不齐
    const E = [[-.62, -.05], [-.3, .06], [-.05, -.04], [.2, .09], [.6, 0]], N = 8, top = [...E, ...Array.from({ length: N - 1 }, (_, i) => { const t = (i + 1) / N * Math.PI; return [Math.cos(t) * .62, Math.sin(t) * .62]; })], P = (p, y) => X(p[0], y + p[0] * .03, p[1]), M = [0, .3];
    top.forEach((p, i) => { const q = top[(i + 1) % top.length]; surf('pave', 1, 1, (u, v) => v ? P(M, .73) : P(u ? p : q, .73), (u, v, q) => [q[0] * .45, q[2] * .45], [1.05, 1.05, 1]); surf('pave', 1, 1, (u, v) => P(u ? p : q, .64 + v * .09), (u, v) => [u * .3, v * .1], [.75, .76, .72]); surf('pave', 1, 1, (u, v) => v ? P(M, .64) : P(u ? q : p, .64), (u, v) => [u, v], [.5, .5, .48]); });
    for (const i of [-1, 1]) { box('wood', i * .78, 1.12, 0, .13, 2.34, .13, wd, X); box('wood', i * .78, .03, 0, .26, .14, .26, [.9, .9, .9], X); box('wood', i * .7, 1.98, -.02, .05, .5, .05, wd, (px, py, pz) => X(px - i * (py - 1.98) * .7, py, pz)); }
    box('wood', 0, 2.24, 0, 1.95, .12, .13, wd, X); tube('bark', v3(...X(-.86, 1.32, 0)), v3(...X(.86, 1.38, 0)), .07, .065, [.8, .7, .6], 7); tube('bark', v3(...X(.86, 1.38, 0)), v3(...X(.98, 1.38, .28)), .02, .02, [.7, .6, .5], 4);
    for (let i = 0; i < 6; i++) tube('bark', v3(...X(-.1 + i * .045, 1.27, .08)), v3(...X(-.08 + i * .045, 1.43, .02)), .015, .015, [1, .95, .8], 4); tube('prop', v3(...X(.12, 1.32, -.08)), v3(...X(.13, .4, -.16)), .012, .012, [.3, .25, .18], 4);
    // 两坡小披檐，东侧缺了一片瓦，椽子露着
    for (const f of [1, -1]) { const n = 9, y = v => 2.3 + .42 * v + .03 * Math.sin(v * 3), pt = (u, v, o) => X((u - .5) * 2.3 * f, y(v) + o - .05 * Math.sin(u * 3.1), f * .72 * (1 - v)), hole = (u, v) => f > 0 ? u > .55 && u < .93 && v < .7 - .4 * Math.abs(u - .75) : u < .2 && v < .4;
      surf('tile', n * 4, 6, (u, v) => pt(u, v, .06 + .05 * Math.abs(Math.sin(u * n * Math.PI))), (u, v) => [u * n / 16, v * .4], (u, v) => { const k = .6 + .45 * Math.abs(Math.sin(u * n * Math.PI)); return [k, k, k]; }, undefined, hole);
      surf('wood', 8, 4, (u, v) => pt(1 - u, v, 0), (u, v) => [u, v * .4], [.45, .4, .36], undefined, (u, v) => hole(1 - u, v)); for (let i = 0; i < 6; i++) { const u = .05 + i * .18; tube('bark', v3(...pt(u, 0, -.02)), v3(...pt(u, 1, -.02)), .025, .025, [.75, .65, .55], 4); } }
    box('tile', 0, 2.83, 0, 2.2, .1, .16, [.7, .7, .7], (px, py, pz) => X(px, py - .05 * Math.cos(px * 1.3), pz));
    for (let i = 0; i < 7; i++) box('tile', -.9 + 1.1 * h(i, 51) + .5, .05, .95 + .35 * h(i, 52), .17, .03, .2, [.8, .8, .8], (px, py, pz) => X(px, py, pz));   // 掉下来的碎瓦
  };

  // ---------- 大屋：贴墙木柱落在石础上，柱间穿枋 ----------
  const frameHouse = () => {
    const col = (F, x, z, y0, y1, out = 0) => { const at = (px, y, pz) => { const p = F.at(px, pz); return [p[0], y, p[1]]; }, p = F.at(x, z), t = [.62, .5, .42]; tube('wood', v3(p[0], y0 + .24, p[1]), v3(p[0] + .02, y1, p[1] + .02), .105, .095, t, 10);
      const pr = [[.15, 0], [.17, .07], [.17, .13], [.13, .17], [.13, .24], [.0, .245]]; surf('stone', 10, 5, (u, v) => { const q = pr[Math.round(v * 5)], a = -u * 6.28318; return [p[0] + Math.cos(a) * q[0], y0 + q[1], p[1] + Math.sin(a) * q[0]]; }, (u, v) => [u * .5, v * .2], [1.05, 1.05, 1]); return at; };
    const beam = (F, x0, z0, x1, z1, y, t = .16) => { const X = (x, yy, z) => { const p = F.at(x, z); return [p[0], yy, p[1]]; }; box('wood', (x0 + x1) / 2, y, (z0 + z1) / 2, Math.max(.09, Math.abs(x1 - x0)), t, Math.max(.09, Math.abs(z1 - z0)), [.55, .45, .38], X); };
    const A = CX.A, C = CX.C, o = .17;
    // 酒坊：前堂、二层
    for (const [L, U] of [[A.L0, A.L1 - .2], [A.L1, A.L1 + 2.35]]) for (const x of [-5.5 + o, -1.85, 1.75, 5.5 - o]) for (const [z, s] of [[5.9 - o, 1], [o, 1]]) { if (L === A.L0 && s && z < 1 && x > 3) continue; if (Math.abs(x) < .8) continue; col(A, x, z, L, U); }
    for (const y of [A.L0 + 2.62, A.L1 + 2.2]) for (const x of [-1.85, 1.75]) beam(A, x, .1, x, 5.8, y, .2);
    // 叠院：檐柱的石础，前厅后房
    for (const x of [-3.6, 3.6]) for (const z of [-2.3, -.2, 1.8]) { const p = C.at(x, z); box('stone', p[0], C.L0 + .1, p[1], .34, .2, .34, [1.05, 1.05, 1], undefined, .5); }
    for (const [L, U] of [[C.L0, C.L1 - .2], [C.L1, C.L1 + 2.35]]) for (const x of [-5 + o, -1.7, 1.7, 5 - o]) for (const z of [7.5 - o, 2 + o]) { if (L === C.L1 && z < 3 && Math.abs(x) < 2) continue; col(C, x, z, L, U); }
    for (const [L, U] of [[C.L1, C.L2 - .2], [C.L2, C.L2 + 2.3]]) for (const x of [-5 + o, -1.7, 1.7, 5 - o]) { if (x < -4 && L === C.L1) continue; col(C, x, -7.5 + o, L, U); }
    for (const x of [-1.7, 1.7]) { beam(C, x, 2.1, x, 7.4, C.L0 + 2.55, .2); beam(C, x, 2.1, x, 7.4, C.L1 + 2.2, .2); beam(C, x, -7.4, x, -2.6, C.L2 + 2.15, .2); }
  };

  // ---------- 灯：暖黄只挂在进得去的门口，水里来的光是青白的 ----------
  const lamps = () => {
    const lan = (p, c, i, r) => { G.glow.push({ p: [p[0], p[1] - .05, p[2]], c, i, r, s: .42, tag: V.story.house('从未') }); G.tag = 'house从未'; box('lit', p[0], p[1], p[2], .11, .15, .11, [1, .8, .5]); G.tag = 0; box('prop', p[0], p[1], p[2], .105, .148, .105, [.2, .19, .16]); box('prop', p[0], p[1] + .1, p[2], .16, .03, .16, [.06, .05, .04]); box('prop', p[0], p[1] - .09, p[2], .14, .03, .14, [.06, .05, .04]); box('prop', p[0], p[1] + .26, p[2], .012, .3, .012, [.05, .05, .05]); };
    for (const [F, z, y] of [[CX.A, 6.45, CX.A.L0 + 2.2], [CX.C, 7.95, CX.C.L0 + 2.2]]) { const p = F.at(.38, z), q = F.at(0, z); lan([p[0], y, p[1]], 0xd08a42, 3, 6); box('wood', q[0], y + .42, q[1], Math.abs(F.nz) * 1.5 + .06, .08, Math.abs(F.nx) * 1.5 + .06, [.5, .42, .36]); }
    G.glow.push({ p: [7.7, 1.0, -19.2], c: 0x9cc6c4, i: 3, r: 7.5, s: .01 }, { p: [13.25, 2.1, -16.15], c: 0xa8c8c6, i: 1, r: 4, s: .01, well: 1 }); { const D = CX.D, a = CX.C.at(4.4, -5), b = CX.C.at(3.6, -7); G.lights.push([7.4, .9, -19.3, .5], [D.x, D.L + 1.2, D.z - 1.2, .8], [CX.bx, D.L + 1, D.z + 1.4, .5], [a[0], CX.C.L2 + 1.1, a[1], .75], [b[0], CX.C.L2 + 1, b[1], .3]); }   // 阁道尽头、寿材背后留亮，前面才压得住
  };

  // ---------- 村口两侧：屋基不再是一整面石墙 ----------
  const entry = () => {
    const near = B.filter(b => b.lane === 'main' && b.xf && b.z > -7), L = near.find(b => b.x < 0), R = near.find(b => b.x > 0); if (!L || !R) return;
    // 南山墙前的局部坐标：l 向东，y 向上（相对房子地面），o 朝外
    const S = (b, s) => (l, y, o) => b.xf(s * (b.w / 2 + o), y, -s * l), XL = S(L, -1), XR = S(R, 1), wd = [.6, .52, .45];
    // 斜面石砌体：底厚顶薄，四面
    const pier = (X, l, w, y0, y1, o0, o1, c = .8, w1 = w * .8) => { const at = (u, v, k) => X(l + (u - .5) * mix(w, w1, v), mix(y0, y1, v), mix(o0, o1, v) * k), t = (u, v) => { const m = c * mix(.5, 1, Math.min(1, v * 1.5)); return [m * .96, m, m * .94]; }, n = Math.max(1, Math.round(w)), H = y1 - y0;
      surf('stone', n * 2, 4, (u, v) => { const p = at(u, v, 1); p[1] += v === 1 ? .1 * (noise(p[0] * 2.3, p[2]) - .5) : 0; p[2] += .1 * (noise(p[0] * 2.1, p[1] * 2.1) - .5); return p; }, (u, v) => [l + u * w / 2.2, v * H / 2.2], t); surf('stone', 1, 4, (u, v) => at(1, v, 1 - u), (u, v) => [u * .4, v * H / 2.2], t); surf('stone', 1, 4, (u, v) => at(0, v, u), (u, v) => [u * .4, v * H / 2.2], t);
      box('pave', l, y1 + .03, o1 / 2 + .03, w1 + .12, .11, o1 + .14, [c, c, c * .95], X, .5); };
    const tuft = (X, l, y, o, i) => { const p = X(l, y, o); G.kit.card('grass', p[0], p[1], p[2], .8, hr(i, 71, .35, .8), hr(i, 72, 0, 3), [.75, .8, .66]); }, vine = (X, l, y, o, w, h0) => surf('vine', 1, 1, (u, v) => X(l + (u - .5) * w, y - (1 - v) * h0, o + .03 * u), (u, v) => [u, v], [.75, .8, .7]);
    // 墙上的洞：木框、直棂、朽了的窗板
    const hole = (X, l, y, w, hh, o, shut) => { quad('dark', X(l - w / 2, y - hh / 2, o), X(l + w / 2, y - hh / 2, o), X(l + w / 2, y + hh / 2, o), X(l - w / 2, y + hh / 2, o), [1, 1, 1]); for (const s of [-1, 1]) { box('wood', l + s * w / 2, y, o + .03, .1, hh + .14, .14, wd, X); box('wood', l, y + s * hh / 2, o + .03, w + .26, .1, .16, wd, X); } for (let i = 1; i < 5; i++) box('wood', l - w / 2 + i * w / 5, y, o + .03, .035, hh, .035, wd, X); if (shut) box('wood', l + w * .72, y - .08, o + .1, w * .5, hh, .04, [.7, .64, .56], (x, yy, z) => X(x + (yy - y) * .16, yy, z)); };
    // 歪檐：三根斜撑挑一小坡瓦，一头塌下去
    const eave = (X, l, y, w, o, tilt) => { const Y = (u, v) => y + .3 * v + tilt * (u - .5) - .05 * Math.sin(u * 3.1); surf('tile', 36, 3, (u, v) => X(l + (u - .5) * w, Y(u, v) + .05 * Math.abs(Math.sin(u * 9 * 3.1416)), o + 1.05 * (1 - v)), (u, v) => [u * .55, v * .4], (u, v) => { const k = .62 + .3 * Math.abs(Math.sin(u * 28.3)); return [k, k, k]; }, undefined, (u, v) => u > .74 && u < .86 && v < .4); surf('wood', 4, 1, (u, v) => X(l - (u - .5) * w, Y(1 - u, v) - .03, o + 1.03 * (1 - v)), (u, v) => [u, v * .4], [.42, .38, .34]); for (const s of [-.4, 0, .4]) box('wood', 0, 0, 0, .08, .09, 1.05, wd, (x, yy, z) => X(l + s * w + x, Y(.5 + s, .5) - .12 + yy - z * .3, o + .5 + z)), box('wood', 0, 0, 0, .07, .07, 1.0, wd, (x, yy, z) => X(l + s * w + x, Y(.5 + s, 0) - .42 + yy + z * .72, o + .42 + z * .86)); box('wood', l, y - .05, o + .9, w * .96, .1, .1, wd, (x, yy, z) => X(x, yy + tilt * (x - l) / w, z)); };
    // 西屋：两级错台、两道扶壁、出水石槽、小窗歪檐
    pier(XL, .2, 3.7, -2.7, -.55, 1.05, .8, .8, 3.5); pier(XL, .9, 2.0, -.6, .15, .62, .5, .72, 1.8); pier(XL, -1.55, .72, -2.6, 1.5, 1.5, .28, .86, .56); pier(XL, 1.75, .5, -2.4, .85, 1.15, .3, .78, .42);
    hole(XL, .15, 2.35, .72, .62, .05, 1); eave(XL, .2, 2.95, 1.9, .05, -.22); box('stone', -.7, .42, .35, .26, .16, .7, [.7, .72, .68], XL, .3); surf('scum', 1, 3, (u, v) => XL(-.7 + (u - .5) * mix(.5, .2, v), mix(-.5, .34, v), .16), (u, v) => [u, v], [.09, .1, .075]);
    [[-.6, -.48, .5], [1.0, .2, .3], [.4, -.48, .6], [-1.5, 1.55, .15]].forEach(([l, y, o], i) => tuft(XL, l, y, o, i)); vine(XL, 1.2, .2, .7, 1.3, 1.5);
    // 东屋：墙上原来有门，石阶嵌在墙里一级级上去，最下面几级没了；门用两块板钉死
    const dl = -.35, dy = 1.12; quad('dark', XR(dl - .5, dy, .1), XR(dl + .5, dy, .1), XR(dl + .5, dy + 1.8, .1), XR(dl - .5, dy + 1.8, .1), [1, 1, 1]); for (const s of [-1, 1]) box('wood', dl + s * .55, dy + .9, .12, .14, 1.95, .2, wd, XR); box('wood', dl, dy + 1.86, .13, 1.35, .16, .24, wd, XR);
    for (let i = 0; i < 5; i++) if (i !== 3) box('wood', dl - .4 + i * .2, dy + .88, .13, .185, 1.76, .05, (c => [c, c * .94, c * .86])(hr(i, 73, .55, .8)), XR); for (const [y, r] of [[.62, .13], [1.2, -.1]]) box('wood', dl, dy + y, .2, 1.3, .15, .05, [.82, .76, .68], (x, yy, z) => XR(x, yy + (x - dl) * r, z));
    for (let i = 0; i < 7; i++) { const c = hr(i, 74, .7, .95), w = i ? .44 : 1.5; box('pave', dl + (i ? .5 + i * .36 : .1), dy - .07 - i * .235, .36, w, .13, .74 - .03 * i, [c, c, c * .95], (x, y, z) => XR(x, y - .03 * z + (i === 5 ? (x - dl) * .05 - .12 : 0), z), .5); }
    eave(XR, dl, dy + 2.2, 2.1, .05, .26); pier(XR, 2.75, .6, -2.2, 1.55, 1.25, .28, .84, .48); hole(XR, 1.9, 2.75, .6, .5, .05, 0); tuft(XR, 1.2, .55, .4, 9); vine(XR, -2.1, 2.3, .16, 1.6, 2.0);
    // 进村两侧院墙的端头：各立一根旧石柱收住
    V.segs.forEach(q => { for (const [p, o] of [[q.a, q.b], [q.b, q.a]]) { if (p[1] < -2.5 || Math.abs(p[0]) > 3.4 || V.segs.some(k => k !== q && (Math.hypot(k.a[0] - p[0], k.a[1] - p[1]) < .02 || Math.hypot(k.b[0] - p[0], k.b[1] - p[1]) < .02))) continue; const x = p[0] + q.nx * .3, z = p[1] + q.nz * .3 + .12, y = laneY(p[0], p[1]); if (V.laneSd(x, z) < .3) continue; let h0 = y - .7; for (let i = 0; h0 < y + 1.25; i++) { const h1 = hr(i, 83, .3, .46), w = (i % 2 ? .62 : .54), c = hr(i, 84, .62, .9); box('pave', x, h0 + h1 / 2, z, w, h1 - .01, w, [c * .96, c, c * .94], undefined, .55); h0 += h1; } box('pave', x, h0 + .06, z, .74, .13, .74, [.85, .88, .82], undefined, .5); } });
    // 排水口门脸：压顶条石、券石、墙角长短石
    for (let i = 0; i < 6; i++) { const c = hr(i, 75, .72, .98); box('pave', 1.98 + i * .77, 1.28 + hr(i, 76, -.012, .012), 1.47, .74, .13, .98, [c, c, c * .95], undefined, .45); } for (const [x, s] of [[1.85, 1], [5.95, -1]]) for (let i = 0; i < 9; i++) { const w = i % 2 ? .56 : .32, c = hr(i, 77 + s, .62, .92); box('pave', x + s * (w / 2 - .06), -1.75 + i * .335, 1.66, w, .31, .36, [c * .96, c, c * .94], undefined, .6); }
    for (let i = 0; i < 7; i++) { const x = 3.24 + i * .22, c = hr(i, 79, .7, .95); box('pave', x, .62 + .015 * (i === 3), 1.82, .2, .42, .12, [c, c, c * .95], undefined, .5); } vine((l, y, o) => [l, y, o], 2.6, 1.36, 1.99, 1.4, 1.1); vine((l, y, o) => [l, y, o], 5.4, 1.36, 1.99, 1.0, .8); [2.3, 3.5, 4.9].forEach((x, i) => { G.kit.card('grass', x, 1.3, 1.3, .9, hr(i, 81, .4, .8), i, [.75, .8, .66]); });
  };

  // ---------- 墙脚大石：毛石墙根半埋着的卧牛石 ----------
  const boulders = () => {
    let n = 0; const L = S.filter(q => q.lane && LANES[q.lane].tier !== 'one' && q.z < -6);
    for (let i = 0; i < L.length && n < 46; i += 7) for (const s of [-1, 1]) {
      if (h(i, 60 + s) < .45) continue; const q = L[i], l = Math.hypot(q.tx, q.tz) || 1, R = hr(i, 61 + s, .24, .42), e = s * (q.r + .1 + R * .45), x = q.x - q.tz / l * e, z = q.z + q.tx / l * e; if (V.laneSd(x, z) < .1 + R * .3 || G.dit.sd(x, z) < .9 || G.dit.keep.some(k => Math.hypot(k[0] - x, k[1] - z) < 1.15) || vols.some(v => v.pass && rectSd(v, x, z) < .5)) continue; n++;
      const y = laneY(x, z), k = hr(i, 62, .7, 1), f = hr(i, 63, .55, .9), a0 = hr(i, 64, 0, 3); surf('rock', 10, 5, (u, v) => { const a = -u * 6.28318, p = v * 1.75 - .35, r = R * Math.cos(Math.min(p, 1.5)) * (1 + .22 * Math.sin(a * 2 + a0) + .1 * Math.sin(a * 5 + a0)); return [x + Math.cos(a) * r, y + R * f * Math.sin(p) + (v < .1 ? -.1 : 0), z + Math.sin(a) * r]; }, (u, v) => [u * R * 2.2, v * R * 1.1], (u, v) => { const m = k * mix(.55, 1, v); return [m, m, m * .95]; });
    }
  };
  // ---------- 引路：主巷三段没灯的地方，墙上拉一根旧麻绳，拴一件认得出的东西。不加灯 ----------
  const guide = () => {
    const at = (s, o, y) => { const q = laneAt('main', s), l = Math.hypot(q.tx, q.tz) || 1; return [q.x - q.tz / l * o, q.y + y, q.z + q.tx / l * o]; }, hemp = [.47, .4, .28], add = (a, b, k) => a.map((v, i) => v + b[i] * k);
    const cord = (a, b, sag, r = .011) => { const n = Math.max(3, Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / .35)), P = t => a.map((v, i) => mix(v, b[i], t) - (i === 1 ? sag * 4 * t * (1 - t) : 0)); for (let i = 0; i < n; i++) tube('prop', v3(...P(i / n)), v3(...P((i + 1) / n)), r, r, hemp, 5); };
    // 从墙朝巷心的方向；钉子就钉在绳弯上
    const out = (s, o) => { const a = at(s, o, 0), b = at(s, 0, 0), l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l]; }, nail = (p, d) => tube('prop', v3(...add(p, d, -.09)), v3(...add(p, d, .03)), .009, .012, [.2, .15, .11], 5);
    // 绕轴 d 转出来的壳：剖面是 [半径, 沿轴]
    const rev = (c, d, pr, tint, n = 18) => { const u = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]], y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]];
      surf('prop', n, pr.length - 1, (a, v) => { const q = pr[Math.round(v * (pr.length - 1))], t = a * 6.28318; return c.map((k, i) => k + d[i] * q[1] + (x[i] * Math.cos(t) + y[i] * Math.sin(t)) * q[0]); }, (a, v) => [a, v], tint); };
    // 隘门下：石柱上扣一顶斗笠，顶朝外
    { const P = [at(64.9, 1.71, 2.3), at(66.62, 1.7, 2.3), at(67.8, 1.35, 2.12)], d = out(67.8, 1.35); cord(P[0], P[1], .07); cord(P[1], P[2], .05); P.forEach((p, i) => nail(p, out([64.9, 66.62, 67.8][i], 1.5)));
      const c = add(P[2], [0, -1, 0], .3); cord(P[2], add(c, [0, 1, 0], .22), 0, .008); rev(c, d, [[.27, .0], [.265, .012], [.2, .045], [.12, .085], [.05, .12], [.0, .135]], (a, v) => { const k = (.8 + .2 * Math.cos(a * 113)) * (v < .05 ? .62 : 1) * mix(.78, 1, hash(Math.round(a * 18), 4)); return [.42 * k, .34 * k, .2 * k]; }, 36); }
    // 拐角：石柱上一盘旧绳，绳头横过门口牵到下一根柱
    { const a = at(73, 1.04, 2.3), b = at(75.4, .91, 2.32), d = out(73, 1.04); cord(a, b, .1); nail(a, d); nail(b, out(75.4, .91)); const l = [d[2], 0, -d[0]];
      for (let k = 0; k < 6; k++) { const r = .15 + .018 * (k % 3), c = add(add(a, [0, -1, 0], r + .02 + .012 * k), d, .018 + .017 * (k >> 1)), p = i => { const t = i / 16 * 6.28318; return add(add(c, l, Math.sin(t) * r * .82), [0, 1, 0], Math.cos(t) * r); }; for (let i = 0; i < 16; i++) tube('prop', v3(...p(i)), v3(...p(i + 1)), .014, .014, hemp.map(v => v * (.58 + .06 * k)), 5); }
      const w = add(add(a, [0, -1, 0], .2), d, .05); for (let i = 0; i < 4; i++) box('prop', w[0], w[1] - .03 + .022 * i, w[2], .075, .02, .075, hemp.map(v => v * (i % 2 ? .75 : .95))); }
    // 直巷：檐下一根绳，挂三个干葫芦
    { const S0 = [81.5, 83.7, 86.3], o = [1.31, 1.275, 1.265], P = S0.map((s, i) => at(s, o[i], 2.08)); cord(P[0], P[1], .09); cord(P[1], P[2], .11); P.forEach((p, i) => nail(p, out(S0[i], o[i])));
      [[-.02, .2, 1], [.17, .33, .82], [-.2, .4, .7]].forEach(([ds, dy, k], i) => { const s = 83.7 + ds, q = add(at(s, 1.275, 2.06), out(s, 1.275), .085 * k), t = [.48, .36, .19].map(v => v * (1 - .1 * i)); cord(q, add(q, [0, -1, 0], dy), 0, .006); rev(add(q, [0, -1, 0], dy + .27 * k), [0, 1, 0], [[0, 0], [.05, .008], [.082, .045], [.088, .085], [.07, .125], [.04, .155], [.036, .17], [.052, .195], [.052, .225], [.03, .255], [.01, .275], [.008, .31]].map(p => p.map(v => v * k)), (a, v) => { const m = mix(.7, 1, hash(Math.round(a * 14), i + 7)) * (v > .9 ? .5 : 1); return t.map(c => c * m); }, 14); }); }
  };
  G.dress = () => { entry(); ditch(); well(); frameHouse(); lamps(); boulders(); guide(); };
}
