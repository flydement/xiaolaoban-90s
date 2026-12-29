import {test} from './harness.mjs';

test(function legacyDualTracks(){
  state=newState();state.cash=1e8;
  buildShop('d1','wenjudian');closeModal();
  const sh=state.shops[0];
  sh.equip=sh.hard=2;
  sh.tracks=[5,1];
  delete sh.fitouts;
  delete state.streets.wutong.looks;
  delete state.awards;
  save();
  state=load();
  const s=findShop(1);
  assert.deepEqual(s.tracks,[5,1]);
  assert.deepEqual(state.streets.wutong.looks,{});
  assert.equal(storeStyle(s),'original');
  assert.deepEqual(s.fitouts.map(t=>t.active),[-1,-1]);
  const p=routeBundle(s,1),cash=state.cash;
  assert.equal(p.names.length,5);
  assert.equal(p.rank,6);
  assert(!investBundle(1,1,6,p.cost-1));
  assert(!investBundle(1,1,5,p.cost));
  assert(!investBundle(1,-1,6,p.cost));
  assert.equal(state.cash,cash);
  assert(investBundle(1,1,6,p.cost));
  assert.equal(cash-state.cash,p.cost);
  assert(!investBundle(1,1,6,p.cost));
  assert(investRoute(1,0));
  assert(isFlagship(s));
  assert.equal(cityProgress().flagships,1);
  assert.equal(goalProgress(['flag','all',1]).met,true);
  save();state=load();
  assert.deepEqual(findShop(1).tracks,[6,6]);
  const damaged=JSON.parse(JSON.stringify(state));
  const store=damaged.shops[0];
  store.tracks=[9,999];
  store.hard=10;store.equip=20;
  store.fitouts=[{owned:[2,2,10],active:2},{owned:[4],active:4}];
  store.facade={style:'neon',day:0,paid:12};
  damaged.streets.wutong.looks.A={building:'office',style:'brick',day:0};
  damaged.awards['1992']={day:0,grade:2,street:'wutong',style:'glass',reward:'cash',biz:'noodle',building:'home'};
  const clean=normalizeState(damaged);
  assert.deepEqual(clean.shops[0].tracks,[6,6]);
  assert.equal(clean.shops[0].hard,5);
  assert.equal(clean.shops[0].equip,5);
  assert.deepEqual(clean.shops[0].fitouts,[{owned:[2],active:2},{owned:[],active:-1}]);
  assert.equal(clean.shops[0].facade,null);
  assert.deepEqual(clean.streets.wutong.looks,{});
  assert.deepEqual(clean.awards,{});
  console.log('PASS 旧 5+1 存档当日连升、二次扣款保护、6+6 继承和失效字段清理');
});

