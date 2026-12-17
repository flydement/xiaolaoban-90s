'use strict';

/* ============================================================
   弹窗基础
   ============================================================ */
function openModal(html){
  modalOpen = true;
  document.getElementById('modal-root').innerHTML =
    '<div class="modal-backdrop"><div class="modal-card">' + html + '</div></div>';
}
function closeModal(){
  modalOpen = false;
  pendingEvent = null;
  document.getElementById('modal-root').innerHTML = '';
  acc = 0;
}

function openIntro(){
  openModal(
    '<div class="intro-kicker">1992 · 春 · 城南</div>' +
    '<h2>小老板：一条街的 90 年代</h2>' +
    '<p>你揣着 ¥25,000 来到梧桐街。街上有学校、居民小区、写字楼和派出所，九个门面正等着新老板——从路边小铺一路做到整栋大酒店。街上的人只认实惠和热闹，开店、升级、混人情，把小生意做成整条街的招牌。</p>' +
    '<ul class="intro-list">' +
      '<li><b>点空铺</b>：租下门面、选业态，开始营业。</li>' +
      '<li><b>点店铺</b>：看流水、繁荣度，升级硬装设备、雇人或拆改。</li>' +
      '<li><b>看右侧面板</b>：和校长、街道办主任打交道，招募员工，关注事件预警。</li>' +
      '<li><b>注意环境</b>：学校客流养活的店，学校一搬就难受；早点知道就能少亏钱。</li>' +
    '</ul>' +
    '<div class="intro-goal"><b>阶段目标</b>：从 1 级升到 5 级——2 级开中铺，3 级开街机厅，4 级租下 9 号整栋，5 级把大酒店或百货商场开起来；同时撑过学校搬迁，找到新的赚钱门路。</div>' +
    '<div class="modal-actions"><button class="btn green" data-action="start-game"><span>开始营业</span></button></div>' +
    '<div class="modal-note">本地版使用简化经营模型：每天自动结算流水，月底扣房租、工资与水电；右上角可暂停或加速，快捷键：空格暂停、1/2/4 调速。</div>'
  );
}

/* ============================================================
   建设 / 店铺弹窗
   ============================================================ */
function previewShop(biz, size){
  return {bizId:biz.id, size, hard:0, equip:0, prosperity:biz.basePros, repBonus:0, staff:[{role:'店员', service:70, salary:0}]};
}

function openBuildModal(doorId){
  const door = doorById(doorId);
  if(!door) return;
  if(door.size==='medium' && state.level<2){ toast('中铺要小老板 2 级才开放租赁，先开小铺攒经验吧','warn'); return; }
  if(door.size==='large' && state.level<4){ toast('9号整栋要小老板 4 级才开放招租','warn'); return; }
  const list = Object.values(BIZ).filter(b=>b.size===door.size).sort((a,b)=> a.tier-b.tier || a.build-b.build);
  const adjId = adjacentBuildingId(door.id);
  const adj = adjId ? BUILDINGS[adjId] : null;
  const rows = list.map(b=>{
    const unlocked = b.tier <= state.level;
    const afford = state.cash >= b.build;
    const adaptNames = Object.keys(b.adapt).filter(k=>state.buildingIds.indexOf(k)!==-1)
      .map(k=>BUILDINGS[k].name + '×' + b.adapt[k]).join('、') || '暂无适配建筑';
    const pv = previewShop(b, door.size); pv.doorId = door.id;
    const prev = predictedDaily(pv);
    const adjRate = adj ? (b.adapt[adjId]||0) : 0;
    const adjNote = adj ? (adjRate ? (' · 紧邻' + adj.name + ' +' + (0.12*adjRate).toFixed(2) + '环境') : (' · 与相邻' + adj.name + '不适配')) : ' · 相邻为空地';
    const btn = unlocked
      ? '<button class="btn ' + (afford?'green':'') + '" data-action="build-shop" data-door="' + door.id + '" data-biz="' + b.id + '" ' + (afford?'':'disabled') + '><span>' + (afford?'开张 ':'资金不足 ') + money(b.build) + '</span></button>'
      : '<span class="chip">小老板 ' + b.tier + ' 级解锁</span>';
    return '<div class="biz-option ' + (unlocked?'':'locked') + '">' +
      '<span class="biz-icon" style="background:' + b.color + '">' + b.icon + '</span>' +
      '<div class="biz-main">' +
        '<div class="biz-name"><b>' + b.name + '</b><small>Lv.' + b.tier + '</small>' + (b.special?'<small>需' + b.special + '</small>':'') + '</div>' +
        '<div class="biz-desc">' + b.desc + '</div>' +
        '<div class="biz-stats">建店 ' + money(b.build) + ' · 基准客流 ' + b.traffic + ' · 客单价 ¥' + b.price + ' · 适配：' + adaptNames + '</div>' +
        '<div class="biz-stats">上手日流水约 <b>¥' + fmt(prev) + '</b>' + adjNote + '（基础繁荣度、单人看店；升级和满员后更高）</div>' +
      '</div>' +
      '<div class="biz-action">' + btn + '</div>' +
    '</div>';
  }).join('');
  openModal(
    '<div class="modal-head">' +
      '<div class="modal-icon" style="background:#d9c49c">' + (door.size==='large'?'🏨':(door.size==='medium'?'🏬':'🏪')) + '</div>' +
      '<div class="modal-title"><h2>' + door.name + ' · ' + SIZE_TYPES[door.size].name + '</h2>' +
      '<div class="muted">月租 ' + money(SIZE_TYPES[door.size].rent) + ' · 自有可买 ' + money(SIZE_TYPES[door.size].buy) + ' · 手头资金 ' + money(state.cash) + ' · 相邻：' + (adj ? (adj.icon + ' ' + adj.name + '（紧邻适配业态额外加成）') : '空地／施工中') + '</div></div>' +
      '<button class="btn ghost close-x" data-action="close-modal"><span>✕</span></button>' +
    '</div>' +
    '<div class="info-banner">选一个业态开张。地图上这间门面紧邻的建筑会带来“紧邻加成”：适配的业态环境指数更高。每月还要付房租、工资和水电。</div>' +
    '<div class="biz-list">' + rows + '</div>'
  );
}

function buildShop(doorId, bizId){
  const door = doorById(doorId);
  const b = BIZ[bizId];
  if(!door || !b) return;
  if(shopByDoor(doorId)){ toast('这个门面已经有店了','warn'); return; }
  if(b.size!==door.size){ toast('门面规格不符','warn'); return; }
  if(door.size==='medium' && state.level<2){ toast('中铺要小老板 2 级才开放','warn'); return; }
  if(door.size==='large' && state.level<4){ toast('9号整栋要小老板 4 级才开放','warn'); return; }
  if(b.tier>state.level){ toast('这个业态还没解锁','warn'); return; }
  if(state.cash < b.build){ toast('资金不足','warn'); return; }
  state.cash -= b.build;
  const shop = {
    id: state.nextShopId++, doorId, bizId, size:door.size, rented:true,
    hard:0, equip:0, staff:[{name:randName(), role:'店员', service:70, salary:600}],
    prosperity:b.basePros, repBonus:0, monthRevenue:0, builtDay:state.day
  };
  state.shops.push(shop);
  state.selectedShopId = shop.id;
  logEvent('开业', '在' + door.name + '开了一家' + b.name + '，建店投入 ' + money(b.build) + '；先招了一名店员看店。');
  toast('🎉 ' + door.name + '的' + b.name + '开张了！','ok');
  checkLevel();
  save();
  render();
  openShopModal(shop.id);
}

