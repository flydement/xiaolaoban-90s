'use strict';

// 首次双线满级时拍下门头。记录取自当时的建筑，日后拆转、撤回或换装不会改写旧照。
function shopSnapshot(s,day){
  return {day,doorId:s.doorId,style:storeStyle(s),hard:s.hard,equip:s.equip,
    parts:[0,1].map(slot=>s.fitouts?.[slot]?.active??-1)};
}
function readMasters(s){
  const result={};
  for(const b of Object.values(BIZ)){
    const r=s.masters?.[b.id];
    if(!r || !Number.isInteger(r.day) || r.day<0 || r.day>s.day || !facadeAvailable(r.style,r.day)) continue;
    const door=doorById(r.doorId);
    if(!door || door.size!==b.size || !hasOpenDoor(door,s.streets)) continue;
    result[b.id]={day:r.day,doorId:door.id,style:r.style,hard:bounded(r.hard,0,HARD.length-1),
      equip:bounded(r.equip,0,EQUIP.length-1),parts:[0,1].map(i=>bounded(r.parts?.[i],-1,2))};
  }
  for(const shop of s.shops){
    if(Object.keys(BIZ).includes(shop.bizId) && dualMaster(shop) && !result[shop.bizId]) result[shop.bizId]=shopSnapshot(shop,s.day);
  }
  return result;
}
function masterDiscount(sector){
  const ids=SECTORS[sector].shops.filter(masterable),total=ids.filter(id=>state.masters[id]).length;
  return total===ids.length?20:total>=3?10:total?5:0;
}
function registerMaster(shop){
  if(!Object.keys(BIZ).includes(shop.bizId)||!dualMaster(shop)||state.masters[shop.bizId]) return;
  state.masters[shop.bizId]=shopSnapshot(shop,state.day);
  const b=bizOf(shop);
  logEvent('名店',shopLabel(shop)+'双线满级，登上城南名店录。'+SECTORS[b.sector].name+'行业改装件优惠 '+masterDiscount(b.sector)+'%。');
  toast('双线满级 · '+b.name+'已入名店录','ok');
}
function masterPhoto(b,r){
  const shop={bizId:b.id,hard:r.hard,equip:r.equip,tracks:[6,6],fitouts:r.parts.map(active=>({active}))};
  return storefront(shop,r.style,r.day);
}
function masterLink(){
  const now=Object.keys(state.masters).length;
  return `<button class="record-link" data-action="masters">城南名店录 <b>${now} / ${Object.keys(BIZ).filter(masterable).length} ›</b></button>`;
}
function openMasters(group='all'){
  if(group!=='all' && !Object.hasOwn(SECTORS,group)) return;
  const tabs=[['all','全部'],...Object.entries(SECTORS).map(([k,v])=>[k,v.name])].map(([k,title])=>
    `<button class="btn tiny ${group===k?'teal':'cream'}" data-action="masters" data-group="${k}">${title}</button>`).join('');
  const sections=Object.entries(SECTORS).filter(([k])=>group==='all'||group===k).map(([key,sector])=>{
    const count=sector.shops.filter(id=>state.masters[id]).length;
    const cards=sector.shops.filter(masterable).map(id=>{
      const b=BIZ[id],r=state.masters[id],copies=state.shops.filter(s=>s.bizId===id);
      const rank=Math.max(0,...copies.map(craftRank));
      const status=r?getDate(r.day).year+' · 已收录':copies.length?'专线 '+rank+' / 12':businessLock(b)||'去选址 ›';
      return `<button class="master-ticket ${r?'collected':''}" data-action="master-card" data-biz="${id}">
        <span class="miniature" data-style="${r?.style||'original'}">${r?masterPhoto(b,r):pixelSVG(45,19,DISPLAYS[id])}</span>
        <b>${b.name}</b><small>${status}</small></button>`;
    }).join('');
    return `<div class="section-title">${sector.name} · ${count}/${sector.shops.filter(masterable).length}<small>改装件优惠 ${masterDiscount(key)}%</small></div>
      <div class="master-list">${cards}</div>`;
  }).join('');
  openModal(panelHead('城南名店录','已收录 '+Object.keys(state.masters).length+' / '+Object.keys(BIZ).filter(masterable).length+' 种生意 · 选门头找店或选址')+
    `<div class="info-banner">每种生意首次双线满级时留影，转行或拆店后仍然保留。同行收集 1 种、3 种、全部，改装件分别优惠 5%、10%、20%。</div>
    <div class="master-tabs">${tabs}</div>${sections}`);
}
function bestSites(b){
  if(businessLock(b)) return [];
  return streetKeys().flatMap(id=>{
    const plans=streetLayout(id).doors.filter(d=>d.size===b.size && !shopByDoor(d.id))
      .map(d=>({door:d,profit:businessPlan(d,b).profit}));
    plans.sort((a,c)=>c.profit-a.profit);
    return plans.slice(0,1);
  }).sort((a,c)=>c.profit-a.profit);
}
function openMasterCard(id){ return frozen(()=>openMasterCardNow(id)); }
function openMasterCardNow(id){
  if(!Object.hasOwn(BIZ,id)) return;
  const b=BIZ[id],r=state.masters[id];
  const shops=state.shops.filter(s=>s.bizId===id).sort((a,c)=>craftRank(c)-craftRank(a));
  const sites=bestSites(b);
  const story=r?`<div class="master-photo"><span>${masterPhoto(b,r)}</span>
    <div><b>${STREETS[doorById(r.doorId).street].name} · ${doorById(r.doorId).name}</b>
    <p>${getDate(r.day).str}　${FACADES[r.style].name}</p>
    ${RECIPES[id].map(route=>route.nodes.at(-1)).join('　✦　')}</div></div>`:'';
  const lines=shops.map(s=>`<button class="store-line" data-action="open-shop" data-id="${s.id}">
    <b>${shopLabel(s)}</b><span>${s.tracks.join(' + ')} 级 · ${dualMaster(s)?'已满级':'去升级'} ›</span></button>`).join('');
  const leads=sites.map(({door,profit})=>`<button class="store-line" data-action="site-plan" data-door="${door.id}" data-biz="${id}">
    <b>${STREETS[door.street].name} · ${door.name}</b><span>月利 ${signed(profit)} ›</span></button>`).join('');
  openModal(panelHead(b.name+' · '+(r?'已收录':'等待双线满级'),SECTORS[b.sector].name+' · '+SIZE_TYPES[b.size].name+' · 建店 '+money(b.build))+
    story+`<div class="info-banner">${b.desc}<br>${RECIPES[id].map(t=>t.title+' → '+BIZ[t.partner].name).join('　｜　')}</div>
    ${lines?'<div class="section-title">在营分店</div>'+lines:''}
    <div class="section-title">各街优选空铺</div>
    ${leads||'<p class="muted">'+(businessLock(b)||'已入驻街道没有合适的空铺。可扩建街道或在同规格铺面转行。')+'</p>'}
    ${leads?'<p class="muted">按开业时的预计 30 天利润排名。选择门牌后可核对客群、成本和备选生意。</p>':''}
    <div class="modal-actions"><button class="btn cream" data-action="masters" data-group="${b.sector}">返回${SECTORS[b.sector].name}名录</button>
      <button class="btn teal" data-action="city">城市地图</button></div>`);
}
