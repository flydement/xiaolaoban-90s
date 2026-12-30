'use strict';

// 能走人的路：待建街坊旁的土路没有行人。长路分到更多人。
function busyRoads(id=activeStreet()){
  const {plan,south}=streetLayout(id),open=Object.keys(streetLayout(id).slots).map(slot=>blockBounds(plan,slot));
  return plan.roads.filter(([x,y,w,h,phase=0])=>phase>south?false:Math.min(w,h)>1 ||
    open.some(([a,b,c,d])=>x<=a+c && x+w>=a && y<=b+d && y+h>=b));
}
function blockPosition([x,y,w,h]){
  return `grid-column:${x}/span ${w};grid-row:${y}/span ${h}`;
}
function buildingName(id,slot){
  const key=slotBuilding(id,slot);
  if(slot==='W') return VILLAGES[id].estate;
  return id===FIRST_STREET && slot==='A' && key==='office'?'新写字楼':BUILDINGS[key]?.name||BUILDINGS[STREETS[id].slots[slot]].name+'旧址';
}
// 十格人头表：一格 60 人次，满格就是全城最旺的地标。
function gaugeHTML(people){
  const n=Math.max(1,Math.min(10,Math.round(people/60)));
  return `<i class="flow-gauge" style="--n:${n}" aria-hidden="true"></i>`;
}
function phaseClass(slot){
  if(slot==='W') return ' annex-plot village-plot';
  return PHASE_SLOTS.slice(2).some(p=>p.includes(slot))?' annex-plot belt-plot':PHASE_SLOTS[1].includes(slot)?' annex-plot':'';
}
function mapBuildingHTML(slot){
  const id=activeStreet(),st=streetLayout(id),key=slotBuilding(id,slot),b=BUILDINGS[key];
  const pos=blockPosition(st.blocks[slot]);
  const numbers=st.neighbors[slot].join('·');
  const work=state.streets[id].works[slot], level=facilityLevel(id,slot);
  if(!b){
    const plan=siteStatus(id,slot);
    return `<button class="district construction${phaseClass(slot)}" style="${pos}" data-action="open-building" data-slot="${slot}" data-building="plot">${CONSTRUCTION_SCENE}<b>${buildingName(id,slot)}</b><span>${plan?.to?BUILDINGS[plan.to].name+' · ':''}施工剩 ${plan?.days||0} 天</span></button>`;
  }
  return `<button class="district ${key}${phaseClass(slot)}" style="${pos};--tone:${b.tone}" data-style="${publicStyle(id,slot,key)}" data-action="open-building" data-slot="${slot}" data-building="${key}">
    ${sitePortrait(id,slot)}${siteFlagHTML(id,slot)}<b>${buildingName(id,slot)}${level?'<i class="facility-stars" aria-label="'+level+' 级">'+'★'.repeat(level)+'</i>':''}${work?' ✦':''}</b>
    <span>${b.safe?'巡逻 '+patrolChance(id,slot)+'%':dailyTraffic(id,slot)+' 人/日'}</span>${b.safe?'':gaugeHTML(dailyTraffic(id,slot))}<small>邻 ${numbers} 号</small>
  </button>`;
}
function doorHTML(door){
  const shop=shopByDoor(door.id);
  const pos=blockPosition(streetLayout(door.street).blocks[door.id]);
  const info=SIZE_TYPES[door.size],name=door.number+'号'+info.name;
  const level={small:1,medium:2,large:4}[door.size];
  const phase=phaseClass(DOOR_SLOT[door.id]);
  if(!shop){
    const locked=state.level<level;
    return `<button aria-label="${name} ${locked?level+'级解锁':'开店'}" class="lot vacant${phase}${locked?' locked':''}" style="${pos}" data-action="open-build" data-door="${door.id}">
      <span class="lot-id">${name}</span>${locked?lockIcon():''}<b>${locked?level+' 级解锁':'＋ 开店'}</b>
      <small>租 ${money(rentOf({doorId:door.id,size:door.size,rented:true}))}/月</small></button>`;
  }
  const b=bizOf(shop),si=staffInfo(shop);
  const quote=quoteContext(shop),crowd=quote.network.competition;
  const issue=!si.specialOk?'缺'+b.special:!si.full?'缺'+(si.slots-si.count)+'人':'';
  const rank=craftRank(shop);
  const shut=closedFor(shop);
  const signal=shut?'停业 '+shut+' 天':issue||(aging(b.id)?heirOf(b.id).gone+' 年收场':crowd>=16?'竞争 −'+crowd+'%':'');
  const daily=dayQuote(shop,state.day,quote).daily;
  const short=daily<10000?'¥'+daily:'¥'+(daily/10000).toFixed(1)+'万';
  const customers=shopCustomers(shop,daily);
  const title=door.number+'号 · '+b.name;
  return `<button class="lot trading${phase}${door.size==='large'?' large':''}${isFlagship(shop)?' flagship':''}${shut?' shut':''}${nightRate(shop)||bizOf(shop).adult?' night':sideRate(shop)?' back':''}${dualMaster(shop)?' master':''}" data-style="${storeStyle(shop)}" data-action="open-shop" data-id="${shop.id}" data-shop-biz="${b.id}" style="${pos};--tone:${b.color};--trim:${FACADES[storeStyle(shop)].trim};--wall:${FACADES[storeStyle(shop)].wall}" aria-label="${title} 每天 ${money(daily)} ${signal} ${FACADES[storeStyle(shop)].name} 专线 ${rank} 点">
    <span class="lot-id"><span>${door.number}号 · </span>${b.name}</span>
    <span class="shopfront">${storefront(shop)}${patronsHTML(shop,customers)}${shut?'<i class="seal">封</i>':nightRate(shop)?'<i class="neon">午夜场</i>':''}</span>
    <b><span class="long-take">${shortMoney(daily)}/日</span><span class="short-take">${short}</span></b>
    <small class="${signal?'attention':''}">${signal||'来客 '+customers}<span>${rank?' · '+rank+'点':''}</span></small>
  </button>`;
}
function zoomHTML(){
  const z=Number(state.ui.zoom||0);
  return `<span class="map-zoom"><button class="btn tiny cream" data-action="zoom-by" data-step="-1" aria-label="${z<=-2?'打开全城图':'缩小地图'}">−</button><button class="btn tiny cream" data-action="zoom-by" data-step="1" aria-label="放大地图" ${z>=1?'disabled':''}>＋</button></span>`;
}
function mapHeadHTML(){
  const id=activeStreet(),st=streetLayout(id);
  const f=fameTierFor(streetFame());
  return `<div class="map-title-wrap"><h2>${st.name}<span class="count-pill">${streetShops().length}/${st.doors.length} 在营</span>${orderPillHTML(id)}</h2>
    <span class="map-sub">${st.area} · ${Object.keys(st.slots).length} 处地标 · ${f.name}</span></div>
    <div class="map-legend"><div class="today-box"><span>本街上日</span><b>${shortMoney(state.streets[id].todayRevenue)}</b></div>
    ${zoomHTML()}
    <button class="btn tiny green office-open" data-action="office">总账房</button>
    <button class="btn tiny teal" data-action="renewals">翻新</button>
    <button class="btn tiny cream" data-action="next-vacancy">找空铺</button>
    <button class="btn tiny ${nextPhase(id)?'gold':'cream'}" data-action="street-expansion" data-street="${id}">${nextPhase(id)?'扩建'+PHASE_NAMES[nextPhase(id)]:'扩建区'}</button>
    <button class="btn tiny" data-action="city">城市地图</button></div>${flowStripHTML()}`;
}
// 待建街坊占着真实位置，点开就是开发计划。
function waitingHTML(slot){
  const id=activeStreet(),step=PHASE_SLOTS.findIndex(p=>p?.includes(slot)),plan=phasePart(id,step);
  const name=BUILDINGS[plan.slots[slot]].name;
  return `<button class="raw-land" style="${blockPosition(blockBounds(STREET_PLANS[id],slot))}" data-action="street-expansion" data-street="${id}" data-slot="${slot}">
    <b>待建 · ${name}</b><span>${PHASE_NAMES[step]} · ${plan.neighbors[slot].length} 间铺面</span><small>老板 ${plan.level} 级 · ${shortMoney(plan.fee)}</small></button>`;
}
function exitHTML([to,x,y,arrow]){
  const st=STREETS[to];
  return `<button class="road-exit" style="${blockPosition([x,y,2,1])}" data-action="exit" data-street="${to}" aria-label="去${st.name}">${arrow==='→'?'':arrow+' '}${st.name}${arrow==='→'?' →':''}</button>`;
}
// 地图上每栋建筑、每间铺面各是一格，可以单独重画；其余的地块、路牌、站牌合在一起。
function mapTiles(st=streetLayout()){
  return [...Object.keys(st.slots).map(slot=>({at:st.blocks[slot],html:()=>mapBuildingHTML(slot)})),...st.doors.map(d=>({at:st.blocks[d.id],html:()=>doorHTML(d)}))];
}
function mapGridHTML(){ return mapTiles().map(t=>t.html()).join('')+mapRestHTML(); }
function mapRestHTML(){
  const st=streetLayout();
  return st.waiting.map(waitingHTML).join('')+villageHTML(st.id)+STREET_PLANS[st.id].exits.map(exitHTML).join('')+transitStopsHTML(st.id,st.plan);
}
function openBuildingInfo(key,slot){
  const id=activeStreet(),st=streetLayout(id);
  if(key==='plot') return openPlot(id,slot||'A');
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
      ${siteNoticeHTML(id,slot)}
      ${lookShortcut(renewalTarget(id,slot))}
      <button class="btn gold wide" data-action="office" data-view="public" data-scope="street">本街固定建筑一键升级 ›</button>
      ${shareHTML(id,slot)}
      <div class="section-title">设施升级 · 独立于共建</div>
      <div class="upgrade-row"><div class="upgrade-info"><b>${FACILITY_STAGES[f.now]} · Lv.${f.now}/3</b><span>${facilityBenefit(key)}${siteMoving(id,slot)?'。改建时返还一半设施投入':''}</span></div>
      <button class="btn teal" data-action="facility" data-slot="${slot}" ${f.reason?'disabled':''}>${f.reason||('升至 '+FACILITY_STAGES[f.next]+' · '+money(f.cost))}</button></div>
      <div class="section-title">街坊共建 · 二选一</div>
      <div class="path-grid">${plans}</div>
      <p class="muted">同一地块仅能选一项，共 3 级。升 2、3 级需本街运营 2、3 家店。${siteMoving(id,slot)?'如遇改建，项目终止并退还一半投入。':''}</p>
      <div class="section-title">相邻门面</div>${adj}
      <div class="section-title">适配业态</div><div class="breakdown">${fit.map(x=>`<span>${x.name} ×${x.adapt[key]}</span>`).join('')||'治安设施不提供客流。'}</div>
      <div class="modal-note">有紧邻加成时，环境指数额外增加 0.12 × 适配倍率。</div>`);
}
function workConfirm(slot,index){
  const id=activeStreet(),p=workPlan(id,slot,index);
  if(!p||p.reason) return;
  openModal(panelHead('共建「'+p.name+'」',STREETS[id].name+' · '+buildingName(id,slot))+`
    <div class="info-banner">投入 ${money(p.cost)}，剩余 ${money(state.cash-p.cost)}。每级${workDescription(p.mode)}，本街知名度 +12。${p.level===1?'选定后无法改建另一方案。':''}${siteMoving(id,slot)?'这里改建时将退回一半投入。':''}</div>
    <div class="confirm-actions"><button class="btn green" data-action="do-work" data-slot="${slot}" data-index="${index}">确认共建</button>
    <button class="btn cream" data-action="open-building" data-building="${p.building}" data-slot="${slot}">返回</button></div>`);
}
// 位置是占全城图的百分比；城区在中间偏左，外围是三片新区。
const CITY_PINS={wutong:[16,67,'school'],station:[63,34,'rail'],mill:[16,34,'factory'],wharf:[59,68,'ferry'],plaza:[39,49,'office'],academy:[39,27,'college'],west:[39,70,'bank']};
const REGION_PINS={north:[20,10],east:[45,92],zone:[87,52],lake:[14,92],port:[79,92],cbd:[70,9]};
const REGION_JOBS={north:'拆迁开发',east:'拆迁开发',zone:'实业投资',lake:'度假建设',port:'远洋贸易',cbd:'高楼商圈'};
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
  openModal(panelHead('全城图','共 '+STREET_IDS.length+' 街 · 6 片新区 · '+CITY_DOOR_COUNT+' 个门面 · 资金 '+money(state.cash))+
    `<div class="city-sheet"><div class="city-map">${cityPlan()}${transitNet()}${pins}${REGION_IDS.map(r=>`<button data-action="region" data-region="${r}" class="city-pin region-pin" style="left:${REGION_PINS[r][0]}%;top:${REGION_PINS[r][1]}%;--tone:${REGIONS[r].color}"><b>${REGIONS[r].name}</b><small>${state.level<REGIONS[r].level?REGIONS[r].level+' 级':REGION_JOBS[r]}</small></button>`).join('')}</div>
    <div class="city-detail" style="--accent:${street.color}">
      <div class="edition">${street.area}　${Object.keys(street.slots).length} 处地标　${street.doors.length} 铺</div>
      <h3>${street.name}</h3><p>${street.intro}</p>
      <div class="breakdown">${Object.keys(street.slots).map(k=>`<span>${buildingName(id,k)}</span>`).join('')}</div>
      <p>月租 ×${street.rent.toFixed(2)} · ${open?'知名度 '+streetFame(id):'入驻费 '+money(street.cost)}</p>
      ${open?`<button class="btn green wide" data-action="go-street" data-street="${id}">进入${street.name} ›</button><button class="btn cream wide" data-action="street-expansion" data-street="${id}">查看扩建区</button>`:
      `<button class="btn green wide" data-action="open-street" data-street="${id}" ${lock?'disabled':''}>${lock||'入驻 '+money(street.cost)}</button>`}
    </div></div>
    <button class="btn green wide" data-action="transit">交通规划 · 大巴、地铁、高铁 ›</button>
    <div class="section-title">联营巴士 ${projects}</div>
    <div class="muted">两条营业街互送客流 60 天。双方流水各加 6%，对街每有一个行业再加 2%。同时只能开一条线。</div>
    <div class="modal-actions">${routes||'选择一条营业街，并在另一条街也开店，就能发车。'}</div>
    <div class="section-title">六片新区</div>
    <div class="land-picks">${REGION_IDS.map(r=>`<button class="land-pick" data-action="region" data-region="${r}"><b>${REGIONS[r].name}</b><small>${REGIONS[r].intro}</small></button>`).join('')}</div>
    <button class="btn cream wide" data-action="changes">街区变迁录 · 七街 14 处地标 ›</button>
    <div class="section-title">街道账本</div>
    ${streetKeys().map(k=>`<button class="store-line" data-action="go-street" data-street="${k}"><b>${STREETS[k].name} ›</b><span>上日 ${shortMoney(state.streets[k].todayRevenue)}</span><span>上月利润 ${state.streets[k].lastProfit==null?'—':shortMoney(state.streets[k].lastProfit)}</span></button>`).join('')}`);
}


function openExpansion(id=activeStreet()){
  if(!Object.hasOwn(STREET_EXPANSION,id)) return;
  const p=expansionPlan(id),street=STREETS[id],done=state.streets[id]?.expanded;
  const sources=p.sources.map(k=>BUILDINGS[k]),belt=beltPlan(id),third=thirdPlan(id);
  openModal(panelHead(p.name,street.name+' · '+(done?'扩建完成':'街区开发计划'))+
    `<div class="info-banner">地图上两片待建地块平整通路，新开 ${p.doors.length} 间可经营门面和 2 处可升级的固定设施。旧铺位置不变。</div>
    <div class="path-grid">${sources.map(b=>`<div class="path-card"><h4>${b.icon} ${b.name}</h4><p>${b.group} · 基础客流 ${b.traffic} 人/日</p><p>${b.safe?'巡逻队有机会在纠纷发生前赶到。巡逻概率最高 98%。':b.desc}</p></div>`).join('')}</div>
    <p class="muted">条件：老板 ${p.level} 级、本街至少 ${p.shops} 家在营店。开发费 ${money(p.fee)}；当前资金 ${money(state.cash)}。开发后可能触发该街区独有的突发事件。</p>
    <div class="confirm-actions">${done?`<button class="btn green" data-action="focus-expansion" data-street="${id}">定位新地块</button>`:
      `<button class="btn green" data-action="do-expand" data-street="${id}" ${p.reason?'disabled':''}>${p.reason||('确认开发 · '+money(p.fee))}</button>`}
      <button class="btn cream" data-action="city" data-street="${id}">查看城市地图</button></div>
    <div class="section-title">二期 · 联络路街坊</div>
    <div class="info-banner">余下两片待建地块接通支路，新开 ${belt.doors.length} 间门面，并落成${Object.values(belt.slots).map(k=>BUILDINGS[k].name).join('、')}。</div>
    <p class="muted">一期完工 · 老板 ${belt.level} 级 · 本街 ${belt.shops} 家店 · ${money(belt.fee)}</p>
    <button class="btn teal" data-action="${state.streets[id]?.belt?'focus-belt':'do-belt'}" data-street="${id}" ${belt.reason&&!state.streets[id]?.belt?'disabled':''}>${state.streets[id]?.belt?'定位联络路':belt.reason||'确认二期建设'}</button>
    <div class="section-title">三期 · ${third.name}</div>
    <div class="info-banner">地图往东再推一条街：新开 ${third.doors.length} 间门面，建${Object.values(third.slots).map(k=>BUILDINGS[k].name).join('、')}三处新年代地标，每天多约 ${fmt(Object.values(third.slots).reduce((n,k)=>n+BUILDINGS[k].traffic,0))} 人的客流。</div>
    <p class="muted">二期完工 · 老板 ${third.level} 级 · 本街 ${third.shops} 家店 · ${money(third.fee)}</p>
    <button class="btn gold" data-action="${state.streets[id]?.third?'focus-third':'do-third'}" data-street="${id}" ${third.reason&&!state.streets[id]?.third?'disabled':''}>${state.streets[id]?.third?'定位三期街坊':third.reason||'确认三期建设'}</button>${southHTML(id)}`);
}
// 横街三期一期一期来：开过的能定位，下一期写明条件。
function southHTML(id){
  const built=state.streets[id]?.south||0,next=southPlan(id);
  return `<div class="section-title">四到六期 · 横街往南</div>
    ${STREET_SOUTH[id].slice(0,built).map((p,k)=>`<button class="store-line" data-action="focus-south" data-street="${id}" data-step="${4+k}"><b>${PHASE_NAMES[4+k]} · ${p.name}</b><span>已建成，去看看 ›</span></button>`).join('')}
    ${next?`<div class="info-banner"><b>${PHASE_NAMES[next.step]} · ${next.name}</b>　在南边横着开一整排街坊，新开 ${next.doors.length} 间门面，建${Object.values(next.slots).map(k=>BUILDINGS[k].name).join('、')}三处地标，每天多约 ${fmt(Object.values(next.slots).reduce((n,k)=>n+BUILDINGS[k].traffic,0))} 人的客流。</div>
    <p class="muted">${PHASE_NAMES[next.step-1]}完工 · 老板 ${next.level} 级 · 本街 ${next.shops} 家店 · ${money(next.fee)}</p>
    <button class="btn gold" data-action="do-south" data-street="${id}" ${next.reason?'disabled':''}>${next.reason||'确认'+PHASE_NAMES[next.step]+'建设'}</button>`:'<p class="muted">六期全部建成。</p>'}`;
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

// 小地图随真实滚动区域显示视野框，点哪里看哪里；右侧是本街地标的快捷入口。
function mapNavigator(){
  const id=activeStreet(),st=streetLayout(id),plan=st.plan;
  return `<nav id="map-nav" aria-label="街区快速定位">
    <button class="pan-view" data-action="pan" aria-label="小地图，点按移动视野" style="aspect-ratio:${plan.cols}/${plan.rows}">
      ${miniPlan(id)}<i id="view-window"></i></button>
    <div class="pan-list">${Object.keys(st.slots).map(slot=>`<button class="pan-go" data-action="pan-slot" data-slot="${slot}"
      style="--tone:${BUILDINGS[slotBuilding(id,slot)]?.tone||'#b78b3c'}">${buildingName(id,slot)}</button>`).join('')}</div>
  </nav>`;
}
