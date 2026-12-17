'use strict';

function walkersHTML(){
  const st=streetLayout(),{month,year}=getDate(state.day);
  const colors=['#cf593c','#3d6f8e','#2f7a62','#b8862f','#7a5aa0','#b9533f'];
  const count=Math.min(30,Math.max(5,Math.round(totalFootTraffic()/115)));
  const crowds=streetBuildings().filter(id=>BUILDINGS[id].traffic);
  const wet=month>=6 && month<=8 && state.day%5<2;
  const pos=slot=>(slot-.5)*100/st.size;
  const road=st.roadY,vertical=st.roadX,outer=st.beltRoad;
  // 主路两侧走行人，联络路通车后有独立支路车辆和人流。
  const sprites=series(count,i=>{
    const north=i%4===1 || i%4===2, side=i%2?-0.30:0.30;
    const lane=pos((outer && i%5===0?outer:north?vertical:road)+side);
    const kind=wet && i%4===0?'umbrella':i%7===0?'runner':i%3===0?'shopper':'walker-default';
    const dur=(kind==='runner'?8:13)+i*5%9, delay=i*2.31%dur, rest=8+(13*i)%82;
    return `<span class="walker ${kind} p-${crowds[i%crowds.length]||'home'}${north?' north':''}${i%2?' rev':''}"
      style="--lane:${lane}%;--rest:${rest}%;--dur:${dur}s;animation-delay:-${delay.toFixed(2)}s;--pc:${colors[i%colors.length]}">
      <i class="w-head"></i><i class="w-torso"></i><i class="w-legs"></i></span>`;
  });
  const pair=linkRate(st.id)
    ?`<span class="bus-sprite" style="top:${pos(road)}%;--rest:60%">${pixelSVG(64,20,coach(0,0))}</span>`:'';
  const veh=(kind,art,lane,north,rev,delay,rest)=>`<span class="street-vehicle ${kind}${north?' north':''}${rev?' rev':''}" style="--lane:${pos(lane)}%;--rest:${rest}%;animation-delay:-${delay}s">${art}</span>`;
  return sprites+pair+
    veh('delivery-bike',bicycleArt(month),road+.20,false,false,3.2,31)+
    veh('commuter-bike',bicycleArt(month,true),vertical-.2,true,true,5.7,56)+
    veh('street-car',streetCarArt(year<1996?'#c4a25a':'#416d87'),road-.17,false,true,8.1,75)+
    (outer?veh('street-car',streetCarArt('#a65643'),outer-.15,true,false,3.8,73)+
      veh('commuter-bike',bicycleArt(month,true),outer+.18,false,false,6.7,47):'');
}
function walkersSignature(){
  const st=streetLayout(),d=getDate(state.day),wet=d.month>=6&&d.month<=8&&state.day%5<2;
  return [st.id,st.size,streetBuildings().join(),Math.round(totalFootTraffic()/115),linkRate(st.id),d.year,d.month,wet].join('|');
}
function blockPosition([x,y,w,h]){
  return `grid-column:${x}/span ${w};grid-row:${y}/span ${h}`;
}
function buildingName(id,slot){
  const key=slotBuilding(id,slot);
  return id===FIRST_STREET && slot==='A' && key==='office'?'新写字楼':BUILDINGS[key]?.name||'学校旧址';
}
function mapBuildingHTML(slot){
  const id=activeStreet(),st=streetLayout(id),key=slotBuilding(id,slot),b=BUILDINGS[key];
  const pos=blockPosition(st.blocks[slot]);
  const numbers=st.neighbors[slot].join('·');
  const work=state.streets[id].works[slot], level=facilityLevel(id,slot);
  if(!b) return `<button class="district construction" style="${pos}" data-action="open-building" data-building="plot">${CONSTRUCTION_SCENE}<b>学校旧址</b><span>施工剩 ${state.plot?.daysLeft||0} 天</span></button>`;
  return `<button class="district ${key}${st.blocks[slot][2]===2?' slim-site':''} ${slot==='U'||slot==='V'?'annex-plot belt-plot':slot==='X'||slot==='Y'?'annex-plot':''}" style="${pos};--tone:${b.tone}" data-style="${publicStyle(id,slot,key)}" data-action="open-building" data-slot="${slot}" data-building="${key}">
    ${sitePortrait(id,slot)}<b>${buildingName(id,slot)}${level?'<i class="facility-stars" aria-label="'+level+' 级">'+'★'.repeat(level)+'</i>':''}${work?' ✦':''}</b>
    <span>${b.safe?'巡逻 '+patrolChance(id,slot)+'%':dailyTraffic(id,slot)+' 人/日'}</span><small>邻 ${numbers} 号</small>
  </button>`;
}
function doorHTML(door){
  const shop=shopByDoor(door.id);
  const pos=blockPosition(streetLayout(door.street).blocks[door.id]);
  const info=SIZE_TYPES[door.size],name=door.number+'号'+info.name;
  const level={small:1,medium:2,large:4}[door.size];
  const belt=!!STREET_BELTS[door.street].blocks[door.id];
  const annex=belt||!!STREET_EXPANSION[door.street].blocks[door.id];
  if(!shop){
    const locked=state.level<level;
    return `<button aria-label="${name} ${locked?level+'级解锁':'开店'}" class="lot vacant ${belt?'belt-plot ':''}${annex?'annex-plot ':''}${locked?'locked':''}" style="${pos}" data-action="open-build" data-door="${door.id}">
      <span class="lot-id">${name}</span>${locked?lockIcon():''}<b>${locked?level+' 级解锁':'＋ 开店'}</b>
      <small>租 ${money(rentOf({doorId:door.id,size:door.size,rented:true}))}/月</small></button>`;
  }
  const b=bizOf(shop),si=staffInfo(shop);
  const quote=quoteContext(shop),crowd=quote.network.competition;
  const issue=!si.specialOk?'缺'+b.special:!si.full?'缺'+(si.slots-si.count)+'人':'';
  const rank=craftRank(shop);
  const signal=issue||(crowd>=16?'竞争 −'+crowd+'%':'');
  const daily=dayQuote(shop,state.day,quote).daily;
  const short=daily<10000?'¥'+daily:'¥'+(daily/10000).toFixed(1)+'万';
  const title=door.number+'号 · '+b.name;
  return `<button class="lot trading${belt?' belt-plot':''}${annex?' annex-plot':''}${door.size==='large'?' large':''}${isFlagship(shop)?' flagship':''}${dualMaster(shop)?' master':''}" data-style="${storeStyle(shop)}" data-action="open-shop" data-id="${shop.id}" data-shop-biz="${b.id}" style="${pos};--tone:${b.color};--trim:${FACADES[storeStyle(shop)].trim};--wall:${FACADES[storeStyle(shop)].wall}" aria-label="${title} 每天 ${money(daily)} ${signal} ${FACADES[storeStyle(shop)].name} 专线 ${rank} 点">
    <span class="lot-id"><span>${door.number}号 · </span>${b.name}</span>
    <span class="shopfront">${storefront(shop)}</span>
    <b><span class="long-take">${shortMoney(daily)}/日</span><span class="short-take">${short}</span></b>
    <small class="${signal?'attention':''}">${signal||'繁荣 '+Math.round(shop.prosperity)}<span>${rank?' · '+rank+'点':''}</span></small>
  </button>`;
}
function mapHeadHTML(){
  const id=activeStreet(),st=streetLayout(id);
  const f=fameTierFor(streetFame());
  return `<div class="map-title-wrap"><h2>${st.name}<span class="count-pill">${streetShops().length}/${st.doors.length} 在营</span></h2>
    <span class="map-sub">${st.size}×${st.size} · ${f.name} · 客流 ${fmt(totalFootTraffic())} 人</span></div>
    <div class="map-legend"><div class="today-box"><span>本街上日</span><b>${shortMoney(state.streets[id].todayRevenue)}</b></div>
    <button class="btn tiny cream" data-action="zoom" aria-label="切换地图大小">${state.ui.zoom?'缩小':'放大'}</button>
    <button class="btn tiny teal" data-action="renewals">翻新</button>
    <button class="btn tiny cream" data-action="next-vacancy">找空铺</button>
    <button class="btn tiny ${state.streets[id].expanded?'cream':'gold'}" data-action="street-expansion" data-street="${id}">${state.streets[id].expanded?'扩建区':'扩建'}</button>
    <button class="btn tiny" data-action="city">城市地图</button></div>`;
}
function mapGridHTML(){
  const st=streetLayout();
  const roads=series(st.size**2,n=>{
    const x=n%st.size+1,y=Math.floor(n/st.size)+1;
    const vertical=x===st.roadX||x===st.beltRoad,horizontal=y===st.roadY||y===st.beltRoad;
    if(!vertical&&!horizontal) return '';
    const cls=vertical&&horizontal?'junction':vertical?'vertical':'horizontal';
    const belt=x===st.beltRoad||y===st.beltRoad;
    return `<div aria-hidden="true" class="road ${cls}${belt?' belt-road':''}" style="${blockPosition([x,y,1,1])}"></div>`;
  });
  return roads+Object.keys(st.slots).map(mapBuildingHTML).join('')+st.doors.map(doorHTML).join('');
}
function openBuildingInfo(key,slot){
  const id=activeStreet(),st=streetLayout(id);
  if(key==='plot'){
    openModal(panelHead('学校旧址 · 施工中','还有 '+state.plot.daysLeft+' 天落成')+
      '<div class="info-banner">学生客源已移出本街，1、2 号铺暂时失去紧邻加成。新楼竣工后，两间铺面将迎来办公客群。可提前转行做打字复印或商务快印。</div>');
    return;
  }
  if(!st.slots[slot]||key!==slotBuilding(id,slot)) return;
  const b=BUILDINGS[key],name=buildingName(id,slot), f=facilityPlan(id,slot);
  const fit=Object.values(BIZ).filter(x=>x.adapt[key]).sort((a,c)=>c.adapt[key]-a.adapt[key]);
  const works=state.streets[id].works[slot];
  const plans=WORKS[key].map(([title,mode],i)=>{
    const p=workPlan(id,slot,i);
    const chosen=works?.index===i;
    return `<div class="path-card ${chosen?'picked':''}"><h4>${title} ${chosen?'· '+works.level+' 级':''}</h4>
      <p>每级 ${workDescription(mode)}，本街知名度 +12。</p>
      <button class="btn tiny ${chosen?'green':'teal'}" data-action="work" data-slot="${slot}" data-index="${i}" ${p.reason?'disabled':''}>
      ${p.reason||('升至 '+p.level+' 级 · '+money(p.cost))}</button></div>`;
  }).join('');
  const adj=st.doors.filter(d=>DOOR_SLOT[d.id]===slot).map(d=>{
    const shop=shopByDoor(d.id);
    const action=shop ? 'data-action="open-shop" data-id="'+shop.id+'"' : 'data-action="open-build" data-door="'+d.id+'"';
    return `<button class="store-line" ${action}><b>${d.name} · ${SIZE_TYPES[d.size].name}</b>
      <span>${shop?bizOf(shop).name+' · 繁荣 '+Math.round(shop.prosperity):'空铺'} ›</span></button>`;
  }).join('');
  openModal(panelHead(name,st.name+' · '+b.group+' · 资金 '+money(state.cash))+
    `<div class="source-view">${sitePortrait(id,slot)}<div><b>${b.safe?'联防巡逻 · '+patrolChance(id,slot)+'% 概率提前化解纠纷':'今日客流 '+dailyTraffic(id,slot)+' 人 · 消费力 ×'+b.consume}</b>
      <p>${b.safe?'巡逻队有机会在纠纷发生前赶到。巡逻概率最高 98%。':b.desc}</p>基础人流 ${b.traffic} · 建筑繁荣 ${b.bpros}</div></div>
      ${lookShortcut(renewalTarget(id,slot))}
      <div class="section-title">设施升级 · 独立于共建</div>
      <div class="upgrade-row"><div class="upgrade-info"><b>${FACILITY_STAGES[f.now]} · Lv.${f.now}/3</b><span>${facilityBenefit(key)}${key==='school'?'。学校搬迁返还一半设施投入':''}</span></div>
      <button class="btn teal" data-action="facility" data-slot="${slot}" ${f.reason?'disabled':''}>${f.reason||('升至 '+FACILITY_STAGES[f.next]+' · '+money(f.cost))}</button></div>
      <div class="section-title">街坊共建 · 二选一</div>
      <div class="path-grid">${plans}</div>
      <p class="muted">同一地块仅能选一项，共 3 级。升 2、3 级需本街运营 2、3 家店。${key==='school'?'如遇搬迁，项目终止并退还一半投入。':''}</p>
      <div class="section-title">相邻门面</div>${adj}
      <div class="section-title">适配业态</div><div class="breakdown">${fit.map(x=>`<span>${x.name} ×${x.adapt[key]}</span>`).join('')||'治安设施不提供客流。'}</div>
      <div class="modal-note">有紧邻加成时，环境指数额外增加 0.12 × 适配倍率。</div>`);
}
function workConfirm(slot,index){
  const id=activeStreet(),p=workPlan(id,slot,index);
  if(!p||p.reason) return;
  openModal(panelHead('共建「'+p.name+'」',STREETS[id].name+' · '+buildingName(id,slot))+`
    <div class="info-banner">投入 ${money(p.cost)}，剩余 ${money(state.cash-p.cost)}。每级${workDescription(p.mode)}，本街知名度 +12。${p.level===1?'选定后无法改建另一方案。':''}${p.building==='school'?'学校搬迁将退回一半投入。':''}</div>
    <div class="confirm-actions"><button class="btn green" data-action="do-work" data-slot="${slot}" data-index="${index}">确认共建</button>
    <button class="btn cream" data-action="open-building" data-building="${p.building}" data-slot="${slot}">返回</button></div>`);
}
const CITY_PINS={wutong:[18,76,'school'],station:[81,24,'rail'],mill:[18,24,'factory'],wharf:[75,79,'ferry'],plaza:[48,48,'office'],academy:[49,15,'college'],west:[48,81,'bank']};
function openCity(id=activeStreet()){
  if(!Object.hasOwn(STREETS,id)) return;
  const street=streetLayout(id);
  if(!street) return;
  const open=state.streets[id];
  const lock=state.level<street.level ? '老板 '+street.level+' 级开放':state.cash<street.cost?'资金不足':'';
  const pins=STREET_IDS.map(k=>{
    const [x,y,landmark]=CITY_PINS[k],st=streetLayout(k);
    const source=k===FIRST_STREET?(slotBuilding(k,'A')||'home'):landmark;
    return `<button data-action="city" data-street="${k}" class="city-pin ${k===id?'picked':''}" style="left:${x}%;top:${y}%">${state.streets[k] && slotBuilding(k,'A')?sitePortrait(k,'A'):SCENES[source]}
      <b>${st.name}</b><small>${state.streets[k]?streetShops(k).length+'/'+st.doors.length+' 店':st.level+' 级'}</small></button>`;
  }).join('');
  let routes='';
  if(state.link?.until>state.day){
    const l=state.link;
    routes=`<div class="effect-item">${STREETS[l.a].name} +${linkRate(l.a)}% ↔ ${STREETS[l.b].name} +${linkRate(l.b)}% · 还剩 ${l.until-state.day} 天</div>`;
  }else if(open && streetShops(id).length){
    routes=streetKeys().filter(k=>k!==id && streetShops(k).length).map(k=>{
      const cost=linkCost(id,k);
      return `<button class="btn tiny cream" data-action="bus" data-a="${id}" data-b="${k}" ${cost>state.cash?'disabled':''}>${street.name} ↔ ${STREETS[k].name} · ${money(cost)}</button>`;
    }).join('');
  }
  const projects=state.level>=9?'<button class="btn tiny" data-action="monument">世纪工程 ›</button>':'';
  openModal(panelHead('城南交通图','共 '+STREET_IDS.length+' 街 · '+CITY_DOOR_COUNT+' 个门面 · 资金 '+money(state.cash))+
    `<div class="city-sheet"><div class="city-map">${cityPlan()}${pins}</div>
    <div class="city-detail" style="--accent:${street.color}">
      <div class="edition">${street.area}　${street.size} × ${street.size}　${street.doors.length} 铺</div>
      <h3>${street.name}</h3><p>${street.intro}</p>
      <div class="breakdown">${Object.keys(street.slots).map(k=>`<span>${buildingName(id,k)}</span>`).join('')}</div>
      <p>月租 ×${street.rent.toFixed(2)} · ${open?'知名度 '+streetFame(id):'入驻费 '+money(street.cost)}</p>
      ${open?`<button class="btn green wide" data-action="go-street" data-street="${id}">进入${street.name} ›</button><button class="btn cream wide" data-action="street-expansion" data-street="${id}">查看扩建区</button>`:
      `<button class="btn green wide" data-action="open-street" data-street="${id}" ${lock?'disabled':''}>${lock||'入驻 '+money(street.cost)}</button>`}
    </div></div>
    <div class="section-title">联营巴士 ${projects}</div>
    <div class="muted">两条营业街互送客流 60 天。双方流水各加 6%，对街每有一个行业再加 2%。同时只能开一条线。</div>
    <div class="modal-actions">${routes||'选择一条营业街，并在另一条街也开店，就能发车。'}</div>
    <div class="section-title">街道账本</div>
    ${streetKeys().map(k=>`<button class="store-line" data-action="go-street" data-street="${k}"><b>${STREETS[k].name} ›</b><span>上日 ${shortMoney(state.streets[k].todayRevenue)}</span><span>上月利润 ${state.streets[k].lastProfit==null?'—':shortMoney(state.streets[k].lastProfit)}</span></button>`).join('')}`);
}


