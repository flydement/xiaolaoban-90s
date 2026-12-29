import {test} from './harness.mjs';

test(function storyPaths(){
  assert.equal(Object.keys(PEOPLE).length,14);
  assert.equal(STORY_KEYS.length,28);
  assert.equal(new Set(STORY_KEYS.map(k=>storyInfo(k).story.item)).size,28);
  for(const finish of ['complete','sponsor']){
    state=newState();
    state.cash=1e8;
    state.level=10;
    state.nextRandomDay=1e5;
    const setup={
      wutong:{1:'wenjudian',2:'taiqui',3:'zaodiantan',4:'xiuche',5:'luxiang',6:'baokanting'},
      station:{1:'wenjudian',2:'taiqui',3:'lengyin'},
      mill:{1:'noodle',2:'wujin',3:'dapaidang',10:'wenjudian',13:'pifabu'},
      wharf:{1:'mianbaofang',2:'tea',3:'photo'},
      plaza:{1:'mobile',2:'print',3:'pc',4:'wedding',9:'expo'}
    };
    for(const id of ['academy','west']){
      setup[id]=Object.fromEntries(STREETS[id].doors.filter(d=>d.size==='small').slice(0,4).map(d=>[d.number,'xiaomaibu']));
    }
    for(const id of STREET_IDS){
      if(id!=='wutong') assert(openStreet(id));
      selectStreet(id);
      for(const [n,biz] of Object.entries(setup[id])){
        const door=STREETS[id].doors[+n-1];
        buildShop(door.id,biz);
        closeModal();
        const s=shopByDoor(door.id);
        assert(s,id+': '+n);
        s.hard=3;
        s.equip=2;
        s.staff[0].service=85;
        s.tracks=[5,0];
      }
      assert(investWork(id,'B',0));
    }
    assert(investWork('wharf','B',0));
    assert(investWork('west','A',0)&&investWork('west','E',0));
    assert(connectStreets('wutong','station'));
    buyDoor(1);closeModal();
    assert(selectStreet('plaza'));
    // 跨日、跨街推进，不同人物按各自日期来信。当日接听交付，另一局走出资分支。
    for(let day=1;day<=150;day++){
      advanceDay();
      if(pendingEvent) resolveEvent(pendingEvent.id==='site'?'later':'ok');
      for(const key of pendingLetters()){
        const {id,stage,story,person}=storyInfo(key);
        assert.equal(letterDue(key),day,key);
        assert.equal(state.mail[key].until,day+30);
        assert.equal(answerLetter(key,'complete'),false);
        if(finish==='complete'){
          assert(answerLetter(key,'take'));
          assert.equal(state.mail[key].until,day+75);
          assert.equal(answerLetter(key,'take'),false);
          save();state=load();
          assert.equal(mailBadge(key),'可交付',key);
          assert(goalProgress(story.goal).met,key);
        }
        const before=state.cash, favor=state.npcs[id].favor;
        const effects=activeEffects().length;
        assert(answerLetter(key,finish));
        assert.equal(state.cash-before,letterValue(key)*(finish==='complete'?1:-1));
        assert.equal(state.npcs[id].favor-favor,finish==='complete'?26:14);
        assert.equal(answerLetter(key,finish),false);
        assert.equal(mailBadge(key),'已回信');
        assert(chapterHTML(key).includes(story.item));
        assert(chapterHTML(key).includes(finish==='complete'?story.finish:story.alt));
        assert.equal(activeEffects().length,effects+(finish==='complete'?1:0));
        if(finish==='complete'){
          assert.equal(state.effects.at(-1).street,person.street);
          assert.equal(state.effects.at(-1).untilDay,day+45);
        }else if(!stage){
          assert(giftNpc(id,'pref'));
          assert.equal(giftNpc(id,'normal'),false);
        }
      }
      if(day%30===0){save();state=load();}
    }
    assert.equal(finishedLetters(),28);
    assert.equal(mailCount(),0);
    assert.equal(activeStreet(),'plaza');
    for(const id of Object.keys(PEOPLE)){
      assert.equal(state.mail[id+'1'].choice,finish);
      openPerson(id);closeModal();
    }
  }
  console.log('PASS 14 位街坊、28 篇传呼的真实到期日、条件、两条结案分支、纪念品和读档');
});

