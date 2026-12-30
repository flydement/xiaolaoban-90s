import {test} from './harness.mjs';

test(function officeTest(){
  state=newState();
  // 新开局就能用：一家店没有时直接落在“开新店”。
  assert(mapHeadHTML().includes('data-action="office"')&&tabHomeHTML().includes('office-link'));
  openOffice();assert(modalOpen);assert.equal(office.view,'open');closeModal();
  const first=officePlan({...newOffice(),view:'open',share:.85});
  assert(first.steps>0&&first.cost<=state.cash);
  assert(approveOffice(first.cost,first.steps,{...newOffice(),view:'open',share:.85}));
  assert.equal(state.shops.length,first.steps);office=newOffice();
  startTour();if(modalOpen) closeModal();
  assert(state.shops.length>30);
  state.cash=6e6;
  const plan=o=>officePlan({...newOffice(),...o}),approve=(p,o)=>approveOffice(p.cost,p.steps,{...newOffice(),...o});
  // 分批办到没有可办的，返回又点了几次。
  const clear=o=>{ for(let n=0;;n++){ const p=plan(o);if(!p.steps) return n;assert(n<30&&p.rows.length<=OFFICE_BATCH&&approve(p,o)); } };
  const frame=JSON.stringify(state);
  const times={};
  for(const view of Object.keys(OFFICE_VIEWS)) for(const scope of ['street','city']) for(const [share] of OFFICE_SHARES){
    const at=performance.now(),p=plan({view,scope,share});
    times[view]=Math.max(times[view]||0,Math.round(performance.now()-at));
    assert(p.cost<=p.budget && p.cost<=state.cash-pendingBills(),'预算留足月底账单');
    if(view==='grow'&&scope==='street') assert(p.rows.every(r=>shopStreet(r.shop)===activeStreet()));
  }
  assert.equal(JSON.stringify(state),frame,'试算不改动任何东西');
  assert(plan({share:.85}).gain>=plan({share:.25}).gain);
  for(const kind of Object.keys(OFFICE_KINDS)){
    const p=plan({skip:Object.keys(OFFICE_KINDS).filter(k=>k!==kind)});
    assert(p.rows.every(r=>r.steps.every(s=>s.kind===kind)));
  }

  // 逐项按店内价格复核，投资单不打折也不跳门槛。
  const p=plan({});
  assert(p.steps>5);
  let total=0;
  for(const {shop,after,steps} of p.rows){
    for(let i=shop.hard+1;i<=after.hard;i++) total+=hardCostOf(shop,i);
    for(let i=shop.equip+1;i<=after.equip;i++) total+=equipCostOf(shop,i);
    for(const k of [0,1]) for(let i=shop.tracks[k]+1;i<=after.tracks[k];i++) total+=routeCost(shop,k,i);
    if(shop.rented&&!after.rented){ assert(state.level>=DOOR_LEVEL[shop.size]);total+=purchasePrice(doorById(shop.doorId)); }
    total+=steps.filter(s=>s.kind==='fit'||s.label==='train').reduce((n,s)=>n+s.cost,0);
    assert(after.staff.length<=SIZE_TYPES[shop.size].slots);
    for(const k of [0,1]) if(after.tracks[k]>=3 && after.tracks[k]>shop.tracks[k]) assert(after[routeInfo(after,k).gate]>=Math.min(2,after.tracks[k]-2));
    for(const k of [0,1]) if(after.fitouts[k].active>=0) assert(fitLevel(after,k)>0);
  }
  assert.equal(total,p.cost);
  // 对不上的单子不付钱；对得上的一次扣清。
  assert(!approveOffice(p.cost+1,p.steps,newOffice()));
  assert.equal(JSON.stringify(state),frame);
  const cash=state.cash,month=()=>state.shops.reduce((n,s)=>n+settledProfit(s),0),before=month();
  assert(approve(p,{}));
  assert.equal(state.cash,cash-p.cost);
  const real=month()-before;
  assert(real>=p.gain*.85,'实际月利不能明显低于单子：'+Math.round(real)+' / '+Math.round(p.gain));
  assert(state.shops.every(s=>s.staff.every(x=>x.name)));

  // 能升的全升满：钱管够时每家店都到顶。
  state.cash=1e9;
  const at=performance.now(),full=plan({full:true,share:.85});times.full=Math.round(performance.now()-at);
  assert(full.rows.length<=OFFICE_BATCH&&approve(full,{full:true,share:.85}));
  assert(clear({full:true,share:.85})<20);
  for(const s of state.shops.filter(s=>!closedFor(s))){
    assert(s.hard===HARD.length-1 && s.equip===EQUIP.length-1 && dualMaster(s) && !s.rented,shopLabel(s));
    assert(staffInfo(s).full && staffInfo(s).specialOk && s.staff.every(x=>x.service===100));
  }
  assert(times.full<8000);

  // 一键换装：全城同款，含固定建筑；预算不够时只换一部分。
  for(const share of [.85]){
    const o={view:'dress',share},d=plan(o);
    assert.equal(d.steps,Math.min(d.total,OFFICE_BATCH));assert.equal(d.left,d.total-d.steps);
    assert(approve(d,o));o.style=d.style;clear(o);
    for(const id of streetKeys()) assert(streetTargets(id).every(t=>t.record?.style===d.style));
    assert.equal(plan(o).steps,0);
  }
  state.cash=pendingBills()+60000;
  const part=plan({view:'dress',style:'brick',share:.85});
  assert(part.steps<part.total&&part.cost<=60000);

  // 一键开店：空铺填上，不碰成人场所，编号不重复。
  state.cash=1e9;state.shady.on=true;
  const o={view:'open',share:.85},n=state.shops.length,opened=plan(o);
  assert(opened.steps>0);assert(approve(opened,o));
  assert.equal(state.shops.length,n+opened.steps);
  assert.equal(new Set(state.shops.map(s=>s.id)).size,state.shops.length);
  assert.equal(new Set(state.shops.map(s=>s.doorId)).size,state.shops.length);
  assert(state.shops.slice(n).every(s=>!bizOf(s).adult && s.staff[0].name && bizOf(s).size===doorById(s.doorId).size));
  assert(normalizeState(JSON.parse(JSON.stringify(state))));

  // 满街空铺：一批一百，几批办完，不重不漏
  {
    const keep=JSON.stringify(state);
    state=newState();tourReturn={mode:'sandbox'};sandboxTop();sandboxOpenAll();state.cash=1e10;state.shops=[];
    const empty=streetLayout('wutong').doors.length,o={...newOffice(),view:'open',scope:'street',share:.85};
    const p=officePlan(o);assert.equal(p.steps,Math.min(empty,OFFICE_BATCH));assert.equal(p.left,empty-p.steps);
    assert(approve(p,o));clear(o);
    // 不扎堆：世纪大厦一条街一座，别的整栋最多两家，铺面照样开得满
    const approvedShops=state.shops,n={};for(const s of state.shops) n[s.bizId]=(n[s.bizId]||0)+1;
    assert(n.tower<=1&&Object.entries(n).every(([k,v])=>v<=tradeCap(BIZ[k])));
    // 配合周边：各行各业都有，没有哪一行占到一成半；利润优先则照旧只看月利
    assert(Object.keys(n).length>=25&&Math.max(...Object.values(n))<=empty*.15,JSON.stringify(n));
    const fits=state.shops.filter(s=>bizOf(s).adapt[adjacentBuildingId(s.doorId)]>=1).length;
    state.shops=[];state.cash=1e10;const q=officePlan({...o,rich:true}),biz=new Set(q.rows.map(r=>r.b.id));
    assert(biz.size<Object.keys(n).length&&q.gain>p.gain&&q.rows.filter(r=>r.b.adapt[adjacentBuildingId(r.door.id)]>=1).length<fits);
    // 调整扎堆：先按利润优先开满，再改到每行都不超上限；试算不动存档，留下的东西都在
    assert(approve(q,{...o,rich:true}));
    const m={...newOffice(),view:'mix',scope:'street',share:.85};
    for(const s of state.shops) Object.assign(s,{hard:2,rented:false,tracks:[6,1]});
    const snap=JSON.stringify(state),mp=officePlan(m),doorsWere=state.shops.map(s=>s.id+s.doorId).join(),cash=state.cash;
    assert.equal(JSON.stringify(state),snap);assert(mp.steps>0&&mp.total>=mp.steps&&!approveOffice(mp.cost+1,mp.steps,m));
    assert(approve(mp,m)&&state.cash===cash-mp.cost&&!plan(m).steps);
    const after={};for(const s of state.shops) after[s.bizId]=(after[s.bizId]||0)+1;
    assert(Object.entries(after).every(([k,v])=>v<=mixCap('wutong',BIZ[k])),JSON.stringify(after));
    assert(Object.keys(after).length>biz.size&&state.shops.map(s=>s.id+s.doorId).join()===doorsWere);
    const moved=new Set(mp.rows.map(r=>r.shop));assert(state.shops.every(s=>s.hard===2&&!s.rented&&s.tracks.join()===(moved.has(s)?'4,1':'6,1')));
    assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(state))).shops.map(s=>s.bizId),state.shops.map(s=>s.bizId));
    setOffice({pick:'rich'});assert(office.rich);setOffice({pick:'match'});assert(!office.rich);state.shops=approvedShops;
    assert(n.tower===1&&state.shops.length>=empty*.9,'开出 '+state.shops.length+' / '+empty);
    tourReturn=null;state=normalizeState(JSON.parse(keep));
  }

  for(const view of Object.keys(OFFICE_VIEWS)){ setOffice({view});openOffice();assert(modalOpen);closeModal(); }
  setOffice({kind:'door'});assert.deepEqual([...office.skip],['door']);setOffice({kind:'door'});assert.equal(office.skip.length,0);
  state.cash=0;
  assert.equal(plan({share:.85}).cost,0);assert.equal(plan({view:'open'}).steps,0);
  // 走势图含亏损月份，排行可切全城与倒序。
  state.monthly=[5,-3,8,0].map((n,i)=>({label:'1998年'+(6-i)+'月',rev:10000,exp:10000-n*1000,profit:n*1000}));
  assert.equal((profitChartHTML().match(/<button/g)||[]).length,4);
  ledger.scope='city';ledger.worst=true;ledger.all=true;
  assert.equal((ledgerHTML().match(/store-line/g)||[]).length,state.shops.length);
  console.log('PASS 一键升级、换装、开店与账本 · 预计 '+Math.round(p.gain)+' 实际 '+Math.round(real)+' · 最慢毫秒 '+JSON.stringify(times));
},{performance});
