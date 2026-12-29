import {test} from './harness.mjs';

test(function storyBook(){
  // 十章对应十级，14 位街坊都有戏份；每个收尾都有真实影响和结局回响。
  assert.equal(STORY_LAST,GOALS.length-1);
  assert.deepEqual([...new Set(STORY.flatMap(c=>c?.piece||[]))].sort(),[...STREET_IDS].sort());
  const cast=new Set();
  for(let n=1;n<=STORY_LAST;n++){
    const c=STORY[n];
    cast.add(c.who);
    assert(c.piece||c.item,c.title);
    for(const t of c.tasks){
      if(t.talk){
        cast.add(t.talk);
        assert(t.lines.length>=3 && t.lines.every(([who])=>who==='me'||PEOPLE[who]),t.text);
      }
      if(t.letter){
        cast.add(storyInfo(t.letter).id);
        // 本章能到的街才会出现在本章。
        assert(STREETS[storyInfo(t.letter).person.street].level<=n,t.letter);
      }
      if(t.talk) assert(STREETS[PEOPLE[t.talk].street].level<=n,t.talk);
      if(t.open) assert(STREETS[t.open].level<=n,t.open);
    }
    if(n===STORY_LAST) continue;
    assert.equal(c.end.picks.length,2);
    for(const p of c.end.picks){
      assert(p.done && p.echo && p.note);
      assert(Object.keys(p.perk).every(k=>['rent','stock','wage','link','monument','fame','sector','rate','pass'].includes(k)));
      if(p.perk.sector) assert(SECTORS[p.perk.sector]);
      for(const id of p.perk.pass?.split(' ')||[]) assert(STREETS[id] && p.note.includes(STREETS[id].name));
    }
  }
  assert.deepEqual([...cast].sort(),Object.keys(PEOPLE).sort());
  console.log('PASS 十章主线、七块街图、14 位街坊与两种收尾');
});

test(function firstChapters(){
  state=newState();state.nextRandomDay=99999;
  assert(storyCardHTML().includes('门牌'));
  assert.equal(finishTalk('radio'),false,'不是本章的人');
  buildShop('d1','xiaomaibu');closeModal();
  assert(finishTalk('landlord'));
  assert.equal(finishTalk('landlord'),false);
  state.cumProfit=1e8;state.shops[0].hard=5;
  while(!state.mail.principal0) advanceDay();
  assert(storyRow('principal0').includes('main-tag'));
  answerLetter('principal0','sponsor');
  assert(storyReady());
  advanceDay();
  assert.equal(pendingEvent.id,'story');
  save();closeModal();state=load();restoreDecision();
  assert.equal(pendingEvent.scene,'1');
  const rent=monthlyFixed(state.shops[0]);
  resolveEvent('pick0');
  assert.equal(currentChapter(),2);
  assert.equal(storyPerk('rent'),3);
  assert(monthlyFixed(state.shops[0])<rent);
  assert.equal(presentStoryEnd(1),false,'选定后不再改');
  // 下一章的来信：站前街入驻当天就到。
  state.level=2;state.cash=1e6;
  assert(openStreet('station'));
  tickStory();
  assert.equal(state.mail.master0.status,'new');
  answerLetter('master0','later');
  assert(storyTaskHTML(storyTasks()[1]).includes('call-letter'));
  assert(callLetter('master0'));
  assert.equal(callLetter('master0'),false);
  for(let n=1;n<=2;n++) openStory(n);
  openStoryTalk('supplier');closeModal();
  console.log('PASS 开篇、委托优先来信、收尾弹窗读档、租金影响与章节推进');
});

test(function gates(){
  // 生意够了，故事没到，级别不动；补完就升。
  state=newState();state.cash=1e9;state.level=10;state.nextRandomDay=99999;
  for(const id of STREET_IDS) if(id!==FIRST_STREET) assert(openStreet(id));
  state.level=1;state.cumProfit=1e9;
  buildShop('d1','xiaomaibu');closeModal();buildShop('d3','zaodiantan');closeModal();
  state.shops.forEach(s=>{s.hard=5;});
  assert.equal(eligibleLevel(),1);
  assert(goalRows(2).includes('第一章'));
  state.story.chapter=2;
  assert.equal(eligibleLevel(),2);

  // 每一种收尾都落到对应的数字上。
  const shop=state.shops[0];
  const set=(n,i)=>{state.story=newStory();state.story.chapter=STORY_LAST;state.story.picks={[n]:i};};
  state.story={...newStory(),chapter:STORY_LAST};
  const base=forecast(shop),fame=streetFame('wutong'),fee=siteCost('station','B',1),tower=monumentCost(1);
  const daily=predictedDaily(shop),fixed=monthlyFixed(shop);
  set(1,1);assert.equal(streetFame('wutong'),fame+20);
  set(2,0);assert(siteCost('station','B',1)<fee&&storyPass('station')&&!storyPass('mill'));
  set(2,1);assert(forecast(shop).profit>base.profit);
  set(3,0);assert(predictedDaily(shop)>daily);
  set(3,1);assert.equal(predictedDaily(shop),daily);
  set(4,0);assert(monthlyFixed(shop)<=fixed);
  set(8,0);assert(monumentCost(1)<tower);
  set(9,0);assert(storyPass('west')&&storyPass('wutong'));
  startNotice('station','B');closeModal();
  assert.notEqual(sitePlan('station','B',1).reason,'');
  set(2,0);
  assert.equal(sitePlan('station','B',1).reason,'');

  // 旧档：没有主线字段，按等级接上，前面的选择可以补。
  const old=JSON.parse(JSON.stringify(state));delete old.story;old.level=6;
  let s=normalizeState(old);
  assert.equal(s.story.chapter,6);
  state=s;state.level=6;
  assert.deepEqual([...missedPicks()],[1,2,3,4,5]);
  assert(presentStoryEnd(3));
  resolveEvent('pick1');
  assert.equal(currentChapter(),6);
  assert.equal(storySector('play'),4);
  for(const bad of [7,'x',{chapter:99,picks:{1:5,9:1},talks:7},{chapter:-4,picks:null}]){
    old.story=bad;s=normalizeState(old);
    assert(s.story.chapter>=6&&s.story.chapter<=10);
    assert(Object.values(s.story.picks).every(p=>p===0||p===1));
  }
  state.story=storyAt(STORY_LAST);state.monument=3;
  assert(storyCardHTML().includes('主线 · 完'));
  assert.equal((epilogueHTML().match(/<p>/g)||[]).length>=9,true);
  openStory();closeModal();
  startTour();assert.equal(currentChapter(),STORY_LAST);endTour();
  console.log('PASS 升级门槛、九种收尾影响、地标通行、旧档补选、坏档与结局回响');
});
