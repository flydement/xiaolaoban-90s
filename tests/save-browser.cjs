// 线上单文件：更新前后存档都在，读不出就停手，两个页面不互相覆盖；随身电话与一键走访。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
(async()=>{
  const html=fs.readFileSync(path.resolve(__dirname,'..','index.html')),errors=[];
  assert(!/<script src=/.test(html),'线上页面必须是单文件');
  const server=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(html);});
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch(process.env.XLB_CHROME?{executablePath:process.env.XLB_CHROME}:{channel:'chrome'});
  const open=async(ctx,store)=>{
    const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
    if(store){ await page.route('**/seed',r=>r.fulfill({contentType:'text/html',body:'seed'}));await page.goto(url+'seed');
      await page.evaluate(s=>{for(const k in s) localStorage.setItem(k,s[k]);},store); }
    await page.goto(url);return page;
  };
  const shot=(p,n)=>process.env.XLB_SHOTS?p.screenshot({path:process.env.XLB_SHOTS+'/s_'+n+'.png'}):null;
  const key='xiaolaoban_90s_city_v3',box={viewport:{width:390,height:844},reducedMotion:'reduce'};
  // 做一份走得远的存档。
  let ctx=await browser.newContext(box),page=await open(ctx);
  const far=await page.evaluate(()=>{ closeModal();state.nextRandomDay=1e9;state.cash=9e5;buildShop('d1','xiaomaibu');closeModal();state.day=640;save();return localStorage.getItem(SAVE_KEY); });
  await page.reload();
  assert.equal(await page.evaluate(()=>state.day),640);
  // 同一份存档开两个页面，先开的停下。
  const second=await open(ctx);
  await page.waitForSelector('text=另一个页面在玩这局');await shot(page,'yield');
  assert(await page.evaluate(()=>{const a=localStorage.getItem(SAVE_KEY);state.cash=1;save();return a===localStorage.getItem(SAVE_KEY);}));
  await page.click('[data-action="fresh-page"]');
  await second.waitForSelector('text=另一个页面在玩这局');
  assert.equal(await page.evaluate(()=>state.cash>1&&!saveLocked),true);
  await ctx.close();

  // 旧版本更新时丢的档：正式档是新开局，完整进度还在 broken 里。
  const lost=JSON.parse(far);delete lost.build;
  const fresh={...JSON.parse(far),day:2,shops:[]};delete fresh.build;
  ctx=await browser.newContext(box);page=await open(ctx,{[key]:JSON.stringify(fresh),[key+'_broken']:JSON.stringify(lost)});
  await page.waitForSelector('text=找到一份走得更远的进度');await shot(page,'found');
  await page.click('[data-action="shelf-load"][data-name="broken"]');
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>[state.day,state.shops.length,foundSaves().length]),[640,1,0]);
  await ctx.close();

  // 页面比存档旧、存档全坏：停手，原文一字不动。
  for(const [name,raw,text] of [['stale',far.replace(/"build":\d+/,'"build":99999'),'页面还是旧版本'],['bad','{"day":640,"shops":[','存档没有丢']]){
    ctx=await browser.newContext(box);page=await open(ctx,{[key]:raw});
    await page.waitForSelector('text='+text);await shot(page,name);
    await page.keyboard.press('Escape');
    await page.evaluate(()=>save());
    if(name==='bad'){ await page.click('[data-action="reset-confirm"]');await page.click('[data-action="close-modal"]');await page.waitForSelector('text='+text); }
    await page.click('[data-action="fresh-page"]');
    await page.waitForSelector('text='+text);
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),raw);
    if(name==='bad'){ await page.click('[data-action="reset-confirm"]');await page.click('[data-action="do-reset"]');await page.click('[data-action="start-game"]');
      assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).day,key),0); }
    await ctx.close();
  }
  console.log('PASS 更新、旧缓存、坏档、找回和双开都不丢进度');

  // 文字搬存档。
  ctx=await browser.newContext(box);page=await open(ctx);
  await page.click('[data-action="start-game"]');
  await page.evaluate(()=>openSaves());await page.click('[data-action="save-text"]');
  await page.fill('#pasteText',far);await page.click('[data-action="paste-save"]');
  assert.equal(await page.evaluate(()=>state.day),640);
  // 五代随身电话与一键走访，三种宽度不溢出。
  for(const year of [1992,1995,1999,2003,2010]) for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:844});
    await page.evaluate(y=>{ closeModal();state.day=(y-1992)*360+30;state.cash=5000;for(const n of Object.values(state.npcs)){n.favor=20;n.lastGiftDay=-99;}state.mail={principal0:{status:'new',from:state.day,until:state.day+30}};
      state.ui.tab='npcs';render();openPager(); },year);
    const wide=()=>page.evaluate(()=>{const c=document.querySelector('.modal-card');return c.scrollWidth-c.clientWidth;});
    assert(await wide()<=1,year+' '+width);
    if(width===390) await shot(page,'phone'+year);
    await page.click('.modal-card [data-action="visit"]');
    assert(await wide()<=1,'走访 '+width);
    if(width===390&&year===2003) await shot(page,'visit');
  }
  const cash=await page.evaluate(()=>state.cash+visitPlan().earn-visitPlan().cost);
  await page.click('[data-action="do-visit"]');
  assert.equal(await page.evaluate(()=>state.cash),cash);
  assert.equal(await page.evaluate(()=>visitPlan().gifts.length),0);
  if(process.env.XLB_SHOTS) for(const y of [1992,1995,1999,2003,2010]){
    await page.evaluate(y=>{ closeModal();state.day=(y-1992)*360+60;state.mail={principal0:{status:'new',from:state.day,until:state.day+30}};state.ui.tab='npcs';render();document.querySelector('#tabBody').innerHTML=pagerFace(); },y);
    await page.locator('#tabBody').screenshot({path:process.env.XLB_SHOTS+'/s_face'+y+'.png'});
  }
  console.log('PASS 文字搬存档、五代随身电话、一键送礼回访');
  assert.deepEqual(errors,[]);
  await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1);});
