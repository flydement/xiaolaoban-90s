'use strict';

function openBuildModal(doorId, sort='profit', filter='all', focus=''){ return frozen(()=>openBuildModalNow(doorId, sort, filter, focus)); }
function openBuildModalNow(doorId, sort, filter, focus){
  const door = doorById(doorId);
  if(!hasOpenDoor(door) || door.street!==activeStreet()) return;
  const old = shopByDoor(doorId);
  if(!old && state.level < ({small:1,medium:2,large:4})[door.size]){
    toast(door.size==='medium'?'中铺在 2 级开放，先经营两间小铺':'整栋在 4 级开放' ,'warn');
    return;
  }
  const baseline = old ? forecast(old).profit : 0;
  const plans = businessPool().filter(b=>b.size===door.size && b.id!==old?.bizId)
    .map(b=>businessPlan(door,b,old));
  const payback = p=>p.profit>baseline ? Math.ceil(30*p.biz.build/(p.profit-baseline)) : Infinity;
  const order = p=>businessLock(p.biz) ? 2 : p.biz.build>state.cash ? 1 : 0;
  plans.sort((a,b)=>Number(b.biz.id===focus)-Number(a.biz.id===focus)||order(a)-order(b) || (sort==='days' ? payback(a)-payback(b) : 0) || b.profit-a.profit);
  const groups=[['all','全部生意'],['can','现在可开'],...Object.entries(SECTORS).map(([k,v])=>[k,v.name]),['adult','成人场所']];
  const match=(p,key)=>key==='all' || (key==='can'?order(p)===0:key==='adult'?!!p.biz.adult:p.biz.sector===key);
  const filters=groups.map(([key,label])=>{
    const count=plans.filter(p=>match(p,key)).length;
    return !count && key!=='can'?'':`<option value="${key}" ${key===filter?'selected':''}>${label} (${count})</option>`;
  }).join('');
  const rows = plans.filter(p=>match(p,filter)).map(p=>{
    const b = p.biz;
    const adj = adjacentBuildingId(doorId);
    const sources = Object.keys(b.adapt).filter(k=>streetBuildings().includes(k))
      .map(k=>BUILDINGS[k].name+(k===adj?'（紧邻）':'')).join('、');
    const network=streetNetwork(p.shop,state.shops);
    const action = order(p)===2 ? `<span class="chip">${businessLock(b)}</span>` :
      `<button class="btn green" data-action="${old?'confirm-change':'build-shop'}" data-door="${door.id}" data-biz="${b.id}" ${order(p)?'disabled':''}>
      ${order(p)?'资金不足':old?'转行试算':'开张'} ${money(b.build)}</button>`;
    return `<div class="biz-option ${order(p)===2?'locked':''}">
      <span class="window-icon" style="--window-trim:${b.color}">${pixelSVG(45,19,DISPLAYS[b.id])}</span>
      <div class="biz-main">
        <div class="biz-name"><b>${b.name}</b>${b.id===focus?'<small>名录选址</small>':''}<small>${b.adult&&b.tier===10?'10 级专属':'Lv.'+b.tier}</small>${b.special?'<small>需'+b.special+'</small>':''}</div>
        <div class="biz-desc">${b.desc}${b.adult?`<br><b>${b.perk} · 每月风声 ${b.heat>0?'+':'−'}${Math.abs(b.heat)}，临检会来</b>`:''}</div>
        <div class="biz-stats">客源 · ${sources||'仅过路客'}　客单 ¥${b.price}　日流水 ${money(p.daily)}　月支出 ${money(p.cost)}</div>
        <strong class="estimate">月利 ${signed(p.profit)} · ${old?'比原店 '+signed(p.profit-baseline)+' · ':''}${Number.isFinite(payback(p))?payback(p)+' 天回本':'暂难回本'}</strong>
        <div class="biz-stats">招牌 · ${RECIPES[b.id].map(r=>r.title).join(' / ')}${network.competition?'　分流 −'+network.competition+'% · 同行 '+network.same+' / 相近 '+network.substitutes:''}${network.chain?'　连锁 +'+network.chain+'%':''}${network.referral?'　招牌带客 +'+network.referral+'%':''}</div>
        ${aging(b.id)?`<div class="era-note">旧行当：${heirOf(b.id).gone} 年元旦收场，由${heirOf(b.id).name}接班</div>`:''}${outlook(p)}
      </div><div class="biz-action">${action}</div></div>`;
  }).join('');
  openModal(`<div class="modal-head"><div class="modal-title"><h2>${STREETS[door.street].name} ${door.name} · ${old?bizOf(old).name+'转行':SIZE_TYPES[door.size].name+'招租'}</h2>
    <div class="muted">资金 ${money(state.cash)} · 月租 ${money(rentOf(old||{size:door.size,rented:true}))} · 相邻 ${BUILDINGS[adjacentBuildingId(doorId)]?.name||'空地'}</div></div>
    <button class="btn ghost close-x" aria-label="关闭" data-action="${old?'open-shop':'close-modal'}" data-id="${old?.id}">✕</button></div>
    <div class="info-banner">${old?'保留产权或租约、硬装、外观和员工，设备、改装件、专线与口碑清零，繁荣度回到新店基础值。按比原店多赚的利润估算回本。':'开张自带一名店员，月薪 ¥600。'} 按未来 30 天日历估算，已扣进货与固定成本，保持人手、竞争与街景不变。</div>
    <div class="sort-row">${[['profit','月利优先'],['days','回本优先']].map(([key,label])=>`<button class="btn tiny ${sort===key?'teal':'cream'}" data-action="open-build" data-door="${door.id}" data-sort="${key}" data-filter="${filter}">${label}</button>`).join('')}
      <select id="businessFilter" data-sort="${sort}" data-door="${door.id}" aria-label="按行业或开店条件筛选">${filters}</select></div>
    <div class="biz-list">${rows||'<p class="empty-note">当前可用资金或等级不足，选择「全部生意」查看条件。</p>'}</div>`);
}

