// Portrait standards and matching skill insignia. No overlay participates in hit testing.
(function () {
  'use strict';
  const gold = '<linearGradient id="metal" x2=".44" y2="1">'+
    '<stop stop-color="#d6c293"/><stop offset=".32" stop-color="#b98f58"/>'+
    '<stop offset=".55" stop-color="#ebce91"/><stop offset="1" stop-color="#995326"/></linearGradient>';
  const metal = 'url(#metal)';
  const fill = (ink,d) => '<path fill="'+ink+'" d="'+d+'"/>';
  const line = (ink,width,d) => '<path fill="none" stroke="'+ink+'" stroke-width="'+width+'" d="'+d+'"/>';
  const mirror = half => half+'<g transform="translate(160) scale(-1 1)">'+half+'</g>';
  const svg = (w,h,body) => 'url("data:image/svg+xml,'+encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w*3+'" height="'+h*3+'">'+
    '<defs>'+gold+'</defs>'+body+'</svg>')+'")';
  const gem = (x,y,r,tint) => '<g transform="translate('+x+' '+y+') scale('+r/10+')">'+
    fill(metal,'M0 -14L10 0 0 14 -10 0Z')+fill(tint,'M0 -9L7 0 0 9 -7 0Z')+
    fill('#fffad9','M0 -9V0H-7Z')+'</g>';

  // Blades of the broken wing. The central blade matches the ability seal.
  const gale = fill(metal,'M23 4L30 19 26 33 31 30 34 31 24 43 14 31 17 30 21 33 17 19Z')+
    fill('#66203a','M23 11L24 35 27 19Z')+
    fill('#ea6b42','M3 9L18 20 18 25 9 21 16 27 14 30 6 21Z M45 9L30 20 30 25 39 21 32 27 34 30 42 21Z')+
    line('#ffe990',2,'M3 9L17 19 M45 9L31 19');
  const feathers = mirror(
    fill('#461323','M4 18L56 35 68 39 74 52 44 63 9 100 11 61Z')+
    fill('#9e2730','M6 21L51 36 65 42 36 57 12 80Z')+
    fill('#c75b39','M9 27Q21 40 49 42L27 44Z M12 51L30 54 20 57Z')+
    fill(metal,'M3 12Q24 31 63 34L72 46Q28 37 3 12 M5 35Q16 51 44 47L31 53Q15 53 5 35 M8 58L24 62 12 70Z')+
    line('#ffcf82',1.4,'M13 81L29 55 M12 74L21 61 M26 27L35 35')+
    fill(metal,'M41 28L48 16 69 29 74 43 67 39 52 23Z')+
    fill('#b12825','M48 19L58 30 42 27Z')
  )+fill('#461323','M56 13L80 21 104 13 99 43 80 51 61 43Z')+
    '<g transform="translate(55 1) scale(1.04)">'+gale+'</g>';

  // Tidal instrument suspended between a pair of silk streamers.
  const star = fill(metal,'M23 3A20 20 0 1 0 45 25A17 17 0 1 1 23 3')+
    fill('#b5f4ff','M27 3L30 15 43 18 30 21 27 35 24 21 12 18 24 15Z')+
    gem(27,18,4,'#2574af');
  const orbit = mirror(
    fill('#14254a','M18 29L72 38 64 55Q22 68 18 134L10 114 5 122Q0 45 18 29Z')+
    fill('#325696','M18 29Q10 49 12 81L21 61 42 46 16 57 26 37Z')+
    line('#70b8cc',1.6,'M13 107Q4 34 50 37 M17 92Q12 66 26 54')+
    line('#ffe296',1.6,'M12 77Q8 21 80 22 M18 31Q43 50 80 20 M19 32V62')+
    fill(metal,'M11 32L19 22 27 32 19 42Z')+
    gem(19,32,5,'#2eb9ca')+gem(12,82,5,'#5ad0fa')+
    line('#9ad2d5',1,'M30 40Q52 21 66 17')+
    fill('#ccecf2','M37 18L39 23 45 25 39 27 37 34 35 27 30 25 35 23Z')
  )+
    '<circle cx="80" cy="25" r="21" fill="#13273f"/>'+
    '<g transform="translate(56 0)">'+star+'</g>';

  // The ice shield's split cheek plates and long watch pennants echo the lion's mane.
  const lion = fill(metal,'M2 6L11 10 24 4 37 10 46 6 42 28 24 45 6 28Z')+
    fill('#28425a','M6 11L14 15 22 10 21 20 8 18 17 26 21 25 22 36 10 26Z M42 11L34 15 26 10 27 20 40 18 31 26 27 25 26 36 38 26Z')+
    fill('#effcff','M24 5L28 22 24 36 20 22Z')+
    fill('#573029','M20 28L24 33 28 28Z');
  const watch = mirror(
    fill('#273752','M12 28L57 34 77 36 46 88 22 124 17 137 10 132 5 148 3 47Z')+
    fill('#526f82','M11 46L21 49 11 133 7 139Z')+
    fill('#acc5cb','M7 53L11 45 8 112 5 128Z')+
    fill(metal,'M5 33L19 30 24 36 54 33 75 32 64 42 43 45 22 42 16 50Z M4 43L13 60 30 56 21 68 12 72Z')+
    fill('#d0dce2','M10 32L15 7 23 23 19 35Z M29 39L49 19 68 27 54 30 47 25Z')+
    fill('#53718c','M15 7L23 23 19 35 17 28Z')+
    line('#efcb7e',1.5,'M14 73L12 127 19 119 M25 52L47 46')+
    gem(16,35,6,'#477281')
  )+fill('#1d2a45','M49 13L64 17 80 8 96 17 111 13 103 39 80 48 57 39Z')+
    '<g transform="translate(56 2)">'+lion+'</g>';
  const css = document.createElement('style');
  css.textContent = [[feathers,gale],[orbit,star],[watch,lion]].map(([banner,seal],i)=>
    '[data-district] .hero[data-leader="'+i+'"] {--leader-banner:'+svg(160,166,banner)+
    ';--leader-seal:'+svg(48,48,seal)+'}').join('\n')+`
/* The aside survives hand selection. Animate the inherited values on it so
   redrawing its children cannot retrigger the same salute at every hover. */
@property --pennon-lift { syntax:"<number>"; inherits:true; initial-value:1 }
@property --pennon-light { syntax:"<number>"; inherits:true; initial-value:1 }
[data-district] .hero[data-leader]{--pennon-lift:1;--pennon-light:.86}
[data-district] main:has(#field .sealed) .hero[data-leader]{
  --pennon-lift:.76;--pennon-light:.72
}
[data-district] .hero[data-leader]:has(.ability.armed){
  --pennon-lift:1.13;--pennon-light:1.12
}
[data-district] .hero[data-leader]:has(.ability.spent){
  --pennon-lift:.48;--pennon-light:.65
}
[data-district] .hero[data-leader] .face{isolation:isolate}
[data-district] .hero[data-leader] .face:before{
  content:"";position:absolute;pointer-events:none;z-index:-1;
  inset:-26% -8% auto;height:121%;border:none;border-radius:0;mask:none;
  background:var(--leader-banner) 50% 50%/contain no-repeat;
  transform-origin:50% 64%;transform:scaleY(var(--pennon-lift));
  filter:saturate(.78) brightness(var(--pennon-light)) drop-shadow(0 2px 2px #02050ba6)
}
[data-district] .hero[data-leader]:has(.ability.spent) .face:before{
  filter:grayscale(.86) brightness(var(--pennon-light))
}
[data-district] .hero[data-leader] .ability>svg{display:none}
[data-district] .hero[data-leader] .ability:before{
  content:"";flex:0 0 1.94em;height:1.94em;pointer-events:none;
  background:var(--leader-seal) 50% 50%/contain no-repeat;
  transform:scale(min(1.18,calc(.51 + var(--pennon-lift) * .53)));
  filter:brightness(var(--pennon-light))
}
[data-district] .hero[data-leader] .ability.armed:before{transform:scale(1.24)}
[data-district] .hero[data-leader] .ability.spent:before{opacity:.75}
@media (prefers-reduced-motion:no-preference){
  [data-district] .hero[data-leader]{transition:--pennon-lift .36s cubic-bezier(.21,.77,.36,1),--pennon-light .23s}
  [data-district] .hero[data-leader] .ability.armed:before{
    animation:pennonSalute .48s cubic-bezier(.2,.76,.44,1)
  }
  @keyframes pennonSalute{from{transform:translateY(.15em) scale(.85)}60%{transform:translateY(-.15em) scale(1.25)}}
}
`;
  document.head.appendChild(css);
})();
