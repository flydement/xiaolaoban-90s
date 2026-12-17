'use strict';

function styleHint(key,t){
  if(key==='original') return '原装 · 无额外加成';
  const f=FACADES[key];
  const effect=t?.key==='police'?'巡逻概率':t?.key?'建筑客流':t?.shop?'店铺流水':'流水或客流';
  return f.brief+' · '+effect+' +'+f.rate+(t?.key==='police'?' 个百分点':'%');
}
function lookShortcut(t){
  const style=t.record?.style||'original',f=FACADES[style];
  return `<button class="look-jump" data-action="look" data-target="${t.slot}">
    <span><b>${f.name}</b>　${style==='original'?'每年推出新图纸':styleHint(style,t)}</span><b>翻新外观 ›</b></button>`;
}
function currentStyles(){
  return facadeKeys.filter(k=>facadeAvailable(k) && k!=='original').reverse();
}
function portraitBox(t,style,title=''){
  return `<span data-style="${style}" class="miniature ${t.shop?'shop':'site'}">${facadeArt(t,style)}${title?'<b>'+title+'</b>':''}</span>`;
}
function styleGallery(t,selected,action,group){
  const sorted=facadeKeys.filter(k=>k!=='original' && !facadeAvailable(k));
  const groupMode=!!group;
  const active=t.record?.style||'original';
  const keys=[...currentStyles(),...(!groupMode && active!=='original'?['original']:[]),...sorted];
  return `<div class="style-gallery">${keys.map(key=>{
    const f=FACADES[key],locked=!facadeAvailable(key),now=!groupMode&&active===key;
    const tag=locked?'未开放':now?'现用':selected===key?'试装中':f.year===getDate(state.day).year?'本年新款':'';
    return `<button class="style-tile ${selected===key?'previewing':''} ${now?'on-site':''}"
       data-action="${action}" data-target="${t.slot}" data-style="${key}" data-group="${group||''}"
       aria-pressed="${selected===key}" ${locked?'disabled':''}>
       ${portraitBox(t,key)}<strong>${f.name}<small>${tag||f.year}</small></strong>
       <span>${locked?f.year+' 年推出':key==='original'?'恢复原状':f.brief+' +'+f.rate+(t.key==='police'?' 点':'%')}</span></button>`;
  }).join('')}</div>`;
}
function backToProperty(t){
  return t.shop?`<button class="btn cream" data-action="shop-pane" data-shop="${t.slot}" data-pane="base">回到店面</button>`:
    `<button class="btn cream" data-action="open-building" data-building="${t.key}" data-slot="${t.slot}">回到建筑</button>`;
}
function openLook(slot,chosen){
  const id=activeStreet(),t=renewalTarget(id,slot);
  if(!t) return;
  const active=t.record?.style||'original';
  const adj=t.shop?DOOR_SLOT[t.shop.doorId]:null;
  const local=adj?publicStyle(id,adj):null;
  const recommended=local && local!=='original' && active!==local?local:currentStyles().find(k=>k!==active);
  const style=facadeAvailable(chosen)?chosen:recommended;
  const p=renewalPlan(t,style),estimate=renewalEstimate(id,[p]);
  const before=FACADES[active],after=FACADES[style];
  let effect='预计本街 30 天利润变化 '+signed(estimate.profit);
  let neighbor='';
  if(t.shop){
    effect='预计本店 30 天利润变化 '+signed(estimate.profit);
    if(adj && slotBuilding(id,adj)){
      neighbor=`<button class="neighbor-link" data-action="look" data-target="${adj}">紧邻${buildingName(id,adj)} · ${FACADES[local].name} ›</button>`;
    }
  }else{
    const change=t.key==='police'?'今日巡逻 '+patrolChance(id,slot)+'% → '+patrolChance(id,slot,state.day,estimate.looks)+'%':
      '今日客流 '+dailyTraffic(id,slot)+' → '+dailyTraffic(id,slot,state.day,streetBuildings(id),estimate.looks)+' 人';
    effect=change+' · '+effect;
    neighbor=streetShops(id).filter(s=>DOOR_SLOT[s.doorId]===slot).map(s=>
      `<button class="neighbor-link" data-action="look" data-target="${s.id}">${doorById(s.doorId).name} · ${FACADES[storeStyle(s)].name} ›</button>`).join('');
  }
  openModal(panelHead(t.name+' · 翻新外观',STREETS[id].name+' · '+getDate(state.day).year+' 年 · 资金 '+money(state.cash))+
    `<div class="compare-scene">
      <div>${portraitBox(t,active,'现在')}<b>${before.name}</b><small>${styleHint(active,t)}</small></div>
      <em>➜</em>
      <div>${portraitBox(t,style,'试装')}<b>${after.name}</b><small>${styleHint(style,t)}</small></div>
    </div>
    <div class="renew-quote"><div><strong>${effect}</strong>
      <span>${p.subsidy?'本年首翻七五折':'本年优惠已用'}${estimate.matches?' · 本次同款联动 '+estimate.matches+' 家':''}${p.reason?'':' · 余 '+money(state.cash-p.cost)}</span></div>
      <button data-action="do-look" data-target="${t.slot}" data-style="${style}" class="btn green" ${p.reason?'disabled':''}>${p.reason||'确认翻新'}${active===style?'':' '+money(p.cost)}</button></div>
    <div class="look-hint">同款联动 · 店铺与紧邻建筑使用相同的新外观，店铺流水 +4%。${neighbor}</div>
    ${t.key==='school'?'<p class="warn-banner">如遇学校搬迁，将拆除外观并返还上次翻新款的一半。</p>':''}
    <div class="section-title">图纸目录 <small>选择样式查看变化</small></div>
    ${styleGallery(t,style,'look')}
    <p class="muted">每栋每年首次翻新享七五折，随时可换款。新效果替代旧效果，试算不含施工费。经营等级与共建进度保留。</p>
    <div class="modal-actions">${backToProperty(t)}
      <button class="btn teal" data-action="renewals">本街翻新册</button><button class="btn cream" data-action="contest">年度评选</button></div>`,
    'look-'+t.slot+'-'+style);
}
function showFinishedLook(slot){
  const t=renewalTarget(activeStreet(),slot),key=t.record.style;
  playCue('coin');
  openModal(panelHead(t.name+' · 翻新完工',getDate(state.day).str+' · 余款 '+money(state.cash))+
    `<div class="finished-look">${portraitBox(t,key)}<b>${FACADES[key].name}</b><span>${styleHint(key,t)}</span></div>
    <div class="modal-actions">${backToProperty(t)}
      <button class="btn cream" data-action="renewals">继续翻新</button>
      <button class="btn green" data-action="focus-property" data-target="${slot}">回街上看看</button></div>`);
}
function renewalHeader(tab){
  const id=activeStreet(),year=getDate(state.day).year;
  const links=[['renewals','逐栋翻新'],['look-batch','成片翻新'],['contest','街景评选']];
  return panelHead(STREETS[id].name+' · 街景翻新册',year+' 年 · '+streetTargets(id).length+' 处建筑 · 资金 '+money(state.cash))+
    `<nav class="renew-nav">${links.map(([key,label])=>`<button class="tab ${key===tab?'active':''}" data-action="${key}">${label}</button>`).join('')}</nav>`;
}
function openRenewals(){
  const id=activeStreet(),targets=streetTargets(id),p=streetContest(id);
  const section=(name,list)=>!list.length?'':`<div class="section-title">${name}<small>${list.filter(t=>t.record?.style&&t.record.style!=='original').length} / ${list.length} 已翻新</small></div>
    <div class="renovation-list">${list.map(t=>{
      const style=t.record?.style||'original';
      const note=t.shop?(matchingFacade(t.shop)?'同款 +4%':DOOR_SLOT[t.shop.doorId]?'邻'+buildingName(id,DOOR_SLOT[t.shop.doorId]):'独立门面'):'设施 '+facilityLevel(id,t.slot)+' 级';
      return `<button data-action="look" data-target="${t.slot}">${portraitBox(t,style)}
        <span><b>${t.name}</b><small>${FACADES[style].name} · ${note}</small></span><em>›</em></button>`;
    }).join('')}</div>`;
  openModal(renewalHeader('renewals')+`<button class="contest-ribbon" data-action="contest">
      <b>${p.year} · ${p.theme[0]}</b><span>${contestStatus(p)} ›</span></button>
      <div class="look-hint">1992 至 2000 年每年推出新图纸。每栋每年首次七五折，同款相邻可带动店铺流水 +4%。</div>
      ${section('固定建筑',targets.filter(t=>t.key))}
      ${section('自家店铺',targets.filter(t=>t.shop))}
      ${!streetShops(id).length?'<div class="info-banner">还没有店铺，开店后就能搭配街景。</div>':''}`);
}