function openShopModal(shopId){
  const shop = findShop(shopId);
  if(!shop){ closeModal(); return; }
  state.selectedShopId = shop.id;
  const b = bizOf(shop), door = doorById(shop.doorId), si = staffInfo(shop);
  const rev = predictedDaily(shop);
  const ft = fameTierFor(famePoints());
  const target = prosperityTarget(shop);
  const serviceBonus = serviceBonusOf(shop);
  const adjId = adjacentBuildingId(shop.doorId);
  const adj = adjId ? BUILDINGS[adjId] : null;
  const adjBonus = adjacencyBonus(shop);
  const adjText = adj ? (adj.icon + ' ' + adj.name + (adjBonus ? '（紧邻 +' + adjBonus.toFixed(2) + ' 环境）' : '（与本题材不适配）')) : '空地／施工中';
  const hardMax = 3, equipMax = 2;
  const hardNext = shop.hard < hardMax ? shop.hard+1 : null;
  const equipNext = shop.equip < equipMax ? shop.equip+1 : null;
  const hCost = hardNext ? hardCostOf(shop, hardNext) : 0;
  const eCost = equipNext ? equipCostOf(shop, equipNext) : 0;

  let staffRows = shop.staff.map((st,i)=>
    '<div class="staff-row">' +
      '<span class="role-tag ' + (st.role!=='店员'?'spec':'') + '">' + st.role + '</span>' +
      '<span class="staff-name">' + st.name + '</span>' +
      '<span class="muted">服务 ' + st.service + '</span>' +
      '<span>¥' + fmt(st.salary) + '/月</span>' +
      '<button class="btn tiny red" data-action="fire-staff" data-shop="' + shop.id + '" data-idx="' + i + '"><span>解雇</span></button>' +
    '</div>'
  ).join('');
  if(!staffRows) staffRows = '<div class="empty-note">还没有员工，店里没人干活可不行。</div>';

  const needsHire = !si.full || !si.specialOk;
  let hireLabel = '快速补员';
  if(!si.specialOk && b.special){ hireLabel = si.full ? ('换聘' + b.special + '（辞退一人）') : ('雇佣' + b.special); }
  const hireRole = (b.special && !si.specialOk) ? b.special : '店员';
  const hireSalary = round50(ROLE_BASE[hireRole]*1.1);

  const buyLevel = shop.size==='small' ? 2 : (shop.size==='medium' ? 3 : 5);
  const canBuySmall = shop.rented && state.level>=buyLevel;
  const buyPrice = SIZE_TYPES[shop.size].buy;
  let buyBtn = '';
  if(shop.rented){
    if(canBuySmall){
      buyBtn = '<button class="btn cream" data-action="buy-door" data-shop="' + shop.id + '" ' + (state.cash>=buyPrice?'':'disabled') + '><span>' + (state.cash>=buyPrice?'买下' + (shop.size==='large'?'整栋':'铺面') + ' ':'资金不足 ') + money(buyPrice) + '</span></button>';
    } else {
      buyBtn = '<button class="btn cream" disabled><span>小老板 ' + buyLevel + ' 级可买此' + (shop.size==='large'?'栋':'铺') + '</span></button>';
    }
  }

  openModal(
    '<div class="modal-head">' +
      '<div class="modal-icon" style="background:' + b.color + '">' + b.icon + '</div>' +
      '<div class="modal-title"><h2>' + b.name + '</h2>' +
        '<div class="muted">' + door.name + ' · ' + SIZE_TYPES[shop.size].name + ' · ' + (shop.rented?('租铺 ' + money(rentOf(shop)) + '/月'):'自有铺面') + ' · 业态 Lv.' + b.tier + (b.special?(' · 需' + b.special):'') + ' · 相邻：' + adjText + '</div>' +
      '</div>' +
      '<button class="btn ghost close-x" data-action="close-modal"><span>✕</span></button>' +
    '</div>' +
    '<div class="stat-grid">' +
      '<div class="stat"><span>预计日流水</span><b>' + money(rev) + '</b><small>环境指数 ' + envIndex(shop).toFixed(2) + ' · 知名度 ×' + (1+ft.bonus).toFixed(2) + '</small></div>' +
      '<div class="stat"><span>繁荣度</span><b>' + Math.round(shop.prosperity) + '<em>/100</em></b><small>目标 ' + Math.round(target) + ' · 每月靠拢 25%</small></div>' +
      '<div class="stat"><span>员工</span><b>' + si.count + '<em>/' + si.slots + '</em></b><small>' + (si.full?'人手齐了':('还缺 ' + (si.slots-si.count) + ' 人')) + (b.special ? (si.specialOk?' · '+b.special+'在岗':(' · 缺' + b.special)) : '') + '</small></div>' +
      '<div class="stat"><span>预计月支出</span><b>' + money(monthlyCostEstimate(shop)) + '</b><small>房租 + 工资 + 水电维护</small></div>' +
    '</div>' +
    (needsHire ? '<div class="warn-banner">⚠️ ' + (!si.full ? '人手不足，效率打折扣。' : '') + (b.special && !si.specialOk ? ('缺少' + b.special + '，营收 ×0.72。') : '') + ' 点下方“' + hireLabel + '”补上。</div>' : '') +
    '<div class="section-title"><span>🏷️ 繁荣度构成</span></div>' +
    '<div class="breakdown">' +
      '<span>基础 ' + b.basePros + '</span>' +
      '<span>硬装 +' + HARD[shop.hard||0].bonus + '</span>' +
      '<span>设备 +' + EQUIP[shop.equip||0].bonus + '</span>' +
      '<span>服务 +' + serviceBonus + '</span>' +
      '<span>人气 +' + (shop.repBonus||0) + '</span>' +
      '<span>紧邻 ' + (adj ? (adj.name + (adjBonus ? ' +' + adjBonus.toFixed(2) : '')) : '无') + '</span>' +
      '<span>目标 ' + Math.round(target) + ' / 当前 ' + Math.round(shop.prosperity) + '</span>' +
    '</div>' +
    '<div class="section-title"><span>🔨 升级</span></div>' +
    '<div class="upgrade-row">' +
      '<div class="upgrade-info"><b>硬装：Lv.' + shop.hard + ' ' + HARD[shop.hard].name + '</b>' +
      '<span>' + (hardNext ? ('下一级 ' + HARD[hardNext].name + '：繁荣 +' + HARD[hardNext].bonus + '，客单价 +' + Math.round((HARD[hardNext].price-1)*100) + '%。提升整体档次。') : '硬装已到顶（本原型最高 3 级）。') + '</span></div>' +
      (hardNext
        ? '<button class="btn ' + (state.cash>=hCost?'teal':'') + '" data-action="upgrade-hard" data-shop="' + shop.id + '" ' + (state.cash>=hCost?'':'disabled') + '><span>' + (state.cash>=hCost?'升级 ':'资金不足 ') + money(hCost) + '</span></button>'
        : '<span class="chip">已满级</span>') +
    '</div>' +
    '<div class="upgrade-row">' +
      '<div class="upgrade-info"><b>设备：Lv.' + shop.equip + ' ' + EQUIP[shop.equip].name + '</b>' +
      '<span>' + (equipNext ? ('下一级 ' + EQUIP[equipNext].name + '：繁荣 +' + EQUIP[equipNext].bonus + '，转化 +' + Math.round(EQUIP[equipNext].conv*100) + '%，月维护 ' + Math.round(EQUIP[equipNext].maint*1000)/10 + '%。') : '设备已到顶（本原型最高 2 级）。') + '</span></div>' +
      (equipNext
        ? '<button class="btn ' + (state.cash>=eCost?'teal':'') + '" data-action="upgrade-equip" data-shop="' + shop.id + '" ' + (state.cash>=eCost?'':'disabled') + '><span>' + (state.cash>=eCost?'升级 ':'资金不足 ') + money(eCost) + '</span></button>'
        : '<span class="chip">已满级</span>') +
    '</div>' +
    '<div class="section-title"><span>👥 员工</span></div>' +
    staffRows +
    '<div class="modal-actions">' +
      (needsHire ? '<button class="btn gold" data-action="quick-hire" data-shop="' + shop.id + '"><span>' + hireLabel + ' · ' + hireRole + ' ¥' + fmt(hireSalary) + '/月</span></button>' : '') +
      buyBtn +
      '<span class="spacer"></span>' +
      '<button class="btn tiny red" data-action="open-demolish" data-shop="' + shop.id + '"><span>拆除改建</span></button>' +
    '</div>' +
    '<div class="modal-note">快速补员会按需生成一名普通员工：' + hireRole + '，服务 72，月薪约 ' + money(hireSalary) + '。拆改会损失装修投入，只返还少量设备残值。</div>'
  );
}

