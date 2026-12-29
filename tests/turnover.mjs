import {test} from './harness.mjs';

const at=(y,m=1)=>(y-1992)*360+(m-3)*30;
test(function heirsAndNames(){
  state=newState();state.level=10;
  assert.equal(Object.keys(BIZ).length,50);
  for(const h of HEIRS){
    const b=BIZ[h.id],old=BIZ[h.from];
    assert(b.size===old.size&&b.sector===old.sector&&h.year<h.gone,h.id);
    assert.equal(RECIPES[h.id].length,2);
    for(const r of RECIPES[h.id]) assert(r.nodes.length===TRACK_MAX&&BIZ[r.partner]&&BIZ[r.partner].id!==h.id,h.id+r.title);
    for(const slot of [0,1]) for(const [name,key] of FITOUTS[h.id][slot]) assert(name&&FIT_RULES[key],h.id+name+key);
    assert(DISPLAYS[h.id].includes('<'));
    // 上市前开不了新行当，收场后开不了老行当。
    state.day=at(h.year)-1;assert(businessLock(b));assert(!tradePool().includes(b));
    state.day=at(h.year);assert(!businessLock(b),h.id);assert(aging(h.from));assert(!businessLock(old));
    state.day=at(h.gone);assert(businessLock(old).includes(h.name));assert(!tradePool().includes(old)&&tradePool().includes(b));
    // 两行放在同一间铺子里：到最后一年，新行当更赚钱。
    state.day=at(h.gone)-200;
    const door=STREETS.wutong.doors.find(d=>d.size===b.size);
    assert(settledProfit(businessSetup(door,b))>settledProfit(businessSetup(door,old)),h.id+' 接班后更赚');
  }
  state.day=at(1995);assert.equal(BIZ.xiaomaibu.name,'小卖部');assert.equal(eraNews(1995),'');
  state.day=at(2002);assert.equal(BIZ.xiaomaibu.name,'便利店');assert.equal(BUILDINGS.market.name,'生鲜市场');
  assert(eraNews(2000).includes('录像厅从街上消失')&&eraNews(2000).includes('电玩城'));
  assert(seasonIssue(6)[2].split(' ').every(id=>!retired(id)));
  assert(!seasonIssue(6)[1].includes('录像带'));
  assert(publicPortrait('market').includes('生 鲜')&&publicPortrait('market','neon',2).includes('生 鲜'));
  for(const [id,text] of Object.entries({hotel:'>楼<',clinic:'社区医院',library:'图 书 馆',post:'邮 政',canteen:'餐 厅'})) assert(publicPortrait(id).includes(text),id);
  const front={bizId:'xiaomaibu',tracks:[0,0]},looks=[1994,1998,2003].map(y=>storefront(front,'original',at(y,6)));
  assert.equal(new Set(looks).size,3,'门脸每个年代不一样');
  state.day=at(1994);assert(publicPortrait('market').includes('集 贸')&&publicPortrait('market','neon',2).includes('集 贸'));
},{at});

test(function lastDay(){
  state=newState();closeModal();state.level=10;state.cash=1e6;state.streets.station=newStreet();
  const put=(street,biz,skip=0)=>placeShop(streetLayout(street).doors.filter(d=>d.size===BIZ[biz].size&&!shopByDoor(d.id))[skip],BIZ[biz]);
  state.day=at(1999,12);
  const a=put('wutong','luxiang'),b=put('station','luxiang'),c=put('station','pager'),keep=put('wutong','xiaomaibu');
  Object.assign(a,{hard:3,equip:3,tracks:[6,2],prosperity:70,rented:false,facade:{style:'brick',day:0,paid:0}});
  a.staff=[{name:'老周',role:BIZ.luxiang.special,service:90,salary:900}];
  assert(agingBanner(a).includes('2000'));assert.equal(agingBanner(keep),'');
  // 提前转型：付钱，保留投入。
  const cash=state.cash,price=heirCost(b);
  assert(modernize(b.id));assert.equal(state.cash,cash-price);assert.equal(b.bizId,'dvdrent');
  assert(!modernize(keep.id));
  // 过元旦，剩下的一家收场；读档后问题还在，选完才走。
  Object.assign(state,{nextRandomDay:1e9,nextSiteDay:1e9,buildingIds:['home','office','police','office']});Object.assign(state.flags,{rumor:true,schoolMoved:true,officeBuilt:true});
  for(let i=0;i<40&&!pendingEvent;i++){ advanceDay();if(pendingEvent&&pendingEvent.id!=='retire') resolveEvent(pendingEvent.choices.find(x=>!x.disabled).choice); }
  assert.equal(pendingEvent.id,'retire');assert.equal(getDate(state.day).year,2000);
  pendingEvent=null;closeModal();restoreDecision();assert.equal(pendingEvent.id,'retire');
  resolveEvent('full');
  assert.deepEqual([a.bizId,a.hard,a.equip,a.rented,a.facade.style],['dvdrent',3,3,false,'brick']);
  assert.equal(a.tracks.join(),'4,2');assert.equal(a.staff[0].role,'店员');assert.equal(a.staff[0].name,'老周');
  assert.equal(c.bizId,'pager');
  // 不花钱的一条路永远走得通。
  state.cash=0;state.day=at(2002);c.equip=2;c.tracks=[3,3];assert(presentRetire());
  assert(pendingEvent.choices[0].disabled);resolveEvent('plain');
  assert.equal(c.bizId,'simcard');assert.equal(c.equip+c.tracks[0]+c.tracks[1],0);assert(!presentRetire());closeModal();
  const back=normalizeState(JSON.parse(JSON.stringify(state)));
  assert.equal(back.shops.length,4);assert.equal(back.shops.find(s=>s.id===c.id).bizId,'simcard');
  // 接班的店仍算老行当的清单：合同、挑战、专线搭档、行业推广。
  assert(ownsBiz('pager')&&kinIn(['luxiang'],'dvdrent'));
  // 名店录不再要求开不成的行当。
  assert(!masterable('luxiang'));state.masters.luxiang=shopSnapshot(a,10);assert(masterable('luxiang'));
},{at});

test(function bulkAndLongRun(){
  state=newState();startTour();if(modalOpen) closeModal();
  state.day=at(1999,6);state.cash=5e6;
  const o={...newOffice(),view:'renew',share:.85},p=officePlan(o),old=agingShops().length;
  assert(old>0);assert.equal(p.steps,old);assert(approveOffice(p.cost,p.steps,o));assert.equal(agingShops().length,0);
  // 一路开到 2006 年：没有收场的行当留在街上。
  state.day=at(2005,12);state.nextRandomDay=1e9;state.shady.on=false;
  for(let i=0;i<120;i++){ advanceDay();while(pendingEvent) resolveEvent(pendingEvent.choices.find(c=>!c.disabled).choice);if(modalOpen) closeModal(); }
  assert(state.shops.every(s=>!retired(s.bizId)));
  tabHomeHTML();mapGridHTML();openPaper();openMasters();closeModal();
  for(let i=0;i<30;i++) assert(!retired(freshFad().biz[0]));
  console.log('PASS 八个行当接班、改名、收场事件、总账房转型与名店录');
},{at});