function openLookBatch(group='plain',style=currentStyles()[0]){
  const id=activeStreet(),p=renewalBatch(id,group,style);
  if(!p) return;
  const estimate=renewalEstimate(id,p.plans);
  const sample=p.plans.find(plan=>plan.t.shop)?.t||p.plans[0]?.t||streetTargets(id)[0];
  const fixed=p.plans.filter(plan=>plan.t.key).length;
  const groups=Object.entries(RENEW_GROUPS).map(([k,label])=>
    `<button class="btn ${group===k?'teal':'cream'}" data-action="look-batch" data-group="${k}" data-style="${style}">${label}</button>`).join('');
  const rows=p.plans.map(plan=>`<div><span>${plan.t.name} · ${FACADES[plan.t.record?.style||'original'].name}</span><b>${money(plan.cost)}</b></div>`).join('');
  openModal(renewalHeader('look-batch')+
    `<div class="batch-tabs">${groups}</div>
      <div class="batch-preview">${portraitBox(sample,style)}
        <div><b>${FACADES[style].name}</b><span>${styleHint(style)} · 本次同款联动 ${estimate.matches} 家</span>
          <small>翻新 ${fixed} 处固定建筑和 ${p.plans.length-fixed} 家店铺。跳过同款和施工中的地块。</small></div></div>
      <div class="renew-quote"><div><strong>预计本街 30 天利润变化 ${signed(estimate.profit)}</strong>
        <span>施工费 ${money(p.cost)} · 余 ${money(state.cash-p.cost)}</span></div>
        <button class="btn green" data-action="batch-confirm" data-group="${group}" data-style="${style}" ${p.reason?'disabled':''}>${p.reason||'核对清单 ›'}</button></div>
      ${styleGallery(sample,style,'look-batch',group)}
      <div class="section-title">预计施工清单 <small>已计入首翻优惠</small></div>
      <div class="batch-list">${rows||'没有需要翻新的建筑'}</div>`);
}
function confirmLookBatch(group,style){
  const id=activeStreet(),p=renewalBatch(id,group,style);
  if(!p || p.reason) return;
  openModal(panelHead('核对施工清单',STREETS[id].name+' · '+RENEW_GROUPS[group])+
    `<div class="warn-banner">${p.plans.length} 处建筑将统一改为「${FACADES[style].name}」。新外观会替换原有效果，学校搬迁时只退上次翻新款的一半。</div>
    <div class="batch-list">${p.plans.map(item=>`<div><span>${item.t.name} · ${FACADES[item.t.record?.style||'original'].name}</span><b>${money(item.cost)}</b></div>`).join('')}</div>
    <div class="receipt">共计 ${money(p.cost)} · 完工后余 ${money(state.cash-p.cost)}</div>
    <div class="confirm-actions"><button class="btn green" data-action="do-batch" data-group="${group}" data-style="${style}" data-price="${p.cost}">确认施工 · ${money(p.cost)}</button>
    <button class="btn cream" data-action="look-batch" data-group="${group}" data-style="${style}">返回调整</button></div>`);
}
function contestStatus(p){
  return p.record?STREETS[p.record.street].name+'已获'+(p.record.grade===2?'金牌':'银牌'):
    p.grade===2?'可领金牌':p.grade===1?'可领银牌':'还剩 '+p.left+' 天';
}
function awardCards(){
  return Object.entries(state.awards).reverse().map(([year,a])=>{
    const scene=publicPortrait(a.building,a.style);
    return `<article class="street-album"><div data-style="${a.style}" class="miniature">${scene}${storefront({bizId:a.biz,tracks:[0,0]},a.style,a.day)}</div>
      <div><b>${year} · ${yearTheme(year)[0]}</b>
      <span>${STREETS[a.street].name} · ${a.shops} 家开张</span>
      <small>${FACADES[a.style].name} · ${BIZ[a.biz].name}与${BUILDINGS[a.building].name}</small></div>
      <strong class="${a.grade===2?'gold':''}">${a.grade===2?'金':'银'}</strong></article>`;
  }).join('');
}
function openContest(){
  const p=streetContest();
  const list=(title,rows)=>`<section class="criteria"><h4>${title}</h4>${rows.map(([label,n,need])=>
    `<div class="goal-row ${n>=need?'achieved':''}"><span>${label}</span><b>${n>=need?'✓ ':''}${n}/${need}</b></div>`).join('')}</section>`;
  const action=p.grade && !p.record?
    `<button class="btn green" data-action="entry">交稿领${p.grade===2?'金':'银'}牌 ›</button>`:
    `<button class="btn cream" data-action="renewals">查看建筑</button>`;
  const streets=streetKeys().map(id=>`<button class="btn tiny ${id===p.id?'teal':'cream'}" data-action="compare-street" data-street="${id}">${STREETS[id].name}</button>`).join('');
  openModal(renewalHeader('contest')+
    `<div class="contest-paper"><div class="edition">城南晚报 · ${p.year} 年度街景</div>
      <h3>${p.theme[0]}</h3><p>“${p.theme[1]}”</p></div>
      <div class="modal-actions">${streets}</div>
      <div class="contest-goals">${list('银牌 · 本街全部完成',p.silver)}${list('金牌 · 在银牌基础上再完成',p.gold)}</div>
      <div class="renew-quote"><div><strong>${contestStatus(p)}</strong>
        <span>${p.record?'下一届在明年 1 月 1 日开评。':'全城每年只交一次稿。可选奖金，或让全街获得 90 天头版推荐。'}</span></div>${action}</div>
      <div class="section-title">获奖留影 <small>${Object.keys(state.awards).length} 张</small></div>
      <div class="award-shelf">${awardCards()||'<p class="muted">获奖后，这里会收录同款建筑与店铺的合影。千禧年后五街轮流做金牌主场。</p>'}</div>`);
}
function confirmEntry(){
  const p=streetContest();
  if(!p.grade || p.record) return;
  const args=`data-action="award" data-year="${p.year}" data-grade="${p.grade}"`;
  openModal(panelHead(p.year+' 年 · '+(p.grade===2?'金牌':'银牌')+'交稿',STREETS[p.id].name+' · '+p.theme[0])+
    `<div class="info-banner">入选门面 · ${shopLabel(p.subject)}。本年只有一次交稿机会。${p.grade===1?'现在领银牌，或等本街达成全部条件再领金牌。':''}</div>
    <div class="choices">
      <button class="choice-btn" ${args} data-reward="cash"><span class="choice-label">领取奖金 · ${money(p.prize)}</span><span class="choice-note">立即入账，不计入经营利润。</span></button>
      <button class="choice-btn" ${args} data-reward="press"><span class="choice-label">登上头版 · 全街流水 +${p.rate}%</span><span class="choice-note">推荐持续 90 天，新开的店也能受益。</span></button>
    </div><div class="modal-actions"><button class="btn cream" data-action="contest">稍后再交</button></div>`);
}
