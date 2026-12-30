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
          '<div class="map-scroll" tabindex="-1"><div class="map-stage">' +
            '<div id="mapGround" aria-hidden="true"></div>' +
            '<div id="flowLayer" aria-hidden="true"></div>' +
            '<div class="map-grid" id="mapGrid"></div>' +
            '<div class="people-layer" id="peopleLayer" aria-hidden="true"></div>' +
          '</div></div>' +
          '<div id="desk"></div>' +
        '</section>' +
      '</main>' +
      '<aside class="side-panel">' +
        '<div class="tabs" id="sideTabs"></div>' +
        '<div class="tab-body" id="tabBody"></div>' +
      '</aside>' +
    '</div>';
  bindMapPane(app.querySelector('.map-scroll'));
  bindEdgeSwipe(app.querySelector('.map-scroll'));
  renderCache = {hud:null, mapHead:null, mapGrid:null, groundSig:null, flow:null, walkersSig:null, tabs:null, tabBody:null};
}

function setRegionHTML(id, html, key){
  const el = document.getElementById(id);
  if(!el) return false;
  if(renderCache[key] === html) return false;
  patchHTML(el,html);
  renderCache[key] = html;
  return true;
}

// 每过一天的重画只管看得见的格子；玩家动手之后的重画照旧全部更新。
const TILE_BATCH=12, WALKER_GAP=6000;
function render(){ frozen(()=>renderNow(false)); }
function renderDay(){ frozen(()=>renderNow(true)); }
function paintGrid(light,view){
  const st=streetLayout(),grid=document.getElementById('mapGrid'),list=mapTiles(st),rest=mapRestHTML();
  const key=st.id+'|'+st.phase+'|'+list.length;
  let t=renderCache.tiles;
  if(!t||t.key!==key||t.rest!==rest||grid.children.length<list.length){
    const html=list.map(x=>x.html());
    patchHTML(grid,html.join('')+rest);
    renderCache.tiles={key,rest,list,html,dirty:new Set()};
    return;
  }
  t.list=list;
  for(let i=0;i<list.length;i++) t.dirty.add(i);
  if(light) paintTiles(TILE_BATCH,view); else paintTiles(Infinity);
}
// 不给视野就是全部重画。
function paintTiles(most,view){
  const t=renderCache?.tiles;
  if(!t?.dirty.size) return;
  const grid=document.getElementById('mapGrid');
  // Set 按放进去的先后排；轮不到的留在前面，下一轮先画。
  const due=[...t.dirty].filter(i=>!view||inView(view,t.list[i].at)).slice(0,most);
  const fresh=due.map(i=>[i,t.list[i].html()]);
  for(const [i,html] of fresh){
    t.dirty.delete(i);
    if(html!==t.html[i]){ patchTile(grid.children[i],html);t.html[i]=html; }
  }
  if(view&&due.length===most) queueTiles();
}
let tilesQueued=false;
function queueTiles(){
  if(tilesQueued) return;
  tilesQueued=true;
  requestAnimationFrame(()=>{ tilesQueued=false;if(state&&renderCache&&!activeRegion()) frozen(()=>paintTiles(TILE_BATCH,mapView())); });
}
// 地图框里看得见的范围，单位是格，四周多留两格。
function mapView(){
  const pane=document.querySelector('.map-scroll'),stage=pane.firstElementChild,u=stage.offsetWidth/Number(stage.style.getPropertyValue('--cols'))||41;
  return [pane.scrollLeft/u-2,pane.scrollTop/u-2,(pane.scrollLeft+pane.clientWidth)/u+2,(pane.scrollTop+pane.clientHeight)/u+2];
}
// 街区图的格子从 1 数起。
const inView=([a,b,c,d],[x,y,w,h])=>x-1<c&&x-1+w>a&&y-1<d&&y-1+h>b;
/* 屏幕外的行人车辆收起来，不占动画。回到视野里时按钟点接上，不会回到起点。 */
function layWalkers(html,view){
  const now=performance.now(),box=document.createElement('template');
  box.innerHTML=html;
  renderCache.walkers=[...box.content.children].map(el=>{
    const v=k=>Number(el.style.getPropertyValue(k)),north=el.classList.contains('north'),lane=v('--lane'),from=Math.min(v('--from'),v('--to')),to=Math.max(v('--from'),v('--to'));
    return {el,now,delay:parseFloat(el.style.animationDelay)||0,at:north?[lane,from+1,2,to-from+3]:[from+1,lane-1,to-from+3,3],off:false};
  });
  // 先分好屏幕内外再放上去，屏幕外的一开始就不动。
  cullWalkers(view);
  document.getElementById('peopleLayer').replaceChildren(box.content);
}
function cullWalkers(view=mapView()){
  const list=renderCache?.walkers;
  if(!list?.length) return;
  for(const w of list){
    const off=!inView(view,w.at);
    if(off===w.off) continue;
    w.off=off;
    if(!off) w.el.style.animationDelay=(w.delay-(performance.now()-w.now)/1000).toFixed(2)+'s';
    w.el.classList.toggle('off',off);
  }
}
function mapMoved(){ cullWalkers();queueTiles(); }
function renderNow(light){
  if(!renderCache || !document.getElementById('hud') || !document.getElementById('mapGrid')){
    mountApp();
  }
  const stage=document.querySelector('.map-stage');
  const region=activeRegion(),st=region?{...regionPlan(region),id:region}:streetLayout();
  stage.style.setProperty('--cols',st.cols);
  stage.style.setProperty('--rows',st.rows);
  stage.dataset.street=st.id;
  fitMap(st);
  const view=mapView();
  stage.classList.toggle('flow-on',!!state.ui.flow&&!region);
  const ground=region?regionSignature():groundSignature();
  if(renderCache.groundSig!==ground){
    document.getElementById('mapGround').innerHTML=region?regionPicture(region):groundHTML();
    renderCache.groundSig=ground;
  }
  const deskChanged=setRegionHTML('desk', deskHTML(), 'desk');
  setRegionHTML('hud', headerHTML(), 'hud');
  setRegionHTML('mapHead', region?regionHeadHTML():mapHeadHTML(), 'mapHead');
  if(region){ renderCache.tiles=null;setRegionHTML('mapGrid',regionGridHTML(),'mapGrid'); }
  else{ renderCache.mapGrid=null;paintGrid(light,view); }
  setRegionHTML('flowLayer', region?'':flowMapHTML(), 'flow');
  // 客流天天有起伏，日子走着的时候隔几秒才换一批行人，免得整层天天重摆。
  const wSig = region||walkersSignature(), scene=st.id+'|'+st.phase, clock=performance.now();
  if(renderCache.walkersSig !== wSig && !(light && renderCache.walkersScene===scene && clock-renderCache.walkersAt<WALKER_GAP)){
    layWalkers(region?regionTraffic():walkersHTML(),view);
    Object.assign(renderCache,{walkersSig:wSig,walkersScene:scene,walkersAt:clock});
  }
  setRegionHTML('sideTabs', sideTabsHTML(), 'tabs');
  setRegionHTML('tabBody', tabBodyHTML(), 'tabBody');
  if(renderCache.street!==st.id){ renderCache.street=st.id;if(region) centerLand((landsOf(region).find(l=>regionTile(l).cls==='ready')||landsOf(region)[0]).id);else homeView(); }
  if(deskChanged) syncViewport();
  if(!light) cullWalkers();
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
      (saveLocked?'<p>旧存档读不出来，重开后它的原文会一直留在存档柜，随时能导出。</p>':'') +
      '<p style="font-size:13px;line-height:1.7">梧桐街回到 1992 年 3 月 1 日，资金 ¥25,000。现在的进度会放进存档柜，反悔了可以换回来。</p>' +
      '<div class="confirm-actions">' +
        '<button class="btn red" data-action="do-reset"><span>确认重开</span></button>' +
        '<button class="btn cream" data-action="close-modal"><span>取消</span></button>' +
      '</div>' +
    '</div>'
  );
}

