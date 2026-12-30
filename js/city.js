'use strict';

/* 模拟永远读取门牌所属街道。切换视图只改 ui.street。 */
function newStreet(){
  return {expanded:false,belt:false,third:false,south:0,facilities:{},works:{},looks:{},sites:{},village:null,todayRevenue:0,monthRevenue:0,closedCosts:0,lastProfit:null,openedDay:0};
}
function activeStreet(){ return state.ui.street||FIRST_STREET; }
function streetKeys(){ return STREET_IDS.filter(id=>state.streets[id]); }
function shopStreet(s){ return DOOR_INDEX[s.doorId].street; }
function shopLabel(s){ return STREETS[shopStreet(s)].name+doorById(s.doorId).name+'·'+bizOf(s).name; }
function streetShops(id=activeStreet(),shops=state.shops){ return frozenCache&&shops===state.shops?[...(shopIndex().local[id]||[])]:shops.filter(s=>shopStreet(s)===id); }
// 每条街四个阶段：入驻、一期、二期、三期；旧村改造和三期互不相干，谁先谁后都行。
// 序号：0 入驻，1 一期，2 二期，3 二期+旧村，4 三期，5 三期+旧村；四到六期接着排 6–11，单数带旧村。
const STREET_LAYOUTS=Object.fromEntries(STREET_IDS.map(id=>{
  const phases=[STREETS[id]];
  const grow=(from,part)=>{
    const last=phases[from];
    phases.push(!part?last:{...last,doors:[...last.doors,...part.doors],slots:{...last.slots,...part.slots},
      blocks:{...last.blocks,...part.blocks},neighbors:{...last.neighbors,...part.neighbors}});
  };
  grow(0,STREET_EXPANSION[id]);grow(1,STREET_BELTS[id]);grow(2,VILLAGE_LAND[id]);grow(2,STREET_THIRDS[id]);grow(4,VILLAGE_LAND[id]);
  STREET_SOUTH[id].forEach((part,k)=>{ grow(4+k*2,part);grow(5+k*2,part); });
  return [id,phases.map((st,phase)=>{
    const seen=phase<4?0:Math.min(3,Math.floor(phase/2)-1),plan=planView(id,seen);
    return {...st,phase,plan,rows:plan.rows,south:Math.max(0,Math.floor(phase/2)-2),waiting:PHASE_SLOTS.slice(1,4+seen).flat().filter(slot=>!st.slots[slot])};
  })];
}));
function streetLayout(id=activeStreet(),street=state.streets[id]){
  return STREET_LAYOUTS[id][street?.expanded?(street.belt?(street.third?4+2*(street.south||0):2)+(street.village?.stage==='done'?1:0):1):0];
}
function beltPlan(id){
  const b=STREET_BELTS[id],st=state.streets[id];
  if(!Object.hasOwn(STREET_BELTS,id)) return null;
  const reason=!st?.expanded?'先完成一期扩建':st.belt?'已通车':state.level<b.level?'老板 '+b.level+' 级开放':
    streetShops(id).length<b.shops?'本街需 '+b.shops+' 家在营店':state.cash<b.fee?'资金不足':'';
  return {...b,reason};
}
function buildBelt(id){
  const p=beltPlan(id);if(!p||p.reason) return false;
  state.cash-=p.fee;state.streets[id].belt=true;
  logEvent('拓街',STREETS[id].name+'联络路通车，新开 '+p.doors.length+' 间门面。');
  return true;
}
function thirdPlan(id){
  const t=STREET_THIRDS[id],st=state.streets[id];
  if(!Object.hasOwn(STREET_THIRDS,id)) return null;
  const reason=!st?.belt?'先完成二期扩建':st.third?'已建成':state.level<t.level?'老板 '+t.level+' 级开放':
    streetShops(id).length<t.shops?'本街需 '+t.shops+' 家在营店':state.cash<t.fee?'资金不足':'';
  return {...t,reason};
}
function buildThird(id){
  const p=thirdPlan(id);if(!p||p.reason) return false;
  state.cash-=p.fee;state.streets[id].third=true;
  logEvent('拓街',STREETS[id].name+'三期「'+p.name+'」建成，新开 '+p.doors.length+' 间门面和 3 处地标。');
  return true;
}
// 街上下一期该建哪一期；全建完返回 0。
function southPlan(id){
  if(!Object.hasOwn(STREET_SOUTH,id)) return null;
  const st=state.streets[id],built=st?.south||0,p=STREET_SOUTH[id][built];
  if(!p) return null;
  const reason=!st?.third?'先完成三期扩建':state.level<p.level?'老板 '+p.level+' 级开放':
    streetShops(id).length<p.shops?'本街需 '+p.shops+' 家在营店':state.cash<p.fee?'资金不足':'';
  return {...p,step:4+built,reason};
}
function buildSouth(id){
  const p=southPlan(id);if(!p||p.reason) return false;
  state.cash-=p.fee;state.streets[id].south++;
  logEvent('拓街',STREETS[id].name+PHASE_NAMES[p.step]+'「'+p.name+'」建成，新开 '+p.doors.length+' 间门面和 3 处地标。');
  return true;
}
function phasePart(id,step){ return step>3?STREET_SOUTH[id][step-4]:[,STREET_EXPANSION,STREET_BELTS,STREET_THIRDS][step][id]; }
function nextPhase(id){ const st=state.streets[id];return !st?.expanded?1:!st.belt?2:!st.third?3:st.south<3?4+st.south:0; }
function hasOpenDoor(door,streets=state.streets){
  return !!(door && streets[door.street] && streetLayout(door.street,streets[door.street]).blocks[door.id]);
}
function streetBuildings(id=activeStreet()){
  return memo('buildings:'+id,()=>buildingsOf(id));
}
function buildingsOf(id){
  const plan={};
  for(const slot of Object.keys(streetLayout(id).slots)) plan[slot]=slotNow(id,slot);
  return buildingList(plan);
}
function shopBuildings(shop){ return streetBuildings(shopStreet(shop)); }
function slotBuilding(id,slot,buildings=streetBuildings(id),street=state.streets[id]){
  return buildings.plan?buildings.plan[slot]:slotNow(id,slot,street,buildings);
}
function expansionPlan(id){
  const ex=STREET_EXPANSION[id],st=state.streets[id];
  if(!ex) return null;
  const reason=!st?'先入驻街道':st.expanded?'已开发':state.level<ex.level?'老板 '+ex.level+' 级开放':
    streetShops(id).length<ex.shops?'本街需 '+ex.shops+' 家在营店':state.cash<ex.fee?'资金不足':'';
  return {...ex,reason};
}
function expandStreet(id){
  const p=expansionPlan(id);
  if(!p || p.reason) return false;
  state.cash-=p.fee;
  state.streets[id].expanded=true;
  logEvent('拓街',STREETS[id].name+'开放'+p.name+'，新增 '+p.doors.length+' 个门面。');
  return true;
}
const FACILITY_STAGES=['原有设施','修缮','扩容','街区地标'];
function facilityPlan(id,slot){
  const st=state.streets[id];
  const building=st&&slotBuilding(id,slot);
  if(!building) return null;
  const now=st.facilities[slot]?.level||0, next=now+1;
  const reason=now>=3?'已满级':state.level<Math.max(2,STREETS[id].level)?'老板等级不足':
    streetShops(id).length<next?'本街需 '+next+' 家在营店':'';
  const cost=now>=3?0:round50((BUILDINGS[building].bpros*85+850)*STREETS[id].rent*[1,2.3,4.8][now]);
  return {building,now,next,cost,reason:reason||(state.cash<cost?'资金不足':'')};
}
function upgradeFacility(id,slot){
  const p=facilityPlan(id,slot);
  if(!p || p.reason) return false;
  const facilities=state.streets[id].facilities;
  facilities[slot]={building:p.building,level:p.next,paid:(facilities[slot]?.paid||0)+p.cost};
  state.cash-=p.cost;
  logEvent('设施',STREETS[id].name+'「'+BUILDINGS[p.building].name+'」升至 '+p.next+' 级。');
  return true;
}
function facilityLevel(id,slot,building=slotBuilding(id,slot)){
  const f=state.streets[id]?.facilities?.[slot];
  return f && f.building===building ? f.level : 0;
}
function streetFame(id=activeStreet(),shops=state.shops,buildings=streetBuildings(id)){
  const count=()=>famePoints(buildings,streetShops(id,shops),id);
  return shops===state.shops && buildings===streetBuildings(id) ? memo('fame:'+id,count) : count();
}
function cityProgress(){ return frozen(()=>cityProgressNow()); }
function cityProgressNow(){
  const trading = streetKeys().filter(id=>streetShops(id).length);
  return {
    shops:state.shops.length,
    fame:trading.reduce((sum,id)=>sum+streetFame(id),0),
    profit:state.cumProfit,
    streets:trading.length,
    types:new Set(state.shops.map(s=>s.bizId)).size,
    flagships:state.shops.filter(isFlagship).length
  };
}
function businessLock(b){
  if(b.adult && adultLock(b)) return adultLock(b);
  if(retired(b.id)) return '已收场，现在是'+heirOf(b.id).name;
  if(b.tier>state.level) return b.tier+' 级解锁';
  if(b.year && getDate(state.day).year<b.year) return b.year+' 年开业';
  return '';
}
function openStreet(id){
  const st=STREETS[id];
  if(!st || state.streets[id] || state.level<st.level || state.cash<st.cost) return false;
  state.cash-=st.cost;
  state.streets[id]={...newStreet(),openedDay:state.day};
  logEvent('拓街','交了 '+money(st.cost)+' 入驻'+st.name+'，新开 '+st.doors.length+' 个门面。');
  return true;
}
function selectStreet(id){
  if(!state.streets[id] || !STREET_IDS.includes(id)) return false;
  state.ui.street=id;state.ui.region=null;
  if(!streetShops(id).some(s=>s.id===state.selectedShopId)) state.selectedShopId=streetShops(id)[0]?.id||null;
  return true;
}
function purchasePrice(door){ return round50(SIZE_TYPES[door.size].buy*STREETS[door.street].rent); }
function isWeekend(day=state.day){
  // 简化历法中的星期日开局。1995 年前单休，此后双休。
  return day%7===0 || (day%7===6 && getDate(day).year>=1995);
}
function sourceFactor(id,day=state.day){
  const d=getDate(day);
  const holiday=[1,2,7,8].includes(d.month);
  const rest=isWeekend(day);
  switch(id){
    case 'school': return holiday ? .4:1;
    case 'college': return holiday ? .52:[3,9].includes(d.month)?1.28:1;
    case 'home': return rest?1.1:1;
    case 'office': return rest ? .7:1.2;
    case 'rail': return holiday?1.35:1;
    case 'bus': return d.day%5===0?1.25:1;
    case 'market': return d.day%5===0?1.55:1;
    case 'hotel': return [6,7,8].includes(d.month)?1.32:1;
    case 'factory': return d.day>=10 && d.day<=12?1.52:1;
    case 'yards': return rest ? .74:1.08;
    case 'ferry': return d.month>=5 && d.month<=9?1.32:1;
    case 'garden': return rest?1.55:1;
    case 'venue': return rest?1.65:1;
    case 'square': return rest?1.38:1;
    case 'exhibition': return d.day>=15 && d.day<=19?2:1;
    case 'bank': return rest ? .5:1.19;
    case 'clinic': return rest?.72:1.08;
    case 'library': return rest?1.4:1;
    case 'post': case 'fish': return d.day%5===0?1.38:1;
    case 'depot': return holiday?1.4:1;
    case 'workshop': return d.day>=10&&d.day<=12?1.40:1;
    case 'canteen': return rest?.66:1.18;
    case 'pier': return (rest?1.27:1)*([6,7,8].includes(d.month)?1.2:1);
    case 'cinema': return rest?1.5:1;
    case 'hub': return d.day>=15&&d.day<=19?1.7:1;
    default:return BUILDINGS[id].base?sourceFactor(BUILDINGS[id].base,day):1;
  }
}

