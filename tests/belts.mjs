import {test} from './harness.mjs';

test(function roadsAndOldSave(){
  state=newState();state.level=10;state.cash=1e8;
  assert(!buildBelt('academy'));
  for(const id of STREET_IDS){
    if(id!==FIRST_STREET) assert(openStreet(id));
    const base=STREETS[id],first=STREET_EXPANSION[id],belt=STREET_BELTS[id];
    assert(!buildBelt(id));
    state.streets[id].expanded=true;
    assert(!buildBelt(id));
    const legacyBlocks=streetLayout(id).blocks;
    const reopened=normalizeState(JSON.parse(JSON.stringify(state)));
    assert(!reopened.streets[id].belt);
    assert(!hasOpenDoor(belt.doors[0],reopened.streets));
    selectStreet(id);
    for(const door of base.doors.filter(d=>d.size==='small').slice(0,3)){
      buildShop(door.id,'xiaomaibu');closeModal();
    }
    const before=state.cash;
    assert(buildBelt(id));assert.equal(state.cash,before-belt.fee);assert(!buildBelt(id));
    const st=streetLayout(id);
    assert.equal(st.size,first.size+3);
    assert(Object.entries(legacyBlocks).every(([k,v])=>st.blocks[k]===v));
    const used=new Set();
    for(const [x,y,w,h] of Object.values(st.blocks)){
      for(let i=x;i<x+w;i++) for(let j=y;j<y+h;j++){
        assert(i!==st.roadX && i!==st.beltRoad && j!==st.roadY && j!==st.beltRoad,id+' 压路');
        assert(i<=st.size && j<=st.size && !used.has(i+','+j),id+' 重叠');
        used.add(i+','+j);
      }
    }
    assert.equal(used.size,(st.size-2)**2,id+' 缺地块');
    assert.equal((mapGridHTML().match(/class="road /g)||[]).length,4*st.size-4);
    const door=belt.doors[0];buildShop(door.id,'xiaomaibu');closeModal();
    assert(upgradeFacility(id,'U'));save();state=load();
    assert(hasOpenDoor(door)&&shopByDoor(door.id));
    assert.equal(facilityLevel(id,'U'),1);
    const bad=JSON.parse(JSON.stringify(state));bad.streets[id].expanded=false;
    const repaired=normalizeState(bad);
    assert(!repaired.streets[id].belt&&!repaired.shops.some(s=>s.doorId===door.id));
  }
  assert.equal(streetKeys().length,7);
  assert.equal(CITY_DOOR_COUNT,268);
  console.log('PASS 七街二期道路和铺位无重叠、旧坐标不变、旧档不自动开二期');
});

test(function sandboxFillAndTraffic(){
  state=newState();
  assert(!sandboxAction('level'));
  tourReturn={mode:'sandbox'};
  state.day=2280;state.level=10;state.cash=1e6;
  sandboxOpenAll(); sandboxFill(streetKeys());
  assert.equal(state.shops.length,268);
  assert.equal(new Set(state.shops.map(s=>s.doorId)).size,268);
  sandboxMax(streetKeys());
  assert(state.shops.every(s=>s.hard===5&&s.equip===5&&dualMaster(s)&&staffInfo(s).full&&staffInfo(s).specialOk));
  assert(streetKeys().every(id=>facilityLevel(id,'U')===3));
  const art=walkersHTML();
  assert(art.includes('street-car')&&art.includes('commuter-bike')&&art.includes('walker'));
  assert.equal((art.match(/street-vehicle street-car/g)||[]).length,2);
  console.log('PASS 沙盒正式进度防线、全城满铺满级及联络路车流');
});
