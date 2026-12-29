// 世道内容的浏览器回归：确认年龄、开后门、夜场限制、事件续档和各屏宽布局。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch(process.env.XLB_CHROME?{executablePath:process.env.XLB_CHROME}:{channel:'chrome'});
  const url=pathToFileURL(path.resolve(__dirname,'..',process.env.XLB_ENTRY||'index.html')).href;
  const context=await browser.newContext({viewport:{width:1280,height:860},reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  // 默认不开，要玩家自己确认。
  assert.equal(await page.evaluate(()=>state.shady.on),null);
  await page.click('[data-action="shady-intro"]');
  assert.equal(await page.evaluate(()=>state.shady.on),true);
  assert((await page.textContent('.intro-goal.adult')).includes('已打开'));
  await page.evaluate(()=>{
    closeModal();state.level=6;state.day=700;state.cash=4e6;state.nextRandomDay=99999;state.nextSiteDay=99999;state.shady.next=99999;
    for(const id of ['station','academy']) state.streets[id]={...newStreet(),openedDay:690};
    for(const id of ['academy','station']){
      moveToStreet(id);
      buildShop(streetLayout(id).doors.find(d=>d.size===BIZ.karaoke.size).id,'karaoke');closeModal();
    }
    state.shady.order.station=30;state.paused=true;render();
  });
  // 有学生的街不能开夜场，站前街可以。
  const [school,station]=await page.evaluate(()=>state.shops.map(s=>s.id));
  await page.evaluate(id=>openShopModal(id,'base'),school);
  assert(await page.locator('[data-action="night"]').isDisabled());
  await page.evaluate(id=>openShopModal(id,'base'),station);
  await page.click('[data-action="night"]');
  assert.equal(await page.evaluate(id=>findShop(id).night,station),true);
  assert.equal(await page.textContent('[data-action="night"]'),'撤掉');
  // 打理夜场：换节目、签人、调分成。
  await page.click('[data-action="club"]');
  const plain=await page.evaluate(id=>nightRate(findShop(id)),station);
  await page.click('[data-action="club-set"][data-mode="show"][data-index="2"]');
  await page.click('[data-action="cast-sign"][data-key="lily"]');
  await page.click('[data-action="club-set"][data-mode="share"][data-index="2"]');
  assert.equal(await page.evaluate(id=>nightRate(findShop(id)),station),plain+28);
  await page.click('[data-action="shop-pane"][data-pane="base"]');
  await page.click('[data-action="side"]');
  await page.evaluate(()=>{closeModal();render();});
  assert.equal(await page.locator('.lot .neon').count(),1);
  assert.equal(await page.locator('.bystander.thugs').count(),3);
  // 世道面板：关后门、借钱、还钱。
  await page.click('.order-pill');
  await page.click('[data-action="deals-off"]');
  assert.equal(await page.evaluate(()=>sideShops().length),0);
  await page.click('[data-action="dice-open"]');
  await page.click('[data-action="dice"][data-mode="big"][data-index="0"]');
  assert.equal(await page.evaluate(()=>diceLeft()),4);
  await page.click('.modal-card [data-action="shady"]');
  await page.click('[data-action="loan-take"]');
  await page.click('[data-action="loan-pay"]');
  assert.equal(await page.evaluate(()=>state.shady.loan),null);
  // 事件弹出后刷新，接着选，并看到收尾。
  await page.evaluate(()=>{closeModal();presentShady('labor');save();});
  await page.reload();
  assert((await page.textContent('.modal-card')).includes('出站口的招工牌'));
  await page.click('[data-choice="pick0"]');
  assert((await page.textContent('.modal-card')).includes('面包车空着开走'));
  await page.click('.modal-card .confirm-actions .btn');
  assert.equal(await page.evaluate(()=>state.shady.done.labor),0);
  // 各种屏宽不横向溢出，按钮够大。
  for(const [width,height] of [[1280,860],[390,844],[320,640],[844,390]]){
    await page.setViewportSize({width,height});
    for(const open of ['openShady()','openDice()','setNight(state.shops[1].id,true);openClub(state.shops[1].id)','state.shady.on=null;openShady()','openIntro()',"state.shady.on=true;presentToll('station')","closeModal();openShopModal(state.shops[1].id,'base')",'closeModal();render()']){
      const bad=await page.evaluate(code=>{
        (0,eval)(code);
        const modal=document.querySelector('.modal-card');
        const small=[...(modalOpen?modal:document.querySelector('.map-title-wrap')).querySelectorAll('button')].filter(b=>!['open-demolish'].includes(b.dataset.action) && b.offsetParent && b.getBoundingClientRect().height<24)
          .map(b=>b.dataset.action);
        return {page:document.documentElement.scrollWidth>innerWidth+1,modal:modalOpen&&modal.scrollWidth>modal.clientWidth+1,small};
      },open);
      assert.deepEqual(bad,{page:false,modal:false,small:[]},width+' '+open);
    }
  }
  assert.deepEqual(errors,[]);
  await browser.close();
  console.log('PASS 年龄确认、后门、夜场限制、续档与四种屏宽');
})().catch(e=>{console.error(e);process.exit(1);});
