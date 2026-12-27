// 布局：先定巷子，再让房子把巷子夹死。坐标 x 向东，z 向北为负，单位米。
const V = {};
{
  let seed = 20431;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  V.quiet = f => { const s = seed; f(); seed = s; };      // 里面怎么用 rnd 都不影响外面，村里的摆设不会错位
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
  let south = null;        // 溪对岸的地形，等村里全部排完才接上，村里的随机数和高度一点不动
  const H = (x, z) => {
    if (south && z > 0) return south(x, z);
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
    gate: { name: '院门巷', tier: 'one', surf: 'slab', max: .62, pts: [[17.2, 24.9, .6], [15.7, 28.4, .56], [14.6, 30.9, .58]] },
    hole: { name: '墙洞', tier: 'one', surf: 'dirt', max: .5, pts: [[2.2, 33.7, .5], [4.8, 34.8, .5]] },
  };
  const S = [];            // 可走采样点 {x,z,r,y,lane,tx,tz,s}
  const mkLane = k => {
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
  };
  for (const k in LANES) mkLane(k);
  for (const y of YARDS) S.push({ x: y.x, z: y.z, r: y.r, y: y.h, yard: y.id, tx: 1, tz: 0 });

  const rects = [];        // 可走矩形（进屋）
  const obst = [];         // 圆形障碍
  const rectSd = (R, x, z) => {
    const dx = x - R.x, dz = z - R.z, lx = Math.abs(dx * R.nz - dz * R.nx) - R.w / 2, lz = Math.abs(dx * R.nx + dz * R.nz) - R.d / 2;
    return Math.hypot(Math.max(lx, 0), Math.max(lz, 0)) + Math.min(0, Math.max(lx, lz));
  };
  const laneSd = (x, z) => { let m = 1e9; for (const q of S) { if (Math.abs(x - q.x) - q.r > m || Math.abs(z - q.z) - q.r > m) continue; const d = Math.hypot(x - q.x, z - q.z) - q.r; if (d < m) m = d; } return m; };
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
  const walkY = (x, z) => { if (z > 8 && V.approach && V.approach.sd(x, z) < 0) return V.approach.y(x, z); for (const R of rects) if (R.y !== undefined && rectSd(R, x, z) < 0) return R.ramp ? R.ramp(z) : R.y; return laneY(x, z); };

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
  const clearVol = b => vols.every(v => rectSd(v, b.x, b.z) > 9 || !hit(v, b, .05) && !hit(b, v, .05));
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
    rects.push({ x: 0, z: f - 1.95, nx: 0, nz: 1, w: 8, d: 4, y: y + 1.26 }, { x: 0, z: f + .6, nx: 0, nz: 1, w: 3.1, d: 3, y: 0, ramp: z => y + clamp((1.8 - z + f) / 1.35, 0, 1) * 1.26 });
    obst.push({ x: .1, z: STAGE.z - .6, r: .5 });
  }
  {
    const e = LANES.dead.S[LANES.dead.S.length - 1], l = Math.hypot(e.tx, e.tz), nx = -e.tx / l, nz = -e.tz / l, d = 4.6;
    const cx = e.x - nx * (e.r + .2 + d / 2), cz = e.z - nz * (e.r + .2 + d / 2);
    const h = put(face(cx, cz, nx, nz, 5.6, d, { kind: 'rice', wall: 3.5, open: true, id: '冷饭屋' }));
    h.y = e.y + .1;
    rects.push({ x: cx, z: cz, nx, nz, w: 4.6, d: 3.6, y: h.y }, { x: cx + nx * d / 2, z: cz + nz * d / 2, nx, nz, w: 1.0, d: 1.7, y: h.y });
  }
  // ---------- 立体骨架：三座能穿的大屋、一条跨街阁道、一套地下 ----------
  // 体积 vol = 一块可站的地面。同一平面位置可以叠好几层，靠高度区分
  const vols = [], doors = [], bars = [], links = [], under = [], CX = {};
  const frame = (x, d, deg) => { const a = deg * Math.PI / 180, nx = Math.sin(a), nz = Math.cos(a); return { x, z: -d, nx, nz, at: (lx, lz) => [x + nz * lx + nx * lz, -d - nx * lx + nz * lz] }; };
  // 局部矩形 -> 体积。y0 在 lz0 端，y1 在 lz1 端；axis 'x' 时沿 lx 起坡
  const vol = (F, x0, x1, z0, z1, y0, y1 = y0, o = {}) => { const [x, z] = F.at((x0 + x1) / 2, (z0 + z1) / 2), ax = o.axis === 'x', v = { x, z, nx: ax ? F.nz : F.nx, nz: ax ? -F.nx : F.nz, w: ax ? z1 - z0 : x1 - x0, d: ax ? x1 - x0 : z1 - z0, y0, y1, ease: .3, h: 2.6, ...o }; vols.push(v); return v; };
  const volY = (v, x, z) => { if (v.y0 === v.y1) return v.y0; const lz = (x - v.x) * v.nx + (z - v.z) * v.nz; return mix(v.y0, v.y1, clamp((lz + v.d / 2 - v.ease) / (v.d - 2 * v.ease), 0, 1)); };
  const reserve = (F, x0, x1, z0, z1, id) => { const [x, z] = F.at((x0 + x1) / 2, (z0 + z1) / 2); const b = put(face(x, z, F.nx, F.nz, x1 - x0, z1 - z0, { kind: 'cx', wall: 3, cx: id })); return b; };
  // 门：side 表示从局部哪一侧能打开（+1 为 v 的 +z 侧）。没开之前体积不可走
  const door = (id, name, v, side, o = {}) => { const D = { id, name, open: false, side, v, ...o }; v.door = D; doors.push(D); return D; };
  {
    // 酒坊：夹墙巷进，上到主巷出；底下是酒窖，顶上接跨街阁道
    const A = CX.A = { ...frame(-4.5, 21.1, 3), L0: 5.0, L1: 8.2, L2: 11.8, C: 1.2 };
    reserve(A, -5.5, 5.5, -5.9, 5.9, 'A');
    const hole = [[3.2, 4.6, .4, 5.2]], hA = [[3.9, 5.1, -5.2, -.6]];
    vol(A, -5.5, 5.5, 0, 5.9, A.L0, A.L0, { cover: 1, holes: hole });
    vol(A, -5.5, 0, -5.9, 0, A.L0, A.L0, { h: 9 });                                         // 后天井
    vol(A, -3.6, -2.2, -.9, .9, A.L0, A.L0, { cover: 1 });
    vol(A, -1.2, 0.05, -5.3, -.2, A.L1, A.L0, { ease: .5, h: 9, stair: 1 });                    // 天井楼梯
    vol(A, -1.2, 1.2, -5.85, -4.75, A.L1, A.L1);
    vol(A, 0, 5.5, -5.9, 0, A.L1, A.L1, { cover: 1 }); vol(A, 1.6, 2.7, -.9, .9, A.L1, A.L1, { cover: 1 }); vol(A, -5.5, 5.5, 0, 5.9, A.L1, A.L1, { cover: 1 });
    vol(A, 3.9, 5.1, -5.6, -.2, A.L2, A.L1, { ease: .5, h: 6, stair: 1, cover: 1 });
    vol(A, 0, 5.5, -5.9, 0, A.L2, A.L2, { cover: 1, holes: hA });
    { const p = A.at(0, 8.2), y = laneY(p[0], p[1]); vol(A, -.62, .62, 5.2, 8.6, A.L0, y, { ease: .9, pass: 1 }); }
    { const p = A.at(2.6, -8.1), y = laneY(p[0], p[1]); door('酒坊上门', '酒坊上门', vol(A, 2.0, 3.2, -8.5, -5.2, y, A.L1, { ease: .9, pass: 1 }), 1, { F: A, lx: 2.6, lz: -5.9, y: A.L1 }); }
    // 地下
    const U = (F, x0, x1, z0, z1, y0, y1, h, o = {}) => { const [x, z] = F.at((x0 + x1) / 2, (z0 + z1) / 2); under.push({ x, z, nx: F.nx, nz: F.nz, w: x1 - x0, d: z1 - z0, y0, y1, ease: .4, h, ...o }); };
    const P = (pts, r, h) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .3); for (let j = 0; j <= n; j++) under.push({ c: 1, x: mix(a[0], b[0], j / n), z: -mix(a[1], b[1], j / n), r, y0: mix(a[2], b[2], j / n), h }); } };
    U(A, -5.1, 4.9, -5.3, .9, A.C, A.C, 2.95, { name: '酒窖' });
    U(A, 3.3, 4.5, -.3, 5.88, A.C, A.L0, 2.4, { shaft: A.L0, stair: 1, ease: .8 });
    const T = CX.T = { ...frame(5, 20, 14) }; U(T, -3.1, 3.1, -2.5, 2.5, -.1, -.1, 3.6, { name: '蓄水池' });
    P([[13.25, 16.15, .1], [10.4, 18.2, 0], [7, 19.4, -.1]], .62, 1.85); P([[-1, 22.4, A.C], [.2, 22.2, A.C - .1], [2.6, 20.8, -.1]], .6, 1.9);
    P([[4.4, 18.6, -.1], [3.7, 14, -.3], [4.4, 9, -.6], [3.9, 3.5, -1.0], [3.9, -1.7, -1.4]], .62, 1.75);
    under.push({ c: 1, x: 13.25, z: -16.15, r: 1.0, y0: .1, h: 3.2, name: '井底' });
    links.push({ id: '井', a: [12.45, YARDS[0].h, -17.15], b: [12.7, .1, -16.6], up: '爬上井口', down: '下井' });
    const bank = [[3.9, -1.2, -1.36], [3.6, -2.4, -1.75], [2.4, -3.3, -2.2], [1.1, -3.6, laneY(.6, 3.6)]]; CX.bank = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) CX.bank.push({ x: mix(bank[i][0], bank[i + 1][0], j / 6), z: -mix(bank[i][1], bank[i + 1][1], j / 6), r: .7, y: mix(bank[i][2], bank[i + 1][2], j / 6) }); 
    CX.grate = { id: '排水口铁栅', name: '排水口铁栅', open: false, side: -1, x: 3.9, z: 1.3, F: frame(3.9, -1.3, 0), lx: 0, lz: 0, y: -1.38, grate: 1 }; doors.push(CX.grate);

    // 叠院大屋：水圳巷进，三层绕天井，顶层开门就是上面那条主巷
    const q = LANES.gate.S[LANES.gate.S.length - 1], C = CX.C = { ...frame(9.75, 37.6, 36), L0: q.y + .1 }; C.L2 = laneY(...C.at(0, -9)) + .05; C.L1 = (C.L0 + C.L2) / 2;
    reserve(C, -5, 5, -7.5, 7.5, 'C');
    vol(C, -5, 5, 2, 7.5, C.L0, C.L0, { cover: 1 }); vol(C, -5, 5, -2.5, 2, C.L0, C.L0, { h: 9 }); vol(C, -1.5, 1.5, 1, 3, C.L0, C.L0, { cover: 1 });
    vol(C, -.62, .62, 6.8, 8.8, C.L0, q.y, { ease: .5, pass: 1 });
    vol(C, 2.3, 3.5, -3.3, 2.2, C.L1, C.L0, { ease: .85, h: 9, stair: 1 });
    vol(C, -5, -3.6, -3.1, 2.7, C.L1, C.L1, { h: 5 }); vol(C, 3.6, 5, -3.1, 2.7, C.L1, C.L1, { h: 5 }); vol(C, -5, 5, 2, 7.5, C.L1, C.L1, { cover: 1 }); vol(C, -5, 5, -7.5, -2.5, C.L1, C.L1, { cover: 1, holes: [[-5.2, -3.3, -7.7, -3.75]] }); vol(C, 2.3, 3.5, -3.6, -2.2, C.L1, C.L1);
    vol(C, -4.8, -3.6, -7.1, -2.75, C.L2, C.L1, { ease: .45, h: 5.5, stair: 1, cover: 1 }); vol(C, -5, 5, -7.5, -2.5, C.L2, C.L2, { cover: 1, holes: [[-4.9, -3.5, -6.6, -2.6]] });
    { const p = C.at(0, -9.2), y = laneY(p[0], p[1]); door('大屋顶门', '大屋顶层的门', vol(C, -.62, .62, -9.5, -6.8, y, C.L2, { ease: .7, pass: 1 }), 1, { F: C, lx: 0, lz: -7.5, y: C.L2, flip: 1 }); }
    { const y = LANES.hole.S[LANES.hole.S.length - 1].y; door('墙洞门', '墙洞后的柜门', vol(C, -6.3, -4.2, -1.2, 0, y, C.L1, { axis: 'x', ease: .6, pass: 1 }), 1, { F: C, lx: -5, lz: -.6, y: C.L1, axis: 'x' }); }

    // 跨街阁道：从酒坊阁楼踩着主巷头顶过去
    const D = CX.D = { ...frame(-4, 36.2, 0), L: A.L2 }; reserve(D, -2, 2, -2.6, 2.6, 'D');
    const s = A.at(1.1, -5.9); CX.bx = s[0]; CX.gap = [s[0] + 4 + .1, s[0] + 4 + .85, 4.95, 6.85]; vol(D, s[0] + 4 - .8, s[0] + 4 + .8, 1.9, -s[1] < 0 ? 0 : s[1] + 36.2 + .8, D.L, D.L, { cover: 1, bridge: 1, holes: [[CX.gap[0] - .24, 9, CX.gap[2] - .2, CX.gap[3] + .2]] }); vol(D, -2, 2, -2.6, 2.6, D.L, D.L, { cover: 1 });
    { const y = laneY(-8.3, -37.7); door('阁楼侧门', '阁楼侧门', vol(D, -4.2, -1.4, -2.1, -.9, y, D.L, { axis: 'x', ease: .55, pass: 1 }), 1, { F: D, lx: -2, lz: -1.5, y: D.L, axis: 'x' }); }
  }
  const uSd1 = (u, x, z) => u.c ? Math.hypot(x - u.x, z - u.z) - u.r : rectSd(u, x, z);
  const underSd = (x, z) => { let m = 1e9; for (const u of under) { const s = uSd1(u, x, z); if (s < m) m = s; } return m; };
  const underAt = (x, z, k = 'y') => { let w = 0, y = 0, a = 1; for (const u of under) { const s = uSd1(u, x, z); if (s > 2.5) continue; const g = Math.exp(-7 * s) * (u.stair ? 40 : 1); w += g; y += g * (k === 'y' ? (u.c ? u.y0 : volY(u, x, z)) : u.h); } return w ? y / w : 0; };
  // 横在巷子上的门：门垛那截永远不通，门洞那截开了才通。厚度大于一步，不会一脚跨过去
  const barAt = (x, z, y) => { for (const d of bars) { const F = d.F, dx = x - F.x, dz = z - F.z, lz = dx * F.nx + dz * F.nz; const lx = Math.abs(dx * F.nz - dz * F.nx), side = lx > d.ow - .1; if (Math.abs(lz) > (d.big && side ? .56 : d.t) || Math.abs(y - d.y) > 2) continue; if (d.big && (d.open || lx > d.hw || Math.abs(lz) > d.t) && lx > d.ow - .24 && vols.some(v => v.door && v.room !== undefined && rectSd(v, x, z) < 0)) continue;      // 垛子贴着卫生所的门洞，门洞里照走；隘门关着时仍按门扇挡，免得从门洞绕过去
      if (lx < d.hw + (d.big ? .3 : 0) && (!d.open || lx > d.ow - .24)) return true;      // 大隘门两边的砖垛有六十公分厚，按厚的挡，免得人钻进墙里
     } return false; };
  const inHole = (v, x, z) => v.out && rectSd(v.out, x, z) < .24 || v.holes && v.holes.some(h => { const lx = (x - v.x) * v.nz - (z - v.z) * v.nx + v.hx, lz = (x - v.x) * v.nx + (z - v.z) * v.nz + v.hz; return lx > h[0] && lx < h[1] && lz > h[2] && lz < h[3]; });
  const fixHoles = () => { for (const v of vols) if (v.holes && v.hx === undefined) { const F = Object.values(CX).find(f => f.at && Math.abs(f.nx - v.nx) < 1e-9 && Math.hypot(f.x - v.x, f.z - v.z) < 9); const dx = v.x - F.x, dz = v.z - F.z; v.hx = dx * F.nz - dz * F.nx; v.hz = dx * F.nx + dz * F.nz; } }; fixHoles();
  const ramps = vols.filter(v => v.stair);          // 楼梯底下太矮的地方不让钻
  // 在 (x,z)、当前脚高 y 附近能站到哪：取迈得上去的最高一层；站不住返回 null
  const buckets = new Map(), near = (x, z) => { const i = Math.floor(x / 2), j = Math.floor(z / 2), k = i * 1000 + j; let b = buckets.get(k); if (!b) { b = S.filter(q => !q.south && Math.hypot(q.x - i * 2 - 1, q.z - j * 2 - 1) < q.r + 2.2); buckets.set(k, b); } return b; };
  // 分两步：layersAt 列出此处所有可能的层（只跟位置有关，检查脚本会缓存它），pickLayer 再按脚高和门、物件的状态挑一层
  const layersAt = (x, z, m = .24) => {
    const o = [], t = (h, v, g) => o.push({ h, v, g });
    { const L = near(x, z); let sd = 9, w = 0, yy = 0; for (const q of L) { const d = Math.hypot(x - q.x, z - q.z); if (d - q.r < sd) sd = d - q.r; const e = Math.max(0, q.yard ? d - q.r : d), k = 1 / (e * e + .02) ** 2; w += k; yy += k * q.y; } if (sd < -m && !rects.some(R => R.ramp && rectSd(R, x, z) < m - .06 && R.ramp(z) > yy / w + .5)) t(yy / w); }
    if (z > 1.5 && V.approach) { const s = V.approach.sd(x, z); if (s < -m) t(V.approach.y(x, z)); }
    for (const R of rects) if (rectSd(R, x, z) < -m && (!R.clip || R.clip(x, z) > m)) t(R.ramp ? R.ramp(z) : R.y);
    for (const v of vols) if (Math.abs(x - v.x) + Math.abs(z - v.z) < 14 && rectSd(v, x, z) < -m && !inHole(v, x, z)) { const f = volY(v, x, z); if (v.stair || !ramps.some(q => { if (rectSd(q, x, z) > .1) return false; const c = volY(q, x, z) - f; return c > .5 && c < 1.95; })) t(f, v); }
    if (z < 1.9 && underSd(x, z) < -m) t(underAt(x, z), 0, z >= 1.05);
    if (z > .7 && z < 6) for (const q of CX.bank) if (Math.hypot(x - q.x, z - q.z) < q.r - m) t(q.y, 0, z <= 1.55);
    return o;
  };
  const pickLayer = (L, x, z, y, up = .5, dn = .75) => {
    let b = null; for (const { h, v, g } of L) if (h <= y + up && h >= y - dn && (b === null || h > b) && !(v && (v.off || v.door && !v.door.open)) && !(g && !CX.grate.open)) b = h;
    return b !== null && barAt(x, z, b) ? null : b;
  };
  const floorAt = (x, z, y, m = .24, up, dn) => pickLayer(layersAt(x, z, m), x, z, y, up, dn);

  // 过街楼：骑在巷子上，净高 2.2m
  const OVER = [['main', 27.6], ['main', 103], ['clamp', 17]].map(([k, s]) => {
    const q = LANES[k].S.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a);
    let y = -1e9; LANES[k].S.forEach(p => { if (Math.abs(p.s - q.s) < 2.3) y = Math.max(y, p.y); });
    return { x: q.x, z: q.z, nx: q.tx, nz: q.tz, w: q.r * 2 + 1.5, d: 3.9, y: y + 2.2, h: 2.3, seed: s, r: q.r };
  });

  // 沿巷两侧贴着排，山墙挨山墙
  for (const k of ['main', 'clamp', 'high', 'ditch', 'link', 'back', 'dead', 'gate']) {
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
            if (clearLane(b) && free(b) && clearVol(b)) { ok = b; break; }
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
    if (clearLane(b, .25) && free(b, .16) && clearVol(b)) put(b);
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
  for (const b of B) if (b !== tall && b.kind !== 'stage' && b.kind !== 'cx' && V.inView(b.x, b.z)) { const m = V.stage.eye - b.y - .33 * b.d - .5 - .05 * (b.z + 77); if (m < b.wall) { b.wall = Math.max(2.35, m); if (b.wall < 4.5) b.loft = false; } }
  if (tall) { tall.wall = 8.6; tall.kind = 'plaster'; tall.loft = false; tall.id = '旅店'; }

  // 檐口净高：凡是檐子会伸到人头上的地方，抬到 2.25m 以上
  for (const b of B) { if (b.kind === 'stage' || b.kind === 'cx') continue; let y = -1e9; for (const q of S) if (rectSd(b, q.x, q.z) < q.r + .9) y = Math.max(y, q.y); if (y > -1e8) b.wall = Math.max(b.wall, y + 2.25 + .55 - b.y); }

  // ---------- 第二遍结构：隘门、塌方、过街楼上层、戏台退场线 ----------
  // 必须排在摆房子之后：前面的随机数一个都不能多用，否则全村重排
  const slides = [];
  {
    const near = (k, s) => LANES[k].S.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a), nudge = (x, z, f) => { const b = B.reduce((a, o) => Math.hypot(o.x - x, o.z - z) < Math.hypot(a.x - x, a.z - z) ? o : a); f(b); return b; };
    // 院门巷放宽：大屋是首次上行的正路之一，不能只容一人
    LANES.gate.tier = 'mid'; for (const q of LANES.gate.S) q.r = Math.max(q.r, .75 + .02 * Math.sin(q.s * 2));

    // 戏台退场线：入相门 → 台后 → 夹道 → 祠堂 → 祠后巷
    const sy = STAGE.y + 1.26, Q = CX.S = { ...frame(0, -STAGE.z, 0), L: sy };
    vol(Q, 1.85, 2.95, -2.1, -.6, sy, sy); vol(Q, -4.15, 4.15, -2.8, -1.4, sy, sy, { cover: 1 }); vol(Q, 3.6, 5.3, -2.72, -1.5, sy, sy, { h: 2.1 });
    const h = nudge(12.95, -71.26, b => { b.kind = 'cx'; b.cx = 'G'; b.id = '祠堂'; }), K = CX.G = { ...frame(h.x, -h.z, Math.atan2(h.nx, h.nz) * 180 / Math.PI), W: h.w / 2, D: h.d / 2, L: 17.5 };
    nudge(7.62, -73.6, b => { B.splice(B.indexOf(b), 1); });                          // 让出祠堂口，推开大门直对戏台坪
    nudge(9.82, -78.89, b => { b.x += 4.2; b.z -= 1.2; b.wall = 1.9; b.loft = false; });     // 往东退、压低，社坛上才看得过去
    nudge(2.6, -84, b => { while (rectSd(STAGE, b.x, b.z) < 9 && (hit(b, STAGE, -.1) && hit(STAGE, b, -.1))) b.z -= .1; });
    const e = K.at(-2.9, -K.D - .75);
    LANES.exit = { name: '台后夹道', tier: 'one', surf: 'dirt', max: .6, pts: [[4.87, 82.1, .58], [4.87, 79.6, .56], [5.35, 77.7, .54], [7.6, 76.2, .56], [9.6, 76.0, .56], [11.1, 76.75, .56], [e[0], -e[1], .6]] }; mkLane('exit');
    for (const q of LANES.exit.S) q.y = mix(sy, K.L + .12, smooth(.9, LANES.exit.len - .5, q.s) * .35 + .65 * clamp((q.s - .9) / (LANES.exit.len - 1.4), 0, 1));
    vol(K, -K.W, K.W, -K.D, K.D, K.L, K.L, { cover: 1 });
    vol(K, -3.5, -2.3, -K.D - .9, -K.D + .45, K.L + .12, K.L, { ease: .3, pass: 1 });
    // 大门开在朝戏台坪的山墙上：门一推开，正对条凳
    { const lz = .9, a = K.at(-K.W - 1.25, lz - .1), Y = YARDS[2]; LANES.court = { name: '祠堂口', tier: 'mid', surf: 'slab', pts: [[a[0], -a[1], 1.1], [6.4, 73.8, 1.35], [4.0, 73.8, 1.5]] }; mkLane('court'); for (const q of LANES.court.S) q.y = mix(K.L - .05, Y.h, smooth(.6, LANES.court.len - .9, q.s));
      door('祠堂大门', '祠堂大门', vol(K, -K.W - 1.15, -K.W + .5, lz - .62, lz + .62, K.L - .05, K.L, { axis: 'x', ease: .3, pass: 1 }), 1, { F: K, lx: -K.W, lz, y: K.L, axis: 'x', flip: 1 }); }
    // 社坛：台后死路接一条陡石阶上去，全村最高处。绳的另一头拴在坛前木桩上
    { const h = CX.H = { ...frame(8.6, 88.5, 0), R: 2, L: 24.3 }; V.shrine = { x: h.x, z: h.z, y: h.L, half: 2, post: [h.x - .9, h.z + 1.45, h.L] };
      LANES.altar = { name: '社坛石阶', tier: 'one', surf: 'slab', min: .65, max: .65, pts: [[4.87, 82.1, .65], [4.8, 84.6, .65], [4.85, 87.5, .65], [5.5, 89.0, .65], [7.1, 89.3, .65]] }; mkLane('altar'); for (const q of LANES.altar.S) q.y = mix(sy, h.L, clamp((q.s - .45) / (LANES.altar.len - 1.5), 0, 1));
      vol(h, -2, 2, -2, 2, h.L, h.L); obst.push({ x: h.x + .55, z: h.z - .75, y: h.L, r: .62 }, { x: h.x + 1.45, z: h.z - 1.35, y: h.L, r: .3 }, { x: V.shrine.post[0], z: V.shrine.post[1], y: h.L, r: .12 }); }

    // 横巷的门。side +1 表示从巷子 s 增大的那一侧开，0 表示两侧都能开
    const bar = (id, name, k, s, side, o = {}) => { const q = near(k, s), y = q.y; if (o.flat) for (const p of LANES[k].S) p.y = mix(y, p.y, smooth(.75, 2.4, Math.abs(p.s - q.s))); const D = { id, name, open: false, side, F: frame(q.x, -q.z, Math.atan2(q.tx, q.tz) * 180 / Math.PI), lx: 0, lz: 0, x: q.x, z: q.z, y, t: .2, ow: q.r, hw: q.r + .45, lane: k, bar: 1, ...o }; doors.push(D); bars.push(D); return D; };
    bar('主巷隘门', '隘门', 'main', 71, 1, { ow: 1.2, flat: 1, big: 1 }); bar('水圳隘门', '隘门', 'ditch', 24.2, 1, { ow: .85, flat: 1, big: 1 });
    bar('祠后巷下门', '下柴门', 'back', 2.3, 1); bar('祠后巷坪门', '坪边门', 'back', 18.7, 0);

    // 过街楼上层：骑在主巷上，从酒坊二层下三级进来，活板跳回巷子
    const o = OVER[0], E = CX.E = { ...frame(o.x, -o.z, Math.atan2(o.nx, o.nz) * 180 / Math.PI), L: 7.64, x0: -1.55, x1: 1.2, D: 1.95 }, A = CX.A, a = B.find(b => b.cx === 'A');
    nudge(3.6, -10.53, b => { b.x += .55; b.z += .1; });
    vol(E, E.x0, 2.3, -E.D, E.D, E.L, E.L, { cover: 1, out: a, holes: [[E.x1 - .24, 9, -.2, 9], [-.62, .96, .9, 1.71]] });
    // 吊梯与闸板同一根轴：闸落梯落，闸起梯收成楼板。hatch 是收起时的那块板，ladder 是放下时的陡梯
    E.hole = [-.62, .96, .9, 1.71]; { const s = E.at(.75, 1.3), y = laneY(...s); E.hatch = vol(E, -.86, 1.2, .66, 1.95, E.L, E.L, { cover: 1, tag: 'hatch' }); E.ladder = vol(E, -1.0, 1.1, .66, 1.95, E.L, y, { axis: 'x', ease: .3, h: 9, tag: 'ladder', tilt: 1 }); E.foot = y; }
    vol(A, 4.15, 5.35, 5.2, 7.15, A.L1, E.L, { ease: .5, h: 2, bridge: 1 });
    { const c = E.at((E.x0 + E.x1) / 2, 0); Object.assign(o, { x: c[0], z: c[1], w: E.x1 - E.x0, y: E.L - .17, h: 2.6, cx: 'E' }); }
    // 一块闸板管两层：升着，楼面隔断、街面通；落下，楼面通、街面封死。两条横杆互为反面，永远只有一条挡着
    { const p = E.at(0, .2), g = E.gate = { ...frame(p[0], -p[1], Math.atan2(E.nx, E.nz) * 180 / Math.PI), lz: .2, x0: -1.25, x1: 1.1, h: 2.3, lo: laneY(p[0], p[1]), hi: E.L - .14, handles: [[1.02, -.95, 0], [1.02, 2.35, 0], [.86, -.3, 1], [-1.36, .62, 1]].map(([lx, lz, u]) => { const q = E.at(lx, lz); return { lx, lz, x: q[0], z: q[1], fy: u ? E.L : laneY(...E.at(0, lz)), y: (u ? E.L : laneY(...E.at(0, lz))) + 1.15 }; }) }; for (const up of [1, 0]) bars.push({ id: up ? '闸板楼面' : '闸板街面', slab: 1, F: g, lx: 0, lz: 0, x: g.x, z: g.z, y: up ? E.L : g.lo, t: .2, ow: up ? 1.4 : near('main', 27.8).r, hw: up ? 1.9 : near('main', 27.8).r + .45, lane: 'main', get open() { return (V.story.gate === 'up') !== !!up; } }); }
    // 大屋堂屋：三米大口装着六扇屏门，走西侧小门
    { const C = CX.C, m = vols.find(v => v.w === 3 && v.d === 2 && Math.hypot(v.x - C.at(0, 2)[0], v.z - C.at(0, 2)[1]) < .1); vols.splice(vols.indexOf(m), 1); vol(C, -3.55, -2.45, 1, 3, C.L0, C.L0, { cover: 1 }); }
    // 冷饭屋让出东北角：东墙就是大屋的西墙，顺着大屋的方向斜过去
    { const C = CX.C, b = B.find(b => b.kind === 'rice'), side = (x, z) => -5.18 - ((x - C.x) * C.nz - (z - C.z) * C.nx), w = (x, z) => side(b.x + b.nz * x + b.nx * z, b.z - b.nx * x + b.nz * z), o = w(0, 0), kx = w(1, 0) - o, kz = w(0, 1) - o; b.east = z => -(o + kz * z) / kx; rects.find(R => R.x === b.x && R.z === b.z).clip = side; CX.R = { ...frame(b.x, -b.z, Math.atan2(b.nx, b.nz) * 180 / Math.PI), L: b.y, table: [.05, -.5], tv: [-1.75, -1.72] };
      const t = CX.R.at(...CX.R.table), dx = t[0] - C.x, dz = t[1] - C.z, T = [dx * C.nz - dz * C.nx, b.y + .78, dx * C.nx + dz * C.nz], e = [-4.87, 13.05, -6.0]; const k = .31 / (e[0] - T[0]); CX.eye = { a: e, b: [-5.18, e[1] + (T[1] - e[1]) * k, e[2] + (T[2] - e[2]) * k], w: .15, h: .19 };
      // 门槛那块原来和屋里差 13 厘米接不上，人走不进去：往里接长
      const r = rects.find(R => R.w === 1 && R.d === 1.7 && R.y === b.y); r.d = 2.4; r.x -= r.nx * .1; r.z -= r.nz * .1; }     // 墙眼：斜着凿穿，正对饭桌
    E.trap = [-.9, -1.25]; const u = E.at(...E.trap), w = E.at(-.62, -1.25); links.push({ id: '活板', oneway: 1, a: [u[0], E.L, u[1]], b: [w[0], laneY(...w), w[1]], down: '掀开活板跳下去' });
    fixHoles();
  }

  // ---------- 围墙：可走区边界上凡是没被房子挡住的地方，全部砌死 ----------
  const segs = [];
  {
    const x0 = -34, x1 = 32, z0 = -98, z1 = 8, g = .4, nx = Math.round((x1 - x0) / g), nz = Math.round((z1 - z0) / g), f = [];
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
        if (mz > .6 || CX.H && rectSd({ ...CX.H, w: 4, d: 4 }, mx, mz) < .55 || vols.some(v => !v.bridge && !v.stair && Math.min(v.w, v.d) < 1.3 && rectSd(v, mx, mz) < .02) || CX.bank.some(q => Math.hypot(mx - q.x, mz - q.z) < q.r) || B.some(o => rectSd(o, mx, mz) < (o.kind === 'stage' ? mz > -77 ? 1.3 : .64 : .34))) continue;
        // 朝外法线
        let nX = laneSd(mx + .1, mz) - laneSd(mx - .1, mz), nZ = laneSd(mx, mz + .1) - laneSd(mx, mz - .1); const l = Math.hypot(nX, nZ) || 1; nX /= l; nZ /= l;
        const swap = (b[0] - a[0]) * nZ - (b[1] - a[1]) * nX < 0;
        segs.push({ a: swap ? b : a, b: swap ? a : b, nx: nX, nz: nZ });
      }
    }
  }

  // ---------- 三户：上山必经，门板后来会被拆走，剩一个 0.8 米深的凹室 ----------
  // x,z,y 是门槛中心（门板所在的面），nx,nz 朝巷子；w,h 门洞净宽高；depth 凹室深
  const homes = [[-4.17, -9.35], [5.35, -30.77], [-3.13, -62.52]].map(([x, z]) => {
    const b = B.reduce((a, o) => Math.hypot(o.x - x, o.z - z) < Math.hypot(a.x - x, a.z - z) ? o : a), m = b.w / 2 - .95, D = b.d / 2, P = (lx, lz) => [b.x + b.nz * lx + b.nx * lz, b.z - b.nx * lx + b.nz * lz]; let dx = 0, bs = -1e9;
    for (let i = -8; i <= 8; i++) { const l = clamp(i * .25, -m, m), p = P(l, D + .45); let n = 9; for (const q of segs) n = Math.min(n, Math.hypot((q.a[0] + q.b[0]) / 2 - p[0], (q.a[1] + q.b[1]) / 2 - p[1])); const s = Math.min(n, 1.3) - .04 * Math.abs(i) - .8 * Math.max(0, laneSd(...p)); if (s > bs) { bs = s; dx = l; } }
    const o = P(dx, D + .21), f = P(dx, D + .5), y = laneY(...f) + .06; b.loft = false; b.home = { dx, dy: y - b.y, w: 1.1, h: 1.98 };
    return { x: o[0], z: o[1], y, nx: b.nx, nz: b.nz, w: 1.1, h: 1.98, depth: .8, dx, b };
  });
  homes.forEach((q, i) => { const F = { ...frame(q.x, -q.z, Math.atan2(q.nx, q.nz) * 180 / Math.PI) }; q.at = F.at; q.v = vol(F, -.6, .6, -.95, .75, q.y, q.y - .06, { ease: .6, tag: 'niche' }); });
  // 条凳四排两列，前后两条一对，门板顺着人躺的方向搁上去。三对有板，离进场口最近那对空着
  const Yd = YARDS[2], fan = [[-3.6, -72.72, 4.31], [1.53, -72.82, 1.86], [-2.68, -74.33, 4.89], [3.3, -73.9, 3.75]].map(([x, z, g]) => ({ x, z, ux: Math.sin(g), uz: Math.cos(g) })),      // 四副凳从祠堂大门里看出去错成一把扇子，前一副不挡后一副，一眼数得出条数；左右两边当中让出两米多
    benches = [[0, 1], [1, 1], [0, -1], [1, -1], [2, 1], [3, 1], [2, -1], [3, -1]].map(([i, e]) => { const f = fan[i]; return [f.x + f.ux * .6 * e, f.z + f.uz * .6 * e, Math.atan2(-f.ux, -f.uz)]; }),
    boards = [{ x: 4.4, z: Yd.z - 3.02, a: 0 }, ...[fan[2], fan[0]].map(f => ({ x: f.x, z: f.z, ux: f.ux, uz: f.uz, a: Math.atan2(f.ux, -f.uz) }))].map(q => ({ ...q, y: Yd.h + .5 })), bare = { x: fan[3].x, z: fan[3].z, y: Yd.h + .5 };
  boards.forEach((q, i) => { for (const o of [-.5, 0, .5]) obst.push({ x: q.x + (i ? q.ux : 1) * o, z: q.z + (i ? q.uz : 0) * o, y: Yd.h, r: .3, tag: 'doorBench' + (i + 1) }); });

  benches.forEach(([x, z, a], i) => { for (const o of [-.3, 0, .3]) obst.push({ x: x + o * Math.cos(a), z: z - o * Math.sin(a), y: Yd.h, r: .3, tag: i === 5 || i === 7 ? 'benchEmpty' : 'benchRow' }); });
  // 上山时的喜宴：两张八仙桌左右分开压在进坪的正前方，中间让出两米直通台口。同样这八条凳，各四条。moved 是唯一动过的位子，正对来路
  const feast = { y: Yd.h, tables: [-1, 1].map(s => ({ x: Yd.x + s * 1.92, z: Yd.z + 1.35 })), w: .96, h: .78, off: .71, bl: 1.12, moved: { table: 1, side: [0, -1], k: -1 } };
  for (const t of feast.tables) { obst.push({ x: t.x, z: t.z, y: Yd.h, r: .5, tag: 'feast' }); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const o of [-.4, -.2, 0, .2, .4]) obst.push({ x: t.x + a * feast.off + b * o, z: t.z + b * feast.off + a * o, y: Yd.h, r: .16, tag: 'feast' }); }

  // 塌方：半边巷子被塌下来的土石占掉。墙还按原宽度砌（所以排在围墙后面），能走的一条压到最窄。side 为塌的那边，+1 是行进方向右手
  for (const [id, k, c, flat, ease, r, side, hh] of [['丧路', 'high', 33.6, .7, 1.7, .375, 1, 1.75], ['塌坎', 'high', 20.4, .6, 1.4, .62, -1, 1.5]]) {
    // 可走范围是一串圆的并集：压到这么窄，原来 0.4 米一个的采样会断成珠子，先加密
    const Q = LANES[k].S; for (let i = Q.length - 1; i > 0; i--) if (Math.abs(Q[i].s - c) < flat + ease) for (let j = 4; j > 0; j--) { const n = { ...Q[i] }; for (const v of ['x', 'z', 's', 'r', 'y']) n[v] = mix(Q[i - 1][v], Q[i][v], j / 5); Q.splice(i, 0, n); S.push(n); }
    const L = LANES[k].S.filter(q => Math.abs(q.s - c) < flat + ease), o = { id, side, h: hh, L: [] };
    for (const q of L) { const f = 1 - smooth(flat, flat + ease, Math.abs(q.s - c)), r1 = Math.min(q.r, mix(q.r, r, f)), d = q.r - r1; o.L.push({ x: q.x, z: q.z, tx: q.tx, tz: q.tz, y: q.y, r0: q.r, in: q.r - 2 * d, f }); q.x += q.tz * d * side; q.z -= q.tx * d * side; q.r = r1; }
    slides.push(o);
  }

  const inSlide = (x, z, g = 0) => slides.some(o => o.L.some(q => q.f > .02 && Math.hypot(x - q.x, z - q.z) < q.r0 + g));

  // 坡度超过 23% 才砌台阶，其余是卵石坡、泥路、石板坡
  const laneAt = (k, s) => { const Q = LANES[k].S; let j = Q.findIndex(q => q.s >= s); if (j < 0) j = Q.length - 1; const b = Q[j], a = Q[Math.max(0, j - 1)], f = b.s > a.s ? clamp((s - a.s) / (b.s - a.s), 0, 1) : 1, o = {}; for (const c of ['x', 'z', 'r', 'y', 'tx', 'tz']) o[c] = mix(a[c], b[c], f); return o; };
  const isStair = (k, s) => { const L = LANES[k].len, a = laneAt(k, clamp(s - 1.3, 0, L)), b = laneAt(k, clamp(s + 1.3, 0, L)); return Math.abs(b.y - a.y) / Math.max(.5, Math.min(s, 1.3) + Math.min(L - s, 1.3)) > .23; };
  V.surfaces = () => { const o = { stair: 0 }; for (const k in LANES) for (let s = 0; s < LANES[k].len; s += .25) { const t = isStair(k, s) ? 'stair' : LANES[k].surf; o[t] = (o[t] || 0) + .25; } return o; };

  // ---------- 剧情状态：全在这一个对象里 ----------
  // 墙和路不动，只换物件。旗标由玩家行为置位；物件只在看不见的时候换
  const cof = LANES.main.S.reduce((a, b) => Math.hypot(b.x - 1.8, b.z + 44.2) < Math.hypot(a.x - 1.8, a.z + 44.2) ? b : a);
  const mid = (F, x, z, y) => [...F.at(x, z), y], ROOM = { 冷饭屋: ['冷饭屋', mid(CX.R, 0, 0, CX.R.L + 4)], A: ['酒坊', mid(CX.A, 0, 0, CX.A.L2 + 3)], C: ['叠院', mid(CX.C, 0, 0, CX.C.L2 + 3)], G: ['祠堂', mid(CX.G, 0, 0, CX.G.L + 4)] };
  const onTop = P => rectSd({ ...CX.H, w: 4, d: 4 }, P.x, P.z) < -.2 && P.y > CX.H.L + .5;
  const story = {
    top: false, stage: false, shrine: false, let: false, watch: 0, ev: 0, order: null, gate: 'up',             // 开过顶门、上过戏台、到过社坛、闸板
    now: { coffin: 'attic', doors: 'home', rope: 'taut', car: 'park', bench: 'court', feast: 'set', lit: false },   // car 车停在哪，bench 空条凳在哪，lit 车灯
            // 眼下摆出来的样子
    seen: new Set(),                                                 // 进过的屋：冷饭屋、酒坊、叠院、祠堂
    lit: new Set(),                                                  // 已经亮起瓦的屋
    rooms: ROOM, homes, boards, bare, benches, feast,                                    // 三户；三块门板在条凳上的位置；空着的那对；八条凳
    segs: new Map(),                                                 // 绳子分段：序号 → { at:[x,z,y]…, slack }
    // ---------- 灯的规则 ----------
    // 四个阶段：上山 / 到过戏台（天要黑了，有人在身后点了灯）/ 松绳 / 下山。lampPlan 是一张死表，种子固定，重开复位，导出后 C# 照做
    // houses：不挂在绳上的灯。上山时全村只有囍屋、冷饭屋、17、43、44 透光（后三盏跟着红白状态走）。下山时绳灯只剩过街楼、井坪两盏坏的，村口全黑
    houses: { 冷饭: { on: [1, 1, 0] }, 戏台: { on: [0, 1, 0] }, 旅店: { on: [0, 1, 0] }, 酒窖: { on: [1, 1, 0] }, 从未: { on: [0, 0, 0] } },
    house: (k, p) => { const g = story.houses[k]; if (p) g.at = p; story.tags['house' + k] ??= () => !!g.lit; g.lit = !!g.on[0]; return 'house' + k; },
    lampPlan: () => { if (story.plan) return story.plan;
      const R = (i, k, a, b) => +(a + (b - a) * hash(i * 7.31 + k * 3.7, k * 11.9 + 2.3)).toFixed(2), L = [...story.segs].filter(([, g]) => g.lamp), used = new Set(); if (!L.length) return { day: [], dusk: [], off: {}, end: 11, quiet: 2, flick: {}, near: 8 }; const near = (s, keep) => { const q = laneAt('main', s), d = g => Math.hypot(g.lamp[0] - q.x, g.lamp[2] - q.z), c = L.filter(([i]) => keep || !used.has(i)).reduce((a, b) => d(b[1]) < d(a[1]) ? b : a)[0]; used.add(c); return c; };
      const day = [42.5, 51, 65.6, 105.5].map(s => near(s)), dusk = [...day, ...[17.5, 27.4, 30.3, 24.6, 79, 101.5, 117.3].map(s => near(s))], bad = [['过街楼', 27.4], ['井坪', 42.5]].map(([n, s]) => [n, near(s, 1)]);
      // 松绳：先后打乱，间隔 .2～1.6 秒；有的直接灭，有的闪两下再灭，有的灭了又亮一次才彻底灭。每次明暗至少隔 .2 秒
      const S = dusk.slice().sort((a, b) => hash(+a * 3.7, 5.1) - hash(+b * 3.7, 5.1)), off = {}; let t = 1.2; S.forEach((i, n) => { const m = n % 3 === 1 ? 1 : n % 3 === 2 ? 2 : 0, e = [t]; if (m === 1) for (let j = 0; j < 4; j++) e.push(+(e[e.length - 1] + R(n * 5 + j, 1, .22, .34)).toFixed(2)); if (m === 2) { e.push(+(t + R(n, 2, .7, 1.4)).toFixed(2)); e.push(+(e[1] + R(n, 3, .35, .9)).toFixed(2)); } off[i] = e; t = +(m === 1 ? e[4] + R(n, 4, .2, .5) : t + R(n, 4, .2, 1.6)).toFixed(2); });
      const end = Math.max(...Object.values(off).flat()), flick = Object.fromEntries(bad.map(([n, i], k) => [i, { name: n, t: Array.from({ length: 13 }, (_, j) => [R(j * 3 + k * 50, 6, 2, 6), R(j * 3 + k * 50, 7, 1, 4)]) }]));
      // off：绳落以后第几秒起灭、亮、灭…（单数次灭，双数次亮）；flick：[亮几秒, 灭几秒] 循环；near 米内走近过、再移开视线就永远灭了
      return story.plan = { day, dusk, off, end, quiet: 2, flick, near: 8, houses: Object.fromEntries(Object.entries(story.houses).map(([k, g]) => [k, g.on])), last: 'lampLast' }; },
    lampTick: (P, h) => { const p = story.lampPlan(), n = story.now, ph = n.rope === 'slack' ? 2 : story.stage ? 1 : 0; let c = 0; const set = (g, v) => { if (!!g.lit !== !!v) { g.lit = !!v; c = 1; } };
      story.lt += P.dt || 0; for (const g of Object.values(story.houses)) if (g.at && !!g.lit !== !!g.on[ph] && (!story.tags || h(g.at))) set(g, g.on[ph]);
      for (const [i, g] of story.segs) { if (!g.lamp) continue; const l = [g.lamp[0], g.lamp[2], g.lamp[1]];
        if (ph === 1 && !story.let && p.dusk.includes(i) && !g.lit && !onTop(P) && h(l)) set(g, 1);
        if (story.let && story.ev <= p.end + .1) { if (p.off[i]) { let v = g.at0 ??= g.lit; for (const t of p.off[i]) if (story.ev >= t) v = !v; const was = g.lit; set(g, g.at0 && v); if (was && !g.lit && story.ev >= p.end) story.snuff = 1; } continue; }
        if (ph < 2) continue; const f = p.flick[i]; if (!f || g.dead) { if (g.lit && (story.let || h(l))) set(g, 0); continue; }
        const d = Math.hypot(l[0] - P.x, l[1] - P.z, l[2] - P.y), away = (-Math.sin(P.yaw) * (l[0] - P.x) - Math.cos(P.yaw) * (l[1] - P.z)) / (Math.hypot(l[0] - P.x, l[1] - P.z) || 1) < .3 || h(l);
        if (g.t0 === undefined) { if (!onTop(P) && h(l)) g.t0 = story.lt; continue; } if (d < p.near) g.near = 1; if (g.near && away) { g.dead = 1; if (g.lit && d < 14) story.snuff = 1; set(g, 0); continue; }
        let t = (story.lt - g.t0) % f.t.reduce((a, q) => a + q[0] + q[1], 0), v = 0; for (const [a, b] of f.t) { if (t < a) { v = 1; break; } t -= a; if (t < b) break; t -= b; } if (g.lit && !v && d < 12) story.snuff = 1; set(g, v); } return c; },
    lampSet: k => { const p = story.lampPlan(); story.lt = 0; for (const [i, g] of story.segs) { delete g.at0; delete g.t0; g.near = g.dead = 0; g.lit = k < 2 ? p.day.includes(i) : k < 3 ? p.dusk.includes(i) : false; if (k > 2 && p.flick[i]) g.t0 = 0; } for (const g of Object.values(story.houses)) g.lit = !!g.on[Math.max(0, k - 1)]; },
    lt: 0,
    // 乙登记一段绳（连同它那盏灯）：at 是这一段上的若干点，全都看不见才换。登记后可用标签 ropeTaut序号 ropeSlack序号 lampUp序号
    addRope: (i, ...at) => { const g = { at, slack: story.now.rope === 'slack', lit: false }; story.segs.set(String(i), g); story.tags['ropeTaut' + i] = () => !g.slack; story.tags['lampUp' + i] = () => g.lit; story.tags['ropeSlack' + i] = () => g.slack; },
    tags: {
      ropeTaut: () => story.now.rope === 'taut', ropeSlack: () => story.now.rope === 'slack', lampUp: () => story.now.rope === 'taut', lampLast: () => true,   // lampLast 是红囍门前那盏，始终亮
      ...Object.fromEntries([1, 2, 3].flatMap(i => [['doorHome' + i, () => story.now.doors === 'home'], ['doorBench' + i, () => story.now.doors === 'bench']])),
      carPark: () => story.now.car === 'park', carLook: () => story.now.car === 'look', feast: () => story.now.feast === 'set', benchRow: () => story.now.feast === 'gone', benchEmpty: () => story.now.feast === 'gone' && story.now.bench === 'court', benchCar: () => story.now.bench === 'car', carLit: () => story.now.lit,
      ...Object.fromEntries(Object.values(ROOM).map(([n]) => ['roof' + n, () => story.lit.has(n)])),
    },
    spot: {
      attic: [...CX.C.at(2.6, -5), CX.C.L2 + 1], topdoor: [...CX.C.at(0, -7.5), CX.C.L2 + 1], coffin: [cof.x - cof.tz * .56, cof.z + cof.tx * .56, cof.y + .8],
      home1: [homes[0].x, homes[0].z, homes[0].y + 1], home2: [homes[1].x, homes[1].z, homes[1].y + 1], home3: [homes[2].x, homes[2].z, homes[2].y + 1], feast1: [feast.tables[0].x, feast.tables[0].z, Yd.h + .6], feast2: [feast.tables[1].x, feast.tables[1].z, Yd.h + .6], bench1: [benches[0][0], benches[0][1], Yd.h + .5], bench2: [benches[1][0], benches[1][1], Yd.h + .5], wreath: [Yd.x - 4.5, Yd.z + .1, Yd.h + .8], ...Object.fromEntries(boards.map((q, i) => ['board' + (i + 1), [q.x, q.z, q.y]])),
    },
    vis: t => { const n = story.now, o = { cofA: n.coffin === 'attic', cofB: n.coffin === 'lane', drag: n.coffin === 'lane', eyeD: !story.top, eyeL: story.top }; return t in o ? o[t] : !!story.tags[t]?.(); },
    // 关着大门站在祠堂里：外头什么都看不见
    shut: P => rectSd({ ...CX.G, w: CX.G.W * 2, d: CX.G.D * 2 }, P.x, P.z) < -.3 && Math.abs(P.y - 1.6 - CX.G.L) < .7 && !doors.find(d => d.id === '祠堂大门').open,
    // 看不看得见：太近一律算看得见；视野外、隔着房子或山坡、三十米以外算看不见
    hidden: (P, [x, z, y]) => {
      const d = Math.hypot(x - P.x, z - P.z), D = Math.hypot(d, y - P.y); if (story.shut(P)) return true; if (D < 7) return false; if (d > 30) return true;
      if ((-Math.sin(P.yaw) * (x - P.x) - Math.cos(P.yaw) * (z - P.z)) / d < .3) return true;
      for (let t = .5; t < d - .6; t += .35) { const f = t / d, X = mix(P.x, x, f), Z = mix(P.z, z, f), Y = mix(P.y, y, f); if (B.some(b => !b.open && b.kind !== 'stage' && rectSd(b, x, z) > 0 && rectSd(b, P.x, P.z) > 0 && rectSd(b, X, Z) < -.3 && Y < b.y + b.wall && Y > b.lo) || H(X, Z) > Y + .3 && laneSd(X, Z) > .6) return true; } return false;
    },
    // 物件与碰撞同步
    sync: () => { for (const o of obst) if (o.tag) { o.X ??= o.x; o.x = story.vis(o.tag) ? o.X : 1e6; } const up = story.gate === 'up'; for (const v of vols) if (v.tag === 'niche') v.off = story.now.doors === 'home'; else if (v.tag === 'hatch') v.off = !up; else if (v.tag === 'ladder') v.off = up; },
    setGate: g => { story.gate = g; story.sync(); },
    toCoffin: () => { story.now.coffin = 'lane'; doors.find(d => d.id === '大屋顶门').open = true; story.top = true; },
    // 每帧调用。返回是否换过东西
    tick: P => {
      const n = story.now, s = story.spot, h = k => story.hidden(P, s[k]), fy = P.y - 1.6; let c = 0;
      if (!story.top && doors.find(d => d.id === '大屋顶门').open) story.top = true;
      if (!story.stage && Math.abs(P.x) < 4 && P.z < -76.9 && P.z > -81 && P.y > CX.S.L + .5) story.stage = true;
      if (!story.shrine && onTop(P)) story.shrine = true;
      if (story.seen.size < 4) for (const [k, [name]] of Object.entries(ROOM)) if (!story.seen.has(name)) { const f = floorAt(P.x, P.z, fy + .3); if (f !== null && homesAt(P.x, P.z, f).includes(k)) story.seen.add(name); }
      if (story.stage && n.coffin === 'attic' && h('attic') && h('topdoor') && h('coffin')) { story.toCoffin(); c = 1; }
      // 喜宴撤桌：桌子没了，同样八条凳两两拼成四副。先撤桌，门板才搁得上去
      if (story.stage && n.feast === 'set' && ['feast1', 'feast2', 'bench1', 'bench2', 'board1', 'board2', 'board3'].every(h)) { n.feast = 'gone'; c = 1; }
      if (story.stage && n.feast === 'gone' && n.doors === 'home' && ['home1', 'home2', 'home3', 'board1', 'board2', 'board3'].every(h)) { n.doors = 'bench'; c = 1; }
      if (story.stage) for (const w of WORK) if (n[w] === 'red' && h(w) && (w !== 'work18' || n.feast === 'gone' && h('wreath'))) { n[w] = 'white'; c = 1; }
      if (n.rope === 'slack') for (const w of MOURN) if (n[w] === 'none' && h(w) && (w !== 'mournBack' || !backSeen(P)) && (w !== 'mournSeal' || h('board2'))) { n[w] = 'up'; c = 1; }
      // 车和条凳：上过戏台就挪；到过社坛、离开戏台坪以后，空着的那对条凳到了车头前
      if (story.stage && n.car === 'park' && h('carPark') && h('carLook')) { n.car = 'look'; c = 1; }
      if (story.shrine && n.car === 'look' && n.bench === 'court' && Math.hypot(P.x, P.z - YARDS[2].z) > YARDS[2].r + 2 && h('benchEmpty') && h('benchCar')) { n.bench = 'car'; c = 1; }
      if (n.rope === 'slack' && n.car === 'look' && !n.lit && (story.let ? story.ev > story.lampPlan().end + story.lampPlan().quiet : h('carLook'))) { n.lit = true; c = 1; }
      // 山顶：停下来朝村子看，累计一秒半（转头不清零）；一直没朝村子看的，待满十秒后一回头就发生。绳被人放了，灯从近到远一盏盏灭。全图只有这一回让人看着变
      const up = onTop(P); if (up && !story.let) { const d = Math.hypot(P.x, P.z + 40) || 1, f = (Math.sin(P.yaw) * P.x + Math.cos(P.yaw) * (P.z + 40)) / d > .72 && !(P.speed > .25); story.watch += f ? P.dt || 0 : 0; story.idle = (story.idle || 0) + (P.dt || 0); if (story.watch > 1.5 || story.idle > 10 && f) { story.let = true; story.ev = 0; } }
      if (story.let) {
        story.ev += P.dt || 0; if (n.rope === 'taut' && story.ev > .45) { for (const g of story.segs.values()) g.slack = true; n.rope = 'slack'; c = 1; }
      } else if (story.shrine && !up && n.rope === 'taut') { let all = true; for (const g of story.segs.values()) { if (!g.slack && g.at.every(p => story.hidden(P, p))) { g.slack = true; c = 1; } all &&= g.slack; } if (all) { n.rope = 'slack'; c = 1; } }
      // 亮瓦不吃雾，三十米外也看得见，所以只在背对它时才亮
      if (story.lampTick(P, p => story.hidden(P, p))) c = 1;
      if (story.lit.size && n.rope === 'slack') { for (const [name, p] of Object.values(ROOM)) if (story.lit.has(name) && (story.shut(P) || (-Math.sin(P.yaw) * (p[0] - P.x) - Math.cos(P.yaw) * (p[1] - P.z)) / (Math.hypot(p[0] - P.x, p[1] - P.z) || 1) < .3 || !story.let || story.ev > 3)) { story.lit.delete(name); c = 1; } }
      else if (story.stage && n.rope === 'taut') for (const [name, p] of Object.values(ROOM)) if (story.seen.has(name) && !story.lit.has(name)) { const d = Math.hypot(p[0] - P.x, p[1] - P.z) || 1; if (story.shut(P) || (-Math.sin(P.yaw) * (p[0] - P.x) - Math.cos(P.yaw) * (p[1] - P.z)) / d < .3) { story.lit.add(name); c = 1; } }
      if (c) story.sync(); return !!c;
    },
    // 调试与检查：0 初始，1 开过顶门，2 上过戏台，3 到过社坛（绳松）。seen 传屋名数组，缺省时 2、3 算四处都进过
    set: (k, gate = 'up', seen = k > 1 ? Object.values(ROOM).map(r => r[0]) : []) => { story.top = k > 0; story.stage = k > 1; story.shrine = story.let = k > 2; story.ev = k > 2 ? 99 : 0; story.watch = story.idle = 0; story.gate = gate; story.seen = new Set(seen); story.lit = new Set(k === 2 ? seen : []); story.now = { coffin: 'attic', doors: k > 1 ? 'bench' : 'home', feast: k > 1 ? 'gone' : 'set', rope: k > 2 ? 'slack' : 'taut', car: k > 1 ? 'look' : 'park', bench: k > 2 ? 'car' : 'court', lit: k > 2, ...Object.fromEntries(WORK.map(w => [w, k > 1 ? 'white' : 'red'])), ...Object.fromEntries(MOURN.map(w => [w, k > 2 ? 'up' : 'none'])) }; for (const g of story.segs.values()) g.slack = k > 2; story.lampSet(k); doors.find(d => d.id === '大屋顶门').open = k > 0; if (k > 1) story.toCoffin(); story.sync(); },
    // 闸板与吊梯同轴。四处绳柄：街面两侧、楼上两侧；站在绳柄附近、朝着它才能动。返回绳柄；压得到人时 no=1
    gateHot: P => {
      const E = CX.E, dx = P.x - E.x, dz = P.z - E.z, lz = dx * E.nx + dz * E.nz, lx = dx * E.nz - dz * E.nx, g = E.gate, h = g.handles.find(h => Math.abs(P.fy - h.fy) < .7 && Math.hypot(lx - h.lx, lz - h.lz) < 1.15); if (!h) return null;
      const up = h.fy > E.L - 1, o = E.hole, in2 = lx > o[0] - .05 && lx < o[1] + .2 && lz > o[2] - .1 && lz < o[3] + .3; return { ...h, no: (story.gate === 'up') !== up && Math.abs(lz - g.lz) < .45 || in2 ? 1 : 0 };
    },
  };
  for (const v of vols) v.home = v.bridge || v.pass || v.door || v.tag === 'niche' || v.tag === 'ladder' ? null : ['A', 'C', 'D', 'E', 'G', 'S'].find(k => { const F = CX[k], dx = v.x - F.x, dz = v.z - F.z; return (Math.abs(F.nx - v.nx) < 1e-6 || Math.abs(F.nz - v.nx) < 1e-6) && Math.hypot(dx, dz) < (k === 'C' ? 7.6 : 6.5); });

  // ---------- 掏空的屋：能走进去的老房子 ----------（排在随机数用完之后；只掏空，不改外形、位置）
  // V.rooms：每间 { id 房屋编号, name, b 那栋房, F 局部坐标(同房屋：lx 右手、lz 朝巷), x0..z1 室内净矩形, L 地面, H 净高,
  //   floors 其他楼层 [{L,H,x0,x1,z0,z1,holes}], pit 下沉的梯坑, ops 开口, stairs, props 粗家具占位, lamps 光源点, tags 状态标签 }
  // V.links2：屋与屋（或屋与大屋）之间的过道 { A,B 两端开口, y0,y1, h, door }
  // V.cuts：房屋外壳上要开的洞，按房屋编号；V.carve：巷墙和地形要让开的矩形
  const ROOMS = {}, passes = [], cuts = {}, carve = [];
  {
    const T = .38, SD = { 前: [0, 1], 后: [0, -1], 右: [1, 0], 左: [-1, 0] };
    const room = (id, name, o = {}) => { const b = B[id], F = { ...frame(b.x, -b.z, Math.atan2(b.nx, b.nz) * 180 / Math.PI) }, W = b.w / 2 - T, D = b.d / 2 - T, R = { id, name, b, F, x0: -W, x1: W, z0: -D, z1: D, L: b.y, H: 2.6, mat: 'plaster', floor: 'pave', floors: [], ops: [], stairs: [], props: [], lamps: [], tags: {}, ...o }; ROOMS[id] = R; b.room = 1; cuts[id] = []; return R; };
    const cx = (k, x0, x1, z0, z1) => ({ id: k, F: CX[k], x0, x1, z0, z1, cx: 1, ops: [] }), CW = cx('C', -4.87, 4.87, -7.37, 7.37);
    const put3 = (R, x0, x1, z0, z1, y0, y1, o) => vol(R.F, x0, x1, z0, z1, y0, y1, { room: R.id, h: 2.2, ...o });
    const base = R => put3(R, R.x0, R.x1, R.z0, R.z1, R.L, R.L, { cover: 1, h: R.H, holes: R.pit && [R.pit], hx: (R.x0 + R.x1) / 2, hz: (R.z0 + R.z1) / 2 });
    // 一面墙内皮上的点：t 沿墙（前后墙取 lx，左右墙取 lz）
    const onWall = (R, s, t, out = 0) => { const [a, c] = SD[s]; return a ? [(a > 0 ? R.x1 : R.x0) + a * out, t] : [t, (c > 0 ? R.z1 : R.z0) + c * out]; };
    // 门：开在临巷那面。dw=[中线, 门槛高, 宽, 高] 与房屋原来那扇假门同位
    const front = (R, id, name, dw, side, o = {}) => {
      const b = R.b, D = b.d / 2, [dx, dy, a, dh] = dw, s = '前', f = o.d ?? .7, p = R.F.at(dx, D + f + .25), y = laneY(...p); R.ops.push({ s, c: dx, w: a - .04, y0: R.L, y1: b.y + dy + dh, kind: 'door' }); cuts[R.id].push({ s, c: dx, w: a, y0: Math.min(0, dy) - .3, y1: dy + dh });
      const v = put3(R, dx - .6, dx + .6, R.z1 - .55, D + f + .55, R.L, y, { ease: .75, way: 1 }); if (f > .9) { R.porch = { dx, d: f, w: 1.5, y0: R.L, y1: y }; } carve.push({ F: R.F, x0: dx - .72, x1: dx + .72, z0: D + .1, z1: D + f + .35, y: Math.min(R.L, b.y + dy, y), wall: 1 });
      R.dw = dw; return door(id, name, v, side, { F: R.F, lx: dx, lz: D + .1, y: b.y + dy, w: a - .06, h: dh - .02, flip: 1, turn: 1.5, inw: side ? 0 : 1, room: R.id, ...o.door }); };
    const win = (R, s, c, w, y0, y1, o = {}) => { R.ops.push({ s, c, w, y0, y1, kind: 'win', ...o }); (cuts[R.id] ||= []).push({ s, c, w, y0: y0 - R.b.y, y1: y1 - R.b.y, win: 1 }); if (o.skew) cuts[R.id].at(-1).c += o.skew; };      // skew 窗洞斜着开：外口比里口偏过去这么多
    // 过道：从 a 的一面墙笔直穿到 b 的一面墙。两栋房子不平行，b 那头的洞口按交线算
    const link = (a, sa, c, b, sb, y0, y1, o = {}) => {
      const w = o.w || 1, q = SD[sa], n = SD[sb], hit = t => { const p = onWall(a, sa, t), P = a.F.at(...p), Q = a.F.at(p[0] + q[0], p[1] + q[1]), loc = (X, Z) => { const dx = X - b.F.x, dz = Z - b.F.z; return [dx * b.F.nz - dz * b.F.nx, dx * b.F.nx + dz * b.F.nz]; }, A = loc(...P), Bq = loc(...Q), i = n[0] ? 0 : 1, wall = i ? (n[1] > 0 ? b.z1 : b.z0) : (n[0] > 0 ? b.x1 : b.x0), k = (wall - A[i]) / (Bq[i] - A[i]); return { k, t: A[1 - i] + (Bq[1 - i] - A[1 - i]) * k, P, E: b.F.at(...(i ? [A[0] + (Bq[0] - A[0]) * k, wall] : [wall, A[1] + (Bq[1] - A[1]) * k])) }; };
      const u = hit(c - w / 2), v = hit(c + w / 2), h = o.h || 1.9, len = Math.max(u.k, v.k), kind = o.win ? 'win' : 'pass', ya = o.win ? [y0, y0 + h] : [y0, y0 + h], yb = [y1, y1 + h], cb = (u.t + v.t) / 2, wb = Math.abs(u.t - v.t);
      a.ops.push({ s: sa, c, w, y0: ya[0], y1: ya[1], kind, link: 1 }); b.ops.push({ s: sb, c: cb, w: wb, y0: yb[0], y1: yb[1], kind, link: 1 });
      const L = { a: a.id, b: b.id, sa, sb, A: [u.P, v.P], B: [u.E, v.E], y0, y1, h, kind, len, w, bars: o.bars }; passes.push(L);
      for (const [R, s, t, W, y] of [[a, sa, c, w, y0], [b, sb, cb, wb, y1]]) if (!R.cx) cuts[R.id].push({ s, c: t, w: W + .25, y0: y - R.b.y - (o.win ? .1 : .3), y1: y - R.b.y + h + .1 });
      if (o.win) return L; const p0 = onWall(a, sa, c), lo = -(o.in ?? .55), hi = len + (o.out ?? .55), x = q[0], s = x || q[1], e0 = (x ? p0[0] : p0[1]) + s * lo, e1 = (x ? p0[0] : p0[1]) + s * hi, f = s > 0, args = f ? [e0, e1, y0, y1] : [e1, e0, y1, y0];
      L.v = x ? vol(a.F, args[0], args[1], c - w / 2, c + w / 2, args[2], args[3], { axis: 'x', ease: Math.abs(y0 - y1) > .2 ? .5 : .3, cover: 1, h: 2, way: 1 }) : vol(a.F, c - w / 2, c + w / 2, args[0], args[1], args[2], args[3], { ease: Math.abs(y0 - y1) > .2 ? .5 : .3, cover: 1, h: 2, way: 1 }); return L; };
    // 梯：axis 'x' 沿 lx。高的一端各多伸 .5 接上平地
    const stair = (R, x0, x1, z0, z1, y0, y1, ax, o = {}) => { const e = .5, v = ax === 'x' ? put3(R, x0 - e, x1 + e, z0, z1, y0, y1, { axis: 'x', ease: e, stair: 1, cover: 1, ...o }) : put3(R, x0, x1, z0 - e, z1 + e, y0, y1, { ease: e, stair: 1, cover: 1, ...o }); ramps.push(v); R.stairs.push({ x0, x1, z0, z1, y0, y1, ax }); };
    // 粗家具：只占位、带碰撞。乙按 k 换成像样的
    const prop = (R, k, x, z, w, d, h, o = {}) => { const y = o.y ?? R.L; R.props.push({ k, x, z, w, d, h, y, ...o }); if (o.free) return; const r = Math.min(w, d) / 2, n = Math.max(1, Math.round(Math.max(w, d) / Math.max(.3, r * 1.2))); for (let i = 0; i < n; i++) { const t = n > 1 ? (i / (n - 1) - .5) * (Math.max(w, d) - 2 * r) : 0, p = R.F.at(x + (w >= d ? t : 0), z + (w >= d ? 0 : t)); obst.push({ x: p[0], z: p[1], y, r: Math.max(.12, r), room: R.id, tag: o.tag }); } };
    const lamp = (R, k, x, z, y, o = {}) => R.lamps.push({ k, x, z, y, p: (([a, b]) => [a, y, b])(R.F.at(x, z)), ...o });

    // 一户三级：44 堂屋 → 43 灶间 → 42 牛栏。43 另有门通大屋二层东廊
    { const l3 = 9.84, r44 = room(44, '三级屋堂屋', { H: 2.7, pit: [-2.05, -.62, -1.27, -.27] }), r43 = room(43, '三级屋灶间', { H: 2.75, mat: 'earth', x1: 1.3 }), r42 = room(42, '三级屋牛栏', { H: 3.35, mat: 'earth', floor: 'ground' });
      base(r44); base(r43); base(r42);
      front(r44, '三级屋上门', '三级屋的上门', [.94, .24, 1.04, 1.91], 0, { door: { ajar: .3 } }); front(r42, '牛栏门', '牛栏门', [0, .06, 1.04, 1.91], 0, { door: { ajar: .35, inw: 0 } });      // 牛栏能进，闩移到里头那道梯门上：进去望得见灶间，知道以后会从上头绕回来
      stair(r44, -2.045, -.62, -1.265, -.27, l3, r44.L, 'x'); link(r44, '左', -.767, r43, '右', l3, l3, { in: -.02 });
      stair(r42, -.15, 1.595, -1.305, -.305, r42.L, l3, 'x'); { const g = link(r42, '右', -.805, r43, '左', l3, l3, { in: -.02 }); door('牛栏梯门', '牛栏上灶间的门', g.v, 1, { F: r42.F, lx: r42.x1 + .16, lz: -.805, y: l3, axis: 'x', w: .96, h: 1.86, turn: 1.5, bolt: 1, peek: 1, room: 42 }); }
      const g = link(CW, '右', 1.2, r43, '后', CX.C.L1, l3, {}); g.v.way = 1; door('灶间门', '灶间通大屋的门', g.v, 1, { F: CX.C, lx: 5.02, lz: 1.2, y: CX.C.L1, axis: 'x', w: .94, h: 1.88, turn: 1.5, bolt: 1, room: 43 }); link(CW, '右', .19, r43, '后', CX.C.L1 + 1.0, l3 + 1.0, { win: 1, w: .74, h: .75, bars: 1 });
      win(r42, '前', -1.05, .9, r42.L + .3, r42.L + 1.3, { bars: 1, skew: -.35 });      // 隘门下侧隔着栅、穿过牛栏和门洞，正望到灶间尽头灶王龛里那点火
      prop(r43, '灶台', .62, 1.45, 1.3, .85, .85); prop(r43, '方桌', -.95, 1.45, .75, .75, .76); prop(r44, '供桌', 1.5, -1.0, 1.0, .45, .95); prop(r44, '长凳', -1.2, .95, 1.2, .28, .45); prop(r42, '石槽', -1.15, .75, .75, .5, .5); prop(r42, '牛桩', -1.2, -.2, .16, .16, 1.1);
      lamp(r43, '灶火', .4, .85, l3 + .45, { c: 0xe0823c, i: 3.2, r: 4.5 }); lamp(r44, '油灯', 1.5, -.95, r44.L + 1.25, { c: 0xd8964e, i: 2, r: 4 }); lamp(r42, '窗光', -1.13, 1.1, r42.L + 1.0, { c: 0x9fb4b8, i: 1.3, r: 3.5 }); }
    // 三连屋：18 堂屋 → 17 灶间 → 16 阁楼（半层，前头空着）→ 下梯 → 16 底层 → 村口主巷
    { const r18 = room(18, '三连屋堂屋', { H: 2.6, x1: 1.6 }), a = 4.55, r17 = room(17, '三连屋灶间', { L: a, H: 2.5, mat: 'earth', x1: 1.85, z0: -1.25 }), r16 = room(16, '三连屋底屋', { H: 4.85, mat: 'earth', floor: 'ground', x0: -2.7 });
      base(r18); base(r17); base(r16); const m = { L: a, H: 2.35, x0: r16.x0, x1: r16.x1, z0: r16.z0, z1: -.1, holes: [[1.9, 2.895, -1.0, 0]] }; r16.floors.push(m); put3(r16, m.x0, m.x1, m.z0, m.z1, a, a, { cover: 1, holes: m.holes, hx: 0, hz: (m.z0 + m.z1) / 2 });
      stair(r16, 1.9, 2.895, -1.0, 2.05, a, r16.L, 'z');
      front(r18, '三连屋上门', '三连屋的上门', [.76, .15, 1.13, 1.85], 0, { d: 1.45, door: { ajar: .3 } }); front(r16, '三连屋下门', '三连屋的下门', [-.21, .16, .95, 1.84], -1, { door: { bolt: 'prop', peek: 1 } });
      link(r18, '右', -.2, r17, '后', r18.L, a); link(r16, '左', -1.2, r17, '右', a, a);
      prop(r17, '灶台', -1.35, 1.25, 1.3, .9, .85); prop(r17, '水缸', 1.4, 1.35, .6, .6, .75); prop(r17, '箱笼', .35, 1.4, .9, .55, .6); prop(r18, '竹篾架子', -1.3, -.9, 1.1, .5, 1.5); prop(r18, '条凳', -1.55, .6, .28, 1.1, .45); prop(r16, '床架', -2.0, -1.6, 1.4, 1.7, .5); prop(r16, '谷箱', -2.25, .9, .8, 1.2, .8); prop(r16, '箩筐', -2.4, -.55, .55, .55, .4, { y: a });
      lamp(r17, '灶火', -1.35, .7, a + .45, { c: 0xe0823c, i: 3, r: 4.5 }); lamp(r16, '油灯', -2.4, -.55, a + .6, { c: 0xe09a50, i: 2.4, r: 4.5 }); lamp(r18, '窗光', .76, 1.2, r18.L + 1.4, { c: 0x9fb4b8, i: 1.2, r: 3.5 }); lamp(r16, '亮瓦', .4, -1.2, a + 2.1, { c: 0x9fb4b8, i: 1.6, r: 5 }); lamp(r16, '门缝光', -.21, 2.2, r16.L + 1.2, { c: 0x9fb4b8, i: 1.2, r: 4 }); }
    // 供销社：24 仓库 → 6 店堂。店堂大门就是贴门神那扇，门板被拆走以后才通主巷
    { const r24 = room(24, '供销社仓库', { H: 2.7, x0: -3.5, pit: [-3.5, -2.2, .1, 1.1], mat: 'earth' }), r6 = room(6, '供销社店堂', { H: 2.75, z0: -1.4 }); base(r24); base(r6);
      front(r24, '仓库门', '供销社仓库的门', [.33, .09, 1.17, 1.92], 0, { door: { ajar: .3 } }); stair(r24, -3.5, -2.2, .1, 1.1, r6.L, r24.L, 'x'); link(r24, '左', .6, r6, '后', r6.L, r6.L, { in: -.02 });
      win(r24, '前', -.85, .6, r24.L + 1.05, r24.L + 1.85, { bars: 1 });
      prop(r24, '货架', 1.6, -1.3, 3.2, .5, 1.9); prop(r24, '麻袋', 3.2, 1.0, .9, .9, .7); prop(r24, '布案', -.75, -1.2, 1.5, .6, .8); prop(r6, '柜台', -.95, -.1, 1.7, .55, .95); prop(r6, '布架', -1.2, -1.17, 1.6, .4, 1.9);
      lamp(r6, '油灯', -1.4, -.1, r6.L + 1.25, { c: 0xd8964e, i: 2.2, r: 4.5 }); lamp(r24, '窗光', -.6, .3, r24.L + 1.7, { c: 0x9fb4b8, i: 2.6, r: 4.5 }); }
    // 封条屋：大屋门厅西墙 → 20 → 主巷，门板被拆走以后才通
    { const r20 = room(20, '封条屋', { H: 2.6 }); base(r20); link(CW, '左', 4.03, r20, '右', CX.C.L0, r20.L); prop(r20, '家具印', -.9, -.6, 1.2, .8, 0, { free: 1 }); lamp(r20, '亮瓦', -.6, -.1, r20.L + 2.5, { c: 0x9fb4b8, i: 1.5, r: 4 }); }
    // 旅店：10 登记台 → 二楼 → 37 堂屋 → 高台路
    { const u = 15.0, r10 = room(10, '旅店', { H: 2.5, floor: 'wood' }), r37 = room(37, '孝布屋', { H: 2.6 }); base(r10); base(r37); const f = { L: u, H: 2.12, x0: r10.x0, x1: r10.x1, z0: r10.z0, z1: r10.z1, holes: [[-.35, 2.85, -1.7, -.75]] }; r10.floors.push(f); put3(r10, f.x0, f.x1, f.z0, f.z1, u, u, { cover: 1, holes: f.holes, hx: 0, hz: 0 });
      stair(r10, -.35, 2.85, -1.7, -.75, u, r10.L, 'x', { ease: .5 }); front(r10, '旅店门', '旅店的门', [1.66, .4, .96, 1.83], 0, { d: 1.2, door: { ajar: .3 } }); front(r37, '孝布屋门', '孝布屋的门', [.58, .01, 1.03, 1.9], -1, { d: 1.35, door: { bolt: 1, peek: 1 } });
      link(r10, '后', -1.3, r37, '后', u, r37.L); win(r10, '前', -2.07, .85, u + .65, u + 1.65, { bars: 0, 朝南: 1 });
      prop(r10, '登记台', -1.9, .2, .6, 1.6, 1.0); prop(r10, '床架', -2.5, .3, 1.5, .9, .45, { y: u }); prop(r37, '晾布的竹竿', -.1, .2, 2.4, .1, 1.9, { free: 1 }); prop(r37, '裁布案', -1.8, -1.2, 1.3, .7, .8);
      lamp(r10, '油灯', -1.9, .2, r10.L + 1.35, { c: 0xd8964e, i: 2.4, r: 5 }); lamp(r37, '油灯', -1.8, -1.2, r37.L + 1.15, { c: 0xd8964e, i: 2, r: 4.5 }); }
    // 搓绳间：只能看，不能进
    { const r26 = room(26, '搓绳间', { H: 2.6, look: 1, z0: -1.8, mat: 'earth', floor: 'ground' }); base(r26).off = 1;      /* 只算室内，不能站 */ win(r26, '前', .95, .95, r26.L + .95, r26.L + 1.75, { bars: 1 }); win(r26, '左', 0, .9, r26.L + .75, r26.L + 1.55, { bars: 1 }); prop(r26, '绞架', 0, -.6, 3.2, .6, 1.2); lamp(r26, '亮瓦', -.3, -.3, r26.L + 2.4, { c: 0xa9bcc0, i: 1.8, r: 4.5 }); }
    // 卫生所 9 → 病床间（50 号地下）→ 腌窖 → 屠户 36：上山时两头门面能进，下层不通；绳松以后柜子挪开、窖门能从里头拔闩，才成环线
    { const LB = 7.4, LC = 6.9, r9 = room(9, '卫生所', { H: 2.5, pit: [-1.2, 2.0, -1.225, -.3], pitTop: '左' }), r36 = room(36, '屠户', { H: 2.7, pit: [-1.538, -.6, -1.602, 1.1], pitTop: '前' });
      // 地下的房间没有自己的房屋：借上头那栋的局部坐标，b 只是个占位矩形
      const cave = (id, name, host, x0, x1, z0, z1, L, o) => { const [x, z] = host.F.at((x0 + x1) / 2, (z0 + z1) / 2), R = { id, name, ug: 1, host: host.id, F: host.F, b: { x, z, nx: host.b.nx, nz: host.b.nz, w: x1 - x0, d: z1 - z0, y: L, lo: L, key: host.b.key }, x0, x1, z0, z1, L, H: 2.1, mat: 'plaster', floor: 'pave', floors: [], ops: [], stairs: [], props: [], lamps: [], tags: {}, ...o }; ROOMS[id] = R; cuts[id] = []; base(R).ug = 1; return R; };
      base(r9); base(r36);
      const bed = cave(209, '病床间', r9, 2.95, 7.35, -1.2, 1.4, LB), vat = cave(236, '腌窖', r36, -3.5, -.3, -7.5, -2.3, LC, { mat: 'stone' });
      B[50].lo = LB + 2.35;      // 50 号的墙脚收在病床间顶上（离地面还有近半米），不穿进屋里
      front(r9, '卫生所门', '卫生所的门', [.37, .31, 1.2, 1.85], 0, { d: 1.05, door: { ajar: .3 } }); front(r36, '屠户门', '屠户的门', [0, .157, .996, 1.874], 0, { d: .95, door: { ajar: .3 } });
      stair(r9, -1.195, 2.0, -1.22, -.32, r9.L, LB, 'x'); stair(r36, -1.533, -.62, -1.6, 1.1, LC, r36.L, 'z');
      link(r9, '右', -.77, bed, '左', LB, LB, { w: .88, in: -.02 }).ug = 1; link(bed, '后', 3.9, vat, '后', LB, LC, { w: 1.0, h: 2.0 }).ug = 1;
      const g = link(r36, '后', -1.077, vat, '前', LC, LC, { w: .9, in: -.02 }); g.ug = 1; door('窖门', '屠户的窖门', g.v, -1, { F: r36.F, lx: -1.077, lz: -1.95, y: LC, w: .84, h: 1.86, turn: 1.5, bolt: 1, room: 236 });
      // 隔板把下去的梯口圈在里间，口子由药柜堵着：cabShut 堵着，cabOpen 挪到墙边
      prop(r9, '隔板', .4, -.25, 3.2, .06, 2.45); prop(r9, '药柜', -1.42, -.76, .34, .86, 1.9, { tag: 'cabShut' }); prop(r9, '药柜', -1.8, .72, .34, .86, 1.9, { tag: 'cabOpen' }); prop(r9, '诊桌', 1.47, .86, 1.0, .55, .76); prop(r9, '器械台', 1.5, -.04, .96, .3, .8);
      prop(r9, '门板床', .09, .08, 1.6, .5, .47);      // 看病躺的：一扇旧门板搭在两条长凳上，贴着隔板
      prop(r36, '肉案', .55, -.2, .7, 1.7, .85); prop(r36, '秤架', 1.25, -1.3, .45, .45, 1.6); prop(r36, '杀猪桶', 1.05, 1.08, .86, .8, .58); prop(vat, '盐桶', -2.95, -2.6, .44, .44, .5);
      for (const x of [4.0, 6.25]) prop(bed, '病床', x, .93, 1.86, .84, .5, { flat: x > 5 });
      // 梁吊：由外（窖门）往里（病床间）排，第九钩在最里。两排错开，排距 .7、同排间距 1.0，左右过道净宽 1.05。吊物会让开，不进碰撞；hooks 供检查脚本当实心试走。第九钩空着
      vat.hooks = Array.from({ length: 9 }, (_, i) => ({ x: -1.9 + (i % 2 ? -.35 : .35), z: -2.9 - i * .5, r: .2, empty: i === 8 }));
      lamp(r9, '油灯', 1.75, 1.03, r9.L + .955, { c: 0xd8964e, i: 1.8, r: 4 }); lamp(r36, '窗光', .3, 1.2, r36.L + 1.5, { c: 0x9fb4b8, i: 1.2, r: 3.5 });
      story.now.clinic = 'none'; story.spot.clinic = [...r9.F.at(-1.42, -.76), r9.L + 1]; story.tags.cabShut = () => story.now.clinic !== 'up'; story.tags.cabOpen = () => story.now.clinic === 'up'; }
    // 两户的凹室打通：门板在就挡着，拆走以后一直走得进去
    homes.forEach((q, i) => { if (i > 1) return; const R = ROOMS[B.indexOf(q.b)], v = q.v, c = q.at(0, -.35); q.room = R.id; q.depth = .59; v.x = c[0]; v.z = c[1]; v.d = 2.2; v.y0 = R.L; v.cover = 0; v.ease = .75; R.ops.push({ s: '前', c: q.dx, w: q.w, y0: R.L, y1: q.y + q.h, kind: 'home', home: i + 1 }); });
    // 场面两态：red编号 是上山时的喜事、停在半途，white编号 是同一批东西办成的丧事。上过戏台以后，人不在跟前、看不见时才换
    for (const [id, a, b, x, z] of [[43, '两笼点了红点的喜馒头冒汽，灶火旺', '灶冷笼空', .6, 1.3], [44, '供桌一对刚点上的红烛，红纸包好的礼', '红烛烧尽，礼还没拆', 1.5, -1], [17, '红被、红漆木箱、一对红热水瓶、印花搪瓷盆', '红被不见，木箱蒙白布', .3, .5], [18, '扎迎亲花门的竹圈，红纸贴了一半', '竹圈不在屋里，地上剩篾片；它贴满白纸靠在戏台坪墙边（标签也是 white18）', -1.3, -.9], [6, '红布量到一半，剪刀夹在布里，红封面人情簿', '红布架空了，白布少了一大截，人情簿换成白封面', -1.1, -.7], [20, '墙上揭掉囍字的淡印', '多两道拖痕', 0, 0], [37, '晾着大红被面', '只剩空竹竿', -1, .2], [26, '一股素麻绳，只拧到一半', '架子空了', 0, -.6]]) { const R = ROOMS[id], p = R.F.at(x, z), k = 'work' + id; R.tags = { red: 'red' + id, white: 'white' + id, a, b }; story.now[k] = 'red'; story.spot[k] = [...p, R.L + 1]; for (const t of ['red', 'white']) story.tags[t + id] = () => story.now[k] === t; }
  }
  // 上山时不露丧：三户的挽联、祠后巷的花圈架，绳松了以后、看不见时才出现
  for (const id of [24, 32, 44, 'Back']) { const k = 'mourn' + id, d = id === 'Back' ? null : B[id], p = d ? [d.x + d.nx * (d.d / 2 + .3), d.z + d.nz * (d.d / 2 + .3)] : null, q = d ? null : LANES.back.S[Math.round(LANES.back.S.length / 2)]; story.now[k] = 'none'; story.spot[k] = d ? [...p, d.y + 1.4] : [q.x, q.z, q.y + 1]; story.tags[k] = () => story.now[k] === 'up'; }
  // 冷饭屋的筷子：上山时平搁在碗上，像人刚离席；绳松以后竖插。第二户门上的封条：上山是褪了色的旧红纸条，绳松以后是白的
  { const n = story.now, up = k => story.now[k] === 'up', t = CX.R.at(...CX.R.table); n.mournRice = n.mournSeal = n.mournKnife = n.mournXi = 'none'; { const q = B[45]; story.spot.mournXi = [q.x + q.nx * (q.d / 2 + .3), q.z + q.nz * (q.d / 2 + .3), q.y + 1.6]; }      // 囍门：绳松以后门框上糊了白纸
     { const q = laneAt('main', 64.6); story.spot.mournKnife = [q.x - q.tz / Math.hypot(q.tx, q.tz) * -1.2, q.z + q.tx / Math.hypot(q.tx, q.tz) * -1.2, q.y + 1]; }      // 肉案：绳松以后，没人看着的时候换
    story.spot.mournRice = [...t, CX.R.L + .8]; story.spot.mournSeal = story.spot.home2;
    Object.assign(story.tags, { mournXi: () => up('mournXi'), riceFlat: () => !up('mournRice'), riceStand: () => up('mournRice'), knifeOld: () => !up('mournKnife'), knifeNew: () => up('mournKnife') }); for (const [k, w] of [['Home', 'home'], ['Bench', 'bench']]) { story.tags['sealRed' + k] = () => story.now.doors === w && !up('mournSeal'); story.tags['sealWhite' + k] = () => story.now.doors === w && up('mournSeal'); } }
  // 五组红白两态的道具（画在 zones.js）：上山是喜事的样子，绳松以后、人看不见时换成白的
  V.SETS = { setGift: ['main', 13.9, -1], setSedan: ['main', 51.6, 1], setWash: ['ditch', 11, -1], setTree: ['high', 21.5, -1], setBar: ['main', 70.1, 1] };
  for (const [k, [ln, s, side]] of Object.entries(V.SETS)) { const q = laneAt(ln, s), l = Math.hypot(q.tx, q.tz) || 1; story.now[k] = 'none'; story.spot[k] = [q.x - q.tz / l * side * q.r, q.z + q.tx / l * side * q.r, q.y + .5]; story.tags[k + 'R'] = () => story.now[k] !== 'up'; story.tags[k + 'W'] = () => story.now[k] === 'up'; }
  const MOURN = ['mourn24', 'mourn32', 'mourn44', 'mournBack', 'mournRice', 'mournSeal', 'mournKnife', 'mournXi', 'clinic', 'setGift', 'setSedan', 'setWash', 'setTree', 'setBar'], backSeen = P => ['back', 'court'].some(k => LANES[k].S.some(q => Math.hypot(q.x - P.x, q.z - P.z) < 9 && Math.abs(q.y - P.y + 1.6) < 3));
  const WORK = Object.values(ROOMS).filter(R => R.tags.red).map(R => 'work' + R.id);
  // 某个落脚点属于哪几栋屋子（不含过道）
  const homesAt = (x, z, y) => { const o = new Set(); for (const v of vols) if (v.home && !v.off && rectSd(v, x, z) < -.24 && !inHole(v, x, z) && Math.abs(volY(v, x, z) - y) < .06) o.add(v.home); for (const R of rects) if (R.clip && rectSd(R, x, z) < -.24 && R.clip(x, z) > .24 && Math.abs(R.y - y) < .06) o.add('冷饭屋'); return [...o]; };
  story.set(0);

  doors.forEach(d => d.to = { 祠堂大门: '通戏台坪', 祠后巷坪门: '下祠后巷', 祠后巷下门: '通主巷' }[d.id] || '');
  // ---------- 来路：停车坪 → 贴崖路 → 山嘴 → 梯田弯 → 老樟 → 路亭 → 石板桥。全部排在房屋之后，不用 rnd ----------
  // V.approach.S 是采样点，格式同巷子；sd 到路边的距离（负数在路上），y 路面高；s 从停车处算起，走到桥头接上主巷
  // V.land(x,z) → { h, kind, k, wet }：road 路、field 田面、riser 田坎、cliff 崖、bank 溪岸、bed 溪床、slope 坡；k 是第几级田，wet 是蓄水那块
  {
    const inPoly = (P, x, z) => { let c = false, m = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[i], [bx, bz] = P[j], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); if ((az > z) !== (bz > z) && x < dx * (z - az) / dz + ax) c = !c; } return c ? -m : m; };
    const chain = (P, it = 2) => { for (let k = 0; k < it; k++) { const o = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const c = f => P[i].map((v, j) => mix(v, P[i + 1][j], f)); o.push(c(.25), c(.75)); } o.push(P[P.length - 1]); P = o; } return P; };
    const sample = (P, o, s0 = 0) => { const L = []; let acc = s0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / .4)); for (let j = 0; j < n + (i === P.length - 2 ? 1 : 0); j++) { const f = j / n; L.push({ x: mix(a[0], b[0], f), z: mix(a[1], b[1], f), r: mix(a[2], b[2], f), y: mix(a[3], b[3], f), tx: (b[0] - a[0]) / len, tz: (b[1] - a[1]) / len, s: acc + len * f, ...o }); } acc += len; } return L; };
    // [x, z, 半宽, 路面高]。back 是停车坪背后那段机耕路，拐过山脚就看不见了
    const back = sample(chain([[44, 74, 1.6, 9.6], [38.5, 71, 1.6, 9.1], [33.6, 66, 1.6, 8.4], [31, 60, 1.7, 7.7], [30.4, 56.5, 1.8, 7.5]]), { road: 'back' }, -21);
    const road = sample(chain([[30.4, 56.5, 1.8, 7.5], [33, 53.6, 1.6, 7.4], [37.6, 50, 1.45, 7.0], [39.4, 45.6, 1.4, 6.7], [39.2, 41.2, 1.45, 6.4], [36.4, 37.2, 1.8, 6.2], [31, 34.6, 1.5, 5.4], [26, 32, 1.4, 4.4], [20.8, 28.6, 1.35, 3.0], [16, 25, 1.6, 1.6], [8.6, 22.4, 1.3, .2], [2.4, 21, 1.35, -.8], [.9, 18.6, 1.2, -1.1], [.8, 16, 1.12, -1.15], [.8, 11.9, 1.4, -1.2]]), { road: 'road' });
    const ford = sample(chain([[3.95, 2.3, .55, -1.4], [4.4, 3.1, .5, -1.95], [4.6, 3.7, .48, -2.4], [4.7, 5.4, .46, -2.42], [4.6, 7.0, .48, -2.4], [4.5, 7.7, .5, -1.95], [4.1, 8.8, .6, -1.3], [2.8, 11, .7, -1.2], [1.2, 12.4, .8, -1.17]], 1), { road: 'ford' }).flatMap((q, i, L) => { const n = L[i + 1]; if (!n) return [q]; const h = { ...q }; for (const k in q) if (typeof q[k] === 'number') h[k] = (q[k] + n[k]) / 2; return [q, h]; });      // 窄，中间补一点，免得两圆之间断开
    const yards = [{ id: 'park', x: 30.4, z: 56.8, r: 3.3, y: 7.5 }, { id: 'parkE', x: 33.3, z: 57.6, r: 2.4, y: 7.5 }, { id: 'look', x: 35.9, z: 37.0, r: 3.2, y: 6.2 }, { id: 'lookN', x: 35.2, z: 34.2, r: 2.6, y: 6.2 }, { id: 'camphor', x: 16.2, z: 25.2, r: 2.2, y: 1.6 }, { id: 'bridgeS', x: .9, z: 10.4, r: 2.1, y: -1.2 }];
    const all = [...back, ...road, ...ford, ...yards.map(y => ({ ...y, yard: y.id, tx: 0, tz: -1 }))];
    const rb = new Map(), rnear = (x, z) => { const i = Math.floor(x / 4), j = Math.floor(z / 4), k = i * 1000 + j; let b = rb.get(k); if (!b) rb.set(k, b = all.filter(q => Math.hypot(q.x - i * 4 - 2, q.z - j * 4 - 2) < q.r + 7)); return b; };
    const sd = (x, z) => { let m = 1e9; for (const q of rnear(x, z)) m = Math.min(m, Math.hypot(x - q.x, z - q.z) - q.r); return m; };
    const y = (x, z) => { let w = 0, h = 0; for (const q of rnear(x, z)) { const d = Math.max(0, Math.hypot(x - q.x, z - q.z) - (q.yard ? q.r : 0)), k = 1 / (d * d + .02) ** 2; w += k; h += k * q.y; } return w ? h / w : 0; };
    // 溪：水往东走。桥下、碇步都落在这条线上
    const water = x => -2.75 - .07 * Math.max(0, x - 22) + .03 * Math.max(0, -x - 6), zc = x => 5.3 + .5 * Math.sin((x - 3) * .16), bankY = x => water(x) + 1.45;
    V.stream = { y: water, z: zc, half: 2.3, bed: x => water(x) - .5 };
    // 崖：行进左手贴身那道，把停车坪和村子隔开
    const CL = [[5, 41], [13, 37.5], [20.5, 37], [26, 38.6], [31, 39.7], [35.2, 41.3], [37.3, 42.6], [37.5, 45.4], [35.6, 48.6], [32, 51], [29.2, 52.4], [26.2, 54.6], [25.9, 58.5], [28, 62.5], [30.6, 66.5], [35.4, 71.5], [40, 76], [36, 92], [2, 90], [-2, 60]];
    V.cliff = { poly: CL, sd: (x, z) => inPoly(CL, x, z), top: (x, z) => 15 + 1.6 * (noise(x * .13, z * .13) - .5) + .9 * (noise(x * .5 + 9, z * .5) - .5) };
    const PD = [[19.8, 16.6], [23.8, 13.4], [29.4, 13.0], [33.4, 16.2], [34.4, 23], [33.4, 28.6], [30.4, 30.6], [26.6, 28.2], [23, 25.2], [20.6, 21.4]], PY = 3.4, STEP = 1.2;
    const raw = (x, z) => {
      const e = z - zc(x) - 3.6; let t = bankY(x) + .21 * (Math.min(30, Math.max(0, e)) + .2 * Math.max(0, e - 30)) * (.45 + .55 * smooth(2, 16, x)) + 1.2 * smooth(10, 34, x) + .5 * Math.sin(x * .16 + z * .05) * smooth(2, 8, e);
      t += .1 * Math.max(0, -x - 9) * smooth(1, 9, e); t -= .24 * Math.max(0, x - 41) * smooth(4, 12, e); t = Math.max(t, PY + .05 - .27 * Math.max(0, inPoly(PD, x, z) - 1.2)); return Math.max(t, bankY(x));
    };
    V.fields = { step: STEP, raw, base: -1.3, pond: { poly: PD, y: PY, sd: (x, z) => inPoly(PD, x, z) } };
    const field = (x, z) => {                                             // 田面平，田坎陡，坎边一道草埂
      const b = bankY(x), t = (raw(x, z) - b) / STEP, k = Math.floor(t), f = t - k, p = inPoly(PD, x, z); let h = b + STEP * (k + smooth(.86, .97, f)), kind = f > .84 ? 'riser' : 'field', wet = false; if (k > 0 && f < .06) h += .14 * smooth(.06, .02, f);
      if (p < .9) { const g = PY + .22, w = p < -.35 ? PY - .3 : p < 0 ? mix(g, PY - .3, -p / .35) : p < .45 ? g : mix(g, h, smooth(.45, .9, p)); h = w; wet = p < -.2; kind = p < 0 ? 'field' : 'riser'; } return { h, kind, k, wet };
    };
    V.land = (x, z) => {
      const e = z - zc(x), n0 = .02 + z; let o;
      if (e < 0) { const top = slopeH(x, 0), sh = Math.abs(x - 3.9) < 2.4 && z < 3 ? smooth(2.4, 1.5, Math.abs(x - 3.9)) * smooth(3, 2.5, z) : 0; let h = mix(top, water(x) - .5, smooth(.1, zc(x) - 1.9, z)); h = mix(h, Math.max(h, -1.55), sh); o = { h, kind: h < water(x) + .05 ? 'bed' : 'bank', k: -1, wet: false }; }
      else if (e < 3.6) { const h = mix(water(x) - .5, bankY(x), smooth(1.7, 3.0, e)); o = { h, kind: h < water(x) + .05 ? 'bed' : 'bank', k: -1, wet: false }; }
      else { o = field(x, z); const c = V.cliff.sd(x, z); if (c < 0) { const T = V.cliff.top(x, z) * smooth(110, 60, -x + z * .3) , h = mix(o.h, Math.max(o.h, T), smooth(0, 1.15, -c)); o = { h, kind: 'cliff', k: -1, wet: false }; } const far = smooth(66, 82, z) * 9 + smooth(-26, -60, x) * 12; if (far > .01 && c > 0) o = { ...o, h: o.h + far, kind: 'slope' }; }
      const s = sd(x, z); if (s < .95 && !(z > 2.9 && z < 7.9 && s > -9 && e > -2.4 && e < 2.4)) { const w = smooth(.2, .95, s); o = { ...o, h: mix(y(x, z) - .03, o.h, w), kind: s < .2 ? 'road' : o.kind, wet: false }; } return o;
    };
    const slopeH = (x, z) => { let h = slope(x, z); return h; };
    // 主巷伸到溪边那一截：y 改成桥面，宽压到桥宽。z<0.3 的点不动
    const M = LANES.main.S.filter(q => q.z > .3), h0 = LANES.main.S.find(q => q.z <= .3).y; const by = z => mix(h0 + .05, -1.2, clamp((z - .2) / 7.8, 0, 1)); V.oldSouth = M.map(q => [q, q.y]); for (const q of M) { q.y = by(q.z); q.south = q.z > 1.9; }
    const deck = M.filter(q => q.z > 1.4).map(q => ({ ...q, r: q.z < 2.7 ? 1.3 : q.z < 8 ? 1.2 : Math.min(q.r, 1.4), road: 'bridge' })); all.push(...deck);
    // 排水口出来的岸路：贴着溪边上到北桥台东侧，不从桥底下钻
    const bk = [[3.9, 1.2, -1.36], [3.95, 2.3, -1.4], [2.9, 2.55, -1.0], [1.45, 2.35, by(2.35)]]; CX.bank.length = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) CX.bank.push({ x: mix(bk[i][0], bk[i + 1][0], j / 6), z: mix(bk[i][1], bk[i + 1][1], j / 6), r: .7, y: mix(bk[i][2], bk[i + 1][2], j / 6) });
    south = (x, z) => V.land(x, z).h;
    const at = s => { let j = road.findIndex(q => q.s >= s); if (j < 0) j = road.length - 1; const b = road[j], a = road[Math.max(0, j - 1)], f = b.s > a.s ? clamp((s - a.s) / (b.s - a.s), 0, 1) : 1, o = {}; for (const c of ['x', 'z', 'r', 'y', 'tx', 'tz']) o[c] = mix(a[c], b[c], f); return o; };
    // 车和条凳：车头朝社坛；nx,nz 是车头方向。benches 两条，横在车头前，间距和戏台坪一样
    const lk = { x: 36.9, z: 38.0 }, d = Math.hypot(V.shrine.x - lk.x, V.shrine.z - lk.z), nx = (V.shrine.x - lk.x) / d, nz = (V.shrine.z - lk.z) / d, bn = o => ({ x: lk.x + nx * o, z: lk.z + nz * o, y: 6.2, nx, nz });
    V.approach = { S: road, back, ford, yards, len: road[road.length - 1].s, sd, y, at, all,
      park: { x: 30.4, z: 56.5, y: 7.5 }, spawn: { x: 28.4, z: 58.7, y: 7.5, yaw: Math.atan2(-(37 - 31.6), -(50.6 - 55.4)) }, look: { x: 34.2, z: 36.2, y: 6.2 }, bend: { x: 26, z: 32, y: 4.4 }, camphor: { x: 16.8, z: 29.2, y: 2.3, r: .75 }, shrineLet: { x: 14.6, z: 27.6, y: 1.65 },
      pav: { x: .8, z: 16, y: -1.15, w: 4, d: 4.2, pass: 2.24, eave: 2.6 }, bridge: { x: .55, z0: 2.6, z1: 7.9, pier: 5.25, w: 2.4, t: .3, y0: by(2.6), y1: by(7.9), at: z => by(z), deck },
      car: { w: 1.55, l: 3.6, h: 1.85, park: { x: 33.35, z: 57.35, y: 7.5, nx: .17, nz: -.985 }, look: { ...lk, y: 6.2, nx, nz } }, benches: [bn(3.0), bn(4.35)] };
    { const A = V.approach, sp = story.spot, c = A.car; sp.carPark = [c.park.x, c.park.z, c.park.y + 1]; sp.carLook = [c.look.x, c.look.z, c.look.y + 1]; sp.benchEmpty = [bare.x, bare.z, bare.y]; sp.benchCar = [A.benches[0].x, A.benches[0].z, 6.7];
      for (const [t, q] of [['carPark', c.park], ['carLook', c.look]]) for (const o of [-1.15, -.4, .4, 1.15]) obst.push({ x: q.x + q.nx * o, z: q.z + q.nz * o, y: q.y, r: .78, tag: t });
      obst.push({ x: A.camphor.x, z: A.camphor.z, y: 2.3, r: A.camphor.r + .1 }, { x: A.shrineLet.x, z: A.shrineLet.z, y: 1.7, r: .55 });      // 老樟、小社庙
      for (const q of A.benches) for (const o of [-.3, 0, .3]) obst.push({ x: q.x + q.nz * o, z: q.z - q.nx * o, y: q.y, r: .3, tag: 'benchCar' }); story.set(0); }
    V.roadSd = sd; V.roadY = y;
  }
  V.leave = { x: .8, fade: 2.6, fog: 8, full: 7, turn: 8, out: (x, z) => { if (z < 58) return 0; let m = 1e9, s = 0; for (const q of V.approach.back) { const d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; s = q.s; } } return Math.max(0, -s - 4); }, end: P => { const c = V.approach.car.look; return story.shrine && story.now.bench === 'car' && story.now.lit && Math.hypot(P.x - c.x - c.nx * .8, P.z - c.z - c.nz * .8) < 3.6; }, stay: 2 };      // 出村：到过社坛，走到山嘴的车旁待上 stay 秒就收场；往停车坪背后走，out 到 turn 就原地转回来
  Object.assign(V, { rooms: ROOMS, passes, cuts, carve, story, onTop, homesAt, vols, doors, bars, slides, inSlide, links, under, CX, volY, underSd, underAt, inHole, floorAt, layersAt, pickLayer, frame, laneAt, isStair, rnd, rr, clamp, mix, smooth, hash, noise, H, YARDS, LANES, S, B, OVER, segs, rects, obst, rectSd, laneSd, walkSd, laneY, walkY, corners });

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