function upgradeHard(shopId){
  const shop = findShop(shopId); if(!shop) return;
  const next = shop.hard+1;
  if(next>3){ toast('硬装已满级','warn'); return; }
  const cost = hardCostOf(shop, next);
  if(state.cash < cost){ toast('资金不足','warn'); return; }
  state.cash -= cost; shop.hard = next;
  const b = bizOf(shop);
  logEvent('升级', b.name + '硬装升到 Lv.' + next + ' ' + HARD[next].name + '，花了 ' + money(cost) + '。');
  toast('🔨 硬装升级完成','ok');
  save(); render(); openShopModal(shop.id);
}
function upgradeEquip(shopId){
  const shop = findShop(shopId); if(!shop) return;
  const next = shop.equip+1;
  if(next>2){ toast('设备已满级','warn'); return; }
  const cost = equipCostOf(shop, next);
  if(state.cash < cost){ toast('资金不足','warn'); return; }
  state.cash -= cost; shop.equip = next;
  const b = bizOf(shop);
  logEvent('升级', b.name + '设备升到 Lv.' + next + ' ' + EQUIP[next].name + '，花了 ' + money(cost) + '。');
  toast('⚙️ 设备升级完成','ok');
  save(); render(); openShopModal(shop.id);
}
function buyDoor(shopId){
  const shop = findShop(shopId); if(!shop || !shop.rented) return;
  const allowed = (shop.size==='small' && state.level>=2) || (shop.size==='medium' && state.level>=3) || (shop.size==='large' && state.level>=5);
  if(!allowed){ toast('等级不够，还不能买' + (shop.size==='large'?'整栋':'铺'),'warn'); return; }
  const price = SIZE_TYPES[shop.size].buy;
  if(state.cash < price){ toast('资金不足','warn'); return; }
  state.cash -= price; shop.rented = false;
  const b = bizOf(shop);
  logEvent('置业', '买下了' + doorById(shop.doorId).name + '（' + b.name + '），花了 ' + money(price) + '，以后不用再交房租。');
  toast('🏠 买下铺面，从此不用交租','ok');
  save(); render(); openShopModal(shop.id);
}
function quickHire(shopId){
  const shop = findShop(shopId); if(!shop) return;
  const b = bizOf(shop), slots = SIZE_TYPES[shop.size].slots, si = staffInfo(shop);
  let role = (b.special && !si.specialOk) ? b.special : '店员';
  // 若满员且需要换特殊员工，先辞退一名非目标角色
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
  save(); render(); openShopModal(shop.id);
}
function fireStaff(shopId, idx){
  const shop = findShop(shopId); if(!shop) return;
  const i = Number(idx);
  if(!shop.staff[i]) return;
  const st = shop.staff.splice(i,1)[0];
  logEvent('人事', bizOf(shop).name + '辞退了' + st.name + '（' + st.role + '）。');
  toast('已辞退 ' + st.name,'warn');
  save(); render(); openShopModal(shop.id);
}
function openDemolishConfirm(shopId){
  const shop = findShop(shopId); if(!shop) return;
  const b = bizOf(shop), door = doorById(shop.doorId);
  const paidHard = HARD.slice(1, (shop.hard||0)+1).reduce((a,h)=> a + Math.round(h.cost*SIZE_TYPES[shop.size].hardFactor), 0);
  const paidEquip = EQUIP.slice(1, (shop.equip||0)+1).reduce((a,e)=> a + round50(b.build*e.costMult), 0);
  const refund = Math.round((b.build + paidHard + paidEquip) * 0.2);
  openModal(
    '<div class="confirm-card">' +
      '<h2>拆掉' + b.name + '？</h2>' +
      '<p style="font-size:13px;line-height:1.7">' + door.name + '会重新变成空铺。装修投入不退，只返还约 20% 的设备残值：<b>' + money(refund) + '</b>。店内员工会一并离开。</p>' +
      '<div class="confirm-actions">' +
        '<button class="btn red" data-action="do-demolish" data-shop="' + shop.id + '" data-refund="' + refund + '"><span>确认拆除（返还 ' + money(refund) + '）</span></button>' +
        '<button class="btn cream" data-action="open-shop" data-id="' + shop.id + '"><span>再想想</span></button>' +
      '</div>' +
    '</div>'
  );
}
function demolishShop(shopId, refund){
  const idx = state.shops.findIndex(s=>s.id===shopId);
  if(idx<0) return;
  const shop = state.shops[idx];
  const b = bizOf(shop);
  state.shops.splice(idx,1);
  state.cash += Number(refund)||0;
  if(state.selectedShopId === shopId) state.selectedShopId = null;
  logEvent('拆改', '拆掉了' + bizOf(shop).name + '，' + doorById(shop.doorId).name + '恢复为空铺，返还残值 ' + money(refund) + '。');
  toast('已拆除，门面空出来了','ok');
  closeModal();
  save(); render();
}

/* ============================================================
   人物 / 人才
   ============================================================ */
