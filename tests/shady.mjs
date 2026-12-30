import {test} from './harness.mjs';

test(function shadyBook(){
  // 七条街都有事；每件三种选择，数值与说明一致。
  assert.deepEqual([...new Set(Object.values(SHADY_SCENES).map(e=>e.street))].sort(),[...STREET_IDS].sort());
  for(const e of [...Object.values(SHADY_SCENES),...Object.values(DRAGON)]){
    assert.equal(e.picks.length,3,e.title);
    if(e.who) assert(PEOPLE[e.who],e.title);
    for(const p of e.picks){
      assert(p.label && p.done && Object.keys(p.f).length,e.title);
      assert(Object.keys(p.f).every(k=>['cost','gain','reward','bet','order','allOrder','heat','face','favor','police','rate','risk','grudge'].includes(k)),e.title);
      if(p.f.rate) assert(SECTORS[p.f.rate[0]]);
    }
    assert(e.picks.some(p=>!p.f.cost),e.title+' 没钱也要有路可走');
  }
  for(const [id,[name,rate,line]] of Object.entries(SIDES)) assert(BIZ[id] && name && rate>0 && rate<=30 && line,id);
  for(const id of NIGHT_BIZ) assert(SIDES[id]);
  assert.deepEqual(Object.keys(ORDER_START).sort(),[...STREET_IDS].sort());
  assert(portrait('dragon').includes('<svg') && portrait('lender').includes('<svg'));
  console.log('PASS 街头事件、后门生意与人物图样');
});

test(function noMinors(){
  // 夜场只在没有学生、孩子往来的街上；扩建、二期和任何一种地标改建都算进去。
  state=newState();state.shady.on=true;state.level=10;state.cash=1e9;
  for(const id of STREET_IDS){
    if(id!==FIRST_STREET) assert(openStreet(id));
    state.streets[id].expanded=true;state.streets[id].belt=true;
    const kinds=[...streetBuildings(id),...Object.values(SITES[id]).flatMap(s=>s.plans.map(p=>p.to))].map(crowdKind);
    const young=kinds.some(k=>MINOR_CROWDS.includes(k));
    if(NIGHT_STREETS.includes(id)) assert(!young,id+' 不该有学生或孩子');
    assert.equal(nightAllowed(id),NIGHT_STREETS.includes(id),id);
  }
  for(const e of Object.values(SHADY_SCENES)) if(/脱衣|招待所认识/.test(e.line)) assert(NIGHT_STREETS.includes(e.street),e.title);
  // 学校街开店，按钮不给，直接调用也不行；读档混进来的标记会被清掉。
  selectStreet('academy');
  const door=streetLayout('academy').doors.find(d=>d.size===BIZ.karaoke.size);
  buildShop(door.id,'karaoke');closeModal();
  const bar=shopByDoor(door.id);
  assert(sideHTML(bar).includes('不能开') && !sideHTML(bar).includes('data-action="night" data-shop="'+bar.id+'" data-mode="on" >'));
  assert.equal(setNight(bar.id,true),false);
  bar.night=true;
  assert.equal(nightRate(bar),0);
  save();state=load();
  assert.equal(findShop(bar.id).night,false);
  // 站前街可以开；哪天街上来了学生，自己就停了。
  selectStreet('station');
  const gate=streetLayout('station').doors.find(d=>d.size===BIZ.karaoke.size);
  buildShop(gate.id,'karaoke');closeModal();
  const club=shopByDoor(gate.id),before=predictedDaily(club);
  assert(setNight(club.id,true));
  assert(predictedDaily(club)>before*1.25);
  assert(doorHTML(doorById(gate.id)).includes('午夜场'));
  save();state=load();
  const again=findShop(club.id);
  assert.equal(again.night,true);
  const real=streetBuildings;
  streetBuildings=()=>['school'];
  assert.equal(nightRate(again),0);
  state.shady.next=99999;tickShady();
  assert.equal(again.night,false);
  streetBuildings=real;
  console.log('PASS 夜场避开有学生和孩子的街');
});

