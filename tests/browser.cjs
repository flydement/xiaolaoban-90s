// 可选浏览器回归。使用独立的临时浏览器上下文，不读写玩家浏览器配置。
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve(__dirname,'..',process.env.XLB_ENTRY||'index.html')).href;
const dir=process.env.XLB_SNAPSHOTS;
if(dir) fs.mkdirSync(dir,{recursive:true});

function tools(page,issues){
  async function snap(tag){
    if(!dir) return;
    await page.evaluate(()=>document.getElementById('toasts').replaceChildren());
    await page.screenshot({path:path.join(dir,tag+'.png')});
  }
  async function fit(tag,checkMap=false){
    const x=await page.evaluate(checkMap=>{
      const bad=[];
      for(const e of document.querySelectorAll('html, .modal-card, .path-card, .tab-body, .contact-row, .price-option, .hud-cell, .street-tab, .map-head')){
        if(e.scrollWidth>e.clientWidth+2) bad.push([e.className||e.tagName,e.scrollWidth-e.clientWidth]);
      }
      if(checkMap){
        const buttons=document.querySelectorAll('#mapGrid button');
        const st=streetLayout();
        if(buttons.length!==Object.keys(st.blocks).length+st.waiting.length+(VILLAGES[st.id]&&!st.slots.W?1:0)+STREET_PLANS[st.id].exits.length) bad.push('count');
        const scroller=document.querySelector('.map-scroll'),stage=document.querySelector('.map-stage');
        if(stage.offsetWidth<scroller.clientWidth-1) bad.push('地图没有铺满视野');
        if(scroller.clientHeight<170) bad.push('地图视野太矮 '+scroller.clientHeight);
        for(const el of buttons){
          const r=el.getBoundingClientRect();
          if(r.width<38||r.height<38||el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)
            bad.push([el.innerText,el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth,Math.floor(r.width)]);
          const pane=scroller.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2;
          if(cy<Math.min(innerHeight,pane.bottom-4) && cy>Math.max(0,pane.top+4) && cx>pane.left+4 && cx<pane.right-4 && !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
            bad.push('covered '+el.innerText);
        }
      }
      return bad;
    },checkMap);
    if(x.length) issues.push([tag,x.slice(0,3)]);
  }
  return {snap,fit};
}
async function viewports(browser,fixture,sizes,issues,errors){
  const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'});
  page.on('pageerror',err=>errors.push(err.message));
  await page.context().setOffline(true);
  await page.goto(url);
  await page.evaluate(raw=>localStorage.setItem(SAVE_KEY,raw),fixture);
  await page.reload();
  const {snap,fit}=tools(page,issues);
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    const show=[1440,844,390,320].includes(width);
    for(const id of ['wutong','station','mill','wharf','plaza']){
      await page.evaluate(k=>{selectStreet(k);state.ui.tab='home';render();scrollTo(0,0);},id);
      await fit(width+' '+id,true);
      if(show) await snap(id+width);
    }
    for(const tab of ['npcs','events','talent','report','help']){
      await page.evaluate(t=>{state.ui.tab=t;render();},tab);
      await fit(width+' '+tab);
    }
    await page.evaluate(()=>{state.ui.tab='home';render();});
    for(const fn of ['openCity()','openCalendar()','openOrders()','openRadio()','openYear(1992)','openStaffPlan()','openPager()','openPerson("principal")','openPaper()','openAlbum()','openShopModal(1)','openShopModal(1,"base")','openShopModal(1,"staff")','openShopModal(1,"ledger")','openGoals()','openBuildingInfo("home","B")','openBuildModal("d4")','openMonument()','openIntro()']){
      await page.evaluate(fn);
      await fit(width+' '+fn);
      if(width===390) await snap('mobile-'+fn.match(/^\w+/)[0]);
      await page.evaluate(()=>closeModal());
    }
  }
  await page.close();
}

