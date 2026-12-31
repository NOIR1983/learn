// Pointer drag complements click / keyboard deployment. Only a valid drop can commit.
(function(){
'use strict'
window.ArcGrip=({arena,allowed,slot,choose,preview,reset,play,empty})=>{
 let drag=null,suppress=false
 const cell=(x,y)=>{
  const el=document.elementFromPoint(x,y)?.closest('#field .cell')
  const n=el?Number(el.id.slice(1)):-1
  return n>=0&&empty(n)?n:-1
 }
 function finish(commit=false,e=null){
  const d=drag
  if(!d||e?.pointerId!=null&&d.pointer!==e.pointerId)return
  drag=null
  if(!d.live)return
  suppress=true
  setTimeout(()=>{suppress=false},0)
  if(arena.hasPointerCapture(d.pointer))arena.releasePointerCapture(d.pointer)
  d.image?.remove()
  arena.classList.remove('dragging')
  reset()
  const i=commit&&allowed()?cell(e.clientX,e.clientY):-1
  if(i!==-1)play(i)
  else if(allowed()&&slot()!==d.previous)choose(d.previous)
 }
 arena.addEventListener('pointerdown',e=>{
  if(!allowed()||!e.isPrimary||e.button!==0||drag)return
  const el=e.target.closest('#hand [data-ui="select"]')
  if(!el)return
  drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,n:+el.dataset.idx,previous:slot(),live:false,at:-1}
 })
 window.addEventListener('pointermove',e=>{
  const d=drag
  if(!d||e.pointerId!==d.pointer)return
  if(!allowed())return finish()
  if(!d.live){
   if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return
   d.live=true
   arena.setPointerCapture(d.pointer)
   if(d.n!==slot())choose(d.n)
   const card=arena.querySelector('#hand .selected')
   if(!card)return finish()
   d.image=document.createElement('div')
   d.image.setAttribute('aria-hidden','true')
   d.image.className='carried'
   d.image.textContent=card.querySelector('.name').textContent
   d.image.append(card.querySelector('.pattern').cloneNode(true))
   document.body.append(d.image)
   arena.classList.add('dragging')
  }
  d.image.style.transform='translate('+Math.max(0,Math.min(innerWidth-d.image.offsetWidth,e.clientX-d.image.offsetWidth/2))+'px,'+Math.max(0,e.clientY-d.image.offsetHeight-20)+'px)'
  const i=cell(e.clientX,e.clientY)
  d.image.hidden=i!==-1
  if(i!==d.at){
   reset();d.at=i
   if(i!==-1)preview(i)
  }
 })
 window.addEventListener('pointerup',e=>finish(true,e))
 window.addEventListener('pointercancel',e=>finish(false,e))
 arena.addEventListener('lostpointercapture',e=>{if(e.target===arena)finish(false,e)})
 window.addEventListener('blur',()=>finish())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()})
 document.addEventListener('keydown',e=>{
  if(drag&&['Escape','1','2','3','4','s','S'].includes(e.key))finish()
 },true)
 document.addEventListener('click',e=>{
  if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
 },true)
}
})()