test(function deadlines(){
  state=newState();
  state.level=3;
  state.cash=1e5;
  state.day=125;
  postLetters();
  assert(!knows('master'));
  assert.equal(letterDue('master0'),null);
  assert(!giftNpc('master','pref'));
  assert(openStreet('station'));
  assert.equal(letterDue('master0'),127);
  assert.equal(state.mail.master0,undefined);
  function reach(day){state.day=day;postLetters();save();state=load();}
  reach(127);
  assert.equal(mailBadge('master0'),'请回电');
  assert(answerLetter('master0','later'));
  assert(!answerLetter('master0','sponsor'));
  reach(156);
  assert.equal(mailBadge('master0'),'1 天后再约');
  reach(157);
  assert.equal(mailBadge('master0'),'请回电');
  reach(187);
  assert.equal(state.mail.master0.status,'later');
  reach(217);
  assert(answerLetter('master0','take'));
  assert(!answerLetter('master0','complete'));
  reach(291);
  assert.equal(state.mail.master0.status,'active');
  reach(292);
  assert.equal(state.mail.master0.status,'later');
  assert(!answerLetter('master0','sponsor'));
  reach(322);
  assert(answerLetter('master0','sponsor'));
  reach(374);
  assert.equal(mailBadge('master1'),'需好感 20');
  assert(giftNpc('master','pref'));
  postLetters();
  assert.equal(mailBadge('master1'),'请回电');
  assert(chapterHTML('master1').includes('上次多亏你出钱'));
  state.cash=0;
  assert(!answerLetter('master1','sponsor'));
  assert(!giftNpc('director','pref'));
  assert.equal(state.mail.master1.status,'new');
  console.log('PASS 街区入驻延迟、逾期重发、暂缓、交付期限、好感门槛、分支回信');
});

test(function neighborhood(){
  state=newState();
  state.cash=1e8;
  state.level=10;
  buildShop('d1','xiaomaibu');closeModal();
  assert.deepEqual(availableScenes(),['antenna']);
  for(const id of STREET_IDS.slice(1)) assert(openStreet(id));
  assert.equal(Object.keys(SCENES_BY_STREET).length,10);
  for(const [key,e] of Object.entries(SCENES_BY_STREET)){
    assert(knows(e.host));
    for(const choice of ['plan0','plan1','pass']){
      const plan=choice!=='pass' && scenePlan(key,Number(choice.at(-1)));
      const start=state.cash,old=state.npcs[e.host].favor,before=state.effects.length;
      presentScene(key);
      save(); closeModal();state=load();restoreDecision();
      assert.equal(pendingEvent.scene,key);
      resolveEvent('invalid');
      assert(modalOpen && state.decision);
      resolveEvent(choice);
      assert(!modalOpen && !state.decision);
      assert.equal(state.cash,start-(plan?plan.cost:0));
      assert.equal(state.npcs[e.host].favor-old,plan?8:0);
      assert.equal(state.effects.length,before+(plan?1:0));
      if(plan){
        assert.equal(state.effects.at(-1).street,e.street);
        assert.equal(state.effects.at(-1).untilDay,state.day+plan.days);
        assert(plan.businesses.length);
      }
      assert(!availableScenes().includes(key));
    }
  }
  const funds=state.cash;
  state.npcs.police.favor=80;
  presentDispute(1);
  save();closeModal();state=load();restoreDecision();
  assert.equal(pendingEvent.shopId,1);
  assert(pendingEvent.free);
  resolveEvent('guard');
  presentTyphoon();
  resolveEvent('prep');
  assert.equal(state.cash,funds);
  state.npcs.police.favor=0;
  assert(investWork('wutong','D',0));
  presentDispute(1);
  assert(pendingEvent.free);
  resolveEvent('guard');
  state.cash=0;
  presentScene('antenna');
  resolveEvent('plan0');
  assert(modalOpen);
  resolveEvent('pass');
  assert.equal(state.cash,0);
  console.log('PASS 五街 10 个本地事件、30 种应答、选择前重载、联防与人情');
});

test(function yearsAndSaves(){
  state=newState();
  assert.equal(Object.keys(MEMORIES).length,9);
  assert.deepEqual(Object.keys(MEMORIES),Object.keys(YEARS));
  assert.equal(SEASONS.length,13);
  for(const [m,s] of SEASONS.entries()){
    if(!m) continue;
    for(const k of s[2].split(' ')) assert(BIZ[k],s[0]+k);
  }
  for(const y of Object.keys(MEMORIES)){
    assert(!stampYear(y));
    assert(propSVG(y).includes('<svg'));
  }
  assert(isWeekend(0) && !isWeekend(6) && isWeekend(1021));
  buildShop('d1','wenjudian');closeModal();
  assert.equal(seasonRate(findShop(1)),15);
  buildShop('d3','xiaomaibu');closeModal();
  const fame=streetFame();
  assert(stampYear('1992'));
  assert.equal(streetFame(),fame+5);
  save();state=load();
  assert.equal(state.stamps[1992],0);
  assert(!stampYear('1992'));
  assert(!stampYear('1993'));
  assert(!buyRadio('wutong',1));
  const quote=radioPlan('wutong',0);
  state.npcs.radio.favor=80;
  assert(radioPlan('wutong',0).cost<quote.cost);
  assert(buyRadio('wutong',0));
  save();state=load();
  assert.equal(state.radioUntil,30);
  assert.equal(eventMult(findShop(2),13),1.21);
  assert.equal(eventMult(findShop(2),14),1);
  assert(!buyRadio('wutong',0));
  assert.equal(stampStatus('1992'),'已盖章');
  console.log('PASS 年代挑战、0 日盖章、12 期月份行情、广播费率与跨月冷却');
});

