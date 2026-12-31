// One public price sheet per stop. No new catalogue entries or save fields.
(function(root){
'use strict';
const D=root.ArcRoad||require('./road.js'), F=root.ArcForge||require('./forge.js');
const titles=['先锋急件','双弦合奏','仿制敌械','熔炉换芯','重装船坞','随队整修'];
const partIds=F.parts.map((_,id)=>id);
const isLink=id=>!!F.parts[id]?.relayText&&[3,10,20].includes(F.parts[id].effect);
const risks=new Set(['wreck','bridge','raid','quarry','duel','salvage']);
function peek(j) {
 if(!j.four||j.pair)return null;
 const c=j.choices?.find(x=>x.type==='shop'),e=j.choices?.find(x=>x.type==='event');
 const m=D.merchants[c?.id??j.shop?.id], ev=D.events[e?.id??j.riskId];
 return {merchant:m,service:titles[m?.group],risk:ev&&((ev.id<12&&[1,4,6,8].includes(ev.id))||ev.options?.some(o=>risks.has(o.kind)))?ev:null};
}
function enter(j,i){
 const option=j.choices?.[i],view=peek(j);
 if(!D.pick(j,i))return false;
 if(option.type==='event'&&view?.risk)j.riskId=option.id;
 else delete j.riskId;
 return true;
}
function available(j){
 const view=peek(j);
 const risk=j.phase==='event'&&view?.risk;
 const m=j.phase==='shop'&&view?.merchant;
 if(!risk&&!m)return [];
 const group=m?m.group:risk.id%6;
 const candidates=new Set(m?j.shop.orderContext.blocked:j.owned);
 if(!m&&j.locked?.type==='part')candidates.add(j.locked.id);
 const mix=((j.seed^Math.imul(j.chapter*8+(j.firstHunt==='return'?0:j.step)+1,2654435761)^Math.imul((m||risk).id+1,1597334677))>>>0);
 function draw(ids,when,salt=0){
  const a=ids.filter(id=>!candidates.has(id)&&when(id));
  if(!a.length)return -1;
  const id=a[(mix+salt*9973)%a.length];candidates.add(id);return id;
 }
 const size=n=>id=>F.parts[id].size===n;
 const offers=[];
 function add(title,items,cost,hp=0,give=-1,heal=0){
  if(items.some(n=>n<0)||!items.length||j.owned.length+items.length-(give>=0?1:0)>64)return;
  const why=j.hp<=hp?'需保留 1 耐久':j.gold<cost?'金币不足':'';
  offers.push({title,items,cost,hp,give,heal:Math.min(4-j.hp,heal),ok:!why,why,travel:risk?0:2});
 }
 if(risk){
  // Both routes use the exact same goods. You always give up the fare.
  const a=draw(partIds,isLink), b=draw(partIds,id=>size(2)(id)&&F.parts[id].group===group,1);
  for(const part of [a,b<0?draw(partIds,size(2),1):b]){
   add('亲自下潜',[part],1,1);
   add('雇船打捞',[part],4);
  }
 }else{
  const sample=(sizeOf,salt=0)=>{
   const item=draw(m.parts,size(sizeOf),salt);
   return item<0?draw(partIds,id=>size(sizeOf)(id)&&F.parts[id].group===group,salt):item;
  };
  switch(group){
   case 0: for(let k=0;k<2;k++)add('闯过封锁线',[sample(1,k)],1,1);break;
   case 1: {
    const link=draw(partIds,id=>isLink(id)&&F.parts[id].effect===3);
    const companion=sample(1,1);
    if(link>=0&&companion>=0)add('明灯与连阵装置',[link,companion],F.parts[link].cost+F.parts[companion].cost-2);
    break;
   }
   case 2: {
    for(const id of F.members(j.boss.rig)){
     if(!candidates.has(id))add('仿制守关装置',[id],Math.max(1,F.parts[id].cost-1));
    }
    if(!offers.length)add('敌阵已备齐 · 军库调剂',[sample(1)],3);
    break;
   }
   case 3: {
    const inputs=j.owned.filter(id=>D.refund(j,id)>0);
    for(const effect of [3,10,20]){
     const item=draw(partIds,id=>isLink(id)&&F.parts[id].effect===effect,effect);
     add('现购接力部件',[item],F.parts[item]?.cost??5);
     for(const id of inputs)add('交付旧件换芯',[item],1,0,id);
    }
    break;
   }
   case 4: for(let k=0;k<2;k++){
    const id=sample(2,k);
    if(id>=0)add('占用一整路',[id],Math.max(1,F.parts[id].cost-2));
   }break;
   case 5: {
    const id=sample(1);
    if(id>=0)add('整修并取货',[id],F.parts[id].cost,0,-1,1);
    break;
   }
  }
 }
 return offers.filter(o=>!o.items.some(id=>j.owned.includes(id)||(j.locked?.type==='part'&&j.locked.id===id)));
}
function accept(j,index){
 if(!Number.isInteger(index)||index<0)return false;
 const offer=available(j)[index];
 if(!offer?.ok)return false;
 const {items,give,cost,hp,heal,travel}=offer;
 if(give>=0){
  if(!D.refund(j,give))return false;
  j.rig=F.remove(j.rig,give); j.paid[give]=0; j.owned.splice(j.owned.indexOf(give),1);
 }
 j.gold-=cost+(2-travel); j.hp+=heal-hp;
 for(const id of items){j.owned.push(id);j.paid[id]=0}
 delete j.riskId;
 if(!D.leave(j))throw Error('交易节点错误');
 j.message=offer.title+' · '+items.map(id=>F.parts[id].name).join('、')+' 已入库，改装后生效。'+(travel?'已领取 2 金路费。':'本次未领路费。');
 return true;
}
// Price the exact initial shelf, without visiting the shop or mutating its lock.
function termsAtPath(j) {
 if(!j.four||j.phase!=='path'||j.pair)return '';
 const idx=j.choices.findIndex(x=>x.type==='shop');
 if(idx<0)return '';
 const preview={...j,shop:null};
 if(!enter(preview,idx))return '';
 const goods=available(preview);
 if(!goods.length)return '暂无专属交易';
 const plain=goods.filter(o=>o.give<0).sort((a,b)=>a.cost-b.cost);
 if(!plain.length)return '交旧件 ＋ 1 金';
 const min=plain[0];
 return min.cost+' 金起'+(min.hp?' ＋ '+min.hp+' 耐久':'')+
  (goods.some(x=>x.give>=0)?' · 或交旧件 ＋ 1 金':'');
}
const presets=[
 {name:'满装炮台',rig:'GI436521',tip:'八槽全开，四路都能就地点火。'},
 {name:'空路突袭',rig:'GIXX4365',tip:'中上路留空，接通上下两路，还能争夺中轴。'},
 {name:'集中爆发',rig:'XXGI43XX',tip:'双翼向两条中路供电，保住中线连阵。'}
];
const foes=[[0,0,'A1403526'],[0,3,'26BD4305'],[2,0,'A12643F5'],[2,1,'269H4315']];
function exercise(seed,first,rival,rig){
 if(!Number.isInteger(seed)||seed<1||seed>99999999||![0,1].includes(first)||!Number.isInteger(rival)||!foes[rival]||
    !F.validRig(rig,true)||F.members(rig).some(id=>!F.members(presets[0].rig).includes(id)))throw Error('试阵数据无效');
 const [d,r,e]=foes[rival], opp=D.routes[d][r], ally=D.routes[1][3];
 const enemy={deck:d,route:r,roster:opp.roster.slice(),rig:e,stance:opp.stance,talents:[],name:opp.name};
 const j=D.create({seed,four:true,deck:1,route:3});
 Object.assign(j,{lab:true,trail:true,phase:'lab',supply:-1,rig,enemy,owned:F.members(presets[0].rig),
    match:{teams:[{stance:ally.stance},enemy],history:[]},first,rival});
 const cfg={seed,trail:true,four:true,decks:[1,d],styles:[3,r],rosters:[j.roster.slice(),enemy.roster.slice()],rigs:[rig,e],
    first,vows:[null,null],supplies:[-1,-1],talents:[[],[]],kept:[-1,-1]};
 return {j,cfg};
}
const api=Object.freeze({peek,enter,available,accept,termsAtPath,exercise,presets,foes,titles});
root.ArcHarbor=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
