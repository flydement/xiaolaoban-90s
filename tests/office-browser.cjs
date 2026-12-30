// 总账房、账本走势、首屏布局，以及手机地图边缘滑动。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch(process.env.XLB_CHROME?{executablePath:process.env.XLB_CHROME}:{channel:'chrome'});
  const url=pathToFileURL(path.resolve(__dirname,'..',process.env.XLB_ENTRY||'dev.html')).href,errors=[];
  const open=async options=>{
    const page=await (await browser.newContext({reducedMotion:'reduce',...options})).newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    await page.evaluate(()=>{ closeModal();startTour();if(modalOpen) closeModal();state.paused=true;render(); });
    return page;
  };
  const page=await open({viewport:{width:1440,height:900}});
  await page.click('.office-open');
  // 三张单子各办一次：升级置业、换装、开新店。
  await page.click('[data-action="office"][data-share="0.25"]');
  await page.click('[data-action="office"][data-kind="door"]');
  assert.equal(await page.getAttribute('[data-action="office"][data-kind="door"]','aria-pressed'),'false');
  for(const view of ['grow','dress','open','mix']){
    // 试玩存档不扎堆，先把一条街的小铺都换成小卖部。
    if(view==='mix') await page.evaluate(()=>{ for(const s of streetShops()) if(s.size==='small') Object.assign(s,switched(s,'xiaomaibu'));render(); });
    await page.click(`[data-action="office"][data-view="${view}"]`);
    const cash=await page.evaluate(()=>state.cash),price=Number(await page.getAttribute('[data-action="do-office"]','data-price'));
    assert(price>0,view);
    await page.click('[data-action="do-office"]');
    assert.equal(await page.evaluate(()=>state.cash),cash-price,view);
  }
  assert(await page.evaluate(()=>!crowdedShops(activeStreet()).length&&document.querySelector('[data-action="do-office"]').disabled));
  await page.click('.modal-actions [data-action="close-modal"]');
  await page.evaluate(()=>{ state.monthly=[9,-4,6,3].map((n,i)=>({label:'1998年'+(6-i)+'月',rev:90000,exp:90000-n*1000,profit:n*1000}));state.ui.tab='report';render(); });
  await page.hover('.profit-chart button:nth-child(3)');
  assert(await page.locator('.profit-chart button:nth-child(3) span').isVisible());
  await page.click('[data-action="ledger"][data-value="city"]');
  assert.equal(await page.locator('[data-action="ledger"][data-value="city"]').getAttribute('aria-pressed'),'true');
  // 年代更替：店里提前转型、总账房成批转型、元旦收场弹窗。
  await page.evaluate(()=>{ state.day=(1999-1992)*360+90;state.cash=9e6;render();openShopModal(state.shops.find(s=>s.bizId==='luxiang').id); });
  await page.click('.era-banner [data-action="modernize"]');
  assert((await page.textContent('.modal-title')).includes('影碟租赁行'));
  await page.evaluate(()=>{ closeModal();openOffice(); });
  await page.click('[data-action="office"][data-view="renew"]');
  await page.click('[data-action="do-office"]');
  assert.equal(await page.evaluate(()=>agingShops().length),0);
  await page.evaluate(()=>{ closeModal();state.day=(2001-1992)*360;state.shops[0].bizId='tape';state.shops[0].size='small';presentRetire(); });
  await page.click('[data-action="event-choice"][data-choice="plain"]');
  assert.equal(await page.evaluate(()=>state.shops[0].bizId),'mp3');
  // 旧村改造：地图名牌 → 拆迁 → 工地 → 小区和新铺面。
  await page.evaluate(()=>{ closeModal();Object.assign(state.streets.wutong,{expanded:true,belt:true,village:null});moveToStreet('wutong');state.paused=true;render();centerSlot('W'); });
  await page.locator('.village-land').click();
  await page.click('[data-action="event-choice"][data-choice="v0"]');
  assert((await page.textContent('.village-land')).includes('拆迁中'));
  await page.evaluate(()=>{ closeModal();state.day=villageOf('wutong').until;tickVillages();render(); });
  await page.click('[data-action="event-choice"][data-choice="go"]');
  assert((await page.textContent('#mapGrid .district[data-slot="W"]')).includes('柳巷新村'));
  assert.equal(await page.locator('#mapGrid [data-door="d26"]').count(),1);
  // 试玩会多一条横幅；正式局里街道切换要完整留在首屏。
  await page.evaluate(()=>{ endTour();if(modalOpen) closeModal();render(); });
  const tabs=await page.locator('.street-tabs').boundingBox();
  assert(tabs.y+tabs.height<=900,'街道切换在首屏内：'+(tabs.y+tabs.height));

  for(const [width,height] of [[320,568],[390,844],[844,390]]){
    const phone=await open({viewport:{width,height},hasTouch:true,isMobile:true});
    const entry=await phone.locator('.office-open:visible,.office-link:visible').first().boundingBox();
    assert(entry&&entry.x>=0&&entry.x+entry.width<=width&&entry.y+entry.height<=height,'首屏就能看到总账房 '+width+JSON.stringify(entry));
    const cdp=await phone.context().newCDPSession(phone);
    const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    await phone.evaluate(()=>{ document.querySelector('.map-scroll').scrollIntoView({block:'center'});centerMap(.5,.5);
      window.blocked=[];document.addEventListener('touchstart',e=>blocked.push(e.defaultPrevented)); });
    const box=await phone.locator('.map-scroll').boundingBox(),y=box.y+box.height/2;
    const at=()=>phone.evaluate(()=>document.querySelector('.map-scroll').scrollLeft);
    const from=await at(),x=box.x+6;
    if(x>=28) { await phone.close();continue; }
    assert(from>60,'居中后左边还有地图 '+from);
    await touch('touchStart',x,y);
    for(let i=1;i<=5;i++) await touch('touchMove',x+i*12,y);
    await touch('touchEnd');
    assert.deepEqual(await phone.evaluate(()=>blocked),[true],'边缘起手不交给浏览器');
    assert(Math.abs(await at()-(from-60))<=1,'边缘拖动一样移图');
    assert.equal(await phone.locator('.modal-card').count(),0);
    // 中间起手仍走原生滚动。
    await touch('touchStart',width/2,y);await touch('touchEnd');
    assert.equal((await phone.evaluate(()=>blocked))[1],false);
    await phone.evaluate(()=>{ if(modalOpen) closeModal();render(); });
    // 边缘轻点照样能点开门面。
    const spot=await phone.evaluate(()=>{
      const pane=document.querySelector('.map-scroll'),lot=pane.querySelector('.lot'),a=lot.getBoundingClientRect(),b=pane.getBoundingClientRect();
      pane.scrollBy(a.left-b.left+4,a.top-b.top-40);
      const c=lot.getBoundingClientRect();
      return {x:Math.max(b.left+6,c.left+4),y:c.top+c.height/2,scroll:getComputedStyle(pane).overscrollBehaviorX};
    });
    assert.equal(spot.scroll,'none');
    if(spot.x<28){
      await touch('touchStart',spot.x,spot.y);await touch('touchEnd');
      assert.equal(await phone.locator('.modal-card').count(),1,'边缘轻点有效');
    }
    await phone.evaluate(()=>{ if(modalOpen) closeModal();openOffice(); });
    for(const view of ['grow','dress','open','mix']) assert(await phone.evaluate(v=>{ setOffice({view:v});openOffice();return true; },view)&&await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('.modal-card').scrollWidth<=document.querySelector('.modal-card').clientWidth+1));
    await phone.close();
  }
  assert.deepEqual(errors,[]);
  await browser.close();
  console.log('PASS 总账房、走势图、排行、首屏与手机边缘滑动');
})().catch(e=>{ console.error(e);process.exit(1); });
