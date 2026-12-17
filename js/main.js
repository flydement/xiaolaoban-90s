'use strict';

/* ============================================================
   分块渲染：只更新发生变化的区域，保留小人动画和滚动位置
   ============================================================ */
let renderCache = null;
let rafId = 0;

function mountApp(){
  const app = document.getElementById('app');
  if(!app) return;
  app.innerHTML =
    '<div id="hud"></div>' +
    '<div class="layout">' +
      '<main class="main-col" id="mainCol">' +
        '<section class="map-panel">' +
          '<div class="map-head" id="mapHead"></div>' +
          '<div class="map-scroll"><div class="map-stage">' +
            '<div class="map-grid" id="mapGrid"></div>' +
            '<div class="people-layer" id="peopleLayer"></div>' +
          '</div></div>' +
          '<div id="desk"></div>' +
        '</section>' +
      '</main>' +
      '<aside class="side-panel">' +
        '<div class="tabs" id="sideTabs"></div>' +
        '<div class="tab-body" id="tabBody"></div>' +
      '</aside>' +
    '</div>';
  renderCache = {hud:null, mapHead:null, mapGrid:null, walkersSig:null, tabs:null, tabBody:null};
}

function setRegionHTML(id, html, key){
  const el = document.getElementById(id);
  if(!el) return false;
  if(renderCache[key] === html) return false;
  el.innerHTML = html;
  renderCache[key] = html;
  return true;
}

function render(){
  if(!renderCache || !document.getElementById('hud') || !document.getElementById('mapGrid')){
    mountApp();
  }
  setRegionHTML('desk', deskHTML(), 'desk');
  setRegionHTML('hud', headerHTML(), 'hud');
  setRegionHTML('mapHead', mapHeadHTML(), 'mapHead');
  setRegionHTML('mapGrid', mapGridHTML(), 'mapGrid');
  const wSig = walkersSignature();
  if(renderCache.walkersSig !== wSig){
    const layer = document.getElementById('peopleLayer');
    if(layer) layer.innerHTML = walkersHTML();
    renderCache.walkersSig = wSig;
  }
  setRegionHTML('sideTabs', sideTabsHTML(), 'tabs');
  const tabEl = document.getElementById('tabBody');
  const tabHtml = tabBodyHTML();
  if(tabEl && renderCache.tabBody !== tabHtml){
    const st = tabEl.scrollTop;
    tabEl.innerHTML = tabHtml;
    tabEl.scrollTop = st;
    renderCache.tabBody = tabHtml;
  }
}

/* ============================================================
   交互
   ============================================================ */
function setSpeed(v){
  state.waitForShop = false;
  if(v===0){
    state.paused = true;
  } else {
    state.paused = false;
    state.speed = v;
  }
  save(); render();
}

function openResetConfirm(){
  openModal(
    '<div class="confirm-card">' +
      '<h2>重新开始一局？</h2>' +
      '<p style="font-size:13px;line-height:1.7">当前存档会被清空，梧桐街回到 1992 年 3 月 1 日，资金 ¥25,000。</p>' +
      '<div class="confirm-actions">' +
        '<button class="btn red" data-action="do-reset"><span>确认重开</span></button>' +
        '<button class="btn cream" data-action="close-modal"><span>取消</span></button>' +
      '</div>' +
    '</div>'
  );
}