function giftNpc(key, kind){
  const npc = state.npcs[key];
  if(!npc) return;
  if(key==='principal' && state.buildingIds.indexOf('school')===-1){ toast('学校已经搬走，校长也调任了，这份人情暂时用不上','warn'); return; }
  if(state.day - npc.lastGiftDay < 30){
    const left = 30 - (state.day - npc.lastGiftDay);
    toast('这个月已经表示过心意了，' + left + ' 天后再来','warn');
    return;
  }
  const cost = kind==='pref' ? 200 : 80;
  const gain = kind==='pref' ? 12 : 5;
  if(state.cash < cost){ toast('资金不足，买不起礼物','warn'); return; }
  state.cash -= cost;
  npc.favor = Math.min(100, npc.favor + gain);
  npc.lastGiftDay = state.day;
  const who = key==='principal' ? '校长' : '街道办主任';
  const giftName = kind==='pref' ? (key==='principal'?'一盒好茶叶':'两瓶好酒加土特产') : '一袋水果';
  logEvent('人情', '给' + who + '送了' + giftName + '（' + money(cost) + '），好感 +' + gain + '，现在 ' + npc.favor + '。');
  toast('🎁 给' + who + '送了礼，好感 +' + gain,'ok');
  save(); render();
}

function assignCandidate(candId){
  const idx = state.candidates.findIndex(c=>c.id===candId);
  if(idx<0) return;
  const cand = state.candidates[idx];
  const shop = state.selectedShopId ? findShop(state.selectedShopId) : null;
  if(!shop){ toast('先点街上的一家店把它选中，再来这里录用员工','warn'); return; }
  const slots = SIZE_TYPES[shop.size].slots;
  if(shop.staff.length >= slots){ toast('这家店员工已满。可以进店解雇一人，或用“快速补员”换聘','warn'); return; }
  state.candidates.splice(idx,1);
  shop.staff.push({name:cand.name, role:cand.role, service:cand.service, salary:cand.salary});
  const b = bizOf(shop);
  logEvent('人事', '录用了' + cand.name + '（' + cand.role + '，服务 ' + cand.service + '）到' + b.name + '，月薪 ' + money(cand.salary) + '。');
  toast('👥 ' + cand.name + ' 已到 ' + b.name + ' 上班','ok');
  save(); render();
}

/* ============================================================
   渲染
   ============================================================ */
function headerHTML(){
  const d = getDate(state.day);
  const pts = famePoints();
  const ft = fameTierFor(pts);
  const prog = ft.next ? Math.max(0, Math.min(100, Math.round((pts-ft.min)/(ft.next-ft.min)*100))) : 100;
  const paused = state.paused;
  function speedBtn(v, label){
    const active = v===0 ? paused : (!paused && state.speed===v);
    return '<button class="speed-btn ' + (active?'active':'') + '" data-action="set-speed" data-speed="' + v + '"><span>' + label + '</span></button>';
  }
  return '<header class="topbar">' +
    '<div class="brand"><div class="logo-badge">小</div><div class="brand-text"><span class="brand-title">小老板</span><span class="brand-sub">一条街的 90 年代</span></div></div>' +
    '<div class="hud">' +
      '<div class="hud-cell"><span class="k">日期</span><span class="v">' + d.str + '</span></div>' +
      '<div class="hud-cell cash ' + (state.cash<0?'negative':'') + '"><span class="k">资金</span><span class="v">' + money(state.cash) + '</span></div>' +
      '<div class="hud-cell"><span class="k">小老板等级</span><span class="v">Lv.' + state.level + ' ' + levelName(state.level) + '</span></div>' +
      '<div class="hud-cell fame fame-cell"><span class="k">街道知名度 · ' + ft.name + '</span><span class="fame-line"><span class="v">' + pts + '</span><span class="pts">' + (ft.next ? ('下一档 ' + ft.next) : '已到顶') + '</span></span><div class="bar"><i style="width:' + prog + '%"></i></div></div>' +
    '</div>' +
    '<div class="time-box">' + speedBtn(0,'⏸') + speedBtn(1,'1×') + speedBtn(2,'2×') + speedBtn(4,'4×') + '</div>' +
  '</header>';
}

function buildingsHTML(){
  let cards = state.buildingIds.map((id,idx)=>{
    const b = BUILDINGS[id];
    const dup = state.buildingIds.indexOf(id) !== idx;
    const chips = b.safe
      ? '<span>治安覆盖 +25</span><span>建筑繁荣 ' + b.bpros + '</span>'
      : '<span>人流 ' + b.traffic + '</span><span>消费 ' + b.consume + '</span><span>治安 ' + b.police + '</span><span>繁荣 ' + b.bpros + '</span>';
    return '<div class="bcard" style="--tone:' + b.tone + '">' +
      '<div class="bcard-top"><span class="bicon">' + b.icon + '</span><div class="bname"><b>' + b.name + (dup?'（新）':'') + '</b><span>' + b.group + '</span></div></div>' +
      '<div class="bchips">' + chips + '</div>' +
      '<div class="bdesc">' + b.desc + '</div>' +
    '</div>';
  }).join('');
  if(state.plot){
    cards += '<div class="bcard plot"><div class="bcard-top"><span class="bicon">🏗️</span><div class="bname"><b>' + state.plot.name + '</b><span>施工中 · ' + state.plot.daysLeft + ' 天后新写字楼落成</span></div></div>' +
      '<div class="bchips"><span>暂时空置</span></div><div class="bdesc">围挡里面叮叮当当，新的客流正在路上。</div></div>';
  }
  return '<section class="sky-band">' +
    '<span class="sun"></span><span class="cloud c1"></span><span class="cloud c2"></span>' +
    '<div class="street-title"><span class="street-name">' + STREET + '</span><span class="street-sub">城南 · 1992</span></div>' +
    '<div class="buildings">' + cards + '</div>' +
  '</section>';
}

function shopCardHTML(shop){
  const b = bizOf(shop), door = doorById(shop.doorId), si = staffInfo(shop), rev = predictedDaily(shop);
  const pros = Math.round(shop.prosperity);
  const issues = [];
  if(si.count===0) issues.push('<span class="mini-tag issue">缺员工</span>');
  else if(!si.full) issues.push('<span class="mini-tag issue">缺员 ' + (si.slots-si.count) + '</span>');
  if(b.special && !si.specialOk) issues.push('<span class="mini-tag issue">缺' + b.special + '</span>');
  return '<article class="shop-card" data-action="open-shop" data-id="' + shop.id + '" style="--shop:' + b.color + '">' +
    '<div class="awning"></div>' +
    '<div class="signboard"><span class="sign-left">' + b.icon + ' ' + b.name + '</span><span class="tier-badge">Lv.' + b.tier + '</span></div>' +
    '<div class="facade"><i class="win"></i><i class="door"></i><i class="win"></i></div>' +
    '<div class="shop-meta">' +
      '<div class="rev-row"><span>日流水</span><b>' + money(rev) + '</b></div>' +
      '<div class="pros-row"><span>繁荣 ' + pros + '</span><div class="bar"><i style="width:' + Math.min(100,pros) + '%"></i></div></div>' +
      '<div class="tag-row"><span class="mini-tag">' + door.name + '</span><span class="mini-tag">' + SIZE_TYPES[shop.size].name + '</span><span class="mini-tag">' + (shop.rented?'租':'自有') + '</span>' + issues.join('') + '</div>' +
    '</div>' +
  '</article>';
}

