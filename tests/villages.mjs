import {test} from './harness.mjs';

test(function villagePlans(){
  for(const id of Object.keys(VILLAGES)){
    const plan=STREET_PLANS[id],[kind,ax,ay,aw,ah]=plan.scenery[plan.village.area],last=STREET_LAYOUTS[id][3];
    const [x,y,w,h]=blockBounds(plan,'W');
    assert.equal([x,y,w,h].join(),plan.village.block.join());
    assert(kind==='houses'&&x>=ax&&y>=ay&&x+w<=ax+aw&&y+h<=ay+ah,id+' 超出旧村');
    const isRoad=crossTiles(plan.roads);
    assert.equal(new Set(last.doors.map(d=>d.id)).size,last.doors.length);
    for(const d of VILLAGE_LAND[id].doors){
      const [a,b,c,e]=last.blocks[d.id];let front=false;
      for(let i=a;i<a+c;i++) front||=isRoad(i,b-1)||isRoad(i,b+e);
      for(let j=b;j<b+e;j++) front||=isRoad(a-1,j)||isRoad(a+c,j);
      assert(front,id+d.name+' 不临街');
    }
    assert(PEOPLE[VILLAGES[id].who].street);
    const looks=[0,1,2].map(n=>groundArt(id,n===2?3:2,8,slot=>last.slots[slot],n));
    assert(new Set(looks).size===3&&!/NaN|undefined/.test(looks.join('')),id);
  }
  assert.notEqual(groundArt('west',2,8,()=> 'home',0,1992),groundArt('west',2,8,()=>'home',0,1998));
});

test(function redevelop(){
  state=newState();closeModal();state.level=10;state.cash=1e7;state.nextRandomDay=1e9;state.nextSiteDay=1e9;
  assert(villageHTML().includes('二期后可改造')&&!startVillage('wutong',0));
  openVillage('wutong');assert(modalOpen&&!pendingEvent);closeModal();
  Object.assign(state.streets.wutong,{expanded:true,belt:true});
  assert(!hasOpenDoor(VILLAGE_LAND.wutong.doors[0]));
  // 缓议不强拆，到期再问；随时可以从地图开工。
  openVillage('wutong');assert.equal(pendingEvent.id,'village');
  pendingEvent=null;closeModal();restoreDecision();assert.equal(pendingEvent.id,'village');
  resolveEvent('later');assert.equal(villageOf('wutong').stage,'wait');
  const cash=state.cash,cost=villageCost('wutong');
  openVillage('wutong');resolveEvent('v1');
  assert.equal(state.cash,cash-cost);assert(!startVillage('wutong',0));
  assert(villageHTML().includes('拆迁中')&&tabEventsHTML().includes('柳巷'));
  save();state=load();assert.equal(villageOf('wutong').until,VILLAGE_DAYS[1]);
  state.day=VILLAGE_DAYS[1]-1;state.nextRandomDay=1e9;state.nextSiteDay=1e9;
  const people=totalFootTraffic('wutong');
  state.day++;tickVillages();
  assert.equal(pendingEvent.id,'village-done');resolveEvent('ok');
  assert.equal(buildingName('wutong','W'),'柳巷新村');assert.equal(villageHTML(),'');
  assert(totalFootTraffic('wutong')>people+200);
  assert(activeEffects().some(e=>e.label.includes('商品房小区')));
  // 新铺面能开店，小区能升级、共建、翻新，存档往返不丢。
  const d=VILLAGE_LAND.wutong.doors[0];assert(hasOpenDoor(d));
  buildShop(d.id,'wujin');closeModal();assert(shopByDoor(d.id));
  assert(upgradeFacility('wutong','W'));assert(renovate('wutong','W','jade'));
  openBuildingInfo('estate','W');openChanges();closeModal();mapGridHTML();walkersHTML();
  save();state=load();
  assert.equal(streetLayout('wutong').phase,3);assert.equal(facilityLevel('wutong','W'),1);assert(shopByDoor(d.id));
  // 坏档：没修二期就不会有小区，铺子随之退回。
  const bad=JSON.parse(JSON.stringify(state));bad.streets.wutong.belt=false;
  const fixed=normalizeState(bad);assert(!fixed.streets.wutong.village&&!fixed.shops.some(s=>s.doorId===d.id));
  // 正常过日子时会自己来问，没钱也有路走。
  state=newState();closeModal();state.cash=0;state.level=10;state.day=100;Object.assign(state.streets.wutong,{expanded:true,belt:true});
  state.nextSiteDay=0;tickVillages();assert.equal(pendingEvent.id,'village');assert(pendingEvent.choices[1].disabled);
  resolveEvent('v0');assert.equal(villageOf('wutong').stage,'build');
  console.log('PASS 四处旧村的拆迁、小区、新铺面、缓议与存档');
});
