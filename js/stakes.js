'use strict';

/* 参股固定建筑：车站、医院、酒店、夜市、汽车城这类地标产权归市里，只拿出最多 49% 的收益权招股。
   分红跟着这栋楼的真实客流走，设施升级、街坊共建都会抬高它。只进现金，不算店铺利润。 */
const STAKE_MAX=49, STAKE_STEPS=[10,25,49], STAKE_VALUE=450, STAKE_RATE=.055, STAKE_SELL=.95, STAKE_BACK=1.1;
const PUBLIC_OWNED=new Set(['rail','bus','ferry','market','terminal','bridge','clinic','hospital','post','telecom','depot','exhibition','conference','college','campus','museum','theater','cinema','stadium','sportpark','venue','logistics',
  'hotel','grandhotel','nightmarket','autocity','bazaar','mall','foodcourt','hyper','outlet','funfair','bookcity','techpark','ecommerce','creative','express','fish','yards','canteen','bank','office','hub']);
function newShares(){ return {lots:{},earned:0,spent:0,last:0}; }
const shareKey=(id,slot)=>id+':'+slot;
function readShares(raw,s){
  const out=newShares();
  if(!raw||typeof raw!=='object') return out;
  for(const k of ['earned','spent','last']) out[k]=Math.max(0,numberOr(raw[k]));
  for(const [key,o] of Object.entries(raw.lots||{})){
    const [id,slot]=key.split(':');
    if(!o||!PUBLIC_OWNED.has(o.building)||!s.streets[id]||!Object.hasOwn(streetLayout(id,s.streets[id]).slots,slot)) continue;
    out.lots[key]={building:o.building,pct:bounded(o.pct,1,STAKE_MAX),paid:Math.max(0,numberOr(o.paid)),earned:Math.max(0,numberOr(o.earned))};
  }
  return out;
}
const shareOf=(id,slot)=>state.shares.lots[shareKey(id,slot)];
const heldPct=(id,slot)=>{ const o=shareOf(id,slot);return o?.building===slotBuilding(id,slot)?o.pct:0; };
// 整栋楼的估值与月收益，1% 就是百分之一。
function publicValue(id,slot){ const b=BUILDINGS[slotBuilding(id,slot)];return Math.round(b.traffic*b.consume*STREETS[id].rent*STAKE_VALUE*(houseIndex()/100)**.4); }
function publicYield(id,slot){
  const b=BUILDINGS[slotBuilding(id,slot)];let sum=0;
  for(let i=0;i<10;i++) sum+=dailyTraffic(id,slot,Math.max(0,state.day-i*3));
  return sum/10*b.consume*STREETS[id].rent*STAKE_VALUE*STAKE_RATE*(houseIndex()/100)**.4;
}
function sharePlan(id,slot,pct){
  const st=state.streets[id],key=st&&slotBuilding(id,slot);
  if(!PUBLIC_OWNED.has(key)||!Number.isInteger(pct)||pct<1||pct>STAKE_MAX) return null;
  const now=heldPct(id,slot),add=pct-now,cost=round50(publicValue(id,slot)*Math.max(0,add)/100);
  return {now,add,cost,gain:Math.round(publicYield(id,slot)*add/100),reason:add<=0?'已持有 '+now+'%':state.level<Math.max(3,STREETS[id].level)?Math.max(3,STREETS[id].level)+' 级开放':state.cash<cost?'资金不足':''};
}
function buyShare(id,slot,pct){
  redeemShares();
  const p=sharePlan(id,slot,pct);
  if(!p||p.reason) return false;
  const lots=state.shares.lots,key=shareKey(id,slot),building=slotBuilding(id,slot);
  const o=lots[key]||={building,pct:0,paid:0,earned:0};
  state.cash-=p.cost;state.shares.spent+=p.cost;o.paid+=p.cost;o.pct=pct;
  logEvent('参股',STREETS[id].name+'「'+buildingName(id,slot)+'」持股 '+pct+'%，投入 '+money(p.cost)+'。产权归市里。');
  return true;
}
function shareWorth(id,slot){ return round50(publicValue(id,slot)*heldPct(id,slot)/100*STAKE_SELL); }
function sellShare(id,slot){
  if(!heldPct(id,slot)) return false;
  const sum=shareWorth(id,slot);
  state.cash+=sum;state.shares.earned+=sum;delete state.shares.lots[shareKey(id,slot)];
  logEvent('参股','退回'+STREETS[id].name+'「'+buildingName(id,slot)+'」的股份，收回 '+money(sum)+'。');
  return true;
}
// 地标改建成别的，市里按投入加一成赎回。
function redeemShares(){
  for(const [key,o] of Object.entries(state.shares.lots)){
    const [id,slot]=key.split(':');
    if(slotBuilding(id,slot)===o.building) continue;
    const back=round50(o.paid*STAKE_BACK);
    state.cash+=back;state.shares.earned+=back;delete state.shares.lots[key];
    logEvent('参股',STREETS[id].name+BUILDINGS[o.building].name+'改建，市里按投入加一成赎回股份，到账 '+money(back)+'。');
  }
}
const shareIncome=()=>Object.entries(state.shares.lots).reduce((n,[key])=>{ const [id,slot]=key.split(':');return n+Math.round(publicYield(id,slot)*heldPct(id,slot)/100); },0);
function shareMonth(){
  redeemShares();
  let sum=0;
  for(const [key,o] of Object.entries(state.shares.lots)){
    const [id,slot]=key.split(':'),got=Math.round(publicYield(id,slot)*o.pct/100);
    o.earned+=got;sum+=got;
  }
  state.cash+=sum;state.shares.earned+=sum;state.shares.last=sum;
  if(sum) logEvent('参股','固定建筑本月分红 '+money(sum)+'。');
  return sum;
}
const shareSpots=scope=>(scope==='city'?Object.keys(state.streets):[activeStreet()]).flatMap(id=>Object.keys(streetLayout(id).slots).filter(slot=>PUBLIC_OWNED.has(slotBuilding(id,slot))).map(slot=>({id,slot})));
// 一键参股到 49%：最多动用一半现金，先买回本快的。
function shareBatch(scope){
  let left=state.cash/2;const rows=[];
  const list=shareSpots(scope).map(r=>({...r,p:sharePlan(r.id,r.slot,STAKE_MAX)})).filter(r=>r.p.add>0&&(!r.p.reason||r.p.reason==='资金不足')).sort((a,b)=>b.p.gain/b.p.cost-a.p.gain/a.p.cost);
  for(const r of list) if(r.p.cost<=left){ rows.push(r);left-=r.p.cost; }
  return {rows,cost:rows.reduce((n,r)=>n+r.p.cost,0),gain:rows.reduce((n,r)=>n+r.p.gain,0)};
}
function buyShareBatch(scope,cost){
  redeemShares();
  const p=shareBatch(scope);
  return !!p.rows.length&&p.cost===cost&&p.rows.every(r=>buyShare(r.id,r.slot,STAKE_MAX));
}
// 固定建筑面板里的一栏。
function shareHTML(id,slot){
  if(!PUBLIC_OWNED.has(slotBuilding(id,slot))) return '';
  const now=heldPct(id,slot),o=shareOf(id,slot);
  return `<div class="section-title">参股 · 产权归市里，最多 ${STAKE_MAX}%</div>
    <p class="muted">${now?`持股 ${now}%，每月分红约 ${money(Math.round(publicYield(id,slot)*now/100))}，已分红 ${money(o.earned)}。`:'整栋估值 '+money(publicValue(id,slot))+'。'}客流越旺分红越多，设施升级和共建也会抬高分红。${siteMoving(id,slot)?'以后改建，市里按投入加一成赎回。':''}</p>
    <div class="land-picks">${STAKE_STEPS.map(n=>{ const p=sharePlan(id,slot,n);return `<button class="land-pick ${now>=n?'on':''}" data-action="share-buy" data-street="${id}" data-slot="${slot}" data-value="${n}" data-cost="${p.cost}" ${p.reason?'disabled':''}><b>${now&&now<n?'加到':'持股'} ${n}%</b><small>${p.reason||money(p.cost)+'<br>每月约 +'+money(p.gain)}</small></button>`; }).join('')}</div>
    <div class="modal-actions">${now?`<button class="btn cream" data-action="share-sell" data-street="${id}" data-slot="${slot}">退股收回 ${money(shareWorth(id,slot))}</button>`:''}<button class="btn cream" data-action="shares">固定建筑参股 ›</button></div>`;
}
let shareScope='city';
function openShares(scope=shareScope){
  shareScope=scope;
  const z=state.shares,p=shareBatch(scope),list=shareSpots(scope).sort((a,b)=>heldPct(b.id,b.slot)-heldPct(a.id,a.slot));
  openModal(panelHead('固定建筑参股','资金 '+money(state.cash))+`<div class="info-banner">车站、医院、酒店、夜市、汽车城等的产权归市里，你最多持股 ${STAKE_MAX}%，按月分红。改建时按投入加一成赎回。</div>
    <div class="sum-grid"><div class="sum-cell"><span>累计投入</span><b>${money(z.spent)}</b></div><div class="sum-cell"><span>累计收回</span><b>${money(z.earned)}</b></div><div class="sum-cell"><span>本月底预计分红</span><b>${money(shareIncome())}</b></div><div class="sum-cell"><span>已参股</span><b>${Object.keys(z.lots).length} 处</b></div></div>
    <div class="land-picks two">${[['street',STREETS[activeStreet()].name],['city','全城']].map(([k,n])=>`<button class="land-pick ${scope===k?'on':''}" aria-pressed="${scope===k}" data-action="shares" data-scope="${k}"><b>${n}</b></button>`).join('')}</div>
    <button class="btn green wide" data-action="share-batch" data-scope="${scope}" data-cost="${p.cost}" ${p.rows.length?'':'disabled'}>${p.rows.length?`一键参股 ${p.rows.length} 处到 ${STAKE_MAX}% · ${money(p.cost)} · 每月约 +${money(p.gain)}`:'没有买得起的股份（最多动用一半资金）'}</button>
    <div class="section-title">可以参股的建筑</div>${list.map(({id,slot})=>{ const now=heldPct(id,slot);return `<button class="store-line" data-action="share-open" data-street="${id}" data-slot="${slot}"><b>${STREETS[id].name} · ${buildingName(id,slot)}</b><span>${now?'持股 '+now+'% · 月分红 '+shortMoney(Math.round(publicYield(id,slot)*now/100)):'每 1% '+money(round50(publicValue(id,slot)/100))} ›</span></button>`; }).join('')||'<p class="muted">这条街眼下没有招股的公共建筑，看看别的街。</p>'}`);
}