test(function shopRefit(){
  state=newState();state.cash=1e9;state.level=10;
  buildShop('d1','xiaomaibu');closeModal();
  const s=findShop(1);
  assert(!installFit(s.id,0,0));assert(!installFit(s.id,1,0));
  let cash=state.cash;
  for(let i=1;i<=5;i++){
    const before=storefront(s);
    cash-=hardCostOf(s,i);
    upgradeHard(1);closeModal();
    assert.notEqual(storefront(s),before);
    assert.equal(s.hard,i);
    assert.equal(cash,state.cash);
    const mid=storefront(s);
    cash-=equipCostOf(s,i);
    upgradeEquip(1);closeModal();
    assert.notEqual(storefront(s),mid);
    assert.equal(s.equip,i);
    assert.equal(cash,state.cash);
    assert.equal(fitOption(s,0,0).power,[0,10,10,15,15,20][i]);
    assert.equal(fitOption(s,1,0).power,[0,12,12,18,18,24][i]);
  }
  upgradeHard(1);upgradeEquip(1);
  assert.equal(cash,state.cash);
  assert(!installFit(1,9,0));assert(!installFit(1,0,3));
  const before=forecast(s);
  assert(installFit(1,0,0));
  assert.equal(forecast(s).profit,before.profit);
  s.priceMode='value';
  assert.equal(dayQuote(s).fit,20);
  const planned=fitPlan(s,1,0);
  const after=forecast(planned.projected);
  assert(after.stock<forecast(s).stock);
  cash=state.cash;
  assert(installFit(1,1,0));
  assert.equal(cash-state.cash,planned.cost);
  assert.deepEqual(forecast(s),after);
  assert(!installFit(1,1,0));
  assert(installFit(1,1,2));
  cash=state.cash;
  assert(installFit(1,1,0));
  assert.equal(cash,state.cash);
  assert.deepEqual(forecast(s),after);
  const names=new Set();
  assert(openStreet('station'));
  for(const b of Object.values(BIZ)){
    const door=STREETS.station.doors.find(d=>d.size===b.size);
    const shop=businessPlan(door,b).shop;
    shop.hard=shop.equip=5;
    for(const slot of [0,1]){
      const levels=Array.from({length:6},(_,i)=>facilityName(shop,slot?'equip':'hard',i));
      assert(levels.every(Boolean));assert.equal(new Set(levels).size,6);
      for(const option of [0,1,2]){
        const p=fitPlan(shop,slot,option);
        assert(!p.reason);assert(p.cost>0);
        names.add(p.item.name);
        assert(Number.isFinite(forecast(p.projected).profit));
      }
    }
  }
  assert.equal(names.size,300);
  assert(renovate('wutong',1,'brick'));
  save();state=load();
  const loaded=findShop(1);
  assert.deepEqual(loaded.fitouts[1],{active:0,owned:[0,2]});
  assert.equal(loaded.hard,5);assert.equal(loaded.equip,5);
  const f=forecast(loaded);
  for(let i=0;i<30;i++){advanceDay();if(pendingEvent)resolveEvent(pendingEvent.choices[0].choice);}
  assert.equal(loaded.lastProfit,f.profit);
  changeBusiness('d1','xiuxiu',true);closeModal();
  assert.equal(storeStyle(loaded),'brick');
  assert.equal(loaded.hard,5);
  assert.equal(loaded.equip,0);
  assert.equal(fitModifiers(loaded).length,0);
  assert(loaded.fitouts.every(v=>!v.owned.length));
  assert(isFinite(demolitionRefund(loaded)));
  demolishShop(1);
  buildShop('d1','wenjudian');closeModal();
  assert.equal(storeStyle(shopByDoor('d1')),'original');
  console.log('PASS 两类设施均升 5 级、50 种生意的 300 件改装、付费启用与免费换回、月结、拆店和转行');
});

test(function allArtwork(){
  state=newState();state.day=2820;
  assert.equal(currentStyles().length,10);
  for(const [key,f] of Object.entries(FACADES)){
    const day=Math.max(0,(f.year-1992)*360-60);
    assert(facadeAvailable(key,day));
    if(day) assert(!facadeAvailable(key,day-1));
    if(key!=='original') assert(Array.from({length:360},(_,i)=>facadeRate(key,day+i)).some(x=>x>0));
  }
  for(const key of Object.keys(BUILDINGS)){
    const images=new Set();
    for(const style of facadeKeys){
      for(let level=0;level<=3;level++){
        const svg=publicPortrait(key,style,level);
        assert(!/undefined|NaN|Infinity/.test(svg),key+' '+style);
        images.add(svg);
      }
    }
    assert.equal(images.size,facadeKeys.length*4,key);
  }
  for(const bizId of Object.keys(BIZ)){
    const images=facadeKeys.map(style=>storefront({bizId,hard:5,equip:5,tracks:[6,6]},style));
    assert(images.every(s=>!/(undefined|NaN)/.test(s)),bizId);
    assert.equal(new Set(images).size,11,bizId);
  }
  console.log('PASS 10 款年度图纸和原装外观，36 种固定建筑 × 4 档设施、50 种店铺全部绘制且有区别');
});

