import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source = ['data','engine','ui'].map(name=>readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8')).join('\n');
vm.runInNewContext(source + '\n(' + scenarios.toString() + ')()', {
  assert, console, performance, localStorage:{setItem(){}},
  document:{getElementById:id=>id==='toasts'?null:{}}, render(){}
});

function scenarios(){
  const cells = new Set();
  assert.equal(Object.keys(BLOCKS).length,13);
  for(const [x,y,w=2,h=2] of Object.values(BLOCKS)){
    for(let i=x;i<x+w;i++) for(let j=y;j<y+h;j++){
      assert(i>0 && i<=9 && j>0 && j<=9 && i!==5 && j!==5);
      cells.add(i+','+j);
    }
  }
  assert.equal(cells.size,64);
  state = newState();
  assert.equal((mapGridHTML().match(/class="road /g)||[]).length,17);
  for(const d of DOORS){
    assert(BLOCKS[d.id]);
    for(const b of Object.values(BIZ).filter(b=>b.size===d.size)){
      const p = businessPlan(d,b);
      state.shops.push(p.shop);
      assert.equal(predictedDaily(p.shop),p.daily);
      assert.equal(monthlyCostEstimate(p.shop),p.cost);
      state.shops.pop();
    }
  }
  buildShop('d1','wenjudian');
  const shop = state.shops[0], daily = predictedDaily(shop);
  closeModal();
  for(let i=0;i<RUMOR_DAY;i++) advanceDay();
  assert.equal(state.decision.id,'rumor');
  closeModal();
  restoreDecision();
  assert.equal(pendingEvent.id,'rumor');
  resolveEvent('ok');
  for(let i=RUMOR_DAY;i<30;i++) advanceDay();
  assert.equal(state.monthly[0].rev,30*daily);
  assert.equal(shop.lastProfit,state.monthly[0].profit);
  assert.equal(shop.monthRevenue,0);
  assert.equal(state.cash,22000+shop.lastProfit);
  const legacy = JSON.parse(JSON.stringify(state));
  delete legacy.ledgerVersion;
  legacy.monthRevenue = 123;
  state = normalizeState(legacy);
  advanceDay();
  assert.equal(state.monthRevenue,123);
  state.nextRandomDay = 999;
  while(state.day<MOVE_DAY-1) advanceDay();
  const before = forecast(state.shops[0]);
  assert(before.site<before.daily*0.7);
  advanceDay();
  assert.equal(predictedDaily(state.shops[0]),before.site);
  assert.equal(adjacentBuildingId('d1'),null);
  resolveEvent('ok');
  const s = state.shops[0];
  s.hard = 2; s.equip = 1; s.rented = false;
  const cash = state.cash, staff = s.staff, revenue = s.monthRevenue;
  changeBusiness('d1','dajiudian',true);
  assert.equal(state.cash,cash);
  const plan = businessPlan(DOORS[0],BIZ.zaodiantan,s);
  changeBusiness('d1','zaodiantan',true);
  assert.equal(predictedDaily(s),plan.daily);
  assert.equal(s.staff,staff);
  assert.equal(s.rented,false);
  assert.equal(s.hard,2);
  assert.equal(s.equip,0);
  assert.equal(s.monthRevenue,revenue);
  assert.equal(state.cash,cash-BIZ.zaodiantan.build);
  closeModal();
  while(state.day<MOVE_DAY+OFFICE_DELAY-1) advanceDay();
  const office = forecast(s).office;
  advanceDay();
  assert.equal(predictedDaily(s),office);
  assert.equal(adjacentBuildingId('d1'),'office');
  resolveEvent('ok');
  console.log('PASS 9×9 地图、开店试算、30天月结、读档、搬迁、转行与新写字楼');

  state = newState();
  state.buildingIds = ['home','office','office','police'];
  state.flags.officeBuilt = true;
  state.cumProfit = 800000;
  // 依次用当级可租的铺面与业态，通过真实月结累积繁荣。
  for(let level=1;level<=5;level++){
    state.shops = [];
    for(const d of DOORS){
      const b = Object.values(BIZ).filter(b=>b.size===d.size && b.tier<=level).at(-1);
      if(!b) continue;
      const sh = businessPlan(d,b).shop;
      sh.rented = level<({small:2,medium:3,large:5})[d.size];
      sh.hard=3; sh.equip=2;
      sh.staff=Array.from({length:SIZE_TYPES[d.size].slots},()=>({role:b.special||'店员',service:90,salary:1000}));
      state.shops.push(sh);
    }
    state.nextRandomDay=1e6;
    state.day=180;
    for(let m=0;m<36;m++){
      for(let i=0;i<30;i++) advanceDay();
    }
    assert(state.level>=Math.min(5,level+1));
  }
  assert.equal(fameTierFor(famePoints()).name,'城市地标');
  console.log('PASS 逐级业态与满配月结，最终知名度',famePoints());
}
