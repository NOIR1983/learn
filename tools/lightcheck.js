// 光照验收：node tools/lightcheck.js [画质 high|mid|low] [截图目录]。按 评审里的《光照标准》第 2、6 节自动量，输出每条过没过
// 环境变量：只看=正则（只跑这些机位）；旧贴图=1（换回代码生成的老贴图，比对换图前后的平均亮度）
// 量法：同一机位先画成片，再画一张“世界坐标＋朝向＋材质”的图，按像素对上号，地、墙、瓷、光源各取均值，不靠手框区域
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const T = { // 地、墙、瓷（均值区间），源（P95 区间）
  // 明暗新规：白天压一档，黑天（松绳后过了戏台坪）允许整屏黑，只量脚前微光
  // v14 美术定稿：A4 村内白天中位 14～30、脚边地面收暗，E3 檐下往外看是亮口（65～80），所以室外地面下限放低、檐下地面上限放高
  阴天室外: { 地: [35, 60], 墙: [35, 50], 瓷: [95, 115], 天: [65, 85] }, 屋檐下: { 地: [26, 45], 墙: [20, 30] }, 屋内有灯: { 灯旁地: [65, 90], 远地: [14, 24], 墙: [14, 40], 源: [200, 225] },
  屋内无灯: { 地: [16, 26], 墙: [9, 17] }, 黑天: { 环境地: [0, 8], 环境墙: [0, 6], 天: [6, 14], 脚前: [14, 22] }, 车灯近处: { 束内: [100, 130], 源: [245, 256] } }, TOL = { 黑天: 3 };
