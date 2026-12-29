'use strict';

/* 存档柜：三个手动存档位，两份按月自动备份，一份“替换前”的底。
   正式存档读坏时先把原文收起来，再从自动备份接着玩，不会直接覆盖。 */
const SHELF_SLOTS=['slot1','slot2','slot3'], SHELF_AUTO=['auto1','auto2'];
const SHELF_NAMES={slot1:'存档一',slot2:'存档二',slot3:'存档三',auto1:'本月自动备份',auto2:'上次自动备份',undo:'替换前的进度'};
const shelfKey=name=>SAVE_KEY+'_'+name;
let autoMonth=null, loadTrouble='';

function readShelf(name){
  try{
    const box=JSON.parse(localStorage.getItem(shelfKey(name)));
    return box && typeof box==='object' && Array.isArray(box.data?.shops)?box:null;
  }catch(e){ return null; }
}
function putShelf(name){
  if(tourReturn) return false;
  try{
    localStorage.setItem(shelfKey(name),JSON.stringify({at:Date.now(),data:state}));
    return true;
  }catch(e){ return false; }
}
// 跨月时留底。空间不够就算了，不能连累正式存档。
function autoBackup(){
  const month=Math.floor(state.day/30);
  if(month===autoMonth) return;
  const first=autoMonth===null;
  autoMonth=month;
  if(first || !state.shops.length) return;
  try{
    const last=localStorage.getItem(shelfKey('auto1'));
    if(last) localStorage.setItem(shelfKey('auto2'),last);
  }catch(e){ return; }
  putShelf('auto1');
}
// 原文只收第一份，之后的坏档多半是同一次故障留下的。
function keepBroken(raw){
  loadTrouble='broken';
  try{ if(!localStorage.getItem(shelfKey('broken'))) localStorage.setItem(shelfKey('broken'),raw); }catch(e){ /* 空间不足时保留原键。 */ }
}
function loadBackup(){
  for(const name of SHELF_AUTO){
    try{
      const box=readShelf(name),s=box && normalizeState(box.data);
      if(s){ loadTrouble='backup';return s; }
    }catch(e){ /* 换下一份。 */ }
  }
  return null;
}
// 换进另一份进度。原来的先放进“替换前”，可以换回来。
function adoptSave(next){
  putShelf('undo');
  state=next;
  autoMonth=null;
  postLetters();
  state.paused=true;
  save();
  closeModal();
  render();
  restoreDecision();
}
function loadShelf(name){
  if(tourReturn || !Object.hasOwn(SHELF_NAMES,name)) return false;
  const box=readShelf(name);
  let next=null;
  try{ next=box && normalizeState(box.data); }catch(e){ /* 下面统一提示。 */ }
  if(!next){ toast('这份存档读不出来','warn');return false; }
  adoptSave(next);
  toast(SHELF_NAMES[name]+'已读取并暂停，点 1× 继续营业','ok');
  return true;
}
function storeShelf(name){
  if(!SHELF_SLOTS.includes(name)) return false;
  if(!putShelf(name)){ toast('浏览器空间不足，没有存上。请导出存档。','warn');return false; }
  toast(SHELF_NAMES[name]+'已存好','ok');
  return true;
}
function shelfRow(name){
  const box=readShelf(name),manual=SHELF_SLOTS.includes(name),d=box?.data;
  const when=box && new Date(numberOr(box.at));
  const label=d?`${getDate(bounded(d.day,0,1e7)).str} · ${bounded(d.level,1,10)} 级 · ${d.shops.length} 家店 · ${shortMoney(numberOr(d.cash))}`:'空着';
  return `<div class="shelf-row ${d?'':'empty'}"><span><b>${SHELF_NAMES[name]}</b><small>${label}</small>
    ${d?`<small>存于 ${when.getMonth()+1} 月 ${when.getDate()} 日 ${String(when.getHours()).padStart(2,'0')}:${String(when.getMinutes()).padStart(2,'0')}</small>`:''}</span>
    ${manual?`<button class="btn tiny green" data-action="${d?'shelf-over':'shelf-save'}" data-name="${name}">${d?'覆盖':'存入'}</button>`:''}
    ${d?`<button class="btn tiny teal" data-action="shelf-load" data-name="${name}">${name==='undo'?'换回来':'读取'}</button>`:''}</div>`;
}
function openSaves(){
  if(tourReturn) return;
  let broken=false;
  try{ broken=!!localStorage.getItem(shelfKey('broken')); }catch(e){ /* 无存储权限。 */ }
  openModal(panelHead('存档柜','平时自动保存，这里多留几份')+
    `<div class="section-title">手动存档</div>${SHELF_SLOTS.map(shelfRow).join('')}
    <div class="section-title">自动备份</div>${[...SHELF_AUTO,'undo'].map(shelfRow).join('')}
    ${broken?'<div class="info-banner warn">有一份读不出来的旧存档，原文还留着。</div><div class="modal-actions"><button class="btn cream" data-action="shelf-broken">导出原文</button></div>':''}
    <p class="muted">每月底自动备份，留最近两份。读档、导入或重开前，当前进度会放进「替换前的进度」。</p>
    <div class="modal-actions"><button class="btn cream" data-action="export-save">导出存档</button><button class="btn cream" data-action="import-save">导入存档</button></div>`,'saves');
}
function confirmShelf(name){
  const d=readShelf(name)?.data;
  openModal(panelHead('覆盖'+SHELF_NAMES[name]+'？',d?getDate(bounded(d.day,0,1e7)).str+' 的进度会被现在的替换，不能恢复。':'')+
    `<div class="confirm-actions"><button class="btn red" data-action="shelf-save" data-name="${name}">覆盖</button><button class="btn cream" data-action="saves">取消</button></div>`);
}
function downloadText(text,name){
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
