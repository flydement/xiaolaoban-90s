'use strict';

/* 总账房：一次办完各店的升级、改装、招人培训、买铺，全城换装，空铺开店。
   价格和门槛都沿用店内单次操作的规则，这里只负责挑先后、合并成一张单子。
   账本的走势图和店铺排行也在这里。 */
const OFFICE_PAYBACK=240;
// 一张单子最多办这么多家（处），其余留到下一批：满城几百家店时，手机上也不用久等。
const OFFICE_BATCH=100;
const OFFICE_VIEWS={grow:'升级置业',public:'固定建筑',dress:'换装',open:'开新店',renew:'老店转型',mix:'调整扎堆'};
const OFFICE_SHARES=[[.25,'稳着来'],[.5,'拿一半'],[.85,'放手干']];
const OFFICE_KINDS={base:'硬装设备',route:'专线',fit:'改装件',staff:'招人培训',door:'买下铺面'};
const PUBLIC_KINDS={facility:'设施升级',work:'街坊共建'};
const DOOR_LEVEL={small:2,medium:3,large:5},OPEN_LEVEL={small:1,medium:2,large:4};
const newOffice=()=>({view:'grow',scope:'city',share:.5,full:false,rich:false,skip:[],style:null,group:'all'});
let office=newOffice();

function pendingBills(){ return state.closedCosts+state.shops.reduce((sum,s)=>sum+monthlyFixed(s)+s.monthStock,0); }
// 先把本月月底要付的钱留出来，剩下的才算闲钱。
function officeBudget(share=office.share){ return Math.max(0,Math.floor(Math.min(state.cash*share,state.cash-pendingBills()))); }

// 按繁荣养到目标之后算月利，培训、买铺和装修的长期好处才比得出来。
const settled=s=>({...s,prosperity:prosperityTarget(s)});
function settledProfit(shop){ return forecast(settled(shop)).profit; }
// 挑先后用的快算：未来 30 天里每三天取一天，旬、周和逢五逢十都能照顾到。
function quickProfit(shop){
  const s=settled(shop),ctx=quoteContext(s),keep=1-stockRate(s,ctx.network);
  let sum=0;
  for(let i=0;i<30;i+=3) sum+=dayQuote(s,state.day+i,ctx).daily;
  return sum*3*keep-monthlyFixed(s);
}

