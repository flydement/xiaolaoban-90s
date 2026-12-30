import {test} from './harness.mjs';

// 三期：和旧村改造互不相干，旧档不会自动开。
test(function thirdPhase(){
  state=newState();closeModal();state.level=10;state.cash=1e9;state.nextRandomDay=1e9;
  for(const id of STREET_IDS){
    if(id!==FIRST_STREET) assert(openStreet(id));
    const st=state.streets[id],t=STREET_THIRDS[id];
    assert(!buildThird(id));st.expanded=true;assert(!buildThird(id));st.belt=true;
    assert(thirdPlan(id).reason.includes('在营店')&&nextPhase(id)===3);
    selectStreet(id);assert(mapGridHTML().includes('三期 · '));
    for(const d of streetLayout(id).doors.filter(d=>d.size==='small').slice(0,t.shops)) placeShop(d,BIZ.xiaomaibu);
    const before=totalFootTraffic(id),cash=state.cash;
    openExpansion(id);closeModal();
    assert(buildThird(id));assert.equal(state.cash,cash-t.fee);assert(!buildThird(id));
    assert(totalFootTraffic(id)>before+500&&nextPhase(id)===4&&mapGridHTML().includes('四期 · '));
    const village=VILLAGE_LAND[id];
    assert.equal(streetLayout(id).phase,4);assert(!hasOpenDoor(DOOR_INDEX[village?.doors[0].id]));
    if(village){ st.village={stage:'done',plan:0,paid:0,day:state.day};assert(streetLayout(id).phase===5&&hasOpenDoor(village.doors[0])&&hasOpenDoor(t.doors[0])); }
    for(const slot of 'RST'){ openBuildingInfo(slotBuilding(id,slot),slot);closeModal();assert(WORKS[slotBuilding(id,slot)].length===2); }
    const door=t.doors.find(d=>d.size==='small');placeShop(door,BIZ.xiaomaibu);
    assert(dayQuote(shopByDoor(door.id)).daily>0);
    assert(!/NaN|undefined/.test(mapGridHTML()+groundHTML()+walkersHTML()+miniPlan(id)),id);
    const again=normalizeState(JSON.parse(JSON.stringify(state)));
    assert(again.streets[id].third&&again.shops.some(s=>s.doorId===door.id));
    const old=JSON.parse(JSON.stringify(state));delete old.streets[id].third;
    const back=normalizeState(old);assert(!back.streets[id].third&&!back.shops.some(s=>s.doorId===door.id));
  }
  // 站前街、建设路开成人场所，新一期也不能带来学生和孩子。
  for(const id of ['station','mill']) for(const k of [...THIRD_SOURCES[id],...SOUTH_SOURCES[id].join(' ').split(' ')]) assert(!['pupil','student','family'].includes(crowdKind(k))||k==='creative');
  console.log('PASS 七街三期的条件、客流、铺面、旧村先后与存档');
});

// 四到六期：一排一排往南加，一次只露下一期的待建地，旧铺和存档不动。
test(function southPhases(){
  state=newState();closeModal();state.level=10;state.cash=1e9;state.nextRandomDay=1e9;
  for(const id of STREET_IDS){
    if(id!==FIRST_STREET) openStreet(id);
    const st=state.streets[id];selectStreet(id);
    Object.assign(st,{expanded:true,belt:true});assert(!buildSouth(id)&&southPlan(id).reason.includes('三期'));
    st.third=true;assert(southPlan(id).reason.includes('在营店'));
    for(const d of streetLayout(id).doors.filter(d=>d.size!=='large').slice(0,25)) placeShop(d,d.size==='small'?BIZ.xiaomaibu:BIZ.noodle);
    let rows=streetLayout(id).rows;
    for(let k=0;k<3;k++){
      const p=southPlan(id),old=streetLayout(id),cash=state.cash,flow=totalFootTraffic(id);
      assert.equal(old.waiting.join(''),SOUTH_SLOTS[k].join(''));
      const idle=busyRoads(id).length;
      openExpansion(id);closeModal();assert(buildSouth(id));
      const now=streetLayout(id);
      assert.equal(state.cash,cash-p.fee);assert(busyRoads(id).length>idle&&totalFootTraffic(id)>flow+800);
      assert(Object.entries(old.blocks).every(([key,r])=>now.blocks[key]===r)&&now.cols===old.cols&&now.rows>=rows);rows=now.rows;
      const door=p.doors.find(d=>d.size==='medium');placeShop(door,BIZ.noodle);assert(dayQuote(shopByDoor(door.id)).daily>0);
      for(const slot of Object.keys(p.slots)){ openBuildingInfo(slotBuilding(id,slot),slot);closeModal(); }
      assert(!/NaN|undefined/.test(mapGridHTML()+groundHTML()+walkersHTML()+miniPlan(id)),id);
      const back=normalizeState(JSON.parse(JSON.stringify(state)));
      assert(back.streets[id].south===k+1&&back.shops.length===state.shops.length);
    }
    assert(!buildSouth(id)&&!nextPhase(id)&&!mapGridHTML().includes('raw-land'));
    if(VILLAGE_LAND[id]){ st.village={stage:'done',plan:0,paid:0,day:state.day};assert(streetLayout(id).phase===11&&hasOpenDoor(VILLAGE_LAND[id].doors[0])); }
  }
  console.log('PASS 四到六期：条件、客流、铺面、逐期露地与存档');
});