test(function offMeansOff(){
  // 没开或关掉时，数值和原来一样，也不会来人。
  state=newState();state.nextRandomDay=99999;
  buildShop('d1','xiaomaibu');closeModal();
  const s=state.shops[0],plain=predictedDaily(s);
  assert.equal(shadyOn(),false);
  assert.equal(setSide(s.id,true),false);assert.equal(takeLoan(),false);assert.equal(presentToll('wutong'),false);assert.equal(presentShady('fakeNote'),false);
  assert.equal(chapterTasks(5).some(t=>t.rogue),false);
  assert(!walkersHTML('wutong').includes('bystander'));
  assert(setShady(true));
  assert(chapterTasks(5).some(t=>t.rogue==='tea') && chapterTasks(8).some(t=>t.rogue==='last'));
  assert.equal(predictedDaily(s),plain);
  assert(setSide(s.id,true));assert(predictedDaily(s)>plain);
  const cash=state.cash;
  assert(takeLoan());assert.equal(state.cash,cash+loanLimit());assert.equal(takeLoan(),false);
  shutShop(s,5,'查封整顿');
  assert.equal(predictedDaily(s),0);assert.equal(closedFor(s),5);
  save();state=load();
  const t=state.shops[0];
  assert.equal(closedFor(t),5);assert.equal(t.side,true);assert.equal(state.shady.loan.sum,loanLimit());
  assert(doorHTML(doorById('d1')).includes('停业 5 天'));
  assert(setShady(false));
  assert.equal(predictedDaily(t),plain);
  assert.equal(state.shady.loan,null);
  // 旧存档没有这一栏：默认关着，等玩家自己点。
  const old=JSON.parse(JSON.stringify(state));delete old.shady;
  const read=normalizeState(old);
  assert.equal(read.shady.on,null);
  const junk=normalizeState({...old,shady:{on:'yes',heat:'x',order:{wutong:999,moon:3},toll:{wutong:'?'},done:{fakeNote:7},loan:{sum:-4},grudge:{street:'moon'}}});
  assert.equal(junk.shady.on,null);assert.equal(junk.shady.heat,0);assert.equal(junk.shady.order.wutong,100);
  assert.deepEqual([junk.shady.toll.wutong,junk.shady.done.fakeNote,junk.shady.loan,junk.shady.grudge],[undefined,undefined,null,null]);
  console.log('PASS 开关、存档与旧档');
});