// 街坊合建项目归属具体地块。即使有两栋写字楼，也分别结算。
const WORKS = {
  clinic:[['健康咨询日','flow'],['街坊膳食柜','eat']],
  library:[['借阅延时','flow'],['旧书交换日','retail']],
  post:[['加开寄件窗','service'],['公话等候席','tech']],
  depot:[['旅包周转柜','flow'],['接车人联营','service']],
  workshop:[['夜班机修站','trade'],['机件联合采购','supply']],
  canteen:[['夜班饭票','eat'],['下班添座','workday']],
  fish:[['码头冷柜','supply'],['渔汛大集','fair']],
  pier:[['亲水步道灯','summer'],['周日露天集','weekend']],
  cinema:[['录像时代回顾','play'],['散场茶点','eat']],
  hub:[['展商快递点','service'],['文印工作台','tech']],
  school:[['午间操场','flow'],['学生集市','retail']],
  home:[['楼道报箱','regular'],['社区食堂','eat']],
  office:[['商务通道','workday'],['传真服务部','tech']],
  police:[['联防岗亭','safe'],['便民办证窗','rent']],
  rail:[['加开绿皮车','flow'],['行李寄存处','service']],
  bus:[['赶集专线','fair'],['早点候车亭','eat']],
  hotel:[['旅游接待站','service'],['夜间歌厅','play']],
  market:[['周末大集','weekend'],['批零联柜','retail']],
  factory:[['职工食堂','eat'],['厂区维修班','trade']],
  yards:[['铁路专用线','flow'],['货车联运','supply']],
  ferry:[['暑期夜航','summer'],['船上茶座','eat']],
  garden:[['露天电影','play'],['婚照花廊','trade']],
  venue:[['周末舞会','weekend'],['音响展销','tech']],
  college:[['社团节','play'],['校内电脑室','tech']],
  square:[['节日夜市','weekend'],['百货橱窗','retail']],
  exhibition:[['订货专场','flow'],['客商接待','service']],
  bank:[['职员通勤车','workday'],['商户租贴','rent']],
  terminal:[['夜班长途','flow'],['候车小卖部','eat']],
  bazaar:[['外地客专场','fair'],['统一进货台','supply']],
  mall:[['节日橱窗','weekend'],['地下美食街','eat']],
  estate:[['物业便民箱','regular'],['装修样板间','trade']],
  bridge:[['桥头夜景灯','summer'],['观光停车场','flow']],
  campus:[['校园广播周','play'],['大学生勤工店','retail']],
  telecom:[['缴费一条龙','workday'],['公用电话亭','tech']],
  stadium:[['周末联赛','weekend'],['散场夜宵档','eat']],
  logistics:[['配货早市','supply'],['司机之家','service']],
  skyline:[['楼下便民角','regular'],['精装样板层','trade']],
  hospital:[['名医门诊日','flow'],['陪护营养餐','eat']],
  foodcourt:[['夜宵延时','eat'],['周末美食节','weekend']],
  hyper:[['免费购物班车','flow'],['小店进货通道','supply']],
  express:[['晚班加开线','flow'],['网店代发台','service']],
  creative:[['开放工作日','workday'],['周末市集','retail']],
  theater:[['周末加场','weekend'],['散场夜食廊','eat']],
  sportpark:[['夏夜灯光球场','summer'],['业余联赛','flow']],
  techpark:[['加班食堂','eat'],['数码展示厅','tech']],
  museum:[['特展季','flow'],['文创柜台','retail']],
  nightmarket:[['通宵灯笼','flow'],['小吃擂台','eat']],
  conference:[['展会接驳车','flow'],['客商服务台','service']],
  funfair:[['花车巡游','weekend'],['夏夜灯会','summer']],
  bookcity:[['周末签售','weekend'],['文具专柜','retail']],
  autocity:[['团购看车日','weekend'],['联保维修点','trade']],
  outlet:[['换季大促','flow'],['购物退税台','retail']],
  grandhotel:[['旅行团签约','flow'],['宴会厅','eat']],
  youthflat:[['楼下便利角','regular'],['合租装修队','trade']],
  ecommerce:[['仓配一条线','supply'],['数码体验区','tech']],
  cityhall:[['一站式窗口','workday'],['商户租金补贴','rent']]
};
const WORK_EFFECTS = {
  flow:'本建筑客流 +15%',workday:'工作日本街流水 +5%',weekend:'休息日本街流水 +15%',
  regular:'本街所有店铺繁荣目标 +3',safe:'街头纠纷免损，本街繁荣目标 +2',
  rent:'本街租金 −8%',supply:'本街水电耗材 −12%',fair:'逢五、十本街流水 +18%',
  summer:'5 至 9 月本街流水 +9%'
};
function workDescription(mode){
  return WORK_EFFECTS[mode]||('本街'+SECTORS[mode].name+'店流水 +9%');
}
/* 共建两项都能做：index、level 记先做的那项，second 是另一项的等级，paid 是两项合计。 */
function workLevel(w,index){ return !w?0:w.index===index?w.level:w.second||0; }
const workSum=w=>w?w.level+(w.second||0):0;
function raiseWork(works,slot,building,index,cost){
  const w=works[slot],paid=(w?.paid||0)+cost;
  works[slot]=!w?{building,index,level:1,paid}:w.index===index?{...w,level:w.level+1,paid}:{...w,second:(w.second||0)+1,paid};
}
function workPlan(street,slot,index){
  const building=slotBuilding(street,slot);
  const item=WORKS[building]?.[index];
  if(!item || !state.streets[street]) return null;
  const built=state.streets[street].works[slot];
  const level=workLevel(built,index)+1;
  const cost=round50((BUILDINGS[building].bpros*65+600)*STREETS[street].rent*[0,1,2.8,6][Math.min(level,3)]);
  let reason='';
  if(level>3) reason='已竣工';
  else if(level>1 && streetShops(street).length<level) reason='本街需 '+level+' 家店';
  else if(state.cash<cost) reason='资金不足';
  return {building,name:item[0],mode:item[1],level,cost,reason};
}
function investWork(street,slot,index){
  const p=workPlan(street,slot,index);
  if(!p || p.reason || ![0,1].includes(index)) return false;
  raiseWork(state.streets[street].works,slot,p.building,index,p.cost);
  state.cash-=p.cost;
  logEvent('共建',STREETS[street].name+'「'+p.name+'」升至 '+p.level+' 级，投入 '+money(p.cost)+'。');
  return true;
}
function workBreakdown(id,buildings=streetBuildings(id)){
  return buildings===streetBuildings(id) ? memo('works:'+id,()=>worksOf(id,buildings)) : worksOf(id,buildings);
}
function worksOf(id,buildings){
  const powers={};
  for(const [slot,w] of Object.entries(state.streets[id]?.works||{})){
    if(slotBuilding(id,slot,buildings)!==w.building) continue;
    WORKS[w.building].forEach(([,mode],i)=>{ const n=workLevel(w,i);if(n) powers[mode]=(powers[mode]||0)+n; });
  }
  return powers;
}
function dailyTraffic(id,slot,day=state.day,buildings=streetBuildings(id),looks=state.streets[id]?.looks){
  const count=()=>trafficOf(id,slot,day,buildings,looks);
  return buildings===streetBuildings(id) && looks===state.streets[id]?.looks ? memo('flow:'+id+slot+':'+day,count) : count();
}
function trafficOf(id,slot,day,buildings,looks){
  const key=slotBuilding(id,slot,buildings);
  if(!key) return 0;
  const work=state.streets[id]?.works[slot];
  const flow=work?.building===key ? WORKS[key].reduce((n,[,mode],i)=>n+(mode==='flow'?workLevel(work,i)*.15:0),0) : 0;
  return Math.round(BUILDINGS[key].traffic*sourceFactor(key,day)*(1+flow+(state.streets[id]?.sites?.[slot]?.kept?SITE_KEPT_FLOW:0)+facilityLevel(id,slot,key)*.09+facadeRate(publicStyle(id,slot,key,looks),day)/100));
}
function workRate(s,day,buildings){
  const w=workBreakdown(shopStreet(s),buildings);
  const d=getDate(day);
  return (w[bizOf(s).sector]||0)*9+(isWeekend(day)?(w.weekend||0)*15:(w.workday||0)*5)+
    (d.day%5===0?(w.fair||0)*18:0)+(d.month>=5 && d.month<=9?(w.summer||0)*9:0);
}
const SUBSTITUTE_GROUPS=[
  ['xiuxiu','xiuche','jiadianweixiu','clock'],
  ['zaodiantan','douhua','noodle','mianbaofang'],
  ['dapaidang','dafandian','seafood','tea'],
  ['print','copyfax','pager','pc'],
  ['baokanting','xiaomaibu','zahuo','xiaochaoshi'],
  ['lvguang','dajiudian','parcelshop','travel'],
  ['luxiang','yingcheng','jieji','netbar','taiqui'],
  ['wujin','uniform','liangyou']
];
function marketOverlap(a,b){
  if(a===b) return 16;
  return SUBSTITUTE_GROUPS.some(group=>group.includes(a)&&group.includes(b))?6:0;
}
function competitionNearby(a,b){
  const st=streetLayout(shopStreet(a));
  const [ax,ay,aw,ah]=st.blocks[a.doorId], [bx,by,bw,bh]=st.blocks[b.doorId];
  return Math.abs(ax+aw/2-bx-bw/2)+Math.abs(ay+ah/2-by-bh/2)<=3;
}
function competitionPosition(s){
  const tracks=s.tracks||[];
  if(tracks[0]===tracks[1]) return isFlagship(s)?'dual-'+s.bizId:'';
  if(Math.max(...tracks,0)<2) return '';
  return RECIPES[s.bizId][tracks[1]>tracks[0]?1:0].mode.split(':')[0];
}
// 全城门店按街、按业态归档。只为当前真实名单建档，假设名单仍逐店核对。
function shopIndex(){
  return shopMemo('index',()=>{
    const local={},biz={},pifabu=[];
    for(const s of state.shops){
      const id=shopStreet(s);
      (local[id]||=[]).push(s);
      (biz[s.bizId]||=new Set()).add(id);
      if(s.bizId==='pifabu') pifabu.push(s);
    }
    return {local,biz,pifabu};
  });
}
function streetNetwork(shop,shops){
  const id=shopStreet(shop);
  // 改设备、招人不影响同行关系：同一门脸、同一打法只算一次。
  if(frozenCache && shops===state.shops) return shopMemo('net:'+shop.doorId+':'+shop.bizId+competitionPosition(shop),()=>{
    // 外街只有批发部和同业门店影响结果，直接查档，不再逐店扫描全城。
    const index=shopIndex(),outside=index.pifabu.filter(s=>shopStreet(s)!==id);
    const away=[...(index.biz[shop.bizId]||[])].filter(k=>k!==id);
    const net=networkOf(shop,id,[...outside,...(index.local[id]||[])]);
    return {...net,chain:away.length*4};
  });
  return networkOf(shop,id,shops);
}
function networkOf(shop,id,shops){
  let pressure=0, suppliers=0, same=0, substitutes=0, nearby=0;
  const elsewhere=new Set(),referrers=[],position=competitionPosition(shop);
  for(const s of shops){
    if(s.doorId===shop.doorId) continue;
    const local=shopStreet(s)===id;
    if(!local && s.bizId==='pifabu'){
      suppliers=Math.max(suppliers,5+hasMode(s,'supply')*4+(shopStreet(s)==='mill'?5:0));
    }
    if(local && isFlagship(s) && kinIn(referralTargets(s),shop.bizId)) referrers.push(s);
    if(!local){ if(s.bizId===shop.bizId) elsewhere.add(shopStreet(s)); continue; }
    const overlap=marketOverlap(shop.bizId,s.bizId);
    if(!overlap) continue;
    if(shop.bizId===s.bizId) same++; else substitutes++;
    const near=competitionNearby(shop,s);
    if(near) nearby++;
    pressure+=overlap+(near?4:0);
    if(position && position!==competitionPosition(s)) pressure-=(near?4:3);
  }
  return {competition:Math.min(65,pressure),same,substitutes,nearby,chain:elsewhere.size*4,
    referrers,referral:Math.min(REFERRAL_CAP,referrers.length*REFERRAL_RATE),
    supply:['eat','retail'].includes(bizOf(shop).sector)?suppliers:0};
}

