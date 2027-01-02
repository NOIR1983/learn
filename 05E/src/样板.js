// 样板自用：开局局面、选项菜单、换模型面板。整合进主工程时不要带这个文件。
{
 const SCENES=[
  {name:'开新的一局',deck:2,seed:39,mv:[]},
  {name:'第 11 手（和目标稿同一局面）',deck:2,seed:1,mv:[[2,10,0],[0,14,0],[1,5,0],[3,9,0],[3,6,1],[0,13,1],[0,8,0],[1,4,0],[1,1,0],[0,3,0]],a:[2,7,0]},
  {name:'第 8 手，领袖技可用（赤羽）',deck:0,seed:39,mv:[[1,9,0],[1,5,0],[2,19,0],[1,15,0],[2,8,0],[3,6,0],[3,3,0]],a:[3,7,1]}]
 const load=(n,seed)=>{
  window.Look.stop();const c=SCENES[n],j=L.start({deck:c.deck,route:0,seed:seed??c.seed,four:true});window.ArcRoad.firstHunt(j)
  District.leave();journey=j;const cfg=L.setup(j);challenge=j.match.teams[1]
  start({...cfg,gameNo:1},'manual',1);epoch++;resumeTask=null
  for(const [slot,cell,skill] of c.mv)execute({slot,cell,skill:!!skill},false,true)
  busy=false;advance()
 }
 const info=()=>({moves:state.moves,busy,over:state.over,turn:state.turn,total:R.score(state).total,rows:R.score(state).rows,board:state.board.map(u=>u&&[u.id,u.owner,u.power]),land:state.land,hands:state.hands.map(h=>h.length)})
 window.Stage={card:id=>card(id,'select',0),load,info,scenes:SCENES,play:(slot,cell,skill)=>{selected=slot;armed=!!skill;execute(actionAt(cell))},best:()=>AI.choose(state,1),mine:()=>myTurn(),
  // 用没动过的规则从头重放整局，给检查脚本对账
  replay:()=>{let s=R.create(config);for(const e of log)s=R.play(s,e.a).state;return {moves:s.moves,total:R.score(s).total,board:s.board.map(u=>u&&[u.id,u.owner,u.power]),land:s.land}}}
 const arena=$('arena'),nav=arena.querySelector('nav'),drop=document.createElement('div');drop.id='drop5'
 drop.innerHTML='<h6>样板局面</h6>'+SCENES.map((s,i)=>'<button data-d5="load" data-n="'+i+'">'+s.name+'</button>').join('')+'<button data-d5="more">显示算分明细</button><button data-d5="lab">主将动作 / 换模型</button><h6>游戏菜单</h6>'
 for(const b of [...nav.children])if(b.id!=='sound'){if(!b.textContent.trim())b.insertAdjacentText('beforeend',b.title);drop.append(b)}
 nav.insertAdjacentHTML('beforeend','<button id="opts5" data-d5="menu">对局选项</button>');nav.after(drop)
 // 换模型面板：选一个 GLB，当场看效果，调好后把配置抄进 主将配置.js
 const lab=document.createElement('div');lab.id='lab5';let side5=0,cfg={},file=''
 const row=(k,name,a,b,s,v)=>'<label>'+name+'<input type="range" data-k="'+k+'" min="'+a+'" max="'+b+'" step="'+s+'" value="'+v+'"><output>'+v+'</output></label>'
 const DEFAULT={material:'toon',zoom:1,x:0,y:0,yaw:.5,line:.9,edge:7,ring:3,dots:.22,pitch:5.4,flat:.5,inner:.8,grain:.35}
 const draw=()=>{cfg={...DEFAULT};lab.innerHTML='<h5>主将动作 / 换模型</h5><label>哪一边<select data-side><option value="0">我方（左）</option><option value="1">敌方（右）</option></select><span></span></label><div class="btns">'+[['idle','待机'],['play','出牌'],['press','受压'],['skill','领袖技'],['hit','受击']].map(([a,b])=>'<button data-act="'+a+'">'+b+'</button>').join('')+'</div><label>GLB 文件<input type="file" accept=".glb"><span></span></label><label>材质<select data-k="material"><option value="toon">三渲二</option><option value="original">模型原材质</option></select><span></span></label>'+row('zoom','人物大小',.6,1.8,.01,1)+row('x','左右',-160,160,1,0)+row('y','上下',-160,160,1,0)+row('yaw','转身',-3.14,3.14,.01,.5)+row('line','模型细线',0,4,.1,.9)+'<p>漫画上墨：不载入模型也能直接调</p>'+row('edge','外圈粗黑',0,14,.5,7)+row('ring','阵营色边',0,8,.5,3)+row('dots','网点深浅',0,.8,.02,.22)+row('pitch','网点间距',3,12,.2,5.4)+row('flat','明暗压平',0,1,.05,.5)+row('inner','内部线条',0,1,.05,.8)+row('grain','干笔颗粒',0,1,.05,.35)+'<div class="btns"><button data-restore>换回样模</button><button data-close>关闭</button></div><pre>还没有载入模型。文件只在你自己的浏览器里打开，不会上传。</pre>';lab.querySelector('[data-side]').value=side5}
 const show=r=>{if(!r)return;const has={idle:'待机',play:'出牌',press:'受压',skill:'领袖技',slash:'斩击',hit:'受击'},miss=Object.keys(has).filter(k=>!r.found.includes(k));
  const c=Object.entries(cfg).filter(([k,v])=>v!==DEFAULT[k]||k==='material').map(([k,v])=>k+':'+(typeof v==='string'?"'"+v+"'":v)).join(',')
  lab.querySelector('pre').textContent='约 '+(r.tris/1e4).toFixed(1)+' 万面，'+r.bones+' 根骨骼\n动作名：'+(r.clips.join('、')||'没有')+'\n对上的动作：'+(r.found.map(k=>has[k]).join('、')||'没有')+(miss.length?'\n缺的会用代码补：'+miss.map(k=>has[k]).join('、'):'')+'\n能转头看棋盘：'+(r.look.includes('head')?'能':'没认出头部骨骼')+'\n\n写进 主将配置.js：\n{file:\''+file+"',"+c+'}'}
 const fail=e=>{lab.querySelector('pre').textContent='这个文件没能打开：'+(e?.message||e)}
 arena.append(lab)
 const safe=f=>{try{show(f())}catch(e){fail(e)}}
 lab.addEventListener('input',e=>{const t=e.target,k=t.dataset.k;if(!k)return;cfg[k]=t.type==='range'?+t.value:t.value;if(t.nextElementSibling)t.nextElementSibling.textContent=t.type==='range'?t.value:'';safe(()=>window.Heroes?.tune(side5,cfg,k))})
 lab.addEventListener('change',async e=>{const t=e.target;if('side' in t.dataset){side5=+t.value;return}
  if(t.type==='file'&&t.files[0]){file=t.files[0].name;lab.querySelector('pre').textContent='正在载入…';try{show(await window.Heroes.tryOn(side5,await t.files[0].arrayBuffer(),cfg))}catch(x){fail(x)}}})
 lab.addEventListener('click',e=>{const d=e.target.dataset;if(d.act==='press'||d.act==='idle')window.Heroes?.press(side5,d.act==='press'?1:0);else if(d.act){if(d.act==='skill'){document.documentElement.classList.add('wide'+side5);window.Heroes?.wide(side5,1);setTimeout(()=>{document.documentElement.classList.remove('wide'+side5);window.Heroes?.wide(side5,0)},1500)}window.Heroes?.act(side5,d.act,1)}
  if('restore' in d){window.Heroes?.restore(side5);draw()}if('close' in d)lab.classList.remove('open')})
 document.addEventListener('click',e=>{const b=e.target.closest('[data-d5]');if(!b){if(!e.target.closest('#drop5')||e.target.closest('#drop5 button'))drop.classList.remove('open');return}
  if(b.dataset.d5==='menu'){drop.classList.toggle('open');return}drop.classList.remove('open')
  if(b.dataset.d5==='more'){window.Look.keep(!window.Look.detail);b.textContent=window.Look.detail?'收起算分明细':'显示算分明细';return}
  if(b.dataset.d5==='load'){const n=+b.dataset.n;load(n,n?undefined:1+Math.floor(Math.random()*9999))}else{draw();lab.classList.add('open')}})
 load(1)
}