test(function streetLife(){
  // 每件事每种选择都走一遍：可读档、说明与结果相符、只来一次。
  function fresh(){
    state=newState();state.shady.on=true;state.level=6;state.cash=5e6;state.day=900;state.nextRandomDay=99999;
    for(const id of STREET_IDS) if(!state.streets[id]) state.streets[id]={...newStreet(),openedDay:800};
    for(const id of STREET_IDS){ selectStreet(id);const d=STREETS[id].doors.find(d=>d.size==='small');buildShop(d.id,'xiaomaibu');closeModal(); }
    assert.equal(state.shops.length,STREET_IDS.length);
  }
  const real=Math.random;
  for(const key of Object.keys(SHADY_SCENES)) for(const i of [0,1,2]) for(const roll of [.01,.99]){
    fresh();Math.random=()=>roll;
    const e=SHADY_SCENES[key],f=e.picks[i].f,cash=state.cash,order=orderOf(e.street),u=shadyUnit();
    assert(presentShady(key));
    save();closeModal();state=load();restoreDecision();
    assert.equal(pendingEvent.scene,key);
    resolveEvent('pick'+i);
    assert.equal(state.shady.done[key],i);
    assert.equal(orderOf(e.street),bounded(order+(f.order||0),0,100));
    let want=((f.gain||0)-(f.cost||0))*u;
    if(f.bet && roll<f.bet[0]) want+=f.bet[1]*u;
    if(f.risk && roll<f.risk[0]) want-=f.risk[2]*u;
    assert(Math.abs(state.cash-cash-want)<=2,key+i);
    assert.equal(!!state.shady.grudge,!!f.grudge&&roll<f.grudge,key+i);
    openShadyAfter();assert(modalOpen);closeModal();
    assert.equal(presentShady(key),false);
  }
  // 收看场费的四种应付，和之后的报复。
  for(const choice of ['pay','report','union','stand']){
    fresh();Math.random=()=>.01;state.npcs.police.favor=40;state.npcs.director.favor=40;
    assert(presentToll('station'));save();closeModal();state=load();restoreDecision();
    assert.equal(pendingEvent.id,'toll');
    resolveEvent(choice);
    assert.equal(state.shady.toll.station,choice==='pay'?'pay':'no');
    assert.equal(!!state.shady.grudge,choice!=='pay');
    if(choice==='pay'){
      state.streets.station.monthRevenue=10000;shadyMonth();
      assert.equal(state.streets.station.closedCosts,400);
      continue;
    }
    state.day=state.shady.grudge.day;state.shady.order.station=40;
    tickShady();assert.equal(pendingEvent.id,'smash');
    const shop=pendingEvent.shopId;
    save();closeModal();state=load();restoreDecision();assert.equal(pendingEvent.shopId,shop);
    resolveEvent('report');
    assert.equal(closedFor(findShop(shop)),5);assert.equal(state.shady.grudge,null);
  }
  // 治安好的街，联防先拦下来。
  fresh();state.shady.grudge={street:'station',day:state.day};state.shady.order.station=80;
  tickShady();assert.equal(modalOpen,false);assert.equal(state.shady.grudge,null);
  // 临检：罚款、停业、关后门；借款逾期三次搬设备两清。
  Math.random=()=>.001;
  fresh();const s=state.shops[0];setSide(s.id,true);
  shadyMonth();
  assert.equal(s.side,false);assert.equal(closedFor(s),6);assert(state.closedCosts>0);assert.equal(state.shady.raids,1);
  fresh();takeLoan();state.cash=-1;
  for(const missed of [1,2]){ shadyAfterMonth();assert.equal(state.shady.loan.missed,missed); }
  shadyAfterMonth();assert.equal(state.shady.loan,null);
  // 全国严打。
  fresh();state.day=NATIONAL_SWEEP[0];setSide(state.shops[0].id,true);
  tickShady();assert.equal(pendingEvent.id,'sweep');
  save();closeModal();state=load();restoreDecision();assert.equal(pendingEvent.id,'sweep');
  resolveEvent('close');assert.equal(sideShops().length,0);assert.equal(state.shady.heat,0);
  // 龙哥两场戏，结局逐条回应。
  for(const a of [0,1,2]) for(const b of [0,1,2]){
    fresh();state.story=storyAt(8);
    assert.equal(presentDragon('last'),false);
    assert(presentDragon('tea'));resolveEvent('pick'+a);
    assert.equal(state.shady.partner,a===0);
    assert(presentDragon('last'));resolveEvent('pick'+b);
    assert.equal(state.shady.partner,false);assert.equal(tollStreet(),null);
    const end=epilogueHTML();
    assert(end.includes(DRAGON.tea.picks[a].echo) && end.includes(DRAGON.last.picks[b].echo));
  }
  Math.random=real;
  console.log('PASS 16 桩街头事、看场费、报复、临检、借款、严打与龙哥');
});

