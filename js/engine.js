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
function getDate(day){
  const m = Math.floor(day/30);
  const year = 1992 + Math.floor((m+2)/12);
  const month = ((m+2)%12)+1;
  const d = (day%30)+1;
  return {year, month, day:d, str:year+'年'+month+'月'+d+'日'};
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
    version:2, day:0, cash:25000, speed:1, paused:true, level:1,
    cumProfit:0, totalRevenue:0, todayRevenue:0, monthRevenue:0,
    shops:[], nextShopId:1,
    buildingIds:['school','home','office','police'],
    plot:null,
    npcs:{principal:{favor:0,lastGiftDay:-99}, director:{favor:0,lastGiftDay:-99}},
    candidates:makeCandidates(4),
    effects:[], flags:{}, eventLog:[], monthly:[],
    nextRandomDay:45, fameBuff:0, selectedShopId:null,
    closedCosts:0, ledgerVersion:1, ui:{tab:'report'}
  };
}
function save(){
  try{ localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }catch(e){}
}
/* 兼容旧版原型存档：补齐字段、过滤已废弃数据 */
function normalizeState(s){
  if(!s || typeof s !== 'object' || !Array.isArray(s.shops)) return null;
  const fresh = newState();
  s.version = 2;
  s.closedCosts = Number(s.closedCosts) || 0;
  // 旧版已在进入当天时记账，跳过一次以避免重复入账。
  if(!s.ledgerVersion){
    s.ledgerVersion = 1;
    s.dayBooked = s.day > 0;
    if(s.day >= 30) s.shops.forEach(sh=>{
      if(!sh) return;
      sh.monthRevenue = 0;
      sh.partialLedger = true;
    });
  }
  s.day = Number.isFinite(s.day) ? s.day : 0;
  s.cash = Number.isFinite(s.cash) ? s.cash : fresh.cash;
  s.speed = (s.speed===2 || s.speed===4) ? s.speed : 1;
  s.paused = typeof s.paused === 'boolean' ? s.paused : true;
  s.level = Math.max(1, Math.min(5, Number(s.level) || 1));
  s.cumProfit = Number(s.cumProfit) || 0;
  s.totalRevenue = Number(s.totalRevenue) || 0;
  s.todayRevenue = Number(s.todayRevenue) || 0;
  s.monthRevenue = Number(s.monthRevenue) || 0;
  s.nextShopId = Number(s.nextShopId) || (s.shops.length + 1);
  s.buildingIds = Array.isArray(s.buildingIds) ? s.buildingIds.filter(id=>BUILDINGS[id]) : fresh.buildingIds.slice();
  s.plot = s.plot && s.plot.next ? s.plot : null;
  s.flags = (s.flags && typeof s.flags === 'object') ? s.flags : {};
  s.effects = Array.isArray(s.effects) ? s.effects : [];
  s.eventLog = Array.isArray(s.eventLog) ? s.eventLog : [];
  s.monthly = Array.isArray(s.monthly) ? s.monthly : [];
  s.nextRandomDay = Number(s.nextRandomDay) || 45;
  s.fameBuff = Number(s.fameBuff) || 0;
  s.selectedShopId = s.selectedShopId || null;
  s.ui = (s.ui && typeof s.ui === 'object') ? s.ui : {tab:'npcs'};
  if(!s.ui.tab) s.ui.tab = 'npcs';
  s.npcs = s.npcs || {};
  for(const key of ['principal','director']){
    if(!s.npcs[key]) s.npcs[key] = {favor:0, lastGiftDay:-99};
    if(!Number.isFinite(s.npcs[key].favor)) s.npcs[key].favor = 0;
    if(!Number.isFinite(s.npcs[key].lastGiftDay)) s.npcs[key].lastGiftDay = -99;
  }
  s.candidates = Array.isArray(s.candidates) ? s.candidates.filter(c=>c && ROLE_BASE[c.role]) : [];
  if(!s.candidates.length) s.candidates = makeCandidates(4);
  s.shops = s.shops.filter(sh=>sh && BIZ[sh.bizId] && doorById(sh.doorId)).map(sh=>{
    sh.hard = Math.max(0, Math.min(3, Number(sh.hard) || 0));
    sh.equip = Math.max(0, Math.min(2, Number(sh.equip) || 0));
    sh.prosperity = Number.isFinite(sh.prosperity) ? sh.prosperity : BIZ[sh.bizId].basePros;
    sh.repBonus = Number(sh.repBonus) || 0;
    sh.monthRevenue = Number(sh.monthRevenue) || 0;
    sh.staff = Array.isArray(sh.staff) ? sh.staff.filter(st=>st && st.name).map(st=>{
      st.role = ROLE_BASE[st.role] ? st.role : '店员';
      st.service = Number(st.service) || 70;
      st.salary = Number(st.salary) || round50(ROLE_BASE[st.role]*1.1);
      return st;
    }) : [];
    sh.rented = sh.rented !== false;
    return sh;
  });
  return s;
}
function load(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(raw){
      const s = normalizeState(JSON.parse(raw));
      if(s) return s;
    }
    const legacy = localStorage.getItem(LEGACY_SAVE_KEY);
    if(legacy){
      const s = normalizeState(JSON.parse(legacy));
      if(s){
        try{ localStorage.setItem(SAVE_KEY, JSON.stringify(s)); }catch(e){}
        return s;
      }
    }
  }catch(e){}
  return null;
}