function changeBusiness(doorId, bizId, commit){
  const old = shopByDoor(doorId), b = BIZ[bizId];
  if(!old || shopStreet(old)!==activeStreet() || !b || old.bizId===bizId || old.size!==b.size || businessLock(b) || state.cash<b.build) return;
  const door = doorById(doorId), p = businessPlan(door,b,old);
  const from = bizOf(old).name, delta = p.profit-forecast(old).profit;
  if(!commit){
    openModal(`<h2>${STREETS[door.street].name} ${door.name} · ${from} → ${b.name}</h2>
      <p>投入 ${money(b.build)}，剩余 ${money(state.cash-b.build)}。预计每月利润变化 <b>${signed(delta)}</b>。</p>
      <div class="warn-banner">保留${old.rented?'租约':'产权'}、硬装、外观和员工。旧设备、改装件和专线不折现，设备、改装件、专线与口碑归零，繁荣度从 ${Math.round(old.prosperity)} 变为 ${b.basePros}。本月流水与进货合并，月底按新店结算固定费用。</div>
      ${outlook(p)}
      <div class="confirm-actions"><button class="btn green" data-action="change" data-door="${door.id}" data-biz="${b.id}">确认转行</button>
      <button class="btn cream" data-action="open-build" data-door="${door.id}">返回比较</button></div>`);
    return;
  }
  state.cash -= b.build;
  Object.assign(old,p.shop);
  logEvent('转行',door.name+'从'+from+'改成'+b.name+'，投入 '+money(b.build)+'，预计月利润变化 '+signed(delta)+'。');
  playCue('coin'); checkLevel(); save(); render(); openShopModal(old.id);
}
function placeShop(door,b){
  state.cash -= b.build;
  const shop = businessPlan(door,b).shop;
  shop.id = state.nextShopId++;
  shop.builtDay = state.day;
  shop.staff[0].name = randName();
  state.shops.push(shop);
  logEvent('开业', '在' + STREETS[door.street].name + door.name + '开了一家' + b.name + '，建店投入 ' + money(b.build) + '；先招了一名店员看店。');
  return shop;
}
function buildShop(doorId, bizId){
  const door = doorById(doorId);
  const b = BIZ[bizId];
  if(!hasOpenDoor(door) || !b || door.street!==activeStreet()) return;
  if(shopByDoor(doorId)){ toast('这个门面已经有店了','warn'); return; }
  if(b.size!==door.size){ toast('门面规格不符','warn'); return; }
  if(door.size==='medium' && state.level<2){ toast('中铺要小老板 2 级才开放','warn'); return; }
  if(door.size==='large' && state.level<4){ toast('整栋要小老板 4 级才开放','warn'); return; }
  if(businessLock(b)){ toast('这个业态还没解锁','warn'); return; }
  if(state.cash < b.build){ toast('资金不足','warn'); return; }
  const shop = placeShop(door,b);
  if(state.waitForShop){ state.waitForShop = false; state.paused = false; }
  state.selectedShopId = shop.id;
  toast('🎉 ' + door.name + '的' + b.name + '开张了！','ok');
  playCue('coin');
  checkLevel();
  save();
  render();
  openShopModal(shop.id);
}