function emptyCardHTML(door){
  const locked = door.size==='medium' && state.level<2;
  const info = SIZE_TYPES[door.size];
  return '<article class="shop-card empty ' + (locked?'locked':'') + '" data-action="open-build" data-door="' + door.id + '">' +
    '<div class="awning" style="--shop:#b3a083"></div>' +
    '<div class="signboard" style="--shop:#83715a"><span class="sign-left">' + (locked?'🔒':'＋') + ' 空铺招租</span><span class="tier-badge">' + info.name + '</span></div>' +
    '<div class="facade empty-face"><div class="stamp">' + (locked?'2级解锁':'招租') + '</div></div>' +
    '<div class="shop-meta">' +
      '<div class="rev-row"><span>月租</span><b>' + money(info.rent) + '</b></div>' +
      '<div class="tag-row"><span class="mini-tag">' + door.name + '</span><span class="mini-tag">' + (locked?'小老板2级开放':'点我开店') + '</span></div>' +
    '</div>' +
  '</article>';
}

function streetHTML(){
  const cards = DOORS.map(door=>{
    const shop = shopByDoor(door.id);
    return shop ? shopCardHTML(shop) : emptyCardHTML(door);
  }).join('');
  return buildingsHTML() +
    '<section class="street-panel">' +
      '<div class="street-head"><h2><span>街道门面</span><span class="count-pill">' + state.shops.length + ' / 8 在营</span></h2>' +
      '<div class="today-box"><span>今日流水</span><b>' + money(state.todayRevenue) + '</b></div></div>' +
      '<div class="shops-grid">' + cards + '</div>' +
      '<div class="street-tip">点空铺开店；点店铺看详情、升级、雇人、买铺或拆改。每天结算流水，月底扣房租、工资和水电。右上角可暂停或加速。</div>' +
    '</section>';
}

function npcCardHTML(key, icon, name, role, cls, effects){
  const npc = state.npcs[key];
  const fav = npc.favor;
  const lvl = npcFavorName(fav);
  const cool = Math.max(0, 30 - (state.day - npc.lastGiftDay));
  const gone = key==='principal' && state.buildingIds.indexOf('school')===-1;
  const disabled = cool>0 || gone || state.cash<80;
  const disabledPref = cool>0 || gone || state.cash<200;
  return '<div class="npc-card">' +
    '<div class="npc-top"><span class="avatar ' + cls + '">' + icon + '</span>' +
      '<div class="npc-name"><b>' + name + '</b><span>' + role + '</span></div>' +
      '<span class="favor-pill">' + lvl + ' ' + fav + '</span></div>' +
    '<div class="favor-bar"><i style="width:' + fav + '%"></i></div>' +
    '<div class="npc-effects">' + effects + '</div>' +
    '<div class="gift-row">' +
      '<button class="btn tiny" data-action="gift" data-npc="' + key + '" data-kind="normal" ' + (disabled?'disabled':'') + '><span>普通礼 ¥80 +5</span></button>' +
      '<button class="btn tiny green" data-action="gift" data-npc="' + key + '" data-kind="pref" ' + (disabledPref?'disabled':'') + '><span>投其所好 ¥200 +12</span></button>' +
    '</div>' +
    '<div class="gift-note">' + (gone ? '学校已搬走，校长调任，不再接收礼物。' : (cool>0 ? ('本月已送礼，' + cool + ' 天后可再送。') : '每人每月可送一次礼；好感 ≥50 解锁关键便利。')) + '</div>' +
  '</div>';
}

function tabNpcsHTML(){
  const schoolNote = state.buildingIds.indexOf('school')!==-1
    ? '熟识：打听学校动向；朋友（≥50）：学校相关店铺营收 +8%；学校搬走后关系失效。'
    : '学校已搬走：相关关系不再生效。';
  return '<h3><span>👥 街坊人物</span></h3>' +
    '<p class="tab-lead">人情不是白送的。送礼涨好感，好感换消息和便利；每人每月只能送一次，不维护还会慢慢回落。</p>' +
    npcCardHTML('principal','👨‍🏫','校长','梧桐街中学 · 管学校消息','p', schoolNote) +
    npcCardHTML('director','🧑‍💼','街道办主任','梧桐街 · 管审批和检查','d',
      '朋友（≥40）：消防检查可请他出面；盟友（≥80）：全街租金再降 10%。') +
    '<p class="tab-lead" style="margin-top:4px">当前开放这两位；派出所所长、房东、供货商、市长、商会会长在后续版本加入。</p>';
}

function tabTalentHTML(){
  const shop = state.selectedShopId ? findShop(state.selectedShopId) : null;
  let sel;
  if(shop){
    const si = staffInfo(shop), b = bizOf(shop), door = doorById(shop.doorId);
    sel = '<div class="sel-strip"><b>当前选中：' + door.name + ' · ' + b.name + '</b><br>员工 ' + si.count + '/' + si.slots + ' · 月薪合计 ' + money(shop.staff.reduce((a,x)=>a+x.salary,0)) +
      (si.full ? '<br><span class="ok">已满员。要换特殊员工可在店铺里点“快速补员”。</span>' : '<br><span class="warn">还有 ' + (si.slots-si.count) + ' 个空位，可以从下面录用。</span>') + '</div>';
  } else {
    sel = '<div class="sel-strip">先在街上<b>点开一家店铺</b>，这里会显示它的员工空位。</div>';
  }
  const canAssignBase = !!(shop && shop.staff.length < SIZE_TYPES[shop.size].slots);
  const cards = state.candidates.length ? state.candidates.map(c=>{
    const isSpec = c.role!=='店员';
    const fit = shop && bizOf(shop).special===c.role ? ' <span class="chip">对口</span>' : '';
    return '<div class="cand-card"><div class="cand-top"><span class="role-tag ' + (isSpec?'spec':'') + '">' + c.role + '</span><span class="cand-name">' + c.name + '</span>' + fit + '</div>' +
      '<div class="cand-info"><span>服务 ' + c.service + '</span><span>月薪 ' + money(c.salary) + '</span></div>' +
      '<button class="btn tiny ' + (canAssignBase?'green':'') + '" data-action="assign-candidate" data-cand="' + c.id + '" ' + (canAssignBase?'':'disabled') + '><span>' + (canAssignBase?'录用到选中店铺':'先选中一家有空位的店') + '</span></button></div>';
  }).join('') : '<div class="empty-note">本月候选人都招完了，下个月会刷新一批。</div>';
  return '<h3><span>🧑‍🔧 人才市场</span></h3>' +
    '<p class="tab-lead">每月刷新 4 名候选人。小铺 1 个员工位，中铺 2 个，整栋 3 个；理发店需理发师，录像厅需放映员，街机厅需技术员，大排档/大饭店需厨师，大酒店需店长。</p>' +
    sel +
    '<h4>本月候选人</h4>' + cards +
    '<div class="tab-lead" style="margin-top:10px">特殊岗位缺人时，店铺营收会打 0.72 折；进店点“快速补员”可以直接换聘，省去等候选人的麻烦。</div>';
}

