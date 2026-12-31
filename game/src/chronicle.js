// Jump among recorded hands without changing a battle. The chart only uses visible results.
(function(){
'use strict'
const css=`
dialog:has(.turnChart){width:min(97vw,129 * var(--u));padding:1.2em 1.8em;font-size:clamp(13px,1.77 * var(--u),22px);background:#0a1724}
dialog:has(.turnChart) .titleline{padding-bottom:.5em;margin-bottom:.52em}
.timeBody{display:grid;grid-template-columns:1.3fr 1fr;gap:1.1em}
.turnField{display:grid;grid-template-columns:3em 1fr 3em;gap:.38em}
.turnLanes{display:grid;grid-template-rows:repeat(4,1fr);align-items:center;text-align:center}
.turnLanes span{display:block;font:700 1.14em Georgia}
.turnLanes small{display:block;font:400 .82em var(--sans);color:#c4d4df;margin-bottom:.26em}
.turnLanes em{font:400 .76em var(--sans);display:block}
.timeBody .replayGrid{width:100%;height:calc(36 * var(--u));margin:0;background:#030b14}
.timeBody .replayGrid .unitName{display:block;position:absolute;top:0;right:0;padding:.05em .32em;font-size:.82em;color:#ffeaba;background:#061221db}
.timeBody .held{outline:1px dashed #8feece;outline-offset:-3px}
.timeBody .turnCard{display:flex;align-items:center;gap:.8em}
.turnCard .portrait{width:3.7em;aspect-ratio:1}
.turnCard strong{display:block;font-size:1.16em}
.turnCard small{color:#c4d5df;display:block;margin-top:.2em}
.swing{display:grid;grid-template-columns:auto 1fr auto;gap:.35em .66em;align-items:baseline;margin-top:.7em;background:#08101a;padding:.53em .7em;font-variant-numeric:tabular-nums}
.swing small{font-size:.91em;color:#bfd2de}
.swing strong{text-align:right}
.turnEffects{font-size:.95em;max-height:calc(18 * var(--u));overflow:auto;scrollbar-color:#87613d #0a1823;margin-top:.68em;padding:.32em .8em;background:#112131}
.turnEffects div{display:flex;gap:.8em;align-items:baseline;line-height:1.78}
.turnEffects b{font-weight:normal;min-width:4.8em;flex:none}
.turnChart{position:relative;margin:.64em auto .45em;height:calc(14 * var(--u));background:#07121d}
.turnChart svg{height:70%;width:100%}
.turnChart .cursor{height:100%;position:absolute;inset:0;display:flex}
.turnChart button{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:end;padding-bottom:.3em;align-items:center;color:#bacbd5;font:1em Georgia}
.turnChart button:hover{background:#9fe8ff1c}
.turnChart button[aria-current=true]{color:#ffe6b0;background:#deaf611f;border-inline:1px solid #e4c183}
.turnChart button b{color:#f4ae89;font-size:1.05em}
.turnBar{display:flex;align-items:center;gap:.65em;justify-content:center;flex-wrap:wrap}
.turnBar small{margin-right:auto}
@media(max-width:840px){.timeBody{grid-template-columns:1fr}.timeBody .replayGrid{height:53vw}.turnEffects{max-height:20vh}.turnChart{height:19vw}.turnChart button{font-size:.76em}.turnBar small{width:100%}}
`
window.ArcChronicle=({R,log,index,tiles,cellName,team,portrait,format,button,canBranch})=>{
 const e=log[index],owned=e.events.filter(x=>x.type==='land'),stolen=owned.filter(x=>x.stolen)
 // A lost row bonus can reduce the score even when no unit loses power.
 const current=R.score(e.after).rows
 const prior=index?R.score(log[index-1].after).rows:null
 const sum=row=>row.reduce((a,b)=>a+b,0)
 const lanes=p=>'<div class="turnLanes '+(p?'fire':'ice')+'">'+current[p].map((v,y)=>
  '<span><small>'+['上','中上','中下','下'][y]+'</small>'+v+(v>current[1-p][y]?'<em>+'+R.ROW_BONUS+'</em>':'')+'</span>').join('')+'</div>'
 const change=[0,1].map(p=>{
  const value=e.total[p]-e.before[p],power=sum(current[p])-(prior?sum(prior[p]):0)
  return '<span class="'+(p?'fire':'ice')+'">'+team(p)+'</span><small>战力 '+format(power)+'　胜路 '+format(value-power)+'</small><strong>'+e.before[p]+' → '+e.total[p]+'</strong>'
 }).join('')
 const previous=canBranch?log.findLastIndex((x,k)=>k<=index&&!x.p&&!x.a.pass):-1
 const peak=Math.max(1,...log.flatMap(t=>t.total))
 const line=p=>'<polyline points="'+log.map((x,i)=>(i+.5)*40+','+(76-x.total[p]*71/peak)).join(' ')+'" fill="none" stroke="'+(p?'#ffaf8c':'#83f7de')+'" stroke-width="2.2" vector-effect="non-scaling-stroke"/>'
 const chart='<div class="turnChart"><svg aria-hidden="true" viewBox="0 0 '+(log.length*40)+' 80" preserveAspectRatio="none">'+line(0)+line(1)+'</svg><div class="cursor">'+
  log.map((x,k)=>'<button data-ui="seek" data-idx="'+k+'" title="第 '+(k+1)+' 手 · '+x.total.join(' 比 ')+'" aria-current="'+(index===k)+'">'+(x.lock?'<b>封</b>':'')+(k+1)+'</button>').join('')+'</div></div>'
 const name=e.a.pass?'跳过':R.cards[e.id].name+' · '+cellName(e.a.cell)
 const feed=e.events.map(x=>'<div><b class="'+(x.owner?'fire':'ice')+'">'+(x.cell>=0?cellName(x.cell):'')+'</b><span>'+x.text+(x.type==='place'?' '+format(x.delta):'')+'</span></div>').join('')
 return '<style>'+css+'</style><section class="timeBody"><div class="turnField">'+lanes(0)+'<div class="replayGrid">'+tiles+'</div>'+lanes(1)+'</div><div><div class="turnCard">'+(e.a.pass?'':portrait(e.id))+'<div><strong class="'+(e.p?'fire':'ice')+'">'+team(e.p)+' · '+name+'　'+format(e.gain)+'</strong><small>共鸣 '+e.links+'　拓地 '+(owned.length-stolen.length)+'　夺取 '+stolen.length+'　'+(e.lock?'封锁':'')+'</small></div></div>'+
  '<div class="swing">'+change+'</div><div class="turnEffects" tabindex="0">'+feed+'</div></div></section>'+chart+
  '<div class="turnBar"><small>总分走势　<span class="ice">我方</span> / <span class="fire">对方</span></small>'+
  button('prev','上一步','outline',index?'':'disabled')+button('next','下一步','outline',index===log.length-1?'disabled':'')+
  (previous>=0?button('branchTurn','试算我方第 '+(previous+1)+' 手','gold','data-idx="'+previous+'"'):'')+'</div>'
}
})()
