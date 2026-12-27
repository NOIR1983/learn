// 材质库：贴图来自 matlib.js，平铺和平均色在 matidx.js（都由 tools/materials.py 打包），这里只管怎么贴、怎么混、怎么受光。换图不用改这里。
// 混合全按世界坐标和离地高度算：大块色差、墙脚返潮、檐下水痕、缝里青苔、踩亮的路心、石灰剥落露夯土。
const MATS = { SUN: [-.30, .5736, -.7622],      // 主光方向（指向光）：戏台后山口，仰角 35 度，偏左一点，巷子两边墙才分得出明暗
  tier: 'high', lib: {}, has: k => typeof MATLIB !== 'undefined' && !!MATLIB[k] };
{
  const px = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
  // 先用一个像素的平均色顶着进村，大图在后台读好一张换一张；检查模式只有占位，不碰 matlib.js
  const flat = (rgb, k, srgb) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 1; g.fillStyle = `rgb(${rgb.map(v => Math.round(v))})`; g.fillRect(0, 0, 1, 1); const t = new THREE.Texture(c), q = MATLIB[k].k; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(q[0], q[1]); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  // 开局 40 米内看得见的先读先换：崖、路、草坡、林地、树、护坡石、木头
  const NEAR = ['crag', 'gravel', 'field', 'ground', 'bark', 'stone', 'wood'].filter(k => MATS.has(k)); let imgs = null;
  const fetchAll = () => imgs ||= (async () => {      // 一开始搭村子就在后台读、并行解码，搭完时近处的多半已经好了
    if (!window.MATIMG) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'matlib.js'; s.onload = ok; s.onerror = () => no(new Error('读不到 matlib.js')); document.body.append(s); });
    return [...NEAR, ...Object.keys(MATLIB).filter(k => !NEAR.includes(k))].flatMap(k => ['c', 'n'].map(w => { const im = new Image(); im.src = window.MATIMG[k][w]; window.MATIMG[k][w] = 0; return [k, w, im, im.decode()]; }));
  })();
  MATS.load = () => { for (const k in MATLIB) MATS.lib[k] = { c: flat(MATLIB[k].a, k, 1), n: flat([128, 128, MATLIB[k].r], k) }; if (!window.__LOW) fetchAll().catch(() => 0); };
  // main.js 搭完村、亮出“进村”按钮以后立刻调这里：近处的没换完就先把按钮收回去，换完再给
  MATS.stream = () => MATS.ready ||= window.__LOW ? Promise.resolve() : (async () => {
    const go = document.querySelector('#go'), msg = document.querySelector('#msg'), said = msg && msg.textContent; if (go) go.hidden = true; if (msg) msg.textContent = '上色……'; window.__ready = 0; let open = () => { open = () => 0; if (go) go.hidden = false; if (msg) msg.textContent = said; window.__ready = 1; MATS.openAt = performance.now(); };
    const put = async ([k, w, im, ok]) => { await ok; const t = MATS.lib[k][w]; t.dispose(); t.source = new THREE.Source(im); t.needsUpdate = true; };
    try { const L = await fetchAll(), n = NEAR.length * 2; await Promise.all(L.slice(0, n).map(put)); const t0 = performance.now(); await fillGround(1); MATS.groundMs = performance.now() - t0; open(); for (const q of L.slice(n)) { await put(q); await new Promise(r => setTimeout(r, 40)); } } catch (e) { console.warn('贴图没读全，先用平均色：' + e.message); }
    open(); await fillGround(0);
  })();

  // 统一修贴图坐标：一片面（surf 或盒子的一面）里被拉长、放大得离谱的占到一成，就整片重铺。竖面按水平弧长和高度铺，弯墙也不断；平面按平面图铺；木头顺着长边走。没毛病的一个数不动
  const SPAN = { earth: [3, 1.5], plaster: [3, 1.5], stone: [2.2, 1.22, 1.35], brick: [3, 1.5, 1.2], cobble: [1.77, 1.5], pave: [1.7, 1.6], ground: [3, 2.2], field: [3, 2.2], wood: [2.13, 2.3] };      // 一个贴图单位合几米、容许拉长几倍
  MATS.fixed = {};
  MATS.uv = (k, geo) => {
    const cf = SPAN[k]; if (!cf) return geo; const P = geo.attributes.position.array, T = geo.attributes.uv.array, NN = geo.attributes.normal.array, I = geo.index.array, n = P.length / 3, up = new Int32Array(n).map((_, i) => i), find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
    for (let i = 0; i < I.length; i += 3) { const a = find(I[i]); up[find(I[i + 1])] = a; up[find(I[i + 2])] = a; }
    const S = new Map(), get = r => { let q = S.get(r); if (!q) S.set(r, q = { A: 0, B: 0, t: [], n: [0, 0, 0] }); return q; }; let all = 0, hit = 0;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i], b = I[i + 1], c = I[i + 2], ex = P[b * 3] - P[a * 3], ey = P[b * 3 + 1] - P[a * 3 + 1], ez = P[b * 3 + 2] - P[a * 3 + 2], fx = P[c * 3] - P[a * 3], fy = P[c * 3 + 1] - P[a * 3 + 1], fz = P[c * 3 + 2] - P[a * 3 + 2], nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx, A = Math.hypot(nx, ny, nz) / 2, q = get(find(a)); q.t.push(i); if (A < 1e-6) continue; q.A += A; q.n[0] += nx; q.n[1] += ny; q.n[2] += nz; all += A;
      const u1 = T[b * 2] - T[a * 2], v1 = T[b * 2 + 1] - T[a * 2 + 1], u2 = T[c * 2] - T[a * 2], v2 = T[c * 2 + 1] - T[a * 2 + 1], D = u1 * v2 - u2 * v1; let bad = Math.abs(D) < 1e-9; if (!bad) { const U = [(ex * v2 - fx * v1) / D, (ey * v2 - fy * v1) / D, (ez * v2 - fz * v1) / D], W = [(fx * u1 - ex * u2) / D, (fy * u1 - ey * u2) / D, (fz * u1 - ez * u2) / D], uu = U[0] ** 2 + U[1] ** 2 + U[2] ** 2, vv = W[0] ** 2 + W[1] ** 2 + W[2] ** 2, uv = U[0] * W[0] + U[1] * W[1] + U[2] * W[2], m = (uu + vv) / 2, d = Math.sqrt(((uu - vv) / 2) ** 2 + uv * uv), s1 = Math.sqrt(m + d), s2 = Math.sqrt(Math.max(1e-9, m - d)), s = Math.sqrt(s1 * s2); bad = s1 / s2 > cf[1] || s > cf[0] * 1.7 || k !== 'wood' && s < (cf[2] || cf[0]) / 2.2; }
      if (bad) q.B += A;
    }
    for (const q of S.values()) {
      if (q.A < (k === 'wood' ? .02 : .003) || q.B < q.A * .1) continue; hit += q.A; const s = cf[0], l = Math.hypot(...q.n) || 1, fn = q.n.map(v => v / l), flat = l > q.A * 1.98;
      if (k === 'wood') { if (!flat) continue; let L = 0, d = null; for (const i of q.t) for (let j = 0; j < 3; j++) { const a = I[i + j], b = I[i + (j + 1) % 3], e = [0, 1, 2].map(m => P[b * 3 + m] - P[a * 3 + m]), m = Math.hypot(...e); if (e && m > L) { L = m; d = e; } }     // 最长的边多半是对角线，取和它最近的一条正边
        let best = 0, g = d; for (const i of q.t) for (let j = 0; j < 3; j++) { const a = I[i + j], b = I[i + (j + 1) % 3], c = I[i + (j + 2) % 3], e = [0, 1, 2].map(m => P[b * 3 + m] - P[a * 3 + m]), f = [0, 1, 2].map(m => P[c * 3 + m] - P[b * 3 + m]), m = Math.hypot(...e), cs = Math.abs(e[0] * f[0] + e[1] * f[1] + e[2] * f[2]) / (m * Math.hypot(...f) || 1); if (cs < .35 && m > best) { best = m; g = e; } }
        const m = Math.hypot(...g), v = g.map(x => x / m), u = [fn[1] * v[2] - fn[2] * v[1], fn[2] * v[0] - fn[0] * v[2], fn[0] * v[1] - fn[1] * v[0]]; for (const i of q.t) for (let j = 0; j < 3; j++) { const a = I[i + j]; T[a * 2] = (P[a * 3] * u[0] + P[a * 3 + 1] * u[1] + P[a * 3 + 2] * u[2]) / s; T[a * 2 + 1] = (P[a * 3] * v[0] + P[a * 3 + 1] * v[1] + P[a * 3 + 2] * v[2]) / s; } continue; }
      if (Math.abs(fn[1]) > .75 && l > q.A * 1.5) { for (const i of q.t) for (let j = 0; j < 3; j++) { const a = I[i + j]; T[a * 2] = P[a * 3] / s; T[a * 2 + 1] = -P[a * 3 + 2] / s; } continue; }
      // 竖面：沿边一步步推，每步按两头的法线定水平方向
      const nb = new Map(), link = (a, b) => { let e = nb.get(a); if (!e) nb.set(a, e = []); e.push(b); }; for (const i of q.t) for (let j = 0; j < 3; j++) { const a = I[i + j], b = I[i + (j + 1) % 3]; link(a, b); link(b, a); } const seen = new Set();
      for (const a0 of nb.keys()) { if (seen.has(a0)) continue; const h0 = Math.hypot(NN[a0 * 3], NN[a0 * 3 + 2]) || 1; T[a0 * 2] = (P[a0 * 3] * NN[a0 * 3 + 2] - P[a0 * 3 + 2] * NN[a0 * 3]) / h0 / s; T[a0 * 2 + 1] = P[a0 * 3 + 1] / s; seen.add(a0); const Q = [a0];
        for (let h = 0; h < Q.length; h++) { const a = Q[h]; for (const b of nb.get(a)) { if (seen.has(b)) continue; seen.add(b); Q.push(b); let nx = NN[a * 3] + NN[b * 3], ny = NN[a * 3 + 1] + NN[b * 3 + 1], nz = NN[a * 3 + 2] + NN[b * 3 + 2]; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m; let tx = nz, tz = -nx, tl = Math.hypot(tx, tz); if (tl < .15) { tx = 1; tz = 0; tl = 1; } tx /= tl; tz /= tl; const bx = ny * tz, by = nz * tx - nx * tz, bz = -ny * tx, dx = P[b * 3] - P[a * 3], dy = P[b * 3 + 1] - P[a * 3 + 1], dz = P[b * 3 + 2] - P[a * 3 + 2]; T[b * 2] = T[a * 2] + (dx * tx + dz * tz) / s; T[b * 2 + 1] = T[a * 2 + 1] + (dx * bx + dy * by + dz * bz) / s; } } }
    }
    (MATS.fixed[k] ||= [0, 0])[0] += hit; MATS.fixed[k][1] += all;
    if (k === 'plaster') {      // 剥落要认得墙头和墙脚：每半米一列，记下这一列石灰的顶和底，离得越近数越大
      const C = new Map(), key = i => Math.round(P[i * 3] * 2) + ',' + Math.round(P[i * 3 + 2] * 2), put = (kk, y) => { const q = C.get(kk); if (!q) C.set(kk, [y, y]); else { q[0] = Math.min(q[0], y); q[1] = Math.max(q[1], y); } }; for (let i = 0; i < I.length; i += 3) for (let j = 0; j < 3; j++) { const a = I[i + j], b = I[i + (j + 1) % 3], L = Math.ceil(Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 2] - P[b * 3 + 2]) * 3); for (let t = 0; t <= L; t++) { const f = L ? t / L : 0; put(Math.round((P[a * 3] + (P[b * 3] - P[a * 3]) * f) * 2) + ',' + Math.round((P[a * 3 + 2] + (P[b * 3 + 2] - P[a * 3 + 2]) * f) * 2), P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * f); } }
      const W = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const q = C.get(key(i)); if (!q) continue; if (q[1] - q[0] < 1.4) { W[i * 2] = W[i * 2 + 1] = 10; continue; } W[i * 2] = q[1] - P[i * 3 + 1] + 1; W[i * 2 + 1] = P[i * 3 + 1] - q[0] + 1; } geo.setAttribute('aW', new THREE.BufferAttribute(W, 2));      // 存“离顶几米＋1、离底几米＋1”，0 表示不知道
    }
    return geo;
  };
  // 地面高程图：先算进村路那一段（near），其余进村后一小段一小段补
  const fillGround = async near => {
    const t = UN.uGd.value; if (!t || !t.isDataTexture || window.__LOW) return; const w = GW * 2, h = GH * 2, d = t.image.data, J = Math.ceil((8 - GZ) * 2);
    for (let j = near ? J : 0, t0 = performance.now(); j < (near ? h : J); j++) { for (let i = 0; i < w; i++) { const x = GX + (i + .5) / 2, z = GZ + (j + .5) / 2, A = z > 8 && V.approach; let y, s; if (A) { s = A.sd(x, z); y = s < 0 ? A.y(x, z) : V.land(x, z).h; } else { s = V.walkSd(x, z); y = V.walkY(x, z); } const o = (j * w + i) * 4; d[o] = y; d[o + 1] = Math.max(-2, Math.min(4, s)); } if (!near && performance.now() - t0 > 6) { await new Promise(r => setTimeout(r, 12)); t0 = performance.now(); } }
    t.needsUpdate = true;
  };
  // 一张会平铺的杂色图：R 大块、G 中等、B 细碎、A 竖向流痕用
  const NZ = 256, noiseTex = () => {
    if (window.__LOW) return px(128, 128, 128);
    const h = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }, vn = (u, v, p, s) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const g = (m, n) => h(m % p, n % p, s); return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
    const d = new Uint8Array(NZ * NZ * 4); for (let y = 0; y < NZ; y++) for (let x = 0; x < NZ; x++) for (let c = 0; c < 4; c++) { let p = [4, 8, 24, 12][c], r = 0, a = .5; for (let o = 0; o < 4; o++) { r += a * vn(x / NZ, y / NZ, p, c * 9 + o); a *= .5; p *= 2; } d[(y * NZ + x) * 4 + c] = 255 * Math.min(1, Math.max(0, (r / .9375 - .5) * 1.7 + .5)); }
    const t = new THREE.DataTexture(d, NZ, NZ); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  };
  // 地面高程图：R 地面高，G 离路边多远（负数在路上）。半米一格
  const GX = -44, GZ = -96, GW = 96, GH = 168, groundTex = () => {
    if (window.__LOW) return px(0, 0, 0); const w = GW * 2, h = GH * 2, d = new Float32Array(w * h * 4);
    for (let i = 0; i < d.length; i += 4) { d[i] = -99; d[i + 1] = 4; }                                                  // 先当离地很高，返潮、泥脚等进村后再算
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;      // 浮点图不做线性过滤，着色器里自己插
  };
  const UN = { uNz: { value: null }, uGd: { value: null }, uEarC: { value: null }, uEarN: { value: null }, uFlC: { value: null }, uFlN: { value: null } };

  MATS.UN = UN;      // 雾也要用地面高程图（main.js）
  const VP = `uniform sampler2D uGd; varying vec2 vGd;
    #if KIND == 1 || KIND == 3 || KIND == 4
      uniform sampler2D map; varying vec3 vLm;      // 贴图的大块底色在顶点里取，逐像素取一次太贵
    #endif
    #if KIND == 2
      attribute vec2 aW; varying vec2 vW;
    #endif
    vec2 gdAt(vec2 p){ vec2 q = (p - vec2(${GX}., ${GZ}.)) * 2. - .5, i = floor(q), f = q - i; ivec2 a = ivec2(clamp(i, vec2(0.), vec2(${GW * 2 - 2}., ${GH * 2 - 2}.)));
    #ifdef LOWQ
      return texelFetch(uGd, a + ivec2(step(.5, f)), 0).xy;      // 低档一次取数，顶点多，省在这里最值
    #endif
      return mix(mix(texelFetch(uGd, a, 0).xy, texelFetch(uGd, a + ivec2(1, 0), 0).xy, f.x), mix(texelFetch(uGd, a + ivec2(0, 1), 0).xy, texelFetch(uGd, a + ivec2(1, 1), 0).xy, f.x), f.y); }`;
  const VM = 'vec3 gwp = (modelMatrix * vec4(transformed, 1.)).xyz; vGd = gdAt(gwp.xz); vGd.x = gwp.y - vGd.x;\n#if KIND == 2\nvW = aW;\n#endif\n#if KIND == 1 || KIND == 3 || KIND == 4\nvLm = textureLod(map, vMapUv, 6.).rgb;\n#endif';
  const FP = 'uniform sampler2D uNz, uEarC, uEarN, uFlC, uFlN; \n#if KIND == 2\nvarying vec2 vW;\n#endif\n#if KIND == 1 || KIND == 3 || KIND == 4\nvarying vec3 vLm;\n#endif';
  // 取色与混合。KIND：1 墙（夯土、砖） 2 石灰 3 块石 4 石板、卵石 5 木 6 瓦 7 地
  const FMAP = `
    vec4 lc = texture2D(map, vMapUv), ln = texture2D(normalMap, vNormalMapUv); vec3 gN = normalize(cross(dFdx(vFW), dFdy(vFW))); float hg = vGd.x, rgh = ln.b;
    vec2 nq = vec2(vFW.x * .83 + vFW.z * .56, vFW.y + (vFW.x - vFW.z) * .31); vec4 n1 = texture2D(uNz, nq * .043), n2 = texture2D(uNz, nq * .19 + .37);
    float out1 = 1. - clamp(vE.x, 0., 1.), wallk = 1. - smoothstep(.35, .75, abs(gN.y)), upk = smoothstep(.5, .85, gN.y); float edge = 0.;
    #if KIND == 2
      // 从墙脚返潮处、檐下漏水处往里掉，大片连着；中间只在少数几处开大口子，其余整面是好的，不撒小斑
      float dT = vW.x > .5 ? vW.x - 1. : 3., dB = min(vW.y > .5 ? vW.y - 1. : 9., max(hg, 0.)), foot = smoothstep(1.0 * (.1 + 1.2 * n1.r), .0, dB), eave = smoothstep(.75 * (.1 + 1.2 * n1.g), .0, dT) * smoothstep(.42, .62, n1.b), big = smoothstep(.62, .84, texture2D(uNz, nq * .03 + .21).r);
      float want = 1.06 * max(foot, max(eave, big * .7)) - .1, bigP = .5; vec2 pdx = dFdx(vMapUv), pdy = dFdy(vMapUv); if (want > .02) bigP = textureGrad(normalMap, vNormalMapUv * .31 + .13, pdx * .31, pdy * .31).b; float pe = .62 * bigP + .38 * ln.b + .05 * (n2.b - .5), kp = smoothstep(1. - want - .008, 1. - want + .008, pe) * step(.02, want); edge = smoothstep(1. - want - .035, 1. - want - .005, pe) * (1. - kp) * step(.02, want);
      vec4 ec = vec4(0.), en = ln; if (kp > 0.) { ec = textureGrad(uEarC, vMapUv, pdx, pdy); en = textureGrad(uEarN, vNormalMapUv, pdx, pdy); }      // 没剥落的地方不取底下那层土
      lc.rgb = mix(lc.rgb * (1. + .2 * edge) * mix(vec3(1.), vec3(.8, .79, .72), smoothstep(.0, .5, want) * (1. - edge)), ec.rgb * mix(.3, 1., smoothstep(0., .05, pe - 1. + want)), kp); ln = mix(ln, en, kp); rgh = mix(.86, en.b, kp);     // 剥落口：石灰翘边发亮，里圈的夯土压在影子里
    #endif
    #ifdef FARMIX
      vec3 lf = texture2D(map, vMapUv * .21 + .37).rgb, l0 = textureLod(map, vMapUv, 10.).rgb; lc.rgb *= mix(vec3(1.), lf / max(l0, vec3(.004)), .55);     // 大尺度再叠一遍自己，压掉平铺的格子
    #endif
    #if KIND == 1 || KIND == 3 || KIND == 4
      // 大墙降噪：贴图自己的细纹收掉四到五成，十米外再收；龟裂、碎口只在墙脚和少数几块地方留着
      { vec3 lm = vLm; float fd0 = smoothstep(4., 14., length(vViewPosition)), kd = KIND == 4 ? mix(.72, .5, fd0) : KIND == 3 ? mix(.74, .66, fd0) : EARTHK > .5 ? .3 : mix(.52, .32, fd0); float hot = KIND == 1 ? max(EARTHK > .5 ? smoothstep(.45, .2, hg) * .8 : smoothstep(.7, .15, hg), (1. - EARTHK) * smoothstep(.66, .8, n2.r)) * (1. - fd0) : 0.;
      #ifdef DRYK
        kd = .92;
      #endif
       kd = mix(kd, .9, hot * wallk); lc.rgb = mix(lm, min(lc.rgb, lm * (KIND == 1 ? 1.6 : 2.2)), kd); ln.xy = mix(vec2(.5), ln.xy, min(1., kd + .16)); }
    #endif
    float cl = dot(lc.rgb, vec3(.3, .59, .11)), cav = smoothstep(.13, .035, cl);
    float macro = (n1.r - .5) * (KIND == 1 ? .95 : KIND == 3 ? .8 : .5) + (n2.g - .5) * (KIND == 1 || KIND == 3 ? .12 : .26); vec3 tn = vec3(1. + macro) * mix(vec3(1.035, 1., .955), vec3(.96, 1., 1.035), n1.g);
    float wet = 0.;
    #if KIND <= 3 || KIND == 5
      float damp = smoothstep(KIND == 3 ? .45 : .75, .0, hg - .7 * (n1.b - .35) - .5 * (n2.r - .5)) * wallk * out1 * step(-1.2, hg); wet = damp;
      
      #ifdef LOWQ
        float run = smoothstep(.62, .8, n2.a) * .5 * wallk * out1;
      #else
        float run = smoothstep(.56, .8, texture2D(uNz, vec2((vFW.x + vFW.z * .7) * .5, vFW.y * .035 + .2)).a) * wallk * out1;
      #endif
      tn *= 1. - .34 * run * (.35 + n1.b); wet = max(wet, run * .4);
      tn *= mix(vec3(1.), vec3(.64, .65, .6), damp);
      tn = mix(tn, tn * vec3(.84, .93, .7), smoothstep(.55, .9, n2.r + .35 * damp - .1) * ((EARTHK > .5 ? .06 : .25) + .75 * damp) * out1 * ${'MOSSK'});
    #endif
    #if KIND == 3 || KIND == 4
      float ms = smoothstep(.45, .72, n1.g * .6 + n2.r * .5 + .22 * cav * SEAM - .08 + MOFF) * mix(1., .55 + .9 * n2.b, MOFF * 8.) * out1; float mk = ms * mix(MKB, 1., cav * SEAM); lc.rgb = mix(lc.rgb, vec3(.054, .06, .034) * (.6 + cl * 5.), mk * .55); rgh = mix(rgh, 1., mk);
    #endif
    #if KIND == 4
      float path = smoothstep(.05, -.55, vGd.y) * smoothstep(.5, .1, abs(hg)) * upk, wz = max(smoothstep(7., 4., length(vFW.xz - vec2(13.3, -15.7))), smoothstep(11., 14., vFW.x) * smoothstep(-20., -23., vFW.z) * smoothstep(-53., -50., vFW.z)), pud = smoothstep(.5, .75, n2.g * .7 + n1.b * .4 - .02) * upk * out1 * wz; tn *= (1. + .42 * path * smoothstep(.3, .62, n2.b * .5 + n2.g * .5) * (1. - ms)) * mix(.72, 1.12, smoothstep(.25, .75, n2.r)) * mix(1., .7, pud); rgh = mix(rgh, rgh * .72, path);      // 还没下雨：只有井边、水圳边是湿的
      wet = max(wet, max(mix(.12, .45, wz) * upk * out1, pud)); rgh = mix(rgh, .17, pud * .8);
    #endif
    #if KIND == 6
      float ms = smoothstep(.55, .8, n1.r * .55 + n2.r * .55) * out1; lc.rgb = mix(lc.rgb, vec3(.05, .06, .03) * (.5 + cl * 9.), ms * .55); rgh = mix(rgh, 1., ms); wet = .35 * out1;
    #endif
    #if KIND == 7
      wet = smoothstep(.55, .8, n2.g) * .5 * out1;
    #endif
    #if KIND == 4
      float fl = smoothstep(.45, .7, vE.x) * upk; vec2 fuv = vec2(vFW.x, -vFW.z) * .455; vec3 fn1 = vec3(.5, .5, .85);
      #ifdef LOWQ
        #define FLC(u) texture2D(uFlC, u)
      #else
        #define FLC(u) textureGrad(uFlC, u, fdx, fdy)
        vec2 fdx = dFdx(fuv), fdy = dFdy(fuv); if (fl > 0.) fn1 = textureGrad(uFlN, fuv, fdx, fdy).rgb;
      #endif
      lc.rgb *= .88; if (fl > 0.) { lc.rgb = mix(lc.rgb, FLC(fuv).rgb * 1.3, fl); rgh = mix(rgh, max(fn1.b, .8), fl); tn = mix(tn, vec3(1. + macro * .7), fl); wet *= 1. - fl; pud *= 1. - fl; }     // 屋里不铺青石：换成踩实的土地
    #endif
    #ifdef DRYK
      { float g = dot(tn, vec3(.3, .59, .11)); tn = mix(tn, vec3(g), .6); float q = dot(lc.rgb, vec3(.3, .59, .11)); lc.rgb = mix(lc.rgb, vec3(q) * vec3(1.03, 1., .95), .55); wet *= .45; rgh = max(rgh, .8); }     // 崖壁：苔只留一点灰绿，湿的地方发暗，不整面反光
    #endif
    #if KIND <= 3
      { float dk = smoothstep(.12 + .16 * n2.g, .02, hg) * step(-.6, hg) * wallk * out1; tn *= mix(vec3(1.), vec3(.42, .40, .36), dk * .85); rgh = mix(rgh, 1., dk); }      // 墙脚一道脏带：溅泥、积尘，高低不齐
    #endif
    #if KIND == 4 || KIND == 7
      { float ek = smoothstep(-.24 - .2 * n2.g, -.02, vGd.y) * smoothstep(.6, .2, vGd.y) * smoothstep(.4, .15, abs(hg)) * out1; tn *= mix(vec3(1.), vec3(.55, .5, .42), ek * .8); rgh = mix(rgh, 1., ek * .7); }      // 路边挨着墙的地方积泥
    #endif
    lc.rgb *= tn;
    #if (KIND <= 3 || KIND == 5) && !defined(LOWQ)
      // 贴到跟前，贴图不够细了，补一层毫米级的砂粒和细纹；一米外没有
      float nearK = smoothstep(.9, .25, length(vViewPosition)); vec2 gx = vMapUv * 9., dgx = dFdx(gx), dgy = dFdy(gx);
      if (nearK > 0.) { vec4 g1 = textureGrad(uNz, gx, dgx, dgy), g2 = textureGrad(uNz, gx.yx * 3.7 + .31, dgx.yx * 3.7, dgy.yx * 3.7); float gr = (g1.b - .5) * (KIND <= 2 ? .12 : .9) + (g2.b - .5) * (KIND <= 2 ? .4 : .8) + (g2.g - .5) * .35; lc.rgb *= 1. + nearK * clamp(gr, -.55, KIND <= 2 ? .3 : .7); ln.xy += nearK * .28 * (vec2(g1.b, g2.b) - .5); rgh = clamp(rgh - nearK * gr * .12, .3, 1.); }
    #endif
    #if KIND == 5
      float foot = smoothstep(.15, .02, hg - .1 * (n2.g - .5)) * step(-.3, hg) * out1 * (.35 + .65 * smoothstep(.35, .6, n2.a)); lc.rgb = mix(lc.rgb, vec3(.036, .042, .024) * (.5 + 6. * cl), foot * .7);     // 木脚沾地的一截发黑带苔
      rgh = max(rgh, .74);
    #endif
    rgh = clamp(mix(rgh, rgh * .55, wet), .12, 1.); diffuseColor *= lc;`;
  const FNOR = `
    #ifdef USE_NORMALMAP_TANGENTSPACE
      vec3 mapN; mapN.xy = ln.xy * 2. - 1.; mapN.xy *= normalScale; mapN.z = sqrt(max(.04, 1. - dot(mapN.xy, mapN.xy)));
      #if KIND == 4
        mapN.xy *= 1. - .75 * pud;
      #endif
      normal = normalize( tbn * mapN );
      #if KIND == 4
        if (fl > 0.) { vec2 q = fn1.xy * 2. - 1.; normal = normalize(mix(normal, normalize((viewMatrix * vec4(q.x, 1., -q.y, 0.)).xyz), fl)); }
      #endif
    #endif`;
  // 天光反在湿石头上：没有环境贴图，按反射方向取雾色的深浅；屋里、背阴处按烘焙明暗收住
  const FSKY = `
    #ifdef SPK
      { vec3 sp = totalSpecular * (1. - SPK); float m = max(sp.r, max(sp.g, sp.b)), cp = .02 + .6 * max(totalDiffuse.r, max(totalDiffuse.g, totalDiffuse.b)); outgoingLight += sp * min(1., cp / max(m, 1e-4)) - totalSpecular; }     // 木头、墙吃不住高光：灯贴近、视线擦着墙时，别冒碎白点
    #endif
    #ifdef WETREF
    { vec3 vD = normalize(vFW - cameraPosition), wN = normalize((vec4(normal, 0.) * viewMatrix).xyz), rD = reflect(vD, wN); float nv = clamp(dot(-vD, wN), 0., 1.), gl = 1. - rgh; float fz = .03 + max(gl - .03, 0.) * pow(1. - nv, 5.); float oc = smoothstep(.12, .75, dot(vColor, vec3(.333))); outgoingLight += fogColor * (.85 + .5 * clamp(rD.y, 0., 1.)) * fz * gl * oc * out1 * smoothstep(-.1, .25, rD.y) * WETREF
      #if KIND == 4
        * mix(.25, 1., wz)
      #endif
      ; }
    #endif`;
  const DEF = {
    earth: { KIND: 1, ns: .95 }, brick: { KIND: 1, ns: .9 }, plaster: { KIND: 2, ns: 1 }, stone: { KIND: 3, ns: 1.05, ref: .7, seam: 1 }, pave: { KIND: 4, ns: 1.2, ref: .95, seam: .3 }, cobble: { KIND: 4, ns: 1.1, ref: 1, seam: 1 }, wood: { KIND: 5, ns: .9 }, bark: { KIND: 5, ns: .9 }, tile: { KIND: 6, ns: 1.1, ref: .55 }, ground: { KIND: 7, ns: 1, far: 1 }, crag: { KIND: 3, ns: .75, seam: .6, far: 1, dry: 1 }, field: { KIND: 7, ns: 1, far: 1 }, gravel: { KIND: 7, ns: 1, ref: .4, far: 1 },
  };
  // 小物件和布没有贴图，只有顶点色：按世界坐标加一层旧渍和粗糙度起伏，布再加一点纱纹，免得像塑料
  MATS.plain = (k, U, o) => {
    if (!UN.uNz.value) { UN.uNz.value = noiseTex(); UN.uGd.value = groundTex(); } const m = new THREE[MATS.tier === 'low' ? 'MeshLambertMaterial' : 'MeshStandardMaterial']({ vertexColors: true, ...(MATS.tier === 'low' ? {} : { roughness: 1, metalness: 0 }), ...o }); m.name = k; m.defines = { ...m.defines, ...(k === 'cloth' ? { NEARC: 1, WEAVE: 1 } : {}) };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uNz: UN.uNz }); s.fragmentShader = s.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D uNz;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 pq = vec2(vFW.x * .8 + vFW.z * .6, vFW.y + (vFW.x - vFW.z) * .4); vec4 p1 = texture2D(uNz, pq * .9), p2 = texture2D(uNz, pq * 4.3 + .3); float grime = (p1.g - .5) * .3 + (p2.b - .5) * .22; diffuseColor.rgb *= 1. + grime; float rgh = clamp(.62 + .5 * (p1.r - .5) + .3 * (p2.g - .5), .38, .95);
      #ifdef WEAVE
        float wd = length(vFW - cameraPosition); rgh = .95; diffuseColor.rgb *= 1. + .16 * (sin(pq.x * 1500.) * sin(pq.y * 1500.)) * smoothstep(1.6, .4, wd);
      #endif`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rgh;'); };
    m.customProgramCacheKey = () => 'plain' + k + MATS.tier; return m;
  };
  MATS.aniso = n => { for (const k in MATS.lib) for (const w of ['c', 'n']) { const t = MATS.lib[k][w]; if (t.anisotropy !== n) { t.anisotropy = n; if (t.image) t.needsUpdate = true; } } };
  // 高、中档走带粗糙度的标准受光；低档走最省的漫反射，贴图和混合一样，所以三档颜色对得上
  MATS.make = (k, U) => {
    const D = DEF[k], L = MATS.lib[k], low = MATS.tier === 'low'; if (!D || !L) return null; if (!UN.uNz.value) { UN.uNz.value = noiseTex(); UN.uGd.value = groundTex(); } UN.uEarC.value = MATS.lib.earth.c; UN.uEarN.value = MATS.lib.earth.n; UN.uFlC.value = MATS.lib.floor.c; UN.uFlN.value = MATS.lib.floor.n;
    const m = new THREE[low ? 'MeshLambertMaterial' : 'MeshStandardMaterial']({ vertexColors: true, map: L.c, normalMap: L.n, normalScale: new THREE.Vector2(D.ns, D.ns), ...(low ? {} : { roughness: 1, metalness: 0 }) }); m.name = k;
    m.defines = { ...m.defines, KIND: D.KIND, SEAMK: D.KIND === 3 ? (D.dry ? '.2' : '1.15') : '.5', EARTHK: k === 'earth' ? '1.' : '0.', MOSSK: k === 'wood' || k === 'bark' ? '.4' : '1.', SEAM: (D.seam || 0).toFixed(2), MOFF: D.KIND === 4 ? '.1' : '0.', MKB: D.KIND === 4 ? '.75' : '.2', ...(D.far && !low ? { FARMIX: 1 } : {}), ...(low ? { LOWQ: 1 } : {}), ...(D.dry ? { DRYK: 1 } : {}), ...(!low && (!D.ref || D.KIND === 3 || D.KIND === 4) ? { SPK: D.KIND === 5 || D.dry ? '.85' : D.ref ? '.15' : '.5' } : {}), ...(D.ref && !low ? { WETREF: D.ref.toFixed(2) } : {}) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, UN); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <project_vertex>', '#include <project_vertex>\n' + VM);
      s.fragmentShader = s.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\n' + FP).replace('#include <map_fragment>', '').replace('#include <color_fragment>', FMAP + '\n#include <color_fragment>').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rgh;').replace('#include <normal_fragment_maps>', FNOR).replace('#include <opaque_fragment>', FSKY + '\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'lib' + k + low; return m;
  };
}