async function run(){
  const browser=await chromium.launch(process.env.XLB_CHROME?{executablePath:process.env.XLB_CHROME}:{channel:'chrome'});
  const issues=[],errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'});
    page.setDefaultTimeout(3500);
    page.on('request',req=>{if(/^https?:/.test(req.url())) errors.push('出现外部请求 '+req.url());});
    await page.context().setOffline(true);
    page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
    const click=async selector=>page.locator(selector).first().click();
    const act=async action=>click('[data-action="'+action+'"]');
    const inside=async action=>click('.modal-card [data-action="'+action+'"]');
    const {snap,fit}=tools(page,issues);
    await page.goto(url);
    await snap('intro');
    await inside('tour');
    assert.equal(await page.evaluate(()=>activeStreet()),'wharf');
    await snap('summer');
    assert.equal(await page.locator('.bus-sprite').count(),1);
    await page.click('.street-tab[data-street=station]');
    assert.equal(await page.locator('.delivery-bike text').textContent(),'冰');
    await page.click('.street-tab[data-street=wharf]');
    await fit('试玩横屏',true);
    await page.setViewportSize({width:390,height:844});
    await fit('试玩手机',true);await snap('summer-phone');
    await page.click('#mapGrid [data-door=wharf-15]');
    await page.selectOption('#businessFilter','tech');
    await page.click('[data-biz=netbar]');
    await page.click('.modal-card .tab[data-pane=staff]');
    await inside('quick-hire');
    await inside('close-modal');
    await click('[data-action=year][data-year="1998"]');
    await inside('stamp');
    await snap('dialup');
    await inside('close-modal');
    await page.setViewportSize({width:1366,height:900});
    await page.click('[data-action=city]');
    await snap('city-tour');
    await inside('close-modal');
    await act('exit-tour');
    assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),null);
    await act('start-game');
    await page.click('[data-building=school]');
    await page.click('.modal-card [data-door=d1]');
    await page.selectOption('#businessFilter','retail');
    await page.click('[data-sort=days]');
    assert.equal(await page.inputValue('#businessFilter'),'retail');
    assert.equal(await page.locator('[data-biz=zaodiantan]').count(),0);
    await page.selectOption('#businessFilter','can');
    await page.click('[data-biz=wenjudian]');
    await page.click('[data-action=route][data-index="0"]');
    await snap('routes');
    await page.click('[data-pane=base]');
    await act('upgrade-equip');
    await page.click('[data-mode=value]');
    await page.click('.modal-card .tab[data-pane=staff]');
    await act('train');
    await page.click('[data-pane=ledger]');
    await snap('ledger');
    await inside('close-modal');
    await page.click('[data-speed="0"]');
    await act('advance-week');
    assert.equal(await page.evaluate(()=>state.day),3);
    await act('pager');
    await inside('person');
    await page.click('[data-choice=take]');
    await snap('letter');
    await page.click('[data-choice=complete]');
    await inside('close-modal');
    await page.reload();
    assert.equal(await page.evaluate(()=>state.mail.principal0.status),'done');
    await page.click('[data-building=home]');
    await act('work');
    await act('do-work');
    await inside('close-modal');
    await page.click('[data-door=d3]');
    await page.click('[data-biz=zaodiantan]');
    await inside('close-modal');
    await page.click('[data-door=d6]');
    await page.click('[data-biz=xiuche]');
    await inside('close-modal');
    await snap('start');
    assert.equal(await page.locator('.delivery-bike').count(),1);
    await act('year');
    await inside('stamp');
    assert.equal(await page.evaluate(()=>state.stamps[1992]),3);
    await inside('close-modal');
    await act('orders');await snap('orders');
    await inside('order-pick');
    await inside('sign-order');
    await inside('close-modal');
    assert.equal(await page.evaluate(()=>state.order.key),'m3');
    await act('radio');await snap('radio');
    await inside('listen');
    await page.waitForFunction(()=>previewTrack && audioCtx.state==='running');
    assert.equal(await page.evaluate(()=>state.ui.sound),false);
    await page.click('.modal-card [data-action=radio][data-index="2"]');
    assert.equal(await page.evaluate(()=>previewTrack),null);
    assert(await page.isDisabled('[data-action=advertise]'));
    await page.click('.modal-card [data-action=radio][data-index="0"]');
    const expected=await page.evaluate(()=>state.cash-radioPlan('wutong',0).cost);
    await inside('advertise');
    assert.equal(await page.evaluate(()=>state.cash),expected);
    assert(await page.isDisabled('[data-action=advertise]'));
    await inside('close-modal');
    await page.click('[data-tab=help]');
    const saved=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
    await act('tour');
    await act('advance-week');
    assert.equal(await page.evaluate(()=>state.day),2282);
    await act('exit-tour');
    assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),saved);
    assert.equal(await page.evaluate(()=>state.cash),expected);
    await act('tour');
    await page.reload();
    assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),saved);
    assert.equal(await page.evaluate(()=>state.day),3);
    await page.click('[data-tab=help]');
    const downloading=page.waitForEvent('download');
    await act('export-save');
    const dl=await downloading;
    const bytes=fs.readFileSync(await dl.path());
    assert.equal(JSON.parse(bytes).radioUntil,33);
    await act('reset-confirm');await act('do-reset');
    assert.equal(await page.evaluate(()=>state.shops.length),0);
    await page.locator('#importFile').setInputFiles({name:'resume.json',mimeType:'application/json',buffer:bytes});
    await page.waitForFunction(()=>state.shops.length===3 && !modalOpen);
    assert.equal(await page.evaluate(()=>state.paused && state.stamps[1992]===3 && state.cash),expected);
    await page.click('[data-tab=home]');
    await act('calendar');
    await page.click('.calendar-date[data-day="9"]');
    await snap('calendar');
    await inside('until-date');
    assert.equal(await page.evaluate(()=>state.day),9);
    await page.keyboard.press('c');
    await page.click('.calendar-date[data-day="29"]');
    await inside('until-date');
    assert.equal(await page.evaluate(()=>state.day),24);
    await page.reload();
    await act('event-choice');
    assert.equal(await page.evaluate(()=>state.ordersDone),1);
    await act('city');
    await snap('overview');
    await inside('close-modal');
    await act('paper');await snap('paper');await inside('close-modal');
    await act('album');await snap('collection');await inside('close-modal');
    await act('advance-month');
    assert.equal(await page.evaluate(()=>state.day),30);
    assert.equal(await page.evaluate(()=>state.monthly.length),1);
    await act('advance-month');
    assert.equal(await page.evaluate(()=>state.day),38);
    assert.equal(await page.evaluate(()=>state.mail.director0.until-state.day),1);
    // 覆盖迟期交互和全部视口。正常开局至结局单独由 campaign.mjs 验证。
    await page.evaluate(()=>{state.level=10;state.cash=170000000;render();});
    for(const key of ['station','mill','wharf','plaza']){
      await page.click('.street-tab[data-street="'+key+'"]');
      await inside('open-street');
      assert.equal(await page.evaluate(()=>activeStreet()),key);
      await page.click('#mapGrid .vacant');
      await click('.modal-card [data-action=build-shop]:not([disabled])');
      await inside('close-modal');
    }
    await act('city');
    await inside('bus');
    await inside('close-modal');
    await page.reload();
    assert.equal(await page.evaluate(()=>streetKeys().length),5);
    await page.evaluate(()=>{
      for(const d of DOORS){
        if(!hasOpenDoor(d) || shopByDoor(d.id) || d.number%4===0) continue;
        const pool=Object.values(BIZ).filter(b=>b.size===d.size && !businessLock(b));
        const shop=businessPlan(d,pool[(d.number*7)%pool.length]).shop;
        shop.id=state.nextShopId++;shop.tracks=[d.number%6,1];shop.hard=2;shop.equip=2;
        shop.staff[0].name='老李';
        state.shops.push(shop);
      }
      save();render();
    });
    await page.click('[data-tab=talent]');
    await act('staff-plan');
    await click('[data-action=staff-plan][data-mode=all]');
    await snap('hiring');
    const expectedStaff=await page.evaluate(()=>streetShops().reduce((n,s)=>n+SIZE_TYPES[s.size].slots,0));
    await inside('staff-street');
    assert.equal(await page.evaluate(()=>streetShops().reduce((n,s)=>n+s.staff.length,0)),expectedStaff);
    await page.click('[data-tab=home]');
    await click('.map-zoom [data-step="1"]');
    assert(await page.locator('.map-stage.zoom').count());
    assert(await page.evaluate(()=>{
      const p=document.querySelector('.map-scroll');
      return p.scrollWidth>p.clientWidth && p.scrollHeight>p.clientHeight;
    }));
    await click('.map-zoom [data-step="-1"]');
    // 视口检查互不依赖，带着同一份存档分到三个页面里同时做。
    const fixture=await page.evaluate(()=>{save();return localStorage.getItem(SAVE_KEY);});
    await Promise.all([[[1440,900],[960,720],[667,375]],[[1280,720],[844,390],[360,740]],[[768,1024],[390,844],[320,640]]]
      .map(sizes=>viewports(browser,fixture,sizes,issues,errors)).concat(touchRun(browser,errors)));
    await page.evaluate(()=>{state.day=300;selectStreet('wutong');render()});
    assert((await page.locator('#mapGrid .shop-scene text').allTextContents()).includes('福'));
    // 在测试浏览器中用仅含 v2 旧档的页面重载，校验迁移和旧档保留。
    await page.evaluate(()=>{
      localStorage.clear();
      localStorage.setItem(PREVIOUS_SAVE_KEY,JSON.stringify({version:2,day:40,cash:26000,level:2,paused:true,
        shops:[{id:4,doorId:'d1',bizId:'wenjudian',staff:[{name:'阿琴',role:'店员',service:80,salary:650}]}],
        ui:{tab:'home'},flags:{rumor:true},ledgerVersion:1,npcs:{principal:{favor:21}}}));
    });
    await page.reload();
    assert(await page.evaluate(()=>state.cash===26000 && state.npcs.principal.favor===21 && state.shops[0].id===4));
    await page.click('#mapGrid [data-id="4"]');await inside('close-modal');
    await act('advance-week');
    assert(await page.evaluate(()=>JSON.parse(localStorage.getItem(PREVIOUS_SAVE_KEY)).day===40 && JSON.parse(localStorage.getItem(SAVE_KEY)).version===3));
    console.log('浏览器布局检查',JSON.stringify(issues));
    assert.deepEqual(errors,[]);
    assert.deepEqual(issues,[]);
    console.log('PASS 9 种视口 × 5 街、试玩隔离、面板、开店筛选、传呼、专线、共建、跨街、巴士、整街补员、挂历截止、供销合同、广播、盖章、导入导出和迁移');
  }finally{await browser.close();}
}