function upgradeHard(shopId){
  const shop = findShop(shopId); if(!shop) return;
  const next = shop.hard+1;
  if(!HARD[next]){ toast('硬装已满级','warn'); return; }
  const cost = hardCostOf(shop, next);
  if(state.cash < cost){ toast('资金不足','warn'); return; }
  state.cash -= cost; shop.hard = next;
  const b = bizOf(shop);
  logEvent('升级', b.name + '硬装升到 Lv.' + next + ' ' + facilityName(shop,'hard',next) + '，花了 ' + money(cost) + '。');
  toast('🔨 硬装升级完成','ok');
  save(); render(); openShopModal(shop.id,'base');
}
function upgradeEquip(shopId){
  const shop = findShop(shopId); if(!shop) return;
  const next = shop.equip+1;
  if(!EQUIP[next]){ toast('设备已满级','warn'); return; }
  const cost = equipCostOf(shop, next);
  if(state.cash < cost){ toast('资金不足','warn'); return; }
  state.cash -= cost; shop.equip = next;
  const b = bizOf(shop);
  logEvent('升级', b.name + '设备升到 Lv.' + next + ' ' + facilityName(shop,'equip',next) + '，花了 ' + money(cost) + '。');
  toast('⚙️ 设备升级完成','ok');
  save(); render(); openShopModal(shop.id,'base');
}
function buyDoor(shopId){
  const shop = findShop(shopId); if(!shop || !shop.rented) return;
  if(state.level<DOOR_LEVEL[shop.size]){ toast('等级不够，还不能买' + (shop.size==='large'?'整栋':'铺'),'warn'); return; }
  const price = purchasePrice(doorById(shop.doorId));
  if(state.cash < price){ toast('资金不足','warn'); return; }
  state.cash -= price; shop.rented = false;
  const b = bizOf(shop);
  logEvent('置业', '买下了' + doorById(shop.doorId).name + '（' + b.name + '），花了 ' + money(price) + '，免租且繁荣目标 +2。');
  toast('🏠 买下铺面，免租且繁荣目标 +2','ok');
  save(); render(); openShopModal(shop.id,'base');
}
function quickHire(shopId){
  const shop = findShop(shopId); if(!shop) return;
  const b = bizOf(shop), slots = SIZE_TYPES[shop.size].slots, si = staffInfo(shop);
  let role = (b.special && !si.specialOk) ? b.special : '店员';
  // 若满员且需要换特殊员工，先辞退一名非目标角色
  if(si.full && si.specialOk) return;
  if(shop.staff.length >= slots){
    let removed = null;
    for(let i=shop.staff.length-1;i>=0;i--){
      if(shop.staff[i].role !== role){ removed = shop.staff.splice(i,1)[0]; break; }
    }
    if(!removed) removed = shop.staff.pop();
    if(removed) logEvent('人事', b.name + '辞退了' + removed.name + '（' + removed.role + '），腾出岗位。');
  }
  const st = makeGenericStaff(role);
  shop.staff.push(st);
  logEvent('人事', b.name + '新招了' + st.name + '（' + role + '，服务 ' + st.service + '，月薪 ' + money(st.salary) + '）。');
  toast('👥 ' + st.name + ' 上岗了','ok');
  save(); render(); openShopModal(shop.id,'staff');
}
function fireStaff(shopId, idx){
  const shop = findShop(shopId); if(!shop) return;
  const i = Number(idx);
  if(!shop.staff[i]) return;
  const st = shop.staff.splice(i,1)[0];
  logEvent('人事', bizOf(shop).name + '辞退了' + st.name + '（' + st.role + '）。');
  toast('已辞退 ' + st.name,'warn');
  save(); render(); openShopModal(shop.id,'staff');
}
function demolitionRefund(shop){
  const b=bizOf(shop);
  const paidHard = HARD.slice(1, (shop.hard||0)+1).reduce((a,h)=> a + Math.round(h.cost*SIZE_TYPES[shop.size].hardFactor), 0);
  const paidEquip = EQUIP.slice(1, (shop.equip||0)+1).reduce((a,e)=> a + round50(b.build*e.costMult), 0);
  return Math.round((b.build + paidHard + paidEquip) * 0.2);
}
function openDemolishConfirm(shopId){
  const shop=findShop(shopId); if(!shop) return;
  const b=bizOf(shop),door=doorById(shop.doorId),refund=demolitionRefund(shop);
  openModal(
    '<div class="confirm-card">' +
      '<h2>拆掉' + b.name + '？</h2>' +
      '<p style="font-size:13px;line-height:1.7">' + door.name + '会重新变成空铺。放弃产权或租约，本月已营业的店仍扣本月费用，专线、外观与改装件不折现，返还建店、装修与设备投入的 20%：<b>' + money(refund) + '</b>。店内员工会一并离开。</p>' +
      '<div class="confirm-actions">' +
        '<button class="btn red" data-action="do-demolish" data-shop="' + shop.id + '" data-refund="' + refund + '"><span>确认拆除（返还 ' + money(refund) + '）</span></button>' +
        '<button class="btn cream" data-action="open-shop" data-id="' + shop.id + '"><span>再想想</span></button>' +
      '</div>' +
    '</div>'
  );
}
function demolishShop(shopId){
  const idx = state.shops.findIndex(s=>s.id===shopId);
  if(idx<0) return;
  const shop = state.shops[idx];
  const refund=demolitionRefund(shop);
  if(shop.monthRevenue || shop.monthStock){
    const due=monthlyFixed(shop)+(shop.monthStock||0);
    state.closedCosts+=due;
    state.streets[shopStreet(shop)].closedCosts+=due;
  }
  state.shops.splice(idx,1);
  state.cash += refund;
  if(state.selectedShopId === shopId) state.selectedShopId = null;
  logEvent('拆改', '拆掉了' + bizOf(shop).name + '，' + doorById(shop.doorId).name + '恢复为空铺，返还残值 ' + money(refund) + '。');
  toast('已拆除，门面空出来了','ok');
  closeModal();
  save(); render();
}


