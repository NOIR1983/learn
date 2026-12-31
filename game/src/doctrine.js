// Route effects for the twelve existing starting loadouts, in ArcRoad.routes order.
// Resolve last, reading the open board and this turn's public events only.
(function(root) {
'use strict';
const routes = Object.freeze([
  [
    ['破阵骑','单手点火至少两件，抢一格空晶，优先中立。不抢敌最后落点，不干扰，每盘一次。'],
    ['猎旗队','每夺一格敌地存一旗，上限三。上、下路普通牌先花光旧旗，每旗自身 +4。'],
    ['巡晶使','在敌方半场登场时，两格魔晶上的己方驻军各 +5。'],
    ['浮桥营','同列紧邻友军各 +4。与友军隔一路同列时，占中间空格，不干扰，每盘限占一次。']
  ],
  [
    ['铃谷乐师','单手点火至少两件，下一手在异路连到原路时，连阵中有共鸣被动者各 +5。'],
    ['镜中月','发动星潮时，连阵里最弱的普通牌追平阵中最强者，至多 +24。'],
    ['银枝旅团','连阵跨路时，每路阵中最弱的普通牌若不高于 10 战力，便 +5。'],
    ['星港佣兵','双空槽路落牌，给相邻路前槽各充1电（含大件），有接收时每路一次。落到中轴或敌半场另夺本路最近敌空地，不干扰，每盘一次。']
  ],
  [
    ['白塔雷卫','本手本路敌军实际掉几点战力，邻路最强敌军各掉一半，向上取整，最多各掉 6。'],
    ['霜门巡夜','落子前本路落后，从本路最强敌军吸取战力差的一半给本路最弱友军，向上取整，最多 8。'],
    ['日蚀猎手','削弱至少两敌存一印，上限三。出英雄或开霜降时用光，每印敌英雄各 −6，无英雄打最强。'],
    ['雪岭工团','点火后下手落邻路，优先干扰原路敌前槽，其次落点路。均不可时，落点路最强敌军 −6。']
  ]
].map(group=>Object.freeze(group.map(([name,desc])=>Object.freeze({name,desc})))));
const lanes=['上','中上','中下','下'];
const code=(deck,route)=>deck*4+route;
function status(deck,route,mark=0) {
  if (!routes[deck]?.[route]) return '';
  switch(code(deck,route)) {
    case 0: return mark?'空晶已夺':'可夺空晶';
    case 1: return '猎旗 '+mark+'/3';
    case 3: return mark?'已架桥':'可架桥';
    case 4: return mark?lanes[mark-1]+'路余音':'等待双点火';
    case 7: return mark?'突袭已用':'突袭可用';
    case 10: return '蚀印 '+mark+'/3';
    case 11: return mark?lanes[mark-1]+'路接力':'等待点火';
    default: return '';
  }
}

function apply({s,p,cell,chain,events,change,guarded,order,tier,passive,beforeGap,skill}) {
  if (!s.trail || s.board.length!==20 || guarded || s.moves<4) return;
  const deck=s.decks[p], route=s.styles?.[p], style=routes[deck]?.[route];
  if (!style) return;
  const {board,land,marks}=s, mark=marks[p];
  const row=i=>Math.floor(i/5), col=i=>i%5, lane=row(cell);
  const depth=i=>p?4-col(i):col(i);
  const power=i=>board[i].power, own=i=>board[i]?.owner===p, foe=i=>board[i]?.owner===1-p;
  const ordinary=i=>tier(board[i].id)===0;
  const on=(list,y)=>list.filter(i=>row(i)===y);
  // Perspective order breaks equal-power and equal-distance ties symmetrically.
  const pick=(list,value)=>list.reduce((a,b)=>a<0||value(b)>value(a)?b:a,-1);
  const low=list=>pick(list,i=>-power(i));
  const group=()=>order.filter(i=>chain.includes(i));
  const message=[], start=events.length;
  let boost=0, loss=0;
  function hit(i,n) {
    if (i<0 || !n) return;
    const actual=change(i,n,style.name);
    if (actual>0) boost+=actual;
    else if (actual<0) loss-=actual;
  }
  function claim(i) {
    if (i<0 || board[i] || land[i]===p) return;
    const stolen=land[i]===1-p;
    land[i]=p;
    marks[p]=1;
    // A route takes land after the equipment stack. Never run pulses, drain or
    // the current card again. Separate land events retain previews and replay.
    events.push({type:'land',cell:i,owner:p,stolen,text:style.name+(stolen?'夺取':'拓地')});
    message.push((stolen?'夺':'占')+lanes[row(i)]+'路'+([7,12].includes(i)?'空晶':'空地'));
  }
  const fired=()=>events.filter(e=>e.type==='fire'&&e.owner===p).length;
  const wounds=()=>events.filter(e=>e.owner===1-p&&e.delta<0);
  switch(code(deck,route)) {
    case 0: {
      if (mark || fired()<2) break;
      const room=order.filter(i=>!board[i]&&land[i]===1-p).length;
      const targets=[7,12].filter(i=>!board[i]&&land[i]!==p&&(land[i]<0||room>1));
      claim(pick(targets,i=>(land[i]<0?5:0)-Math.abs(row(i)-lane)));
      break;
    }
    case 1: {
      // A new raid stocks the next runner; the current one spends only old flags.
      const spent=(lane===0||lane===3)&&ordinary(cell)?mark:0;
      const taken=events.filter(e=>e.type==='land'&&e.stolen&&e.owner===p).length;
      marks[p]=Math.min(3,mark-spent+taken);
      if (spent) { hit(cell,spent*4); message.push('用旗 '+spent); }
      if (marks[p]!==mark||spent) message.push('余旗 '+marks[p]);
      break;
    }
    case 2:
      if (depth(cell)>=3) for(const i of [7,12]) if(own(i)) hit(i,5);
      break;
    case 3: {
      const column=order.filter(i=>own(i)&&col(i)===col(cell));
      for(const i of column) if(Math.abs(row(i)-lane)===1) hit(i,4);
      if (!mark) for(const i of column) if(Math.abs(row(i)-lane)===2) claim((i+cell)/2);
      break;
    }
    case 4: {
      if(mark && lane!==mark-1 && chain.some(i=>row(i)===mark-1)) {
        for(const i of chain) if(passive(board[i].id)) hit(i,5);
      }
      marks[p]=fired()>=2?lane+1:0;
      if(marks[p]) message.push(status(deck,route,marks[p]));
      else if(mark&&!boost) message.push('余音消散');
      break;
    }
    case 5: {
      if(!skill) break;
      const units=group(), weakest=low(units.filter(ordinary));
      if(weakest>=0) hit(weakest,Math.min(24,power(pick(units,power))-power(weakest)));
      break;
    }
    case 6: {
      const lines=new Set(chain.map(row));
      if(lines.size<2) break;
      const recruits=group().filter(ordinary);
      for(const y of lines) {
        const i=low(on(recruits,y));
        if(i>=0&&power(i)<=10) hit(i,5);
      }
      break;
    }
    case 7: {
      if(mark || depth(cell)<2 || s.rigs[p].slice(lane*2,lane*2+2)!=='XX') break;
      const targets=on(order,lane).filter(i=>!board[i]&&land[i]===1-p);
      claim(pick(targets,i=>-Math.abs(col(i)-col(cell))));
      break;
    }
    case 8: {
      const actual=wounds().reduce((n,e)=>row(e.cell)===lane?n-e.delta:n,0);
      if(actual>0) for(const y of [lane-1,lane+1]) {
        hit(pick(on(order,y).filter(foe),power),-Math.min(6,Math.ceil(actual/2)));
      }
      break;
    }
    case 9: {
      if(beforeGap>0) {
        const units=on(order,lane);
        hit(pick(units.filter(foe),power),-Math.min(8,Math.ceil(beforeGap/2)));
        hit(low(units.filter(own)),loss);
      }
      break;
    }
    case 10: {
      const printed=new Set(wounds().map(e=>e.cell)).size>=2;
      const count=Math.min(3,mark+Number(printed));
      if(count && (skill||tier(board[cell].id)===2)) {
        const targets=order.filter(foe), leaders=targets.filter(i=>tier(board[i].id)===2);
        for(const i of leaders.length?leaders:[pick(targets,power)]) hit(i,-6*count);
      }
      marks[p]=loss?0:count;
      if(loss) message.push('用印 '+count);
      else if(marks[p]!==mark) message.push(status(deck,route,count));
      break;
    }
    case 11: {
      if(mark&&Math.abs(lane-(mark-1))===1) {
        // Follow the live conduit back to its origin first. Reuse the normal
        // front-slot and reflux rules without exposing a spurious land event.
        for(const y of [mark-1,lane]) {
          if(events.some(e=>e.type==='jam'&&e.owner===1-p&&(e.slot>>1)===y)) continue;
          const target=y*5+col(cell);
          const attempt=[{type:'land',stolen:true,cell:target}];
          (root.ArcForge||require('./forge.js')).drain(s,p,attempt);
          if(attempt.length>1) {
            events.push(...attempt.slice(1));
            message.push(lanes[y]+'路干扰 −1');
            break;
          }
        }
        if(!message.length) hit(pick(on(order,lane).filter(foe),power),-6);
      }
      marks[p]=fired()?lane+1:0;
      if(marks[p]) message.push(status(deck,route,marks[p]));
      else if(mark&&!message.length&&!loss) message.push('接力中断');
      break;
    }
  }
  if(boost) message.push('友军 +'+boost);
  if(loss) message.push('敌军 −'+loss);
  if(message.length) events.splice(start,0,{type:'style',owner:p,cell,
    text:style.name+' · '+message.join('，')});
}
const api=Object.freeze({routes,status,apply});
root.ArcDoctrine=api;
if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(globalThis);