// 一家店眼下能做的每一步：花多少、做完是什么样。
function officeOptions(shop,skip=[]){
  const list=[],use=k=>!skip.includes(k),b=bizOf(shop),si=staffInfo(shop);
  const add=(kind,name,cost,after,label)=>list.push({kind,name,cost,after:{...shop,...after},label});
  if(use('staff')){
    if(!si.full) add('staff','招 1 人',0,{staff:shop.staff.concat(staffTerms(si.specialOk?'店员':b.special))},'hire');
    else if(!si.specialOk){
      // 满员却缺专业岗位：换掉服务最低的一位。
      const out=shop.staff.reduce((low,p)=>p.service<low.service?p:low);
      add('staff',out.name+' 换成'+b.special,0,{staff:shop.staff.filter(p=>p!==out).concat(staffTerms(b.special))},'hire');
    }
    const pupil=shop.staff.reduce((low,p)=>p.service<100&&(!low||p.service<low.service)?p:low,null);
    if(pupil) add('staff','培训',trainPrice(pupil),{staff:shop.staff.map(p=>p===pupil?{...p,service:Math.min(100,p.service+10)}:p)},'train');
  }
  if(use('base')){
    if(HARD[shop.hard+1]) add('base','硬装',hardCostOf(shop,shop.hard+1),{hard:shop.hard+1});
    if(EQUIP[shop.equip+1]) add('base','设备',equipCostOf(shop,shop.equip+1),{equip:shop.equip+1});
  }
  if(use('route')) for(const index of [0,1]){
    const p=routePlan(shop,index);
    if(!p.reason||p.reason==='资金不足') add('route',RECIPES[shop.bizId][index].title,p.cost,{tracks:p.projected.tracks});
  }
  if(use('fit')) for(const slot of [0,1]){
    if(!fitLevel(shop,slot)||shop.fitouts?.[slot]?.active>=0) continue;
    for(const i of [0,1,2]){
      const p=fitPlan(shop,slot,i);
      add('fit',p.item.name,p.cost,{fitouts:p.projected.fitouts});
    }
  }
  if(use('door')&&shop.rented&&state.level>=DOOR_LEVEL[shop.size]) add('door','买下铺面',purchasePrice(doorById(shop.doorId)),{rented:false});
  return list;
}
// 最快回本的一步。“全部升满”时，不划算的步骤也收，只是排到后面；改装件仍须增利。
// known 记着这家店各选项上次算出的增利：先拿它排队，只复核排头的，省掉大半试算。
function officeStep(shop,view,profit,room,o,known=new Map()){
  const rate=step=>{
    const after=quickProfit(step.after),gain=after-profit;
    known.set(step.key,gain);
    return Object.assign(step,{fresh:true,profit:after,gain});
  };
  const list=officeOptions(view,o.skip).filter(step=>step.cost<=room);
  for(const step of list){
    step.key=step.kind+step.name+step.cost;
    if(known.has(step.key)) step.gain=known.get(step.key); else rate(step);
  }
  const days=step=>step.gain>0?step.cost*30/step.gain:1e9+step.cost;
  const fits=step=>o.full?step.kind!=='fit'||step.gain>0:days(step)<=OFFICE_PAYBACK;
  const lead=()=>list.reduce((best,step)=>fits(step)&&(!best||days(step)<days(best))?step:best,null);
  for(;;){
    let best=lead();
    // 旧账上没有划算的了，全部复核一遍再下结论。
    if(!best||best.gain<=0){ const old=list.filter(step=>!step.fresh);if(old.length){ old.forEach(rate);best=lead(); } }
    if(!best) return null;
    if(best.fresh) return {...best,shop,days:days(best)};
    rate(best);
  }
}
function growPlan(o){ return frozen(()=>growPlanNow(o)); }
function growPlanNow(o){
  const budget=officeBudget(o.share),picks=new Map(),notes=new Map(),noteOf=s=>notes.get(s)||notes.set(s,new Map()).get(s);
  let room=budget;
  const ready=(o.scope==='city'?state.shops:streetShops()).filter(s=>!closedFor(s)).map(s=>[s,officeStep(s,s,quickProfit(s),room,o,noteOf(s))]).filter(([,step])=>step);
  // 先办回本最快的一百家。
  const next=new Map(ready.sort((a,b)=>a[1].days-b[1].days).slice(0,OFFICE_BATCH));
  for(;;){
    let step=null;
    for(const [shop,now] of next){
      const s=now&&now.cost>room?officeStep(shop,picks.get(shop)?.after||shop,now.profit-now.gain,room,o,noteOf(shop)):now;
      if(s!==now) next.set(shop,s);
      if(s&&(!step||s.days<step.days)) step=s;
    }
    if(!step) break;
    const row=picks.get(step.shop)||{shop:step.shop,steps:[],cost:0};
    row.steps.push(step);row.cost+=step.cost;row.after=step.after;
    picks.set(step.shop,row);
    room-=step.cost;
    next.set(step.shop,officeStep(step.shop,step.after,step.profit,room,o,noteOf(step.shop)));
  }
  const rows=[...picks.values()].map(r=>({...r,gain:settledProfit(r.after)-settledProfit(r.shop),name:shopLabel(r.shop),detail:growDetail(r)}));
  return {...officeTotals(budget,rows,rows.reduce((n,r)=>n+r.steps.length,0)),left:Math.max(0,ready.length-OFFICE_BATCH)};
}
function growDetail({shop,after,steps}){
  const list=[],hires=steps.filter(s=>s.label==='hire').length,trains=steps.filter(s=>s.label==='train').length;
  if(after.hard>shop.hard) list.push('硬装 '+after.hard+' 级');
  if(after.equip>shop.equip) list.push('设备 '+after.equip+' 级');
  for(const i of [0,1]) if(after.tracks[i]>shop.tracks[i]) list.push(RECIPES[shop.bizId][i].title+' '+after.tracks[i]+' 级');
  list.push(...steps.filter(s=>s.kind==='fit').map(s=>s.name));
  if(hires) list.push(after.staff.length>shop.staff.length?'招 '+hires+' 人':'换专业岗位');
  if(trains) list.push('培训 '+trains+' 次');
  if(shop.rented&&!after.rented) list.push('买下铺面');
  return list.join(' · ');
}
function officeTotals(budget,rows,steps){
  rows.sort((a,b)=>b.gain-a.gain);
  return {budget,rows,steps,cost:rows.reduce((n,r)=>n+r.cost,0),gain:rows.reduce((n,r)=>n+r.gain,0)};
}

