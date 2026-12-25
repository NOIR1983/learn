// 布局：先定巷子，再让房子把巷子夹死。坐标 x 向东，z 向北为负，单位米。
const V = {};
{
  let seed = 20431;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
    return mix(mix(hash(xi, yi), hash(xi + 1, yi), u), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
  };

  // ---------- 山坡：75m 纵深抬升约 20m ----------
  const slope = (x, z) => {
    const d = -z;
    let h = 0.265 * Math.max(d, -1) - 0.055 * x + 1.15 * Math.sin(x * 0.10 + d * 0.06) + 0.8 * Math.sin(d * 0.17 + x * 0.05);
    return h - 1.6 * smooth(1, -3, d);
  };
  // 小场地：压平一小块。全村只有这几处能让人“站住”
  const YARDS = [
    { id: 'well', x: 12.5, z: -17, r: 2.5 },
    { id: 'tree', x: -19, z: -42.5, r: 3.0 },
    { id: 'stage', x: 0, z: -72, r: 4.7 },
    { id: 'grain', x: 24.4, z: -33.6, r: 2.9 },
  ];
  YARDS.forEach(y => y.h = slope(y.x, y.z));
  const H = (x, z) => {
    let h = slope(x, z);
    for (const y of YARDS) h = mix(y.h, h, smooth(y.r, y.r + 3.2, Math.hypot(x - y.x, z - y.z)));
    return h;
  };

  // ---------- 巷网：[x, 进深, 半宽] ----------
  const LANES = {
    // 半宽分三档：常走的 1.0~1.2（两人能错身），险路 0.45~0.6（只容一人），开阔处 1.4 以上
    main: { name: '主巷', tier: 'wide', surf: 'cobble', min: 1, pts: [[0.8, -12, 1.4], [0.5, -5, 1.35], [0.1, 2, 1.35], [-.5, 8, 1.2], [-1, 12.8, 1.1], [4, 15.6, 1.15], [8, 16.6, 1.75], [12.5, 17, 1.7], [14.2, 23, 1.05], [8, 27.5, 1.05], [0.2, 28.6, 1.15], [-7.4, 32, 1.6], [-9.2, 38, 1.0], [-3.2, 43, 1.1], [5.2, 45, 1.0], [10, 50.5, 1.45], [7.6, 56.6, 1.0], [.6, 59.5, 1.25], [.2, 65, 1.05], [0, 70, 1.2]] },
    clamp: { name: '夹墙巷', tier: 'one', surf: 'slab', max: .58, pts: [[-1, 12.8, .58], [-8, 13, .5], [-15, 16.5, .56], [-17.2, 23, .48], [-13, 28.5, .56], [-7.4, 32, .58]] },
    high: { name: '高台泥路', tier: 'mid', surf: 'dirt', pts: [[-17.2, 23, .7], [-24, 28, .8], [-25.4, 36, .95], [-19, 42.5, 1.1], [-17, 50, .75], [-10, 55.5, .9], [-4, 58, .8], [.6, 59.5, .9]] },
    link: { name: '梯巷', tier: 'one', surf: 'slab', max: .56, pts: [[-9.2, 38, .55], [-14, 39.6, .48], [-19, 42.5, .56]] },
    ditch: { name: '水圳坡路', tier: 'wide', surf: 'cobble', min: 1, pts: [[14.2, 23, 1.05], [21, 27, 1.15], [23.8, 34, 1.3], [21, 42, 1.1], [16, 47, 1.0], [10, 50.5, 1.1]] },
    dead: { name: '冷饭死巷', tier: 'one', surf: 'dirt', max: .6, pts: [[0.2, 28.6, .6], [2.6, 32.5, .52], [1.2, 36.4, .6]] },
    back: { name: '祠后巷', tier: 'one', surf: 'dirt', max: .58, pts: [[7.6, 56.6, .55], [14.5, 60.5, .56], [13.4, 67, .5], [6.5, 71, .58], [3.5, 72, .58]] },
  };
  const S = [];            // 可走采样点 {x,z,r,y,lane,tx,tz,s}
  for (const k in LANES) {
    let p = LANES[k].pts.map(q => q.slice());
    for (let it = 0; it < 1; it++) {
      const o = [p[0]];
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1], c = f => a.map((v, j) => mix(v, b[j], f));
        o.push(c(.22), c(.78));
      }
      o.push(p[p.length - 1]); p = o;
    }
    const L = LANES[k]; L.S = []; let acc = 0;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / .4));
      for (let j = 0; j < n + (i === p.length - 2 ? 1 : 0); j++) {
        const f = j / n, x = mix(a[0], b[0], f), z = -mix(a[1], b[1], f), s = acc + len * f;
        const q = { x, z, lane: k, s, r: clamp(mix(a[2], b[2], f) * (.93 + .16 * noise(s * .35, k.length * 7)), L.min || 0, L.max || 9), y: H(x, z), tx: (b[0] - a[0]) / len, tz: -(b[1] - a[1]) / len };
        L.S.push(q); S.push(q);
      }
      acc += len;
    }
    L.len = acc;
  }
  for (const y of YARDS) S.push({ x: y.x, z: y.z, r: y.r, y: y.h, yard: y.id, tx: 1, tz: 0 });

  const rects = [];        // 可走矩形（进屋）
  const obst = [];         // 圆形障碍
  const rectSd = (R, x, z) => {
    const dx = x - R.x, dz = z - R.z, lx = Math.abs(dx * R.nz - dz * R.nx) - R.w / 2, lz = Math.abs(dx * R.nx + dz * R.nz) - R.d / 2;
    return Math.hypot(Math.max(lx, 0), Math.max(lz, 0)) + Math.min(0, Math.max(lx, lz));
  };
  const laneSd = (x, z) => { let m = 1e9; for (const q of S) { const d = Math.hypot(x - q.x, z - q.z) - q.r; if (d < m) m = d; } return m; };
  const walkSd = (x, z) => {
    let m = laneSd(x, z);
    for (const R of rects) m = Math.min(m, rectSd(R, x, z));
    return m;
  };
  const laneY = (x, z) => {
    let w = 0, y = 0;
    for (const q of S) { const d = Math.max(0, Math.hypot(x - q.x, z - q.z) - (q.yard ? q.r : 0)), k = 1 / (d * d + .02) ** 2; w += k; y += k * q.y; }
    return y / w;
  };
  const walkY = (x, z) => { for (const R of rects) if (R.y !== undefined && rectSd(R, x, z) < 0) return R.ramp ? R.ramp(z) : R.y; return laneY(x, z); };

  // ---------- 房屋 ----------
  const B = [];
  const corners = (b, g = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
    const lx = i * (b.w / 2 + g), lz = j * (b.d / 2 + g); return [b.x + b.nz * lx + b.nx * lz, b.z - b.nx * lx + b.nz * lz];
  });
  const hit = (a, b, sh) => {
    const A = corners(a, -sh), C = corners(b, -sh);
    for (const [ux, uz] of [[a.nx, a.nz], [a.nz, -a.nx], [b.nx, b.nz], [b.nz, -b.nx]]) {
      const pa = A.map(c => c[0] * ux + c[1] * uz), pb = C.map(c => c[0] * ux + c[1] * uz);
      if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false;
    }
    return true;
  };
  const clearLane = (b, gap = .05) => S.every(q => Math.abs(q.x - b.x) + Math.abs(q.z - b.z) > 14 || rectSd(b, q.x, q.z) >= q.r + gap);
  const free = (b, sh = .13) => B.every(o => Math.abs(o.x - b.x) + Math.abs(o.z - b.z) > 16 || !hit(o, b, sh));
  const put = (b) => {
    const c = corners(b); b.seed = rnd() * 100;
    b.lo = Math.min(...c.map(p => H(p[0], p[1]))) - .9;
    // 门前巷面高度：房子的一切高度都以人站的位置为准
    const fx = b.x + b.nx * (b.d / 2 + .5), fz = b.z + b.nz * (b.d / 2 + .5);
    b.y = b.infill ? H(b.x, b.z) : laneY(fx, fz);
    b.uphill = H(b.x, b.z) - b.y;
    B.push(b); return b;
  };
  const face = (x, z, nx, nz, w, d, o = {}) => ({ x, z, nx, nz, w, d, ...o });

  // 手摆的几栋：戏台、死巷尽头的冷饭屋
  const STAGE = put(face(0, -72 - 4.75 - 2.9, 0, 1, 8.4, 5.6, { kind: 'stage', wall: 5.2 }));
  {
    const f = STAGE.z + 2.8, y = STAGE.y; V.stage = { x: 0, z: f - 1.5, eye: y + 1.26 + 1.6 };
    rects.push({ x: 0, z: f - 1.95, nx: 0, nz: 1, w: 8, d: 4, y: y + 1.26 }, { x: 0, z: f + .6, nx: 0, nz: 1, w: 1.9, d: 3, y: 0, ramp: z => y + clamp((1.45 - z + f) / 1.35, 0, 1) * 1.26 });
    obst.push({ x: .1, z: STAGE.z - .6, r: .5 });
  }
  {
    const e = LANES.dead.S[LANES.dead.S.length - 1], l = Math.hypot(e.tx, e.tz), nx = -e.tx / l, nz = -e.tz / l, d = 4.6;
    const cx = e.x - nx * (e.r + .2 + d / 2), cz = e.z - nz * (e.r + .2 + d / 2);
    const h = put(face(cx, cz, nx, nz, 5.6, d, { kind: 'rice', wall: 3.5, open: true, id: '冷饭屋' }));
    h.y = e.y + .1;
    rects.push({ x: cx, z: cz, nx, nz, w: 4.6, d: 3.6, y: h.y }, { x: cx + nx * d / 2, z: cz + nz * d / 2, nx, nz, w: .75, d: 1.6, y: h.y });
  }
  // 过街楼：骑在巷子上，净高 2.2m
  const OVER = [['main', 27.6], ['main', 66], ['main', 103], ['clamp', 17]].map(([k, s]) => {
    const q = LANES[k].S.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a);
    let y = -1e9; LANES[k].S.forEach(p => { if (Math.abs(p.s - q.s) < 2.3) y = Math.max(y, p.y); });
    return { x: q.x, z: q.z, nx: q.tx, nz: q.tz, w: q.r * 2 + 1.5, d: 3.9, y: y + 2.2, h: 2.3, seed: s, r: q.r };
  });

  // 沿巷两侧贴着排，山墙挨山墙
  for (const k of ['main', 'clamp', 'high', 'ditch', 'link', 'back', 'dead']) {
    const L = LANES[k];
    for (const side of [1, -1]) {
      let s = k === 'main' ? 13.2 : .5;
      while (s < L.len - 1) {
        let ok = null;
        for (let t = 0; t < 26 && !ok; t++) {
          const w = mix(rr(5.6, 8.6), rr(3, 4.2), t / 26), m = s + w / 2;
          const q = L.S.reduce((a, b) => Math.abs(b.s - m) < Math.abs(a.s - m) ? b : a);
          const a = Math.atan2(q.tx, q.tz) + rr(-.09, .09), px = Math.cos(a) * side, pz = -Math.sin(a) * side;
          const d = rr(3.9, 6.2) * (t > 14 ? .75 : 1);
          for (let off = .1 + rnd() * .22; off < 1; off += .16) {
            const o = q.r + off + d / 2, b = face(q.x + px * o, q.z + pz * o, -px, -pz, w, d);
            if (clearLane(b) && free(b)) { ok = b; break; }
          }
        }
        if (ok) { ok.lane = k; put(ok); s += ok.w * .97; } else s += .5;
      }
    }
  }
  // 背后见缝插针：披屋、猪圈、柴房，朝向跟着最近的房子转
  for (let i = 0; i < 5200; i++) {
    const x = rr(-37, 34), z = -rr(4, 84), sd = laneSd(x, z);
    if (sd < 1.2 || sd > 8.5) continue;
    let n = B[0], m = 1e9; for (const o of B) { const d = Math.hypot(o.x - x, o.z - z); if (d < m) { m = d; n = o; } }
    const a = Math.atan2(n.nx, n.nz) + (rnd() < .5 ? 0 : Math.PI / 2) + rr(-.08, .08), g = 1 - i / 5200 * .5;
    const b = face(x, z, Math.sin(a), Math.cos(a), rr(3, 7.4) * g + .8, rr(2.6, 5.2) * g + .6, { infill: true });
    if (clearLane(b, .25) && free(b, .16)) put(b);
  }
  // 定层高与外观
  let tall = null;
  for (const b of B) {
    if (b.kind) continue;
    const u = rnd();
    if (b.infill) { b.wall = b.w * b.d < 14 ? rr(2.1, 3) : rr(3, 5.6); b.kind = b.w * b.d < 14 ? 'shed' : 'earth'; if (u > .86) b.kind = 'plaster'; continue; }
    b.wall = b.uphill > .45 ? rr(4.6, 6.7) : rr(3.0, 5.0);
    b.kind = u < .46 ? 'earth' : u < .74 ? 'plaster' : u < .86 ? 'stone' : 'wood';
    b.loft = b.wall > 4.5 && b.w > 4.4 && rnd() < .55;
    if (!tall && b.lane === 'main' && b.z < -40 && b.w > 5.2) tall = b;
  }
  // 北端回望：戏台以南的视锥里，屋脊一律压到视线以下，越远的越低
  V.inView = (x, z) => z > -69 && z < -26 && Math.abs(x) < 3.5 + (z + 72) * .42;
  if (tall && Math.abs(tall.x) < 6) { const t = B.filter(b => b.lane === 'main' && b.w > 4.6 && b.z < -30 && b.z > -56 && Math.abs(b.x) > 6)[0]; if (t) tall = t; }
  for (const b of B) if (b !== tall && b.kind !== 'stage' && V.inView(b.x, b.z)) { const m = V.stage.eye - b.y - .33 * b.d - .5 - .05 * (b.z + 77); if (m < b.wall) { b.wall = Math.max(2.35, m); if (b.wall < 4.5) b.loft = false; } }
  if (tall) { tall.wall = 8.6; tall.kind = 'plaster'; tall.loft = false; tall.id = '旅店'; }

  // 檐口净高：凡是檐子会伸到人头上的地方，抬到 2.25m 以上
  for (const b of B) { if (b.kind === 'stage') continue; let y = -1e9; for (const q of S) if (rectSd(b, q.x, q.z) < q.r + .9) y = Math.max(y, q.y); if (y > -1e8) b.wall = Math.max(b.wall, y + 2.25 + .55 - b.y); }

  // ---------- 围墙：可走区边界上凡是没被房子挡住的地方，全部砌死 ----------
  const segs = [];
  {
    const x0 = -34, x1 = 32, z0 = -84, z1 = 8, g = .4, nx = Math.round((x1 - x0) / g), nz = Math.round((z1 - z0) / g), f = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) f.push(laneSd(x0 + i * g, z0 + j * g) - .1);
    const at = (i, j) => f[j * (nx + 1) + i];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], p = [];
      for (let e = 0; e < 4; e++) {
        const a = P[e], b = P[(e + 1) % 4], va = at(...a), vb = at(...b);
        if ((va < 0) !== (vb < 0)) { const t = va / (va - vb); p.push([x0 + mix(a[0], b[0], t) * g, z0 + mix(a[1], b[1], t) * g]); }
      }
      for (let e = 0; e + 1 < p.length; e += 2) {
        const [a, b] = [p[e], p[e + 1]], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        if (mz > .6 || B.some(o => rectSd(o, mx, mz) < (o.kind === 'stage' ? 1.3 : .34))) continue;
        // 朝外法线
        let nX = laneSd(mx + .1, mz) - laneSd(mx - .1, mz), nZ = laneSd(mx, mz + .1) - laneSd(mx, mz - .1); const l = Math.hypot(nX, nZ) || 1; nX /= l; nZ /= l;
        const swap = (b[0] - a[0]) * nZ - (b[1] - a[1]) * nX < 0;
        segs.push({ a: swap ? b : a, b: swap ? a : b, nx: nX, nz: nZ });
      }
    }
  }

  // 坡度超过 23% 才砌台阶，其余是卵石坡、泥路、石板坡
  const laneAt = (k, s) => { const Q = LANES[k].S; let j = Q.findIndex(q => q.s >= s); if (j < 0) j = Q.length - 1; const b = Q[j], a = Q[Math.max(0, j - 1)], f = b.s > a.s ? clamp((s - a.s) / (b.s - a.s), 0, 1) : 1, o = {}; for (const c of ['x', 'z', 'r', 'y', 'tx', 'tz']) o[c] = mix(a[c], b[c], f); return o; };
  const isStair = (k, s) => { const L = LANES[k].len, a = laneAt(k, clamp(s - 1.3, 0, L)), b = laneAt(k, clamp(s + 1.3, 0, L)); return Math.abs(b.y - a.y) / Math.max(.5, Math.min(s, 1.3) + Math.min(L - s, 1.3)) > .23; };
  V.surfaces = () => { const o = { stair: 0 }; for (const k in LANES) for (let s = 0; s < LANES[k].len; s += .25) { const t = isStair(k, s) ? 'stair' : LANES[k].surf; o[t] = (o[t] || 0) + .25; } return o; };

  Object.assign(V, { laneAt, isStair, rnd, rr, clamp, mix, smooth, hash, noise, H, YARDS, LANES, S, B, OVER, segs, rects, obst, rectSd, laneSd, walkSd, laneY, walkY, corners });

  V.metrics = () => {
    const ds = [], mx = [], med = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
    const main = LANES.main.S.filter(q => q.s > 12);
    main.filter((q, i) => i % 5 === 0).forEach(q => {
      let m = 0;
      for (let a = 0; a < 72; a++) { let t = .3; const c = Math.cos(a * Math.PI / 36), s = Math.sin(a * Math.PI / 36); while (t < 60 && laneSd(q.x + c * t, q.z + s * t) < .12) t += .25; ds.push(t); m = Math.max(m, t); }
      mx.push(m);
    });
    const area = B.reduce((s, b) => s + b.w * b.d, 0), all = B.flatMap(b => corners(b)), xs = all.map(c => c[0]), zs = all.map(c => c[1]);
    let inn = 0, cov = 0;
    // 与 v7 同口径：房屋外扩 3m 加街巷外扩 3m 为聚落范围
    for (let x = -42; x < 42; x += .5) for (let z = -92; z < 5; z += .5) { let m = 1e9; for (const b of B) m = Math.min(m, rectSd(b, x, z)); if (m < 3 || laneSd(x, z) < 3) { inn++; if (m < 0) cov++; } }
    return { n: B.length, area, bb: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], cover: cov / inn, sight: med(ds), far: med(mx), farMax: Math.max(...mx), width: main.reduce((s, q) => s + q.r * 2, 0) / main.length, one: (() => { const one = Object.values(LANES).filter(l => l.tier === 'one'); return one.reduce((s, l) => s + l.len, 0); })(), oneW: (() => { const o = S.filter(q => q.lane && LANES[q.lane].tier === 'one').map(q => q.r * 2); return [Math.min(...o), Math.max(...o)]; })(), wideW: (() => { const o = S.filter(q => q.lane && LANES[q.lane].tier === 'wide').map(q => q.r * 2).sort((a, b) => a - b); return [o[0], o[o.length >> 1], o[o.length - 1]]; })(), rise: V.laneY(0, -70) - V.laneY(.5, -1), total: Object.values(LANES).reduce((s, l) => s + l.len, 0), main: LANES.main.len };
  };
}
if (typeof module !== 'undefined') module.exports = V;
