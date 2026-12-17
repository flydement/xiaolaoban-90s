'use strict';

/* 模拟永远读取门牌所属街道。切换视图只改 ui.street。 */
function newStreet(){
  return {works:{},todayRevenue:0,monthRevenue:0,closedCosts:0,lastProfit:null,openedDay:0};
}
function activeStreet(){ return state.ui.street||FIRST_STREET; }
function streetKeys(){ return STREET_IDS.filter(id=>state.streets[id]); }
function shopStreet(s){ return DOOR_INDEX[s.doorId].street; }
function shopLabel(s){ return STREETS[shopStreet(s)].name+doorById(s.doorId).name+'·'+bizOf(s).name; }
function streetShops(id=activeStreet(),shops=state.shops){ return shops.filter(s=>shopStreet(s)===id); }
function streetBuildings(id=activeStreet()){
  return id===FIRST_STREET ? state.buildingIds : Object.values(STREETS[id].slots);
}
function shopBuildings(shop){ return streetBuildings(shopStreet(shop)); }
function slotBuilding(id,slot,buildings=streetBuildings(id)){
  if(id===FIRST_STREET && slot==='A'){
    if(buildings.includes('school')) return 'school';
    return buildings.filter(k=>k==='office').length>1 ? 'office' : null;
  }
  return STREETS[id].slots[slot];
}
function streetFame(id=activeStreet(),shops=state.shops,buildings=streetBuildings(id)){
  return famePoints(buildings,streetShops(id,shops),id);
}
function cityProgress(){
  const trading = streetKeys().filter(id=>streetShops(id).length);
  return {
    shops:state.shops.length,
    fame:trading.reduce((sum,id)=>sum+streetFame(id),0),
    profit:state.cumProfit,
    streets:trading.length,
    types:new Set(state.shops.map(s=>s.bizId)).size,
    flagships:state.shops.filter(s=>s.tracks?.includes(5)).length
  };
}
function businessLock(b){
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
  state.ui.street=id;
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
    default:return 1;
  }
}

// 街坊合建项目归属具体地块。即使有两栋写字楼，也分别结算。
const WORKS = {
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
  bank:[['职员通勤车','workday'],['商户租贴','rent']]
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
function workPlan(street,slot,index){
  const building=slotBuilding(street,slot);
  const item=WORKS[building]?.[index];
  if(!item || !state.streets[street]) return null;
  const built=state.streets[street].works[slot];
  const level=(built?.level||0)+1;
  const cost=round50((BUILDINGS[building].bpros*65+600)*STREETS[street].rent*[0,1,2.8,6][Math.min(level,3)]);
  let reason='';
  if(built && index!==built.index) reason='已选另一方案';
  else if(level>3) reason='已竣工';
  else if(level>1 && streetShops(street).length<level) reason='本街需 '+level+' 家店';
  else if(state.cash<cost) reason='资金不足';
  return {building,name:item[0],mode:item[1],level,cost,reason};
}
function investWork(street,slot,index){
  const p=workPlan(street,slot,index);
  if(!p || p.reason || ![0,1].includes(index)) return false;
  const works=state.streets[street].works;
  works[slot]={building:p.building,index,level:p.level,paid:(works[slot]?.paid||0)+p.cost};
  state.cash-=p.cost;
  logEvent('共建',STREETS[street].name+'「'+p.name+'」升至 '+p.level+' 级，投入 '+money(p.cost)+'。');
  return true;
}
function workBreakdown(id,buildings=streetBuildings(id)){
  const powers={};
  for(const [slot,w] of Object.entries(state.streets[id]?.works||{})){
    if(slotBuilding(id,slot,buildings)!==w.building) continue;
    const mode=WORKS[w.building][w.index][1];
    powers[mode]=(powers[mode]||0)+w.level;
  }
  return powers;
}
function dailyTraffic(id,slot,day=state.day,buildings=streetBuildings(id)){
  const key=slotBuilding(id,slot,buildings);
  if(!key) return 0;
  const work=state.streets[id]?.works[slot];
  const flow=work?.building===key && WORKS[key][work.index][1]==='flow' ? work.level*.15 : 0;
  return Math.round(BUILDINGS[key].traffic*sourceFactor(key,day)*(1+flow));
}
function workRate(s,day,buildings){
  const w=workBreakdown(shopStreet(s),buildings);
  const d=getDate(day);
  return (w[bizOf(s).sector]||0)*9+(isWeekend(day)?(w.weekend||0)*15:(w.workday||0)*5)+
    (d.day%5===0?(w.fair||0)*18:0)+(d.month>=5 && d.month<=9?(w.summer||0)*9:0);
}
function streetNetwork(shop,shops){
  const id=shopStreet(shop);
  let competition=0, suppliers=0;
  const elsewhere=new Set(),referrers=[];
  for(const s of shops){
    if(s.doorId===shop.doorId) continue;
    if(shopStreet(s)!==id && s.bizId==='pifabu'){
      suppliers=Math.max(suppliers,5+hasMode(s,'supply')*4+(shopStreet(s)==='mill'?5:0));
    }
    if(shopStreet(s)===id && referralTarget(s)===shop.bizId) referrers.push(s);
    if(s.bizId!==shop.bizId) continue;
    if(shopStreet(s)===id) competition++;
    else elsewhere.add(shopStreet(s));
  }
  return {competition:Math.min(55,competition*16),chain:elsewhere.size*4,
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
  return mix===0?0:6+mix*2+(state.npcs.chair.favor>=50?4:0);
}

// 结局是可继续经营的城市纪念工程，不依赖特定年份，也不清空存档。
const MONUMENT = [
  {title:'修复老街门楼',cost:800000,condition:'五街均有店铺',test:()=>cityProgress().streets>=5},
  {title:'立起时钟塔',cost:1800000,condition:'任意一条街达到城市地标',test:()=>streetKeys().some(id=>streetFame(id)>=1300)},
  {title:'点亮世纪广场',cost:5000000,condition:'老板 10 级并经营一座世纪大厦',test:()=>state.level>=10 && state.shops.some(s=>s.bizId==='tower')}
];
function monumentCost(i){
  return Math.round(MONUMENT[i].cost*(1-favorRate('mayor',0,20)/100));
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