/* 换装：外墙加成只看日期，所以推荐未来 30 天平均加成最高的一款。钱不够时先换店铺。 */
function facadeAverage(key){
  let sum=0;
  for(let i=0;i<30;i++) sum+=facadeRate(key,state.day+i);
  return sum/30;
}
function bestFacade(){ return facadeKeys.filter(k=>k!=='original'&&facadeAvailable(k)).reduce((a,b)=>facadeAverage(b)>facadeAverage(a)?b:a); }
function dressPlan(o){
  const style=facadeAvailable(o.style)?o.style:bestFacade(),budget=officeBudget(o.share),plans=[];
  let room=budget,total=0;
  for(const id of o.scope==='city'?streetKeys():[activeStreet()]) plans.push(...renewalBatch(id,o.group,style).plans);
  plans.sort((a,b)=>(b.t.shop?1:0)-(a.t.shop?1:0));
  total=plans.length;
  const picked=plans.slice(0,OFFICE_BATCH).filter(p=>p.cost<=room&&((room-=p.cost),true)),rows=[];
  for(const id of streetKeys()){
    const mine=picked.filter(p=>p.t.id===id);
    if(!mine.length) continue;
    const stores=mine.filter(p=>p.t.shop).length;
    rows.push({plans:mine,name:STREETS[id].name,cost:mine.reduce((n,p)=>n+p.cost,0),gain:renewalEstimate(id,mine).profit,
      detail:[stores?stores+' 家店铺':'',mine.length>stores?(mine.length-stores)+' 处固定建筑':''].filter(Boolean).join(' · ')});
  }
  return {...officeTotals(budget,rows,picked.length),style,total,left:Math.max(0,total-OFFICE_BATCH)};
}

/* 开新店有两种挑法。配合周边（默认）：先看隔壁是学校、车站还是医院，挑合它客人的行当；同一行当在本街每多一家，
   下一家就更靠后，大店小店、各行各业都有。利润优先：只挑月利最高的。
   空铺逐个试算全部已解锁业态。前面选中的店会先摆进街里，后面的同业分流才算得准。
   成人场所有临检风险，不替老板做主。 */
// 一条街同一行当代办到多少家为止，连同已经开着的一起数：世纪大厦一座，别的整栋行当两家，小铺中铺不限。
const OPEN_PICKS={match:['配合周边','隔壁是什么就开什么，行当错开'],rich:['利润优先','只挑月利最高的，容易扎堆']};
function openScore(door,b,profit,same){
  const near=b.adapt[adjacentBuildingId(door.id)]||.7;
  return near*near*Math.max(0,profit)**.6/(1+same)**1.5;
}
const tradeCap=b=>b.id==='tower'?1:b.size==='large'?2:Infinity;
function openPlan(o){
  const budget=officeBudget(o.share),real=state.shops,rows=[];
  const doors=(o.scope==='city'?streetKeys():[activeStreet()]).flatMap(id=>streetLayout(id).doors)
    .filter(d=>state.level>=OPEN_LEVEL[d.size]&&!shopByDoor(d.id));
  let room=budget,seen=0;
  const tally={},key=(street,id)=>street+':'+id,count=(street,id)=>{ tally[key(street,id)]=(tally[key(street,id)]||0)+1; };
  for(const s of real) count(shopStreet(s),s.bizId);
  const spare=(street,b)=>(tally[key(street,b.id)]||0)<tradeCap(b);
  try{
    state.shops=[...real];
    const score=(door,x)=>o.rich||x.plan.profit<=0?x.plan.profit:openScore(door,x.b,x.plan.profit,tally[key(door.street,x.b.id)]||0);
    const pays=x=>x.plan.profit>0&&x.b.build*30/x.plan.profit<=OFFICE_PAYBACK;
    for(const door of doors){
      if(rows.length>=OFFICE_BATCH) break;
      seen++;
      const best=frozen(()=>tradePool().filter(b=>!aging(b.id)&&b.size===door.size&&b.build<=room&&!businessLock(b)&&spare(door.street,b))
        .map(b=>({b,plan:businessPlan(door,b)})).filter(pays).map(x=>({...x,score:score(door,x)})).reduce((a,x)=>!a||x.score>a.score?x:a,null));
      if(!best) continue;
      room-=best.b.build;count(door.street,best.b.id);
      state.shops.push({...best.plan.shop,id:-1-rows.length});
      rows.push({door,b:best.b,cost:best.b.build,gain:best.plan.profit,name:STREETS[door.street].name+door.name,detail:'开'+best.b.name+(best.b.adapt[adjacentBuildingId(door.id)]>=1?' · 合'+BUILDINGS[adjacentBuildingId(door.id)].name+'的客人':'')});
    }
  }finally{ state.shops=real; }
  return {...officeTotals(budget,rows,rows.length),total:doors.length,left:doors.length-seen};
}
/* 调整扎堆：一条街上同一行当开得太多时，留下最赚钱的几家，其余改做合隔壁客人的行当。
   铺子、硬装、设备、员工、外观都留下，专线最多留 4 级，花新行当造价的 45%。 */