function exportSave(){
  if(saveLocked) return exportRaw();
  save();
  try{
    const d = getDate(state.day);
    downloadText(JSON.stringify(state, null, 2),'xiaolaoban-90s-' + d.year + '-' + d.month + '-' + d.day + '.json');
    toast('存档已导出','ok');
  }catch(e){ toast('导出失败，请检查浏览器权限','warn'); }
}

// 锁住时手里的进度是空的，导出要给浏览器里的原文。
function exportRaw(){ downloadText(unpackText(localStorage.getItem(SAVE_KEY))||shelfText('broken')||'','xiaolaoban-90s-original.json'); }
// 带上时间戳，绕开浏览器留着的旧页面。
function freshPage(){ location.replace(location.pathname+(location.protocol==='file:'?'':'?t='+Date.now())); }
function handleImportFile(file){
  if(!file || tourReturn) return;
  const reader = new FileReader();
  reader.onload = function(){
    if(tourReturn) return;
    adoptText(String(reader.result));
  };
  reader.onerror = function(){ toast('读取存档文件失败','warn'); };
  reader.readAsText(file);
}

function showTab(tab){
  if(modalOpen) closeModal();
  state.ui.tab=tab;
  save();render();
  document.getElementById('tabBody').scrollTop=0;
  if(window.matchMedia('(max-width:880px) and (orientation:portrait)').matches)
    document.getElementById('sideTabs').scrollIntoView({block:'start'});
}
function moveToStreet(id){
  if(!selectStreet(id)) return;
  state.ui.zoom=Math.min(0,state.ui.zoom||0);
  if(modalOpen) closeModal();
  save();render();
  const pane=document.querySelector('.map-scroll');
  if(state.ui.tab!=='report' && pane.getBoundingClientRect().top<0)
    document.getElementById('mainCol').scrollIntoView({block:'start'});
}
function moveToRegion(r){
  if(!Object.hasOwn(REGIONS,r)) return;
  state.ui.region=r;state.ui.zoom=Math.min(0,state.ui.zoom||0);
  if(modalOpen) closeModal();
  save();render();
  if(document.querySelector('.map-scroll').getBoundingClientRect().top<0) document.getElementById('mainCol').scrollIntoView({block:'start'});
}
function centerLand(id){
  const g=activeRegion()&&regionPlan(activeRegion()),l=g&&landsOf(activeRegion()).find(l=>l.id===id);
  if(l) centerMap((l.rect[0]-1+l.rect[2]/2)/g.cols,(l.rect[1]-1+l.rect[3]/2)/g.rows);
}
function syncViewport(){
  const frame=document.getElementById('view-window');
  if(!frame) return;
  const pane=document.querySelector('.map-scroll'),w=pane.scrollWidth,h=pane.scrollHeight;
  Object.assign(frame.style,{
    width:Math.min(100,pane.clientWidth*100/w)+'%',height:Math.min(100,pane.clientHeight*100/h)+'%',
    left:pane.scrollLeft*100/w+'%',top:pane.scrollTop*100/h+'%'
  });
}
// x、y 是地图上的比例位置，移动后落在视野正中。
function centerMap(x,y){
  const pane=document.querySelector('.map-scroll');
  pane.scrollTo(pane.scrollWidth*x-pane.clientWidth/2,pane.scrollHeight*y-pane.clientHeight/2);
  syncViewport();
}
function centerSlot(slot){
  const st=streetLayout(),[x,y,w,h]=blockBounds(STREET_PLANS[st.id],slot);
  centerMap((x-1+w/2)/st.cols,(y-1+h/2)/st.rows);
}
// 换街时对准已经开放的街坊，别让新老板先看到一片荒地。
function homeView(){
  const st=streetLayout(),all=Object.keys(st.slots).map(slot=>blockBounds(STREET_PLANS[st.id],slot));
  const wide=Math.max(...all.map(b=>b[0]+b[2]))-Math.min(...all.map(b=>b[0]));
  const pane=document.querySelector('.map-scroll');
  if(pane.clientWidth<pane.scrollWidth*wide/st.cols*.7) return centerSlot(Object.keys(st.slots)[0]);
  const mid=(i,size)=>(Math.min(...all.map(b=>b[i]))-1+Math.max(...all.map(b=>b[i]-1+b[i+2])))/2/size;
  centerMap(mid(0,st.cols),mid(1,st.rows));
}
// 鼠标按住空白或门面都能拖图；拖动结束后的那一下不算点击。
function bindMapPane(pane){
  let drag=null,moved=false;
  pane.addEventListener('scroll',()=>{ syncViewport();mapMoved(); },{passive:true});
  pane.addEventListener('pointerdown',e=>{
    moved=false;
    if(e.pointerType==='mouse' && e.button===0) drag={x:e.clientX,y:e.clientY,left:pane.scrollLeft,top:pane.scrollTop};
  });
  window.addEventListener('pointermove',e=>{
    if(!drag) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!moved && Math.hypot(dx,dy)<7) return;
    moved=true;
    pane.classList.add('dragging');
    pane.scrollTo(drag.left-dx,drag.top-dy);
  });
  const drop=()=>{ drag=null;pane.classList.remove('dragging'); };
  window.addEventListener('pointerup',drop);
  window.addEventListener('pointercancel',drop);
  pane.addEventListener('click',e=>{ if(moved){ e.stopPropagation();e.preventDefault();moved=false; } },true);
}
/* 手机浏览器把贴着屏幕边缘起手的横滑当成“返回”。这一窄条里由地图自己接管手势：
   拖动照样移图，上下拖到头就滚页面，轻点仍然算点击。 */
