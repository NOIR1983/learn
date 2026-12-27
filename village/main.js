{
  const $ = id => document.getElementById(id), { clamp, mix, smooth, LANES, S } = V;
  const cv = $('gl'), touch = matchMedia('(pointer:coarse)').matches;
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('msg').textContent = '这台设备打不开 WebGL，换一个浏览器再试。'; throw e; }
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(72, 1, .03, 900); cam.rotation.order = 'YXZ'; scene.add(cam);

  // ---------- 雾：贴地更浓、会流动 ----------
  const U = { uT: { value: 0 }, uFogK: { value: 1 }, uCam: { value: new THREE.Vector3() }, uMt: { value: 1 }, uDk: { value: 0 }, uAt: { value: 0 }, uGr: { value: 1 }, uCar: { value: 0 }, uSl: { value: 1 }, uShaft: { value: new THREE.Vector2() }, uCarP: { value: new THREE.Vector3() }, uCarN: { value: new THREE.Vector3(0, 0, -1) }, uRidge: { value: null }, uFace: { value: 1 }, uGd: MATS.UN.uGd, uMo: { value: new THREE.Vector4() }, uPale: { value: 0 } };
  // 背后是什么颜色：三层山立在三个同心圆柱上（见 land.js），视线打到哪层就取哪层；都没打到就是天。
  // 雾也取这个颜色，所以房子化进雾里时化成身后的山，不会在山前留一个白洞
  // 天是雨前傍晚：铅灰的云压着，越往头顶越沉，云底吃掉远岭上半截；只有南缺口那头天边漏一条病黄发青的亮缝。近、中两层山腰缠一道慢慢爬的雾
  const BACK = `uniform sampler2D uRidge; uniform float uMt; uniform float uDk; uniform float uAt; uniform float uGr; uniform float uSl; uniform vec4 uMo;
    vec4 behind(vec3 cp, vec3 d, vec3 fc){ if (uMo.w > .001) { vec3 m = normalize(uMo.xyz - cp); fc *= 1. + uMo.w * smoothstep(.80, .985, dot(normalize(vec3(d.x, d.y * .6, d.z)), normalize(vec3(m.x, m.y * .6, m.z)))); }      /* 亮口：只有岔口背后那一片雾和天亮起来 */
      float up = clamp(d.y, -1., 1.); float cover = 0.; float hl = max(length(d.xz), 1e-3); float gd = smoothstep(.45, .96, dot(d.xz / hl, vec2(.352, .936))) * uGr; vec3 c = fc * mix(.92 + .36*up, mix(mix(.98, .44, smoothstep(.0, .5, up)), mix(1.05, 1.3, smoothstep(.02, .4, up)), uDk), uGr); if (uSl > .01) { float a = d.x / hl, wb = .03 * sin(a * 9. + uAt * .01) + .022 * sin(a * 23. + up * 31. - uAt * .017) + .014 * sin(a * 51. - up * 67. + uAt * .013), an = acos(clamp(dot(d.xz / hl, normalize(vec2(.352, .936) + vec2(.936, -.352) * .36 * smoothstep(.5, .2, uSl))), -1., 1.)) + wb * 3.; float hi = mix(.31, .35, uSl), gs = (1. - smoothstep(.22 * uSl, 1.02 * uSl + .02, an)) * uGr, tn = smoothstep(-.9, .5, sin(a * 6. + up * 80. + uAt * .009) + .6 * sin(a * 14. - up * 130. - uAt * .012)); c = mix(c, fc * vec3(1.66, 1.62, 1.24) * mix(1., .8, uDk), gs * mix(.6, 1., tn) * smoothstep(hi, hi - .14, up + wb) * smoothstep(.08, .16, up)); } vec2 h = d.xz / hl, o = cp.xz - vec2(${V.RING[0].toFixed(1)}, ${V.RING[1].toFixed(1)}); float b = dot(o, h), oo = dot(o, o);
      for (int i = 2; i >= 0; i--) { float R = i == 0 ? ${V.RING[2].toFixed(1)} : i == 1 ? ${V.RING[3].toFixed(1)} : ${V.RING[4].toFixed(1)}, D = b*b - oo + R*R; if (D < 0.) continue; float t = -b + sqrt(D); if (t < 0.) continue; vec2 p = o + h*t; float y = cp.y + d.y / hl * t; float az = atan(p.x, p.y); vec4 q = texture2D(uRidge, vec2(az / 6.2831853 + .5, .5)); float top = i == 0 ? q.x : i == 1 ? q.y : q.z, sp = i == 0 ? 22. : i == 1 ? 46. : mix(120., 60., gd), y0 = i == 0 ? q.w : i == 1 ? 8. : 24., ed = i == 0 ? .5 : i == 1 ? 1. : 2.2;
        float e = smoothstep(top + ed, top - ed, y), f = smoothstep(y0, y0 + sp, y) * e, k = i == 0 ? mix(.42, .2, uGr) : i == 1 ? mix(.56, .3, uGr) : mix(.72, .46, uGr); if (i == 2) f *= 1. - uGr * (1. - gd) * smoothstep(62., 118., y + 13. * sin(az * 5. + uAt * .012) + 7. * sin(az * 14. - uAt * .02)); k = mix(1., k, uMt); vec3 lc = fc * k * mix(vec3(1.), i == 0 ? vec3(.95, 1.02, .97) : vec3(.97, 1.0, 1.03), uMt); if (i < 2) { float m = (y - y0 - sp * (i == 0 ? .75 : .95) - 5. * sin(az * 3. + uAt * .02)) / (i == 0 ? 5. : 8.); lc = mix(lc, fc * .8, uGr * .55 * exp(-m * m) * smoothstep(.1, 1., .5 + .5 * sin(az * 5. + uAt * .02 + 1.3 * sin(az * 3. - uAt * .013)))); } c = mix(c, lc, f); cover = max(cover * (1. - e), f); }
      return vec4(c, cover); }`;
  const carZ = i => { const c = V.approach.car, b = V.approach.benches[i]; return ((b.x - c.look.x) * c.look.nx + (b.z - c.look.z) * c.look.nz - c.l / 2 - .12).toFixed(3); };
  THREE.ShaderChunk.fog_pars_vertex = 'attribute vec2 aE; varying vec2 vE; varying vec3 vFW; \n#ifndef KIND\nuniform sampler2D uGd; varying float vHg;\n#endif';
  // 白天从门洞斜进来的一道冷光，只落在剧情物上：18 号屋的花圈、供销社柜台上的红布。平行光往回推到门洞那个面，落在洞里才亮；屋角照旧黑
  const SHAFTS = [[18, .76, .5, .5, 2, [-1.3, .9, -.9], .35], [6, 0, .5, 1.1, 2, [-.95, .95, -.1], .75]], fx = v => (+v).toFixed(4);
  const SHAFT = `vec3 shaft(vec3 w, vec3 n){ float I = 0.; if (uShaft.x + uShaft.y < .002) return vec3(0.);
    ${SHAFTS.map(([id, c, hw, y0, y1, t, dr], i) => { const R = V.rooms[id], F = R.F, d = [t[0] - c, -dr, t[2] - R.z1], m = Math.hypot(...d); return `{ vec3 r = w - vec3(${fx(F.x)}, ${fx(R.L)}, ${fx(F.z)}); vec3 q = vec3(r.x * ${fx(F.nz)} - r.z * ${fx(F.nx)}, r.y, r.x * ${fx(F.nx)} + r.z * ${fx(F.nz)}); if (q.x > ${fx(R.x0 - .03)} && q.x < ${fx(R.x1 + .03)} && q.z > ${fx(R.z0 - .03)} && q.z < ${fx(R.z1)} && q.y > -.05 && q.y < ${fx(R.H)}) { vec3 d = vec3(${d.map(v => fx(v / m)).join()}), nq = vec3(n.x * ${fx(F.nz)} - n.z * ${fx(F.nx)}, n.y, n.x * ${fx(F.nx)} + n.z * ${fx(F.nz)}); float s = (q.z - ${fx(R.z1)}) / d.z, e = .05 + .09 * s; vec3 h = q - d * s; I += uShaft.${'xy'[i]} * (.12 + .88 * max(0., -dot(nq, d))) * smoothstep(${fx(hw)} + e, ${fx(hw)} - e, abs(h.x - ${fx(c)})) * smoothstep(${fx(y0)} - e, ${fx(y0)} + e, h.y) * smoothstep(${fx(y1)} + e, ${fx(y1)} - e, h.y); } }`; }).join('\n    ')}
    return vec3(.8, .96, 1.) * I; }`;
  THREE.ShaderChunk.fog_vertex = 'vE = aE; vFW = (inverse(viewMatrix) * mvPosition).xyz;\n#ifndef KIND\n{ vec2 q = (vFW.xz - vec2(-44., -96.)) * 2.; vHg = q.x < 1. || q.y < 1. || q.x > 190. || q.y > 334. ? 9. : vFW.y - texelFetch(uGd, ivec2(q), 0).x; }\n#endif';
  THREE.ShaderChunk.fog_pars_fragment = `#ifndef MTK
    #define MTK 1.
    #endif
` + BACK + `uniform vec3 fogColor; uniform float fogDensity; uniform float uT; uniform float uFogK; varying vec3 vFW; varying vec2 vE;
    #ifdef KIND
    varying vec2 vGd;
    #else
    varying float vHg;
    #endif
    uniform float uCar; uniform vec3 uCarP, uCarN; uniform vec2 uShaft;
    ${SHAFT}
    // 全村一个主光方向：天光从戏台后山口压向村口。迎光面亮、侧面收、背光面沉；只压天光，灯照的不管，屋里不管
    // 脚边的地面收暗，把亮处让给前头；天光和主光都收，灯不收
    uniform float uFace; float footK(vec3 n){ return mix(1., mix(.45, .85, smoothstep(1.5, 10., length(vFW - cameraPosition))), uFace * smoothstep(.6, .9, normalize((vec4(n, 0.) * viewMatrix).xyz).y) * (1. - clamp(vE.x, 0., 1.))); }
    float faceK(vec3 n){ vec3 N = normalize((vec4(n, 0.) * viewMatrix).xyz); float d = dot(N, vec3(${MATS.SUN.map(v => v.toFixed(4)).join()})); float k = d > 0. ? .8 + .73 * d : .8 + .36 * d; 
      #ifdef KIND
      vec3 fc_ = cross(dFdx(vFW), dFdy(vFW)); float fl_ = length(fc_); if (fl_ > 1e-9) k += SEAMK * dot(N - fc_ / fl_, vec3(-.35, .8, .25)); k = clamp(k, .25, 1.8);
      #endif
      /* 背光面没有主光，石缝全靠朝天的一点差别认出来 */
       k *= footK(n);  return mix(1., k, uFace * (1. - clamp(vE.x, 0., 1.))); }
    float carSh = 1.; vec3 carLight(vec3 w, vec3 n){ vec3 rt = vec3(-uCarN.z, 0., uCarN.x), r = w - uCarP, q = vec3(dot(r, rt), r.y, dot(r, uCarN)); if (q.z < -.05 || q.z > 34.) return vec3(0.); float I = 0.;
      for (int i = 0; i < 2; i++) { vec3 o = vec3(i == 0 ? -.52 : .52, .3, 0.), d = q - o; float l = length(d); vec3 e = d / l; float c = smoothstep(.42, 1., dot(e, normalize(vec3(0., -.05, 1.)))); c *= c; float  nl = dot(n, -(rt * e.x + vec3(0., e.y, 0.) + uCarN * e.z)); if (nl < -.02) continue; float s = 1.;
        for (int j = 0; j < 2; j++) { float z = j == 0 ? ${carZ(0)} : ${carZ(1)}, dz = q.z - z; if (dz < .1) continue; vec3 h = o + d * (z / q.z); float w = .012 + .035 * dz / z;      // 条凳的影子：投到凳子那一面上看挡没挡住，离凳越远边越虚
          float seat = smoothstep(${(V.story.feast.bl / 2).toFixed(3)} + w, ${(V.story.feast.bl / 2).toFixed(3)} - w, abs(h.x)) * smoothstep(.055 + w, .055 - w, abs(h.y + .278)), leg = smoothstep(.045 + w, .045 - w, abs(abs(h.x) - ${(V.story.feast.bl / 2 - .135).toFixed(3)})) * step(h.y, -.28); s *= 1. - .92 * max(seat, leg); } carSh -= .5 * (1. - s);
        I += c * (.22 + .78 * nl) * mix(.0, 1., s) * 5.1 / (l * l * .16 + l * .5 + 3.2) * smoothstep(34., 9., l); }
      return vec3(.92, .97, 1.08) * I; }
    float fh(vec3 p){ return fract(sin(dot(p, vec3(17.1,113.5,71.7)))*43758.5); }
    float fn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
  THREE.ShaderChunk.fog_fragment = `if (uShaft.x + uShaft.y > .002 && vE.x > .01) gl_FragColor.rgb += diffuseColor.rgb * shaft(vFW, normalize(cross(dFdx(vFW), dFdy(vFW))));
    if (uCar > .001 && dot(vFW - uCarP, vFW - uCarP) < 1200.) { vec3 cl_ = carLight(vFW, normalize(cross(dFdx(vFW), dFdy(vFW)))); gl_FragColor.rgb = gl_FragColor.rgb * mix(1., carSh, .8 * min(1., uCar)) + diffuseColor.rgb * uCar * cl_; }     // 旁边补的点光没有影子，条凳的影子一并压给它
    vec3 fr = vFW - cameraPosition; float fd = length(fr); vec3 fm = cameraPosition + fr * .62;
    float fnz = fn(fm*.28 + vec3(uT*.05, -uT*.015, uT*.035))*.65 + fn(fm*.75 - vec3(uT*.08,0.,uT*.04))*.35;
    float ring = (1. - uFogK) * smoothstep(74., 98., length(vFW.xz - vec2(${V.RING[0].toFixed(1)}, ${V.RING[1].toFixed(1)})));   // 鸟瞰时地面到山脚那一圈化进雾里，不露硬边
    float inn = clamp(vE.x, 0., 1.), far = smoothstep(9., 24., fd), k = mix(1., mix(.25, 1., far), inn);   // 屋里的东西 9 米内只吃四分之一雾，24 米外照常吃，免得铁栅、屋影浮在白雾里
    float fa = 1. - exp(-pow(fd * fd / (fd + 4.) * fogDensity * k, 1.5) * mix(1., .45 + 1.15*fnz, uFogK));
    // 雾往低处积：离脚下那块地越近越浓，沟里最厚；八米以内不加，看得清路
    #ifdef KIND
    float hf = vGd.x;
    #else
    float hf = vHg;
    #endif
    { float lo = exp(-max(hf, 0.) / .55) * smoothstep(5., 13., fd) * (1. - inn) * uFogK * smoothstep(1., -6., vFW.z); fa = 1. - (1. - fa) * (1. - lo * mix(.22, .4, smoothstep(7., 11., vFW.x)) * (.4 + fnz) * smoothstep(34., 20., fd)); }
    fa = max(fa, ring);
    #ifdef NEARC
    if (fd < .35 + .4 * fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5)) discard;      // 贴到脸上的布隐去，不糊住眼睛
    #endif
    if (vE.x > 1.5) fa *= vE.x > 3.5 ? 1. : vE.x > 2.5 ? 0. : mix(1., 0., 1. - smoothstep(16., 42., fd));   // 灯点比别的晚一点没进雾里，亮瓦不吃雾
    vec4 bd = vec4(fogColor, 0.); if (fa > .006 || vE.x > 3.5) bd = behind(cameraPosition, fr / max(fd, .01), fogColor);   // 近处几乎不吃雾，省掉求山影
    if (vE.x > 3.5) { gl_FragColor = vec4(bd.rgb * mix(vec3(1.), gl_FragColor.rgb * MTK, bd.a * uMt * .6), mix(1., smoothstep(.1, .85, bd.a), uGr)); }   // 山不吃距离雾，只在自己那层的颜色上压一点起伏
    else gl_FragColor.rgb = mix(gl_FragColor.rgb, bd.rgb * mix(1., .5, inn * (1. - far)), fa);`;
  THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= (1. - clamp(vE.y, 0., 1.)) * footK(geometryNormal);').replace('getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );', 'getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal ) * ( 1. - .35 * clamp( vE.x, 0., 1. ) ) * faceK( geometryNormal );');
  scene.fog = new THREE.FogExp2(0x8b9592, .06);
  const M = {}, std = (k, o) => { const m = new THREE[o.basic ? 'MeshBasicMaterial' : o.matte ? 'MeshLambertMaterial' : 'MeshStandardMaterial']({ vertexColors: true, ...(o.basic || o.matte ? {} : { roughness: .93, metalness: 0 }), ...Object.fromEntries(Object.entries(o).filter(e => e[0] !== 'basic' && e[0] !== 'matte')) }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); }; return M[k] = m; };
  const mats = () => {
    const t = (k, o = {}) => MATS.has(k) ? M[k] = MATS.make(k, U) : std(k, { map: TEX[k].map, normalMap: TEX[k].normalMap, ...o });
    const soft = { matte: 1, normalScale: new THREE.Vector2(.55, .55) }; t('earth', soft); t('plaster', soft); t('brick', soft); t('stone', { roughness: .8 }); t('cobble', { roughness: .6 }); t('pave', { roughness: .5, normalScale: new THREE.Vector2(.8, .8) }); t('wood', { matte: 1 }); t('tile', { roughness: .72 }); t('ground', { matte: 1 }); t('crag', { matte: 1, normalScale: new THREE.Vector2(.8, .8) }); t('field', { matte: 1 }); t('gravel', { matte: 1 }); TEX.canopy.map.colorSpace = THREE.NoColorSpace; std('mount', { basic: 1, map: TEX.canopy.map, transparent: true }); { const d = TEX.canopy.map.image.getContext('2d').getImageData(0, 0, 512, 512).data; let a = 0; for (let i = 0; i < d.length; i += 4) a += d[i]; M.mount.defines = { MTK: (2 / (a / 262144 / 255)).toFixed(3) }; } U.uRidge.value = V.ridgeTex(); M.mirror = M.mirror || mirrorMat();
    t('bark'); M.prop = MATS.plain('prop', U); M.cloth = MATS.plain('cloth', U, { side: THREE.DoubleSide }); std('dark', { color: 0x040504, roughness: 1 });
    for (const k of ['grass', 'vine', 'bamboo', 'leaf']) {      // 草叶边：有多重采样时按覆盖率出边，不再是硬锯齿；草有三成枯黄
      const m = std(k, { matte: 1, map: TEX[k], alphaTest: .4, side: THREE.DoubleSide }), soft = POST.TIERS[MATS.tier].msaa > 0; m.alphaToCoverage = soft; m.onBeforeCompile = s => { Object.assign(s.uniforms, U); if (soft) s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a = clamp((diffuseColor.a - .4) / max(fwidth(diffuseColor.a), .002) + .5, 0., 1.); if (diffuseColor.a < .03) discard;').replace('#include <opaque_fragment>', 'gl_FragColor = vec4(outgoingLight, diffuseColor.a);');
        if (k === 'grass') s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec2 gc = floor(vFW.xz * 1.7); float gh = fract(sin(dot(gc, vec2(12.99, 78.23))) * 43758.5), gl = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = mix(diffuseColor.rgb, gl * (gh < .32 ? vec3(1.75, 1.35, .75) : vec3(1.12, 1.05, .72)), gh < .32 ? .85 : .5) * 1.7; }'); }; m.customProgramCacheKey = () => 'leaf' + k + soft; }
    std('paper', { color: 0xd2cfc8, map: TEX.text, transparent: true, alphaTest: .05, polygonOffset: true, polygonOffsetFactor: -2 });
    M.rock = M.stone; std('scum', {}); std('gap', { basic: 1, color: 0xa9c4bf }); std('lit', { basic: 1, color: 0xffb060 }); M.lit.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.fragmentShader = 'uniform float uPale;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (vE.x > 1.5 && vE.x < 2.5) { vec3 fc_ = cross(dFdx(vFW), dFdy(vFW)); float nv = abs(dot(fc_ / max(length(fc_), 1e-9), normalize(cameraPosition - vFW))); diffuseColor.rgb *= vec3(.54, .45, .29) * mix(.18, 1., nv * nv); diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(.3, .6, .1)) * vec3(1.02, .96, .8), uPale); }'); }; M.lit.customProgramCacheKey = () => 'lit';      // 灯笼：纸壳里透出来的光，中间亮、边上暗，亮度只到从前三四成
     std('tv', { basic: 1, color: 0x88aadd }); std('water', { color: 0x33403c, roughness: .17 });
    // 水面的细浪：法线只顺着视线方向歪，灯的反光就拉成一条碎的长影，不再是一个圆斑
    { const m = M.water, f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ vec3 sp = reflectedLight.directSpecular; float l = max(sp.r, max(sp.g, sp.b)), br = smoothstep(.42, .72, fn(vec3(vFW.xz * vec2(5., 9.), uT * .15))); reflectedLight.directSpecular = sp / max(l, 1e-4) * min(l * .25, .022) * br; }')      // 反光封顶、打碎：水里没有灯，只有井口漏下来的一点天光
     .replace('#include <normal_fragment_maps>', `{ vec2 e = normalize(vFW.xz - cameraPosition.xz), q = vec2(dot(vFW.xz, e), dot(vFW.xz, vec2(-e.y, e.x))); vec2 w1 = q + vec2(sin(q.y * 3.1 + 1.7), sin(q.x * 2.3 + q.y * 1.9)) * .3 + vec2(sin(q.y * 7. - q.x * 4.1), sin(q.x * 6.3 + 2.)) * .07; float fw = fwidth(q.x), a = (sin(w1.x * 9.5 + uT * .4) * .5 + sin(w1.x * 5.3 - w1.y * 3.1) * .4) / (1. + fw * fw * 300.) + sin(w1.x * 21. + w1.y * 8. - uT * .6) * .35 / (1. + fw * fw * 2000.), b = sin(w1.y * 13. + w1.x * 7.) * .5; vec3 n = normalize(vec3(e * a * .16 + vec2(-e.y, e.x) * b * .02, 1.).xzy); normal = normalize((viewMatrix * vec4(n, 0.)).xyz); }`); }; m.customProgramCacheKey = () => 'water'; }
  };

  // ---------- 天 ----------
  // 罩在人身上的大球，颜色和雾同一条公式；薄云只在天上，不进雾
  const dome = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U, fc: { value: scene.fog.color }, uAir: { value: 0 } }, vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w,1.); }',
    fragmentShader: BACK + `varying vec3 w; uniform vec3 fc; uniform float uT; float hh(vec2 p){ return fract(sin(dot(p, vec2(17.1,113.5)))*43758.5); } float nn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 d = normalize(w - cameraPosition); vec4 b = behind(cameraPosition, d, fc); vec2 q = d.xz / max(d.y + .22, .08) * 1.6 + uAt * vec2(.006, .0035); float n = nn(q) * .55 + nn(q * 2.7) * .3 + nn(q * 6.1) * .15; gl_FragColor = vec4(b.rgb * (1. + (1. - b.a) * uMt * mix(.26 * (n - .5) + .10 * smoothstep(.5, .05, d.y), (smoothstep(.28, .72, n) - .5) * 1.05 * smoothstep(.03, .2, d.y), uGr)), 1.); }` }));
  dome.frustumCulled = false; dome.renderOrder = -10; dome.onBeforeRender = (r, sc, c) => { }; scene.add(dome);

  // ---------- 水田照村 ----------
  // 山嘴下那块蓄水田是真镜子：人在来路上才另画一遍，雾比外面薄得多，所以直看是灰的，水里是清楚的
  const LOW = window.__LOW, MR = { rt: LOW ? null : new THREE.WebGLRenderTarget(640, 360, { type: THREE.HalfFloatType, samples: 2 }), cam: new THREE.PerspectiveCamera(), mat: new THREE.Matrix4(), pl: new THREE.Plane(), clip: new THREE.Vector4(), q: new THREE.Vector4(), n: 0 };
  const mirrorMat = () => new THREE.ShaderMaterial({ defines: LOW ? { LOW: 1 } : {}, uniforms: { ...U, mt: { value: LOW ? null : MR.rt.texture }, mm: { value: MR.mat }, fc: { value: scene.fog.color }, den: { value: .01 } }, vertexShader: 'uniform mat4 mm; varying vec4 mp; varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; mp = mm * p; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: BACK + `varying vec4 mp; varying vec3 w; uniform sampler2D mt; uniform vec3 fc; uniform float uT, den; float hh(vec2 p){ return fract(sin(dot(p, vec2(17.1,113.5)))*43758.5); } float nn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 r = w - cameraPosition; float fd = length(r); vec3 d = r / fd; vec2 rp = vec2(nn(w.xz*2.3 + uT*.12), nn(w.xz*2.1 - uT*.1 + 9.)) - .5; float mud = smoothstep(.62, .8, nn(w.xz*.45 + 3.) * .7 + nn(w.xz*1.9) * .3);
        #ifdef LOW
        vec3 c = behind(cameraPosition, normalize(vec3(d.x, -d.y, d.z)), fc).rgb * .8;
        #else
        vec3 c = texture2D(mt, mp.xy / mp.w + rp * .008).rgb;
        #endif
        float fr = mix(.42, .96, pow(1. - abs(d.y), 3.)); c = mix(fc * vec3(.16,.15,.12), c, fr * (1. - .6 * mud)); float fa = 1. - exp(-pow(fd * fd / (fd + 4.) * den, 1.35)); gl_FragColor = vec4(mix(c, behind(cameraPosition, d, fc).rgb, fa), 1.); }` });
  const mirror = () => {
    const pd = V.fields && V.fields.pond; if (!pd || !M.mirror) return; M.mirror.uniforms.den.value = scene.fog.density; if (LOW || air) return;
    const d = pd.sd(P.x, P.z); if (P.z < 11 || d > 24 || (++MR.n & (MATS.tier === 'low' ? 3 : 1) && !window.__snap)) return; const y = pd.y - .04, c = MR.cam, p = cam.position; if (p.y < y + .2) return;
    c.position.set(p.x, 2 * y - p.y, p.z); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); f.y *= -1; up.y *= -1; up.negate(); c.up.copy(up).negate(); c.lookAt(c.position.x + f.x, c.position.y + f.y, c.position.z + f.z);
    c.fov = cam.fov; c.aspect = cam.aspect; c.near = .1; c.far = 900; c.updateProjectionMatrix(); c.updateMatrixWorld();
    MR.mat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // 斜近裁面：水面以下的东西不进镜子
    MR.pl.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, y, 0)).applyMatrix4(c.matrixWorldInverse); const m = c.projectionMatrix, e = m.elements, n = MR.clip.set(MR.pl.normal.x, MR.pl.normal.y, MR.pl.normal.z, MR.pl.constant), q = MR.q; q.set((Math.sign(n.x) + e[8]) / e[0], (Math.sign(n.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); n.multiplyScalar(2 / n.dot(q)); e[2] = n.x; e[6] = n.y; e[10] = n.z + 1; e[14] = n.w;
    const den = scene.fog.density, mw = scene.children.filter(o => o.material === M.mirror); scene.fog.density = Math.min(den, .0032); mw.forEach(o => o.visible = false); renderer.setRenderTarget(MR.rt); renderer.render(scene, c); mw.forEach(o => o.visible = true); scene.fog.density = den;
  };

  // ---------- 灯 ----------
  const hemi = new THREE.HemisphereLight(0xc4d0d0, 0x5a574c, 2.6), key = new THREE.DirectionalLight(0xe4e6dd, .9); key.position.fromArray(MATS.SUN).multiplyScalar(100); scene.add(hemi, key);
  const flash = new THREE.SpotLight(0xc8d0cc, 0, 7, .75, 1, 1.25); flash.position.set(.22, -.2, .1); const ft = new THREE.Object3D(); ft.position.set(0, -1.4, -2.5); cam.add(flash, ft); flash.target = ft;
  // 随身微光。黑天从胸口斜着往前落，照亮前方两三米的地面，墙只带到腰高，不跟着抬头低头走；面前一米来宽就是墙时（白天也一样）改成落在墙上，免得贴墙一片死黑
  let wallD = 3.2, wallQ = 1; const WQ = { earth: .5, plaster: .56, wood: .88 }, tv = [0, 1, 2, 3].map(() => new THREE.Vector3()), torchDown = dt => { const w = smooth(.02, .5, nk), [a, b, c, e] = tv, sx = -Math.sin(P.yaw), sz = -Math.cos(P.yaw); let d = .1; for (let y = P.fy; d < 3.2; d += .15) { const f = V.floorAt(P.x + sx * d, P.z + sz * d, y, .02); if (f === null) break; y = f; } const kq = window.__snap ? 1 : Math.min(1, dt * 6); wallD += (d - wallD) * kq; if (d < 2) { const x = P.x + sx * (d + .45), z = P.z + sz * (d + .45), o = V.B.find(o => V.rectSd(o, x, z) < 0); wallQ += ((WQ[o && (o.mat || 'earth')] || .7) - wallQ) * kq; }      // 浅色的墙少给一点光，量下来各种墙面差不多一样亮
   
    const n = smooth(1.75, 1.05, wallD); cam.updateMatrixWorld(); a.set(.22, -.2, .1); b.set(0, -1.4, -2.5); c.set(P.x + sx * .25, P.fy + 1.4, P.z + sz * .25); e.set(P.x + sx * 3, P.fy, P.z + sz * 3); cam.worldToLocal(c); cam.worldToLocal(e); a.lerp(c, w); b.lerp(e, w); c.set(P.x - sx * .5, P.fy + 1.5, P.z - sz * .5); e.set(P.x + sx * wallD, P.fy + 1.05, P.z + sz * wallD); cam.worldToLocal(c); cam.worldToLocal(e); a.lerp(c, n); b.lerp(e, n); flash.position.copy(a); ft.position.copy(b); flash.angle = mix(mix(.75, .62, w), 1, n);
    flash.intensity = Math.max(flash.intensity * (1 - n), flashOn && !air ? n * wallQ * mix(LT.wall * Math.max(G.indoor(P.x, P.fy + 1.4, P.z) !== null ? .3 : 0, smooth(.15, .6, P.dark)), LT.wallN * seeK, w) * (wallD + .5) ** 1.25 : 0) * (1 - lampK); };
  const pts = []; for (let i = 0; i < 3; i++) { const p = new THREE.PointLight(0, 0, 8, 1.6); scene.add(p); pts.push(p); }
  // 全图只有这几个灯光系数，谁也不许逐处调：room 屋里的灯火，sky 窗洞天光，dark 暗处随身微光，torch 近夜随身光，wall/wallN 白天、黑天贴着墙时落在墙上的光
  const LT = { room: 7, sky: 2, dark: 16, torch: 6, wall: 6, wallN: 5 };
  const halos = [], shafts = [];

  // ---------- 后期 ----------
  POST.init(renderer, scene, cam, U); const post = POST.post;     // 见 post.js

  let bright = 1, scale = 1;
  const MODES = {
    dawn: { fog: 0x4b5453, den: .072, hemi: 1.62, key: .5, ex: 1.4, flash: 0, sat: .72, glow: .5 },
    night: { fog: 0x0b1012, den: .072, hemi: .285, key: .062, ex: 1.4, flash: 14, sat: .72, glow: 1.5 },
    air: { fog: 0x98a29e, den: .0045, hemi: 3.0, key: 4.2, ex: 1.45, flash: 0, sat: .82, glow: 0 },
  };
  let mode = 'dawn', air = false, flashOn = true;
  // 来路有多“开”：老樟以外是 1，桥头是 0。雾、天色、饱和都跟着它走
  // 回程越走越黑：松绳以后按“从社坛往山嘴走了多少”算，只增不减，而且每秒最多变一点点，人站着看不出它在变
  const DUSK = { fog: 0x263038, hemi: .42, key: .1, ex: 1.4, sat: .66, glow: 1.25, sky: new THREE.Color(0x8ea2bc) }, HEMI0 = new THREE.Color(0xb8c6ca), LK = { hemi: 0, key: 0, ex: 0, glow: 0 }; let dusk = 0, duskTo = 0;
  const back = (x, z) => {                                            // 0 社坛，.3 井坪，.6 过桥，.9 山嘴
    const M = LANES.main.S, A = V.approach, end = M[M.length - 1].s, wl = V.YARDS[0], ws = M.reduce((a, q) => Math.hypot(q.x - wl.x, q.z - wl.z) < Math.hypot(a.x - wl.x, a.z - wl.z) ? q : a).s;
    if (z > 9) { let m = 1e9, u = 0, us = 1e9, um = 1e9; for (const q of A.S) { const d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; u = q.s; } const e = Math.hypot(q.x - A.look.x, q.z - A.look.z); if (e < um) { um = e; us = q.s; } } return mix(.62, .92, clamp((A.len - u) / (A.len - us), 0, 1)); }
    if (z < V.stage.z + 1) return .03; let m = 1e9, u = end; for (const q of M) { const d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; u = q.s; } } return u > ws ? mix(.05, .3, (end - u) / (end - ws)) : mix(.3, .62, (ws - u) / ws); };
  const duskTick = dt => { if (!V.story.shrine) dusk = duskTo = 0; else { duskTo = Math.max(duskTo, back(P.x, P.z)); dusk = window.__snap ? duskTo : Math.min(duskTo, dusk + Math.max(0, dt) * .02); } };
  const landK = (x, z) => smooth(9, 23, z), WARM = new THREE.Color(0x686b65), FOG = new THREE.Color();
  // 六段色调：开局锈暖、进村灰绿、山顶青灰，松绳灯灭以后一路往下沉。down 只增不减，等不到松绳就下山的在祠堂里补上
  // 黑天：松绳后走过戏台坪，天光一路收到没有（nk 1 是全黑）。灯灭的那一下连随身微光也没有，过一两秒眼睛才慢慢适应（seeK）
  let nk = 0, seeK = 1, seeT = 0; const NIGHT = new THREE.Color(0x07090d); const nightTick = dt => { nk = V.story.shrine && mode === 'dawn' ? smooth(.03, .1, dusk) : 0; if (V.story.snuff) { V.story.snuff = 0; seeT = 1.5; } if (window.__snap) { seeK = 1; seeT = 0; } else if (seeT > 0) { seeT -= Math.max(0, dt); seeK = Math.max(0, seeK - dt * 6); } else seeK = Math.min(1, seeK + Math.max(0, dt) / 3); };
  const TONE = { top: 0x4a565d, down: 0x303b44 }; let down = 0, roomK = 0, eve = 0;      // eve：开了大屋顶门以后，越往上走天越暗，到戏台上正好接上松绳前那一档；只增不减
  const eveTick = dt => { const S = V.story, C = V.CX.C, to = !S.top ? 0 : S.stage ? 1 : smooth(C.L2 + .3, V.CX.S.L - .2, P.fy); eve = !S.top ? 0 : window.__snap ? Math.max(eve, to) : Math.max(eve, Math.min(to, eve + Math.max(0, dt) / 14)); };
  const toneTick = dt => { const S = V.story, K = V.CX.G, inK = Math.abs(P.fy - K.L) < 1 && V.rectSd({ ...K, w: K.W * 2, d: K.D * 2 }, P.x, P.z) < 0, on = S.shrine && (S.now.rope === 'slack' || inK || down > 0); down = !S.shrine ? 0 : window.__snap ? 1 : on ? Math.min(1, down + Math.max(0, dt) / 9) : down;
    let r = 0; for (const R of Object.values(V.rooms)) if (P.fy > R.L - 1.6 && P.fy < R.L + R.H + 2.6) { const F = R.F, dx = P.x - F.x, dz = P.z - F.z, a = dx * F.nz - dz * F.nx, b = dx * F.nx + dz * F.nz; r = Math.max(r, smooth(-.3, 1.2, Math.min(a - R.x0, R.x1 - a, b - R.z0, R.z1 - b))); } roomK = r; };
  // 天缝：全图的倒计时。只在看不见它的时候收窄，只收不放
  let slit = 1; const slitWant = () => { const S = V.story; return !S.shrine ? S.stage ? .45 : S.top || P.z < -5 ? .7 : 1 : P.z < 2 ? .25 : Math.hypot(P.x - AP.look.x, P.z - AP.look.z) < 9 || Math.hypot(P.x - AP.spawn.x, P.z - AP.spawn.z) < 14 ? 0 : .08; };
  const skySeen = () => { if (air) return true; if (roomK > .6 || P.dark > .3 || G.indoor(P.x, P.y + 1.4, P.z) !== null && P.pitch < .3) return false; const a = Math.acos(clamp(-Math.sin(P.yaw) * .352 - Math.cos(P.yaw) * .936, -1, 1)); return a < Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + 1.05 * slit + .12; };
  const slitTick = () => { const w = slitWant(); if (window.__snap) slit = w; else if (w < slit && !skySeen()) slit = w; U.uSl.value = slit; };
  // 此刻的色调：0 是丙（青蓝冷），1 是丁（冷雾暖物）。村口、来路各半，越往上越中性，囍门前后全暖，出去二十米退回冷；松绳后从台上起全冷，再跟着天黑褪成没有颜色。屋里按房间定，不跟着巷子跳
  const ROOMLOOK = {}, lookNow = (ap, q) => { if (POST.look) return POST.look; const d = V.B.find(b => b.dw && b.dw.red), g = d ? Math.hypot(P.x - d.x, P.z - d.z) : 99, w = Math.max(mix(.5, .75, smooth(-12, -62, P.z)), 1 - .025 * Math.max(0, g - 7)) * (1 - down), R = roomK > 0 && Object.values(V.rooms).find(R => P.fy > R.L - 1.6 && P.fy < R.L + R.H + 1.6 && Math.hypot(P.x - R.F.x, P.z - R.F.z) < 7); return POST.mixLook(POST.LOOKS.丙, POST.LOOKS.丁, mix(w, R ? ROOMLOOK[R.id] ?? .8 : w, roomK)); };
  const PALE = new THREE.Color(0xb0aa9a);      // 下山时囍门那盏灯的光：不暖了，只剩苍白
  const MOUTH = [[23.2, 10.5, -36.5, 1.35], [0, 9.5, -22, 1.5]];      // 亮口：岔口背后哪一片雾要亮、亮多少（x, y, z, 强度）。水圳坡路上坡尽头、村口石阶顶
  const air2 = (ap, k) => { const m = MODES[mode], q = mode === 'dawn' ? smooth(0, .95, dusk) : 0, thin = 1 - smooth(.18, .9, k), c = scene.fog.color; c.copy(FOG.set(m.fog)); if (mode === 'dawn') c.lerp(WARM, ap * (1 - q)).lerp(FOG.set(TONE.top), smooth(-80.5, -86, P.z)).lerp(FOG.set(TONE.down), Math.max(down, .7 * eve)).lerp(FOG.set(DUSK.fog), smooth(.3, 1, q)).lerp(NIGHT, Math.max(nk, .8 * (1 - seeK))); U.uMt.value = mix(.6, 1, thin) * (1 - .15 * q); U.uDk.value = q; POST.dark = Math.max(q, nk); post.uniforms.sat.value = mix(m.sat + (.80 - m.sat) * ap, DUSK.sat, q);
    const dn = mode === 'dawn' ? Math.max(down, .8 * eve) : 0; LK.hemi = mix(m.hemi * (1 - .42 * dn), DUSK.hemi, q); LK.key = mix(m.key * (1 - .5 * dn), DUSK.key, q); LK.ex = mix(m.ex, DUSK.ex, q); LK.glow = mix(m.glow, DUSK.glow, q); LK.torch = q ? LT.torch * Math.max(nk, smooth(.1, .5, q)) : 0; { const n = (1 - nk) * (.15 + .85 * seeK); LK.hemi = LK.hemi * n + .012 * nk; LK.key *= n; LK.torch *= seeK; } M.gap.color.setHex(0xa9c4bf).multiplyScalar(1 - .6 * nk); flash.distance = mix(7, 6, Math.max(nk, smooth(.1, .5, q))); ft.position.set(0, -1.4, mix(-2.5, -1.5, nk)); hemi.intensity = LK.hemi; hemi.color.copy(HEMI0).lerp(DUSK.sky, Math.max(q, dn * .7)); key.intensity = LK.key; post.uniforms.ex.value = POST.EX * bright; 
    // 色调方案（见 post.js 的 LOOKS）：只换颜色不换亮度，雾和天一组、照在东西上的天光一组
    { const L = lookNow(ap, q), to = (c, t, k) => { const l = c.r * .2126 + c.g * .7152 + c.b * .0722; c.r += (l * t[0] - c.r) * k; c.g += (l * t[1] - c.g) * k; c.b += (l * t[2] - c.b) * k; }, u = post.uniforms; if (!air) { to(c, L.fog, L.fogK); to(hemi.color, L.sky, L.skyK); to(hemi.groundColor.set(0x5a574c), L.sky, L.skyK); to(key.color.set(0xe4e6dd), L.sky, L.skyK); u.sat.value *= L.sat * mix(1, .4, nk * (1 - ap)) * (1 - .3 * ap * (1 - q)); } u.lk.value.fromArray(air ? [0, 0, 0] : [L.green, L.cold * (1 - .6 * ap), L.warm * (1 - ap)]); u.cu.value = air ? 0 : (1 - ap) * (1 - q) * (1 - .6 * roomK); if (!air) c.multiplyScalar((1 - .2 * ap * (1 - q)) * (1 + mix(-.3 * smooth(-7, -12, P.z), .28, smooth(7, 11, P.x)) * smooth(-66, -56, P.z) * (1 - ap) * (1 - q) * (1 - dn) * (1 - nk) * (1 - roomK))); }      // 村里白天，雾天比两侧墙明显亮一截
    { const S = V.stage, on = V.story.shrine && !nk ? smooth(9, 5, Math.hypot(P.x - S.x, P.z - S.z)) : 0; if (on) { const k = 1 - .5 * on; hemi.intensity *= k; key.intensity *= k; c.multiplyScalar(1 - .45 * on); } }      // 松绳后在台上回望：全黑前最后一眼，压到一半；下了台照原来的曲线往全黑走
    { const m = MOUTH.reduce((a, o) => { const d = Math.hypot(o[0] - P.x, o[2] - P.z); return d < a.d ? { d, o } : a; }, { d: 1e9 }), w = air || !m.o ? 0 : m.o[3] * smooth(3, 7, m.d) * smooth(30, 24, m.d) * (m.o[2] > -30 ? smooth(-12, -6, P.z) : 1) * (1 - q) * (1 - nk); U.uMo.value.set(m.o[0], m.o[1], m.o[2], w); U.uPale.value = Math.max(down, nk); }
    scene.background.copy(c).multiplyScalar(1.1); };

  let wellSky = null;
  const apply = () => { const m = MODES[air ? 'air' : mode]; scene.fog.color.set(m.fog); scene.fog.density = m.den; scene.background = scene.fog.color.clone().multiplyScalar(air ? 1 : 1.1); if (wellSky) wellSky.material.color.copy(scene.background).multiplyScalar(.8); hemi.intensity = m.hemi; key.intensity = m.key; post.uniforms.ex.value = (air ? m.ex : POST.EX) * bright; post.uniforms.sat.value = m.sat; post.uniforms.vig.value = air ? .25 : 1; flash.intensity = flashOn ? m.flash : 0; hemi.color.copy(HEMI0); U.uDk.value = POST.dark = 0; LK.glow = m.glow; U.uFogK.value = U.uGr.value = air ? 0 : 1; U.uMt.value = air ? 1 : .42; };
  const size = () => { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, POST.TIERS[MATS.tier].dpr) * scale; renderer.setPixelRatio(d); renderer.setSize(w, h, false); POST.size(w * d, h * d); cam.aspect = w / h; cam.fov = w < h ? 84 : 72; cam.updateProjectionMatrix(); };

  // ---------- 人 ----------
  const P = { x: 0, z: 0, y: 0, yaw: 0, pitch: 0, bob: 0, crouch: 0, spd: 0, fy: 0, eye: 1.6, dark: 0 }, keys = {}, joy = { x: 0, y: 0 };
  let auto = false, autoS = 0, started = false, last = 0, stepAcc = 0;
  const AP = V.approach, route = [...AP.S.filter(q => q.z > 12.2).map(q => ({ x: q.x, z: q.z, s: q.s - AP.len })), ...LANES.main.S];      // 自动走从停车处开始，来路那段 s 为负
  { const l = route[route.length - 1]; let s = l.s; for (const z of [-73.5, -75.8, -77, -78.2]) { const p = route[route.length - 1]; s += Math.hypot(p.x, p.z - z); route.push({ x: 0, z, s }); } }
  const endS = route[route.length - 1].s, near = s => route.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a);
  const lerpAt = s => { let i = route.findIndex(q => q.s >= s); if (i < 0) i = route.length - 1; if (!i) return route[0]; const a = route[i - 1], b = route[i], f = clamp((s - a.s) / (b.s - a.s || 1), 0, 1); return { x: mix(a.x, b.x, f), z: mix(a.z, b.z, f) }; };
  const at = (k, s, back, pitch = .04) => { const L = LANES[k].S, q = L.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a), d = back ? -1 : 1; return { x: q.x, z: q.z, yaw: Math.atan2(-q.tx * d, -q.tz * d), pitch }; };
  // 局部坐标里的机位：从 (x,z) 看向 (tx,tz)
  const inn = (F, x, z, y, tx, tz, pitch = 0) => () => { const a = F.at(x, z), b = F.at(tx, tz); return { x: a[0], z: a[1], y, yaw: Math.atan2(a[0] - b[0], a[1] - b[1]), pitch }; }, { A, C, D, T } = V.CX;
  const VIEWS = [
    { n: '村口', f: () => at('main', 7, 0, .1), t: '进村前留了约 24 米直巷，两边一路收紧，隔着雾能看见尽头。这是进腹地前唯一能看远的地方。' },
    { n: '过街楼', f: () => at('main', 24.6, 0, .08), t: '房子骑在巷子上，净高 2.2 米。从亮处钻进暗处，再从暗处钻出来，这是最便宜的惊吓节拍。' },
    { n: '夹墙巷', f: () => at('clamp', 9, 0, .16), t: '只容一个人，不到 1.2 米宽，遇上什么都没法错身。两侧墙高 5 米以上，檐口几乎碰在一起。压迫感来自高宽比，不是来自黑。' },
    { n: '老树', f: () => { const q = at('high', 21.6, 0, .26), t = V.YARDS[1]; return { ...q, yaw: Math.atan2(q.x - t.x + .6, q.z - t.z - 1) }; }, t: '挤了一路，第一次能站开。人刚松一口气，就会发现四面全是朝着这里的门。' },
    { n: '冷饭屋', f: () => at('dead', 6.6, 0, -.05), t: '死巷尽头唯一开着的门。四碗饭，筷子齐齐搁在碗上。' },
    { n: '宽街', f: () => at('main', 27.4, 0, .06), t: '供销社门口，全村最宽的一段街。宽了反而不安：你不知道该盯着哪扇门。' },
    { n: '水圳坡路', f: () => at('ditch', 3, 0, .08), t: '两个人能并肩走的卵石坡，没有台阶，跑得起来。家家的门都关着，只有一家贴着红。' },
    { n: '泥路', f: () => at('high', 34, 0, .05), t: '高台后面是踩出来的泥路，脚下时有时无几块石头。' },
    { n: '戏台', f: () => ({ x: 0, z: -69.5, yaw: 0, pitch: .06 }), t: '全村唯一的开阔处，只有 9 米见方。上来时两桌喜酒摆得齐齐整整，一个人也没有。' },
    { n: '台上回望', f: () => ({ x: V.stage.x, z: V.stage.z, yaw: Math.PI, pitch: -.12 }), t: '上台转身，雾在这里薄了一层，来路变成一片压下去的瓦。满场条凳都背对着你。' },
    { n: '酒坊天井', f: inn(A, -4.2, -1.2, A.L0, -.4, -5.6, .22), t: '从夹墙巷进来是一楼，沿天井楼梯上去是二楼，二楼后门外就是上面那条主巷。' },
    { n: '酒窖', f: inn(A, -4.4, -2.9, A.C, 4.2, -.7, .02), t: '酒坛排成弯路，挡视线也挡人。墙角那个洞通向蓄水池。' },
    { n: '蓄水池', f: inn(T, -2.5, .2, -.1, 2.4, -.2, .02), t: '全村的水都从这儿过。一头通井底，一头通酒窖，一头通村口的排水口。' },
    { n: '井底', f: () => ({ x: 13.3, z: -15.75, y: .1, yaw: .35, pitch: .95 }), t: '抬头是井口。按 E 可以爬上去，回到水井边。' },
    { n: '跨街阁道', f: () => ({ x: V.CX.bx, z: -28.4, y: D.L, yaw: 0, pitch: -.12 }), t: '踩着主巷的头顶过去。板缝里能看见下面的路，下面的人也能听见你。' },
    { n: '叠院天井', f: inn(C, -2.4, 1.2, C.L0, 2.6, -3, .32), t: '山坡大屋：一楼开在水圳巷，顶楼开门却是上面那条主巷，差了一层半山。' },
    { n: '叠院阁楼', f: inn(C, -1.2, -3.4, C.L2, 3, -5.2, -.08), t: '老人给自己备好的寿材，家家都有，本来不吓人。门从里面闩着，开了就是一条近道。' },
    { n: '隘门', f: () => at('main', 67.6, 0, .1), t: '主巷在这里被隘门拦死，闩在上村那一侧。从门缝能看见路还在往上走，人只能另找路绕过去。' },
    { n: '丧路', f: () => at('high', 30.6, 0, -.08), t: '抬棺走的泥路。土墙倒下来压掉半边，剩七十几公分，侧着身子总能过。' },
    { n: '过街楼上', f: inn(V.CX.E, .7, -1.1, V.CX.E.L, -.3, 1.2, -.35), t: '从酒坊二楼下三级，人已经在主巷头顶上。南头那块活板掀开落回村口一侧，上不来；闸板落下时，北头的梯子也落到井台边。' },
    { n: '台后', f: inn(V.CX.S, 1.5, -.2, V.CX.S.L, 3.1, -2.4, 0), t: '“出将”是画上去的，“入相”是真的门。台后的夹道一路往下，不回戏台坪。' },
    { n: '祠堂', f: inn(V.CX.G, -2.9, -1.7, V.CX.G.L, -3.6, .9, .02), t: '从后墙的小门进来，牌位在手边。大门闩在里头，一推开正对着戏台坪的条凳。' },
    { n: '社坛', f: () => ({ x: V.shrine.x - .3, z: V.shrine.z + 1.45, y: V.shrine.y, yaw: Math.PI + .24, pitch: -.12 }), t: '全村最高处。绳的另一头拴在坛前木桩上，回头能看见一路走上来的屋顶。' },
    { n: '墙眼', f: () => { const e = V.CX.eye, k = .33 / .31, a = C.at(e.a[0] + .33, e.a[2] + (e.a[2] - e.b[2]) * k), b = C.at(e.b[0], e.b[2]); return { x: a[0], z: a[1], y: V.floorAt(a[0], a[1], 11.7, .1) ?? 11.7, yaw: Math.atan2(a[0] - b[0], a[1] - b[1]), pitch: -.58 }; }, t: '大屋上顶层的楼梯边，墙上有个斜凿的眼，正对隔壁那张饭桌。' },
    { n: '三级屋', f: inn(V.rooms[43].F, -.9, -1.5, V.rooms[43].L, .6, 1.3, -.12), t: '一户人家依着坡分三级：堂屋、灶间、牛栏。灶间另有一扇门，闩在屋里，推开就是大屋的回廊。' },
    { n: '三连屋', f: inn(V.rooms[16].F, -1.9, -.4, V.rooms[17].L, .2, 1.6, -.4), t: '三栋房子屋里是通的。从上头的窄巷进来，一路走到底，抽掉顶门杠，外面是村口。' },
    { n: '供销社', f: inn(V.rooms[6].F, 1.6, .9, V.rooms[6].L, -1.2, -.6, -.08), t: '仓库在夹墙巷，店堂在主巷。临街那扇门从街上打不开，要等门板给人拆走。' },
    { n: '封条屋', f: inn(V.rooms[20].F, -.6, -1.2, V.rooms[20].L, .2, 2, .02), t: '从大屋西墙钻过来，正站在那扇贴封条的门背后。板缝里透着街上的光。' },
    { n: '旅店', f: inn(V.rooms[10].F, 2.6, .9, V.rooms[10].floors[0].L, -1.6, -.8, -.12), t: '底楼开在泥路上，二楼后门已经是高台路的人家。' },
    { n: '搓绳间', f: () => { const F = V.rooms[26].F, a = F.at(1.3, 3.3), b = F.at(0, -.6); return { x: a[0], z: a[1], yaw: Math.atan2(a[0] - b[0], a[1] - b[1]), pitch: -.02 }; }, t: '进不去，只能隔着窗栅看。满村的绳是在这里拧出来的。' },
    { n: '停车处', k: -4, f: () => ({ ...AP.spawn, pitch: .02 }), t: '机耕路只修到这儿。村子在崖那头，从这里一栋房也看不见。' },
    { n: '山嘴', k: -3, f: () => ({ ...AP.look, yaw: Math.atan2(AP.look.x - 4, AP.look.z + 60), pitch: .02 }), t: '拐过崖鼻，全村第一次摊开在面前。灯一盏接一盏往上，最高那点是社坛。' },
    { n: '梯田弯', k: -2, f: () => ({ x: 25, z: 31.4, yaw: Math.atan2(25 - 8, 31.4 + 50), pitch: -.04 }), t: '蓄着水的那块田把山坡倒过来给你看了一遍。' },
    { n: '石板桥', k: -1, f: () => ({ x: .8, z: 13, yaw: 0, pitch: .04 }), t: '两跨石板，没有栏杆。上游那边一步一块的碇步，通到村脚的排水口。' },
  ];
  const HOME = VIEWS.find(v => v.n === '停车处'), go = v => { P.x = v.x; P.z = v.z; P.yaw = v.yaw; P.pitch = v.pitch; P.y = P.fy = v.y ?? V.walkY(P.x, P.z); };
  const say = t => { $('say').textContent = t; $('say').classList.toggle('on', !!t); clearTimeout(say.t); say.t = setTimeout(() => $('say').classList.remove('on'), 9000); };
  const MARGIN = .24;
  // 多层行走：同一平面位置可能有几层地面，按当前脚高选
  const footAt = (x, z, y) => { const f = V.floorAt(x, z, y, MARGIN); return f === null || V.obst.some(o => Math.hypot(x - o.x, z - o.z) < o.r + MARGIN - .06 && Math.abs((o.y ??= V.walkY(o.x, o.z)) - f) < 1.3) ? null : f; };
  const tryTo = (x, z) => { const f = footAt(x, z, P.fy); if (f === null) return false; P.x = x; P.z = z; P.fy = f; return true; };
  const move = (dx, dz) => {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12)); dx /= n; dz /= n;
    for (let i = 0; i < n; i++) {
      if (P.turn) { const t = P.turn, l = Math.hypot(dx, dz) || 1, ex = t.x - P.x, ez = t.z - P.z, d = Math.hypot(ex, ez); if (d > .02 && t.n-- > 0 && (dx * t.ux + dz * t.uz) / l > .8 && d < 1) { const k = Math.min(1, l * .85 / d); if (tryTo(P.x + ex * k, P.z + ez * k)) continue; } P.turn = null; }
      if (tryTo(P.x + dx, P.z + dz)) continue;
      let done = false; for (const a of [.35, -.35, .7, -.7, 1.05, -1.05, 1.35, -1.35]) { const c = Math.cos(a), s = Math.sin(a), k = Math.max(.25, c), x = P.x + (dx * c - dz * s) * k, z = P.z + (dx * s + dz * c) * k; if (tryTo(x, z)) { done = true; break; } }
      // 被门边、墙角挂住：旁边半米内有缝就自动侧身绕过去（先退一点也行），记住绕行点免得来回抖；真是墙就停
      if (!done) { const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, clear = (x, z) => { const d = Math.hypot(x - P.x, z - P.z), k = Math.ceil(d / .08); for (let j = 1; j <= k; j++) if (footAt(P.x + (x - P.x) * j / k, P.z + (z - P.z) * j / k, P.fy) === null) return false; return true; };
        find: for (let o = .1; o < .7; o += .1) for (const b of [0, .12, .24, .36]) for (const s of [1, -1]) { const x = P.x - uz * s * o - ux * b, z = P.z + ux * s * o - uz * b; if (footAt(x + ux * (b + .15), z + uz * (b + .15), P.fy) === null || footAt(x + ux * (b + .35), z + uz * (b + .35), P.fy) === null || !clear(x, z)) continue; P.turn = { x, z, ux, uz, n: 40 }; done = true; break find; } }
      if (!done) break;
    }
  };

  // ---------- 门和井：单向捷径，从里面打开后两边都能走 ----------
  const leaves = new Map(), doorNear = d => { const dx = P.x - d.px, dz = P.z - d.pz, F = d.F, a = dx * F.nz - dz * F.nx, b = dx * F.nx + dz * F.nz, [n, l] = d.axis === 'x' ? [a, b] : [b, a]; return Math.hypot(n, Math.max(0, Math.abs(l) - .5)); },      // 离门板本身多远，不是离门心
    doorLocal = d => { const dx = P.x - d.px, dz = P.z - d.pz, F = d.F; return d.axis === 'x' ? dx * F.nz - dz * F.nx : dx * F.nx + dz * F.nz; };
  // 单块木料只取贴图里的一块板，木纹顺长边
  let gi = 0; const grain = (ge, sx, sy) => { const u = ge.attributes.uv, k = gi++ % 7, w = sx > sy; for (let i = 0; i < u.count; i++) { const a = u.getX(i), b = u.getY(i); u.setXY(i, (k + .14 + .72 * (w ? b : a)) / 7, (w ? a * sx : b * sy) * .35 + k * .37); } return ge; };
  // 巷门：对开木板，板缝留 2.5 厘米能看过去；上坡侧有闩
  const mkBar = d => {
    const g = new THREE.Group(), n = d.big ? 2 : 1, W = 2 * d.ow - (d.big ? .06 : .1), lw = W / n, h = d.big ? 2.36 : 1.85, H = [], k = d.big ? 5 : 6; g.position.set(d.x, d.y + .05, d.z); g.rotation.y = Math.atan2(d.F.nx, d.F.nz);
    for (let i = 0; i < n; i++) { const hinge = new THREE.Group(), s = i ? -1 : 1, add = (sx, sy, sz, x, y, z, c, m = 'wood') => { const ge = grain(new THREE.BoxGeometry(sx, sy, sz), sx, sy); ge.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ge.attributes.position.count * 3).fill(c), 3)); ge.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(ge.attributes.position.count * 2).map((_, i) => i % 2), 2)); const q = new THREE.Mesh(ge, M[m]); q.position.set(s * x, y, z); hinge.add(q); };
      hinge.position.x = -s * W / 2; const hole = d.id === '主巷隘门' && i;      // 隘门右扇靠门缝三块板上半截没了：手伸不到闩，眼睛看得过去，正对肉案
      for (let j = 0; j < k; j++) { const c = .24 + .04 * (j * 3 % 4), x = (j + .5) * lw / k; if (hole && j > 1) { const y0 = [1.14, 1.08, 1.19][j - 2], y1 = [2.2, 2.17, 2.23][j - 2]; add(lw / k - .025, y0, .05, x, y0 / 2, 0, c); add(lw / k - .025, h - y1, .05, x, (h + y1) / 2, 0, c); } else add(lw / k - .025, h - (d.big ? 0 : (j * 7 % 5) * .05), .05, x, h / 2, 0, c); }
      for (const y of [.3, h * .5, h - .4]) { const l = hole && y > 1 ? lw * .42 : lw - .06; add(l, .11, .06, .03 + l / 2, y, .055, .3); } add(lw * .8, .09, .09, lw / 2 + (n > 1 ? lw * .15 : 0), d.id === '主巷隘门' ? .72 : 1.12, .13, .5); hinge.userData.s = s; g.add(hinge); H.push(hinge); }
    scene.add(g); leaves.set(d, { rotation: { get y() { return H[0].rotation.y; }, set y(v) { H.forEach(q => q.rotation.y = v * q.userData.s); } } });
  };
  const mkDoors = () => G.leaf.forEach(d => {
    if (d.bar) return mkBar(d); const F = d.F, w = d.w || (d.grate ? 1.35 : 1.2), h = d.h || (d.grate ? 1.75 : 2.02), g = new THREE.Group(), hinge = new THREE.Group(), add = (sx, sy, sz, x, y, m) => { const ge = grain(new THREE.BoxGeometry(sx, sy, sz), sx, sy); ge.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ge.attributes.position.count * 3).fill(d.grate ? .12 : .42), 3)); ge.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(ge.attributes.position.count * 2).map((_, i) => i % 2 ? 1 : .7), 2)); const q = new THREE.Mesh(ge, M[m]); q.position.set(d.flip ? -x : x, y, 0); hinge.add(q); };
    if (d.grate) { for (let i = 0; i < 8; i++) add(.035, h, .035, .06 + i * (w - .12) / 7, h / 2, 'prop'); for (const y of [.3, 1.4]) add(w, .05, .05, w / 2, y, 'prop'); }
    else if (d.room) { const gap = .03; for (let i = 0; i < 4; i++) { const x = (i + .5) * w / 4, a = w / 4 - gap; if (d.peek && i === 1) { add(a, 1.3, .045, x, .65, 'wood'); add(a, h - 1.75, .045, x, (h + 1.75) / 2, 'wood'); } else add(a, h, .045, x, h / 2, 'wood'); }      // 板缝三厘米；peek 是朽掉一截的那块板，齐眼高能望进去
      for (const y of [.35, 1.1]) { add(w - .06, .09, .05, w / 2, y, 'wood'); hinge.children[hinge.children.length - 1].position.z = (d.side || -1) * .04; }
      if (d.bolt) { const s = d.side, q = (sx, sy, sz, x, y, z, rx = 0) => { add(sx, sy, sz, x, y, 'wood'); const m = hinge.children[hinge.children.length - 1]; m.position.z = z; m.rotation.x = rx; const c = m.geometry.attributes.color; for (let i = 0; i < c.array.length; i++) c.array[i] = .5; return m; }; if (d.bolt === 'prop') q(.09, 1.75, .09, w / 2, .82, s * .55, s * -.62); else { q(w + .1, .1, .07, w / 2, 1.0, s * .13); for (const x of [.16, w - .16]) q(.08, .2, .13, x, 1.0, s * .09); } } }
    else { for (let i = 0; i < 4; i++) add(w / 4 - .012, h, .05, (i + .5) * w / 4, h / 2, 'wood'); for (const y of [.35, 1.6]) add(w - .1, .1, .1, w / 2, y, 'wood'); }
    hinge.position.x = d.flip ? w / 2 : -w / 2; g.add(hinge); g.position.set(d.px, d.y, d.pz); g.rotation.y = Math.atan2(F.nx, F.nz) + (d.axis === 'x' ? Math.PI / 2 : 0); scene.add(g); leaves.set(d, hinge);
  });
  // 闸板：一块板在两层之间上下
  const tagged = [], slab = new THREE.Group(), mkSlab = () => { const g = V.CX.E.gate, w = g.x1 - g.x0, add = (sx, sy, sz, x, y, z, c, m = 'wood') => { const ge = grain(new THREE.BoxGeometry(sx, sy, sz), sx, sy); ge.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ge.attributes.position.count * 3).fill(c * .75), 3)); ge.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(ge.attributes.position.count * 2).map((_, i) => i % 2 ? 1 : .35), 2)); const q = new THREE.Mesh(ge, M[m]); q.position.set(x, y, z); slab.add(q); }; for (let i = 0; i < 8; i++) add(w / 8 - .008, g.h, .07, g.x0 + (i + .5) * w / 8, g.h / 2, 0, .34 + .05 * (i * 3 % 4)); add(w, g.h, .03, (g.x0 + g.x1) / 2, g.h / 2, 0, .1); for (const y of [.25, 1.15, g.h - .2]) for (const s of [-1, 1]) add(w, .13, .05, (g.x0 + g.x1) / 2, y, s * .06, .28); for (const s of [-1, 1]) { add(.05, .26, .04, -.1, 1.3, s * .1, .03, 'prop'); } slab.position.set(g.x, V.story.gate === 'up' ? g.hi : g.lo, g.z); slab.rotation.y = Math.atan2(g.nx, g.nz); scene.add(slab); mkLadder(); };
  // 吊梯：与闸板同一根轴。收起时是楼上的一块地板，放下时分两节滑到底
  const ladder = new THREE.Group(), lad = { t: 0, tilt: new THREE.Group(), low: new THREE.Group() }, mkLadder = () => { const E = V.CX.E, [a, b, c, d] = E.hole, w = d - c - .05, p = E.at(a, (c + d) / 2), l = b - a - .03, drop = E.L - E.foot, run = 1.45, add = (g, sx, sy, sz, x, y, z, k) => { const ge = grain(new THREE.BoxGeometry(sx, sy, sz), Math.max(sx, sz), sy); ge.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ge.attributes.position.count * 3).fill(k), 3)); ge.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(ge.attributes.position.count * 2).map((_, i) => i % 2 ? 1 : .35), 2)); const q = new THREE.Mesh(ge, M.wood); q.position.set(x, y, z); g.add(q); };
    lad.a = Math.atan2(drop, run); lad.s = Math.hypot(drop, run) - l; ladder.position.set(p[0], E.L, p[1]); ladder.rotation.y = Math.atan2(E.nx, E.nz); ladder.add(lad.tilt); lad.tilt.add(lad.low);
    for (let i = 0; i < 4; i++) add(lad.tilt, l, .03, w / 4 - .008, l / 2, -.015, -w / 2 + (i + .5) * w / 4, .36 + .04 * (i * 3 % 4)); for (const g of [lad.tilt, lad.low]) { const lo = g === lad.low; for (const s of [-1, 1]) add(g, l, .1, .05, l / 2, lo ? -.14 : -.08, s * (w / 2 - (lo ? .09 : .03)), .3); for (let i = 0; i < 7; i++) add(g, .15, .03, w - (lo ? .2 : .1), (i + .5) * l / 7, lo ? -.1 : .02, 0, lo ? .42 : .3); }
    scene.add(ladder); };
  // 山顶那一下：绷着的绳整条砸下来，木桩一响；雾里漏上来的灯晕从近到远灭掉
  // 热菜和蒸笼上的汽：几片软团循环往上飘、散开。近了才画
  const steam = [], mkSteam = tex => { for (const s of G.steam || []) for (let i = 0; i < s.n; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: 0x9aa09c, transparent: true, depthWrite: false, fog: false })); o.visible = false; scene.add(o); steam.push({ o, s, k: i / s.n + V.hash(steam.length, 5) * .2, a: V.hash(steam.length, 9) * 6.28 }); } };
  const steamTick = t => { for (const m of steam) { const { o, s } = m, D = Math.hypot(s.p[0] - cam.position.x, s.p[1] - cam.position.y, s.p[2] - cam.position.z), v = !air && D < 16 && (!s.tag || V.story.vis(s.tag)); if (!(o.visible = v)) continue; const k = (t * .16 + m.k) % 1, w = s.s * (.35 + .35 * k); o.position.set(s.p[0] + Math.sin(m.a + t * .3) * s.s * .07 * k, s.p[1] + k * s.s * 3.4, s.p[2]); o.quaternion.copy(cam.quaternion); o.scale.set(w * .8, w * 3.4, 1); o.material.opacity = .24 * smooth(0, .18, k) * smooth(1, .4, k) * smooth(16, 9, D) * smooth(.15, .6, D) * mix(1, .45, U.uDk.value); } };
  let lampK = 0;
  // 接触暗片：一张软边贴图、一次绘制；标签变了才重写透明度
  let ctk = null; const mkContact = () => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), I = x.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const u = Math.abs(i / 31.5 - 1), v = Math.abs(j / 31.5 - 1); I.data.set([255, 255, 255, 255 * smooth(1, .3, (u ** 3 + v ** 3) ** (1 / 3))], (j * 64 + i) * 4); } x.putImageData(I, 0, 0);
    const L = G.contact || [], pos = [], uv = [], ix = []; L.forEach((q, i) => { q.p.forEach((p, j) => { pos.push(...p); uv.push(j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0); }); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('o', new THREE.Float32BufferAttribute(new Float32Array(L.length * 4), 1)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, uniforms: { t: { value: new THREE.CanvasTexture(c) } }, vertexShader: 'attribute float o; varying vec2 v; varying float a; void main(){ v = uv; vec4 p = modelViewMatrix * vec4(position, 1.); a = o * smoothstep(26., 9., -p.z); gl_Position = projectionMatrix * p; if (o < .01) gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; varying float a; void main(){ gl_FragColor = vec4(0., 0., 0., texture2D(t, v).a * a); }' })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return { m, L, k: '' }; };
  const contactTick = () => { ctk ||= mkContact(); const T = ctk.T || (ctk.T = [...new Set(ctk.L.map(q => q.tag).filter(Boolean))]), k = T.map(t => +!!V.story.vis(t)).join(''); ctk.m.visible = !air; if (k === ctk.k) return; ctk.k = k; const a = ctk.m.geometry.attributes.o; ctk.L.forEach((q, i) => { const o = !q.tag || V.story.vis(q.tag) ? q.o : 0; for (let j = 0; j < 4; j++) a.setX(i * 4 + j, o); }); a.needsUpdate = true; };
  // 炊烟：上山时几户灶烟升过屋脊就被压平，连成一层薄灰盖；松绳后（看不见时）灶烟断了，灰盖沉到檐口，只剩囍门那户一缕
  let smokeCut = 0, smk = null; const mkSmoke = () => {
    const NS = 'float hh(vec2 p){ return fract(sin(dot(p, vec2(17.1,113.5)))*43758.5); } float nn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }';
    const M = LANES.main.S, yAt = z => M.reduce((a, b) => Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a).y, nx = 10, nz = 22, pos = [], uv = [], ix = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const z = mix(6, -88, j / nz); let y = 0; for (let k = -3; k < 4; k++) y += yAt(z + k * 3) / 7; pos.push(mix(-36, 36, i / nx), y, z); uv.push(i / nx, j / nz); if (i < nx && j < nz) { const a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const H = V.shrine, common = { uAt: U.uAt, fc: { value: scene.fog.color } };
    const lid = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...common, uY: { value: 9 }, uA: { value: 1 }, uP: { value: new THREE.Vector2(H.x, H.z) }, uQ: { value: new THREE.Vector2(AP.look.x, AP.look.z) } }, vertexShader: 'uniform float uY; varying vec3 w; varying vec2 v; void main(){ v = uv; w = position + vec3(0., uY, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }',
      fragmentShader: 'uniform float uAt, uA; uniform vec3 fc; uniform vec2 uP, uQ; varying vec3 w; varying vec2 v; ' + NS + ' void main(){ vec3 d = w - cameraPosition; float D = length(d), g = abs(d.y) / D; vec2 q = w.xz * vec2(.06, .045) + uAt * vec2(.006, .002); float n = nn(q) * .6 + nn(q * 2.6 + 3.) * .4, e = smoothstep(0., .22, v.x) * smoothstep(1., .78, v.x) * smoothstep(0., .1, v.y) * smoothstep(1., .9, v.y); vec2 l = uQ - uP; float t = clamp(dot(w.xz - uP, l) / dot(l, l), 0., 1.), s = length(w.xz - uP - l * t); float a = e * smoothstep(.22, .66, n) * uA * smoothstep(1., 7., D) * mix(smoothstep(.03, .3, g), 1., smoothstep(14., 40., D)) * mix(.12, 1., smoothstep(3., 9., s)); gl_FragColor = vec4(fc * mix(.8, 1.12, smoothstep(-2., 3., cameraPosition.y - w.y)), a); }' }));
    lid.frustumCulled = false; lid.renderOrder = 3; scene.add(lid);
    const plumes = (G.chimney || []).map((c, i) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(5, 7.2).translate(0, 3.6, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...common, uA: { value: 1 }, uK: { value: i * 3.7 }, uTh: { value: 1 } }, vertexShader: 'varying vec2 v; varying float D; void main(){ v = uv; vec4 p = modelViewMatrix * vec4(position, 1.); D = -p.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float uAt, uA, uK, uTh; uniform vec3 fc; varying vec2 v; varying float D; ' + NS + ' void main(){ float y = v.y, x = (v.x - .5) * 5., b = smoothstep(.55, 1., y), c = (.1 + .1 * y) * sin(y * 7. - uAt * .5 + uK) * y + b * b * 1.1 * uTh, w = mix(.1, .3, y) * uTh + b * uTh; float n = nn(vec2(x * 1.6 + uK, y * 7. - uAt * .55)) * .6 + nn(vec2(x * 4., y * 17. - uAt * .9 + uK)) * .4; float r = (x - c) / w, a = exp(-r * r) * smoothstep(0., .05, y) * smoothstep(1., .78, y) * smoothstep(.12, .7, n + .15 * (1. - y)) * uA * smoothstep(1.5, 6., D); gl_FragColor = vec4(fc * mix(1.9, 1.32, smoothstep(.45, 1., uTh)), a); }' })); o.position.set(...c.p); o.visible = false; o.renderOrder = 2; scene.add(o); return { o, c }; });
    return { lid, plumes }; };
  const smokeTick = () => { smk ||= mkSmoke(); const cut = V.story.shrine && V.story.now.rope === 'slack'; if (!V.story.shrine) smokeCut = 0; if (cut && (window.__snap || roomK > .6 || P.dark > .3 || G.indoor(P.x, P.y + 1.4, P.z) !== null || P.z < -80 && Math.cos(P.yaw) > .25)) smokeCut = 1;
    const k = smokeCut, u = smk.lid.material.uniforms; smk.lid.visible = !air; u.uY.value = k ? 4.7 : 9.6; u.uA.value = (k ? .5 : .62) * mix(1, .75, U.uDk.value);
    for (const { o, c } of smk.plumes) { const D = Math.hypot(cam.position.x - c.p[0], cam.position.z - c.p[2]); if (!(o.visible = !air && (!k || c.last))) continue; o.rotation.y = Math.atan2(cam.position.x - c.p[0], cam.position.z - c.p[2]); o.scale.y = k ? 1.25 : 1; o.material.uniforms.uTh.value = k ? .45 : 1; o.material.uniforms.uA.value = (k ? .85 : .55) * Math.max(Math.exp(-D * scene.fog.density * .55), P.z > 9 || P.z < -82 ? .75 : 0); } };
  // 门脚漏的光：能进的门、别处绕得到的门都漏一线，闩着的那侧看得见一道横影；开过的门把屋里的光铺到巷面。上山是暖的，下山是冷的
  const dl = [], doorLight = dt => {
    if (!dl.length) { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'), I = x.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const v = j / 63, u = Math.abs(i / 31.5 - 1), w = .52 + .4 * v; I.data.set([255, 255, 255, 255 * smooth(w, w - .5, u) * v ** 1.9], (j * 64 + i) * 4); } x.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c), mat = (o = {}) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o }), floor = (w, l, s) => { const g = new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), u = g.attributes.uv; if (s < 0) for (let i = 0; i < 4; i++) u.setY(i, 1 - u.getY(i)); return g; };
      for (const [d] of leaves) { if (d.bar || d.grate) continue; const w = (d.w || 1.2) - .1, g = new THREE.Group(), sx = [], F = d.F; g.position.set(d.px, d.y, d.pz); g.rotation.y = Math.atan2(F.nx, F.nz) + (d.axis === 'x' ? Math.PI / 2 : 0); for (const s of [-1, 1]) { const bolt = d.side && d.side !== s; for (const [a, b] of bolt ? [[-w / 2, -.07], [.07, w / 2]] : [[-w / 2, w / 2]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(b - a, .035), mat()); q.position.set((a + b) / 2, .04, s * .055); g.add(q); sx.push(q); } const f = new THREE.Mesh(floor(w * 1.15, .17, s), mat({ map: t })); f.position.set(0, .035, s * .145); g.add(f); sx.push(f); f.userData.f = 1; }
        const R = d.room && V.rooms[d.room], os = R ? (Math.hypot(d.px + F.nx - R.F.x, d.pz + F.nz - R.F.z) > Math.hypot(d.px - F.nx - R.F.x, d.pz - F.nz - R.F.z) ? 1 : -1) : d.side ? -d.side : 1, p = new THREE.Mesh(floor(w * 1.7, 2.1, os), mat({ map: t })); p.position.set(0, .05, os * 1.05); g.add(p); scene.add(g); dl.push({ d, g, sx, p, o: 0 }); } }
    const cold = V.story.now.rope === 'slack', C = doorLight.c || (doorLight.c = new THREE.Color()); for (const q of dl) { const warm = !cold && q.d.room && G.glow.some(g => g.room === q.d.room && /^red|^house/.test(g.tag || '') && V.story.vis(g.tag)); C.set(warm ? 0xd98a3d : 0x8fa9b4).multiplyScalar(warm || cold ? 1 : .55); const D = Math.hypot(P.x - q.d.px, P.z - q.d.pz); if (!(q.g.visible = !air && D < 15 && Math.abs(P.fy - q.d.y) < 4)) continue; q.o = window.__snap ? +q.d.open : clamp(q.o + (q.d.open ? dt : -dt), 0, 1); const k = smooth(15, 9, D) * (cold ? .45 : .8) * (1 - .55 * nk); for (const s of q.sx) { s.visible = q.o < 1; s.material.color.copy(C); s.material.opacity = k * (1 - q.o) * (s.userData.f ? .22 : .8); } q.p.visible = q.o > 0; q.p.material.color.copy(C); q.p.material.opacity = k * q.o * .34; } };
  // 天黑以后各排屋子之间压着一层低雾：从山嘴望，屋脊一排压一排，只剩黑影
  const veil = [], mkVeil = () => { const g = document.createElement('canvas'); g.width = 128; g.height = 64; const x = g.getContext('2d'), I = x.createImageData(128, 64); for (let i = 0; i < 128; i++) for (let j = 0; j < 64; j++) { const e = smooth(0, .3, i / 127) * smooth(1, .7, i / 127), h = 1 - j / 63, a = e * smooth(0, .12, h) * smooth(1, .15, h) ** 1.5; I.data.set([255, 255, 255, 255 * a], (j * 128 + i) * 4); } x.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(g);
    for (const z of [-9, -20, -31, -43, -56, -70, -86]) { const q = LANES.main.S.reduce((a, b) => Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a), o = new THREE.Mesh(new THREE.PlaneGeometry(110, 15), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); o.position.set(q.x + 4, q.y + 6.2, z); o.visible = false; scene.add(o); veil.push(o); } };
  const veilTick = () => { if (!veil.length) mkVeil(); const k = air ? 0 : smooth(20, 32, P.z) * smooth(.55, .85, U.uDk.value); for (const o of veil) if (o.visible = k > .01) { o.material.opacity = k * .5; o.material.color.copy(scene.fog.color).multiplyScalar(1.75); } };
  const mist = []; let fell = 0; const topTick = dt => {
    const st = V.story, e = st.let && st.now.rope === 'taut' ? st.ev : 0; if (e > 0 && !fell) { const p = V.shrine.post; ghost.knock([p[0], p[1], p[2]], 1); }
    if (e > 0 || fell) { const y = e > 0 ? -1.9 * (e / .45) ** 2 : 0; for (const [m, t] of tagged) if (/^ropeTaut\d/.test(t)) { m.position.y = y; m.updateMatrix(); } } fell = e;
    const near = air ? 0 : smooth(6, 2.4, Math.hypot(P.x - V.shrine.x, P.z - V.shrine.z)) * smooth(-3, -1, P.fy - V.shrine.y); for (const m of mist) { m.lit += clamp((st.vis(m.tag) ? 1 : 0) - m.lit, -Math.max(0, dt) * 12, 1); m.o.visible = near * m.lit > .01; if (m.o.visible) { m.o.quaternion.copy(cam.quaternion); m.o.material.opacity = near * m.lit * m.a * (mode === 'night' ? .8 : 1); } }
  };
  // 惊吓与环境：物件在 scare.js；这里管什么时候开了顶门、电视和井口的明暗、车灯、虫声
  let dim = 0; const shade = document.createElement('div'); shade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:1'; document.body.insertBefore(shade, document.body.children[1] || null);      // 井口被堵住：井底那点光一下没了
  let scare = null; const wasOpen = new Set(), beams = [], scareTick = dt => { for (const d of V.doors) if (d.open && !wasOpen.has(d)) { wasOpen.add(d); if (d.id === '大屋顶门' && Math.hypot(P.x - d.px, P.z - d.pz) < 2.6) scare.opened(d); } scare.tick(dt); const hush = P.fy < 1 && Math.hypot(P.x - 13.25, P.z + 16.15) < 6 ? .9 * (1 - scare.well / .62) : 0; if (dim || hush > 0) { shade.style.opacity = dim = Math.max(0, hush); } if (wellSky) wellSky.material.color.copy(scene.background).multiplyScalar(.8 * scare.well);
    bugs?.tick(dt); clinic?.tick(dt); };
  let clinic = null;    // 吊物、纸面，见 clinic.js
  let bugs = null;      // 虫子和臭处，见 bugs.js
  // 车灯：两盏灯芯、一圈刺眼的大晕、雾里斜着往上打的两道光柱。刚亮时闪两下才稳
  let litT = -1, litK = 0; const glare = [], shaftsC = [], SN = 20;
  const mkBeams = tex => { const c = AP.car.look, bas = (o) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, ...o });
    U.uCarP.value.set(c.x + c.nx * (AP.car.l / 2 + .12), c.y + .74, c.z + c.nz * (AP.car.l / 2 + .12)); U.uCarN.value.set(c.nx, 0, c.nz);
    const g = document.createElement('canvas'); g.width = 256; g.height = 64; { const x = g.getContext('2d'), I = x.createImageData(256, 64); for (let i = 0; i < 256; i++) for (let j = 0; j < 64; j++) { const v = Math.max(0, 1 - ((j - 31.5) / 32) ** 2), a = 255 * v ** 2.4 * (1 - i / 255) ** 1.6; I.data.set([a, a, a, 255], (j * 256 + i) * 4); } x.putImageData(I, 0, 0); } const bt = new THREE.CanvasTexture(g);
    for (const s of [-.52, .52]) { const p = new THREE.Vector3(c.x + c.nx * (AP.car.l / 2 + .12) + c.nz * s, c.y + .72, c.z + c.nz * (AP.car.l / 2 + .12) - c.nx * s), mk = (list, mat) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); o.position.copy(p); o.visible = false; o.userData = { p: p.clone(), s }; scene.add(o); list.push(o); return o; };
      mk(beams, bas({ color: new THREE.Color(0xdcebff).multiplyScalar(6) })); mk(glare, bas({ color: new THREE.Color(0xb8ccec) }));
      const o = new THREE.Mesh(new THREE.BufferGeometry(), bas({ map: bt, color: new THREE.Color(0xc2d4f0).multiplyScalar(1.3), side: THREE.DoubleSide })); { const uv = [], ix = []; for (let i = 0; i <= SN; i++) for (let j = 0; j < 5; j++) uv.push((i / SN) ** 2, j / 4); for (let i = 0; i < SN; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; ix.push(a, a + 1, a + 6, a, a + 6, a + 5); } o.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(uv.length / 2 * 3), 3)); o.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); o.geometry.setIndex(ix); }   /* 头窄尾宽，切成细条才不会沿对角线折出一道硬边 */ o.frustumCulled = false; o.visible = false; o.userData = { p: p.clone(), s, d: new THREE.Vector3(c.nx + c.nz * s * .12, .36, c.nz - c.nx * s * .12).normalize() }; scene.add(o); shaftsC.push(o); } };
  const flick = t => t < 0 ? 0 : t < .09 ? .8 : t < .3 ? .03 : t < .37 ? .5 : t < .62 ? .02 : mix(.55, 1, smooth(.62, 1.5, t));
  const beamTick = dt => { const lit = V.story.now.lit && !air, c = AP.car.look, W = beamTick.w || (beamTick.w = new THREE.Vector3()), B = beamTick.b || (beamTick.b = new THREE.Vector3()); litT = !V.story.now.lit ? -1 : window.__snap ? 9 : litT < 0 ? 0 : litT + dt; litK = lit ? flick(litT) : 0; U.uCar.value = litK * mix(.75, 2.1, U.uDk.value);
    for (let i = 0; i < beams.length; i++) { const o = beams[i], h = glare[i], q = shaftsC[i], u = o.userData; o.visible = h.visible = q.visible = litK > .01; if (!o.visible) continue; const D = u.p.distanceTo(cam.position), f = ((cam.position.x - u.p.x) * c.nx + (cam.position.z - u.p.z) * c.nz) / D, w = u.s * 2.6 * smooth(25, 120, D);
      o.position.set(u.p.x + c.nz * w, u.p.y, u.p.z - c.nx * w); h.position.copy(o.position); o.quaternion.copy(cam.quaternion); h.quaternion.copy(cam.quaternion); o.scale.setScalar(.2 + D * .0068);   /* 远看把两盏灯略拉开，一百多米外才还是两点 */
      h.scale.setScalar(.7 + D * .034); const k = smooth(-.1, .5, f) * litK; o.material.opacity = k; h.material.opacity = k * mix(.3, .95, smooth(30, 100, D));
      const P4 = q.geometry.attributes.position, L = mix(30, 95, smooth(40, 100, D)); W.copy(cam.position).sub(o.position).cross(q.userData.d).normalize(); for (let i = 0; i <= SN; i++) { const t = (i / SN) ** 2, r = mix(.3, .12 * L, t); B.copy(o.position).addScaledVector(q.userData.d, L * t); for (let j = 0; j < 5; j++) { const s = (j / 2 - 1) * r; P4.setXYZ(i * 5 + j, B.x + W.x * s, B.y + W.y * s, B.z + W.z * s); } } P4.needsUpdate = true; q.material.opacity = litK * mix(.07, .25, smooth(12, 90, D)) * smooth(3, 14, D) * mix(1, .8, U.uDk.value); } };
  const mkMist = tex => {                                          // 巷子里的灯被屋顶挡着，把晕抬到从山顶刚好看得见的高度
    const e = [V.shrine.x - .3, V.shrine.y + 1.6, V.shrine.z + .9], roof = (x, z) => { let h = V.H(x, z); for (const b of V.B) { const dx = x - b.x, dz = z - b.z, lz = Math.abs(dx * b.nx + dz * b.nz), lx = Math.abs(dx * b.nz - dz * b.nx); if (lx < b.w / 2 + .5 && lz < b.d / 2 + .6) h = Math.max(h, b.y + b.wall + (b.pitch || .6) * b.d / 2 * Math.max(0, 1 - lz / (b.d / 2)) + .35); } return h; };
    const near = [];   // 就在脚边的几盏本来就看得见，不用另加晕
    G.glow.filter(g => /^lamp(Up|Last)/.test(g.tag || '')).forEach(g => { const [x, y, z] = g.p, D = Math.hypot(x - e[0], z - e[2]); let up = .1; for (let t = 1.5; t < D - .5; t += .4) { const k = t / D, need = (roof(mix(e[0], x, k), mix(e[2], z, k)) - e[1]) / k + e[1]; up = Math.max(up, need - y + .35 + D * .009); } const last = g.tag === 'lampLast'; if (up > 7 && !last) return; if (D < 9) return near.push([D, g.tag]); const s = (last ? .6 : .55) + D * (last ? .012 : .018), o = new THREE.Mesh(new THREE.PlaneGeometry(s * 2, s * 2), new THREE.MeshBasicMaterial({ map: tex, color: last ? 0xffc890 : 0xe8dcb4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); o.position.set(x, y + Math.min(up, 9), z); if (last) { const l = Math.hypot(x - e[0], z - e[2]); o.position.x -= (z - e[2]) / l * D * .045; o.position.z += (x - e[0]) / l * D * .045; }   // 它和山嘴上的车灯正好在一条线上，光晕往西让开一点，免得两样混成一团
      o.visible = false; scene.add(o); mist.push({ o, tag: g.tag, lit: 1, a: last ? .75 : .6, D }); });

  };
  // 从来路看过去的一串绳灯：同样抬到从山嘴刚好越过屋顶的高度，灭了就灭，水田里照的也是它们
  const strand = [], mkStrand = tex => { if (!V.approach) return; const l = V.approach.look, e = [l.x, l.y + 1.6, l.z], top = (x, z) => { let h = V.H(x, z); for (const b of V.B) { const dx = x - b.x, dz = z - b.z, lz = Math.abs(dx * b.nx + dz * b.nz), lx = Math.abs(dx * b.nz - dz * b.nx); if (lx < b.w / 2 + .5 && lz < b.d / 2 + .6) h = Math.max(h, b.y + b.wall + (b.pitch || .6) * b.d / 2 * Math.max(0, 1 - lz / (b.d / 2)) + .35); } return h; };
    G.glow.filter(g => /^lamp(Up|Last)/.test(g.tag || '')).forEach(g => { const [x, y, z] = g.p, D = Math.hypot(x - e[0], z - e[2]); let up = .1; for (let t = D * .4; t < D - .4; t += .4) { const k = t / D; up = Math.max(up, (top(mix(e[0], x, k), mix(e[2], z, k)) - e[1]) / k + e[1] - y + .5); } const last = g.tag === 'lampLast', s = (last ? .55 : .4) + D * (last ? .0062 : .0052), o = new THREE.Mesh(new THREE.PlaneGeometry(s * 2, s * 2), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(last ? 0xffb070 : 0xf0dca8).multiplyScalar(1.7), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); o.position.set(x, y + Math.min(up, 10), z); o.visible = false; scene.add(o); strand.push({ o, tag: g.tag, lit: 1, a: last ? .8 : .62, up }); }); };
  const strandTick = dt => { const k = air ? 0 : landK(P.x, P.z); for (const m of strand) { m.lit += clamp((V.story.vis(m.tag) ? 1 : 0) - m.lit, -Math.max(0, dt) * 12, 1); if (m.o.visible = k * m.lit > .01) { m.o.quaternion.copy(cam.quaternion); m.o.material.opacity = k * m.lit * m.a; } } };
  // 坛前最后一截：绳是从桩上放掉的，松了以后落在石板上，搭过矮墙垂到坡下。lane.js 里那截只松了一点，这里换掉
  const rope0 = G.rope; G.rope = () => {
    rope0(); const N = G.ropeN, n = N.length - 1, a = N[n - 1], [px, pz, L] = V.shrine.post, id = 'ropeSlack' + n, h = V.CX.H, wx = h.x - h.R - .12, { tube, v3 } = G.kit; V.story.tags.ropeDown = () => V.story.segs.get(String(n)).slack; V.story.tags[id] = () => false;
    const q = [[a.x, a.y, a.z], [mix(a.x, wx, .35), mix(a.y, L + 1.2, .35) - .42, mix(a.z, -87.6, .35)], [mix(a.x, wx, .72), mix(a.y, L + 1.2, .72) - .3, mix(a.z, -87.6, .72)], [wx - .27, L + 1.22, -87.66], [wx + .27, L + 1.225, -87.58], [wx + .3, L + .7, -87.55], [wx + .36, L + .05, -87.5], [wx + .62, L + .03, -87.28], [px - .32, L + .03, -87.42], [px - .1, L + .03, -87.62], [px + .3, L + .03, -87.45], [px + .55, L + .03, -87.75], [px + .82, L + .03, -87.6]];
    G.tag = 'ropeDown'; const c = new THREE.CatmullRomCurve3(q.map(p => v3(...p)), false, 'catmullrom', .35).getPoints(48); for (let i = 1; i < c.length; i++) tube('bark', c[i - 1], c[i], .026, .026, [1.9, 1.7, 1.25], 6); G.tag = 0;
  };
  // ---------- 出村 ----------
  let over = 0; const end = document.createElement('div'); end.style.cssText = 'position:fixed;inset:0;z-index:5;background:#000;opacity:0;pointer-events:none;display:flex;flex-direction:column;gap:28px;align-items:center;justify-content:center'; end.innerHTML = '<h1 style="opacity:0;transition:opacity 2.5s">雾中老村</h1><button hidden style="background:#2a2c2a;color:#a7a698;padding:0 26px">再走一次</button>'; document.body.append(end); const [endT, endB] = end.children;
  const drag = () => { if (!ac || mute) return; const w = ac.currentTime; for (let i = 0; i < 7; i++) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = w + 2.6 + i * .62 + Math.random() * .12, l = .42; s.buffer = audio.b; f.type = 'bandpass'; f.frequency.setValueAtTime(900 + Math.random() * 500, t); f.frequency.linearRampToValueAtTime(420, t + l); f.Q.value = 1.4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9 * (1 - i * .09), t + .12); g.gain.linearRampToValueAtTime(.0001, t + l); s.connect(f).connect(g).connect(audio.m); s.start(t, Math.random() * 3, l + .05); const h = ac.createBufferSource(), q = ac.createBiquadFilter(), k = ac.createGain(); h.buffer = audio.b; q.type = 'lowpass'; q.frequency.value = 230; k.gain.setValueAtTime(.7 * (1 - i * .1), t + l); k.gain.exponentialRampToValueAtTime(.001, t + l + .13); h.connect(q).connect(k).connect(audio.m); h.start(t + l, Math.random() * 3, .16); } };
  const leaveTick = dt => {
    if (over) { over += dt; end.style.opacity = smooth(0, 4, over); if (wind && ac) wind.gain.value *= 1 - .9 * smooth(1, 4, over); if (over > 4) for (const k in keys) keys[k] = 0; if (over > 7 && endB.hidden) { document.exitPointerLock?.(); end.style.pointerEvents = 'auto'; endT.style.opacity = 1; endB.hidden = false; } return; }
    const o = V.leave.out(P.x, P.z); if (o > V.leave.turn) { if (V.leave.out(P.px, P.pz) < o) { P.yaw += Math.PI; keys.turn = 0; } }   // 浓雾里原地掉个头：一直往前走，出来还是停车处
    P.px = P.x; P.pz = P.z;
  };
  const restart = () => { clinic?.reset(); dusk = duskTo = down = eve = nk = seeT = 0; seeK = 1; V.story.snuff = 0; slit = 1; smokeCut = 0; litT = -1; V.story.set(0); V.doors.forEach(d => d.open = false); leaves.forEach(h => h.rotation.y = 0); storyTick(99); mist.forEach(m => m.lit = V.story.vis(m.tag) ? 1 : 0); fell = 0; ghost.reset(); red.visible = false; ri = 0; seen = 0; redPlace(); over = 0; end.style.opacity = 0; end.style.pointerEvents = 'none'; endT.style.opacity = 0; endB.hidden = true; for (const k in keys) keys[k] = 0; joy.x = joy.y = 0; flashOn = true; setAuto(false); setAir(false); setPlan(false); setMode('dawn'); scare.reset(); wasOpen.clear(); go(HOME.f()); P.crouch = P.dark = P.bob = P.speed = stepAcc = 0; P.eye = 1.6; P.px = P.x; P.pz = P.z; hot = null; clearTimeout(say.t); $('say').classList.remove('on'); endB.blur(); };
  endB.onclick = restart;
  const far = (m, t) => { const k = /^(red|white|room)\d/.test(t) ? 17 : t === 'feast' ? 36 : 0; if (!k || air) return false; const s = m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere); return Math.hypot(P.x - s.center.x, P.fy + 1.5 - s.center.y, P.z - s.center.z) > s.radius + k; };
  const storyTick = dt => { if (dt >= 0 && !air && started) V.story.tick({ x: P.x, y: P.y + P.eye, z: P.z, yaw: P.yaw, dt: Math.min(dt, .1), speed: P.speed || 0 }); topTick(dt); tagged.forEach(([m, t]) => m.visible = V.story.vis(t) && !far(m, t) && (t !== 'eyeL' || (P.x - C.x) * C.nz - (P.z - C.z) * C.nx < V.CX.eye.a[0])); const g = V.CX.E.gate, y = V.story.gate === 'up' ? g.hi : g.lo; slab.position.y += clamp(y - slab.position.y, -dt * 2.4, dt * 2.2); const L1 = V.story.gate === 'up' ? 0 : 1; lad.t += clamp(L1 - lad.t, -dt, dt); const e = smooth(0, 1, lad.t); lad.tilt.rotation.z = -lad.a * e; lad.low.position.x = lad.s * e; };
  // 朝着它、中间没墙，才算“够得着”。(x, z) 是要碰的点，far 是最后留给墙厚的距离
  const facing = (x, z, k = .4) => { const d = Math.hypot(x - P.x, z - P.z); return d < .35 || (-Math.sin(P.yaw) * (x - P.x) - Math.cos(P.yaw) * (z - P.z)) / d > k; };
  const reach = (x, z, far = .45) => { const d = Math.hypot(x - P.x, z - P.z); let y = P.fy; for (let t = .1; t < d - far; t += .1) { const f = V.floorAt(mix(P.x, x, t / d), mix(P.z, z, t / d), y, .02); if (f === null) return false; y = f; } return true; };
  const gateHot = () => { const h = V.story.gateHot(P); if (!h || !facing(h.x, h.z)) return null; const up = V.story.gate === 'up'; return h.no ? { t: '你站在闸板底下，退开两步再拉绳', no: 1 } : { t: up ? '松绳，放下闸板' : '拉绳，升起闸板', go: () => { V.story.setGate(up ? 'down' : 'up'); ghost.knock([V.CX.E.gate.x, V.CX.E.gate.z, V.CX.E.L], up ? 1 : .2); say(up ? '闸板落下去封了街面，另一头的梯子跟着落到井台边。' : '闸板升上来隔断楼面，梯子跟着收回梁下。'); } }; };
  let hot = null; const act = $('act');
  const findHot = () => {
    if (over) return null; if (V.leave.end(P)) { const c = AP.car.look; if (facing(c.x + c.nx * 1.2, c.z + c.nz * 1.2, .35)) return { t: '上车', go: () => { over = .001; drag(); } }; }      // 收场：走到车边，按下才黑屏；不按就一直站在那儿
    const gh = gateHot(); if (gh) return gh;
    for (const l of V.links) for (const [m, n, t] of l.oneway ? [[l.a, l.b, l.down]] : [[l.a, l.b, l.down], [l.b, l.a, l.up]]) if (Math.hypot(P.x - m[0], P.z - m[2]) < 1.2 && Math.abs(P.fy - m[1]) < .9 && facing(m[0], m[2], .1) && reach(m[0], m[2])) return { t, go: () => { P.x = n[0]; P.z = n[2]; P.y = P.fy = n[1]; } };
    for (const d of V.doors) { if (d.open || Math.hypot(P.x - d.px, P.z - d.pz) > 1.7 || Math.abs(P.fy - d.y) > 1.2 || !facing(d.px, d.pz, doorNear(d) < .6 ? .1 : .72) || !reach(d.px, d.pz, .5)) continue; const ok = !d.side || doorLocal(d) * d.side > 0; return ok ? { t: '打开' + d.name + (d.to ? '，' + d.to : ''), go: () => { d.open = true; say(d.name + '开了，以后两边都能走。'); } } : { t: d.name + '从里面闩着，这边打不开', no: 1 }; }
    { const T = V.B.find(b => b.kind === 'stage'), x = T.x - 2.4, z = T.z - T.d / 2 + 1.6; if (Math.hypot(P.x - x, P.z - z) < 1.7 && Math.abs(P.fy - 19) < .6 && facing(x, z, .5)) return { t: '“出将”钉死了', no: 1 }; }
    return null;
  };
  const use = () => { if (hot?.go) { step(); hot.go(); hot = null; } };
  const doorTick = dt => { leaves.forEach((h, d) => h.rotation.y += ((d.open ? -(d.turn || 1.75) : -(d.ajar || 0)) * (d.side || 1) * (d.inw ? -1 : 1) * (d.flip ? -1 : 1) * (d.big ? .87 : 1) - h.rotation.y) * Math.min(1, dt * 3)); hot = air || auto ? null : findHot(); const t = hot ? hot.t : ''; if (act.dataset.t !== t) { act.dataset.t = t; act.textContent = t + (hot?.go && !touch ? '（E）' : ''); act.hidden = !t; act.disabled = !hot?.go; } };

  // ---------- 红衣：只在你看不清的距离出现，看过一次就不在了 ----------
  const red = new THREE.Group(), SPOTS = [['main', 38], ['main', 66], ['main', 92], ['high', 34], ['ditch', 26]].map(([k, s]) => LANES[k].S.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a)); let ri = 0, seen = 0;
  const redMesh = () => { const lam = (c) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: .95, transparent: true }); m.onBeforeCompile = s => Object.assign(s.uniforms, U); return m; }; const prof = [[.30, 0], [.27, .25], [.21, .75], [.17, 1.02], [.21, 1.28], [.15, 1.42], [.05, 1.47]].map(p => new THREE.Vector2(...p)), a = new THREE.Mesh(new THREE.LatheGeometry(prof, 18), lam(0x5e0f0c)); a.scale.z = .72; const h = new THREE.Mesh(new THREE.SphereGeometry(.115, 14, 12), lam(0x070707)); h.position.y = 1.56; h.scale.set(1, 1.18, 1.05); const hair = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, .5, 10), lam(0x070707)); hair.position.set(0, 1.3, .07); red.add(a, h, hair); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.05, .075, .62, 8), lam(0x5e0f0c)); m.position.set(s * .225, 1.02, 0); m.rotation.z = s * .09; red.add(m); } scene.add(red); };
  const redPlace = () => { const q = SPOTS[ri]; red.position.set(q.x, V.laneY(q.x, q.z), q.z); red.visible = true; seen = 0; };
  const redTick = dt => { if (!red.children.length || air) return; const d = Math.hypot(red.position.x - P.x, (red.position.y - P.y) * 1.5, red.position.z - P.z); if (red.visible) { const vx = (red.position.x - P.x) / d, vz = (red.position.z - P.z) / d, look = -Math.sin(P.yaw) * vx - Math.cos(P.yaw) * vz; if (d < 14 && look > .8) seen += dt; const o = clamp((d - 5.5) / 2.5, 0, 1); red.children.forEach(m => m.material.opacity = o); if (d < 5.6 || (seen > .8 && look < .3)) { red.visible = false; ri = (ri + 1) % SPOTS.length; } } else if (Math.hypot(SPOTS[ri].x - P.x, SPOTS[ri].z - P.z) > 16) redPlace(); };

  // ---------- 声音：风、脚步、很远的水 ----------
  let ac = null, wind, mute = false;
  const audio = () => { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; } audio.b = b; const m = audio.m = ac.createGain(); m.gain.value = .8; m.connect(ac.destination); const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 260; f.Q.value = .6; wind = ac.createGain(); wind.gain.value = .22; s.connect(f).connect(wind).connect(m); s.start(); const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = 41; og.gain.value = .05; o.connect(og).connect(m); o.start(); audio.f = f; } catch (e) { ac = null; } };
  const step = () => { if (!ac || mute) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = audio.b; f.type = 'lowpass'; f.frequency.value = 420 + Math.random() * 500; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .16); s.connect(f).connect(g).connect(audio.m); s.start(t, Math.random() * 3, .2); };

  // ---------- 头顶是你自己的脚步：记下第一次过阁道的步点，等你从底下走过时原样放一遍 ----------
  const ghost = (() => {
    const br = V.vols.find(v => v.bridge && v.y0 === V.CX.D.L), L = br.y0, prints = new THREE.Group(), N = 900, dust = { p: new Float32Array(N * 3).fill(-99), v: new Float32Array(N), l: new Float32Array(N), i: 0 }; let st = 'wait', rec = [], t = 0, k = 0, pan = null, pts = null, hush = 0;
    const on = () => !auto && Math.abs(P.fy - L) < .25 && V.rectSd(br, P.x, P.z) < 0, under = () => P.fy < L - 2 && V.rectSd(br, P.x, P.z) < 1.1;
    const print = (r, i) => {                                     // 灰里的一只鞋印：前掌加后跟
      const m = new THREE.Mesh(print.g ??= new THREE.PlaneGeometry(.165, .40).rotateX(-Math.PI / 2), print.m ??= (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(1.5px)'; g.fillStyle = '#000';
        // 布鞋底：前掌宽、腰收、后跟圆，内侧直外侧弯；灰被踩实，边上堆一圈浅的
        const sole = () => { g.beginPath(); g.moveTo(26, 3); g.bezierCurveTo(46, 0, 57, 22, 54, 44); g.bezierCurveTo(52, 62, 45, 70, 46, 88); g.bezierCurveTo(48, 112, 40, 125, 30, 125); g.bezierCurveTo(18, 125, 12, 114, 14, 96); g.bezierCurveTo(16, 78, 11, 66, 9, 46); g.bezierCurveTo(6, 22, 12, 5, 26, 3); g.closePath(); }; sole(); g.fill(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(8, 62, 50, 22); for (let y = 12; y < 120; y += 7) for (let x = 12 + (y % 2) * 4; x < 56; x += 8) g.fillRect(x, y, 3, 2); return new THREE.MeshBasicMaterial({ map: Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }), transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2 }); })());
      const s = i % 2 ? .13 : -.13, c = Math.cos(r.a), e = Math.sin(r.a); m.position.set(r.x + c * s, L + .013, r.z - e * s); m.rotation.y = r.a; m.scale.x = i % 2 ? 1 : -1; if (V.floorAt(m.position.x, m.position.z, L, .05) !== null) prints.add(m);
    };
    const puff = r => { for (let i = 0; i < 85; i++) { const j = dust.i = (dust.i + 1) % N; dust.p.set([r.x + (Math.random() - .5) * 1.1, L - .22, r.z + (Math.random() < .5 ? -.12 : .12) + (Math.random() - .5) * .05], j * 3); dust.v[j] = .05 + Math.random() * .6; dust.l[j] = 2.6; } };
    const thud = (r, soft) => {                                   // 隔着楼板听：低通、木板共鸣、偶尔一声吱
      if (!ac || mute) return; const w = ac.currentTime, o = ac.createGain(), pn = ac.createPanner(); pn.panningModel = 'HRTF'; pn.refDistance = 2.2; pn.rolloffFactor = 1.1; pn.positionX.value = r.x; pn.positionY.value = r.y ?? L; pn.positionZ.value = r.z; o.connect(pn).connect(audio.m);
      const hit = (dt, type, f, q, g, d) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = audio.b; b.type = type; b.frequency.value = f; b.Q.value = q; a.gain.setValueAtTime(0, w + dt); a.gain.linearRampToValueAtTime(g * soft, w + dt + .008); a.gain.exponentialRampToValueAtTime(.001, w + dt + d); s.connect(b).connect(a).connect(o); s.start(w + dt, Math.random() * 3, d + .05); };
      hit(0, 'lowpass', 300, .7, 1.7, .2); hit(0, 'bandpass', 118, 9, 2.6, .42); hit(.01, 'bandpass', 236, 12, 1.3, .3); hit(.13, 'lowpass', 240, .7, .7, .16);
      if (r.w > .5) { const c = ac.createOscillator(), a = ac.createGain(), b = ac.createBiquadFilter(); c.type = 'sawtooth'; c.frequency.setValueAtTime(190, w); c.frequency.linearRampToValueAtTime(265, w + .5); b.type = 'bandpass'; b.frequency.value = 620; b.Q.value = 5; a.gain.setValueAtTime(.0001, w); a.gain.linearRampToValueAtTime(.05, w + .15); a.gain.linearRampToValueAtTime(.0001, w + .55); c.connect(b).connect(a).connect(o); c.start(w); c.stop(w + .6); }
    };
    const ear = () => { if (!ac) return; const l = ac.listener, p = cam.position, y = P.yaw; if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = -Math.sin(y); l.forwardY.value = 0; l.forwardZ.value = -Math.cos(y); } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(-Math.sin(y), 0, -Math.cos(y), 0, 1, 0); } };
    const done = () => { const ok = rec.length > 3; if (ok) { const o = rec[0].t; rec.forEach((r, i) => { r.t -= o; r.w = i ? r.t - rec[i - 1].t : 0; r.w = r.w > 1.2 ? r.w : 0; }); st = 'armed'; } else { rec = []; prints.clear(); st = 'wait'; } t = 0; };
    const add = (x, z, a, tt) => { const r = { x, z, a, t: tt }; rec.push(r); print(r, rec.length); };
    const play = () => { st = 'play'; t = -.7; k = 0; };
    return {
      get state() { return st; }, get rec() { return rec; }, get hush() { return hush; }, prints, reset: () => { st = 'wait'; rec = []; t = k = hush = 0; prints.clear(); }, ear: () => ear(), knock: (s, w = 1) => { ear(); thud({ x: s[0], z: s[1], w, y: s[2] }, .85); },
      init: () => { scene.add(prints); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(dust.p, 3)); pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9d9a8c, size: .02, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'), q = x.createRadialGradient(8, 8, 0, 8, 8, 8); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 16, 16); return new THREE.CanvasTexture(c); })(), transparent: true, opacity: .7, depthWrite: false, fog: false })); pts.frustumCulled = false; pts.visible = false; scene.add(pts); },
      step: () => { if (st === 'rec' && on()) add(P.x, P.z, Math.atan2(-(P.x - ghost.lx), -(P.z - ghost.lz)), t); if (on()) thud({ x: P.x, z: P.z, w: 0 }, .3); },
      tick: dt => {
        if (st === 'wait' && on()) { st = 'rec'; t = 0; rec = []; }
        if (st === 'rec') { t += dt; if (!on() || t > 10) done(); }
        else if (st === 'armed' && under()) play();
        else if (st === 'play') { ear(); t += dt; while (k < rec.length && rec[k].t <= t) { thud(rec[k], 1); puff(rec[k++]); } if (k >= rec.length && t > rec[rec.length - 1].t + 3) st = 'done'; }
        ghost.lx = P.x; ghost.lz = P.z; hush += ((st === 'play' ? 1 : 0) - hush) * Math.min(1, dt * 2);
        if (pts.visible = st === 'play') { for (let i = 0; i < N; i++) if ((dust.l[i] -= dt) > 0) { dust.v[i] += dt * .9; dust.p[i * 3 + 1] -= Math.min(dust.v[i], 1.3) * dt; dust.p[i * 3] += Math.sin(i + t * 2) * .03 * dt; } else dust.p[i * 3 + 1] = -99; pts.geometry.attributes.position.needsUpdate = true; }
      },
      // 检查用：不走也能看。直接造一段带停顿的步点，把人放到阁道正下方开始放；传 'prints' 则站到阁道上看脚印
      demo: how => { rec = []; prints.clear(); let tt = 0; for (let i = 0; i < 9; i++) { tt += i === 5 ? 2.3 : .45 + .06 * (i % 3); add(br.x + .06 * Math.sin(i * 2), br.z + 2.9 - i * .72, 0, tt); } done(); if (how === 'prints') { st = 'done'; return go({ x: br.x, z: br.z + 3.4, y: L, yaw: 0, pitch: -.5 }); } go({ ...at('main', 63, 0, .75) }); play(); },
    };
  })();

  // ---------- 同比例平面 ----------
  const land = (poly, g) => { const A = AP, c = (q, col, r) => { g.fillStyle = col; g.beginPath(); g.arc(q.x, q.z, r ?? q.r, 0, 7); g.fill(); }; poly(V.cliff.poly.filter(p => p[1] < 80), '#474c49'); for (let x = -34; x < 46; x += 1) for (let z = 8; z < 62; z += 1) { const l = V.land(x + .5, z + .5); if (l.kind === 'riser' || l.wet) { g.fillStyle = l.wet ? '#54707c' : '#3d443f'; g.fillRect(x, z, 1.05, 1.05); } }
    g.strokeStyle = '#3f6472'; g.lineWidth = 4; g.beginPath(); for (let x = -40; x <= 46; x += 2) g.lineTo(x, V.stream.z(x)); g.stroke(); A.all.forEach(q => c(q, q.road === 'ford' ? '#a08f68' : q.road === 'bridge' ? '#c9cfc8' : '#d9c48f')); poly([[-1.2, 13.9], [2.8, 13.9], [2.8, 18.1], [-1.2, 18.1]], '#54706ecc'); const o = V.story.now.car === 'park' ? A.car.park : A.car.look, f = (a, b) => [o.x + o.nz * a + o.nx * b, o.z - o.nx * a + o.nz * b]; poly([f(-.8, -1.8), f(.8, -1.8), f(.8, 1.8), f(-.8, 1.8)], '#e4e0d4'); };
  const plan = () => {
    const c = $('plan'), w = c.clientWidth, h = c.clientHeight, d = Math.min(devicePixelRatio || 1, 2); c.width = w * d; c.height = h * d; const g = c.getContext('2d'); g.scale(d, d);
    const side = w > h * .95, pw = side ? w / 2 : w, ph = side ? h : h / 2, k = Math.min((pw - 24) / 98, (ph - 50) / 172);
    const draw = (ox, oy, cx, cz, title, f) => { g.save(); g.translate(ox + pw / 2, oy + ph / 2 + 14); g.scale(k, k); g.translate(-cx, -cz); f(); g.restore(); g.fillStyle = '#e4e0d4'; g.font = '16px sans-serif'; g.textAlign = 'center'; g.fillText(title, ox + pw / 2, oy + 22); };
    const poly = (p, col) => { g.fillStyle = col; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.fill(); };
    draw(0, 0, 0, -11, 'v7：18 栋，房子之间是空地', () => { g.strokeStyle = '#b9a67a'; V7.street.forEach((q, i) => { if (!i) return; const p = V7.street[i - 1]; g.lineWidth = q[2]; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }); V7.polys.forEach(p => poly(p, '#7d8480')); });
    draw(side ? pw : 0, side ? 0 : ph, 3, -11, `v13：红=险路，蓝=地下，黄=能进的多层屋；南边是来路`, () => { land(poly, g); S.forEach(q => { g.fillStyle = q.lane && LANES[q.lane].tier === 'one' ? '#e0563c' : q.lane && LANES[q.lane].tier === 'mid' ? '#a08f68' : '#d9c48f'; g.beginPath(); g.arc(q.x, q.z, q.r, 0, 7); g.fill(); }); V.B.forEach(b => poly(V.corners(b), b.id || b.kind === 'stage' ? '#54706e' : b.infill ? '#5e6562' : '#7d8480')); V.OVER.forEach(b => poly(V.corners(b), '#c9cfc8aa')); V.vols.forEach(v => { if (v.cover && !(v.off && !v.tag)) poly(V.corners(v), v.bridge ? '#e8c04a' : '#b8923a66'); }); V.under.forEach(u => { if (u.c) { g.fillStyle = '#4b8fc4'; g.beginPath(); g.arc(u.x, u.z, u.r, 0, 7); g.fill(); } else poly(V.corners(u), '#4b8fc4aa'); }); g.fillStyle = '#fff'; g.beginPath(); g.arc(P.x, P.z, .9, 0, 7); g.fill(); });
    g.strokeStyle = g.fillStyle = '#e4e0d4'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, h - 14); g.lineTo(16 + 20 * k, h - 14); g.stroke(); g.textAlign = 'left'; g.font = '13px sans-serif'; g.fillText('20 米', 16, h - 21);
  };

  // ---------- 画质三档 ----------
  // 自动：连着三秒跑不到 30 帧就降一档，降到低还不够再缩分辨率。手动选过就不再自动换档
  const QN = { high: '高', mid: '中', low: '低' }, QS = ['high', 'mid', 'low']; let qAuto = true, qHold = 0;
  const quality = (q, auto) => { qAuto = !!auto; MATS.tier = q; MATS.aniso(q === 'low' ? 2 : q === 'mid' ? 4 : 8); scale = 1; POST.tier(q); const sw = new Map(); for (const k in MATLIB) if (MATS.has(k) && M[k]) { const m = MATS.make(k, U); sw.set(M[k], m); M[k] = m; } for (const [k, o] of [['prop'], ['cloth', { side: THREE.DoubleSide }]]) { const m = MATS.plain(k, U, o); sw.set(M[k], m); M[k] = m; } M.rock = M.stone; scene.traverse(o => { const m = sw.get(o.material); if (m) o.material = m; }); sw.forEach((_, m) => m.dispose()); size(); perf = pn = 0; qHold = performance.now() + 2500; $('qual').textContent = '画质：' + QN[q] + (auto ? '（自动）' : ''); };
  const stepDown = () => { const i = QS.indexOf(MATS.tier); if (i > 1) return false; quality(QS[i + 1], true); return true; };

  // ---------- 循环 ----------
  let orb = .5, orbEl = .85, orbR = 78, perf = 0, pn = 0;
  const frame = now => {
    requestAnimationFrame(frame); if (document.hidden) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (window.__freeze) return; U.uT.value = U.uAt.value = now / 1000;
    if (air) { cam.position.set(Math.sin(orb) * Math.cos(orbEl) * orbR, 10 + Math.sin(orbEl) * orbR, -18 + Math.cos(orb) * Math.cos(orbEl) * orbR); cam.lookAt(6, 2, -10); }
    else if (started) {
      let f = (keys.w ? 1 : 0) - (keys.s ? 1 : 0) - joy.y, r = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x; const l = Math.hypot(f, r); if (l > 1) { f /= l; r /= l; }
      if (l > .1 && auto) setAuto(false);
      P.crouch += ((keys.c ? 1 : 0) - P.crouch) * Math.min(1, dt * 9); const v = (keys.shift ? 3.3 : 1.65) * (1 - .45 * P.crouch), ox = P.x, oz = P.z;
      if (auto) { autoS += dt * 1.25; if (autoS > endS + 7) { setAuto(false); say(VIEWS.find(v => v.n === '台上回望').t); } const q = lerpAt(autoS), a = lerpAt(autoS + 2.6); P.x = q.x; P.z = q.z; P.fy = V.walkY(P.x, P.z); for (const d of V.bars) if (Math.hypot(d.x - P.x, d.z - P.z) < 3 && d.big) d.open = true; const ty = autoS > endS - .4 ? Math.PI : Math.atan2(-(a.x - q.x), -(a.z - q.z)); let dy = ty - P.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); P.yaw += dy * Math.min(1, dt * 2.1); P.pitch += (.06 + .05 * Math.sin(now / 2600) - P.pitch) * dt; }
      else if (l > .05) { const s = Math.sin(P.yaw), c = Math.cos(P.yaw); move((-s * f + c * r) * v * dt, (-c * f - s * r) * v * dt); }
      const moved = Math.hypot(P.x - ox, P.z - oz); P.speed = moved / Math.max(dt, .001); P.bob += moved * 4.3; stepAcc += moved; if (stepAcc > .74) { stepAcc = 0; step(); ghost.step(); } ghost.tick(dt);
      P.y += (P.fy - P.y) * Math.min(1, dt * 9); doorTick(dt); storyTick(dt); eveTick(dt); toneTick(dt); duskTick(dt); nightTick(dt); slitTick(); strandTick(dt); leaveTick(dt); scareTick(dt);
      const hr = G.headroom(P.x, P.z, P.fy), dk = G.indoor(P.x, P.y + 1.4, P.z), eye = Math.min(mix(1.6, .95, P.crouch), hr === null ? 9 : hr - .2); P.eye += (eye - P.eye) * Math.min(1, dt * 8); P.dark += ((hr !== null ? 1 : dk === null ? 0 : clamp(1.1 - dk * 1.8, 0, .6)) - P.dark) * Math.min(1, dt * (window.__snap ? 60 : 2.5)); flash.intensity = flashOn ? Math.max(MODES[mode].flash, P.dark * LT.dark * (1 - .74 * nk), (LK.torch || 0) * (1 - .75 * U.uCar.value / 2.1 * smooth(13, 7, Math.hypot(P.x - U.uCarP.value.x - U.uCarN.value.x * 5, P.z - U.uCarP.value.z - U.uCarN.value.z * 5)))) : 0; torchDown(dt);
      { const k = clamp(LK.hemi / MODES.dawn.hemi, 0, 1) * (air ? 0 : 1), d = V.doors.find(d => +d.room === 18), u = U.uShaft.value; g = window.__snap ? 1 : Math.min(1, dt * 5), to = (x, y) => u.set(mix(u.x, x, g), mix(u.y, y, g)); to(Math.hypot(P.x - V.rooms[18].F.x, P.z - V.rooms[18].F.z) < 16 ? k * 4.6 * (d && !d.open ? .55 : 1) : 0, Math.hypot(P.x - V.rooms[6].F.x, P.z - V.rooms[6].F.z) < 16 ? k * 3.4 : 0); }
      cam.position.set(P.x + (clinic?.lean[0] || 0) + Math.cos(P.yaw) * Math.sin(P.bob / 2) * .012, P.y + P.eye + Math.sin(P.bob) * .022, P.z + (clinic?.lean[1] || 0)); cam.rotation.set(P.pitch + .003 * Math.sin(now / 1700), P.yaw, .004 * Math.sin(P.bob / 2) + .003 * Math.sin(now / 2300));
      // 雾是关卡工具：两处远眺变薄，屋里几乎没有，巷子里封死
      const se = Math.hypot(P.x - V.stage.x, P.z - V.stage.z), base = MODES[mode].den, ap = landK(P.x, P.z); let want = base * Math.min(mix(.42, 1, smooth(3.4, 7, se)), mix(.21, 1, smooth(2, 9, Math.hypot(P.x - V.shrine.x, P.z - V.shrine.z)) ** .8), mix(mix(.62, 1, smooth(-4, -14, P.z)), mix(.14, .21, U.uDk.value), ap)), thick = V.story.shrine ? 0 : smooth(0, V.leave.full, V.leave.out(P.x, P.z)); want += (1.7 - want) * thick ** 2;
      scene.fog.density += (want - scene.fog.density) * Math.min(1, dt * (window.__snap ? 60 : thick ? 4 : 1.4)); air2(ap, scene.fog.density / base);
      redTick(dt); if (ac) { wind.gain.value = (1 - .6 * ghost.hush) * (.17 + .1 * Math.sin(now / 3100) + .05 * Math.sin(now / 1130)); audio.f.frequency.value = 230 + 90 * Math.sin(now / 4700); }
    }
    beamTick(dt); veilTick(); smokeTick(); contactTick(); doorLight(dt); steamTick(now / 1000); const gl = G.glow, tvf = (scare ? scare.tv : 1) * ( .6 + .4 * Math.sin(now * .013) * Math.sin(now * .0071) + .25 * (Math.sin(now * .037) > .7));
    const inRm = Object.values(V.rooms).find(R => { const F = R.F, dx = P.x - F.x, dz = P.z - F.z, a = dx * F.nz - dz * F.nx, b = dx * F.nx + dz * F.nz; return a > R.x0 - .2 && a < R.x1 + .2 && b > R.z0 - .2 && b < R.z1 + .2 && P.fy > R.L - 1.6 && P.fy < R.L + R.H + 2.6; });      // 人在哪间屋，先亮哪间的灯
    // 点光只取本屋的；门口一米半、窗前两米半以内才看得到隔壁或屋里的灯，进出时渐隐渐显，不突然跳
    const lk = R => { let k = 0; for (const o of R.ops) { const q = { 前: [o.c, R.z1], 后: [o.c, R.z0], 右: [R.x1, o.c], 左: [R.x0, o.c] }[o.s], w = R.F.at(q[0], q[1]), m = o.kind === 'win' ? 2.5 : 1.5; if (P.fy > o.y0 - 2.2 && P.fy < o.y1 + .6) k = Math.max(k, smooth(m + .6, m - .1, Math.hypot(P.x - w[0], P.z - w[1]))); } return k; }, own = inRm ? lk(inRm) : 1;
    gl.forEach(g => { g.lk = !g.room ? own : inRm && g.room === inRm.id ? 1 : lk(V.rooms[g.room]) * own; });
    { const nl = inRm && gl.some(g => g.room === inRm.id && g.d < 4 && (!g.tag || V.story.vis(g.tag))); lampK = window.__snap ? +!!nl : clamp(lampK + (nl ? dt : -dt) / 1.5, 0, 1); }
    gl.forEach(g => { g.d = Math.hypot(g.p[0] - cam.position.x, g.p[1] - cam.position.y, g.p[2] - cam.position.z); g.o = g.d * (inRm && g.room === inRm.id ? .3 : g.pr || 1) + (g.tag && !V.story.vis(g.tag) ? 99 : 0) + (g.lk < .01 ? 99 : 0); }); const so = gl.slice().sort((a, b) => a.o - b.o), gm = air ? 0 : LK.glow;
    pts.forEach((p, i) => { const g = so[i]; if (!g) return; p.position.set(...g.p); p.color.set(g.c); if (g.tag === 'lampLast') p.color.lerp(PALE, Math.max(down, nk)); p.distance = g.r; p.intensity = g.o > 90 ? 0 : g.i * gm * g.lk * (g.sky ? LT.sky * (1 - .85 * U.uDk.value) * (1 - .97 * nk) : /^(red|house)/.test(g.tag || '') || g.tv ? LT.room : 1) * (g.tv ? tvf * 2.4 : 1) * (g.well && scare ? scare.well : 1) * (1 - (g.dim || 0) * nk) * smooth(24, 14, g.d); });
    shafts.forEach(m => { m.quaternion.copy(cam.quaternion); m.visible = V.story.vis(m.name); });
    halos.forEach((h, i) => { h.quaternion.copy(cam.quaternion); h.material.opacity = (air ? .25 : mode === 'night' ? .32 : mix(.16, .3, U.uDk.value)) * smooth(26, 9, gl[i].d) * (gl[i].tv ? tvf * .8 : 1) * (gl[i].well && scare ? scare.well : 1) * (gl[i].tag && !V.story.vis(gl[i].tag) ? 0 : gl[i].sky ? (1 - .85 * U.uDk.value) * (1 - nk) : 1); });
    if (M.tv) M.tv.color.setRGB(.55 * tvf, .75 * tvf, 1.1 * tvf);
    dome.position.copy(cam.position); CULL.tick(cam, scene.fog.density, air, MATS.tier === 'low' ? 24 : 32); halos.forEach(h => { h.visible = h.material.opacity > .003; }); mirror(); CULL.occlude(cam, air); POST.lamp = pts[0]; POST.render();
    if (started && !document.hidden && now > qHold) { perf += dt; pn++; if (perf > 3) { const ms = perf / pn; if (ms > .034 && !(qAuto && stepDown())) { if (scale > .55) { scale *= .8; size(); } } perf = pn = 0; } }
  };

  // ---------- 控件 ----------
  const setAuto = v => { auto = v; $('auto').setAttribute('aria-pressed', v); if (v) { V.story.setGate('up'); let m = 1e9; route.forEach(q => { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < m) { m = d; autoS = q.s; } }); if (m > 3 || autoS > endS - 3) autoS = route[0].s + .5; } };
  const setAir = v => { air = v; $('air').setAttribute('aria-pressed', v); red.visible = !v && red.visible; if (v) say('拖动旋转，滚轮拉远拉近。注意看屋顶：没有两栋是对齐的。'); apply(); };
  const setMode = m => { mode = m; $('mode').textContent = m === 'dawn' ? '入夜' : '回到雾晨'; apply(); };
  const setPlan = v => { $('planbox').hidden = !v; $('planb').setAttribute('aria-pressed', v); if (v) { document.exitPointerLock?.(); plan(); } };
  $('views').innerHTML = VIEWS.map((v, i) => [v.k || 0, i, `<button data-i="${i}">${v.n}</button>`]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[2]).join('');
  $('views').onclick = e => { const i = e.target.dataset.i; if (i === undefined) return; setAir(false); setAuto(false); setPlan(false); go(VIEWS[i].f()); say(VIEWS[i].t); e.target.blur(); };
  $('auto').onclick = e => { setAir(false); setPlan(false); setAuto(!auto); e.currentTarget.blur(); }; $('air').onclick = e => { setPlan(false); setAuto(false); setAir(!air); e.currentTarget.blur(); }; $('mode').onclick = e => { setMode(mode === 'dawn' ? 'night' : 'dawn'); e.currentTarget.blur(); }; $('planb').onclick = () => setPlan($('planbox').hidden); $('planx').onclick = () => setPlan(false);
  $('qual').onclick = e => { quality(QS[(QS.indexOf(MATS.tier) + 1) % 3]); e.currentTarget.blur(); };
  $('sound').onclick = e => { mute = !mute; if (audio.m) audio.m.gain.value = mute ? 0 : .8; e.currentTarget.textContent = mute ? '开声音' : '静音'; e.currentTarget.blur(); };
  act.onclick = () => { use(); act.blur(); };
  $('lum').oninput = e => { bright = +e.target.value; apply(); };
  const KM = { KeyW: 'w', ArrowUp: 'w', KeyS: 's', ArrowDown: 's', KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', ShiftLeft: 'shift', ShiftRight: 'shift', KeyC: 'c' };
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || !started) return; if (e.code === 'Escape') return setPlan(false); if (e.target.matches?.('input,button') && !KM[e.code]) return; if (KM[e.code]) { if (e.target.id === 'lum') return; keys[KM[e.code]] = 1; e.preventDefault(); } if (e.code === 'KeyE') use(); if (e.code === 'KeyF') { flashOn = !flashOn; apply(); } if (e.code === 'KeyN') $('mode').click(); if (e.code === 'KeyM') $('planb').click(); });
  addEventListener('keyup', e => { if (KM[e.code]) keys[KM[e.code]] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  const look = (dx, dy, k) => { if (air) { orb -= dx * .005; orbEl = clamp(orbEl + dy * .004, .15, 1.5); } else { if (auto) setAuto(false); P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.35, 1.4); } };
  addEventListener('mousemove', e => { if (document.pointerLockElement === cv) look(e.movementX, e.movementY, .0021); });
  const fin = new Map();
  cv.addEventListener('pointerdown', e => { if (!started) return; const j = e.pointerType === 'touch' && !air && e.clientX < innerWidth * .42 && ![...fin.values()].some(f => f.j); fin.set(e.pointerId, { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, j }); try { cv.setPointerCapture(e.pointerId); } catch (_) { } if (e.pointerType === 'mouse' && !air) { try { const r = cv.requestPointerLock?.(); r?.catch?.(() => { }); } catch (_) { } } if (j) { $('joy').style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; } });
  cv.addEventListener('pointermove', e => { const f = fin.get(e.pointerId); if (!f || document.pointerLockElement === cv) return; if (f.j) { joy.x = clamp((e.clientX - f.ox) / 50, -1, 1); joy.y = clamp((e.clientY - f.oy) / 50, -1, 1); $('joy').firstElementChild.style.transform = `translate(${joy.x * 32}px,${joy.y * 32}px)`; } else { look(e.clientX - f.x, e.clientY - f.y, .0042); f.x = e.clientX; f.y = e.clientY; } });
  const up = e => { const f = fin.get(e.pointerId); if (f?.j) { joy.x = joy.y = 0; $('joy').style.display = 'none'; } fin.delete(e.pointerId); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { if (air) { orbR = clamp(orbR * (1 + e.deltaY * .001), 22, 130); e.preventDefault(); } }, { passive: false });
  addEventListener('resize', () => { size(); if (!$('planbox').hidden) plan(); });

  // ---------- 启动 ----------
  const tasks = [['取土、选石头', MATS.load], ...TEX.build.map(f => ['和泥、烧瓦、劈木板', f]), ...G.steps];
  const finish = () => {
    mats(); for (const k in G.geo) { const [kk, tag] = k.split('@'); if (!M[kk]) { console.warn('no material', k); continue; } const cut = !LOW && !tag && !['mount', 'water', 'mirror'].includes(kk) && G.geo[k].index.count > 3000; for (const q of cut ? CULL.split(G.geo[k]) : [{ geo: G.geo[k] }]) { const m = new THREE.Mesh(q.geo, M[kk]); m.matrixAutoUpdate = false; if (kk === 'mount') m.renderOrder = -5; scene.add(m); if (cut) CULL.add(m, q.room, kk === 'tile'); else if (!LOW && !['mount', 'water', 'mirror', 'lit'].includes(kk)) CULL.small(m); if (tag) tagged.push([m, tag]); } }
    const hc = document.createElement('canvas'); hc.width = hc.height = 128; const hg = hc.getContext('2d'), gr = hg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, '#fff'); for (const [a, b] of [[.12, 'a0'], [.25, '58'], [.4, '2a'], [.6, '0f'], [.8, '04'], [1, '00']]) gr.addColorStop(a, '#' + b + b + b); hg.fillStyle = gr; hg.fillRect(0, 0, 128, 128); const ht = new THREE.CanvasTexture(hc);
    (G.shaft || []).forEach(g => { const m = new THREE.Mesh(new THREE.PlaneGeometry(g.w, g.h), new THREE.MeshBasicMaterial({ map: ht, color: 0xd8b468, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.set(...g.p); m.name = g.tag; scene.add(m); shafts.push(m); });
    G.glow.forEach(g => { g.sky = !g.tv && !g.well && !/^car|lamp/.test(g.tag || '') && (g.c & 255) > (g.c >> 16); const m = new THREE.Mesh(new THREE.PlaneGeometry(g.s * 2, g.s * 2), new THREE.MeshBasicMaterial({ map: ht, color: g.c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.position.set(...g.p); scene.add(m); halos.push(m); }); mkSteam(ht); mkMist(ht); mkStrand(ht); mkBeams(ht);
    // 井口天光：地下唯一能看见天的地方
    wellSky = new THREE.Mesh(new THREE.CircleGeometry(.5, 32), new THREE.MeshBasicMaterial({ fog: false })); wellSky.rotation.x = Math.PI / 2; wellSky.position.set(13.25, 2.62, -16.15); scene.add(wellSky);
    CULL.init(renderer, scene); quality(touch ? 'mid' : 'high', true); mkDoors(); mkSlab(); storyTick(-1); ghost.init(); redMesh(); redPlace(); apply(); size(); go(HOME.f()); cam.position.set(P.x, P.y + 1.6, P.z); cam.rotation.set(P.pitch, P.yaw, 0);
    scare = G.scare({ P, M, scene, audio: () => ({ ac, b: audio.b, m: audio.m }), muted: () => mute, ear: ghost.ear }); bugs = G.bugs({ P, M, U, scene, audio: () => ({ ac, m: audio.m }), muted: () => mute, ear: ghost.ear }); clinic = G.clinic({ P, U, scene, audio: () => ({ ac, b: audio.b, m: audio.m }), muted: () => mute, ear: ghost.ear }); V.story.set(0); storyTick(99);   // 后加进来的障碍也按开局状态收好
    const m = V.metrics(); window.__m = m; const T = [['建筑覆盖率', '38%', Math.round(m.cover * 100) + '%'], ['街上视距（中位）', '16.8 米', m.sight.toFixed(1) + ' 米'], ['每处最远能看到（中位）', '60 米以上', Math.round(m.far) + ' 米'], ['主巷净宽', '5.6 米', m.wideW[0].toFixed(1) + '～' + m.wideW[2].toFixed(1) + ' 米'], ['只容一人的险路', '无', Math.round(m.one) + ' 米，宽 ' + m.oneW[0].toFixed(1) + '～' + m.oneW[1].toFixed(1) + ' 米'], ['村口到戏台抬升', '4.2 米', m.rise.toFixed(1) + ' 米'], ['能走的最低处到最高处', '4.2 米', (V.stage.eye - 1.6 - Math.min(...V.under.map(u => u.y0)) ).toFixed(1) + ' 米'], ['能进的屋（不算酒坊、大屋这些大宅）', '0', Object.values(V.rooms).filter(r => !r.look).length + ' 间，另有一间只能隔窗看'], ['单向捷径门', '0', V.doors.filter(d => d.side).length + ' 处，另有一口能下的井和一块跳落活板']];
    $('nums').innerHTML = '<tr><th></th><th>v7</th><th>v13</th></tr>' + T.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('');
    requestAnimationFrame(frame); $('bar').hidden = true; $('go').hidden = false; $('msg').textContent = touch ? '左手拖动走路，右手拖动看。' : 'WASD 走，鼠标看，Shift 快走，C 蹲下，E 开门或下井。'; window.__ready = 1; MATS.stream();
  };
  const start = a => { if (started) return; started = true; document.body.classList.add('in'); audio(); if (a) setAuto(true); say(HOME.t); };
  $('walk').onclick = () => start(false); $('tour').onclick = () => start(true);
  let i = 0; const next = () => { if (i >= tasks.length) return finish(); $('msg').textContent = tasks[i][0] + '……'; $('fill').style.width = i / tasks.length * 100 + '%'; setTimeout(() => { tasks[i++][1](); next(); }, 16); }; next();
  window.__dbg = { quality, get nk() { return nk; }, get seeK() { return seeK; }, LT, tagged, get eve() { return eve; }, get dusk() { return dusk; }, get slit() { return slit; }, get smokeCut() { return smokeCut; }, toneTick, slitTick, U, duskTick, get scare() { return scare; }, get bugs() { return bugs; }, get clinic() { return clinic; }, get scene() { return scene; }, scareTick, beams, beamTick, HOME, slab, restart, mist, strand, leaveTick, storyTick, get over() { return over; }, end, story: (k, g) => { V.story.set(k, g); storyTick(99); }, SPOTS, P, go, VIEWS, setMode, setAir, start, cam, at, setAuto, G, footAt, use, findHot, move, renderer, setPlan, red, scene, M, hemi, key, ghost };
}
