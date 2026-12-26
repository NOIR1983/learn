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
    rects.push({ x: 0, z: f - 1.95, nx: 0, nz: 1, w: 8, d: 4, y: y + 1.26 }, { x: 0, z: f + .6, nx: 0, nz: 1, w: 1.9, d: 3, y: 0, ramp: z => y + clamp((1.45 - z + f) / 1.35, 0, 1) * 1.26 });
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
    vol(C, -5, -3.6, -3.1, 2.7, C.L1, C.L1, { h: 5 }); vol(C, 3.6, 5, -3.1, 2.7, C.L1, C.L1, { h: 5 }); vol(C, -5, 5, 2, 7.5, C.L1, C.L1, { cover: 1 }); vol(C, -5, 5, -7.5, -2.5, C.L1, C.L1, { cover: 1 }); vol(C, 2.3, 3.5, -3.6, -2.2, C.L1, C.L1);
    vol(C, -4.8, -3.6, -7.1, -2.75, C.L2, C.L1, { ease: .45, h: 5.5, stair: 1, cover: 1 }); vol(C, -5, 5, -7.5, -2.5, C.L2, C.L2, { cover: 1, holes: [[-4.9, -3.5, -6.6, -2.6]] });
    { const p = C.at(0, -9.2), y = laneY(p[0], p[1]); door('大屋顶门', '大屋顶层的门', vol(C, -.62, .62, -9.5, -6.8, y, C.L2, { ease: .7, pass: 1 }), 1, { F: C, lx: 0, lz: -7.5, y: C.L2 }); }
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
  const barAt = (x, z, y) => { for (const d of bars) { const F = d.F, dx = x - F.x, dz = z - F.z, lz = dx * F.nx + dz * F.nz; if (Math.abs(lz) > d.t || Math.abs(y - d.y) > 2) continue; const lx = Math.abs(dx * F.nz - dz * F.nx); if (lx < d.hw && (!d.open || lx > d.ow - .24)) return true; } return false; };
  const inHole = (v, x, z) => v.out && rectSd(v.out, x, z) < .24 || v.holes && v.holes.some(h => { const lx = (x - v.x) * v.nz - (z - v.z) * v.nx + v.hx, lz = (x - v.x) * v.nx + (z - v.z) * v.nz + v.hz; return lx > h[0] && lx < h[1] && lz > h[2] && lz < h[3]; });
  const fixHoles = () => { for (const v of vols) if (v.holes && v.hx === undefined) { const F = Object.values(CX).find(f => f.at && Math.abs(f.nx - v.nx) < 1e-9 && Math.hypot(f.x - v.x, f.z - v.z) < 9); const dx = v.x - F.x, dz = v.z - F.z; v.hx = dx * F.nz - dz * F.nx; v.hz = dx * F.nx + dz * F.nz; } }; fixHoles();
  const ramps = vols.filter(v => v.stair);          // 楼梯底下太矮的地方不让钻
  // 在 (x,z)、当前脚高 y 附近能站到哪：取迈得上去的最高一层；站不住返回 null
  const buckets = new Map(), near = (x, z) => { const i = Math.floor(x / 2), j = Math.floor(z / 2), k = i * 1000 + j; let b = buckets.get(k); if (!b) { b = S.filter(q => Math.hypot(q.x - i * 2 - 1, q.z - j * 2 - 1) < q.r + 2.2); buckets.set(k, b); } return b; };
  // 分两步：layersAt 列出此处所有可能的层（只跟位置有关，检查脚本会缓存它），pickLayer 再按脚高和门、物件的状态挑一层
  const layersAt = (x, z, m = .24) => {
    const o = [], t = (h, v, g) => o.push({ h, v, g });
    { const L = near(x, z); let sd = 9, w = 0, yy = 0; for (const q of L) { const d = Math.hypot(x - q.x, z - q.z); if (d - q.r < sd) sd = d - q.r; const e = Math.max(0, q.yard ? d - q.r : d), k = 1 / (e * e + .02) ** 2; w += k; yy += k * q.y; } if (sd < -m) t(yy / w); }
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
    const h = nudge(12.95, -71.26, b => { b.kind = 'cx'; b.cx = 'G'; b.id = '祠堂'; }), K = CX.G = { ...frame(h.x, -h.z, Math.atan2(h.nx, h.nz) * 180 / Math.PI), W: h.w / 2, D: h.d / 2, L: h.y + .04 };
    nudge(7.62, -73.6, b => { b.d -= .9; b.x += b.nx * .45; b.z += b.nz * .45; }); nudge(9.82, -78.89, b => { b.x -= b.nx * .25; b.z -= b.nz * .25; });
    nudge(2.6, -84, b => { while (rectSd(STAGE, b.x, b.z) < 9 && (hit(b, STAGE, -.1) && hit(STAGE, b, -.1))) b.z -= .1; });
    const e = K.at(-K.W - .75, -1.62);
    LANES.exit = { name: '台后夹道', tier: 'one', surf: 'dirt', max: .6, pts: [[4.87, 82.1, .58], [4.87, 79.6, .56], [5.35, 77.7, .52], [7.6, 76.0, .56], [e[0], -e[1], .6]] }; mkLane('exit');
    for (const q of LANES.exit.S) q.y = mix(sy, K.L + .12, smooth(.9, LANES.exit.len - .5, q.s) * .35 + .65 * clamp((q.s - .9) / (LANES.exit.len - 1.4), 0, 1));
    vol(K, -K.W, K.W, -K.D, K.D, K.L, K.L, { cover: 1 });
    vol(K, -K.W - .9, -K.W + .45, -2.22, -1.02, K.L + .12, K.L, { axis: 'x', ease: .3, pass: 1 });
    { const p = K.at(.6, K.D + .95), y = laneY(p[0], p[1]); door('祠堂大门', '祠堂大门', vol(K, 0, 1.2, K.D - .5, K.D + 1.05, y, K.L, { ease: .4, pass: 1 }), -1, { F: K, lx: .6, lz: K.D, y: K.L }); const v = vols[vols.length - 1]; v.y0 = K.L; v.y1 = y; }

    // 横巷的门。side +1 表示从巷子 s 增大的那一侧开，0 表示两侧都能开
    const bar = (id, name, k, s, side, o = {}) => { const q = near(k, s), y = q.y; if (o.flat) for (const p of LANES[k].S) p.y = mix(y, p.y, smooth(.75, 2.4, Math.abs(p.s - q.s))); const D = { id, name, open: false, side, F: frame(q.x, -q.z, Math.atan2(q.tx, q.tz) * 180 / Math.PI), lx: 0, lz: 0, x: q.x, z: q.z, y, t: .2, ow: q.r, hw: q.r + .45, lane: k, bar: 1, ...o }; doors.push(D); bars.push(D); return D; };
    bar('主巷隘门', '隘门', 'main', 71, 1, { ow: .9, flat: 1, big: 1 }); bar('水圳隘门', '隘门', 'ditch', 24.2, 1, { ow: .85, flat: 1, big: 1 });
    bar('祠后巷下门', '祠后巷的柴门', 'back', 2.3, 1); bar('祠后巷坪门', '祠后巷的柴门', 'back', 22.4, 0);

    // 过街楼上层：骑在主巷上，从酒坊二层下三级进来，活板跳回巷子
    const o = OVER[0], E = CX.E = { ...frame(o.x, -o.z, Math.atan2(o.nx, o.nz) * 180 / Math.PI), L: 7.64, x0: -1.55, x1: 1.2, D: 1.95 }, A = CX.A, a = B.find(b => b.cx === 'A');
    nudge(3.6, -10.53, b => { b.x += .55; b.z += .1; });
    vol(E, E.x0, 2.3, -E.D, E.D, E.L, E.L, { cover: 1, out: a, holes: [[E.x1 - .24, 9, -.2, 9]] });
    vol(A, 4.15, 5.35, 5.2, 7.15, A.L1, E.L, { ease: .5, h: 2, bridge: 1 });
    { const c = E.at((E.x0 + E.x1) / 2, 0); Object.assign(o, { x: c[0], z: c[1], w: E.x1 - E.x0, y: E.L - .17, h: 2.6, cx: 'E' }); }
    // 一块闸板管两层：升着，楼面隔断、街面通；落下，楼面通、街面封死。两条横杆互为反面，永远只有一条挡着
    { const p = E.at(0, .2), g = E.gate = { ...frame(p[0], -p[1], Math.atan2(E.nx, E.nz) * 180 / Math.PI), lz: .2, x0: -1.25, x1: 1.1, h: 2.3, lo: laneY(p[0], p[1]), hi: E.L - .14 }; for (const up of [1, 0]) bars.push({ id: up ? '闸板楼面' : '闸板街面', slab: 1, F: g, lx: 0, lz: 0, x: g.x, z: g.z, y: up ? E.L : g.lo, t: .2, ow: up ? 1.4 : near('main', 27.8).r, hw: up ? 1.9 : near('main', 27.8).r + .45, lane: 'main', get open() { return (V.story.gate === 'up') !== !!up; } }); }
    // 大屋堂屋：三米大口装屏门，平时走西侧小门；屏门卸掉以后大口才通
    { const C = CX.C, m = vols.find(v => v.w === 3 && v.d === 2 && Math.hypot(v.x - C.at(0, 2)[0], v.z - C.at(0, 2)[1]) < .1); m.tag = 'screen'; vol(C, -3.55, -2.45, 1, 3, C.L0, C.L0, { cover: 1 }); }
    // 冷饭屋让出东北角：东墙就是大屋的西墙，顺着大屋的方向斜过去
    { const C = CX.C, b = B.find(b => b.kind === 'rice'), side = (x, z) => -5.18 - ((x - C.x) * C.nz - (z - C.z) * C.nx), w = (x, z) => side(b.x + b.nz * x + b.nx * z, b.z - b.nx * x + b.nz * z), o = w(0, 0), kx = w(1, 0) - o, kz = w(0, 1) - o; b.east = z => -(o + kz * z) / kx; rects.find(R => R.x === b.x && R.z === b.z).clip = side; CX.R = { ...frame(b.x, -b.z, Math.atan2(b.nx, b.nz) * 180 / Math.PI), L: b.y, table: [.05, -.5], tv: [-1.75, -1.72] };
      const t = CX.R.at(...CX.R.table), dx = t[0] - C.x, dz = t[1] - C.z, T = [dx * C.nz - dz * C.nx, b.y + .78, dx * C.nx + dz * C.nz], e = [-4.87, 13.05, -6.0]; const k = .31 / (e[0] - T[0]); CX.eye = { a: e, b: [-5.18, e[1] + (T[1] - e[1]) * k, e[2] + (T[2] - e[2]) * k], w: .15, h: .19 };
      // 门槛那块原来和屋里差 13 厘米接不上，人走不进去：往里接长
      const r = rects.find(R => R.w === 1 && R.d === 1.7 && R.y === b.y); r.d = 2.4; r.x -= r.nx * .1; r.z -= r.nz * .1; }     // 墙眼：斜着凿穿，正对饭桌
    E.trap = [-.15, 1.38]; const u = E.at(...E.trap); links.push({ id: '活板', oneway: 1, a: [u[0], E.L, u[1]], b: [u[0], laneY(u[0], u[1]), u[1]], down: '掀开活板跳下去' });
    fixHoles();
  }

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
        if (mz > .6 || vols.some(v => !v.bridge && !v.stair && Math.min(v.w, v.d) < 1.3 && rectSd(v, mx, mz) < .02) || CX.bank.some(q => Math.hypot(mx - q.x, mz - q.z) < q.r) || B.some(o => rectSd(o, mx, mz) < (o.kind === 'stage' ? mz > -77 ? 1.3 : .64 : .34))) continue;
        // 朝外法线
        let nX = laneSd(mx + .1, mz) - laneSd(mx - .1, mz), nZ = laneSd(mx, mz + .1) - laneSd(mx, mz - .1); const l = Math.hypot(nX, nZ) || 1; nX /= l; nZ /= l;
        const swap = (b[0] - a[0]) * nZ - (b[1] - a[1]) * nX < 0;
        segs.push({ a: swap ? b : a, b: swap ? a : b, nx: nX, nz: nZ });
      }
    }
  }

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
  const story = {
    top: false, stage: false, gate: 'up',                             // 开过顶门、上过戏台、闸板
    now: { coffin: 'attic', panels: true, plank: true, bench: false }, // 眼下摆出来的样子
    spot: {
      attic: [...CX.C.at(2.6, -5), CX.C.L2 + 1], topdoor: [...CX.C.at(0, -7.5), CX.C.L2 + 1], coffin: [cof.x - cof.tz * .56, cof.z + cof.tx * .56, cof.y + .8], screen: [...CX.C.at(0, 2), CX.C.L0 + 1.2], bench: [0, -73.8, YARDS[2].h + .5],
      plank: (() => { const q = LANES.gate.S.find(q => LANES.ditch.S.every(p => Math.hypot(p.x - q.x, p.z - q.z) > p.r - .12)); return [q.x, q.z, q.y]; })(),
    },
    vis: t => { const n = story.now; return { cofA: n.coffin === 'attic', cofB: n.coffin === 'lane', drag: n.coffin === 'lane', panels: n.panels, plank: n.plank, bench: n.bench, eyeD: !story.top, eyeL: story.top }[t]; },
    // 看不看得见：太近一律算看得见；视野外、隔着房子或山坡、三十米以外算看不见
    hidden: (P, [x, z, y]) => {
      const d = Math.hypot(x - P.x, z - P.z), D = Math.hypot(d, y - P.y); if (D < 7) return false; if (d > 30) return true;
      if ((-Math.sin(P.yaw) * (x - P.x) - Math.cos(P.yaw) * (z - P.z)) / d < .3) return true;
      for (let t = .5; t < d - .6; t += .35) { const f = t / d, X = mix(P.x, x, f), Z = mix(P.z, z, f), Y = mix(P.y, y, f); if (B.some(b => !b.open && b.kind !== 'stage' && rectSd(b, x, z) > 0 && rectSd(b, P.x, P.z) > 0 && rectSd(b, X, Z) < -.3 && Y < b.y + b.wall && Y > b.lo) || H(X, Z) > Y + .3 && laneSd(X, Z) > .6) return true; } return false;
    },
    // 物件与碰撞同步
    sync: () => { for (const o of obst) if (o.tag) { o.X ??= o.x; o.x = story.vis(o.tag) ? o.X : 1e6; } for (const v of vols) if (v.tag === 'screen') v.off = story.now.panels; },
    toCoffin: () => { story.now.coffin = 'lane'; doors.find(d => d.id === '大屋顶门').open = true; story.top = true; },
    // 每帧调用。返回是否换过东西
    tick: P => {
      const n = story.now, s = story.spot, h = k => story.hidden(P, s[k]); let c = 0;
      if (!story.top && doors.find(d => d.id === '大屋顶门').open) story.top = true;
      if (!story.stage && Math.abs(P.x) < 4 && P.z < -76.9 && P.z > -81 && P.y > CX.S.L + .5) story.stage = true;
      if (story.stage && n.coffin === 'attic' && h('attic') && h('topdoor') && h('coffin')) { story.toCoffin(); c = 1; }
      if (story.top && n.panels && h('screen')) { n.panels = false; c = 1; }
      if (story.top && n.plank && h('plank')) { n.plank = false; c = 1; }
      if (story.stage && !n.panels && !n.bench && h('bench')) { n.bench = true; c = 1; }
      if (c) story.sync(); return !!c;
    },
    // 调试与检查：0 初始，1 开过顶门，2 上过戏台
    set: (k, gate = 'up') => { story.top = k > 0; story.stage = k > 1; story.gate = gate; story.now = { coffin: 'attic', panels: k < 1, plank: k < 1, bench: k > 1 }; doors.find(d => d.id === '大屋顶门').open = k > 0; if (k > 1) story.toCoffin(); story.sync(); },
    // 闸板：两层都能操作；人在板下（那一层马上要被挡住的位置）就不动
    gateHot: P => { const g = CX.E.gate, dx = P.x - g.x, dz = P.z - g.z, lz = dx * g.nx + dz * g.nz, lx = dx * g.nz - dz * g.nx, up = Math.abs(P.fy - CX.E.L) < .6; if (!up && Math.abs(P.fy - g.lo) > .7 || Math.abs(lx) > 1.7 || Math.abs(lz) > 1.6) return 0; return (story.gate === 'up') !== up && Math.abs(lz) < .55 ? -1 : 1; },
  };
  for (const v of vols) v.home = v.bridge || v.pass || v.door ? null : ['A', 'C', 'D', 'E', 'G', 'S'].find(k => { const F = CX[k], dx = v.x - F.x, dz = v.z - F.z; return (Math.abs(F.nx - v.nx) < 1e-6 || Math.abs(F.nz - v.nx) < 1e-6) && Math.hypot(dx, dz) < (k === 'C' ? 7.6 : 6.5); });
  // 某个落脚点属于哪几栋屋子（不含过道）
  const homesAt = (x, z, y) => { const o = new Set(); for (const v of vols) if (v.home && !v.off && rectSd(v, x, z) < -.24 && !inHole(v, x, z) && Math.abs(volY(v, x, z) - y) < .06) o.add(v.home); for (const R of rects) if (R.clip && rectSd(R, x, z) < -.24 && R.clip(x, z) > .24 && Math.abs(R.y - y) < .06) o.add('冷饭屋'); return [...o]; };
  story.sync();

  Object.assign(V, { story, homesAt, vols, doors, bars, slides, inSlide, links, under, CX, volY, underSd, underAt, inHole, floorAt, layersAt, pickLayer, frame, laneAt, isStair, rnd, rr, clamp, mix, smooth, hash, noise, H, YARDS, LANES, S, B, OVER, segs, rects, obst, rectSd, laneSd, walkSd, laneY, walkY, corners });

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