const EDGE_SWIPE=28;
function bindEdgeSwipe(pane){
  let last=null,moved=false;
  pane.addEventListener('touchstart',e=>{
    last=null;
    const t=e.touches[0];
    if(e.touches.length!==1 || !e.cancelable || (t.clientX>EDGE_SWIPE && t.clientX<window.innerWidth-EDGE_SWIPE)) return;
    e.preventDefault();
    last={x:t.clientX,y:t.clientY};moved=false;
  },{passive:false});
  pane.addEventListener('touchmove',e=>{
    if(!last) return;
    if(e.cancelable) e.preventDefault();
    const t=e.touches[0],dx=last.x-t.clientX,dy=last.y-t.clientY;
    if(!moved && Math.hypot(dx,dy)<7) return;
    moved=true;
    const top=pane.scrollTop;
    pane.scrollBy(dx,dy);
    const rest=dy-(pane.scrollTop-top);
    // 页面一滚，手指相对视口的位置不变，不用再修正起点。
    if(Math.abs(rest)>=1) window.scrollBy(0,rest);
    last={x:t.clientX,y:t.clientY};
  },{passive:false});
  pane.addEventListener('touchend',e=>{
    if(last && !moved){
      if(e.cancelable) e.preventDefault();
      document.elementFromPoint(last.x,last.y)?.closest('[data-action]')?.click();
    }
    last=null;
  });
  pane.addEventListener('touchcancel',()=>{ last=null; });
}
// 缩放前后保持视野中心不动。
// 四档：-2 全图、-1 远看、0 标准、1 放大。全图的格子边长按窗口算，保证一眼看完。
const ZOOMS={'-2':'far','-1':'mid','0':'','1':'zoom'};
function fitMap(st){
  const stage=document.querySelector('.map-stage'),pane=stage.parentElement;
  // 缩到全图时，地图框跟着街区收拢，不在下面留一大片空地。
  pane.style.height='';
  stage.style.setProperty('--fit',Math.max(5,Math.min(pane.clientWidth/st.cols,pane.clientHeight/st.rows)).toFixed(2)+'px');
  for(const [k,c] of Object.entries(ZOOMS)) if(c) stage.classList.toggle(c,Number(k)===Number(state.ui.zoom||0));
  if(Number(state.ui.zoom)===-2&&pane.clientHeight-stage.offsetHeight>8) pane.style.height=stage.offsetHeight+pane.offsetHeight-pane.clientHeight+'px';
}
// 缩到看全整条街以后再缩，就退到全城图。
function setZoom(z){
  if(z<-2) return openCity();
  const pane=document.querySelector('.map-scroll');
  const x=(pane.scrollLeft+pane.clientWidth/2)/pane.scrollWidth,y=(pane.scrollTop+pane.clientHeight/2)/pane.scrollHeight;
  state.ui.zoom=Math.max(-2,Math.min(1,z));
  render();
  centerMap(x,y);
}
function focusProperty(slot){
  const item=renewalTarget(activeStreet(),slot);
  closeModal();render();
  if(!item) return;
  const selector=item.shop?'[data-id="'+item.shop.id+'"]':'[data-slot="'+item.slot+'"]';
  const target=document.querySelector('#mapGrid '+selector),pane=document.querySelector('.map-scroll');
  if(!target) return;
  const a=target.getBoundingClientRect(),b=pane.getBoundingClientRect();
  pane.scrollBy(a.left+a.width/2-b.left-b.width/2,a.top+a.height/2-b.top-b.height/2);
  if(b.bottom>window.innerHeight || b.top<0) pane.scrollIntoView({block:'center'});
  target.focus({preventScroll:true});
  target.classList.add('just-renewed');
}
function focusSite(id,slot){
  if(!state.streets[id]) return;
  closeModal();
  moveToStreet(id);
  centerSlot(slot);
  document.querySelector('#mapGrid [data-slot="'+slot+'"]')?.focus({preventScroll:true});
}
function focusExpansion(id,step=1){
  if(!state.streets[id]?.expanded) return;
  moveToStreet(id);
  const slot=PHASE_SLOTS[step][0],target=document.querySelector('#mapGrid [data-slot="'+slot+'"]');
  centerSlot(slot);
  target?.focus({preventScroll:true});
}
function afterAction(fn,feedback){
  if(!fn()) return;
  postLetters();
  checkLevel();
  save();render();
  if(feedback) feedback();
}
function fastForward(month=false,target=null){
  if(!state.shops.length || modalOpen) return;
  const days=target==null?(month?30:7):bounded(target-state.day,0,30);
  state.paused=true;
  acc=0;
  let due;
  for(let i=0;i<days;i++){
    const start=state.day;
    advanceDay();
    const letters=pendingLetters();
    due=letters.find(k=>state.mail[k].until===state.day+1);
    if(modalOpen || due || contestDeadline() || (target==null && (state.day%30===0 || (!month && letters.some(k=>state.mail[k].from>start))))) break;
  }
  if(due) toast(storyInfo(due).person.name+'的委托今天截止，别忘了回电。','warn');
  save();
  render();
}
function handleCityAction(action,d){
  const i=Number(d.index),id=Number(d.shop);
  switch(action){
    case 'saves': openSaves();break;
    case 'shady': openShady();break;
    case 'shady-set': afterAction(()=>setShady(d.mode==='on'),openShady);break;
    case 'shady-intro': state.shady.on=shadyOn()?false:true;openIntro();break;
    case 'dragon': closeModal();presentDragon(d.scene);break;
    case 'side': afterAction(()=>setSide(id,d.mode==='on'),()=>openShopModal(id,'base'));break;
    case 'night': afterAction(()=>setNight(id,d.mode==='on'),()=>openShopModal(id,'base'));break;
    case 'club': openClub(id);break;
    case 'club-set': afterAction(()=>setClub(id,d.mode,Number(d.index)),()=>openClub(id));break;
    case 'cast-sign': afterAction(()=>signCast(id,d.key),()=>openClub(id));break;
    case 'cast-drop': afterAction(()=>dropCast(id,d.key),()=>openClub(id));break;
    case 'dice-open': openDice();break;
    case 'dice': afterAction(()=>rollDice(d.mode,Number(d.index)),openDice);break;
    case 'deals-off': afterAction(()=>{const s=findShop(id);if(!s) return false;shutDeals(s);return true;},openShady);break;
    case 'toll-stop': afterAction(()=>stopToll(d.street),openShady);break;
    case 'loan-take': afterAction(takeLoan,openShady);break;
    case 'loan-pay': afterAction(repayLoan,openShady);break;
    case 'shelf-save': storeShelf(d.name);openSaves();break;
    case 'shelf-over': confirmShelf(d.name);break;
    case 'shelf-load': loadShelf(d.name);break;
    case 'fresh-page': freshPage();break;
    case 'raw-save': exportRaw();break;
    case 'found-skip': dismissFound();closeModal();if(!state.shops.length&&!state.waitForShop) openIntro();break;
    case 'save-text': openSaveText();break;
    case 'save-retry': storageWarned=true;save();if(!storageWarned) closeModal();else toast('还是没存上','warn');break;
    case 'copy-save': { const t=document.getElementById('saveText');t.select();
      (navigator.clipboard?.writeText(t.value)||Promise.reject()).catch(()=>{ if(!document.execCommand('copy')) throw 0; }).then(()=>toast('已复制，找个地方存起来','ok'),()=>toast('请长按文字，手动复制','warn'));break; }
    case 'paste-save': adoptText(document.getElementById('pasteText').value);break;
    case 'shelf-broken': downloadText(shelfText('broken'),'xiaolaoban-90s-broken.txt');break;
    case 'tour': startTour(d.origin==='intro');window.scrollTo(0,0);break;
    case 'exit-tour': endTour();window.scrollTo(0,0);break;
    case 'sandbox-entry': sandboxEntry(d.origin==='intro');break;
    case 'start-sandbox': startSandbox(d.mode,d.origin==='intro');break;
    case 'sandbox-console': openSandbox();break;
    case 'sandbox-act': sandboxAction(d.mode);break;
    case 'sandbox-step': sandboxStep(Number(d.day));break;
    case 'next-vacancy': nextVacancy();break;
    case 'calendar': openCalendar(d.day==null?state.day:Number(d.day));break;
    case 'until-date': closeModal();fastForward(false,Number(d.day));break;
    case 'city': openCity(d.street); break;
    case 'region': moveToRegion(d.region); break;
    case 'land': openLand(d.land); break;
    case 'land-draft': openLand(d.land,d.product||landDraft.product,d.deal==null?landDraft.deal:Number(d.deal)); break;
    case 'land-invest':
      afterAction(()=>landPlan(d.land,landDraft.product,landDraft.deal)?.cost===Number(d.cost)&&investLand(d.land,landDraft.product,landDraft.deal),()=>{closeModal();toast(LANDS[d.land].name+'开始拆迁','ok');});
      break;
    case 'land-sale': afterAction(()=>setSale(d.land,d.mode),()=>openLand(d.land)); break;
    case 'land-dump': afterAction(()=>dumpLot(d.land),()=>{openLand(d.land);toast(LANDS[d.land].estate+'整盘转手','ok');}); break;
    case 'land-renew': afterAction(()=>renewLot(d.land,d.track),()=>{openLand(d.land);playCue('coin');toast(LANDS[d.land].estate+'改造好了','ok');}); break;
    case 'land-reuse-open': openReuse(d.land); break;
    case 'land-reuse': afterAction(()=>reuseLot(d.land,d.product),()=>{openLand(d.land);toast('已改成'+PRODUCTS[d.product].name,'ok');}); break;
    case 'land-buyback': afterAction(()=>Number(d.cost)===buybackCost(d.land)&&buyBack(d.land),()=>{openLand(d.land);toast(LANDS[d.land].estate+'买回来了，先出租','ok');}); break;
    case 'land-renew-open': openRenewAll(d.region); break;
    case 'land-renew-all': afterAction(()=>renewAll(d.region,Number(d.cost)),()=>{openRenewAll(d.region);playCue('coin');toast('楼盘都改造好了','ok');}); break;
    case 'land-book': openLandBook(); break;
    case 'land-works': openWorks(d.region); break;
    case 'land-build-works': afterAction(()=>buildWorks(d.region),()=>openWorks(d.region)); break;
    case 'firm': openFirm(d.firm); break;
    case 'bid-draft': openFirm(d.firm,{[d.key]:Number(d.value)}); break;
    case 'bid':{
      if(bidDraft.id!==d.firm||bidCost(d.firm,bidDraft.stake,bidDraft.bid)!==Number(d.cost)) break;
      let result=null;
      afterAction(()=>result=placeBid(d.firm,bidDraft.stake,bidDraft.bid,!!bidDraft.kept),()=>showBid(d.firm,result));
      break;
    }
    case 'buyout': afterAction(()=>buyout(d.firm),()=>openFirm(d.firm)); break;
    case 'firm-up': afterAction(()=>upgradeFirm(d.firm,d.key),()=>openFirm(d.firm)); break;
    case 'firm-stance': afterAction(()=>setStance(d.firm,d.key),()=>openFirm(d.firm)); break;
    case 'firm-sell': afterAction(()=>sellFirm(d.firm),()=>openFirm(d.firm)); break;
    case 'firm-book': openFirmBook(); break;
    case 'plot': openParcel(d.plot); break;
    case 'plot-ask': openParcel(d.plot,true); break;
    case 'plot-build': afterAction(()=>buildPlot(d.plot,d.type),()=>{if(d.back) openAdvice(PLOTS[d.plot].region);else closeModal();toast(VENUES[d.type].name+'动工','ok');}); break;
    case 'plot-up': afterAction(()=>upgradePlot(d.plot),()=>openParcel(d.plot)); break;
    case 'plot-raze': afterAction(()=>razePlot(d.plot),()=>openParcel(d.plot)); break;
    case 'area-book': openArea(d.area); break;
    case 'area-advice': openAdvice(d.area,Object.hasOwn(ADVICE,d.key||'')?d.key:undefined); break;
    case 'advice-build': afterAction(()=>buildAdvice(d.area,d.key,Number(d.cost)),()=>{closeModal();toast('推荐的几处都动工了','ok');}); break;
    case 'area-price': afterAction(()=>setPrice(d.area,d.key),()=>openArea(d.area)); break;
    case 'area-fest': afterAction(()=>holdFest(d.area,d.key),()=>openArea(d.area)); break;
    case 'area-boost': afterAction(()=>boostPlan(d.area).cost===Number(d.cost)&&boostArea(d.area),()=>openArea(d.area)); break;
    case 'dock': openDock(d.dock); break;
    case 'export': openDock(d.dock,{cargo:d.cargo}); break;
    case 'fleet': openFleet(Object.hasOwn(FLEET_MODES,d.key||'')?d.key:undefined); break;
    case 'region-grow': openRegionGrow(d.region); break;
    case 'do-region-grow': {
      const p=regionGrowPlan(d.region);
      afterAction(()=>p?.cost===Number(d.cost)&&growRegion(d.region),()=>{playCue('coin');moveToRegion(d.region);centerLand(p.lots[0].id);toast(REGIONS[d.region].name+STEP_NAMES[p.step]+'通路，南边多了一排地','ok');});
      break;
    }
    case 'shares': openShares(d.scope); break;
    case 'share-open': selectStreet(d.street);openBuildingInfo(slotBuilding(d.street,d.slot),d.slot); break;
    case 'share-buy': afterAction(()=>sharePlan(d.street,d.slot,Number(d.value))?.cost===Number(d.cost)&&buyShare(d.street,d.slot,Number(d.value)),()=>{playCue('coin');openBuildingInfo(slotBuilding(d.street,d.slot),d.slot);}); break;
    case 'share-sell': afterAction(()=>sellShare(d.street,d.slot),()=>openBuildingInfo(slotBuilding(d.street,d.slot),d.slot)); break;
    case 'share-batch': afterAction(()=>buyShareBatch(d.scope,Number(d.cost)),()=>{playCue('coin');openShares();}); break;
    case 'fleet-go': afterAction(()=>sendFleet(Number(d.cost)),()=>{closeModal();playCue('coin');toast('🚢 船都开出去了','ok');}); break;
    case 'dock-up': afterAction(()=>buildDock(d.dock),()=>openDock(d.dock)); break;
    case 'sail-draft': openDock(d.dock,{[d.key]:d.key==='ins'?d.value==='1':d.value}); break;
    case 'sail': afterAction(()=>voyage(d.dock,sailDraft).cost===Number(d.cost)&&setSail(d.dock,sailDraft)&&(!d.auto||setAuto(d.dock,sailDraft)),()=>{closeModal();toast('🚢 开往'+SEAWAYS[sailDraft.dest].name,'ok');}); break;
    case 'sail-auto': afterAction(()=>setAuto(d.dock,d.off?null:(({cargo,dest,ins})=>({cargo,dest,ins}))(state.port.trips[d.dock])),()=>openDock(d.dock)); break;
    case 'port-book': openPortBook(); break;
    case 'transit': openTransit(); break;
    case 'transit-build': afterAction(()=>buildTransit(d.line),()=>{playCue('coin');openTransit();}); break;
    case 'transit-fare': afterAction(()=>setFare(d.line,d.key),openTransit); break;
    case 'transit-feeder': afterAction(()=>toggleFeeder(d.line),openTransit); break;
    case 'holdings': openHoldings(); break;
    case 'pan-land': centerLand(d.land); break;
    case 'go-street': moveToStreet(d.street); break;
    case 'street-expansion': openExpansion(d.street||activeStreet());break;
    case 'focus-expansion': focusExpansion(d.street);break;
    case 'focus-belt': focusExpansion(d.street,2);break;
    case 'focus-third': focusExpansion(d.street,3);break;
    case 'focus-south': focusExpansion(d.street,Math.min(6,Math.max(4,Number(d.step))));break;
    case 'do-south': {
      const step=nextPhase(d.street);
      afterAction(()=>buildSouth(d.street),()=>{playCue('coin');focusExpansion(d.street,step);toast(PHASE_NAMES[step]+'建成，南边多了一整排街坊','ok');});
      break;
    }
    case 'do-third':
      afterAction(()=>buildThird(d.street),()=>{playCue('coin');focusExpansion(d.street,3);toast('三期建成，新街坊开放了','ok');});
      break;
    case 'do-belt':
      afterAction(()=>buildBelt(d.street),()=>{focusExpansion(d.street,2);toast('联络路通车，新铺面已开放','ok');});
      break;
    case 'do-expand':
      afterAction(()=>expandStreet(d.street),()=>{playCue('coin');focusExpansion(d.street);toast('扩建完成，新铺面已开放','ok');});
      break;
    case 'masters': openMasters(d.group);break;
    case 'master-card': openMasterCard(d.biz);break;
    case 'site-plan':
      moveToStreet(doorById(d.door).street);
      openBuildModal(d.door,'profit',BIZ[d.biz].sector,d.biz);
      break;
    case 'look': openLook(d.target,d.style);break;
    case 'do-look':
      afterAction(()=>renovate(activeStreet(),d.target,d.style),()=>showFinishedLook(d.target));break;
    case 'renewals': openRenewals();break;
    case 'projects': openProjects(d.street,Number(d.index));break;
    case 'project-until': closeModal();fastForward(false,Number(d.day));break;
    case 'project-start': afterAction(()=>startProject(d.street,Number(d.index)),()=>openProjects(d.street));break;
    case 'look-batch': openLookBatch(d.group,d.style);break;
    case 'batch-confirm': confirmLookBatch(d.group,d.style);break;
    case 'do-batch':
      afterAction(()=>renovateGroup(activeStreet(),d.group,d.style,Number(d.price)),()=>{
        playCue('coin');closeModal();toast('本街翻新完工 · '+FACADES[d.style].name,'ok');
      });break;
    case 'contest': openContest();break;
    case 'compare-street':
      if(d.street!==activeStreet()) moveToStreet(d.street);
      openContest();break;
    case 'entry': confirmEntry();break;
    case 'award':
      afterAction(()=>enterContest(activeStreet(),Number(d.year),Number(d.grade),d.reward),()=>{playCue('tune');openContest();});break;
    case 'facility': confirmFacility(d.slot);break;
    case 'do-facility':
      afterAction(()=>upgradeFacility(activeStreet(),d.slot),()=>{playCue('coin');openBuildingInfo(slotBuilding(activeStreet(),d.slot),d.slot);});
      break;
    case 'open-street':
      afterAction(()=>openStreet(d.street),()=>{playCue('tune');moveToStreet(d.street);});
      break;
    case 'bus':
      afterAction(()=>connectStreets(d.a,d.b),()=>openCity(d.a));
      break;
    case 'pan-slot': centerSlot(d.slot);break;
    case 'exit': if(state.streets[d.street]) moveToStreet(d.street);else openCity(d.street);break;
    case 'focus-property': focusProperty(d.target);break;
    case 'zoom-by': setZoom(Number(state.ui.zoom||0)+Number(d.step)); break;
    case 'story': openStory(d.chapter?Number(d.chapter):undefined); break;
    case 'story-talk': openStoryTalk(d.npc); break;
    case 'story-talked': afterAction(()=>finishTalk(d.npc),()=>openStory()); break;
    case 'story-end': closeModal(); presentStoryEnd(Number(d.chapter)); break;
    case 'call-letter': afterAction(()=>callLetter(d.key),()=>openPerson(storyInfo(d.key).id)); break;
    case 'site': closeModal(); presentSite(d.street,d.slot); break;
    case 'village': openVillage(d.street); break;
    case 'go-site': focusSite(d.street,d.slot); break;
    case 'changes': openChanges(); break;
    case 'flow': state.ui.flow=!state.ui.flow; render(); break;
    case 'goals': openGoals(); break;
    case 'pager': openPager(); break;
    case 'person': openPerson(d.npc); break;
    case 'contacts': showTab('npcs'); break;
    case 'album': openAlbum(); break;
    case 'paper': openPaper(); break;
    case 'orders': openOrders(); break;
    case 'order-pick': confirmOrder(d.key,d.mode==='rush');break;
    case 'sign-order': afterAction(()=>signOrder(d.key,activeStreet(),d.mode==='rush'),openOrders);break;
    case 'visit': if(d.kind) visitKind=d.kind==='normal'?'normal':'pref';openVisit();break;
    case 'do-visit': afterAction(()=>visitAll(),openVisit);break;
    case 'gift': afterAction(()=>giftNpc(d.npc,d.kind),()=>openPerson(d.npc)); break;
    case 'answer':
      afterAction(()=>answerLetter(d.key,d.choice),()=>{
        if(['complete','sponsor'].includes(d.choice)) playCue('tune');
        openPerson(storyInfo(d.key).id);
      });
      break;
    case 'sponsor': {
      const {id,story}=storyInfo(d.key);
      openModal(panelHead(story.alt+'？','支出 '+money(letterValue(d.key)))+
        `<div class="info-banner">这会直接结案并获得好感 +14 和纪念品，放弃亲手交付的酬金与客流推荐。</div>
        <div class="confirm-actions"><button class="btn green" data-action="answer" data-key="${d.key}" data-choice="sponsor">确认帮忙</button>
        <button class="btn cream" data-action="person" data-npc="${id}">返回</button></div>`);
      break;
    }
    case 'shop-pane': openShopModal(id,d.pane); break;
    case 'install-fit':
      afterAction(()=>installFit(id,Number(d.slot),i),()=>{playCue('coin');openShopModal(id,'fit');});
      break;
    case 'bundle': confirmBundle(id,i);break;
    case 'do-bundle':
      afterAction(()=>investBundle(id,i,Number(d.rank),Number(d.price)),()=>{playCue('coin');openShopModal(id);});
      break;
    case 'route':
      afterAction(()=>investRoute(id,i),()=>{playCue('coin');openShopModal(id);});
      break;
    case 'undo-route': {
      const s=findShop(id),rank=s.tracks[i],name=RECIPES[s.bizId][i].nodes[rank-1];
      openModal(panelHead('撤回「'+name+'」？',shopLabel(s))+
        `<div class="info-banner">释放 1 点，收回 ${money(Math.round(routeCost(s,i,rank)*.35))}。本级效果立刻失效。${dualMaster(s)?'撤回后不再享受专线月费八折。':''}${rank===5?'不再为'+BIZ[RECIPES[s.bizId][i].partner].name+'带客。':''}</div>
        <div class="confirm-actions"><button class="btn red" data-action="drop-route" data-shop="${id}" data-index="${i}">确认撤回</button>
        <button class="btn cream" data-action="open-shop" data-id="${id}">取消</button></div>`);
      break;
    }
    case 'drop-route': afterAction(()=>dropRoute(id,i),()=>openShopModal(id)); break;
    case 'work': workConfirm(d.slot,i); break;
    case 'do-work':
      afterAction(()=>investWork(activeStreet(),d.slot,i),()=>{playCue('coin');openBuildingInfo(slotBuilding(activeStreet(),d.slot),d.slot);});
      break;
    case 'price': {
      const s=findShop(id);
      if(!s||!Object.hasOwn(PRICES,d.mode)) return;
      s.priceMode=d.mode;save();render(); openShopModal(id,'base');
      break;
    }
    case 'train': afterAction(()=>trainStaff(id,Number(d.idx)),()=>openShopModal(id,'staff'));break;
    case 'modernize': afterAction(()=>modernize(id),()=>{ playCue('coin');openShopModal(id); });break;
    case 'office': setOffice(d);openOffice();break;
    case 'do-office': afterAction(()=>approveOffice(Number(d.price),Number(d.steps)),openOffice);break;
    case 'ledger': setLedger(d.key,d.value);break;
    case 'talent-market': showTab('talent');break;
    case 'staff-plan': openStaffPlan(d.mode!=='all');break;
    case 'staff-street': afterAction(()=>staffStreet(d.street,d.mode!=='all'),closeModal);break;
    case 'advance-week': fastForward();break;
    case 'advance-month': fastForward(true);break;
    case 'radio': openRadio(Number.isInteger(i)?i:0);break;
    case 'advertise': afterAction(()=>buyRadio(activeStreet(),i),()=>openRadio(i));break;
    case 'listen': playProgram(i);break;
    case 'year': openYear(d.year);break;
    case 'stamp': afterAction(()=>stampYear(d.year),()=>{playCue('tune');openYear(d.year);});break;
    case 'sound':
      state.ui.sound=!state.ui.sound;
      if(state.ui.sound) startSound().then(()=>playCue(phoneNow().cue));
      if(modalOpen) openIntro(); else {save();render();}
      break;
    case 'monument': openMonument();break;
    case 'build-monument':
      afterAction(()=>investMonument(i),()=>{playCue('tune');openMonument();});break;
    case 'relief':
      if(state.shops.length===0 && state.cash<2000){
        state.cash=3500;
        logEvent('互助','街坊凑钱，补足 ¥3,500 本钱。');
        save();render();
      }
      break;
  }
}

