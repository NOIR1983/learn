// Shop frontage and the player's own equipment ledger. Uses only the displayed
// stock and the current rig. Pricing and purchase actions remain in trailview.
(function(root){
'use strict';
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const signs=[
 'M-12 12L-2 -12 11 -15 8 -2ZM-5 -5L-12 -4 -15 4ZM4 5L3 11 -6 14Z',
 'M-10 4V-10L11 -15V5H7V-9L-6 -6V4A6 5 0 1 1 -10 4M7 5A6 5 0 1 1 6 5Z',
 'M-12 14L-7 5 -12 0 -9 -2 -5 0 6 -14 13 -14 12 -7 0 4 2 9 0 11 -5 7Z',
 'M-1 -17Q9 -13 7 -3L12 -8Q19 8 2 15L4 7 0 2 -4 8 -2 15Q-19 9 -12 -5L-8 0Q-1 -6 -1 -17Z',
 'M0 -16L14 -10 11 4Q9 10 0 16Q-9 10 -11 4L-14 -10ZM0 -10L-8 -7 -6 4 0 10Z',
 'M0 -16L5 -4 16 -4 7 3 10 15 0 8 -10 15 -7 3 -16 -4 -5 -4Z'
];
const fabrics=['#a93f2d','#62609c','#375475','#a56435','#26605e','#853c59'];
const districts=['雨棚夜市','水渠集市','桥塔商廊'];
const local=[
 `<rect width="440" height="130" fill="#6099a7"/>
  <g fill="#36566b">${row(13,i=>`<path transform="translate(${i*18} ${44+i*17%24})" d="M-9 0L1 -16 10 0V49H-9Z"/>`)}</g>
  <path d="M0 92H282V130H0Z" fill="#1d404e"/>
  <path d="M17 89H164V94H17ZM39 85V24H55V87ZM70 86V54H91V86ZM105 89V74H142V89Z" fill="#193349"/>
  <path fill="none" stroke="#1a3344" stroke-width="4" d="M60 84L90 13 99 89M82 34L181 23 84 19M91 12L181 23M154 25V49"/>
  <path d="M153 45l-7 8v12h16V53Z" fill="#453f3b"/>
  <path fill="none" stroke="#ffc86e" stroke-width="4" stroke-dasharray="4 6" d="M39 33H54M40 49H52M71 60H89M100 80H141M41 95h58M78 108h29M58 117h18"/>
  <path fill="#122435" d="M102 108H179L168 118H116ZM116 106V91H155V106ZM136 90V81H142V90Z"/>
  <path stroke="#ffcf79" stroke-width="6" d="M119 99H153" stroke-dasharray="4 3"/>`,
 `<rect width="440" height="130" fill="#f6d788"/>
  <circle cx="99" cy="36" r="33" fill="#fff4bc"/>
  <g stroke="#906e37" stroke-width="3" fill="none">
   <path d="M0 100Q86 -45 197 100M0 100Q86 -24 197 100M21 75H171M62 43H128M106 32L113 107M80 35L69 101"/>
   <path fill="#56775a" stroke="none" d="M0 71H208V130H0Z"/>
  </g>
  <path d="M56 71H225V115H216Q198 53 180 115H170Q148 53 126 115H115Q94 53 73 115H56Z" fill="#63502d"/>
  <path stroke="#bee1b5" stroke-width="4" stroke-dasharray="2 6" d="M78 102h56m-41 14h87M64 123h40"/>
  <g transform="translate(62 74)" stroke="#352f23" fill="none">
   <circle r="43" stroke-width="8"/><circle r="35" stroke-width="3"/>
   ${row(12,i=>`<path d="M0 0V-45M-7 -48H8" stroke-width="4" transform="rotate(${i*30})"/>`)}
   <circle r="10" fill="#8b6436" stroke-width="5"/>
  </g>
  <path fill="#2d4331" d="M0 32Q26 18 33 35Q28 34 24 42Q39 37 42 47Q11 50 0 32M28 129Q18 94 11 98Q8 103 16 114Q0 104 0 99V130ZM90 130Q126 90 126 116Q124 122 115 124Q140 115 159 130Z"/>`,
 `<rect width="440" height="130" fill="#344776"/>
  <circle cx="65" cy="32" r="28" fill="#edf1f8"/>
  <path fill="#838fbd" d="M0 80L40 56 64 84 120 36 138 62 159 49 193 72 221 55V130H0Z"/>
  <path fill="#dce9ff" d="M86 65L120 36 110 66 120 56 107 81 106 61ZM131 65L159 49 146 70 151 59Z"/>
  <path stroke="#18263b" stroke-width="4" fill="none" d="M0 86Q121 -41 208 89M0 87H230M0 126Q88 66 203 116"/>
  ${row(10,i=>`<path stroke="#1b253b" stroke-width="2" d="M${i*21} ${23+2.6*(i-5)**2}V87"/>`)}
  <path fill="#142338" d="M80 110V39L89 13 100 39V110ZM0 93H230V97H0Z"/>
  <path stroke="#ffce94" stroke-width="3" stroke-dasharray="2 5" d="M22 90H200"/>
  <circle cx="90" cy="49" r="6" fill="#ffcc77"/>`
];
function stall(chapter,group){
 return `<svg class="marketStall" viewBox="0 0 440 130" aria-hidden="true" focusable="false">
 <defs><linearGradient id="stallMist" x2="1" y2="0"><stop stop-color="#0b1b29"/><stop offset=".2" stop-color="#0b1b29" stop-opacity="0"/></linearGradient></defs>
 ${local[chapter]}
 <rect width="440" height="130" fill="url(#stallMist)"/>
 <path fill="#604130" d="M199 5H440V130H388V33H199Z"/>
 <path fill="#36262c" d="M208 29H438V97H208Z"/>
 <path stroke="#906044" stroke-width="6" d="M202 65H440M210 32V105M365 30V106M431 30V105"/>
 <path fill="#193342" d="M202 101V55H223V101H235V42H344V101ZM378 63v-12h5v-8h3v8h6v12Z"/>
 <path fill="#d89e58" d="M401 63v-13l4 -3v-6h8v6l4 3v13ZM372 94v-14l7 -6h11l5 6v14Z"/>
 <path fill="${fabrics[group]}" d="M169 0H440V23H153Z"/>
 <g>${row(10,i=>`<path fill="${i%2?'#dbb776':fabrics[group]}" d="M${169+i*27.1} 0h27.2l${(i+1)*1.6-16} 22q-14 20 -28.8 0Z"/>`)}</g>
 <path d="M153 21H440M179 22V43M224 22V41" fill="none" stroke="#ebcc89" stroke-width="2"/>
 <path d="M174 40L226 37 228 78 203 91 174 82Z" fill="${fabrics[group]}" stroke="#e8c487" stroke-width="2"/>
 <path transform="translate(201 62)" d="${signs[group]}" fill-rule="evenodd" fill="#ffe2a0"/>
 <path fill="#c6935d" d="M247 38H355V104H247Z"/>
 <path fill="#f3cb84" d="M254 43H349V102H254Z"/>
 <path d="M285 41V103M322 42V96M247 73H355" stroke="#925239" stroke-width="4"/>
 <!-- Shopkeeper in profile measuring a vial against the light. -->
 <path fill="#241f2c" d="M274 104L281 81 302 72 299 68 292 68 291 62 287 60 292 56 291 49Q300 33 318 45Q325 47 323 61L318 71 346 84 354 106Z"/>
 <path d="M278 49L295 43 303 30 324 33 330 44 337 45 332 49Z" fill="#302430"/>
 <path d="M297 41L328 43" stroke="#eebe70" stroke-width="3"/>
 <path fill="${fabrics[group]}" d="M293 71L321 64 325 74 317 76 333 93 313 88Z"/>
 <path fill="#272633" d="M309 103L280 99 262 80 258 72 259 62 263 72 272 64 274 76 300 86Z"/>
 <path d="M262 67L257 61 261 56 261 51H268V56L272 61 266 67Z" stroke="#9c5c38" stroke-width="2" fill="#61c1bf"/>
 <path fill="#452d27" d="M164 103H440V130H172ZM142 114H204V130H142ZM349 87H428V103H349Z"/>
 <path stroke="#af7945" stroke-width="4" d="M163 103H440M143 114H205M349 87H425M183 125H440"/>
 <g fill="#27535a" stroke="#c19864" stroke-width="2">${row(4,i=>`<path transform="translate(${212+14*i} 98)" d="M-5 0v-12l3 -4v-7h4v7l3 4V0Z"/>`)}</g>
 <path fill="#ffbd5c" d="M316 101L335 88 346 90 354 101Z"/>
 <circle cx="330" cy="92" r="5" fill="#ffec9c"/>
 </svg>`;
}
const style=`<style>
dialog:has(.exchangeHall){width:min(96vw,157vh,1720px);font-size:clamp(13px,min(1.9vh,1.24vw),21px);background:#0c1c2b;box-shadow:0 1.2em 4em #0009;padding:1.05em 1.6em;border-radius:.35em}
dialog:has(.exchangeHall) .titleline{padding:0 0 .45em;margin:0}
dialog:has(.exchangeHall) h2{font-size:1.48em}
.trail:has(.exchangeHall) .trailHud{margin:.22em 0}
.trail:has(.exchangeHall) .trailHud em{font-size:1.32em}
.exchangeHall{background:#0b1b29;color:#d3e3ed}
.exchangeHall .exchangeWindow{background:#0b1b29;display:flex;align-items:center;justify-content:space-between;overflow:hidden;border-block:1px solid #a6885454}
.exchangeHall .marketStall{width:32%;height:auto;overflow:hidden;flex:none}
.exchangeHall .exchangeSheet{display:flex;align-items:center;gap:2.2em;padding-left:.8em;min-width:0;flex:1}
.exchangeHall .exchangeSheet>div{display:grid;gap:.5em;flex:none}
.exchangeHall details{min-width:0;flex:1}
.exchangeHall .exchangeSheet b{font:600 1.35em var(--serif);color:#f6d495;letter-spacing:.12em}
.exchangeHall .exchangeSheet span{color:#ebd6b3;font-size:.96em}
.exchangeHall .exchangeSheet span+span{color:#acd1db}
.exchangeHall summary{cursor:pointer;padding:.65em 0;color:#cce7ef}
.exchangeHall details[open] summary{color:#ffdf91}
.exchangeHall .ledger{margin-bottom:.6em;padding:.6em 1em;background:#142e43;line-height:1.8;color:#d0e1ed}
.exchangeHall .ledger strong{margin-right:.85em}
.exchangeHall~.note{padding:.28em 0;margin:.3em 0;color:#c3d4de;font-size:.95em}
.exchangeHall~.trailShelf{margin:.6em 0;grid-template-columns:repeat(var(--shelf-size),minmax(0,1fr));gap:.52em}
.trail .exchangeHall~.trailShelf .tile{padding:.65em .6em;gap:.7em;min-height:5em;background:#142939;box-shadow:none;border-radius:.2em;border:1px solid #335469;line-height:1.4;font-size:.98em;transition:background .16s}
.trail .exchangeHall~.trailShelf .tile:has(.trailIcon){background:#212b38}
.trail .exchangeHall~.trailShelf .tile:hover{border-color:#e6cb84;filter:none;background:#20384a}
.trail .exchangeHall~.trailShelf .tile.chosen{background:#39332e;border-color:#f6d295;box-shadow:inset .26em 0 #f7d693}
.trail .exchangeHall~.trailShelf .tile .portrait,.trail .exchangeHall~.trailShelf .trailIcon{width:3.2em;height:3.2em;flex:none}
.trail .exchangeHall~.trailShelf .tile small{color:#ffdb92;font-size:.98em;line-height:1.42;font-variant-numeric:tabular-nums}
.trail .exchangeHall~.trailShelf .tile strong{font-size:1.04em;color:#fff1d2;overflow-wrap:anywhere}
.trail .exchangeHall~.trailShelf .armMark{font-size:.96em}
.exchangeHall~.cupDesc,.exchangeHall~.cupRule{background:#071523;border:0;border-left:.2em solid #cfac70;font-size:1em;padding:.68em .9em;line-height:1.58}
.exchangeHall~.cupDesc p{font-size:1em;color:#e0e7ee}
.exchangeHall~.contractBar{border:0;background:#142b33;border-radius:0;padding:.66em 1em;margin:.55em 0}
.exchangeHall~.contractBar small{font-size:.94em;color:#cce3df}
.exchangeHall~.actions{gap:.48em;margin-top:.65em}
.exchangeHall~.actions button,.exchangeHall~.contractBar button{font-size:1.02em;letter-spacing:0;padding-inline:.85em}
.exchangeHall~.actions [data-ui="trLeave"]{margin-right:auto}
@media (max-width:990px){
 .exchangeHall .exchangeSheet{gap:1em}
 .exchangeHall~.trailShelf{grid-template-columns:repeat(auto-fit,minmax(min(14em,100%),1fr))}
}
@media (max-width:760px){
 dialog:has(.exchangeHall){width:96vw;padding:.9em;font-size:clamp(13px,3.45vw,16px)}
 .exchangeHall .exchangeWindow{position:relative;display:block}
 .exchangeHall .marketStall{position:absolute;right:0;top:0;width:min(52%,14em)}
 .exchangeHall .exchangeSheet{align-items:flex-start;flex-direction:column;gap:.35em;padding:.8em 0}
 .exchangeHall .exchangeSheet>div:first-child{min-height:4em}
 .exchangeHall .exchangeSheet>div:not(:first-child){grid-template-columns:1fr 1fr;width:100%;gap:.2em}
 .exchangeHall summary{padding:.26em 0}
 .exchangeHall details{width:100%}
 .exchangeHall~.trailShelf{grid-template-columns:repeat(2,minmax(0,1fr))}
 .trail .exchangeHall~.trailShelf .tile{flex-direction:column;gap:.36em;text-align:center}
 .exchangeHall~.actions button{min-height:3em;flex:1 0 auto}
}
@media(max-width:340px){.exchangeHall~.trailShelf{grid-template-columns:1fr}.trail .exchangeHall~.trailShelf .tile{flex-direction:row;text-align:left}}
</style>`;
root.ArcMarketArt=function(j){
 if(!j.four||j.pair||j.phase!=='shop'||!j.shop)return '';
 const {id,offers,refreshes,limit}=j.shop;
 const region=j.chapter-1,group=root.ArcRoad.merchants[id].group;
 const F=root.ArcForge,active=F.members(j.rig),stored=j.owned.filter(i=>!active.includes(i));
 const cards=offers.filter(o=>o.type==='card').length;
 const cols=Math.max(3,Math.ceil(offers.length/2));
 const names=ids=>ids.map(i=>F.parts[i].name).join('、')||'无';
 return `${style}<style>.exchangeHall~.trailShelf{--shelf-size:${cols}}</style>
 <div class="exchangeHall">
  <div class="exchangeWindow">
   <div class="exchangeSheet">
    <div><b>${root.ArcDistrict.regions[region]}</b><span>${districts[region]}</span></div>
    <div><span>在售　队员 ${cards}　装置 ${offers.length-cards}</span><span>已刷新　${refreshes} / ${limit}</span></div>
    <details>
     <summary>上阵 ${active.length}　库存 ${stored.length}</summary>
     <div class="ledger"><strong>上阵</strong>${names(active)}<br><strong>库存</strong>${names(stored)}</div>
    </details>
   </div>
   ${stall(region,group)}
  </div>
 </div>`;
};
})(globalThis);
