import {test} from './harness.mjs';

test(function maps(){
  for(const step of [0,1,2]) for(const r of REGION_IDS){
    state=newState();state.regions[r]=step;
    const g=regionPlan(r),isRoad=crossTiles(g.roads),used=new Set();
    for(const l of landsOf(r)){
      const [x,y,w,h]=l.rect;
      assert(x>=1&&y>=1&&x+w-1<=g.cols&&y+h-1<=g.rows,l.name+' 出界');
      for(let i=x;i<x+w;i++) for(let j=y;j<y+h;j++){ assert(!isRoad(i,j)&&!used.has(i+','+j),l.name+' 压路或重叠');used.add(i+','+j); }
      assert(l.level>=g.level&&l.level<=10);
    }
    // 每格都有地貌或路，地块四周通路
    const cells=new Set();for(const [k,x,y,w,h] of [...g.scenery,...g.roads.map(q=>['road',...q])]) for(let i=x;i<x+w;i++) for(let j=y;j<y+h;j++) cells.add(i+','+j);
    if(step) assert(cells.size>=g.cols*g.rows-g.cols&&[...cells].every(c=>{ const [i,j]=c.split(',').map(Number);return i>=1&&j>=1&&i<=g.cols&&j<=g.rows; }),r+' 有空格或出界');
    state.ui.region=r;state.level=10;
    assert(!/NaN|undefined/.test(regionPicture(r)+regionGridHTML()+regionHeadHTML()+regionNav(r)+regionTraffic()),r);
  }
  assert.equal(Object.keys(BIZ).length,50);
});

test(function regionGrowth(){
  for(const r of REGION_IDS){
    state=newState();closeModal();state.cash=1e10;
    const first=landsOf(r).length;assert(!growRegion(r)&&regionGrowPlan(r).reason.includes('级'));state.level=10;
    assert(!growRegion(r)&&regionGrowPlan(r).reason.includes('先用上'));
    const late=allLots(r).find(l=>l.step===2);
    if(LANDS[late.id]) assert(landPlan(late.id,'home',0).reason.includes('扩建'));
    if(FIRMS[late.id]) assert.equal(placeBid(late.id,1,3),null);
    if(PLOTS[late.id]) assert(!buildPlot(late.id,Object.values(VENUES).find(w=>w.area===r).id));
    if(DOCKS[late.id]) assert(!buildDock(late.id));
    const fill=()=>{ for(const l of landsOf(r)){
      if(LANDS[l.id]) investLand(l.id,l.fit,1);
      if(FIRMS[l.id]&&!firmOf(l.id)) placeBid(l.id,1,3,true)?.win||(state.day+=180,buyout(l.id));
      if(PLOTS[l.id]) buildPlot(l.id,Object.values(VENUES).filter(w=>w.area===r)[(l.rect[0]+l.rect[1])%11].id);
      if(DOCKS[l.id]) buildDock(l.id);
    } };
    for(const step of [1,2]){
      fill();const p=regionGrowPlan(r),cash=state.cash;assert.equal(p.reason,'',r);openRegionGrow(r);closeModal();
      assert(growRegion(r)&&state.cash===cash-p.cost&&landsOf(r).length===first+(r==='lake'||r==='cbd'?4:3)*step);
      state=normalizeState(JSON.parse(JSON.stringify(state)));assert(regionStep(r)===step);
    }
    fill();assert(regionUsed(r)===landsOf(r).length,r+' 新地块都能用上');
    state.ui.region=r;state.day+=300;tickAreas();closeModal();pendingEvent=null;
    assert(!/NaN|undefined/.test(regionPicture(r)+regionGridHTML()+regionHeadHTML()+regionNav(r)),r);
    assert(!growRegion(r));openRegionGrow(r);openHoldings();closeModal();
  }
  // 北美线、保税仓、疏港铁路
  state=newState();state.level=10;state.cash=1e9;state.regions.port=2;
  for(const d of ['b4','customs','customs','customs']) assert(buildDock(d));
  assert(wayLock('america'));const base=voyage('b4',{cargo:'toy',dest:'europe',ins:true});
  for(const d of ['deep','bond','railyard']) assert(buildDock(d));
  assert(!wayLock('america')&&exportRate()===13);const more=voyage('b4',{cargo:'toy',dest:'europe',ins:true});
  assert(more.load>base.load&&more.sale/more.load>base.sale/base.load);
  for(const [id,w] of Object.entries(VENUES)) assert(WORK_ART[id]&&[...w.likes,...w.hates].every(t=>VENUES[t]?.area===w.area));
  for(const [area,sets] of Object.entries(AREA_SETS)) assert(sets.every(s=>s[1].every(t=>VENUES[t].area===area)));
});