test(function renewalAccounting(){
  state=newState();state.cash=1e8;state.level=10;
  buildShop('d1','wenjudian');closeModal();
  buildShop('d3','xiaomaibu');closeModal();
  assert(openStreet('station'));selectStreet('station');
  buildShop('station-1','wenjudian');closeModal();
  const away=forecast(shopByDoor('station-1'));
  const id='wutong',s=shopByDoor('d1');
  const streetNet=()=>streetShops(id).reduce((sum,x)=>sum+forecast(x).profit,0);
  const oldMap=mapBuildingHTML('A');
  const prev=streetNet(),traffic=dailyTraffic(id,'A');
  const school=renewalTarget(id,'A'),first=renewalPlan(school,'brick');
  assert(first.subsidy && first.cost>0);
  assert(!renovate(id,'A','neon'));assert(!renovate(id,'Y','brick'));assert(!renovate(id,3,'brick'));
  assert(!renovate(id,'A','__proto__'));
  const raw=JSON.stringify(state);
  const estimate=renewalEstimate(id,[first]);
  assert.equal(JSON.stringify(state),raw);
  assert(estimate.profit>0);
  assert(renovate(id,'A','brick'));
  assert(!renovate(id,'A','brick'));
  assert.equal(streetNet()-prev,estimate.profit);
  assert(dailyTraffic(id,'A')>traffic);
  assert.equal(mapBuildingHTML('A'),oldMap);
  assert.deepEqual(forecast(shopByDoor('station-1')),away);
  assert(!renewalPlan(renewalTarget(id,'A'),'jade').subsidy);
  assert(renovate(id,1,'brick'));
  assert.equal(quoteContext(s).match,4);
  assert.equal(dayQuote(s).facade,5);
  assert(renovate(id,'D','jade'));
  assert.equal(patrolChance(id,'D',0),40);
  assert.equal(patrolChance(id,'D',1),48);
  assert.equal(dailyTraffic(id,'D'),0);
  const batch=renewalBatch(id,'all','jade');
  const est=renewalEstimate(id,batch.plans),profit=streetNet();
  const cash=state.cash;
  state.cash=batch.cost-1;
  const snap=JSON.stringify(state);
  assert(!renovateGroup(id,'all','jade',batch.cost));
  assert.equal(JSON.stringify(state),snap);
  state.cash=cash;
  assert(!renovateGroup(id,'all','jade',batch.cost+10));
  assert(renovateGroup(id,'all','jade',batch.cost));
  assert.equal(state.cash,cash-batch.cost);
  assert.equal(streetNet(),profit+est.profit);
  assert.equal(est.matches,2);
  assert(!renovateGroup(id,'all','jade',0));
  assert.equal(dayQuote(s,0).facade,0);
  assert.equal(dayQuote(s,1).facade,8);
  assert.equal(quoteContext(s).match,4);
  const schoolValue=state.streets[id].looks.A.paid;
  selectStreet(id);
  assert(upgradeFacility(id,'A'));assert(investWork(id,'A',1));
  const site=state.streets[id];
  const refund=[schoolValue,site.works.A.paid,site.facilities.A.paid].reduce((n,v)=>n+Math.round(v*.5),0);
  state.day=MOVE_DAY;
  const old=state.cash;
  checkScheduled();
  assert.equal(state.cash-old,refund);
  assert.equal(quoteContext(s).match,0);
  assert(!renewalTarget(id,'A'));
  assert(!renovate(id,'A','jade'));
  assert(!site.looks.A && !site.facilities.A && !site.works.A);
  resolveEvent('ok');
  for(let i=0;i<OFFICE_DELAY;i++){state.day++;checkScheduled();}
  resolveEvent('ok');
  assert.equal(slotBuilding(id,'A'),'office');
  assert.equal(publicStyle(id,'A'),'original');
  assert.equal(publicStyle(id,'C'),'jade');
  assert(renovate(id,'A','brick'));
  const p=renewalPlan(renewalTarget(id,'A'),'jade');
  state.day=299;assert(!renovate(id,'A','stripe'));
  state.day=300;assert(renovate(id,1,'stripe'));
  const newYear=renewalPlan(renewalTarget(id,'A'),'jade');
  assert(newYear.subsidy && newYear.cost<p.cost);
  save();state=load();
  assert.equal(publicStyle(id,'C'),'jade');
  assert.equal(publicStyle(id,'A'),'brick');
  assert.equal(storeStyle(findShop(1)),'stripe');
  assert.equal(quoteContext(findShop(1)).match,0);
  console.log('PASS 逐栋和批量翻新、客流与巡逻、跨街隔离、整笔扣款、跨年折扣、搬迁退款与同名楼独立存档');
});

