// 在隔离的离线上下文里走实际按钮。所有购买都取自玩家可用剧本，不写测试资金。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const path=require('node:path');
const url=pathToFileURL(path.resolve(__dirname,'..',process.env.XLB_ENTRY||'index.html')).href;
const dir=process.env.XLB_SNAPSHOTS;
if(dir) fs.mkdirSync(dir,{recursive:true});

async function run(browser,width,height,isMobile){
  const page=await browser.newPage({viewport:{width,height},isMobile,hasTouch:isMobile,reducedMotion:'reduce'});
  page.setDefaultTimeout(4800);
  const errors=[];
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await page.context().setOffline(true);
  const press=async selector=>{
    const locator=page.locator(selector).first();
    if(isMobile) await locator.tap();else await locator.click();
  };
  const act=(action,attrs='')=>press('.modal-card [data-action="'+action+'"]'+attrs);
  const tab=p=>press('.shop-tabs .tab[data-pane="'+p+'"]');
  const check=async label=>{
    const issues=await page.evaluate(()=>{
      const out=[];
      for(const el of document.querySelectorAll('html,.modal-card,.style-tile,.compare-scene,.fit-card,.route-card,.shop-summary,.stat,.renovation-list button,.master-ticket,.master-photo,.modal-card button,.year-headline,.map-head,.map-grid button,.street-album')){
        const b=el.getBoundingClientRect();
        if(!b.width) continue;
        if(el.scrollWidth>el.clientWidth+2) out.push([el.className,'x',el.scrollWidth-el.clientWidth]);
        if(el.tagName==='BUTTON'&&el.scrollHeight>el.clientHeight+2) out.push([el.className,'y',el.scrollHeight-el.clientHeight,el.innerText]);
      }
      const modal=document.querySelector('.modal-card');
      if(modal&&/(NaN|undefined|Infinity)/.test(modal.innerText))out.push(modal.innerText);
      return out;
    });
    if(issues.length) errors.push([label,issues.slice(0,4)]);
    if(dir && (width===375 || width===1366)){
      await page.evaluate(()=>document.getElementById('toasts').replaceChildren());
      await page.screenshot({path:path.join(dir,'new-'+label+(isMobile?'-phone':'')+'.png')});
    }
  };
  await page.goto(url);
  await act('start-game');
  await press('[data-door=d3]');
  await act('build-shop','[data-biz=xiaomaibu]');
  await act('close-modal');
  await press('[data-speed="0"]');
  assert.equal(await page.evaluate(()=>state.day),0);
  await press('#mapGrid [data-slot=B]');
  await act('look');
  await act('look','[data-style=brick]');
  await check('opening-look');
  await act('do-look');
  await act('close-modal');
  await press('#mapGrid [data-id="1"]');
  await act('look');
  assert.equal(await page.locator('.previewing').getAttribute('data-style'),'brick');
  await act('do-look');
  await act('close-modal');
  await press('.year-headline');
  await check('silver');
  await act('entry');
  const cash=await page.evaluate(()=>state.cash);
  await act('award','[data-reward=cash]');
  assert(await page.evaluate(cash=>state.cash===cash+streetContest().prize && state.awards[1992].grade===1,cash));
  await check('award');
  await act('close-modal');
  await page.reload();
  assert(await page.evaluate(()=>state.awards[1992].reward==='cash'&&matchingFacade(findShop(1))));
  await press('#sideTabs [data-tab=help]');
  const backup=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
  await press('#tabBody [data-action=tour]');
  await check('tour');
  await press('.map-head [data-action=renewals]');
  await check('renewals');
  await act('look','[data-target=A]');
  await act('look','[data-style=neon]');
  await check('public');
  await act('do-look');
  await act('close-modal');
  assert.equal(await page.locator('#mapGrid [data-slot=A]').getAttribute('data-style'),'neon');
  await press('#mapGrid .trading[aria-label^="3号"]');
  await check('before');
  const target=await page.evaluate(()=>state.selectedShopId);
  await act('look');
  await act('look','[data-style=lightbox]');
  await check('compare');
  await act('do-look');
  await act('shop-pane');
  await act('upgrade-hard');
  await act('upgrade-equip');
  await check('counter');
  await tab('fit');
  await check('fit');
  await act('install-fit','[data-slot="0"][data-index="2"]');
  await act('install-fit','[data-slot="1"][data-index="0"]');
  await tab('routes');
  for(const i of [0,1]){
    await act('bundle','[data-index="'+i+'"]');
    await act('do-bundle');
  }
  assert(await page.evaluate(id=>dualMaster(findShop(id))&&fitModifiers(findShop(id)).length===2,target));
  await check('master');
  await tab('ledger');
  await check('estimate');
  await act('close-modal');
  await press('.map-head [data-action=renewals]');
  await act('look-batch');
  await act('look-batch','[data-group=all]');
  await press('.style-tile[data-style=glass]');
  assert.equal(await page.locator('.batch-tabs .teal').innerText(),'整条街');
  await check('batch');
  const amount=await page.evaluate(()=>state.cash-renewalBatch(activeStreet(),'all','glass').cost);
  await act('batch-confirm');
  await check('list');
  await act('do-batch');
  assert.equal(await page.evaluate(()=>state.cash),amount);
  assert(await page.evaluate(()=>streetTargets().every(t=>t.record.style==='glass')));
  await check('street');
  await press('.year-headline');
  await check('contest');
  await act('close-modal');
  await press('#mapGrid [data-id="'+target+'"]');
  await act('masters');
  await check('directory');
  assert.equal(await page.locator('.master-ticket').count(),50);
  await act('masters','[data-group=trade]');
  await act('master-card','[data-biz=photo]');
  await check('photo');
  await act('masters');
  await act('masters','[data-group=tech]');
  await act('master-card','[data-biz=netbar]');
  const choice=await page.locator('.modal-card [data-action=site-plan]').first().getAttribute('data-door');
  await act('site-plan');
  assert.equal(await page.locator('.biz-list [data-biz]').first().getAttribute('data-biz'),'netbar');
  await act('build-shop','[data-biz=netbar]');
  assert.equal(await page.evaluate(door=>shopByDoor(door).bizId,choice),'netbar');
  await act('close-modal');
  await press('[data-action=exit-tour]');
  assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),backup);
  await page.close();
  assert.deepEqual(errors,[],width+'px '+JSON.stringify(errors));
  console.log('PASS '+width+'×'+height+' · 首年搭配交稿、读档、1998 试装、改装、连升、批量施工与试玩隔离');
}
(async()=>{
  const browser=await chromium.launch(process.env.XLB_CHROME?{executablePath:process.env.XLB_CHROME}:{channel:'chrome'});
  try{
    // 四种视口各自独立，两两并行。
    for(const pair of [[[1366,900,false],[375,812,true]],[[320,640,true],[768,1024,true]]]) await Promise.all(pair.map(dims=>run(browser,...dims)));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
