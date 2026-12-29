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

  // 正式档坏了：原文收好，从自动备份继续；备份也坏了再找旧版。
  localStorage.setItem(SAVE_KEY,'{"day":65,"shops":[');
  let s=load();
  assert.equal(s.day,60);
  assert.equal(loadTrouble,'backup');
  assert.equal(localStorage.getItem(shelfKey('broken')),'{"day":65,"shops":[');
  localStorage.setItem(SAVE_KEY,'again');
  load();
  assert.equal(localStorage.getItem(shelfKey('broken')),'{"day":65,"shops":[');
  for(const k of SHELF_AUTO) localStorage.setItem(shelfKey(k),'null');
  assert.equal(load(),null);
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
  console.log('PASS 存档柜、按月备份、替换可撤销、坏档保全、试玩隔离与空间不足');
});
