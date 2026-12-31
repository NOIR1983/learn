// An engraved panorama across the three chapters. All progress is derived from the
// current road state, including restored trips. No route choices are predicted.
(function(root){
'use strict';
const names=['风帆海峡','琉璃群岛','星坠王庭'];
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const view=`
<defs>
 <linearGradient id="seaAir" x2="1" y2="0">
  <stop stop-color="#25516a"/><stop offset=".2" stop-color="#7ab0ba"/><stop offset=".39" stop-color="#dab779"/>
  <stop offset=".48" stop-color="#ffe7a5"/><stop offset=".59" stop-color="#a1ae8f"/><stop offset=".74" stop-color="#6a84a3"/><stop offset=".95" stop-color="#353c69"/>
 </linearGradient>
 <linearGradient id="seaHaze" x2="0" y2="1">
  <stop stop-color="#031632" stop-opacity=".6"/><stop offset=".58" stop-color="#e7ffff" stop-opacity="0"/>
  <stop offset=".61" stop-color="#102537" stop-opacity=".33"/><stop offset=".9" stop-color="#061825"/>
 </linearGradient>
 <path id="seaPier" d="M0 0H64V36H58Q32 -25 6 36H0Z"/>
 <path id="seaFir" d="M0 0l-5 14h2l-6 10h4l-7 14h10v5h4v-5h10L5 24h4L3 14h2Z"/>
 <g id="seaTurret">
  <path fill="#14273b" d="M-11 96V34h-3L-5 16 0 -8 5 16 14 34H11V96Z"/>
  <path fill="#51647c" d="M0 0L-4 24 -13 33H-7Z"/><path stroke="#ebbc7a" d="M-11 35H11M-12 55H12"/>
  <circle cy="45" r="6" fill="#eebb76"/><path fill="none" stroke="#513638" stroke-width="2" d="M0 39v6l4 2"/>
 </g>
 <g id="seaDome" stroke="#555536" fill="#93875d">
  <path fill="#eddb8e" d="M-65 0Q-62 -44 0 -56Q62 -44 65 0Z"/>
  <path d="M-56 0Q-55 -43 0 -56Q55 -43 56 0M-38 0Q-38 -44 0 -56Q38 -44 38 0M-16 0Q-16 -50 0 -56Q16 -50 16 0M0 0V-74M-58 -20H58M-41 -37H41" fill="none" stroke-width="2"/>
  <path d="M-7 -58L0 -66 7 -58ZM-68 0H68V4H-68Z"/>
  ${repeat(9,i=>`<path d="M${i*14-58} 4h4v15h-4Z"/>`)}
 </g>
</defs>
<rect width="1200" height="184" fill="url(#seaAir)"/>
<circle cx="534" cy="49" r="37" fill="#fff3c1"/>
<path fill="#eafbff" d="M1044 11a33 33 0 1 0 37 48 38 38 0 0 1 -37 -48"/>
<circle cx="1055" cy="42" r="40" stroke="#b9dcfc" stroke-opacity=".5" fill="none" stroke-dasharray="1 4"/>
<path fill="#294963" opacity=".42" d="M0 112V45l49 7 79 48 52 -39 21 8 26 -18 41 29 25 -11 27 9 55 -56 13 18 20 -8 36 44 52 18 55 -9 34 12 101 -46 24 4 43 -39 16 7 17 -11 69 74 56 -41 10 5 20 -28 49 63 35 -8 50 -35 27 24 14 -2 51 -40 13 17 40 -26v97Z"/>
<path fill="#d6e9e8" opacity=".62" d="M329 71l46 -49 -8 27 6 -5 -6 14 21 -18 20 -8 -15 23 6 -4 -16 17 -15 7 17 -18 -28 17 5 -11ZM702 64l51 -48 -16 33 8 -3 -10 13 51 -47 -18 28 9 -2 -48 48 7 -18 -29 9 17 -20ZM888 69l33 -47 -10 37 12 -10 -5 14 -33 19ZM1122 58l25 -34 -5 21 18 -4 -17 17Z"/>
<rect width="1200" height="184" fill="url(#seaHaze)"/>
<g opacity=".28" stroke="#dcf5f1">
 ${repeat(92,i=>`<path d="M${(i*163)%1200} ${113+(i*41)%58}h${3+i*31%35}"/>`)}
</g>
<!-- The night shift, warm warehouses and working cranes. -->
<g fill="#1c4053" opacity=".72">
 ${repeat(32,i=>`<path transform="translate(${i*10},${67+(i*19)%37})" d="M0 0l5 -9 7 9V${48-(i*19)%37}H0Z"/>`)}
</g>
<g fill="#14283a">
 <path d="M0 36L43 59v29h45l14 -8 25 9 18 -12 23 10h52l22 23 22 3 -54 5h-97l-82 10L0 140Z"/>
 ${repeat(7,i=>`<path d="M${i*19} ${i%2?83:78}v-10l9 -7 11 7v17H${i*19}Z"/>`)}
 <use href="#seaTurret" transform="translate(45 9)"/>
 <use href="#seaTurret" transform="translate(174 27) scale(.75)"/>
 <g stroke="#eaaa62" stroke-width="4" stroke-dasharray="3 4 3 10 2 4"><path d="M5 86H146M11 96H191M7 106H215"/></g>
 <path stroke="#192b3a" fill="none" stroke-width="3" d="M78 77L91 22 102 74M82 47l73 -9 -68 -5zM91 23l65 15m-23 2v22"/>
 <path stroke="#263c4a" fill="none" stroke-width="2" d="M180 85l65 -6 57 4M181 62q48 39 121 1M187 86Q244 76 294 95"/>
 <use href="#seaTurret" transform="translate(301 34) scale(.72)"/>
 <path d="M288 108h25l18 -26 27 -5 26 -14 32 24v29l-52 -5Z"/>
 <!-- Near launch and hull reflection -->
 <path d="M224 124h54l-11 8h-36zm10 -2v-9h19v-10h6v10h8v9Z"/>
 <path d="M234 117h33m-42 9h49" stroke="#f8b469" stroke-width="3" stroke-dasharray="4 3"/>
</g>
<!-- Glasshouse arcades, weirs and mill wheel. -->
<g fill="#505439">
 <path d="M355 112l36 -44 13 -3 17 27 28 3 18 12 15 6h-65L390 108Z"/>
 <g opacity=".8" fill="#7a704c">
  ${repeat(5,i=>`<use href="#seaPier" x="${440+i*64}" y="81"/>`)}
 </g>
 <use href="#seaDome" transform="translate(558 69) scale(.51)"/>
 <use href="#seaDome" transform="translate(680 72) scale(.43)"/>
 <use href="#seaDome" transform="translate(617 75)"/>
 <path d="M502 93h203v5H502Z"/>
 ${repeat(4,i=>`<use href="#seaPier" transform="translate(${493+i*53} 97) scale(.85)"/>`)}
 <path d="M470 111l57 -4 28 13 -36 -3 -62 9 -39 -5zm201 -10l64 -24 6 -26 21 31 19 -20 25 8 19 25 -3 20 -76 4 -50 -3 -29 6 -39 -3Z"/>
 <g transform="translate(466 85)" fill="none" stroke="#333f2d">
  <circle r="35" stroke-width="4"/><circle r="29" stroke-width="2"/><circle r="7" fill="#f5d686" stroke-width="3"/>
  ${repeat(14,i=>`<path transform="rotate(${i*360/14})" stroke-width="3" d="M0 -7V-34M-4 -38H6"/>`)}
 </g>
</g>
<!-- Twin spires and an arc of the moon rail. -->
<g fill="#17243a">
 <path d="M745 109l20 -18 15 7 22 -26 49 38 38 4 12 11h-50l-48 -13 -67 8ZM1091 119l36 -18 32 -2 16 -56 25 -17v99l-53 -6 -21 4Z"/>
 ${repeat(11,i=>`<use href="#seaFir" transform="translate(${786+i*7} ${58+Math.abs(i-4)*5}) scale(${1+i%3*.18})"/><use href="#seaFir" transform="translate(${1125+i*8} ${84-5*i-3*(i%3)}) scale(1.16)"/>`)}
 <path d="M838 87H1161V93H838Z"/>
 <path d="M875 36Q1000 127 1124 36M869 42L819 86M1124 36L1183 92M859 128Q1000 66 1141 128" fill="none" stroke="#1c263b" stroke-width="3"/>
 ${repeat(15,i=>`<path d="M${890+i*15} ${82-(i-7)**2*.5}V89" stroke="#2c3449"/>`)}
 <use href="#seaTurret" transform="translate(875 20) scale(1 1.1)"/>
 <use href="#seaTurret" transform="translate(1124 20) scale(1 1.1)"/>
 <path stroke="#ffcd83" stroke-width="2" stroke-dasharray="3 8" d="M850 89H1145"/>
</g>`;

// Each leg has four real decisions. A direct hunt counts as the first leg,
// with the postponed fork still using the original shop, teacher and event.
function passage(j){
 const current=4*(j.chapter-1)+j.step;
 const point=i=>[65+90*(i%4)+400*Math.floor(i/4),154+[0,-6,4,-1,2,-2,-6,4,-5,2,6,-3][i]];
 const line=n=>repeat(n,i=>point(i).join(',')+' ');
 const [x,y]=point(current);
 return `<svg viewBox="0 0 1200 184" aria-hidden="true" focusable="false">${view}
  ${repeat(3,k=>k===j.chapter-1?'':`<rect x="${k*400}" width="400" height="184" fill="#031727" opacity=".32"/>`)}
  <polyline points="${line(12)}" fill="none" stroke="#a4bac9" stroke-width="2" stroke-dasharray="4 5"/>
  <polyline points="${line(current+1)}" fill="none" stroke="#ffdb97" stroke-width="2.5"/>
  ${repeat(12,i=>`<g transform="translate(${point(i)})"><circle r="6" fill="${i<=current?'#ffe3a9':'#0d2332'}" stroke="${i<=current?'#ffd48e':'#9fb7c5'}" stroke-width="2"/></g>`)}
  <g transform="translate(${x} ${y})">
   <circle r="13" fill="none" stroke="#ffd78c" stroke-width="2"/>
   <g class="chartShip">
    <path fill="#301d1e" stroke="#efb76b" stroke-width="1.5" d="M-24 -38l-16 -8 6 12 -7 11 16 -5 13 10h22l17 -14Z"/>
    <path fill="#a53629" stroke="#ffe5a9" stroke-width="2" d="M-30 -33Q-25 -51 0 -51Q22 -51 32 -33Q5 -22 -30 -33Z"/>
    <path fill="#fb8b51" d="M-21 -39Q-3 -54 18 -41Q-5 -45 -21 -39"/>
    <path fill="none" stroke="#ffc273" stroke-width="1.4" d="M-16 -47q-9 6 -4 16M-4 -51q-9 8 -4 22M9 -50q-8 7 -4 21M18 -46q-5 6 1 16M-32 -33H31M-10 -21h19"/>
   </g>
  </g></svg>`;
}
const style=`<style>
dialog:has(.seaChart){background:#0c1e2b;width:min(96vw,152vh,1680px);padding:1.04em 1.7em;font-size:clamp(13px,min(1.9vh,1.26vw),21px);border-color:#af946a;border-radius:.28em;box-shadow:0 1em 4em #0008}
dialog:has(.seaChart) .titleline{padding-bottom:.4em;margin-bottom:0}
dialog:has(.seaChart) h2{font-size:1.4em}
.trail:has(.seaChart) .trailHud{margin:.24em 0}
.seaChart{background:#061825;overflow:hidden}
.seaChart svg{width:100%;height:auto;overflow:hidden}
.seaLegs{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;color:#adbdc9}
.seaLegs>div{padding:.28em .2em .58em;line-height:1.4}
.seaLegs b{font:600 1.14em var(--serif);letter-spacing:.08em}
.seaLegs span{font-size:.88em;padding-left:1em}
.seaLegs [aria-current]{color:#ffda91;box-shadow:inset 0 -2px #ddb16c}
.seaChart~.trailFork{gap:.92em;margin:.84em 0 .5em}
.seaChart~.trailFork .tile{border:1px solid #527073;border-radius:.16em;background:#142f3f;gap:.32em;min-height:10.6em;padding:.76em 1em .62em}
.seaChart~.trailFork .tile:is(:hover,:focus-visible){border-color:#f5cf88;box-shadow:none;background:#203a47;filter:none}
.seaChart~.trailFork .tile small{font-size:.94em;line-height:1.45;color:#cae1ec}
.seaChart~.trailFork .tile h3{font-size:1.22em;font-weight:bold}
.seaChart~.trailFork .tile b{display:block;padding-top:.4em;font-size:1.04em;letter-spacing:.09em;color:#f9d599}
.seaChart~.trailFork .tile .trailIcon,.seaChart~.trailFork .tile .portrait{width:3.3em;height:3.3em}
.seaChart~.trailFork .tile .trailIcon{background:none;border:0}
.seaChart~.trailFork .tile .trailIcon svg{width:85%;height:85%}
.seaChart~.note,.seaChart~.pivotCall,.seaChart~.voyageFold{margin:.33em 0;padding:.28em .6em}
.seaChart~.voyageFold summary{padding:.35em 0}
.seaChart~.actions{margin-top:.52em}
.seaChart~.actions button,.seaChart~.pivotCall button{font-size:1.04em}
@media(prefers-reduced-motion:no-preference){
 .chartShip{animation:chartFloat 5s ease-in-out infinite}
 @keyframes chartFloat{50%{transform:translateY(-4px)}}
}
@media(max-width:760px){
 dialog:has(.seaChart){width:96vw;padding:.85em;font-size:clamp(13px,3.45vw,16px)}
 dialog:has(.seaChart) h2{font-size:1.12em;letter-spacing:0}
 .seaLegs span{display:block;padding:0}
 .seaLegs b{font-size:1.03em}
 .seaChart~.trailFork{grid-template-columns:1fr;gap:.52em}
 .seaChart~.trailFork .tile{display:grid;grid-template-columns:3.4em 1fr;gap:.12em .58em;text-align:left;min-height:0;padding:.62em}
 .seaChart~.trailFork .tile>:first-child{grid-row:1/4;align-self:start}
 .seaChart~.trailFork .tile>:not(:first-child){grid-column:2}
 .seaChart~.actions button{font-size:1em;min-height:3em}
}
</style>`;
root.ArcItinerary=function(j){
 if(!j.four||j.pair||j.phase!=='path')return '';
 const labels=names.map((name,k)=>{
  const active=k===j.chapter-1;
  const visit=j.history.find(h=>h.chapter===k+1);
  const result=visit?' · 章末'+(visit.won===null?'平局':visit.won?'胜':'负'):'';
  const caption=active?(j.firstHunt==='return'?'首猎折返':'第 '+(j.step+1)+' 路口'):name+result;
  return `<div${active?' aria-current="step"':''}><b>${root.ArcDistrict.regions[k]}</b><span>${caption}</span></div>`;
 }).join('');
 return `${style}<div class="seaChart">${passage(j)}<div class="seaLegs">${labels}</div></div>`;
};
})(globalThis);
