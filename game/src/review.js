// Offline review only. A branch never updates a match, prize, hand, or checkpoint.
(function(root){
'use strict';
const Base=root.ArcRules||require('./rules.js'),S=root.ArcSeries||require('./series.js'),G=root.ArcGhost||require('./ghost.js');
const lessons=[
 {seed:53012,four:true,decks:[1,0],first:1,game:2,move:20,title:'落子顺序',alt:{slot:0,cell:0,skill:false},
  clue:'赤羽已赢首盘，对手已经无地可走。还剩两个落点，先打哪张才能拿下整场？'},
 {seed:53014,four:true,decks:[1,0],first:0,game:3,move:17,title:'先赢眼前？',alt:{slot:0,cell:15,skill:true},
  clue:'决胜盘，星轨准备发动星潮。现在就反超和保住下一手的落点，哪个更重要？'},
 {seed:53009,four:false,decks:[0,2],first:1,game:2,move:14,title:'抢地或爆发',alt:{slot:2,cell:2,skill:false},
  clue:'白狮已拿下首盘。同一张星灯灵狐，能否用一次抢地换掉赤羽的反扑机会？'}
];
const rules=s=>s.trail?(s.series?Base.trail3:Base.trail4):s.series?Base.series:Base.four;
function trace(cfg,actions,orders,owner=0){
 const f=cfg.trail?(cfg.four?Base.trail4:Base.trail3):cfg.four?Base.four:Base.series,steps=[];
 let s=f.create(cfg);
 for(const a of actions){
  if(s.turn===owner&&!a.pass)steps.push({s,a});
  s=f.play(s,a).state;
 }
 if(!s.over||!steps.length)throw Error('仅可复盘已结束的对局。');
 return {steps,orders,total:f.score(s).total};
}
function example(n){
 const {seed,four,decks,first,game,move}=lessons[n];
 const m=S.create({seed,four,first,teams:decks.map(d=>S.preset(d,four))});
 const f=four?Base.four:Base.series,orders=m.teams.map(t=>t.stance);
 for(let k=1;k<=game;k++){
  const cfg=S.config(m,[S.autoKeep(m,0),S.autoKeep(m,1)]);
  let s=f.create(cfg),step;
  while(!s.over){
   const a=G.act(s,orders[s.turn],1);
   if(s.moves+1===move)step={s,a};
   s=f.play(s,a).state;
  }
  if(k===game&&step)return {steps:[step],orders,total:f.score(s).total,lesson:n};
  if(!S.record(m,s))break;
 }
 throw Error('示例牌序已改变。');
}
// With both draw piles empty, hands are inferable from the public decklists and board.
// Count every continuation, both players' choices included. Never label a sample as proof.
function continuations(f,s){
 if(s.piles.some(p=>p.length)||s.board.filter(x=>!x).length>3)return null;
 const tally=[0,0,0];let left=3000;
 function visit(t){
  if(--left<0)return false;
  if(t.over){tally[t.winner===-1?2:t.winner]++;return true}
  return f.legal(t).every(a=>visit(f.play(t,a).state));
 }
 return visit(s)?tally:null;
}
function branch(step,a,orders){
 const f=rules(step.s);
 let s=f.play(step.s,a).state;
 const now=f.score(s).total,tally=continuations(f,s);
 while(!s.over)s=f.play(s,G.act(s,orders[s.turn],1)).state;
 return {now,total:f.score(s).total,tally};
}
const api=Object.freeze({lessons,trace,example,branch});
root.ArcReview=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.ArcReviewView=({button:b,idx,choices,panel,portrait,icon,unit,side,finish,entry})=>{
 let review,index,choice,scenario=false;
 function show(r,k=0){
  review=r;index=k;choice={...r.steps[k].a};scenario=false;render();
 }
 const points=pair=>pair.join(' ∶ ');
 function render(){
  const {steps,orders,lesson,total}=review,step=steps[index],{s,a}=step,f=rules(s),p=s.turn;
  const lessonMode=lesson!==undefined,guide=lessons[lesson];
  const leader=q=>f.decks[s.decks[q]].leader;
  const actionName=x=>f.cards[s.hands[p][x.slot]].name+' · '+(s.series?['上','中','下']:['上','中上','中下','下'])[Math.floor(x.cell/f.W)]+(x.cell%f.W+1)+(x.skill?' · '+f.decks[s.decks[p]].skill:'');
  const legal=f.legal(s);
  const tiles=s.board.map((u,i)=>{
   const l=s.land[i],ready=legal.some(x=>x.cell===i),gem=f.CRYSTALS.includes(i);
   const cls='cell '+(u?side(u.owner):l>=0?side(l)+' owned':'')+(i===choice.cell?' focused':'')+(ready?' playable':'')+(gem&&!u?' mana':'');
   const inside=u?unit(u):'<div class="rune">'+icon(gem?'crystal':l>=0?'gem':'rune')+'</div>';
   return ready?b('rtCell',inside,cls,idx(i)+' aria-label="第 '+(1+Math.floor(i/f.W))+' 行第 '+(1+i%f.W)+' 列"'):'<div class="'+cls+'">'+inside+'</div>';
  }).join('');
  const hand=s.hands[p].map((id,k)=>b('rtCard',portrait(id)+'<span>'+f.cards[id].name+'</span>','tile'+(choice.slot===k?' chosen':''),idx(k))).join('');
  function result(label,x){
   const y=branch(step,x,orders),t=y.tally;
   const census=t?'<small>所有后续　左胜 '+t[0]+'　右胜 '+t[1]+'　平 '+t[2]+'</small>':'<small>只模拟一次，不能证明必胜。</small>';
   return '<div><strong>'+label+'　'+actionName(x)+'</strong><p>落子 '+points(y.now)+'　→　终局 <em>'+points(y.total)+'</em></p>'+census+'</div>';
  }
  panel('reviewMove',lessonMode?'残局试手　·　第 '+(s.moves+1)+' 手':'换一手试算　·　第 '+(s.moves+1)+' 手',
   '<section class="cupView">'+(lessonMode?'<div class="row tight">'+choices('rtCase',lessons.map(t=>t.title),lesson)+'</div><p class="note">'+guide.clue+'</p>':
   '<div class="row tight">'+b('rtStep','上一手','light',idx(index-1)+(index===0?' disabled':''))+'我方落子 '+(index+1)+' / '+steps.length+b('rtStep','下一手','light',idx(index+1)+(index===steps.length-1?' disabled':''))+'</div>')+
   '<div class="reviewDesk"><div><div class="row flow tight"><strong class="ice">'+leader(0)+'</strong><b>'+points(f.score(s).total)+'</b><strong class="fire">'+leader(1)+'</strong></div>'+
   '<div class="reviewTiles '+(s.series?'three':'')+'">'+tiles+'</div></div>'+
   '<div><div class="cupLine"><strong>'+leader(p)+'出牌</strong><small>'+(p?'红方朝左':'蓝方朝右')+' · 点选牌和落点</small></div><div class="reviewHand">'+hand+'</div>'+
   '<p>'+f.cards[s.hands[p][choice.slot]].desc+'</p>'+
   (legal.some(x=>x.skill)?b('rtSkill',f.decks[s.decks[p]].skill+(choice.skill?' · 使用':' · 不使用'),'choice'+(choice.skill?' chosen':'')):'')+
   '<p>尝试　<em>'+actionName(choice)+'</em></p><div class="row tight">'+(guide?b('rtHint','另一种下法'):b('rtReset','还原'))+b('rtRun','比较结果','gold')+'</div></div></div>'+
   (scenario?'<div class="reviewPair">'+result('原下法',a)+result('新下法',choice)+'</div>':'')+
   '<p class="note">实际终局 '+points(total)+'。只换这一手，此后双方均由原战术自动续打。比分始终左蓝右红。试算不计入战绩。</p></section>',lessonMode?entry:finish);
 }
 function handle(key,i){
  switch(key){
   case 'rtCase':return show(example(Number.isInteger(i)?i:0));
   case 'rtStep':return show(review,i);
   case 'rtCell':choice.cell=i;break;
   case 'rtCard':choice.slot=i;break;
   case 'rtSkill':choice.skill=!choice.skill;break;
   case 'rtReset':choice={...review.steps[index].a};break;
   case 'rtHint':choice={...lessons[review.lesson].alt};break;
  }
  scenario=key==='rtRun'||key==='rtHint';render();
 }
 return {handle,show};
};
})(globalThis);
