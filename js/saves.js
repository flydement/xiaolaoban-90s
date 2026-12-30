'use strict';

/* 存档柜：三个手动存档位，两份按月自动备份，一份“替换前”的底。
   正式存档读坏时先把原文收起来，再从自动备份接着玩；一份都读不出就锁住，不会被新开局覆盖。
   换了版本第一次打开，先把更新前的原文留底。 */
const SHELF_SLOTS=['slot1','slot2','slot3'], SHELF_AUTO=['auto1','auto2'];
const SHELF_NAMES={slot1:'存档一',slot2:'存档二',slot3:'存档三',auto1:'本月自动备份',auto2:'上次自动备份',undo:'替换前的进度',prior:'更新前的进度',prior2:'再上次更新前',broken:'以前没读出来的存档'};
const SHELF_KEPT=['prior','prior2','undo'];
const shelfKey=name=>SAVE_KEY+'_'+name;
let autoMonth=null, loadTrouble='', saveLocked=false;

/* 压缩：先转成 UTF-8 字节，再做 LZW，每个码 15 位占一个字。存档重复多，能压到原来的一成左右。
   头上写着原文长度，解出来对不上就当坏的。短文本不压。 */
const PACK_MARK='XLBZ1|', PACK_MIN=2000, PACK_SIZE=32768, PACK_BASE=32;
function packText(text){
  if(text.length<PACK_MIN||text.startsWith(PACK_MARK)) return text;
  let bytes;
  try{ bytes=unescape(encodeURIComponent(text)); }catch(e){ return text; }
  const out=[];let book=new Map(),next=256,at=bytes.charCodeAt(0);
  for(let i=1;i<bytes.length;i++){
    const c=bytes.charCodeAt(i),key=at*256+c,hit=book.get(key);
    if(hit!==undefined){ at=hit;continue; }
    out.push(String.fromCharCode(at+PACK_BASE));
    if(next<PACK_SIZE) book.set(key,next++); else{ book=new Map();next=256; }
    at=c;
  }
  out.push(String.fromCharCode(at+PACK_BASE));
  return PACK_MARK+bytes.length+'|'+out.join('');
}
function unpackText(raw){
  if(!raw||!raw.startsWith(PACK_MARK)) return raw;
  const bar=raw.indexOf('|',PACK_MARK.length),size=Number(raw.slice(PACK_MARK.length,bar)),out=[];
  let book=[],last='';
  for(let i=bar+1;i<raw.length;i++){
    const code=raw.charCodeAt(i)-PACK_BASE;
    let word=code<256?String.fromCharCode(code):book[code-256];
    if(word===undefined){ if(!last||code!==256+book.length) throw Error('存档压缩内容残缺');word=last+last[0]; }
    out.push(word);
    if(last){ if(256+book.length<PACK_SIZE) book.push(last+word[0]); else book=[]; }
    last=word;
  }
  const bytes=out.join('');
  if(bytes.length!==size) throw Error('存档压缩内容残缺');
  return decodeURIComponent(escape(bytes));
}
const shelfText=name=>{ const raw=localStorage.getItem(shelfKey(name));try{ return unpackText(raw); }catch(e){ return raw; } };
const storeText=(name,text)=>localStorage.setItem(shelfKey(name),packText(text));
// 把还没压过的备份压小。换成更短的内容不需要额外空间。返回有没有腾出地方。
function slimShelves(){
  let any=false;
  for(const name of Object.keys(SHELF_NAMES)){
    try{
      const raw=localStorage.getItem(shelfKey(name)),small=raw&&packText(raw);
      if(!raw||small.length>=raw.length||unpackText(small)!==raw) continue;
      localStorage.setItem(shelfKey(name),small);any=true;
    }catch(e){ /* 这份留着原样。 */ }
  }
  return any;
}
// 真的写不进去：说清原因，当场给出带走进度的办法。只弹一次，之后每天仍会自动重试。
let failShown=false;
function saveFailed(e){
  if(!storageWarned){ failShown=false;toast('浏览器没能保存进度，请导出存档。','warn'); }
  storageWarned=true;
  // 正开着别的窗口就等一等，下次存档时再弹。
  if(failShown||modalOpen||pendingEvent) return;
  failShown=true;state.paused=true;openSaveFailed(e);
}
function openSaveFailed(e){
  const full=/quota|full|exceed/i.test((e?.name||'')+(e?.message||''));
  openModal(`<div class="intro-card rescue"><h2>浏览器没能保存进度</h2>
    <p>${full?'这个浏览器给网页的存储空间满了，备份已经压缩过还是放不下。可以清一清手机空间，或者关掉别的网页再试。':'这个浏览器不让网页存东西。多半是无痕窗口，或者在微信、QQ 里直接打开的。请用手机自带的浏览器打开。'}</p>
    <p>现在这局还在，先导出一份再关页面。换到别的浏览器，从存档柜导入就能接着玩。</p>
    <div class="modal-actions"><button class="btn green" data-action="export-save">导出存档</button><button class="btn teal" data-action="save-text">复制成文字</button><button class="btn cream" data-action="save-retry">再试一次</button></div></div>`);
}

