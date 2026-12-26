// 材质库：贴图来自 matlib.js，平铺和平均色在 matidx.js（都由 tools/materials.py 打包），这里只管怎么贴、怎么混、怎么受光。换图不用改这里。
// 混合全按世界坐标和离地高度算：大块色差、墙脚返潮、檐下水痕、缝里青苔、踩亮的路心、石灰剥落露夯土。
const MATS = { tier: 'high', lib: {}, has: k => typeof MATLIB !== 'undefined' && !!MATLIB[k] };
{
  const px = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
  // 先用一个像素的平均色顶着进村，大图在后台读好一张换一张；检查模式只有占位，不碰 matlib.js
  const flat = (rgb, k, srgb) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 1; g.fillStyle = `rgb(${rgb.map(v => Math.round(v))})`; g.fillRect(0, 0, 1, 1); const t = new THREE.Texture(c), q = MATLIB[k].k; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(q[0], q[1]); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  MATS.load = () => { for (const k in MATLIB) MATS.lib[k] = { c: flat(MATLIB[k].a, k, 1), n: flat([128, 128, MATLIB[k].r], k) }; };
  MATS.stream = () => MATS.ready ||= window.__LOW ? Promise.resolve() : (async () => {
    await fillGround();
    if (!window.MATIMG) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'matlib.js'; s.onload = ok; s.onerror = () => no(new Error('读不到 matlib.js')); document.body.append(s); });
    const all = Object.keys(MATLIB).flatMap(k => ['c', 'n'].map(w => { const im = new Image(); im.src = window.MATIMG[k][w]; window.MATIMG[k][w] = 0; return [k, w, im, im.decode()]; }));      // 解码并行，上显卡一张一张来，免得卡一大下
    for (const [k, w, im, ok] of all) { await ok; const t = MATS.lib[k][w]; t.dispose(); t.source = new THREE.Source(im); t.needsUpdate = true; await new Promise(r => setTimeout(r, 40)); }
  })().catch(e => console.warn('贴图没读全，先用平均色：' + e.message));

  const fillGround = async () => {
    const t = UN.uGd.value; if (!t || !t.isDataTexture || window.__LOW) return; const w = GW * 2, h = GH * 2, d = t.image.data;
    for (let j = 0, t0 = performance.now(); j < h; j++) { for (let i = 0; i < w; i++) { const x = GX + (i + .5) / 2, z = GZ + (j + .5) / 2, A = z > 8 && V.approach; let y, s; if (A) { s = A.sd(x, z); y = s < 0 ? A.y(x, z) : V.land(x, z).h; } else { s = V.walkSd(x, z); y = V.walkY(x, z); } const o = (j * w + i) * 4; d[o] = y; d[o + 1] = Math.max(-2, Math.min(4, s)); } if (performance.now() - t0 > 6) { await new Promise(r => setTimeout(r, 12)); t0 = performance.now(); } }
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

  const VP = `uniform sampler2D uGd; varying vec2 vGd;
    vec2 gdAt(vec2 p){ vec2 q = (p - vec2(${GX}., ${GZ}.)) * 2. - .5, i = floor(q), f = q - i; ivec2 a = ivec2(clamp(i, vec2(0.), vec2(${GW * 2 - 2}., ${GH * 2 - 2}.)));
    #ifdef LOWQ
      return texelFetch(uGd, a + ivec2(step(.5, f)), 0).xy;      // 低档一次取数，顶点多，省在这里最值
    #endif
      return mix(mix(texelFetch(uGd, a, 0).xy, texelFetch(uGd, a + ivec2(1, 0), 0).xy, f.x), mix(texelFetch(uGd, a + ivec2(0, 1), 0).xy, texelFetch(uGd, a + ivec2(1, 1), 0).xy, f.x), f.y); }`;
  const VM = 'vec3 gwp = (modelMatrix * vec4(transformed, 1.)).xyz; vGd = gdAt(gwp.xz); vGd.x = gwp.y - vGd.x;';
  const FP = 'uniform sampler2D uNz, uEarC, uEarN, uFlC, uFlN; varying vec2 vGd;';
  // 取色与混合。KIND：1 墙（夯土、砖） 2 石灰 3 块石 4 石板、卵石 5 木 6 瓦 7 地
  const FMAP = `
    vec4 lc = texture2D(map, vMapUv), ln = texture2D(normalMap, vNormalMapUv); vec3 gN = normalize(cross(dFdx(vFW), dFdy(vFW))); float hg = vGd.x, rgh = ln.b;
    vec2 nq = vec2(vFW.x * .83 + vFW.z * .56, vFW.y + (vFW.x - vFW.z) * .31); vec4 n1 = texture2D(uNz, nq * .043), n2 = texture2D(uNz, nq * .19 + .37);
    float out1 = 1. - clamp(vE.x, 0., 1.), wallk = 1. - smoothstep(.35, .75, abs(gN.y)), upk = smoothstep(.5, .85, gN.y); float edge = 0.;
    #if KIND == 2
      float want = .1 + .62 * smoothstep(.36, .74, n1.r) + .14 * (n2.g - .5) + .3 * smoothstep(1.1, .0, hg) * (.4 + n2.r); float pe = ln.b + .07 * (n2.b - .5), kp = smoothstep(1. - want - .012, 1. - want + .012, pe); edge = smoothstep(1. - want - .05, 1. - want - .005, pe) * (1. - kp);
      vec4 ec = texture2D(uEarC, vMapUv), en = texture2D(uEarN, vNormalMapUv); lc.rgb = mix(lc.rgb * (1. + .14 * edge), ec.rgb * mix(.42, 1., smoothstep(0., .07, pe - 1. + want)), kp); ln = mix(ln, en, kp); rgh = mix(.86, en.b, kp);     // 剥落口：石灰翘边发亮，里圈的夯土压在影子里
    #endif
    #ifdef FARMIX
      vec3 lf = texture2D(map, vMapUv * .21 + .37).rgb, l0 = textureLod(map, vMapUv, 10.).rgb; lc.rgb *= mix(vec3(1.), lf / max(l0, vec3(.004)), .55);     // 大尺度再叠一遍自己，压掉平铺的格子
    #endif
    float cl = dot(lc.rgb, vec3(.3, .59, .11)), cav = smoothstep(.13, .035, cl);
    float macro = (n1.r - .5) * .5 + (n2.g - .5) * .26; vec3 tn = vec3(1. + macro) * mix(vec3(1.035, 1., .955), vec3(.96, 1., 1.035), n1.g);
    float wet = 0.;
    #if KIND <= 3 || KIND == 5
      float damp = smoothstep(.75, .0, hg - .7 * (n1.b - .35) - .5 * (n2.r - .5)) * wallk * out1 * step(-1.2, hg); wet = damp;
      
      #ifdef LOWQ
        float run = smoothstep(.62, .8, n2.a) * .5 * wallk * out1;
      #else
        float run = smoothstep(.56, .8, texture2D(uNz, vec2((vFW.x + vFW.z * .7) * .5, vFW.y * .035 + .2)).a) * wallk * out1;
      #endif
      tn *= 1. - .34 * run * (.35 + n1.b); wet = max(wet, run * .4);
      tn *= mix(vec3(1.), vec3(.64, .65, .6), damp);
      tn = mix(tn, tn * vec3(.84, .93, .7), smoothstep(.55, .9, n2.r + .35 * damp - .1) * (.25 + .75 * damp) * out1 * ${'MOSSK'});
    #endif
    #if KIND == 3 || KIND == 4
      float ms = smoothstep(.45, .72, n1.g * .6 + n2.r * .5 + .22 * cav * SEAM - .08 + MOFF) * mix(1., .55 + .9 * n2.b, MOFF * 8.) * out1; float mk = ms * mix(MKB, 1., cav * SEAM); lc.rgb = mix(lc.rgb, vec3(.054, .06, .034) * (.6 + cl * 5.), mk * .55); rgh = mix(rgh, 1., mk);
    #endif
    #if KIND == 4
      float path = smoothstep(.05, -.55, vGd.y) * smoothstep(.5, .1, abs(hg)) * upk, pud = smoothstep(.5, .75, n2.g * .7 + n1.b * .4 - .02) * upk * out1; tn *= (1. + .14 * path * (1. - ms)) * mix(.72, 1.12, smoothstep(.25, .75, n2.r)) * mix(1., .7, pud); rgh = mix(rgh, rgh * .72, path);
      wet = max(wet, max(.45 * upk * out1, pud)); rgh = mix(rgh, .17, pud * .8);
    #endif
    #if KIND == 6
      float ms = smoothstep(.55, .8, n1.r * .55 + n2.r * .55) * out1; lc.rgb = mix(lc.rgb, vec3(.05, .06, .03) * (.5 + cl * 9.), ms * .55); rgh = mix(rgh, 1., ms); wet = .35 * out1;
    #endif
    #if KIND == 7
      wet = smoothstep(.55, .8, n2.g) * .5 * out1;
    #endif
    #if KIND == 4
      float fl = smoothstep(.45, .7, vE.x) * upk; vec2 fuv = vec2(vFW.x, -vFW.z) * .455; vec3 fn1 = vec3(.5, .5, .85);
      #ifndef LOWQ
        fn1 = texture2D(uFlN, fuv).rgb;
      #endif
      lc.rgb *= .88; if (fl > 0.) { lc.rgb = mix(lc.rgb, texture2D(uFlC, fuv).rgb * 1.3, fl); rgh = mix(rgh, max(fn1.b, .8), fl); tn = mix(tn, vec3(1. + macro * .7), fl); wet *= 1. - fl; pud *= 1. - fl; }     // 屋里不铺青石：换成踩实的土地
    #endif
    #ifdef DRYK
      { float g = dot(tn, vec3(.3, .59, .11)); tn = mix(tn, vec3(g), .6); float q = dot(lc.rgb, vec3(.3, .59, .11)); lc.rgb = mix(lc.rgb, vec3(q) * vec3(1.03, 1., .95), .55); wet *= .45; rgh = max(rgh, .8); }     // 崖壁：苔只留一点灰绿，湿的地方发暗，不整面反光
    #endif
    lc.rgb *= tn;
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
    { vec3 vD = normalize(vFW - cameraPosition), wN = normalize((vec4(normal, 0.) * viewMatrix).xyz), rD = reflect(vD, wN); float nv = clamp(dot(-vD, wN), 0., 1.), gl = 1. - rgh; float fz = .03 + max(gl - .03, 0.) * pow(1. - nv, 5.); float oc = smoothstep(.12, .75, dot(vColor, vec3(.333))); outgoingLight += fogColor * (.85 + .5 * clamp(rD.y, 0., 1.)) * fz * gl * oc * out1 * smoothstep(-.1, .25, rD.y) * WETREF; }
    #endif`;
  const DEF = {
    earth: { KIND: 1, ns: .95 }, brick: { KIND: 1, ns: .9 }, plaster: { KIND: 2, ns: 1 }, stone: { KIND: 3, ns: 1.05, ref: .7, seam: 1 }, pave: { KIND: 4, ns: 1.2, ref: .95, seam: .3 }, cobble: { KIND: 4, ns: 1.1, ref: 1, seam: 1 }, wood: { KIND: 5, ns: .9 }, bark: { KIND: 5, ns: .9 }, tile: { KIND: 6, ns: 1.1, ref: .55 }, ground: { KIND: 7, ns: 1, far: 1 }, crag: { KIND: 3, ns: 1.2, seam: .6, far: 1, dry: 1 }, field: { KIND: 7, ns: 1, far: 1 }, gravel: { KIND: 7, ns: 1, ref: .4, far: 1 },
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
    m.defines = { ...m.defines, KIND: D.KIND, MOSSK: k === 'wood' || k === 'bark' ? '.4' : '1.', SEAM: (D.seam || 0).toFixed(2), MOFF: D.KIND === 4 ? '.1' : '0.', MKB: D.KIND === 4 ? '.75' : '.2', ...(D.far && !low ? { FARMIX: 1 } : {}), ...(low ? { LOWQ: 1 } : {}), ...(D.dry ? { DRYK: 1 } : {}), ...(!low && (!D.ref || D.KIND === 3 || D.KIND === 4) ? { SPK: D.KIND === 5 || D.dry ? '.85' : D.ref ? '.15' : '.5' } : {}), ...(D.ref && !low ? { WETREF: D.ref.toFixed(2) } : {}) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, UN); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <project_vertex>', '#include <project_vertex>\n' + VM);
      s.fragmentShader = s.fragmentShader.replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\n' + FP).replace('#include <map_fragment>', '').replace('#include <color_fragment>', FMAP + '\n#include <color_fragment>').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rgh;').replace('#include <normal_fragment_maps>', FNOR).replace('#include <opaque_fragment>', FSKY + '\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'lib' + k + low; return m;
  };
}