function openExpansion(id=activeStreet()){
  if(!Object.hasOwn(STREET_EXPANSION,id)) return;
  const p=expansionPlan(id),street=STREETS[id],done=state.streets[id]?.expanded;
  const sources=p.sources.map(k=>BUILDINGS[k]),belt=beltPlan(id);
  openModal(panelHead(p.name,street.name+' · '+(done?'扩建完成':'街区开发计划'))+
    `<div class="info-banner">地图 ${street.size}×${street.size} → ${p.size}×${p.size}。向东、向南增设 ${p.doors.length} 间可经营门面，不移动旧铺；新增 2 处可升级的固定设施。</div>
    <div class="path-grid">${sources.map(b=>`<div class="path-card"><h4>${b.icon} ${b.name}</h4><p>${b.group} · 基础客流 ${b.traffic} 人/日</p><p>${b.safe?'巡逻队有机会在纠纷发生前赶到。巡逻概率最高 98%。':b.desc}</p></div>`).join('')}</div>
    <p class="muted">条件：老板 ${p.level} 级、本街至少 ${p.shops} 家在营店。开发费 ${money(p.fee)}；当前资金 ${money(state.cash)}。开发后可能触发该街区独有的突发事件。</p>
    <div class="confirm-actions">${done?`<button class="btn green" data-action="focus-expansion" data-street="${id}">定位新地块</button>`:
      `<button class="btn green" data-action="do-expand" data-street="${id}" ${p.reason?'disabled':''}>${p.reason||('确认开发 · '+money(p.fee))}</button>`}
      <button class="btn cream" data-action="city" data-street="${id}">查看城市地图</button></div>
    <div class="section-title">二期 · 东南联络路</div>
    <div class="info-banner">${p.size}×${p.size} → ${belt.size}×${belt.size}；新增东、南两条道路、${belt.doors.length} 间门面及${Object.values(belt.slots).map(k=>BUILDINGS[k].name).join('、')}。不移动一期建筑。</div>
    <p class="muted">一期完工 · 老板 ${belt.level} 级 · 本街 ${belt.shops} 家店 · ${money(belt.fee)}</p>
    <button class="btn teal" data-action="${state.streets[id]?.belt?'focus-belt':'do-belt'}" data-street="${id}" ${belt.reason&&!state.streets[id]?.belt?'disabled':''}>${state.streets[id]?.belt?'定位联络路':belt.reason||'确认二期建设'}</button>`);
}
function facilityBenefit(key){
  return BUILDINGS[key].safe?'每级巡逻提前化解纠纷概率 +10 个百分点，本街知名度 +8':
    '每级基础客流 +9%，紧邻适配系数 +0.025，本街知名度 +8';
}
function confirmFacility(slot){
  const id=activeStreet(),p=facilityPlan(id,slot);
  if(!p || p.reason) return;
  openModal(panelHead(buildingName(id,slot)+' · '+FACILITY_STAGES[p.next],STREETS[id].name)+
    `<div class="info-banner">${facilityBenefit(p.building)}。投入 ${money(p.cost)}，余 ${money(state.cash-p.cost)}。</div>
    <div class="confirm-actions"><button class="btn green" data-action="do-facility" data-slot="${slot}">确认升级</button>
    <button class="btn cream" data-action="open-building" data-building="${p.building}" data-slot="${slot}">返回</button></div>`);
}

// 大图只在确实需要滑动时显示定位条。可视框跟随真实滚动区域。
function mapNavigator(){
  if(!state.ui.zoom && !state.streets[activeStreet()].expanded) return '';
  const st=streetLayout();
  const x=(st.roadX-.5)*100/st.size,y=(st.roadY-.5)*100/st.size;
  const corners=[['0','0','↖ 西北'],['1','0','东北 ↗'],['0','1','↙ 西南'],['1','1','东南 ↘']];
  return `<nav id="map-nav" data-scale="${state.ui.zoom?2:1}" aria-label="街区快速定位" hidden>
    <button class="pan-view" data-action="pan" data-x=".5" data-y=".5" aria-label="回到街区中心" style="--rx:${x}%;--ry:${y}%">
      <i id="view-window"></i></button>
    ${corners.map(([x,y,label])=>`<button class="pan-go" data-action="pan" data-x="${x}" data-y="${y}">${label}</button>`).join('')}
  </nav>`;
}