function readShelf(name){
  try{
    const got=JSON.parse(unpackText(localStorage.getItem(shelfKey(name))));
    // 坏档留的是原文；要是现在读得懂了，就当普通存档用。
    const box=name==='broken'&&got?{at:0,data:got}:got;
    return box && typeof box==='object' && Array.isArray(box.data?.shops)?box:null;
  }catch(e){ return null; }
}
function putShelf(name){
  if(tourReturn) return false;
  try{
    storeText(name,JSON.stringify({at:Date.now(),data:state}));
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
function keepPrior(raw){
  try{
    slimShelves();
    const last=localStorage.getItem(shelfKey('prior')),text=packText('{"at":'+Date.now()+',"data":'+raw+'}');
    if(last) try{ localStorage.setItem(shelfKey('prior2'),last); }catch(e){ /* 空间不足时只留最近一份。 */ }
    try{ localStorage.setItem(shelfKey('prior'),text); }
    catch(e){ for(const k of ['prior2','auto2','undo']) localStorage.removeItem(shelfKey(k));localStorage.setItem(shelfKey('prior'),text); }
  }catch(e){ /* 留底失败不影响读档。 */ }
}
// 只有更长的原文才替换已有的：残缺的坏档不能挤掉完整的那份。
function keepBroken(raw){
  loadTrouble='broken';
  try{ if((shelfText('broken')||'').length<raw.length) storeText('broken',raw); }catch(e){ /* 空间不足时保留原键。 */ }
}
function loadBackup(){
  for(const name of [...SHELF_AUTO,'prior']){
    try{
      const box=readShelf(name),s=box&&!(box.data.build>BUILD) && normalizeState(box.data);
      if(s){ loadTrouble='backup';return s; }
    }catch(e){ /* 换下一份。 */ }
  }
  return null;
}
// 换进另一份进度。原来的先放进“替换前”，可以换回来。
function adoptSave(next){
  if(!saveLocked) putShelf('undo');
  dismissFound();
  saveLocked=false;loadTrouble='';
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
  if(box?.data.build>BUILD){ toast('这份存档来自更新的版本，请先刷新页面','warn');return false; }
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
/* 以前更新时被误当成坏档、又被新开局盖掉的进度：找得到就问一次。 */
const saveMark=d=>d.day+'/'+d.shops.length+'/'+Math.round(numberOr(d.cash));
function foundSaves(){
  let seen=[];
  try{ seen=JSON.parse(localStorage.getItem(shelfKey('seen')))||[]; }catch(e){ /* 当作没问过。 */ }
  return ['broken','prior','prior2',...SHELF_AUTO].map(name=>({name,d:readShelf(name)?.data}))
    .filter(({d})=>d&&d.shops.length&&numberOr(d.day)>state.day+30&&!seen.includes(saveMark(d))).sort((a,b)=>b.d.day-a.d.day);
}
function dismissFound(){
  try{ localStorage.setItem(shelfKey('seen'),JSON.stringify(['broken','prior','prior2',...SHELF_AUTO].map(readShelf).filter(Boolean).map(b=>saveMark(b.data)))); }catch(e){ /* 下次再问。 */ }
}
function openFound(){
  const best=foundSaves()[0];
  if(!best) return false;
  openModal(panelHead('找到一份走得更远的进度','可能是以前更新时没读出来的')+
    `${shelfRow(best.name)}<p>现在这局是第 ${state.day} 天，${state.shops.length} 家店。读取后，现在这局会放进「替换前的进度」，随时能换回来。</p>
    <div class="confirm-actions"><button class="btn cream" data-action="found-skip">不用，继续现在这局</button></div>`);
  return true;
}
// 存档还在，只是这次读不了：先别开新局。
function openRescue(){
  if(loadTrouble==='other') return openYielded();
  const stale=loadTrouble==='stale',rows=[...SHELF_KEPT,...SHELF_AUTO,...SHELF_SLOTS].filter(readShelf);
  openModal(`<div class="intro-card rescue"><h2>${stale?'页面还是旧版本':'存档没有丢，这次没读出来'}</h2>
    <p>${stale?'你的存档是新版本写的，这个页面是浏览器留着的旧版。刷新后就能接着玩，存档没有动过。':'多半是更新时页面没有下载完整。先刷新一次；还不行，就从下面的备份接着玩。原来的存档一个字都没有改。'}</p>
    <div class="modal-actions"><button class="btn green" data-action="fresh-page">刷新页面</button><button class="btn cream" data-action="raw-save">导出原存档</button>${stale?'':'<button class="btn cream" data-action="import-save">导入存档</button>'}</div>
    ${stale||!rows.length?'':'<div class="section-title">备份</div>'+rows.map(shelfRow).join('')}
    ${stale?'':'<div class="section-title">都不要了</div><button class="btn red" data-action="reset-confirm">放弃旧存档，重新开局</button>'}</div>`);
}
// 同一个浏览器开了两个页面时，后打开的说了算，前一个停下来，免得互相覆盖。
function yieldSave(){
  if(saveLocked) return;
  loadTrouble='other';saveLocked=true;state.paused=true;render();openYielded();
}
function openYielded(){
  openModal(`<div class="intro-card rescue"><h2>另一个页面在玩这局</h2><p>为了不互相覆盖，这个页面停止了存档。</p>
    <div class="modal-actions"><button class="btn green" data-action="fresh-page">在这里接着玩</button></div></div>`);
}
function openSaveText(){
  openModal(panelHead('用文字搬存档','换手机、换浏览器，或者下载不了文件时用')+
    `<div class="section-title">复制</div><textarea class="save-text" id="saveText" readonly aria-label="当前存档文字">${JSON.stringify(state).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</textarea>
    <div class="modal-actions"><button class="btn green" data-action="copy-save">复制全部</button></div>
    <div class="section-title">粘贴</div><textarea class="save-text" id="pasteText" aria-label="粘贴存档文字" placeholder="把存档文字粘贴到这里"></textarea>
    <div class="modal-actions"><button class="btn teal" data-action="paste-save">读取粘贴的存档</button><button class="btn cream" data-action="saves">返回</button></div>`);
}
function adoptText(text){
  try{
    const raw=JSON.parse(text);
    if(raw?.build>BUILD){ toast('这份存档来自更新的版本，请先刷新页面','warn');return false; }
    const next=normalizeState(raw);
    if(!next){ toast('这不是有效的小老板存档','warn');return false; }
    adoptSave(next);toast('存档已导入并暂停，点 1× 继续营业','ok');return true;
  }catch(e){ toast('存档解析失败，请确认内容完整','warn');return false; }
}
function shelfRow(name){
  const box=readShelf(name),manual=SHELF_SLOTS.includes(name),d=box?.data;
  const when=box && new Date(numberOr(box.at));
  const label=d?`${getDate(bounded(d.day,0,1e7)).str} · ${bounded(d.level,1,10)} 级 · ${d.shops.length} 家店 · ${shortMoney(numberOr(d.cash))}`:'空着';
  return `<div class="shelf-row ${d?'':'empty'}"><span><b>${SHELF_NAMES[name]}</b><small>${label}</small>
    ${d&&box.at?`<small>存于 ${when.getMonth()+1} 月 ${when.getDate()} 日 ${String(when.getHours()).padStart(2,'0')}:${String(when.getMinutes()).padStart(2,'0')}</small>`:''}</span>
    ${manual?`<button class="btn tiny green" data-action="${d?'shelf-over':'shelf-save'}" data-name="${name}">${d?'覆盖':'存入'}</button>`:''}
    ${d?`<button class="btn tiny teal" data-action="shelf-load" data-name="${name}">${name==='undo'?'换回来':'读取'}</button>`:''}</div>`;
}
function openSaves(){
  if(tourReturn) return;
  let broken=false;
  try{ broken=!!localStorage.getItem(shelfKey('broken')); }catch(e){ /* 无存储权限。 */ }
  openModal(panelHead('存档柜','v'+VERSION+' · '+(storageWarned?'自动保存失败，请导出存档':'每天自动保存'))+
    `<div class="section-title">手动存档</div>${SHELF_SLOTS.map(shelfRow).join('')}
    <div class="section-title">自动备份</div>${SHELF_AUTO.map(shelfRow).join('')}
    <div class="section-title">更新与替换前的留底</div>${SHELF_KEPT.map(shelfRow).join('')}${readShelf('broken')?shelfRow('broken'):''}
    ${broken?'<div class="info-banner warn">有一份读不出来的旧存档，原文还留着。</div><div class="modal-actions"><button class="btn cream" data-action="shelf-broken">导出原文</button></div>':''}
    <p class="muted">每月底自动备份，留最近两份；每次更新后第一次打开，先把更新前的进度留底。读档、导入或重开前，当前进度会放进「替换前的进度」。</p>
    <div class="modal-actions"><button class="btn cream" data-action="export-save">导出存档</button><button class="btn cream" data-action="import-save">导入存档</button><button class="btn cream" data-action="save-text">用文字搬存档</button></div>
    <p class="muted">存档留在这个浏览器里。清理浏览器数据、用无痕窗口或换一个浏览器打开，都看不到它。重要进度请导出一份。</p>`,'saves');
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
