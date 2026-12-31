// Trail cards share combat resolution with the base set. No random source or hidden hands.
(function(root){
'use strict';
const atlas = root.ArcAtlas || require('./atlas.js');
const shapes = {
  spear: [[1,0],[2,0]], fan: [[1,-1],[1,0],[1,1]], fork: [[1,-1],[1,1]],
  wings: [[1,0],[0,-1],[0,1]], step: [[1,0]], jump: [[1,0],[2,-1],[2,1]],
  hook: [[1,0],[1,-1],[0,1]], turn: [[1,0],[1,1],[0,-1]],
  arc: [[2,0],[1,-1],[1,1]], bow: [[1,0],[-1,-1],[-1,1]],
  cross: [[1,0],[0,-1],[0,1],[-1,0]], split: [[2,0],[0,-1],[0,1]],
  rise: [[1,0],[2,-1]], fall: [[1,0],[2,1]]
};
const cards = [
  // Ordinary scouts, 24–28
  ['风标猎手',5,'hook','每占 1 格中立地，自身 +3。'],
  ['霞翼游侠',6,'arc','在最上或最下路登场，同列另有友军时自身 +7。'],
  ['巡界猎犬',4,'cross','拓地后，每格相邻己方空地使自身 +2。'],
  ['镜原测绘师',5,'spear','拓地后，己方每控制 1 格魔晶，自身 +4。'],
  ['浮桥枪卫',6,'turn','本牌在至少两路同时占到新地时，自身 +6。'],
  // Ordinary formation builders, 29–33
  ['寻星猫',4,'wings','每当共鸣，若新牌落在异路，自身 +3。'],
  ['铃谷学徒',5,'bow','入场时，相邻友军各 +3。'],
  ['日轮童子',4,'rise','每当共鸣，若新牌与本卡同列，新牌 +4。'],
  ['银枝医师',5,'wings','入场时，连阵中最弱的另一名友军 +7。'],
  ['青灯守望',5,'fall','连阵每覆盖一路，自身 +2。'],
  // Ordinary control, 34–38
  ['风蚀射手',5,'fork','入场时，同列所有敌军 −4。'],
  ['雪岭斗士',6,'fan','本路落子前战力落后时，自身 +8。'],
  ['断刃剑客',5,'spear','本路最强敌军战力至少为 12 时，令其 −9。'],
  ['盐海赏金客',6,'hook','入场时，敌方场上主将与副英雄各 −6。'],
  ['霜刃追猎者',5,'turn','从本路战力最低的敌军吸收至多 5 点。'],
  // Ordinary artificers, 39–43
  ['火绒工匠',5,'jump','本手每点火一件装置，自身 +4。'],
  ['远钟侍者',4,'wings','每当共鸣时，本卡同路后槽有电则自身 +3。'],
  ['空港佣兵',7,'spear','本路两个槽位都为空时，自身 +6。'],
  ['闸门骑士',6,'arc','本手每干扰一路敌方装置，自身 +5。'],
  ['炼晶学徒',5,'fan','本手本路点火两件装置，同路友军各 +3。'],
  // Fine scouts, 44–47
  ['朝阳骑将',6,'fan','本手夺取敌方空地后，同列友军各 +5。'],
  ['苍穹领航员',5,'jump','本手占到新地的每路，最弱友军 +6。'],
  ['流星游骑',4,'rise','每当共鸣，新牌在点火前已夺敌地则自身 +5。'],
  ['虹脉天马',7,'wings','在魔晶登场时，所有魔晶上的友军各 +8。'],
  // Fine formation builders, 48–51
  ['三弦乐姬',4,'turn','每当共鸣时，连阵跨至少三路则阵中最弱友军 +4。'],
  ['黎明祭使',4,'step','连阵覆盖几路，全员便各加几点战力。'],
  ['翠羽团长',6,'bow','连阵中至少有三张普通牌时，每张普通牌 +5。'],
  ['镜海双生',4,'cross','相邻至少两名友军时，追加其中最低战力，最多 +18。'],
  // Fine control, 52–55
  ['迷雾密使',5,'fall','每当共鸣时，从本路最强敌军吸收至多 2 点。'],
  ['黑潮执政官',6,'split','落子前本路战力落后时，本路最强敌军 −12。'],
  ['冰棘龙骑',5,'fork','相邻两路各自的最强敌军 −5。'],
  ['夜鸦提琴手',5,'hook','本路每名强于自身的敌军 −4。削弱至少两名时，自身 +5。'],
  // Fine artificers, 56–59
  ['雪炉督军',5,'step','本手点火至少两件装置，连阵全员 +3。'],
  ['天轮传令使',6,'arc','本手点火的每路，最弱友军 +6。'],
  ['冥府铸匠',5,'split','本手每干扰一路，该路最强敌军 −7。'],
  ['明曜主教',5,'cross','点火结算后，每件仍有电的己方装置使连阵最强友军 +3。']
].map(([name,power,shape,desc],i)=>({id:i+24,name,power,range:shapes[shape],desc}));

function effect(ctx) {
  const {cell,id,p,chain,row,col,neighbors,board,land,charges,rig,order,enemies,allied,events,
         taken,gained,behind,crystals,tier,strongest,change}=ctx;
  const extension=(id>=60 || chain.some(i=>board[i].id>=60)) && atlas.effect(ctx);
  const y=row(cell), own=order.filter(allied), same=(units,line)=>units.filter(i=>row(i)===line);
  const allies=same(own,y), rivals=same(enemies,y), beside=neighbors.filter(allied);
  const routes=new Set(chain.map(row)).size;
  const label=cards[id-24]?.name;
  const buff=(i,n)=>change(i,n,label);
  const gain=n=>buff(cell,n);
  const weakest=units=>units.reduce((a,b)=>a===-1||board[b].power<board[a].power?b:a,-1);
  const all=(units,n)=>units.forEach(i=>buff(i,n));

  function enter() {
    if(id>=60) return extension.enter();
    switch(id) {
      case 24: gain(3*(gained-taken)); break;
      case 25: if ((y===0||y===rig.length/2-1)&&own.some(i=>i!==cell&&col(i)===col(cell))) gain(7); break;
      case 26: gain(2*neighbors.filter(i=>!board[i]&&land[i]===p).length); break;
      case 27: gain(4*crystals.filter(i=>land[i]===p).length); break;
      case 28: if(new Set(events.filter(e=>e.type==='land').map(e=>row(e.cell))).size>=2) gain(6); break;
      case 30: all(beside,3); break;
      case 32: buff(weakest(own.filter(i=>i!==cell&&chain.includes(i))),7); break;
      case 33: gain(routes*2); break;
      case 34: all(enemies.filter(i=>col(i)===col(cell)),-4); break;
      case 35: if(behind) gain(8); break;
      case 36: {
        const best=strongest(rivals);
        if(best!==-1&&board[best].power>=12) buff(best,-9);
        break;
      }
      case 37: all(enemies.filter(i=>tier(board[i].id)===2),-6); break;
      case 38: gain(-buff(weakest(rivals),-5)); break;
      case 41: if(rig.slice(y*2,y*2+2)==='XX') gain(6); break;
      case 47: if(crystals.includes(cell)) all(own.filter(i=>crystals.includes(i)),8); break;
      case 49: all(chain,routes); break;
      case 50: {
        const commons=chain.filter(i=>tier(board[i].id)===0);
        if(commons.length>=3) all(commons,5);
        break;
      }
      case 51: if(beside.length>=2) gain(Math.min(18,board[weakest(beside)].power)); break;
      case 53: if(behind) buff(strongest(rivals),-12); break;
      case 54: for(const lane of [y-1,y+1]) buff(strongest(same(enemies,lane)),-5); break;
      case 55: {
        const stronger=rivals.filter(i=>board[i].power>board[cell].power);
        all(stronger,-4);
        if(stronger.length>=2) gain(5);
        break;
      }
    }
  }
  function resonate(i) {
    const old=board[i].id;
    if(old>=60) return extension.resonate(i);
    const add=(target,n)=>change(target,n,cards[old-24].name);
    switch(old) {
      case 29: if(row(i)!==y) add(i,3); break;
      case 31: if(col(i)===col(cell)) add(cell,4); break;
      case 40: if(charges[2*row(i)]>0) add(i,3); break;
      case 46: if(taken) add(i,5); break;
      case 48: if(routes>=3) add(weakest(own.filter(k=>chain.includes(k))),4); break;
      case 52: add(i,-add(strongest(same(enemies,row(i))),-2)); break;
    }
  }
  // Device bonuses settle exactly once. A fixed list prevents recursive reactions.
  function finish() {
    if(id>=60) return extension.finish();
    const rowsOf=type=>new Set(events.filter(e=>e.type===type).map(e=>type==='land'?row(e.cell):Math.floor(e.slot/2)));
    switch(id) {
      case 39: gain(events.filter(e=>e.type==='fire').length*4); break;
      case 42: gain(rowsOf('jam').size*5); break;
      case 43: if(events.filter(e=>e.type==='fire'&&Math.floor(e.slot/2)===y).length>=2) all(allies,3); break;
      case 44: if(events.some(e=>e.type==='land'&&e.stolen)) all(own.filter(i=>col(i)===col(cell)),5); break;
      case 45: for(const lane of rowsOf('land')) buff(weakest(same(own,lane)),6); break;
      case 56: if(events.filter(e=>e.type==='fire').length>=2) all(chain,3); break;
      case 57: for(const lane of rowsOf('fire')) buff(weakest(same(own,lane)),6); break;
      case 58: for(const lane of rowsOf('jam')) buff(strongest(same(enemies,lane)),-7); break;
      case 59: buff(strongest(chain),3*charges.filter(n=>n>0).length); break;
    }
  }
  return {enter,resonate,finish};
}
const api=Object.freeze({cards:[...cards,...atlas.cards],effect});
root.ArcFrontier=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