const mixCap=(street,b)=>Math.min(tradeCap(b),Math.max(2,Math.ceil(streetLayout(street).doors.length*.08)));
const switchCost=b=>round50(b.build*.45);
function crowdedShops(id){
  const by={};
  for(const s of streetShops(id)) if(!bizOf(s).adult&&!s.club?.cast.length&&!closedFor(s)) (by[s.bizId]||=[]).push(s);
  return Object.values(by).flatMap(list=>{ const cap=mixCap(id,bizOf(list[0]));
    return list.length<=cap?[]:list.map(shop=>({shop,profit:quickProfit(shop)})).sort((a,b)=>b.profit-a.profit).slice(cap); });
}
function mixPlan(o){
  const budget=officeBudget(o.share),real=state.shops,rows=[],spots=o.scope==='city'?streetKeys():[activeStreet()];
  let room=budget,total=0,gain=0,stuck=0;
  try{
    for(const id of spots){
      const list=frozen(()=>crowdedShops(id)).reverse(),tally={},own={};
      total+=list.length;
      if(!list.length||rows.length>=OFFICE_BATCH) continue;
      const was=frozen(()=>streetShops(id).reduce((n,s)=>n+(own[s.id]=settledProfit(s)),0)),from=rows.length;
      for(const s of streetShops(id)) tally[s.bizId]=(tally[s.bizId]||0)+1;
      for(const {shop} of list){
        if(rows.length>=OFFICE_BATCH) break;
        const door=doorById(shop.doorId);
        const best=frozen(()=>tradePool().filter(b=>b.id!==shop.bizId&&!b.adult&&!aging(b.id)&&b.size===shop.size&&!businessLock(b)&&switchCost(b)<=room&&(tally[b.id]||0)<mixCap(id,b))
          .map(b=>{ const after=switched(shop,b.id);after.club=null;return {b,after,profit:quickProfit(after)}; }).filter(x=>x.profit>0)
          .reduce((a,x)=>{ x.score=openScore(door,x.b,x.profit,tally[x.b.id]||0);return !a||x.score>a.score?x:a; },null));
        if(!best){ stuck++;continue; }
        room-=switchCost(best.b);tally[shop.bizId]--;tally[best.b.id]=(tally[best.b.id]||0)+1;
        state.shops=state.shops.map(s=>s===shop?best.after:s);
        rows.push({shop,after:best.after,cost:switchCost(best.b),name:shopLabel(shop),
          detail:'改成'+best.b.name+(best.b.adapt[adjacentBuildingId(door.id)]>=1?' · 合'+BUILDINGS[adjacentBuildingId(door.id)].name+'的客人':'')});
      }
      frozen(()=>{
        gain+=streetShops(id).reduce((n,s)=>n+settledProfit(s),0)-was;
        for(const r of rows.slice(from)) r.gain=settledProfit(r.after)-own[r.shop.id];
      });
    }
  }finally{ state.shops=real; }
  return {...officeTotals(budget,rows,rows.length),gain,total,stuck,left:rows.length>=OFFICE_BATCH?total-rows.length-stuck:0};
}
/* 老店转型：走下坡的行当提前改成接班的新行当，多赚的先改。 */
function renewPlan(o){ return frozen(()=>{
  const budget=officeBudget(o.share),all=agingShops(o.scope==='city'?state.shops:streetShops());
  let room=budget;
  const rows=all.map(shop=>({shop,cost:heirCost(shop),gain:settledProfit(modernized(shop))-settledProfit(shop),name:shopLabel(shop),
    detail:'改成'+heirOf(shop.bizId).name+' · 老行当 '+heirOf(shop.bizId).gone+' 年收场'}))
    .sort((a,b)=>b.gain-a.gain).slice(0,OFFICE_BATCH).filter(r=>r.cost<=room&&((room-=r.cost),true));
  return {...officeTotals(budget,rows,rows.length),total:all.length,left:Math.max(0,all.length-OFFICE_BATCH)};
}); }
/* 固定建筑：设施 0→3 级、共建两项各 0→3 级。先按“能给本街添几个百分点流水”排先后，
   选完再把整条街按升级后的样子试算一遍，得出真正的月利变化。 */
