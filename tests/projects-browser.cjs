// 正常开局走两家店、报名、重载、挂历、快进、领奖；仅测试浏览器自己的存档。
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve(__dirname,'..',process.env.XLB_ENTRY||'index.html')).href;
(async()=>{
  const browser=await chromium.launch(process.env.XLB_CHROME?{executablePath:process.env.XLB_CHROME}:{channel:'chrome'});
  try{
    for(const [width,height,touch] of [[1366,900,false],[320,640,true]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(/^https?:/.test(r.url())) errors.push(r.url());});
      page.setDefaultTimeout(5500);
      await page.context().setOffline(true);await page.goto(url);
      const press=selector=>touch?page.locator(selector).first().tap():page.locator(selector).first().click();
      const act=(name,attrs='')=>press('.modal-card [data-action="'+name+'"]'+attrs);
      await act('start-game');
      await press('#mapGrid [data-door="d1"]');await act('build-shop','[data-biz="wenjudian"]');await act('close-modal');
      await press('[data-speed="0"]');
      await press('#mapGrid [data-door="d3"]');await act('build-shop','[data-biz="zaodiantan"]');await act('close-modal');
      await press('.project-shortcut');
      await act('projects','[data-index="0"]');
      assert.match(await page.locator('.project-card').first().innerText(),/确认扣除启动费/);
      assert(await page.evaluate(()=>Array.from(document.querySelectorAll('.modal-card,.project-card,.project-card li')).every(e=>e.scrollWidth<=e.clientWidth+2)));
      const cash=await page.evaluate(()=>state.cash);
      await act('project-start');
      assert.equal(await page.evaluate(()=>state.cash),cash-900);
      assert.match(await page.locator('.project-card').first().innerText(),/当前组合达标/);
      await page.reload();await press('.project-shortcut');
      assert(await page.evaluate(()=>agenda(state.day,state.day+30).some(e=>e.tag==='企划')));
      await act('project-until');
      await press('.project-shortcut');
      assert.match(await page.locator('.project-card').first().innerText(),/已结项/);
      assert.equal(await page.evaluate(()=>state.projectResults.wutong[0].earned),10);
      assert(!await page.locator('.project-card').first().locator('[data-index="0"]').count());
      await act('close-modal');
      await press('[data-tab="help"]');
      const saved=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
      await press('#tabBody [data-action="tour"]');
      assert.equal(await page.evaluate(()=>Object.keys(state.projectResults).length),0);
      await press('.project-shortcut');
      assert.match(await page.locator('.project-list').innerText(),/轮渡散场后/);
      await act('close-modal');await press('[data-tab="help"]');
      await press('#tabBody [data-action="exit-tour"]');
      assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),saved);
      assert.deepEqual(errors,[]);
      console.log('PASS 商圈企划真实入口、确认、读档、快进、一次奖励和试玩隔离 · '+width+'×'+height);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
