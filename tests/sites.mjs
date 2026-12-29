import {test} from './harness.mjs';

test(function siteBook(){
  // 七条街每条都有变迁；每处三条路，去向都是真实建筑，图、共建、节令齐全。
  assert.deepEqual(Object.keys(SITES).sort(),[...STREET_IDS].sort());
  for(const id of STREET_IDS){
    const slots=Object.keys(SITES[id]);
    assert.equal(slots.length+(id===FIRST_STREET?1:0),2,id);
    for(const slot of slots){
      const spec=SITES[id][slot],from=STREETS[id].slots[slot];
      assert(from && PEOPLE[spec.who].street===id,id+slot);
      assert(spec.title && spec.line && spec.keep.pitch && spec.keep.end);
      assert.equal(new Set([from,...spec.plans.map(p=>p.to)]).size,3);
      for(const p of spec.plans) assert(BUILDINGS[p.to] && p.days>=30 && p.pitch && p.end);
    }
  }
  for(const key of Object.keys(BUILDINGS)){
    assert(WORKS[key]?.length===2 && WORKS[key].every(([,mode])=>WORK_EFFECTS[mode]||SECTORS[mode]),key);
    assert(SCENES[key].includes('<svg') && !/NaN|undefined/.test(SCENES[key]),key);
    if(BUILDINGS[key].traffic) assert(Object.values(BIZ).some(b=>b.adapt[key]),key);
  }
  assert.equal(new Set(Object.values(SCENES)).size,Object.keys(BUILDINGS).length);
  console.log('PASS 七街 14 处地标变迁图纸、去向、经办人与图样');
});

test(function cityHall(){
  function untilNotice(limit=400){
    for(let i=0;i<limit;i++){
      advanceDay();
      if(pendingEvent?.id==='site') return;
      if(pendingEvent) resolveEvent(pendingEvent.choices.find(c=>!c.disabled).choice);
    }
    assert.fail('没有等到公示');
  }
  function skip(days){ for(let i=0;i<days;i++){ advanceDay(); if(pendingEvent && !pendingEvent.id.startsWith('site')) resolveEvent(pendingEvent.choices.find(c=>!c.disabled).choice); if(pendingEvent) return; } }
  // 默认方案：公示、开工、停客流、退款、落成、适配变化，全程可读档。
  state=newState();state.level=10;state.cash=5e6;state.day=200;
  assert(openStreet('station'));selectStreet('station');
  buildShop('station-4','noodle');closeModal();
  state.flags={rumor:true};state.nextRandomDay=99999;
  untilNotice();
  assert.equal(pendingEvent.scene,'station:B');
  assert.equal(state.day,240);
  save();closeModal();state=load();restoreDecision();
  assert.equal(pendingEvent.scene,'station:B');
  assert(pendingEvent.choices[1].disabled&&pendingEvent.choices[2].disabled,'人情不够不能牵头');
  resolveEvent('later');
  assert.equal(siteStatus('station','B').stage,'notice');
  assert(mapBuildingHTML('B').includes('site-flag'));
  assert(agenda(240,300).some(e=>e.tag==='公示'));
  assert(investWork('station','B',0)&&upgradeFacility('station','B')&&renovate('station','B','brick'));
  const st=state.streets.station,refund=['works','looks','facilities'].reduce((n,k)=>n+Math.round(st[k].B.paid*.5),0);
  const shop=shopByDoor('station-4'),plan=forecast(shop);
  assert(plan.site<plan.daily && plan.next==='客运枢纽' && outlook(plan).includes('客运枢纽'));
  while(state.day<269) advanceDay();
  const cash=state.cash;processDay();const earned=state.cash-cash;state.dayBooked=true;
  const fixed=state.cash;advanceDay();
  assert.equal(state.day,270);
  assert.equal(siteStatus('station','B').stage,'build');
  assert(eventText().includes('返还'));
  assert(Math.abs(state.cash-fixed-refund+settled())<1);
  function settled(){ return refund-(state.cash-fixed); }
  function eventText(){ return state.eventLog.map(e=>e.text).join(); }
  assert.equal(slotBuilding('station','B'),null);
  assert.equal(dailyTraffic('station','B'),0);
  assert.equal(adjacentBuildingId('station-4'),adjacentBuildingId('station-4',streetBuildings('station')));
  assert(!st.works.B && !st.looks.B && !st.facilities.B);
  assert(mapBuildingHTML('B').includes('施工剩 45 天') && buildingName('station','B')==='客运站旧址');
  assert(!renewalTarget('station','B') && !investWork('station','B',0));
  openPlot('station','B');assert(modalOpen);closeModal();openChanges();closeModal();
  save();state=load();selectStreet('station');
  assert.equal(siteStatus('station','B').days,45);
  assert(earned>0);
  skip(45);
  assert.equal(pendingEvent.id,'site-done');
  assert.equal(slotBuilding('station','B'),'terminal');
  assert(dailyTraffic('station','B')>0 && streetBuildings('station').includes('terminal'));
  assert.equal(hasMode(shopByDoor('station-4'),'transit'),0);
  resolveEvent('ok');
  assert(investWork('station','B',1));
  save();state=load();
  assert.equal(state.streets.station.works.B.building,'terminal');
  assert.equal(slotBuilding('station','B'),'terminal');
  console.log('PASS 公示、默认开工、停客流、三项退款、落成换客群与每一步读档');

  // 牵头与保留：扣款、人情、不停业、客流和知名度。
  state=newState();state.level=10;state.cash=5e7;state.nextRandomDay=99999;
  assert(openStreet('mill'));selectStreet('mill');buildShop('mill-1','noodle');closeModal();
  startNotice('mill','A');
  state.npcs.foreman.favor=50;closeModal();presentSite('mill','A');
  const keep=sitePlan('mill','A',2),before=state.cash,flow=dailyTraffic('mill','A'),fame=streetFame('mill');
  assert.equal(keep.reason,'');
  resolveEvent('site2');
  assert.equal(state.cash,before-keep.cost);
  assert.equal(slotBuilding('mill','A'),'factory');
  assert(Math.abs(dailyTraffic('mill','A')/flow-1.15)<.01);
  assert.equal(streetFame('mill'),fame+SITE_LEAD_FAME);
  assert(!decideSite('mill','A',0),'选定后不可更改');
  save();state=load();selectStreet('mill');
  assert(state.streets.mill.sites.A.kept && dailyTraffic('mill','A')>flow);
  startNotice('mill','B');state.npcs.reporter.favor=30;closeModal();presentSite('mill','B');
  resolveEvent('site1');
  assert.equal(siteStatus('mill','B').to,'estate');
  assert.equal(siteLabel('mill','B'),'待开工 · 剩 30 天');
  for(let i=0;i<30;i++){state.day++;tickSites();}
  assert.equal(siteStatus('mill','B').stage,'build');
  for(let i=0;i<60;i++){state.day++;if(modalOpen)resolveEvent('ok');tickSites();}
  assert.equal(slotBuilding('mill','B'),'estate');
  if(modalOpen) resolveEvent('ok');
  console.log('PASS 牵头改建与原址保留的条件、扣款、人情、客流和知名度');
});

