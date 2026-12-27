// 几何生成 + 天光遮蔽烘焙。所有房子都经过 warp：墙会歪、脊会塌、楼板不平。
const G = {};
{
  const { rr, rnd, clamp, mix, smooth, noise, H, S, B, OVER, segs, rectSd, laneSd, laneY, YARDS, LANES, obst } = V;
  const K = {};
  const bk = k => K[k] || (K[k] = { p: [], u: [], c: [], i: [], n: 0 });
  const ID = (x, y, z) => [x, y, z];
  // 通用曲面：f(u,v)->局部坐标，uv 为米制
  const surf = (k, nu, nv, f, uf, tint = [1, 1, 1], xf = ID, skip) => {
    if (G.tag) k += '@' + G.tag;                          // 会切换的物件单独成网格
    const b = bk(k), o = b.n;
    if (b.o !== G.owner) { b.o = G.owner; (G.own[k] = G.own[k] || []).push([b.i.length, G.owner]); }   // 归属，供导出拆件
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const q = f(i / nu, j / nv), w = xf(...q), t = typeof tint === 'function' ? tint(i / nu, j / nv, q) : tint, uv = uf(i / nu, j / nv, q);
      b.p.push(w[0], w[1], w[2]); b.u.push(uv[0], uv[1]); b.c.push(t[0], t[1], t[2]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (skip && skip((i + .5) / nu, (j + .5) / nv)) continue; const a = o + j * (nu + 1) + i, d = a + nu + 1; b.i.push(a, a + 1, d + 1, a, d + 1, d); }
    b.n += (nu + 1) * (nv + 1);
  };
  const quad = (k, a, b, c, d, tint, xf, uv) => surf(k, 1, 1, (u, v) => a.map((_, i) => mix(mix(a[i], b[i], u), mix(d[i], c[i], u), v)), uv || ((u, v) => [u, v]), tint, xf);
  const box = (k, x, y, z, w, h, d, tint, xf = ID, s = 1, seg = 1) => {
    const X = x - w / 2, Y = y - h / 2, Z = z - d / 2, U = X + w, T = Y + h, D = Z + d, a = rnd() * 3;
    const M = [w, h, d].sort((p, q) => p - q)[1], ln = k === 'wood' && M < .45, pk = Math.floor(a * 7);   // 细长木件：木纹顺着长边走，只取一块板
    const f = (p, q, r, t, l, m) => surf(k, l > 1.2 ? Math.ceil(l) * seg : 1, m > 1.2 ? Math.ceil(m) : 1, (u, v) => p.map((_, i) => mix(mix(p[i], q[i], u), mix(t[i], r[i], u), v)), ln ? (u, v) => l >= m ? [(pk + .14 + .72 * v * Math.min(1, m / .22)) / 7, a + u * l * .35] : [(pk + .14 + .72 * u * Math.min(1, l / .22)) / 7, a + v * m * .35] : (u, v) => [a + u * l * s, a + v * m * s], tint, xf);
    f([X, Y, D], [U, Y, D], [U, T, D], [X, T, D], w, h); f([U, Y, Z], [X, Y, Z], [X, T, Z], [U, T, Z], w, h);
    f([U, Y, D], [U, Y, Z], [U, T, Z], [U, T, D], d, h); f([X, Y, Z], [X, Y, D], [X, T, D], [X, T, Z], d, h);
    f([X, T, D], [U, T, D], [U, T, Z], [X, T, Z], w, d); f([X, Y, Z], [U, Y, Z], [U, Y, D], [X, Y, D], w, d);
  };
  // 带小倒角、缺角的方料：石块、门框、踏步。和 box 一样只取一次随机数
  const bev = (k, x, y, z, w, h, d, tint, xf = ID, s = 1, c = .022) => {
    const a = rnd() * 3, S3 = [w, h, d], O = [x, y, z], M = [...S3].sort((p, q) => p - q)[1], ln = k === 'wood' && M < .45, pk = Math.floor(a * 7), la = S3.indexOf(Math.max(...S3)), lim = Math.min(...S3) * .3;
    const chip = (i, j, l) => Math.min(lim, c * (.55 + 1.1 * V.hash(i * 3.1 + x * 7.7 + l, j * 2.3 + z * 5.3 + y * 3.9)) * (V.hash(x * 9.1 + i, y * 4.7 + j * 2 + l * 5 + z) < .12 ? 2.4 : 1));
    const P = (g, f) => g.map((e, i) => O[i] + e * (S3[i] / 2 - (i === f ? 0 : chip(...g)))), put = (q, dim = 1) => { const n = [0, 1, 2].map(i => { const j = (i + 1) % 3, l = (i + 2) % 3; return (q[1][j] - q[0][j]) * (q[2][l] - q[0][l]) - (q[1][l] - q[0][l]) * (q[2][j] - q[0][j]); }), m = q[0].map((_, i) => (q[0][i] + q[1][i] + q[2][i]) / 3 - O[i]); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) q = [q[1], q[0], q[3], q[2]];
      const ax = Math.abs(n[0]) >= Math.abs(n[1]) && Math.abs(n[0]) >= Math.abs(n[2]) ? 0 : Math.abs(n[1]) >= Math.abs(n[2]) ? 1 : 2, i = ax === 0 ? 2 : 0, j = ax === 1 ? 2 : 1, uv = p => { const e = (p[i] - O[i]) + S3[i] / 2, f = (p[j] - O[j]) + S3[j] / 2; if (!ln) return [a + e * s, a + f * s]; const [l, o, W] = i === la ? [e, f, S3[j]] : [f, e, S3[i]]; return [(pk + .14 + .72 * o / W * Math.min(1, W / .22)) / 7, a + l * .35]; };
      quad(k, q[0], q[1], q[2], q[3], tint.map(v => v * dim), xf, (u, v) => uv(q[0].map((_, m) => mix(mix(q[0][m], q[1][m], u), mix(q[3][m], q[2][m], u), v)))); };
    for (let f = 0; f < 3; f++) for (const e of [-1, 1]) { const g = (p, q) => { const r = [0, 0, 0]; r[f] = e; r[(f + 1) % 3] = p; r[(f + 2) % 3] = q; return r; }; put([g(-1, -1), g(1, -1), g(1, 1), g(-1, 1)].map(r => P(r, f))); }
    for (let f = 0; f < 3; f++) for (const p of [-1, 1]) for (const q of [-1, 1]) { const j = (f + 1) % 3, l = (f + 2) % 3, g = e => { const r = [0, 0, 0]; r[f] = e; r[j] = p; r[l] = q; return r; }; put([P(g(-1), j), P(g(1), j), P(g(1), l), P(g(-1), l)], .66); }
    for (const p of [-1, 1]) for (const q of [-1, 1]) for (const r of [-1, 1]) { const g = [p, q, r]; put([P(g, 0), P(g, 1), P(g, 2), P(g, 2)], .6); }
  };
  const tube = (k, a, b, r0, r1, tint, n = 6) => {
    const d = new THREE.Vector3().subVectors(b, a), l = d.length(); d.normalize(); const s = new THREE.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), t = new THREE.Vector3().crossVectors(d, s);
    surf(k, n, 1, (u, v) => { const g = u * 6.28318, r = mix(r0, r1, v), c = Math.cos(g) * r, e = Math.sin(g) * r; return [mix(a.x, b.x, v) + s.x * c + t.x * e, mix(a.y, b.y, v) + s.y * c + t.y * e, mix(a.z, b.z, v) + s.z * c + t.z * e]; }, (u, v) => [u, v * l], tint);
  };
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pot = (x, y, z, r, h, tint) => { const p = [[.55, 0], [.85, .25], [1, .55], [.85, .85], [.62, .95], [.72, 1], [.55, 1], [.5, .8]]; surf('prop', 12, p.length - 1, (u, v) => { const q = p[Math.round(v * (p.length - 1))], a = -u * 6.28318; return [x + Math.cos(a) * r * q[0], y + q[1] * h, z + Math.sin(a) * r * q[0]]; }, (u, v) => [u, v], tint); };
  const card = (k, x, y, z, w, h, a, tint = [1, 1, 1]) => { const c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2; surf(k, 1, 1, (u, v) => [x + c * (u * 2 - 1), y + v * h, z + s * (u * 2 - 1)], (u, v) => [u, v], tint); };
  const label = (key, x, y, z, w, h, xf, t = [1, 1, 1]) => { const q = TEX.uv[key]; surf('paper', 1, 1, (u, v) => [x + (u - .5) * w, y + (v - .5) * h, z], (u, v) => [(q[0] + u * q[2]) / 1024, 1 - (q[1] + (1 - v) * q[3]) / 1024], t, xf); };
  // ---------- 每条巷一张自己的皮 ----------
  // 土坯、毛石、卵石、板壁、青砖、白灰：看墙就知道在哪条巷。wall 墙身，low 墙脚，up 墙脚高，house 沿巷房子的墙
  const SKIN = G.SKIN = {
    lower: { wall: 'stone', tint: [.94, .92, .85], low: 'stone', up: 3, house: 'plaster', ht: [.92, .93, .9], pl: 1.3 },
    over: { wall: 'wood', tint: [.66, .56, .46], low: 'stone', up: -.25, house: 'wood', ht: [.64, .55, .46], uv: 1.4 },
    well: { wall: 'cobble', tint: [.74, .86, .7], low: 'stone', up: -.2, house: 'cobble', ht: [.76, .86, .72], uv: 1.7 },
    wide: { wall: 'plaster', tint: [1.3, 1.28, 1.2], low: 'stone', up: -.15, house: 'plaster', ht: [1.3, 1.28, 1.2], floor: 'flag' },
    upper: { wall: 'brick', tint: [.8, .88, .92], low: 'stone', up: .1, house: 'brick', ht: [.8, .88, .92], uv: 2.5 },
    top: { wall: 'brick', tint: [.6, .67, .74], low: 'stone', up: .1, house: 'brick', ht: [.62, .69, .76], uv: 2.5, pl: 1.02 },
    clamp: { wall: 'brick', tint: [1.12, .95, .72], low: 'stone', up: -.25, house: 'brick', ht: [1.14, .97, .74] },
    high: { wall: 'earth', tint: [1.17, .99, .73], low: 'earth', up: 0, foot: .5, house: 'earth', ht: [1.16, .99, .75], thatch: 1, floor: 'ground', ft: [1.22, 1.1, .88] },
    link: { wall: 'stone', tint: [.92, .94, .92], low: 'stone', up: 3, house: 'stone', ht: [.95, .96, .94] },
    ditch: { wall: 'earth', tint: [.86, .84, .8], low: 'stone', up: -.3, house: 'earth', ht: [.88, .86, .82], floor: 'ground', ft: [1.05, 1.08, 1.02] },
    gate: { wall: 'plaster', tint: [1.22, 1.22, 1.16], low: 'stone', up: -.1, house: 'plaster', ht: [1.2, 1.2, 1.14] },
    dead: { wall: 'earth', tint: [.5, .47, .44], low: 'stone', up: -.2, house: 'earth', ht: [.52, .49, .46] },
    back: { wall: 'brick', tint: [.62, .7, .74], low: 'stone', up: -.2, house: 'brick', ht: [.62, .7, .74], uv: 2.5 },
    court: { wall: 'brick', tint: [.8, .86, .88], low: 'stone', up: -.2, house: 'brick', ht: [.8, .86, .88], uv: 2.5 },
    altar: { wall: 'stone', tint: [.8, .9, .8], low: 'stone', up: 2, house: 'stone', ht: [.8, .9, .8] },
    exit: { wall: 'wood', tint: [.6, .55, .5], low: 'stone', up: -.3, house: 'wood', ht: [.6, .55, .5], uv: 1.4 },
  };
  const zoneOf = q => { if (q.yard) return { well: 'well', tree: 'high', stage: 'top', grain: 'ditch' }[q.yard] || 'top'; if (q.lane !== 'main') return q.lane === 'hole' ? 'dead' : q.lane; const s = q.s; return s < 24.6 ? 'lower' : s < 30 ? 'over' : s < 45 ? 'well' : s < 72 ? 'wide' : s < 103 ? 'upper' : 'top'; };
  const inTree = (x, z, m) => Math.hypot(x - YARDS[1].x, z - YARDS[1].z) < YARDS[1].r + m;      // 高台坪周围的梯巷墙、填缝小屋都跟着坪走
  G.zone = (x, z) => { let m = 1e9, r = null; for (const q of S) { const d = Math.hypot(q.x - x, q.z - z) - q.r; if (d < m) { m = d; r = q; } } return SKIN[zoneOf(r)] ? zoneOf(r) : 'upper'; };
  const TOPS = []; G.wallTop = (x, z) => { let m = .6, r = 0; for (const t of TOPS) { const d = Math.hypot(t[0] - x, t[1] - z); if (d < m) { m = d; r = t[2]; } } return r; };
  G.glow = []; G.occ = []; G.own = {}; G.owner = 'MISC'; G.roofs = [];

  // ---------- 屋顶：举折凹曲 + 塌腰的脊 + 一垄一垄的瓦 ----------
  const roof = (b, w, d, wallH, xf, o = {}) => {
    const rh = (o.pitch || rr(.52, .66)) * d / 2, zf = o.front ?? rr(.55, .85), zb = o.back ?? rr(.35, .6), sx = o.side ?? rr(.22, .42), sag = rr(.08, .3) * Math.min(1, w / 6), sd = rnd() * 9, cv = b.crash, t0 = rr(.75, 1.1), tn = [t0, t0 * rr(.96, 1.02), t0 * rr(.92, 1.02)];
    const prof = z => { const t = Math.abs(z) / (d / 2); return t < 1 ? rh * (1 - 1.28 * t + .28 * t * t) : -rh * .66 * (t - 1); };
    const dip = x => -sag * (1 - (2 * x / w) ** 2) + .05 * Math.sin(x * 1.7 + sd);
    const chip = b.chip || [], drop = (x, z) => { let k = 0; for (const c of chip) if (c[3] * z > 0) k += c[4] * Math.exp(-(((x - c[0]) / (c[1] * .5 + .3)) ** 2)) * smooth(d / 2 - .35, d / 2 + .55, Math.abs(z)); return k; }, gone = (x, z, D, m = 0) => chip.some((c, i) => c[3] * z > 0 && Math.abs(x - c[0]) < c[1] / 2 - m && D - Math.abs(z) < (c[2] - m) * (.45 + .75 * V.hash(Math.floor(x / .23) * 1.7 + i, c[0] * 3)));      // 檐口破口：掉了几片瓦，旁边的檐跟着塌下来一截
    const cave = (x, z) => cv ? -cv[1] * Math.exp(-(((x - cv[0]) / 1.05) ** 2)) * Math.max(0, 1 - Math.abs(z) / (d / 2)) ** .8 : 0;      // 塌脊：檩条断了，瓦面往里陷
    // 瓦伸进别家屋里的部分不砌，免得从墙里穿出来
    const near = B.filter(o => o !== b && o.kind !== 'stage' && b.w && Math.hypot(o.x - b.x, o.z - b.z) < 12), inn = (x, y, z) => { if (!near.length) return false; const p = xf(x, y, z); return near.some(o => rectSd(o, p[0], p[2]) < -.12 && p[1] < (o.kind === 'cx' ? 1e3 : o.y + o.wall - .05)); };
    const L = w + sx * 2, n = Math.round(L / .23), low = typeof window !== 'undefined' && window.__LOW;
    for (const f of [1, -1]) {
      const D = d / 2 + (f > 0 ? zf : zb), seg = low ? Math.ceil(L / .7) : n * 4, rows = low ? 5 : chip.length && !b.chipLo ? 14 : 7;
      const fn = (off) => (u, v) => { const x = (u - .5) * L * f, z = f * D * (1 - v), r = low ? .6 : Math.abs(Math.sin(u * n * Math.PI)); return [x, wallH + prof(z) + dip(x) + cave(x, z) - drop(x, z) + (off ? .06 * r + .1 : 0) + .035 * noise(x * 2 + sd, z * 2), z]; };
      surf('tile', seg, rows, fn(1), (u, v, q) => [u * n / 16 + sd, (1 - v) * D / 2.1], (u, v, q) => { const k = (.55 + .5 * Math.abs(Math.sin(u * n * Math.PI))) * (.8 + .4 * noise(q[0] * .8 + sd, q[2] * .8)); return [tn[0] * k, tn[1] * k, tn[2] * k]; }, xf, cv && ((u, v) => { const x = (u - .5) * L * f, z = f * D * (1 - v); return Math.hypot((x - cv[0]) / .85, (z - .3) / 1.15) < 1 + .35 * noise(x * 6, z * 5) - .2; }) || ((u, v) => { const x = (u - .5) * L * f, z = f * D * (1 - v); return gone(x, z, D) || inn(x, wallH + prof(z) + dip(x) + .1, z); }));
      if (cv) { const P = (x, z, o) => [x, wallH + prof(z) + dip(x) + cave(x, z) + o, z]; surf('dark', 6, 5, (u, v) => P(cv[0] + (u - .5) * 2.5 * f, f * 1.65 * (1 - v), .035), (u, v) => [u, v], [1, 1, 1], xf); for (let i = 0; i < 6; i++) { const x = cv[0] - 1.05 + i * .42, z0 = f * (.12 + .5 * V.hash(i, f + 3)), a = xf(...P(x, z0, .05)), c = xf(...P(x + .05, f * 1.7, .05)); tube('bark', v3(...a), v3(...c), .035, .035, [.7, .6, .5], 5); } }   // 破口里黑着，露出断椽
      // 望板与椽子：窄巷里抬头看见的全是这个
      surf('wood', chip.length ? Math.ceil(L / (b.chipLo ? .36 : .2)) : Math.ceil(L / 1.2), chip.length ? b.chipLo ? 6 : 10 : 5, (u, v) => { const x = (.5 - u) * L * f, z = f * D * (1 - v); return [x, wallH + prof(z) + dip(x) + cave(x, z) - drop(x, z) + .02, z]; }, (u, v) => [u * L * .5, v * D * .5], [.5, .46, .42], xf, (u, v) => { const x = (.5 - u) * L * f, z = f * D * (1 - v); return gone(x, z, D, .12) || inn(x, wallH + prof(z) + dip(x), z); });
      for (const [ci, c] of chip.entries()) if (c[3] === f && c[2] > .5) for (let i = 0, m = Math.round(c[1] / .3); i <= m; i++) { const x = c[0] + (i / m - .5) * (c[1] - .14) + .05 * (V.hash(i, ci + 3) - .5), z1 = D + .16 - .34 * V.hash(i * 3.1, ci + 9) * (i % 3 ? 1 : .2), z0 = D - c[2] - .35, Y = z => wallH + prof(z) + dip(x) - drop(x, f * z) - .03; tube('bark', v3(...xf(x, Y(z0), f * z0)), v3(...xf(x + .03, Y(z1) - .05 * V.hash(i, ci), f * z1)), .05, .042, [.5, .43, .35], 6); }
      surf('tile', n, 1, (u, v) => { const x = (u - .5) * L * f, z = f * D; return [x, wallH + prof(z) + dip(x) - drop(x, z) + (v ? .13 : -.015 - .045 * V.hash(Math.round(u * n) * 1.7 + sd, f)), z + .012 * f]; }, (u, v) => [u * n / 16, v * .05], [.6, .6, .62], xf, u => { if (V.hash(Math.floor(u * n) * 2.3 + sd, f + 5) < .035) return true; const x = (u - .5) * L * f; return gone(x, f * D, D) || inn(x, wallH + prof(D) + dip(x), f * D); });
      for (let i = 0; i <= L / .5; i++) { const x = -L / 2 + .1 + i * .5; if (x > L / 2) break; if (inn(x, wallH + prof(D) + dip(x), f * (D - .1))) continue; const z0 = d / 2 - .12, y0 = prof(z0) + dip(x), y1 = prof(D) + dip(x) - drop(x, f * D); const q = (z, y, h) => [x, wallH + y - h, f * z]; for (const s of [1, -1]) quad('wood', ...(s * f > 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[1, 0], [0, 0], [0, 1], [1, 1]]).map(([a, c]) => { const p = a ? q(D - .04, y1, c ? 0 : .1) : q(z0, y0, c ? 0 : .1); p[0] += s * -.04; return p; }).reverse(), [.42, .37, .32], xf); quad('wood', ...[[x - .04, 0], [x + .04, 0], [x + .04, 1], [x - .04, 1]].map(([a, c]) => [a, wallH + (c ? y1 : y0) - .1, f * (c ? D - .04 : z0)])[f > 0 ? 'slice' : 'reverse'](), [.4, .36, .32], xf); }
    }
    // 山面博风 + 檩头
    for (const s of [1, -1]) {
      const x = s * L / 2, Z = u => mix(-d / 2 - zb, d / 2 + zf, u);
      surf('wood', 12, 1, (u, v) => { const z = Z(s > 0 ? 1 - u : u); return [x, wallH + prof(z) + dip(x) + (v ? .15 : -.07), z]; }, (u, v) => [u * d * .6, v * .14], [.55, .5, .46], xf);
      for (const z of [0, d * .24, -d * .24, d * .47, -d * .47]) box('wood', s * (w / 2 + sx / 2 - .05), wallH + prof(z) - .11, z, sx + .1, .17, .17, [.6, .52, .45], xf);
    }
    // 正脊：立瓦压脊，两头微翘
    const rs = Math.ceil(L / .5);
    for (let i = 0; i < rs; i++) { if (rnd() < .05) continue; const x = -L / 2 + (i + .5) * L / rs; if (cv && Math.abs(x - cv[0]) < 1 || inn(x, wallH + rh + dip(x) + .15, 0)) continue; const e = Math.abs(x) / (L / 2); box('tile', x, wallH + rh + dip(x) + cave(x, 0) + .17 + .16 * e ** 6, 0, L / rs * .98, .2, .24, [tn[0] * .85, tn[1] * .85, tn[2] * .85], xf); }
    G.roofs.push({ b, w: L, zf: d / 2 + zf, zb: d / 2 + zb, top: wallH + rh * .5, bot: wallH - .3, at: (x, z) => xf(x, wallH + prof(z) + dip(x) + .21, z), d });
    return prof;
  };

  // 门要露在巷子里：前面被院墙挡住就沿立面挪到没挡的地方
  const clearDoor = (b, d0) => {
    let best = d0, bs = -1e9; const m = b.w / 2 - .85; for (let i = -8; i <= 8; i++) { const x = b.w > 3 ? clamp(d0 + i * .4, -m, m) : d0, X = b.x + b.nz * x + b.nx * (b.d / 2 + .45), Z = b.z - b.nx * x + b.nz * (b.d / 2 + .45); let n = 9; for (const q of segs) { const e = Math.hypot((q.a[0] + q.b[0]) / 2 - X, (q.a[1] + q.b[1]) / 2 - Z); if (e < n) n = e; } const s = Math.min(n, 1.1) - .04 * Math.abs(i) - .8 * Math.max(0, laneSd(X, Z)); if (s > bs) { bs = s; best = x; } } return best;
  };
  // 换皮的屋：换了材质，公用随机数用得多少就不同。先照新样子画，再按老样子空跑一遍把随机数走齐，后面的草藤摆设才不会错位
  const reskin = b => { const was = { ...b }; V.quiet(() => house(b)); const keep = { ...b }; for (const k in b) if (!(k in was)) delete b[k]; Object.assign(b, was); const ks = Object.entries(K).map(([k, q]) => [k, q.p.length, q.u.length, q.c.length, q.i.length, q.n]), gs = Object.entries(G).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length]); b.skin = null; b.back = 0; house(b); keep.pl0 = b.pl; for (const k in K) if (!ks.some(e => e[0] === k)) K[k].i.length = 0; for (const [k, p, u, c, i, n] of ks) { const q = K[k]; q.p.length = p; q.u.length = u; q.c.length = c; q.i.length = i; q.n = n; } for (const [k, n] of gs) G[k].length = n; Object.assign(b, keep); };
  // ---------- 单栋 ----------
  const house = (b) => {
    const { w, d, kind, wall: h, seed: sd } = b, lx = rr(-.17, .17), lz = b.infill ? rr(-.1, .1) : rr(-.04, .13), til = rr(-.018, .018), bot = b.lo - b.y, sag = rr(0, .06);
    const xf = (x, y, z) => {
      if (b.back && z > 0) z -= b.back * smooth(b.pl - .02, b.pl, y) * Math.min(1.3, z / (d / 2));      // 坎上的墙退进去
      if (b.sink) y -= b.sink * smooth(2.4, h, y); if (b.duck && y > h) y = h + (y - h) * b.duck; if (b.kind === 'stage' && y > 1.25) y -= .12 * smooth(-1.5, -4, x) * smooth(-.3, 2.6, z) * smooth(1.25, 1.7, y);      // 檐口压低、屋脊压低；戏台左前柱础沉了
      if (b.east && x > .7) x = .7 + (x - .7) * (b.east(z) - .7) / (w / 2 - .7);
      const t = clamp(y / h, 0, 1.4), q = b.kind === 'stage' || b.open ? .25 : 1; if (b.lean) z += b.lean * smooth(2.1, Math.max(3.6, h), y);
      x += q * (lx * t * t + .035 * Math.sin(y * 1.3 + sd)); z += q * (lz * t * t + .06 * Math.sin(x * .8 + sd) * Math.sin(Math.min(t, 1) * 3.14) + .03 * Math.sin(y * 2 + x + sd));
      y += t * q * (til * x - sag * Math.cos(x * .7 + sd));
      return [b.x + b.nz * x + b.nx * z, b.y + y, b.z - b.nx * x + b.nz * z];
    };
    b.xf = xf;
    const D = d / 2, W = w / 2, T = rr(.86, 1.12), warm = rr(.94, 1.05), base = [T * warm, T, T / warm];
    const zn = b.zone = kind === 'stage' || kind === 'rice' ? null : b.infill ? inTree(b.x, b.z, 6) ? 'high' : Math.hypot(b.x - YARDS[2].x, b.z - YARDS[2].z) < YARDS[2].r + 4.5 ? 'top' : null : (z => z === 'link' && inTree(b.x, b.z, 4.5) ? 'high' : z)(G.zone(b.x + b.nx * (d / 2 + .6), b.z + b.nz * (d / 2 + .6))), sk = zn && (b.skin ? { ...SKIN[zn], ...b.skin } : SKIN[zn]); if (sk) { const k = mix(1, T, .5); base[0] = sk.ht[0] * k; base[1] = sk.ht[1] * k; base[2] = sk.ht[2] * k; }
    const mat0 = kind === 'shed' ? (rnd() < .5 ? 'stone' : 'wood') : kind === 'stage' ? 'wood' : kind === 'rice' ? 'earth' : kind, mat = sk ? sk.house : mat0;
    let pl = !sk && kind === 'stone' || (kind === 'shed' && mat === 'stone') ? h : kind === 'stage' ? 1.25 : b.infill ? rr(.3, .8) : Math.min(h - 1.6, rr(.55, .95) + Math.max(0, b.uphill) * rr(.0, .2)) * (sk?.foot ? .62 : 1), low = sk?.foot ? [...Array(24)].map((_, i) => { const a = i / 24 * 6.28318, [X, Z] = [b.x + Math.cos(a) * (w / 2 + .9), b.z + Math.sin(a) * (w / 2 + .9)]; return laneSd(X, Z) < .9 ? laneY(X, Z) + sk.foot + .08 - b.y : 9; }).reduce((a, c) => Math.min(a, c), 9) : 9;
    // 潮气：墙脚发黑发绿，往上才露出黄泥
    const damp = (u, v, q) => { const k = smooth(-.1, 2.5, q[1] + 1.1 * noise(q[0] * 1.3 + sd, q[2] * 1.3)), m = mix(.3, 1, k); return [base[0] * m * mix(.84, 1, k), base[1] * m, base[2] * m * mix(.88, 1, k)]; };
    const st = (u, v, q) => { const m = T * mix(.5, .95, smooth(-.9, .7, q[1] + .7 * noise(q[0] * 1.1 + sd, q[2] * 1.1))); return [m * .97, m, m * .95]; }; if (sk?.pl) pl = Math.min(sk.pl, h - 1.4); b.pl = pl = Math.max(b.lo - b.y + .3, Math.min(pl, low));      // 高台一带石脚从路面算起，只到膝盖
    const cut = b.tower ? [] : V.cuts[B.indexOf(b)] || [], HS = ['前', '右', '后', '左'], cx2 = (idx, x, z) => idx % 2 ? z : x;      // 掏空的屋：外壳上要开的洞
    // 画还是照画（随机数一次不少），画完把面片拿掉
    const mute = (on, f) => { if (!on) return f(); const n = {}; for (const k in K) n[k] = K[k].i.length; f(); for (const k in K) K[k].i.length = n[k] || 0; };
    let P = 0;
    const prof = z => { const t = Math.abs(z) / D, rh = b.pitch * D; return rh * Math.max(0, 1 - 1.28 * t + .28 * t * t); };
    b.pitch = rr(.52, .66);
    const sides = [[W, D, 1, 0, w, 0], [W, -D, 0, -1, d, 1], [-W, -D, -1, 0, w, 0], [-W, D, 0, 1, d, 1]];   // 起点与走向
    const hm = b.home, dr = b.open ? [-.55, .55, 0, 2.05] : hm ? [hm.dx - hm.w / 2, hm.dx + hm.w / 2, hm.dy, hm.dy + hm.h] : null;
    const wallSide = (idx, k, y0, y1, gable, out, tint) => {
      const [sx, sz, , , len] = sides[idx];
      const pos = (u) => { const A = W + out, C = D + out, e = u * 2 - 1; return idx === 0 ? [A * e, C] : idx === 1 ? [A, -C * e] : idx === 2 ? [-A * e, -C] : [-A, C * e]; };
      const cs = cut.filter(c => c.s === HS[idx]); if (b.tower) { if (y1 < 5) return; y0 = Math.max(y0, 4.95); }      // 瘦楼的下半截在底座里头，不画
      if (cs.length && !(hm && idx === 0)) {
        const cu = (a, s) => { a = [...new Set(a.map(v => +v.toFixed(3)))].sort((p, q) => p - q); const r = [a[0]]; for (let i = 1; i < a.length; i++) { const n = Math.ceil((a[i] - a[i - 1]) / s); for (let k = 1; k <= n; k++) r.push(mix(a[i - 1], a[i], k / n)); } return r; }, h2 = len / 2, sg = idx === 0 || idx === 3 ? 1 : -1, in2 = (a, b) => v => v > a + .01 && v < b - .01;
        const A = cu([-h2, h2, ...cs.flatMap(c => [c.c - c.w / 2, c.c + c.w / 2]).filter(in2(-h2, h2))], .8), Y = cu([y0, y1, ...cs.flatMap(c => [c.y0, c.y1]).filter(in2(y0, y1))], .7), n = A.length - 1, m = Y.length - 1, G2 = gable ? 2 : 0, at = u => A[sg > 0 ? Math.round(u * n) : n - Math.round(u * n)];
        return surf(k, n, m + G2, (u, v) => { const t = at(u), [x, z] = idx === 0 ? [t * (W + out) / W, D + out] : idx === 1 ? [W + out, t * (D + out) / D] : idx === 2 ? [t * (W + out) / W, -D - out] : [-W - out, t * (D + out) / D], j = Math.round(v * (m + G2)), y = j <= m ? Y[j] : y1 + (j - m) / 2 * prof(z), bt = Math.max(0, .1 - y * .02); return [x * (1 + bt / W), y, z * (1 + bt / D)]; }, (u, v, q) => [((idx % 2) ? q[2] : q[0]) / (k === 'stone' ? 2.2 : 3 / (sk && k === sk.house && sk.uv || 1)) + sd, q[1] / (k === 'stone' ? 2.2 : 3 / (sk && k === sk.house && sk.uv || 1))], tint, xf, (u, v) => { const i = Math.floor(u * n), t = sg > 0 ? (A[i] + A[i + 1]) / 2 : (A[n - i] + A[n - i - 1]) / 2, j = Math.floor(v * (m + G2)); if (j >= m) return false; const y = (Y[j] + Y[j + 1]) / 2; return cs.some(c => Math.abs(t - c.c) < c.w / 2 && y > c.y0 && y < c.y1); });
      }
      let nu = Math.ceil(len / .8), us = null;
      if (hm && idx === 0) { us = [0, (dr[0] + W) / w / 2, (dr[0] + W) / w, (dr[1] + W) / w, (1 + (dr[1] + W) / w) / 2, 1]; nu = 5; } else if (dr && idx === 0) { us = [0, .25, (dr[0] + W) / w, .5, (dr[1] + W) / w, .8, 1]; nu = 6; }
      const nv = Math.max(1, Math.ceil((y1 - y0) / .7)), g = u => us ? us[Math.round(u * nu)] : u;
      surf(k, nu, nv + (gable ? 2 : 0), (u, v) => { const [x, z] = pos(g(u)); const vv = v * (nv + (gable ? 2 : 0)); let y = vv <= nv ? mix(y0, y1, vv / nv) : y1 + (vv - nv) / 2 * prof(z); const bt = Math.max(0, .1 - y * .02); return [x * (1 + bt / W), y, z * (1 + bt / D)]; }, (u, v, q) => [((idx % 2) ? q[2] : q[0]) / (k === 'stone' ? 2.2 : 3 / (sk && k === sk.house && sk.uv || 1)) + sd, q[1] / (k === 'stone' ? 2.2 : 3 / (sk && k === sk.house && sk.uv || 1))], tint, xf, dr && idx === 0 ? (u, v) => { const a = -W + mix(us[Math.floor(u * nu)], us[Math.ceil(u * nu)], .5) * w, y = mix(y0, y1, v); return a > dr[0] && a < dr[1] && (hm ? y < dr[3] + .36 && y > dr[2] - .36 : y < dr[3]); } : b.east && idx === 1 ? (u, v) => -D * (u * 2 - 1) > -.75 && mix(y0, y1, v) < 3 : null);
    };
    if (kind === 'stage') {
      // 戏台：全村唯一正面朝你、门户大开的建筑
      for (let i = 0; i < 4; i++) wallSide(i, 'stone', bot, 1.25, false, .02, [.9, .9, .9]);
      wallSide(2, 'wood', 1.25, h, false, 0, [.62, .5, .42]); wallSide(3, 'wood', 1.25, h, true, 0, [.62, .5, .42]); wallSide(1, 'wood', 3.36, h, true, 0, [.62, .5, .42]);
      // 东山墙后角开门通夹道；各面墙补上朝里的一面
      const pane = (a, b, y0, y1, c) => surf('wood', Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])), 3, (u, v) => [mix(a[0], b[0], u), mix(y0, y1, v), mix(a[1], b[1], u)], (u, v) => [Math.hypot(b[0] - a[0], b[1] - a[1]) * u * .33, mix(y0, y1, v) * .33], c, xf), IN = [.46, .38, .32], X = W - .08, d0 = -1.5, d1 = -2.72;
      for (const [a, b] of [[D, d0], [d1, -D]]) { pane([W + .06, a], [W + .06, b], 1.25, 3.36, [.62, .5, .42]); pane([X, b], [X, a], 1.25, 3.36, IN); } for (const s of [-1, 1]) for (const o of [0, 1]) surf('wood', 10, 2, (u, v) => { const z = (o ^ (s > 0) ? .5 - u : u - .5) * d, t = Math.abs(z) / D; return [s * (o ? W + .02 : X), h - .15 + v * (.15 + .8 * D * (1 - 1.28 * t + .28 * t * t) - .06), z]; }, (u, v, q) => [q[2] * .33, q[1] * .33], o ? [.62, .5, .42] : IN, xf); pane([X, -D], [X, D], 3.36, h, IN); pane([-X, D], [-X, -D], 1.25, h, IN); pane([-W, -D + .08], [W, -D + .08], 1.25, h, IN);
      for (const z of [d0, d1]) box('wood', W, 2.3, z, .24, 2.12, .12, [.5, .4, .34], xf); box('wood', W, 3.4, (d0 + d1) / 2, .26, .14, 1.4, [.5, .4, .34], xf);
      surf('wood', 8, 6, (u, v) => [-W + u * w, 1.26, D - v * d], (u, v) => [u * 2.6, v * 2], [.8, .7, .6], xf);
      // 台屏：西边“出将”是画死的门，东边“入相”是真洞
      for (const [a, b, y0] of [[-W, 1.85, 1.25], [1.85, 2.95, 3.4], [2.95, W, 1.25]]) { pane([a, -D + 1.4], [b, -D + 1.4], y0, h, [.55, .38, .32]); pane([b, -D + 1.34], [a, -D + 1.34], y0, h, IN); }
      // 后台板墙裂了一道缝，透进来的一线冷光，坪里斜着望进“入相”正好看见
      surf('gap', 4, 16, (u, v) => [2.82 + (u - .5) * .09 * (1 - .5 * v) + .025 * Math.sin(v * 5), 1.75 + v * 1.45, -D + .1], (u, v) => [u, v], (u, v) => { const g = .34 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * (.7 + .5 * noise(v * 9, 3)); return [g * .8, g * .95, g]; }, xf);
      for (const x of [1.85, 2.95]) box('wood', x, 2.33, -D + 1.37, .12, 2.15, .16, [.5, .36, .3], xf); box('wood', 2.4, 3.45, -D + 1.37, 1.3, .12, .16, [.5, .36, .3], xf);
      for (const x of [-W + .2, -W * .36, W * .36, W - .2]) bev('wood', x, (1.25 + h) / 2, D - .2, .24, h - 1.25, .24, [.62, .44, .36], xf);
      box('wood', 0, h - .25, D - .2, w, .4, .26, [.6, .46, .4], xf); box('wood', 0, h - .8, D - .2, w, .12, .12, [.5, .4, .34], xf);
      label('stage', 0, h - 1.0, -D + 1.44, 4.2, .72, xf);
      for (const s of [-1, 1]) { if (s < 0) quad('dark', [s * 2.4 - .55, 1.27, -D + 1.43], [s * 2.4 + .55, 1.27, -D + 1.43], [s * 2.4 + .55, 3.4, -D + 1.43], [s * 2.4 - .55, 3.4, -D + 1.43], [1, 1, 1], xf); surf('cloth', 14, 4, (u, v) => [s > 0 ? 2.75 + 1.35 * u : -2.0 - 2.1 * u, mix(1.32, h - .5, v), D - .45 + .09 * Math.sin(u * 26) * (1.2 - v)], (u, v) => [u, v], (u, v) => { const m = .75 + .5 * noise(u * 5 + s * 3, v * 4); return [.16 * m, .125 * m, .085 * m]; }, xf); }
      for (let i = 0; i < 3; i++) bev('pave', 0, .21 + i * .42 - .3, D + 1.35 - i * .45, 1.9, .42 + .6, .46, [.95, .95, .92], xf, 1, .03);
      box('wood', .1, 1.72, -.6, .9, .06, .5, [.7, .5, .4], xf); for (const a of [-.35, .35]) box('wood', .1 + a, 1.48, -.6, .07, .45, .4, [.5, .4, .3], xf);
      roof(b, w, d, h, (x, y, z) => xf(x, y - .18 * Math.max(0, 1 - (x / 3.4) ** 2) * Math.exp(-((z / 1.7) ** 2)) - .14 * smooth(-1.9, -4.8, x) * smooth(.6, 3.9, z), z), { pitch: .8, front: 1.1, side: .6 });      /* 脊塌一截，左檐角的角梁垂下来 */ { const q = xf(-1.8, 1.62, D - .7); G.glow.push({ p: q, c: 0xd9a45c, i: 4.5, r: 6.5, s: .3, tag: V.story.house('戏台', [q[0], q[2], q[1]]) }); G.tag = 'house戏台'; box('lit', ...q, .1, .14, .1, [1, .75, .4]); G.tag = 0; box('prop', q[0], q[1] - .2, q[2], .2, .28, .2, [.08, .07, .06]); }   // 灯搁在台口左下角，人脸从下面被照亮
      return;
    }
    for (let i = 0; i < 4; i++) {
      if (pl > bot) wallSide(i, 'stone', bot, pl, pl === h && i % 2, pl === h ? 0 : .07, st);
      if (pl < h) { if (b.half) { wallSide(i, mat, pl, h - 1.3, false, 0, damp); wallSide(i, 'wood', h - 1.3, h, i % 2 === 1, .03, [.78, .68, .6]); } else wallSide(i, mat, pl, h, i % 2 === 1, 0, damp); }
    }
    if (pl < h && !b.tower) for (let i = 0; i < 4; i++) { const L = i % 2 ? d : w; surf('stone', hm && i === 0 || cut.some(c => c.s === HS[i]) ? Math.round(L / .1) : Math.ceil(L), 1, (u, v) => { const o = v ? 0 : .13; return i === 0 ? [-W + u * w, pl, D + o] : i === 1 ? [W + o, pl, D - u * d] : i === 2 ? [W - u * w, pl, -D - o] : [-W - o, pl, -D + u * d]; }, (u, v) => [u * L / 2, v * .1], st, xf, hm && i === 0 ? u => Math.abs(-W + u * w - hm.dx) < .64 : cut.some(c => c.s === HS[i]) ? u => { const t = [-W + u * w, D - u * d, W - u * w, -D + u * d][i]; return cut.some(c => c.s === HS[i] && Math.abs(t - c.c) < c.w / 2 + .03 && pl > c.y0 && pl < c.y1); } : undefined); }
    if (b.half) { for (const s of [1, -1]) { box('wood', 0, h - 1.3, s * (D + .05), w + .2, .16, .14, [.6, .5, .42], xf); box('wood', s * (W + .05), h - 1.3, 0, .14, .16, d + .1, [.6, .5, .42], xf); } for (let i = 0; i < 9; i++) box('wood', -.62 + i * .155, h - .72, D + .07, .05, .62, .05, [.5, .42, .36], xf); quad('dark', [-.7, h - 1.02, D + .045], [.7, h - 1.02, D + .045], [.7, h - .42, D + .045], [-.7, h - .42, D + .045], [1, 1, 1], xf); }   // 半层阁楼：直棂通风窗
    const ov = b.loft ? .5 : 0;
    { const f0 = (b.infill ? rr(.3, .5) : rr(.5, .75)) + ov; roof(b, w, d, h, xf, { pitch: b.pitch, front: b.eave ?? f0 }); } b.mat = mat; b.cutS = cut;

    // 挑楼：二层木板间探进巷子
    if (b.loft) {
      const y0 = Math.max(2.55, h - 2.3), W2 = W - .12, z1 = D + ov, mud = zn === 'high', g = mud ? sk.ht.map(v => v * .86) : [.8, .7, .62], lk = mud ? 'earth' : 'wood', lu = mud ? .34 : .55;
      surf(lk, Math.ceil(w), 3, (u, v) => [-W2 + u * 2 * W2, mix(y0, h, v), z1], (u, v) => [u * w * lu, v * lu * 2], g, xf);
      for (const s of [1, -1]) surf(lk, 1, 3, (u, v) => [s * W2, mix(y0, h, v), s > 0 ? z1 - u * ov : D + u * ov], (u, v) => [u * .3, v * lu * 1.8], g, xf);
      surf('wood', Math.ceil(w), 1, (u, v) => [-W2 + u * 2 * W2, y0, D + v * ov], (u, v) => [u * w * .5, v * .3], [.4, .36, .32], xf);
      for (let i = 0; i <= w / 1.1; i++) box('wood', -W2 + .1 + i * 1.1 * .97, y0 - .1, D + ov / 2 + .05, .15, .18, ov + .2, [.6, .5, .42], xf);
      box('wood', 0, y0 + .95, z1 + .03, W2 * 2, .09, .08, [.55, .47, .4], xf);
      for (let i = 0; i < (w > 6 ? 3 : 2); i++) win(mix(-W2 + .8, W2 - .8, i / (w > 6 ? 2 : 1)), y0 + 1.5, z1 + .01, .8, .85, null);
    }
    function win(x, y, z, a, c, lit) {
      (b.wins = b.wins || []).push([x, y, a, c, z]);
      const k = lit ? 'lit' : 'dark'; if (!cut.some(q => q.win && z < D + .1 && Math.abs(q.c - x) < q.w / 2 && y > q.y0 && y < q.y1)) quad(k, [x - a / 2, y - c / 2, z + .012], [x + a / 2, y - c / 2, z + .012], [x + a / 2, y + c / 2, z + .012], [x - a / 2, y + c / 2, z + .012], lit || [1, 1, 1], xf);
      const f = [.5, .43, .36]; for (const s of [-1, 1]) { box('wood', x + s * a / 2, y, z + .03, .08, c + .1, .09, f, xf); box('wood', x, y + s * c / 2, z + .03, a + .16, .08, .1, f, xf); }
      for (let i = 1; i < 5; i++) box('wood', x - a / 2 + i * a / 5, y, z + .03, .028, c, .03, f, xf);
      if (rnd() < .5) box('wood', x, y, z + .035, a, .03, .03, f, xf);
      if (lit) G.glow.push({ p: xf(x, y, z + .3), c: 0xb9d4dc, i: 5, r: 9, s: 1.1 });
    }
    // 门：永远开在人站的那层巷面上
    if (!b.infill && !b.open && !b.tower) {
      const d0 = w > 4.4 ? rr(-W * .45, W * .45) : 0, dx = hm ? (clearDoor(b, d0), hm.dx) : clearDoor(b, d0), q = xf(dx, 0, D + .5), dy = clamp(laneY(q[0], q[2]) - b.y, -1.5, 1.6) + .06, dh = Math.min(rr(1.75, 2.0), h - dy - .3), a = rr(.95, 1.25), z = D + .21;
      if (hm) { b.door = [hm.dx, hm.dy]; for (let i = 0; i < 4; i++) rnd(); }   // 三户的门洞、门板由 depth.js 画
      else if (dh > 1.4) {
        b.door = [dx, dy]; const real = V.rooms[B.indexOf(b)]?.dw;
        if (!real) quad('dark', [dx - a / 2, dy, z], [dx + a / 2, dy, z], [dx + a / 2, dy + dh, z], [dx - a / 2, dy + dh, z], [1, 1, 1], xf);
        const f = [.46, .39, .33]; for (const s of [-1, 1]) bev('wood', dx + s * (a / 2 + .06), dy + dh / 2, z, .15, dh + .1, .16, f, xf);
        bev('wood', dx, dy + dh + .07, z + .02, a + .42, .18, .2, f, xf); bev('pave', dx, dy - .02, z + .05, a + .3, .2, .34, [.8, .8, .78], xf, 1, .03);
        const ajar = (rnd() < .38 ? rr(.12, .34) : 0) * 0 + .015, g = rr(.7, 1.05); mute(real, () => { for (const s of [-1, 1]) { const lw = a / 2 - (s > 0 ? ajar : .01); box('wood', dx + s * (a / 2 - lw / 2), dy + dh / 2, z + .02, lw, dh, .05, [g, g * .92, g * .85], xf); } });
        const red = b === B.find(o => o.lane === 'ditch' && o.w > 5), r = rnd();
        b.dw = { dx, dy, a, dh, z, red };
        const mourn = [['high', 30.9], ['ditch', 31.6], ['clamp', 8.6]].some(([k, s]) => { const p = xf(dx, 0, z), t = LANES[k].S.reduce((m, q) => Math.hypot(q.x - p[0], q.z - p[2]) < Math.hypot(m.x - p[0], m.z - p[2]) ? q : m); return b.lane === k && Math.abs(t.s - s) < .45; }); if (mourn) b.dw.mourn = 1;
        if (red || mourn) {   // 挽联只剩散在三条巷里的三户  // 家家白对联，只有一家贴红
          if (mourn) G.tag = 'mourn' + B.indexOf(b); const m = red ? ['rl', 'rr', 'rh'] : ['wl', 'wr', 'wh']; label(m[1], dx + a / 2 + .27, dy + dh * .56, z + .04, .19, 1.3, xf); if (1) label(m[0], dx - a / 2 - .27, dy + dh * .56 - .05, z + .04, .19, 1.3, xf); if (dy + dh + .45 < h) label(m[2], dx, dy + dh + .3, z + .05, .95, .2, xf);
          if (red) { label('xi', dx - .27, dy + 1.2, z + .06, .34, .34, xf); label('xi', dx + .27, dy + 1.2, z + .06, .34, .34, xf); G.glow.push({ p: xf(dx, dy + 1.2, z + .5), c: 0x8a1f14, i: 2.2, r: 2.6, s: .4 }); b.id = '婚房'; }
          else if (mourn && b.lane === 'high') label('dian', dx, dy + 1.25, z + .06, .42, .42, xf);
          G.tag = 0;
        }
      }
      for (let i = 0; i < 2; i++) { const x = (i ? 1 : -1) * W * .6, y = b.loft ? 1.75 : h - rr(.9, 1.4); if (y > (b.door ? b.door[1] + 1.3 : 1) && Math.abs(x - dx) > .95 && !(b.loft && y > 2) && rnd() < .7) win(x, y, D + .02, rr(.5, .8), rr(.55, .8)); }
      if (b.id === '旅店') { for (const x of [-W * .55, 0, W * .55]) win(x, h - 1.1, D + .03, .85, 1.0);  }
      if (0) { G.slog = 1; label('slogan', 0, h - .75, D + .06, w * .82, .8, xf); }
    } else if (b.tower) { for (const x of [-.7, .7]) win(x, h - 3.7, D + .02, .6, .9); } else if (!b.open && b.wall > 3) win(rr(-.5, .5), h - 1, D + .02, .5, .5);
    // 随机披檐与墙上杂物
    if (!b.infill && !b.loft && b.door && h - b.door[1] > 3.4 && rnd() < .5) { const y = b.door[1] + 2.45, z = D + .48; surf('tile', Math.round(9 * 4), 2, (u, v) => { const x = b.door[0] + (u - .5) * 2.1; return [x, y + v * .34 + .04 * Math.abs(Math.sin(u * 9 * 3.1416)), D + .55 * (1 - v)]; }, (u, v) => [u * .55, v * .3], [.8, .8, .8], xf); surf('wood', 2, 1, (u, v) => [b.door[0] - (u - .5) * 2.1, y - .03 + v * .34, D + .55 * (1 - v)], (u, v) => [u, v * .3], [.45, .4, .36], xf); for (const s of [-1, 1]) box('wood', b.door[0] + s * .9, y + .04, D + .24, .07, .08, .5, [.5, .42, .36], xf); }

    // 冷饭屋内部
    if (b.open) {
      const w1 = W - .24, wr = b.east ? W : w1, d1 = D - .24, c = [.62, .56, .5];
      for (const [p, q, L] of [[[-w1, -d1], [wr, -d1], 2 * w1], [[-w1, d1], [-w1, -d1], 2 * d1], ...(b.east ? [] : [[[w1, -d1], [w1, d1], 2 * d1]]), [[wr, d1], [.55, d1], w1 - .55], [[-.55, d1], [-w1, d1], w1 - .55]]) surf('plaster', Math.ceil(L), 4, (u, v) => [mix(p[0], q[0], u), v * h, mix(p[1], q[1], u)], (u, v) => [u * L / 3, v * h / 3], c, xf);
      quad('plaster', [.55, 2.05, d1], [-.55, 2.05, d1], [-.55, h, d1], [.55, h, d1], c, xf);
      for (const s of [-1, 1]) quad('wood', ...(s < 0 ? [[-.55, 0, D + .1], [-.55, 0, d1], [-.55, 2.05, d1], [-.55, 2.05, D + .1]] : [[.55, 0, d1], [.55, 0, D + .1], [.55, 2.05, D + .1], [.55, 2.05, d1]]), [.5, .42, .36], xf);
      quad('wood', [-.55, 2.05, D + .1], [-.55, 2.05, d1], [.55, 2.05, d1], [.55, 2.05, D + .1], [.4, .35, .3], xf);
      surf('ground', 5, 4, (u, v) => [mix(-W, W, u), .01, mix(D + .3, -D, v)], (u, v) => [u * 2, v * 2], [.8, .75, .7], xf);
      box('pave', 0, -.14, D + .62, 1.24, .28, .95, [.85, .85, .82], xf);
      for (const s of [-1, 1]) box('stone', s * 1.0, 1.1, D + .16, .72, 2.5, .5, [.8, .82, .78], xf, .45); box('wood', 0, 2.17, D + .12, 1.9, .2, .34, [.5, .42, .36], xf);
      for (const z of [-1, .2, 1.4]) box('wood', 0, 2.75, z, w - .5, .17, .15, [.45, .38, .32], xf);
      surf('wood', 5, 4, (u, v) => [mix(-W, W, 1 - u), 2.9, mix(D, -D, v)], (u, v) => [u * 3, v * 2.4], [.42, .36, .3], xf); const tb = V.CX.R.table, tv = V.CX.R.tv; box('wood', tb[0], .74, tb[1], 1.0, .05, 1.0, [.75, .6, .48], xf); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box('wood', tb[0] + i * .42, .36, tb[1] + j * .42, .07, .72, .07, [.55, .45, .38], xf);
      for (const [x, z, r] of [[-.78, 0, 0], [.78, 0, 0], [0, -.72, 1], [0, .74, 1]]) { box('wood', tb[0] + x, .43, tb[1] + z, r ? 1 : .25, .045, r ? .25 : 1, [.7, .57, .46], xf); for (const s of [-.4, .4]) box('wood', tb[0] + x + (r ? s : 0), .2, tb[1] + z + (r ? 0 : s), .06, .42, .06, [.5, .4, .33], xf); }
      for (const [x, z] of [[-.32, 0], [.32, 0], [0, -.33], [0, .33]]) { const q = xf(tb[0] + x, .765, tb[1] + z); pot(q[0], q[1], q[2], .075, .06, [.72, .72, .68]); const q2 = xf(tb[0] + x, .82, tb[1] + z); G.tag = 'riceStand'; for (const s of [-.012, .012]) tube('prop', v3(q2[0] + s, q2[1] - .02, q2[2]), v3(q2[0] + s, q2[1] + .2, q2[2] + .01), .004, .004, [.5, .4, .25], 4);
        G.tag = 'riceFlat'; V.quiet(() => { for (const s of [-.012, .012]) { const w = x ? [s, -.12, s, .12] : [-.12, s, .12, s], a = xf(tb[0] + x + w[0], .832, tb[1] + z + w[1]), b = xf(tb[0] + x + w[2], .832, tb[1] + z + w[3]); tube('prop', v3(...a), v3(...b), .004, .0035, [.5, .4, .25], 4); } }); G.tag = 0; }  // 四碗饭，筷子竖插；上山时平搁
      const q = xf(tb[0], .765, tb[1]); pot(q[0], q[1], q[2], .15, .08, [.45, .5, .48]);
      box('wood', tv[0], .35, tv[1], .7, .7, .5, [.6, .48, .4], xf); box('prop', tv[0], .95, tv[1] - .03, .56, .5, .46, [.12, .12, .13], xf); quad('tv', [tv[0] - .22, .78, tv[1] + .21], [tv[0] + .22, .78, tv[1] + .21], [tv[0] + .22, 1.14, tv[1] + .21], [tv[0] - .22, 1.14, tv[1] + .21], [1, 1, 1], xf);
      label('award', -1.7, 1.75, -d1 + .02, .5, .38, xf, [.12, .11, .1]); label('award', -1.1, 1.72, -d1 + .02, .5, .38, xf, [.12, .11, .1]); label('award', -.5, 1.77, -d1 + .02, .5, .38, xf, [.12, .11, .1]);
      G.tv = xf(tv[0], 1.05, tv[1] + .55); G.glow.push({ p: G.tv, c: 0x5f86b8, i: 4, r: 6, s: .9, tv: true });
      { const l = xf(tb[0] + .02, .9, tb[1] - .02); G.glow.push({ p: [l[0], l[1] + .32, l[2]], c: 0xd8964e, i: 4.5, r: 5, s: .22, tag: V.story.house('冷饭', [l[0], l[2], l[1]]) }); G.tag = 'house冷饭'; box('lit', l[0], l[1] + .02, l[2], .035, .07, .035, [1, .75, .4]); G.tag = 0; G.rice = xf(tb[0], 0, tb[1]); }   // 桌心一盏油灯，从巷口就能看见四碗饭
      for (const [x, z, r] of [[tb[0], tb[1], .72], [tv[0], tv[1], .42]]) { const e = xf(x, 0, z); obst.push({ x: e[0], z: e[2], r }); }
    }
  };

  // ---------- 过街楼 ----------
  const over = (o) => {
    const W = o.w / 2, D = o.d / 2, h = o.h, sk = rr(-.06, .06), xf = (x, y, z) => { y += sk * x * .5 - .05 * Math.cos(z); return [o.x + o.nz * x + o.nx * z, o.y + y, o.z - o.nx * x + o.nz * z]; }, g = [.74, .64, .56];
    for (const s of [1, -1]) { surf('wood', 4, 3, (u, v) => [s * (-W + u * 2 * W), v * h, s * D], (u, v) => [u * W, v * 1.1], g, xf); surf('wood', 4, 3, (u, v) => [s * W, v * h, s * (D - u * 2 * D)], (u, v) => [u * D, v * 1.1], g, xf); }
    surf('wood', 4, 5, (u, v) => [-W + u * 2 * W, 0, -D + v * 2 * D], (u, v) => [u * W, v * D], [.36, .32, .28], xf);
    for (let i = 0; i < 6; i++) box('wood', 0, -.1, -D + .15 + i * (o.d - .3) / 5, o.w, .2, .17, [.5, .42, .36], xf);
    for (const s of [1, -1]) { quad('dark', [s * -.4, .9, s * (D + .02)], [s * .4, .9, s * (D + .02)], [s * .4, 1.7, s * (D + .02)], [s * -.4, 1.7, s * (D + .02)], [1, 1, 1], xf); for (let i = 0; i < 5; i++) box('wood', -.4 + i * .2, 1.3, s * (D + .04), .035, .85, .04, g, xf); }
    roof({ x: o.x, z: o.z, nx: o.nx, nz: o.nz, y: o.y, over: 1 }, o.w, o.d, h, xf, { front: .45, back: .45, side: .2 });
  };

  // ---------- 树 ----------
  const branch = (p, dir, len, r, dep, tint) => {
    const n = dep > 3 ? 6 : 3; let a = p.clone(); const d = dir.clone();
    for (let i = 0; i < n; i++) { { const w = dep > 3 ? .15 : .28; d.add(v3(rr(-w, w), rr(-.16, .22), rr(-w, w))).normalize(); }; const b = a.clone().addScaledVector(d, len / n), r1 = r * (dep > 3 ? .93 : .87); tube('bark', a.clone().addScaledVector(d, -r * .45), b, r * 1.03, r1, tint, dep > 3 ? 12 : dep > 1 ? 5 : 3); a = b; r = r1; if (dep > 0 && (i > n / 2 || dep < 4) && rnd() < .75) branch(a, d.clone().add(v3(rr(-1, 1), rr(-.2, .7), rr(-1, 1))).normalize(), len * rr(.55, .8), r * rr(.4, .62), dep - 1, tint); }
    if (dep > 0) for (let k = 0; k < 2; k++) branch(a, d.clone().add(v3(rr(-.8, .8), rr(-.1, .5), rr(-.8, .8))).normalize(), len * rr(.6, .8), r * rr(.55, .75), dep - 1, tint);
  };

  // 挑几栋做旧：外倾、塌脊、加半层；旅店改成底座加瘦楼
  G.age = () => {
    const far = b => OVER.every(o => Math.hypot(o.x - b.x, o.z - b.z) > 4.6), L = B.filter(b => b.lane && !b.kind.startsWith('cx') && !b.open && b.kind !== 'stage' && b.id !== '旅店'), pick = (a, n) => a.filter((_, i) => Math.floor(i * n / a.length) !== Math.floor((i - 1) * n / a.length) || !i).slice(0, n);
    pick(L.filter(b => far(b) && !b.loft && b.wall > 3.7 && LANES[b.lane].tier !== 'one'), 12).forEach(b => b.lean = .3);
    pick(L.filter(b => V.inView(b.x, b.z) && b.w > 5.3 && b.kind !== 'stage'), 3).forEach((b, i) => b.crash = [(i - 1) * .7, .5 + .13 * b.d]);
    pick(L.filter(b => far(b) && !b.loft && !b.lean && !b.crash && !V.inView(b.x, b.z) && b.wall < 5.1 && b.w > 4.6 && b.w < 8 && LANES[b.lane].tier !== 'one' && b.kind !== 'stone'), 3).forEach(b => { b.wall += 1.25; b.half = 1; });
    // 村口两家：左檐压低、墙身微微外倾，两边出檐一短一长，天缝就斜了。旅店两旁的屋脊压下去，旅店自己不动
    // 标杆段（水圳路囍门前后）三户的檐口：[横向, 宽, 缺多深, 前后坡, 塌多少]
    B[45].chip = [[1.25, 1.7, .85, 1, .2], [-2.3, 1.0, .6, 1, .14]]; B[40].chip = [[-.55, 1.3, .7, 1, .18], [-.3, .5, .3, -1, .09]]; B[46].chip = [[-.6, 1.5, .8, 1, .2]];
    // 主路其余段：每段两三户，每户只缺一处檐口
    for (const [k, x, w, c, d] of [[17, .9, 1.3, .7, .14], [16, -1.5, 1.1, .6, .1], [7, 1.7, 1.5, .75, .16], [18, -.9, 1.1, .6, .1], [9, 1.1, 1.2, .65, .12], [20, -.8, .9, .6, .1], [12, .7, 1.3, .7, .14], [22, -1.8, 1.4, .75, .15], [13, .6, 1.2, .7, .14], [23, 1.6, 1.4, .75, .16], [14, -.8, 1.0, .6, .1]]) if (G.SPREAD && G.SPREAD.includes(B[k].zone)) { B[k].chip = [[x, w, c, 1, d]]; B[k].chipLo = 1; }
    // 下坡一侧：大石坎托着上家，坎上的灰墙退进去一截
    for (const i of [40, 41]) { B[i].skin = { house: 'plaster', ht: [1.08, 1.08, 1.02], pl: 2.3 }; B[i].back = .3; }
    Object.assign(B[5], { sink: .6, lean: .1, eave: .6 }); B[16].eave = 1.0; for (const [i, k] of [[11, .5], [37, .5], [38, .4], [50, .4]]) B[i].duck = 1 - k / (.59 * B[i].d / 2);
    const t = B.find(b => b.id === '旅店'); if (t) { t.wall = 5; const k = t.w / 2 - 2.3; t.up = { ...t, x: t.x + t.nz * k, z: t.z - t.nx * k, w: 3.7, d: Math.min(t.d - .5, 3.6), wall: 11.4, loft: true, tower: 1, uphill: 0, id: '旅店楼' }; }
  };
  G.kit = { surf, quad, box, bev, tube, pot, card, roof, v3, K };
  // 冷饭屋和戏台的屋内亮度：门口、桌灯边亮，往里黑
  const HALL = B.filter(b => b.open || b.kind === 'stage'), loc = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return [dx * b.nz - dz * b.nx, dx * b.nx + dz * b.nz]; };
  const inHall = (x, y, z) => HALL.find(b => rectSd(b, x, z) < -.05 && y < b.y + b.wall + .3 && y > b.y + (b.open ? -.2 : 1.2));
  G.hall = (x, y, z) => { const b = inHall(x, y, z); if (!b) return null; const [lx, lz] = loc(b, x, z); if (b.open) { const t = G.rice ? Math.hypot(x - G.rice[0], (y - G.rice[1] - .8) * .8, z - G.rice[2]) : 9; return .09 + .4 * Math.exp(-Math.hypot(lx, lz - b.d / 2) / 1.1) + .12 * Math.exp(-t / .9); } const f = clamp((lz + b.d / 2) / b.d, 0, 1); return .1 + .5 * f * f * f; };
  // 室内程度 0..1：取半径半米内一圈点，压在屋里的比例。门洞处自然留出一米过渡
  const HUB = [...HALL, ...B.filter(b => b.kind === 'cx' || b.room)], ring = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [.5 * Math.cos(i * .7854), .5 * Math.sin(i * .7854)])];
  G.inside = (x, y, z) => { if (x < -24.5 || x > 23 || z > 2 || z < -87 || !HUB.some(b => rectSd(b, x, z) < 4) && !(y < 5 && z > -30 && V.underSd(x, z) < 1)) return 0; let c = 0; for (const [a, d] of ring) if (inHall(x + a, y, z + d) || G.indoor(x + a, y, z + d) !== null) c++; return c / 9; };

  G.steps = [
    ['砌石阶', () => {
      for (const k in LANES) {
        const Ln = LANES[k], at = s => V.laneAt(k, s), stone = (P4, y, c, h) => { const uo = rnd() * 7, top = P4.map(p => [p[0], y + rr(-.012, .012), p[1]]), lo = top.map(p => [p[0], p[1] - h, p[2]]); quad('pave', ...top, [c, c, c * .97], ID, (u, v) => [uo + u * .4, uo + v * .4]); for (let j = 0; j < 4; j++) quad('pave', lo[j], lo[(j + 1) % 4], top[(j + 1) % 4], top[j], [c * .7, c * .7, c * .66], ID, (u, v) => [u * .4 + uo, v * .1]); };
        let s = 0;
        while (s < Ln.len) {
          if (Ln.surf !== 'slab' && !V.isStair(k, s)) {
            // 连续坡面：卵石铺底、石板走中线；或者踩实的泥地里露几块石头
            let e = s; while (e < Ln.len && !V.isStair(k, e)) e += .25; e = Math.min(e, Ln.len); const len = e - s, s0 = s, n = Math.max(1, Math.ceil(len / (k === 'ditch' ? .2 : .4))), cob = Ln.surf === 'cobble', T = cob ? 1.25 : 2.6;
            const top = (q, u, x, z) => q.y - .05 * u * u + (cob ? .035 : .09) * (noise(x * 1.7, z * 1.7) - .5);
            const fz = i => zoneOf({ lane: k, s: s0 + (i + .5) / n * len }), fk = z => { const f = SKIN[z]?.floor; return f === 'flag' ? 'ground' : f || (cob ? 'cobble' : 'ground'); }, FL = [...Array(n)].map((_, i) => fz(i));
            for (const z of new Set(FL)) { const ft = SKIN[z]?.ft, mk = fk(z), T = mk === 'cobble' ? 1.25 : 2.6, cob = mk === 'cobble'; surf(mk, 7 * (z === 'ditch' ? 2 : 1), n, (u, v) => { const q = at(s0 + v * len), R = q.r + .26, ct = G.dit.cut(k, s0 + v * len, q.r, R), w = mix(ct[0], ct[1], u), x = q.x - q.tz * R * w, z = q.z + q.tx * R * w; return [x, top(q, w, x, z), z]; }, (u, v, q) => [q[0] / T, q[2] / T], (u, v, q) => { if (ft) { const g = .8 + .35 * noise(q[0] * .9, q[2] * .9); return ft.map(e => e * g); } const c = .8 + .35 * noise(q[0] * .9, q[2] * .9); return cob ? [c, c, c * .95] : [c * 1.35, c * 1.3, c * 1.2]; }, undefined, (u, v) => FL[Math.min(n - 1, Math.floor(v * n))] !== z || G.pit && G.pit(k, s0 + v * len, u)); }
            for (let d = .2; d < len - .3;) {
              const run = rr(.5, .85); if (!cob && rnd() > .3) { d += run; continue; }
              const a = at(s0 + d), b = at(s0 + Math.min(d + run - .02, len)), hw = cob ? rr(.27, .36) : rr(.16, .3), off = cob ? .12 * Math.sin((s0 + d) * .5) : rr(-.6, .6) * a.r, P = (q, u) => [q.x - q.tz * u, q.z + q.tx * u];
              const y = (a.y + b.y) / 2 + .015, sl = b.y - a.y, uo = rnd() * 7, c = rr(.78, 1.12), A = P(a, off - hw), Bq = P(a, off + hw), C = P(b, off + hw * rr(.85, 1)), Dq = P(b, off - hw * rr(.85, 1)); G.flag([A, Bq, C, Dq], [y - sl / 2, y + sl / 2], c, uo, { k, s: s0 + d, z: zoneOf({ lane: k, s: s0 + d }) }); d += run;
            }
            s = e; if (Ln.len - s < .3) break; continue;
          }
          const a = at(s), e = at(Math.min(s + .8, Ln.len)), sl = Math.abs(e.y - a.y) / .8, ruin = V.slides.some(o => o.id === '塌坎' && o.L.some(q => q.f > .15 && Math.abs(q.s - s) < .1)), run = ruin ? clamp(.15 / sl, .13, .34) * rr(.8, 1.2) : sl > .1 ? clamp(.165 / sl, .3, .8) : rr(.45, .75), b = at(Math.min(s + run, Ln.len)), y = (a.y + b.y) / 2 + rr(-.012, .012);
          const ct = G.dit.cut(k, s, a.r, a.r + .2), n = Math.max(1, Math.round((a.r * 2 + .3) / (ruin ? rr(.2, .38) : rr(.46, 1.05)))), cut = [0]; for (let i = 1; i < n; i++) cut.push((i + rr(-.22, .22)) / n); cut.push(1);
          const e0 = rr(-.03, .03), e1 = rr(-.03, .03), R = q => q.r + .2;
          for (let i = 0; i < n; i++) {
            if (ruin && rnd() < .14) continue; const jt = ruin ? rr(-.09, .05) : .09 * (V.hash(i + s, 7) - .5), g = ruin ? rr(.01, .05) : .014, u0 = mix(ct[0], ct[1], cut[i]), u1 = mix(ct[0], ct[1], cut[i + 1]), P = (q, u, o) => [q.x - q.tz * R(q) * u + q.tx * o, q.z + q.tx * R(q) * u + q.tz * o], yy = y + (ruin ? rr(-.05, .03) : rr(-.018, .018)), tl = ruin ? rr(-.035, .035) : rr(-.014, .014), c = rr(.72, 1.16), wear = 1, up = e.y >= a.y, ti = sl > .1 ? (u, v) => { const q = c * ((up ? v < .5 : v > .5) ? 1.15 : .92); return [q, q, q * .97]; } : [c, c, c * .97];
            const A = P(a, u0 + g, .012 + e0 + jt), Bq = P(a, u1 - g, .012 + e1 + jt * (ruin ? rr(.3, 1) : .4)), C = P(b, u1 - g, ruin ? .06 : -.006), Dq = P(b, u0 + g, ruin ? .06 : -.006), uo = rnd() * 7;
            const mk = (p, h) => [p[0], h, p[1]], top = [mk(A, yy + tl), mk(Bq, yy - tl), mk(C, yy - tl), mk(Dq, yy + tl)], lo = top.map(p => [p[0], p[1] - .34, p[2]]);
            // 右手法则：u 增大方向为行进方向右侧
            // 踩圆了的棱：面石往里收一圈，外沿低下去，偶尔磕掉一角
            const cx = (top[0][0] + top[2][0]) / 2, cz = (top[0][2] + top[2][2]) / 2, hv = j => V.hash(top[j][0] * 5.3 + j, top[j][2] * 4.1), rim = top.map((p, j) => { const k = hv(j) < .16 ? .09 : 0, l = Math.hypot(cx - p[0], cz - p[2]) || 1; return [p[0] + (cx - p[0]) / l * k, p[1] - .016 - .014 * hv(j) - k * .35, p[2] + (cz - p[2]) / l * k]; }), inn = top.map((p, j) => { const l = Math.hypot(cx - p[0], cz - p[2]) || 1, k = Math.min(l * .3, .035 + .03 * hv(j) + (hv(j) < .16 ? .07 : 0)); return [p[0] + (cx - p[0]) / l * k, p[1], p[2] + (cz - p[2]) / l * k]; }), uvp = (u, v, q) => [q[0] / 1.7 + uo, q[2] / 1.7];
            surf('pave', 2, 1, (u, v) => { const p = inn[0].map((_, i) => mix(mix(inn[0][i], inn[1][i], u), mix(inn[3][i], inn[2][i], u), v)); if (u === .5) p[1] -= .012; return p; }, uvp, ti); for (let j = 0; j < 4; j++) { const e = (j + 1) % 4; surf('pave', 2, 1, (u, v) => { const p = rim[j].map((_, i) => mix(mix(rim[j][i], rim[e][i], u), mix(inn[j][i], inn[e][i], u), v)); if (v && u === .5 && j % 2 === 0) p[1] -= .012; return p; }, uvp, ti.map ? ti.map(v => v * .68) : ti); }
            for (let j = 0; j < 4; j++) { const e = (j + 1) % 4, dn = i => { const f = Math.min(1, .1 / Math.max(.11, top[i][1] - lo[i][1])); return top[i].map((v, m) => mix(v, lo[i][m], f)); }, cut = hv(j) < .16 || hv(e) < .16, T = [c * .7, c * .7, c * .66]; if (cut) { const a = dn(j), b = dn(e); quad('pave', lo[j], lo[e], b, a, T, ID, (u, v) => [u * .5 + uo, v * .18]); quad('pave', a, b, rim[e], rim[j], T, ID, (u, v) => [u * .5 + uo, .18 + v * .04]); } else quad('pave', lo[j], lo[e], rim[e], rim[j], T, ID, (u, v) => [u * .5 + uo, v * .2]); }      // 磕掉的角只到上沿十厘米，不一路斜到石脚
          }
          s += run;
        }
      }
      for (const y of YARDS) for (let x = -y.r - .2; x < y.r + .4; x += .62) for (let z = -y.r - .2; z < y.r + .4; z += .5) { if (Math.hypot(x, z) > y.r + .3) continue; const c = rr(.7, 1.1), X = y.x + x + rr(-.03, .03), Z = y.z + z + rr(-.03, .03), h = y.h + rr(-.03, .015) + .015, w = rr(.27, .3), d = rr(.21, .24); G.flag([[X - w, Z + d], [X + w, Z + d], [X + w, Z - d], [X - w, Z - d]], [h, h + rr(-.01, .01)], c, X + Z, { yard: y }); }
    }],
    ['夯土起墙，上瓦', () => { G.age(); B.forEach((b, i) => { if (b.kind === 'cx') { b.key = 'CX_' + b.cx; return; } b.key = `H${String(i).padStart(3, '0')}_${b.kind}`; G.owner = b.key; b.skin ? reskin(b) : house(b); if (b.up) house(b.up); }); OVER.forEach((o, i) => { if (o.cx) { o.key = 'CX_' + o.cx; return; } o.key = G.owner = `OVER_${i}`; over(o); }); }],
    ['封死巷子两侧', () => {
      const key = p => p[0].toFixed(2) + ',' + p[1].toFixed(2), from = new Map(), ends = new Set(); segs.forEach(q => { from.set(key(q.a), q); ends.add(key(q.b)); });
      const used = new Set(), chains = [], walk = q => { const c = []; while (q && !used.has(q)) { used.add(q); c.push(q); q = from.get(key(q.b)); } if (c.length) chains.push(c); };
      segs.forEach(q => { if (!ends.has(key(q.a))) walk(q); }); segs.forEach(walk);
      for (const ch of chains) {
        let P = [...ch.map((q, i) => { const r = ch[Math.max(0, i - 1)]; return { x: q.a[0], z: q.a[1], nx: q.nx + r.nx, nz: q.nz + r.nz }; }), { x: ch[ch.length - 1].b[0], z: ch[ch.length - 1].b[1], nx: ch[ch.length - 1].nx, nz: ch[ch.length - 1].nz }];
        for (let it = 0; it < 2; it++) P = P.map((p, i) => { if (!i || i === P.length - 1) return p; const a = P[i - 1], b = P[i + 1], o = {}; for (const k in p) o[k] = (a[k] + 2 * p[k] + b[k]) / 4; return o; });
        const n = P.length - 1; let L = 0;
        // 两端各伸进房子一截，不留竖缝
        const E0 = [P[0], P[n]]; { const e = (p, q) => { if (V.vols.some(v => v.pass && rectSd(v, p.x, p.z) < .5)) return; const l = Math.hypot(p.x - q.x, p.z - q.z) || 1; p.x += (p.x - q.x) / l * .3; p.z += (p.z - q.z) / l * .3; }; P[0] = { ...P[0] }; P[n] = { ...P[n] }; e(P[0], P[1]); e(P[n], P[n - 1]); }
        P.forEach((p, i) => { const l = Math.hypot(p.nx, p.nz) || 1; p.nx /= l; p.nz /= l; if (i) L += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); p.L = L; const ly = laneY(p.x, p.z), m = noise(p.x * .45 + 9, p.z * .45); p.h = Math.max(ly + 1.6 + 1.8 * m, H(p.x + p.nx * 1.1, p.z + p.nz * 1.1) + .7); if (p.z < -56 && p.z > -72.5 && Math.abs(p.x) < 4.6) p.h = Math.min(p.h, YARDS[2].h + 1.05, ly + 2.6); if (p.z > -1) p.h = mix(p.h, ly + .7, smooth(-1, .8, p.z)); const v = V.vols.find(v => v.bridge && rectSd(v, p.x, p.z) < .5); if (v) { p.h = Math.min(p.h, Math.min(v.y0, v.y1) - .35); p.lid = 1; } p.lo = ly - .6; if (G.notch) G.notch(p, ly); });
        const T = .42, bat = .13, uo = rnd() * 9, at = u => P[Math.round(u * n)], pt = (p, h, o) => [p.x + p.nx * o, h, p.z + p.nz * o]; P.forEach(p => { p.t = T; while (p.t > .04 && B.some(b => b.kind === 'cx' && rectSd(b, p.x + p.nx * (bat + p.t), p.z + p.nz * (bat + p.t)) < -.06)) p.t -= .04; });   // 墙背不许戳进能进的屋里
        // 下毛石上夯土：石头只砌到膝腰高；背后吃土的挡土墙才整面用石
        P.forEach(p => { const ly = p.lo + .6, o = H(p.x + p.nx * 1.1, p.z + p.nz * 1.1) - ly; p.s = Math.min(p.h, Math.max(ly + .5 + .55 * noise(p.x * .8, p.z * .8 + 30), o > .55 ? ly + o + .12 : 0)); });
        for (let it = 0; it < 2; it++) { const q = P.map((p, i) => (P[Math.max(0, i - 1)].s + 2 * p.s + P[Math.min(n, i + 1)].s) / 4); P.forEach((p, i) => p.s = Math.min(p.h, q[i])); } P.forEach(p => { p.k = G.zone(p.x, p.z); if (G.hedge) G.hedge(p, p.lo + .6); if (p.k === 'link' && inTree(p.x, p.z, 3)) p.k = 'high'; }); for (let it = 0; it < 2; it++) for (let i = 0; i <= n;) { let j = i; while (j < n && P[j + 1].k === P[i].k) j++; if (P[j].L - P[i].L < 2.2 && (i || j < n)) { const k = i ? P[i - 1].k : P[j + 1].k; for (let m = i; m <= j; m++) P[m].k = k; } i = j + 1; }   // 换皮只在成段的地方换，不留巴掌大的补丁
        P.forEach(p => { p.s = clamp(p.s + SKIN[p.k].up, p.lo + .75, p.h); }); { const q = P.map((p, i) => P[Math.max(0, i - 1)].k === P[Math.min(n, i + 1)].k ? p.s : (P[Math.max(0, i - 1)].s + p.s + P[Math.min(n, i + 1)].s) / 3); P.forEach((p, i) => p.s = Math.min(p.h, q[i])); } const foot = () => P.forEach((p, i) => { const f = SKIN[p.k].foot; if (f) p.s = Math.min(p.s, p.lo + .6 + f + .09 * (noise(p.x * 1.1, p.z * 1.1) - .5), p.h - .3); }); P.forEach(p => { if (p.h - p.s < .3) p.s = p.h; }); foot();
        // 墙头接房子的地方：石头高度跟着房子走，接缝压一摞角石
        for (const [q, i0, di] of [[E0[0], 0, 1], [E0[1], n, -1]]) {
          const b = B.find(b => b.pl !== undefined && (b.pl0 ?? b.pl) < b.wall - .1 && rectSd(b, q.x, q.z) < .5), p0 = P[i0], p1 = P[clamp(i0 + di, 0, n)]; if (b && p0.h > p0.s) for (let j = 0; j < 4 && j <= n; j++) { const p = P[i0 + di * j]; if (p.h - p.s > .05) p.s = Math.min(p.h - .32, mix(clamp(b.y + (b.pl0 ?? b.pl), p.s - .8, p.s + .9), p.s, j / 4)); } foot();
          if (V.vols.some(v => v.pass && rectSd(v, q.x, q.z) < .6) || V.bars.some(d => Math.hypot(d.x - q.x, d.z - q.z) < d.hw + .5)) continue; const l = Math.hypot(p1.x - p0.x, p1.z - p0.z) || 1, tx = (p1.x - p0.x) / l, tz = (p1.z - p0.z) / l, H1 = Math.min(p0.h - .12, p0.s + .12), hh = (i, k) => V.hash(q.x * 3.1 + i * 7.7, q.z * 2.3 + k * 5.9); let y = p0.lo + .35;
          for (let i = 0; y < H1 - .15; i++) { const h = Math.min(.2 + .2 * hh(i, 1), H1 - y), w = (i % 2 ? .46 : .3) + .1 * hh(i, 2), c = (.6 + .32 * hh(i, 3)) * mix(.6, 1, smooth(0, 1.2, y - p0.lo - .6)), o = bat * (y - p0.lo) / (p0.h - p0.lo) + .165 - .04 * hh(i, 4) - (Math.hypot(q.x - YARDS[1].x, q.z - YARDS[1].z) < 6 ? -.16 : 0), a0 = [q.x + p0.nx * o, q.z + p0.nz * o]; box('stone', w / 2 - .12, y + h / 2, 0, w, h - .004, .3, [c * .96, c, c * .94], (x, yy, z) => [a0[0] + tx * x + p0.nx * z, yy, a0[1] + tz * x + p0.nz * z], .4); y += h; }
        }
        foot(); P.forEach(p => { if (G.bank && G.bank(p)) p.s = p.h; });      // 囍门对面整面是石坎；放在墙头角石之后，免得动了公用随机数
        P.forEach(p => TOPS.push([p.x, p.z, p.h]));
        const bt = (p, y) => (y - p.lo) / (p.h - p.lo) * bat; (G.walls = G.walls || []).push({ P, n, uo, pt, bt });
        surf('stone', n, 4, (u, v) => { const p = at(1 - u), y = mix(p.lo, p.s, v); return pt(p, y, bt(p, y) + .07 * noise(p.x * 3, y * 3 + p.z * 3)); }, (u, v, q) => [uo - at(1 - u).L / 2.2, q[1] / 2.2], (u, v) => { const c = mix(.42, .95, v); return [c * .95, c, c * .94]; });
        surf('stone', n, 1, (u, v) => { const p = at(1 - u); return pt(p, p.s, bt(p, p.s) + v * .14); }, (u, v) => [uo - at(1 - u).L / 2.2, v * .07], [.9, .93, .85]);
        for (const zk of new Set(P.map(p => p.k))) { const sk = SKIN[zk], us = sk.wall === 'stone' ? 2.2 : 3 / (sk.uv || 1), tn = sk.tint;
        surf(sk.wall, n, 3, (u, v) => { const p = at(1 - u), y = mix(p.s, p.h, v); return pt(p, y, bt(p, y) + .06 + .05 * noise(p.x * 1.3, y * 1.6 + p.z)); }, (u, v, q) => [uo - at(1 - u).L / us, q[1] / us], (u, v, q) => { const p = at(1 - u), k = smooth(-.1, 1.0, q[1] - p.s + .8 * noise(q[0] * 1.3, q[2] * 1.3) - .2), m = mix(.34, .95, k) * mix(1, .72, smooth(.75, 1, v)); return [m * .97 * tn[0], m * tn[1], m * mix(.88, .98, k) * tn[2]]; }, undefined, (u, v) => { const i = Math.floor((1 - u) * n); return P[i].k !== zk || P[i].h - P[i].s < .02 && P[Math.min(n, i + 1)].h - P[Math.min(n, i + 1)].s < .02; }); }
        for (const mud of new Set(P.map(p => p.k === 'high'))) surf(mud ? 'earth' : 'stone', n, 1, (u, v) => { const p = at(1 - u); return pt(p, p.h - v * .04, bat + v * p.t); }, (u, v) => [uo - at(1 - u).L / 2.2, v * .2], mud ? [.78, .72, .56] : [.85, .9, .8], undefined, u => (P[Math.min(n - 1, Math.floor((1 - u) * n))].k === 'high') !== mud);
        surf('stone', n, 3, (u, v) => { const p = at(u); return pt(p, mix(p.lo - .5, p.h - .04, v), bat + p.t); }, (u, v, q) => [at(u).L / 2.2, q[1] / 2.2], [.8, .8, .76]);
        for (let i = 0; i < n; i++) {
          const a = P[i], b = P[i + 1], cap = !a.gap && !b.gap && noise(a.x * .3 + 40, a.z * .3) > .48 && i > 1 && i < n - 2 && Math.abs(a.h - b.h) < .1 && a.nx * b.nx + a.nz * b.nz > .97, s = Math.hypot(b.x - a.x, b.z - a.z);
          const cq = cap && !(G.inMark && G.inMark(a.x, a.z)); if (cq) { a.cq = 1; const e = bat - .16, uv = (u, v) => [(b.L - u * s) * .27, v * .1]; quad('tile', pt(b, b.h - .03, e), pt(a, a.h - .03, e), pt(a, a.h + .06, e), pt(b, b.h + .06, e), [.7, .7, .7], ID, uv); quad('tile', pt(a, a.h - .03, e), pt(b, b.h - .03, e), pt(b, b.h - .03, bat + .02), pt(a, a.h - .03, bat + .02), [.5, .5, .5], ID, uv); }
          if (cap) for (const [o0, o1, y0, y1] of !cq ? [] : [[bat - .16, bat + .2, .06, .24], [bat + .2, bat + T + .16, .24, .06]]) quad('tile', pt(b, b.h + y0, o0), pt(a, a.h + y0, o0), pt(a, a.h + y1, o1), pt(b, b.h + y1, o1), [.8, .8, .8], ID, (u, v) => [(b.L - u * s) * .27, v * .22]);
          else if (rnd() < .3 && !a.lid) if (a.gap || b.gap) rr(0, 1), rr(0, 1); else card('grass', a.x + a.nx * .3, a.h - .06, a.z + a.nz * .3, .8, rr(.35, .8), rr(0, 3), [.8, .8, .7]);
          if (rnd() < .05 && !(V.CX.G && Math.hypot(a.x - V.CX.G.at(-V.CX.G.W - 1, .9)[0], a.z - V.CX.G.at(-V.CX.G.W - 1, .9)[1]) < 3.2) && !B.some(o => o.door && Math.hypot(o.x + o.nx * o.d / 2 + o.nz * o.door[0] - a.x, o.z + o.nz * o.d / 2 - o.nx * o.door[0] - a.z) < 1.9)) { const g = Math.atan2(b.z - a.z, b.x - a.x), hh = rr(1, 2.1); surf('vine', 1, 1, (u, v) => [a.x - a.nx * .07 + Math.cos(g) * (u - .5) * 1.5, a.h + .15 - (1 - v) * hh, a.z - a.nz * .07 + Math.sin(g) * (u - .5) * 1.5], (u, v) => [u, v], [.8, .85, .75]); }
        }
      }
    }],
    ['挖地窖、搭阁楼', () => G.depth()],
    ['铺山坡', () => {
      surf('ground', 40, 40, (u, v) => { const x = mix(-320, 320, u), z = mix(280, -360, v); return [x, H(x, z) - 2.5, z]; }, (u, v, q) => [q[0] / 3, q[2] / 3], [.9, .95, .8], undefined, (u, v) => { const x = mix(-320, 320, u), z = mix(280, -360, v); return x > -80 && x < 80 && z > -120 && z < 80; });
      const x0 = -100, x1 = 98, z0 = -140, z1 = 100, g = 1, nx = Math.round((x1 - x0) / g), nz = Math.round((z1 - z0) / g);
      const hy = (x, z) => { const s = laneSd(x, z); const w = smooth(-1.5, -4, z) * .75; let y = s < 1.75 && z < 2.6 ? mix(laneY(x, z) - .17, H(x, z) - .08, smooth(.15 + w, .9 + w, s)) : H(x, z) - .08;   // 地形格 1 米，坡脚离路太近会从路面戳出来
        for (const b of B) if ((b.open || b.kind === 'stage') && rectSd(b, x, z) < .8) y = Math.min(y, b.y - .3); y = G.digRoom(x, z, y); if (s < .7 && G.dit.sd(x, z) < 1.2) y = Math.min(y, laneY(x, z) - .62); if (LANES.exit && s < 1.6 && LANES.exit.S.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1.5)) y = Math.min(y, laneY(x, z) - .35); y = G.dig(x, z, y); return y; };
      G.hy = hy;
      surf('ground', nx, nz, (u, v) => { const x = mix(x0, x1, u), z = mix(z1, z0, v); return [x, hy(x, z), z]; }, (u, v, q) => [q[0] / 3, q[2] / 3], (u, v, q) => { const k = smooth(7, 12, q[2]); return [mix(.9, 1.75, k), mix(.95, 1.6, k), mix(.8, 1.25, k)]; }, undefined, (u, v) => { const x = mix(x0, x1, u), z = mix(z1, z0, v); const L = V.LANDBOX; return L && x > L.x0 + 1 && x < L.x1 - 1 && z > L.z0 && z < L.z1 - 1 || Math.abs(x - 3.9) < 1.1 && z > -.4 && z < 2 || V.B.some(b => b.kind === 'cx' && b.cx !== 'D' && rectSd(b, x, z) < -.75 || b.room && rectSd(b, x, z) < -.45); });
      for (const R of V.B.filter(b => b.open)) { /* 室内地面已单独铺 */ }
      { const s = V.stream; surf('water', 60, 1, (u, v) => { const x = mix(-90, 90, u); return [x, s.y(x), s.z(x) + mix(3.4, -4.6, v)]; }, (u, v) => [u, v], [1, 1, 1]); }
    }],
    ['种树、长草、堆柴', () => {
      const t = YARDS[1], tx = t.x - 1.0, tz = t.z - 1.3; obst.push({ x: tx, z: tz, r: .72 });
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + rr(-.2, .2), c = Math.cos(a), e = Math.sin(a), l = rr(1, 1.5); tube('bark', v3(tx + c * .5, t.h + .08, tz + e * .5), v3(tx + c * .2, t.h + 1.1, tz + e * .2), .19, .26, [.6, .57, .5], 7); tube('bark', v3(tx + c * l, t.h - .06, tz + e * l + .1), v3(tx + c * .45, t.h + .16, tz + e * .45), .05, .2, [.6, .57, .5], 7); }
      branch(v3(tx, t.h - .3, tz), v3(.05, 1, .04), 4.4, .55, 5, [.62, .58, .52]);
      for (let i = 0; i < 26; i++) { const x = rr(-40, 38), z = rr(-92, 3), s = laneSd(x, z); if (s < 2 || B.some(b => rectSd(b, x, z) < .6)) continue; branch(v3(x, H(x, z) - .2, z), v3(rr(-.2, .2), 1, rr(-.2, .2)), rr(2.2, 3.4), rr(.12, .24), 4, [.5, .47, .42]); }
      for (let i = 0; i < 1700; i++) { const x = rr(-84, 82), z = rr(-126, 40), s = laneSd(x, z); if (s < 3.4 || B.some(b => rectSd(b, x, z) < 1)) continue; const h = rr(5.5, 9.5), a = rr(0, 3.14), y = H(x, z) - .3; if (z > .4 && z < 9.5 || V.shrine && Math.hypot(x - V.shrine.x, z - V.shrine.z) < (z > V.shrine.z - 1.2 ? 13 : 4.2)) continue; }   // 只留着这串随机数，竹子改在 land.js 里成丛地长
      let n = 0; while (n < 1500) { const q = S[Math.floor(rnd() * S.length)], a = rr(0, 6.28), d = q.r + rr(-.06, .16), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; n++; if (G.dit.sd(x, z) < .32 || laneSd(x, z) < -.09 || B.some(b => b.open && rectSd(b, x, z) < .5) || V.vols.some(v => v.pass && rectSd(v, x, z) < .1) || V.inSlide(x, z, .3) && rnd() < .75) continue; const h = rr(.14, .42), y = laneY(x, z) - .03, r = rr(0, 3); if (G.inMark && G.inMark(x, z)) continue; card('grass', x, y, z, h * 1.5, h, r, [.75, .85, .65]); card('grass', x, y, z, h * 1.5, h, r + 1.5, [.7, .8, .6]); }
      for (let i = 0; i < 2600; i++) { const x = rr(-50, 48), z = rr(-100, 12), s = laneSd(x, z); if (s < (z > -5 ? .15 : .7) || B.some(b => rectSd(b, x, z) < .1)) continue; const h = rr(.4, 1.3); card('grass', x, G.hy(x, z) - .05, z, h * 1.2, h, rr(0, 3), [.8, .8, .65]); }
      // 井
      const w = YARDS[0], wx = w.x + .75, wz = w.z + .85; obst.push({ x: wx, z: wz, r: .72 });
      surf('stone', 12, 1, (u, v) => { const a = -u * 6.28318; return [wx + Math.cos(a) * .66, w.h + v * .62, wz + Math.sin(a) * .66]; }, (u, v) => [u * 2, v * .3], [1, 1, 1]); surf('pave', 12, 1, (u, v) => { const a = -u * 6.28318, r = mix(.7, .42, v); return [wx + Math.cos(a) * r, w.h + .63, wz + Math.sin(a) * r]; }, (u, v) => [u * 2, v * .2], [1, 1, 1]); surf('dark', 12, 1, (u, v) => { const a = -u * 6.28318, r = mix(.43, 0, v); return [wx + Math.cos(a) * r, w.h + .5, wz + Math.sin(a) * r]; }, (u, v) => [u, v], [1, 1, 1]);
      // 巷边杂物：缸、柴垛、竹篓。只放在足够宽的地方，贴墙
      for (const b of B) {
        if (b.infill || !b.door || b.open || b.kind === 'stage') continue;
        const side = b.door[0] > 0 ? -1 : 1, x = side * (b.w / 2 - .7), p = b.xf(x, 0, b.d / 2 + .3), y = laneY(p[0], p[2]); if (laneSd(p[0], p[2]) > .12 || Math.abs(x - b.door[0]) < 1.1) continue; if (V.inSlide(p[0], p[2], .5) || V.bars.some(d => Math.hypot(d.x - p[0], d.z - p[2]) < d.hw + .7)) continue; if (G.dit.sd(p[0], p[2]) < .5) for (const o of [-.6, -.1, .4]) G.dit.keep.push([p[0] + b.nz * o, p[2] - b.nx * o]); const r = rnd();
        if (r < .3 && Math.hypot(p[0] - V.story.spot.coffin[0], p[2] - V.story.spot.coffin[1]) > 3.2 && laneSd(p[0] - 0, p[2]) > -.3 && b.lane && LANES[b.lane].tier !== 'one') { pot(p[0], y - .02, p[2], .3, .68, [.042, .034, .027]); obst.push({ x: p[0], z: p[2], r: .26 }); if (rnd() < .5) { const q = b.xf(x - side * .6, 0, b.d / 2 + .24); pot(q[0], y - .02, q[2], .2, .42, [.05, .04, .032]); } }
        else if (r >= .3 && r < .66) { const n0 = K.bark.i.length, X = (a, h, c) => b.xf(x + a, h, b.d / 2 + c), yb = y - b.y; for (let j = 0; j < 8; j++) for (let i = 0; i < 7; i++) { const q = X(-.55 + i * .17 + rr(-.03, .03), 0, .3 + rr(-.04, .04)), q0 = X(-.55 + i * .17, 0, -.02), c = rr(.5, 1); tube('bark', v3(q0[0], y + .08 + j * .15, q0[2]), v3(q[0], y + .08 + j * .15 + rr(-.02, .02), q[2]), .075, .075, [c, c * .9, c * .78], 5); { const P = K.bark, m = P.n - 6, a = m * 3, e = P.p, w = [0, 1, 2].map(t => (e[a + t] + e[a + 3 + t] + e[a + 6 + t] + e[a + 9 + t] + e[a + 12 + t]) / 5); surf('bark', 5, 1, (u, v) => { const t = Math.round(u * 5) * 3; return [0, 1, 2].map(z => mix(w[z], e[a + t + z], v)); }, (u, v) => [u, v * .1], [c * 1.25, c * 1.08, c * .85]); } } if (b.zone !== 'high') K.bark.i.length = n0; }   // 柴垛只有高台泥路有
        else if (r < .85) for (let j = 0; j < 4; j++) { const a = b.xf(x + j * .12, 0, b.d / 2 + .32), c = b.xf(x + j * .12 + rr(-.3, .3), 0, b.d / 2 + .06); tube('bark', v3(a[0], y, a[2]), v3(c[0], y + rr(2.4, 3.2), c[2]), .035, .025, [.8, .82, .55], 5); }
      }
      // 横在头顶的晾衣竿与衣服
      for (const [k, s0] of [['main', 33.5], ['main', 46], ['high', 13], ['ditch', 9], ['ditch', 24], ['main', 80], ['clamp', 30], ['high', 34]]) {
        const q = LANES[k].S.find(p => p.s >= s0 - (V.bars.some(d => d.lane === k && Math.abs(d.F && LANES[k].S.reduce((a, b) => Math.hypot(b.x - d.x, b.z - d.z) < Math.hypot(a.x - d.x, a.z - d.z) ? b : a).s - s0) < 1.8) ? 3.2 : 0)); if (!q) continue; const y = Math.max(...LANES[k].S.filter(p => Math.abs(p.s - q.s) < 1).map(p => p.y)) + rr(2.6, 2.9), a = v3(q.x - q.tz * (q.r + .5), y + rr(-.1, .1), q.z + q.tx * (q.r + .5)), b = v3(q.x + q.tz * (q.r + .5), y + .1, q.z - q.tx * (q.r + .5)); tube('bark', a, b, .025, .02, [.9, .9, .6], 5);
        const n = 1 + Math.floor(rnd() * 2); for (let i = 0; i < n; i++) { const f = n > 1 ? .33 + i * .34 : .55, c = a.clone().lerp(b, f), dx = (b.x - a.x), dz = (b.z - a.z), l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, h = rr(.55, .85), w = .27, col = [[.1, .13, .18], [.26, .28, .29], [.15, .18, .2], [.19, .22, .26]][Math.floor(rnd() * 4)];
          const pt = (u, v) => { const wide = w * (v > .72 ? 1.75 : 1 + .12 * (1 - v)); return [c.x + ux * (u * 2 - 1) * wide - uz * .05 * Math.sin(u * 9 + v * 3), c.y + .02 - (1 - v) * h * (Math.abs(u * 2 - 1) > .62 && v < .75 && v > .72 ? .7 : 1), c.z + uz * (u * 2 - 1) * wide + ux * .05 * Math.sin(u * 9 + v * 3)]; };
          surf('cloth', 8, 7, pt, (u, v) => [u, v], (u, v) => { const g = .75 + .35 * Math.sin(u * 11 + v * 2); return col.map(x => x * g); }); }
      }
      // 戏台前的条凳：全部背对戏台，朝着你来的方向
      const y = YARDS[2], kw = K.wood.i.length; for (let r = 0; r < 3; r++) for (const s of [-1, 1]) { const X = y.x + s * 2.1 + rr(-.1, .1), Z = y.z - 2.6 + r * 1.35, a = rr(-.06, .06), f = (px, py, pz) => [X + px * Math.cos(a) + pz * Math.sin(a), y.h + py, Z - px * Math.sin(a) + pz * Math.cos(a)]; box('wood', 0, .46, 0, 1.7, .06, .27, [.8, .66, .54], f); for (const q of [-.7, .7]) { box('wood', q, .22, 0, .07, .46, .22, [.55, .45, .38], f); } } K.wood.i.length = kw;   // 只留着这串随机数，八条凳改在 rooms.js 里画：上山围着喜宴，下山拼成四副
      // 晒谷坪：竹匾还晒着，东西早黑了
      { const g = YARDS[3]; for (const [dx, dz, R] of [[1.3, -.9, .62], [1.5, .6, .55]]) { const cx = g.x + dx, cz = g.z + dz, h = g.h + .62; for (const a of [.5, 2.6, 4.7]) tube('bark', v3(cx + Math.cos(a) * R * .7, g.h - .05, cz + Math.sin(a) * R * .7), v3(cx - Math.cos(a) * .1, h, cz - Math.sin(a) * .1), .03, .025, [.9, .85, .6], 5); surf('prop', 20, 2, (u, v) => { const a = -u * 6.28318, r = R * [0, .93, 1][Math.round((1 - v) * 2)]; return [cx + Math.cos(a) * r, h + [0, .01, .07][Math.round((1 - v) * 2)] + .03, cz + Math.sin(a) * r]; }, (u, v) => [u, v], (u, v) => v > .3 ? [.05, .04, .03] : [.3, .22, .12]); obst.push({ x: cx, z: cz, r: R * .9 }); } }
      // 供销社招牌
      const shop = B.find(b => b.lane === 'main' && b.door && b.z < -9 && b.z > -20 && b.w > 5 && b.id === undefined); if (shop) { shop.id = '供销社'; label('shop', shop.door[0], shop.door[1] + 2.35, shop.d / 2 + (shop.loft ? .16 : .6), 1.9, .38, shop.xf); }
      // 电线：从村口一路吊进去
      let prev = null; const M = LANES.main.S; for (let s = 6; s < 112; s += 12.5) { const q = M.find(p => p.s >= s); if (!q) break; const o = q.r + .1, x = q.x - q.tz * o, z = q.z + q.tx * o, y = q.y + 6.4; if (prev) for (const k of [0, .3]) for (let i = 0; i < 9; i++) { const f = i / 9, e = (i + 1) / 9, P = t => v3(mix(prev[0], x, t) + k, mix(prev[1], y, t) - 3.2 * t * (1 - t) - k * .5, mix(prev[2], z, t)); tube('prop', P(f), P(e), .012, .012, [.05, .05, .05], 3); } prev = [x, y, z]; }
      { const q = M[8]; tube('bark', v3(q.x + 1.6, q.y - .5, q.z), v3(q.x + 1.75, q.y + 6.8, q.z), .14, .1, [.6, .58, .52], 7); }
    }],
    ['添旧痕、点灯', () => G.dress()],
    ['算天光', () => {
      // 遮蔽体素：每格记录 [底, 顶]
      const g = .3, x0 = -46, z0 = -94, nx = 330, nz = 540, bot = new Float32Array(nx * nz).fill(1e3), top = new Float32Array(nx * nz).fill(-1e3);
      const fill = (o, w, zb, zf, fn) => { const R = Math.hypot(w / 2, Math.max(zb, zf)); for (let j = Math.max(0, Math.floor((o.z - R - z0) / g)); j < Math.min(nz, (o.z + R - z0) / g); j++) for (let i = Math.max(0, Math.floor((o.x - R - x0) / g)); i < Math.min(nx, (o.x + R - x0) / g); i++) { const dx = x0 + (i + .5) * g - o.x, dz = z0 + (j + .5) * g - o.z, lx = dx * o.nz - dz * o.nx, lz = dx * o.nx + dz * o.nz; if (Math.abs(lx) < w / 2 && lz < zf && lz > -zb) { const [a, b] = fn(lx, lz), k = j * nx + i; if (a < bot[k]) bot[k] = a; if (b > top[k]) top[k] = b; } } };
      for (const r of G.roofs) fill(r.b, r.w, r.zb, r.zf, () => [r.b.y + r.bot, r.b.y + r.top]);
      for (const b of B) if (b.kind !== 'cx') fill(b, b.w, b.d / 2, b.kind === 'stage' ? -b.d / 2 + 1.4 : b.d / 2, () => [b.open ? b.y + 2.6 : -50, b.y + b.wall]);
      for (const o of OVER) fill(o, o.w, o.d / 2, o.d / 2, () => [o.y - .1, o.y + o.h]);
      for (const s of segs) { const x = (s.a[0] + s.b[0]) / 2 + s.nx * .35, z = (s.a[1] + s.b[1]) / 2 + s.nz * .35, i = Math.floor((x - x0) / g), j = Math.floor((z - z0) / g), k = j * nx + i; if (i > 0 && j > 0 && i < nx && j < nz) { bot[k] = -50; top[k] = Math.max(top[k], laneY(x, z) + 2.2); } }
      if (V.cliff) for (let j = 420; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + .5) * g, z = z0 + (j + .5) * g; if (V.cliff.sd(x, z) < -.8) { const k = j * nx + i; bot[k] = -50; top[k] = V.cliff.top(x, z) - .6; } }
      const dirs = []; for (let a = 0; a < 8; a++) for (const e of [.25, .62, 1.0, 1.35]) dirs.push([Math.cos(a * .7854 + e) * Math.cos(e), Math.sin(e), Math.sin(a * .7854 + e) * Math.cos(e)]);
      G.sky = (x, y, z, n) => {
        let s = 0, w = 0;
        for (const d of dirs) { const c = n ? d[0] * n[0] + d[1] * n[1] + d[2] * n[2] : d[1]; if (c <= .02) continue; const k = c * (.35 + .65 * d[1]); w += k; const hl = Math.hypot(d[0], d[2]), st = Math.min(.42 / hl, 1.4); let hit = false; for (let t = st * .6; t * hl < 7 && t < 9; t += st) { const i = Math.floor((x + d[0] * t - x0) / g), j = Math.floor((z + d[2] * t - z0) / g); if (i < 0 || j < 0 || i >= nx || j >= nz) break; const q = j * nx + i, Y = y + d[1] * t; if (Y > bot[q] && Y < top[q]) { hit = true; break; } } if (!hit) s += k; }
        return w ? s / w : .3;
      };
      // 斜光能不能照到：沿主光方向查体素，三条偏一点的线取平均，边缘就是软的
      const sd0 = [[-.30, .57, -.76], [-.20, .66, -.72], [-.42, .50, -.76]].map(d => { const l = Math.hypot(...d); return d.map(v => v / l); });
      G.sun = (x, y, z) => { let s = 0; for (const d of sd0) { let hit = 0; for (let t = .5; t < 13; t += .33) { const i = Math.floor((x + d[0] * t - x0) / g), j = Math.floor((z + d[2] * t - z0) / g); if (i < 0 || j < 0 || i >= nx || j >= nz) break; const q = j * nx + i, Y = y + d[1] * t; if (Y > bot[q] && Y < top[q]) { hit = 1; break; } } s += hit; } return s / 3; };
      // 埋在土里、朝着地面贴地、压成一条线的小面，从哪儿都看不见：法线和明暗算完以后从索引里拿掉，近处轮廓一点不动
      const HIDE = new Set(['stone', 'pave', 'earth', 'brick', 'cobble', 'bark', 'prop', 'wood', 'plaster', 'ground']), OWN = /^(PATH|WALL|MARK|FORM|DRESS|H\d)/; G.hidden = 0;
      const clip = k => { const kk = k.split('@')[0], b = K[k], P = b.p, I = b.i, A = G.own[k] || []; if (!HIDE.has(kk)) return I; const out = [], A2 = []; let j = 0, w = '';
        for (let i = 0; i < I.length; i += 3) { while (j < A.length && A[j][0] <= i) { w = A[j++][1]; A2.push([out.length, w]); } const p = I[i] * 3, q = I[i + 1] * 3, r = I[i + 2] * 3, ux = P[q] - P[p], uy = P[q + 1] - P[p + 1], uz = P[q + 2] - P[p + 2], vx = P[r] - P[p], vy = P[r + 1] - P[p + 1], vz = P[r + 2] - P[p + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); let gone = l < 2e-7;
          if (!gone && OWN.test(w)) { nx /= l; ny /= l; nz /= l; const x = (P[p] + P[q] + P[r]) / 3, z = (P[p + 2] + P[q + 2] + P[r + 2]) / 3, top = Math.max(P[p + 1], P[q + 1], P[r + 1]);
            const over = d => { const X = x + nx * d, Z = z + nz * d, s = laneSd(X, Z); return V.underSd(X, Z) < .6 || B.some(b => rectSd(b, X, Z) < .02) ? -1e9 : s < .05 ? Math.min(H(X, Z), laneY(X, Z)) : H(X, Z); };
            if (ny < -.8) gone = [p, q, r].every(e => laneSd(P[e], P[e + 2]) > .15) && top < over(0) + .09 && top < over(.1) + .09; else if (Math.abs(ny) < .15) gone = [.03, .2, .5, 1].every(d => top < over(d) - .07); }
          if (gone) G.hidden++; else out.push(I[i], I[i + 1], I[i + 2]); }
        if (G.own[k]) G.own[k] = A2; return out; };
      for (const k in K) {
        const b = K[k], N = b.n, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); geo.setIndex(b.i); geo.computeVertexNormals();
        { const na = geo.attributes.normal.array, ua = geo.attributes.uv.array; for (let i = 0; i < N * 3; i += 3) if (!(na[i] * na[i] + na[i + 1] * na[i + 1] + na[i + 2] * na[i + 2] > 1e-6)) { na[i] = na[i + 2] = 0; na[i + 1] = 1; } for (let i = 0; i < N * 2; i++) if (!Number.isFinite(ua[i])) ua[i] = 0; }      // 压扁的面算不出法线，画到会让整屏变灰；给它朝上的法线
        const kk = k.split('@')[0];
        const nn = geo.attributes.normal.array, c = b.c, e2 = new Float32Array(N * 2), shade = window.__SHADE && new Float32Array(N).fill(1);      // 导出时另记一份遮蔽，网页不留
        if (['dark', 'lit', 'water', 'mirror', 'paper'].includes(kk)) for (let i = 0; i < N; i++) { const x = b.p[i * 3], y = b.p[i * 3 + 1], z = b.p[i * 3 + 2]; e2[i * 2] = /@lamp/.test(k) ? 2 : /@roof/.test(k) ? 3 : G.inside(x, y + .1, z); e2[i * 2 + 1] = Math.max(e2[i * 2], kk === 'dark' ? 1 : G.sun(x, y + .3, z)); }
        if (kk === 'mount') for (let i = 0; i < N; i++) e2[i * 2] = 4;   // 山：雾里另算
        if (!['bamboo', 'leaf', 'lit', 'tv', 'dark', 'water', 'mirror', 'paper', 'gap', 'mount'].includes(kk)) {
          const memo = new Map(), ms = new Map(), mi = new Map(), small = ['prop', 'cloth', 'bark'].includes(kk), indoor = (x, y, z) => { if (!small) return G.indoor(x, y, z); const k = `${Math.round(x / .12)},${Math.round(y / .12)},${Math.round(z / .12)}`; let q = mi.get(k); if (q === undefined) mi.set(k, q = G.indoor(x, y, z)); return q; };   // 小物件顶点密，同一小格共用一次亮度
          for (let i = 0; i < N; i++) {
            const x = b.p[i * 3], y = b.p[i * 3 + 1], z = b.p[i * 3 + 2]; let n = [nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2]], a;
            if (/@(lamp|roof)/.test(k)) { e2[i * 2] = k.includes('@lamp') ? 2 : 3; e2[i * 2 + 1] = 1; continue; }   // 灯点吃一点雾，亮瓦不吃雾
            if (k.endsWith('@cofB')) { e2[i * 2] = .85; e2[i * 2 + 1] = 1; c[i * 3] *= .7; c[i * 3 + 1] *= .7; c[i * 3 + 2] *= .75; continue; }   // 巷边的寿材不吃雾：远看先是一团黑，近了才认得出
            const flat = kk === 'grass' || kk === 'vine' || kk === 'cloth', big = kk === 'tile' || kk === 'prop' || kk === 'bark';
            if (kk === 'ground' && (laneSd(x, z) > 12)) a = 1;
            else if (big) { const key = `${Math.round(x / .6)},${Math.round(y / .6)},${Math.round(z / .6)}`; a = memo.get(key); if (a === undefined) { a = G.sky(x, y + .35, z, null); memo.set(key, a); } }
            else a = flat ? G.sky(x, y + .2, z, null) : G.sky(x + n[0] * .4, y + n[1] * .25, z + n[2] * .4, n);
            a = .25 + .75 * Math.pow(a, .78);
            // 顶点第二通道：[室内程度, 照不到斜光的程度]。室内程度管雾，见 main.js
            const inn = kk === 'tile' ? 0 : flat ? G.inside(x, y, z) : G.inside(x + n[0] * .55, y + n[1] * .25, z + n[2] * .55); e2[i * 2] = inn;
            if (!flat && n[0] * sd0[0][0] + n[1] * sd0[0][1] + n[2] * sd0[0][2] < 0) e2[i * 2 + 1] = 1; else if (big) { const key = `${Math.round(x / .5)},${Math.round(y / .5)},${Math.round(z / .5)}`; let v = ms.get(key); if (v === undefined) ms.set(key, v = G.sun(x, y + .3, z)); e2[i * 2 + 1] = v; } else if (Math.abs(x) < 50 && z < 66 && z > -92) e2[i * 2 + 1] = G.sun(x + n[0] * .35, y + n[1] * .2, z + n[2] * .35);
            if (kk !== 'tile') { const q = indoor(x, y, z); if (q !== null) a = q; if (inn > 0) { const h = G.hall(x, y, z); if (h !== null) a = Math.max(h, q === null ? 0 : q); e2[i * 2 + 1] = Math.max(e2[i * 2 + 1], inn); } } c[i * 3] *= a; c[i * 3 + 1] *= a; c[i * 3 + 2] *= a; if (shade) shade[i] = a;
          }
        }
        geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.setAttribute('aE', new THREE.BufferAttribute(e2, 2)); if (shade) geo.setAttribute('aS', new THREE.BufferAttribute(shade, 1)); geo.setIndex(clip(k)); G.geo = G.geo || {}; G.geo[k] = MATS.uv(kk, geo); b.p = b.u = b.c = b.i = null;
      }
    }],
  ];
  ['PATH', '', 'WALL', '', 'TERRAIN', 'PROP', 'DRESS', ''].forEach((o, i) => { if (!o) return; const f = G.steps[i][1]; G.steps[i][1] = () => { G.owner = o; f(); }; });
}