function tabEventsHTML(){
  let warn = '';
  if(state.plot){
    warn += '<div class="warn-item">🏗️ <b>学校旧址施工中</b><br>还有 ' + state.plot.daysLeft + ' 天，新写字楼落成。趁这段时间想好做哪类客人的生意。</div>';
  } else if(state.buildingIds.indexOf('school')!==-1){
    if(state.flags.rumor && state.day < MOVE_DAY){
      warn += '<div class="warn-item"><b>⚠️ 预警：学校可能要搬</b><br>街坊传闻学校将迁往新城区，约 ' + (MOVE_DAY - state.day) + ' 天后见分晓。靠学生客流吃饭的店，提前想好退路。</div>';
    } else {
      warn += '<div class="warn-item">👂 目前没有可靠预警。和校长搞好关系，消息会来得更早更准。</div>';
    }
  } else if(!state.plot) {
    warn += '<div class="warn-item">🏢 学校已搬迁，新写字楼已落成。街道客群结构已经改变。</div>';
  }
  const effs = activeEffects().map(e=>
    '<div class="effect-item"><span>' + e.label + '</span><span>剩 ' + (e.untilDay - state.day) + ' 天</span></div>'
  ).join('');
  const logs = state.eventLog.slice(-10).reverse().map(l=>
    '<div class="log-item"><div class="log-head"><span class="log-day">' + l.date + '</span><span class="log-type">' + l.type + '</span></div><p>' + l.text + '</p></div>'
  ).join('') || '<div class="empty-note">还没有消息。</div>';
  return '<h3><span>📰 事件简报</span></h3>' +
    warn +
    (effs ? '<h4>当前风潮</h4>' + effs : '') +
    '<h4>最近消息</h4>' + logs;
}

function tabReportHTML(){
  const rows = state.monthly.slice(0,8).map(m=>
    '<tr><td>' + m.label + '</td><td>' + fmt(m.rev) + '</td><td>' + fmt(m.exp) + '</td><td class="' + (m.profit>=0?'pos':'neg') + '">' + (m.profit>=0?'+':'-') + fmt(Math.abs(m.profit)) + '</td></tr>'
  ).join('');
  return '<h3><span>📊 经营报表</span></h3>' +
    '<div class="sum-grid">' +
      '<div class="sum-cell"><span>累计利润</span><b class="' + (state.cumProfit>=0?'ok':'warn') + '">' + money(state.cumProfit) + '</b></div>' +
      '<div class="sum-cell"><span>累计营收</span><b>' + money(state.totalRevenue) + '</b></div>' +
      '<div class="sum-cell"><span>手头资金</span><b>' + money(state.cash) + '</b></div>' +
      '<div class="sum-cell"><span>在营店铺</span><b>' + state.shops.length + ' / ' + DOORS.length + '</b></div>' +
    '</div>' +
    '<h4>月度结算（近 8 月）</h4>' +
    (rows ? '<table class="month-table"><thead><tr><th>月份</th><th>营收</th><th>支出</th><th>利润</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<div class="empty-note">月底结算后，这里会生成第一张报表。</div>') +
    '<p class="tab-lead" style="margin-top:10px">累计利润决定小老板等级：2 级 ¥20,000、3 级 ¥80,000、4 级 ¥250,000、5 级 ¥800,000。月底记得看报表，别只看流水——房租和工资是月底一次性扣的。</p>';
}

function tabHelpHTML(){
  let goal = '';
  if(state.level < 2){
    goal = '先开 2 家小店，把累计利润做到 ¥20,000，知名度做到 100 点（街坊都知道），升到 2 级。';
  } else if(state.level < 3){
    goal = '开 3 家店，累计利润做到 ¥80,000，知名度做到 400 点（小有名气），升到 3 级。';
  } else if(state.level < 4){
    goal = '开 5 家店，累计利润做到 ¥250,000，知名度做到 800 点（人气街），升到 4 级。';
  } else if(state.level < 5){
    goal = '开 6 家店，累计利润做到 ¥800,000，知名度做到 1,200 点（全城人气街），升到 5 级。';
  } else {
    goal = '已经是城里老板了：继续升级、换业态、应对事件，把梧桐街做成城市地标。';
  }
  return '<h3><span>📖 怎么玩</span></h3>' +
    '<div class="goal-box"><b>当前目标</b><br>' + goal + '</div>' +
    '<ol class="help-list">' +
      '<li><b>看地图</b>：街道是一张格子地图。点上方任意固定建筑可看它的客流、适配业态和相邻门面；点下方空地开店。街上走动的小人数量，直观对应周边建筑的总人流。</li>' +
      '<li><b>看相邻</b>：店铺和正上方那栋建筑是“紧邻”关系。紧邻适配建筑的门面能额外获得环境加成（+0.12 × 适配倍率）；学校搬走后原址先变工地、再变新写字楼，紧邻门面的客群也会跟着换。</li>' +
      '<li><b>看环境</b>：店铺的“环境指数”来自周边建筑。靠学校养活的店，学校一搬收入会大幅下滑；新写字楼落成后，办公客的店会涨。</li>' +
      '<li><b>升级</b>：点店铺升级硬装和设备，提高繁荣度和流水。繁荣度每月向目标值靠拢 25%。</li>' +
      '<li><b>雇人</b>：新店先配了 1 名店员；中铺需要 2 人，整栋 3 人；缺员或缺特殊岗位会让效率下降。右侧“人才”可录用候选人。</li>' +
      '<li><b>人情</b>：给校长、主任送礼涨好感，换消息和实惠；每月只能送一次。</li>' +
      '<li><b>买入</b>：2 级可买小铺，3 级可买中铺，5 级可买整栋；买下后不再交月租。</li>' +
      '<li><b>整栋</b>：4 级开放 9 号整栋招租，可开 4 级业态；5 级解锁大酒店、百货商场、影城、大饭店。</li>' +
      '<li><b>拆改</b>：环境变了不要死守。拆掉旧店换新业态，只损失装修、拿回少量残值。</li>' +
    '</ol>' +
    '<h4>操作</h4>' +
    '<p class="tab-lead">右上角 ⏸ 暂停，1× / 2× / 4× 调速；每天约 1.25 秒（1×），每月 30 天。快捷键：空格暂停/继续，1 / 2 / 4 调速。每天自动存档。</p>' +
    '<div class="modal-actions"><button class="btn cream" data-action="export-save"><span>导出存档</span></button><button class="btn cream" data-action="import-save"><span>导入存档</span></button><button class="btn cream" data-action="reset-confirm"><span>重新开始一局</span></button></div>' +
    '<div class="help-note">本地版说明：单条梧桐街、9 个门面（含整栋）、4 组固定建筑、25 种业态（1–5 级）、5 类随机事件、2 位街坊人物、6 类岗位、硬装与设备升级、存档导入导出。数值按原型简化模型运行；多街道联动、完整人物与时代系统留待后续版本。</div>';
}

