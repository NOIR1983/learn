// One index for every card, including shared portraits. Never use this index for rules.
;(()=>{
 const frames=[
   0, 1, 2, 3, 4, 5, 6, 7, 8, 9,10,11,
  12,13,14,15,16,17,18,19,20,21,22,23,
  30,24,33, 1,25,34,10,11,12,31,26,18,
   0, 5,38, 9,16,25,21, 1,27,11, 4,42,
  41,12,24,47,31, 2,28,15, 2,11, 9,12,
  25,11,26, 3,21,30,27,31,45,44,16,15,
  10, 7, 1,12,30,15,17,24,29, 0,39,32,
   2,24,31,17,25,11, 0, 5,30,16,27, 6,
  31, 9,11,15, 1,12,25, 9,29, 5,17,10,
  16,11, 1,35,20,28,26,30, 4, 3,36,15,
  37,43, 0,12,15,24,21,17,19,26, 2, 0,
  40,20, 9,46,17, 2,29, 1,31, 5,27,12,
   0,15,16,20, 2,12
 ]
 // Top of the window in the original 362px square. Hand and board are different apertures.
 const hand=[22,44,16,122,0,18,35,22,43,28,14,0,
  28,106,67,20,32,30,56,32,23,24,59,71,
  69,45,69,28,39,14,41,34,51,54,49,75,
  47,0,35,4,42,6,10,20,0,10,98,42]
 const board=[0,8,0,70,0,0,6,0,12,6,0,0,
  0,54,25,0,4,0,9,0,0,0,20,33,
  18,12,25,0,8,0,7,0,8,13,11,30,
  18,0,3,0,14,0,0,0,0,0,46,14]
 const sheets=['dawn','dusk','pier','weft']
 window.ArcPortrait=id=>{
  const frame=frames[id],k=frame%12
  // Keep an inset of half a percent on all four sides at fractional display sizes.
  const center=(pos,n)=>100*((pos+.5)*1.01-.5)/(n*1.01-1)
  return {frame,sheet:sheets[Math.floor(frame/12)],x:center(k%4,4),y:center(Math.floor(k/4),3),
   top:-100*hand[frame]/202,cut:-100*board[frame]/287}
 }
})()