test(function transit(){
  state=newState();closeModal();state.level=10;state.cash=1e9;state.nextRandomDay=1e9;
  assert.equal(transitPlan('ring').reason,'先入驻沿线两条街');
  for(const id of STREET_IDS) if(id!==FIRST_STREET) openStreet(id);
  assert(transitPlan('one').reason.includes('1997'));assert(!buildTransit('one')&&!buildTransit('inter')&&!buildTransit('nope'));
  placeShop(streetLayout('wutong').doors.find(d=>d.size==='small'),BIZ.xiaomaibu);
  const shop=state.shops[0],plain=dayQuote(shop).daily,day=state.day;
  assert(buildTransit('ring')&&!buildTransit('ring'));assert.equal(transitRate('wutong'),0);
  state.day+=15;tickTransit();assert(railOf('ring').stage==='open'&&transitRate('wutong')===2);
  const now=state.day;state.day=day;assert(dayQuote(shop).daily>=plain);state.day=now;
  setFare('ring','cheap');const cheap=transitRate('wutong'),low=transitIncome('ring');setFare('ring','dear');
  assert(transitRate('wutong')<cheap&&transitIncome('ring')>low);assert(!setFare('ring','x'));setFare('ring','fair');
  state.day=5*360-60;
  const own=transitIncome('ring');
  assert(buildTransit('one'));assert(transitRate('wutong')<0,'地铁施工挡生意');
  selectStreet('wutong');assert(mapGridHTML().includes('digging')&&mapGridHTML().includes('大巴站'));
  state.day+=240;tickTransit();assert.equal(railOf('one').stage,'open');
  assert(transitIncome('ring')<own&&metroRivals('ring').includes('one'));
  const fare=transitIncome('one');assert(toggleFeeder('ring')&&transitIncome('one')>fare);
  assert(!mapGridHTML().includes('digging')&&walkersHTML().includes('coach-line'));
  for(const at of [2000,2003,2006]){ state.day=(at-1992)*360-60;for(const [id,l] of Object.entries(TRANSIT_LINES)) if(l.year<=at&&!railOf(id)) assert(buildTransit(id),id);state.day+=300;tickTransit(); }
  for(const id of Object.keys(TRANSIT_LINES)) while(railOf(id).lv<TRANSIT_MAX) assert(buildTransit(id));
  assert(Object.keys(TRANSIT_LINES).every(id=>!buildTransit(id)));
  for(const id of STREET_IDS) assert(transitRate(id)>0&&transitRate(id)<=TRANSIT_CAP);
  selectStreet('station');assert(walkersHTML().includes('bullet-train')&&mapGridHTML().includes('高铁站'));
  const lakeId=plotsOf('lake')[0].id;assert(plotParts(lakeId,{[lakeId]:{type:Object.keys(VENUES)[0],lv:1}}).some(p=>p[0]==='通了车'));
  assert(transitLand('lake')>0&&transitLand('north')>0);
  const cash=state.cash,sum=transitMonth();assert(sum>0&&state.cash===cash+sum&&state.cumProfit===0);
  openTransit();openCity();closeModal();assert(!/NaN|undefined/.test(transitNet()+transitLink()));
  const same=normalizeState(JSON.parse(JSON.stringify(state)));assert.deepEqual(same.transit,state.transit);
  const bad=JSON.parse(JSON.stringify(state));bad.day=100;bad.transit.lines.ring={stage:'open',lv:99,fare:'x'};bad.transit.lines.zzz={};
  const fixed=normalizeState(bad).transit;assert(!fixed.lines.one&&!fixed.lines.zzz&&fixed.lines.ring.lv===3&&fixed.lines.ring.fare==='fair');
  delete bad.transit;assert.deepEqual(normalizeState(bad).transit,newTransit());
  console.log('PASS 大巴、地铁、高铁的年代、工期、票价、接驳、加成与存档');
});