test(function publicShares(){
  state=newState();closeModal();state.level=10;state.cash=1e8;state.nextRandomDay=1e9;
  for(const id of STREET_IDS){ if(id!==FIRST_STREET) openStreet(id);Object.assign(state.streets[id],{expanded:true,belt:true,third:true,south:3}); }
  const {id,slot}=shareSpots('city').find(r=>r.id==='station'),profit=state.cumProfit;
  assert.equal(slotBuilding(id,slot),'rail');
  for(const bad of [50,100,0,-5,12.5]) assert(!buyShare(id,slot,bad),'最多 49%');
  assert(!PUBLIC_OWNED.has('police')&&!PUBLIC_OWNED.has('home')&&!shareHTML('wutong','D').includes('参股')&&shareHTML('wutong','C').includes('参股'));
  let cash=state.cash;const p=sharePlan(id,slot,10);assert(buyShare(id,slot,10)&&state.cash===cash-p.cost&&heldPct(id,slot)===10);
  const was=publicYield(id,slot);assert(upgradeFacility(id,slot)||true);
  assert(buyShare(id,slot,49)&&!buyShare(id,slot,49)&&heldPct(id,slot)===49);
  assert(publicYield(id,slot)>=was);
  // 回本一到三年，买了当天退会亏
  const o=shareOf(id,slot),months=o.paid/(publicYield(id,slot)*.49);assert(months>12&&months<36,'回本 '+months);assert(shareWorth(id,slot)<o.paid);
  assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(state))).shares,state.shares);
  cash=state.cash;const sum=shareMonth();assert(sum>0&&state.cash===cash+sum&&state.shares.last===sum&&state.cumProfit===profit);
  assert(sellShare(id,slot)&&!heldPct(id,slot));
  const b=shareBatch('city');cash=state.cash;assert(b.rows.length>15&&b.cost<=cash/2&&!buyShareBatch('city',b.cost+50)&&buyShareBatch('city',b.cost)&&state.cash===cash-b.cost);
  assert(Object.values(state.shares.lots).every(o=>o.pct<=49));openShares('city');openShares('street');closeModal();
  // 酒店、夜市、汽车城这些也能入股；每一处的回本都在一到四年
  for(const k of ['hotel','grandhotel','nightmarket','autocity','mall','foodcourt','funfair']) assert(PUBLIC_OWNED.has(k)&&BUILDINGS[k]);
  assert([...PUBLIC_OWNED].every(k=>BUILDINGS[k])&&!['police','school','home','estate','garden','library'].some(k=>PUBLIC_OWNED.has(k)));
  const names=new Set(shareSpots('city').map(r=>slotBuilding(r.id,r.slot)));assert(names.has('hotel')&&names.has('nightmarket')&&names.has('autocity'));
  for(const r of shareSpots('city')){ const m=publicValue(r.id,r.slot)/publicYield(r.id,r.slot);assert(m>9&&m<48,slotBuilding(r.id,r.slot)+' 回本 '+m); }
  // 改建后赎回
  const [key,held]=Object.entries(state.shares.lots)[0];held.building=held.building==='museum'?'bus':'museum';cash=state.cash;redeemShares();
  assert(!state.shares.lots[key]&&state.cash>cash);
  const raw=JSON.parse(JSON.stringify(state));raw.shares={lots:{'station:A':{building:'rail',pct:100},'nope:A':{building:'rail',pct:9},'wutong:C':{building:'police',pct:9}}};
  const fix=normalizeState(raw).shares.lots;assert(Object.keys(fix).length===1&&fix['station:A'].pct===49);
  delete raw.shares;delete raw.regions;const old=normalizeState(raw);assert.deepEqual([old.shares,Object.values(old.regions)],[newShares(),[0,0,0,0,0,0]]);
});

