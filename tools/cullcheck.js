// 剔除检查：node tools/cullcheck.js [步数]。沿巷子一步步走、边走边转头，每一帧拿“剔除后”和“全画”的两张图逐点比，凭空少掉或晚出来的都算
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const N = +process.argv[2] || 160, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 240, height: 135 } }); p.on('pageerror', e => { console.error('页面报错', e.message); process.exitCode = 1; });
  await p.addInitScript(() => { window.__raf = []; window.requestAnimationFrame = f => (window.__raf.push(f), 1); });
  await p.goto('file://' + path.join(__dirname, '../village/index.html')); await p.waitForFunction(() => window.__ready, null, { timeout: 240000, polling: 400 });
  const r = await p.evaluate(async N => {
    await MATS.ready; __dbg.start(false); __dbg.quality('low'); window.__snap = 1; let t = 1000; const D = __dbg, R = D.renderer, W = 240, H = 135, rt = new THREE.WebGLRenderTarget(W, H), A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4), wait = () => new Promise(r => setTimeout(r, 12)), tick = async () => { const a = window.__raf; window.__raf = []; a.forEach(f => f(t += 33)); await wait(); };
    const snap = o => { R.setRenderTarget(rt); R.clear(); R.render(D.scene, D.cam); R.readRenderTargetPixels(rt, 0, 0, W, H, o); R.setRenderTarget(null); }, bad = [], legs = []; let hid = 0, k = 0, tri = 0, tri0 = 0;
    for (const id in V.LANES) { const S = V.LANES[id].S; if (S.length > 12) legs.push([id, S]); }
    const per = Math.max(12, Math.floor(N / legs.length)); for (const [id, S] of legs) { let i = Math.floor(S.length * .15), f = 0, q = S[i]; const pos = { x: q.x, z: q.z, y: q.y }; let yaw = Math.atan2(S[i].x - S[i + 1].x, S[i].z - S[i + 1].z);
      for (let s = 0; s < per + 8; s++) { let g = S[Math.min(i + 1, S.length - 1)]; let dx = g.x - pos.x, dz = g.z - pos.z, d = Math.hypot(dx, dz); if (d < .2 && i < S.length - 2) { i++; g = S[i + 1]; dx = g.x - pos.x; dz = g.z - pos.z; d = Math.hypot(dx, dz); } const st = Math.min(d, .14); if (d > .01) { pos.x += dx / d * st; pos.z += dz / d * st; pos.y += (g.y - pos.y) * st / Math.max(d, .14); yaw += Math.atan2(Math.sin(Math.atan2(-dx, -dz) - yaw), Math.cos(Math.atan2(-dx, -dz) - yaw)) * .15; }
        D.go({ ...pos, yaw: yaw + (legs.findIndex(l => l[0] === id) % 2 ? 1.3 : .2) * Math.sin(s * .13), pitch: .12 * Math.sin(s * .21) }); await tick(); if (s < 8) continue; R.info.autoReset = true; snap(A); tri += R.info.render.triangles; hid += CULL.list.filter(q => q.hid > 1).length; const keep = CULL.list.map(q => q.m.map(m => m.layers.mask)); CULL.list.forEach(q => q.m.forEach(m => m.layers.mask = 1)); snap(B); tri0 += R.info.render.triangles; CULL.list.forEach((q, a) => q.m.forEach((m, c) => m.layers.mask = keep[a][c])); let n = 0; for (let j = 0; j < A.length; j += 4) if (Math.abs(A[j] - B[j]) + Math.abs(A[j + 1] - B[j + 1]) + Math.abs(A[j + 2] - B[j + 2]) > 12) n++; k++; if (n > W * H * .0006) bad.push([id, s, +pos.x.toFixed(1), +pos.z.toFixed(1), n]); } }
    return { k, bad, hid: hid / k, tri: tri / k | 0, tri0: tri0 / k | 0 };
  }, N);
  console.log(`比了 ${r.k} 帧，平均藏起 ${r.hid.toFixed(0)} 组，三角 ${r.tri0} → ${r.tri}；看得出差别的 ${r.bad.length} 帧`); r.bad.slice(0, 40).forEach(q => console.log('  ' + q.join(' '))); if (r.bad.length) process.exitCode = 1; await b.close();
})();
