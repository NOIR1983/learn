(() => {
'use strict';
const District=window.ArcDistrict;
const internal=window.location.hash==='#review';
document.body.classList.toggle('publicRun',!internal);
const Base = window.ArcRules, AI = window.ArcAI, G = window.ArcGhost, T=window.ArcRig, V=window.ArcVoyage;
let R=Base, tour4=true, caravan=true;
const M=window.ArcMarket, P=window.ArcPairs;
const laneNames=four=>four?['上','中上','中下','下']:['上','中','下'];
const boardName=four=>four?'四路 · 4×5':'三路 · 3×6';
const $ = id => document.getElementById(id);
const labels = ['见习','精锐','大师'], stances = ['突进','蓄势','压制'];
const symbols = {
 crest:'<path d="M32 2l6 17 21-6-6 13-11 5 9 3-17 14-2 14-2-14-17-14 9-3-11-5-6-13 21 6z"/><path d="M32 6v51M6 14l20 14m32-14L38 28M12 25l17 12m23-12L35 37"/><path d="M32 12l9 18-9 16-9-16z" fill="#152938"/><path d="M32 16l5 14-5 11-5-11z" fill="#83e7ff"/>',
 rune:'<circle cx="32" cy="32" r="21"/><path d="M32 3l8 21 21 8-21 8-8 21-8-21-21-8 21-8zM16 16l16 8 16-8-8 16 8 16-16-8-16 8 8-16z"/><path d="M32 23l8 9-8 9-8-9z"/>',
 gem:'<path d="M32 3l19 29-19 29-19-29zM5 31l9-10m45 10-9-10M5 33l9 10m45-10-9 10"/><path d="M32 11l12 21-12 21-12-21z" fill="currentColor" opacity=".9"/><path d="M32 12v40L20 32Z" fill="#fff" opacity=".7"/><path d="M32 32l11 1-11 19z" fill="#142238" opacity=".8"/>',
 crystal:'<path d="M5 39l16 4 11 16 11-16 16-4M22 12l10-9 10 9M32 8l13 16-13 29-13-29z" fill="#6c4eb3"/><path d="M32 9l3 17-3 24-12-26z" fill="#eadfff"/><path d="M20 24l15 2 10-2M9 21v10m-5-5h10m39-11v10m-5-5h10"/>',
 log:'<path d="M5 4H19V20H5Z M8 4V2M16 4V2M8 9H16M8 13H16M8 17H13"/>',
 help:'<path d="M7 8a5 5 0 1 1 8 4l-3 2v1.5M12 19v.4" stroke-width="2.4"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
 full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 close:'<path d="M5 5l14 14M19 5L5 19"/>',
 shuffle:'<path d="M3 12a9 9 0 1 1 2 6M3 4v8h7"/><path d="M12 8v8m-4-4h8"/>',
 deck:'<path d="M5 3h14v14H5zM4 21h16M12 6l3 4-3 4-3-4z"/>',
 cards:'<path d="M9 4H19V20H9ZM6 6L2 7l3 13M12 12h4"/>',
 path:'<path d="M12 2l3.3 6.7L22 12l-6.7 3.3L12 22l-3.3-6.7L2 12l6.7-3.3z"/><path d="M12 7l2 5-2 5-2-5z" fill="currentColor"/>',
 map:'<path d="M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15"/>',
 swap:'<path d="M2 8h19l-5-5M22 16H3l5 5"/>',
 sword:'<path d="M3 21L19 5l2-2-1 6-9 9M4 12l8 8M5 19l-2-2m0-14 5 1 3 4M20 12l-8 8m3-5 6 6"/>',
 coin:'<circle cx="12" cy="12" r="10"/><path d="M12 5l5 7-5 7-5-7z" fill="currentColor"/>',
 boot:'<path d="M11 2h8l-3 10 1 8H3q-2-5 5-6l3-3zM3 5l6 4m-7 0 4 2"/>',
 flag:'<path d="M5 22V3l15 3-4 4 4 3-15-1M3 22h6"/>',
 beast:'<path d="M3 3l6 4h6l6-4-2 9 1 3-8 7-8-7 1-3z"/><path d="M5 12l4 2-1-3m11 1-4 2 1-3m-6 6h4l-2 2z"/>',
 spear:'<path d="M3 21L17 7M14 10l2-6 6-2-2 6-6 2M7 12l5 5"/>',
 bell:'<path d="M12 2v3M4 18h16l-2-3c-1-3 1-10-6-10s-5 7-6 10zM10 21h4"/>',
 ring:'<circle cx="12" cy="14" r="8"/><path d="M6 5l3-3h6l3 3-6 6z" fill="#275473"/>',
 prism:'<path d="M12 2l9 10-9 10-9-10zM12 2v20M3 12h18"/>',
 moon:'<path d="M17 3A10 10 0 1 0 21 17Q8 19 17 3ZM17 9v5m-2-2h5"/>',
 shield:'<path d="M3 5l9-3 9 3-2 11-7 6-7-6zM12 3v18M4 8l8 4 8-4"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="M7 17l3-7 7-3-3 7zM12 1v3m0 16v3"/>'
};
const icon = key => '<svg aria-hidden="true" viewBox="0 0 '+(['crest','gem','crystal','rune'].includes(key)?'64 64':'24 24')+'" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6">'+symbols[key]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
const gearIcon = id => icon(['boot','flag','spear','bell','ring','prism','moon','shield','compass','swap'][id]);
const button = (key,text,cls='outline',attr='')=>'<button data-ui="'+key+'" class="'+cls+'" '+attr+'>'+text+'</button>';
const side = p=>p?'rival':'ally';
const team = p=>p?'对方':'我方';
const cellName = i=>laneNames(R.H===4)[Math.floor(i/R.W)]+(i%R.W+1);
const format = x=>x>0?'+'+x:''+x;
const arr = n=>Array.from({length:n},(_,i)=>i);
const rand = ()=>Math.floor(Math.random()*100000000);
const sample = list=>list[Math.floor(Math.random()*list.length)];
const modal=$('modal');
let state, config, difficulty=0, log=[], selected=-1, armed=false, busy=false, epoch=0, timer, sound=true, audio;
let journey=null, battle='practice', timeline=null, cursor=0, fast=false, focus=-1, checked=[], guide=false;
let onClose=null, screen='', setup, resumeTask=null;
function effect(kind) {
 if (!sound || !window.AudioContext) return;
 try {
  if(!audio) audio=new AudioContext();
  if(audio.state==='suspended') audio.resume().catch(()=>{});
  const t=audio.currentTime, wave=audio.createOscillator(), volume=audio.createGain();
  const [freq,to,duration,level]=({tap:[800,410,.07,.055],land:[170,39,.21,.16],skill:[290,1250,.35,.055],win:[110,520,.63,.052],loss:[180,41,.45,.064],coin:[1410,1720,.17,.04]})[kind];
  wave.type=kind==='land'?'triangle':'sine';
  wave.frequency.setValueAtTime(freq,t);wave.frequency.exponentialRampToValueAtTime(to,t+duration);
  volume.gain.setValueAtTime(.0001,t);volume.gain.exponentialRampToValueAtTime(level,t+.009);
  volume.gain.exponentialRampToValueAtTime(.0001,t+duration);
  wave.connect(volume);volume.connect(audio.destination);wave.start(t);wave.stop(t+duration+.02);
  wave.onended=()=>{wave.disconnect();volume.disconnect()};
 } catch { sound=false; $('sound').innerHTML=icon('mute'); }
}
function notify(str) {
 clearTimeout(timer);$('toast').textContent=str;$('toast').className='show';
 timer=setTimeout(()=>$('toast').className='',1850);
}
function panel(type,title,body,back=null,locked=false) {
 screen=type;onClose=back;
 modal.innerHTML='<div class="titleline"><h2 id="modalTitle">'+title+'</h2>'+
  (locked?'':button('close',icon('close'),'close','aria-label="关闭"'))+'</div>'+body;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;District.sync();
}
function hide() {
 screen='';onClose=null;modal.close();District.sync();
 if(resumeTask){const next=resumeTask;resumeTask=null;next()}
}
function back() {
 if(!modal.querySelector('[data-ui="close"]'))return;
 if(onClose)onClose();else hide();
}
modal.addEventListener('cancel',e=>{e.preventDefault();back()});
function portrait(id,extra='') {
 const {frame,sheet,x,y,top,cut}=window.ArcPortrait(id);
 return '<div class="portrait art'+frame+' '+extra+'" data-face="'+id+'" style="--sheet:var(--'+sheet+');--x:'+x+'%;--y:'+y+'%;--top:'+top+'%;--cut:'+cut+'%"></div>';
}
function pattern(c) {
 return '<span class="pattern" aria-label="金色为起点，蓝色为扩张格">'+arr(9).map(i=>{
  const x=i%3-(c.range.some(([dx])=>dx<0)?1:0),y=Math.floor(i/3)-1;
  return '<i class="'+(x===0&&y===0?'from':c.range.some(p=>p[0]===x&&p[1]===y)?'to':'')+'"></i>';
 }).join('')+'</span>';
}
function lines(text){
 // Prefer a break after a full clause when the two halves fit the hand.
 const parts=text.split(/(?<=[，。；])/);
 if(parts.length>1&&parts.every(s=>s.length<=13)&&parts.filter(Boolean).length<=2){
  return parts.map(s=>'<span>'+s+'</span>').join('');
 }
 return text;
}
function card(id,key='',slot=0,cls='',deck=state.decks[0]) {
 const ranked=(R.H===4||R===Base.series||state.trail)&&(key==='select'||key==='check'||!key);
 const badge=ranked?K.badge(id,deck):'';
 const guest=ranked&&id<3&&id!==deck?R.mercenaries[id]:null;
 if(guest)cls+=' guestCard';
 const role=key==='select'&&config.trail?roadRole(id):key==='select'&&config.cup?cupRole(id):'';
 const c=R.cards[id], content='<span class="inside">'+portrait(id).replace('</div>',badge+role+pattern(c)+'</div>')+
 '<span class="power">'+c.power+'</span><span class="name">'+c.name+'</span><span class="desc '+(c.desc.length>27?'small':'')+'">'+(guest?'<em>'+guest.name+'</em>　'+['夺地强化整片连阵','四张连阵再共鸣','落后路入场，跨路反攻'][id]:key==='select'&&document.body.hasAttribute('data-district')?lines(c.desc):c.desc)+'</span></span>';
 return key?button(key,content,'card '+cls,'data-idx="'+slot+'" aria-label="'+c.name+'，战力'+c.power+'，'+c.desc+'"'):'<div class="card '+cls+'">'+content+'</div>';
}
function gearStrip(items,cls='gear') {
 return '<div class="'+cls+'">'+items.map(id=>button('item',gearIcon(id),'','data-idx="'+id+'" title="'+R.items[id].name+' · '+R.items[id].desc+'" aria-label="'+R.items[id].name+'"')).join('')+'</div>';
}
function inspect(id,info='',parent=null,owner=0) {
 const side=state.decks[owner], merc=(R.H===4||R===Base.series||state.trail)&&id<3&&side!==id?R.mercenaries[id]:null;
 const c=R.cards[id];
 panel('inspect',(merc?'副英雄 · ':'')+c.name,'<div class="inspect">'+card(id,'',0,'large',side)+'<div><h3>战力 '+c.power+'</h3><p>'+c.desc+'</p>'+(merc?'<p><em>'+merc.name+'　</em>'+merc.desc+'</p>':'')+'<hr><p>金色菱形是落点，青色方块是可占领的空格。对手向左展开。</p><p>'+info+'</p></div></div>',parent);
}
function hero(p,score) {
 const d=R.decks[state.decks[p]], used=state.used[p], watch=battle==='auto';
 const label=p?(config.trail?journey.enemy.name:config.cup?'试炼对手':watch?(journey&&journey.local?'本地模拟':'战码对手'):battle==='field'?'遭遇 · '+labels[difficulty]:battle==='manual'?(journey?'本地守关':'战码挑战'):'AI · '+labels[difficulty]):watch?'我的战阵':'我方英雄';
 const strat=window.ArcDoctrine.routes[state.decks[p]]?.[state.styles?.[p]];
 const lanes=state.ports&&state.decks[p]===1&&state.styles[p]===3?[0,1,2,3].filter(y=>state.rigs[p]?.slice(y*2,y*2+2)==='XX'&&!(state.ports[p]&(1<<y))&&[y-1,y+1].some(n=>F.slot(state.rigs[p],2*n+1)>=0)):null;
 const progress=strat?window.ArcDoctrine.status(state.decks[p],state.styles[p],state.marks[p])+(lanes?' · 导流 '+lanes.length:''):'';
 const wild=p&&battle==='field'&&journey?.marketRun?journey.market.monster:null;
 $('hero'+p).dataset.leader=state.decks[p];
 $('hero'+p).innerHTML='<div class="eyebrow">'+(strat?strat.name:wild?'狩猎 · '+labels[difficulty]:label)+'</div><div class="face">'+portrait(wild?wild.face:d.portrait)+'<i class="insignia">'+icon(['spear','compass','shield'][state.decks[p]])+'</i></div><h3 class="heroName">'+(wild?wild.name:d.leader)+'</h3>'+
 (strat?button('trInfo',R.truce(state)?'第 5 手起':progress||'查看流派','styleMark','title="'+strat.desc+'"'):'')+
 '<div class="total" title="总战力 + 每条领先战线 6 分">'+score.total[p]+'</div><div class="tally"><span title="手牌">'+icon('cards')+state.hands[p].length+'</span><span title="牌堆">'+icon('deck')+state.piles[p].length+'</span><span title="可用空地">'+icon('path')+state.land.filter((x,i)=>x===p&&!state.board[i]).length+'</span></div>'+
 button('skill',icon('path')+'<div><strong>'+d.skill+'</strong><small>'+(used?'已施放':R.truce(state)?'第 5 手解锁':p||watch?'领袖技':armed?'已激活 · 再点取消':'点击激活 · 一次')+'</small></div>','ability '+(used?'spent':(!p&&armed?'armed':'')),'data-idx="'+p+'" title="'+d.skillDesc+'"')+gearStrip(state.gear[p])+strip(p);
}
function rowScores(score,previous=null) {
 if(document.body.hasAttribute('data-district')){
  for(const p of [0,1]){
   const total=$('hero'+p).querySelector('.total');
   total.textContent=score.total[p];
   total.classList.toggle('estimate',!!previous);
   if(previous)total.dataset.before=previous.total[p]+' →';else delete total.dataset.before;
   total.setAttribute('aria-label',(previous?'预览总分 ':'总分 ')+score.total[p]);
  }
 }
 for(let p=0;p<2;p++) $('rows'+p).innerHTML=score.rows[p].map((n,i)=>'<span class="'+(n>score.rows[1-p][i]?'winning':'')+
   (n===0?' emptyRow':'')+
   (previous&&n!==previous.rows[p][i]?' projected':'')+
   (previous&&n>score.rows[1-p][i]&&previous.rows[p][i]<=previous.rows[1-p][i]?' flipped':'')+'" '+(n>=100?'style="font-size:calc(2.04 * var(--u))"':'')+'>'+n+'</span>').join('');
}
function unit(u,ghost=false) {
 const caption=u.id>=24||document.body.hasAttribute('data-district');
 const name=caption?'<span class="unitName'+(u.id<24?' onInspect':'')+'">'+Base.trail3.cards[u.id].name+'</span>':'';
 return '<div class="unit '+side(u.owner)+(ghost?' ghost':'')+'">'+portrait(u.id)+name+'<b class="power">'+u.power+'</b></div>';
}
function empty(i){return !state.board[i]&&state.land[i]===0}
function myTurn(){return !busy&&!state.over&&!state.turn&&battle!=='auto'}
function can(s,p){return s.hands[p].length>0&&s.land.some((l,i)=>l===p&&!s.board[i])}
// Only completed effects have endpoints. Trace positions from the combat
// record, never from a second guess at the player's next move.
function traceGear(events,settled=false){
 if(!state.trail||R.H!==4||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const links=[];
 for(const e of events){
  if(e.type!=='fire'||e.fallback)continue;
  const cell=$('c'+e.cell);
  if(e.guide!=null){
   const result=events.find(a=>a.type==='land'&&a.owner===e.owner&&a.text.startsWith(F.parts[e.part].name));
   if(result)links.push([$('c'+e.guide),cell,'#8ce9ff'],[cell,$('c'+result.cell),'#8ce9ff']);
  }
  if(e.donor!=null)links.push([$('c'+e.donor),cell,'#ffbd75']);
  if(e.part===610&&e.relay?.length){
   const socket=k=>document.querySelector('[data-socket="'+e.owner+'-'+k+'"]');
   links.push([socket(e.slot),socket(e.relay[0]),'#d5aeff']);
  }
 }
 if(!links.length)return;
 const frame=$('arena').getBoundingClientRect();
 const center=el=>{
  const b=el.getBoundingClientRect();
  return [b.x-frame.x+b.width/2,b.y-frame.y+b.height/2];
 };
 const paths=links.map(([a,b,color])=>{
  if(!a||!b||!a.clientWidth||!b.clientWidth)return '';
  let [x,y]=center(a),[u,v]=center(b);
  if(document.body.hasAttribute('data-district')){
   if(a.querySelector('.unit'))y+=a.clientHeight*.16;
   if(b.querySelector('.unit'))v+=b.clientHeight*.16;
  }
  if(a.matches('[data-socket]')){
   // Touch the frame so the pulse leaves both names and charges legible.
   const dir=Math.sign(v-y);
   y+=dir*a.clientHeight*.45;v-=dir*b.clientHeight*.45;
  }
  const dx=u-x,dy=v-y;
  const bend=a.matches('[data-socket]')?0:Math.min(.18,frame.height*.066/Math.hypot(dx,dy));
  const d='M '+x+' '+y+' Q '+((x+u)/2-dy*bend)+' '+((y+v)/2+dx*bend)+' '+u+' '+v;
  return '<g style="color:'+color+'"><path d="'+d+'"/><path class="spark" pathLength="100" d="'+d+'"/><circle cx="'+u+'" cy="'+v+'" r="4" fill="currentColor"/></g>';
 }).join('');
 if(paths)$('arena').insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="kitTrail'+(settled?' landed':'')+'" viewBox="0 0 '+frame.width+' '+frame.height+'">'+paths+'</svg>');
}
function paintCells() {
 $('arena').querySelector('.kitTrail')?.remove();
 for(let i=0;i<R.W*R.H;i++){
  const cell=$('c'+i);cell.style.animationDelay='';cell.removeAttribute('title');const u=state.board[i],land=state.land[i], magic=R.CRYSTALS.includes(i);
  cell.className='cell'+(land>=0?' '+side(land)+' owned':'')+(!u&&magic?' mana':'')+(empty(i)&&myTurn()&&selected>=0?' playable':'');
  cell.innerHTML=u?unit(u):'<div class="rune">'+icon(magic?'crystal':land>=0?'gem':'rune')+'</div>'+(magic?'<b>+3</b>':'');
  if(R.truce(state)&&i%R.W>=2&&i%R.W<R.W-2)cell.classList.add('sealed');
  if(!u&&land===0&&R.counterReady(state,i))cell.classList.add('rally');
  const label=cellName(i)+' · '+(u?team(u.owner)+R.cards[u.id].name+' '+u.power+' 战力':(land<0?'中立':team(land))+'空地'+(magic?' · 落牌 +3':''));
  cell.setAttribute('aria-label',label);
 }
 District.decorate(state,R.CRYSTALS);
}
function message(text){$('message').innerHTML=text}
function hint() {
 if(!internal){
  if(state.over)return message('终局');
  if(!myTurn()||battle==='auto')return message('');
  if(armed)return message('<em>'+R.decks[state.decks[0]].skill+'已激活</em>');
  if(selected>=0)return message(R.cards[state.hands[0][selected]].name+(R.truce(state)?'　·　整备中，对敌效果暂停':''));
  if(!can(state,1))return message('对方无处落牌');
  return message(R.truce(state)?'整备':'');
 }
 if(state.over){message('终局  ·  点击战报查看每手得分');return}
 if(battle==='auto'){message('双方按战术自动出牌，战报可逐手复盘');return}
 if(!myTurn())return;
 if(config.wing&&state.moves===6&&myTurn()){
  message('<em>风翼试炼 · 一手夺三格</em>　'+(config.clue?'试试霞翼游侠，落在中下路第 3 格魔晶。':'第 7 手由你接管。哪一手能同时夺取三块敌方空地？'));return
 }
 if(sixDemo&&state.moves===6&&state.hands[0][selected]===9){message('六件连锁 · 用熔炉卫士占中路第 3 格魔晶，点响鸣铃');return}
 if(guide&&lessonValid()&&log.length/2<lesson.length){
  let [id,i,skill]=lesson[log.length/2];
  message('指导  ·  '+(skill?'先激活 <em>星潮</em>，再将 ':'')+'<em>'+R.cards[id].name+'</em> 放在'+['上','中','下'][Math.floor(i/6)]+'路第 '+(i%6+1)+' 格');
  return;
 }
 if(state.reply&&state.moves===5&&selected<0){message('<em>后援</em>　这手新牌和连接到的友军各 +3。');return}
 const d=R.decks[state.decks[0]];
 const pickedHero=selected>=0?state.hands[0][selected]:-1;
 if((R.H===4||R===Base.series||state.trail)&&pickedHero>=0&&pickedHero<3&&pickedHero!==state.decks[0]){
  const m=R.mercenaries[pickedHero];
  message('<em>'+m.name+'</em>　'+(R.truce(state)?'现在只触发普通入场效果。第 5 手起可发动副英雄能力。':m.desc));return
 }
 if(R.truce(state)){message('整备 · 各下两张牌，先铺本方两列。第 5 手开放中轴、对敌效果和领袖技。');return}
 if((R.H===4||R===Base.series||state.trail)&&state.moves===4&&!armed&&selected<0){message('交锋 · 中轴已开放，夺取两枚魔晶，切断敌方落点。');return}
 if(armed){message('<em>'+d.skill+'已激活</em>  ·  '+d.skillDesc);return}
 if(selected>=0){message('<em>'+R.cards[state.hands[0][selected]].name+'</em>  ·  指向蓝色空格预览，点击落牌');return}
 if(!can(state,1)){message('<em>对方无处落牌</em>  ·  你可以连续出牌，争取最高分');return}
 message('选择一张手牌，部署到 <span class="ice">蓝色阵地</span>  ·  相邻友军会连锁共鸣');
}
let previousCommands='';
function paint() {
 focus=-1;
 const score=R.score(state);
 hero(0,score);hero(1,score);rowScores(score);paintCells();
 $('turn').textContent=state.over?'对决结束':battle==='auto'?'战阵对决':busy&&state.turn===0?'战力结算':state.turn?'对手回合':'你的回合';
 $('round').textContent=journey?.lab?'星港试阵 · 第 '+(state.moves+(state.over?0:1))+' 手':config.trail?'第 '+journey.chapter+' 章 · '+(L.series(journey)?journey.match.wins.join('∶')+' · 第 '+config.gameNo+' 盘 · ':'')+'第 '+(state.moves+(state.over?0:1))+' 手':config.cup?'战绩 '+journey.match.wins.join('∶')+' · 第 '+config.gameNo+' 盘 · 第 '+(state.moves+(state.over?0:1))+' 手':(R.H===4?(state.moves<4?'整备':state.moves<8?'交锋':'反击')+' · ':'')+(['auto','field','manual'].includes(battle)&&journey?'远征 '+journey.stage+'/'+(journey.long?7:3)+'  ·  ':battle==='auto'?'战码演武  ·  ':'')+'第 '+(state.moves+(state.over?0:1))+' 手';
 $('hand').innerHTML=state.hands[0].map((id,j)=>card(id,'select',j,selected===j?'selected':'')).join('')||'<span class="note">手牌已用尽</span>';
 $('library').innerHTML='<span class="deckback">'+icon('crest')+'<b>'+state.piles[0].length+'</b></span>'+(document.body.hasAttribute('data-district')?'查看牌组':R.decks[state.decks[0]].name);
 const normal=battle==='practice';
 const nextCommands=state.over?button('finish','查看结算','gold'):(battle==='auto'?
    button('speed',fast?'恢复原速':'加速演出','gold')+button('skip','跳至结算','light'):
    (!can(state,0)?button('skip','快速结算','gold'):
    (config.trail?button('trInfo','战场情报'):config.cup?button('bcInfo','赛况与轮换'):normal?button('travel',icon('map')+'英雄远征','gold'):button('journeyInfo',battle==='manual'?'战码信息':'远征行囊','outline')))+
    (!config.cup&&!config.trail&&state.moves===0&&!state.swapped[0]&&myTurn()?button('mulligan',icon('swap')+'起手换牌','outline'):button('log',icon('log')+'战斗记录','light'))+
    (config.wing&&state.moves===6?button('wingHelp',config.clue?'收起提示':'给点提示','outline'):'')+
    (canCloseOut()?button('closeOut','托管收尾','gold'):'')+
    (normal&&internal?(R.H===4?button('showmatch','双队实战','light'):state.seed===23&&state.moves===0&&!state.swapped[0]?button('guide',guide?'关闭指导':'破百指导','light'):button('codes','阵容码对战','light')):''));
 if(nextCommands!==previousCommands){
  previousCommands=nextCommands;
  $('commands').innerHTML=nextCommands;
 }
 if(!busy)hint();
}
function actionAt(i){return {cell:i,slot:selected,skill:armed}}
function frontierPreview(next){
 if(!internal)return '';
 if(!next.trail)return '';
 const open=[0,0];
 let bridges=0;
 for(let i=0;i<next.board.length;i++){
  const p=next.land[i];
  if(p<0||next.board[i])continue;
  open[p]++;
  if(p!==1||!next.hands[1].length||next.over)continue;
  const x=i%R.W;
  const sides=[i-R.W,i+R.W,...(x?[i-1]:[]),...(x<R.W-1?[i+1]:[])];
  const occupied=sides.filter(k=>next.board[k]?.owner===1);
  if(occupied.length<2)continue;
  const set=R.group(next,occupied[0]);
  if(occupied.every(n=>set.includes(n)))continue;
  const cell=$('c'+i);
  cell.insertAdjacentHTML('beforeend','<span class="bridgePoint">合阵</span>');
  cell.title='对方在这里出牌能接通两片阵地';
  bridges++;
 }
 return '　余地 <span class="ice">'+open[0]+'</span> / <span class="fire">'+open[1]+'</span>'+(bridges?'　<span class="fire">敌方可合阵 '+bridges+' 处</span>':'');
}
function territoryText(events){
 const land=events.filter(e=>e.type==='land'),lost=land.filter(e=>e.stolen).length;
 return (land.length>lost?'　拓地 '+(land.length-lost):'')+(lost?'　夺取 '+lost+' 格':'');
}
function preview(i) {
 if(!myTurn()||!empty(i)||selected<0||focus===i)return;
 paintCells();focus=i;
 const res=R.play(state,actionAt(i)), result=res.state, score=R.score(result), before=R.score(state);
 const delta=score.total,prev=before.total;
 if(state.trail&&R.H===4)rowScores(score,before);
 const taken=res.events.filter(e=>e.type==='land');
 const danger=internal&&(R.H===4||state.trail)?window.ArcMatch.risks(result,R):[];
 for(const j of danger){
  $('c'+j).insertAdjacentHTML('beforeend','<span class="riskMark">◇</span>');
  $('c'+j).classList.add('threat');
  $('c'+j).title='按对方公开牌组推算，此处可能被跨格夺走，未知对方手牌';
 }
 $('c'+i).classList.add('focused');$('c'+i).innerHTML=unit(result.board[i],true);
 for(const e of taken)$('c'+e.cell).classList.add('taken',e.stolen?'contest':'expand');
 result.board.forEach((u,j)=>{
  if(!u||!state.board[j]||u.power===state.board[j].power)return;
  const change=u.power-state.board[j].power;
  $('c'+j).insertAdjacentHTML('beforeend','<span class="change '+(change<0?'neg':'')+'">'+(document.body.hasAttribute('data-district')?'→'+u.power:format(change))+'</span>');
 });
 traceGear(res.events);
 if(config.wing&&state.moves===6){
  const captured=taken.filter(e=>e.stolen&&e.owner===0);
  captured.forEach((e,n)=>$('c'+e.cell).insertAdjacentHTML('beforeend','<span class="captureOrder">'+(n+1)+'</span>'));
  const plan=captured.map((e,k)=>['①','②','③','④','⑤','⑥'][k]+cellName(e.cell)+' '+(e.text==='夺取'?R.cards[state.hands[0][selected]].name:e.text)).join('　');
  message('<em>预计夺 '+captured.length+' 格</em>　'+plan+(res.events.some(e=>e.type==='port')?'　<em>导流'+(res.events.some(e=>e.type==='fire'&&e.part===0)?' · 风翼点火':'')+'</em>':'')+frontierPreview(result));
  chainText(res.events,result);
  return;
 }
 message((state.trail&&R.truce(state)?'整备 · 对敌效果暂停　':'')+'<em>本手 '+format(delta[0]-prev[0])+' 分</em>'+(state.trail&&R.H===4?territoryText(taken):'　占地 '+taken.length)+'　共鸣 × '+res.events.filter(e=>e.type==='link').length+'　<span class="ice">'+delta[0]+'</span> 比 <span class="fire">'+delta[1]+'</span>'+frontierPreview(result)+(can(state,1)&&!can(result,1)?'　<em>封锁</em>':'')+chainText(res.events,result)+((R.H===4||R===Base.series||state.trail)&&state.hands[0][selected]<3&&state.hands[0][selected]!==state.decks[0]&&!res.events.some(e=>e.type==='merc')?'　<span class="fire">副英雄技未触发</span>':'')+(danger.length?'　<span class="fire">◇ 可能被跨格夺地</span>':''));
}
function unpreview(){if(focus>=0){focus=-1;paintCells();rowScores(R.score(state));chainText([]);hint()}}
const lesson=[[12,6],[14,7],[17,8],[10,9],[15,3],[16,1],[21,12],[13,0,true]];
function lessonValid(){
 const plays=log.filter(e=>e.p===0);
 return plays.length<=lesson.length&&plays.every((e,i)=>lesson[i]&&e.id===lesson[i][0]&&e.a.cell===lesson[i][1]&&!!e.a.skill===!!lesson[i][2]);
}
function later(fn,ms){
 const id=epoch;
 setTimeout(()=>{if(epoch!==id)return;if(modal.open){resumeTask=()=>{if(epoch===id)fn()};return}fn()},ms);
}
function start(cfg,mode='practice',diff=0,auto=null){
 epoch++;resumeTask=null;hide();clearTimeout(timer);$('toast').className='';
 R=cfg.trail?L.rules(cfg):cfg.series?Base.series:cfg.four?Base.four:Base;
 mountField();
 sixDemo=false;state=R.create(cfg);config=cfg;battle=mode;difficulty=diff;
 timeline=auto;cursor=0;log=[];selected=-1;armed=false;guide=false;busy=false;fast=false;
 if(cfg.wing)for(const [slot,cell] of cfg.wing)execute({slot,cell,skill:false},false,true);
 if(mode==='practice')journey=null;
 District.enter(cfg.trail?journey:null);
 advance();
}
function advance(){
 if(state.over){busy=false;paint();effect(state.winner===0?'win':'loss');finish();return}
 const player=state.turn, forced=!can(state,player);
 if(!forced&&battle!=='auto'&&!player){busy=false;paint();return}
 busy=true;paint();
 const rushing=!can(state,0)&&battle!=='auto';
 message(forced?(state.hands[player].length?team(player)+'的阵地被封锁，跳过本手':team(player)+'手牌已用尽'):battle==='auto'?
  team(player)+'正在执行战术　·　'+(fast?'快速':'常速'):'对方正在布局…');
 later(()=>{
  const a=battle==='auto'?timeline[cursor++]:forced?{pass:true}:battle==='manual'?G.act(state,challenge.stance,1):AI.choose(state,difficulty);
  execute(a,rushing);
 },forced?90:fast?55:rushing?140:battle==='auto'?300:475)
}
function execute(a,rushing=false,noPaint=false) {
 const p=state.turn, old=state, before=R.score(old).total;
 const {state:next,events}=R.play(old,a);
 const total=R.score(next).total, gain=total[p]-before[p], id=old.hands[p][a.slot];
 const lock=can(old,1-p)&&!can(next,1-p)&&next.hands[1-p].length>0;
 const links=events.filter(e=>e.type==='link').length, seized=events.filter(e=>e.type==='land'&&e.stolen).length;
 log.push({p,a,id,events,before,total,gain,links,seized,lock,after:next});
 state=next;busy=true;selected=-1;armed=false;
 if(guide&&!lessonValid())guide=false;
 if(noPaint)return;
 paint();
 if(a.pass){later(advance,45);return}
 if(config.wing&&state.moves===7){
  const why=events.filter(e=>e.type==='land'&&e.stolen).map(e=>cellName(e.cell)+' · '+e.text);
  panel('wingResult',seized>=3?'三格到手　·　空路连锁':'夺下 '+seized+' 格　·　风翼试炼',
   '<div class="cupView trail"><p class="note">本手夺地　'+(why.join('　/　')||'无')+'</p>'+
   '<div class="wayNote"><strong>第 7 手 · '+R.cards[id].name+'</strong><span>'+
   (events.some(x=>x.type==='port')?'空路已导流':'未触发空路导流')+'　/　'+
   (events.some(x=>x.type==='fire'&&x.part===0)?'风翼已点火':'风翼未点火')+'　/　'+
   (events.some(x=>x.type==='land'&&x.text.includes('星港佣兵'))?'突袭已发动':'保留突袭')+'</span></div>'+
   (seized<3?'<p class="note">提示　试试霞翼游侠落在中下路第 3 格。空路送电能使风翼夺地，还能触发中轴突袭。</p>':'')+
   '<div class="actions">'+button('trWing','重试第 7 手','light')+button('trLab','返回试阵')+button('wingGo','继续对战','gold')+'</div></div>',null,true);return
 }
 const brief=team(p)+' · '+R.cards[id].name+(a.skill?'  /  '+R.decks[old.decks[p]].skill:'')+
  (links?'　连锁 × '+links:'')+(state.trail&&R.H===4?territoryText(events):seized?'　夺取 '+seized+' 格':'')+'　<em>'+format(gain)+' 分</em>'+(lock?'　<em>封锁！</em>':'');
 message(brief+chainText(events));$('c'+a.cell).classList.add('lay');
 const changed=events.filter(e=>e.type==='land'||e.type==='link').map(e=>e.cell);
 changed.forEach((i,j)=>{const el=$('c'+i);el.classList.add('flare');el.style.animationDelay=(fast?0:j*44)+'ms'});
 next.board.forEach((u,i)=>{
  if(!u)return;
  const d=u.power-(old.board[i]?.power??R.cards[u.id].power);
  if(d!==0)$('c'+i).insertAdjacentHTML('beforeend','<div class="float '+(d<0?'loss':'')+'" style="animation-delay:'+Math.max(0,changed.indexOf(i)*42)+'ms">'+format(d)+'</div>');
 });
 if(!fast&&!rushing){traceGear(events,true);District.pulse(a.cell,events)}
 effect(a.skill||gain>=60?'skill':'land');
 if(gain>=100)notify(team(p)+'爆发  ·  +'+gain+' 分');
 else if(events.filter(e=>e.type==='fire').length>=4)notify(team(p)+'装备连锁　× '+events.filter(e=>e.type==='fire').length);
 else if(lock)notify(team(1-p)+'已无阵地，无法继续出牌');
 if(guide&&p===0&&log.length===15){guide=false;notify('达成破百连锁！本手累计 +'+gain+' 分')}
 later(advance,fast?145:rushing?270:Math.min(1400,650+links*65+(lock?320:0)));
}
function canCloseOut(){
 return config.trail&&!journey.pair&&battle==='manual'&&myTurn()&&can(state,0)&&!can(state,1);
}
function skip(assist=false){
 if(assist&&!canCloseOut())return;
 if(!assist&&battle!=='auto'&&can(state,0))return;
 if(assist){hide();config.assisted=true}
 epoch++;resumeTask=null;
 for(let i=0;!state.over&&i<30;i++){
  if(assist&&can(state,1))break;
  const a=battle==='auto'?timeline[cursor++]:!can(state,state.turn)?{pass:true}:battle==='manual'?G.act(state,state.turn?challenge.stance:journey.stance,1):AI.choose(state,difficulty);
  execute(a,true,true)
 }
 advance();
}
function fieldPay(){
 const block=log.some(x=>x.p===0&&x.lock);
 const bounty=journey?.four&&V.bounties[journey.contract][2](state,log,R.score(state))?2:0;
 const burst=log.some(x=>x.p===0&&x.gain>=100);
 const base=journey?.marketRun?(state.winner===1?1:2):(state.winner===0?5:state.winner===1?1:3);
 return {amount:base+Number(block)+Number(burst)+bounty,extra:(bounty?'　委托 +2':'')+(block?'　封锁 +1':'')+(burst?'　破百 +1':'')};
}
function finish(){
 if(config.trail){
  if(journey.lab)return roadUI.labResult(journey,log,R.score(state).total,config.assisted);
  if(!config.recorded){
   if(!L.finish(journey,state))throw Error('远征结算不一致');
   config.recorded=true;
  }
  return roadUI.result(journey,log,config.assisted);
 }
 if(config.cup){
  if(!config.recorded){
   if(!C.complete(journey,state,log))throw Error('无法记入本盘结果');
   config.recorded=true;
  }
  return cupView.result(journey,log);
 }
 const result=R.score(state), win=state.winner===0, tie=state.winner===-1;
 let heading=tie?'势均力敌':win?'战线告捷':'战线失守';
 const best=Math.max(0,...log.filter(e=>!e.p).map(e=>e.gain)), combo=Math.max(0,...log.filter(e=>!e.p).map(e=>e.links));
 const locked=log.findIndex(e=>e.lock);
 let msg=locked<0?'双方已无牌可下':'第 '+(locked+1)+' 手，'+team(log[locked].p)+'封锁了对方最后的落点。当时比分 '+log[locked].total.join(' ∶ ')+'。';
 const reward=battle==='field'?'本次共获得 '+fieldPay().amount+' 金'+fieldPay().extra+(journey.marketRun&&win?'　·　掉落 '+R.cards[journey.market.monster.drop].name:''):journey&&(battle==='auto'||battle==='manual')?(win?'突破防线！':tie?'本关平局，不损失耐久。':'战舰耐久 −1。'):'';
 let next=journey?button('proceed',battle==='field'?(journey.marketRun?'前往市集':journey.long?'前往招募':'前往工坊'):'远征结算','gold'):
 button('again',battle==='practice'?'再来一局':battle==='auto'?'重看对决':'重新挑战','gold')+button('setup','新对局')+(battle==='practice'?button('travel','英雄远征'):button('codes','阵容码'));
 panel('finish',heading,'<div class="result"><div class="duel"><span class="ice">'+result.total[0]+'</span><i>∶</i><span class="fire">'+result.total[1]+'</span></div>'+
 '<p>我的单手最高 <em>+'+best+'</em>　最长连锁 <em>× '+combo+'</em></p><p class="note">'+msg+'</p><h3>'+reward+'</h3></div><div class="actions">'+next+'</div><div class="row">'+(config.pair?button('pairLab','调整搭配','outline')+(battle==='auto'?button('contrast','同序对照','gold'):''):config.school?button('school','调整构筑','outline'):'')+button('log','逐手复盘','light')+button('board','查看终局','light')+(battle==='auto'&&state.rigs[0]?button('lab','换位推演','outline'):'')+'</div>');
}
function showLog(){
 const prev=screen==='finish'?finish:null;
 const title='对局战报';
 panel('log',title,'<div class="note">牌序 '+config.seed+'　·　'+R.decks[state.decks[0]].name+' 对 '+R.decks[state.decks[1]].name+'　·　展开查看每次触发</div><div class="log">'+(log.length? log.map((e,k)=>{
 const who='<b class="'+(e.p?'fire':'ice')+'">'+team(e.p)+'</b>';
 return '<details><summary>'+(k+1)+'　'+who+'　'+(e.a.pass?e.events[0].text:
 R.cards[e.id].name+'　'+cellName(e.a.cell)+(e.events.some(x=>x.type==='merc')?' · '+R.mercenaries[e.id].name:'')+(e.links?'　× '+e.links:'')+'　<em>'+format(e.gain)+'</em>'+(e.lock?'　封锁':''))+'　'+e.total.join(' ∶ ')+'</summary>'+
 e.events.map(x=>'<p>'+(x.cell>=0?cellName(x.cell)+' · ':'')+x.text+(x.delta?'　'+format(x.delta):'')+'</p>').join('')+'</details>';
 }).join(''):'<p class="note">落下第一张牌后，战报会记录每手得分和触发顺序。</p>')+'</div>'+
 (log.length?'<div class="actions">'+button('replay','棋盘回放','gold')+'</div>':''),prev);
}
let replayIndex,replayBack,replayRack;
function replay(n){
 replayIndex=Math.max(0,Math.min(log.length-1,n));
 const e=log[replayIndex];
 const tiles=e.after.board.map((u,i)=>'<div class="cell '+(u?side(u.owner):e.after.land[i]>=0?side(e.after.land[i])+' owned':'')+(i===e.a.cell?' focused':'')+'">'+(u?unit(u):'<div class="rune">'+icon(e.after.land[i]>=0?'gem':'rune')+'</div>')+'</div>').join('');
 const label=e.a.pass?e.events[0].text:R.cards[e.id].name+'　'+cellName(e.a.cell)+'　连锁 × '+e.links+'　得分 '+format(e.gain);

 if(document.body.hasAttribute('data-district')){
  const canBranch=state.over&&!journey.lab;
  const body=window.ArcChronicle({R,log,index:replayIndex,tiles,cellName,team,portrait,format,button,canBranch});
  return panel('replay','第 '+(replayIndex+1)+' / '+log.length+' 手　·　'+e.total.join(' ∶ '),body,()=>{if(replayRack)return handle('readRig',replayRack.side,replayRack.slot);if(replayBack===finish)screen='finish';showLog()});
 }
 panel('replay','第 '+(replayIndex+1)+' / '+log.length+' 手　·　'+e.total.join(' ∶ '),'<div class="replayGrid">'+tiles+'</div><p class="note">'+team(e.p)+'　'+label+(e.lock?'　封锁':'')+'</p><div class="row">'+button('prev','上一步','outline',replayIndex?'':'disabled')+button('next','下一步','outline',replayIndex===log.length-1?'disabled':'')+'</div>',()=>{if(replayBack===finish){screen='finish'}showLog()});
}
function showHelp(){
 panel('help','战场手册','<div class="help">'+[
  ['抢占阵地','选手牌，再点蓝色空格。金菱形指落点，青格指扩张方向。可夺取对方的空地，已落牌的格子不能被抢。'],
  ['连锁共鸣','新牌与上下左右的友军连成一片。阵中每张旧牌 +1 并触发共鸣能力，斜角不相连。副英雄重奏可让非英雄牌额外共鸣一次。'],
  ['魔晶与领袖','两枚紫色魔晶使落在此处的牌 +3。点我方领袖技可随下一张牌施放，每盘一次，也可在落牌前取消。'],
  ['胜负与封锁','总分为全场战力加每条领先路线 6 分。无牌或无地自动跳过，双方连续跳过或满盘结算。总分高者胜。'],
  ['群岛远征','三章各四个路口。每章可选一次狩猎。导师提供本趟技能。商店可锁一件货到下店。击败最终守关者才能夺冠。'],
  ['明约','远征三局两胜中可公开留一张普通牌。第 5 手起，在约定的路线打出，指定装置此前已有电且本手点火，即触发主将专属收益。'],
  ['三局两胜','每盘都重置战场。上一盘输家先手，平局交换先手。先赢两盘结束，三盘打满按胜盘数比较，胜盘数相同判平。'],
  ['王牌和留牌','打出王牌，下盘换普通替补。燃魂出场 +6，本场内不再归队。剩余手牌最多留一张，下盘起手仍为四张。'],
  ['英雄远征','三站轻旅重装备选择。七站铸装远征中可跨英雄换牌、调整阵列、手动迎战本地守关者。耐久归零即失败。'],
  ['四路与杯赛整备','前 4 手只能占领本方两列，对敌减益和领袖技暂停。第 5 手开放中轴。四路时中央两路都算中路。'],
  ['四路与杯赛反击','从第 9 手起，在落后至少 10 战力的路线出牌且夺取敌方空地，可为本路尚未点火的前槽多充 1。'],
  ['装备充能',ruleTip],
  ['市集 · 七站','先看货，再选狩猎、护送或奇遇。普通 2 金、精良 4 金、副英雄 6 金。每次买入须替换一张非主将牌。卡牌与装备共用金币。'],
  ['副英雄','副英雄占一张牌，至多一位。第 5 手起，满足条件才触发额外能力。主将和领袖技保持不变。右键查看详情。'],
  ['异步战阵','用两份阵容码重现比赛，或进演武手动挑战。远征遇到玩家战码时只允许自动对决。本地守关可手动。没有线上匹配。']
 ].map(pair=>'<article><h3>'+pair[0]+'</h3><p>'+pair[1]+'</p></article>').join('')+'</div>'+
 '<p class="note">数字键 1–4 选牌　S 领袖技　Esc 取消　右键手牌或点场上角色查看详情</p><div class="actions">'+(internal?button('tutorial','演练封路与破百','outline'):'')+button('close','继续','gold')+'</div>');
}
function library(back=false){
 if(document.body.hasAttribute('data-district'))return window.ArcLedger({state,R,panel,portrait,pattern,back});
 const d=R.decks[state.decks[0]];
 panel('library',d.name+' · 牌组','<p class="note">'+d.skill+'  ·  '+d.skillDesc+'</p><div class="grid">'+state.rosters[0].map(id=>{
 const status=state.hands[0].includes(id)?'手牌':state.piles[0].includes(id)?'牌堆':'已出';
 return button('showcard',portrait(id)+'<div><b>'+R.cards[id].name+'</b> '+((R.H===4||R===Base.series||state.trail)?K.badge(id,state.decks[0]):'')+'<small>战力 '+R.cards[id].power+'　'+status+'</small></div>','tile','data-idx="'+id+'"');
 }).join('')+'</div><p class="note">牌组以编队顺序展示，不显示抽牌顺序。</p>');
}
function choices(key,list,value){
 return list.map((t,i)=>button(key,t,'choice '+(value===i?'chosen':''),'data-idx="'+i+'"')).join('');
}
function selectHeros(key,value,four=false){
 return '<div class="grid">'+(four?Base.four:Base).decks.map((d,i)=>button(key,portrait(i)+'<div><h3>'+d.leader+'</h3><small>'+d.name+'</small></div><small>'+d.desc+'</small><small>'+d.skill+' · '+d.skillDesc+'</small>','tile vertical '+(value===i?'chosen':''),'data-idx="'+i+'"')).join('')+'</div>';
}
function showSetup(reset=true){
 if(reset)setup={deck:state.decks[0],foe:state.decks[1],diff:difficulty,first:0,four:R.H===4};
 panel('setup','选择英雄','<div class="row tight">'+choices('format',['3×6 · 经典','4×5 · 四路'],Number(setup.four))+'</div>'+selectHeros('pick',setup.deck,setup.four)+
 (setup.four?'<p class="note">双方各有两手整备。单局使用各英雄的首套装置，七站远征可自由布阵。</p>':'')+
 '<div class="row"><em>对手</em>'+choices('foe',R.decks.map(d=>d.leader),setup.foe)+'</div><div class="row"><em>难度</em>'+choices('diff',labels,setup.diff)+'</div><div class="row"><em>先手</em>'+choices('initiative',['我方','对手'],setup.first)+'</div>'+
 '<hr><div class="actions">'+button('travel',icon('map')+'英雄远征')+(internal?button('school','构筑演练')+button('pairLab','双英雄试阵'):'')+button('codes','阵容码演武')+button('go','单局对战','gold')+'</div><p class="note">开始新对局将替换当前进度。单局对战不自动存档。</p>');
}
function mulligan(){
 panel('mulligan','起手换牌','<p class="note">选中要送回牌堆底部的牌。每场只能换一次。</p><div class="handList">'+state.hands[0].map((id,j)=>card(id,'check',j,checked.includes(j)?'selected':'')).join('')+'</div><div class="actions">'+button('close','返回')+button('swap','换掉 '+checked.length+' 张','gold',checked.length?'':'disabled')+'</div>');
}
// Expedition progress is confined to this tab. Import codes carry only a battle formation.
const styles=['抢占前线，截断落点','铺设连阵，留技爆发','削弱强敌，逆转战线'];
const builds=[
 [['掠空', [0,2,7]],['夺晶',[1,3,8]]],
 [['星火连奏',[3,4,5]],['前哨蓄阵',[0,7,8]]],
 [['夜蚀反击',[3,4,6]],['冰锋突袭',[0,1,6]]]
];
const starting=[[2,1],[4,8],[6,1]];
const opening=[
 ['优先冲进敌方半场，甩开追兵。','抢夺未驻军的敌格，边打边成长。'],
 ['先铺相邻友军，后手引爆长连锁。','先踏上魔晶高地，再向两翼展开。'],
 ['让群体削弱变成自己的战力。','先夺地压缩阵形，再用霜降翻线。']
];
let route=0;
function starters(){
 return '<div class="fork">'+starting[heroChoice].map((id,k)=>button('starter','<span class="trinket">'+gearIcon(id)+'</span><div><h3>'+builds[heroChoice][k][0]+' · '+R.items[id].name+'</h3><small>'+opening[heroChoice][k]+'</small><small>'+R.items[id].desc+'</small></div>','tile '+(route===k?'chosen':''),'data-idx="'+k+'" aria-pressed="'+(route===k)+'"')).join('')+'</div>';
}
let heroChoice=1,challenge=null,matchCodes=[],draftCode='',enemyCode='',rewardText='';
function formation(j){
 if(j.long)return V.team(j);
 return G.encode({deck:j.deck,gear:j.gear.slice(),stance:j.stance,stage:j.stage,seed:j.seed});
}
function names(gear){return gear.map(i=>R.items[i].name).join('、')||'无装备'}
function routes(d){
 return '<div class="note">'+builds[d].map(([name,items])=>'<em>'+name+'</em> · '+names(items)).join('<br>')+'</div>';
}
function travel(){
 const modes='<div class="row tight">'+choices('mode',['三站 · 轻旅','七站 · 经典','七站 · 四路','七站 · 市集'],far?(tour4?(caravan?3:2):1):0)+button('bcEntry','三局两胜','outline')+'</div>';
 if(far){panel('travel','英雄远征',modes+entry());return}
 panel('travel','英雄远征', modes+'<p class="note">三站空都之旅　·　手动遭遇　/　工坊构筑　/　战阵对决</p>'+selectHeros('tripHero',heroChoice)+'<div class="note"><em>选一条路线，携带对应装备出发</em></div>'+starters()+
 '<p class="note">初始 3 金与 2 点耐久。输掉战阵对决扣 1 点，撑过第三站即通关。关闭页面或另开对局会丢失当前进度。</p><div class="actions">'+button('close','返回')+button('depart','开始远征','gold')+'</div>');
}
function embark(){
 if(far)return continueTrip(V.station(V.launch(heroChoice,route,rand(),tour4,tour4&&caravan)));
 epoch++;resumeTask=null;busy=true;armed=false;selected=-1;
 journey={deck:heroChoice,stage:1,hp:2,gold:3,gear:[starting[heroChoice][route]],route,seed:rand(),stance:[[0,0],[1,0],[2,0]][heroChoice][route],history:[],wins:0};
 encounter();
}
function hud(){
 const j=journey;
 if(j.cup&&!j.campaign)return '<div class="row tight"><strong>'+Base.decks[j.deck].leader+'　·　单场试赛</strong></div>';
 return '<div class="row flow tight"><strong>'+R.decks[j.deck].leader+(j.marketRun?K.comp(j.deck,j.roster):'')+'</strong><span class="ice">战舰耐久　'+j.hp+' / '+(j.cup?3:j.long?4:2)+'</span><em>金币　'+j.gold+'</em></div>';
}
function encounter(keep=false){
 const j=journey;
 if(!keep){
 j.foe=(j.deck+j.stage)%3;
 const load=sample(builds[j.foe])[1].slice(0,j.stage);
 j.npcCode=G.encode({deck:j.foe,gear:load,stage:j.stage,stance:j.foe,seed:rand()});
 j.treasure=sample(R.items.filter(x=>!j.gear.includes(x.id)).map(x=>x.id));
 j.patrol=sample([0,1,2].filter(x=>x!==j.foe));
 j.trade=sample([2,3,4]);
 }
 const reward=j.trade, loadout=G.decode(j.npcCode).gear;
 panel('encounter','第 '+j.stage+' 站　·　'+['风门驿港','星轮工厂','白曜王庭'][j.stage-1],hud()+
 '<p class="note">选择一条航路。遭遇后前往工坊，再与本关战阵对决。</p><div class="grid">'+
 button('fight',portrait(j.patrol)+'<h3>拦截巡卫</h3><strong>'+R.decks[j.patrol].leader+'</strong><small>手动战斗。胜得 5 金，平得 3 金，败得 1 金。封锁与单手破百各奖 1 金，不损耐久。</small>','tile vertical')+
 button('trade','<span class="trinket">'+icon('coin')+'</span><h3>护送商船</h3><strong>获得 '+reward+' 金</strong><small>直接前往工坊，保留金币以刷新货架或添置装备。</small>','tile vertical')+
 button('salvage','<span class="trinket">'+gearIcon(j.treasure)+'</span><h3>探寻遗迹</h3><strong>免费取得 '+R.items[j.treasure].name+'</strong><small>'+R.items[j.treasure].desc+'</small>','tile vertical',j.gear.length>=3?'disabled':'')+
 '</div><p class="note">下一战 · 本地模拟战阵：'+R.decks[j.foe].name+'　'+names(loadout)+'</p><div class="actions">'+button('leaveTrip','放弃远征','light')+'</div>',null,true);
}
function stock(){
 const j=journey, available=R.items.map(x=>x.id).filter(id=>!j.gear.includes(id));
 function pick(pool){
  let i=sample(pool.filter(x=>available.includes(x)))??sample(available);
  available.splice(available.indexOf(i),1);return i;
 }
 j.stock=[pick(builds[j.deck][j.route][1].some(id=>available.includes(id))?builds[j.deck][j.route][1]:builds[j.deck][1-j.route][1]),pick([[0,7,8],[1,2,6],[7,3,4]][j.foe]),pick(available)];
}
function toShop(msg){
 rewardText=msg;stock();shop();
}
function shop(){
 const j=journey;
 panel('shop','第 '+j.stage+' 站　·　魔导工坊',hud()+'<p class="note">'+rewardText+'　下一战 · '+R.decks[j.foe].name+'　'+names(G.decode(j.npcCode).gear)+'</p><div class="grid">'+j.stock.map((id,k)=>{
 const item=R.items[id],sold=j.gear.includes(id);
 return '<div class="tile item"><div class="row"><span class="trinket">'+gearIcon(id)+'</span><div><small>'+['英雄协同','迎敌备选','旅商珍藏'][k]+'</small><h3>'+item.name+'</h3></div></div><small>'+item.desc+'</small>'+
 button('buy',sold?'已装备':item.cost+' 金 · 购入','outline','data-idx="'+id+'" '+(sold||j.gold<item.cost||j.gear.length>=3?'disabled':''))+'</div>';
 }).join('')+'</div><div class="row flow"><strong>已装备 '+j.gear.length+' / 3</strong>'+button('refresh','刷新货架 · 1 金','light',j.gold?'':'disabled')+'</div><div class="row tight">'+
 (j.gear.map(id=>button('sell',gearIcon(id)+R.items[id].name+' · 卖 '+Math.floor(R.items[id].cost/2)+' 金','outline','data-idx="'+id+'" title="'+R.items[id].desc+'"')).join('')||'<p>尚未装备，剩余金币可带至下一站。</p>')+
 '</div>'+routes(j.deck)+'<div class="actions">'+button('plan','整备出战','gold')+'</div>',null,true);
}
function codeInput(key,title,value,readonly=false){
 const field='<input type="text" class="code" maxlength="56" aria-label="'+title+'" placeholder="'+title+'" id="'+key+'" autocomplete="off" spellcheck="false" '+(readonly?'readonly':'')+'>';
 return '<div class="row"><span>'+title+'</span>'+field+(readonly?button('copy','复制','outline'):'')+'</div>';
}
function plan(){
 const j=journey, rival=G.decode(j.npcCode);
 panel('plan','第 '+j.stage+' 站　·　战阵整备',hud()+'<p class="note">'+(j.long?mapNames(j.rig):names(j.gear))+'</p><div class="row">'+choices('stance',stances,j.stance)+'</div><p class="note">'+styles[j.stance]+(j.long?'。可亲自指挥迎战本地阵容，或让双方按战术自动对决。':'。本关自动对战，不能中途落牌。')+'</p>'+
 codeInput('mycode','我的阵容码','',true)+'<hr><p class="note">可填入同站 '+(j.four?'AR3 / AR4':j.long?'AR2':'AR1')+' 阵容码。留空时对战本地模拟阵容，未连接在线匹配。</p>'+
 '<div class="tile">'+portrait(j.foe)+'<div><strong>'+R.decks[j.foe].name+(j.marketRun?K.comp(j.foe,rival.roster):'')+' · 本地模拟</strong><small>'+(j.long?mapNames(G.decode(j.npcCode).rig):names(G.decode(j.npcCode).gear))+'</small></div></div>'+
 codeInput('theircode','对手阵容码','')+'<div id="problem" role="alert"></div><div class="actions">'+button('shop','返回工坊')+(j.long?button('command','亲自指挥'):'')+button('duel',j.long?'自动对决':'开始对决','gold')+'</div>',null,true);
 $('mycode').value=formation(j);$('theircode').value=j.imported||'';
}
function readCode(id){return $(id).value.trim().toUpperCase()}
function describeCode(code){
 const b=G.decode(code);
 return R.decks[b.deck].leader+(b.rig?.length===8?K.comp(b.deck,b.roster):'')+' · 第 '+b.stage+' 站 · '+stances[b.stance]+' · '+(b.rig?mapNames(b.rig):names(b.gear));
}
function codes(){
 const mine=draftCode||G.encode({deck:state.decks[0],gear:state.gear[0],stance:state.decks[0],stage:1,seed:state.seed,...(state.rigs[0]?{roster:state.rosters[0],rig:state.rigs[0]}:{})});
 panel('codes','阵容码演武','<p class="note">战码记录英雄、装备、战术、阶段和种子。AR2 为经典三路，AR3 为四路，AR4 为带副英雄的四路。双方棋盘尺寸必须相同。双码对决自动执行，互换双方可重现同一场战斗。<br>手动挑战由你出牌。两种模式均为离线练习，不提供排名或远征奖励。</p>'+
 codeInput('mycode','我方阵容码','')+codeInput('theircode','对手阵容码','')+
 '<p class="note" id="summary"></p><div id="problem" role="alert"></div><div class="actions">'+button('example','填入示例','light')+button('manual','手动挑战')+button('duel','双码自动对决','gold')+'</div>');
 $('mycode').value=mine;$('theircode').value=enemyCode;
 for(const id of ['mycode','theircode'])$(id).oninput=codePreview;
 codePreview();
}
function codePreview(){
 $('problem').textContent='';
 $('summary').textContent=['mycode','theircode'].map(id=>{try{return describeCode(readCode(id))}catch{return '等待有效阵容码'}}).join('　 /　 ');
}
function duel(manual=false) {
 const trip=screen==='plan', j=trip?journey:null;
 const left=readCode('mycode'), right=readCode('theircode')||(trip?j.npcCode:'');
 let a,b,run;
 try{
  a=G.decode(left);b=G.decode(right);
  if(trip&&manual&&right!==j.npcCode)throw Error('导入战阵只能自动对决，留空可亲自迎战本地阵容。');
  if(trip&&j.long&&b.gear.length)throw Error('长程阵容只能携带布阵装置。');
  if(trip&&!!j.long!==!!b.roster)throw Error('长程请用 AR2、AR3 或 AR4 阵容码，轻旅请用 AR1。');
  if(trip&&(b.stage!==j.stage||left===right))throw Error('请选择同一站、不同于自己战阵的对手码。');
  run=G.duel(left,right);
 }catch(e){$('problem').textContent=e.message;return}
 if(!trip){journey=null;draftCode=left;enemyCode=right}
 if(trip){j.local=right===j.npcCode;j.imported=right}
 challenge=b;matchCodes=[left,right];
 if(manual)start({...run.config,first:0},'manual',1);
 else start(run.config,'auto',1,run.actions);
}
function proceed(){
 const j=journey;if(!j||!state.over||screen!=='finish')return;
 if(battle==='field'){
  const money=fieldPay().amount;
  if(j.marketRun){
   const pay=fieldPay();
   if(M.hunt(j,state.winner)){
    j.gold+=money-(state.winner===1?1:2);j.market.message+=pay.extra;openShelf();
   }
   return;
  }
  j.gold+=money;if(j.long)return toDraft('遭遇结算 +'+money+' 金。');toShop('遭遇结算 +'+money+' 金。');return;
 }
 if(j.long){
  if(!['manual','auto'].includes(battle))return;
  const stage=j.stage;
  if(V.record(j,[battle==='manual'?2:j.local?0:1,state.decks[1],...R.score(state).total])){
   if(!j.hp||stage===7)results(j);else stopover();
  }return;
 }
 if(battle!=='auto'||j.history.length>=j.stage)return;
 if(state.winner===0)j.wins++;
 if(state.winner===1)j.hp--;
 j.history.push('第 '+j.stage+' 站 · '+(j.local?'本地模拟':'导入战阵')+' · '+R.decks[state.decks[1]].name+'　'+R.score(state).total.join(' ∶ '));
 if(!j.hp||j.stage===3){
   const code=formation(j);draftCode=code;enemyCode=matchCodes[1];
   panel('journeyEnd',j.hp?'抵达空都':'远征中止',hud()+'<div class="result"><h3>'+j.wins+' 场胜利</h3><p>'+names(j.gear)+'</p><hr><p>'+j.history.join('<br>')+'</p></div>'+
    codeInput('mycode','最终阵容码',code,true)+'<p class="note">可保存战码到演武中复现阵容。金币和装备仅在本趟远征有效。</p><div class="actions">'+button('rejourney','再启程','gold')+button('home','返回练习')+'</div>',null,true);
   $('mycode').value=code;
 }else{j.stage++;j.gold+=3;j.imported='';encounter()}
}
// Seven-stop expedition. Short trips and legacy AR1 formation battles are kept separate.
let far=true, picked=-1, recruit=-1, outgoing=-1, sixDemo=false;
const lanesOf=r=>laneNames(r.length===8);
const idx=i=>'data-idx="'+i+'"';
function tName(id){return (id>=10?F:T).parts[id].name}
function mapNames(rig){
 if(!rig)return '无装置';
 return arr(rig.length/2).map(y=>{
  const a=rig[y*2], b=rig[y*2+1];
  return lanesOf(rig)[y]+' · '+(a===b&&a!=='X'?tName(a):[a,b].map(x=>x==='X'?'空':tName(x)).join('→'));
 }).join('　');
}
const ruleTip='落牌使本路两槽各充 1。夺地或落在魔晶上，后槽额外充 1，两者不叠加。后槽点火再给前槽充 1。夺走空地使对方该路前槽掉 1 充能。大型装置共用两槽，按后槽充能。每件每手限点火一次，溢出清零。';
function strip(p){
 const r=state.rigs[p];if(!r)return '';
 return '<button class="meter" data-ui="readRig" '+idx(p)+' title="点击查看装备效果">'+arr(r.length/2).map(y=>'<span>'+lanesOf(r)[y]+'</span>'+[2*y,2*y+1].map(k=>{
   const id=state.trail?F.id(r[k]):r[k],i=(state.trail?F:T).slot(r,k);
   if(i<0)return '<span class="unused">—</span>';
   if(i!==k)return '';
   const a=(state.trail?F:T).parts[id],n=state.charges[p][i];
   const detail=state.trail&&R.H===4&&(a.fourText||a.relayText)||a.desc;
   if(document.body.hasAttribute('data-district')){
    const charge=arr(a.need).map(q=>'<i'+(q<n?' class="lit"':'')+'></i>').join('');
    const name=a.name+' '+n+'/'+a.need;
    return '<span title="'+name+' · '+detail+'" data-socket="'+p+'-'+k+'" class="module '+(a.size>1?'wide':'')+'" style="--fill:'+n/a.need*100+'%"><b>'+name+'</b><small>'+a.name.slice(-2)+'</small><span class="charge">'+charge+'</span></span>';
   }
   return '<span title="'+detail+'" data-socket="'+p+'-'+k+'" class="module '+(a.size>1?'wide':'')+'" style="--fill:'+n/a.need*100+'%">'+a.name+' '+n+'/'+a.need+'</span>';
 }).join('')).join('')+'</button>';
}
function chainText(events,after=state){
 const guest=events.find(e=>e.type==='merc');
 const strikes=events.filter(e=>e.type==='fire'), drains=events.filter(e=>e.type==='jam');
 document.querySelectorAll('.meter .hot,.meter .cold,.meter .flowing').forEach(el=>el.classList.remove('hot','cold','flowing'));
 [...strikes,...drains,...events.filter(e=>e.type==='port')].forEach(e=>{
  const el=document.querySelector('[data-socket="'+e.owner+'-'+e.slot+'"]');
  if(el)el.classList.add(e.type==='jam'?'cold':e.type==='port'&&!el.classList.contains('hot')?'flowing':'hot');
 });
 const provision=events.find(e=>e.type==='supply');
 const extra=events.filter(e=>e.type==='talent'&&!e.fallback).map(e=>F.talents[e.talent]?.name).filter(Boolean);
 const style=events.find(e=>e.type==='style'),reply=events.find(e=>e.type==='reply');
 const flow=events.filter(e=>e.type==='port');
 const signal=(flow.length?'　<em>'+['上','中上','中下','下'][Math.floor(flow[0].cell/5)]+'导流 → '+flow.map(e=>{const a=F.parts[e.part];return a.name+(strikes.some(f=>f.owner===e.owner&&f.slot===e.slot)?'点火':' '+after.charges[e.owner][e.slot]+'/'+a.need)}).join('、')+'</em>':'')+(style?'　<em>'+style.text+'</em>':'')+(reply?'　<em>后援 +'+reply.amount+'</em>':'');
 const backups=events.filter(e=>e.type==='talent'&&e.fallback).length;
 return signal+(provision?'　<em>'+rootSupply.items[provision.item].name+'</em>':'')+(events.some(e=>e.type==='vow')?'　<em>约战达成</em>':'')+(extra.length?'　'+[...new Set(extra)].join('、'):'')+(backups?'　专长保底 × '+backups:'')+(guest?'　<em>'+Base.four.mercenaries[guest.hero].name+'发动</em>':'')+(strikes.length?'　<em>点火 × '+strikes.length+'　'+(strikes.length>3?strikes.slice(0,2).map(e=>tName(e.part)).join(' → ')+' → … → '+tName(strikes.at(-1).part):strikes.map(e=>tName(e.part)+(e.fallback?'（保底）':'')).join(' → '))+'</em>':'')+(drains.length?'　干扰 '+drains.length+' 路':'')+(events.some(e=>e.type==='counter')?'　反击充能':'')+(events.some(e=>e.type==='reflux')?'　逆流':'');
}
function partsList(r){
 if(state.trail)return '<div class="help">'+F.members(r).map(i=>'<article><h3>'+F.parts[i].name+' · '+F.parts[i].need+' 充能</h3><p>'+(R.H===4&&(F.parts[i].fourText||F.parts[i].relayText)||F.parts[i].desc)+'</p></article>').join('')+'</div>';
 return '<div class="help">'+V.members(r).map(i=>'<article><h3>'+tName(i)+' · '+T.parts[i].need+' 充能</h3><p>'+T.parts[i].desc+'</p></article>').join('')+'</div>';
}
function demo(){
 start({decks:[0,2],seed:3,rigs:['513426',null]},'practice',1);
 for(const [id,cell] of [[3,6],[2,5],[7,0],[10,17],[11,12],[12,11]]){
  execute({slot:state.hands[state.turn].indexOf(id),cell,skill:false},false,true);
 }
 sixDemo=true;selected=state.hands[0].indexOf(9);busy=false;paint();preview(8);
}
function entry(){
 const paths=(tour4?V.paths4:V.routes)[heroChoice];
 return '<p class="note">'+(tour4&&caravan?'4×5 · 带 5 金启程。狩猎、护商或奇遇，再买卡、雇副英雄和调装。':tour4?'4×5 · 每路两槽，前四手整备，第九手起可反击。':'3×6 · 每站招募、改装和迎战。')+'耐久 4 点，战阵败扣 1 点。每站开头可复制续航码。</p>'+
 selectHeros('tripHero',heroChoice,tour4)+'<div class="fork">'+paths.map(([name,r,desc],i)=>button('starter','<div><h3>'+name+'</h3><small>'+mapNames(r)+'</small><small>'+desc+'</small></div>','tile '+(route===i?'chosen':''),idx(i))).join('')+'</div>'+
 '<div class="actions">'+button('resume','输入续航码','light')+button('demo','三路 · 六件连锁','outline')+button('depart','启程 · 七站','gold')+'</div>';
}
function restorePanel(){
 panel('restore','继续长程远征','<p class="note">输入抵达某一站时保存的 XV1、XV2 或 XV3 续航码。恢复到该站做选择之前。</p>'+
 '<textarea maxlength="600" id="checkpoint" placeholder="XV1-…" spellcheck="false"></textarea><div id="problem" role="alert"></div><div class="actions">'+button('loadTrip','载入远征','gold')+'</div>',travel);
}
function continueTrip(j){
 epoch++;resumeTask=null;busy=true;armed=false;selected=-1;
 heroChoice=j.deck;route=j.route;far=true;tour4=!!j.four;caravan=!!j.marketRun;journey=j;stopover();
}
function ribbon(j){
 return '<div class="rail">'+V.places.map((place,k)=>'<span class="'+(j.stage-1===k?'here':k<j.stage-1?'past':'')+'"><b>'+(k+1)+'</b>'+place+'</span>').join('')+'</div>';
}
function stopover(){
 const j=journey, e=V.events[j.stage-1];
 if(j.cup)return cupView.port(j);
 if(j.marketRun)return panel('port','第 '+j.stage+' 站　·　'+V.places[j.stage-1],K.port(j),null,true);
 const extra=(j.stage===1||j.stage===4)&&j.prize>=0?' · '+tName(j.prize):'';
 panel('port','第 '+j.stage+' 站　·　'+V.places[j.stage-1],hud()+ribbon(j)+
 '<p class="note">守关 · '+R.decks[j.foe].leader+'　'+mapNames(G.decode(j.npcCode).rig)+'<br>选择一项遭遇，随后招募、改装战阵，再迎战守关者。</p><div class="grid">'+
 button('fight',portrait(j.patrol)+'<h3>手动截击</h3><strong>'+R.decks[j.patrol].leader+' · '+labels[patrolLevel(j)]+'</strong><small>胜 / 平 / 负得 5 / 3 / 1 金。封锁与单手破百各奖 1 金。败不扣耐久。'+(j.four?'<br><em>委托 · '+V.bounties[j.contract][0]+' +2 金</em><br>'+V.bounties[j.contract][1]+(j.contract===1?' 可先调位，把两件小型装备摆在同一路。':''):'')+'</small>','tile vertical')+
 button('trade','<span class="trinket">'+icon('coin')+'</span><h3>护送商船</h3><strong>获得 '+j.trade+' 金</strong><small>避开巡卫，直接招募。金币可买装置、换一批候选人或维修战舰。</small>','tile vertical')+
 button('event','<span class="trinket">'+icon('gem')+'</span><h3>'+e[0]+'</h3><strong>本站奇遇'+extra+'</strong><small>'+e[1]+'</small>','tile vertical',j.stage===4&&j.prize!==-1&&j.gold<3?'disabled':'')+'</div>'+
 '<p class="note">当前阵列　'+mapNames(j.rig)+'</p><div class="actions">'+button('leaveTrip','放弃远征','light')+button('save','保留续航码')+button('dock','战前调位')+'</div>',null,true);
}
function patrolLevel(j){return j.stage<=2?0:j.stage<=5?1:2}
function routeEvent(){
 const j=journey;
 let msg=V.events[j.stage-1][0];
 switch(j.stage){
  case 1:if(j.prize<0){j.gold+=4;msg+=' · 换得 4 金';break}V.acquire(j,j.prize);msg+=' · 获得'+tName(j.prize);break;
  case 2:j.deposit=true;msg+=' · 下站收取 7 金';break;
  case 3:j.drafts++;break;
  case 4:
   if(j.prize<0){j.gold+=4;break}
   if(j.gold<3)return;
   j.gold-=3;V.acquire(j,j.prize);msg+=' · 获得'+tName(j.prize);break;
  case 5:if(j.hp===4)j.gold+=4;else j.hp++;break;
  case 6:if(j.owned.length>=V.poolOf(j).length){j.gold+=4;msg+=' · 全部装置已拥有，换得 4 金';break}
   panel('armory','黑羽武库 · 任选一件',hud()+'<div class="grid">'+V.poolOf(j).filter(x=>!j.owned.includes(x.id)).map(x=>button('loot','<h3>'+x.name+'</h3><small>'+x.size+' 格 · '+x.need+' 充能</small><small>'+x.desc+'</small>','tile vertical',idx(x.id))).join('')+'</div>',stopover);return;
  case 7:j.drafts++;j.gold+=2;break;
 }
 toDraft(msg);
}
function toDraft(msg){
 const j=journey;rewardText=msg;picked=recruit=outgoing=-1;
 j.choices=V.options(j,'cards');draft();
}
function draft(){
 const j=journey;
 const valid=recruit>=0&&outgoing>=0;
 const current=outgoing===-1?'点选下方一位非领袖队员，查看换出效果。':'换出 '+R.cards[outgoing].name+'　'+R.cards[outgoing].desc;
 panel('draft','招募 · 可替换 '+j.drafts+' 张',hud()+'<p class="note">'+rewardText+'　·　选择一名新队员，再挑一名现有队员离队。</p>'+
 '<div class="handList recruits">'+j.choices.map(id=>card(id,'hire',id,recruit===id?'selected':'')).join('')+'</div>'+
 '<p class="note">'+current+'</p>'+(j.four?tradeoffs(j):'')+'<div class="squad">'+j.roster.map(id=>button('retire',portrait(id)+'<span>'+R.cards[id].name+'　'+R.cards[id].power+'</span>','tile '+(outgoing===id?'chosen':''),idx(id)+' title="'+R.cards[id].desc+'" '+(id===j.deck?'disabled':''))).join('')+'</div>'+
 '<div class="actions">'+button('passDraft','保留现有牌组','light')+button('reroll','换一批 · 2 金','outline',j.gold<2?'disabled':'')+button('confirmDraft',valid?R.cards[outgoing].name+' → '+R.cards[recruit].name:'确认换牌','gold',valid?'':'disabled')+'</div>',null,true);
}
function toYard(msg){journey.stock=V.options(journey,'gear');rewardText=msg;picked=-1;yard()}
function yard(){
 const j=journey;
 panel('yard','第 '+j.stage+' 站 · 铸装工坊',hud()+'<p class="note">'+rewardText+'　守关 · '+R.decks[j.foe].leader+'　'+mapNames(j.cup?j.enemy.rig:G.decode(j.npcCode).rig)+'</p>'+
 (j.stock.length?'<div class="grid">'+j.stock.map(id=>{
   const a=T.parts[id], held=j.owned.includes(id);
   return '<div class="tile item"><div class="row"><span class="trinket">'+gearIcon(id)+'</span><h3>'+a.name+'</h3></div><small>'+a.size+' 格 · '+a.need+' 充能<br>'+a.desc+'</small>'+
   button('purchase',held?'已持有':a.cost+' 金 · 购入','outline',idx(id)+(held||j.gold<a.cost?' disabled':''))+'</div>';
 }).join('')+'</div>':'<p class="note">所有装置均已持有。</p>')+
 '<div class="row">'+button('restock','换货 · 1 金','light',j.gold<1||j.owned.length>=V.poolOf(j).length?'disabled':'')+
 button('repair','维修 1 点 · 7 金','outline',j.gold<7||j.hp>=(j.cup?3:4)||j.repaired?'disabled':'')+'</div>'+
 '<hr><p class="note">已装　'+mapNames(j.rig)+'<br>库存　'+(j.owned.filter(i=>!j.rig.includes(i)).map(tName).join('、')||'空')+'　·　购入时自动填空位，可在布阵时调整。</p>'+
 '<div class="actions">'+(j.marketRun?button('returnShelf','返回市集','outline'):'')+button('review','查看牌组','light')+button('dock','装备布阵')+button('plan','战前整备','gold')+'</div>',null,true);
}
function dock(port=false){
 const j=journey, selectedPart=T.parts[picked];
 const detail=selectedPart?'<em>'+selectedPart.name+'　'+selectedPart.size+' 格 · '+selectedPart.need+' 充能</em>　'+selectedPart.desc:'先选下方一件装备，再点上方槽位放入。被替换的装备自动回到库存。';
 panel(port==='between'?'betweenDock':port?'preDock':'dock','装备布阵',hud()+'<p class="note">'+ruleTip+'</p><div class="rigBoard"><span></span><span>后槽</span><span>前槽</span>'+
 arr(j.rig.length/2).map(y=>'<b>'+lanesOf(j.rig)[y]+'路</b>'+[2*y,2*y+1].map(k=>{
  const slot=T.slot(j.rig,k);if(slot>=0&&slot!==k)return '';
  const a=T.parts[j.rig[k]];
  return button('socket',a?gearIcon(a.id)+a.name+' · '+a.need+' 充能':'＋ 置入','tile '+(a?.size===2?'wide ':'')+(a?.id===picked?'chosen':''),idx(k)+(a?' title="'+a.desc+'"':''));
 }).join('')).join('')+'</div><p class="note">'+detail+'</p>'+
 '<div class="bag">'+j.owned.map(i=>button('choosePart',gearIcon(i)+tName(i)+' · '+(j.rig.includes(i)?'已装':'库存'),'tile '+(picked===i?'chosen':''),idx(i)+' title="'+T.parts[i].desc+'"')).join('')+'</div>'+
 '<div class="actions">'+button('unmount','移入库存','light',picked<0||!j.rig.includes(picked)?'disabled':'')+
 (port?'':button('scrap','出售'+(selectedPart?' · '+Math.floor(selectedPart.cost/2)+' 金':''),'outline',picked<0?'disabled':''))+
 button(port==='between'?'bcPrep':port?'toPort':'backYard',port==='between'?'返回整备':port?'返回航路':'完成布阵','gold')+'</div>',null,true);
}
// Post-battle counterfactual. Runs on fresh copies; it never advances the expedition.
function lab(){
 const a=G.decode(matchCodes[0]),b=matchCodes[1], base=R.score(state).total;
 const cards=[];
 for(let k=0;k<a.rig.length;k+=2){
  const slots=[...a.rig];if(slots[k]===slots[k+1])continue;
  [slots[k],slots[k+1]]=[slots[k+1],slots[k]];
  const alt={...a,rig:slots.join('')},match=G.duel(G.encode(alt),b);
  if(match.config.first!==config.first||match.config.reverseDeal!==config.reverseDeal)continue;
  let replay=R.create(match.config),hits=0,peak=0;
  for(const move of match.actions){
   const res=R.play(replay,move);
   if(!replay.turn){
    const count=res.events.filter(e=>e.type==='fire').length;hits+=count;peak=Math.max(count,peak);
   }
   replay=res.state;
  }
  const [l,r]=R.score(replay).total;
  const diff=(l-r)-(base[0]-base[1]);
  cards.push('<article><h3>'+lanesOf(a.rig)[k/2]+'路换位　'+l+' ∶ '+r+'</h3><p>'+[slots[k],slots[k+1]].map(i=>i==='X'?'空':tName(i)).join(' → ')+'　净胜分变化 '+format(diff)+'</p><p>共点火 '+hits+' 次　单手最多 '+peak+' 件</p></article>');
 }
 const fired=log.filter(e=>e.p===0).map(e=>e.events.filter(x=>x.type==='fire').length);
 panel('lab','换位推演','<p class="note">双方沿用本场的牌序、先手和战术。每次只对调一路的前后槽，双方会根据新局面重新决策。结果不计入远征。</p>'+
 '<div class="help"><article><h3>本场　'+base.join(' ∶ ')+'</h3><p>'+mapNames(a.rig)+'</p><p>共点火 '+fired.reduce((x,y)=>x+y,0)+' 次　单手最多 '+Math.max(0,...fired)+' 件</p></article>'+cards.join('')+'</div>'+
 (cards.length?'':'<p class="note">没有可单独对调的槽位，或两份战码的身份相同。</p>')+'<div class="actions">'+button('close','回到结算','gold')+'</div>',finish);
}
function results(j){
 const code=formation(j);draftCode=code;enemyCode=matchCodes[1];
 panel('journeyEnd',j.hp?'抵达空都':'远征中止',hud()+'<div class="result"><h3>'+j.wins+' 场胜利</h3><p>'+mapNames(j.rig)+'</p><hr><p>'+
 j.history.map(([t,d,a,b],n)=>'第 '+(n+1)+' 站 · '+['本地模拟','导入战阵','亲自指挥'][t]+' · '+R.decks[d].name+'　'+a+' ∶ '+b).join('<br>')+'</p></div>'+
 codeInput('mycode','最终阵容码',code,true)+'<p class="note">保留 '+code.slice(0,3)+' 阵容码，可在演武中复现牌组和装备阵列。</p><div class="actions">'+button('rejourney','再启程','gold')+button('home','返回练习')+'</div>',null,true);
 $('mycode').value=code;
}

function guideStart(){start({decks:[1,0],first:0,seed:23});guide=true;hint()}
function confirmLeave(next){
 if(!journey&&state.moves===0||!journey&&state.over)return next();
 panel('confirm','离开当前对局？','<p class="note">开始新牌局后，当前'+(journey?'远征进度和装备':'战斗进度')+'将清除。</p><div class="actions">'+button('close','返回')+button('confirm','继续','gold')+'</div>');
 $('modal').querySelector('[data-ui="confirm"]').onclick=next;
}
function select(i){
 if(!myTurn())return;
 selected=selected===i?-1:i;paint();effect('tap')
}
function handle(key,i,slot){
 if(key!=='sound'&&key!=='select'&&key!=='confirm')effect('tap');
 const j=journey;
 if(key==='trNext')District.leave();
 if(/^tr[A-Z]/.test(key))return roadUI.handle(key,i,j,config,state);
 if(key==='rtMy')return reviewUI.show(window.ArcReview.trace(config,log.map(e=>e.a),j.match.teams.map(t=>t.stance)));
 if(key.startsWith('rt'))return reviewUI.handle(key,i);
 if(key.startsWith('bc'))return cupView.handle(key,i,j);
 switch(key){
 case 'vista':unpreview();panel('vista',$('portName').textContent,'<div class="panorama">'+button('close','返回战场')+'</div>');break;
 case 'close':back();break;
 case 'log':showLog();break;
 case 'help':showHelp();break;
 case 'sound':sound=!sound;$('sound').innerHTML=icon(sound?'sound':'mute');effect('tap');notify(sound?'已开启音效':'已静音');break;
 case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('请使用浏览器全屏快捷键 F11'));break;
 case 'setup':showSetup();break;
 case 'format':setup.four=!!i;showSetup(false);break;
 case 'pick':setup.deck=i;showSetup(false);break;
 case 'foe':setup.foe=i;showSetup(false);break;
 case 'diff':setup.diff=i;showSetup(false);break;
 case 'initiative':setup.first=i;showSetup(false);break;
 case 'go':confirmLeave(()=>start({seed:rand(),decks:[setup.deck,setup.foe],first:setup.first,four:setup.four,rigs:setup.four?[setup.deck,setup.foe].map(d=>V.paths4[d][0][1]):[null,null]},'practice',setup.diff));break;
 case 'guide':guide=!guide;hint();break;
 case 'tutorial':confirmLeave(guideStart);break;
 case 'library':library();break;
 case 'contrast':comparePair();break;
 case 'switchPair':enterPair(false,!config.pair.good);break;
 case 'pairLab':pairLab();break;
 case 'pairPick':pairIndex=i;pairOrder=pairExamples[i];pairLab();break;
 case 'pairSwap':pairSwap=!pairSwap;pairLab();break;
 case 'pairRestore':pairOrder=pairExamples[pairIndex];pairSwap=false;pairLab();break;
 case 'pairSeed':pairOrder=rand();pairLab();break;
 case 'pairAuto':case 'pairHand':confirmLeave(()=>enterPair(key==='pairHand'));break;
 case 'school':school();break;
 case 'school0':case 'school1':trials[Number(key.slice(-1))]=i;school();break;
 case 'phase0':case 'phase1':steps[Number(key.slice(-1))]=i;school();break;
 case 'reseed':practiceSeed=rand();school();break;
 case 'trialManual':confirmLeave(()=>enterSchool(true));break;
 case 'trialAuto':confirmLeave(()=>enterSchool(false));break;
 case 'showmatch':branch=false;watchMatch(0);break;
 case 'branch':branch=!branch;watchMatch(13);break;
 case 'frame':watchMatch(i);break;
 case 'takeOver':confirmLeave(takeOver);break;
 case 'showcard':{
  const n=state.board.findIndex(u=>u?.owner===0&&u.id===i);
  if(n>=0&&document.body.hasAttribute('data-district')){
   window.ArcHistory({state,R,log,cell:n,panel:(type,title,body)=>panel(type,title,body,()=>library(true)),portrait,pattern,cellName,team});
  }else inspect(i,'',()=>library(true));
  break;
 }
 case 'select':if(myTurn())select(i);else inspect(state.hands[0][i]);break;
 case 'skill':{
   const d=R.decks[state.decks[i]];
   if(R.truce(state)){notify('整备期间领袖技未解锁，第 5 手起可用');break}
   if(i||!myTurn()||state.used[0]){panel('skill',d.leader+' · '+d.skill,'<p class="note">'+d.skillDesc+'<br>'+(state.used[i]?'本场已施放':'每场可用一次')+'</p>');break}
   {const hovered=focus;armed=!armed;paint();if(hovered>=0)preview(hovered)}break;
 }
 case 'item':panel('gear',R.items[i].name,'<p class="note">'+R.items[i].desc+'</p>');break;
 case 'mulligan':checked=[];mulligan();break;
 case 'check':checked=checked.includes(i)?checked.filter(k=>k!==i):checked.concat(i);mulligan();break;
 case 'swap':state=R.swap(state,0,checked);guide=false;selected=-1;armed=false;hide();paint();notify('已更换 '+checked.length+' 张手牌');break;
 case 'rackReplay':{
  const row=$('modal').querySelector('[data-ui=rackReplay][data-idx="'+i+'"]');
  if(!row||!log[i])break;
  replayRack={side:Number(row.dataset.side),slot:Number(row.dataset.slot)};
  replayBack=null;replay(i);break;
 }
 case 'replay':replayRack=null;replayBack=onClose;replay(0);break;
 case 'next':replay(replayIndex+1);break;
 case 'seekResult':replayRack=null;replayBack=finish;replay(i);break;
 case 'seek':replay(i);break;
 case 'branchTurn':{
  if(!state.over||!log[i]||log[i].p||log[i].a.pass)break;
  const record=window.ArcReview.trace(config,log.map(e=>e.a),j.match.teams.map(t=>t.stance));
  const step=record.steps.findIndex(x=>x.s.moves===i);
  if(step>=0)reviewUI.show(record,step);
  break;
 }
 case 'prev':replay(replayIndex-1);break;
 case 'closeOut':
  if(canCloseOut())panel('closing','交给战术收尾？','<p class="note">对方已无落点。按当前战术自动下完本盘，可能用掉领袖技'+(L.series(journey)?'、轮换王牌和想留给下一盘的手牌':'')+'。</p><div class="actions">'+button('close','继续手动','light')+button('acceptClose','托管本盘余下回合','gold')+'</div>');
  break;
 case 'acceptClose':if(screen==='closing')skip(true);break;
 case 'skip':skip();break;
 case 'speed':fast=!fast;paint();break;
 case 'again':start(battle==='practice'?{...config,seed:rand()}:config,battle,difficulty,timeline);break;
 case 'finish':finish();break;
 case 'board':hide();break;
 case 'travel':if(screen==='setup'){tour4=setup.four;caravan=true;far=true}heroChoice=screen==='setup'?setup.deck:state.decks[0];travel();break;
 case 'tripHero':heroChoice=i;route=0;travel();break;
 case 'starter':route=i;travel();break;
 case 'depart':confirmLeave(embark);break;
 case 'windowShop':openShelf();break;
 case 'hunt':{
  const m=j.market.monster;
  start({seed:m.seed,first:0,four:true,rosters:[j.roster,m.roster],rigs:[j.rig,m.rig],decks:[j.deck,m.deck]},'field',patrolLevel(j));break;
 }
 case 'escort':if(M.trade(j))openShelf();break;
 case 'chance':if(M.event(j))openShelf();break;
 case 'offer':focusOffer(i);showShelf();break;
 case 'swapOut':outgoing=i;showShelf();break;
 case 'sign':if(M.buy(j,recruit,outgoing)){effect('coin');openShelf()}break;
 case 'newOffers':if(M.refresh(j))openShelf();break;
 case 'cash':if(M.cash(j))openShelf();break;
 case 'smith':
  if(j.market.offers.some(o=>o.loot)){
   panel('unclaimed','还有未领取的战利品','<p class="note">可在市集换入或折成 2 金。前往工坊时自动折换。</p><div class="actions">'+button('returnShelf','回去选牌')+button('sellLoot','折换并前往工坊','gold')+'</div>',showShelf);break;
  }
  enterYard();break;
 case 'sellLoot':if(M.cash(j))enterYard();break;
 case 'returnShelf':openShelf();break;
 case 'fight':if(j.long){start({seed:j.patrolSeed,first:0,four:!!j.four,rosters:[j.roster,null],rigs:[j.rig,j.patrolRig],decks:[j.deck,j.patrol]},'field',patrolLevel(j));break}start({seed:rand(),first:0,gear:[j.gear,[]],decks:[j.deck,j.patrol]},'field',j.stage-1);break;
 case 'trade':j.gold+=j.trade;if(j.long){toDraft('护送商船 +'+j.trade+' 金。');break}toShop('商船抵达，获得 '+j.trade+' 金。');break;
 case 'salvage':j.gear.push(j.treasure);toShop('取得 '+R.items[j.treasure].name+'。');break;
 case 'buy':if(j.stock.includes(i)&&!j.gear.includes(i)&&j.gear.length<3&&j.gold>=R.items[i].cost){
   j.gold-=R.items[i].cost;j.gear.push(i);rewardText='已装备 '+R.items[i].name+'。';effect('coin');shop()}break;
 case 'sell':if(j.gear.includes(i)){j.gear=j.gear.filter(x=>x!==i);j.gold+=Math.floor(R.items[i].cost/2);rewardText='已售出 '+R.items[i].name+'。';shop()}break;
 case 'refresh':if(j.gold){j.gold--;toShop('刷新消耗 1 金。')}break;
 case 'shop':j.imported=readCode('theircode');if(j.long)yard();else shop();break;
 case 'plan':if(j.cup)cupView.prep(j);else plan();break;
 case 'stance':j.imported=readCode('theircode');j.stance=i;plan();break;
 case 'duel':duel(false);break;
 case 'manual':duel(true);break;
 case 'copy':$('mycode').select();try{if(document.execCommand('copy'))modal.querySelector('[data-ui="copy"]').textContent='已复制';else throw new Error()}catch{modal.querySelector('[data-ui="copy"]').textContent='按 Ctrl+C'}break;
 case 'codes':codes();break;
 case 'example':$('mycode').value=G.encode({deck:1,gear:[3,4,5],stance:1,stage:3,seed:23});$('theircode').value=G.encode({deck:0,gear:[0,2,7],stance:0,stage:3,seed:54});codePreview();break;
 case 'proceed':proceed();break;
 case 'home':openFour();if(!internal)roadUI.handle('trEntry');break;
 case 'rejourney':start({decks:[heroChoice,(heroChoice+1)%3],seed:rand()});travel();break;
 case 'leaveTrip':panel('leave','放弃这次远征？','<p class="note">本趟金币和装备会丢失。</p><div class="actions">'+button('returnTrip','继续远征')+button('home','放弃','gold')+'</div>',null,true);break;
 case 'returnTrip':if(j.long)stopover();else encounter(true);break;
 case 'lab':lab();break;
 case 'mode':far=!!i;tour4=i>=2;caravan=i===3;route=0;travel();break;
 case 'demo':confirmLeave(demo);break;
 case 'save':
   panel('save','保留本站进度','<p class="note">复制并自行保管续航码。下次在英雄远征中选择输入续航码，回到这一站做选择之前。关闭页面不会自动保存。</p>'+
    '<textarea id="mycode" readonly spellcheck="false"></textarea><div class="actions">'+button('toPort','返回航路')+button('copy','复制','gold')+'</div>',stopover);
   $('mycode').value=V.pack(j);break;
 case 'resume':restorePanel();break;
 case 'loadTrip':{
   let saved;try{saved=V.unpack($('checkpoint').value.trim())}catch(e){$('problem').textContent=e.message;break}
   confirmLeave(()=>continueTrip(saved));break;
 }
 case 'wingHelp':config.clue=!config.clue;paint();break;
 case 'wingGo':hide();advance();break;
 case 'readRig':
  if(document.body.hasAttribute('data-district'))return window.ArcLoadout({state,p:i,R,F,panel,icon,slot,log});
  panel('readRig',team(i)+'装备阵列','<p class="note">'+ruleTip+'</p><p class="note">'+(state.trail?roadUI.rigText:mapNames)(state.rigs[i])+'</p>'+partsList(state.rigs[i]));break;
 case 'toPort':stopover();break;
 case 'event':routeEvent();break;
 case 'loot':if(V.acquire(j,i))toDraft('获得 '+tName(i));break;
 case 'hire':recruit=i;draft();break;
 case 'retire':outgoing=i;draft();break;
 case 'reroll':if(j.gold>=2){j.gold-=2;toDraft('重新招募 −2 金')}break;
 case 'passDraft':toYard('现有阵容已保留。');break;
 case 'confirmDraft':if(V.swap(j,recruit,outgoing)){
    const msg=R.cards[recruit].name+' 替换了 '+R.cards[outgoing].name+'。';
    if(j.drafts>0)toDraft(msg);else toYard(msg);
   }break;
 case 'purchase':if(j.stock.includes(i)&&j.gold>=T.parts[i].cost&&V.acquire(j,i)){
   j.gold-=T.parts[i].cost;rewardText=tName(i)+(j.rig.includes(i)?' 已装入。':' 已入库，请在布阵时放入槽位。');effect('coin');yard()}break;
 case 'restock':if(j.gold>0){j.gold--;toYard('换货 −1 金。')}break;
 case 'repair':if(j.hp<(j.cup?3:4)&&!j.repaired&&j.gold>=7){j.gold-=7;j.hp++;j.repaired=true;rewardText='耐久 +1。';yard()}break;
 case 'review':panel('review','出战牌组 · 12 张','<div class="grid">'+j.roster.map(id=>'<div class="tile">'+portrait(id)+'<div><b>'+R.cards[id].name+'　'+R.cards[id].power+'</b> '+(j.marketRun?K.badge(id,j.deck):'')+'<small>'+R.cards[id].desc+(j.marketRun&&id<3&&id!==j.deck?'　'+Base.four.mercenaries[id].desc:'')+'</small></div></div>').join('')+'</div>',yard);break;
 case 'dock':picked=-1;dock(screen==='port');break;
 case 'choosePart':picked=picked===i?-1:i;dock(screen==='betweenDock'?'between':screen==='preDock');break;
 case 'socket':
   if(picked<0){if(j.rig[i]!=='X')picked=+j.rig[i]}
   else if(j.owned.includes(picked)){j.rig=T.put(j.rig,picked,i,!!(j.cup&&!j.four));picked=-1}
   dock(screen==='betweenDock'?'between':screen==='preDock');break;
 case 'unmount':if(picked>=0){j.rig=j.rig.replaceAll(String(picked),'X');picked=-1;dock(screen==='betweenDock'?'between':screen==='preDock')}break;
 case 'scrap':if(screen==='dock'&&j.owned.includes(picked)){
   j.gold+=Math.floor(T.parts[picked].cost/2);
   j.rig=j.rig.replaceAll(String(picked),'X');j.owned=j.owned.filter(v=>v!==picked);rewardText='已出售 '+tName(picked)+'。';picked=-1;dock();
   }break;
 case 'backYard':yard();break;
 case 'command':duel(true);break;
 case 'journeyInfo':panel('info',j?'远征行囊':'战码信息',(j?hud():'')+'<p class="note">己方 · '+(state.rigs[0]?mapNames(state.rigs[0]):names(state.gear[0]))+'<br>对方 · '+(state.rigs[1]?mapNames(state.rigs[1]):names(state.gear[1]))+'</p>');break;
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-ui]');if(b&&!b.disabled)handle(b.dataset.ui,Number(b.dataset.idx),e.target.closest('[data-socket]')?.dataset.socket.split('-')[1]);
});
document.addEventListener('contextmenu',e=>{
 const c=e.target.closest('[data-ui="select"]');
 if(c&&!modal.open){e.preventDefault();inspect(state.hands[0][Number(c.dataset.idx)])}
});
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||modal.open)return;
 if(e.key==='Escape'&&myTurn()){armed=false;selected=-1;paint()}
 else if(/^[1-4]$/.test(e.key)&&Number(e.key)<=state.hands[0].length)select(Number(e.key)-1);
 else if(e.key.toLowerCase()==='s'&&myTurn())handle('skill',0);
});
function mountField(){
 document.body.classList.toggle('four',R.H===4);
 document.querySelector('.table').setAttribute('aria-label',boardName(R.H===4));
 if($('field').childElementCount===R.W*R.H)return;
 $('field').innerHTML=arr(R.W*R.H).map(i=>'<button class="cell" id="c'+i+'"></button>').join('');
for(let i=0;i<R.W*R.H;i++){
 const b=$('c'+i);
 b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')preview(i)});
 b.addEventListener('pointerleave',unpreview);b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))preview(i)});b.addEventListener('blur',unpreview);
 b.addEventListener('click',()=>{
   const u=state.board[i];
   if(u&&document.body.hasAttribute('data-district')){unpreview();return window.ArcHistory({state,R,log,cell:i,panel,portrait,pattern,cellName,team})}
   if(u){inspect(u.id,team(u.owner)+' · 当前战力 '+u.power+' · 连阵 '+R.group(state,i).length+' 张',null,u.owner);return}
   if(!myTurn())return;
   if(!empty(i)){notify('只能部署在自己的蓝色空地上');return}
   if(selected<0){notify('先选择一张手牌');return}
   execute(actionAt(i));
 });
}
}
// Rehearse both sides at any growth stage. Keep the same draw permutation until explicitly rerolled.
const K=window.ArcCounter({button,idx,portrait,icon,pattern,hud,mapNames,ribbon,choices});
const C=window.ArcCup,F=window.ArcForge,L=window.ArcTrail,rootSupply=window.ArcSupply;
function roadRole(id){
 const t=journey.match.teams[0];
 const label=config.vows[0]?.card===id?'明约':L.series(journey)&&t.core===id?(t.burn?'燃魂':'王牌'):t.sub===id?'替补':config.kept[0]===id?'暗留':'';
 return label?'<span class="cupRole">'+label+'</span>':'';
}
const roadUI=window.ArcTrailView({internal,button,idx,portrait,icon,pattern,choices,panel,stances,rand,confirmLeave,home:openFour,coin:()=>effect('coin'),
 exercise(j,cfg,auto){
  journey=j;challenge=j.enemy;
  start(cfg,auto?'auto':'manual',1,auto?L.simulate(j,cfg):null);
 },
 begin(j,immediate=false){
  District.leave();
  epoch++;resumeTask=null;busy=true;selected=-1;armed=false;journey=j;
  if(immediate)return roadUI.handle('trPlay',0,j);
  roadUI.advance(j);
 },
 play(cfg,auto){
  challenge=journey.match.teams[1];
  start({...cfg,gameNo:journey.match.history.length+1},auto?'auto':'manual',1,auto?L.simulate(journey,cfg):null);
 }
});
function cupRole(id){
 const t=journey.match.teams[0];
 const role=id===t.core?(t.burn?'燃魂 +6':'王牌'):id===t.sub?'替补':id===t.legacy?'传承 +3':id===config.kept[0]?'留牌':'';
 return role?'<span class="cupRole">'+role+'</span>':'';
}
const cupView=window.ArcCupView({button,idx,portrait,icon,pattern,choices,panel,hud,mapNames,stances,rand,confirmLeave,
 activate(j){
  epoch++;resumeTask=null;busy=true;selected=-1;armed=false;journey=j;
  if(j.campaign)stopover();else cupView.prep(j);
 },
 play(cfg,auto){
  challenge=journey.match.teams[1];
  start({...cfg,cup:true,gameNo:journey.match.history.length+1},auto?'auto':'manual',1,auto?C.simulate(journey,cfg):null);
 },
 dock(){picked=-1;dock('between')},shop:openShelf,home:openFour
});
const reviewUI=window.ArcReviewView({button,idx,choices,panel,portrait,icon,unit,side,finish,entry:cupView.entry});
function focusOffer(id){
 const j=journey;
 recruit=id;outgoing=id>=0&&id<3?Base.four.mercenary(j.deck,j.roster):-1;
}
function openShelf(){
 const list=journey.market.offers;
 focusOffer((list.find(o=>o.cost===0)||list.find(o=>o.id<3)||list[0])?.id??-1);
 showShelf();
}
function showShelf(){
 const j=journey,preview=!j.market.route;
 panel('counter',(preview?'货架预览　·　':'')+j.market.name,K.shelf(j,recruit,outgoing,preview),preview?stopover:null,!preview);
}
function enterYard(){
 const j=journey;
 if(!j.market.visited){j.market.visited=true;toYard(j.market.message)}
 else{rewardText=j.market.message;yard()}
}
const pairExamples=[138,102,102];
let pairIndex=0,pairSwap=false,pairOrder=pairExamples[0];
function pairLab(){
 panel('pair','双英雄试阵　·　同价对决',K.pairView(pairIndex,pairSwap,pairOrder,pairOrder===pairExamples[pairIndex]&&!pairSwap),()=>showSetup());
}
function enterPair(manual,good=!pairSwap){
 const line=[P.pair(pairIndex,good),P.pair(pairIndex,pairSwap)];
 const codes=line.map(({deck,roster,rig,stance},i)=>G.encode({deck,roster,rig,stance,gear:[],seed:pairOrder*2+i,stage:7}));
 const round=G.duel(...codes);
 matchCodes=codes;challenge=line[1];journey=null;
 start({...round.config,pair:{good}},manual?'manual':'auto',1,manual?null:round.actions);
}
function comparePair(){
 // Swap only the player's shopping list, retaining the exact opposing formation and deal.
 const original=G.decode(matchCodes[0]), good=config.pair.good;
 const test=P.pair(pairIndex,!good);
 const other=G.encode({...original,roster:test.roster,rig:test.rig});
 const run=G.duel(other,matchCodes[1]);
 if(run.config.first!==config.first||run.config.seed!==config.seed||run.config.reverseDeal!==config.reverseDeal)return notify('先手或牌序已改变，无法比较');
 let s=R.create(run.config);
 const different=run.actions.map(a=>{
  const p=s.turn, id=s.hands[p][a.slot],before=R.score(s).total[p];
  const r=R.play(s,a);s=r.state;return {p,id,events:r.events,gain:R.score(s).total[p]-before};
 });
 const report=(chosen,total,steps)=>{
  const g=R.mercenary(original.deck,original.roster);
  const n=steps.findIndex(e=>!e.p&&e.id===g),move=steps[n];
  const k=move?.events.findIndex(x=>x.type==='merc')??-1;
  const delta=k<0?0:move.events.slice(k+1).reduce((v,e)=>v+(e.delta||0)*(e.owner===0?1:-1),0);
  const fired=steps.filter(x=>x.p===0).flatMap(x=>x.events).filter(x=>x.type==='fire').length;
  return '<section><h3>'+chosen.name+'　·　'+chosen.cost+' 金</h3><p class="scoreLine">'+total.join(' ∶ ')+'</p>'+
    '<p>整局点火 '+fired+' 次　·　'+(n<0?'未打出副英雄':'第 '+(n+1)+' 手打出副英雄')+'</p>'+
    '<p>'+(n<0?'未发动副英雄能力。':('该手得分 '+format(move.gain)+'　·　'+R.mercenaries[g].name+(k<0?'未发动':'净战力 '+format(delta))))+'</p>'+
    '<p class="clue">'+chosen.tip+'</p></section>';
 };
 const a=R.score(state).total,b=R.score(s).total;
 panel('contrast','同序对照　·　'+R.cards[original.deck].name,
  '<p class="note">保留同一对手、先手与抽牌位置，只换我方同价牌组和摆位。双方按新局面重算。</p>'+
  '<div class="duo">'+report(P.pair(pairIndex,good),a,log)+report(test,b,different)+'</div>'+
  '<p class="note">右侧为推演。换阵后净胜分变化 <em>'+format((b[0]-b[1])-(a[0]-a[1]))+'</em>。副英雄净战力只计算额外技能带来的增减，不含线路分。</p>'+
  '<div class="actions">'+button('close','回到结算','outline')+button('switchPair','观看另一种搭配','gold')+'</div>',finish);
}
let trials=[1,2],steps=[2,2],practiceSeed=10101;
const degree=['起步','中期','成型'];
const trialTips=[
 '把风翼放到有第二名友军支援的路线，借中路鸣铃点亮两翼。',
 '保留疾风隼和天际信使的穿刺。用火种带动鸣铃，别让雷矛独守空路。',
 '前四手先布置反复共鸣的队员。让鸣铃同时给星核和棱镜充能。',
 '星核留在中上路，等队友连片再踩魔晶。成型后转为抢地保护连阵。',
 '雷矛和月刃在对方有强敌时更有用。先搭好连阵，再用霜降反抢落点。',
 '让逆流阀贴着双格装置，敌人夺地干扰时，其他路线便能得到充能。'
];
function school(){
 const pick=(which)=>{
  const x=trials[which],y=steps[which],obj=V.trial(x,y);
  const adds=obj.roster.filter(id=>!Base.decks[obj.deck].cards.includes(id)).map(id=>R.cards[id].name);
  return '<section><div class="tile">'+portrait(obj.deck)+'<h3>'+team(which)+' · '+Base.decks[obj.deck].leader+'</h3></div>'+
   '<div class="trialPicks">'+choices('school'+which,V.paths4.flat().map(item=>item[0]),x)+'</div>'+
   '<div class="row tight">'+choices('phase'+which,degree,y)+'</div>'+
   '<p class="note"><em>装备合计 '+obj.cost+' 金　·　'+stances[obj.stance]+'</em><br>'+mapNames(obj.rig)+'</p>'+
   '<p>换入　'+(adds.join('、')||'初始牌组')+'</p><p class="clue">'+trialTips[x]+'</p></section>';
 };
 panel('school','四路 · 构筑演练','<p class="note">分别选择两队流派和阶段。双方英雄和牌序编号不变时，洗牌顺序与先手相同。战斗不计远征。</p>'+
 '<div class="duo">'+pick(0)+pick(1)+'</div><div class="actions">'+button('pairLab','双英雄试阵')+button('reseed','换牌序 · '+practiceSeed,'light')+button('trialManual','亲自迎战')+button('trialAuto','战术对决','gold')+'</div>',()=>showSetup());
}
function enterSchool(manual){
 const line=trials.map((id,i)=>V.trial(id,steps[i]));
 const codes=line.map(({deck,roster,rig,stance},i)=>G.encode({deck,roster,rig,stance,gear:[],seed:practiceSeed*2+i,stage:7}));
 const round=G.duel(...codes);
 matchCodes=codes;challenge=line[1];journey=null;
 start({...round.config,school:true},manual?'manual':'auto',1,manual?null:round.actions);
}
function tradeoffs(j){
 const reach=list=>list.filter(id=>R.cards[id].range.some(([dx])=>dx===2)).length;
 const links=list=>list.filter(id=>[8,9,10,14,15,17].includes(id)).length;
 let next=j.roster.map(id=>id===outgoing&&recruit>=0?recruit:id);
 const shift=fn=>fn(j.roster)+(outgoing>=0&&recruit>=0?' → '+fn(next):'');
 return '<p class="note">可跨两格　'+shift(reach)+' 张　·　共鸣被动　'+shift(links)+' 张'+
 (internal&&reach(next)<2?'　<em>远程落点较少，小心被封路。</em>':'')+'</p>';
}