test(function nightClub(){
  assert(Object.values(TROUPE).every(([, age])=>age>=24));
  state=newState();state.shady.on=true;state.level=6;state.day=800;state.cash=5e6;state.nextRandomDay=99999;
  for(const id of ['station','mill']){
    state.streets[id]={...newStreet(),openedDay:700};selectStreet(id);
    buildShop(streetLayout(id).doors.find(d=>d.size===BIZ.karaoke.size).id,'karaoke');closeModal();
    assert(setNight(state.shops.at(-1).id,true));
  }
  const [a,b]=state.shops,rate=nightRate(a);
  assert(setClub(a.id,'show',2));assert.equal(setClub(a.id,'show',9),false);assert.equal(setClub(a.id,'cast',1),false);
  assert.equal(nightRate(a),rate+18);
  assert(signCast(a.id,'hong'));assert.equal(signCast(b.id,'hong'),false);
  assert.equal(nightRate(a),rate+18+TROUPE.hong[3]);
  // 月底真的付钱；苛待班底，人会走；关灯之后不再计费。
  const cost=clubCost(a)+clubCost(b);
  assert(cost>0);
  const real=Math.random;Math.random=()=>.99;
  state.closedCosts=0;shadyMonth();
  assert.equal(state.closedCosts,cost);
  setClub(a.id,'share',0);
  for(let i=0;i<8;i++) shadyMonth();
  assert.equal(a.club.cast.length,0);
  // 八种突发事、三种选择，都能续档。
  for(const key of Object.keys(NIGHT_SCENES)) for(const i of [0,1,2]) for(const roll of [.01,.99]){
    Math.random=()=>roll;
    const s=state.shops[0];s.night=true;s.club={...clubOf(s),mood:50,fame:50};state.effects=[];state.cash=5e6;
    assert(presentNight(key,s.id),key);save();closeModal();state=load();restoreDecision();
    assert.equal(pendingEvent.scene,key);
    const f=NIGHT_SCENES[key][2][i][1];
    resolveEvent('pick'+i);
    const t=state.shops[0];
    assert.equal(t.club.mood,50+(f.mood||0));assert.equal(t.club.fame,50+(f.fame||0));
    assert.equal(closedFor(t),f.risk&&roll<f.risk[0]?f.risk[3]:0);
    openShadyAfter();closeModal();
  }
  // 圆了心愿的人不再出现，结局会提起。
  const s=state.shops[0];state.effects=[];s.club={...clubOf(s),cast:[],mood:90,months:5};
  assert(signCast(s.id,'lily'));
  state.shady.nightNext=0;Math.random=()=>.01;
  assert(tickNight());assert.equal(pendingEvent.id,'wish');
  save();closeModal();state=load();restoreDecision();assert.equal(pendingEvent.scene,'lily');
  resolveEvent('pick0');closeModal();
  assert.equal(freeTroupe().includes('lily'),false);
  assert(epilogueHTML().includes(TROUPE.lily[6]));
  // 坏档：重复签约、未知演员、越界设定。
  const raw=JSON.parse(JSON.stringify(state));
  raw.shops[0].club={show:9,share:'x',guard:-1,cast:['hong','lily','ghost','hong'],mood:900};raw.shops[1].club={cast:['hong','mei']};
  const clean=normalizeState(raw);
  assert.deepEqual([...clean.shops[0].club.cast],['hong']);assert.deepEqual([...clean.shops[1].club.cast],['mei']);
  assert.equal(clean.shops[0].club.show,2);assert.equal(clean.shops[0].club.mood,100);
  // 骰局：一天五把，豹子通吃，账对得上。
  Math.random=()=>.01;
  let cash=state.cash,stake=diceStakes()[0];
  assert(rollDice('small',0));assert.equal(state.cash,cash-stake);
  assert(rollDice('triple',0));assert.equal(state.cash,cash+23*stake);
  let n=0;Math.random=()=>(n++%3?.99:.5);
  cash=state.cash;assert(rollDice('big',0));assert.equal(state.cash,cash+stake);
  rollDice('small',0);rollDice('small',0);
  assert.equal(rollDice('big',0),false);assert.equal(diceLeft(),0);
  state.day++;assert.equal(diceLeft(),5);assert.equal(rollDice('big',7),false);
  Math.random=real;
  console.log('PASS 夜场节目、班底、分成、突发事、心愿与骰局');
});

