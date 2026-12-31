// On-demand battlefield inspection. Use public per-turn board snapshots, including on an AI turn.
(function(){
'use strict'
const css=`
dialog:has(.fieldFile){width:min(94vw,114 * var(--u));font-size:clamp(13px,1.95 * var(--u),23px);padding:1.45em 2em;background:#0a1722}
.fieldFile{display:grid;grid-template-columns:1.06fr 1fr;gap:1.5em}
.unitProfile{display:flex;gap:.96em;align-items:center}
.unitProfile .portrait{height:6em;aspect-ratio:1;flex:none;border-radius:.33em}
.unitProfile .pattern{font-size:.75em;right:0;bottom:0}
.unitProfile strong{font:bold 1.22em var(--serif);color:#ffe7ae}
.unitProfile p{margin:.48em 0;font-size:.96em;line-height:1.5}
.unitProfile small,.fieldFile small{color:#aac1cc}
.fieldFile .lineStats{display:flex;justify-content:space-between;margin:.95em 0 .65em;align-items:center}
.mapRanks{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.27em}
.mapRanks>*{display:grid;place-items:center;background:#162431;color:#7d929a;border-radius:.2em;min-height:2.26em;font:bold 1.09em Georgia;border:1px solid transparent}
.mapRanks .ally{background:#123537;color:#65cfc7}
.mapRanks .rival{background:#482326;color:#e29b7d}
.mapRanks .joined{border-color:var(--gem);color:white}
.mapRanks [aria-pressed=true]{color:#1c160f;border-color:white;background:#ffe1a0}
.historyRows{border-top:1px solid #9c815d;max-height:17.5em;overflow:auto;scrollbar-color:#8e7243 #101e28}
.historyRows section{padding:.58em .6em;background:#101e2b;border-bottom:1px solid #42546861;display:grid;grid-template-columns:4.3em 1fr auto;gap:.34em;align-items:center}
.historyRows section small{grid-column:2/4;line-height:1.5}
.historyRows .impact{display:inline-block;white-space:nowrap}.historyRows b{font-size:1.15em;color:#ffe1aa;font-family:Georgia}
@media(max-width:780px){.fieldFile{grid-template-columns:1fr;gap:.45em}.historyRows{max-height:12em}}
`
window.ArcHistory=({state,R,log,cell,panel,portrait,pattern,cellName,team})=>{
 const name=k=>R.cards[state.board[k].id].name
 function detail(i){
  const u=state.board[i],c=R.cards[u.id],group=R.group(state,i)
  const guest=u.id<3&&u.id!==state.decks[u.owner]?R.mercenaries[u.id]:null
  const board=state.board.map((v,k)=>{
   if(!v)return '<span>·</span>'
   return '<button data-square="'+k+'" class="'+(v.owner?'rival':'ally')+(group.includes(k)?' joined':'')+'" aria-pressed="'+(k===i)+'" title="'+team(v.owner)+' · '+cellName(k)+' '+name(k)+'">'+v.power+'</button>'
  }).join('')
  const changes=log.map((turn,n)=>{
   const before=log[n-1]?.after.board[i],after=turn.after.board[i]
   if(!after||before?.power===after.power||turn.a.pass)return ''
   const triggers=turn.events.filter(x=>x.cell===i&&x.delta&&x.type!=='place').map(x=>x.text)
   return '<section><small style="grid-column:1">第 '+(n+1)+' 手</small><span class="'+(turn.p?'fire':'ice')+'">'+R.cards[turn.id].name+'</span><b>'+(before?.power??c.power)+' → '+after.power+'</b><small>'+((!before?['入场']:[]).concat(triggers)).map(x=>'<span class="impact">'+x+'</span>').join('　')+'</small></section>'
  }).join('')
  panel('inspect',team(u.owner)+' · '+cellName(i)+'　'+c.name+'　'+u.power,
   '<style>'+css+'</style><div class="fieldFile"><div><div class="unitProfile">'+portrait(u.id).replace('</div>',pattern(c)+'</div>')+
   '<div><strong>基础战力 '+c.power+'</strong><p>'+c.desc+'</p>'+(guest?'<small>'+guest.name+'　'+guest.desc+'</small>':'')+'</div></div>'+
   '<div class="lineStats"><strong>连阵 '+group.length+' 张</strong><small>点选棋子查看战力</small></div><div class="mapRanks">'+board+'</div></div>'+
   '<div><div class="lineStats"><strong>战力变化</strong><small>当前 '+u.power+'</small></div><div class="historyRows">'+changes+'</div></div></div>')
  document.querySelector('.mapRanks').addEventListener('click',e=>{
   const b=e.target.closest('[data-square]')
   if(!b)return
   detail(+b.dataset.square)
   document.querySelector('.mapRanks [aria-pressed=true]').focus({preventScroll:true})
  })
 }
 detail(cell)
}
})()