function levelRail(n,count){
  return `<span class="level-rail" aria-hidden="true">${series(count,i=>'<i class="'+(i<n?'lit':'')+'"></i>')}</span>`;
}
function shopRoutesHTML(shop,f){
  const total=routeTotals(shop);
  const cards=RECIPES[shop.bizId].map((route,i)=>{
    const p=routePlan(shop,i),info=p.info;
    const clients=streetShops(shopStreet(shop)).filter(s=>s.bizId===route.partner);
    const pairing=info.rank>=5
      ?(clients.length?'正带客给 '+clients.length+' 家'+BIZ[route.partner].name:'开一家'+BIZ[route.partner].name+'可接客')
      :'5 级带动'+BIZ[route.partner].name;
    const steps=route.nodes.map((name,j)=>`<li class="${j<info.rank?'done':j===info.rank?'next':''}">
      <span>${j<info.rank?'✓':j+1}</span>${name}
      <small>${j<info.rank?'已建':money(routeCost(shop,i,j+1))}</small></li>`).join('');
    const args=`data-shop="${shop.id}" data-index="${i}"`;
    let footer=`<div class="master-banner"><small>★ 六级绝活</small> ${route.nodes[5]}</div>`;
    if(p.projected){
      const delta=forecast(p.projected).profit-f.profit;
      const extra=routeTotals(p.projected).fee-total.fee;
      const batch=routeBundle(shop,i);
      const gate=p.reason.startsWith('需') && (p.reason.startsWith('需硬装')||p.reason.startsWith('需设备')?'base':'staff');
      const button=gate?`data-action="shop-pane" data-shop="${shop.id}" data-pane="${gate}"`:
        `data-action="route" ${args} ${p.reason?'disabled':''}`;
      footer=`<div class="route-forecast">
        <b class="${delta<0?'negative':''}">月利变化 ${signed(delta)}</b><small>繁荣 +${p.nextInfo.bonus-info.bonus} · 月费 ${signed(extra)}</small>
        </div><div class="route-buy"><button class="btn ${i?'teal':'green'}" ${button}>
        ${gate?p.reason+' ›':p.reason||'升级 '+money(p.cost)}</button>
        ${batch.names.length>1?`<button class="btn cream" data-action="bundle" ${args}>连升至 ${batch.rank} 级</button>`:''}</div>`;
    }
    return `<section class="path-card route-card ${info.rank?'picked':''}">
      <h4>${route.title}<small>${info.rank} / ${TRACK_MAX}</small></h4>
      ${levelRail(info.rank,TRACK_MAX)}
      <p>${info.detail}。进阶需${info.gate==='equip'?'设备':'硬装'}。</p>
      <div class="path-live">${info.rank?info.status:'待投入'} · 今日 +${info.rate}%</div>
      <ol>${steps}</ol><div class="pairing">★ ${pairing} +${REFERRAL_RATE}%</div>${footer}
      ${info.rank?`<button class="undo" data-action="undo-route" ${args}>撤回一级 · 返 35%</button>`:''}
    </section>`;
  }).join('');
  return `<div class="route-intro"><strong>专线 ${craftRank(shop)} / ${TRACK_LIMIT} 点</strong>
    <span>${dualMaster(shop)?'两线满级，专线月费已打八折。两块招牌同时带客。':'两线可同时升满。5 级为同街生意带客，双 6 级专线月费打八折。'}</span>${masterLink()}</div>
    <div class="path-grid route-grid">${cards}</div>`;
}
function confirmBundle(id,index){
  const s=findShop(id),p=routeBundle(s,index);
  if(p.names.length<2) return;
  const before=forecast(s),after=forecast(p.projected);
  openModal(panelHead(RECIPES[s.bizId][index].title+' · 连升至 '+p.rank+' 级',shopLabel(s))+
    `<div class="receipt">${p.names.join(' → ')}<br>投入 ${money(p.cost)} · 余 ${money(state.cash-p.cost)}<br>
      预计 30 天利润 ${signed(before.profit)} → ${signed(after.profit)}　<b>${signed(after.profit-before.profit)}</b></div>
      <p class="muted">连续购买以上 ${p.names.length} 个节点，与逐级购买同价。另一条专线保留。</p>
      <div class="confirm-actions"><button class="btn green" data-action="do-bundle" data-shop="${id}" data-index="${index}" data-rank="${p.rank}" data-price="${p.cost}">确认连升 · ${money(p.cost)}</button>
      <button class="btn cream" data-action="open-shop" data-id="${s.id}">返回专线</button></div>`);
}
function shopFitoutsHTML(shop,f){
  const sections=FIT_SLOTS.map((where,slot)=>{
    const lv=fitLevel(shop,slot),key=slot?'设备':'硬装';
    const cards=FITOUTS[shop.bizId][slot].map((_,i)=>{
      const p=fitPlan(shop,slot,i),active=shop.fitouts?.[slot]?.active===i;
      const gain=forecast(p.projected).profit-f.profit;
      const attr=`data-action="install-fit" data-shop="${shop.id}" data-slot="${slot}" data-index="${i}"`;
      return `<div class="fit-card ${active?'current':''}"><b>${p.item.name}</b>
        <span>${p.item.detail}</span>
        <strong class="${gain<0?'negative':''}">${active?'✓ 使用中':lv?'月利变化 '+signed(gain):'需要'+key+' 1 级'}</strong>
        ${lv?`<button class="btn ${p.cost?'green':'teal'}" ${attr} ${p.reason?'disabled':''}>${p.reason||(p.cost?'购入 '+money(p.cost):'免费切换')}</button>`:
          `<button class="btn cream" data-action="shop-pane" data-shop="${shop.id}" data-pane="base">去升${key} ›</button>`}</div>`;
    }).join('');
    return `<div class="section-title">${where} · ${key} ${lv} 级 <small>${!lv?'等待解锁':'改装效果 '+Math.ceil(lv/2)+' 档'}</small></div><div class="fit-options">${cards}</div>`;
  });
  return `<div class="info-banner">${bizOf(shop).name}前店和后场各选 1 件，买下即启用，换回已购件免费。硬装和设备达到 1、3、5 级时，对应改装效果升档。${masterDiscount(bizOf(shop).sector)?'本行名店优惠 '+masterDiscount(bizOf(shop).sector)+'% 已计入标价。':''}</div>
    ${sections.join('')}<div class="modal-note">月利变化对比未来 30 天的净利润，不含购入费。原址转行会移除全部改装件。</div>`;
}
function shopBaseHTML(shop,f){
  const door=doorById(shop.doorId);
  const level=DOOR_LEVEL[shop.size],buy=purchasePrice(door);
  const rows=['hard','equip'].map(kind=>{
    const now=shop[kind],next=now+1;
    const hard=kind==='hard', table=hard?HARD:EQUIP;
    const cost=table[next]?(hard?hardCostOf(shop,next):equipCostOf(shop,next)):0;
    const p=cost?forecast({...shop,[kind]:next}):null;
    const detail=cost?`下一级 · ${facilityName(shop,kind,next)}　繁荣 +${table[next].bonus-table[now].bonus} · 月利变化 ${signed(p.profit-f.profit)}${[1,3,5].includes(next)?' · '+(hard?'前店':'后场')+(next===1?'解锁':'增强'):''}`:'已达到最高级';
    return `<div class="upgrade-row"><div class="upgrade-info"><b>${hard?'硬装':'设备'} ${now}/${table.length-1} · ${facilityName(shop,kind,now)}</b>${levelRail(now,table.length-1)}
      <span>${detail}</span></div>${cost?`<button class="btn teal" data-action="upgrade-${kind}" data-shop="${shop.id}" ${state.cash<cost?'disabled':''}>升级 ${money(cost)}</button>`:''}</div>`;
  }).join('');
  const buyBtn=shop.rented?`<button class="btn cream" data-action="buy-door" data-shop="${shop.id}" ${state.level<level||state.cash<buy?'disabled':''}>
    ${state.level<level?level+' 级可买':'买下铺面'} · ${money(buy)}</button>`:'<b>自有门面 · 免租</b>';
  const prices=Object.keys(PRICES).map(mode=>{
    const s={...shop,priceMode:mode},info=priceInfo(s),plan=forecast(s);
    return `<button class="price-option ${mode===shop.priceMode?'selected':''}" data-action="price" data-shop="${shop.id}" data-mode="${mode}">
      <b>${info.name} ¥${(bizOf(shop).price*info.price*HARD[shop.hard].price).toFixed(1)}</b>
      <span>客流 ×${info.count}</span><small>30 天 ${shortMoney(plan.profit)}</small></button>`;
  }).join('');
  return `<div class="section-title">定价 · 点击切换</div><div class="price-list">${prices}</div>
    <p class="muted">薄利让繁荣目标 +5，但进货更频繁。精品让目标 −3，需要硬装 2 级、服务加成 12 且专业岗位到岗才能留住客人。</p>
    <div class="section-title">店面升级</div>${rows}${sideHTML(shop)}
    ${lookShortcut(renewalTarget(shopStreet(shop),shop.id))}
    <button class="btn cream wide" data-action="shop-pane" data-shop="${shop.id}" data-pane="fit">挑选前店与后场改装件 ›</button>
    <div class="modal-actions">${buyBtn} <span class="muted">买下后免租，繁荣目标 +2</span></div>`;
}
function trainPrice(p){ return round50(300+Math.max(0,p.service-65)*23); }
function trainStaff(shopId,index){
  const s=findShop(shopId), p=s?.staff[index];
  if(!p || p.service>=100 || state.cash<trainPrice(p)) return false;
  state.cash-=trainPrice(p);
  p.service=Math.min(100,p.service+10);
  logEvent('培训',shopLabel(s)+' · '+p.name+' 服务升至 '+p.service+'。');
  return true;
}
function shopStaffHTML(shop){
  const si=staffInfo(shop), b=bizOf(shop);
  const role=si.specialOk?'店员':b.special;
  const people=shop.staff.map((p,i)=>`<div class="staff-row">
    <span class="role-tag ${p.role==='店员'?'':'spec'}">${p.role}</span><b class="staff-name">${p.name}</b>
    <span>服务 ${p.service} · 月薪 ${money(p.salary)}</span>
    <button class="btn tiny teal" data-action="train" data-shop="${shop.id}" data-idx="${i}" ${p.service>=100||state.cash<trainPrice(p)?'disabled':''}>
      ${p.service>=100?'已满级':'培训 '+money(trainPrice(p))}</button>
    <button class="btn tiny red" data-action="fire-staff" data-shop="${shop.id}" data-idx="${i}">解雇</button></div>`).join('');
  return `<div class="section-title">在岗 ${si.count}/${si.slots} · 服务加成 +${serviceBonusOf(shop)}</div>
    ${people||'<p>还没有人手，流水只能发挥一小部分。</p>'}
    <div class="modal-actions">
      ${!si.full||!si.specialOk?`<button class="btn green" data-action="quick-hire" data-shop="${shop.id}">
        ${si.full?'替换一人，换聘':'招一名'}${role} · ${money(staffTerms(role).salary)}/月</button>`:''}
      <button class="btn cream" data-action="talent-market" data-shop="${shop.id}">去人才市场</button></div>
    <p class="muted">每次培训服务 +10，最高 100。提升服务会增加繁荣目标，也能发挥手艺路线的优势。</p>`;
}
function shopLedgerHTML(shop,f){
  const ctx=quoteContext(shop), q=dayQuote(shop,state.day,ctx);
  const sourceNames=ctx.buildings.filter(k=>ctx.b.adapt[k]).map(k=>BUILDINGS[k].name).join('、');
  const items=[['专线',q.craft],['店铺外观',q.facade],['邻铺同款',ctx.match],['改装',q.fit],['后门与夜场',q.back],['街面治安',q.order],['共建',q.work],['人情',ctx.social],['分流',-ctx.network.competition],['连锁',ctx.network.chain],['招牌带客',ctx.network.referral],['巴士',q.link],['沿线交通',q.transit],['年代',q.era],['月度风潮',q.season],
    ['事件',Math.round(100*(q.event-1))],['外街供货省进货费',ctx.network.supply]];
  const effects=items.filter(([,v])=>v).map(([label,n])=>`<span>${label} ${n>0?'+':''}${Number(n.toFixed(1))}%</span>`).join('');
  return `<div class="receipt">${shop.partialLedger?'迁移后本月已收':'本月已收'} ${money(shop.monthRevenue)} · 已记进货 ${money(shop.monthStock)}
    ${shop.lastProfit==null?'':' · 上月实结 '+signed(shop.lastProfit)}<br>
    未来 30 天预估　流水 ${money(f.revenue)} − 进货 ${money(f.stock)} − 固定费用 ${money(f.fixed)} ＝ <b>${signed(f.profit)}</b></div>
    <p class="muted">专线月费 ${money(routeTotals(shop).fee)}${dualMaster(shop)?'（双线满级，已享八折）':''} · 进货占流水 ${(stockRate(shop,ctx.network)*100).toFixed(1)}%</p>
    <div class="section-title">今天谁来光顾</div><p class="muted">${sourceNames||'零散过路客'} · 环境指数 ${q.env.toFixed(2)} · 知名度 ×${(1+ctx.fame).toFixed(2)}</p>
    <div class="breakdown">${effects||'暂无额外加成'}</div>
    ${ctx.network.competition?`<p class="warn-banner">本街 ${ctx.network.same} 家同业、${ctx.network.substitutes} 家相近业态，其中 ${ctx.network.nearby} 家紧邻。分流按流水扣减，房租工资不会跟着降。可做出不同专线，或换街开分店。</p>`:''}
    ${ctx.network.referrers.length?`<p class="muted">招牌带客来自 ${ctx.network.referrers.map(s=>doorById(s.doorId).name+bizOf(s).name).join('、')}，上限 +${REFERRAL_CAP}%。</p>`:''}
    <div class="section-title">繁荣目标 ${Math.round(prosperityTarget(shop))} / 100</div>
    <div class="breakdown"><span>基础 ${ctx.b.basePros}</span><span>硬装 +${HARD[shop.hard].bonus}</span><span>设备 +${EQUIP[shop.equip].bonus}</span>
      <span>服务 +${serviceBonusOf(shop)}</span><span>专线 +${routeTotals(shop).bonus}</span><span>口碑 +${shop.repBonus}</span>
      <span>定价 ${ctx.price.pros}</span>${shop.rented?'':'<span>自有 +2</span>'}</div>
    <p class="muted">月末向目标靠拢 25%。预估保持当前人手、街景和繁荣不变，计入日历、周末与风潮到期。各项增幅按所属环节计算。</p>`;
}
function openShopModal(shopId,pane='routes'){
  const s=findShop(shopId);
  if(!s){closeModal(); return;}
  if(shopStreet(s)!==activeStreet()) selectStreet(shopStreet(s));
  state.selectedShopId=s.id;
  const b=bizOf(s), door=doorById(s.doorId), si=staffInfo(s), f=forecast(s);
  const near=BUILDINGS[adjacentBuildingId(s.doorId)];
  const tabs={routes:'专线',base:'店面',fit:'改装',staff:'店员 '+si.count+'/'+si.slots,ledger:'查账'};
  const tabHTML=Object.entries(tabs).map(([key,name])=>`<button class="tab ${key===pane?'active':''}" data-action="shop-pane" data-shop="${s.id}" data-pane="${key}">${name}</button>`).join('');
  const content=pane==='fit'?shopFitoutsHTML(s,f):pane==='staff'?shopStaffHTML(s):pane==='base'?shopBaseHTML(s,f):pane==='ledger'?shopLedgerHTML(s,f):shopRoutesHTML(s,f);
  openModal(panelHead(b.name+' · '+STREETS[door.street].name+door.name,
    '资金 '+money(state.cash)+' · '+(s.rented?'租金 '+money(rentOf(s))+'/月':'自有铺面')+' · '+(near?'紧邻'+near.name:'无紧邻建筑'))+
    agingBanner(s)+`<div class="shop-summary"><button class="shop-sample" data-action="look" data-target="${s.id}" aria-label="翻新店铺外观">${storefront(s)}<span>${FACADES[storeStyle(s)].name} · 翻新 ›</span></button>
     <div class="stat-grid">
      <div class="stat"><span>日流水</span><b>${money(f.daily)}</b></div><div class="stat"><span>预计 30 天利润</span><b>${signed(f.profit)}</b></div>
      <div class="stat"><span>繁荣 → 目标</span><b>${Math.round(s.prosperity)} → ${Math.round(prosperityTarget(s))}</b></div>
      <div class="stat"><span>预计 30 天支出</span><b>${money(f.cost)}</b></div></div></div>
      ${outlook(f)}${closedFor(s)?`<div class="warn-banner">停业中，还有 ${closedFor(s)} 天。房租和工资照付。</div>`:''}
      ${!si.full||!si.specialOk?`<button class="warn-banner wide-action" data-action="shop-pane" data-shop="${s.id}" data-pane="staff">${si.full?'':'人手不足 '}${si.specialOk?'':'缺'+b.special+'，流水 ×0.72'} · 去补员 ›</button>`:''}
      <div class="tabs shop-tabs">${tabHTML}</div>${content}
      <div class="modal-actions"><button class="btn cream" data-action="open-build" data-door="${s.doorId}">原址转行</button>
        <button class="btn tiny red" data-action="open-demolish" data-shop="${s.id}">拆除</button><span class="spacer"></span>
        <button class="btn green" data-action="close-modal">回到街上</button></div>`,'shop-'+s.id+'-'+pane);
}

