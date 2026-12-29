// 针对扩建入口、实际触屏操作与单文件版的可选回归测试。
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve(__dirname,'..',process.env.XLB_ENTRY||'index.html')).href;
(async()=>{
  const browser=await chromium.launch(process.env.XLB_CHROME?{executablePath:process.env.XLB_CHROME}:{channel:'chrome'});
  try{
    for(const isMobile of [false,true]){
      const page=await browser.newPage({isMobile,hasTouch:isMobile,viewport:isMobile?{width:375,height:812}:{width:1366,height:900}});
      await page.context().setOffline(true);
      const errors=[]; page.on('pageerror',e=>errors.push(e.message));
      const touch=async sel=>{ const button=page.locator(sel).first(); if(isMobile) await button.tap(); else await button.click(); };
      const action=(key,where='')=>touch(where+' [data-action="'+key+'"]');
      await page.goto(url);
      await action('tour','.modal-card');
      await page.evaluate(()=>{state.paused=true;render()});
      assert.equal(await page.locator('#mapGrid .raw-land').count(),4);
      await action('street-expansion','.map-head');
      assert.match(await page.locator('.modal-card').innerText(),/江堤夜市/);
      const before=await page.evaluate(()=>state.cash);
      await action('do-expand','.modal-card');
      assert.equal(await page.evaluate(()=>state.cash),before-225000);
      assert.equal(await page.locator('#mapGrid .raw-land').count(),2);
      const seen=selector=>page.evaluate(sel=>{
        const a=document.querySelector(sel).getBoundingClientRect(),b=document.querySelector('.map-scroll').getBoundingClientRect();
        const x=a.x+a.width/2,y=a.y+a.height/2;
        return x>b.left&&x<b.right&&y>b.top&&y<b.bottom;
      },selector);
      assert(await seen('#mapGrid [data-slot="X"]'),'扩建后视野落在新街坊');
      if(!isMobile){
        // 鼠标拖图：视野跟着走，松手不会误开门面。
        const box=await page.locator('#mapGrid [data-slot="X"]').boundingBox(),at=()=>page.evaluate(()=>document.querySelector('.map-scroll').scrollLeft);
        const from=await at();
        await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
        await page.mouse.move(box.x+box.width/2+150,box.y+box.height/2,{steps:5});await page.mouse.up();
        assert.equal(await at(),Math.max(0,from-150));
        assert.equal(await page.locator('.modal-card').count(),0);
        const mini=await page.locator('#map-nav .pan-view').boundingBox();
        await page.mouse.click(mini.x+mini.width-4,mini.y+mini.height/2);
        assert(await at()>from-150);
      }
      if(isMobile){
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page must not overflow horizontally');
      }
      if(isMobile){
        await touch('#map-nav [data-slot="Y"]');
        assert(await seen('#mapGrid [data-slot="Y"]'));
        await touch('#mapGrid [data-slot="Y"]');
        assert.match(await page.locator('.modal-card').innerText(),/滨江步道/);
        await action('look','.modal-card');
        await touch('.style-tile[data-style=neon]');
        await action('do-look','.modal-card');
        await action('focus-property','.modal-card');
        assert.equal(await page.locator('#mapGrid [data-slot="Y"]').getAttribute('data-style'),'neon');
        assert(await page.evaluate(()=>document.activeElement.dataset.slot==='Y'));
        await touch('#map-nav [data-slot="D"]');
        assert(await seen('#mapGrid [data-slot="D"]'));
      }
      const landmark='#mapGrid [data-slot="X"]';
      await touch(landmark);
      assert.match(await page.locator('.modal-card').innerText(),/江鲜早市/);
      await action('facility','.modal-card');
      await action('do-facility','.modal-card');
      assert.match(await page.locator('.modal-card').innerText(),/修缮 · Lv.1/);
      await action('close-modal','.modal-card');
      await page.evaluate(()=>{presentCrisis('highwater');});
      assert.match(await page.locator('.modal-card').innerText(),/江水漫过台阶/);
      await touch('.modal-card [data-choice="adapt"]');
      assert(await page.evaluate(()=>state.effects.some(e=>e.street==='wharf'&&e.mult<1)));
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('PASS 真实 Chromium · 桌面与 375px 触屏扩建、移动定位、设施升级与突发事件');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
