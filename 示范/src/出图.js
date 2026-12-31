// 给卡牌草模打光成图。node 出图.js <GLB目录> <编号,编号…>，需要 playwright、esbuild、three
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const [,,dir,ids,nm,ink]=process.argv,W=384,H=512
;(async()=>{
const js=require(nm+'/esbuild').buildSync({entryPoints:[path.join(__dirname,'主将.js')],bundle:true,format:'iife',globalName:'A3',minify:true,write:false,nodePaths:[nm]}).outputFiles[0].text
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)))
await p.setContent('<body style="margin:0;background:#000"><canvas id=c></canvas>');await p.addScriptTag({content:js})
await p.evaluate(([W,H])=>{const {T}=A3;const r=window.r=A3.renderer(document.getElementById('c'),{preserveDrawingBuffer:true});r.setPixelRatio(2);r.setSize(W,H)
 window.shot=async(g,cam,light,seed,ink)=>{const noMetal=ink&&!ink.metal;const [yaw,pit,rol,cy,d,fov,off]=cam,G=await A3.load(g),s=A3.studio(r,light===0xff6a3c||light===0xffb050?0xfff0dc:0xffd2a0,light,{rim:7,key:2.3}),h=new A3.Hero(G,new T.Color(light).multiplyScalar(ink?.55:.32),ink&&{who:ink.who,lift:ink.lift,amb:.95,key:new T.Vector3(-.55,.62,.7).normalize()});
  const piv=new T.Group();piv.position.y=1;h.root.position.y=-1;piv.add(h.root);s.add(piv);h.wind=.6;for(let i=0;i<50;i++)h.update(1/60);piv.rotation.set(pit,yaw,rol,'YXZ');piv.updateMatrixWorld(true)
  const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{c:{value:new T.Color(light)},s:{value:seed},K:{value:ink?1:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,.999,1.);}',fragmentShader:`varying vec2 u;uniform vec3 c;uniform float s,K;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   float F(vec2 p){float a=.5,o=0.;for(int i=0;i<5;i++){o+=a*n(p);p=p*2.03+7.;a*=.5;}return o;}
   void main(){vec2 p=(u-.5)*vec2(.75,1.);float lx=(fract(s*.37)-.5)*.34;vec2 q=p-vec2(lx,.13);float w=F(p*4.+s*3.+F(p*3.-s)*1.6);float g=exp(-dot(q,q)*13.);float core=exp(-dot(q,q)*60.);
    float a=atan(q.x,-q.y),ray=pow(F(vec2(a*5.+s,2.)),2.)*exp(-length(q)*3.);if(K>.5){w=smoothstep(.40,.47,w)*.55+smoothstep(.56,.60,w)*.45;g=(floor(g*5.+.5))/5.;core*=.6;ray=step(.12,ray)*.25;}vec3 o=c*(g*(.03+.48*w)+ray*.12+.012)+mix(c,vec3(1.),.6)*core*.22*w;
    float base=smoothstep(.02,-.42,p.y);float sky=step(p.y+.17,.10*n(vec2(floor(p.x*22.+s*9.),s))+.035*n(vec2(floor(p.x*70.),s)));o*=mix(1.,.42,sky*smoothstep(-.5,-.05,p.y+.2));o+=c*pow(w,3.)*.10*base;
    float sp=0.;for(int i=0;i<3;i++){vec2 k=p*(16.+float(i)*13.)+s;vec2 f=fract(k)-.5;float e=h(floor(k)+s);sp+=step(.955,e)*smoothstep(.10,.0,length(f-vec2(h(floor(k))-.5,h(floor(k)+3.)-.5)*.6));}o+=c*sp*1.1;gl_FragColor=vec4(o*(1.-dot(p,p)*.9),1.);
    #include <colorspace_fragment>
   }`}));bg.frustumCulled=false;bg.renderOrder=-9;s.add(bg)
  const cm=new T.PerspectiveCamera(fov,W/H,.1,30);cm.position.set(-(off||0),cy,d);cm.lookAt(-(off||0),cy,0);cm.updateMatrixWorld();cm.updateProjectionMatrix()
  // 自动取景：取身体顶点投影的中间 97%，把人撑满画面，枪尖剑尖允许出框
  const X=[],Y=[],v=new T.Vector3();h.root.traverse(o=>{if(!o.isMesh||/glow|line/.test(o.material.name)||o.material.name==='metal'&&noMetal)return;const n=o.geometry.attributes.position.count,st=Math.max(1,n/1500|0);for(let i=0;i<n;i+=st){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld).project(cm);X.push(v.x);Y.push(v.y)}})
  const q=(a,k)=>a.sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*k))],x0=q(X,.015),x1=q(X,.985),y0=q(Y,.004),y1=q(Y,.996),z=Math.min(1.82/(x1-x0),1.80/(y1-y0),2.2),m=cm.projectionMatrix.elements
  const A=new T.Matrix4().set(z,0,0,-z*(x0+x1)/2,0,z,0,-z*(y0+y1)/2+.03,0,0,1,0,0,0,0,1);cm.projectionMatrix.premultiply(A);cm.projectionMatrixInverse.copy(cm.projectionMatrix).invert();r.render(s,cm)}},[W,H])
for(const i of ids.split(',')){const [cam,l]=JSON.parse(fs.readFileSync(`${dir}/c${i}.json`));await p.evaluate(a=>shot(...a),[fs.readFileSync(`${dir}/c${i}.glb`).toString('base64'),cam,l,+i*1.37+.6,ink?{metal:[6,9].includes(+i),who:({0:'akaha',5:'akaha',4:'akaha',11:'akaha',19:'akaha',2:'shiro',9:'shiro',21:'shiro'})[i]||'hoshi',lift:[3,6,7,8,13,14,18,22,23].includes(+i)?.62:1}:null]);await p.screenshot({path:`${dir}/c${i}.png`})}
await b.close()})()