const WORK_GUESS={workday:3.6,weekend:4.3,fair:3.6,summer:3.7,regular:2,safe:1,supply:1.5,rent:1};
function publicSteps(id,slot,skip,take,share){
  const list=[],flow=take.flow[slot]/take.total*100*.6;
  if(!skip.includes('facility')){
    const p=facilityPlan(id,slot);
    if(p&&(!p.reason||p.reason==='资金不足')) list.push({id,slot,kind:'facility',cost:p.cost,level:p.next,gain:flow*.09*take.keep/100});
  }
  if(!skip.includes('work')){
    list.push(...[0,1].map(i=>({i,p:workPlan(id,slot,i)})).filter(({p})=>p&&(!p.reason||p.reason==='资金不足'))
      .map(({i,p})=>({id,slot,kind:'work',index:i,name:p.name,cost:p.cost,level:p.level,gain:(p.mode==='flow'?flow*.15:WORK_GUESS[p.mode]??9*(share[p.mode]||0))*take.keep/100})));
  }
  return list;
}
function streetTake(id){
  const shops=streetShops(id).filter(s=>!closedFor(s)),share={};
  let keep=0,all=0;
  for(const s of shops){ const n=dayQuote(s).daily*30;all+=n;keep+=n*(1-stockRate(s));share[bizOf(s).sector]=(share[bizOf(s).sector]||0)+n; }
  for(const k of Object.keys(share)) share[k]/=all||1;
  return {keep,share};
}
function publicProfit(id){ return frozen(()=>streetShops(id).filter(s=>!closedFor(s)).reduce((n,s)=>n+settledProfit(s),0)); }
function recordPublic(st,step,building){
  if(step.kind==='work') return raiseWork(st.works,step.slot,building,step.index,step.cost);
  st.facilities[step.slot]={building,level:step.level,paid:(st.facilities[step.slot]?.paid||0)+step.cost};
}
function publicPlan(o){ return frozen(()=>publicPlanNow(o)); }
function publicPlanNow(o){
  const budget=officeBudget(o.share),real=state.streets,cash=state.cash,ids=o.scope==='city'?streetKeys():[activeStreet()];
  const picks=Object.fromEntries(ids.map(id=>[id,[]])),rows=[];
  let room=budget,left=0;
  try{
    state.streets={...real};
    const pool=[];
    for(const id of ids){
      const slots=Object.keys(streetLayout(id).slots).filter(slot=>slotBuilding(id,slot)&&!siteMoving(id,slot));
      const {keep,share}=frozen(()=>streetTake(id)),take={keep,total:totalFootTraffic(id),flow:Object.fromEntries(slots.map(s=>[s,dailyTraffic(id,s)]))};
      state.streets[id]={...real[id],facilities:{...real[id].facilities},works:{...real[id].works}};
      for(const slot of slots) pool.push({id,slot,next:()=>publicSteps(id,slot,o.skip,take,share)});
    }
    for(const x of pool) x.steps=x.next();
    let spots=0;
    const wants=s=>s.cost<=room&&(o.full||s.cost*30<=s.gain*OFFICE_PAYBACK);
    for(;;){
      let best=null,from=null;
      for(const x of pool) if(x.picked||spots<OFFICE_BATCH) for(const s of x.steps){
        if(!wants(s)) continue;
        if(!best||s.gain/s.cost>best.gain/best.cost){ best=s;from=x; }
      }
      if(!best) break;
      if(!from.picked){ from.picked=true;spots++; }
      room-=best.cost;picks[best.id].push(best);
      recordPublic(state.streets[best.id],best,slotBuilding(best.id,best.slot));forgetBuildings();
      from.steps=from.next();
    }
    left=pool.filter(x=>!x.picked&&x.steps.some(wants)).length;
    for(const id of ids){
      if(!picks[id].length) continue;
      const after=publicProfit(id),now=state.streets[id];
      state.streets[id]=real[id];forgetBuildings();
      const gain=after-publicProfit(id);
      state.streets[id]=now;forgetBuildings();
      const spots=[...new Set(picks[id].map(s=>s.slot))],lvs=kind=>picks[id].filter(s=>s.kind===kind).length;
      const detail=spots.slice(0,3).map(slot=>buildingName(id,slot)).join('、')+(spots.length>3?'等 '+spots.length+' 处':'')+' · '+
        [lvs('facility')?'设施共升 '+lvs('facility')+' 级':'',lvs('work')?'共建共升 '+lvs('work')+' 级':''].filter(Boolean).join('，');
      rows.push({id,steps:picks[id],name:STREETS[id].name,cost:picks[id].reduce((n,s)=>n+s.cost,0),gain,detail});
    }
  }finally{ state.streets=real;state.cash=cash;forgetBuildings(); }
  return {...officeTotals(budget,rows,rows.reduce((n,r)=>n+r.steps.length,0)),left,moving:ids.reduce((n,id)=>n+Object.keys(streetLayout(id).slots).filter(s=>siteMoving(id,s)).length,0)};
}
function officePlan(o=office){ return o.view==='public'?publicPlan(o):o.view==='renew'?renewPlan(o):o.view==='mix'?mixPlan(o):o.view==='dress'?dressPlan(o):o.view==='open'?openPlan(o):growPlan(o); }