/* ============================================================
   计算
   ============================================================ */
function bizOf(shop){ return BIZ[shop.bizId]; }
function doorById(id){ return DOORS.find(d=>d.id===id); }
function shopByDoor(id){ return state.shops.find(s=>s.doorId===id); }
function findShop(id){ return state.shops.find(s=>s.id===id); }

function fameTierFor(pts){
  let idx=0;
  for(let i=0;i<FAME_TIERS.length;i++){ if(pts>=FAME_TIERS[i].min) idx=i; }
  const t = FAME_TIERS[idx];
  const next = FAME_TIERS[idx+1] ? FAME_TIERS[idx+1].min : null;
  return {idx, name:t.name, bonus:t.bonus, min:t.min, next};
}
function famePoints(buildings=state.buildingIds, shops=state.shops){
  let pts = state.fameBuff || 0;
  for(const s of shops){
    const w = s.size==='small' ? 1 : (s.size==='medium' ? 1.5 : 2.5);
    pts += Math.max(0, s.prosperity) * w;
  }
  for(const id of buildings){ pts += BUILDINGS[id].bpros * 0.5; }
  return Math.max(0, Math.round(pts));
}
const GOALS = [
  null, null,
  {shops:2, fame:100, profit:20000},
  {shops:3, fame:400, profit:80000},
  {shops:5, fame:800, profit:250000},
  {shops:6, fame:1200, profit:800000}
];
function eligibleLevel(){
  const f = famePoints();
  return GOALS.reduce((lv,g,i)=>g && state.shops.length>=g.shops &&
    f>=g.fame && state.cumProfit>=g.profit ? i : lv, 1);
}
function npcFavorName(v){
  if(v>=80) return '盟友';
  if(v>=50) return '朋友';
  if(v>=20) return '熟识';
  return '陌生';
}
function rentOf(shop){
  if(!shop.rented) return 0;
  let r = SIZE_TYPES[shop.size].rent;
  if(state.npcs.director.favor>=80) r = Math.round(r*0.9);
  return r;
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
function schoolSlotState(){
  if(state.buildingIds.indexOf('school')!==-1) return 'school';
  if(state.plot) return 'plot';
  if(state.flags.officeBuilt) return 'office';
  return 'empty';
}
function adjacentBuildingId(doorId, buildings=state.buildingIds){
  const slot = DOOR_SLOT[doorId];
  if(slot==='slotA'){
    if(buildings.includes('school')) return 'school';
    return buildings.filter(id=>id==='office').length>1 ? 'office' : null;
  }
  return buildings.includes(slot) ? slot : null;
}
function adjacencyBonus(shop, buildings){
  const rate = bizOf(shop).adapt[adjacentBuildingId(shop.doorId, buildings)];
  return rate ? 0.12 * rate : 0;
}
function totalFootTraffic(){
  let t = 150;
  for(const id of state.buildingIds) t += BUILDINGS[id].traffic;
  return t;
}
function envIndex(shop, buildings=state.buildingIds){
  const b = bizOf(shop);
  let total = 0;
  for(const id of buildings){
    const bd = BUILDINGS[id];
    const ad = b.adapt[id];
    if(ad) total += bd.traffic * ad * bd.consume;
  }
  return Math.max(0.15, total/1000 + adjacencyBonus(shop, buildings));
}
function activeEffects(){
  return (state.effects||[]).filter(e=>e.untilDay > state.day);
}
function eventMult(shop){
  let m = 1;
  for(const e of activeEffects()){
    if(!e.biz || e.biz.indexOf(shop.bizId)!==-1) m *= e.mult;
  }
  return m;
}
function serviceBonusOf(shop){
  if(!shop.staff.length) return 0;
  const avg = shop.staff.reduce((a,x)=>a+x.service,0)/shop.staff.length;
  return Math.min(15, Math.round(avg*0.15));
}
function prosperityTarget(shop){
  const b = bizOf(shop);
  const base = b.basePros + HARD[shop.hard||0].bonus + EQUIP[shop.equip||0].bonus;
  return Math.max(0, Math.min(100, base + (shop.rented ? 0 : 2) + serviceBonusOf(shop) + (shop.repBonus||0)));
}
function predictedDaily(shop, buildings=state.buildingIds, shops=state.shops){
  const b = bizOf(shop);
  const env = envIndex(shop, buildings);
  const prosF = 0.5 + Math.max(0, Math.min(100, shop.prosperity))/100;
  const fameF = 1 + fameTierFor(famePoints(buildings, shops)).bonus;
  const hardF = HARD[shop.hard||0].price;
  const equipF = 1 + EQUIP[shop.equip||0].conv;
  const si = staffInfo(shop);
  const schoolBonus = (b.adapt.school && buildings.indexOf('school')!==-1 && state.npcs.principal.favor>=50) ? 1.08 : 1;
  const ev = eventMult(shop);
  const raw = b.traffic * b.conv * b.price * env * prosF * fameF * hardF * equipF * ev * si.f * ((b.special && si.specialOk)?1.1:1) * schoolBonus;
  return Math.max(0, Math.round(raw));
}
function monthlyCostEstimate(shop){
  const b = bizOf(shop);
  const wages = shop.staff.reduce((a,x)=>a+x.salary,0);
  const util = Math.round(b.build*0.01);
  const maint = Math.round(b.build*EQUIP[shop.equip||0].maint);
  return rentOf(shop) + wages + util + maint;
}
// 试算时同时替换门面与周边建筑，避免遗漏跨档加成，不写入存档。
function forecast(shop){
  const shops = state.shops.filter(s=>s.doorId!==shop.doorId).concat(shop);
  const daily = predictedDaily(shop, state.buildingIds, shops);
  const cost = monthlyCostEstimate(shop);
  const result = {daily, cost, profit:daily*30-cost};
  if((state.flags.rumor && !state.flags.schoolMoved) || state.plot){
    const site = state.buildingIds.filter(id=>id!=='school');
    result.site = predictedDaily(shop, site, shops);
    result.office = predictedDaily(shop, [...site,'office'], shops);
  }
  return result;
}
function businessPlan(door, biz, old){
  const shop = old
    ? {...old, bizId:biz.id, equip:0, repBonus:0, prosperity:biz.basePros}
    : {doorId:door.id, size:door.size, bizId:biz.id, rented:true, hard:0, equip:0,
       prosperity:biz.basePros, repBonus:0, staff:[{role:'店员',service:70,salary:600}], monthRevenue:0};
  return {biz, shop, ...forecast(shop)};
}
function logEvent(type, text){
  state.eventLog.push({day:state.day, date:getDate(state.day).str, type, text});
  if(state.eventLog.length>60) state.eventLog = state.eventLog.slice(-60);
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
function makeGenericStaff(role){
  const service = 72;
  const salary = round50(ROLE_BASE[role]*1.1);
  return {name:randName(), role, service, salary};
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
  for(const s of state.shops){
    const rev = predictedDaily(s);
    s.monthRevenue = (s.monthRevenue||0) + rev;
    total += rev;
  }
  state.todayRevenue = total;
  state.monthRevenue += total;
  state.cash += total;
  state.totalRevenue += total;
}

function settleMonth(){
  const endedDay = state.day - 1;
  const mIdx = Math.floor(endedDay/30);
  const ml = monthLabelFromIndex(mIdx);
  let exp = state.closedCosts;
  state.closedCosts = 0;
  for(const s of state.shops){
    const cost = monthlyCostEstimate(s);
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
  if(state.day % 30 === 0) settleMonth();
  checkScheduled();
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
}

function maybeRandomEvent(){
  if(state.day < state.nextRandomDay) return;
  if(state.day >= MOVE_DAY-6 && state.day <= MOVE_DAY+3) return;
  if(state.day >= MOVE_DAY+OFFICE_DELAY-4 && state.day <= MOVE_DAY+OFFICE_DELAY+4) return;
  const pool = ['inspection','typhoon','fad','dispute'].filter(x=>x!==state.flags.lastRandom);
  const id = pool[randInt(0,pool.length-1)];
  state.flags.lastRandom = id;
  state.nextRandomDay = state.day + 44 + randInt(0,18);
  if(id==='inspection') presentInspection();
  else if(id==='typhoon') presentTyphoon();
  else if(id==='fad') presentFad();
  else presentDispute();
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
  const canPrep = state.cash>=200;
  presentEvent({
    id:'typhoon', icon:'🌀', kicker:'突发状况',
    title:'台风要来了',
    body:'气象台挂起台风预警，街上的招牌哐当作响，行人都缩着脖子往家赶。今晚这场台风来者不善。',
    choices:[
      {choice:'prep', label:'提前加固门窗、收好招牌（-¥200）', note:canPrep?'花小钱免大损失，安稳过夜':'资金不足，拿不出加固费', disabled:!canPrep},
      {choice:'ignore', label:'不管它，照常营业', note:'60% 概率损失 ¥500~¥1,500，随机一家店繁荣 -8'}
    ]
  });
}

function presentFad(saved){
  pendingFad = saved || RANDOM_FADS[randInt(0,RANDOM_FADS.length-1)];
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

function presentDispute(){
  const canGuard = state.cash>=300;
  presentEvent({
    id:'dispute', icon:'🚨', kicker:'突发状况',
    title:'有人在店门口闹事',
    body:'几个醉汉在门口吵起来，围观的人堵住了半条街，客人都不敢进门。再不管管，今晚的生意就黄了。',
    choices:[
      {choice:'guard', label:'请派出所来巡防（-¥300）', note:canGuard?'民警很快到场，事情平息':'资金不足', disabled:!canGuard},
      {choice:'ignore', label:'自认倒霉，等他们散', note:'损失 ¥300~¥800，随机一家店繁荣 -8'}
    ]
  });
}

function presentEvent(evt){
  pendingEvent = evt;
  state.decision = {id:evt.id, fad:RANDOM_FADS.indexOf(pendingFad)};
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
  if(!evt) return;
  pendingEvent = null;
  delete state.decision;
  if(evt.id === 'inspection'){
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
      if(state.cash>=200){ state.cash-=200; logEvent('事件','台风夜稳住了，花了 ¥200 加固门窗。'); toast('加固及时，安稳过夜','ok'); }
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
      if(state.cash>=300){ state.cash-=300; logEvent('事件','请派出所民警来巡防，门口很快恢复了秩序。'); toast('民警到场，事情平息了','ok'); }
    } else if(choice === 'ignore'){
      const loss = randInt(300,800);
      state.cash -= loss;
      const n = hurtRandomShop(8);
      logEvent('事件','门口闹事没人管，损失 ¥' + fmt(loss) + (n?'，'+n+'的繁荣度 -8':'') + '。');
      toast('闹事造成损失 ¥' + fmt(loss),'warn');
    }
  } else if(evt.id === 'rumor'){
    logEvent('事件','街坊传闻：学校可能要搬。');
  } else if(evt.id === 'school_move'){
    toast('学校已经搬走，靠学生客流的店要尽快转型','warn');
  } else if(evt.id === 'office_open'){
    toast('写字楼落成，办公客的生意要来了','ok');
  }
  closeModal();
  save();
  render();
}

function restoreDecision(){
  const d = state.decision;
  if(!d) return;
  switch(d.id){
    case 'inspection': return presentInspection();
    case 'typhoon': return presentTyphoon();
    case 'dispute': return presentDispute();
    case 'fad': return presentFad(RANDOM_FADS[d.fad]);
    case 'rumor': return presentRumor();
    case 'school_move':
    case 'office_open': return presentStreetChange(d.id);
  }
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
