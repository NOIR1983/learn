// Route, card counter and party comparison. Only the market model mutates the run.
(function(root){
'use strict';
root.ArcCounter=({button,idx,portrait,icon,pattern,hud,mapNames,ribbon,choices})=>{
 const R=root.ArcRules.four,M=root.ArcMarket,V=root.ArcVoyage,G=root.ArcGhost,P=root.ArcPairs;
 const title=id=>R.cards[id].name;
 const look=id=>id<3?R.mercenaries[id]:null;
 const tag=(id,deck)=>id===deck?'主将':id<3?'副英雄':M.tier(id);
 const ally=(deck,roster)=>R.mercenary(deck,roster);
 const badge=(id,deck)=>id>=24?'<span class="rank rank'+root.ArcRules.trail3.tier(id)+'">'+(root.ArcRules.trail3.tier(id)?'精良':'普通')+'</span>':'<span class="rank rank'+R.tier(id)+'">'+tag(id,deck)+'</span>';
 const comp=(deck,roster)=>{
  const m=ally(deck,roster);
  return m<0?'':('　＋　'+title(m)+' · '+look(m).name);
 };
 function port(j){
  const m=j.market,x=m.monster,e=m.event,f=G.decode(j.npcCode),c=V.bounties[j.contract];
  return '<section class="landing">'+hud()+ribbon(j)+
    '<p class="note">本关　'+R.decks[j.foe].leader+comp(f.deck,f.roster)+'　·　'+mapNames(f.rig)+'</p>'+
    '<div class="grid">'+
    button('hunt',portrait(x.face)+'<h3>'+x.name+'</h3><strong>狩猎　·　'+title(x.drop)+'</strong><small>'+x.desc+'</small><small>胜得 2 金和掉落牌，平 2 金，败 1 金。败不扣耐久。</small><small><em>'+c[0]+'　+2 金</em>　'+c[1]+'</small>','tile vertical wild')+
    button('escort','<span class="trinket">'+icon('coin')+'</span><h3>护送商船</h3><strong>立即领取 '+j.trade+' 金</strong><small>避开野怪。直达'+m.name+'，可在招募和装备之间分配预算。</small><small>现有 '+j.gold+' 金　→　到店 '+(j.gold+j.trade)+' 金</small>','tile vertical')+
    button('chance','<span class="trinket">'+icon('crystal')+'</span><h3>'+e.name+'</h3><strong>随机奇遇</strong><small>'+e.desc+'</small>'+(!e.enabled?'<small class="fire">'+e.reason+'</small>':''),'tile vertical omen',e.enabled?'':'disabled')+
    '</div><div class="shopIntro"><div><strong>'+m.name+'</strong>　<span class="merchantDeal">'+m.deal+'</span><small>'+m.offers.map(o=>title(o.id)+' '+o.cost+'金').join('　')+'</small></div>'+button('windowShop','先看货','outline')+'</div>'+
    '<p class="note">三选一　·　随后逛市集与工坊，再迎战守关者。野怪掉落可折 2 金。</p>'+
    '<div class="actions">'+button('leaveTrip','放弃远征','light')+button('save','保留续航码')+button('dock','战前调位')+'</div></section>';
 }
 function combo(id,roster){
  if(id<0)return '';
  const normal=roster.filter(x=>R.tier(x)===0).length;
  const echo=roster.filter(x=>[8,9,10,14,15,17].includes(x)).length;
  const cross=roster.filter(x=>R.cards[x].range.some(([dx])=>dx===2)).length;
  const support=[cross+' 张跨格牌',echo+' 张共鸣被动',normal+' 张普通牌'][id];
  return '<em>'+look(id).name+'</em>　'+support;
 }
 function shelf(j,id,out,preview){
  const m=j.market, o=m.offers.find(x=>x.id===id),guest=ally(j.deck,j.roster),g=look(id);
  const forced=o&&g&&guest>=0;
  const paid=o&&o.cost<=j.gold;
  const ready=paid&&out>=0;
  const next=o&&out>=0?j.roster.map(x=>x===out?id:x):j.roster;
  const member=g?id:ally(j.deck,next);
  const label=!o?'挑选一张牌':!paid?'金币不足':out<0?'选择换出队员':(o.cost?'支付 '+o.cost+' 金':'免费招募')+' · 换入'+title(id);
  const lost=out<0?'':j.cup&&out===j.legacy?'<span class="fire">换出后将失去传承 +3</span>':out<3?'<span class="fire">失去 '+title(out)+'的'+look(out).name+'</span>':'换出 '+title(out)+'　·　'+R.cards[out].desc;
  const list=m.offers.map(q=>{
   const card=R.cards[q.id];
   return button('offer',portrait(q.id).replace('</div>',pattern(card)+'</div>')+
    '<div class="sticker">'+badge(q.id,j.deck)+'<b>'+(q.cost?q.cost+' 金'+(M.refund(m,q)?' 返 2':''):q.loot?'掉落':'免费')+'</b></div>'+
    '<div class="quote"><b>'+card.name+'</b><span>力 '+card.power+'</span></div>','stockCard grade'+R.tier(q.id)+(id===q.id?' chosen':''),idx(q.id)+' aria-pressed="'+(id===q.id)+'"');
  }).join('');
  let about=o?'<div class="counterInfo"><p><strong>'+title(id)+'</strong>　'+R.cards[id].desc+'　'+(g?'<em>副英雄 · '+g.name+'</em>　'+g.desc:o.loot?o.hint:'')+'</p>'+
   (member>=0?'<small>'+combo(member,next)+'</small>':'<small>只可带一位副英雄。英雄登场会保留原牌效果，主将技能不变。</small>')+'</div>':'<p class="note">本批货物已售罄。可刷新补货或前往工坊。</p>';
  const squad=j.roster.map(k=>{
   const lock=k===j.deck||forced&&k!==guest;
   return button('swapOut',portrait(k)+'<div>'+title(k)+'　'+R.cards[k].power+'<small>'+badge(k,j.deck)+(k===j.legacy?' · 传承 +3':'')+'</small></div>','tile '+(out===k?'chosen':''),idx(k)+' title="'+R.cards[k].desc+'" '+(lock?'disabled':''));
  }).join('');
  return '<section class="counter">'+hud()+'<p class="note">'+(preview?m.desc:(m.message||m.desc))+'　<em>'+(m.paidBack?'本站已返 2 金':m.deal)+'</em></p>'+
   '<div class="shelf">'+list+'</div>'+about+
   (preview?'<div class="actions">'+button('toPort','返回航路','gold')+'</div>':
    '<div class="row flow"><strong>换出一张　·　12 人</strong><span>'+(lost||(forced?'更换副英雄':o?'选一名非主将队员，确认后换牌。':'本命不可换出。'))+'</span></div><div class="squad">'+squad+'</div>'+
    '<div class="actions">'+(m.offers.some(q=>q.loot)?button('cash','掉落折 2 金','light'):'')+
    button('newOffers','刷新 · 1 金','outline',j.gold<1?'disabled':'')+button('sign',label,'gold',ready?'':'disabled')+button('smith','装备工坊　›','outline')+'</div>')+'</section>';
 }
 function pairView(k,swap,seed,example){
  const opts=[P.pair(k,!swap),P.pair(k,swap)],first=opts[0],g=ally(first.deck,first.roster);
  const catalogue=Array.from({length:P.count},(_,i)=>P.pair(i,true).name);
  return '<section class="pairView"><div class="row tight">'+choices('pairPick',catalogue,k)+'</div>'+
   '<div class="pairHead">'+portrait(first.deck)+'<strong>'+title(first.deck)+'　×　'+title(g)+'</strong>'+portrait(g)+'</div>'+
   '<p class="note">'+look(g).name+'　·　'+look(g).desc+'</p>'+
   '<div class="duo">'+opts.map((x,i)=>{
    const diff=x.roster.filter(id=>!opts[1-i].roster.includes(id));
    return '<section><h3>'+(i?'对方':'我方')+'　·　'+(!!i===swap?'联动':'错配')+'　'+x.cost+' 金</h3>'+
      '<p>'+x.tip+'</p><p class="note">'+mapNames(x.rig)+'</p><p>差异牌　'+(diff.map(title).join('、')||'牌组相同')+'</p></section>';
   }).join('')+'</div><p class="note">'+(example?'精选教学局，可切换牌序。':'')+'相同投入，换边保留洗牌位置与先手。费用不含起装与刷新。</p>'+
   '<div class="actions">'+button('pairRestore',example?'精选对局':'还原示例','choice',example?'disabled':'')+button('pairSeed','换牌序 · '+seed,'light')+button('pairSwap','双方换边','outline')+button('pairHand','亲自迎战')+button('pairAuto','战术对决','gold')+'</div></section>';
 }
 return {port,shelf,pairView,badge,comp};
};
})(globalThis);
