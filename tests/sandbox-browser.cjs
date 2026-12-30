const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve(__dirname,'..',process.env.XLB_ENTRY||'dev.html')).href;
async function run(browser,touch){
  const page=await browser.newPage({isMobile:touch,hasTouch:touch,reducedMotion:'reduce',
    viewport:touch?{width:320,height:740}:{width:1366,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  const press=async sel=>{
    const l=page.locator(sel).first();
    if(touch)await l.tap({timeout:10000});else await l.click({timeout:10000});
  };
  const modal=(a,attrs='')=>press('.modal-card [data-action="'+a+'"]'+attrs);
  const sandbox=mode=>modal('sandbox-act','[data-mode="'+mode+'"]');
  const checkArt=()=>page.evaluate(()=>{
    const qs=['.street-car svg','.commuter-bike svg','.delivery-bike svg','.walker svg'];
    return qs.every(sel=>Array.from(document.querySelectorAll(sel)).some(e=>{
      const box=e.getBoundingClientRect(),stage=document.querySelector('.map-stage').getBoundingClientRect();
      return box.width>2 && box.right>stage.left && box.left<stage.right && box.bottom>stage.top && box.top<stage.bottom;
    }));
  });
  await page.context().setOffline(true);await page.goto(url);
  assert(await checkArt());
  await modal('start-game');
  await press('#mapGrid [data-door=d1]');await modal('build-shop','[data-biz=xiaomaibu]');await modal('close-modal');
  await press('[data-speed="0"]');
  await press('[data-action=next-vacancy]');
  assert(await page.evaluate(()=>document.activeElement.matches('.vacant:not(.locked)')));
  await press('[data-tab=help]');
  const saved=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
  await press('#tabBody [data-action=sandbox-entry]');
  await modal('start-sandbox','[data-mode=copy]');
  assert.equal(await page.evaluate(()=>state.shops.length),1);
  await sandbox('snapshot');
  await sandbox('level');assert.equal(await page.evaluate(()=>state.level),10);
  await sandbox('roads');assert.equal(await page.evaluate(()=>streetKeys().length),7);
  await sandbox('max-all');assert(await page.evaluate(()=>dualMaster(state.shops[0])));
  await sandbox('restore');assert.equal(await page.evaluate(()=>state.level),1);
  await modal('exit-tour');
  assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),saved);
  await press('[data-tab=help]');await press('#tabBody [data-action=sandbox-entry]');
  await modal('start-sandbox','[data-mode=blank]');
  await sandbox('stress');
  assert(await page.evaluate(()=>state.shops.length===722&&state.shops.every(dualMaster)));
  await modal('sandbox-step','[data-day="7"]');
  assert.equal(await page.evaluate(()=>state.day),2287);
  await modal('close-modal');
  assert(await checkArt());
  assert(await page.locator('.street-car').count()>=2);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  assert.equal(await page.locator('#mapGrid .belt-plot').count(),await page.evaluate(()=>Object.keys(STREET_BELTS[activeStreet()].blocks).length+Object.keys(STREET_THIRDS[activeStreet()].blocks).length+STREET_SOUTH[activeStreet()].reduce((n,p)=>n+Object.keys(p.blocks).length,0)));
  await page.reload();
  assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),saved);
  assert.equal(await page.evaluate(()=>tourReturn),null);
  assert.equal(await page.evaluate(()=>state.shops.length),1);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS '+(touch?'320px 触屏':'桌面')+' · 沙盒复制、满级/满铺、检查点、道路车流与正式档隔离');
}
(async()=>{
  const b=await chromium.launch(process.env.XLB_CHROME?{executablePath:process.env.XLB_CHROME}:{channel:'chrome'});
  try{await run(b,false);await run(b,true);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
