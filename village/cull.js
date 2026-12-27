// 剔除：把整村一大块的网格按格子切开，画面外、雾里看不见的、离得远的屋内东西都不画。只改怎么画，不改几何和碰撞。
const CULL = { on: true, list: [], far: 1e9 };
{
  // 在能进的屋里头（往里收 5 厘米，外墙皮不算）
  const inRoom = (x, y, z) => { for (const id in V.rooms) { const R = V.rooms[id]; if (y < R.L - .1 || y > R.L + R.H + 3.2) continue; const dx = x - R.F.x, dz = z - R.F.z, a = dx * R.F.nz - dz * R.F.nx, b = dx * R.F.nx + dz * R.F.nz; if (a > R.x0 + .05 && a < R.x1 - .05 && b > R.z0 + .05 && b < R.z1 - .05) return id; } return 0; };
  const cellOf = (x, z, c) => { const far = Math.abs(x) > 60 || z < -115 || z > 75; if (far) c = 150; return (far ? 'F' : '') + Math.floor(x / c) + ',' + Math.floor(z / c); };      // 村外大片地，格子放粗
  // 按三角形中心分格；返回 [{ geo, room }]
  CULL.split = (geo, cell = 14, rooms = true) => {
    const ix = geo.index.array, P = geo.attributes.position.array, n = ix.length / 3, id = new Int32Array(n), key = new Map(), cnt = [], info = [];
    for (let t = 0; t < n; t++) { const a = ix[t * 3] * 3, b = ix[t * 3 + 1] * 3, c = ix[t * 3 + 2] * 3, x = (P[a] + P[b] + P[c]) / 3, y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3, r = rooms ? inRoom(x, y, z) : 0, k = r ? 'R' + r : cellOf(x, z, cell); let g = key.get(k); if (g === undefined) { key.set(k, g = cnt.length); cnt.push(0); info.push(r); } id[t] = g; cnt[g]++; }
    if (cnt.length < 2) return [{ geo, room: info[0] }]; const tri = cnt.map(c => new Uint32Array(c * 3)), at = cnt.map(() => 0); for (let t = 0; t < n; t++) { const g = id[t], q = tri[g]; q[at[g]++] = ix[t * 3]; q[at[g]++] = ix[t * 3 + 1]; q[at[g]++] = ix[t * 3 + 2]; }
    const map = new Int32Array(P.length / 3).fill(-1), old = new Uint32Array(P.length / 3);
    return tri.map((q, g) => { let m = 0; for (let i = 0; i < q.length; i++) { const v = q[i]; if (map[v] < 0) { map[v] = m; old[m++] = v; } q[i] = map[v]; } const ge = new THREE.BufferGeometry(); for (const k in geo.attributes) { const A = geo.attributes[k], s = A.itemSize, o = new A.array.constructor(m * s); for (let i = 0; i < m; i++) for (let j = 0; j < s; j++) o[i * s + j] = A.array[old[i] * s + j]; ge.setAttribute(k, new THREE.BufferAttribute(o, s, A.normalized)); } ge.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(q) : q, 1)); for (let i = 0; i < m; i++) map[old[i]] = -1; ge.computeBoundingSphere(); return { geo: ge, room: info[g] }; });
  };
  // 同一格（屋顶另算，屋内按屋）的网格归成一组，一组共用一次遮挡查询
  const G0 = new Map(); let gl = null, box = null;
  CULL.add = (mesh, room, tile, cell = 14) => {
    const g = mesh.geometry; g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new THREE.Vector3()), k = room ? 'R' + room : cellOf(c.x, c.z, cell) + (tile ? 'T' : ''); let q = G0.get(k);
    if (!q) { G0.set(k, q = { m: [], b: new THREE.Box3(), room, hid: 0, wait: 0, q: null, box: null, n: G0.size }); CULL.list.push(q); } q.m.push(mesh); q.b.union(b);
  };
  // 没切开的（带剧情标签的、本来就小的）只要个头不大，也归进所在的格
  // 面数很多的小物件（喜宴两桌）：离开三米、六米各换一份简化的，走近换回原件。
  // 做法是同一件里挨得很近、朝向相近的点并成一个；每件按自己的厚薄定并多近，筷子、鱼刺这类面少的不动
  const simp = (geo, c0, th) => {
    const ix = geo.index.array, P = geo.attributes.position.array, N = geo.attributes.normal.array, n = P.length / 3, up = new Int32Array(n).map((_, i) => i), find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }; for (let i = 0; i < ix.length; i += 3) { const a = find(ix[i]); up[find(ix[i + 1])] = a; up[find(ix[i + 2])] = a; }
    const S = new Map(); for (let i = 0; i < ix.length; i += 3) { const r = find(ix[i]); let q = S.get(r); if (!q) S.set(r, q = { n: 0, b: new THREE.Box3() }); q.n++; } const v = new THREE.Vector3(); for (let i = 0; i < n; i++) S.get(find(i))?.b.expandByPoint(v.fromArray(P, i * 3));
    for (const q of S.values()) { const e = q.b.getSize(v).toArray().sort((a, b) => a - b); q.c = q.n <= 24 ? 0 : Math.min(c0, Math.max(.002, e[1] * th)); }
    const at = new Int32Array(n), cell = new Map(); for (let i = 0; i < n; i++) { const r = find(i), c = S.get(r)?.c; if (!c) { at[i] = i; continue; } const o = i * 3, k = r + ',' + Math.round(P[o] / c) + ',' + Math.round(P[o + 1] / c) + ',' + Math.round(P[o + 2] / c) + ',' + Math.round(N[o]) + Math.round(N[o + 1]) + Math.round(N[o + 2]); const j = cell.get(k); if (j === undefined) cell.set(k, at[i] = i); else at[i] = j; }
    const out = []; for (let i = 0; i < ix.length; i += 3) { const a = at[ix[i]], b = at[ix[i + 1]], c = at[ix[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
    const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(new Uint32Array(out), 1)); g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; return g;
  };
  CULL.lod = m => { const g = m.geometry; if (window.__LOW || g.index.count < 6e4) return; g.computeBoundingSphere(); g.computeBoundingBox(); const L = [g, simp(g, .009, .3), simp(g, .02, .5)], w = new THREE.Vector3(); CULL.lods = L.map(q => q.index.count / 3); let k = 0; m.onBeforeRender = (r, s, cam) => { const d = g.boundingBox.distanceToPoint(w.setFromMatrixPosition(cam.matrixWorld)); k = d > 6 + (k > 1 ? -.3 : .3) ? 2 : d > 3 + (k > 0 ? -.2 : .2) ? 1 : 0; m.geometry = L[CULL.on ? k : 0]; }; };
  // 远处的格子换一份粗的：挨得近的点并到一处（各留各的法线和贴图坐标），倒角、缝这些远了不到一两个像素的小面就塌没了。走近换回原件
  const coarse = (geo, c) => {
    const ix = geo.index.array, P = geo.attributes.position.array, n = P.length / 3, rep = new Int32Array(n), at = new Map(); for (let i = 0; i < n; i++) { const k = (Math.round(P[i * 3] / c) & 4095) * 16777216 + (Math.round(P[i * 3 + 1] / c) & 4095) * 4096 + (Math.round(P[i * 3 + 2] / c) & 4095), j = at.get(k); if (j === undefined) at.set(k, rep[i] = i); else rep[i] = j; }
    const map = new Int32Array(n).fill(-1), old = [], out = []; for (let i = 0; i < ix.length; i += 3) { const a = rep[ix[i]], b = rep[ix[i + 1]], d = rep[ix[i + 2]]; if (a === b || b === d || a === d) continue; for (let j = 0; j < 3; j++) { const v = ix[i + j]; if (map[v] < 0) { map[v] = old.length; old.push(v); } out.push(map[v]); } }
    const g = new THREE.BufferGeometry(); for (const k in geo.attributes) { const A = geo.attributes[k], s = A.itemSize, o = new A.array.constructor(old.length * s), at0 = k === 'position' ? v => rep[v] : v => v; for (let i = 0; i < old.length; i++) for (let j = 0; j < s; j++) o[i * s + j] = A.array[at0(old[i]) * s + j]; g.setAttribute(k, new THREE.BufferAttribute(o, s, A.normalized)); }
    g.setIndex(new THREE.BufferAttribute(old.length < 65536 ? new Uint16Array(out) : new Uint32Array(out), 1)); g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; return g;
  };
  const FAR = [[7.5, .045], [15, .1]], SOLID = new Set(['stone', 'pave', 'earth', 'bark', 'prop', 'brick', 'cobble', 'wood', 'tile', 'cloth', 'ground', 'plaster']);
  CULL.far2 = (mesh, kk) => { const g = mesh.geometry; if (window.__LOW || !SOLID.has(kk) || g.index.count < 1500) return; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.center.length() > 130) return; const L = [g]; for (const [, c] of FAR) { const q = coarse(g, kk === 'tile' ? c * 1.5 : c); L.push(q.index.count < L[L.length - 1].index.count * .8 ? q : L[L.length - 1]); } if (L[2] !== g) mesh.userData.L = L; };
  const pick = (q, p) => { for (const m of q.m) { const L = m.userData.L; if (!L) continue; let k = m.userData.lv || 0; const d = CULL.on ? L[0].boundingBox.distanceToPoint(p) : 0; while (k < 2 && d > FAR[k][0] + .4) k++; while (k && d < FAR[k - 1][0] - .4) k--; if (k !== m.userData.lv) { m.userData.lv = k; m.geometry = L[k]; } } };      // 按每块自己的远近换，不按整组
  CULL.small = m => { CULL.lod(m); m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere.radius < 13) CULL.add(m, 0, 0); };
  // 遮挡查询：每组画一个看不见的盒子（比实物大一圈），整个盒子都被墙挡住，这组就先不画。盒子一露头，下一两帧就恢复，所以不会眼看着跳出来
  CULL.init = (renderer, scene) => {
    gl = renderer.capabilities.isWebGL2 && !window.__LOW ? renderer.getContext() : null; const pad = 1.4, ge = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide }); box = new THREE.Group(); box.matrixAutoUpdate = false; scene.add(box);
    for (const q of CULL.list) {
      q.b.expandByScalar(pad); if (!gl) continue; const o = q.box = new THREE.Mesh(ge, mat); q.b.getCenter(o.position); q.b.getSize(o.scale); o.renderOrder = 1e6; o.updateMatrix(); o.matrixAutoUpdate = false; o.visible = false; box.add(o); q.q = gl.createQuery();
      o.onBeforeRender = () => gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, q.q); o.onAfterRender = () => { gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); q.wait = 1; };
    }
  };
  // far：这一刻的雾有多浓，多远以外已经全是雾色。屋里的东西另有一道线：隔着门窗和雾，那么远本来就看不出来
  const last = new THREE.Vector3(), fr = new THREE.Frustum(), pm = new THREE.Matrix4(); let tk = 0, hold = 9;
  const show = (q, v) => { for (const m of q.m) m.layers.mask = v ? 1 : 0; };      // 用图层，不碰 visible：剧情标签的显隐归 storyTick 管
  CULL.tick = (cam, den, air, roomFar) => {
    if (box) box.visible = false;      // 塘面倒影那一遍不许画查询盒：倒影里看不见的，人眼未必看不见（远田里的白方块就是这么来的）
    const p = cam.position, F = CULL.far = air || !CULL.on ? 1e9 : 5.8 / Math.max(den, .002) + 4; if (p.distanceTo(last) > 1.5) hold = 6; else if (hold) hold--; last.copy(p); tk++;      // 一下子换了地方：先全画几帧
    for (const q of CULL.list) { const d = q.b.distanceToPoint(p); q.d = d; q.v = d < F && (!q.room || air || !CULL.on || d < (q.room == 16 ? 60 : roomFar));      // 16 号屋的阁楼前头敞着，隔着塘也看得进去
      show(q, q.v); pick(q, p); }
  };
  // 倒影画完以后再按遮挡收一遍（倒影的视线和人眼不一样，不能共用）
  let fw = [0, 0, 0]; const inside = b => fr.planes.every((p, i) => i > 3 || (p.normal.x > 0 ? b.min.x : b.max.x) * p.normal.x + (p.normal.y > 0 ? b.min.y : b.max.y) * p.normal.y + (p.normal.z > 0 ? b.min.z : b.max.z) * p.normal.z + p.constant > 0);      // 整个盒子都在画面里；一边转头时，半截在画面外的一律照画
  CULL.occlude = (cam, air) => {
    if (!gl) return; box.visible = true; cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const e = cam.matrixWorld.elements, turn = Math.hypot(e[8] - fw[0], e[9] - fw[1], e[10] - fw[2]) > .03; fw = [e[8], e[9], e[10]];
    for (const q of CULL.list) {
      if (q.wait && gl.getQueryParameter(q.q, gl.QUERY_RESULT_AVAILABLE)) { q.hid = gl.getQueryParameter(q.q, gl.QUERY_RESULT) ? 0 : q.hid + 1; q.wait = 0; }
      if (!CULL.on || air || hold || q.d < .3 || !q.v || !fr.intersectsBox(q.b) || turn && !inside(q.b)) { q.hid = 0; q.box.visible = false; continue; }
      const gone = q.hid > 1; if (gone) show(q, false); q.box.visible = !q.wait && (gone || q.hid || (tk + q.n) % 5 === 0);
    }
  };
}
