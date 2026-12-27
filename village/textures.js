// 全部贴图由代码生成：先算高度，再由高度推出颜色和法线。
const TEX = {};
{
  const { clamp, mix, smooth } = V;
  const h2 = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const md = (a, b) => ((a % b) + b) % b;
  const vn = (x, y, p, s) => {                       // 可平铺值噪声，p 为周期
    const xi = Math.floor(x), yi = Math.floor(y); let a = x - xi, b = y - yi; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    const g = (i, j) => h2(md(i, p), md(j, p), s);
    return mix(mix(g(xi, yi), g(xi + 1, yi), a), mix(g(xi, yi + 1), g(xi + 1, yi + 1), a), b);
  };
  const fbm = (u, v, f, s, o = 4) => { let a = .5, r = 0; for (let i = 0; i < o; i++) { r += a * vn(u * f, v * f, f, s + i); a *= .5; f *= 2; } return r; };
  const worley = (u, v, n, s, ax = 1) => {           // 返回 [边缘距离, 格子随机数]
    const m = n * ax, x = u * n, y = v * m, xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9, id = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const cx = md(xi + i, n), cy = md(yi + j, m), dx = xi + i + .12 + .76 * h2(cx, cy, s) - x, dy = yi + j + .12 + .76 * h2(cx, cy, s + 1) - y, d = Math.hypot(dx, dy);
      if (d < a) { b = a; a = d; id = h2(cx, cy, s + 2); } else if (d < b) b = d;
    }
    return [b - a, id];
  };
  const make = (N, fn, bump, rep = true) => {
    const hs = new Float32Array(N * N), c = document.createElement('canvas'), n = document.createElement('canvas'); c.width = c.height = n.width = n.height = N;
    const cx = c.getContext('2d'), nx = n.getContext('2d'), I = cx.createImageData(N, N), J = nx.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const [h, r, g, b] = fn(x / N, 1 - y / N), k = y * N + x; hs[k] = h; I.data.set([r, g, b, 255], k * 4);
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = y * N + x, dx = (hs[y * N + (x + 1) % N] - hs[y * N + (x + N - 1) % N]) * bump, dy = (hs[((y + 1) % N) * N + x] - hs[((y + N - 1) % N) * N + x]) * bump, l = Math.hypot(dx, dy, 1);
      J.data.set([128 - dx / l * 127, 128 + dy / l * 127, 128 + 127 / l, 255], k * 4);
    }
    cx.putImageData(I, 0, 0); nx.putImageData(J, 0, 0);
    const T = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    return { map: T(c, 1), normalMap: T(n) };
  };
  const col = (a, b, t, k = 1) => [mix(a[0], b[0], t) * k, mix(a[1], b[1], t) * k, mix(a[2], b[2], t) * k];

  const earthAt = (u, v) => {                         // 夯土：一版一版的夯层、草筋、碎石、雨蚀沟
    const lay = v * 12 + (fbm(u, v, 6, 3, 4) - .5) * .9, e = Math.abs(lay - Math.round(lay)), brk = smooth(.4, .6, fbm(u, v, 7, 9, 3)), seam = 1 - (1 - smooth(.0, .1, e)) * brk;
    const big = fbm(u, v, 3, 11), fine = fbm(u, v, 32, 17, 5), run = fbm(u, v * .125, 24, 23, 3), pit = smooth(.58, .72, fbm(u, v, 18, 27, 4));
    const [w, id] = worley(u, v, 52, 31), peb = id > .84 ? smooth(.1, .5, w) : 0, lineId = h2(Math.round(lay), 0, 5);
    const h = .22 * seam + 1.1 * fine + .7 * big + .3 * peb - .55 * pit - .4 * smooth(.56, .7, run);
    let c = col([98, 88, 72], [150, 136, 114], big * 1.0 + lineId * .22, .5 + .72 * fine + .08 * seam - .16 * pit);
    c = col(c, [138, 130, 118], peb * .5); c = col(c, [50, 47, 40], smooth(.46, .7, run) * .62);
    return [h, ...c];
  };
  TEX.build = [
    ['canopy', 512, 0, (u, v) => {                    // 远山的树冠：中灰为准，只给起伏
      const [w, id] = worley(u, v, 26, 401), [w2, id2] = worley(u, v, 9, 407), f = fbm(u, v, 24, 411, 4), g = fbm(u, v, 4, 415, 3), c = 128 + 60 * (smooth(0, .5, w) - .5) + 46 * (id - .5) + 26 * (id2 - .5) + 50 * (f - .5) + 60 * (g - .5);
      return [f, c, c, c];
    }],
    ['crag', 1024, 7, (u, v) => {                     // 山崖：横着一层层的岩板，厚薄不一，断口错开；竖裂只断在一两层里；黑水痕、苔
      const wv = fbm(u, v, 3, 421, 4) - .5, w2 = fbm(u, v, 22, 422, 4) - .5, BD = [0, .16, .23, .41, .55, .62, .82, 1], y0 = md(v + wv * .16 + w2 * .03, 1); let l = 0; while (y0 >= BD[l + 1]) l++; const th = BD[l + 1] - BD[l], fy = (y0 - BD[l]) / th, id = h2(l, 0, 423), m = 3 + Math.floor(id * 5), x = u * m + id * 7 + wv * .5 + w2 * .22 + fy * .12, xi = Math.floor(x), fx = x - xi, jd = h2(md(xi, m), l, 424);
      const f = fbm(u, v, 24, 429, 6), g = fbm(u, v, 5, 431, 4), gr = fbm(u, v, 128, 432, 2), run = fbm(u, v * .125, 24, 433, 4), mo = smooth(.54, .68, fbm(u, v, 7, 435, 5)), bed = Math.min(fy * th, (1 - fy) * th), sb = Math.abs(((fy * th * 46 + w2 * 2) % 1) - .5) * 2;
      const brk = smooth(.4, .58, fbm(u, v, 9, 441, 4)), crY = mix(.86, 1, 1 - brk) * mix(1, smooth(.0, .006 + .012 * f, bed), brk), crX = jd > .3 ? mix(1, smooth(.0, .008 + .014 * f, Math.min(fx, 1 - fx) / m * 1.6), .35 + .65 * (1 - brk)) : 1, pl = mix(.9, 1.1, jd) * mix(1.06, .86, smooth(.55, 1, fy) * .0 + smooth(.4, 0, fy)), [hw] = worley(u + w2 * .03, v + wv * .03, 9, 437), hl = smooth(0, .035, hw + (g > .5 ? .05 : 0));
      let c = col([86, 80, 70], [148, 137, 118], .2 + .4 * jd + .8 * (f - .4) + .6 * (g - .5), pl * (.45 + .55 * crY) * (.5 + .5 * crX) * mix(.82, 1, hl) * (.46 + .72 * f + .36 * gr) * mix(.93, 1.04, sb)); c = col(c, [134, 104, 70], smooth(.55, .72, fbm(u, v, 6, 439, 4)) * .3); c = col(c, [44, 44, 42], smooth(.5, .7, run) * .5); c = col(c, [64, 72, 46], mo * .42);
      return [1.5 * crY + 1.1 * crX + .5 * hl + 1.0 * jd * crY + .25 * sb + 2.4 * f + .7 * gr + .8 * g, ...c];
    }],
    ['gravel', 512, 5, (u, v) => {                    // 机耕路：踩实的黄土，零星几颗石子大半埋在土里
      const [w, id] = worley(u, v, 26, 461), [w3, id3] = worley(u, v, 90, 468), f = fbm(u, v, 24, 463, 5), g = fbm(u, v, 5, 465, 3), gr = fbm(u, v, 110, 466, 2), pb = id > .8 ? smooth(.22, .5, w) * smooth(.36, .5, fbm(u, v, 40, 469, 2)) : 0, gt = id3 > .7 ? smooth(.15, .5, w3) : 0; let c = col([96, 82, 62], [128, 113, 88], g * .6 + .5 * (f - .3), .55 + .5 * f + .36 * gr); c = col(c, id3 > .85 ? [140, 129, 108] : [62, 54, 44], gt * .42); c = col(c, col([104, 96, 82], [134, 126, 108], h2(id * 999 | 0, 3, 467), .8 + .4 * f), pb * .7); return [.55 * pb + .35 * gt + .8 * f + .35 * gr, ...c];
    }],
    ['field', 512, 4, (u, v) => {                     // 收过的田：灰褐干泥，龟裂，一行一行稻茬印
      const [w] = worley(u + (fbm(u, v, 9, 441, 3) - .5) * .06, v, 12, 443), f = fbm(u, v, 24, 445, 5), g = fbm(u, v, 5, 447, 3), row = Math.abs(((v * 14) % 1) - .5) * 2, st = smooth(.55, .95, 1 - row) * smooth(.35, .6, fbm(u, v, 40, 449, 2)), cr = smooth(0, .07, w);
      let c = col([86, 74, 56], [132, 116, 90], g * .9 + .5 * (f - .5), (.84 + .16 * cr) * (.62 + .7 * f)); c = col(c, [168, 150, 104], st * .7);
      return [.3 * cr + f + .7 * st, ...c];
    }],
    ['earth', 512, 6, earthAt],
    ['plaster', 512, 6, (u, v) => {                   // 白灰脱落，露出黄泥
      const e = earthAt(u, v), m = fbm(u, v, 5, 71, 6), k = smooth(.47, .5, m), dirt = fbm(u * 1, v * .15, 16, 75, 4), f = fbm(u, v, 40, 77, 3);
      const crack = worley(u + (f - .5) * .06, v + (dirt - .5) * .08, 5, 79)[0], cr = Math.max(smooth(0, .02, crack), smooth(.5, .42, fbm(u, v, 6, 73, 3)));
      const w = col([118, 114, 102], [186, 182, 168], .25 + f * .9 - smooth(.45, .8, dirt) * .8, .82 + .18 * cr);
      return [mix(e[0] * .7, 1.5 + f * .25 - .3 * (1 - cr), k), ...col(e.slice(1), w, k)];
    }],
    ['brick', 512, 6, (u, v) => {                     // 土坯／青砖共用：八块一皮、二十皮高，缝宽窄不一，角都磨圆了
      const w = (fbm(u, v, 6, 151, 3) - .5) * .02, y = (v + w) * 20, r = Math.floor(y), x = u * 8 + (r % 2) * .5 + h2(md(r, 20), 0, 152) * .2 + w * 6, c = Math.floor(x), fx = x - c, fy = y - r, id = h2(md(c, 8), md(r, 20), 153), f = fbm(u, v, 28, 154, 4), g = fbm(u, v, 5, 155, 4), wear = smooth(.55, .72, g);
      const e = Math.min(Math.min(fx, 1 - fx) * 2.6, Math.min(fy, 1 - fy)), k = smooth(.02, .12 + .2 * wear, e + (f - .5) * .2), m = .3 + .75 * id * id + .75 * (f - .5) + .4 * (g - .5), run = fbm(u, v * .125, 20, 156, 3);
      return [1.9 * k * (1 - .4 * wear) + .7 * f + .4 * id, ...col([70, 67, 62], [156, 150, 140], m, (.6 + .4 * k) * (.74 + .5 * f) * (1 - .45 * smooth(.52, .7, run)))];
    }],
    ['stone', 1024, 5, (u, v) => {                    // 毛石干砌：大石头之间塞小石片
      const du = (fbm(u, v, 9, 41, 4) - .5) * .11, dv = (fbm(u, v, 9, 43, 4) - .5) * .07, [w, id] = worley(u + du, v + dv, 7, 47, 2), [w2, id2] = worley(u + du * .6, v + dv * .6, 20, 57, 2), f = fbm(u, v, 24, 51, 5), g = fbm(u, v, 96, 53, 2), mo = smooth(.5, .64, fbm(u, v, 6, 55, 5));
      const big = smooth(.09, .2, w + (f - .5) * .12), sm = smooth(.05, .3, w2), k = Math.max(big, sm * .55), i = big > .5 ? id : id2;
      const gray = col([92, 90, 84], [168, 162, 148], i), warm = col([112, 98, 78], [150, 132, 104], id2); let c = col(gray, warm, smooth(.62, .8, i) * .7, (.16 + .84 * k) * (.42 + .8 * f + .3 * g)); c = col(c, [62, 64, 44], mo * .34);
      return [2.2 * k + 1.5 * f + .5 * g + i * .5, ...c];
    }],
    ['cobble', 512, 4, (u, v) => {                    // 河卵石铺面
      const du = (fbm(u, v, 8, 141, 3) - .5) * .03, [w, id] = worley(u + du, v + du, 11, 147), f = fbm(u, v, 32, 151, 4), k = smooth(.03, .38, w), mo = smooth(.48, .62, fbm(u, v, 5, 155, 4));
      let c = col([82, 82, 78], [142, 136, 122], id, (.2 + .8 * smooth(0, .2, w)) * (.6 + .7 * f)); c = col(c, [50, 58, 36], mo * (1 - k * .6) * .8); return [1.7 * Math.sqrt(k) + .3 * f + id * .3, ...c];
    }],
    ['pave', 512, 5, (u, v) => {                      // 踩了几百年的青石
      const f = fbm(u, v, 24, 61, 5), b = fbm(u, v, 5, 63), mo = smooth(.52, .7, fbm(u, v, 9, 65)); let c = col([78, 80, 78], [136, 134, 126], b, .6 + .7 * f); c = col(c, [48, 58, 38], mo * .6); return [f + b, ...c];
    }],
    ['wood', 512, 6, (u, v) => {                      // 竖拼老木板
      const n = 7, x = u * n, i = Math.floor(x), e = Math.min(x - i, 1 - x + i), id = h2(i, 1, 81), g = fbm(u * 1, v * .06 + id, 64, 83, 3), b = fbm(u, v, 5, 85), gap = smooth(.0, .035, e);
      return [1.6 * gap + g, ...col([55, 49, 42], [126, 114, 98], id * .5 + g * .6 + b * .2 - .15, .25 + .75 * gap)];
    }],
    ['tile', 512, 4, (u, v) => {                      // 小青瓦一片压一片
      const r = v * 18, i = Math.floor(r), f = r - i, x = Math.floor(u * 16), id = h2(x, i, 91), b = fbm(u, v, 5, 93), mo = smooth(.54, .68, fbm(u, v, 7, 95)); let c = col([48, 51, 53], [98, 99, 96], id * .7 + b * .4 - .1, .38 + .62 * smooth(0, .35, f)); c = col(c, [58, 66, 38], mo * .6);
      return [1.6 * f + id * .3, ...c];
    }],
    ['ground', 512, 5, (u, v) => { const f = fbm(u, v, 20, 101, 5), b = fbm(u, v, 5, 103); return [f, ...col([48, 40, 30], [84, 78, 54], b * .7 + f * .5 - .1, .6 + .6 * f)]; }],
  ].filter(q => !(typeof MATLIB !== 'undefined' && MATLIB[q[0]])).map(([k, n, b, f]) => () => { TEX[k] = make(n, f, b); });

  // 透明贴片
  const card = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const R = V.rr;
  TEX.build.push(() => { let n = 0; const r = (a, b) => a + (b - a) * h2(++n, 7, 471);      // 樟叶：不用全村那条随机序列
    TEX.leaf = card(512, 512, (g, w, h) => { for (let i = 0; i < 40; i++) { const a = r(0, 6.28), d = Math.sqrt(r(0, 1)) * w * .34, x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d; g.strokeStyle = '#2b261a'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(x, y); g.stroke(); for (let k = 0; k < 26; k++) { const c = r(.4, 1), t = r(0, 6.28), e = r(0, 46), old = r(0, 1) < .07; g.fillStyle = old ? `rgb(${130 * c},${84 * c},${44 * c})` : `rgb(${72 * c},${86 * c},${46 * c})`; g.beginPath(); g.ellipse(x + Math.cos(t) * e, y + Math.sin(t) * e, r(7, 13), r(3, 5.5), r(0, 3.1), 0, 7); g.fill(); } } }); });
  TEX.build.push(() => {
    TEX.grass = card(256, 256, (g, w, h) => { for (let i = 0; i < 120; i++) { const x = R(w * .22, w * .78), L = R(.35, .95) * h, b = R(-60, 60), c = R(.5, 1); g.strokeStyle = `rgb(${88 * c},${92 * c},${52 * c})`; g.lineWidth = R(1.6, 4); g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + b * .3, h - L * .7, x + b, h - L); g.stroke(); } });
    TEX.vine = card(512, 1024, (g, w, h) => { g.scale(2, 2); w /= 2; h /= 2; for (let i = 0; i < 26; i++) { let x = R(10, w - 10), y = 0; const L = R(.3, 1) * h; g.strokeStyle = '#2c2a1c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, 0); const P = []; while (y < L) { y += 9; x += R(-4, 4); g.lineTo(x, y); P.push([x, y]); } g.stroke(); for (const [a, b] of P) if (V.rnd() < .75) { const c = R(.45, 1); g.fillStyle = `rgb(${62 * c},${74 * c},${40 * c})`; const lx = a + R(-7, 7), l = R(3, 7) * 1.5, lw = R(2, 4) * 1.45, an = R(0, 3) - .7 + (lx < a ? 1.6 : 0); g.save(); g.translate(lx, b); g.rotate(an); g.beginPath(); g.moveTo(-l * .75, 0); g.bezierCurveTo(-l * 1.05, -lw * .7, -l * .75, -lw * 1.25, -l * .3, -lw * .95); g.lineTo(-l * .12, -lw * .7); g.quadraticCurveTo(l * .3, -lw * .75, l * 1.1, 0); g.quadraticCurveTo(l * .3, lw * .75, -l * .12, lw * .7); g.lineTo(-l * .3, lw * .95); g.bezierCurveTo(-l * .75, lw * 1.25, -l * 1.05, lw * .7, -l * .75, 0); g.fill(); g.strokeStyle = `rgba(${96 * c},${104 * c},${62 * c},.8)`; g.lineWidth = .5; g.beginPath(); g.moveTo(-l * .75, 0); g.lineTo(l * .95, 0); for (const q of [-.35, .1]) { g.moveTo(l * (q - .2), 0); g.lineTo(l * (q + .15), -lw * .55); g.moveTo(l * (q - .2), 0); g.lineTo(l * (q + .15), lw * .55); } g.stroke(); g.restore(); g.strokeStyle = '#2c2a1c'; g.lineWidth = .8; g.beginPath(); g.moveTo(a, b); g.lineTo(lx, b); g.stroke(); } } });
    TEX.bamboo = card(512, 1024, (g, w, h) => {
      for (let i = 0; i < 11; i++) { const x = R(60, w - 60), l = R(-50, 50) + (x - w / 2) * .16, c = R(.5, 1), top = R(0, 180) + 560 * Math.abs((x - w / 2) / (w / 2)) ** 1.7;   // 中间高两边矮，成丛 g.strokeStyle = `rgb(${70 * c},${80 * c},${54 * c})`; g.lineWidth = R(5, 9); g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x, h * .5, x + l, top); g.stroke();
        for (let k = 0; k < 90; k++) { const t = R(0, .8), y = mix(top, h, t), cx = x + l * (1 - t) ** 2 + R(-60, 60) * (1 - t * .7), q = R(.35, .9); g.fillStyle = `rgb(${58 * q},${74 * q},${46 * q})`; g.beginPath(); g.ellipse(cx, y, R(10, 24), R(2, 4), R(.2, 1.2) * (V.rnd() < .5 ? -1 : 1), 0, 7); g.fill(); } }
    });
    // 字：白对联、红对联、标语、奖状、门额
    TEX.text = card(1024, 1024, (g, w, h) => {
      const F = '"KaiTi","STKaiti","Kaiti SC","FangSong","Songti SC","Noto Serif CJK SC","Noto Sans CJK SC","SimSun",serif';
      const strip = (x, y, W, Ht, bg, fg, s) => { g.fillStyle = bg; g.fillRect(x, y, W, Ht); g.fillStyle = fg; const v = Ht > W, n = s.length, z = v ? Math.min(W * .8, Ht / n * .92) : Math.min(Ht * .8, W / n * .92); g.font = `${z}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; [...s].forEach((c, i) => g.fillText(c, v ? x + W / 2 : x + W * (i + .5) / n, v ? y + Ht * (i + .5) / n : y + Ht / 2)); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(70,62,48,${R(.02, .16)})`; g.fillRect(x + R(0, W), y + R(0, Ht), R(1, 12), R(2, 40)); } };
      strip(0, 0, 96, 640, '#c4c0b2', '#1c1b19', '守孝不知红日落'); strip(104, 0, 96, 640, '#c4c0b2', '#1c1b19', '思亲常望白云飞');
      strip(208, 0, 96, 640, '#7d1f18', '#171110', '年年岁岁花相似'); strip(312, 0, 96, 640, '#7d1f18', '#171110', '岁岁年年人不归');
      strip(416, 0, 420, 96, '#c4c0b2', '#1c1b19', '音容宛在'); strip(416, 104, 420, 96, '#7d1f18', '#171110', '合家团圆');
      strip(416, 208, 540, 110, '#4a4032', '#a89a78', '雾村供销社'); strip(416, 326, 160, 160, '#6e1a15', '#191210', '囍');
      strip(584, 326, 160, 160, '#b9b5a8', '#1c1b19', '奠'); strip(416, 494, 540, 110, '#332a24', '#8d7a52', '出将　入相'); strip(752, 326, 200, 160, '#9a8a60', '#33291c', '奖状');
      // 剥落的门神：帽子、胡子、甲片和一截鞭，脸没了
      g.save(); g.translate(856, 0); g.beginPath(); g.rect(0, 0, 168, 200); g.clip(); g.fillStyle = '#8f8362'; g.fillRect(0, 0, 168, 200);
      const el = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }; el(84, 150, 62, 62, '#2f4a4c'); el(84, 128, 40, 30, '#7a5a2a'); for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) el(38 + i * 13 + (j % 2) * 6, 112 + j * 13, 7, 6, (i + j) % 2 ? '#8c7434' : '#2a3a38'); el(30, 112, 20, 15, '#8c7434'); el(138, 112, 20, 15, '#8c7434'); el(84, 62, 30, 34, '#b39a78'); el(84, 88, 26, 26, '#1c1a18'); g.strokeStyle = '#b39a78'; g.lineWidth = 1; for (let i = -6; i < 7; i++) { g.beginPath(); g.moveTo(84 + i * 3, 74); g.quadraticCurveTo(84 + i * 4, 92, 84 + i * 3.4, 112); g.stroke(); } g.fillStyle = '#8d7455'; g.fillRect(80, 58, 8, 13); g.fillStyle = '#7a6228'; g.beginPath(); g.moveTo(50, 36); g.lineTo(84, 2); g.lineTo(118, 36); g.closePath(); g.fill(); el(84, 28, 36, 9, '#2f4a4c'); g.strokeStyle = '#3a2c1c'; g.lineWidth = 9; g.beginPath(); g.moveTo(18, 190); g.lineTo(150, 20); g.stroke();
      // 几十年的雨和烟：颜色发灰、往下淌水痕；脸被人用指甲一道道刮掉，只剩胡子和帽子
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(112,106,90,.5)'; g.fillRect(0, 0, 168, 200); for (let i = 0; i < 46; i++) { const x = R(0, 168), y = R(0, 90), hh = R(40, 150), q = g.createLinearGradient(0, y, 0, y + hh); q.addColorStop(0, 'rgba(40,36,28,0)'); q.addColorStop(.5, `rgba(${i % 3 ? '40,36,28' : '150,142,120'},${R(.12, .34)})`); q.addColorStop(1, 'rgba(40,36,28,0)'); g.fillStyle = q; g.fillRect(x, y, R(2, 11), hh); }
      const claw = (n, col, w0, w1, sp) => { g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = 84 + R(-sp, sp), y = R(40, 54); g.lineWidth = R(w0, w1); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + R(-5, 5), y + 16, x + R(-9, 9), y + R(20, 42)); g.stroke(); } };
      claw(46, 'rgba(158,148,122,.9)', 2, 5, 25); claw(16, 'rgba(60,50,38,.7)', .8, 2, 24); g.globalCompositeOperation = 'destination-out'; claw(17, '#000', 1.4, 4, 23); g.fillStyle = '#000';
      g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { g.globalAlpha = R(.2, .9); g.beginPath(); g.arc(R(0, 168), R(0, 200), R(.4, 1.7), 0, 7); g.fill(); } g.globalAlpha = 1; for (const [x, y, r] of [[160, 178, 44], [120, 196, 26], [8, 14, 34], [152, 66, 22], [30, 196, 20], [60, 168, 15], [116, 92, 13]]) for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(x + R(-r, r) * .5, y + R(-r, r) * .5, r * R(.3, .7), 0, 7); g.fill(); } g.restore();
      // 褪了色的旧春联：横着存，用时转过来
      for (const [y, s] of [[880, '春满人间福满门'], [952, '天增岁月人增寿']]) { g.save(); g.translate(0, y + 68); g.rotate(-Math.PI / 2); strip(0, 0, 68, 560, '#a9705c', '#1b1412', s); g.restore(); }
      g.save(); g.globalAlpha = .75; g.fillStyle = '#2b2723'; g.font = `bold 150px "SimHei","Heiti SC","Noto Sans CJK SC",sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('天黑请关好门', 40, 780, 940); g.restore();
      g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { g.save(); g.translate(R(20, 980), R(700, 860)); g.rotate(R(-.4, .4)); g.fillRect(-R(20, 70), -R(10, 34), R(50, 130), R(20, 60)); g.restore(); } g.restore();   // 剥得只剩几处笔画，认不出写的什么
      g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { g.globalAlpha = R(.1, .8); g.beginPath(); g.arc(R(0, w), R(690, 870), R(.5, 5), 0, 7); g.fill(); } g.restore();
    });
  });
  TEX.uv = { sl: [0, 880, 560, 68], sr: [0, 952, 560, 68], god: [856, 0, 168, 200], wl: [0, 0, 96, 640], wr: [104, 0, 96, 640], rl: [208, 0, 96, 640], rr: [312, 0, 96, 640], wh: [416, 0, 420, 96], rh: [416, 104, 420, 96], shop: [416, 208, 540, 110], xi: [416, 326, 160, 160], dian: [584, 326, 160, 160], stage: [416, 494, 540, 110], award: [752, 326, 200, 160], slogan: [30, 690, 960, 180] };
}