test(function areasAndPort(){
  state=newState();closeModal();for(const r of AREA_IDS) state.regions[r]=2;state.level=10;state.cash=1e9;state.nextRandomDay=1e9;
  for(const area of AREA_IDS){
    for(const p of plotsOf(area)){
      const type=Object.keys(VENUES).filter(t=>buildPlan(p.id,t)?.reason==='').sort((a,b)=>(VENUES[b].spot===p.spot)-(VENUES[a].spot===p.spot)||Object.values(state.areas.plots).filter(o=>o.type===a).length-Object.values(state.areas.plots).filter(o=>o.type===b).length)[0];
      openParcel(p.id);closeModal();
      assert(buildPlot(p.id,type)&&!buildPlot(p.id,type));
    }
  }
  state=normalizeState(JSON.parse(JSON.stringify(state)));
  state.day+=200;tickAreas();closeModal();pendingEvent=null;state.decision=null;
  assert(AREA_IDS.every(a=>areaBuilt(a).length===plotsOf(a).length));
  const cash=state.cash,got=areaMonth();assert(got>0&&state.cash===cash+got&&state.cumProfit===0);
  const id=plotsOf('lake')[0].id,one=plotIncome(id);assert(upgradePlot(id));
  const until=plotOf(id).until;if(until>state.day) state.day=until;tickAreas();closeModal();pendingEvent=null;state.decision=null;
  assert(plotIncome(id)>one);
  for(const area of AREA_IDS){ openArea(area);closeModal();assert(setPrice(area,'dear')&&!setPrice(area,'zz')); }
  for(const area of AREA_IDS) for(const key of Object.keys(AREA_SCENES[area])){
    assert(presentArea(area+':'+key));const c=pendingEvent.choices.find(c=>!c.disabled).choice;resolveEvent(c);closeModal();assert(!pendingEvent);
  }
  assert(razePlot(id)&&!plotOf(id));
  // 建筑推荐：不超预算、不推荐锁着的和等级不够的，照单全盖与单子一致；赚得最多的那套不比随手盖差
  const kept=JSON.stringify(state);
  for(const area of AREA_IDS){
    for(const cash of [3e5,3e6,1e9]) for(const mode of Object.keys(ADVICE)){
      state=normalizeState(JSON.parse(kept));state.level=10;state.cash=cash;
      const snap=JSON.stringify(state),a=areaAdvice(area,mode);assert.equal(JSON.stringify(state),snap);
      assert(a.cost<=cash/2&&a.rows.every(r=>!buildPlan(r.id,r.w.id).reason&&r.w.level<=state.level));
      openAdvice(area,mode);closeModal();
      if(!a.rows.length) continue;
      assert(!buildAdvice(area,mode,a.cost+1)&&buildAdvice(area,mode,a.cost)&&state.cash===cash-a.cost);
      const before=state.areas.plots;state.day+=400;assert(a.rows.every(r=>plotOpen(before[r.id])&&before[r.id].type===r.w.id));
    }
    state=normalizeState(JSON.parse(kept));state.level=10;state.cash=1e9;state.areas.plots={};
    const t=performance.now(),full=areaAdvice(area,'rich'),ms=performance.now()-t;assert(Math.abs(full.rows.reduce((n,r)=>n+r.gain,0)-full.gain)<40);{ const n={};for(const r of full.rows) n[r.w.id]=(n[r.w.id]||0)+1;assert(Object.values(n).every(x=>x<=2)&&(n.skytower||0)<=1,JSON.stringify(n)); }assert(full.left===0&&full.rows.length===plotsOf(area).length&&ms<3000,'推荐耗时 '+ms);
    const solo=plotsOf(area).reduce((plots,p)=>{ state.areas.plots=plots;const w=Object.values(VENUES).filter(w=>w.area===area).sort((x,y)=>buildPlan(p.id,y.id).gain-buildPlan(p.id,x.id).gain)[0];return {...plots,[p.id]:{type:w.id,lv:1,until:0,paid:0,earned:0}}; },{});
    assert(full.gain>=areaIncome(area,solo,state.day,1)*.99,area+' '+full.gain+' < '+areaIncome(area,solo,state.day,1));
    console.log('  '+REGIONS[area].name+'推荐 '+full.rows.length+' 处，'+full.sets.length+' 套搭配，'+Math.round(ms)+' 毫秒');
  }
  state=normalizeState(JSON.parse(kept));
  // 港口
  assert(buildDock('b1'));openDock('b1');closeModal();
  const draft=Object.keys(CARGO).flatMap(cargo=>Object.keys(SEAWAYS).map(dest=>({cargo,dest,ins:true}))).find(d=>!voyage('b1',d).reason);
  assert(draft&&setSail('b1',draft)&&!setSail('b1',draft));
  state=normalizeState(JSON.parse(JSON.stringify(state)));
  let n=0;while(state.port.trips.b1&&n++<120){ state.day++;tickPort();if(pendingEvent){ resolveEvent(pendingEvent.choices.find(c=>!c.disabled).choice);closeModal(); } }
  assert(state.port.count===1);
  openPortBook();openHoldings();closeModal();
  // 工厂与港口联动
  assert(Object.keys(FIRMS).every(id=>firmCargo(id)));
  assert(cargoLock('chip').includes('入股'));
  const own=(id,stake=51)=>state.firms.lots[id]={owner:'me',stake,share:35,tech:2,cap:3,stance:'steady',kept:false,paid:0,earned:0,day:state.day};
  own('chips');own('pharma');for(const d of ['b2','customs','customs']) assert(buildDock(d));
  assert(!cargoLock('chip')&&Math.abs(voyage('b1',{cargo:'chip',dest:'europe',ins:true}).cut-.08)<1e-9);
  const before=firmProfit('chips').mine,worth=firmValue('chips'),full=firmUpgrade('chips','tech').cost;
  assert(setSail('b1',{cargo:'chip',dest:'europe',ins:true}));const trip=state.port.trips.b1;trip.risk=null;state.day=trip.until;
  const keep=JSON.parse(JSON.stringify(state));tickPort();
  assert(!state.port.trips.b1&&firmOf('chips').share===36.5&&firmOf('chips').gear>0);
  assert(firmProfit('chips').mine>before*1.09);firmOf('chips').share=35;assert.equal(firmValue('chips'),worth,'出口单不抬转让价');
  const up=firmUpgrade('chips','tech');assert(up.cost===full-up.off&&up.off>0&&up.off<=full*.3);
  assert(upgradeFirm('chips','tech')&&!(firmOf('chips').gear>50));
  assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(state))).firms.lots.chips,JSON.parse(JSON.stringify(state)).firms.lots.chips);
  openFirm('chips');openFleet();closeModal();
  // 分散航线：六个泊位、五条航线全开时，每条赚钱的线都有船，不会全挤港岛；已经在海上的也算
  {
    const kept=JSON.stringify(state);
    state.cash=1e9;state.port.trips={};for(const id of Object.keys(DOCKS)) state.port.docks[id]=3;
    const paying=Object.keys(SEAWAYS).filter(dest=>!wayLock(dest)&&Object.keys(CARGO).some(cargo=>{ const v=voyage('b1',{cargo,dest,ins:true});return !v.reason&&v.profit>0; }));
    const count=p=>p.rows.reduce((n,r)=>(n[r.plan.dest]=(n[r.plan.dest]||0)+1,n),{}),n=count(fleetPlan('spread'));
    assert(paying.length>=4&&paying.every(d=>n[d]>=1)&&Math.max(...Object.values(n))<=Math.ceil(6/paying.length),JSON.stringify(n));
    assert(new Set(fleetPlan('spread').rows.map(r=>r.plan.cargo)).size>=3);
    const first=fleetPlan('spread').rows[0];setSail('b1',first.plan);assert(!paying.slice(1).length||fleetPlan('spread').rows[0].plan.dest!==first.plan.dest);
    openFleet('fast');openFleet('spread');closeModal();
    state=normalizeState(JSON.parse(kept));
  }
  const plan=fleetPlan(),had=state.cash;assert(plan.rows.length===2&&plan.rows.some(r=>r.v.own)&&!sendFleet(plan.cost+1)&&sendFleet(plan.cost));
  assert(state.cash===had-plan.cost&&!fleetPlan().rows.length);
  delete keep.firms.lots.chips.exp;state=normalizeState(keep);assert(state.port.trips.b1.cargo==='chip');
  investMonth();assert(Object.keys(state.honors).length>0);
  const honors=JSON.stringify(state.honors),c=state.cash;checkHonors();assert(state.cash===c&&JSON.stringify(state.honors)===honors);
  const raw=JSON.parse(JSON.stringify(state));raw.areas={plots:{x:{},[id]:{type:'zzz'}}};raw.port={docks:{b1:99},trips:{b1:{}}};raw.honors={roof:1};
  const fixed=normalizeState(raw);assert(!Object.keys(fixed.areas.plots).length&&!Object.keys(fixed.port.trips).length&&!fixed.honors.roof);
  console.log('PASS 南湖、东站新城、临江新港、投资总览与锦旗');
});