document.addEventListener('click', function(e){
  const el = e.target.closest('[data-action]');
  if(!el) return;
  const action = el.dataset.action;
  if(tourReturn && (['reset-confirm','do-reset','export-save','import-save','saves'].includes(action)||action.startsWith('shelf-'))) return;
  if(state.ui.sound && !audioCtx) startSound();
  if(action === 'pan'){
    const box=el.getBoundingClientRect();
    centerMap(e.detail?(e.clientX-box.left)/box.width:.5,e.detail?(e.clientY-box.top)/box.height:.5);
  }
  else if(action === 'set-speed'){ setSpeed(Number(el.dataset.speed)); }
  else if(action === 'tab'){showTab(el.dataset.tab);}
  else if(action === 'open-build'){ openBuildModal(el.dataset.door, el.dataset.sort, el.dataset.filter); }
  else if(action === 'change' || action === 'confirm-change'){ changeBusiness(el.dataset.door, el.dataset.biz, action==='change'); }
  else if(action === 'open-shop'){ openShopModal(Number(el.dataset.id)); }
  else if(action === 'open-building'){ openBuildingInfo(el.dataset.building, el.dataset.slot); }
  else if(action === 'close-modal'){ if(saveLocked) openRescue();else{ closeModal(); render(); } }
  else if(action === 'build-shop'){ buildShop(el.dataset.door, el.dataset.biz); }
  else if(action === 'upgrade-hard'){ upgradeHard(Number(el.dataset.shop)); }
  else if(action === 'upgrade-equip'){ upgradeEquip(Number(el.dataset.shop)); }
  else if(action === 'buy-door'){ buyDoor(Number(el.dataset.shop)); }
  else if(action === 'quick-hire'){ quickHire(Number(el.dataset.shop)); }
  else if(action === 'fire-staff'){ fireStaff(Number(el.dataset.shop), el.dataset.idx); }
  else if(action === 'open-demolish'){ openDemolishConfirm(Number(el.dataset.shop)); }
  else if(action === 'do-demolish'){ demolishShop(Number(el.dataset.shop)); }
  else if(action === 'assign-candidate'){ assignCandidate(el.dataset.cand); }
  else if(action === 'event-choice'){
    const evt=pendingEvent;
    resolveEvent(el.dataset.choice);
    if(evt?.id==='story') openStory();
    if(shadyAfter && !modalOpen) openShadyAfter();
    if(evt?.id==='village-done' && el.dataset.choice==='go') focusSite(evt.scene,'W');
    if(evt?.id==='site-done' && el.dataset.choice==='go') focusSite(...evt.scene.split(':'));
  }
  else if(action === 'start-game'){
    state.waitForShop = true; state.paused = true; state.speed = 1; closeModal(); save(); render();
    toast('先选一家店，开张后自动计时','ok');
  }
  else if(action === 'reset-confirm'){ openResetConfirm(); }
  else if(action === 'do-reset'){
    if(!saveLocked) putShelf('undo');
    dismissFound();autoMonth=null;saveLocked=false;loadTrouble='';
    try{ localStorage.removeItem(SAVE_KEY); localStorage.removeItem(PREVIOUS_SAVE_KEY); localStorage.removeItem(LEGACY_SAVE_KEY); }catch(err){}
    state = newState();
    closeModal(); render(); openIntro();
  }
  else if(action === 'export-save'){ exportSave(); }
  else if(action === 'import-save'){
    const input = document.getElementById('importFile');
    if(input){ input.value = ''; input.click(); }
  } else handleCityAction(action,el.dataset);
});