function exportSave(){
  save();
  try{
    const blob = new Blob([JSON.stringify(state, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const d = getDate(state.day);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'xiaolaoban-90s-' + d.year + '-' + d.month + '-' + d.day + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1500);
    toast('存档已导出','ok');
  }catch(e){ toast('导出失败，请检查浏览器权限','warn'); }
}

function handleImportFile(file){
  if(!file) return;
  const reader = new FileReader();
  reader.onload = function(){
    try{
      const raw = JSON.parse(String(reader.result));
      const normalized = normalizeState(raw);
      if(!normalized){ toast('这个文件不是有效的小老板存档','warn'); return; }
      state = normalized;
      state.paused = true;
      save();
      closeModal();
      render();
      restoreDecision();
      toast('存档已导入并暂停，点 1× 继续营业','ok');
    }catch(e){ toast('存档解析失败，请确认文件没有损坏','warn'); }
  };
  reader.onerror = function(){ toast('读取存档文件失败','warn'); };
  reader.readAsText(file);
}

document.addEventListener('click', function(e){
  const el = e.target.closest('[data-action]');
  if(!el) return;
  const action = el.dataset.action;
  if(action === 'set-speed'){ setSpeed(Number(el.dataset.speed)); }
  else if(action === 'tab'){
    state.ui.tab = el.dataset.tab;
    render();
    const body = document.getElementById('tabBody');
    if(body) body.scrollTop = 0;
  }
  else if(action === 'open-build'){ openBuildModal(el.dataset.door, el.dataset.sort); }
  else if(action === 'change' || action === 'confirm-change'){ changeBusiness(el.dataset.door, el.dataset.biz, action==='change'); }
  else if(action === 'open-shop'){ openShopModal(Number(el.dataset.id)); }
  else if(action === 'open-building'){ openBuildingInfo(el.dataset.building, el.dataset.slot); }
  else if(action === 'close-modal'){ closeModal(); render(); }
  else if(action === 'build-shop'){ buildShop(el.dataset.door, el.dataset.biz); }
  else if(action === 'upgrade-hard'){ upgradeHard(Number(el.dataset.shop)); }
  else if(action === 'upgrade-equip'){ upgradeEquip(Number(el.dataset.shop)); }
  else if(action === 'buy-door'){ buyDoor(Number(el.dataset.shop)); }
  else if(action === 'quick-hire'){ quickHire(Number(el.dataset.shop)); }
  else if(action === 'fire-staff'){ fireStaff(Number(el.dataset.shop), el.dataset.idx); }
  else if(action === 'open-demolish'){ openDemolishConfirm(Number(el.dataset.shop)); }
  else if(action === 'do-demolish'){ demolishShop(Number(el.dataset.shop), el.dataset.refund); }
  else if(action === 'assign-candidate'){ assignCandidate(el.dataset.cand); }
  else if(action === 'gift'){ giftNpc(el.dataset.npc, el.dataset.kind); }
  else if(action === 'event-choice'){ resolveEvent(el.dataset.choice); }
  else if(action === 'start-game'){
    state.waitForShop = true; state.paused = true; state.speed = 1; closeModal(); save(); render();
    toast('先选一家店，开张后自动计时','ok');
  }
  else if(action === 'reset-confirm'){ openResetConfirm(); }
  else if(action === 'do-reset'){
    try{ localStorage.removeItem(SAVE_KEY); localStorage.removeItem(LEGACY_SAVE_KEY); }catch(err){}
    state = newState();
    closeModal(); render(); openIntro();
  }
  else if(action === 'export-save'){ exportSave(); }
  else if(action === 'import-save'){
    const input = document.getElementById('importFile');
    if(input){ input.value = ''; input.click(); }
  }
});

document.addEventListener('keydown', function(e){
  if(e.defaultPrevented || modalOpen || !state) return;
  const t = e.target;
  if(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  if(e.code === 'Space'){
    e.preventDefault();
    if(state.paused) setSpeed(state.speed || 1); else setSpeed(0);
  } else if(e.key === '1'){ setSpeed(1); }
  else if(e.key === '2'){ setSpeed(2); }
  else if(e.key === '4'){ setSpeed(4); }
});

document.addEventListener('visibilitychange', function(){
  lastTs = performance.now();
});

/* ============================================================
   主循环（requestAnimationFrame）
   ============================================================ */
function loop(ts){
  rafId = requestAnimationFrame(loop);
  if(document.hidden){ lastTs = ts; return; }
  let dt = ts - lastTs;
  lastTs = ts;
  if(dt > 1000) dt = 1000;
  if(!state || state.paused || modalOpen) return;
  acc += dt * state.speed;
  let steps = 0;
  while(acc >= DAY_MS && steps < 4 && !state.paused && !modalOpen){
    acc -= DAY_MS; steps++;
    advanceDay();
  }
  if(steps > 0) render();
}

function init(){
  const saved = load();
  if(saved){
    state = saved;
    if(state.speed !== 2 && state.speed !== 4) state.speed = 1;
    mountApp();
    render();
    restoreDecision();
    toast(state.paused?'已读取存档，当前暂停':'已读取上次存档，继续营业','ok');
  } else {
    state = newState();
    mountApp();
    render();
    openIntro();
  }
  const fileInput = document.getElementById('importFile');
  if(fileInput){
    fileInput.addEventListener('change', function(){
      handleImportFile(fileInput.files && fileInput.files[0]);
    });
  }
  lastTs = performance.now();
  if(!rafId) rafId = requestAnimationFrame(loop);
}

init();

/* 调试接口：供测试与排查数值使用，不影响正常玩法 */
window.__xlb = {
  getState: function(){ return state; },
  skipDays: function(n){
    for(let i=0;i<n && !modalOpen;i++) advanceDay();
    render();
    return {day: state.day, modalOpen: modalOpen, cash: state.cash};
  },
  closeModal: function(){ closeModal(); render(); },
  render: render,
  getCache: function(){ return renderCache ? Object.assign({}, renderCache) : null; },
  setPaused: function(p){ state.paused = !!p; render(); }
};