test(function publicWorks(){
  state=newState();closeModal();state.level=10;state.nextRandomDay=1e9;state.cash=1e9;
  for(const id of STREET_IDS) if(id!==FIRST_STREET) openStreet(id);
  for(const id of ['wutong','station']){ Object.assign(state.streets[id],{expanded:true,belt:true});for(const d of streetLayout(id).doors.filter(d=>d.size==='small').slice(0,6)) placeShop(d,BIZ.xiaomaibu); }
  state.cash=5e6;selectStreet('wutong');
  const snap=JSON.stringify(state),o={...newOffice(),view:'public',scope:'city',full:true,share:.85};
  const p=publicPlan(o);assert.equal(JSON.stringify(state),snap,'试算不改存档');
  assert(p.steps>10&&p.cost<=p.budget&&p.gain>0);
  assert(p.rows.every(r=>r.steps.every(s=>!siteMoving(r.id,s.slot))));
  assert(!approveOffice(p.cost+1,p.steps,o));
  // 单价与逐项办理相同
  const probe=JSON.parse(snap),mine=publicPlan({...o,scope:'street'});
  let sum=0;for(const s of mine.rows[0].steps){ const c=state.cash;assert(s.kind==='facility'?upgradeFacility(s.id,s.slot):investWork(s.id,s.slot,s.index));sum+=c-state.cash; }
  assert.equal(sum,mine.cost);state=normalizeState(probe);
  const q=publicPlan(o),cash=state.cash,was=publicProfit('wutong');assert(approveOffice(q.cost,q.steps,o));
  assert.equal(state.cash,cash-q.cost);
  assert(Math.abs(publicProfit('wutong')-was-q.rows.find(r=>r.id==='wutong').gain)<2);
  state=normalizeState(JSON.parse(JSON.stringify(state)));
  assert(publicPlan({...o,skip:['facility','work']}).steps===0);
  setOffice({view:'public'});openOffice();closeModal();
  assert(publicPlan({...o,full:false}).rows.every(r=>r.steps.length));
  // 全城满铺时也得算得快
  tourReturn={mode:'sandbox'};sandboxTop();sandboxOpenAll();sandboxFill(streetKeys());state.cash=1e10;
  const at=performance.now(),big=publicPlan(o),ms=Math.round(performance.now()-at);
  assert(big.steps>200&&ms<4000,'耗时 '+ms);
  // 店铺一键升级：一批一百家，只复核排头的选项，挑店之外平均每走一步试算不到三次
  let quick=0;const rate=quickProfit;quickProfit=s=>{ quick++;return rate(s); };
  const grow=officePlan({...newOffice(),view:'grow',scope:'city',share:.85});quickProfit=rate;
  assert(grow.rows.length===OFFICE_BATCH&&grow.left===state.shops.length-OFFICE_BATCH&&grow.gain>0&&quick<grow.steps*3+state.shops.length*14,'试算 '+quick+' 次，共 '+grow.steps+' 步');
  // 批量试算与单店试算口径一致
  const probes=state.shops.filter((s,i)=>i%40===0),lone=probes.map(s=>forecastOf(settled(s)).profit);
  assert.deepEqual(frozen(()=>probes.map(settledProfit)),lone);
  console.log('PASS 固定建筑一键升级：试算不改档、价格一致、收益核对 · '+big.steps+' 项 '+ms+' 毫秒');
},{performance});