test(function property(){
  state=newState();closeModal();state.cash=1e7;state.nextRandomDay=1e9;
  const exp=state.cumProfit;
  assert.equal(landPlan('shuiku','home',0).reason,'3 级开放');
  assert(!investLand('shuiku','home',0));
  state.level=6;
  const p=landPlan('laoji','shops',0),cash=state.cash;
  assert(investLand('laoji','shops',0)&&!investLand('laoji','shops',0));
  assert.equal(state.cash,cash-p.cost);
  // 钉子户：弹窗能随存档恢复，三种选择各有代价。
  state.day+=20;tickLand();assert.equal(pendingEvent.id,'holdout');
  state=normalizeState(JSON.parse(JSON.stringify(state)));closeModal();pendingEvent=null;restoreDecision();
  assert.equal(pendingEvent.id,'holdout');
  resolveEvent('around');assert(lotOf('laoji').cut&&lotOf('laoji').ask==null);closeModal();
  state.day=lotOf('laoji').until;tickLand();assert.equal(pendingEvent.id,'opening');
  resolveEvent('cheap');closeModal();
  const lot=lotOf('laoji');assert(lot.mode==='cheap'&&lot.left===landUnits(LANDS.laoji,lot));
  const rent=monthlySales('laoji',lot,'rent');assert(rent.sold===0&&rent.income>0);
  assert(monthlySales('laoji',lot,'dear').sold<monthlySales('laoji',lot,'sell').sold);
  assert(monthlySales('laoji',lot,'sell').sold<monthlySales('laoji',lot,'cheap').sold);
  const same=normalizeState(JSON.parse(JSON.stringify(state)));assert.deepEqual(same.land,state.land);
  const before=lotValue('laoji');assert(buildWorks('north'));assert(lotValue('laoji')>before);
  let n=0;while(lot.stage==='open'&&n++<40){ const c=state.cash,was=lot.earned;landMonth();assert.equal(state.cash-c,lot.earned-was); }
  assert(lot.stage==='sold'&&lot.left===0&&lot.earned>lot.paid,'顺势开发应有赚');
  assert.equal(state.cumProfit,exp);
  assert(houseIndex(480)>houseIndex(1500)&&houseIndex(2800)>houseIndex(1500));
  // 选错产品、高点拿地、低谷甩卖：会亏。
  state.day=480;state.level=10;assert(investLand('caiba','park',2));
  const bad=lotOf('caiba');openLot('caiba',bad);state.day=1500;assert(dumpLot('caiba')&&bad.earned<bad.paid);
  // 坏档
  const raw=JSON.parse(JSON.stringify(state));raw.land={lots:{caiba:{stage:'open',product:'zzz'},nope:{},shuiku:{stage:'open',product:'home',deal:1,left:9999,mode:'x'}},works:{north:99}};
  const fixed=normalizeState(raw).land;assert(!fixed.lots.caiba&&fixed.lots.shuiku.left<200&&fixed.lots.shuiku.mode==='sell'&&fixed.works.north===3);
  delete raw.land;delete raw.firms;const old=normalizeState(raw);assert.equal(normalizeState({...raw,ui:{}}).ui.zoom,0,'旧存档按标准大小打开');assert.deepEqual([old.land,old.firms],[newLand(),newFirms()]);
});

test(function streetDeveloper(){
  state=newState();closeModal();state.level=10;state.cash=1e7;state.nextRandomDay=1e9;state.nextSiteDay=1e9;
  Object.assign(state.streets.wutong,{expanded:true,belt:true});
  openVillage('wutong');const c=state.cash;
  assert(pendingEvent.choices.some(x=>x.choice==='v2'));
  resolveEvent('v2');closeModal();assert(state.cash<c&&state.streets.wutong.village.plan===2);
  state=normalizeState(JSON.parse(JSON.stringify(state)));assert.equal(state.streets.wutong.village.plan,2);
  state.day+=VILLAGE_DAYS[2];tickVillages();
  assert.equal(lotOf('s-wutong').stage,'open');
  state=normalizeState(JSON.parse(JSON.stringify(state)));closeModal();
  assert(lotOf('s-wutong')&&monthlySales('s-wutong').income>0);
  openLandBook();openLand('s-wutong');closeModal();
});

