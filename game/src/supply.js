// One provision for one board, independent of passive skills. Only play events may trigger it.
(function(root){
'use strict';
const families=['前哨','占领','连阵','强攻','干扰','铸装','后勤','决战'];
const entries=[
 ['晨雾酒','首次落牌，新牌 +6。'],
 ['踏潮绳','整备期首次在己方第二列落牌，新牌 +10。'],
 ['驻守印','首次落在底线时，本路友军各 +5。'],
 ['引航图','首次落在边路时，该列友军各 +5。'],
 ['风向标','首次落在内侧路线时，新牌 +8。'],
 ['鹰眼药','首次落在敌方半场，新牌 +13。'],
 ['发令笛','整备期首次连起两张牌，连阵全员 +5。'],
 ['援兵票','己方打出第二张牌时，第一张牌 +11。'],
 ['拓荒钉','一次占至少两格新地，新牌每占一格 +4。'],
 ['狮纹号角','夺取敌方空地时，本路全员 +4。'],
 ['鹰爪扣','一手夺至少两格敌地，最弱友军 +20。'],
 ['轻舟','越两列占地，落点同列全员 +6。'],
 ['双港旗','一手开拓至少两路，各路最弱友军 +4。'],
 ['破阵钩','一手封死有牌可出的对手时，新牌 +14。'],
 ['熔晶砂','在魔晶上落牌，新牌 +12。'],
 ['星脉针','两座魔晶都在己方控制时，连阵全员 +3。'],
 ['桔梗蜜','连阵首次达到三张，最弱的旧牌 +12。'],
 ['双翼羽','连阵覆盖两路，每路最强友军 +5。'],
 ['群星谱','连阵覆盖三路，连阵全员 +3。'],
 ['羁绊环','同时连接两名相邻友军，相邻友军各 +6。'],
 ['同心结','一手至少四次共鸣，全体普通友军 +3。'],
 ['传声筒','连起旧牌时，新牌获得最强旧连阵友军一半战力，最多 +14。'],
 ['镜湖水','连阵最强牌达到 20，最弱牌 +14。'],
 ['断弦胶','第 5 手起首次独自落牌，其他路友军各 +3。'],
 ['重锤油','整备后同路有敌军时，最强敌军 −10。'],
 ['散射弹','整备后同路至少两敌，本路敌军各 −7。'],
 ['猎王弓弦','已有 30 战力的敌人出现，最强敌军 −18。'],
 ['短柄斧','整备后贴敌落牌，相邻敌军各 −6。'],
 ['冰雹瓶','整备后两路以上有敌人，各路最弱敌军 −4。'],
 ['缚龙索','一手削弱过敌人，再令全场最强敌军 −8。'],
 ['猎魔钉','整备后对手已有英雄，敌方英雄各 −10。'],
 ['回敬状','第 9 手起己方总战力仍落后，吸收最强敌军至多 10 点。'],
 ['黑曜烟','干扰过装置时，该路最强敌军 −9。'],
 ['断流石','同时夺地和点火时，吸收同路最强敌军至多 8 点。'],
 ['偏光片','整备后同列有敌军时，同列敌军各 −8。'],
 ['暴雪罐','整备后敌方已占魔晶，晶上敌军各 −11。'],
 ['侧击锚','整备后存在相邻路敌人，两翼最强敌军各 −6。'],
 ['独狼牙','整备后本路仅有自己和敌人，新牌 +7，最强同路敌军 −6。'],
 ['潮汐铃','整备后控制空格少于对方，连阵最强牌 +12。'],
 ['破障剂','整备后至少两位不同敌人被削弱，本路友军各 +6。'],
 ['炉膛石','首次启动后槽，新牌 +7。'],
 ['余烬包','首次启动前槽，同路最弱友军 +10。'],
 ['共振粉','一手启动两件以上装置，连阵全员 +3。'],
 ['龙骨炭','一手跨路点火，各点火路最强友军 +7。'],
 ['大齿轮','首次触发双槽装置，同路全员 +5。'],
 ['压簧','本手没有点火且任一槽仍有电，新牌 +9。'],
 ['导线束','至少三槽留有电，连阵最弱的两名友军各 +7。'],
 ['备用芯','首次落在没有装置的路线，新牌 +12。'],
 ['新兵粮','首张普通牌登场，新牌 +7。'],
 ['先锋徽','首张精良牌登场，所有普通友军 +4。'],
 ['司令旗','主将上阵，同列友军各 +6。'],
 ['佣兵令','副英雄上阵，新牌 +15。'],
 ['密令函','公开约战成功，所有友军 +3。'],
 ['勋章匣','施放领袖技，本路最强友军 +11。'],
 ['星帆布','已有四名普通友军，最弱普通牌 +15。'],
 ['淬火盐','已有两名精良友军，两名最弱精良各 +8。'],
 ['长夜灯','第 11 手起首次落牌，新牌 +10。'],
 ['逆风帆','第 9 手起落子后本路仍落后，本路友军各 +6。'],
 ['风暴锚','第 9 手起己方有三路领先，最弱友军 +16。'],
 ['封港令','剩余空格不超过四个，所有友军 +2。'],
 ['决斗签','第 9 手起本路双方均至少两人，双方最强者一增一减各 8。'],
 ['破晓花','己方第八张实牌落下，连阵最弱的三张牌各 +5。'],
 ['追魂香','第 11 手起本次击中最强敌军，吸取其至多 8 点。'],
 ['终幕鼓','仅剩两个或更少空格时，连阵每张旧牌 +3。']
];
const items=Object.freeze(entries.map(([name,desc],id)=>Object.freeze({name,desc,id,family:families[id>>3]})));
function apply({s,p,cell,chain,events,change,guarded}){
 const id=s.supplies[p],item=items[id],W=s.series?6:5,H=s.series?3:4,grid=s.series?[8,9]:[7,12];
 const b=s.board,all=b.map((_,i)=>p?i+W-1-2*(i%W):i),row=i=>Math.floor(i/W),y=row(cell),x=cell%W;
 const mine=all.filter(i=>b[i]?.owner===p),them=all.filter(i=>b[i]?.owner===1-p);
 const lane=(list,k=y)=>list.filter(i=>row(i)===k),column=list=>list.filter(i=>i%W===x);
 const side=list=>list.filter(i=>Math.abs(row(i)-y)===1),near=list=>list.filter(i=>Math.abs(row(i)-y)+Math.abs(i%W-x)===1);
 const old=mine.filter(i=>i!==cell&&chain.includes(i)),own=lane(mine),foes=lane(them),depth=p?W-1-x:x;
 const power=list=>list.reduce((n,i)=>n+b[i].power,0),gap=power(own)-power(foes);
 const sort=(a,sign=1)=>a.slice().sort((i,j)=>sign*(b[i].power-b[j].power));
 const weak=a=>sort(a).slice(0,1),high=a=>sort(a,-1).slice(0,1);
 const byLane=(a,fn)=>Array.from({length:H},(_,i)=>fn(lane(a,i))).flat();
 const size=a=>new Set(a).size,has=(i)=>b[i]?.owner===p||s.land[i]===p;
 const act=t=>events.filter(e=>e.type===t),lands=act('land'),taken=lands.filter(e=>e.stolen);
 const fire=act('fire').filter(e=>e.owner===p),fired=[...new Set(fire.map(e=>Math.floor(e.slot/2)))];
 const hits=events.filter(e=>e.delta<0&&e.owner===1-p).map(e=>e.cell);
 const spaces=q=>all.filter(i=>!b[i]&&s.land[i]===q).length;
 const free=all.length-mine.length-them.length,charges=s.charges[p],late=s.moves>=8;
 const f=s.series?root.ArcRules.trail3:root.ArcRules.trail4,tier=i=>f.tier(b[i].id);
 const basics=mine.filter(i=>tier(i)===0),fine=mine.filter(i=>tier(i)===1);
 const top=high(them)[0];
 const shifts=[];
 const add=(a,n)=>{for(const i of a)if(Number.isInteger(i)&&n&&(n>0||!guarded&&b[i].power>1))shifts.push([i,n])};
 const self=n=>add([cell],n);
 const drain=(i,n)=>{if(guarded||i===undefined)return;const loss=Math.min(n,b[i].power-1);add([i],-loss);self(loss)};
 switch(id){
 case 0:if(mine.length===1)self(6);break;
 case 1:if(guarded&&depth===1)self(10);break;
 case 2:if(depth===0)add(own,5);break;
 case 3:if(y===0||y===H-1)add(column(mine),5);break;
 case 4:if(y>0&&y<H-1)self(8);break;
 case 5:if(depth>=W/2)self(13);break;
 case 6:if(guarded&&old.length)add(chain,5);break;
 case 7:if(mine.length===2)add(mine.filter(i=>i!==cell),11);break;
 case 8:if(lands.length>=2)self(lands.length*4);break;
 case 9:if(taken.length)add(own,4);break;
 case 10:if(taken.length>=2)add(weak(mine),20);break;
 case 11:if(lands.some(e=>Math.abs(e.cell%W-x)===2))add(column(mine),6);break;
 case 12:if(size(lands.map(e=>row(e.cell)))>=2)add(byLane(mine,weak),4);break;
 case 13:if(taken.length&&!spaces(1-p)&&them.length<12)self(14);break;
 case 14:if(grid.includes(cell))self(12);break;
 case 15:if(grid.every(has))add(chain,3);break;
 case 16:if(chain.length>=3)add(weak(old),12);break;
 case 17:if(size(chain.map(row))>=2)add(byLane(mine,high),5);break;
 case 18:if(size(chain.map(row))>=3)add(chain,3);break;
 case 19:if(near(mine).length>=2)add(near(mine),6);break;
 case 20:if(act('link').length>=4)add(basics,3);break;
 case 21:if(old.length)self(Math.min(14,Math.floor(b[high(old)[0]].power/2)));break;
 case 22:if(b[high(chain)[0]].power>=20)add(weak(chain),14);break;
 case 23:if(!guarded&&!old.length)add(mine.filter(i=>row(i)!==y),3);break;
 case 24:add(high(foes),-10);break;
 case 25:if(foes.length>=2)add(foes,-7);break;
 case 26:if(top!==undefined&&b[top].power>=30)add([top],-18);break;
 case 27:add(near(them),-6);break;
 case 28:if(size(them.map(row))>=2)add(byLane(them,weak),-4);break;
 case 29:if(hits.length)add([top],-8);break;
 case 30:add(them.filter(i=>tier(i)===2),-10);break;
 case 31:if(late&&power(mine)<power(them))drain(top,10);break;
 case 32:for(const k of new Set(act('jam').map(e=>Math.floor(e.slot/2))))add(high(lane(them,k)),-9);break;
 case 33:if(taken.length&&fire.length)drain(high(foes)[0],8);break;
 case 34:add(column(them),-8);break;
 case 35:add(them.filter(i=>grid.includes(i)),-11);break;
 case 36:add(byLane(side(them),high),-6);break;
 case 37:if(!guarded&&own.length===1&&foes.length){self(7);add(high(foes),-6)}break;
 case 38:if(!guarded&&spaces(p)<spaces(1-p))add(high(chain),12);break;
 case 39:if(size(hits)>=2)add(own,6);break;
 case 40:if(fire.some(e=>!(e.slot%2)))self(7);break;
 case 41:if(fire.some(e=>e.slot%2))add(weak(own),10);break;
 case 42:if(fire.length>=2)add(chain,3);break;
 case 43:if(fired.length>=2)for(const k of fired)add(high(lane(mine,k)),7);break;
 case 44:if(fire.some(e=>root.ArcForge.parts[e.part].size===2))add(own,5);break;
 case 45:if(!fire.length&&charges.some(Boolean))self(9);break;
 case 46:if(charges.filter(Boolean).length>=3)add(sort(chain).slice(0,2),7);break;
 case 47:if(s.rigs[p].slice(y*2,y*2+2)==='XX')self(12);break;
 case 48:if(tier(cell)===0)self(7);break;
 case 49:if(tier(cell)===1)add(basics,4);break;
 case 50:if(b[cell].id===s.decks[p])add(column(mine),6);break;
 case 51:if(tier(cell)===2&&b[cell].id!==s.decks[p])self(15);break;
 case 52:if(act('vow').length)add(mine,3);break;
 case 53:if(act('skill').length)add(high(own),11);break;
 case 54:if(basics.length>=4)add(weak(basics),15);break;
 case 55:if(fine.length>=2)add(sort(fine).slice(0,2),8);break;
 case 56:if(s.moves>=10)self(10);break;
 case 57:if(late&&gap<0)add(own,6);break;
 case 58:if(late&&Array.from({length:H},(_,k)=>power(lane(mine,k))>power(lane(them,k))).filter(Boolean).length>=3)add(weak(mine),16);break;
 case 59:if(free<=4)add(mine,2);break;
 case 60:if(late&&own.length>=2&&foes.length>=2){add(high(own),8);add(high(foes),-8)}break;
 case 61:if(mine.length===8)add(sort(chain).slice(0,3),5);break;
 case 62:if(s.moves>=10&&hits.includes(top))drain(top,8);break;
 case 63:if(free<=2)add(old,3);break;
 }
 if(!shifts.length)return;
 s.supplies[p]=-1;
 events.push({type:'supply',cell,owner:p,item:id,text:'道具 · '+item.name});
 for(const [i,delta] of shifts)change(i,delta,item.name);
}
function offers(j){
 const slot=(j.chapter-1)*2+Math.floor(j.step/2);
 const priority=(j.seed+slot*23)%64,ids=[];
 for(let i=0;ids.length<3;i++){
  const id=(priority+i*17)%64;
  if(!j.cargo.includes(id))ids.push(id);
 }
 return ids;
}
function take(j,id){
 if(j.phase!=='path'||j.cargo.length>=3||j.stocked===j.chapter*10+Math.floor(j.step/2)||!offers(j).includes(id))return false;
 j.cargo.push(id);j.stocked=j.chapter*10+Math.floor(j.step/2);return true;
}
const api=Object.freeze({items,apply,offers,take});
root.ArcSupply=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