test(function adultVenues(){
  assert.equal(Object.values(BIZ).length,50);
  state=newState();state.level=10;state.day=900;state.cash=1e8;state.nextRandomDay=99999;
  for(const id of STREET_IDS) state.streets[id]??={...newStreet(),openedDay:800};
  const open=(street,id,skip=0)=>{ selectStreet(street);const d=streetLayout(street).doors.filter(d=>d.size===BIZ[id].size&&!shopByDoor(d.id))[skip];buildShop(d.id,id);closeModal();return shopByDoor(d.id); };
  // 没打开、或在有学生和孩子的街，都开不了，列表里也没有。
  assert(!open('station','bar'));
  state.shady.on=true;
  for(const id of STREET_IDS.filter(id=>!NIGHT_STREETS.includes(id))){ assert(!open(id,'bar'),id);assert.equal(businessPool().length,50); }
  for(const b of ADULT_SHOPS){
    assert.equal(RECIPES[b.id].length,2);assert(RECIPES[b.id].every(r=>r.nodes.length===6&&BIZ[r.partner]));
    assert(FITOUTS[b.id].flat().length===6 && FITOUTS[b.id].flat().every(([n,k])=>n&&FIT_RULES[k]),b.id);
    // 收益高过同规格、同级以内的普通生意。
    for(const street of NIGHT_STREETS){
      selectStreet(street);
      const door=streetLayout(street).doors.find(d=>d.size===b.size),of=x=>businessPlan(door,x).profit;
      const rival=Math.max(...Object.values(BIZ).filter(x=>x.size===b.size&&x.tier<=b.tier).map(of));
      assert(of(BIZ[b.id])>rival*1.15,b.name+street+' '+of(BIZ[b.id])+' vs '+rival);
      assert(30*b.build/of(BIZ[b.id])<400,b.name+' 回本太久');
    }
  }
  const made=ADULT_SHOPS.filter(b=>b.tier<10).map(b=>open('station',b.id));
  assert(made.every(Boolean));
  assert.equal(dicePlays(),DICE_PLAYS+3);
  const club=made[4];assert(setNight(club.id,true));
  for(const k of Object.keys(TROUPE).slice(0,6)) assert(signCast(club.id,k));
  assert.equal(signCast(club.id,Object.keys(TROUPE)[6]),false);
  // 专线、改装、日结、月结、存档都走得通，名店录不受影响。
  for(const s of state.shops){ s.hard=3;s.equip=3;while(!staffInfo(s).full||!staffInfo(s).specialOk){quickHire(s.id);closeModal();}for(const i of [0,1]) while(s.tracks[i]<6) assert(investRoute(s.id,i)); }
  assert.equal(Object.keys(state.masters).length,0);
  const real=Math.random;Math.random=()=>.999;
  const n=state.shops.length;
  for(let i=0;i<31;i++){ advanceDay();if(pendingEvent) resolveEvent(pendingEvent.choices.find(c=>!c.disabled).choice);closeModal(); }
  Math.random=real;
  assert(state.shady.heat>0);
  save();state=load();
  assert.equal(state.shops.length,n);assert.equal(findShop(club.id).club.cast.length,6);assert.equal(Object.keys(state.masters).length,0);
  // 关掉时按原价退还。
  const cash=state.cash;
  setShady(false);
  assert.equal(state.cash,cash+ADULT_SHOPS.filter(b=>b.tier<10).reduce((n,b)=>n+b.build,0));assert.equal(adultShops().length,0);
  console.log('PASS 五种成人场所的限制、收益、专线、加成与退出');
});

