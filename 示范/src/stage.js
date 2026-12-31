// 只给对比页用：同步两边的操作、载入固定局面、慢放。正式接入时不要带进游戏。
{
 let mirror=false,queue=[],pending=0
 const send=m=>{if(!mirror&&parent!==window)parent.postMessage({arc:1,...m},'*')}
 const quietly=f=>{mirror=true;try{f()}finally{mirror=false}}
 const SCENES=[
  {deck:0,seed:39,mv:[],a:null},
  {deck:0,seed:39,mv:[[1,9,0],[1,5,0],[2,19,0],[1,15,0],[2,8,0],[3,6,0],[3,3,0]],a:[3,7,1]},
  {deck:2,seed:1,mv:[[2,10,0],[0,14,0],[1,5,0],[3,9,0],[3,6,1],[0,13,1],[0,8,0],[1,4,0],[1,1,0],[0,3,0]],a:[2,7,0]},
  {deck:2,seed:12,mv:[[3,10,0],[0,14,0],[3,0,0],[2,4,0],[1,11,1],[2,8,0],[3,6,0],[3,3,0],[2,7,0],[3,18,0],[0,15,0],[2,13,0]],a:[3,5,0]}]
 let now=0,token=0
 function load(n){
  token++;queue=[];now=n;window.Look.stop?.()
  const c=SCENES[n],j=L.start({deck:c.deck,route:0,seed:c.seed,four:true});window.ArcRoad.firstHunt(j)
  District.leave();journey=j;const cfg=L.setup(j);challenge=j.match.teams[1]
  start({...cfg,gameNo:1},'manual',1);epoch++;resumeTask=null
  for(const [slot,cell,skill] of c.mv)execute({slot,cell,skill:!!skill},false,true)
  busy=false;advance()
 }
 function demo(){
  const c=SCENES[now];if(!c.a)return;load(now);const t=token,R0=()=>window.Look.rate
  const wait=(ms,f)=>setTimeout(()=>{if(t===token)quietly(f)},ms/R0())
  wait(350,()=>{selected=c.a[0];armed=!!c.a[2];paint()});wait(800,()=>preview(c.a[1]));wait(1500,()=>execute(actionAt(c.a[1])))
 }
 const settle=()=>{while(queue.length){const m=queue[0];if(m.moves!==state.moves||busy){if(state.moves>m.moves)queue.shift();else return;continue}queue.shift();quietly(()=>{
   if(m.do==='act'){execute(m.a)}else if(m.do==='pick'){selected=m.s;armed=m.k;paint()}else if(m.do==='see')m.i<0?unpreview():preview(m.i)})}}
 setInterval(()=>{settle();const lag=queue.some(q=>q.do==='act');if(document.body.inert!==lag)document.body.inert=lag},30)   // 没追上另一边之前先锁住
 window.Stage={
  act:(a,moves)=>send({do:'act',a,moves}),pick:()=>send({do:'pick',s:selected,k:armed,moves:state.moves}),
  see:i=>{if(myTurn())send({do:'see',i,moves:state.moves})},get mirror(){return mirror},load,demo,
  info:()=>({moves:state.moves,busy,lag:queue.length,total:R.score(state).total,board:state.board.map(u=>u&&[u.id,u.owner,u.power]),land:state.land})}
 const slow=()=>{const r=window.Look.rate;for(const a of document.getAnimations())if(a.playbackRate!==r)a.playbackRate=r;requestAnimationFrame(slow)};slow()
 addEventListener('message',e=>{const m=e.data;if(!m||m.arc!==2)return
  if(m.do==='load')load(m.n);else if(m.do==='demo'){now=m.n;demo()}else if(m.do==='rate')window.Look.rate=m.v;else if(m.do==='pose')window.Look.pose?.(m.v);else if(m.do==='style')window.Look.style?.(m.v);else if(m.do==='hero'){window.Heroes?.act(0,m.v);window.Heroes?.act(1,m.v)}
  else{if(m.do==='see')queue=queue.filter(q=>q.do!=='see');queue.push(m);settle()}})
 load(0);send({do:'ready'})
}