function tabBodyHTML(){
  const tab = state.ui.tab || 'npcs';
  if(tab==='npcs') return tabNpcsHTML();
  if(tab==='talent') return tabTalentHTML();
  if(tab==='events') return tabEventsHTML();
  if(tab==='report') return tabReportHTML();
  return tabHelpHTML();
}

function sideTabsHTML(){
  const tabs = [['npcs','人物'],['talent','人才'],['events','事件'],['report','报表'],['help','说明']];
  return tabs.map(([k,label])=>
    '<button class="tab ' + ((state.ui.tab||'npcs')===k?'active':'') + '" data-action="tab" data-tab="' + k + '"><span>' + label + '</span></button>'
  ).join('');
}

/* ============================================================
   格子地图渲染
   ============================================================ */
function walkersHTML(){
  const colors = ['#c85a43','#3d6f8e','#2f7a62','#b8862f','#7a5aa0','#d06a8a','#b9533f'];
  const list = [];
  for(const id of state.buildingIds){
    const b = BUILDINGS[id];
    if(!b.traffic) continue;
    const n = Math.max(1, Math.round(b.traffic/88));
    for(let i=0;i<n;i++) list.push({cls:'p-'+id, color:colors[(list.length*3+2)%colors.length]});
  }
  for(let i=0;i<2;i++) list.push({cls:'p-local', color:colors[(list.length+4)%colors.length]});
  const now = performance.now()/1000;
  const capped = list.slice(0,26);
  let html = '';
  capped.forEach((w,i)=>{
    const lane = i % 3;
    const top = lane===0 ? 40.5 : (lane===1 ? 47.8 : 54.2);
    const dur = 14 + ((i*5)%9) + (lane===0 ? 2 : 0);
    const phase = ((now + i*2.31) % dur).toFixed(2);
    const rev = (i % 2 === 1);
    html += '<span class="walker ' + w.cls + (rev?' rev':'') + '" style="top:' + top + '%;--dur:' + dur + 's;animation-delay:-' + phase + 's;--pc:' + w.color + '">' +
      '<i class="w-head"></i><i class="w-torso"></i><i class="w-legs"></i></span>';
  });
  return html;
}

function walkersSignature(){
  return state.buildingIds.join('|');
}

function mapBuildingHTML(b, extraLabel, areaStyle){
  const chips = b.safe
    ? '<span>治安覆盖 +25</span><span>繁荣 ' + b.bpros + '</span>'
    : '<span>👣 ' + b.traffic + ' 人/日</span><span>消费 ' + b.consume + '</span><span>治安 ' + b.police + '</span><span>繁荣 ' + b.bpros + '</span>';
  return '<div class="map-building" style="' + areaStyle + ';--tone:' + b.tone + '" data-action="open-building" data-building="' + b.id + '">' +
    '<div class="mb-head"><span class="mb-icon">' + b.icon + '</span><div class="mb-title"><b>' + b.name + (extraLabel||'') + '</b><span>' + b.group + '</span></div></div>' +
    '<div class="mb-chips">' + chips + '</div>' +
    '<div class="mb-desc">' + b.desc + '</div>' +
    '<div class="mb-more">看相邻与适配 ›</div>' +
  '</div>';
}

function plotBlockHTML(areaStyle){
  return '<div class="map-building plot" style="' + areaStyle + ';--tone:#8a7b68" data-action="open-building" data-building="plot">' +
    '<div class="mb-head"><span class="mb-icon">🏗️</span><div class="mb-title"><b>' + state.plot.name + '</b><span>施工中 · 还有 ' + state.plot.daysLeft + ' 天</span></div></div>' +
    '<div class="mb-chips"><span>新写字楼落位中</span><span>暂时没有客流</span></div>' +
    '<div class="mb-desc">学校搬走了，原址正在盖新写字楼。落成后这一侧的门面会紧邻新的办公楼。</div>' +
    '<div class="mb-more">看施工信息 ›</div>' +
  '</div>';
}

function plotShopHTML(shop, areaStyle){
  const b = bizOf(shop), door = doorById(shop.doorId), si = staffInfo(shop), rev = predictedDaily(shop);
  const pros = Math.round(shop.prosperity);
  const isLarge = shop.size==='large';
  let tag = '';
  if(si.count===0) tag = '<span class="mini-tag issue">缺员工</span>';
  else if(!si.full) tag = '<span class="mini-tag issue">缺员' + (si.slots-si.count) + '</span>';
  else if(b.special && !si.specialOk) tag = '<span class="mini-tag issue">缺' + b.special + '</span>';
  else tag = '<span class="mini-tag">' + (shop.rented?'租':'自有') + '</span>';
  const facade = isLarge
    ? '<div class="plot-facade"><i></i><i></i><i class="pd"></i><i></i><i></i></div>'
    : '<div class="plot-facade"><i></i><i class="pd"></i><i></i></div>';
  return '<article class="plot-card' + (isLarge?' large':'') + '" data-action="open-shop" data-id="' + shop.id + '" style="' + areaStyle + ';--shop:' + b.color + '">' +
    '<div class="plot-awning"></div>' +
    '<div class="plot-sign"><span>' + b.icon + '</span><span class="plot-name">' + b.name + '</span><span class="plot-tier">Lv.' + b.tier + '</span></div>' +
    facade +
    '<div class="plot-info">' +
      '<div class="plot-rev"><span>日流水</span><b>' + money(rev) + '</b></div>' +
      '<div class="plot-pros"><span>繁荣 ' + pros + '</span><div class="bar"><i style="width:' + Math.min(100,pros) + '%"></i></div></div>' +
      '<div class="plot-tags"><span class="mini-tag">' + door.name + '</span>' + tag + '</div>' +
    '</div>' +
  '</article>';
}

function plotEmptyHTML(door, areaStyle){
  let lockLevel = 0;
  if(door.size==='medium' && state.level<2) lockLevel = 2;
  if(door.size==='large' && state.level<4) lockLevel = 4;
  const locked = lockLevel > 0;
  const info = SIZE_TYPES[door.size];
  return '<article class="plot-card empty' + (locked?' locked':'') + (door.size==='large'?' large':'') + '" data-action="open-build" data-door="' + door.id + '" style="' + areaStyle + '">' +
    '<div class="plot-awning"></div>' +
    '<div class="plot-sign"><span>' + (locked?'🔒':'＋') + '</span><span class="plot-name">' + (locked?'未开放':'空地') + '</span><span class="plot-tier">' + info.name + '</span></div>' +
    '<div class="empty-plot-body"><div class="stamp">' + (locked ? (lockLevel + '级解锁') : '点我开店') + '</div><div class="plot-rent">' + door.name + ' · 租 ' + money(info.rent) + '/月</div></div>' +
  '</article>';
}