test(function topVenues(){
  assert.equal(ADULT_TOP.length,5);
  state=newState();state.level=9;state.day=900;state.cash=1e9;state.shady.on=true;
  for(const id of STREET_IDS) state.streets[id]={...newStreet(),openedDay:800,expanded:true,belt:true,village:VILLAGES[id]?{stage:'done',plan:0,paid:0,day:850}:null};
  const spot=(street,b)=>streetLayout(street).doors.find(d=>d.size===b.size&&!shopByDoor(d.id));
  const open=(street,id)=>{ selectStreet(street);const d=spot(street,BIZ[id]);buildShop(d.id,id);closeModal();return shopByDoor(d.id); };
  for(const b of ADULT_TOP) assert.equal(businessLock(BIZ[b.id]),'只能开在站前街、建设路');
  // 两条夜场街上没有学生和带孩子的行人。
  for(const id of NIGHT_STREETS){ selectStreet(id);assert(!/k-(pupil|student|family)/.test(walkersHTML()),id); }
  selectStreet('station');assert(ADULT_TOP.every(b=>businessLock(BIZ[b.id])==='10 级解锁'&&!open('station',b.id)));
  state.level=10;
  for(const id of STREET_IDS.filter(id=>!NIGHT_STREETS.includes(id))) for(const b of ADULT_TOP) assert(!open(id,b.id),id+b.name);
  // 这两条街的地标怎么改建，都不会引来学生和孩子。
  for(const id of NIGHT_STREETS) for(const site of Object.values(SITES[id])) for(const p of site.plans) assert(!['pupil','student','family'].includes(crowdKind(p.to)),id+p.to);
  // 利润至少是同规格普通生意里最好那家的两倍，四个月内回本。
  for(const street of NIGHT_STREETS) for(const b of ADULT_TOP){
    selectStreet(street);
    const door=spot(street,b),of=x=>businessPlan(door,x).profit,rival=Math.max(...Object.values(BIZ).filter(x=>x.size===b.size).map(of));
    assert(of(BIZ[b.id])>rival*2,b.name+street);assert(30*b.build/of(BIZ[b.id])<120,b.name+' 回本太久');
  }
  // 五项加成都算数。
  const chance=raidChance(),bar=open('station','bar'),before=predictedDaily(bar);
  const made=Object.fromEntries(ADULT_TOP.map(b=>[b.id,open(b.id==='mansion'?'mill':'station',b.id)]));
  assert(Object.values(made).every(Boolean));
  assert(Math.abs(raidChance()/chance-.7)<1e-9);
  assert(adultPull(bar)===10&&adultPull(made.lovehotel)===0&&adultPull(made.mansion)===0&&before>0);
  assert(setNight(made.revue.id,true));
  for(const k of Object.keys(TROUPE)) assert(signCast(made.revue.id,k));
  assert.equal(made.revue.club.cast.length,8);
  const real=Math.random;Math.random=()=>.999;
  const {mood,fame}=made.revue.club;clubMonth(made.revue,()=>{});const gain=[made.revue.club.mood-mood,made.revue.club.fame-fame];
  Object.assign(made.revue.club,{mood,fame});state.shops=state.shops.filter(s=>!['lingerie','midnight'].includes(s.bizId));
  clubMonth(made.revue,()=>{});assert(gain[0]>=made.revue.club.mood-mood&&gain[1]>=made.revue.club.fame-fame);
  Math.random=real;
  for(const s of [made.revue,made.mansion,made.lovehotel]){ s.hard=3;s.equip=3;while(!staffInfo(s).full||!staffInfo(s).specialOk){quickHire(s.id);closeModal();}for(const i of [0,1]) while(s.tracks[i]<6) assert(investRoute(s.id,i));storefront(s); }
  save();state=load();assert.equal(findShop(made.revue.id).club.cast.length,8);
  openShady&&openShady();closeModal();
  const cash=state.cash,back=adultShops().reduce((n,s)=>n+bizOf(s).build,0);
  setShady(false);assert.equal(state.cash,cash+back);assert.equal(adultShops().length,0);
  console.log('PASS 五座 10 级专属成人场所的门槛、选址、收益、加成与存档');
});