// Chrome 触屏模拟。用点击与滚动穿过实际按钮，覆盖长列表、招工、结局及返回。
async function touchRun(browser,errors){
  const page=await browser.newPage({
    isMobile:true,hasTouch:true,deviceScaleFactor:2,viewport:{width:375,height:812}
  });
  page.setDefaultTimeout(4000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.context().setOffline(true);
  const tap=selector=>page.locator(selector).first().tap();
  const dialog=action=>tap('.modal-card [data-action="'+action+'"]');
  await page.goto(url);
  await dialog('tour');
  assert(await page.evaluate(()=>navigator.maxTouchPoints>0));
  await tap('#mapHead .map-zoom [data-step="1"]');
  await tap('#mapGrid [data-door=wharf-19]');
  assert(await page.evaluate(()=>{
    const pane=document.querySelector('.map-scroll');
    return pane.scrollTop>0 && pane.scrollHeight>pane.clientHeight;
  }));
  await page.locator('.biz-option').last().scrollIntoViewIfNeeded();
  assert(await page.evaluate(()=>{
    const close=document.querySelector('.modal-head .close-x');
    const r=close.getBoundingClientRect();
    return document.querySelector('.modal-card').scrollTop>0 && r.top>0 && r.bottom<innerHeight && document.elementFromPoint(r.x+15,r.y+15)===close;
  }));
  await dialog('close-modal');
  await tap('.street-tab[data-street=plaza]');
  await tap('#mapGrid [data-door=plaza-15]');
  await tap('[data-biz=tower]');
  await tap('.modal-card .tab[data-pane=staff]');
  await dialog('quick-hire');
  await dialog('quick-hire');
  assert(await page.evaluate(()=>staffInfo(shopByDoor('plaza-15')).full));
  await dialog('close-modal');
  await tap('[data-action=monument]');
  await tap('[data-action=build-monument][data-index="2"]');
  assert.equal(await page.evaluate(()=>state.monument),3);
  await tap('.ending [data-action=close-modal]');
  await tap('[data-action=exit-tour]');
  await dialog('start-game');
  await tap('[data-door=d1]');
  await tap('[data-biz=wenjudian]');
  await dialog('route');
  await dialog('route');
  assert.equal(await page.evaluate(()=>shopByDoor('d1').tracks[0]),2);
  await dialog('close-modal');
  await tap('[data-speed="0"]');
  await tap('.date-key');
  await tap('.calendar-date[data-day="3"]');
  await dialog('until-date');
  await tap('[data-action=pager]');
  await dialog('person');
  await tap('[data-choice=take]');
  await tap('[data-choice=complete]');
  assert.equal(await page.evaluate(()=>state.mail.principal0.status),'done');
  await page.reload();
  assert(await page.evaluate(()=>!tourReturn && state.level===1 && state.day===3 && state.shops.length===1));
  await page.close();
  console.log('PASS 触屏模拟 375×812 · 放大地图、长列表、五街试玩结局、切回开局、连续升级与传呼');
}

run().catch(e=>{console.error(e.stack);process.exitCode=1});
