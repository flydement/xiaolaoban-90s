// 三期扩建、交通规划、自由建设、新港和固定建筑一键升级，全部从界面点进去。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch(process.env.XLB_CHROME?{executablePath:process.env.XLB_CHROME}:{channel:'chrome'});
  const url=pathToFileURL(path.resolve(__dirname,'..',process.env.XLB_ENTRY||'index.html')).href,errors=[];
  await Promise.all([[1440,900],[390,844],[320,640]].map(async([width,height])=>{
    const page=await (await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})).newPage();page.setDefaultTimeout(8000);
    page.on('pageerror',e=>errors.push(width+' '+e.message));
    await page.goto(url);
    await page.evaluate(()=>{ closeModal();state=newState();state.level=10;state.cash=1e9;state.day=3960;state.nextRandomDay=1e9;state.paused=true;
      for(const id of STREET_IDS) if(id!==FIRST_STREET) openStreet(id);
      Object.assign(state.streets.wutong,{expanded:true,belt:true});
      for(const d of streetLayout('wutong').doors.filter(d=>d.size==='small').slice(0,8)) placeShop(d,BIZ.xiaomaibu);
      selectStreet('wutong');state.paused=true;render(); });
    const fits=()=>page.evaluate(()=>{ const m=document.querySelector('#modal-root .modal, #modal-root [data-view]');return document.documentElement.scrollWidth<=innerWidth&&(!m||m.scrollWidth<=m.clientWidth+1); });
    // 三期
    const button=page.locator('#mapHead [data-action="street-expansion"]');
    assert.equal(await button.textContent(),'扩建三期');await button.click();assert(await fits());
    await page.click('[data-action="do-third"]');
    assert.equal(await page.evaluate(()=>streetLayout().phase),4);
    assert.equal(await page.locator('#mapGrid .raw-land').count(),0);
    await page.click('#mapGrid .district[data-slot="S"]');
    // 从固定建筑直接进一键升级
    await page.click('#modal-root [data-action="office"][data-view="public"]');assert(await fits());
    await page.click('#modal-root [data-full="1"]');
    const cost=Number(await page.getAttribute('[data-action="do-office"]','data-price')),cash=await page.evaluate(()=>state.cash);
    assert(cost>0);await page.click('[data-action="do-office"]');
    assert.equal(await page.evaluate(()=>state.cash),cash-cost);
    assert.equal(await page.evaluate(()=>facilityLevel('wutong','S')),3);
    await page.click('.close-x');
    // 交通
    await page.click('[data-action="transit"]:visible');assert(await fits());
    for(const id of ['ring','one','inter']) await page.click(`[data-action="transit-build"][data-line="${id}"]`);
    assert(await page.isDisabled('[data-action="transit-build"][data-line="coast"]'));
    await page.evaluate(()=>{ state.day+=300;tickTransit();render();openTransit(); });
    await page.click('[data-action="transit-feeder"][data-line="ring"]');
    await page.click('[data-action="transit-fare"][data-line="one"][data-key="cheap"]');
    assert.deepEqual(await page.evaluate(()=>[railOf('ring').feeder,railOf('one').fare]),[true,'cheap']);
    await page.click('#modal-root [data-action="city"]');assert.equal(await page.locator('.transit-net path').count(),3);assert(await fits());
    await page.click('.close-x');
    assert.equal(await page.locator('#mapGrid .transit-stop').count(),2);
    // 南湖盖一栋
    await page.click('.street-tab[data-region="lake"]');
    await page.locator('#mapGrid .land-lot').first().click();assert(await fits());
    await page.locator('[data-action="plot-build"]:enabled').first().click();
    assert.equal(await page.evaluate(()=>Object.keys(state.areas.plots).length),1);
    // 新港修泊位、发船
    await page.click('.street-tab[data-region="port"]');
    await page.click('.pan-go[data-land="b1"]');
    await page.click('#mapGrid [data-dock="b1"]');await page.click('[data-action="dock-up"]');assert(await fits());
    await page.locator('[data-action="sail"]:enabled').first().click();
    assert.equal(await page.evaluate(()=>!!state.port.trips.b1),true);
    await page.evaluate(()=>{ closeModal();save();state=load();render(); });
    assert.deepEqual(await page.evaluate(()=>[state.streets.wutong.third,railOf('one').fare,!!state.port.trips.b1]),[true,'cheap',true]);
    await page.click('[data-action="holdings"]:visible');assert(await fits());
  }));
  assert.deepEqual(errors,[]);
  await browser.close();
  console.log('PASS 三期、固定建筑一键升级、交通、度假区与新港 · 1440、390、320');
})().catch(e=>{console.error(e);process.exit(1);});