// 确认时重新核算，账目和看到的那张单子对不上就不付钱。
function approveOffice(cost,steps,o=office){
  const p=officePlan(o);
  if(!p.steps||p.cost!==cost||p.steps!==steps||p.cost>state.cash) return false;
  // 换装分批时认准同一款，免得下一批又推荐别的，来回重换。
  if(o.view==='dress'&&p.left) o.style=p.style;
  const where=o.scope==='city'?'全城':STREETS[activeStreet()].name;
  if(o.view==='renew'){
    for(const r of p.rows) modernize(r.shop.id);
  }else if(o.view==='mix'){
    state.cash-=p.cost;
    for(const {shop,after} of p.rows){ const from=bizOf(shop).name;Object.assign(shop,after);logEvent('转型',shopLabel(shop).replace(bizOf(shop).name,from)+'改成'+bizOf(shop).name+'。'); }
  }else if(o.view==='open'){
    for(const r of p.rows) placeShop(r.door,r.b);
  }else{
    state.cash-=p.cost;
    if(o.view==='public'){ for(const r of p.rows) for(const s of r.steps) recordPublic(state.streets[r.id],s,slotBuilding(r.id,s.slot)); }
    else if(o.view==='dress') for(const plan of p.rows.flatMap(r=>r.plans)) setFacade(plan);
    else for(const {shop,after} of p.rows){
      const {hard,equip,rented,tracks,fitouts}=after;
      Object.assign(shop,{hard,equip,rented,tracks:[...tracks],fitouts,staff:after.staff.map(p=>({...p,name:p.name||randName()}))});
      registerMaster(shop);
    }
  }
  const what=o.view==='public'?'固定建筑办了 '+p.steps+' 项升级':o.view==='dress'?p.steps+' 处换上「'+FACADES[p.style].name+'」':o.view==='open'?'新开 '+p.steps+' 家店':o.view==='renew'?p.steps+' 家老店转型':o.view==='mix'?p.steps+' 家扎堆的店改了行':p.rows.length+' 家店办了 '+p.steps+' 项升级置业';
  logEvent('账房',where+what+'，花费 '+money(p.cost)+'。');
  toast('办妥 · '+what,'ok');
  playCue('coin');
  return true;
}