function linkCost(a,b){
  return round50(3200*Math.pow(Math.max(STREETS[a].level,STREETS[b].level),1.65));
}
function connectStreets(a,b){
  if(!state.streets[a]||!state.streets[b]||a===b || !streetShops(a).length||!streetShops(b).length) return false;
  if(state.link?.until>state.day || state.cash<linkCost(a,b)) return false;
  state.cash-=linkCost(a,b);
  state.link={a,b,until:state.day+60};
  logEvent('联动',STREETS[a].name+' ↔ '+STREETS[b].name+' 开通联营巴士，两街客流互送 60 天。');
  return true;
}
function linkRate(id,day=state.day){
  const l=state.link;
  if(!l || day>=l.until || (id!==l.a && id!==l.b)) return 0;
  const other=id===l.a?l.b:l.a;
  const mix=new Set(streetShops(other).map(s=>bizOf(s).sector)).size;
  return mix===0?0:6+mix*2+(state.npcs.chair.favor>=50?4:0)+storyPerk('link');
}

// 结局是可继续经营的城市纪念工程，不依赖特定年份，也不清空存档。
const MONUMENT = [
  {title:'修复老街门楼',cost:800000,condition:'任意五街均有店铺',test:()=>cityProgress().streets>=5},
  {title:'立起时钟塔',cost:1800000,condition:'任意一条街达到城市地标',test:()=>streetKeys().some(id=>streetFame(id)>=1300)},
  {title:'点亮世纪广场',cost:5000000,condition:'老板 10 级并经营一座世纪大厦',test:()=>state.level>=10 && state.shops.some(s=>s.bizId==='tower')}
];
function monumentCost(i){
  return Math.round(MONUMENT[i].cost*(1-(favorRate('mayor',0,20)+storyPerk('monument'))/100));
}
function investMonument(i){
  if(state.level<9 || i!==state.monument || !MONUMENT[i]?.test() || state.cash<monumentCost(i)) return false;
  state.cash-=monumentCost(i);
  state.monument++;
  logEvent('世纪工程',MONUMENT[i].title+'完工，每条营业街知名度 +12。');
  if(i===2){
    state.flags.endingDay=state.day;
    state.flags.endingShops=state.shops.length;
    state.flags.endingItems=STORY_KEYS.filter(key=>state.mail[key]?.status==='done').length;
    state.flags.endingRevenue=state.totalRevenue;
  }
  return true;
}
