// Tournament screens share the existing board, card market, dock and combat log.
(function(root){
'use strict';
const C=root.ArcCup,S=root.ArcSeries,R=root.ArcRules.four,V=root.ArcVoyage,A=root.ArcAI;
root.ArcCupView=({button:b,idx,portrait,icon,pattern,choices,panel,hud,mapNames,stances,rand,confirmLeave,activate,play,dock,shop,home})=>{
 let spec={deck:0,foe:1,route:0,four:false,campaign:false,seed:12};
 const name=id=>R.cards[id]?.name||'无';
 const title=d=>R.decks[d].leader;
 const board=j=>j.four?'4×5':'3×6';
 const score=a=>a.join(' ∶ ');
 const note=s=>'<p class="note">'+s+'</p>';
 const actions=s=>'<div class="actions">'+s+'</div>';
 const row=s=>'<div class="row tight">'+s+'</div>';
 const block=s=>'<section class="cupView">'+s+'</section>';
 const subtitle=(heading,more='')=>'<div class="cupLine"><strong>'+heading+'</strong><small>'+more+'</small></div>';
 const leader=(id,detail)=>'<div class="cupSide">'+portrait(id)+'<div><b>'+title(id)+'</b><small>'+detail+'</small></div></div>';
 const active=(x,y)=>x===y?' chosen':'';
 function entry(){
  const {deck,foe,route,four,campaign,seed}=spec;
  const lines=(four?V.paths4:V.routes)[deck];
  const format=choices('bcMode',['单场试赛','三站挑战'],+campaign);
  panel('cupEntry','三局两胜　·　星铸杯',block(
   '<div class="row flow tight"><div>'+format+'</div><div>'+choices('bcBoard',['3 × 6','4 × 5'],+four)+'</div></div>'+
   note(campaign?'三站各打一场，全程 6 至 9 盘。招募副英雄、改装和传承。输掉整场扣 1 耐久，归零出局。赢下王庭决战夺冠。':
    '带成型阵容和本地对手交手。先赢两盘就结束，最多三盘。每盘重铺阵地，上一盘的出牌会影响下一盘。')+
   subtitle('选择主将',campaign?'装备和队员随队前进':'双方都有副英雄，可在盘间换装')+
   '<div class="grid">'+R.decks.map((d,i)=>b('bcHero',leader(i,d.name)+'<small>'+d.skill+' · '+d.skillDesc+'</small>','tile cupHero'+active(deck,i),idx(i))).join('')+'</div>'+
   (campaign?subtitle('起始装备','三选一的沿途遭遇在每站开始时出现')+
    '<div class="fork">'+lines.map(([n,r,tip],i)=>b('bcRoute','<div><h3>'+n+'</h3><small>'+mapNames(r)+'</small><small>'+tip+'</small></div>','tile'+active(route,i),idx(i))).join('')+'</div>':
    row('<strong>对手</strong>'+choices('bcFoe',R.decks.map(x=>x.leader),foe)))+
   '<div class="cupRule"><b>王牌</b>　打出后下盘轮休，替补上场。也可赛前选燃魂，集中火力打一盘。<br><b>留牌</b>　从未使用的手牌中选一张带进下盘起手。上一盘落败的一方先手。</div>'+
   actions(b('rtCase','残局试手')+b('bcLoad','输入到站码','light')+(campaign?'':b('bcSeed','换牌序 · '+seed,'light')+(seed!==12?b('bcReset','恢复示例','light'):''))+b('bcGo',campaign?'开始三站挑战':'选择轮换','gold'))));
 }
 function resume(){
  panel('cupRead','回到试炼站点',note('粘贴星铸杯的 BT1 到站码。恢复到选取遭遇之前，当前站的采购和战斗不会保留。')+
  '<textarea id="checkpoint" spellcheck="false" placeholder="BT1-"></textarea><p id="problem" class="fire"></p>'+actions(b('bcRead','恢复试炼','gold')),entry);
 }
 function rail(j){
  return '<div class="rail">'+C.stops.map((n,i)=>'<span class="'+(j.stage===i+1?'here':i<j.stage?'past':'')+'"><b>'+(i+1)+'</b>'+n+(j.history[i]?'　'+score(j.history[i].slice(1,3)):'')+'</span>').join('')+'</div>';
 }
 function picks(key,ids,selected){
  return '<div class="cupPicks">'+ids.map(id=>{
   const c=R.cards[id];
   return b(key,c?portrait(id)+'<span>'+c.name+'<small>战力 '+c.power+'</small></span>':'不留牌','tile'+active(id,selected),idx(id)+' aria-pressed="'+(id===selected)+'"'+(c?' title="'+c.desc+'"':''));
  }).join('')+'</div>';
 }
 function detail(id,d){
  const c=R.cards[id];if(!c)return '';
  return '<div class="cupDesc">'+pattern(c)+'<p><em>'+c.name+'</em>　'+c.desc+(id<3&&d!==id?'　'+R.mercenaries[id].desc:'')+'</p></div>';
 }
 function port(j){
  const m=j.market,e=m.event,job=C.jobs[j.job];
  const gift=j.stage>1?subtitle('传承 · 选择一张普通牌','入场 +3，持续至转授或离队。选择遭遇后锁定')+
    picks('bcMark',j.roster.filter(id=>R.tier(id)===0),j.legacy):'';
  panel('port',C.stops[j.stage-1]+'　·　'+board(j),block(hud()+rail(j)+
    note('守关　'+title(j.foe)+'　·　'+mapNames(j.enemy.rig))+
    gift+'<div class="grid landing">'+
    b('bcJob',portrait(job[1])+'<h3>悬赏 · '+job[0]+'</h3><strong>预付 1 金</strong><small>'+job[2]+'任一盘完成可免本场败北损伤'+(j.stage<3?'，下站再得 3 金':'，获得王庭勋章')+'。</small>','tile vertical')+
    b('escort','<span class="trinket">'+icon('coin')+'</span><h3>护送商船</h3><strong>立即获得 3 金</strong><small>不接悬赏，带 '+(j.gold+3)+' 金去招募和改装。</small>','tile vertical')+
    b('chance','<span class="trinket">'+icon('gem')+'</span><h3>'+e.name+'</h3><strong>沿途奇遇</strong><small>'+e.desc+(e.enabled?'':'　'+e.reason)+'</small>','tile vertical',e.enabled?'':'disabled')+'</div>'+
    '<div class="shopIntro"><div><strong>'+m.name+'</strong>　'+m.deal+'<small>'+m.offers.map(o=>name(o.id)+' '+o.cost+' 金').join('　')+'</small></div>'+b('windowShop','先看货')+'</div>'+
    actions(b('bcLeave','放弃挑战','light')+b('bcSave','保留到站码')+b('dock','战前调位'))),null,true);
 }
 function draft(j){
  const cores=S.cores(j.deck,j.roster),subs=S.subs(j.roster);
  if(!j.plan||!cores.includes(j.plan.core)||!subs.includes(j.plan.sub))
   j.plan={...A.rotation(j.deck,j.stance,j.roster,cores,subs),burn:false};
  return j.plan;
 }
 const table=m=>'<div class="cupGames">'+[0,1,2].map(i=>{
  const g=m.history[i];
  return '<div class="'+(g?g.winner===0?'ice':g.winner===1?'fire':'':!m.over&&i===m.history.length?'ahead':'')+'"><small>第 '+(i+1)+' 盘'+(g?' · '+(['胜','负'][g.winner]||'平'):'')+'</small><b>'+(g?score(g.total):m.over?'—':i===m.history.length?(m.first?'对方':'我方')+'先手':'待定')+'</b></div>';
 }).join('')+'</div>';
 function head(j,m){
  function summary(t,p){
   const id=t.core;
   const status=m?.over?'':m?.rest[p]?(t.burn?'已燃尽':'轮休')+' · '+name(t.sub)+' 替补':t.burn?'燃魂 +6':'可上场';
   return leader(p?j.foe:j.deck,id<0?'全员常备':name(id)+'　'+status);
  }
  return '<div class="cupHead">'+summary(m?m.teams[0]:draft(j),0)+'<strong>'+score(m?m.wins:[0,0])+'</strong>'+summary(j.enemy,1)+'</div>'+(m?table(m):'');
 }
 const bounty=j=>j.market?.route==='job'?note('<em>悬赏　'+(j.jobDone?'已达成':C.jobs[j.job][0])+'</em>　'+C.jobs[j.job][2]):'';
 function prep(j){
  const m=j.match,n=m?.history.length||0;
  let content='';
  if(!m){
   const p=draft(j),cs=S.cores(j.deck,j.roster);
   content=p.core<0?note('当前十二张主牌均常备，无需轮换。'):
    subtitle('轮换王牌',cs[0]<3?'有副英雄时，由副英雄担任王牌':'选一张精良牌，其余队员常备')+
    (cs.length>1?picks('bcCore',cs,p.core):'')+detail(p.core,j.deck)+
    row(choices('bcBurn',['轮休一盘','燃魂 +6'],+p.burn)+'<small>'+(p.burn?'打出时 +6，本场剩余各盘由替补出战。':'打出后休一盘。首盘用掉，决胜盘可回归。')+'</small>')+
    subtitle('普通替补','只在王牌缺席时补位，始终是 12 张牌')+picks('bcSub',S.subs(j.roster),p.sub)+detail(p.sub,j.deck);
  }else{
   content=subtitle('带入第 '+(n+1)+' 盘','保留的牌会占用一个起手位，替补不能留')+
    (m.choices[0].length?picks('bcKeep',m.choices[0].concat(-1),j.hold)+detail(j.hold,j.deck):note('上盘没有可保留的手牌，本盘正常抽四张。'))+
     note('上盘'+(m.history.at(-1).winner===-1?'打平，交换先手。':'落败方先手。')+'本盘重置阵地、点火与领袖技。');
  }
  panel('cupPrep',(j.campaign?C.stops[j.stage-1]:'单场试赛')+'　·　'+board(j)+'　·　第 '+(n+1)+' 盘',block(
   head(j,m)+content+
   '<div class="cupRule"><b>我方</b>　'+mapNames(j.rig)+(j.legacy>=0?'　·　传承 '+name(j.legacy)+' +3':'')+'<br><b>对方</b>　'+mapNames(j.enemy.rig)+'</div>'+bounty(j)+
   row('自动战术 '+choices('bcStance',stances,j.stance))+
   actions((j.campaign&&!m?b('backYard','返回工坊','light'):b('bcLeave','退出试赛','light'))+b('bcDock','装备布阵')+b('bcRoster','双方牌组')+b('bcAuto','自动打本盘')+b('bcHand','亲自出战','gold'))),null,true);
 }
 function roster(j){
  const lineup=(t,p)=>{
   const a=j.match?.rest[p]?t.roster.map(id=>id===t.core?t.sub:id):t.roster;
   return '<section><h3>'+title(t.deck)+'</h3>'+a.map(id=>'<p><strong>'+name(id)+'　'+R.cards[id].power+'</strong>　'+R.cards[id].desc+(id<3&&t.deck!==id?'　'+R.mercenaries[id].desc:'')+'</p>').join('')+'</section>';
  };
  panel('cupRoster','本盘出战名单','<div class="duo">'+lineup(j.match?.teams[0]||j,0)+lineup(j.enemy,1)+'</div>',()=>prep(j));
 }
 function result(j,log){
  const m=j.match,g=m.history.at(-1),p=m.teams[0];
  const best=Math.max(0,...log.filter(x=>!x.p).map(x=>x.gain)),links=Math.max(0,...log.filter(x=>!x.p).map(x=>x.links));
  const k=log.findIndex(x=>x.lock);
  const outcome=winner=>winner===-1?'平局':winner?'落败':'胜利';
  const rest=m.over?(j.campaign?'本场耐久 '+(m.winner===1&&!j.jobDone?'−1':'不变')+'。':''):m.rest[0]?name(p.core)+(p.burn?'已燃尽':'下盘轮休')+'，由'+name(p.sub)+'接替。':p.core>=0?name(p.core)+'下盘可用。':'全员常备。';
  panel('finish',m.over?'本场'+outcome(m.winner):'第 '+m.history.length+' 盘 · '+outcome(g.winner),block(head(j,m)+
   '<div class="result"><p>本盘　<em>'+score(g.total)+'</em>　　我方单手最高 <em>+'+best+'</em>　最长共鸣 <em>× '+links+'</em></p>'+
   note((k>=0?'第 '+(k+1)+' 手，'+(log[k].p?'对方':'我方')+'封住了最后的落点。':'')+rest)+bounty(j)+'</div>'+
   actions(b('log','逐手复盘','light')+b('board','查看终局')+b('rtMy','换一手试算')+b('bcNext',!m.over?'留牌与换装':j.campaign&&j.stage<3&&(m.winner!==1||j.jobDone||j.hp>1)?'前往下一站':'查看总成绩','gold'))),null,true);
 }
 function wrap(j){
  const won=j.campaign?j.champion:j.match.winner===0;
  panel('cupEnd',j.campaign?(won?'王庭夺冠':j.hp?'挑战结束':'战舰返航'):'试赛结束',block(
   subtitle(title(j.deck)+'　'+board(j),'共 '+j.history.reduce((n,x)=>n+x[3],0)+' 盘　·　胜 '+j.wins+' 场')+
   j.history.map(([foe,a,d,n,job],i)=>'<div class="cupHead"><b>'+(j.campaign?C.stops[i]:'单场试赛')+'</b><strong>'+score([a,d])+'</strong><span>'+title(foe)+(job?(i===2?' · 王庭勋章':' · 悬赏完成'):'')+'</span></div>').join('')+
   note(j.campaign?'剩余耐久 '+j.hp+' / 3　·　'+(won?'赢下最终决战。':j.hp?'赢下最后一站即可夺冠。':'耐久已耗尽。'):'可用相同牌序改试另一张棋盘，双方仍会按新局面决策。')+
   actions(b('home','返回练习','light')+b('bcAgain','调整赛制')+(!j.campaign?b('bcCompare','同种子换成 '+(j.four?'3×6':'4×5'),'gold'):b('bcRetry','再来一次','gold')))),null,true);
 }
 function info(j){
  panel('cupInfo','赛况与轮换',block(head(j,j.match)+bounty(j)+note('先得两胜结束。打满三盘按胜盘数比较，同胜场判平。输家下一盘先手，平局交换先手。')+note('轮休王牌打出后缺席下一盘，燃魂王牌打出后本场退场。最多留一张剩余手牌，下盘起手仍是四张。')+actions(b('close','继续','gold'))));
 }
 function handle(key,i,j){
  switch(key){
   case 'bcEntry':return entry();
   case 'bcMode':spec.campaign=!!i;break;
   case 'bcBoard':spec.four=!!i;break;
   case 'bcHero':spec.deck=i;spec.route=0;break;
   case 'bcFoe':spec.foe=i;break;
   case 'bcRoute':spec.route=i;break;
   case 'bcReset':spec.seed=12;break;
   case 'bcSeed':spec.seed=rand();break;
   case 'bcGo':return confirmLeave(()=>activate(C.begin({...spec,seed:spec.campaign?rand():spec.seed})));
   case 'bcLoad':return resume();
   case 'bcRead':{
    let saved;
    try{saved=C.unpack(document.getElementById('checkpoint').value.trim())}catch(e){document.getElementById('problem').textContent=e.message;return}
    return confirmLeave(()=>activate(saved));
   }
   case 'bcMark':C.mark(j,i);return port(j);
   case 'bcJob':if(C.signJob(j))shop();return;
   case 'bcSave':panel('save','保留试炼到站码',note('下次从三局两胜入口输入此码，回到本站选遭遇之前。关闭页面不会自动保存。')+
    '<textarea id="mycode" readonly spellcheck="false"></textarea>'+actions(b('toPort','返回')+b('copy','复制','gold')),()=>port(j));
    document.getElementById('mycode').value=C.pack(j);return;
   case 'bcCore':j.plan.core=i;return prep(j);
   case 'bcSub':j.plan.sub=i;return prep(j);
   case 'bcBurn':j.plan.burn=!!i;return prep(j);
   case 'bcKeep':j.hold=i;return prep(j);
   case 'bcDock':return dock();
   case 'bcPrep':return prep(j);
   case 'bcStance':j.stance=i;if(j.match)j.match.teams[0].stance=i;return prep(j);
   case 'bcRoster':return roster(j);
   case 'bcInfo':return info(j);
   case 'bcHand':case 'bcAuto':
    if(!j.match)C.start(j,j.plan);
    return play(C.round(j,j.hold??-1),key==='bcAuto');
   case 'bcNext':
    if(!j.match.over){j.hold=S.autoKeep(j.match,0);return prep(j)}
    C.settle(j);j.hold=-1;
    return j.over?wrap(j):port(j);
   case 'bcLeave':return panel('cupLeave','退出本次试炼？',note('退出后只能用之前保留的到站码重新开始该站。')+actions(b('bcReturn','继续试炼')+b('home','确认退出','gold')),null,true);
   case 'bcReturn':return j.campaign&&!j.market.route?port(j):prep(j);
   case 'bcRetry':return activate(C.begin({deck:j.deck,four:j.four,campaign:true,route:j.route,seed:rand()}));
   case 'bcAgain':home();return entry();
   case 'bcCompare':spec={deck:j.deck,foe:j.foe,route:j.route,campaign:false,four:!j.four,seed:j.seed};return activate(C.begin(spec));
  }
  entry();
 }
 return {handle,port,prep,result,entry};
};
})(globalThis);