function setOffice(d){
  if(Object.hasOwn(OFFICE_VIEWS,d.view)) office.view=d.view;
  if(['street','city'].includes(d.scope)) office.scope=d.scope;
  if(OFFICE_SHARES.some(([v])=>v===Number(d.share))) office.share=Number(d.share);
  if(Object.hasOwn(OPEN_PICKS,d.pick||'')) office.rich=d.pick==='rich';
  if(d.full) office.full=d.full==='1';
  if(Object.hasOwn({...OFFICE_KINDS,...PUBLIC_KINDS},d.kind||'')) office.skip=office.skip.includes(d.kind)?office.skip.filter(k=>k!==d.kind):[...office.skip,d.kind];
  if(facadeAvailable(d.style)) office.style=d.style;
  if(Object.hasOwn(RENEW_GROUPS,d.group||'')) office.group=d.group;
}
function openOffice(){
  if(!state.shops.length) office.view='open';
  const o=office,p=officePlan(o),{view}=o;
  const tabs=list=>`<div class="tabs shop-tabs office-tabs">${list.map(([on,attr,label])=>`<button class="tab ${on?'active':''}" aria-pressed="${on}" data-action="office" ${attr}>${label}</button>`).join('')}</div>`;
  const chips=list=>`<div class="office-chips">${list.map(([on,attr,label])=>`<button class="${on?'on':''}" aria-pressed="${on}" data-action="office" ${attr}>${label}</button>`).join('')}</div>`;
  const back=(cost,gain)=>!cost?'不用本钱':gain>0?Math.max(1,Math.ceil(cost*30/gain))+' 天回本':'不回本';
  const kinds=view==='public'?PUBLIC_KINDS:OFFICE_KINDS;
  const picks=['grow','public'].includes(view)?chips(Object.entries(kinds).map(([k,label])=>[!o.skip.includes(k),`data-kind="${k}"`,label]))+
      chips([[!o.full,'data-full="0"',OFFICE_PAYBACK+' 天内回本的'],[o.full,'data-full="1"','能升的全升满']]):
    view==='dress'?chips(facadeKeys.filter(k=>k!=='original'&&facadeAvailable(k)).map(k=>[k===p.style,`data-style="${k}"`,
      FACADES[k].name+(k===bestFacade()?' · 近月最旺':'')]))+chips(Object.entries(RENEW_GROUPS).map(([k,label])=>[k===o.group,`data-group="${k}"`,label])):
    view==='open'?chips(Object.entries(OPEN_PICKS).map(([k,[label]])=>[(k==='rich')===o.rich,`data-pick="${k}"`,label])):'';
  const unit={grow:'家',public:'处',dress:'处',open:'间',renew:'家',mix:'家'}[view];
  const verb={grow:'一键办理',public:'一键升级',dress:'一键换装',open:'一键开店',renew:'一键转型',mix:'一键改行'}[view];
  const lead=!p.budget?'留出月底要付的钱，手头没有闲钱了。先营业几天再来。':
    view==='public'?p.steps?`${p.rows.length} 条街的固定建筑，共 ${p.steps} 项。`:Object.keys(PUBLIC_KINDS).every(k=>o.skip.includes(k))?'上面至少选一类。':'这笔预算里没有合适的升级。可以加预算，或者选「能升的全升满」。':
    view==='grow'?p.steps?`${p.rows.length} 家店，共 ${p.steps} 项。`:o.skip.length===Object.keys(OFFICE_KINDS).length?'上面至少选一类。':'这笔预算里没有合适的升级。换个预算，或者去开新店。':
    view==='dress'?p.steps?`${p.steps} 处换上「${FACADES[p.style].name}」（${FACADES[p.style].brief}流水 +${FACADES[p.style].rate}%）。${p.steps<Math.min(p.total,OFFICE_BATCH)?'预算只够换这些，还差 '+(p.total-p.steps)+' 处。':''}`:p.total?'预算不够换一处。':'都已经是这一款了。':
    view==='mix'?p.steps?`${p.total} 家店扎堆，这次改 ${p.steps} 家。留下的同行少了对手，也会多赚一些，已算在总数里。${p.stuck?'另有 '+p.stuck+' 家钱不够或没有合适的行当。':''}`:p.total?'有 '+p.total+' 家扎堆，但预算不够，或没有合适的行当可改。':'没有扎堆的店，各行各业都有。':
    view==='renew'?p.steps?`${p.steps} 家老店改做新行当，硬装、设备、员工和 4 级以内的专线都留下。${p.steps<Math.min(p.total,OFFICE_BATCH)?'预算只够改这些，还差 '+(p.total-p.steps)+' 家。':''}`:p.total?'预算不够改一家。':'眼下没有走下坡的行当。新行当从 1998 年起陆续上市。':
    p.steps?`${p.total} 间空铺，挑出 ${p.steps} 间开店。每家先配一名店员，开完可以回「升级置业」补齐。`:p.total&&!p.budget?'':p.total?'剩下的空铺没有 '+OFFICE_PAYBACK+' 天内能回本的生意。':'没有能开的空铺。去扩建街坊或入驻新街。';
  openModal(panelHead('总账房','资金 '+money(state.cash)+' · 本月待付 '+money(pendingBills())+'，已先留出')+
    tabs(Object.entries(OFFICE_VIEWS).map(([k,label])=>[k===view,`data-view="${k}"`,label]))+
    chips([[o.scope==='street','data-scope="street"',STREETS[activeStreet()].name],[o.scope==='city','data-scope="city"','全城'],
      ...OFFICE_SHARES.map(([v,label])=>[v===o.share,`data-share="${v}"`,label+' '+shortMoney(officeBudget(v))])])+picks+
    `<div class="info-banner">${lead}${p.steps&&p.left?`一批最多办 ${OFFICE_BATCH} ${unit}，还有 ${p.left} ${unit}，办完这批接着点。`:''}${p.steps?`预计每月${p.gain<0?'少赚':'多赚'} <b>${money(Math.abs(p.gain))}</b>，${back(p.cost,p.gain)}。`:''}</div>
    <div class="modal-actions"><button class="btn green" data-action="do-office" data-price="${p.cost}" data-steps="${p.steps}" ${p.steps?'':'disabled'}>${verb}${p.left?'这一批':''} · ${money(p.cost)}</button>
      <button class="btn cream" data-action="close-modal">先不办</button></div>
    ${p.rows.map(r=>`<div class="upgrade-row office-row"><div class="upgrade-info"><b>${r.name}</b><span>${r.detail}</span></div>
      <b class="office-sum ${r.gain<0?'loss':''}">${signed(r.gain)}/月<small>${r.cost?money(r.cost)+' · ':''}${back(r.cost,r.gain)}</small></b></div>`).join('')}
    <p class="muted">${{public:'客流和共建的好处由整条街的店分享，月利按全街重新试算。2、3 级需要本街有 2、3 家店在营。'+(p.moving?'还有 '+p.moving+' 处等着改建，升了只退一半，先不代办。':''),
      grow:'月利按繁荣养到目标后估算，价格和门槛与店里相同。满员但缺专业岗位的店，会换掉服务最低的一位。定价和后门生意还得你自己拿主意。',
      dress:'新外观会替换原来的款式。店铺和紧邻建筑同款，流水再加 4%。月利按未来 30 天试算。',
      open:(o.rich?'只按月利挑，同一种店会比较多。':'按隔壁建筑的客人挑行当，同街同行越多越往后排，月利会比「利润优先」少一些。')+'已算上同街同业分流；整栋行当每条街最多两家，世纪大厦每条街最多一座。成人场所不在代办之列，也不开快收场的老行当。',
      mix:'同一行当在一条街上超过'+(o.scope==='city'?'铺面数的 8%':mixCap(activeStreet(),BIZ.xiaomaibu)+' 家')+'算扎堆（整栋最多两家，世纪大厦一座），留下最赚钱的，其余改行。硬装、设备、员工、外观都留下，专线最多留 4 级，改装件要重装。成人场所、签了演员的夜场和停业中的店不动。费用是新店造价的 45%。',
      renew:'老行当到年份会从街上消失。提前转型，花新店造价的 45%；拖到收场那天，也可以不花钱只换招牌，但设备和专线要从头来。'}[view]}</p>`,'office');
}
function officeLink(){
  return '<button class="btn gold wide office-link" data-action="office">总账房 · 店铺与固定建筑一键升级、换装、开店 ›</button>';
}

