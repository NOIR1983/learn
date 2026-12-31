// Expedition round summary. Uses the actual recorded moves and the normal scorer.
(function(root){
'use strict';
const css=`
dialog:has(.debrief){background:#0a1724;font-size:clamp(13px,1.85 * var(--u),22px);width:min(95vw,128 * var(--u));padding:1.32em 2em}
dialog:has(.debrief) .cupGames>div{padding:.26em;display:flex;justify-content:center;align-items:center;gap:1em;border:0}
dialog:has(.debrief) .cupGames>div:not(.ahead){background:none}
.debrief{--sea:#90f0df;--ember:#ffb390;font-variant-numeric:tabular-nums}
.debrief .ice{color:var(--sea)}
.debrief .fire{color:var(--ember)}
.dbFaceOff{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:1em;padding:.92em 0}
.dbCaptain{display:flex;align-items:center;text-align:left;gap:1.15em;padding-left:.5em}
.dbCaptain .portrait{height:5.9em;width:5.9em;border-radius:50%;box-shadow:0 0 0 2px #0e1f2f,0 0 0 3px currentColor;background-size:404% 303%}
.dbCaptain:last-child{flex-direction:row-reverse;text-align:right;padding:0 .5em 0 0}
.dbCaptain:last-child .portrait{transform:scaleX(-1)}
.dbCaptain b{font:bold 1.34em/1.45 var(--serif)}
.dbCaptain small{color:#cbd9e6;font-size:.95em}
.debrief .duel{font:bold 3.75em/1 Georgia;gap:.38em}
.dbFaceOff>div:nth-child(2)>small{color:var(--gold);margin-top:.45em;font-size:1em}
.dbPanels{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:1.76em;text-align:left;margin:.5em 0 1.1em}
.dbSection{display:flex;justify-content:space-between;align-items:center;gap:.6em;padding:.48em 0;margin-bottom:.72em;border-bottom:1px solid #b299655c}
.dbSection strong{font:700 1.16em var(--serif);letter-spacing:.12em}
.dbSection small{font-size:.94em}
.dbLine{display:grid;grid-template-columns:4.1em repeat(5,1fr) 4.1em;gap:.29em;align-items:center;margin-top:.43em}
.dbLine>span{text-align:center;font:bold 1.34em/1 Georgia}
.dbLine small{font:400 .65em/1.35 var(--sans);color:var(--honey)}
.dbTile{display:grid;place-items:center;height:2.66em;background:#111e2a;color:#63768a;border-radius:2px;position:relative}
.dbTile.dbMe{color:var(--sea);background:#14333b}
.dbTile.dbFoe{color:var(--ember);background:#39282d}
.dbTile b{font:700 1.23em Georgia}
.dbTile.dbMe:before,.dbTile.dbFoe:before{content:'';position:absolute;width:.48em;height:.48em;top:0;left:0;background:currentColor;clip-path:polygon(0 0,100% 0,0 100%)}
.dbTile.dbFoe:before{left:auto;right:0;transform:scaleX(-1)}
.dbTile.vacant{background:#07101a}
.dbTabs{display:grid;grid-template-columns:repeat(var(--count),minmax(0,1fr));gap:.35em}
.dbTabs input{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
.dbTabs label{grid-row:1;cursor:pointer;text-align:center;padding:.49em .15em;background:#122434;border-bottom:2px solid transparent}
.dbTabs label:hover{background:#1c3144}
.dbTabs label small{font-size:.92em}
.dbTabs input:focus-visible+label{outline:2px solid var(--honey);outline-offset:1px}
.dbTabs input:checked+label{border-color:var(--gold);background:#374855;box-shadow:inset 0 -2px #fdd395}
.dbTabs input:checked+label+div{display:block}
.dbTurn{display:none;grid-row:2;grid-column:1/-1}
.dbPlay{display:flex;align-items:center;gap:.8em;padding:.55em 0}
.dbPlay .portrait{height:3.16em;width:3.16em;flex:none;border-radius:.2em;background-size:404% 303%}
.dbPlay strong{font-size:1.07em}
.dbPlay small{font-size:.94em}
.dbChange{margin-left:auto;white-space:nowrap;text-align:right;line-height:1.6}
.dbCount{display:flex;align-items:center;justify-content:space-between;margin-bottom:.28em}.dbCount button{border-bottom:1px solid #a7824e;color:#ffe3ad;padding:.2em .4em}.dbEvents{font-size:.93em;overflow:auto;scrollbar-width:thin;scrollbar-color:#a58655 #0a1421;background:#07121d;height:7.25em;padding:.25em .76em;line-height:1.7}
.dbEvents div{display:grid;grid-template-columns:6.9em auto;gap:.5em;color:#d2dee9}
.dbOutcome{padding:.58em .35em;border-block:1px solid #b299654d;font-size:1.08em;color:#f6dfaf}
@media(max-width:890px){
 dialog:has(.debrief){width:96vw;padding:1em}
 .dbPanels{grid-template-columns:1fr;gap:.8em}
 .dbCaptain{flex-direction:column;text-align:center;padding:0;gap:.4em}
 .dbCaptain:last-child{flex-direction:column;text-align:center;padding:0}
 .dbCaptain .portrait{width:3.5em;height:3.5em}
 .dbCaptain small{font-size:.86em}
 .dbCaptain b{font-size:1.04em}
 .debrief .duel{font-size:2.1em;gap:.2em}
 .dbLine{grid-template-columns:2.7em repeat(5,1fr) 2.7em}
 .dbFaceOff{gap:.24em}
 .dbTabs label{font-size:.91em}
 .dbPlay{gap:.45em}
 .dbChange{font-size:.88em}
 dialog:has(.debrief) .cupGames>div{font-size:.89em;flex-direction:column;gap:.2em}
}`;
const lane=['上路','中上路','中下路','下路'];
const team=p=>p?'对方':'我方';
const color=p=>p?'fire':'ice';
const delta=n=>n>0?'+'+n:String(n);
const where=i=>lane[Math.floor(i/5)]+' '+(1+i%5);
const pair=a=>a.join(' ∶ ');
function highlights(log){
 // Tag actual turns. A single move can have several roles, e.g. peak and lock.
 const picked=new Map(),plays=log.filter(e=>!e.a.pass);
 function tag(e,reason){
  if(!e)return;
  if(!picked.has(e))picked.set(e,[]);
  picked.get(e).push(reason);
 }
 for(const p of [0,1]){
  const side=plays.filter(e=>e.p===p);
  tag(side.find(e=>e.gain===Math.max(...side.map(t=>t.gain))),team(p)+'峰值');
 }
 tag(plays.find(e=>e.lock),'封锁');
 tag(plays.findLast(e=>e.before[e.p]<=e.before[1-e.p]&&e.total[e.p]>e.total[1-e.p]),'取得领先');
 return [...picked].sort(([a],[b])=>a.after.moves-b.after.moves);
}
function eventLine(x){
 const prefix={place:'入场 · ',fire:'点火 · ',talent:'专长 · ',skill:'领袖技 · ',jam:'干扰 · '}[x.type]||'';
 const action=x.type==='land'&&x.text==='展开'?'拓地':x.text;
 const value=x.type==='place'?' '+delta(x.delta):'';
 return `<div><span class="${color(x.owner)}">${team(x.owner)} · ${x.cell>=0?where(x.cell):''}</span><span>${prefix}${action}${value}${x.fallback?'（保底）':''}</span></div>`;
}
root.ArcDebrief=({j,log,assisted,stake,score,best,vows,portrait})=>{
 const R=root.ArcRules.trail4,final=log.at(-1).after,{rows}=R.score(final);
 const winner=j.match.history.at(-1).winner;
 const result=winner<0?'战平':winner?'落败':'取胜';
 function captain(p){
  const d=R.decks[final.decks[p]],power=rows[p].reduce((a,b)=>a+b,0);
  return `<div class="dbCaptain ${color(p)}">${portrait(d.portrait)}<div><b>${team(p)} · ${d.leader}</b>
   <small>战力 ${power}　胜路 +${score[p]-power}</small></div></div>`;
 }
 function line(name,y){
  const points=p=>`<span class="${color(p)}">${rows[p][y]}${rows[p][y]>rows[1-p][y]?`<small>+${R.ROW_BONUS}</small>`:''}</span>`;
  const cells=final.board.slice(y*5,y*5+5).map((u,x)=>{
   const i=y*5+x,p=u?u.owner:final.land[i];
   const title=where(i)+' · '+(p<0?'中立':team(p))+' · '+(u?R.cards[u.id].name+' '+u.power:'空地');
   return `<div class="dbTile ${p===0?'dbMe':p===1?'dbFoe':''}${u?'':' vacant'}" title="${title}" aria-label="${title}"><b>${u?u.power:'·'}</b></div>`;
  }).join('');
  return `<div class="dbLine" role="group" aria-label="${name}">${points(0)}${cells}${points(1)}</div>`;
 }
 const selected=highlights(log);
 const focus=winner===1
  ?selected.find(([e])=>e.p&&e.lock)||selected.find(([e,tags])=>e.p&&tags.includes('取得领先'))||selected.find(([e])=>e.p)
  :selected.find(([e,tags])=>!e.p&&tags.includes('我方峰值'))
 const initial=Math.max(0,selected.indexOf(focus));
 function moment([e,tags],i){
  const n=e.after.moves,key='db-move-'+n,side=color(e.p);
  const turn=log.indexOf(e);
  const own=log.findLastIndex((x,k)=>k<=turn&&!x.p&&!x.a.pass);
  const trial=own<0?'':'<button data-ui="branchTurn" data-idx="'+own+'">试算我方第 '+(own+1)+' 手</button>';
  const triggers=e.events.filter(x=>x.type==='fire').length;
  return `<input type="radio" name="db-move" id="${key}" aria-controls="${key}-events"${i===initial?' checked':''}>
   <label for="${key}" data-move="${n}"><b class="${side}">${tags.join(' · ')}</b><small>第 ${n} 手　${delta(e.gain)}</small></label>
   <div class="dbTurn" id="${key}-events">
    <div class="dbPlay">${portrait(e.id)}<div><strong>${team(e.p)} · ${R.cards[e.id].name}</strong>
     <small>夺地 ${e.seized}　共鸣 ${e.links}　点火 ${triggers}</small></div>
     <div class="dbChange"><small>${pair(e.before)}</small>→　${pair(e.total)}</div>
    </div>
    <div class="dbCount"><small>触发顺序　共 ${e.events.length} 条</small>${trial}<button data-ui="seekResult" data-idx="${log.indexOf(e)}">回看第 ${n} 手　›</button></div>
    <div class="dbEvents" tabindex="0" role="region" aria-label="第 ${n} 手触发顺序">${e.events.map(eventLine).join('')}</div>
   </div>`;
 }
 return `<style>${css}</style><div class="result debrief">
  <div class="dbFaceOff">${captain(0)}
   <div><div class="duel"><span class="ice">${score[0]}</span><i>∶</i><span class="fire">${score[1]}</span></div>
   <small>第 ${j.match.history.length} 盘　·　${result}</small></div>${captain(1)}
  </div>
  <div class="dbPanels">
   <div><div class="dbSection"><strong>四路终局</strong><small>每条胜路 +${R.ROW_BONUS} 分</small></div>
    ${lane.map(line).join('')}</div>
   <div><div class="dbSection"><strong>关键手</strong><small>我方单手最高 <em>+${best}</em></small></div>
    <div class="dbTabs" style="--count:${selected.length}">${selected.map(moment).join('')}</div></div>
  </div>
  ${vows.length?`<p>约战生效　${vows.join('、')}</p>`:''}
  <div class="dbOutcome">${assisted?'已由战术收尾。':''}${stake}</div>
 </div>`;
};
})(globalThis);
