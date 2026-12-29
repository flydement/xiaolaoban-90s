'use strict';

function giftNpc(id,kind){
  if(!Object.hasOwn(PEOPLE,id)||!knows(id)) return false;
  const npc=state.npcs[id],person=PEOPLE[id];
  const cost=kind==='pref'?200:80, gain=kind==='pref'?12:5;
  if(state.day-npc.lastGiftDay<30 || state.cash<cost) return false;
  state.cash-=cost;
  npc.favor=Math.min(100,npc.favor+gain);
  npc.lastGiftDay=state.day;
  logEvent('人情','给'+person.name+'送了'+(kind==='pref'?person.gift:'水果')+'，好感升至 '+npc.favor+'。');
  return true;
}
function contactTitle(id){
  const person=PEOPLE[id];
  return (id==='principal' && state.flags.schoolMoved?'新校区校长':person.job)+' · '+STREETS[person.street].name;
}
function mailBadge(key){
  const m=state.mail[key];
  if(m?.status==='new') return '请回电';
  if(m?.status==='active') return goalProgress(storyInfo(key).story.goal).met?'可交付':'进行中';
  if(m?.status==='done') return '已回信';
  if(m?.status==='later') return (m.until-state.day)+' 天后再约';
  const {id,stage,person}=storyInfo(key);
  if(!knows(id)) return '入驻'+STREETS[person.street].name;
  if(stage && state.mail[id+'0']?.status!=='done') return '先完成上篇';
  if(stage && state.npcs[id].favor<20) return '需好感 20';
  const day=letterDue(key);
  return day<=state.day?'即将来信':getDate(day).str;
}
function pendingLetters(){
  const ordered=STORY_KEYS.filter(k=>['new','active'].includes(state.mail[k]?.status));
  return ordered.sort((a,b)=>state.mail[a].until-state.mail[b].until);
}
function pagerFace(){
  const n=mailCount(), first=pendingLetters()[0];
  const message=first?storyInfo(first).person.name+' · '+storyInfo(first).story.title:'开机待命　请留意传呼';
  return `<button class="pager" data-action="pager"><span class="screen"><b>${String(n).padStart(2,'0')}</b><span>${message}</span></span>
    <span class="pager-keys"><i class="${n?'blink':''}"></i>BP 机 ›</span></button>`;
}
function storyRow(key){
  const m=state.mail[key],{id,person,story}=storyInfo(key),main=STORY_LETTERS.get(key)===currentChapter();
  const progress=goalProgress(story.goal);
  return `<button class="mail-row" data-action="person" data-npc="${id}">
    ${portrait(id)}<span><b>${main?mainTag():''}${person.name} · ${story.title}</b>
      <small>${progress.label} ${progress.now}/${progress.need}</small></span>
    <span class="reply ${progress.met?'ready':''}">${mailBadge(key)}<small>还剩 ${m.until-state.day} 天</small></span>
  </button>`;
}
function openPager(){
  const keys=pendingLetters();
  const futures=STORY_KEYS.filter(k=>!state.mail[k] && letterDue(k)!=null).sort((a,b)=>letterDue(a)-letterDue(b));
  openModal(panelHead('传呼记录','城南寻呼台 · '+getDate(state.day).str)+
    `<div class="bp-title">BP–928　｜　${String(keys.length).padStart(2,'0')} 条待办　▮▮▮</div>
    <p class="muted">收到传呼后 30 天内回电，接受后有 75 天完成。逾期 30 天后会重发，时钟在这里暂停。</p>
    ${keys.map(storyRow).join('')||'<div class="empty-note">暂时没有待处理的传呼。</div>'}
    <div class="section-title">接下来</div>
    ${futures.slice(0,4).map(k=>`<button class="store-line" data-action="person" data-npc="${storyInfo(k).id}"><b>${storyInfo(k).person.name} · ${storyInfo(k).story.title}</b><span>${mailBadge(k)} ›</span></button>`).join('')||'<div class="empty-note">结识新街坊或完成上篇，会有更多来信。</div>'}
    ${STORY_KEYS.filter(k=>state.mail[k]?.status==='later').map(k=>`<button class="store-line" data-action="person" data-npc="${storyInfo(k).id}"><b>${storyInfo(k).story.title}</b><span>${mailBadge(k)}</span></button>`).join('')}
    <div class="modal-actions"><button class="btn cream" data-action="contacts">街坊名录</button><button class="btn teal" data-action="album">翻纪念册</button></div>`);
}
function chapterHTML(key){
  const {id,person,stage,story}=storyInfo(key),m=state.mail[key];
  let note='';
  if(m?.status==='done'){
    note=`<p>${m.choice==='complete'?story.finish:'你帮忙'+story.alt+'，事情顺利办妥。'+person.name+'专程寄来了谢礼。'}</p>
      <div class="stamp-line">${getDate(m.doneDay).str}　收藏「${story.item}」</div>`;
  }else if(m && ['new','active'].includes(m.status)){
    const p=goalProgress(story.goal), v=letterValue(key);
    const taken=m.status==='active';
    const prior=stage && state.mail[id+'0']?.choice==='sponsor'?'上次多亏你出钱帮忙。':stage?'上回你亲手办的事，大伙儿都还记着。':'';
    const line=key==='principal1' && state.flags.schoolMoved?'新校舍的走廊空着一面墙。老教室黑板旁那条身高线，能不能再找一张老照片留作纪念？':story.line;
    note=`<div class="letter-paper">“${prior}${line}”</div>
      <div class="quest-bar"><b>${p.label} · ${p.now}/${p.need}</b><span>剩 ${m.until-state.day} 天</span></div>
      <p>亲手办妥可得 ${money(v)}、好感 +26、${STREETS[person.street].name}流水 +15% 持续 45 天。出钱帮忙得好感 +14。两种做法都能收到「${story.item}」。</p>
      <div class="confirm-actions">
      <button class="btn green" data-action="answer" data-key="${key}" data-choice="${taken?'complete':'take'}" ${taken&&!p.met?'disabled':''}>${taken?(p.met?'交付并回电':'等待达标'):'接下委托 · 75 天'}</button>
      <button class="btn cream" data-action="sponsor" data-key="${key}" ${state.cash<v?'disabled':''}>${story.alt} −${money(v)}</button>
      ${!taken?`<button class="undo" data-action="answer" data-key="${key}" data-choice="later">下月再谈</button>`:''}</div>`;
  }else{
    const due=letterDue(key);
    note=`<p>${stage?'上篇结案 '+story.after+' 天后、好感达到 20 收到回信。':'入驻 '+story.after+' 天后第一次来信。'}${stage&&due!=null?'最早 '+getDate(due).str:''}</p>`;
  }
  return `<section class="chapter ${m?.status==='done'?'archived':''}"><h4>第${stage?'二':'一'}篇 · ${story.title}<small>${mailBadge(key)}</small></h4>${note}</section>`;
}
function openPerson(id){
  const p=PEOPLE[id],npc=state.npcs[id];
  if(!p||!knows(id)) return;
  const cool=Math.max(0,30-state.day+npc.lastGiftDay);
  openModal(panelHead(p.name,contactTitle(id)+' · '+getDate(state.day).str)+
    `<div class="person-sheet">${portrait(id)}<div><b>${npcFavorName(npc.favor)} · 好感 ${npc.favor}</b>
      <div class="favor-bar"><i style="width:${npc.favor}%"></i></div><p>“${p.say}”</p><small>${p.perk}</small></div></div>
    <div class="modal-actions greeting">
      <button class="btn tiny cream" data-action="gift" data-npc="${id}" data-kind="normal" ${cool||state.cash<80?'disabled':''}>水果 ¥80 · +5</button>
      <button class="btn tiny green" data-action="gift" data-npc="${id}" data-kind="pref" ${cool||state.cash<200?'disabled':''}>${p.gift} ¥200 · +12</button>
      <span class="muted">${cool?cool+' 天后可再送':'每 30 天送一次'}</span></div>
    ${storyVisitHTML(id)}${chapterHTML(id+'0')}${chapterHTML(id+'1')}
    <div class="modal-actions"><button class="btn cream" data-action="pager">传呼记录</button><button class="btn teal" data-action="contacts">名录</button></div>`);
}
function tabNpcsHTML(){
  const people=Object.keys(PEOPLE);
  return `<h3>街坊名录 · ${people.filter(knows).length} / ${people.length}</h3>
    <p class="tab-lead">点头像可回电、送礼或看往来。入驻新街，结识当地人。</p>
    ${people.map(id=>{
      const p=PEOPLE[id],npc=state.npcs[id],met=knows(id);
      const current=id+(state.mail[id+'0']?.status==='done'?1:0);
      return `<button class="contact-row ${met?'':'future'}" data-action="${met?'person':'city'}" data-npc="${id}" data-street="${p.street}">
        ${portrait(id)}<span><b>${storyWants(id)?mainTag():''}${p.name} · ${p.job}</b><small>${mailBadge(current)}</small></span>
        <small>${met?npcFavorName(npc.favor)+' '+npc.favor:'去看看'} ›</small></button>`;
    }).join('')}`;
}
function openAlbum(){
  const done=STORY_KEYS.filter(k=>state.mail[k]?.status==='done');
  const years=Object.keys(MEMORIES);
  const count=done.length+Object.keys(state.stamps).length;
  const items=STORY_KEYS.map((key,i)=>{
    const {id,story,person}=storyInfo(key),m=state.mail[key],met=m?.status==='done';
    return `<button class="souvenir ${met?'':'missing'}" data-action="${knows(id)?'person':'city'}" data-npc="${id}" data-street="${person.street}">
      <small>NO.${String(i+1).padStart(2,'0')} · ${person.name}</small><b>${met?story.item:'未收录'}</b>
      <small>${met?getDate(m.doneDay).str:story.title}</small></button>`;
  }).join('');
  openModal(panelHead('铁皮饼干盒','收藏 '+count+' / '+(STORY_KEYS.length+years.length)+' · 点纪念品查看往事')+
    `${masterLink()}<div class="section-title">年代纪念 · 点击查看挑战</div>
    <div class="collection">${years.map(y=>{
      const status=stampStatus(y);
      return `<button class="souvenir year ${status==='已盖章'?'':status==='可盖章'?'claim':'missing'}" data-action="year" data-year="${y}">
        ${propSVG(y)}<b>${MEMORIES[y][0]}</b><small>${y} · ${status}</small></button>`;
    }).join('')}</div>
    <div class="section-title">街坊寄来的小东西</div><div class="collection">${items}</div>`);
}
function openPaper(){
  const d=getDate(state.day),current=seasonIssue(d.month);
  openModal(panelHead('城南晚报','第 '+(Math.floor(state.day/30)+1)+' 期 · '+d.year+' 年 '+d.month+' 月 · 零售两角')+
    `<div class="paper-lead"><h3>${current[0]}</h3><p>${current[1]} ${current[2].split(' ').map(id=>BIZ[id].name).join('、')} 本月流水 +${current[3]}%。</p></div>
    ${shadyNewsHTML()}${orderShortcut()}<div class="section-title">四季生意经</div><div class="calendar-grid">${series(12,i=>{
      const [title,,biz,rate]=seasonIssue(i+1);
      return `<div class="${i+1===d.month?'now':''}"><b>${i+1} 月 · ${title}</b><small>${biz.split(' ').map(k=>BIZ[k].name).join('、')} +${rate}%</small></div>`;
    })}</div><div class="section-title">九十年代大事记</div>
    ${Object.entries(YEARS).map(([y,[title,body]])=>`<div class="year-line ${y>d.year?'pending':''}"><b>${y}</b><span><strong>${title}</strong>　${body}</span></div>`).join('')}
    <div class="modal-note">采用每月 30 天的游戏历法。以上为游戏内的经营设定。</div>`);
}
function openMonument(){
  const f=state.flags;
  const final=state.monument===MONUMENT.length;
  const recap=final?`<div class="ending">${streetPanorama()}
    <h3>那年春天，只有一间铺子</h3>
    <p>${getDate(numberOr(f.endingDay,state.day)).str}，广场的钟敲了十二下。七条街的店招一起亮起来。收音机里，晓燕正在读一封从梧桐街寄来的信。</p>
    <p>“你说等生意好了，就把老街画进城里的地图。今天我坐上最后一班车，看见了那块招牌。”</p>
    ${epilogueHTML()}
    <b>${fmt(f.endingShops)} 家店 · ${fmt(f.endingItems)} 件街坊纪念品 · 总流水 ${money(f.endingRevenue)}</b>
    <div class="modal-actions"><button class="btn gold" data-action="album">翻纪念册</button><button class="btn green" data-action="close-modal">继续经营</button></div></div>`:'';
  openModal(panelHead('世纪工程 · '+state.monument+'/3','老板 9 级开放 · 每完成一步，所有营业街知名度 +12')+recap+
    MONUMENT.map((p,i)=>{
      const ready=state.level>=9 && i===state.monument && p.test() && state.cash>=monumentCost(i);
      return `<div class="upgrade-row"><div class="upgrade-info"><b>${i+1}. ${p.title}</b><span>${p.condition}</span></div>
        <button class="btn teal" data-action="build-monument" data-index="${i}" ${ready?'':'disabled'}>${i<state.monument?'已完工':'投资 '+money(monumentCost(i))}</button></div>`;
    }).join(''));
}
