// Inspect only the player's public card states. Never iterate the draw stack.
(function(){
'use strict'
const css=`
dialog:has(.crew){width:min(96vw,135 * var(--u));font-size:clamp(13px,1.8 * var(--u),23px);padding:1.4em 2em;background:#0b1721}
dialog:has(.crew) .titleline{padding-bottom:.52em;margin-bottom:.68em}
.crewControls{display:flex;align-items:center;gap:.72em;flex-wrap:wrap;margin:.75em auto 1em}
.crewControls small{flex:1;text-align:right;color:#afbcc8;line-height:1.5}
.crewControls button{padding:.42em 1.24em;background:#172c3c;color:#d8d8d1;border-bottom:2px solid transparent}
.crewControls [aria-pressed=true]{color:#fff2c6;background:#3b3225;border-color:#d6ae70}
.crewGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.56em}
.crewGrid button{position:relative;min-height:5.7em;display:grid;grid-template-columns:4.9em 1fr;align-items:center;text-align:left;gap:.76em;background:#122436;border-left:3px solid #6592a4;padding:.48em .62em}
.crewGrid button[hidden]{display:none}
.crewGrid button:hover{background:#1b3a47}
.crewGrid .portrait{aspect-ratio:1;border-radius:3px;box-shadow:0 2px 5px #03060d}
.crewGrid .portrait b{position:absolute;left:-.16em;bottom:-.19em;color:#ffe3ac;padding:.12em .4em;background:#07111c;font:bold 1.14em Georgia;border:1px solid #947344}
.crewGrid .pattern{right:0;bottom:0;font-size:.66em}
.crewGrid i.status{margin-left:.25em}.crewGrid strong{font:700 1.1em var(--serif)}
.crewGrid small{display:block;font-size:.9em;line-height:1.46;color:#d5dbe2;margin-top:.34em}
.crewGrid i.status{font:.86em var(--sans);float:right;color:#adc5d1}
.crewGrid button[data-zone="0"]{background:#103331;border-color:#61e1cd}
.crewGrid [data-zone="0"] .status{color:#8ce8db}
.crewGrid button[data-zone="2"]{background:#20262c;border-color:#756656}
.crewGrid [data-zone="2"] .status{color:#e8c397}
.crewEmpty{padding:2em;text-align:center;color:#c1cacc}
@media(max-width:1090px){.crewGrid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:690px){.crewGrid{grid-template-columns:1fr}.crewControls small{flex-basis:100%;text-align:left}.crewControls button{padding:.42em .7em}}
`
let active=3
window.ArcLedger=({state,R,panel,portrait,pattern,back=false})=>{
 if(!back)active=3
 const groups=['手牌','牌堆','已出','全部']
 const counts=[0,0,0,state.rosters[0].length]
 const figures=state.rosters[0].map(id=>{
  const zone=state.hands[0].includes(id)?0:state.piles[0].includes(id)?1:2,c=R.cards[id]
  counts[zone]++
  const n=state.board.findIndex(v=>v?.owner===0&&v.id===id)
  const loc=n<0?groups[zone]:['上','中上','中下','下'][Math.floor(n/5)]+(1+n%5)+' · 战力 '+state.board[n].power
  const image=portrait(id).replace('</div>','<b>'+c.power+'</b>'+pattern(c)+'</div>')
  return '<button data-zone="'+zone+'" data-ui="showcard" data-idx="'+id+'">'+image+'<div><i class="status">'+loc+'</i><strong>'+c.name+'</strong><small>'+c.desc+'</small></div></button>'
 }).join('')
 const tabs=[3,0,1,2].map(i=>'<button data-filter="'+i+'">'+groups[i]+'　'+counts[i]+'</button>').join('')
 const d=R.decks[state.decks[0]]
 panel('library',d.name+' · 牌组','<style>'+css+'</style><section class="crew"><div class="crewControls">'+tabs+'<small>编队顺序 · 牌面为基础战力<br>'+d.skill+'　'+d.skillDesc+'</small></div><div class="crewGrid">'+figures+'</div><div class="crewEmpty">此处暂无卡牌</div></section>')
 const el=document.querySelector('#modal .crew')
 function filter(i){
  active=i
  for(const b of el.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(+b.dataset.filter===i))
  for(const b of el.querySelectorAll('[data-zone]'))b.hidden=i!==3&&+b.dataset.zone!==i
  el.querySelector('.crewEmpty').hidden=counts[i]>0
 }
 el.addEventListener('click',e=>{
  const button=e.target.closest('[data-filter]')
  if(button)filter(+button.dataset.filter)
 })
 filter(active)
}
})()
