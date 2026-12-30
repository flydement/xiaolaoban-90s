'use strict';

/* ============================================================
   全局状态
   ============================================================ */
let state = null;
let modalOpen = false;
let pendingEvent = null;
let pendingFad = null;
let acc = 0;
let lastTs = performance.now();
let candSeq = 1000;

/* ============================================================
   小工具
   ============================================================ */
function fmt(n){ return Math.round(n).toLocaleString('zh-CN'); }
function money(n){ return '¥' + fmt(n); }
function randInt(a,b){ return Math.floor(Math.random()*(b-a+1))+a; }
function round50(n){ return Math.max(50, Math.round(n/50)*50); }
function randName(){ return NAMES[randInt(0,NAMES.length-1)]; }
let lastDate = {key:NaN, value:null};
function getDate(day){
  if(lastDate.key === day) return lastDate.value;
  const m = Math.floor(day/30);
  const year = 1992 + Math.floor((m+2)/12);
  const month = ((m+2)%12)+1;
  const d = (day%30)+1;
  lastDate = {key:day, value:Object.freeze({year, month, day:d, str:year+'年'+month+'月'+d+'日'})};
  return lastDate.value;
}
/* 只读计算的共享缓存。frozen 期间不得改动店铺、街道、好感与效果；
   日结循环里只写流水类字段，它们不参与报价，因此同样安全。离开作用域即丢弃。 */
let frozenCache = null;
function frozen(fn){
  if(frozenCache) return fn();
  frozenCache = new Map();
  try{ return fn(); } finally{ frozenCache = null; }
}
// 试算途中只动了建筑：店铺之间的关系留着，其余重算。
function forgetBuildings(){
  for(const key of frozenCache?.keys()||[]) if(key!=='book') frozenCache.delete(key);
}
/* 店铺之间的关系（同行、供货、联营）只跟开了哪些店、走哪条专线、街区几期有关，跟哪一天无关。
   这些没变就一直留用，满城几百家店也不必天天重算；开店、关店、改行、升专线、扩建后自动换新的一册。 */
let shopBook=null;
function shopMemo(key,fn){
  if(!frozenCache) return fn();
  const book=memo('book',()=>{
    const {shops,streets}=state;
    let sig='';
    for(const s of shops) sig+=s.doorId+s.bizId+s.size+(s.tracks||'')+';';
    for(const id of Object.keys(streets)) sig+=id+streetLayout(id).phase+',';
    if(shopBook?.shops!==shops||shopBook.sig!==sig||shops.some((s,i)=>shopBook.list[i]!==s)) shopBook={shops,sig,list:[...shops],map:new Map()};
    return shopBook.map;
  });
  if(!book.has(key)) book.set(key,fn());
  return book.get(key);
}
function memo(key,fn){
  if(!frozenCache) return fn();
  if(frozenCache.has(key)) return frozenCache.get(key);
  const value = fn();
  frozenCache.set(key,value);
  return value;
}
function monthLabelFromIndex(mIdx){
  return {year:1992+Math.floor((mIdx+2)/12), month:((mIdx+2)%12)+1};
}
function levelName(l){ return (LEVELS[l]&&LEVELS[l].title)||'小老板'; }

/* ============================================================
   状态初始化 / 存档
   ============================================================ */