test(function renewals(){
  state=newState();closeModal();state.level=10;state.cash=1e9;state.nextRandomDay=1e9;state.day=2400;
  for(const id of ['laoji','caiba','shuiku']){ assert(investLand(id,LANDS[id].fit,1));openLot(id,lotOf(id)); }
  assert(!renewStep('guoyuan','face')&&!renewLot('guoyuan','face')&&!renewLot('laoji','nope'));
  const id='laoji',lot=lotOf(id),v=lotValue(id),r=monthlySales(id,lot,'rent').income;
  for(const k of Object.keys(RENEWS)) for(let i=0;i<3;i++){
    const p=renewStep(id,k),cash=state.cash,paid=lot.paid,was=[lotValue(id),monthlySales(id,lot,'rent').income];
    assert(renewLot(id,k)&&cash-state.cash===p.cost&&lot.paid-paid===p.cost);
    assert(Math.abs(lotValue(id)-was[0]-p.value)<=2&&Math.abs(monthlySales(id,lot,'rent').income-was[1]-p.rent)<=2&&p.rent>0);
  }
  assert(!renewLot(id,'care'));
  assert(Math.abs(lotValue(id)/v-1.39)<.01&&Math.abs(monthlySales(id,lot,'rent').income/r-1.39*1.6)<.01);
  assert(lot.paid<v*3);
  const same=normalizeState(JSON.parse(JSON.stringify(state)));assert.deepEqual(same.land,state.land);
  // 没钱办不了
  const kept=state.cash;state.cash=10;assert(!renewLot('caiba','face')&&!renewAllPlan().rows.length);openLand('caiba');openRenewAll();closeModal();state.cash=kept;
  // 改用途：来回改只会亏；卖过就不能改
  const other=Object.keys(PRODUCTS).find(k=>k!==lotOf('caiba').product),worth=lotValue('caiba');openReuse('caiba');
  assert(reuseLot('caiba',other)&&lotOf('caiba').left===landUnits(LANDS.caiba,lotOf('caiba'))&&lotValue('caiba')<worth);
  assert(reuseLot('caiba',LANDS.caiba.fit)&&lotValue('caiba')===worth);
  lotOf('caiba').left--;assert(!reuseLot('caiba',other));
  // 一键：每次不超过一半资金，单子对不上不办，点到没有为止；在售的盘涨价要比花费多
  setSale('shuiku','rent');
  for(let n=0;;n++){ const p=renewAllPlan();if(!p.rows.length) break;assert(n<9&&p.cost<=state.cash/2&&!renewAll('',p.cost+1));const was=['laoji','caiba','shuiku'].reduce((m,x)=>m+lotValue(x),0),c=state.cash;openRenewAll();assert(renewAll('',p.cost)&&c-state.cash===p.cost);
    assert(Math.abs(['laoji','caiba','shuiku'].reduce((m,x)=>m+lotValue(x),0)-was-p.value)<20); }
  assert(renewSum(lotOf('shuiku'))===9&&!renewLv(lotOf('caiba'),'care'));
  // 清盘再买回：倒手必亏，改造还在，先出租
  const got=state.cash;assert(!buyBack(id));lot.mode='dear';while(lot.stage==='open') landMonth();
  state.cash=1;assert(!buyBack(id));state.cash=got;openLand(id);
  const price=buybackCost(id);assert(price>wholeValue(id,lot)*1.15);assert(buyBack(id)&&lot.mode==='rent'&&renewSum(lot)===9&&lot.left===landUnits(LANDS[id],lot));
  openLand(id);openLandBook();closeModal();state.ui.region=LANDS[id].region;assert(!/NaN|undefined/.test(regionPicture(LANDS[id].region)+regionGridHTML()+regionHeadHTML()));
  const raw=JSON.parse(JSON.stringify(state));raw.land.lots.laoji.ups={face:99,gear:'x',zzz:2};assert.deepEqual(normalizeState(raw).land.lots.laoji.ups,{face:3});
});