function mapHeadHTML(){
  const totalTraffic = totalFootTraffic();
  const ft = fameTierFor(famePoints());
  return '<div class="map-title-wrap"><h2><span>梧桐街</span><span class="count-pill">' + state.shops.length + ' / ' + DOORS.length + ' 在营</span><span class="chip">' + ft.name + '</span></h2>' +
    '<span class="map-sub">街区格子地图 · 城南 · 1992 · 点击建筑看详情，点击空地开店 · 9号整栋 4 级解锁</span></div>' +
    '<div class="map-legend">' +
      '<div class="today-box"><span>今日流水</span><b>' + money(state.todayRevenue) + '</b></div>' +
      '<div class="crowd-box"><span class="num">🚶 日客流约 ' + fmt(totalTraffic) + ' 人</span><span class="sub">街上小人数量 = 周边建筑总人流</span></div>' +
    '</div>';
}

function mapGridHTML(){
  const a = schoolSlotState();
  let slotA;
  if(a==='school') slotA = mapBuildingHTML(BUILDINGS.school, '', 'grid-column:1 / span 2;grid-row:1 / span 2');
  else if(a==='plot') slotA = plotBlockHTML('grid-column:1 / span 2;grid-row:1 / span 2');
  else if(a==='office') slotA = mapBuildingHTML(BUILDINGS.office, '（新）', 'grid-column:1 / span 2;grid-row:1 / span 2');
  else slotA = '<div class="map-building empty-slot" style="grid-column:1 / span 2;grid-row:1 / span 2"><span class="mb-icon">🌱</span><b>待开发地块</b></div>';
  const home = mapBuildingHTML(BUILDINGS.home, '', 'grid-column:3 / span 3;grid-row:1 / span 2');
  const office = mapBuildingHTML(BUILDINGS.office, '', 'grid-column:6 / span 2;grid-row:1 / span 2');
  const police = mapBuildingHTML(BUILDINGS.police, '', 'grid-column:8 / span 2;grid-row:1 / span 2');
  const corner = '<div class="map-building corner" aria-hidden="true"><span class="mb-icon">🌳</span><b>街口大树</b><span>街坊纳凉点</span></div>';
  const treeCols = [0,4,7];
  let rows34 = '';
  for(let i=0;i<10;i++){
    rows34 += '<div class="cell cell-side" style="grid-column:' + (i+1) + ';grid-row:3">' + (treeCols.indexOf(i)!==-1 ? '<span class="tree-icon">🌳</span>' : '') + '</div>';
    rows34 += '<div class="cell cell-road' + ((i===4||i===5)?' cross':'') + '" style="grid-column:' + (i+1) + ';grid-row:4"></div>';
  }
  let plots = '';
  DOORS.forEach((door,idx)=>{
    const style = door.size==='large'
      ? 'grid-column:9 / span 2;grid-row:5'
      : 'grid-column:' + (idx+1) + ';grid-row:5';
    const shop = shopByDoor(door.id);
    plots += shop ? plotShopHTML(shop, style) : plotEmptyHTML(door, style);
  });
  const bottom = '<div class="cell cell-bottom" style="grid-column:1 / span 10;grid-row:6">后巷 · 梧桐里</div>';
  return slotA + home + office + police + corner + rows34 + plots + bottom;
}

function openBuildingInfo(id){
  if(id==='plot'){
    if(!state.plot) return;
    openModal(
      '<div class="modal-head"><div class="modal-icon" style="background:#bda98c">🏗️</div><div class="modal-title"><h2>学校旧址 · 施工中</h2>' +
      '<div class="muted">还有 ' + state.plot.daysLeft + ' 天，新写字楼落成</div></div>' +
      '<button class="btn ghost close-x" data-action="close-modal"><span>✕</span></button></div>' +
      '<div class="info-banner">学校已经搬走，原来的学校客源消失了。施工期间这里没有客流，落成后会成为新的写字楼，为周边适配办公客的店铺提供客流和紧邻加成。</div>' +
      '<div class="section-title"><span>🏗️ 当前影响</span></div>' +
      '<p style="font-size:13px;line-height:1.7">原本依赖学校的店铺（小卖部、文具店、冷饮店、台球室、街机厅等）客流明显下滑。想止损，可以拆改转型；也可以熬到新写字楼落成后，做白领和办公客的生意。</p>'
    );
    return;
  }
  const b = BUILDINGS[id];
  if(!b) return;
  const fitList = Object.values(BIZ).filter(x=>x.adapt[id]).sort((a,c)=>c.adapt[id]-a.adapt[id]);
  const fitHTML = fitList.length ? fitList.map(x=>'<span class="chip">' + x.icon + ' ' + x.name + ' ×' + x.adapt[id] + '</span>').join(' ') : '<span class="muted">暂时没有完全适配的业态</span>';
  const doorsAdj = DOORS.filter(d=>adjacentBuildingId(d.id)===id);
  const adjHTML = doorsAdj.length ? doorsAdj.map(d=>{
    const shop = shopByDoor(d.id);
    return '<div class="log-item"><div class="log-head"><span class="log-type">' + d.name + '</span><span class="log-day">' + SIZE_TYPES[d.size].name + '</span></div>' +
      '<p>' + (shop ? ('当前：' + bizOf(shop).name + '（繁荣 ' + Math.round(shop.prosperity) + '）') : '空置中，点击地图上的空铺可开店') + '</p></div>';
  }).join('') : '<div class="empty-note">暂无紧邻门面</div>';
  openModal(
    '<div class="modal-head"><div class="modal-icon" style="background:' + b.tone + '">' + b.icon + '</div><div class="modal-title"><h2>' + b.name + '</h2>' +
    '<div class="muted">' + b.group + ' · 固定建筑组 · 不可购买</div></div>' +
    '<button class="btn ghost close-x" data-action="close-modal"><span>✕</span></button></div>' +
    '<div class="stat-grid">' +
      '<div class="stat"><span>日基础人流</span><b>' + (b.safe ? '0（治安）' : fmt(b.traffic) + ' 人') + '</b><small>' + (b.safe ? '不产生客流' : '带日期与事件修正') + '</small></div>' +
      '<div class="stat"><span>消费力</span><b>' + (b.safe ? '—' : b.consume) + '</b><small>客单价环境系数</small></div>' +
      '<div class="stat"><span>治安值</span><b>' + (b.safe ? '覆盖 +25' : b.police) + '</b><small>' + (b.safe ? '闹事概率 -40%' : '影响区域稳定') + '</small></div>' +
      '<div class="stat"><span>建筑繁荣度</span><b>' + b.bpros + '</b><small>贡献街道知名度</small></div>' +
    '</div>' +
    '<div class="info-banner">' + b.desc + '</div>' +
    '<div class="section-title"><span>🏪 适配业态与倍率</span></div><div class="breakdown">' + fitHTML + '</div>' +
    '<div class="section-title"><span>📍 相邻门面</span></div>' + adjHTML +
    '<div class="modal-note">紧邻该建筑的门面，如果经营适配业态，会额外获得“紧邻加成”：环境指数 +0.12 × 适配倍率。把合适的店开在合适的建筑下面，是选址的关键。9号整栋不紧邻固定建筑，靠全街环境吃饭。</div>'
  );
}
