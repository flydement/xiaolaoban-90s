// 全部扩建门面填满的布局和日结压力检查。使用测试快照，不会改玩家进度。
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
if(process.env.XLB_SNAPSHOTS) require('node:fs').mkdirSync(process.env.XLB_SNAPSHOTS,{recursive:true});
const url=pathToFileURL(path.resolve(__dirname,'..',process.env.XLB_ENTRY||'dev.html')).href;

(async()=>{
  const browser=await chromium.launch(process.env.XLB_CHROME?{executablePath:process.env.XLB_CHROME}:{channel:'chrome'});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'});
    page.on('pageerror',e=>errors.push(e.message));
    await page.context().setOffline(true);
    await page.goto(url);
    const stats=await page.evaluate(()=>{
      closeModal();
      state=newState();
      Object.assign(state,{level:10,cash:1e9,day:2820,nextRandomDay:5000,monument:3,flags:{schoolMoved:true,officeBuilt:true},
        buildingIds:['office','home','office','police']});
      for(const id of STREET_IDS){
        if(!state.streets[id]) openStreet(id);
        const st=state.streets[id];
        st.expanded=true;st.belt=true;st.third=true;st.south=3;
        if(VILLAGES[id]) st.village={stage:'done',plan:0,paid:0,day:state.day};
        for(const slot of Object.keys(streetLayout(id).slots)){
          const key=slotBuilding(id,slot);
          st.facilities[slot]={building:key,level:3,paid:7800};
          st.works[slot]={building:key,index:1,level:3,paid:2500};
          renovate(id,slot,'neon');
        }
        for(const d of streetLayout(id).doors){
          const pool=Object.values(BIZ).filter(b=>b.size===d.size);
          const b=d.size==='small'&&d.number%3===0?BIZ.clock:pool[(7*d.number+1)%pool.length];
          const s=businessPlan(d,b).shop;
          Object.assign(s,{hard:5,equip:5,tracks:[6,6],id:state.nextShopId++,
            staff:Array.from({length:SIZE_TYPES[d.size].slots},()=>makeGenericStaff(b.special||'店员')),
            fitouts:[{active:1,owned:[0,1]},{active:0,owned:[0]}]});
          state.shops.push(s);
          renovate(id,s.id,d.number%2?'neon':'glass');
        }
      }
      state.masters=readMasters(state);
      selectStreet('plaza');
      render();
      const baseline=state.shops.map(s=>forecast(s).profit);
      const start=performance.now();
      for(let i=0;i<30;i++) advanceDay();
      const daily=(performance.now()-start)/30;
      const matched=state.shops.every((s,i)=>s.lastProfit===baseline[i]);
      const reloaded=load();
      const before=performance.now();
      state=reloaded;
      render();
      const paint=performance.now()-before;
      document.getElementById('toasts').replaceChildren();
      const t=performance.now();
      openLookBatch('all','brick');
      const batch=performance.now()-t;
      closeModal();
      return {n:state.shops.length,masters:state.shops.filter(dualMaster).length,matched,
        saveKB:Math.ceil(JSON.stringify(state).length/1024),daily:+daily.toFixed(1),paint:+paint.toFixed(1),batch:+batch.toFixed(1)};
    });
    console.log('全城满铺',JSON.stringify(stats));
    assert.equal(stats.n,722);assert.equal(stats.masters,722);assert(stats.matched);
    for(const [width,height] of [[1440,900],[1280,720],[960,720],[844,390],[667,375],[640,800],[768,1024],[390,844],[375,812],[320,640]]){
      await page.setViewportSize({width,height});
      const issues=await page.evaluate(()=>{
        const bad=[];
        for(const id of STREET_IDS){
          selectStreet(id);render();
          for(const tile of document.querySelectorAll('#mapGrid .trading,#mapGrid .district')){
            const svg=tile.querySelector('svg.shop-scene,svg.block-scene'),r=svg?.getBoundingClientRect();
            if(!r || r.width<20 || r.height<9 || svg.children.length<2) bad.push([id,'门头图案不可见',tile.dataset.shopBiz||tile.dataset.building,r?.height]);
          }
          for(const selector of ['html','#mapHead','.hud-cell','.street-tab','.tab-body','#mapGrid button']){
            for(const e of document.querySelectorAll(selector)){
              const r=e.getBoundingClientRect();
              if(!r.width)continue;
              const extra=e.scrollWidth-e.clientWidth,dy=e.scrollHeight-e.clientHeight;
              if(extra>2 || (selector.includes('button') && (r.width<38||r.height<38||dy>2))){
                bad.push([id,e.innerText.slice(0,16).replaceAll('\n',' '),Math.round(r.width),extra,dy]);
              }
            }
          }
        }
        return bad;
      });
      if(issues.length) errors.push([width,issues.length,...issues.slice(0,3)]);
      if(process.env.XLB_SNAPSHOTS && [375,1280,1440].includes(width)) await page.screenshot({path:path.join(process.env.XLB_SNAPSHOTS,'capacity-'+width+'.png')});
    }
    await page.setViewportSize({width:320,height:640});
    const construction=await page.evaluate(()=>{
      selectStreet('wutong');
      state.buildingIds=['home','office','police'];
      state.plot={name:'学校旧址',next:'office',daysLeft:12};
      const store=streetShops()[0];
      store.staff=[];
      render();
      const works=document.querySelector('.construction svg')?.getBoundingClientRect();
      const warning=document.querySelector('#mapGrid [data-id="'+store.id+'"] .attention');
      return {art:works?.height??0,warning:getComputedStyle(warning,'::before').content, visible:warning.getBoundingClientRect().height>0,text:warning.textContent,
        facade:warning.parentElement.querySelector('.shop-scene').getBoundingClientRect().height};
    });
    assert(construction.art>=9 && construction.facade>=9);
    assert(construction.visible && (construction.warning==='"!"'||construction.text.startsWith('缺')));
    if(errors.length)console.log('超出布局区域',JSON.stringify(errors));
    assert.deepEqual(errors,[]);
    console.log('PASS 722 家双满店铺、整月预估与实收、读档、10 种视口 × 7 张扩建地图、在营及施工图案均可见');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
