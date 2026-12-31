// Optional local comparison. A second board receives a fresh copy of the same legal
// expedition opening. No moves, scores or preferences leave the browser.
(function(root){
'use strict';
const D=root.ArcRoad||require('./road.js'),L=root.ArcTrail||require('./trail.js');
const label=four=>four?'4×5':'3×6';
const choices=['3×6','4×5','差不多','都不喜欢'];
const questions=['更想再玩哪一种？','哪边抢地封路更过瘾？','哪边更能打出想要的组合？','落后时，哪边更有办法周旋？'];
function check(x){if(!x)throw Error('双盘试玩状态无效')}
function mentors(opts){
 const j=L.start({...opts,four:false,longBoss:false});
 check(D.pick(j,j.choices.findIndex(c=>c.type==='mentor')));
 return j.skills.slice();
}
function session({seed,deck,route},talent,fourFirst){
 const settings={seed,deck,route};
 check(mentors(settings).includes(talent)&&typeof fourFirst==='boolean');
 return {settings,talent,fourFirst,games:[],answers:questions.map(()=>-1),submitted:false};
}
function next(p){
 check(!p.submitted&&p.games.length<2);
 const four=p.games.length===0?p.fourFirst:!p.fourFirst;
 const j=L.start({...p.settings,four,longBoss:false});
 check(D.pick(j,j.choices.findIndex(c=>c.type==='mentor'))&&D.learn(j,p.talent));
 check(D.pick(j,j.choices.findIndex(c=>c.type==='hunt')));
 j.pair=p;j.pairIndex=p.games.length;
 return j;
}
function note(j,log){
 const p=j.pair;
 check(j.match?.over&&j.match.history.length===1&&p.games.length===j.pairIndex&&!p.submitted);
 const plays=log.filter(e=>!e.a.pass);
 const own=plays.filter(e=>e.p===0);
 check(own.length&&log.at(-1).after.over);
 p.games.push({board:label(j.four),first:plays[0].p,total:j.match.history[0].total.slice(),
   best:Math.max(0,...own.map(e=>e.gain)),plays:own.length,
   locked:log.filter(e=>e.p===0&&e.a.pass&&e.after.hands[0].length&&e.after.board.some(x=>!x)).length});
}
function submit(p){
 check(!p.submitted&&p.games.length===2&&p.games[0].board!==p.games[1].board);
 check(p.answers.length===questions.length&&p.answers.every(v=>Number.isInteger(v)&&choices[v]));
 p.submitted=true;
 return {prefs:p.answers.slice(),meta:[p.settings.seed,p.settings.deck,p.settings.route,p.talent],games:p.games.map(g=>({...g,total:g.total.slice()}))};
}
function summary(records){
 const rows=questions.map((q,i)=>q+'　'+choices.map((name,v)=>name+' '+records.filter(x=>x.prefs[i]===v).length).join(' / '));
 return ['星铸战线 · 双盘试玩 · 本次页面 '+records.length+' 份',...rows,'明细按提交顺序记录，含航图、主将、流派、专长的内部编号',
 ...records.map((r,i)=>(i+1)+'. '+r.meta.join('/')+'　'+r.games.map(g=>g.board+' '+(g.first?'后':'先')+' '+g.total.join('∶')+' 落牌'+g.plays+' 封停'+g.locked+' 最高+'+g.best).join(' → ')+'　'+r.prefs.map(v=>choices[v]).join('/'))].join('\n');
}
const api=Object.freeze({session,next,mentors,note,submit,summary,choices,questions});
root.ArcPlaytest=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
