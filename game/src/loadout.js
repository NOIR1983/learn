// Read-only inspection of the four-lane expedition's public equipment.
(function(root){
'use strict';
const lanes=['上路','中上路','中下路','下路'];
const css=`
dialog:has(.arsenal){width:min(94vw,116 * var(--u));font-size:clamp(13px,1.92 * var(--u),22px);padding:1.7em 2.2em;background:#0b1723}
dialog:has(.arsenal) .titleline{margin-bottom:1.1em}
.arsenal{--a:#8af1e0;--in:#103336;--dim:#a8bdca;color:#f6edda}
.arsenal.enemyRack{--a:#ffb991;--in:#41272a}
.arSplit{display:grid;grid-template-columns:minmax(0,1.16fr) minmax(0,1fr);gap:1.5em}
.arGrid{align-self:start;display:grid;grid-template-columns:3.3em repeat(2,minmax(0,1fr));gap:.54em;text-align:center}
.arGrid>small{color:var(--dim);font-size:.92em;letter-spacing:.06em}
.arGrid>small:nth-child(2)::after{content:'→';position:absolute;margin-left:1.2em;color:var(--gold)}
.arLine{display:grid;place-content:center;gap:.2em;color:var(--dim);font-size:.91em}
.arLine b{font:bold 1.37em/1 Georgia;color:var(--a)}
.arSlot,.arFree{background:#122332;display:grid;align-content:center;gap:.52em;min-height:4.2em;padding:.58em .75em;position:relative;border-radius:.22em}
.arFree{background:#07121d;color:#59707d;box-shadow:inset 0 1px 4px #030a13;font-size:.95em}
.arSlot{box-shadow:inset 0 -2px 0 #060c11,inset 0 1px 0 #436071}
.arSlot[aria-pressed=true]{background:var(--in);box-shadow:inset 0 0 0 1.5px var(--a);color:var(--a)}
.arSlot.related{outline:1px dashed var(--gold);outline-offset:-1px;color:var(--honey)}
.arSlot:focus-visible{outline:2px solid white;outline-offset:1px}
.arSlot.spansBoth{grid-column:span 2}
.arSlot>span:first-child{font-weight:bold}
.arMeter{display:flex;align-items:center;gap:.28em;font:1em/1 Georgia;color:var(--dim);font-variant-numeric:tabular-nums}
.arMeter i{height:.4em;background:#060e16;box-shadow:0 1px 0 #6388a355;flex:1}
.arMeter i.lit{background:var(--a)}
.arMeter b{margin-left:.23em;font-weight:400}
.arInfo{background:#101f2d;padding:1.1em 1.3em;align-self:stretch;border-top:2px solid #ac905b}
.arHistory{margin-top:.76em;max-height:10.7em;overflow:auto;scrollbar-color:#87613d #0a1823;font-variant-numeric:tabular-nums}
.arHistory button{display:grid;grid-template-columns:auto 1fr auto;width:100%;padding:.37em .25em;border-top:1px solid #425667;align-items:center;gap:.2em .72em;line-height:1.4;font-size:.94em;text-align:left}
.arHistory button:hover,.arHistory button:focus-visible{background:#1e3848}
.arHistory button .pulse{grid-column:2/-1;color:#ffdb9f;font-size:.94em}
.arSlot.linked{z-index:2}
.arHistory span{color:var(--a)}
.arSlot.feeds{outline:1px dashed var(--a);outline-offset:-2px}
.arSlot.linked:after{position:absolute;content:'➜';right:-.9em;top:50%;transform:translateY(-50%);background:#07121d;border-radius:50%;color:#ffe3ac;width:1.28em;line-height:1.24;text-align:center}
.arIdentity{display:flex;align-items:center;gap:.85em}
.arIdentity svg{width:2.4em;height:2.4em;flex:none;color:var(--gold)}
.arIdentity strong{font:700 1.52em/1.45 var(--serif);letter-spacing:.04em}
.arInfo small,.arFoot{color:var(--dim);font-size:.92em;line-height:1.55}
.arInfo small{display:block}
.arCharge{display:flex;justify-content:space-between;margin:.93em 0;padding:.68em 0;border-block:1px solid #a1b8cb30}
.arCharge b{color:var(--a)}
.arInfo p{font-size:1em;color:#f1e8d8;line-height:1.65}
.arWires{margin-top:.87em;display:flex;align-items:baseline;gap:.4em;flex-wrap:wrap}
.arWires button{color:var(--honey);font-size:.92em;border-bottom:1px dashed #deb97499;padding:.15em 0}
.arVow,.arPort{margin-top:.72em}
.arFoot{border-top:1px solid #93816166;margin-top:1.12em;padding-top:.86em}
.arFoot summary{cursor:pointer;color:#e2ca99}
.arFoot p{font-size:1em;margin-top:.4em}
@media(max-width:780px){
 dialog:has(.arsenal){width:95vw;padding:1.24em 1em}
 .arSplit{grid-template-columns:1fr;gap:.92em}
 .arSlot{padding:.4em;min-height:3.53em;gap:.31em}
 .arGrid{gap:.4em;grid-template-columns:3em repeat(2,minmax(0,1fr))}
 .arInfo{padding:.84em}
}`;
// Any route shown here is a possible connection, never an assumed trigger.
root.ArcLoadout=({state,p,R,F,panel,icon,slot,log})=>{
 const rig=state.rigs[p],charges=state.charges[p],rows=R.score(state).rows[p];
 const at=k=>F.parts[F.id(rig[k])],vow=state.vows?.[p];
 const pos=k=>lanes[k>>1]+(at(k).size===2?' · 双槽':k%2?' · 前槽':' · 后槽');
 const labels=k=>pos(k)+' '+at(k).name;
 const first=[...rig].findIndex((_,k)=>F.slot(rig,k)===k);
 const requested=F.slot(rig,Number(slot));
 const initial=requested<0?first:requested;
 const blank='<span class="arFree">空槽</span>';
 function tile(k){
  const a=at(k);
  if(!a)return blank;
  if(F.slot(rig,k)!==k)return '';
  const meter=Array.from({length:a.need},(_,n)=>n<charges[k]?'<i class="lit"></i>':'<i></i>').join('');
  return `<button type="button" class="arSlot${a.size===2?' spansBoth':''}" data-rack-slot="${k}" aria-label="${labels(k)}，充能 ${charges[k]}/${a.need}" aria-pressed="${k===initial}"><span>${a.name}</span><span class="arMeter">${meter}<b>${charges[k]} / ${a.need}</b></span></button>`;
 }
 // Charge is a snapshot, including a discharge and any later changes in the same move.
 function history(k){
  const rows=[]
  let before=0
  log.forEach((turn,index)=>{
   const after=turn.after.charges[p][k]
   const events=turn.events.filter(x=>x.owner===p&&x.slot===k)
   const fired=events.find(x=>x.type==='fire')
   const jam=events.some(x=>x.type==='jam')
   if(fired||jam||after!==before){
    const name=turn.a.pass?'跳过':R.cards[turn.id].name
    const note=fired?'点火':jam?'干扰':after<before?'放电':'充能'
    const pulse=F.lastPulse(fired)
    const cause=pulse?'<span class="pulse">末次充能 · '+pulse.source+' +'+pulse.amount+'　满 '+at(k).need+' 点火</span>':''
    const value=fired?before+' → 满 → '+after:before+' → '+after
    rows.push('<button type="button" data-ui="rackReplay" data-slot="'+k+'" data-side="'+p+'" data-idx="'+index+'"><small>第 '+(index+1)+' 手</small>'+name+'<span>'+note+'　'+value+'　›</span>'+cause+'</button>')
   }
   before=after
  })
  return rows.length?'<div class="arHistory" aria-label="逐手充能记录">'+rows.reverse().join('')+'</div>':''
 }
 function details(k,links){
  if(k<0)return '<p>没有装置上阵。</p>';
  const a=at(k),mark=['flag','prism','spear','bell','shield','sword'][a.group]||
    ['boot','flag','spear','bell','path','prism','moon','shield','compass','swap'][a.id]||'compass';
  const incoming=Array.from({length:rig.length},(_,q)=>q).filter(q=>F.slot(rig,q)===q&&F.targets(rig,q).includes(k));
  const sources=incoming.length?'<div class="arWires"><small>可接收</small>'+
    incoming.map(n=>`<button type="button" data-rack-target="${n}">${labels(n)}</button>`).join('')+'</div>':'';
  const wire=links.length?'<div class="arWires"><small>可能带动</small>'+
    links.map(n=>`<button type="button" data-rack-target="${n}">${labels(n)}</button>`).join('')+'</div>':'';
  const pact=vow?.slot===k?`<p class="arVow"><em>公开约战 · ${R.cards[vow.card].name}</em>　第 5 手起，同路出这张牌前已有充能，本手点火时触发。${F.vowText[state.decks[p]]}</p>`:'';
  return `<div class="arIdentity">${icon(mark)}<div><strong>${a.name}</strong><small>${pos(k)} · ${a.size} 格</small></div></div>
   <div class="arCharge"><b>当前充能　${charges[k]} / ${a.need}</b><span>图鉴价　${a.cost} 金</span></div>
   <p>${a.fourText||a.relayText||a.desc}</p>${sources}${wire}${pact}${history(k)}`;
 }
 const grid=lanes.map((name,y)=>`<span class="arLine">${name}<b>${rows[y]}</b></span>${tile(y*2)}${tile(y*2+1)}`).join('');
 const ports=lanes.map((name,y)=>{
  const to=F.portTargets(state,p,y);
  return to.length?`<div class="arPort"><em>${name}导流</em>　${to.map(labels).join('、')}</div>`:'';
 }).join('');
 const rules=`<details><summary>充能与干扰</summary>
 <p>落牌时本路两槽各充 1。牌面直接夺地或落在魔晶上，后槽再充 1，两者不叠加。后槽点火给前槽充 1。大型装置占两槽，按后槽充能。每件每手最多点火一次，溢出清零。</p>
 <p>被夺地的路线，前槽失去 1 充能，每路每手最多一次。第 9 手起，在落后至少 10 战力的路线上出牌并夺地，本路未点火的前槽额外充 1。</p></details>`;
 panel('readRig',(p?'对方':'我方')+'装备阵列',
  `<style>${css}</style><section class="arsenal${p?' enemyRack':''}"><div class="arSplit">
   <div class="arGrid"><small>战力</small><small>后槽</small><small>前槽</small>${grid}</div>
   <div class="arInfo" aria-live="polite"></div></div><div class="arFoot">${ports}${rules}</div></section>`);
 const box=document.querySelector('#modal .arsenal');
 function inspect(k){
  const links=k<0?[]:F.targets(rig,k);
  box.querySelectorAll('[data-rack-slot]').forEach(el=>{
   const n=Number(el.dataset.rackSlot);
   el.setAttribute('aria-pressed',String(n===k));
   el.classList.toggle('related',links.includes(n));
   const input=F.targets(rig,n).includes(k)
   el.classList.toggle('feeds',input)
   el.classList.toggle('linked',n%2===0&&((n===k&&links.includes(n+1))||(input&&n+1===k)))
  });
  box.querySelector('.arInfo').innerHTML=details(k,links);
 }
 inspect(initial);
 box.addEventListener('click',e=>{
  const el=e.target.closest('[data-rack-slot],[data-rack-target]');
  if(!el)return;
  const k=Number(el.dataset.rackSlot??el.dataset.rackTarget);
  inspect(k);
  if(el.hasAttribute('data-rack-target'))box.querySelector(`[data-rack-slot="${k}"]`).focus();
 });
};
})(globalThis);