function makeCandidate(){
  const role = ROLE_POOL[randInt(0,ROLE_POOL.length-1)];
  const service = randInt(55,92);
  const salary = round50(ROLE_BASE[role]*service/75);
  return {id:'c'+(candSeq++), name:randName(), role, service, salary};
}
function makeCandidates(n){
  const arr=[]; for(let i=0;i<n;i++) arr.push(makeCandidate()); return arr;
}
function newState(){
  return {
    version:3, day:0, cash:25000, speed:1, paused:true, level:1,
    cumProfit:0, totalRevenue:0, todayRevenue:0, monthRevenue:0,
    shops:[], nextShopId:1, streets:{wutong:newStreet()},
    buildingIds:['school','home','office','police'], plot:null,
    npcs:newContacts(),mail:{},story:newStory(),link:null,monument:0,stamps:{},awards:{},masters:{},radioUntil:0,
    order:null,lastOrder:null,ordersDone:0,streetProjects:{},projectResults:{},
    candidates:makeCandidates(4),
    effects:[],flags:{},eventLog:[],monthly:[],
    nextRandomDay:45,fameBuff:0,shady:newShady(),land:newLand(),firms:newFirms(),areas:newAreas(),port:newPort(),transit:newTransit(),honors:{},regions:readRegions(),shares:newShares(),selectedShopId:null,
    closedCosts:0,ledgerVersion:1,ui:{tab:'home',street:FIRST_STREET,sound:false}
  };
}
let storageWarned=false;
function save(){
  if(tourReturn||saveLocked) return;
  state.build=BUILD;
  const text=JSON.stringify(state);
  try{ writeSave(text); }
  catch(e){ saveFailed(e);return; }
  if(storageWarned) toast('自动保存恢复了','ok');
  storageWarned=false;
  autoBackup();
}
// 空间满了：先把备份压小，再压正式存档，还不够才腾掉最不要紧的备份。
function writeSave(text){
  const put=t=>{ try{ localStorage.setItem(SAVE_KEY,t);return true; }catch(e){ return false; } };
  if(put(text)) return;
  if(slimShelves()&&put(text)) return;
  const small=packText(text);
  if(put(small)) return;
  for(const spare of ['auto2','undo','prior2','auto1',null]){
    if(!spare){ localStorage.setItem(SAVE_KEY,small);return; }
    localStorage.removeItem(shelfKey(spare));
    if(put(small)) return;
  }
}
const numberOr=(n,fallback=0)=>Number.isFinite(n)?n:fallback;
function bounded(n,min,max){ return Math.min(max,Math.max(min,Math.floor(numberOr(n,min)))); }
function safeText(str){return String(str??'').replace(/[<>"'&]/g,'').slice(0,320);}

function normalizeState(s){
  if(!s||typeof s!=='object'||!Array.isArray(s.shops)) return null;
  const fresh=newState();
  const oldBook=!s.ledgerVersion;
  s.version=3;
  s.ledgerVersion=1;
  s.day=bounded(s.day,0,10000000);
  s.dayBooked=oldBook?s.day>0:!!s.dayBooked;
  s.cash=numberOr(s.cash,fresh.cash);
  s.level=bounded(s.level,1,GOALS.length-1);
  s.speed=[2,4].includes(s.speed)?s.speed:1;
  s.paused=s.paused!==false;
  for(const k of ['closedCosts','cumProfit','totalRevenue','todayRevenue','monthRevenue','fameBuff']) s[k]=numberOr(s[k]);
  s.flags=typeof s.flags==='object' && s.flags?s.flags:{};
  s.plot=s.plot?.next ? {name:'学校旧址',next:'office',daysLeft:bounded(s.plot.daysLeft,1,OFFICE_DELAY)} : null;
  s.buildingIds=s.plot ? ['home','office','police'] :
    s.flags.officeBuilt ? ['home','office','police','office'] : fresh.buildingIds;
  const streets={};
  for(const id of STREET_IDS){
    const old=s.streets?.[id];
    if(!old && id!==FIRST_STREET) continue;
    const st=streets[id]=newStreet();
    for(const k of ['monthRevenue','todayRevenue','closedCosts']) st[k]=numberOr(old?.[k],id===FIRST_STREET?s[k]:0);
    st.lastProfit=numberOr(old?.lastProfit,null);
    st.openedDay=bounded(old?.openedDay,0,s.day);
    st.expanded=old?.expanded===true;
    st.belt=st.expanded && old?.belt===true;
    st.third=st.belt && old?.third===true;
    st.south=st.third?Math.floor(bounded(old?.south,0,3)):0;
    st.village=readVillage(old?.village,id,st,s.day);
    st.sites=readSites(old?.sites,id,s.day);
    for(const slot of Object.keys(streetLayout(id,st).slots)){
      const w=old?.works?.[slot];
      const key=slotNow(id,slot,st,s.buildingIds);
      const f=old?.facilities?.[slot];
      const look=key && readFacade(old?.looks?.[slot],s.day,key);
      if(look) st.looks[slot]=look;
      if(key && f?.building===key && Number.isInteger(f.level) && f.level>=1 && f.level<=3){
        st.facilities[slot]={building:key,level:f.level,paid:Math.max(0,numberOr(f.paid))};
      }
      if(key && w && w.building===key && [0,1].includes(w.index)){
        st.works[slot]={building:key,index:w.index,level:bounded(w.level,1,3),paid:numberOr(w.paid)};
        const second=bounded(w.second,0,3);if(second) st.works[slot].second=second;
      }
    }
  }
  s.streets=streets;
  s.awards=readAwards(s);
  s.story=readStory(s);
  s.land=readLand(s.land,s);
  s.firms=readFirms(s.firms,s);
  s.areas=readAreas(s.areas,s);
  s.port=readPort(s.port,s);
  s.transit=readTransit(s.transit,s);
  s.honors=readHonors(s.honors);
  s.regions=readRegions(s.regions);
  s.shares=readShares(s.shares,s);
  s.shady=readShady(s.shady,s);
  const l=s.link;
  s.link=l && STREET_IDS.includes(l.a) && STREET_IDS.includes(l.b) && streets[l.a] && streets[l.b] &&
    l.a!==l.b && numberOr(l.until)>s.day ? {a:l.a,b:l.b,until:l.until}:null;
  s.monument=bounded(s.monument,0,3);
  s.radioUntil=bounded(s.radioUntil,0,s.day+30);
  const stamps={};
  for(const year of Object.keys(MEMORIES)){
    if(Number.isFinite(s.stamps?.[year]) && +year<=getDate(s.day).year) stamps[year]=bounded(s.stamps[year],0,s.day);
  }
  s.stamps=stamps;
  s.order=streets[s.order?.street]?readOrder(s.order,s.day,false):null;
  s.lastOrder=streets[s.lastOrder?.street]?readOrder(s.lastOrder,s.day,true):null;
  s.ordersDone=bounded(s.ordersDone,0,10000000);
  s.ui={tab:['home','npcs','talent','events','report','help'].includes(s.ui?.tab)?s.ui.tab:'home',
    street:Object.hasOwn(streets,s.ui?.street)?s.ui.street:FIRST_STREET,region:Object.hasOwn(REGIONS,s.ui?.region||'')?s.ui.region:null,zoom:bounded(numberOr(s.ui?.zoom),-2,0),sound:!!s.ui?.sound};
  const contacts=newContacts();
  for(const id of Object.keys(contacts)){
    const npc=s.npcs?.[id];
    contacts[id].favor=bounded(npc?.favor,0,100);
    contacts[id].lastGiftDay=bounded(npc?.lastGiftDay,-99,s.day);
  }
  s.npcs=contacts;
  const mail={};
  for(const key of STORY_KEYS){
    const m=s.mail?.[key];
    if(!m || !['new','active','later','done'].includes(m.status)) continue;
    mail[key]={status:m.status,from:numberOr(m.from,s.day),until:numberOr(m.until,s.day+30),
      doneDay:numberOr(m.doneDay),choice:m.choice==='sponsor'?'sponsor':'complete'};
  }
  s.mail=mail;
  s.effects=(Array.isArray(s.effects)?s.effects:[]).filter(e=>e && e.untilDay>s.day && Number.isFinite(e.mult)).map(e=>({
    label:safeText(e.label),street:STREET_IDS.includes(e.street)?e.street:null,biz:Array.isArray(e.biz)?e.biz:null,
    ...(Number.isSafeInteger(e.shop)?{shop:e.shop}:{}),mult:e.mult,untilDay:numberOr(e.untilDay)
  }));
  s.monthly=(Array.isArray(s.monthly)?s.monthly:[]).filter(Boolean).slice(0,24).map(m=>({
    label:safeText(m.label),rev:numberOr(m.rev),exp:numberOr(m.exp),profit:numberOr(m.profit)
  }));
  s.eventLog=(Array.isArray(s.eventLog)?s.eventLog:[]).filter(Boolean).slice(-80).map(l=>({
    day:numberOr(l.day),date:safeText(l.date),type:safeText(l.type),text:safeText(l.text)
  }));
  s.nextRandomDay=numberOr(s.nextRandomDay,45);
  s.nextSiteDay=bounded(s.nextSiteDay,0,s.day+SITE_GAP);
  function staff(p){
    const role=Object.hasOwn(ROLE_BASE,p.role)?p.role:'店员';
    return {name:safeText(p.name),role,service:bounded(numberOr(p.service,70),1,100),
      salary:bounded(numberOr(p.salary,round50(ROLE_BASE[role]*1.1)),50,50000)};
  }
  const taken=new Set();
  s.candidates=Array.isArray(s.candidates)?s.candidates.filter(c=>c?.name).slice(0,4).map(c=>{
    const id=/^c[0-9]{1,12}$/.test(c.id) && !taken.has(c.id)?c.id:'c'+candSeq++;
    candSeq=Math.max(candSeq,Number(id.slice(1))+1);
    taken.add(id);
    return {...staff(c),id};
  }):fresh.candidates;
  const used=new Set(), ids=new Set();
  s.nextShopId=bounded(s.nextShopId,1,1e7);
  s.shops=s.shops.filter(sh=>{
    if(!sh || !Object.hasOwn(BIZ,sh.bizId)||!Object.hasOwn(DOOR_INDEX,sh.doorId)||used.has(sh.doorId)) return false;
    const door=doorById(sh.doorId);
    if(BIZ[sh.bizId].adult && !NIGHT_STREETS.includes(door.street)) return false;
    if(door.size!==BIZ[sh.bizId].size||!hasOpenDoor(door,streets)) return false;
    used.add(sh.doorId);
    return true;
  }).map(sh=>{
    if(!Number.isSafeInteger(sh.id)||sh.id<1||ids.has(sh.id)) sh.id=s.nextShopId;
    ids.add(sh.id);
    s.nextShopId=Math.max(s.nextShopId,sh.id+1);
    sh.size=doorById(sh.doorId).size;
    sh.builtDay=bounded(sh.builtDay,0,s.day);
    sh.hard=bounded(sh.hard,0,HARD.length-1);
    sh.equip=bounded(sh.equip,0,EQUIP.length-1);
    sh.facade=readFacade(sh.facade,s.day);
    sh.fitouts=readFitouts(sh.fitouts,sh);
    sh.tracks=[0,1].map(i=>bounded(sh.tracks?.[i],0,TRACK_MAX));
    sh.priceMode=['premium','value'].includes(sh.priceMode)?sh.priceMode:'standard';
    sh.prosperity=Math.min(100,Math.max(0,numberOr(sh.prosperity,BIZ[sh.bizId].basePros)));
    sh.repBonus=bounded(sh.repBonus,0,10);
    sh.partialLedger=!!sh.partialLedger || (oldBook && s.day>=30);
    sh.monthRevenue=oldBook && s.day>=30?0:numberOr(sh.monthRevenue);
    sh.monthStock=numberOr(sh.monthStock);
    sh.lastProfit=numberOr(sh.lastProfit,null);
    sh.staff=Array.isArray(sh.staff)?sh.staff.filter(p=>p?.name).slice(0,SIZE_TYPES[sh.size].slots).map(staff):[];
    sh.rented=sh.rented!==false;
    sh.club=NIGHT_BIZ.includes(sh.bizId)?readClub(sh.club):null;
    sh.side=!!sh.side && Object.hasOwn(SIDES,sh.bizId);
    sh.night=!!sh.night && NIGHT_BIZ.includes(sh.bizId) && NIGHT_STREETS.includes(doorById(sh.doorId).street);
    return sh;
  });
  cleanTroupe(s);
  s.masters=readMasters(s);
  const projects=cleanProjects(s);
  s.streetProjects=projects.active;s.projectResults=projects.results;
  if(!s.shops.some(shop=>shop.id===s.selectedShopId && shopStreet(shop)===s.ui.street)) s.selectedShopId=null;
  return s;
}
function load(){
  for(const key of [SAVE_KEY,PREVIOUS_SAVE_KEY,LEGACY_SAVE_KEY]){
    let raw=null;
    try{
      raw=localStorage.getItem(key);
      raw=unpackText(raw);
      const old=raw && JSON.parse(raw);
      // 存档比页面新：浏览器还开着旧页面。不读、不写，等刷新。
      if(old?.build>BUILD){ loadTrouble='stale';saveLocked=true;return null; }
      const shops=old?.shops?.length,build=old?.build,loaded=old && normalizeState(old);
      if(loaded){
        if(key===SAVE_KEY && (build!==BUILD || loaded.shops.length<shops)) keepPrior(raw);
        if(loaded.shops.length<shops) loadTrouble='partial';
        return loaded;
      }
    }catch(e){ /* 独立尝试上一版，读取时不覆盖原档。 */ }
    if(raw && key===SAVE_KEY){
      keepBroken(raw);
      const backup=loadBackup();
      if(backup) return backup;
    }
  }
  // 有存档却一份也读不出：锁住，不能让新开局盖掉它。
  if(loadTrouble==='broken') saveLocked=true;
  return null;
}
/* ============================================================
   计算
   ============================================================ */
function bizOf(shop){ return BIZ[shop.bizId]; }
function doorById(id){ return DOOR_INDEX[id]; }
function shopByDoor(id){ return frozenCache?shopMemo('doors',()=>new Map([...state.shops].reverse().map(s=>[s.doorId,s]))).get(id):state.shops.find(s=>s.doorId===id); }
function findShop(id){ return state.shops.find(s=>s.id===id); }

function fameTierFor(pts){
  let idx=0;
  for(let i=0;i<FAME_TIERS.length;i++){ if(pts>=FAME_TIERS[i].min) idx=i; }
  const t = FAME_TIERS[idx];
  const next = FAME_TIERS[idx+1] ? FAME_TIERS[idx+1].min : null;
  return {idx, name:t.name, bonus:t.bonus, min:t.min, next};
}
function famePoints(buildings=streetBuildings(),shops=streetShops(),id=activeStreet()){
  let pts = id===FIRST_STREET?state.fameBuff:0;
  for(const s of shops){
    const w = s.size==='small' ? 1 : (s.size==='medium' ? 1.5 : 2.5);
    pts += Math.max(0,s.prosperity)*w;
  }
  for(const key of buildings) pts+=BUILDINGS[key].bpros*.5;
  if(shops.length) pts+=favorRate('reporter',20,15)+state.monument*12+Object.keys(state.stamps).length*5+storyPerk('fame');
  for(const [slot,w] of Object.entries(state.streets[id]?.works||{})){
    if(slotBuilding(id,slot,buildings)===w.building) pts+=workSum(w)*12;
  }
  for(const s of Object.values(state.streets[id]?.sites||{})) if(s.stage==='done' && s.plan) pts+=SITE_LEAD_FAME;
  for(const slot of Object.keys(streetLayout(id).slots)) pts+=facilityLevel(id,slot,slotBuilding(id,slot,buildings))*8;
  return Math.max(0,Math.round(pts));
}
function eligibleLevel(){
  const progress=cityProgress();
  // 生意达标，主线也要走到那一章。
  return GOALS.reduce((lv,g,i)=>g && i<=currentChapter() && Object.entries(g).every(([k,n])=>progress[k]>=n)?i:lv,1);
}
function npcFavorName(v){
  if(v>=80) return '盟友';
  if(v>=50) return '朋友';
  if(v>=20) return '熟识';
  return '陌生';
}
function rentOf(shop){
  if(!shop.rented) return 0;
  const id=shop.doorId?shopStreet(shop):activeStreet();
  const discount=storyPerk('rent')+favorRate('director',0,10)+favorRate('landlord',5,5)+(workBreakdown(id).rent||0)*8;
  return Math.round(SIZE_TYPES[shop.size].rent*STREETS[id].rent*(1-discount/100));
}
function staffInfo(shop){
  const b = bizOf(shop);
  const slots = SIZE_TYPES[shop.size].slots;
  const n = shop.staff.length;
  const ratio = Math.min(1, n/slots);
  let f = n===0 ? 0.2 : (0.5 + 0.5*ratio);
  const specialOk = !b.special || shop.staff.some(st=>st.role===b.special);
  if(!specialOk) f *= 0.72;
  return {count:n, slots, ratio, full:n>=slots, specialOk, f};
}
function adjacentBuildingId(doorId,buildings){
  const door=doorById(doorId);
  const slot=DOOR_SLOT[doorId];
  return slot?slotBuilding(door.street,slot,buildings):null;
}
function adjacencyBonus(shop,buildings){
  const rate=bizOf(shop).adapt[adjacentBuildingId(shop.doorId,buildings)];
  const door=doorById(shop.doorId), slot=DOOR_SLOT[door.id];
  const level=slot?facilityLevel(door.street,slot,adjacentBuildingId(door.id,buildings)):0;
  return rate ? (.12+.025*level)*rate:0;
}
function totalFootTraffic(id=activeStreet(),day=state.day){
  return 150+Object.keys(streetLayout(id).slots).reduce((n,slot)=>n+dailyTraffic(id,slot,day),0);
}
// 街上各处来的人有多少会进这个行当。同街同行的店当天是同一个数。
function drawOf(b,id,day,buildings,looks){
  let total=0;
  for(const slot of Object.keys(streetLayout(id).slots)){
    const key=slotBuilding(id,slot,buildings);
    if(b.adapt[key]) total+=dailyTraffic(id,slot,day,buildings,looks)*b.adapt[key]*BUILDINGS[key].consume;
  }
  return total;
}
function envIndex(shop, buildings=shopBuildings(shop), day=state.day,looks,draw=drawOf(bizOf(shop),shopStreet(shop),day,buildings,looks)){
  // 同类客群有交叉，防止叠加六个来源时流水失控。
  const weighted=draw/1000;
  return Math.max(.15,Math.min(weighted,1.65+Math.max(0,weighted-1.65)*.45)+adjacencyBonus(shop,buildings));
}
function activeEffects(day=state.day){
  return state.effects.filter(e=>e.untilDay>day);
}
function eventMult(shop,day=state.day){
  let m=1;
  for(const e of activeEffects(day)){
    if(e.street && e.street!==shopStreet(shop) || e.shop && e.shop!==shop.id) continue;
    if(!e.biz || kinIn(e.biz,shop.bizId)) m*=e.mult;
  }
  return m;
}
function serviceBonusOf(shop){
  if(!shop.staff.length) return 0;
  const avg=shop.staff.reduce((a,x)=>a+x.service,0)/shop.staff.length;
  return Math.min(15,Math.round(avg*.15));
}
const PRICES = {
  value:{name:'薄利',price:.86,pros:5},
  standard:{name:'平价',price:1,pros:0},
  premium:{name:'精品',price:1.25,pros:-3}
};
function priceInfo(shop){
  const mode=shop.priceMode||'standard';
  const option=PRICES[mode];
  const upscale=serviceBonusOf(shop)>=12 && staffInfo(shop).specialOk && shop.hard>=2;
  const neighborhood=hasSource(shopBuildings(shop),['market','home','factory','school','college']);
  const count=mode==='premium'?(upscale ? .93:.63):mode==='value'?(neighborhood?1.28:1.16):1;
  return {...option,count};
}
function prosperityTarget(shop){
  const b=bizOf(shop);
  const w=workBreakdown(shopStreet(shop));
  const base=b.basePros+HARD[shop.hard].bonus+EQUIP[shop.equip].bonus+routeTotals(shop).bonus;
  const extra=priceInfo(shop).pros+(w.regular||0)*3+(w.safe||0)*2;
  return Math.max(0,Math.min(100,base+extra+(shop.rented?0:2)+serviceBonusOf(shop)+(shop.repBonus||0)));
}
function quoteContext(shop,buildings=shopBuildings(shop),shops=state.shops,looks){
  const id=shopStreet(shop), b=bizOf(shop), si=staffInfo(shop);
  const network=streetNetwork(shop,shops);
  const fame=fameTierFor(streetFame(id,shops,buildings)).bonus;
  const social=socialRate(shop,buildings,network);
  const pros=.5+shop.prosperity/100;
  const price=priceInfo(shop);
  const base=b.traffic*b.conv*b.price*pros*(1+fame)*HARD[shop.hard].price*(1+EQUIP[shop.equip].conv)*
    si.f*(b.special && si.specialOk?1.1:1)*price.price*price.count;
  return {id,b,buildings,shops,network,fame,social,price,base,fit:fitModifiers(shop),looks,...sharedDays(shop,id,buildings,looks),match:matchingFacade(shop,buildings,looks)?4:0};
}
// 只有看日子的专线才逐天重算，其余的整月一个数。
const DATED_ROUTES=new Set(['school','office','transit','tour','weekend','summer','winter','retro','digital']);
function craftRate(shop,day,ctx){
  ctx.routes||=[0,1].filter(i=>shop.tracks?.[i]).map(i=>DATED_ROUTES.has(RECIPES[shop.bizId][i].mode.split(':')[0])?{i}:{rate:routeInfo(shop,i,ctx.buildings,ctx.shops,day).rate});
  return ctx.routes.reduce((n,r)=>n+(r.rate??routeInfo(shop,r.i,ctx.buildings,ctx.shops,day).rate),0);
}
// 一天里跟硬装、设备、员工无关的那部分行情。批量试算时同街同行的店共用一份，自家的紧邻加成和突发事另算。
function dayFactors(shop,day,{id,b,buildings,looks,days,trade}){
  const known=days?.[day-state.day];
  if(known) return known;
  let f=trade?.[day-state.day];
  if(!f){
    f={draw:drawOf(b,id,day,buildings,looks),work:workRate(shop,day,buildings),link:linkRate(id,day),transit:transitRate(id),
      season:seasonRate(shop,day),order:orderRate(id),story:storySector(b.sector)};
    if(trade) trade[day-state.day]=f;
  }
  f={...f,env:envIndex(shop,buildings,day,looks,f.draw),event:eventMult(shop,day)};
  if(days) days[day-state.day]=f;
  return f;
}
// 批量试算时的共用账页：同一家店一页，同街同行一页，按离今天几天排。
function sharedDays(shop,id,buildings,looks){
  if(!frozenCache||buildings!==streetBuildings(id)||looks&&looks!==state.streets[id]?.looks) return {};
  return {days:memo('days:'+shop.doorId+':'+shop.bizId+':'+shop.id,()=>({})),trade:memo('trade:'+id+':'+shop.bizId,()=>({}))};
}
function dayQuote(shop,day=state.day,ctx=quoteContext(shop),advert=1){
  const {id,buildings,shops,network,social,base}=ctx;
  const {env,work,link,transit,season,event,order,story}=dayFactors(shop,day,ctx);
  const craft=craftRate(shop,day,ctx);
  const era=eraRate(shop,day);
  const fit=fitSales(shop,day,ctx,advert),facade=facadeRate(storeStyle(shop),day);
  const back=sideRate(shop)+nightRate(shop)+adultPull(shop);
  const market=1+(back+order+network.chain+network.referral+social+work+link+transit+fit+facade+ctx.match+story)/100;
  const daily=Math.round(base*env*(1+craft/100)*market*(1-network.competition/100)*event*advert*(1+(era+season)/100));
  return {daily:Math.max(0,daily),env,craft,work,link,era,season,event,fit,facade,back,order,transit};
}
function predictedDaily(shop,buildings,shops){
  return dayQuote(shop,state.day,quoteContext(shop,buildings,shops)).daily;
}
const STOCK_RATES={retail:.42,trade:.14,eat:.31,play:.11,tech:.36,service:.25};
function stockRate(shop,network=streetNetwork(shop,state.shops)){
  const saving=network.supply+storyPerk('stock')+favorRate('supplier',15,10)+hasMode(shop,'industry')*3;
  const stock=fitModifiers(shop).find(f=>f.key==='stock');
  return STOCK_RATES[bizOf(shop).sector]*(1-saving/100)*(1-(stock?.power||0)/100)/priceInfo(shop).price;
}
function monthlyFixed(shop){
  const b=bizOf(shop);
  const wages=Math.round(shop.staff.reduce((a,x)=>a+x.salary,0)*(1-(favorRate('foreman',0,5)+storyPerk('wage'))/100));
  const util=Math.round(b.build*.01*(1-(workBreakdown(shopStreet(shop)).supply||0)*.12));
  const maint=Math.round(b.build*EQUIP[shop.equip].maint*(1-hasMode(shop,'mechanic')*.14));
  return rentOf(shop)+wages+util+maint+routeTotals(shop).fee;
}
function monthlyCostEstimate(shop){
  return forecast(shop).cost;
}
// 静态试算保留当前人手、口碑与街景，逐日模拟下一个 30 天的日历、季节和到期效果。
function forecast(shop,looks){ return frozen(()=>forecastOf(shop,looks)); }
// 试算某家店改装后的样子：把它换进原来的位置。批量试算时只带上会影响它的外街店，批发部和同业，免得家家扫一遍全城。
function swapIn(shop){
  if(!frozenCache||RECIPES[shop.bizId].some(r=>r.mode==='supply')) return state.shops.filter(s=>s.doorId!==shop.doorId).concat(shop);
  const id=shopStreet(shop),far=shopMemo('far:'+id+':'+shop.bizId,()=>state.shops.filter(s=>shopStreet(s)!==id&&(s.bizId==='pifabu'||s.bizId===shop.bizId)));
  return [...far,...(shopIndex().local[id]||[]).filter(s=>s.doorId!==shop.doorId),shop];
}
function forecastOf(shop,looks){
  const shops=shopByDoor(shop.doorId)===shop ? state.shops : swapIn(shop);
  const buildings=shopBuildings(shop);
  const ctx=quoteContext(shop,buildings,shops,looks);
  const daily=dayQuote(shop,state.day,ctx).daily;
  let revenue=0,stock=0;
  const rate=stockRate(shop,ctx.network);
  for(let i=0;i<30;i++){
    const r=dayQuote(shop,state.day+i,ctx).daily;
    revenue+=r;
    stock+=Math.round(r*rate);
  }
  const fixed=monthlyFixed(shop),cost=fixed+stock;
  const result={daily,cost,stock,fixed,revenue,profit:revenue-cost};
  // 本街有地标要动：分别按施工期和落成后再算一遍当日流水。
  const change=openSites().find(s=>s.id===ctx.id);
  if(change){
    result.site=predictedDaily(shop,supposeSite(change.id,change.slot,null),shops);
    result.after=predictedDaily(shop,supposeSite(change.id,change.slot,change.status.to),shops);
    result.next=BUILDINGS[change.status.to].name;
  }
  return result;
}
function businessSetup(door,biz,old){
  const initial=old||{doorId:door.id,size:door.size,rented:true,hard:0,
    staff:[{role:'店员',service:70,salary:600}],monthRevenue:0,monthStock:0};
  const shop={...initial,bizId:biz.id,equip:0,repBonus:0,prosperity:biz.basePros,priceMode:'standard',
    tracks:[0,0],builtDay:state.day,side:false,night:false,club:null};
  shop.fitouts=readFitouts(null,shop);
  return shop;
}
function businessPlan(door,biz,old){
  const shop=businessSetup(door,biz,old);
  return {biz,shop,...forecast(shop)};
}
function logEvent(type, text){
  state.eventLog.push({day:state.day, date:getDate(state.day).str, type, text});
  if(state.eventLog.length>80) state.eventLog = state.eventLog.slice(-80);
}
function toast(msg, kind){
  const box = document.getElementById('toasts');
  if(!box) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (kind||'');
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(()=>{ el.classList.add('out'); setTimeout(()=>el.remove(), 320); }, 3200);
}

/* ============================================================
   升级 / 招人相关
   ============================================================ */
function hardCostOf(shop, nextLv){
  return Math.round(HARD[nextLv].cost * SIZE_TYPES[shop.size].hardFactor);
}
function equipCostOf(shop, nextLv){
  return round50(bizOf(shop).build * EQUIP[nextLv].costMult);
}
function staffTerms(role){
  return {role,service:72,salary:round50(ROLE_BASE[role]*1.1)};
}
function makeGenericStaff(role){
  return {name:randName(),...staffTerms(role)};
}
function checkLevel(){
  const lv = eligibleLevel();
  if(lv > state.level){
    state.level = lv;
    const txt = '升级为「' + levelName(lv) + '」，解锁 ' + LEVELS[lv].unlock + '。';
    logEvent('升级', txt);
    toast('🎉 ' + txt, 'ok');
  }
}

/* ============================================================
   每日推进 / 每月结算
   ============================================================ */
function processDay(){
  let total = 0;
  for(const st of Object.values(state.streets)) st.todayRevenue=0;
  frozen(()=>{
    for(const s of state.shops){
      const ctx = quoteContext(s), rev = dayQuote(s,state.day,ctx).daily;
      if(state.order && orderSales(state.order,s)) state.order.sales+=rev;
      s.monthRevenue = (s.monthRevenue||0) + rev;
      s.monthStock=(s.monthStock||0)+Math.round(rev*stockRate(s,ctx.network));
      const street=state.streets[shopStreet(s)];
      street.todayRevenue+=rev;
      street.monthRevenue+=rev;
      total += rev;
    }
  });
  state.todayRevenue = total;
  state.monthRevenue += total;
  state.cash += total;
  state.totalRevenue += total;
}

function settleMonth(){
  const endedDay = state.day - 1;
  const mIdx = Math.floor(endedDay/30);
  const ml = monthLabelFromIndex(mIdx);
  shadyMonth();
  let exp = state.closedCosts;
  for(const st of Object.values(state.streets)){
    st.lastProfit=st.monthRevenue-st.closedCosts;
    st.monthRevenue=0;
    st.closedCosts=0;
  }
  state.closedCosts = 0;
  for(const s of state.shops){
    const cost = monthlyFixed(s)+(s.monthStock||0);
    state.streets[shopStreet(s)].lastProfit-=cost;
    s.monthStock=0;
    exp += cost;
    s.lastProfit = s.partialLedger ? null : s.monthRevenue - cost;
    delete s.partialLedger;
    s.monthRevenue = 0;
    const tgt = prosperityTarget(s);
    s.prosperity = Math.max(0, Math.min(100, s.prosperity + (tgt - s.prosperity)*0.25));
    const si = staffInfo(s);
    const good = si.full && si.specialOk;
    s.repBonus = Math.max(0, Math.min(10, (s.repBonus||0) + (good ? 1 : -1)));
  }
  state.cash -= exp;
  const rev = state.monthRevenue;
  const profit = rev - exp;
  state.cumProfit += profit;
  state.monthly.unshift({
    label: ml.year + '年' + ml.month + '月',
    rev: Math.round(rev), exp: Math.round(exp), profit: Math.round(profit)
  });
  if(state.monthly.length>24) state.monthly.length = 24;
  state.monthRevenue = 0;
  shadyAfterMonth();
  // 人情自然回落
  for(const k in state.npcs){
    const n = state.npcs[k];
    if(state.day - n.lastGiftDay > 30 && n.favor>0) n.favor = Math.max(0, n.favor-1);
  }
  // 每月刷新人才市场
  state.candidates = makeCandidates(4);
  logEvent('月结', ml.year + '年' + ml.month + '月：营收 ' + money(rev) + '，支出 ' + money(exp) + '，净利润 ' + (profit>=0?'+':'-') + money(Math.abs(profit)) + '。');
  toast('📅 ' + ml.year + '年' + ml.month + '月结算：营收 ' + money(rev) + '，支出 ' + money(exp) + '，利润 ' + (profit>=0?'+':'-') + money(Math.abs(profit)), profit>=0?'ok':'warn');
}

function advanceDay(){
  if(!state.dayBooked) processDay();
  state.dayBooked = false;
  state.day++;
  if(state.day % 30 === 0){ settleMonth();investMonth(); }
  state.effects=activeEffects();
  if(state.link?.until<=state.day){
    logEvent('联动','联营巴士本期结束，可重新选择两街。');
    state.link=null;
  }
  closeOrder();
  tickProjects();
  publishNews();
  const due=contestDeadline();
  if(due){
    state.paused=true;
    toast('今天街景评选截稿，'+STREETS[due.id].name+'可交稿。继续营业将跨年。','warn');
  }
  checkScheduled();
  postLetters();
  tickStory();
  tickShady();
  tickLand();
  tickFirms();
  tickAreas();
  tickPort();
  tickTransit();tickPhone();
  if(!modalOpen) maybeRandomEvent();
  checkLevel();
  save();
}

/* ============================================================
   事件
   ============================================================ */
function addEffect(label, bizList, mult, days){
  state.effects.push({label, biz:bizList, mult, untilDay:state.day + days});
}

function hurtRandomShop(n){
  if(!state.shops.length) return null;
  const s = state.shops[randInt(0,state.shops.length-1)];
  s.prosperity = Math.max(0, s.prosperity - n);
  return bizOf(s).name;
}

function checkScheduled(){
  if(state.day === RUMOR_DAY && !state.flags.rumor){
    state.flags.rumor = true;
    presentRumor();
    return;
  }
  if(state.day === MOVE_DAY && !state.flags.schoolMoved){
    state.buildingIds = state.buildingIds.filter(id=>id!=='school');
    state.plot = {name:'学校旧址', daysLeft:OFFICE_DELAY, next:'office'};
    state.flags.schoolMoved = true;
    closePlot(FIRST_STREET,'A','旧校舍');
    logEvent('环境', '学校搬迁：学校建筑组移出梧桐街，原址进入施工期，依赖学校的店铺客流明显下滑。');
    presentStreetChange('school_move');
    return;
  }
  if(state.plot){
    state.plot.daysLeft--;
    if(state.plot.daysLeft <= 0){
      state.plot = null;
      state.buildingIds.push('office');
      state.flags.officeBuilt = true;
      logEvent('环境', '新写字楼落成：学校旧址上立起一栋新写字楼，写字楼客流增加。');
      presentStreetChange('office_open');
      return;
    }
  }
  if(!modalOpen && presentRetire()) return;
  tickSites();
  tickVillages();
}

function maybeRandomEvent(){
  if(state.day < state.nextRandomDay) return;
  if(state.day >= MOVE_DAY-6 && state.day <= MOVE_DAY+3) return;
  if(state.day >= MOVE_DAY+OFFICE_DELAY-4 && state.day <= MOVE_DAY+OFFICE_DELAY+4) return;
  if(!state.shops.length) return;
  const scenes=availableScenes(),crises=availableCrises();
  const pool=['inspection','typhoon','fad','dispute',...(scenes.length?['local','local','local','local']:[]),...(crises.length?['crisis','crisis']:[])].filter(x=>x!==state.flags.lastRandom);
  const id = pool[randInt(0,pool.length-1)];
  state.flags.lastRandom = id;
  state.nextRandomDay = state.day + 44 + randInt(0,18);
  if(id==='local') presentScene(scenes[randInt(0,scenes.length-1)]);
  else if(id==='crisis') presentCrisis(crises[randInt(0,crises.length-1)]);
  else if(id==='inspection') presentInspection();
  else if(id==='typhoon') presentTyphoon();
  else if(id==='fad') presentFad();
  else {
    const shop=state.shops[randInt(0,state.shops.length-1)];
    if(shopBuildings(shop).includes('police') && Math.random()<patrolChance(shopStreet(shop),'D')/100){
      logEvent('联防',shopLabel(shop)+'门前有人吵闹，派出所巡逻队及时劝开了。');
    }else presentDispute(shop.id);
  }
}

function presentRumor(){
  const know = state.npcs.principal.favor>=20;
  const body = know
    ? '校长在办公室门口透了个口风：新城区正在建新校区，梧桐街的学校“可能要搬”。看这进度，两个多月后就会有准信。想清楚哪些生意靠的是学生客流，早做打算。'
    : '菜市场里有人嚼舌头：“听说梧桐街的学校要搬到新城区去。”说的人多了，不像空穴来风。想打听准信，不妨和校长搞好关系。';
  presentEvent({
    id:'rumor', icon:'👂', kicker:'街坊传闻 · 提前预警',
    title:'听说学校要搬？',
    body,
    choices:[{choice:'ok', label:'记下了，早做打算', note:'约 2 个月后见分晓；学校相关业态可能受冲击'}]
  });
}

function presentInspection(){
  const canFix = state.cash>=300;
  const canDir = state.npcs.director.favor>=40;
  presentEvent({
    id:'inspection', icon:'🧯', kicker:'突发状况',
    title:'消防检查来了',
    body:'街道办带着检查队挨店检查。你店里的电线有点乱，灭火器也过期了。检查队让你当场给个说法。',
    choices:[
      {choice:'fix', label:'按要求整改（-¥300）', note:canFix?'换灭火器、理电线，检查顺利通过':'资金不足，拿不出整改费', disabled:!canFix},
      {choice:'director', label:'请街道办主任帮个忙', note:canDir?'主任打了个招呼，检查顺利过关':'需要街道办主任好感 ≥40', disabled:!canDir},
      {choice:'risk', label:'硬着头皮迎检', note:'50% 概率没事；50% 被罚 ¥800，随机一家店繁荣 -5'}
    ]
  });
}

function presentTyphoon(){
  const price=state.npcs.police.favor>=80?0:200;
  const canPrep=state.cash>=price;
  presentEvent({
    id:'typhoon', icon:'🌀', kicker:'突发状况',
    title:'台风要来了',
    body:'气象台挂起台风预警，街上的招牌哐当作响，行人都缩着脖子往家赶。今晚这场台风来者不善。',
    choices:[
      {choice:'prep', label:price?'提前加固门窗、收好招牌（-¥200）':'联防队免费帮忙加固门窗', note:canPrep?'花小钱免大损失，安稳过夜':'资金不足，拿不出加固费', disabled:!canPrep},
      {choice:'ignore', label:'不管它，照常营业', note:'60% 概率损失 ¥500~¥1,500，随机一家店繁荣 -8'}
    ]
  });
}

function freshFad(){
  // 收场的行当不再带起风潮。
  const list=RANDOM_FADS.filter(f=>!retired(f.biz[0]));
  return list[randInt(0,list.length-1)];
}
function presentFad(saved){
  pendingFad = saved || freshFad();
  const f = pendingFad;
  const canStock = state.cash>=300;
  presentEvent({
    id:'fad', icon:'📣', kicker:'市场风潮',
    title:'街上的新流行：' + f.title,
    body:f.desc + ' 这股风潮大概会持续一两个月，做相关生意的店铺有机会多赚一笔。',
    choices:[
      {choice:'stock', label:'赶紧跟风备货（-¥300）', note:canStock?('相关业态客流 ×' + f.boost + '，持续 45 天'):'资金不足，拿不出备货钱', disabled:!canStock},
      {choice:'normal', label:'照常营业，不凑热闹', note:'相关业态客流 ×1.15，持续 30 天'}
    ]
  });
}

function presentDispute(savedId){
  const shop=findShop(savedId)||state.shops[randInt(0,state.shops.length-1)];
  const street=shop?shopStreet(shop):FIRST_STREET;
  const free=state.npcs.police.favor>=50 || !!workBreakdown(street).safe;
  const canGuard=free||state.cash>=300;
  presentEvent({
    id:'dispute',shopId:shop?.id,free,icon:'🚨',kicker:shop?shopLabel(shop):'突发状况',
    title:'有人在店门口闹事',
    body:'几个醉汉在门口吵起来，围观的人堵住了半条街，客人都不敢进门。再不管管，今晚的生意就黄了。',
    choices:[
      {choice:'guard', label:free?'请联防队免费出面':'请派出所来巡防（-¥300）', note:canGuard?'民警很快到场，事情平息':'资金不足', disabled:!canGuard},
      {choice:'ignore', label:'自认倒霉，等他们散', note:'该店损失 ¥300~¥800，繁荣 −8'}
    ]
  });
}

function presentEvent(evt){
  pendingEvent = evt;
  state.decision={id:evt.id,fad:RANDOM_FADS.indexOf(pendingFad),scene:evt.scene,shopId:evt.shopId};
  const choices = evt.choices.map(c=>{
    return '<button class="choice-btn" data-action="event-choice" data-choice="' + c.choice + '" ' + (c.disabled?'disabled':'') + '>' +
      '<span class="choice-label">' + c.label + '</span>' +
      (c.note ? '<span class="choice-note">' + c.note + '</span>' : '') +
      '</button>';
  }).join('');
  openModal(
    '<div class="evt-head"><span class="evt-icon">' + evt.icon + '</span><div><div class="evt-kicker">' + evt.kicker + '</div><h2>' + evt.title + '</h2></div></div>' +
    '<p class="evt-body">' + evt.body + '</p>' +
    '<div class="choices">' + choices + '</div>'
  );
}

function resolveEvent(choice){
  const evt = pendingEvent;
  if(!evt || !evt.choices.some(c=>c.choice===choice && !c.disabled)) return;
  pendingEvent = null;
  delete state.decision;
  if(evt.id==='retire'){
    settleRetire(choice);
  } else if(evt.id==='district-crisis'){
    settleCrisis(evt.scene,choice);
  } else if(evt.id==='local'){
    settleScene(evt.scene,choice);
  } else if(evt.id === 'inspection'){
    if(choice === 'fix'){
      if(state.cash>=300){ state.cash-=300; logEvent('事件','消防整改通过，花了 ¥300 换灭火器、理电线。'); toast('整改完成，检查通过','ok'); }
    } else if(choice === 'director'){
      logEvent('事件','街道办主任帮忙打了招呼，消防检查顺利通过。'); toast('主任出面，检查通过','ok');
    } else if(choice === 'risk'){
      if(Math.random()<0.5){ logEvent('事件','硬着头皮迎检，居然没挑出毛病，虚惊一场。'); toast('居然过关了','ok'); }
      else {
        state.cash -= 800;
        const n = hurtRandomShop(5);
        logEvent('事件','消防检查不合格，被罚 ¥800' + (n?'，'+n+'的繁荣度 -5':'') + '。');
        toast('被罚了 ¥800，还连累了一家店','warn');
      }
    }
  } else if(evt.id === 'typhoon'){
    if(choice === 'prep'){
      const price=state.npcs.police.favor>=80?0:200;
      state.cash-=price; logEvent('事件','台风夜稳住了，加固门窗花费 '+money(price)+'。'); toast('加固及时，安稳过夜','ok');
    } else if(choice === 'ignore'){
      if(Math.random()<0.6){
        const loss = randInt(500,1500);
        state.cash -= loss;
        const n = hurtRandomShop(8);
        logEvent('事件','台风刮坏招牌和设备，损失 ¥' + fmt(loss) + (n?'，'+n+'的繁荣度 -8':'') + '。');
        toast('台风造成损失 ¥' + fmt(loss),'warn');
      } else {
        logEvent('事件','台风擦着边走，街面没什么损失。'); toast('运气不错，台风没造成损失','ok');
      }
    }
  } else if(evt.id === 'fad'){
    const f = pendingFad;
    if(f){
      if(choice === 'stock' && state.cash>=300){
        state.cash -= 300;
        addEffect(f.title + ' ×' + f.boost, f.biz, f.boost, 45);
        logEvent('事件','赶上“' + f.title + '”：相关业态客流 ×' + f.boost + '，持续 45 天。');
        toast('风潮来了，相关店铺生意要旺一阵','ok');
      } else {
        addEffect(f.title + ' ×1.15', f.biz, 1.15, 30);
        logEvent('事件','遇上“' + f.title + '”：相关业态客流 ×1.15，持续 30 天。');
        toast('风潮来了，相关店铺生意好了一点','ok');
      }
    }
    pendingFad = null;
  } else if(evt.id === 'dispute'){
    if(choice === 'guard'){
      state.cash-=evt.free?0:300; logEvent('事件','请民警巡防，纠纷平息。'); toast('民警到场，事情平息了','ok');
    } else if(choice === 'ignore'){
      const loss = randInt(300,800);
      state.cash -= loss;
      const shop=findShop(evt.shopId);
      if(shop) shop.prosperity=Math.max(0,shop.prosperity-8);
      const n=shop?shopLabel(shop):'';
      logEvent('事件','门口闹事没人管，损失 ¥' + fmt(loss) + (n?'，'+n+'的繁荣度 -8':'') + '。');
      toast('闹事造成损失 ¥' + fmt(loss),'warn');
    }
  } else if(evt.id === 'rumor'){
    logEvent('事件','街坊传闻：学校可能要搬。');
  } else if(evt.id === 'school_move'){
    toast('学校已经搬走，靠学生客流的店要尽快转型','warn');
  } else if(evt.id === 'office_open'){
    toast('写字楼落成，办公客的生意要来了','ok');
  } else if(['shady','dragon','toll','smash','sweep','night','wish'].includes(evt.id)){
    settleShady(evt,choice);
  } else if(evt.id==='story'){
    settleStory(evt.scene,choice);
  } else if(evt.id==='site'){
    settleSite(evt.scene,choice);
  } else if(evt.id==='holdout'){
    settleHoldout(evt.scene,choice);
  } else if(evt.id==='firm'){
    settleFirmScene(evt.scene,choice);
  } else if(evt.id==='area'){
    settleArea(evt.scene,choice);
  } else if(evt.id==='storm'){
    settleStorm(evt.scene,choice);
  } else if(evt.id==='opening'){
    setSale(evt.scene,choice);
  } else if(evt.id==='village'){
    settleVillage(evt.scene,choice);
  }
  closeModal();
  postLetters();checkLevel();
  save();
  render();
}

function restoreDecision(){
  const d = state.decision;
  if(!d) return;
  switch(d.id){
    case 'inspection': return presentInspection();
    case 'typhoon': return presentTyphoon();
    case 'dispute': return presentDispute(d.shopId);
    case 'district-crisis': return presentCrisis(d.scene);
    case 'local': if(Object.hasOwn(SCENES_BY_STREET,d.scene)) return presentScene(d.scene);break;
    case 'fad': return presentFad(RANDOM_FADS[d.fad]);
    case 'site': if(presentSite(...String(d.scene).split(':'))) return;break;
    case 'site-done': if(presentSiteDone(...String(d.scene).split(':'))) return;break;
    case 'holdout': if(presentHoldout(d.scene)) return;break;
    case 'firm': if(presentFirmScene(d.scene)) return;break;
    case 'area': if(presentArea(d.scene)) return;break;
    case 'storm': if(presentStorm(d.scene)) return;break;
    case 'opening': if(presentOpening(d.scene)) return;break;
    case 'village': if(presentVillage(d.scene)) return;break;
    case 'village-done': if(presentVillageDone(d.scene)) return;break;
    case 'story': if(presentStoryEnd(Number(d.scene))) return;break;
    case 'shady': case 'dragon': case 'toll': case 'smash': case 'sweep': case 'night': case 'wish': if(restoreShady(d)) return;break;
    case 'retire': if(presentRetire()) return;break;
    case 'rumor': return presentRumor();
    case 'school_move':
    case 'office_open': return presentStreetChange(d.id);
  }
  delete state.decision;
}

function presentStreetChange(id){
  if(id==='school_move') return presentEvent({
      id:'school_move', icon:'🏫', kicker:'街坊消息 · 环境变迁',
      title:'学校搬走了',
      body:'新校区落成，梧桐街的学校正式搬迁。校门口一下子安静下来，小卖部和文具店的生意肉眼可见地冷清。旧址围起了施工挡板，听说两个月后要盖一座新写字楼。依赖学校的店铺，是时候考虑拆改转型了。',
      choices:[{choice:'ok', label:'去街上看看', note:'点店铺可升级、拆改；点空铺可开新店'}]
    });
  presentEvent({
        id:'office_open', icon:'🏢', kicker:'街坊消息 · 环境变迁',
        title:'新写字楼落成',
        body:'学校旧址上立起了一栋新写字楼。白领们涌进梧桐街，午饭和下班两波人流让临街的店铺重新热闹起来。报刊亭、照相馆、面包房这类做办公客的生意，机会来了。',
        choices:[{choice:'ok', label:'抓住新客流', note:'写字楼适配的业态收入会明显上涨'}]
      });
}