(async () => {
  const q = process.argv[2] || 'high', out = process.argv[3], b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } }); p.on('pageerror', e => { console.error('页面报错', e.message); process.exitCode = 1; });
  await p.addInitScript(() => { window.__raf = []; window.requestAnimationFrame = f => (window.__raf.push(f), 1); });
  if (process.env.旧贴图) await p.route('**/textures.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, '../village/textures.js'), 'utf8').replace("MATLIB[q[0]]", 'false') + "\nMATS.has = k => k === 'bark';" }));
  await p.goto('file://' + path.join(__dirname, '../village/index.html')); await p.waitForFunction(() => window.__ready, null, { timeout: 400000, polling: 400 });
  await p.evaluate(() => MATS.ready); await p.evaluate(q => {
    window.__snap = 1; __dbg.start(false); __dbg.quality?.(q); let t = 1000; const D = __dbg, R = D.renderer, W = R.domElement.width, H = R.domElement.height, rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType });
    const id = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: 'attribute vec3 color; varying vec3 w, c; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; c = color; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying vec3 w, c; uniform float k; void main(){ vec3 n = normalize(cross(dFdx(w), dFdy(w))); float kk = k; if (k == 3. && c.g > .01 && abs(c.r / c.g - 1.017) < .012 && abs(c.b / c.g - .855) < .008) kk = 4.; gl_FragColor = vec4(w, kk + .5 * clamp(abs(n.y), 0., .99)); }' });
    const KIND = m => { const n = Object.keys(D.M).find(k => D.M[k] === m); return n === 'lit' || n === 'tv' ? 5 : ['earth', 'plaster', 'stone', 'brick', 'wood', 'cobble', 'crag'].includes(n) ? 1 : ['pave', 'ground', 'field', 'gravel', 'floor'].includes(n) ? 2 : ['prop'].includes(n) ? 3 : 6; };
    const tick = () => { const a = window.__raf; window.__raf = []; a.forEach(f => f(t += 50)); };
    window.__grab = (n = 5) => { for (let i = 0; i < n; i++) tick(); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); tick(); g.drawImage(R.domElement, 0, 0); return { L: g.getImageData(0, 0, W, H).data, url: c.toDataURL('image/jpeg', .9) }; };
    window.__meas = () => {
      const pic = __grab(), old = [], hid = []; D.scene.traverse(o => { if (!o.isMesh && !o.isPoints) return; if (!o.isMesh || o.material.transparent || o.material.depthWrite === false || !o.geometry.attributes.color) { if (o.visible) { hid.push(o); o.visible = false; } return; } old.push([o, o.material]); }); const mats = {}; for (const [o, m] of old) { const k = KIND(m); o.material = mats[k] ??= Object.assign(id.clone(), { uniforms: { k: { value: k } } }); }
      const bg = D.scene.background; D.scene.background = null; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(D.scene, D.cam); const f = new Float32Array(W * H * 4); R.readRenderTargetPixels(rt, 0, 0, W, H, f); R.setRenderTarget(null); D.scene.background = bg; old.forEach(([o, m]) => o.material = m); hid.forEach(o => o.visible = true);
      const P = D.P, lamps = D.G.glow.filter(g => !g.tag || V.story.vis(g.tag)), near = lamps.filter(g => Math.abs(g.p[1] - P.fy - 1) < 2.2 && Math.hypot(g.p[0] - P.x, g.p[2] - P.z) < 7), S = { 地: [], 墙: [], 瓷: [], 源: [], 灯旁地: [], 远地: [], 近地: [], 脚前: [], 束内: [], 天: [] }; let hot = 0, tot = 0; const tab = [];
      for (const R0 of Object.values(V.rooms || {})) for (const q of R0.props || []) if (/桌|凳|灶/.test(q.k) && Math.abs(R0.L - P.fy) < .5) { const a = R0.F.at(q.x, q.z); tab.push({ k: q.k, x: a[0], z: a[1], nx: R0.F.nx, nz: R0.F.nz, a: q.a || 0, w: q.w || .8, d: q.d || .8, L: R0.L, u: [], v: [] }); }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = ((H - 1 - y) * W + x) * 4, j = (y * W + x) * 4, L = .3 * pic.L[j] + .59 * pic.L[j + 1] + .11 * pic.L[j + 2], k = Math.floor(f[i + 3]), up = (f[i + 3] - k) * 2, X = f[i], Y = f[i + 1], Z = f[i + 2]; tot++; if (!k) { if (y < H * .3) S.天.push(L); continue; }
        const src = k === 5 || lamps.some(g => Math.hypot(g.p[0] - X, g.p[1] - Y, g.p[2] - Z) < .3), d = Math.hypot(X - P.x, Z - P.z); if (src) { S.源.push(L); continue; } if (L > 200) hot++; if (d > 14) continue;
        if (up > .8 && Math.abs(Y - P.fy) < (d > 5 ? .9 : .3) && (k === 1 || k === 2)) { S.地.push(L); if (d < 2.6) S.脚前.push(L); const l = Math.min(9, ...near.map(g => Math.hypot(g.p[0] - X, g.p[2] - Z))); if (l < 1.2) S.灯旁地.push(L); if (l > 2.4) S.远地.push(L); const c = D.U.uCarP.value; const e = Math.hypot(X - c.x, Z - c.z); if (e < 6) S.近地.push(L); { const n = D.U.uCarN.value, qz = (X - c.x) * n.x + (Z - c.z) * n.z, qx = (X - c.x) * n.z - (Z - c.z) * n.x; if (qz > 1 && qz < 6 && Math.abs(qx) < qz * .8 + .6) S.束内.push(L); }
          for (const q of tab) { const dx = X - q.x, dz = Z - q.z, a = Math.abs(dx * q.nz - dz * q.nx), b = Math.abs(dx * q.nx + dz * q.nz), [w, h] = [q.w / 2, q.d / 2]; if (Math.abs(Y - q.L) > .12) continue; if (a < w * .8 && b < h * .8) q.u.push(L); else if (Math.max(a - w, b - h) > .4 && Math.max(a - w, b - h) < .8) q.v.push(L); } }
        else if (up < .35 && k === 1) S.墙.push(L); else if (k === 4) S.瓷.push(L);
      }
      const mean = a => a.length < 25 ? null : +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), p95 = a => a.length < 6 ? null : +a.sort((x, y) => x - y)[a.length * .95 | 0].toFixed(0), o = {}; for (const k in S) o[k] = k === '源' ? p95(S[k]) : mean(S[k]); o.地95 = p95(S.地); o.过亮 = +(hot / tot * 100).toFixed(2); o.灯 = near.length; o.桌 = tab.map(q => [q.k, mean(q.u), mean(q.v)]).filter(q => q[1] !== null && q[2] !== null); return { o, url: pic.url };
    };
    window.__room = (id, i = 0) => { const R = V.rooms[id], F = R.F, m = .55, C = [[R.x0 + m, R.z0 + m], [R.x1 - m, R.z1 - m], [R.x1 - m, R.z0 + m], [R.x0 + m, R.z1 - m]], free = C.filter(c => { const a = F.at(...c); return D.footAt(a[0], a[1], R.L) !== null; }), c = (free.length ? free : C)[i % (free.length || 4)], a = F.at(...c), t = F.at((R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2);
      // 有灯的屋要站在看得见灯的那个角：灯不在视野中间一带、或者只看得见灶背，就换一个角
      const lit = R.lamps.filter(l => /灶火|油灯/.test(l.k) && (!l.tag || V.story.vis(l.tag))), off = c => Math.min(...lit.map(l => { const u = Math.atan2(R.x0 + R.x1 - 2 * c[0], R.z0 + R.z1 - 2 * c[1]), v = Math.atan2(l.x - c[0], l.z - c[1]); return Math.abs(Math.atan2(Math.sin(u - v), Math.cos(u - v))); })), q = lit.length && off(c) > .7 ? (free.length ? free : C).slice().sort((m, n) => off(m) - off(n))[0] : c, b = F.at(...q); D.go({ x: b[0], z: b[1], y: R.L, yaw: Math.atan2(b[0] - t[0], b[1] - t[1]), pitch: -.28 }); };
  }, q);
  const v = n => `__dbg.go(__dbg.VIEWS.find(v => v.n === '${n}').f())`, ST0 = '__dbg.restart?.();V.story.set(0);__dbg.storyTick(99);', END = '__dbg.story(3);Object.assign(V.story.now,{car:"look",bench:"car",lit:true});__dbg.storyTick(99);';
  const rooms = await p.evaluate(() => { const L = id => (V.rooms[id].lamps || []).filter(l => /灶火|油灯/.test(l.k) && (!l.tag || V.story.vis(l.tag))).length   /* 窗光是天光，不算灯 */, a = Object.keys(V.rooms).filter(id => V.rooms[id].x1 - V.rooms[id].x0 > 2.4); return { on: a.filter(L), off: a.filter(id => !L(id)) }; });
  const views = [['阴天室外', '戏台坪', '__dbg.go({x:0,z:-74.5,yaw:3.14,pitch:-.1})'], ['阴天室外', '石板桥', v('石板桥')], ['屋檐下', '宽街', v('宽街')], ['屋檐下', '过街楼', v('过街楼')],
    ...rooms.on.slice(0, 12).map(id => ['屋内有灯', id + '号屋', `__room(${id})`]), ...rooms.off.slice(0, 6).map(id => ['屋内无灯', id + '号屋', `__room(${id})`]), ['暗道', '丧路', v('丧路')], ['暗道', '酒窖', v('酒窖')],
    ['黑天', '宽街', END + v('宽街')], ['黑天', '村口回望', END + '__dbg.go({x:.7,z:-1.2,yaw:3.3,pitch:-.08})'], ['黑天', '来路', END + '__dbg.go({x:4,z:23.4,yaw:4.4,pitch:-.05})'], ['车灯近处', '车前', END + '__dbg.go({x:31.6,z:33.9,yaw:4.0,pitch:-.12})'], ['车灯近处', '凳后', END + '__dbg.go({x:39.2,z:40.6,yaw:.86,pitch:-.08})']];
  if (out) fs.mkdirSync(out, { recursive: true }); const bad = [], note = [], dark = []; let n = 0; const chk = (ok, s) => { n++; if (!ok) bad.push(s); };
  await p.evaluate(ST0);
  for (const [sc, name, js] of views) { if (process.env.只看 && !new RegExp(process.env.只看).test(sc + '·' + name)) { if (/^黑天|^车灯/.test(sc)) await p.evaluate(END); continue; }
    await p.evaluate(js); const { o, url } = await p.evaluate(() => __meas()); if (sc === '黑天') { const e = await p.evaluate(() => { const k = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })); k(); const r = __meas().o; k(); return r; }); o.环境地 = e.地; o.环境墙 = e.墙; } const at = sc + '·' + name; console.log(at, JSON.stringify(o)); if (out) fs.writeFileSync(`${out}/${at}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    const tol = TOL[sc] ?? 10; for (const [k, [a, c]] of Object.entries(T[sc] || {})) if (o[k] === null || o[k] === undefined) note.push(`${at} 没取到${k}`); else chk(o[k] >= a - tol && o[k] <= c + tol, `规则1 ${at} ${k} ${o[k]}，应在 ${a}–${c}（±${tol}）`);
    if (sc === '屋内有灯') { if (o.源 !== null && o.地95 !== null) chk(o.源 - o.地95 >= 40, `规则2 ${at} 光源 ${o.源} 只比地面 ${o.地95} 高 ${o.源 - o.地95}`); if (o.灯旁地 && o.远地) chk(o.灯旁地 / o.远地 <= 4, `规则2 ${at} 灯旁地／远地 ${(o.灯旁地 / o.远地).toFixed(1)}`); }
    if (sc === '屋内有灯' || sc === '暗道') { const off = await p.evaluate(() => { const k = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })); k(); const r = __meas().o; k(); return r; }), a = o.脚前, c = off.脚前; if (a !== null && c !== null) chk(sc === '暗道' ? a >= 14 && (c >= 14 || a - c >= 5 && a - c <= 20) : Math.abs(a - c) <= 2, `规则3 ${at} 补光开 ${a} 关 ${c}`); }
    for (const [k, u, w] of o.桌) chk(u <= w * .65, `规则4 ${at} ${k}底下 ${u}，旁边 ${w}，比 ${(u / w).toFixed(2)}`);
    if (sc !== '车灯近处') chk(o.过亮 < .3, `规则5 ${at} 过亮像素 ${o.过亮}%`); if (sc === '屋内无灯' && o.地 !== null) dark.push(o.地);
  }
  if (dark.length > 1) chk(Math.max(...dark) - Math.min(...dark) <= 12, `规则5 无灯房间地面相差 ${(Math.max(...dark) - Math.min(...dark)).toFixed(0)}`);
  console.log('\n不通过 ' + bad.length + ' / ' + n + (bad.length ? '：\n  ' + bad.join('\n  ') : '')); if (note.length) console.log('没量到（画面里没有）：\n  ' + note.join('\n  ')); await b.close(); if (bad.length) process.exitCode = 1;
})();