/* 月结走势：零线以上是赚，以下是亏。下方的月结表给出全部数字。 */
function profitChartHTML(){
  const data=state.monthly.slice(0,12).reverse();
  if(data.length<2) return '';
  const top=Math.max(0,...data.map(m=>m.profit)),low=Math.min(0,...data.map(m=>m.profit)),span=top-low||1;
  const best=data.findIndex(m=>m.profit===top),last=data.length-1,zero=top/span*100;
  return `<h4>净利润走势 · 近 ${data.length} 月</h4><div class="profit-chart" style="--zero:${zero}%">
    ${data.map((m,i)=>{
      const h=Math.abs(m.profit)/span*100,tag=i===last||(i===best&&top>0&&last-best>2);
      return `<button class="${m.profit<0?'loss':''} ${i<data.length/2?'':'far'}" aria-label="${m.label} 利润 ${money(m.profit)}">
        <i style="height:${h}%;${m.profit<0?'top:'+zero:'bottom:'+(100-zero)}%"></i>
        ${tag?`<em style="bottom:${m.profit<0?100-zero:100-zero+h}%">${shortMoney(m.profit)}</em>`:''}
        <span>${m.label}<br>营收 ${shortMoney(m.rev)}<br>支出 ${shortMoney(m.exp)}<br><b>利润 ${shortMoney(m.profit)}</b></span></button>`;}).join('')}
    </div><div class="chart-ends"><span>${data[0].label}</span><span>${data[last].label}</span></div>`;
}

/* 店铺排行：本街或全城，赚得多的在前，或赔钱的在前。 */
const ledger={scope:'street',worst:false,all:false};
function setLedger(key,value){ ledger[key]=key==='scope'?value:value==='1';if(key!=='all') ledger.all=false;render(); }
function ledgerHTML(){
  const city=ledger.scope==='city',list=(city?state.shops:streetShops()).map(shop=>({shop,profit:forecast(shop).profit}));
  list.sort((a,b)=>ledger.worst?a.profit-b.profit:b.profit-a.profit);
  const lossy=list.filter(r=>r.profit<0).length,most=ledger.all?list.length:12;
  const chip=(key,value,label,on)=>`<button class="tab ${on?'active':''}" aria-pressed="${on}" data-action="ledger" data-key="${key}" data-value="${value}">${label}</button>`;
  return `<h4>店铺排行 · 预计未来 30 天利润</h4>
    <div class="tabs shop-tabs ledger-tabs">${chip('scope','street',STREETS[activeStreet()].name,!city)}${chip('scope','city','全城',city)}${chip('worst',ledger.worst?'0':'1',ledger.worst?'差的在前':'好的在前',false)}</div>
    ${lossy?`<div class="receipt"><b class="loss">${lossy} 家店预计亏本</b>，看看定价、缺人和同街同业。</div>`:''}
    ${list.slice(0,most).map(({shop,profit})=>`<button class="store-line" data-action="open-shop" data-id="${shop.id}">
      <span>${city?shopLabel(shop):doorById(shop.doorId).name+' · '+bizOf(shop).name}</span><b class="${profit<0?'loss':''}">${signed(profit)}</b></button>`).join('')||'<div class="empty-note">本街暂无店铺。</div>'}
    ${list.length>12?`<button class="btn cream wide" data-action="ledger" data-key="all" data-value="${ledger.all?'0':'1'}">${ledger.all?'收起':'看全部 '+list.length+' 家'}</button>`:''}`;
}
