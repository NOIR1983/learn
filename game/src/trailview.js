// Expedition controller. All merchandise and encounter outcomes come from ArcRoad.
(function(root){
'use strict';
const D=root.ArcRoad, F=root.ArcForge, L=root.ArcTrail, B=root.ArcRules.trail3, S=root.ArcTrailSeries;
root.ArcTrailView=({button:b,idx,portrait,icon,pattern,choices,panel,stances,rand,begin,play,exercise,home,confirmLeave,coin,internal=false})=>{
 const preferred=[3,0,1];
 let opt={deck:0,route:internal?0:preferred[0],seed:rand(),longBoss:true,four:true};
 let focus=0,out=-1,part=-1,bookTab=0,backTo=null,warning='';
 const names=['风帆海峡','琉璃群岛','星坠王庭'];
 const stopName=j=>j.four&&!j.pair?root.ArcDistrict.regions[j.chapter-1]:'';
 const line=(j,i)=> (j.four?['上','中上','中下','下']:['上','中','下'])[i];
 const pos=(j,k)=>line(j,Math.floor(k/2))+'路'+(k%2?'前':'后')+'槽';
 const type=id=>['普通','精良','英雄'][B.tier(id)];
 const cName=id=>B.cards[id]?.name||'无';
 const group=(ids,fn)=>ids.map(fn).join('');
 const buttons=t=>'<div class="actions">'+t+'</div>';
 const row=t=>'<div class="row tight">'+t+'</div>';
 const small=t=>'<small>'+t+'</small>';
 const note=t=>t?'<p class="note">'+t+'</p>':'';
 const lineTitle=(x,y='')=>'<div class="cupLine"><strong>'+x+'</strong>'+small(y)+'</div>';
 const btn=(key,t,i,chosen=false,disabled=false,cls='choice')=>b('tr'+key,t,cls+(chosen?' chosen':''),idx(i)+(disabled?' disabled':'')+' aria-pressed="'+!!chosen+'"');
 const shape=rig=>rig.length===8?'4×5':'3×6';
 const help=t=>'<div class="cupRule">'+t+'</div>';
 const glyph=(symbol)=>'<span class="trailIcon">'+icon(symbol)+'</span>';
 const rank=(id)=>'<em class="rank rank'+B.tier(id)+'">'+type(id)+'</em>';
 const talentText=ids=>ids.length?group(ids.map(id=>F.talents[id]),x=>'<span class="trailGem" title="'+x.desc+'">'+x.name+'</span>'):'<small>暂无专长</small>';
 function talentList(ids){
  return ids.length?'<div class="trailTraits">'+group(ids.map(i=>F.talents[i]),x=>'<div><strong>'+x.name+'</strong>'+small(x.desc)+'</div>')+'</div>':'';
 }
 const hero=d=>B.decks[d].leader;
 function detail(id,deck=-1){
  const c=B.cards[id];if(!c)return '';
  const merc=id<3&&deck>=0&&id!==deck;
  return '<div class="cupDesc">'+pattern(c)+'<p>'+rank(id)+'　<em>'+c.name+' · '+c.power+'</em>　'+c.desc+(merc?'　副英雄 · '+B.mercenaries[id].desc:'')+'</p></div>';
 }
 const page=(key,title,t,back=null,open=false)=>panel(key==='Round'?'finish':'tr'+key,title,'<section class="cupView trail">'+t+'</section>',back,!back&&!open);
 function hud(j){
  return '<div class="trailHud">'+portrait(j.deck)+'<b>'+hero(j.deck)+(j.four?' · '+wayName(j):'')+'</b><div>'+talentText(j.talents)+'</div><span class="ice">耐久 '+j.hp+' / 4</span><em>'+j.gold+' 金</em></div>';
 }
 const mode=j=>(j.four?'4×5':'3×6')+' · 章末'+(j.longBoss?'三局两胜':'单盘');
 const H=root.ArcDoctrine;
 const way=(deck,route)=>H.routes[deck]?.[route];
 const partDesc=(x,four)=>four&&(x.fourText||x.relayText)||x.desc;
 const wayName=j=>way(j.deck,j.route).name;
 const foeWay=(j,f)=>j.four&&f===j.boss?way(f.deck,L.guardStyle(j)):null;
 const replyRule='后援 · 第 6 手，后手打出的牌和与它连阵的友军各 +3。';
 const showWay=(x,prefix='')=>x?'<div class="wayNote"><strong>'+prefix+x.name+'</strong><span>'+x.desc+'</span></div>':'';
 const K=root.ArcHarbor;
 const drills=[
  {seed:100108,first:1,foe:1,rig:0,name:'截断浮桥'},
  {seed:100109,first:0,foe:3,rig:1,name:'霜门伏击'},
  {seed:100111,first:0,foe:1,rig:2,name:'双翼回声'}
 ];
 let labSeed=100109,opener=0,enemyIndex=3,layout=1,arrangement=K.presets[1].rig,labHistory=[];
 const foeName=n=>D.routes[K.foes[n][0]][K.foes[n][1]].name;
 function ports(rig){
  return [0,1,2,3].map(y=>({y,targets:rig.slice(y*2,y*2+2)==='XX'?
     [y-1,y+1].map(z=>F.slot(rig,z*2+1)).filter(n=>n>=0):[]}));
 }
 function flowMap(j,spent=0){
  if(!j.four||j.deck!==1||j.route!==3||j.pair)return '';
  const ready=ports(j.rig),slots=ready.filter(o=>j.rig.slice(o.y*2,o.y*2+2)==='XX');
  return '<div class="portMap">'+group(ready,({y,targets})=>{
   const open=slots.some(o=>o.y===y),done=(spent&(1<<y))>0;
   const names=targets.map(k=>F.parts[F.id(j.rig[k])].name);
   return '<div class="'+(done?'used':names.length?'feeds':open?'idle':'')+'"><b>'+line(j,y)+'路</b>'+
    small(done?'已导流':open?(names.length?'→ '+names.join('、'):'空路 · 无接收者'):
     [y*2,y*2+1].filter(k=>F.slot(j.rig,k)===k).map(k=>F.parts[F.id(j.rig[k])].name).join(' / '))+'</div>';
  })+'</div>'+note(!slots.length?'没有空路。全线都能充能，本盘不能触发空路突袭或导流。':
    '第 5 手起，落在空路给邻路前槽各充 1，大件也可接收。每条空路一次，有接收者才消耗。中轴突袭另计。');
 }
 function labPage(){
  const {j}=K.exercise(labSeed,opener,enemyIndex,arrangement),foe=j.enemy;
  const prefs='<div class="trailTrack labRow">'+group(drills,(x,i)=>btn('Scenario',x.name+small('牌序 '+x.seed),i,labSeed===x.seed&&opener===x.first&&enemyIndex===x.foe,false,'tile'))+'</div>';
  const display='<div class="grid labCards">'+group(K.presets,(x,i)=>btn('Loadout','<div><strong>'+x.name+'</strong>'+small(x.tip)+
     '<span class="labSlots">'+group([0,1,2,3],y=>'<i class="'+(x.rig.slice(y*2,y*2+2)==='XX'?'channel':'')+'">'+(x.rig.slice(y*2,y*2+2)==='XX'?'空':'◆ ◆')+'</i>')+'</span></div>',i,arrangement===x.rig,false,'tile'))+'</div>';
  const open=layout===1?row('留空路线 '+group([0,1,2,3],y=>btn('Empty',line(j,y),y,arrangement.slice(y*2,y*2+2)==='XX'))):'';
  const samples=group(labHistory.filter(x=>x.seed===labSeed&&x.opener===opener&&x.enemyIndex===enemyIndex).slice(0,3),x=>
    '<div class="compareRow"><span>'+x.name+' · '+x.mode+'</span><b>'+x.total.join(' ∶ ')+'</b><span>单手最高 +'+x.peak+'</span>'+
     b('trRecall','还原阵列','light',idx(labHistory.indexOf(x)))+'</div>');
  page('Lab','星港试阵　·　同一副牌，三种摆法',lineTitle('精选对局','只换装备即可同序再战，不消耗远征资源')+prefs+
   lineTitle('星港佣兵','免费起装 ＋ 同批 27 金装备，卸下不返金')+display+open+flowMap(j)+
   '<div class="trailForecast">'+portrait(foe.deck)+'<div><strong>'+foe.name+'</strong>'+small(rigText(foe.rig))+'</div>'+b('trLabDock','自由改装','outline')+'</div>'+
   row(group(K.foes,(_,n)=>btn('Rival',foeName(n),n,n===enemyIndex))+'　'+choices('trFirst',['我方先手','对方先手'],opener))+
   samples+buttons(b('trLabExit','返回远征','light')+b('trWing','一手夺三格','outline')+b('trShuffle','换牌序 · '+labSeed,'light')+b('trLabAuto','自动对战')+b('trLabPlay','亲自出战','gold')));
 }
 function labResult(j,log,total,assisted){
  const moves=log.filter(e=>!e.p&&!e.a.pass),peak=Math.max(0,...moves.map(x=>x.gain));
  const name=K.presets.find(x=>x.rig===j.rig)?.name||'自选阵列';
  const mode=j.auto?'自动':assisted?'手动＋托管':'手动';
  if(!j.wing&&!j.listed){
   labHistory.unshift({name,opener:j.first,seed:j.seed,enemyIndex:j.rival,total,peak,mode,rig:j.rig});
   labHistory=labHistory.slice(0,18);j.listed=true;
  }
  const actions=moves.flatMap(e=>e.events),power=actions.filter(x=>x.type==='port').length;
  const rows=log.map((e,i)=>({i,e,raid:e.events.some(x=>x.type==='land'&&x.text.includes('星港佣兵')),flow:e.events.filter(x=>x.type==='port'),n:e.events.filter(x=>x.type==='fire').length})).filter(x=>!x.e.p&&(x.raid||x.flow.length||x.n>=3||x.e.gain===peak));
  page('Round','星港试阵　·　'+(total[0]===total[1]?'平局':total[0]>total[1]?'取胜':'落败'),
   '<div class="result"><div class="duel"><span class="ice">'+total[0]+'</span><i>∶</i><span class="fire">'+total[1]+'</span></div></div>'+
   lineTitle(name+'　/　'+mode, '单手最高 +'+peak+'　导流 '+power+' 电　点火 '+actions.filter(e=>e.type==='fire').length+' 次')+
   group(rows,({i,e,raid,flow,n})=>'<div class="wayNote"><strong>第 '+(i+1)+' 手　'+cName(e.id)+'　+'+e.gain+'</strong><span>'+(raid?'空路突袭　':'')+(flow.length?'导流 → '+flow.map(x=>F.parts[x.part].name).join('、')+'　':'')+'点火 '+n+' 件</span></div>')+
   note(j.wing?'风翼试炼使用特定装备与前六手。':'换一套阵列再打，双方起手、牌序和先手保持一致。精选案例不代表整体强度。')+
   buttons(b('log','逐手复盘','light')+b('board','查看终局')+b('trLabExit','返回远征','light')+b('trLab',j.wing?'返回试阵':'同序换阵','gold')));
 }
 function labAction(key,i,j){
  switch(key){
   case 'trLab':return labPage();
   case 'trWing':{
    const run=()=>{
     const {j:next,cfg}=K.exercise(101405,0,1,'GIXX4365');
     next.rig=cfg.rigs[0]='GI60XX45';next.owned=F.members(next.rig);
     next.wing=true;cfg.wing=[[0,10],[0,14],[1,6],[0,19],[0,16],[3,8]];
     exercise(next,cfg,false);
    };
    return j?.lab?run():confirmLeave(run);
   }
   case 'trLabExit':if(j?.lab)home();return entry();
   case 'trLabAuto':case 'trLabPlay':{
    const run=()=>{const {j:next,cfg}=K.exercise(labSeed,opener,enemyIndex,arrangement);next.auto=key==='trLabAuto';exercise(next,cfg,next.auto)};
    return j?.lab?run():confirmLeave(run);
   }
   case 'trScenario':{const d=drills[i];labSeed=d.seed;opener=d.first;enemyIndex=d.foe;layout=d.rig;arrangement=K.presets[layout].rig;break}
   case 'trRecall':arrangement=labHistory[i].rig;layout=K.presets.findIndex(x=>x.rig===arrangement);break;
   case 'trRival':enemyIndex=i;break;
   case 'trFirst':opener=i;break;
   case 'trShuffle':labSeed=Math.max(1,rand()%100000000);break;
   case 'trLoadout':layout=i;arrangement=K.presets[i].rig;break;
   case 'trEmpty':{const a=['GI','43','65'];a.splice(i,0,'XX');arrangement=a.join('');break}
   case 'trLabDock':labEdit=K.exercise(labSeed,opener,enemyIndex,arrangement).j;part=-1;return dock(labEdit);
   case 'trLabDone':arrangement=labEdit.rig;labEdit=null;layout=K.presets.findIndex(x=>x.rig===arrangement);return labPage();
  }
  return labPage();
 }
 let labEdit=null;
 function service(j){
  const list=K.available(j),view=K.peek(j);
  if(!view||!list.length)return '';
  const risk=j.phase==='event';
  return '<div class="contractBar"><div><strong>'+(risk?'险途打捞':view.service)+'</strong>'+small(risk?'可以放弃路费，换取接力装置或大型装置。':'本店专属交易 · 成交后离店，装置入库，不可回收。')+'</div>'+
   b('trTerms',risk?'查看打捞方案':'查看交易','outline')+'</div>';
 }
 let payWith=-1;
 function terms(j){
  const opts=K.available(j),v=K.peek(j),risk=j.phase==='event';
  const turnIn=[...new Set(opts.filter(x=>x.give>=0).map(x=>x.give))];
  if(!turnIn.includes(payWith))payWith=-1;
  const trade=turnIn.length?lineTitle('用一件已购装置抵价','交出的装置移除，无法再回收')+
   row(btn('Collateral','付全款',-1,payWith<0)+group(turnIn,id=>btn('Collateral',F.parts[id].name,id,id===payWith))):'';
  const list=opts.map((o,i)=>({...o,i})).filter(o=>o.give===payWith);
  const bundles=[...new Set(list.map(o=>o.items.join('/')))];
  const cards=group(bundles,ref=>{
   const picks=list.filter(o=>o.items.join('/')===ref);
   return '<article>'+group(picks[0].items,id=>{
    const a=F.parts[id];
    return '<h3>'+a.name+small(a.size+' 格 · '+a.need+' 充能')+'</h3>'+small(partDesc(a,true));
   })+'<div class="contractPick">'+group(picks,o=>{
    const effect=(o.hp?'　−1 耐久':'')+(o.heal?'　+'+o.heal+' 耐久':'');
    return btn('Deal',o.title+'　'+o.cost+' 金'+effect+(o.why?small(o.why):''),o.i,false,!o.ok,'tile');
   })+'</div></article>';
  });
  page('Terms',risk?'险途打捞　·　择一取回':j.shop.name+'　·　'+v.service,hud(j)+
   note(risk?'打捞一件，放弃其余奖励和 2 金路费。':
    '成交后离店，领取 2 金路费。')+
   trade+'<div class="tradeGrid">'+cards+'</div>'+help('装置入库，不可回收。')+
   buttons(b('trBack',risk?'返回奇遇':'返回商店','light')),()=>go(j));
 }
 function drops(j){
  const picks=D.salvageOptions(j);
  if(!picks.length)return '';
  return lineTitle('拆下野怪装备','只取一件 · 入库，不可出售 · '+(D.huntCredit(j)?'放弃招募和转型券':'放弃招募'))+
   '<div class="salvageGrid">'+group(picks,x=>btn('Salvage','<div><strong>'+x.name+'　·　'+x.cost+' 金</strong>'+
    small(F.parts[x.id].size+' 格 · '+F.parts[x.id].need+' 充能　'+partDesc(F.parts[x.id],true))+
    small((x.ok?'':'金币不足')+(x.unlock?'　解除同名锁货，不退锁货费':''))+'</div>',x.id,false,!x.ok,'tile'))+'</div>';
 }
 function installation(j,item){
  if(!j.four||!item||item.type!=='part')return '';
  const k=D.vacancy(j.rig,item.id);
  if(k<0)return note('没有合适的空槽，买入后只放库存。');
  return note('购入并上阵 → '+(F.parts[item.id].size===2?line(j,k>>1)+'路双槽':pos(j,k)));
 }
 // New expeditions can lead with the real hunt. A preview is never the active journey.
 const kitLines=[
  ['两件装备同时发动，抢占空的魔晶。','夺地攒旗，让边路的普通牌变强。','攻入敌阵，强化守在魔晶上的友军。','两人同列隔一路，搭桥占住中间空格。'],
  ['两件装备一起发动，换路续上共鸣。','发动星潮，让弱小的普通牌追赶强者。','连通多路，扶起各路最弱的普通牌。','在没有装备的一路出牌，给邻路送电。'],
  ['削弱这一路，波及邻路最强的敌人。','在落后的一路出牌，夺走敌军战力。','削弱多人攒印，集火敌方英雄。','装备发动后，下一手去邻路干扰敌人。']
 ];
 function leadPreview(){
  const j=L.start(opt);
  if(!D.firstHunt(j))throw Error('无法准备首战');
  return j;
 }
 function embark(){
  const d=opt.deck,foe=leadPreview().enemy;
  const portraits=group(B.decks,(x,i)=>btn('Hero',
   '<span class="captainArt">'+portrait(i)+'</span>'+
   '<span class="captainSeal">'+icon(['spear','moon','shield'][i])+'</span>'+
   '<span class="captainName">'+hero(i)+'</span>',
   i,i===d,false,'captain'));
  const tools=b('trLoad',icon('log')+'恢复行程','navItem')+b('trBook',icon('cards')+'图鉴','navItem')+
   b('trSettings',icon('compass')+'航程设置','navItem');
  const kit=b('trKit','<span>起装</span>'+way(d,opt.route).name+'<i>更换　›</i>','kitSelect');
  const mark='<span class="voyageBrand">'+icon('crest')+'星铸战线</span>';
  const content='<div class="embark"><div class="embarkNav">'+mark+'<div>'+tools+'</div></div>'+
   '<div class="embarkCenter"><div class="embarkTitle"><span>选择主将</span></div>'+
   '<div class="captains">'+portraits+'</div>'+kit+
   '<div class="departBar">'+
    b('trScout',glyph('beast')+'<span><strong>首战　'+foe.name+'　›</strong><small>胜得 3 金和战利品　·　败损 1 耐久</small></span>','scoutFirst')+
    '<div>'+b('trGo','先整备','outline')+b('trRush',icon('sword')+'直接迎战','gold')+'</div></div></div></div>';
  panel('trEntry','群岛远征　·　四路争锋',content);
  document.querySelector('.captain.chosen').focus({preventScroll:true});
 }
 function settings(){
  page('Settings','航程设置',
   lineTitle('四路战场　4 × 5','三章 · 每章四站 · 狩猎单盘')+
   row(choices('trLength',['章末单盘','章末三局两胜'],+opt.longBoss))+
   lineTitle('航图 '+opt.seed,'首猎 · '+leadPreview().enemy.name)+
   row(b('trReroll',icon('shuffle')+'换航图','outline'))+
   help('直接迎战会把狩猎提前，战后再去第一站。先整备可以先去商店、拜访导师或探索奇遇。两种走法每章都只有四站。')+
   buttons(b('trEntry','返回','gold')),entry);
 }
 function kits(){
  const d=opt.deck,s=opt.route,main=B.decks[d],me=L.start(opt);
  const cards=group(D.routes[d],(x,i)=>btn('Route','<strong>'+x.name+'</strong>'+small(kitLines[d][i]),i,i===s,false,'kitOption'));
  const gear=F.members(me.rig).map(i=>'<p><b>'+F.parts[i].name+'</b>　'+partDesc(F.parts[i],true)+'</p>').join('');
  page('Kit',hero(d)+'　·　起装',
   '<div class="kitGrid">'+cards+'</div>'+
   lineTitle(way(d,s).name,'第 5 手起生效　·　第二章可转型一次')+
   help(way(d,s).desc+'<br><b>领袖技　'+main.skill+'</b>　'+main.skillDesc)+
   '<details class="voyageFold"><summary>装备　'+rigText(me.rig)+'</summary>'+gear+note(replyRule)+'</details>'+
   buttons(b('trRoster','查看牌组')+b('trEntry','返回','gold')),entry);
 }
 function entry(){
  if(!internal&&opt.four)return embark();
  const d=opt.deck,kit=D.routes[d][opt.route];
  const title=opt.four?'群岛远征　·　四路争锋':'旧版演练　·　三路远征';
  const body='<div class="cupLine routeHeader"><div><strong>'+(opt.four?'4 × 5　四路战场':'3 × 6　旧版规则')+'</strong>'+small('三章航路　/　每章四个路口　/　野怪单盘')+'</div><div>'+choices('trLength',['章末单盘','章末三局两胜'],+opt.longBoss)+'</div></div>'+
   '<div class="grid">'+group(B.decks,(x,i)=>btn('Hero',portrait(i)+'<div><h3>'+x.leader+'</h3>'+small(x.name+' · '+x.skill)+'</div>',i,i===d,false,'tile'))+'</div>'+
   lineTitle('选择起始流派',opt.four?'第 5 手起生效　·　第二章可转型一次':'仅改变阵容与初装')+
   '<div class="trailRoutes">'+group(D.routes[d],(x,i)=>btn('Route','<div><strong>'+x.name+'</strong>'+small(opt.four?way(d,i).desc:x.desc)+'</div>',i,i===opt.route,false,'tile'))+'</div>'+
   help('<b>初装</b>　'+rigText(kit.rig+(opt.four?'XX':''))+'<br><b>领袖</b>　'+B.decks[d].skill+' · '+B.decks[d].skillDesc+
   (opt.four?'<br><b>后援</b>　第 6 手，后手的新牌与连阵友军各 +3。':''))+
   row(b('trLoad','恢复行程','light')+b('trBook','查看图鉴')+b('trReroll','换航图 · '+opt.seed,'light')+b('trGo','启航','gold'))+
   (internal?'<div class="routeAux">'+(opt.four?b('trLab','星港试阵 · 三套配装','outline'):'')+b('trCompare','双盘试玩','light')+b('trBoard',opt.four?'旧版三路演练':'返回四路主线','light',idx(opt.four?0:1))+'</div>':'');
  panel('trEntry',title,'<section class="cupView trail">'+body+'</section>');
 }
 const P=root.ArcPlaytest,feedback=[];
 let course=0,orderFirst=!!(rand()%2);
 function compare(){
  const skills=P.mentors(opt);
  const cards=group(skills,(id,i)=>btn('Course','<h3>'+F.talents[id].name+'</h3>'+small(F.talents[id].desc),i,i===course,false,'tile vertical'));
  const preview=P.next(P.session(opt,skills[course],orderFirst));
  const shape1=shape(preview.rig),shape2=preview.four?'3×6':'4×5';
  page('Duel','双盘试玩　·　'+shape1+' → '+shape2,
   note(hero(opt.deck)+' · '+D.routes[opt.deck][opt.route].name+'　对战　'+preview.enemy.name+'　／　航图 '+opt.seed)+
   help('亲自打两盘，再选喜欢的棋盘。两盘用相同阵容、牌序、先手。关闭流派与后援，四路多出的两槽留空。两盘成绩独立，试玩结果不会写入远征。')+
   lineTitle('为两盘选同一门专长','首站导师')+'<div class="trailFork">'+cards+'</div>'+
   note('同一页面可轮流体验，每次提交后交换先试的棋盘。结果仅在本页临时保留，刷新前可复制汇总。')+
   buttons(b('close','返回','light')+(feedback.length?b('trSurvey','查看汇总'):'')+b('trPairGo','开始第一盘','gold')),entry);
 }
 function pairStart(j){
  const cfg=L.setup(j);
  page('Duel','第 '+(j.pairIndex+1)+' 盘　·　'+shape(j.rig),
   lineTitle(hero(j.deck)+'　对战　'+j.enemy.name,cfg.first?'对方先手':'我方先手')+
   note('我方　'+rigText(j.rig))+flowMap(j)+talentList(j.talents)+note('对方　'+rigText(j.enemy.rig))+
   help('点选手牌和蓝色阵地出牌。前四手只能在己方两列落子。第五手起可发动一次领袖技。各路领先者加 6 分，最后比总分。')+
   buttons(b('trPairAbort','退出试玩','light')+b('trList','我的队伍')+b('trPairPlay','亲自出战','gold')));
 }
 function pairEnd(j){
  const p=j.pair;
  if(p.submitted)return thanks();
  const body='<div class="trailFork">'+group(p.games,(g,i)=>'<div class="cupRule">'+lineTitle('第 '+(i+1)+' 盘 · '+g.board+'　'+(g.total[0]>g.total[1]?'胜利':g.total[0]===g.total[1]?'平局':'落败'),g.total.join(' ∶ '))+
    note('我方落牌 '+g.plays+' 次　被封跳过 '+g.locked+' 手　最高单手 +'+g.best)+'</div>')+'</div>';
  if(p.games.length===1)return page('Round','第一盘结束',body+note('第二盘换到 '+(j.four?'3×6':'4×5')+'，起手和对手不变。')+
   buttons(b('log','逐手复盘','light')+b('trPairNext','准备第二盘','gold')));
  const ready=p.answers.every(a=>a>=0);
  page('Round','两盘结束　·　你的选择',body+
   group(P.questions,(q,i)=>'<div class="cupLine testVote"><strong>'+q+'</strong><div>'+group(P.choices,(label,k)=>btn('Vote',label,i*4+k,p.answers[i]===k))+'</div></div>')+
   note('记录你的选择和两盘的局内数据，无需填写姓名。结果仅留在本页。')+
   buttons(b('trPassVote','不记录，回练习','light')+b('log','复盘第二盘')+b('trRecord','记下这份选择','gold',ready?'':'disabled')));
 }
 function thanks(){
  page('Thanks','已记录本次选择',note('本页共收集 '+feedback.length+' 份。下一位将从另一种棋盘开始。刷新页面会清空记录。')+
   buttons(b('home','返回练习','light')+b('trSurvey','查看汇总')+b('trOther','下一位试玩','gold')));
 }
 function totals(back){
  page('Stats','双盘试玩　·　本页汇总',note('各题单独计票。明细中的四个选择依次对应再玩、封路、组合和反打。')+
   '<textarea id="mycode" class="pairReport" readonly spellcheck="false"></textarea>'+
   buttons(b('close','返回')+b('copy','复制汇总','gold')),back);
  document.getElementById('mycode').value=P.summary(feedback);
 }
 function rigText(rig){
  const j={four:rig.length===8};
  const parts=Array.from({length:rig.length/2},(_,i)=>{
   const s=rig.slice(i*2,i*2+2);
   if(s==='XX')return '';
   const v=c=>F.parts[F.id(c)]?.name||'空';
   return line(j,i)+' · '+(s[0]===s[1]?v(s[0]):v(s[0])+' → '+v(s[1]));
  });
  return parts.filter(Boolean).join('　')||'空阵';
 }
 let bookFour=true;
 let bookPage=0,search='',trigger=-1,effect=-1;
 function resetBook(){search='';trigger=effect=-1;bookPage=0}
 function filters(all){
  const first=new Map(),second=new Map();
  for(const x of all){
   if(x.condition==null)continue;
   const [a,b]=x.name.split('·');
   first.set(x.condition,a+' · '+F.labels.conditions[x.condition]);
   second.set(x.effect,b+' · '+((bookFour&&bookTab===1&&F.labels.relayEffects[x.effect])||(bookTab===1?F.labels.equipmentEffects:F.labels.talentEffects)[x.effect]));
  }
  const dropdown=(id,title,pool,choice)=>'<select class="trFilter" id="tr'+id+'" aria-label="'+title+'"><option value="-1">'+title+'</option>'+
   [...pool].map(([k,label])=>'<option value="'+k+'"'+(choice===k?' selected':'')+'>'+label+'</option>').join('')+'</select>';
  return row(dropdown('Trigger','全部触发条件',new Map([[-2,'首批 24 项'],...first]),trigger)+dropdown('Effect','全部效果',second,effect));
 }
 const U=root.ArcSupply;
 function sourcesFor(id,x){
  const names=(who)=>who.slice(0,3).map(m=>m.name).join('、')+(who.length>3?' 等':'');
  if(bookTab===0&&id<3)return '各商店的副英雄栏';
  if(bookTab===0||bookTab===1){
   const card=bookTab===0;
   const from=D.merchants.filter(m=>card?m.cards.includes(id):m.parts.includes(id)&&
    (m.style!==4||x.size===2)&&(m.style!==5||x.size===1));
   if(!card&&bookFour){
    const company=B.cards.filter(c=>D.companion(c.id)===id);
    if(company.length)return '可随'+names(company)+'在商店购入';
   }
   return from.length?'可留意 '+names(from):'可从通用货架随机遇到';
  }
  if(bookTab===2){
   const teachers=D.trainers.filter(t=>t.skills.includes(id));
   return teachers.length?'主授 '+names(teachers):'可从通用课程随机学到';
  }
  return '';
 }
 function book(){
  const sources=[B.cards,F.parts,F.talents,U.items,bookFour?D.events.map(e=>e.four||e):D.events,D.monsters,D.merchants,D.trainers].map(x=>x||[]);
  const tabs=['卡牌','装备','技能','道具','事件','野怪','商人','导师'];
  const all=sources[bookTab],limit=12;
  const list=all.map((x,id)=>({x,id})).filter(({x,id})=>{
   if(trigger===-2?x.condition!=null:trigger!==-1&&x.condition!==trigger)return false;
   if(effect!==-1&&x.effect!==effect)return false;
   const body=[x.name,partDesc(x,bookFour),(x.special||bookFour&&x.fourText)?'特制':'',x.family,...(x.options||[]).map(o=>o.name+' '+o.desc),bookTab===0?type(id):''].join(' ');
   return !search||body.includes(search)||String(id+1)===search;
  });
  const pages=Math.max(1,Math.ceil(list.length/limit));bookPage=Math.max(0,Math.min(pages-1,bookPage));
  const tag=t=>'<span class="trailN">'+t+'</span>';
  const tray=group(list.slice(bookPage*limit,bookPage*limit+limit),({x,id})=>{
   const card=bookTab===0,mob=bookTab===5;
   const meta=card?rank(id)+' · '+x.power:bookTab===1?((x.special||bookFour&&x.fourText)?'<em>特制</em> · ':'')+x.size+'格 · '+x.need+'充能 · '+x.cost+'金':bookTab===3?x.family:'';
   const body=bookTab===4&&x.options?x.options.map(o=>o.name+' '+o.desc).join('　/　'):mob?x.desc+'　'+rigText(x.rig):partDesc(x,bookFour);
   const from=sourcesFor(id,x);
   return '<article>'+(card||mob?portrait(card?id:x.deck):glyph(['','prism','path','ring','map','sword','coin','flag'][bookTab]))+
    '<div><strong>'+x.name+'</strong>　'+meta+tag(id+1)+small(body+(card&&id<3?'　副英雄 · '+B.mercenaries[id].desc:''))+(from?'<small class="trailSource">'+from+'</small>':'')+'</div>'+(card?pattern(x):'')+'</article>';
  });
  page('Book',(bookFour?'四路':'三路')+'远征图鉴','<div class="bookTabs">'+choices('trTab',tabs.map((t,i)=>t+' '+sources[i].length),bookTab)+'</div>'+
   ((bookTab===1||bookTab===2)?filters(all):'')+
   '<div class="row tight"><input type="search" id="trSearch" maxlength="32" aria-label="搜索图鉴" placeholder="名称、效果或序号">'+b('trFind','查找','outline')+b('trClear','清空','light')+'<small>共 '+list.length+' 项</small>'+
    b('trPrev','‹ 上页','light',bookPage===0?'disabled':'')+'　'+(bookPage+1)+' / '+pages+'　'+b('trNextPage','下页 ›','light',bookPage===pages-1?'disabled':'')+'</div>'+
   (tray?'<div class="trailBook">'+tray+'</div>':note('无匹配条目。'))+
   note('计入不同触发与效果的组合版本。货架和授课随机抽取，所列来源不保证每次出现。'),backTo);
  const input=document.getElementById('trSearch');input.value=search;
  const t=document.getElementById('trTrigger'),f=document.getElementById('trEffect');
  if(t&&f){
   const update=()=>{search=input.value.trim();bookPage=0;book()};
   t.onchange=()=>{trigger=+t.value;if(trigger===-2)effect=-1;update()};
   f.onchange=()=>{effect=+f.value;if(effect!==-1&&trigger===-2)trigger=-1;update()};
  }
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();search=input.value.trim();bookPage=0;book()}};
 }
 const stocked=j=>j.stocked===j.chapter*10+Math.floor(j.step/2);
 function cargoPanel(j){
  const open=j.phase==='path',full=j.cargo.length===3;
  const section=open&&!stocked(j)?lineTitle('沿途补给 · 三选一','每章前半段、后半段各可领取一次。背包最多三件。')+
   '<div class="grid">'+group(U.offers(j),id=>{
    const x=U.items[id];return btn('Take',glyph('ring')+'<h3>'+x.name+'</h3>'+small(x.desc)+'<em>'+(full?'背包已满':'免费领取')+'</em>',id,false,full,'tile vertical');
   })+'</div>':'';
  page('Cargo','行囊　·　'+j.cargo.length+' / 3',hud(j)+section+
    lineTitle('随身道具',open?'每盘限一件。':'每盘限选一件。开战即消耗，满足条件时生效一次。')+
    (j.cargo.length?'<div class="trailTraits">'+group(j.cargo,id=>{
     const x=U.items[id];return '<div><strong>'+x.name+'</strong>'+small(x.desc)+row(open?btn('Discard','丢弃',id):btn('Equip',j.supply===id?'取消携带':'本盘携带',id,j.supply===id))+'</div>';
    })+'</div>':note('行囊为空。回到路口后可以领取补给。'))+
    buttons(b('trBack',open?'返回航路':'返回备战','gold')));
 }
 function cargoLine(j){
  if(!j.cargo.length)return '';
  return row('<strong>本盘道具</strong>'+group(j.cargo,id=>btn('Equip',U.items[id].name,id,j.supply===id))+b('trCargo','查看效果','light'))+
    (j.supply>=0?note(U.items[j.supply].desc+' 开战即消耗。'):'');
 }
 let nextRoute=-1,intake=-1,depart=-1;
 function pivot(j){
  const all=D.pivots(j),p=all.find(q=>q.route===nextRoute);
  if(!p)return path(j);
  const list=ids=>ids.map(n=>F.parts[n].name).join('、')||'无';
  const loseCard=j.locked?.type==='card'&&j.locked.id===intake;
  const ready=p.ok&&(intake<0||depart>=0);
  const opts='<div class="grid pivotOffers">'+group(all,q=>btn('Branch','<div><strong>'+q.name+'　'+q.cost+' 金</strong>'+
   small(way(j.deck,q.route).desc)+'</div>',q.route,q.route===nextRoute,false,'tile'))+'</div>';
  const kit='<div class="pivotKit"><div>'+small('交还原初装')+'<strong>'+list(p.remove)+'</strong></div><div>'+small('接收新初装')+
   '<strong>'+list(p.add)+'</strong></div><div>'+small('转型价格')+'<strong>'+p.cost+' 金'+(p.ok?'':' · 金币不足')+'</strong></div></div>';
  const more=[p.bind.length?'已购的'+list(p.bind)+'将成为初装，不再可售。':'',
    p.stow.length?list(p.stow)+' 移回库存。':'',p.unlock||loseCard?'重合的锁货会解除，锁货费不退。':''].filter(Boolean);
  const exchange=p.cards.length?lineTitle('随队招募 · 可选一人','需换出一张非英雄牌')+
   row(btn('Intake','保留原队',-1,intake===-1)+group(p.cards,id=>btn('Intake',cName(id),id,intake===id)))+
   (intake<0?'':detail(intake,j.deck)+lineTitle('选择离队者',depart<0?'尚未选择':cName(depart))+
    '<div class="squad">'+group(p.outs,id=>btn('Depart',portrait(id)+'<span>'+cName(id)+' · '+B.cards[id].power+'</span>',id,id===depart,false,'tile'))+'</div>'+
    (depart<0?'':detail(depart,j.deck))):'';
  page('Pivot','转型　·　'+wayName(j)+' → '+p.name,hud(j)+
   note('第二章仅一次，不消耗路口。保留已学专长、主副英雄和其他装备。')+
   opts+kit+help('转型后　'+rigText(p.rig)+'<br>自动战术　'+stances[p.stance])+
   (more.length?'<p class="fire">'+more.join(' ')+'</p>':'')+exchange+
   buttons(b('close','保持原流派','light')+b('trPivotGo','确认转入'+p.name+' · '+p.cost+' 金','gold',ready?'':'disabled')),()=>path(j));
 }
 function chapterChoice(j){
  if(!j.four||j.chapter!==2)return '';
  const credit=j.discount?'转型券 · 本章转型价 1 金。':'可在任一路口改走另一流派。';
  const can=D.pivots(j).length>0;
  return '<div class="pivotCall"><div><strong>'+wayName(j)+'</strong>　'+(can?credit:'本趟已转型')+'</div>'+
    (can?b('trPivot','预览转型','outline'):'')+'</div>';
 }
 function path(j){
  const map='<div class="trailTrack">'+group(names,(n,i)=>'<div class="'+(i===j.chapter-1?'lit':'')+'">'+(i+1)+'　'+n+(stopName(j)&&i===j.chapter-1?' · '+stopName(j):'')+'<span>'+Array.from({length:4},(_,k)=>'<i class="'+(i<j.chapter-1||i===j.chapter-1&&k<j.step?'past':i===j.chapter-1&&k===j.step?'now':'')+'"></i>').join('')+'</span></div>')+'</div>';
  const symbols={shop:'coin',hunt:'sword',mentor:'path',event:'gem',escort:'flag',trade:'coin',smith:'prism'};
  const view=K.peek(j);
  const plain=!internal&&j.four;
  const labels={shop:'逛商店',hunt:'狩猎',mentor:'学专长',event:'探奇遇'};
  const fork=group(j.choices,(x,i)=>btn('Pick',(x.enemy?portrait(x.enemy.deck):glyph(symbols[x.type]||'map'))+'<h3>'+x.name+'</h3>'+small(x.desc)+(x.enemy?small(rigText(x.enemy.rig)):view&&x.type==='shop'?small('专属交易 · '+view.service+'　'+K.termsAtPath(j)):view?.risk&&x.type==='event'?small('可冒险打捞 · 接力件或大型件'):'')+'<b>'+(plain?labels[x.type]:'选择此路')+'　›</b>',i,false,false,'tile vertical'));
  page('Path',names[j.chapter-1]+'　·　第 '+(j.step+1)+' / 4 个路口',hud(j)+(window.ArcItinerary(j)||map)+chapterChoice(j)+
   note(j.message)+
   '<div class="trailFork">'+fork+'</div>'+
   (plain?'<details class="voyageFold"><summary>章末对手　'+j.boss.name+'</summary>':'')+
   '<div class="trailForecast">'+portrait(j.boss.deck)+'<div><strong>章末 · '+j.boss.name+'</strong>　'+j.boss.desc+(j.four?'　'+way(j.boss.deck,L.guardStyle(j)).name:'')+small(rigText(j.boss.rig))+'</div>'+b('trBoss','侦察')+'</div>'+(plain?'</details>':'')+
   buttons(b('trQuit','退出','light')+b('trSave','保留行程码')+b('trCargo',!stocked(j)&&j.cargo.length<3?'领取补给':'行囊 · '+j.cargo.length,!stocked(j)&&j.cargo.length<3?'gold':'outline')+b('trBook','图鉴','light')+b('trList','队伍')+b('trDock','改装','gold'))+
   note((plain?'':mode(j)+'　·　航图 '+j.seed+'　·　')+'路口补给 2 金，狩猎除外。关页前请手动保留行程码。'));
 }
 function squad(j,enemy=false,back=null){
  const t=enemy?(L.route(j)?j.enemy:j.boss):j;
  const p=+enemy,m=j.match;
  const ids=m?.rest[p]?t.roster.map(id=>id===m.teams[p].core?m.teams[p].sub:id):t.roster;
  page('List',(enemy?t.name:hero(t.deck))+'　·　阵容',
   (enemy&&j.firstHunt==='battle'?help('首战后回到原路口，商店、导师和奇遇仍可三选一。'+D.huntTip(j)):'')+
   note('领袖技 · '+B.decks[t.deck].skillDesc)+
   (j.four&&!j.pair?showWay(enemy?foeWay(j,t):way(j.deck,j.route)):'')+help(rigText(t.rig))+talentList(t.talents)+
   '<div class="trailBook">'+group(ids,id=>'<article>'+portrait(id)+'<div><strong>'+cName(id)+'　'+B.cards[id].power+'</strong>　'+rank(id)+small(B.cards[id].desc+(id<3&&id!==t.deck?'　'+B.mercenaries[id].desc:''))+'</div>'+pattern(B.cards[id])+'</article>')+'</div>',back||(()=>go(j)));
 }
 function dock(j){
  const a=F.parts[part];
  const index=j.rig.indexOf(F.code(part));
  const links=a&&j.four&&index>=0?F.targets(j.rig,index):[];
  const bottle=j.four&&index>=0&&part===610;
  const relayName=k=>pos(j,k)+' · '+F.parts[F.id(j.rig[k])].name;
  const routes=bottle?[[0,3],[3,5]].map(([y,k])=>{
   const target=F.slot(j.rig,k);
   return line(j,y)+'路落牌 → '+(target<0||target===index?'无目标':relayName(target));
  }).join('　/　'):'';
  const signal=bottle?'<div class="wayNote"><strong>点燃</strong><span>'+routes+'</span></div>':links.length?'<div class="wayNote"><strong>可能带动</strong><span>'+links.map(relayName).join('　/　')+'</span></div>':a&&j.four&&index>=0&&a.relayText?note('当前接力范围内没有装置。'):'';
  const slots=Array.from({length:j.rig.length},(_,k)=>{
   const id=F.id(j.rig[k]),x=F.parts[id];
   if(x&&F.slot(j.rig,k)!==k)return '';
   return (k%2===0?'<b>'+line(j,k/2)+'路</b>':'')+btn('Put',x?x.name+' · '+x.need+' 充能':'＋ 放入',k,x&&part===id,false,'tile'+(x?.size===2?' wide':'')+(links.includes(k)?' conducts':''));
  });
  page('Dock','装备布阵　·　'+shape(j.rig),(j.lab?lineTitle('星港试阵','库存固定 · 不影响远征'):hud(j))+note('先选一件装备，再选落槽。挤出的装备自动回库存。变动阵列后需重选公开约战。')+
   '<div class="rigBoard"><span></span><span>后槽</span><span>前槽</span>'+slots.join('')+'</div>'+flowMap(j)+
   '<div class="bag">'+group(j.owned,id=>btn('Gear',F.parts[id].name+' · '+(j.rig.includes(F.code(id))?'已装':'库存'),id,part===id,false,'tile'))+'</div>'+
   help(a?'<strong>'+a.name+' · '+a.size+' 格 · '+a.need+' 充能</strong>　'+partDesc(a,j.four):'后槽夺地或踩魔晶额外充能。后槽点火会带动前槽。大型装置占满整路。')+signal+
   buttons(b('trRemove','卸下','outline',a&&j.rig.includes(F.code(part))?'':'disabled')+b(j.lab?'trLabDone':'trBack','完成改装','gold')));
 }
 function selectOut(j,id){
  const merc=B.mercenary(j.deck,j.roster);
  const fixed=id<3&&merc>=0;
  return lineTitle('选择离队卡牌',fixed?'只能替换已有副英雄':'保持十二张牌，主将不能换出')+
   '<div class="squad">'+group(j.roster,i=>btn('Out',portrait(i)+'<span>'+cName(i)+' · '+B.cards[i].power+'</span>',i,i===out,i===j.deck||fixed&&i!==merc,'tile'))+'</div>'+
   (out>=0?detail(out,j.deck):'');
 }
 // Normal recruitment shows exactly one trade, without the shop actions or
 // salvage controls. A market click never commits a party change.
 function kitInfo(kit){
  if(!kit)return '';
  const gear=F.parts[kit.id];
  return '<div class="recruitKit">'+glyph('prism')+'<div><strong>'+gear.name+'</strong>　'+
   '<span>1 格 · '+gear.need+' 充能 · 另购入库 '+gear.cost+' 金</span>'+small(partDesc(gear,true))+'</div></div>';
 }
 function recruit(j){
  const loot=j.phase==='loot';
  const id=loot?j.loot[focus]:j.shop.offers[focus].id;
  const kit=D.armament(j,focus),price=loot?0:j.shop.offers[focus].cost;
  const merc=B.mercenary(j.deck,j.roster);
  const fixed=id<3&&merc>=0;
  const card=(n,role)=>'<article class="recruitCard"><span class="direction">'+role+'</span>'+
   (n<0?'':portrait(n)+'<div><strong>'+cName(n)+'</strong>　'+rank(n)+' · '+B.cards[n].power+
    small(B.cards[n].desc+(n<3&&n!==j.deck?'　'+B.mercenaries[n].desc:''))+'</div>'+pattern(B.cards[n]))+'</article>';
  const picks=group(j.roster,n=>btn('Out',portrait(n)+'<div><strong>'+cName(n)+'</strong>'+small(rank(n)+' · '+B.cards[n].power)+'</div>'+
   pattern(B.cards[n]),n,n===out,n===j.deck||fixed&&n!==merc,'tile'));
  const label=loot?'招入队员':(kit?'单独招募':'换入')+' · '+price+' 金';
  const confirm=b(loot?'trClaim':'trBuy',label,'gold',out>=0&&j.gold>=price?'':'disabled');
  const both=kit?b('trArmed','招募并购装 · '+kit.cost+' 金','outline',out>=0&&kit.ok?'':'disabled'):'';
  page('Hire','招募队员',hud(j)+'<div class="rosterSwap">'+card(id,'入队')+card(out,out<0?'待换出':'离队')+'</div>'+
   kitInfo(kit)+lineTitle('选择换出队员',fixed?'替换原副英雄':'')+
   '<div class="squad recruitsGrid">'+picks+'</div>'+
   buttons(b('close','返回','light')+both+confirm),()=>{focusOffer(j,focus);market(j)});
 }
 let recruiting=false;
 function focusOffer(j,i=0){
  recruiting=internal;
  const stock=j.shop?.offers||[];
  focus=i;
  const id=j.phase==='loot'?j.loot[focus]:stock[focus]?.type==='card'?stock[focus].id:-1;
  out=id>=0&&id<3?B.mercenary(j.deck,j.roster):-1;
 }
 let shelf=0;
 function custom(j){
  const slots=j.shop.offers.map((v,i)=>({...v,i})).filter(x=>x.type==='part'&&!x.locked);
  const chosen=j.shop.offers[shelf];
  if(!slots.some(x=>x.i===shelf)||D.orderCost(j)<0)return market(j);
  const seen=new Set();
  const rows=group(D.sources(j),(s,i)=>{
   const offer=F.parts[D.preview(j,s.type,s.id)];
   if(!offer||seen.has(offer.id))return '';
   seen.add(offer.id);
   const ok=D.canOrder(j,shelf,s.type,s.id);
   const line=(s.type==='talent'?'专长':'上阵')+' · '+s.name+'　→　'+s.trigger;
   return '<article class="orderItem"><div>'+small(line)+'<strong>'+offer.name+'　'+offer.cost+' 金 · '+offer.size+' 格</strong>'+
    small(partDesc(offer,j.four))+'</div>'+btn('Order','<span>调货 · 2 金</span>',i,false,!ok,'outline')+'</article>';
  });
  page('Order','定向调货　·　'+j.shop.name,hud(j)+
   help('每店限一次。撤下一件未锁定的装置，按阵中装备或专长定向调货。调货花 2 金，买入另付。换货位不会改变报价。')+
   lineTitle('撤下哪件货物？','只换商店货物，不消耗自己的装备')+
   row(group(slots,x=>btn('Shelf',F.parts[x.id].name,x.i,x.i===shelf)))+
   lineTitle('可调入的装置','将替换 '+F.parts[chosen.id].name)+
   note((j.chapter===3&&j.step===3||j.locked?'当前无法再锁货。':'可付 1 金锁到下店。')+'未锁定的货物会随刷新消失。')+
   '<div class="orderRack">'+rows+'</div>'+buttons(b('close','返回商店','light')),()=>market(j));
 }
 function market(j){
  const loot=j.phase==='loot',m=j.shop;
  const offers=loot?j.loot.map(id=>({type:'card',cost:0,id})):m.offers;
  const item=offers[focus],isCard=item?.type==='card',sel=item?.id;
  const tray=group(offers,(x,i)=>{
   const card=x.type==='card',obj=card?B.cards[x.id]:F.parts[x.id];
   const gear=D.armament(j,i);
   return btn('Offer',(card?portrait(x.id):glyph('prism'))+'<div><strong>'+obj.name+'</strong>'+small((card?type(x.id):obj.size+'格装置')+'　'+(loot?(j.enemy?'战利品':'可招募'):x.cost+' 金')+(x.locked?' · 锁定':x.ordered?' · 调入':x.counter?' · 特供':''))+(gear?'<span class="armMark">'+F.parts[gear.id].name+'</span>':'')+'</div>',i,i===focus,false,'tile');
  });
  const cost=loot?-1:D.refreshCost(j);
  const detailBox=!item?note(loot?'没有可招募的新队员，可改选拆装。':'本批货物已售完。'):isCard?detail(sel,j.deck)+(recruiting?selectOut(j,sel):''):help('<strong>'+F.parts[sel].name+'　·　'+F.parts[sel].need+' 充能</strong>　'+partDesc(F.parts[sel],j.four));
  const kit=D.armament(j,focus);
  const info=kit?'<details class="offerKit"><summary>随行装备　'+F.parts[kit.id].name+'　·　另购 '+F.parts[kit.id].cost+' 金</summary>'+
   small(partDesc(F.parts[kit.id],true))+'</details>':'';
  const warehouse=item&&!isCard&&j.four&&D.vacancy(j.rig,sel)>=0?b('trStash','只入库 · '+item.cost+' 金','outline',item.cost>j.gold?'disabled':''):'';
  const buy=isCard&&!recruiting?
   b('trRecruit',loot?'选择换出队员':'招募 · '+item.cost+' 金','gold',item.cost>j.gold?'disabled':''):
   item?b(loot?'trClaim':'trBuy',loot?'招入队员':isCard?'换入 · '+item.cost+' 金':(warehouse?'买入并上阵':'购入')+' · '+item.cost+' 金','gold',item.cost>j.gold||isCard&&out<0?'disabled':''):'';
  const controls=loot?'':(D.orderCost(j)>=0?b('trCustom','定向调货','outline'):'')+b('trTrade','回收装备','light')+b('trDock','改装')+b('trRefresh','刷新 · 1 金','outline',cost<0||j.gold<cost?'disabled':'')+
    (item?b('trLock','锁到下店 · 1 金','outline',j.gold<1||item.locked||j.locked||j.chapter===3&&j.step===3?'disabled':''):'');
  page('Sale',loot?(j.enemy?'狩猎战利品':'入队邀请'):m.name,hud(j)+window.ArcMarketArt(j)+note(warning||j.message||(!loot&&m.desc))+
   '<div class="trailShelf">'+tray+'</div>'+detailBox+info+installation(j,item)+(loot?(j.enemy?drops(j):''):service(j))+buttons(b('trLeave',loot?(D.huntCredit(j)?'转型券 · 本章转型价 1 金':'放弃战利品'):'离开商店','light')+controls+warehouse+(internal&&kit?b('trArmed','招募并购装 · '+kit.cost+' 金','outline',out>=0&&kit.ok?'':'disabled'):'')+buy));
 }
 function sell(j){
  page('Sell','回收装备',hud(j)+note('按实付价格折半回收。初装与赠品不可出售。')+
   '<div class="grid">'+group(j.owned,id=>btn('Sell','<div><strong>'+F.parts[id].name+' · '+D.refund(j,id)+' 金</strong>'+small(partDesc(F.parts[id],j.four))+'</div>',id,false,!D.refund(j,id),'tile'))+'</div>'+buttons(b('trBack','返回商店','gold')));
 }
 function choice(j){
  const mentor=j.phase==='mentor',full=j.talents.length>=3;
  const nodes=mentor?j.skills.map(id=>({...F.talents[id],id})):j.options.map((x,i)=>({...x,id:i}));
  page('Node',mentor?(j.storyName||'旅团导师')+'　·　学习专长':(j.storyName||'沿途奇遇'),hud(j)+note(warning||j.message||'')+
    '<div class="trailFork">'+group(nodes,x=>btn(mentor?'Learn':'Event',glyph(mentor?'path':'crystal')+'<h3>'+x.name+'</h3>'+small(x.desc)+'<b>'+(mentor?'学习':'选择')+'　›</b>',x.id,false,x.ok===false||!!x.disabled||x.enabled===false||mentor&&full&&out<0,'tile vertical'))+'</div>'+
    (mentor&&full?lineTitle('先选一项要遗忘的专长','最多掌握三项')+row(group(j.talents,id=>btn('Forget',F.talents[id].name,id,id===out))):'')+(!mentor?service(j):'')+talentList(j.talents)+buttons(b('trLeave','跳过','light')));
 }
 const shortList=(key,ids,selected)=>'<div class="cupPicks">'+group(ids,id=>btn(key,id<0?'不留牌':portrait(id)+'<span>'+cName(id)+small('战力 '+B.cards[id].power)+'</span>',id,id===selected,false,'tile'))+'</div>';
 function wagerText(j,p,v){
  if(!v)return '';
  const id=F.id((p?j.enemy.rig:j.rig)[v.slot]);
  return (p?'对方':'我方')+'明约 · '+cName(v.card)+' × '+pos(j,v.slot)+'「'+F.parts[id].name+'」　'+F.vowText[p?j.enemy.deck:j.deck];
 }
 const past=m=>m?'<div class="cupGames">'+group([0,1,2],i=>{
  const x=m.history[i];
  return '<div class="'+(x?x.winner===0?'ice':x.winner===1?'fire':'':m.history.length===i&&!m.over?'ahead':'')+'">'+small('第 '+(i+1)+' 盘')+'<b>'+(x?x.total.join(' ∶ '):m.history.length===i&&!m.over?(m.first?'对方':'我方')+'先手':'—')+'</b></div>';
 })+'</div>':'';
 function keepPanel(j){
  const m=j.match,id=j.hold,t=m.teams[0],vs=L.pledge(j,1).vow;
  const status=m.rest[0]?cName(t.core)+(t.burn?'已燃尽':'轮休')+'，'+cName(t.sub)+'替补':t.core<0?'全员常备':cName(t.core)+'可用';
  const ids=m.choices[0],slots=L.slots(j.rig);
  const bind=L.canPledge(j,id)&&slots.length;
  return past(m)+lineTitle('下盘留牌　·　'+status,'占用一张起手位　·　替补不能留')+
   (ids.length?shortList('Keep',ids.concat(-1),id)+detail(id,j.deck):note('没有可保留的手牌，本盘正常抽四张。'))+
   (bind?row('<b>约战</b>'+btn('Bind','暗留',-1,j.bind===-1)+group(slots,k=>btn('Bind',pos(j,k)+' · '+F.parts[F.id(j.rig[k])].name,k,k===j.bind)))+
   note('明约会公开这张牌。第 5 手起，在同路打出且该装置已有电并于当手点火，'+F.vowText[j.deck]):
   note('保留普通牌可公开约战，绑定一件需要至少 2 点充能的装置。'))+
   (vs?help(wagerText(j,1,vs)):'');
 }
 function prep(j){
  const m=j.match,e=j.enemy,series=L.series(j);
  if(!internal&&j.four&&j.phase==='hunt'){
   const tactics='<details class="voyageFold"><summary>布阵情报　·　自动战术</summary>'+
    note(D.huntTip(j))+note('敌阵　'+rigText(e.rig))+talentList(e.talents)+note('我方　'+rigText(j.rig))+
    showWay(way(j.deck,j.route),'我方 · ')+note(replyRule)+row(choices('trStyle',stances,j.stance))+'</details>';
   return page('Prep','狩猎　·　'+e.name,hud(j)+
    '<div class="trailForecast">'+portrait(e.deck)+'<div><strong>'+hero(e.deck)+'</strong>　'+e.desc+
     small('胜得 3 金　·　败损 1 耐久')+'</div>'+b('trBoss','对方阵容')+'</div>'+
    cargoLine(j)+tactics+buttons(b('trQuit','退出','light')+b('trList','我的队伍')+b('trDock','装备布阵')+
     b('trAuto','自动打本盘')+b('trPlay','亲自出战','gold')));
  }
  const p=L.plan(j),cs=L.candidates(j);
  const tweak=p.core<0?note('队伍无副英雄和精良牌，十二张牌全员常备。'):
   lineTitle('王牌 · '+cName(p.core),p.core<3?'副英雄担任王牌':'挑选一张精良牌担任王牌')+
   (cs.cores.length>1?shortList('Core',cs.cores,p.core):'')+detail(p.core,j.deck)+
   row(choices('trBurn',['打出后轮休一盘','燃魂 +6 · 打出后本场退场'],+p.burn))+
   lineTitle('临时替补','只在本场王牌无法出战时补入牌组')+shortList('Sub',cs.subs,p.sub)+detail(p.sub,j.deck);
  page('Prep',(j.phase==='hunt'?'狩猎 · ':('第 '+j.chapter+' 章 · '))+e.name+'　'+(m?m.wins.join(' ∶ '):series?'三局两胜':'单盘'),hud(j)+
   '<div class="trailForecast">'+portrait(e.deck)+'<div><strong>'+hero(e.deck)+'</strong>　'+e.desc+small('敌阵　'+rigText(e.rig))+'</div>'+b('trBoss','对方阵容')+'</div>'+
   (j.four?showWay(way(j.deck,j.route),'我方 · ')+showWay(foeWay(j,e),'对手 · ')+note(replyRule):'')+
   (series?(m?keepPanel(j):tweak):talentList(e.talents)+note(j.phase==='hunt'?'取胜后可以招募掉落的队员。失利损失 1 耐久。':'单盘决胜。双方阵地和装置重新开始。'))+
   note('我方　'+rigText(j.rig))+
   cargoLine(j)+row('自动战术 '+choices('trStyle',stances,j.stance))+
   buttons(b('trQuit','退出','light')+b('trList','我的队伍')+b('trDock','装备布阵')+b('trAuto','自动打本盘')+b('trPlay','亲自出战','gold')));
 }
 function info(j,cfg,current){
  const foe=j.enemy;
  page('Info','战场情报　·　'+foe.name,(L.series(j)?past(j.match):'')+
   group([j,foe],(x,p)=>lineTitle(p?'对方 · '+hero(x.deck):'我方 · '+hero(x.deck),rigText(x.rig))+
     showWay(way(x.deck,cfg.styles?.[p]))+talentList(x.talents)+note(wagerText(j,p,cfg.vows[p])))+
   flowMap(j,current?.ports?.[0]||0)+(cfg.styles?note(replyRule):'')+note(cfg.supplies[0]>=0?'本盘道具 · '+U.items[cfg.supplies[0]].name+'　'+U.items[cfg.supplies[0]].desc:'')+help('每条领先路线 +6 分。前四手只能在本方两列布局。公开约战需第 5 手起，同路已有电的指定装置在出牌时点火。')+
   buttons(b('close','继续','gold')),null,true);
 }
 function result(j,log,assisted){
  if(j.pair){if(j.pair.games.length===j.pairIndex)P.note(j,log);return pairEnd(j)}
  const m=j.match,x=m.history.at(-1),score=x.total;
  const best=Math.max(0,...log.filter(x=>x.p===0).map(x=>x.gain));
  const vows=log.filter(x=>x.events.some(e=>e.type==='vow')).map(x=>(x.p?'敌方':'我方')+' · '+cName(x.id));
  const win=p=>p===-1?'战平':p?'落败':'取胜';
  const stake=!m.over?'下一盘由'+(m.first?'对方':'我方')+'先手，可调整装备和留牌。':m.winner===1?'损失 1 耐久。':m.winner!==0?'耐久不变。':j.phase==='hunt'?'狩猎成功，挑选战利品。':j.chapter===3?'拿下最终决战。':'突破守关，进入下一章。';
  page('Round','对阵'+j.enemy.name+'　·　我方'+(m.over?'本场'+win(m.winner):'本盘'+win(x.winner)),(L.series(j)?past(m):'')+
    (j.four?window.ArcDebrief({j,log,assisted,stake,score,best,vows,portrait}):'<div class="result"><div class="duel"><span class="ice">'+score[0]+'</span><i>∶</i><span class="fire">'+score[1]+'</span></div><p>我方单手最高 <em>+'+best+'</em>　'+(vows.length?'约战生效　'+vows.join('、'):'')+'</p>'+note((assisted?'已由战术收尾。':'')+stake)+'</div>')+
    buttons(b('log','逐手复盘','light')+b('board','查看终局')+b('rtMy',j.four?'从我方首手试算':'换一手试算')+b('trNext',m.over?'继续行程':'留牌与改装','gold')));
 }
 function end(j){
  const outcome=j.champion?'王庭夺冠':j.hp?'挑战结束':'耐久耗尽';
  const tally=group(j.history,x=>'<div class="trailForecast">'+portrait(x.deck)+'<div><strong>'+names[x.chapter-1]+'</strong>'+small(hero(x.deck))+'</div><b class="'+(x.won?'ice':'fire')+'">'+(x.won===null?'平局':x.won?'胜利':'落败')+'</b></div>');
  page('End',outcome+'　·　'+mode(j),hud(j)+tally+talentList(j.talents)+
   help('收官流派　'+(j.pivotFrom===undefined?'':way(j.deck,j.pivotFrom).name+' → ')+wayName(j)+'<br>收官装备　'+rigText(j.rig)+'<br>航图 '+j.seed+'　·　同航图复试保留起始流派。更换棋盘后，阵列和后续选择仍可变化。')+
   buttons((internal?b('home','返回','light'):'')+b('trAgain','重选流派')+(internal?b('trFlip',j.four?'旧版三路演练':'转到四路主线','light')+b('trToggle',j.longBoss?'改试章末单盘':'改试章末三局两胜'):'')+b('trRetry','新航图','gold')));
 }
 function go(j){
  if(j.pair)return pairStart(j);
  if(j.phase==='path')return path(j);
  if(j.phase==='end')return end(j);
  if(L.route(j))return prep(j);
  if(j.phase==='shop'||j.phase==='loot')return market(j);
  choice(j);
 }
 function advance(j){
  warning='';part=-1;out=-1;
  if(j.phase==='shop'||j.phase==='loot')focusOffer(j);
  return go(j);
 }
 function handle(key,i,j,cfg,current){
  warning='';
  if(/^tr(Lab|Wing|Recall|Rival|First|Loadout|Empty|Shuffle|Scenario)/.test(key))return labAction(key,i,j);
  if(labEdit&&['trPut','trGear','trRemove'].includes(key))j=labEdit;
  switch(key){
   case 'trCompare':course=0;return compare();
   case 'trCourse':course=i;return compare();
   case 'trPairGo':return confirmLeave(()=>begin(P.next(P.session(opt,P.mentors(opt)[course],orderFirst))));
   case 'trPairPlay':return play(L.setup(j),false);
   case 'trPairNext':return begin(P.next(j.pair));
   case 'trPairAbort':return page('PairAbort','退出双盘试玩？',note('本次还没有提交的选择会丢失。')+buttons(b('close','继续试玩')+b('home','退出','gold')),()=>pairStart(j));
   case 'trVote':j.pair.answers[i>>2]=i%4;return pairEnd(j);
   case 'trRecord':
    feedback.push(P.submit(j.pair));orderFirst=!j.pair.fourFirst;return thanks();
   case 'trOther':
    opt={...opt,...j.pair.settings};course=P.mentors(opt).indexOf(j.pair.talent);home();return compare();
   case 'trPassVote':return home();
   case 'trSurvey':return totals(document.querySelector('[data-ui="trPairGo"]')?compare:thanks);
   case 'trEntry':opt.four=true;return entry();
   case 'trBoard':opt.four=!!i;return entry();
   case 'trLength':opt.longBoss=!!i;return internal?entry():settings();
   case 'trHero':opt.deck=i;opt.route=internal?0:preferred[i];return entry();
   case 'trRoute':opt.route=i;if(!internal)preferred[opt.deck]=i;return internal?entry():kits();
   case 'trReroll':opt.seed=rand();return internal?entry():settings();
   case 'trSettings':return settings();
   case 'trKit':return kits();
   case 'trRoster':return squad(L.start(opt),false,kits);
   case 'trScout':return squad(leadPreview(),true,entry);
   case 'trRush':return confirmLeave(()=>begin(leadPreview(),true));
   case 'trGo':return confirmLeave(()=>begin(L.start(opt)));
   case 'trSave':
    page('Save','保留行程码',lineTitle(mode(j),'航图 '+j.seed)+note('复制并保留此码，在群岛远征中恢复到当前路口。战斗过程中无法存档。')+'<textarea id="mycode" readonly spellcheck="false"></textarea>'+buttons(b('trBack','返回')+b('copy','复制','gold')),()=>path(j));
    document.getElementById('mycode').value=L.pack(j);return;
   case 'trLoad':return page('Load','恢复行程',note('粘贴 TR1 行程码。')+'<textarea spellcheck="false" id="checkpoint"></textarea><p class="fire" id="problem"></p>'+buttons(b('trRestore','恢复','gold')),entry);
   case 'trRestore':{
    let saved;
    try{saved=L.unpack(document.getElementById('checkpoint').value.trim())}catch(e){document.getElementById('problem').textContent=e.message;return}
    return confirmLeave(()=>begin(saved));
   }
   case 'trBook':bookFour=document.querySelector('[data-ui="trGo"]')?opt.four:j.four;bookTab=0;resetBook();backTo=document.querySelector('[data-ui="trGo"]')?entry:()=>path(j);return book();
   case 'trTab':bookTab=i;resetBook();return book();
   case 'trClear':resetBook();return book();
   case 'trFind':search=document.getElementById('trSearch').value.trim();bookPage=0;return book();
   case 'trPrev':bookPage--;return book();
   case 'trNextPage':bookPage++;return book();
   case 'trCargo':return cargoPanel(j);
   case 'trTake':if(U.take(j,i))return path(j);return cargoPanel(j);
   case 'trDiscard':
    return page('Discard','丢弃'+U.items[i].name+'？',note('丢弃后不会返还金币或刷新补给。')+buttons(b('trCargo','保留')+btn('DiscardYes','确认丢弃',i)));
   case 'trDiscardYes':if(j.cargo.includes(i))j.cargo.splice(j.cargo.indexOf(i),1);return cargoPanel(j);
   case 'trEquip':j.supply=j.supply===i?-1:i;return prep(j);
   case 'trQuit':return page('Quit','退出本次远征？',note('退出后仅能用已保留的 TR1 行程码恢复。')+buttons(b('trBack','继续远征')+b('home','退出','gold')));
   case 'trPivot':nextRoute=D.pivots(j)[0]?.route;intake=depart=-1;return pivot(j);
   case 'trBranch':nextRoute=i;intake=depart=-1;return pivot(j);
   case 'trIntake':intake=i;depart=-1;return pivot(j);
   case 'trDepart':depart=i;return pivot(j);
   case 'trPivotGo':if(D.pivot(j,nextRoute,intake,depart)){coin();return advance(j)}return pivot(j);
   case 'trPick':j.storyName=j.choices[i]?.name;if(K.enter(j,i))return advance(j);break;
   case 'trBack':return go(j);
   case 'trDock':part=-1;return dock(j);
   case 'trGear':part=part===i?-1:i;return dock(j);
   case 'trPut':
    if(part<0)part=F.id(j.rig[i]);
    else{j.rig=F.put(j.rig,part,i);part=-1;j.bind=-1}
    return dock(j);
   case 'trRemove':j.rig=F.remove(j.rig,part);j.bind=-1;part=-1;return dock(j);
   case 'trList':return squad(j);
   case 'trBoss':return squad(j,true);
   case 'trCustom':
    shelf=j.shop.offers.findIndex((o,k)=>k===focus&&o.type==='part'&&!o.locked);
    if(shelf===-1)shelf=j.shop.offers.findIndex(o=>o.type==='part'&&!o.locked);
    return custom(j);
   case 'trShelf':shelf=i;return custom(j);
   case 'trOrder':{
    const source=D.sources(j)[i];
    if(!source||!D.order(j,shelf,source.type,source.id))return custom(j);
    coin();focusOffer(j,shelf);warning=F.parts[j.shop.offers[shelf].id].name+' 已到货。已付调货费 2 金，还需购买或锁定。';return market(j);
   }
   case 'trOffer':focusOffer(j,i);return market(j);
   case 'trRecruit':return recruit(j);
   case 'trOut':out=i;return internal?market(j):recruit(j);
   case 'trArmed':{
    const kit=D.armament(j,focus);
    if(!kit||!D.enlistArmed(j,focus,out))break;
    coin();focusOffer(j);
    warning=cName(kit.card)+' 已入队，'+F.parts[kit.id].name+' 已入库。';
    return market(j);
   }
   case 'trClaim':if(D.claim(j,j.loot[focus],out))return advance(j);break;
   case 'trStash':if(D.buy(j,focus,-1,true)){coin();return advance(j)}break;
   case 'trTerms':payWith=-1;return terms(j);
   case 'trCollateral':payWith=i;return terms(j);
   case 'trDeal':if(K.accept(j,i)){coin();return advance(j)}break;
   case 'trSalvage':if(D.salvage(j,i)){coin();return advance(j)}break;
   case 'trBuy':if(D.buy(j,focus,out)){coin();return advance(j)}break;
   case 'trLock':if(D.lock(j,focus))return advance(j);break;
   case 'trRefresh':if(D.refresh(j))return advance(j);break;
   case 'trTrade':return sell(j);
   case 'trSell':if(D.sell(j,i)){coin();return advance(j)}break;
   case 'trLeave':if(D.leave(j))return advance(j);break;
   case 'trForget':out=i;return choice(j);
   case 'trLearn':if(D.learn(j,i,out))return advance(j);break;
   case 'trEvent':if(D.event(j,i))return advance(j);break;
   case 'trSub':j.plan.sub=i;return prep(j);
   case 'trCore':j.plan.core=i;return prep(j);
   case 'trBurn':j.plan.burn=!!i;return prep(j);
   case 'trStyle':{
    j.stance=i;prep(j);
    const detail=document.querySelector('.voyageFold');if(detail)detail.open=true;return;
   }
   case 'trKeep':j.hold=i;j.bind=-1;return prep(j);
   case 'trBind':j.bind=i;return prep(j);
   case 'trAuto':case 'trPlay':return play(L.setup(j),key==='trAuto');
   case 'trNext':if(!j.match.over)return prep(j);L.proceed(j);return advance(j);
   case 'trInfo':return info(j,cfg,current);
   case 'trAgain':case 'trRetry':case 'trFlip':case 'trToggle':
    opt={deck:j.deck,route:j.pivotFrom??j.route,seed:key==='trRetry'?rand():j.seed,four:key==='trFlip'?!j.four:j.four,longBoss:key==='trToggle'?!j.longBoss:j.longBoss};
    if(key==='trAgain'||!internal&&opt.four&&key==='trRetry'){home();opt.four=internal?opt.four:true;if(!internal)preferred[opt.deck]=opt.route;return entry()}
    return begin(L.start(opt));
  }
  warning='暂时无法选择，请检查金币、卡牌和装备。';return go(j);
 }
 return {handle,advance,result,rigText,labResult};
};
})(globalThis);