document.addEventListener('change',function(e){
  if(e.target.id==='businessFilter'){
    const {door,sort}=e.target.dataset;
    openBuildModal(door,sort,e.target.value);
    document.getElementById('businessFilter').focus({preventScroll:true});
  }
});

document.addEventListener('keydown', function(e){
  if(e.defaultPrevented || !state || e.metaKey || e.ctrlKey || e.altKey) return;
  if(modalOpen){
    if(e.key==='Escape' && !pendingEvent && !saveLocked && !document.querySelector('.intro-card')){ closeModal(); render(); }
    return;
  }
  const t = e.target;
  if(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName==='SELECT' || t.isContentEditable)) return;
  if(e.key.toLowerCase()==='m') openCity();
  else if(e.key.toLowerCase()==='p') openPager();
  else if(e.key.toLowerCase()==='c') openCalendar();
  else if(e.key.toLowerCase()==='r') openRenewals();
  else if(e.key.toLowerCase()==='g') openMasters();
  else if(e.key.toLowerCase()==='b') openOffice();
  else if(e.key==='-') setZoom(Number(state.ui.zoom||0)-1);
  else if(e.key==='='||e.key==='+') setZoom(Number(state.ui.zoom||0)+1);
  else if(e.code === 'Space'){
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
  if(acc < DAY_MS) return;
  // 一帧最多过一天。机器跟不上时日子走慢一点，不攒着一口气补，免得画面顿住。
  acc = Math.min(acc-DAY_MS,DAY_MS);
  advanceDay();
  if(state.paused||modalOpen) render(); else renderDay();
}

function init(){
  const saved = load();
  if(saveLocked){
    state = newState();
    mountApp();render();openRescue();
  } else if(saved){
    state = saved;
    postLetters();
    if(state.speed !== 2 && state.speed !== 4) state.speed = 1;
    mountApp();
    render();
    restoreDecision();
    if(loadTrouble==='partial') toast('有些店这个版本认不出来。更新前的完整进度留在存档柜里。','warn');
    else if(loadTrouble) toast(loadTrouble==='backup'?'上次存档损坏，已改用最近的自动备份。原文在存档柜里。':'上次存档损坏，已读取更早的版本。原文在存档柜里。','warn');
    else toast(state.paused?'已读取存档，当前暂停':'已读取上次存档，继续营业','ok');
  } else {
    state = newState();
    mountApp();
    render();
    openIntro();
  }
  // 旧版留下的备份没压过，先腾出地方。
  slimShelves();
  // 占住这份存档，先前开着的页面会让出来。只写标记，不碰存档本身。
  try{ localStorage.setItem(shelfKey('tab'),Date.now()+'-'+Math.random()); }catch(e){ /* 无存储权限。 */ }
  if(!saveLocked&&(!modalOpen||document.querySelector('.intro-card'))) openFound();
  window.addEventListener('storage',e=>{ if([SAVE_KEY,shelfKey('tab')].includes(e.key)&&e.newValue) yieldSave(); });
  // 请浏览器别在空间紧张时清掉存档。
  document.addEventListener('click',()=>navigator.storage?.persist?.().catch(()=>{}),{once:true});
  window.addEventListener('resize',syncViewport);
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

window.addEventListener('resize',()=>{ if(state&&document.querySelector('.map-stage')){ const r=activeRegion();fitMap(r?regionPlan(r):streetLayout());syncViewport(); } });