test(function safety(){
  // 同街一次一处、跨街隔 12 天；坏字段清掉；试玩和旧档能进入流程。
  state=newState();state.level=10;state.cash=1e8;state.day=900;state.flags={rumor:true,schoolMoved:true,officeBuilt:true};
  state.buildingIds=['home','office','police','office'];state.nextRandomDay=99999;
  for(const id of STREET_IDS) if(!state.streets[id]) openStreet(id);
  for(const st of Object.values(state.streets)) st.openedDay=100;
  const begun=[];
  for(let i=0;i<700;i++){
    state.day++;checkScheduled();
    if(pendingEvent?.id==='site') begun.push([state.day,pendingEvent.scene]);
    if(pendingEvent) resolveEvent(pendingEvent.id==='site'?'site0':'ok');
    for(const st of Object.values(state.streets)) assert(Object.values(st.sites).filter(s=>s.stage!=='done').length<=1);
    if(i%50===0){save();state=load();}
  }
  assert.equal(begun.length,SITE_KEYS.length);
  assert.equal(new Set(begun.map(b=>b[1])).size,SITE_KEYS.length);
  assert(begun.every((b,i)=>!i||b[0]-begun[i-1][0]>=SITE_GAP));
  assert.equal(openSites().length,0);
  assert(SITE_KEYS.every(k=>{const [id,slot]=k.split(':');return slotBuilding(id,slot)===SITES[id][slot].plans[0].to;}));
  assert(siteRows().includes('已落成'));
  const raw=JSON.parse(JSON.stringify(state));
  raw.streets.station.sites={B:{stage:'build',plan:9,until:1},D:{stage:'done',plan:2},A:{stage:'done',plan:0},Z:7};
  raw.streets.mill.sites='x';raw.nextSiteDay='y';
  const s=normalizeState(raw);
  assert.deepEqual(Object.keys(s.streets.station.sites),['D']);
  assert.deepEqual(s.streets.mill.sites,{});
  assert.equal(s.streets.station.sites.D.now,'market');
  // 学校一处也走同一套标牌。
  state=newState();state.flags.rumor=true;state.day=30;
  assert(siteLabel('wutong','A').includes('要搬迁') && mapBuildingHTML('A').includes('site-flag'));
  state=newState();
  startTour();
  assert.equal(siteStatus('wharf','A').stage,'notice');
  assert.equal(slotBuilding('station','B'),'terminal');
  endTour();
  console.log('PASS 十三处依次改建、同街互斥、间隔、坏档清理与 1998 试玩');
});