test(function firms(){
  state=newState();closeModal();state.cash=1e8;state.day=600;
  assert.equal(placeBid('canfactory',1,3),null);
  state.level=10;
  for(const id of Object.keys(FIRMS)) for(const r of Object.keys(RIVALS)) for(const day of [0,200,900,2500]){
    const b=rivalBid(id,r,day);state.day=day;const [lo,hi]=rivalRange(id,r);assert(b>=lo&&b<=hi);assert.equal(b,rivalBid(id,r,day));
  }
  // 标价越高越容易中；没有哪一档在任何时候都稳赢或必输。
  const wins=BIDS.map((_,i)=>{ let n=0;for(let q=0;q<40;q++) for(const id of Object.keys(FIRMS)) n+=bidScore(id,i,true)>=Math.max(...Object.keys(RIVALS).map(r=>rivalBid(id,r,q*90)));return n/40/Object.keys(FIRMS).length; });
  assert(wins.every((w,i)=>!i||w>wins[i-1])&&wins[0]<.3&&wins[3]>.9&&wins[2]<1,wins.join());
  state.day=600;
  let cash=state.cash;const lose=placeBid('chips',1,0);
  assert(!lose.win&&cash-state.cash<lose.cost*.01&&firmOf('chips').owner!=='me');
  assert(!buyout('chips'));state.day+=180;assert(buyout('chips')&&firmOf('chips').stake===51);
  const win=placeBid('textilemill',2,3,true);assert(win.win&&firmOf('textilemill').stake===100);
  assert.equal(placeBid('soda',2,3),null,'外企不能全资');
  // 买进当天转手一定亏。
  for(const id of Object.keys(FIRMS)) for(const day of [100,1500,2900]){ state.day=day;
    const f={owner:'me',stake:51,share:41,tech:FIRMS[id].kind==='foreign'?2:0,cap:0,stance:'steady'};
    assert(firmValue(id,f)<bidCost(id,1,0),id+day); }
  state.day=780;
  const f=firmOf('textilemill'),was=firmProfit('textilemill').mine;
  assert(upgradeFirm('textilemill','cap')&&firmProfit('textilemill').mine>was);
  assert(setStance('textilemill','price')&&firmProfit('textilemill').mine<firmProfit('textilemill',{...f,stance:'steady'}).mine);
  assert(shareDrift('textilemill')>shareDrift('textilemill',{...f,stance:'profit'}));
  const sum=state.cumProfit;cash=state.cash;firmMonth();assert(state.cash>cash&&state.cash-cash===state.firms.last&&state.cumProfit===sum);
  assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(state))).firms,state.firms);
  // 每件事每个选项都能结算、能读档恢复。
  for(const key of Object.keys(FIRM_SCENES)) for(let i=0;i<3;i++){
    assert(presentFirmScene('textilemill:'+key));
    state=normalizeState(JSON.parse(JSON.stringify(state)));closeModal();pendingEvent=null;restoreDecision();assert.equal(pendingEvent.id,'firm');
    resolveEvent('f'+i);closeModal();assert(controls(firmOf('textilemill'))&&!pendingEvent);
  }
  // 小股东不能拍板。
  placeBid('cementplant',0,3,true);assert(!upgradeFirm('cementplant','cap')&&!setStance('cementplant','price'));
  assert(sellFirm('cementplant')&&firmOf('cementplant').owner!=='me');
  // 对手提前 30 天放话，最多拿四家。
  state.firms=newFirms();closeModal();let warned=0;
  for(let i=0;i<2000;i++){ state.day++;const w=state.firms.warn;tickFirms();if(!w&&state.firms.warn){ warned++;assert.equal(state.firms.warn.until-state.day,RIVAL_WARN); } }
  assert(warned===RIVAL_HOLD&&Object.keys(state.firms.lots).length===RIVAL_HOLD);
  for(const id of Object.keys(FIRMS)) openFirm(id);openFirmBook();closeModal();
  console.log('PASS 三片新区、房产涨跌、竞标与企业经营');
});
