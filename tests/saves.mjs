import {test} from './harness.mjs';

test(function shelf(){
  state=newState();state.nextRandomDay=99999;state.cash=50000;
  buildShop('d1','xiaomaibu');closeModal();
  const skip=n=>{for(let i=0;i<n;i++){advanceDay();if(pendingEvent)resolveEvent(pendingEvent.choices.find(c=>!c.disabled).choice);}};
  save();
  skip(30);
  assert.equal(readShelf('auto1').data.day,30);
  assert.equal(readShelf('auto2'),null);
  skip(35);
  assert.equal(readShelf('auto1').data.day,60);
  assert.equal(readShelf('auto2').data.day,30);
  assert(storeShelf('slot1'));
  assert.equal(storeShelf('auto1'),false);
  const day=state.day,cash=state.cash;
  skip(5);
  assert(loadShelf('slot1'));
  assert.equal(state.day,day);assert.equal(state.cash,cash);assert(state.paused);
  assert.equal(readShelf('undo').data.day,day+5);
  assert(loadShelf('undo'));
  assert.equal(state.day,day+5);
  assert.equal(readShelf('undo').data.day,day);
  openSaves();confirmShelf('slot1');closeModal();
  assert.equal(loadShelf('slot3'),false);
  assert.equal(loadShelf('__proto__'),false);

  // 换了版本：先把更新前的原文留底；存档比页面新就不读也不写。
  const oldRaw=localStorage.getItem(SAVE_KEY).replace('"build":'+BUILD,'"build":'+(BUILD-1));
  localStorage.setItem(SAVE_KEY,oldRaw);
  state=load();
  assert.equal(readShelf('prior').data.build,BUILD-1);
  assert.equal(readShelf('prior').data.day,state.day);
  save();state=load();
  assert.equal(readShelf('prior2'),null);
  const ahead=oldRaw.replace('"build":'+(BUILD-1),'"build":'+(BUILD+1));
  localStorage.setItem(SAVE_KEY,ahead);
  assert.equal(load(),null);assert.equal(loadTrouble,'stale');
  save();assert.equal(localStorage.getItem(SAVE_KEY),ahead);
  saveLocked=false;loadTrouble='';save();

  // 正式档坏了：原文收好，从自动备份继续；备份也坏了再找旧版。
  localStorage.setItem(SAVE_KEY,'{"day":65,"shops":[');
  let s=load();
  assert.equal(s.day,60);
  assert.equal(loadTrouble,'backup');
  assert.equal(localStorage.getItem(shelfKey('broken')),'{"day":65,"shops":[');
  localStorage.setItem(SAVE_KEY,'again');
  load();
  assert.equal(localStorage.getItem(shelfKey('broken')),'{"day":65,"shops":[');
  for(const k of [...SHELF_AUTO,'prior']) localStorage.setItem(shelfKey(k),'null');
  assert.equal(load(),null);
  // 一份都读不出：锁住，新开局盖不掉原文。
  assert(saveLocked);save();assert.equal(localStorage.getItem(SAVE_KEY),'again');
  saveLocked=false;loadTrouble='';
  // 以前被误判成坏档的完整进度：找得到，读回来，只问一次。
  const far=JSON.parse(oldRaw);far.day=900;
  localStorage.setItem(shelfKey('broken'),JSON.stringify(far));
  assert.equal(foundSaves()[0].name,'broken');assert(openFound());closeModal();
  assert(loadShelf('broken'));assert.equal(state.day,900);
  state.day=70;assert.equal(foundSaves().length,0);
  localStorage.setItem(shelfKey('slot2'),JSON.stringify({at:'x',data:{shops:[],day:'?',level:'<b>'}}));
  assert(shelfRow('slot2').includes('1 级'));

  // 试玩和沙盒碰不到任何一份。
  const before=SHELF_SLOTS.concat(SHELF_AUTO,'undo').map(k=>localStorage.getItem(shelfKey(k))).join();
  startTour();skip(40);
  assert.equal(putShelf('slot1'),false);assert.equal(loadShelf('slot1'),false);
  endTour();
  assert.equal(SHELF_SLOTS.concat(SHELF_AUTO,'undo').map(k=>localStorage.getItem(shelfKey(k))).join(),before);
  // 空间满了只丢备份，不影响正式档。
  const real=localStorage.setItem;
  localStorage.setItem=(k,v)=>{ if(k!==SAVE_KEY) throw Error('quota');real(k,v); };
  const at=state.day;skip(31);
  assert.equal(JSON.parse(localStorage.getItem(SAVE_KEY)).day,at+31);
  assert.equal(storageWarned,false);
  assert.equal(storeShelf('slot1'),false);
  localStorage.setItem=real;

  // 压缩：原样还原，满城存档压到两成以内；残缺的认得出
  state=newState();closeModal();tourReturn={mode:'sandbox'};sandboxTop();sandboxOpenAll();sandboxFill(streetKeys());tourReturn=null;
  const big=JSON.stringify(state),small=packText(big);
  assert(big.length>150000&&small.length<big.length*.2,'压后 '+small.length+' / '+big.length);
  assert.equal(unpackText(small),big);
  for(const t of ['短','汉字😀'.repeat(900),'a'.repeat(5000),Array.from({length:90000},(_,i)=>String.fromCharCode(32+(i*7919+(i>>3)*31)%20000)).join('')]) assert.equal(unpackText(packText(t)),t);
  assert.throws(()=>unpackText(small.slice(0,-9)));

  // 手机浏览器：存档柜里全是旧版没压过的备份，空间已满。存得上，备份一份不少，读回来一样
  const store=new Map(),LIMIT=2.5e6,used=(k,v)=>[...store].reduce((n,[a,b])=>n+(a===k?0:a.length+b.length),k.length+v.length);
  const old={getItem:localStorage.getItem,setItem:localStorage.setItem,removeItem:localStorage.removeItem};
  Object.assign(localStorage,{getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k),
    setItem:(k,v)=>{ v=String(v);if(used(k,v)>limit){ const e=Error('exceeded the quota');e.name='QuotaExceededError';throw e; }store.set(k,v); }});
  let limit=LIMIT;
  for(const name of Object.keys(SHELF_NAMES)){ const box=name==='broken'?big:'{"at":1,"data":'+big+'}';if(used(shelfKey(name),box)<limit) store.set(shelfKey(name),box); }
  const kept=[...store.keys()];
  limit=used('x','')+9;
  storageWarned=false;save();assert.equal(storageWarned,false);assert.equal(store.get(SAVE_KEY),JSON.stringify(state));
  assert(kept.every(k=>store.has(k)));for(const name of [...SHELF_SLOTS,...SHELF_AUTO]) if(store.has(shelfKey(name))) assert.equal(readShelf(name).data.shops.length,state.shops.length);
  // 再紧一些：正式存档也压着放，照样读得回来
  limit=used(SAVE_KEY,'')+big.length*.3;store.delete(SAVE_KEY);
  save();assert.equal(storageWarned,false);assert(store.get(SAVE_KEY).startsWith(PACK_MARK));
  const back=load();assert.equal(back.shops.length,state.shops.length);assert.equal(back.cash,state.cash);assert.equal(loadTrouble,'');
  // 完全不让写：弹窗说明，能写了自动恢复
  limit=0;closeModal();pendingEvent=null;save();assert(storageWarned&&modalOpen&&state.paused);closeModal();save();assert(!modalOpen);
  limit=LIMIT;save();assert.equal(storageWarned,false);
  Object.assign(localStorage,old);
  console.log('PASS 存档柜、按月备份、替换可撤销、坏档保全、试玩隔离与空间不足');
});
