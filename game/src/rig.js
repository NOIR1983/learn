// Long voyage only. Layout is always in the owner's perspective, back then front for each lane.
(function(root){
'use strict';
const parts=[
 ['风翼',4,2,'同路最前友军向前抢空地，本路两名以上友军可越过 1 格己方空地拓展中立地。受阻时新牌 +6。'],
 ['旌旗',4,2,'同路所有友军 +5。'],
 ['雷矛',4,2,'同路最强敌军 −12。无目标时，新牌 +6。'],
 ['鸣铃',5,2,'新牌 +2，并给相邻路线的同列装备各充能 1。'],
 ['火种',4,1,'新牌 +3。放在后槽时，每次点火都能带动前槽。'],
 ['棱镜',5,2,'本手落牌形成的连阵全员 +3。'],
 ['月刃',5,2,'从全场最强敌军吸取至多 8 点战力给新牌。'],
 ['霜城',7,3,'本路每名敌军 −7，每名友军 +5。占整路两格。'],
 ['星核',8,3,'本手连阵全员 +6。占整路两格。'],
 ['逆流阀',5,2,'点火使新牌 +5。本路前槽被干扰掉电时，相邻路线的后槽各补 1 充能，最多补到差 1 点点火。']
].map(([name,cost,need,desc],id)=>Object.freeze({id,name,cost,need,desc,size:id===7||id===8?2:1}));
const slot=(r,k)=>!r[k]||r[k]==='X'?-1:r[k]==='7'||r[k]==='8'?k-k%2:k;
const lanes=r=>r.length===8?['上','中上','中下','下']:['上','中','下'];
function put(r,id,k,series=false){
 const format=series===true?/^[0-9X]{6}$/:/^[0-8X]{6}$|^[0-9X]{8}$/;
 if(typeof r!=='string'||!format.test(r)||!Number.isInteger(id)||
    id<0||id>(series===true||r.length===8?9:8)||!Number.isInteger(k)||k<0||k>=r.length)throw Error('装备或槽位无效');
 const cells=[...r], remove=v=>{for(let i=0;i<cells.length;i++)if(cells[i]===v)cells[i]='X'};
 remove(String(id));
 if(parts[id].size===2)k-=k%2;
 for(let i=0;i<parts[id].size;i++)remove(cells[k+i]);
 for(let i=0;i<parts[id].size;i++)cells[k+i]=String(id);
 return cells.join('');
}
function fire({s,p,cell,chain,taken,events,change,order,guarded=false,counter=false}){
 const r=s.rigs[p], four=r.length===8, width=four?5:6, lane=i=>Math.floor(i/width);
 const row=lane(cell), base=2*row, fired=new Set(), board=s.board;
 const charges=s.charges[p];
 function pulse(k,n){
  k=slot(r,k);
  if(k<0||fired.has(k))return;
  const id=+r[k], item=parts[id], y=Math.floor(k/2);
  charges[k]+=n;
  if(charges[k]<item.need)return;
  charges[k]=0;fired.add(k);
  events.push({type:'fire',cell,owner:p,part:id,slot:k,text:lanes(r)[y]+'路 · '+item.name});
  const allies=order.filter(i=>lane(i)===y&&board[i]?.owner===p);
  const foes=guarded?[]:order.filter(i=>board[i]?.owner===1-p);
  const rivals=foes.filter(i=>lane(i)===y);
  const buff=(i,n)=>change(i,n,item.name);
  const best=list=>list.reduce((a,b)=>board[b].power>board[a].power?b:a);
  switch(id){
   case 0:{
    const i=allies.at(-1), step=p?-1:1;
    let c=i+step;
    if(allies.length>=2&&lane(c)===y&&!board[c]&&s.land[c]===p&&s.land[c+step]===-1)c+=step;
    const protectedZone=guarded&&(p?c%width<width-2:c%width>=2);
    if(i===undefined||lane(c)!==y||protectedZone||board[c]||s.land[c]===p){buff(cell,6);break}
    const stolen=s.land[c]===1-p;s.land[c]=p;
    events.push({type:'land',cell:c,owner:p,stolen,text:stolen?'风翼夺取':'风翼拓地'});break;
   }
   case 1:allies.forEach(i=>buff(i,5));break;
   case 2:rivals.length?buff(best(rivals),-12):buff(cell,6);break;
   case 3:buff(cell,2);if(y)pulse(k-2,1);if(k+2<r.length)pulse(k+2,1);break;
   case 4:buff(cell,3);break;
   case 5:chain.forEach(i=>buff(i,3));break;
   case 6:if(foes.length)buff(cell,-buff(best(foes),-8));break;
   case 7:rivals.forEach(i=>buff(i,-7));allies.forEach(i=>buff(i,5));break;
   case 8:chain.forEach(i=>buff(i,6));break;
   case 9:buff(cell,5);break;
  }
  if(k%2===0&&item.size===1)pulse(k+1,1);
 }
 // One release per item per deployment. Extra charge is spent in the release.
 const boost=taken>0||(four?cell===7||cell===12:cell===8||cell===9);
 pulse(base,boost?2:1);
 if(r[base]!==r[base+1]||r[base]==='X')pulse(base+1,1);
 // Always check after wind, including a capture made by the wing itself.
 const front=slot(r,base+1);
 if(counter&&front>=0&&!fired.has(front)&&events.some(e=>e.type==='land'&&e.stolen)){
  events.push({type:'counter',cell,owner:p,slot:front,text:'反击 · 前槽 +1 充能'});
  pulse(front,1);
 }
 drain(s,p,events);
}
// A stolen open square interrupts the opposing front slot once per affected lane.
function drain(s,p,events){
 const r=s.rigs?.[1-p];if(!r)return;
 const seen=new Set(), width=r.length===8?5:6, charges=s.charges[1-p];
 let valve=-1;
 for(const e of events){
  if(e.type!=='land'||!e.stolen)continue;
  const laneBase=2*Math.floor(e.cell/width), k=slot(r,laneBase+1);
  if(k<0||seen.has(k)||!charges[k])continue;
  charges[k]--;seen.add(k);
  if(r[laneBase]==='9'||r[laneBase+1]==='9')valve=e.cell;
  events.push({type:'jam',cell:e.cell,owner:1-p,slot:k,text:parts[+r[k]].name+' 失去 1 充能'});
 }
 // Apply all jams before redirecting power. A valve never triggers a release on the enemy turn.
 if(valve===-1)return;
 const base=2*Math.floor(valve/width);
 for(const k of [base-2,base+2]){
  if(slot(r,k)<0||charges[k]>=parts[+r[k]].need-1)continue;
  charges[k]++;
  events.push({type:'reflux',cell:valve,owner:1-p,slot:k,part:9,text:'逆流阀 · '+lanes(r)[k/2]+'路后槽 +1 充能'});
 }
}
const api=Object.freeze({parts:Object.freeze(parts),fire,put,drain,slot});
root.ArcRig=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