test(function availableFixtures(){
  state=newState();state.day=2820;state.cash=1e9;state.level=10;
  for(const id of STREET_IDS){
    if(!state.streets[id]) openStreet(id);
    state.streets[id].expanded=true;
    for(const slot of Object.keys(streetLayout(id).slots)) assert(renovate(id,slot,'brick'));
  }
  const unreachable=[];
  for(const [id,options] of Object.entries(FITOUTS)){
    const b=BIZ[id];
    assert.equal(options.flat().length,6);
    assert.equal(new Set(options.flat().map(x=>x[1])).size,6);
    for(const [name,key] of options.flat()){
      assert(FIT_RULES[key]&&name);
      if(key==='stock') continue;
      let hit=false;
      for(const door of Object.values(DOOR_INDEX).filter(d=>d.size===b.size)){
        const s={doorId:door.id,bizId:id,size:b.size,priceMode:key==='value'?'value':'premium',hard:5,equip:5,
          facade:{style:'brick'},tracks:[6,6],staff:Array.from({length:SIZE_TYPES[b.size].slots},()=>({role:b.special||'店员',service:95}))};
        const partner=RECIPES[id][0].partner;
        const pd=streetLayout(door.street).doors.find(d=>d.size===BIZ[partner].size && d.id!==door.id);
        const other=Object.values(DOOR_INDEX).find(d=>d.size===b.size && d.street!==door.street);
        const shops=[s,{...s,doorId:other.id},...(pd?[{...s,bizId:partner,doorId:pd.id,tracks:[0,0]}]:[])];
        const ctx=quoteContext(s,shopBuildings(s),shops);
        const f=FIT_RULES[key][2];
        hit=[2820,2821,2824,2829,2834,2880,3000].some(d=>f(s,d,ctx,key==='radio'?1.2:1));
        if(hit) break;
      }
      if(!hit) unreachable.push([id,name,key]);
    }
  }
  assert.deepEqual(unreachable,[]);
  selectStreet('wutong');
  buildShop('d5','karaoke');closeModal();
  const store=shopByDoor('d5');
  store.equip=3;
  const radioIndex=FITOUTS.karaoke[1].findIndex(([,key])=>key==='radio');
  assert(installFit(store.id,1,radioIndex));
  const before=forecast(store),radio=radioPlan('wutong',2);
  assert(buyRadio('wutong',2));
  assert.equal(forecast(store).profit-before.profit-radio.cost,radio.net);
  assert(dayQuote(store).fit>0);assert.equal(dayQuote(store,state.day+14).fit,0);
  console.log('PASS 300 种改装均有可触发的经营环境，电台联动与广告净利试算一致');
});

test(function annualContest(){
  state=newState();state.cash=1e8;state.level=10;
  buildShop('d3','xiaomaibu');closeModal();
  const s=findShop(1);
  const id='wutong';
  assert.equal(streetContest().grade,0);
  assert(!enterContest(id,1992,1,'cash'));
  assert(renovate(id,1,'brick'));
  assert(renovate(id,'C','brick'));
  assert.equal(streetContest().grade,0);
  assert(renovate(id,'B','brick'));
  let p=streetContest();
  assert.equal(p.grade,1);
  assert(!enterContest(id,p.year,p.grade,'bad'));
  assert(!enterContest(id,p.year,2,'cash'));
  assert(!enterContest(id,p.year+1,p.grade,'cash'));
  const silver=JSON.parse(JSON.stringify(state));
  s.hard=s.equip=2;
  assert(installFit(1,0,0));assert(installFit(1,1,0));
  for(let i=0;i<5;i++) assert(investRoute(1,0));
  p=streetContest();
  assert.equal(p.grade,2);
  const cash=state.cash;
  assert(enterContest(id,p.year,p.grade,'press'));
  assert.equal(state.cash,cash);
  assert.equal(eventMult(s,89),1.18);
  assert.equal(eventMult(s,90),1);
  const later=businessPlan(doorById('d1'),BIZ.zahuo).shop;
  assert.equal(eventMult(later,60),1.18);
  assert(openStreet('station'));selectStreet('station');
  buildShop('station-1','baokanting');closeModal();
  assert.equal(eventMult(shopByDoor('station-1')),1);
  save();state=load();
  assert.equal(state.awards[1992].grade,2);
  assert(!enterContest(id,1992,2,'cash'));
  assert(!enterContest('station',1992,2,'cash'));
  assert(!agenda(270,330).some(e=>e.tag==='评选'));
  assert(agenda(270,330).some(e=>e.tag==='街景'&&e.day===300));
  state.day=300;
  assert.equal(streetContest(id).grade,0);
  assert.equal(streetContest(id).left,360);
  assert(awardCards().includes('小卖部'));
  state=normalizeState(silver);
  assert(agenda(270,330).some(e=>e.tag==='评选'&&e.day===299));
  const prev=state.cash;
  assert(enterContest(id,1992,1,'cash'));
  assert.equal(state.cash,prev+streetContest().prize);
  assert.equal(state.cumProfit,0);
  assert(!enterContest(id,1992,1,'cash'));
  console.log('PASS 银牌转金、现金与 90 天推荐二选一、全城防重领、跨年重开与旧奖留影');
});

