import {test} from './harness.mjs';

test(function mapPlans(){
  state=newState();
  assert.equal(Object.keys(BIZ).length,50);
  assert.equal(EXPANSION_DOORS.length,67);
  for(const id of STREET_IDS){
    const base=STREETS[id], ex=STREET_EXPANSION[id], outer=ex.doors.find(d=>d.size==='small');
    state.level=10;
    state.cash=1e8;
    if(id!==FIRST_STREET) assert(openStreet(id));
    selectStreet(id);
    assert(!expandStreet(id),'without operating shops');
    assert(!hasOpenDoor(outer));
    assert.equal(slotBuilding(id,'X'),undefined);
    assert(!mapGridHTML().includes('data-door="'+outer.id+'"'));
    buildShop(outer.id,'xiaomaibu');
    assert.equal(shopByDoor(outer.id),undefined);
    assert.equal(facilityPlan(id,'X'),null);
    for(const door of base.doors.filter(d=>d.size==='small').slice(0,2)){
      buildShop(door.id,'xiaomaibu');closeModal();
    }
    state.level=ex.level-1;
    assert(!expandStreet(id),'level restriction');
    state.level=10;
    state.cash=ex.fee-1;
    assert(!expandStreet(id),'cannot overspend');
    state.cash=ex.fee+1e6;
    const cash=state.cash, prior=totalFootTraffic(id,20);
    assert(expandStreet(id));
    assert.equal(state.cash,cash-ex.fee);
    assert(!expandStreet(id),'cannot pay twice');
    assert(hasOpenDoor(outer));
    assert.equal(streetLayout(id).phase,1);
    assert(totalFootTraffic(id,20)>prior);
    assert.equal((mapGridHTML().match(/class="raw-land/g)||[]).length,5);
    assert(mapGridHTML().includes('data-door="'+outer.id+'"'));
    assert(Object.entries(base.blocks).every(([k,v])=>streetLayout(id).blocks[k]===v));
    buildShop(outer.id,'xiaomaibu');closeModal();
    assert(shopByDoor(outer.id));
    for(const slot of ['X','Y']){
      const previous=dailyTraffic(id,slot,20);
      for(let n=1;n<=3;n++){
        const plan=facilityPlan(id,slot), before=state.cash;
        assert(upgradeFacility(id,slot));
        assert.equal(facilityLevel(id,slot),n);
        assert.equal(state.cash,before-plan.cost);
      }
      assert(!upgradeFacility(id,slot));
      assert(dailyTraffic(id,slot,20)>previous);
      assert(WORKS[slotBuilding(id,slot)].length===2);
      assert(investWork(id,slot,0),'facility and community project are independent');
      // 共建双选：另一项照样能做，各算各的等级，效果叠加，花费合并记账
      const w=()=>state.streets[id].works[slot],mode=WORKS[slotBuilding(id,slot)][1][1],was=workBreakdown(id)[mode]||0,spent=w().paid,cost=workPlan(id,slot,1).cost;
      assert(workPlan(id,slot,1).level===1&&investWork(id,slot,1)&&w().index===0&&w().level===1&&w().second===1&&w().paid===spent+cost);
      forgetBuildings();assert.equal(workBreakdown(id)[mode],was+1);
    }
    save(); state=load();
    assert(state.streets[id].expanded && shopByDoor(outer.id));
    assert.equal(facilityLevel(id,'X'),3);
    assert.equal(state.streets[id].works.X.level,1);assert.equal(state.streets[id].works.X.second,1);
    const malformed=JSON.parse(JSON.stringify(state));
    malformed.streets[id].expanded=false;
    const repaired=normalizeState(malformed);
    assert(!repaired.shops.some(s=>s.doorId===outer.id));
    assert(!repaired.streets[id].facilities.X && !repaired.streets[id].works.X);
  }
  assert.equal(Object.keys(DISTRICT_INCIDENTS).length,7);
  console.log('PASS 五图扩建、锁定/开放及现有坐标、设施三级、共建与存档恢复');
});

test(function competitionEconomy(){
  state=newState();
  state.level=10;state.cash=1e8;openStreet('station');
  const s=(door,b)=>businessPlan(doorById(door),BIZ[b]).shop;
  const old=s('d1','xiuche'), same=s('d4','xiuche'), similar=s('d3','clock'), unrelated=s('d6','xiaomaibu');
  // d3 和 d4 纵向相邻；d1 距 d3 较远。
  state.shops=[old];
  const alone=forecast(old).profit;
  assert.equal(streetNetwork(old,[old,unrelated]).competition,0);
  assert.equal(streetNetwork(old,[old,s('station-1','xiuche')]).chain,4);
  const base=streetNetwork(old,[old,similar]).competition;
  assert.equal(base,6);
  state.shops=[old,same,similar];
  assert(forecast(old).profit<alone);
  assert.equal(streetNetwork(similar,state.shops).nearby,1);
  assert(streetNetwork(similar,state.shops).competition>6);
  const before=streetNetwork(old,state.shops).competition;
  old.tracks=[2,0];
  assert(streetNetwork(old,state.shops).competition<before);
  const ctx=quoteContext(old);
  const actual=dayQuote(old,state.day,ctx).daily;
  const clean=dayQuote(old,state.day,{...ctx,network:{...ctx.network,competition:0}}).daily;
  assert(actual<clean);
  console.log('PASS 同业、相近业态、紧邻竞争、差异化经营、跨街连锁及利润试算');
});

test(function crisisRecovery(){
  state=newState(); state.level=10; state.cash=1e8;
  for(const id of STREET_IDS.slice(1)) assert(openStreet(id));
  for(const [key,e] of Object.entries(DISTRICT_INCIDENTS)){
    selectStreet(e.street);
    const local=STREETS[e.street].doors.find(d=>d.size==='small');
    const b=Object.values(BIZ).find(b=>b.size==='small' && b.tier===1 && e.groups.includes(b.sector)) ||
      Object.values(BIZ).find(b=>b.size==='small' && !b.year && e.groups.includes(b.sector));
    buildShop(local.id,b.id); closeModal();
    assert(!availableCrises().includes(key));
    state.streets[e.street].expanded=true;
    assert(availableCrises().includes(key));
    const rest=crisisPlan(key,'wait'), temporary=crisisPlan(key,'adapt');
    assert(temporary.loss<rest.loss && temporary.days<rest.days);
    const cash=state.cash, full=crisisPlan(key,'repair');
    presentCrisis(key); save();closeModal();state=load();restoreDecision();
    assert.equal(pendingEvent.scene,key);
    resolveEvent('repair');
    assert.equal(cash-state.cash,full.fee);
    assert.equal(state.effects.length,0);
    presentCrisis(key); resolveEvent('wait');
    const shop=shopByDoor(local.id);
    assert(eventMult(shop)<1);
    assert.equal(eventMult(shop,state.day+rest.days),1);
    assert(!availableCrises().includes(key));
    assert(state.effects.every(x=>x.street===e.street));
    state.effects=[];
  }
  console.log('PASS 五街突发事件、付费/临时/等待、读档续选、行业与街区隔离、按期恢复');
});
