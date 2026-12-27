// 屏幕后处理：接触阴影（半分辨率）、灯的泛光、调色、颗粒。三档画质的开关都在 TIERS。
const POST = { EX: 1.4, dark: 0 };      // dark 0 白天 1 黑天：黑天遮蔽收着、只有灯起晕。全图一个曝光，进屋出屋、上山下山都不变
{
  // 四种色调，随时切换：POST.look = POST.LOOKS.丙。fog 雾和天往哪个色相偏、fogK 偏多少；sky 照在东西上的天光；sat 饱和度倍数；green 收绿、cold 灰处染冷、warm 本色偏暖
  POST.LOOKS = {
    甲: { fog: [1, 1, 1], fogK: 0, sky: [1, 1, 1], skyK: 0, sat: 1, green: 0, cold: 0, warm: 0 },                                       // 现状
    乙: { fog: [1, 1, 1], fogK: .35, sky: [1, 1, 1], skyK: .3, sat: .82, green: .6, cold: .12, warm: .15 },                              // 去绿膜、降饱和
    丙: { fog: [.82, 1.03, 1.11], fogK: .9, sky: [.88, 1.02, 1.12], skyK: .8, sat: 1.15, green: .5, cold: .24, warm: 0 },                  // 加浓，转青蓝灰
    丁: { fog: [.82, 1.03, 1.11], fogK: .9, sky: [1.03, .998, .95], skyK: .8, sat: 1.2, green: .5, cold: 0, warm: .16 },                   // 冷雾暖物
  };
  // 定案：村子冷，只有喜事那处暖。人走到哪儿就在丙、丁之间按路程慢慢混（main.js 的 lookTick），每十米不超过四分之一；POST.look 填一种就锁死，试色用
  POST.look = null; POST.mixLook = (a, b, k, o = POST.now ||= {}) => { for (const n in a) o[n] = Array.isArray(a[n]) ? (o[n] ||= [0, 0, 0]).map((_, i) => a[n][i] + (b[n][i] - a[n][i]) * k) : a[n] + (b[n] - a[n]) * k; return o; };
  POST.TIERS = {
    high: { msaa: 4, ao: 14, bloom: 2, dpr: 1.75 },
    mid: { msaa: 2, ao: 8, bloom: 1, dpr: 1.35 },
    low: { msaa: 0, ao: 0, bloom: 0, dpr: 1 },
  };
  const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', ps = new THREE.Scene(), pc = new THREE.Camera(), tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); tri.frustumCulled = false; ps.add(tri);
  const mk = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, defines, vertexShader: VS, fragmentShader });
  POST.init = (renderer, scene, cam, U) => {
    const rt = POST.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), opt = { depthBuffer: false }, aoA = new THREE.WebGLRenderTarget(4, 4, opt), aoB = new THREE.WebGLRenderTarget(4, 4, opt), blA = new THREE.WebGLRenderTarget(4, 4, { ...opt, type: THREE.HalfFloatType }), blB = blA.clone();
    const px = c => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); t.needsUpdate = true; return t; }, one = px([255, 255, 255, 255]), zero = px([0, 0, 0, 255]); let T = POST.TIERS.high;
    const Q = { tD: { value: null }, ip: { value: cam.projectionMatrixInverse }, p: { value: cam.projectionMatrix }, px: { value: new THREE.Vector2() }, den: { value: 0 }, lp: { value: new THREE.Vector4() }, dk: { value: 0 } };
    const ZP = 'uniform highp sampler2D tD; uniform mat4 ip, p; uniform vec2 px; vec3 vp(vec2 u){ vec4 q = ip * vec4(vec3(u, texture2D(tD, u).r) * 2. - 1., 1.); return q.xyz / q.w; }';
    // 接触阴影：只收半米内的夹角；远处按雾淡出，不在白雾上画黑边；烘焙明暗已经压过一遍，所以力度收着
    const mAO = n => mk(`varying vec2 v; uniform float den, dk; uniform vec4 lp; ${ZP}
      void main(){ float d0 = texture2D(tD, v).r; if (d0 > .99999) { gl_FragColor = vec4(1.); return; } vec3 P = vp(v), a = vp(v + vec2(px.x, 0.)) - P, b = P - vp(v - vec2(px.x, 0.)), c = vp(v + vec2(0., px.y)) - P, d = P - vp(v - vec2(0., px.y)); vec3 N = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
        float R = .35, z = -P.z, rp = min(R * p[1][1] * .5 / z, .16); vec2 g = floor(gl_FragCoord.xy); float ph = fract(52.9829189 * fract(dot(mod(g, 4.), vec2(.06711056, .00583715) * 7.))) * 6.2832, s = 0.;
        for (int i = 0; i < NS; i++) { float t = (float(i) + .5) / float(NS), an = ph + t * 6.2832 * 2.4; vec3 q = vp(v + vec2(cos(an) * px.x / px.y, sin(an)) * rp * t) - P; float dd = dot(q, q); s += max(0., dot(q, N) - .012 - .004 * z) / (dd + .02) * smoothstep(R * R, R * R * .3, dd); }
        float ao = pow(clamp(1. - s * 2.2 / float(NS), 0., 1.), 1.25), f = exp(-pow(z * z / (z + 4.) * den * .6, 1.35));
        // 最近那盏灯的短影子：从地面、桌面朝灯走一米多，撞上桌腿、碗、凳子就暗下来
        float sh = 1.; vec3 L = lp.xyz - P; float ld = length(L), sw = lp.w * smoothstep(5.5, 1., ld) * clamp(dot(N, L / ld) * 4. + .3, 0., 1.); if (sw > .01) { L /= ld; float mx = min(1.5, ld * .8), j = fract(ph * 1.7), oc = 0.; for (int i = 0; i < NS; i++) { float t = (float(i) + .4 + .6 * j) / float(NS); t *= t; vec3 q = P + N * (.01 + .003 * z) + L * mx * t; vec4 h = p * vec4(q, 1.); vec2 u = h.xy / h.w * .5 + .5; if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) break; float dz = vp(u).z - q.z; if (dz > .012 + .02 * t && dz < .35) { oc = 1. - .5 * t; break; } } sh = 1. - .72 * oc * sw; }
        
        gl_FragColor = vec4(mix(1., mix(1., ao, .6 - .4 * dk) * sh, f), 0., z / 60., 1.); }`, Q, { NS: n });
    const M = { ao: {}, blur: mk(`varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec4 c = texture2D(t, v); float s = 0., w = 0.; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec4 q = texture2D(t, v + (vec2(float(x), float(y)) + .5) * px); float k = 1. / (.02 + abs(q.b - c.b) * 14.); s += q.r * k; w += k; } gl_FragColor = vec4(s / w, c.gb, 1.); }`, { t: { value: aoA.texture }, px: Q.px }),
      pick: mk('varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float dk; void main(){ vec3 c = vec3(0.); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) c += min(texture2D(t, v + (vec2(float(x), float(y)) - .5) * px).rgb, vec3(6.)); c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.75 + .75 * dk, 1.5 + dk, l), 1.); }', { t: { value: rt.texture }, px: { value: new THREE.Vector2() }, dk: Q.dk }),
      gau: mk('varying vec2 v; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, v).rgb * .2; for (int i = 1; i < 6; i++) { float f = float(i), k = .2 * exp(-f * f * .11); c += k * (texture2D(t, v + d * f).rgb + texture2D(t, v - d * f).rgb); } gl_FragColor = vec4(c * .62, 1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } }) };
    const post = POST.post = mk(`varying vec2 v; uniform sampler2D t, tA, tB; uniform float uT, ex, vig, sat, asp, cu; uniform vec3 lk;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 c=v-.5; float r=dot(c,c); vec2 o=c*r*.005*vig; vec3 a=vec3(texture2D(t,v+o).r, texture2D(t,v).g, texture2D(t,v-o).b); float ao=texture2D(tA,v).r; a*=mix(vec3(ao),vec3(1.),.05*vec3(1.,.97,.9)*(1.-ao)); a=(a+texture2D(tB,v).rgb*.35)*ex;
        float L=max(dot(a,vec3(.25,.6,.15)),1e-4); a=mix(aces(a), min(a*aces(vec3(L)).g/L,1.), .6); a=pow(a,vec3(1./2.2)); float l=dot(a,vec3(.3,.59,.11)); a=mix(vec3(l),a,sat); a*=mix(vec3(.94,.985,.975),vec3(1.02,1.,.965),smoothstep(.1,.7,l));
        { l=dot(a,vec3(.3,.59,.11)); vec3 b=a; b.g-=max(0.,b.g-max(b.r,b.b))*lk.x; float mx=max(b.r,max(b.g,b.b)), sa=(mx-min(b.r,min(b.g,b.b)))/max(mx,.004), gy=1.-smoothstep(.08,.3,sa)*step(b.b,b.r); b*=mix(vec3(1.),vec3(.78,1.01,1.26),lk.y*gy); b*=mix(vec3(1.),vec3(1.12,.99,.80),lk.z*(1.-gy*.6)*step(b.b,b.r*1.04)); a=b*l/max(dot(b,vec3(.3,.59,.11)),1e-4);
          a*=mix(1.,mix(.8,1.,smoothstep(.0,.12,l))*mix(1.,1.25,smoothstep(.14,.32,l)*(1.-smoothstep(.34,.55,l))),cu); }     // 颜色怎么换都把亮度还回去；cu 是村里的明暗曲线，暗处压、亮块抬，来路远景不用
        a*=1.-vig*smoothstep(.12,.62,r*1.25)*.55; float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.7,vec2(12.9898,78.233)))*43758.5453); float n2=fract(sin(dot(gl_FragCoord.xy+fract(uT*1.31)*57.3,vec2(39.3468,11.1351)))*24634.6345); a+=(n-.5)*.03*(1.-l*.5)*smoothstep(.02,.22,l)+(n+n2-1.)/255.; gl_FragColor=vec4(a,1.); }`,
      { t: { value: rt.texture }, tA: { value: one }, tB: { value: zero }, uT: U.uT, ex: { value: 1 }, vig: { value: 1 }, sat: { value: .8 }, asp: { value: 1 }, cu: { value: 0 }, lk: { value: new THREE.Vector3() } });
    const pass = (m, to) => { tri.material = m; renderer.setRenderTarget(to); renderer.render(ps, pc); };
    POST.tier = n => { T = POST.TIERS[n]; rt.dispose(); rt.samples = T.msaa; if (T.ao) { if (!rt.depthTexture) { rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); } } else { rt.depthTexture?.dispose(); rt.depthTexture = null; } Q.tD.value = rt.depthTexture; post.uniforms.tA.value = T.ao ? aoB.texture : one; post.uniforms.tB.value = T.bloom ? blA.texture : zero; };
    POST.size = (w, h) => { w = Math.max(2, w | 0); h = Math.max(2, h | 0); rt.setSize(w, h); const a = w >> 1, b = h >> 1, k = Math.max(1, Math.round(h / 180)); aoA.setSize(a, b); aoB.setSize(a, b); Q.px.value.set(1 / a, 1 / b); blA.setSize(w / k | 0, h / k | 0); blB.setSize(w / k | 0, h / k | 0); M.pick.uniforms.px.value.set(1 / blA.width, 1 / blA.height); };
    POST.render = () => {
      renderer.setRenderTarget(rt); renderer.render(scene, cam);
      if (T.ao) { Q.den.value = scene.fog.density; Q.dk.value = POST.dark; { const l = POST.lamp, V4 = Q.lp.value; if (l && l.intensity > .02) { V4.set(l.position.x, l.position.y, l.position.z, 1).applyMatrix4(cam.matrixWorldInverse); V4.w = Math.min(1, l.intensity / 1.2); } else V4.set(0, 0, 0, 0); } pass(M.ao[T.ao] ??= mAO(T.ao), aoA); pass(M.blur, aoB); }
      if (T.bloom) { pass(M.pick, blA); const g = M.gau.uniforms; for (let i = 0; i < T.bloom; i++) { g.t.value = blA.texture; g.d.value.set((i + 1) / blA.width, 0); pass(M.gau, blB); g.t.value = blB.texture; g.d.value.set(0, (i + 1) / blA.height); pass(M.gau, blA); } }
      pass(post, null);
    };
    POST.tier('high');
  };
}
