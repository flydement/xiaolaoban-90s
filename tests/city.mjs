import {test} from './harness.mjs';

test(function trading(){
  state=newState();
  assert.equal(openStreet('station'),false);
  buildShop('station-1','xiaomaibu');
  assert.equal(state.shops.length,0);
  const fresh=state.cash;
  assert.equal(investWork('wutong','A',0),true);
  // 两项共建都能做；退款按两项合计的一半
  state.cash=fresh-state.streets.wutong.works.A.paid;
  assert.equal(investWork('wutong','A',1),true);
  assert.equal(investWork('wutong','A',2),false);
  const paid=state.streets.wutong.works.A.paid;
  assert.equal(state.cash,fresh-paid);
  assert.equal(investWork('wutong','A',0),false);
  assert.equal(dailyTraffic('wutong','A'),460);
  state.level=10;
  state.cash=1e8;
  for(const id of STREET_IDS.slice(1)){
    const cost=state.cash;
    assert(openStreet(id));
    assert(!openStreet(id));
    assert.equal(state.cash,cost-STREETS[id].cost);
    if(CLASSIC_STREET_IDS.includes(id)) assert.equal(peopleUnlocked(id),true);
  }
  function peopleUnlocked(street){return Object.keys(PEOPLE).some(k=>PEOPLE[k].street===street && knows(k));}
  for(const id of STREET_IDS){
    assert(selectStreet(id));
    const st=STREETS[id];
    assert.equal((mapGridHTML().match(/class="raw-land/g)||[]).length,7);
    for(const slot of Object.keys(st.slots)){
      const key=st.slots[slot];
      for(const index of [0,1]){
        const w=workPlan(id,slot,index);
        assert(w.cost>0 && WORKS[key].length===2 && workDescription(w.mode));
      }
    }
    for(const d of st.doors){
      const key=adjacentBuildingId(d.id);
      if(DOOR_SLOT[d.id]) assert.equal(key,st.slots[DOOR_SLOT[d.id]]);
    }
  }
  selectStreet('wutong');
  buildShop('d1','xiaomaibu'); closeModal();
  const old=findShop(1);
  assert.equal(shopStreet(old),'wutong');
  const alone=predictedDaily(old);
  selectStreet('station');
  assert.equal(predictedDaily(old),alone);
  buildShop('station-1','xiaomaibu'); closeModal();
  assert.equal(streetNetwork(old,state.shops).chain,4);
  assert(predictedDaily(old)>alone);
  assert.equal(streetShops().length,1);
  selectStreet('wutong');
  buildShop('d3','xiaomaibu');closeModal();
  assert.equal(streetNetwork(old,state.shops).competition,16);
  const stock=stockRate(old);
  selectStreet('mill');
  buildShop('mill-13','pifabu');closeModal();
  assert(stockRate(old)<stock);
  assert(investRoute(4,1));
  assert.equal(streetNetwork(old,state.shops).supply,14);
  const first=forecast(old),cash=state.cash;
  assert(connectStreets('wutong','mill'));
  assert.equal(state.cash,cash-linkCost('wutong','mill'));
  assert(!connectStreets('station','mill'));
  assert(forecast(old).profit>first.profit);
  assert.equal(linkRate('station'),0);
  const ad=radioPlan('wutong',0);
  const localBefore=streetShops('wutong').reduce((n,s)=>n+forecast(s).profit,0);
  const other=predictedDaily(findShop(2));
  assert.equal(buyRadio('wutong',0),true);
  assert.equal(buyRadio('station',0),false);
  assert.equal(predictedDaily(findShop(2)),other);
  const localAfter=streetShops('wutong').reduce((n,s)=>n+forecast(s).profit,0);
  assert.equal(localAfter-localBefore-ad.cost,ad.net);
  for(const id of STREET_IDS){
    selectStreet(id);
    assert.equal(forecast(old).profit,forecast(streetShops('wutong')[0]).profit);
  }
  const result=state.shops.reduce((n,s)=>n+forecast(s).profit,0);
  const revenue=state.shops.reduce((n,s)=>n+forecast(s).revenue,0);
  const start=state.cash;
  state.nextRandomDay=1e6;
  for(let i=0;i<30;i++){
    advanceDay();
    if(modalOpen) resolveEvent('ok');
  }
  assert.equal(state.monthly[0].profit,result);
  assert.equal(state.monthly[0].rev,revenue);
  assert.equal(state.cash-start,result);
  assert.equal(activeEffects().length,0);
  assert.equal(state.radioUntil,state.day);
  const beforeLoad=JSON.stringify(state.shops.map(shop=>predictedDaily(shop)));
  state=load();
  assert.equal(activeStreet(),'west');
  assert.equal(state.streets.wutong.works.A.paid,paid);
  assert.equal(JSON.stringify(state.shops.map(shop=>predictedDaily(shop))),beforeLoad);
  assert.equal(state.link.until,60);
  while(state.day<60) advanceDay();
  assert.equal(state.link,null);
  assert.equal(linkRate('wutong'),0);
  while(state.day<MOVE_DAY-1) advanceDay();
  const beforeCash=state.cash;
  const total=state.shops.reduce((n,s)=>n+predictedDaily(s),0);
  advanceDay();
  assert.equal(state.cash,beforeCash+total+Math.round(paid*.5));
  assert.equal(state.streets.wutong.works.A,undefined);
  assert.equal(adjacentBuildingId('station-1'),'rail');
  assert.equal(adjacentBuildingId('d1'),null);
  resolveEvent('ok');
  const station=state.streets.station;
  const s2=findShop(2);
  const earned=station.monthRevenue;
  const closed=monthlyFixed(s2)+s2.monthStock;
  demolishShop(2);
  assert.equal(station.closedCosts,closed);
  assert.equal(state.closedCosts,closed);
  const s1=findShop(1),oldStock=s1.monthStock;
  selectStreet('wutong');
  investRoute(1,0);
  changeBusiness('d1','wenjudian',true);
  closeModal();
  assert.equal(s1.monthStock,oldStock);
  assert.equal(craftRank(s1),0);
  assert.equal(s1.builtDay,state.day);
  while(state.day%30!==0)advanceDay();
  assert.equal(station.lastProfit,earned-closed);
  assert.equal(state.closedCosts,0);
  assert.equal(streetKeys().reduce((n,k)=>n+state.streets[k].lastProfit,0),state.monthly[0].profit);
  console.log('PASS 跨街独立结算、分流与联营、总仓、电台广告、共建和拆改账单');
});

test(function specializations(){
  state=newState();
  state.cash=2e9;
  state.level=10;
  for(const id of STREET_IDS.slice(1)) openStreet(id);
  assert.equal(Object.keys(RECIPES).length,Object.keys(BIZ).length);
  assert.equal(new Set(Object.values(DISPLAYS)).size,50);
  assert(Object.values(DISPLAYS).every(svg=>!svg.includes('undefined')));
  const unique=new Set();
  let upgrades=0;
  for(const b of Object.values(BIZ)){
    const d=STREETS.station.doors.find(d=>d.size===b.size);
    const s=businessPlan(d,b).shop;
    s.id=1;
    state.shops=[s];
    assert.equal(RECIPES[b.id].length,2);
    assert.notEqual(RECIPES[b.id][0].mode,RECIPES[b.id][1].mode);
    for(const [i,r] of RECIPES[b.id].entries()){
      assert(!unique.has(r.title),r.title);
      unique.add(r.title);
      assert.equal(r.nodes.length,6,b.name);
      assert.equal(new Set(r.nodes).size,6);
      const [mode,pair]=r.mode.split(':');
      assert(ROUTE_MODES[mode] && (mode!=='pair'||SECTORS[pair]));
      s.tracks=[0,0];
      s.hard=s.equip=0;
      s.builtDay=state.day;
      for(let n=1;n<=6;n++){
        if(n===3){
          assert(!investRoute(1,i));
          s.hard=s.equip=2;
        }
        if(n===4){
          s.staff=Array.from({length:SIZE_TYPES[b.size].slots},()=>({name:'金师傅',role:b.special||'店员',service:90,salary:900}));
        }
        if(n>=5) assert.equal(state.day,s.builtDay);
        const plan=routePlan(s,i);
        const cash=state.cash;
        const expected=forecast(plan.projected);
        assert(investRoute(1,i),b.name+r.mode+n);
        assert.equal(cash-state.cash,plan.cost);
        assert.equal(s.tracks[i],n);
        assert.equal(forecast(s).profit,expected.profit);
        assert(Number.isFinite(expected.profit));
        upgrades++;
      }
      assert(!investRoute(1,i));
      assert.equal(craftRank(s),6);
      assert(isFlagship(s));
      for(let n=1;n<=6;n++) assert(investRoute(1,1-i));
      assert.equal(craftRank(s),12);
      assert(dualMaster(s));
      assert.equal(referralTargets(s).length,2);
      assert.equal(routeTotals(s).fee,Math.round((routeInfo(s,0).fee+routeInfo(s,1).fee)*.8));
      assert(!investRoute(1,1-i));
      const old=state.cash;
      assert(dropRoute(1,i));
      assert.equal(state.cash-old,Math.round(routeCost(s,i,6)*.35));
      assert.equal(referralTargets(s).length,2);
      assert(!dualMaster(s));
      assert(investRoute(1,i));
      assert.deepEqual(s.tracks,[6,6]);
    }
  }
  assert.equal(upgrades,600);
  const s=businessPlan(DOORS[0],BIZ.wenjudian).shop;
  s.tracks=[3,0];state.shops=[s];
  const withSchool=routeInfo(s,0,undefined,undefined,20).rate;
  assert(withSchool>routeInfo(s,0,['home','office','police'],undefined,20).rate);
  assert(withSchool>routeInfo(s,0,undefined,undefined,130).rate);
  assert.equal(state.day,0);
  assert(businessLock(BIZ.netbar));
  state.day=2100;
  assert.equal(businessLock(BIZ.netbar),'');
  console.log('PASS 全业态 100 条不同路线及 600 个升级节点，当天双线满级、前置、撤回与结算预览');
});

test(function staffPlanning(){
  state=newState();
  state.level=10;
  state.cash=1e7;
  openStreet('station');
  selectStreet('station');
  buildShop('station-2','jieji');closeModal();
  const outside=findShop(1).staff.length;
  selectStreet('wutong');
  buildShop('d2','luxiang');closeModal();
  buildShop('d5','taiqui');closeModal();
  buildShop('d9','dajiudian');closeModal();
  buildShop('d4','lifadian');closeModal();
  const profit=()=>streetShops().reduce((n,s)=>n+forecast(s).profit,0);
  const before=profit(), cash=state.cash, old=JSON.stringify(state);
  const p=staffingPlan('wutong');
  assert.equal(p.vacancies,4);
  assert.equal(JSON.stringify(state),old);
  assert(!staffStreet('station'));
  const name=findShop(5).staff[0].name;
  assert(staffStreet('wutong'));
  assert.equal(findShop(5).staff[0].name,name);
  assert.equal(findShop(1).staff.length,outside);
  assert.equal(findShop(2).staff[1].role,'放映员');
  assert.equal(findShop(4).staff[1].role,'店长');
  assert.equal(profit()-before,p.delta);
  assert.equal(state.cash,cash);
  assert(!staffStreet('wutong'));
  console.log('PASS 整街补空岗、专业岗位优先、工资与预测相符，保留原有员工');
});

test(function contractLedger(){
  for(let d=0;d<3100;d+=30){
    for(const key of orderKeys(d)){
      const b=orderBrief(key);
      assert(b.title && PEOPLE[b.host] && b.ids.every(id=>BIZ[id]));
    }
  }
  for(const mode of ['regular','rush','addShop']){
    state=newState();state.level=3;state.cash=1e5;
    openStreet('station');
    selectStreet('station');
    buildShop('station-1','wenjudian'); closeModal();
    selectStreet('wutong');
    assert(!signOrder('m3','wutong',false));
    buildShop('d1','wenjudian'); closeModal();
    buildShop('d3','zaodiantan'); closeModal();
    const cash=state.cash,start=state.totalRevenue;
    const p=orderPlan('m3','wutong',mode!=='regular');
    assert(signOrder('m3','wutong',mode!=='regular'));
    assert.equal(state.cash,cash-p.bond);
    assert(!signOrder('m3','station',false));
    assert(!signOrder('y1992','wutong',false));
    if(mode==='addShop'){buildShop('d4','baokanting');closeModal();}
    const funds=state.cash;
    selectStreet('station');
    for(let n=1;n<=14;n++){
      advanceDay();
      if(n===7){
        const progress=state.order.sales;
        state=load();
        assert.equal(state.order.sales,progress);
        assert.equal(state.order.goal,p.goal);
      }
    }
    const expected=shopByDoor('d1').monthRevenue+(shopByDoor('d4')?.monthRevenue||0);
    assert.equal(state.order,null);
    assert.equal(state.lastOrder.sales,expected);
    if(mode!=='addShop') assert.equal(expected,p.base);
    const win=mode!=='rush';
    assert.equal(state.ordersDone,win?1:0);
    assert.equal(state.cash-funds-(state.totalRevenue-start),win?p.bond+p.bonus:0);
    assert.equal(state.npcs.principal.favor,win?(mode==='regular'?3:7):0);
    assert(!signOrder('m3','station',false));
    save();state=load();
    assert.equal(state.lastOrder.sales,expected);
    assert(!signOrder('y1992','wutong',false));
    while(state.day<30){
      advanceDay();
      if(pendingEvent) resolveEvent('ok');
    }
    assert(!signOrder('m3','station',false));
    assert(signOrder('y1992','wutong',false));
  }
  console.log('PASS 联销合同按街计实收，普通与加急、逾期、追加新店、跨街跨月与读档');
});

test(function specialties(){
  state=newState();state.level=10;state.cash=1e8;
  for(const [id,routes] of Object.entries(RECIPES)){
    assert.notEqual(routes[0].partner,routes[1].partner);
    for(const r of routes){
      assert(BIZ[r.partner] && r.partner!==id);
      assert(!(BIZ[id].size==='large' && BIZ[r.partner].size==='large'));
    }
  }
  assert(openStreet('station'));
  buildShop('d1','wenjudian');closeModal();
  const target=shopByDoor('d1');
  for(const d of ['d3','d4','d6']){
    buildShop(d,'xiaomaibu');closeModal();
    const shop=shopByDoor(d);
    shop.tracks=[4,0];
    shop.hard=shop.equip=2;
  }
  selectStreet('station');
  buildShop('station-1','wenjudian');closeModal();
  const other=shopByDoor('station-1');
  state.day=31;
  const before=predictedDaily(target),outside=predictedDaily(other);
  const calc=()=>streetNetwork(target,state.shops);
  assert.equal(calc().referral,0);
  assert(investRoute(2,0));
  assert.equal(calc().referral,12);
  assert(predictedDaily(target)>before);
  assert.equal(predictedDaily(other),outside);
  assert(investRoute(3,0));
  const highest=predictedDaily(target);
  assert(investRoute(4,0));
  assert.equal(calc().referral,24);
  assert.equal(highest,predictedDaily(target));
  assert(dropRoute(3,0) && dropRoute(4,0) && dropRoute(2,0));
  assert.equal(predictedDaily(target),before);
  assert.deepEqual(referralTargets(findShop(2)),[]);
  selectStreet('wutong');
  changeBusiness('d6','zahuo',true);closeModal();
  const otherClient=shopByDoor('d6');
  assert.equal(otherClient.bizId,'zahuo');
  assert(otherClient);
  const flagship=findShop(2);
  flagship.tracks=[6,6];
  assert.equal(calc().referral,12);
  assert.equal(streetNetwork(otherClient,state.shops).referral,12);
  assert(dropRoute(2,0) && dropRoute(2,0));
  assert.equal(calc().referral,0);
  assert.equal(streetNetwork(otherClient,state.shops).referral,12);
  console.log('PASS 100 条招牌带客搭配、外街隔离、叠加上限与撤回');
});