test(function evolvingDistricts(){
  // 每个年度主题均用合法地块和营业条件拿到金牌，千禧年后覆盖五街主场。
  const achieved=[];
  for(let year=1992;year<=2009;year++){
    state=newState();
    state.day=Math.max(0,(year-1992)*360-60);
    state.cash=2e8;state.level=10;
    const id=year>2000?STREET_IDS[(year-2001)%STREET_IDS.length]:'wutong';
    if(id!=='wutong'){assert(openStreet(id));assert(selectStreet(id));}
    const subject=['xiaomaibu','baokanting','luxiang','taiqui','photo','photo','pc','luxiang','xiaomaibu'].map((b,i)=>!retired(b)?b:[2,7].includes(i)?'yingcheng':currentBiz(b))[(year-1992)%9]; // 老行当收场后换接班的，怀旧专线交给影城
    const group=[subject,'wenjudian','zaodiantan','xiaomaibu','lifadian','taiqui'];
    for(const b of group){
      const d=streetLayout(id).doors.find(d=>d.size===BIZ[b].size&&!shopByDoor(d.id));
      if(!d) continue;
      buildShop(d.id,b);closeModal();
      const s=shopByDoor(d.id);
      while(!staffInfo(s).full||!staffInfo(s).specialOk){quickHire(s.id);closeModal();}
      for(let n=1;n<=5;n++){upgradeHard(s.id);upgradeEquip(s.id);closeModal();}
      assert(installFit(s.id,0,1)&&installFit(s.id,1,2));
      for(const index of [0,1]) assert(investBundle(s.id,index,6,routeBundle(s,index).cost));
      assert(renovate(id,s.id,currentStyles()[(s.id-1)%currentStyles().length]));
    }
    for(let n=0;n<3;n++) assert(upgradeFacility(id,'A'));
    const s=state.shops.find(s=>DOOR_SLOT[s.doorId]);
    assert(renovate(id,DOOR_SLOT[s.doorId],storeStyle(s)));
    const p=streetContest();
    assert.equal(p.grade,2,year+' '+JSON.stringify([p.silver,p.gold]));
    assert(enterContest(id,year,2,'cash'));
    assert(awardCards().includes(p.theme[0]));
    achieved.push(p.theme[0]);
  }
  assert.equal(new Set(achieved).size,9);
  console.log('PASS 1992 至 2009 每届金牌的可达性，覆盖 9 个主题和千禧年后五街轮换');
});

test(function masterDirectory(){
  state=newState();state.day=2460;state.level=10;state.cash=1e9; // 1999 年正月，50 种生意都还开得成
  for(const k of STREET_IDS.slice(1))assert(openStreet(k));
  const seen={};
  for(const b of Object.values(BIZ)){
    const options=bestSites(b);
    assert(options.length);
    assert(options.every((v,i)=>!i||options[i-1].profit>=v.profit));
    const door=options[0].door;
    selectStreet(door.street);
    buildShop(door.id,b.id);closeModal();
    const s=shopByDoor(door.id);
    assert(s && s.bizId===b.id);
    assert.equal(forecast(s).profit,options[0].profit);
    while(!staffInfo(s).full||!staffInfo(s).specialOk){quickHire(s.id);closeModal();}
    s.hard=s.equip=2;
    assert(renovate(door.street,s.id,'jade'));
    assert(installFit(s.id,0,1));
    for(const index of [0,1]){
      const p=routeBundle(s,index);
      assert(investBundle(s.id,index,6,p.cost));
      if(index===0) assert(!state.masters[b.id]);
    }
    seen[b.sector]=(seen[b.sector]||0)+1;
    const n=seen[b.sector],total=SECTORS[b.sector].shops.length;
    const saving=n===total?20:n>=3?10:5;
    assert.equal(masterDiscount(b.sector),saving);
    assert.equal(fitPlan(s,1,0).cost,round50((400+b.build*.52)*(1-saving/100)));
    const r=state.masters[b.id],photo=masterPhoto(b,r);
    assert.equal(photo,storefront(s));
    assert.equal(r.doorId,door.id);
    assert(dropRoute(s.id,0));assert(renovate(door.street,s.id,'neon'));
    assert(investRoute(s.id,0));
    assert.equal(masterPhoto(b,state.masters[b.id]),photo);
    demolishShop(s.id);
    assert(!state.shops.length);
    assert.equal(state.masters[b.id],r);
  }
  const before=JSON.stringify(state.masters);
  save();state=load();
  assert.equal(Object.keys(state.masters).length,50);
  assert.equal(JSON.stringify(state.masters),before);
  state.day+=120;
  assert.equal(masterPhoto(BIZ.wenjudian,state.masters.wenjudian).includes('福'),true);
  for(const sector of Object.keys(SECTORS))assert.equal(masterDiscount(sector),20);
  console.log('PASS 按选址试算开 50 种生意、首次 6+6 入册、分行业优惠、撤回/换装/拆店/读档后留影不变');
});
