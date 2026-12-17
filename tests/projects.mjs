import {test} from './harness.mjs';

test(function beginningProject(){
  state=newState();state.nextRandomDay=99999;
  const p=PROJECTS.wutong[0];
  assert.equal(projectStatus('wutong',0),'本街至少先开一间店');
  assert(!startProject('constructor',0));assert(!startProject('wutong',-1));
  buildShop('d1','wenjudian');closeModal();
  buildShop('d3','wenjudian');closeModal();
  assert.equal(projectChecks('wutong',p).at(-1).now,1);
  const cash=state.cash;
  assert(startProject('wutong',0));assert.equal(state.cash,cash-p.cost);
  assert(!startProject('wutong',0));assert(!startProject('wutong',1));
  assert(agenda(0,30).some(e=>e.tag==='企划'&&e.day===10));
  for(let i=0;i<2;i++) advanceDay();
  assert.equal(state.streetProjects.wutong.earned,0);
  changeBusiness('d3','zaodiantan',true);closeModal();
  assert(projectReady(projectChecks('wutong',p)));
  for(let i=0;i<3;i++) advanceDay();
  save();state=load();
  assert.deepEqual(state.streetProjects.wutong,{n:0,start:0,earned:3});
  for(let i=0;i<4;i++) advanceDay();
  const prev=state.cash,revenue=state.totalRevenue;
  const expectedRevenue=state.shops.reduce((sum,s)=>sum+dayQuote(s).daily,0);
  advanceDay();
  assert.equal(state.day,10);
  assert(!state.streetProjects.wutong);
  assert.equal(state.projectResults.wutong[0].earned,8);
  assert.equal(state.cash-prev,p.prize+state.totalRevenue-revenue);
  assert(!startProject('wutong',0));
  const s=shopByDoor('d1');
  assert.equal(eventMult(s,10),1+p.rate/100);
  assert.equal(eventMult(s,33),1+p.rate/100);
  assert.equal(eventMult(s,34),1);
  assert(!state.effects[0].biz.includes('lifadian'));
  save();state=load();
  assert.equal(state.projectResults.wutong[0].earned,8);
  assert(!startProject('wutong',0));
  assert.equal(state.totalRevenue-revenue,expectedRevenue);
  console.log('PASS 商圈企划按天累计、先报名后补业态、回档、唯一奖励与 24 天行业推广');
});

test(function failingAndMigrating(){
  state=newState();state.nextRandomDay=99999;
  buildShop('d1','wenjudian');closeModal();
  const legacy=JSON.parse(JSON.stringify(state));
  delete legacy.streetProjects;delete legacy.projectResults;
  const loaded=normalizeState(legacy);
  assert.deepEqual(loaded.streetProjects,{});assert.deepEqual(loaded.projectResults,{});
  assert(startProject('wutong',0));
  for(let i=0;i<10;i++) advanceDay();
  assert.equal(state.projectResults.wutong[0].earned,0);
  assert.equal(state.effects.length,0);assert(!startProject('wutong',0));
  for(let i=0;i<7;i++) advanceDay();
  assert(startProject('wutong',0));
  const corrupted=JSON.parse(JSON.stringify(state));
  corrupted.streetProjects.wutong.earned=99;
  corrupted.streetProjects.wharf={n:0,start:state.day,earned:99};
  corrupted.projectResults.wutong[1]={end:-1,earned:80};
  const clean=normalizeState(corrupted);
  assert.equal(clean.streetProjects.wutong.earned,0);
  assert(!clean.streetProjects.wharf);assert(!clean.projectResults.wutong[1]);
  console.log('PASS 未达标冷却、旧档兼容、越界进度与未开放街道存档字段清理');
});

test(function requirementsReachable(){
  state=newState();
  Object.assign(state,{level:10,cash:1e9,day:2820,buildingIds:['home','office','police','office'],
    flags:{schoolMoved:true,officeBuilt:true}});
  for(const id of STREET_IDS){
    if(!state.streets[id]) assert(openStreet(id));
    state.streets[id].expanded=true;
    for(const p of PROJECTS[id]){
      state.shops=[];
      const doors=streetLayout(id).doors.slice();
      // 先安排邻近客源，再填其余不同业态；每处门面只用一次。
      if(p.near) doors.sort((a,b)=>Number(p.near.includes(adjacentBuildingId(b.id)))-Number(p.near.includes(adjacentBuildingId(a.id))));
      const used=new Set(),groups=new Set();
      for(const d of doors){
        const candidates=Object.values(BIZ).filter(b=>b.size===d.size&&p.groups.includes(b.sector)&&!used.has(b.id));
        candidates.sort((a,b)=>Number(groups.has(a.sector))-Number(groups.has(b.sector)));
        const b=candidates[0];if(!b) continue;
        used.add(b.id);groups.add(b.sector);
        const s=businessPlan(d,b).shop;
        s.id=state.nextShopId++;s.tracks=[3,0];
        s.staff=Array.from({length:SIZE_TYPES[d.size].slots},()=>makeGenericStaff('店员'));
        state.shops.push(s);
      }
      assert(projectReady(projectChecks(id,p)),p.title+JSON.stringify(projectChecks(id,p)));
    }
  }
  // 五街各自可报名，不共用进度和计时。
  state.shops=[];
  for(const id of STREET_IDS){
    const d=streetLayout(id).doors[0],b=Object.values(BIZ).find(b=>b.size===d.size);
    const s=businessPlan(d,b).shop;s.id=state.nextShopId++;state.shops.push(s);
    assert(startProject(id,0));
  }
  assert.equal(Object.keys(state.streetProjects).length,7);
  advanceDay();
  assert(Object.values(state.streetProjects).every(p=>p.earned===0));
  console.log('PASS 七街十四个企划的门槛全部可达，七街可同时独立报名');
});
