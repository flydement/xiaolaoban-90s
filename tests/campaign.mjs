import {test} from './harness.mjs';

// 只用正式开店、雇人、升级、入驻、日结、主线及工程动作，不改资金、等级或时钟。
test(function campaign(){
  state=newState();state.shady.on=SHADY;
  const plan={
    wutong:{1:'xiaomaibu',3:'zaodiantan',4:'xiuxiu',6:'zahuo',2:'taiqui',5:'luxiang',7:'noodle',8:'skate',9:'dajiudian'},
    station:{1:'baokanting',2:'taiqui',3:'lengyin',4:'noodle',5:'photo',6:'xiaochaoshi',7:'dapaidang',8:'wenjudian',9:'baihuo',10:'zhensuo',11:'xiuche',13:'liangyou'},
    mill:{1:'noodle',2:'wujin',3:'dapaidang',4:'xiaochaoshi',5:'douhua',6:'luxiang',7:'zhensuo',8:'jiadianweixiu',9:'karaoke',10:'pager',11:'lifadian',12:'wedding',13:'pifabu'},
    wharf:{1:'mianbaofang',2:'tea',3:'photo',4:'wedding',5:'dapaidang',6:'tape',7:'skate',8:'karaoke',9:'caifeng',10:'taiqui',11:'noodle',12:'music'},
    plaza:{1:'mobile',2:'print',3:'pc',4:'wedding',5:'travel',6:'xiaochaoshi',7:'yinxiangdian',8:'tea',9:'expo',10:'karaoke',15:'tower'}
  };
  // 新街按尺寸轮着开，凑满本街前十间。
  const fill={small:[],medium:[],large:[]};
  for(const id of ['wenjudian','noodle','photo','print','lengyin','tape','xiaochaoshi','dapaidang','luxiang','baihuo']) fill[BIZ[id].size].push(id);
  for(const id of ['academy','west']){
    const used={small:0,medium:0,large:0};
    plan[id]=Object.fromEntries(STREETS[id].doors.slice(0,10).map(d=>[d.number,fill[d.size][used[d.size]++%fill[d.size].length]]));
  }
  // 主线照玩家的走法：见面、接委托、做到了就交付，收尾交给弹窗。
  function playStory(){
    const n=currentChapter();
    for(const {t,met} of storyTasks()){
      if(met) continue;
      if(t.talk) finishTalk(t.talk);
      if(t.rogue && !pendingEvent && presentDragon(t.rogue)){ resolveEvent(pendingEvent.choices.find(c=>c.choice==='pick1').choice);assert(!modalOpen); }
      if(t.letter){
        if(state.mail[t.letter]?.status==='later') callLetter(t.letter);
        if(t.letter==='chair0' && !state.link && state.streets.mill) connectStreets('station','mill');
        answerLetter(t.letter,'take');answerLetter(t.letter,'complete');
      }
    }
    chapters[n-1]??=state.day;
  }
  const chapters=[];
  function nextDay(){
    advanceDay();
    if(pendingEvent){
      const response=pendingEvent.choices.find(c=>!c.disabled);
      resolveEvent(response.choice);
      assert(!modalOpen);
    }
    if(state.day%30===0){
      const total=streetKeys().reduce((sum,id)=>sum+state.streets[id].lastProfit,0);
      assert.equal(total,state.monthly[0].profit);
    }
    if(state.day%90===0) state=load();
  }
  let last=0;
  const reached=[];
  for(let day=0;day<=360*7;day++){
    if(day%15===0){
      for(const id of STREET_IDS){
        if(!state.streets[id] && state.cash>STREETS[id].cost*1.25) openStreet(id);
        if(!state.streets[id]) continue;
        selectStreet(id);
        for(const d of STREETS[id].doors){
          const b=BIZ[plan[id][d.number]];
          if(!b||shopByDoor(d.id)||businessLock(b)||state.cash<b.build+3500) continue;
          assert.equal(b.size,d.size,id+d.number);
          buildShop(d.id,b.id);
          closeModal();
          const s=shopByDoor(d.id);
          assert(s);
          for(let i=0;i<3 && (!staffInfo(s).specialOk||!staffInfo(s).full);i++){quickHire(s.id);closeModal();}
        }
      }
      for(const s of state.shops){
        const reserve=day<60?4500:12000;
        if(s.hard<3 && state.cash>reserve+hardCostOf(s,s.hard+1)){
          upgradeHard(s.id);closeModal();
        }
        if(s.equip<2 && state.cash>reserve+equipCostOf(s,s.equip+1)){
          upgradeEquip(s.id);closeModal();
        }
        if(craftRank(s)<5 && state.cash>reserve+routeCost(s,0,1+s.tracks[0])) investRoute(s.id,0);
      }
      playStory();
      if(state.level>=9) investMonument(state.monument);
    }
    if(state.level!==last){
      last=state.level;
      reached.push([state.level,state.day,state.shops.length,cityProgress().fame,state.cash]);
    }
    if(state.monument===3) break;
    nextDay();
  }
  console.table(reached.map(([level,day,shops,fame,cash])=>({level,day,shops,fame,cash})));
  console.log('各章开始于',chapters.join('、'));
  assert.equal(reached.at(-1)[0],10);
  assert.equal(state.monument,3);
  assert.equal(streetKeys().length,7);
  assert.equal(currentChapter(),STORY_LAST);
  assert.equal(Object.keys(state.story.picks).length,STORY_LAST-1);
  assert(epilogueHTML().includes(STORY[9].end.picks[0].echo));
  assert.equal(state.cash>=0,true);
  assert(state.flags.endingShops>=28);
  console.log('PASS 正常开局走完十章主线，七街经营至世纪工程，第',state.day,'天');
  const ending=state.flags.endingDay;
  // 赶上年代变迁，用老店转型，补收错过的纪念品。
  while(getDate(state.day).year<=2000){
    const year=getDate(state.day).year;
    if(state.day%30===0){
      if(year<1998) assert(businessLock(BIZ.netbar));
      if(year===1998 && !ownsBiz('netbar')){
        assert(selectStreet('wharf'));
        buildShop('wharf-13','netbar');
        closeModal();
        const cafe=shopByDoor('wharf-13');
        assert(cafe);
        assert.equal(stampStatus(1998),'进行中');
        quickHire(cafe.id);closeModal();
        assert.equal(stampStatus(1998),'可盖章');
      }
      if(year===1999 && stampStatus(1999)==='进行中'){
        const theatre=shopByDoor('d5');
        assert(selectStreet('wutong'));
        const old=eraRate(theatre);
        for(const index of [0,1]){
          while(theatre.tracks[index]<6) assert(investRoute(theatre.id,index));
        }
        assert(eraRate(theatre)>old);
        assert.equal(stampStatus(1999),'可盖章');
      }
      for(const y of Object.keys(MEMORIES)){
        if(stampStatus(y)==='可盖章') assert(stampYear(y));
        assert.equal(stampYear(y),false);
      }
      if(year===2000) break;
    }
    nextDay();
  }
  save();state=load();
  assert.equal(state.day,2820);
  assert.equal(state.flags.endingDay,ending);
  assert.equal(state.monthly.length,24);
  assert.deepEqual(Object.keys(state.stamps),Object.keys(MEMORIES));
  // 录像厅在 2000 年元旦收场，付费转型后两条专线各留 4 级。
  assert.equal(shopByDoor('d5').bizId,'dvdrent');
  assert.deepEqual(shopByDoor('d5').tracks,[4,4]);
  assert(state.shops.every(s=>!retired(s.bizId)));
  assert.equal(state.cash>=0,true);
  console.log('PASS 1992 年创业到千禧，老店转型、招聘技术员并收齐 9 件年代纪念品');
  if(SHADY) console.log('世道',JSON.stringify(state.shady));
},{SHADY:!!process.env.XLB_SHADY});