const showcase=window.ArcMatch;
let frame=0,branch=false;
function watchMatch(n){
 frame=n;
 const {state:s,cell,events,total,note}=showcase.read(n,false,branch);
 const last=branch?showcase.altLength:showcase.length;
 const tiles=s.board.map((u,i)=>{
  const land=s.land[i],color=u?side(u.owner):land>=0?side(land)+' owned':'';
  return '<div class="cell '+color+(cell===i?' lastTile':'')+'">'+(u?unit(u):'<div class="rune">'+icon([7,12].includes(i)?'crystal':land>=0?'gem':'rune')+'</div>')+'</div>';
 }).join('');
 const fired=events.filter(e=>e.type==='fire').map(e=>tName(e.part)+(e.fallback?'（保底）':'')).join(' → ');
 const label=n?((n%2?'赤羽':'星轨')+'　'+events[0].text+(fired?'　·　'+fired:'')):'整备　·　四路八槽';
 const up=s.turn?'星轨':'赤羽';
 panel('record','<span class="ice">赤羽 '+total[0]+'</span>　∶　<span class="fire">'+total[1]+' 星轨</span>',
 '<div class="note">'+(branch?'假设推演 · 提前星潮':'双队实战')+'　·　第 '+n+' / '+last+' 手　·　'+label+'</div>'+
 '<div class="replayGrid record">'+tiles+'</div><p class="note recordNote">'+note+'</p>'+
 '<div class="row tight">'+(branch?[0,13,14,17,19,20,last]:[0,4,8,11,13,17,last]).map(k=>button('frame',k===0?'开局':k===last?'终局':'第 '+k+' 手','choice '+(k===n?'chosen':''),idx(k))).join('')+'</div>'+
 '<div class="actions">'+button('frame','上一步','outline',n?idx(n-1):'disabled')+
 ((s.over||Base.four.legal(s)[0].pass)?'':button('takeOver','接管'+up,'gold'))+button('frame','下一步','outline',s.over?'disabled':idx(n+1))+
 button('branch',branch?'回到双队实战':'推演 · 提前星潮','light')+'</div>'+
 '<p class="note">'+(branch?'前 13 手与实战一致，此后为赛后推演。':'两队各自选牌与落点。推演从第 13 手分支。')+'接管后对手由精锐 AI 操作，接管星轨时棋盘左右翻转。</p>');
}
function takeOver(){
 const {cfg,actions}=showcase.read(frame,frame%2===1,branch);
 start(cfg,'practice',1);epoch++;resumeTask=null;
 for(const a of actions)execute(a,false,true);
 busy=false;advance();
}
function openFour(){
 far=tour4=caravan=true;
 start({seed:43,four:true,decks:[1,0],first:0,rigs:['XX43XXXX','XX40XXXX']},'practice',0);
}
window.ArcGrip({arena:$('arena'),allowed:()=>!modal.open&&document.body.hasAttribute('data-district')&&myTurn(),
 slot:()=>selected,choose:select,preview,reset:unpreview,empty,play:i=>execute(actionAt(i))});
openFour();
if(!internal)roadUI.handle('trEntry');
})();
