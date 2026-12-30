// 局部更新、存档柜和主线的浏览器回归。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch(process.env.XLB_CHROME?{executablePath:process.env.XLB_CHROME}:{channel:'chrome'});
  const url=pathToFileURL(path.resolve(__dirname,'..',process.env.XLB_ENTRY||'dev.html')).href;
  const context=await browser.newContext({viewport:{width:1280,height:860}});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  await page.evaluate(()=>{ closeModal();state.nextRandomDay=99999;buildShop('d1','xiaomaibu');closeModal();state.paused=true;render(); });

  // 按下与松开之间过了一天，点击照样算数。
  const door=page.locator('#mapGrid [data-action="open-shop"]').first();
  const box=await door.boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.evaluate(()=>{state.shops[0].prosperity+=7;advanceDay();render();});
  await page.mouse.up();
  assert(await page.evaluate(()=>modalOpen),'跨日点击丢失');
  await page.evaluate(()=>{closeModal();render();});
  // 键盘焦点和侧栏滚动不因跨日丢失。
  const kept=await page.evaluate(()=>{
    const button=document.querySelector('#tabBody [data-action="calendar"]');
    button.focus();
    const body=document.getElementById('tabBody'),top=body.scrollTop;
    for(let i=0;i<5;i++){advanceDay();if(modalOpen)closeModal();render();}
    return document.activeElement===button && button.isConnected && body.scrollTop===top;
  });
  assert(kept,'焦点或滚动丢失');
  // 日子走着时只画看得见的：看得见的格子跟当天一致，滚过去的也会补上；屏幕外的行人收起来。
  await page.evaluate(()=>{ window.kept=state;startTour();selectStreet('wutong');state.nextRandomDay=1e9;render(); });
  const lagging=()=>page.evaluate(async()=>{
    const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const pane=document.querySelector('.map-scroll'),out=[];
    for(const [x,y] of [[0,0],[9999,9999],[0,9999]]){
      for(let i=0;i<2;i++){ advanceDay();if(modalOpen)closeModal();pendingEvent=null;renderDay(); }
      pane.scrollTo(x,y);for(let i=0;i<14;i++) await wait();
      const frame=pane.getBoundingClientRect(),grid=document.getElementById('mapGrid'),view=[...mapView()];
      mapTiles().forEach((t,i)=>{ if(!inView([view[0]+2,view[1]+2,view[2]-2,view[3]-2],t.at)) return;const box=document.createElement('template');box.innerHTML=frozen(t.html);if(!grid.children[i].isEqualNode(box.content.firstElementChild)) out.push(i); });
      for(const w of document.querySelectorAll('#peopleLayer .off')) if(getComputedStyle(w).display!=='none') out.push('off');
    }
    return out;
  });
  assert.deepEqual(await lagging(),[]);
  assert(await page.evaluate(()=>document.querySelectorAll('#peopleLayer>:not(.off)').length>0&&document.querySelectorAll('#peopleLayer>.off').length>0));
  await page.evaluate(()=>{ endTour();if(modalOpen)closeModal();render(); });
  // 任意状态下，局部更新的结果和整块重画一致。
  const odd=await page.evaluate(()=>{
    const bad=[];
    const same=note=>{
      for(const [id,html] of [['hud',headerHTML],['desk',deskHTML],['mapHead',mapHeadHTML],['mapGrid',mapGridHTML],['sideTabs',sideTabsHTML],['tabBody',tabBodyHTML]]){
        const box=document.createElement(document.getElementById(id).nodeName);box.innerHTML=html();
        const mine=document.getElementById(id).cloneNode(true);
        mine.querySelector('#view-window')?.removeAttribute('style'); // 小地图取景框由滚动位置决定
        if(mine.innerHTML!==box.innerHTML && !patchedAlike(mine,box)) bad.push(note+':'+id);
      }
    };
    const patchedAlike=(a,b)=>{
      if(a.childNodes.length!==b.childNodes.length) return false;
      return [...a.childNodes].every((n,i)=>n.isEqualNode(b.childNodes[i]));
    };
    startTour();
    for(const id of streetKeys()) for(const tab of Object.keys(TABS)){
      selectStreet(id);state.ui.tab=tab;render();same(id+tab);
    }
    for(let i=0;i<20;i++){advanceDay();if(modalOpen)closeModal();render();same('day'+i);}
    endTour();if(modalOpen)closeModal();render();same('back');
    return bad;
  });
  assert.deepEqual(odd,[]);
  console.log('PASS 跨日点击、焦点、滚动保留，局部更新与整块重画一致');

  // 主线：从首屏卡片走完第一章。
  await page.evaluate(()=>{state.ui.tab='home';while(!state.mail.principal0) advanceDay();render();});
  await page.click('.story-card');
  await page.click('[data-action="story-talk"]');
  await page.click('[data-action="story-talked"]');
  await page.click('.story-task [data-action="person"]');
  await page.click('[data-key="principal0"][data-choice="take"]');
  await page.click('[data-key="principal0"][data-choice="complete"]');
  await page.evaluate(()=>{closeModal();render();});
  assert((await page.textContent('.story-card')).includes('可以收尾了'));
  await page.click('.story-card');
  await page.click('[data-action="story-end"]');
  await page.click('[data-choice="pick1"]');
  assert.equal(await page.evaluate(()=>currentChapter()),2);
  assert((await page.textContent('.modal-card')).includes('三分钟的站台'));
  await page.evaluate(()=>{closeModal();render();});
  console.log('PASS 主线首屏卡片、见面、委托、收尾与下一章');

  // 存档柜：存入、重开、换回来；坏档刷新后有提示。
  await page.click('[data-tab="help"]');
  await page.click('[data-action="saves"]');
  await page.click('[data-action="shelf-save"][data-name="slot2"]');
  assert.equal(await page.locator('[data-action="shelf-load"][data-name="slot2"]').count(),1);
  await page.keyboard.press('Escape');
  const day=await page.evaluate(()=>state.day);
  await page.click('[data-action="reset-confirm"]');
  await page.click('[data-action="do-reset"]');
  await page.click('[data-action="start-game"]');
  assert.equal(await page.evaluate(()=>state.day),0);
  await page.click('[data-tab="help"]');
  await page.click('[data-action="saves"]');
  await page.click('[data-action="shelf-load"][data-name="undo"]');
  assert.equal(await page.evaluate(()=>state.day),day);
  await page.evaluate(()=>localStorage.setItem(SAVE_KEY,'{坏'));
  await page.reload();
  assert(await page.evaluate(()=>localStorage.getItem(shelfKey('broken'))==='{坏'));
  await page.waitForSelector('text=存档没有丢');
  assert.equal(await page.evaluate(()=>{save();return localStorage.getItem(SAVE_KEY);}),'{坏');
  await page.click('[data-action="shelf-load"][data-name="undo"]');
  assert.equal(await page.evaluate(()=>saveLocked),false);
  console.log('PASS 存档柜、重开可撤销与坏档提示');

  for(const [width,height] of [[320,640],[390,844],[844,390]]){
    await page.setViewportSize({width,height});
    const wide=await page.evaluate(()=>{
      const bad=[];
      if(modalOpen) closeModal();
      startTour();
      for(const [name,open] of [['主线',()=>openStory()],['旧章',()=>openStory(3)],['变迁录',openChanges],['公示',()=>presentSite('wharf','A')],['结局',()=>{state.monument=3;openMonument();}]]){
        open();
        const card=document.querySelector('.modal-card');
        if(card.scrollWidth>card.clientWidth+1) bad.push(name);
        for(const b of card.querySelectorAll('button')) if(b.getBoundingClientRect().height<32) bad.push(name+b.textContent);
        closeModal();
      }
      endTour();if(modalOpen)closeModal();
      openSaves();
      const card=document.querySelector('.modal-card');
      if(card.scrollWidth>card.clientWidth+1) bad.push('存档柜');
      closeModal();
      return bad;
    });
    assert.deepEqual(wide,[],width+'px');
  }
  console.log('PASS 手机与横屏下主线、变迁录、公示、结局、存档柜不溢出');
  assert.deepEqual(errors,[]);
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