// 只填空岗，优先专业岗位。预览和录用共用同一份岗位、服务值和工资，不提前抽取姓名。
function staffingPlan(id,profitOnly=false){ return frozen(()=>staffingPlanNow(id,profitOnly)); }
function staffingPlanNow(id,profitOnly){
  const rows=[];
  let vacancies=0,wages=0,delta=0;
  for(const shop of streetShops(id)){
    const si=staffInfo(shop);
    if(si.full) continue;
    const roles=Array.from({length:si.slots-si.count},(_,i)=>i===0 && !si.specialOk?bizOf(shop).special:'店员');
    const after={...shop,staff:shop.staff.concat(roles.map(staffTerms))};
    const profit=forecast(after).profit-forecast(shop).profit;
    const salary=monthlyFixed(after)-monthlyFixed(shop);
    const selected=!profitOnly || profit>0;
    rows.push({shop,roles,profit,salary,selected});
    if(selected){
      vacancies+=roles.length;
      wages+=salary;
      delta+=profit;
    }
  }
  return {rows,vacancies,wages,delta};
}
function staffStreet(id,profitOnly=false){
  if(!state.streets[id] || activeStreet()!==id) return false;
  const plan=staffingPlan(id,profitOnly);
  if(!plan.vacancies) return false;
  for(const row of plan.rows){
    if(row.selected) row.shop.staff.push(...row.roles.map(makeGenericStaff));
  }
  logEvent('人事',STREETS[id].name+'补齐 '+plan.vacancies+' 个空岗，每月增加工资 '+money(plan.wages)+'。');
  toast('新招 '+plan.vacancies+' 位员工 · 工资按月结算','ok');
  return true;
}
function openStaffPlan(only=true){
  const id=activeStreet(),p=staffingPlan(id,only);
  const switcher=[['gain','仅补增利店'],['all','全部补齐']].map(([key,label])=>
    `<button class="tab ${(key==='gain')===only?'active':''}" data-action="staff-plan" data-mode="${key}">${label}</button>`).join('');
  const rows=p.rows.map(r=>`<div class="upgrade-row ${r.selected?'':'omit-hire'}">
    <div class="upgrade-info"><b>${shopLabel(r.shop)}</b><span>${r.roles.join('、')} · 月薪增加 ${money(r.salary)}</span></div>
    <b>${r.selected?'':'跳过　'}${signed(r.profit)}</b></div>`).join('');
  openModal(panelHead('街道招工栏',STREETS[id].name+' · 服务 72 · 优先补齐专业岗位')+
    `<div class="tabs shop-tabs">${switcher}</div>
    <div class="info-banner">本次拟招 ${p.vacancies} 人，每月工资增加 ${money(p.wages)}，扣除工资和进货后，预计 30 天利润变化 <b>${signed(p.delta)}</b>。</div>
    <div class="section-title">岗位与月薪 · 预计 30 天利润变化</div>
    ${rows||'<p>本街没有空岗。</p>'}
    <p class="muted">只填补空岗，现有人员和人才市场名单保留。满员店铺如需换聘，请到店内安排。</p>
    <div class="modal-actions"><button class="btn green" data-action="staff-street" data-street="${id}" data-mode="${only?'gain':'all'}" ${p.vacancies?'':'disabled'}>确认录用 ${p.vacancies} 人</button>
    <button class="btn cream" data-action="close-modal">取消</button></div>`);
}