test(function migration(){
  const vintage={
    version:2,day:59,cash:6789,level:2,speed:4,paused:true,ledgerVersion:1,
    monthRevenue:5400,todayRevenue:150,closedCosts:76,selectedShopId:3,ui:{tab:'report'},
    shops:[{id:3,bizId:'wenjudian',doorId:'d1',rented:false,hard:2,equip:1,
      monthRevenue:5400,staff:[{role:'店员',name:'阿三',salary:700,service:75}]}],
    npcs:{principal:{favor:61,lastGiftDay:45}},nextRandomDay:999,decision:{id:'rumor'}
  };
  const backup=JSON.stringify(vintage);
  localStorage.setItem(LEGACY_SAVE_KEY,JSON.stringify({...vintage,version:1,ledgerVersion:undefined,decision:null}));
  localStorage.setItem(PREVIOUS_SAVE_KEY,backup);
  localStorage.setItem(SAVE_KEY,'invalid');
  state=load();
  assert.equal(state.version,3);
  assert.equal(state.cash,6789);
  assert.equal(state.level,2);
  assert.equal(state.selectedShopId,3);
  assert.equal(state.nextShopId,4);
  assert.equal(findShop(3).staff[0].name,'阿三');
  assert.equal(findShop(3).rented,false);
  assert.deepEqual(findShop(3).tracks,[0,0]);
  assert.equal(findShop(3).monthStock,0);
  assert.equal(state.npcs.principal.favor,61);
  assert.equal(state.streets.wutong.monthRevenue,5400);
  assert.equal(state.streets.wutong.closedCosts,76);
  assert.deepEqual(streetKeys(),['wutong']);
  assert(state.paused);
  restoreDecision();assert.equal(pendingEvent.id,'rumor');resolveEvent('ok');
  advanceDay();
  assert(state.monthly[0].rev>5400);
  assert.equal(state.monthly[0].profit,state.streets.wutong.lastProfit);
  assert.equal(localStorage.getItem(PREVIOUS_SAVE_KEY),backup);
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem(PREVIOUS_SAVE_KEY);
  state=load();
  assert(state.dayBooked && state.shops[0].partialLedger);
  advanceDay();
  assert.equal(state.monthly[0].rev,5400);
  assert.equal(state.shops[0].lastProfit,null);
  const bad={...vintage,shops:[...vintage.shops,...vintage.shops,null,{doorId:'d2',bizId:'wenjudian'},{bizId:'__proto__',doorId:'d3'}]};
  assert.equal(normalizeState(bad).shops.length,1);
  assert.equal(normalizeState({}),null);
  console.log('PASS v1、v2 旧档继承、v3 优先与兼容结算，不覆盖原存档');
});

test(function timeline(){
  state=newState();
  assert.equal(weekday(0),'周日');
  assert.equal(agenda(0,30).filter(e=>e.tag==='传呼').length,3);
  assert(!agenda(90,120).some(e=>e.tag==='搬迁'));
  state.flags.rumor=true;
  assert(agenda(90,120).some(e=>e.tag==='搬迁' && e.day===MOVE_DAY));
  state.day=3;
  postLetters();
  assert(agenda(30,60).some(e=>e.tag==='回电' && e.day===32));
  assert(answerLetter('principal0','take'));
  assert(agenda(60,90).some(e=>e.tag==='交付' && e.day===77));
  assert(!agenda(30,60).some(e=>e.tag==='回电'));
  for(let i=0;i<6;i++){
    openCalendar(3+i*30);
    closeModal();
  }
  state.day=MOVE_DAY;
  state.flags.schoolMoved=true;
  state.plot={daysLeft:OFFICE_DELAY,next:'office'};
  assert(agenda(150,180).some(e=>e.tag==='落成' && e.day===158));
  console.log('PASS 六个月挂历、传呼变更与搬迁预警时序');
});

test(function summerTour(){
  state=newState();
  buildShop('d1','wenjudian');closeModal();
  for(let n=0;n<4;n++) advanceDay();
  state.ui.tab='help';save();
  const backup=localStorage.getItem(SAVE_KEY),seq=candSeq;
  const original=state;
  startTour();
  assert.equal(streetKeys().length,5);
  assert.equal(getDate(state.day).str,'1998年7月1日');
  assert.equal(activeStreet(),'wharf');
  assert(state.shops.length>=45 && state.paused);
  assert.equal(state.monthly.length,1);
  for(const s of state.shops) assert.equal(bizOf(s).size,doorById(s.doorId).size,s.doorId);
  assert(!shopByDoor('wharf-15'));
  assert.equal(stampStatus(1998),'进行中');
  buildShop('wharf-15','netbar');closeModal();
  quickHire(shopByDoor('wharf-15').id);closeModal();
  assert(stampYear(1998));
  for(let n=0;n<5;n++) advanceDay();
  assert.equal(state.mail.captain1.status,'new');
  assert(answerLetter('captain1','take'));
  save();
  assert.equal(localStorage.getItem(SAVE_KEY),backup);
  assert.equal(load().day,4);
  endTour();
  assert.equal(state,original);
  assert.equal(candSeq,seq);
  assert.equal(JSON.stringify(state),backup);
  assert.equal(state.ui.tab,'help');
  assert.equal(tourReturn,null);
  console.log('PASS 1998 五街试玩、开网吧与回电，退出后正式进度逐字节相同');
});
