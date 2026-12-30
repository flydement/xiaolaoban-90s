'use strict';

/* ============================================================
   弹窗基础
   ============================================================ */
let modalOpener=null;
function openModal(html,view=''){
  stopProgram();
  const root=document.getElementById('modal-root');
  const previous=root.firstElementChild?.firstElementChild;
  const scroll=view && previous?.dataset.view===view ? previous.scrollTop : 0;
  if(!modalOpen) modalOpener=document.activeElement;
  modalOpen=true;document.body?.classList.add('modal-on');
  document.getElementById('app').inert=true;
  root.innerHTML='<div class="modal-backdrop"><div class="modal-card" role="dialog" aria-modal="true" tabindex="-1">'+html+'</div></div>';
  const card=root.firstElementChild?.firstElementChild;
  if(card){
    const title=card.querySelector('h2');
    if(title){
      title.id='dialog-title';
      card.setAttribute('aria-labelledby',title.id);
    }
    card.dataset.view=view;
    card.scrollTop=scroll;
    card.focus({preventScroll:true});
  }
}
function closeModal(){
  stopProgram();
  modalOpen=false;document.body?.classList.remove('modal-on');
  document.getElementById('app').inert=false;
  pendingEvent=null;
  document.getElementById('modal-root').innerHTML='';
  if(modalOpener?.isConnected) modalOpener.focus({preventScroll:true});
  modalOpener=null;
  acc=0;
}

function panelHead(title,sub){
  return `<div class="modal-head"><div class="modal-title"><h2>${title}</h2><div class="muted">${sub}</div></div>
    <button class="btn ghost close-x" aria-label="关闭" data-action="close-modal">✕</button></div>`;
}
function shortMoney(n){
  if(Math.abs(n)<100000) return money(n);
  const div=Math.abs(n)>=1e8?1e8:1e4;
  return '¥'+(n/div).toFixed(1)+(div===1e8?'亿':'万');
}
function openIntro(){
  openModal(`<div class="intro-card">
    <div class="intro-kicker">城南　·　1992 年春</div>
    <h2>小老板<span>一条街的 90 年代</span></h2>
    ${streetPanorama()}
    <p>收音机在播早间新闻，第一班客车刚进站。你把攒下的 <b>¥25,000</b> 揣进上衣口袋，梧桐街有四间小铺正在招租。</p>
    <div class="intro-goal"><b>第一笔生意</b>　点「＋ 开店」挑间小铺，两条专线都能升。三天后看 BP 机，沈校长有事找你。</div>
    <div class="intro-goal"><b>一张街图</b>　房东钱阿婆手里有半张没画完的城南街图。跟着「主线」把剩下的街一块块找齐，十章故事陪你升到 10 级。</div>
    <div class="intro-badges">${STREET_IDS.length} 条街　·　${CITY_DOOR_COUNT} 个门面　·　50 种生意　·　双线 12 点　·　14 项商圈企划</div>
    <div class="intro-goal adult"><b>成人向内容　${shadyOn()?'已打开':'未打开'}</b>　帮派、赌博、骗局、下岗、严打和夜场，照着那个年代写。没有露骨文字和画面。
      <button class="btn tiny ${shadyOn()?'cream':'red'}" data-action="shady-intro">${shadyOn()?'关掉':'我已满 18 岁，打开'}</button></div>
    <div class="modal-actions"><button class="btn green" data-action="start-game">选第一间铺子 ›</button>
      <button class="btn" data-action="tour" data-origin="intro">试玩 1998 · 五街全开</button>
      <button class="btn cream" data-action="sandbox-entry" data-origin="intro">沙盒测试</button>
      <button class="btn cream" data-action="import-save">导入存档</button><span class="spacer"></span>
      <button class="btn tiny cream" data-action="sound">${state.ui.sound?'提示音已开':'开启传呼声'}</button></div>
    <div class="modal-note">正式开局每天自动存档。试玩使用独立临时进度，退出后不保存。</div>
  </div>`);
}
function signed(n){ return (n<0?'−':'+') + money(Math.abs(n)); }
function outlook(f){
  if(f.site===undefined) return '';
  return `<div class="outlook">日流水试算 · 施工期 ${money(f.site)} → 建成${f.next} ${money(f.after)}</div>`;
}
function assignCandidate(candId){
  const idx = state.candidates.findIndex(c=>c.id===candId);
  if(idx<0) return;
  const cand = state.candidates[idx];
  const shop = streetShops().find(s=>s.id===state.selectedShopId);
  if(!shop){ toast('先点街上的一家店把它选中，再来这里录用员工','warn'); return; }
  const slots = SIZE_TYPES[shop.size].slots;
  if(shop.staff.length >= slots){ toast('这家店员工已满。可以进店解雇一人，或在店内换聘','warn'); return; }
  state.candidates.splice(idx,1);
  shop.staff.push({name:cand.name, role:cand.role, service:cand.service, salary:cand.salary});
  const b = bizOf(shop);
  logEvent('人事', '录用了' + cand.name + '（' + cand.role + '，服务 ' + cand.service + '）到' + b.name + '，月薪 ' + money(cand.salary) + '。');
  toast('👥 ' + cand.name + ' 已到 ' + b.name + ' 上班','ok');
  save(); render();
}

/* ============================================================
   渲染
   ============================================================ */
function headerHTML(){
  const d = getDate(state.day);
  const pts = famePoints();
  const ft = fameTierFor(pts);
  const prog = ft.next ? Math.max(0, Math.min(100, Math.round((pts-ft.min)/(ft.next-ft.min)*100))) : 100;
  const paused = state.paused;
  function speedBtn(v, label){
    const active = v===0 ? paused : (!paused && state.speed===v);
    return '<button class="speed-btn ' + (active?'active':'') + '" data-action="set-speed" data-speed="' + v + '"><span>' + label + '</span></button>';
  }
  const preview=sandboxOn()?'<div class="tour-strip"><b>沙盒 · 不写正式档</b><button class="btn cream tiny" data-action="sandbox-console">控制台</button><button class="btn cream tiny" data-action="exit-tour">退出</button></div>':tourReturn?'<div class="tour-strip"><b>1998 夏日试玩 · 不存档</b><button class="btn cream tiny" data-action="exit-tour">退出试玩</button></div>':'';
  return preview+'<header class="topbar">' +
    '<div class="brand"><div class="logo-badge">'+counterIcon('brand')+'</div><div class="brand-text"><span class="brand-title">小老板</span><span class="brand-sub">一条街的 90 年代</span></div></div>' +
    '<div class="hud">' +
      '<button class="hud-cell date-key" data-action="calendar" aria-label="查看店主挂历"><span class="k">挂历 · '+weekday(state.day)+' ›</span><span class="v">' + d.str + '</span></button>' +
      '<div class="hud-cell cash ' + (state.cash<0?'negative':'') + '"><span class="k">资金</span><span class="v">' + shortMoney(state.cash) + '</span></div>' +
      '<div class="hud-cell"><span class="k">小老板等级</span><span class="v">Lv.' + state.level + ' ' + levelName(state.level) + '</span></div>' +
      '<div class="hud-cell fame fame-cell"><span class="k">' + STREETS[activeStreet()].name + ' · ' + ft.name + '</span><span class="fame-line"><span class="v">' + pts + '</span><span class="pts">' + (ft.next ? ('下一档 ' + ft.next) : '已到顶') + '</span></span><div class="bar"><i style="width:' + prog + '%"></i></div></div>' +
    '</div>' +
    '<div class="time-box">' + speedBtn(0,'⏸') + speedBtn(1,'1×') + speedBtn(2,'2×') + speedBtn(4,'4×') + '</div>' +
  '</header>';
}

function tabTalentHTML(){
  const vacancies=streetShops().reduce((n,s)=>n+SIZE_TYPES[s.size].slots-s.staff.length,0);
  const shop = streetShops().find(s=>s.id===state.selectedShopId);
  let sel;
  if(shop){
    const si = staffInfo(shop), b = bizOf(shop), door = doorById(shop.doorId);
    sel = '<div class="sel-strip"><b>当前选中：' + door.name + ' · ' + b.name + '</b><br>员工 ' + si.count + '/' + si.slots + ' · 月薪合计 ' + money(shop.staff.reduce((a,x)=>a+x.salary,0)) +
      (si.full ? '<br><span class="ok">已满员。要换特殊员工可在店铺里点“换聘”。</span>' : '<br><span class="warn">还有 ' + (si.slots-si.count) + ' 个空位，可以从下面录用。</span>') + '</div>';
  } else {
    sel = '<div class="sel-strip">先在街上<b>点开一家店铺</b>，这里会显示它的员工空位。</div>';
  }
  const canAssignBase = !!(shop && shop.staff.length < SIZE_TYPES[shop.size].slots);
  const cards = state.candidates.length ? state.candidates.map(c=>{
    const isSpec = c.role!=='店员';
    const fit = shop && bizOf(shop).special===c.role ? ' <span class="chip">对口</span>' : '';
    return '<div class="cand-card"><div class="cand-top"><span class="role-tag ' + (isSpec?'spec':'') + '">' + c.role + '</span><span class="cand-name">' + c.name + '</span>' + fit + '</div>' +
      '<div class="cand-info"><span>服务 ' + c.service + '</span><span>月薪 ' + money(c.salary) + '</span></div>' +
      '<button class="btn tiny ' + (canAssignBase?'green':'') + '" data-action="assign-candidate" data-cand="' + c.id + '" ' + (canAssignBase?'':'disabled') + '><span>' + (canAssignBase?'录用到选中店铺':'先选中一家有空位的店') + '</span></button></div>';
  }).join('') : '<div class="empty-note">本月候选人都招完了，下个月会刷新一批。</div>';
  return '<h3><span>🧑‍🔧 人才市场</span></h3>' +
    '<p class="tab-lead">小铺 1 个岗位，中铺 2 个，整栋 3 个。人才市场每月换一批人，可逐店挑人，也可以集中补员。</p>' +
    (vacancies?'<button class="btn teal wide" data-action="staff-plan">'+STREETS[activeStreet()].name+' · 试算补齐 '+vacancies+' 个空岗 ›</button>':'')+
    sel +
    '<h4>本月候选人</h4>' + cards +
    '<div class="tab-lead" style="margin-top:10px">特殊岗位缺人时，店铺营收会降至 72%；进店点“换聘”可以直接换聘，省去等候选人的麻烦。</div>';
}

function tabEventsHTML(){
  const warn=openSites().map(({id,slot,status:s})=>{
    const name=STREETS[id].name+' · '+BUILDINGS[STREETS[id].slots[slot]].name;
    const text=s.school&&s.stage==='notice'?'街坊传闻学校要搬到新城区，约 '+s.days+' 天后见分晓。靠学生客流吃饭的店，提前想好退路。':
      s.stage==='build'?'改建'+BUILDINGS[s.to].name+'，还有 '+s.days+' 天落成。趁这段时间想好做哪类客人的生意。':
      s.plan==null?'改建方案公示中，还剩 '+s.days+' 天。你还没递意见。':'意见已递交，'+s.days+' 天后开工改建'+BUILDINGS[s.to].name+'。';
    return `<button class="warn-item" data-action="${s.stage==='notice'&&s.plan==null&&!s.school?'site':'go-site'}" data-street="${id}" data-slot="${slot}"><b>${s.stage==='build'?'🏗️':'⚠️'} ${name}</b><br>${text}</button>`;
  }).join('')+streetKeys().filter(id=>villageOf(id)?.stage==='build').map(id=>'<button class="warn-item" data-action="go-site" data-street="'+id+'" data-slot="W"><b>🏗️ '+STREETS[id].name+' · '+VILLAGES[id].name+'</b><br>拆迁中，还有 '+Math.max(0,villageOf(id).until-state.day)+' 天建成'+VILLAGES[id].estate+'，同时开放 '+VILLAGE_LAND[id].doors.length+' 间铺面。</button>').join('')+'<button class="btn cream wide" data-action="changes">街区变迁录 ›</button>';
  const effs = activeEffects().map(e=>
    '<div class="effect-item"><span>' + e.label + '</span><span>剩 ' + (e.untilDay - state.day) + ' 天</span></div>'
  ).join('');
  const logs = state.eventLog.slice(-10).reverse().map(l=>
    '<div class="log-item"><div class="log-head"><span class="log-day">' + l.date + '</span><span class="log-type">' + l.type + '</span></div><p>' + l.text + '</p></div>'
  ).join('') || '<div class="empty-note">还没有消息。</div>';
  return '<h3>事件简报</h3>' + pagerFace() + '<div class="action-grid"><button class="btn cream" data-action="paper">城南晚报</button><button class="btn cream" data-action="album">纪念册</button><button class="btn cream" data-action="city">全城</button></div>' +
    warn +
    (effs ? '<h4>当前风潮</h4>' + effs : '') +
    '<h4>最近消息</h4>' + logs;
}

const GOAL_LABELS={shops:'店铺',fame:'全城名气',profit:'累计利润',streets:'营业街',types:'业态',flagships:'招牌店'};
function goalRows(level,compact=false){
  const progress=cityProgress(),goal=GOALS[level];
  if(!goal){
    const goal=state.monument===3?'世纪广场已点亮 · 纪念册 '+(finishedLetters()+Object.keys(state.stamps).length)+' / '+(STORY_KEYS.length+Object.keys(MEMORIES).length)+' 件':
      ownsBiz('tower')?'世纪大厦已建成，推进世纪工程吧。':'去整栋门面建一座世纪大厦。';
    return '<div class="goal-box">'+goal+'</div>';
  }
  return Object.entries(goal).map(([key,n])=>{
    const value=progress[key],ok=value>=n;
    const format=key==='profit'?shortMoney:fmt;
    return `<div class="goal-row ${ok?'achieved':''}"><span>${GOAL_LABELS[key]}</span>
      ${compact?'':`<div class="bar"><i style="width:${Math.max(0,Math.min(100,value*100/n))}%"></i></div>`}
      <b>${ok?'✓ ':''}${format(value)} / ${format(n)}</b></div>`;
  }).join('')+storyGoalRow(level);
}
function storyGoalRow(level){
  const n=level-1,ok=currentChapter()>n;
  return `<button class="goal-row story-goal ${ok?'achieved':''}" data-action="story"><span>主线</span><b>${ok?'✓ ':''}第${chapterNo(n)}章${ok||n===currentChapter()?' · '+STORY[n].title:''}${n===currentChapter()?' ›':''}</b></button>`;
}
function openGoals(){ return frozen(()=>openGoalsNow()); }
function openGoalsNow(){
  openModal(panelHead('小老板成长簿','等级按全城合计，不会降级。每条街独立计算知名度和流水加成。')+
    `<div class="info-banner">只有在营街道计入名气。全城累计利润按月结算。任一店铺的一条专线升到 5 级，即算一间招牌店。</div>
      ${Object.entries(LEVELS).map(([k,lv])=>`<section class="growth ${Number(k)===state.level+1?'up-next':''}">
      <b>${state.level>=k?'✓ ':''}Lv.${k}　${lv.title}</b><p>${lv.unlock}</p>${k>state.level?goalRows(k,true):''}</section>`).join('')}
      <div class="modal-actions"><button class="btn" data-action="city">城市地图</button><button class="btn teal" data-action="monument">世纪工程</button></div>`);
}
function streetTabs(id){
  return STREET_IDS.map(k=>{
    const st=STREETS[k],open=state.streets[k];
    return `<button class="street-tab ${k===id?'here':''}" data-action="${open?'go-street':'city'}" data-street="${k}" style="--street:${st.color}">
      <b>${st.name}</b><small>${open?streetShops(k).length+'/'+streetLayout(k).doors.length+' 在营':state.level>=st.level?'可入驻':st.level+' 级'}</small></button>`;
  }).join('');
}
function deskHTML(){
  if(activeRegion()) return `${regionNav(activeRegion())}<nav class="street-tabs" aria-label="选择街道">${streetTabs(null)}${regionTabs()}</nav>`;
  const id=activeStreet();
  const streets=streetTabs(id);
  let news='';
  const change=openSites().find(s=>s.id===id);
  if(change){
    const {slot,status:s}=change,from=BUILDINGS[STREETS[id].slots[slot]].name;
    const loss=s.stage==='notice'?-siteImpact(id,slot,null):0;
    news=s.stage==='build'?buildingName(id,slot)+'施工中 · '+BUILDINGS[s.to].name+'还有 '+s.days+' 天落成。':
      (s.school?'学校搬迁传闻':from+(s.plan==null?'改建公示':'即将改建'))+' · 还剩 '+s.days+' 天。'+(loss>=1?'开工后预计每天少收 '+money(loss)+'。':'');
    news+=s.stage==='notice'&&s.plan==null&&!s.school?` <button class="btn tiny gold" data-action="site" data-street="${id}" data-slot="${slot}">拿主意</button>`:'';
  }
  const closing=contestDeadline();
  const deadline=closing?`<button class="due-banner" data-action="compare-street" data-street="${closing.id}">今天截稿 · ${STREETS[closing.id].name}${contestStatus(closing)} ›</button>`:'';
  return `${mapNavigator()}${deadline}<nav class="street-tabs" aria-label="选择街道">${streets}${regionTabs()}</nav>${news?'<div class="bulletin">'+news+'</div>':''}`;
}
function tipHTML(){
  const stores=streetShops(),s=stores.find(s=>craftRank(s)===0);
  const lacking=stores.find(s=>!staffInfo(s).specialOk || !staffInfo(s).full);
  let msg='',action='',label='';
  if(tourReturn && activeStreet()==='wharf' && !shopByDoor('wharf-15') && !ownsBiz('netbar')){
    msg='暑假到了。去学院旁的 15 号铺开一家小网吧，招一位技术员，就能收藏 1998 年的拨号上网卡。';
    action='data-action="open-build" data-door="wharf-15" data-filter="tech"';label='看 15 号铺';
  }else if(!stores.length || (state.shops.length===1 && state.level===1)){
    const st=STREETS[activeStreet()];
    const door=st.doors.find(d=>d.size==='small' && !shopByDoor(d.id));
    msg=!stores.length
      ?(st.id===FIRST_STREET && !state.flags.schoolMoved?'点绿色招牌开店。学校旁卖文具，居民区做早点，先比较两家的预计利润。':st.intro)
      :'升到 2 级需要两间店。再试一门别的生意，避免同街同业分流。';
    if(door){action='data-action="open-build" data-door="'+door.id+'"';label='看看 '+door.name;}
  }else if(stores.filter(s=>!staffInfo(s).full).length>=2){
    msg=STREETS[activeStreet()].name+'有多家店缺人。去招工栏比较补员前后的利润，专业岗位优先。';
    action='data-action="staff-plan"';label='试算补员';
  }else if(lacking){
    msg=shopLabel(lacking)+'缺人，补上岗位可以改善流水。';
    action='data-action="shop-pane" data-shop="'+lacking.id+'" data-pane="staff"';label='去补员';
  }else if(s){
    msg=shopLabel(s)+'还没有专线，'+RECIPES[s.bizId].map(r=>r.title).join('、')+'可以搭配。';
    action='data-action="open-shop" data-id="'+s.id+'"';label='选路线';
  }else{
    msg=STREETS[activeStreet()].intro; action='data-action="city"';label='看全城';
  }
  return `<div class="tip-card">${msg}${action?`<button ${action}>${label} ›</button>`:''}</div>`;
}
function tabHomeHTML(){
  const d=getDate(state.day),issue=seasonIssue(d.month);
  const stamp=Object.keys(MEMORIES).find(y=>stampStatus(y)==='可盖章');
  const next=STREET_IDS.find(k=>!state.streets[k] && STREETS[k].level<=state.level);
  const pending=pendingLetters(),p=pending.find(k=>state.mail[k].status==='active')||pending[0];
  const contest=streetContest();
  return `${storyCardHTML()}${officeLink()}${investLink()}${shadyCardHTML()}${pagerFace()}
    ${p?storyRow(p):''}
    <div class="action-grid shortcuts">
      <button class="btn cream" data-action="city">${counterIcon('city')}全城图</button>
      <button class="btn cream" data-action="radio">${counterIcon('radio')}听广播</button>
      <button class="btn cream" data-action="album">${counterIcon('album')}纪念册</button>
      <button class="btn cream" data-action="paper">${counterIcon('paper')}看晚报</button>
    </div>
    <button class="year-headline" data-action="contest"><span>${d.year} 街景评选</span><b>${contest.theme[0]}</b><small>${contestStatus(contest)} ›</small></button>
    ${sandboxOn()?'<button class="year-headline project-shortcut" data-action="sandbox-console"><span>沙盒中</span><b>控制台与一键操作</b><small>不写正式档 ›</small></button>':''}
    ${projectsShortcut()}
    ${state.order?orderShortcut():''}
    ${stamp?`<button class="stamp-tip" data-action="year" data-year="${stamp}">◎ ${stamp} · ${MEMORIES[stamp][0]} 可以盖章了 ›</button>`:''}
    ${next?`<button data-action="city" data-street="${next}" class="arrived">★ ${STREETS[next].name}开放招租 · ${money(STREETS[next].cost)} ›</button>`:''}
    ${state.level>=9?'<button class="arrived" data-action="monument">世纪工程 · '+state.monument+'/3 ›</button>':''}
    <button class="goal-title" data-action="goals">${state.level<10?'冲刺 '+(state.level+1)+' 级 · '+LEVELS[state.level+1].title:'城市合伙人'} <small>成长簿 ›</small></button>
    ${goalRows(state.level+1)}
    ${tipHTML()}
    <button class="news-card" data-action="paper"><small>城南晚报　·　${d.month} 月</small>
      <strong>${issue[0]}</strong><span>${issue[2].split(' ').map(k=>BIZ[k].name).join('、')} +${issue[3]}%</span></button>
    ${state.order?'':orderShortcut()}
    <div class="modal-actions"><button class="btn tiny teal" data-action="advance-week" ${!state.shops.length?'disabled':''}>快进 7 天</button>
    <button class="btn tiny cream" data-action="advance-month" ${!state.shops.length?'disabled':''}>到下月</button><button class="btn tiny cream" data-action="calendar">看挂历</button>
    <span class="landscape-zoom">${zoomHTML()}</span></div>
    <div class="modal-note">遇重大事件或委托最后期限停下。按周快进也会等新传呼。</div>
    ${state.cash<2000 && !state.shops.length?'<button class="btn green wide" data-action="relief">街坊互助 · 补足开店本钱</button>':''}`;
}
function tabReportHTML(){ return frozen(()=>tabReportHTMLNow()); }
function tabReportHTMLNow(){
  const rows=state.monthly.slice(0,12).map(m=>`<tr><td>${m.label}</td><td>${fmt(m.rev)}</td>
    <td>${fmt(m.exp)}</td><td class="${m.profit>=0?'pos':'neg'}">${fmt(m.profit)}</td></tr>`).join('');
  const costs=pendingBills();
  return `<h3>全城账本</h3>
    <div class="sum-grid">
      <div class="sum-cell"><span>累计利润</span><b>${money(state.cumProfit)}</b></div>
      <div class="sum-cell"><span>累计营收</span><b>${money(state.totalRevenue)}</b></div>
      <div class="sum-cell"><span>上日流水</span><b>${money(state.todayRevenue)}</b></div>
      <div class="sum-cell"><span>在营店铺</span><b>${state.shops.length} / ${Object.keys(state.streets).reduce((sum,id)=>sum+streetLayout(id).doors.length,0)}</b></div>
    </div>
    <div class="receipt">本月已收 <b>${money(state.monthRevenue)}</b><br>固定费用和已记进货 <b>${money(costs)}</b></div>
    ${officeLink()}${investLink()}${profitChartHTML()}
    ${masterLink()}<h4>按街查看 · 本月已收 / 上月利润</h4>
    ${streetKeys().map(k=>`<button class="store-line" data-action="go-street" data-street="${k}"><b>${STREETS[k].name}</b><span>${shortMoney(state.streets[k].monthRevenue)} / ${state.streets[k].lastProfit==null?'—':shortMoney(state.streets[k].lastProfit)} ›</span></button>`).join('')}
    ${ledgerHTML()}
    <h4>全城月结 · 近 12 月</h4>
    ${rows?`<div class="table-scroll"><table class="month-table"><thead><tr><th>月份</th><th>营收</th><th>支出</th><th>利润</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<div class="empty-note">月底会生成第一张报表。</div>'}
    <p class="tab-lead">每天记流水和进货，月底集中支付。装修、开店、共建及事件等一次性收支只计入现金。</p>`;
}
function tabHelpHTML(){
  return `<h3>店主手册</h3>
    <div class="action-grid"><button class="btn cream" data-action="goals">成长簿</button>
    <button class="btn cream" data-action="monument">世纪工程</button><button class="btn cream" data-action="album">纪念册</button></div>
    <ol class="help-list">
      <li>经营页第一张卡片是主线。十章故事由 14 位街坊的委托、见面和生意串成，每章收尾二选一，影响一直留着。章节收尾、生意也达标，才能升下一级。</li>
      <li>「世道」是可以关掉的成人向内容。每条街有治安，低于 50 流水下降；全城有风声，越高越容易被查。有些店能开后门多赚，站前街和建设路的歌舞厅、演艺中心还能开午夜场，节目、演员、分成和保安都由你定。收看场费的会上门，交、报案、联防或硬顶都行。茶楼二楼能借钱，月息 10%，也能押大小。</li>
      <li>地图上一个小人约等于 25 人次。点「看人流图」看各段路的热度和每处地标带来的客流，店门口排的队就是来客数。</li>
      <li>七条街共有 14 处老地标会改建。公示 30 天内可照市里方案、自己牵头，或出钱留住原样。施工期间没有客流，共建和翻新退一半。城市地图里有「街区变迁录」。</li>
      <li>点日期看六个月的挂历和街坊约定。选未来 30 天中的一天可以快进，最后回电日会停一下。</li>
      <li>打开晚报夹页签 14 天供销合同。全城每月可签一份，签后本街符合条件的店铺按实际流水累计。达标退押金、拿奖金，未达标扣押金。</li>
      <li>从经营页打开广播，为本街做 14 天广告。纪念册里有九件年代物品，每年开启新挑战，错过可补办。</li>
      <li>点绿色空铺开店。看建筑上的邻铺编号，紧邻适配建筑有额外客流。点建筑可参与共建，两项方案都能做。</li>
      <li>每店专线 12 点，两条各 6 级，开业当天就能连升。3、4 级需对应硬装或设备达到 1、2 级，4 级起需满员，5 级起需专业岗位。两条线都能带客，每条给本街搭档 +12%，收到的加成最多 +24%。双 6 级专线月费八折，撤回一级返还 35%。</li>
      <li>店面页可定价，硬装、设备各 5 级。前店与后场各选 1 件行业改装，随硬装、设备在 1、3、5 级升档，买过可以免费换回。</li>
      <li>梧桐街、站前街、沿江路、职校南街边上有成片平房。二期扩建通车后可以拆迁：平房盖成小区，腾出的地开成临街铺面。点地图上的旧村就能拿主意，不想拆也可以一直留着。</li>
      <li>南湖度假区（4 级）和东站新城（8 级）是空地，盖什么自己定。看地段、季节和邻居：喜欢挨着的加收入，冤家减收入，凑齐一套搭配全区都涨。还能定价、办活动、一键扩建。</li>
      <li>每条街能扩建六期。三期把地图往东推一条街；四、五、六期在南边一排一排横着加，每期十几到二十几间铺面、三处地标。地图顶上的「扩建」按钮会写明下一期。</li>
      <li>交通跟着年代走：大巴一开始就能跑，地铁 1997 年起批，高铁 2003 年起批。沿线店铺、新区和楼盘一起涨，每月还有票款。在「经营」或全城图打开「交通规划」。地铁通车会抢走大巴的客人，把大巴改成接驳车就好。</li>
      <li>临江新港（7 级）先修泊位，再选货物和航线发船。进价今天就知道，卖价要到岸才知道。买了保险不怕风浪，跑顺的线可以设成定期航线。自家工厂的货走自家船更便宜，到岸后厂里分红和份额都涨，远洋线还捎回设备。「一键配船」会替空泊位挑航线。</li>
      <li>六片新区都能往南扩建两期，点地图顶上的「扩建二期」。北郊、江东各多六个村子，开发区多六家企业，新港多三个泊位、保税仓、疏港铁路和北美线，南湖和新城多八块空地。</li>
      <li>建好的楼盘还能升级：外观、设备、物业各三级，涨房价也涨租金；卖完的可以整盘买回来出租。房产账里能一键改造。</li>
      <li>南湖和东站新城不知道盖什么，点「建筑推荐」：按赚得最多或回本最快排好，可以照单全盖。</li>
      <li>车站、医院、酒店、夜市、汽车城等固定建筑可以参股，产权归市里，最多持股 49%，按客流月月分红。点固定建筑，或在「投资总览」里一键参股。</li>
      <li>「投资总览」里有六片新区的账和十四面锦旗。</li>
      <li>城市地图里还有北郊乡和江东滩。那里的村子可以投资拆迁：选盖住宅、商业街还是工业园，再选怎么补偿村民，建成后按月卖房回款，或者留着收租。房价 1993 年冲高、1996 年见底、1998 年以后一路上涨，低点拿地、高点卖房最划算。</li>
      <li>城市地图里的城南开发区，企业公开招股。国企、民营、外企各有脾气，国资公司、外资和瑞丰实业会同场抬价。控股以后可以扩产、技改、定路线，跟对手抢份额；每月按股份分红，也能高位转让。</li>
      <li>地图上方的 − ＋ （键盘 + −）可以放大缩小。缩到整条街都在眼前以后再点一次 −，就是全城图。</li>
      <li>行当会过时。1998 年起新行当陆续上市，录像厅、卡带铺、街机厅、传呼台等老行当先走下坡，到年份的元旦从街上收场。可以在店里或总账房提前转型，保留硬装、设备、员工和 4 级以内的专线；收场那天也能不花钱只换招牌，但设备和专线要从头来。</li>
      <li>「总账房」在地图顶上，经营页和账本里也有入口。一键升级硬装设备和专线、装改装件、招人培训、买铺，也能一键换装、一键开店，一批最多办 100 家，没办完就接着点；一键开店默认配合周边建筑、行当错开，也能选利润优先，已经扎堆的用「调整扎堆」改行；固定建筑的设施和共建也能一键升。先留出月底要付的钱，再按你选的预算办。</li>
      <li>地图点「翻新」或直接进店、点固定建筑。1992 至 2000 年每年上新，每栋每年首次翻新七五折。店铺与紧邻建筑外观同款可多收 4%，原装不参与。可逐栋翻新，也可在翻新册按组施工。</li>
      <li>年度评选全城只能交一次稿，可在奖金与 90 天头版推荐中二选一。12 月 30 日截稿，有奖可领时会暂停一次。</li>
      <li>每种生意首次双 6 级会进入城南名店录。以后换装、转行或拆铺，留影仍在；同行收录 1 种、3 种、全部时，改装件分别优惠 5%、10%、20%。</li>
      <li>从「经营」打开商圈企划。七条街各有两个目标；开店组合、选址或扩建满足要求的日子才算达标。通过后拿补助和限时推广。</li>
      <li>每月 30 天。月末支付房租、工资、进货和维护费，繁荣向目标靠拢 25%。价格、季节、周末、同行、街坊关系都会影响生意。</li>
      <li>转行保留产权、员工、外观和硬装，专线、设备、改装件、口碑和定价重置。拆店放弃产权、员工和专线，返还建店和硬装设备投入的 20%。</li>
      <li>本街同业店分流 16%，相近业态 6%，紧邻再加 4%，最多 65%。专线方向不同可减轻分流。外街同业每街加 4%。批发部能帮外街零售与餐饮店节省进货成本。</li>
      <li>入驻费用一次付清。每条街单独计算知名度，老板升级按全城营业街合计。切换地图时所有店继续经营。</li>
      <li>传呼接单后要在 75 天内回电。好感 20 开后续，送礼间隔 30 天。超过 30 天没送礼，月底好感 −1。</li>
      <li>空格暂停或继续，1、2、4 调速，M 打开城市地图，P 查看传呼，C 翻挂历，R 翻新，G 看名店录，B 开总账房，Esc 关闭普通窗口。选择事件时暂停。</li>
    </ol>
    <div class="modal-actions"><button class="btn cream" data-action="sound">${state.ui.sound?'关闭提示音':'开启提示音'}</button>
      ${sandboxOn()?'<button class="btn teal" data-action="sandbox-console">沙盒控制台</button><button class="btn red" data-action="exit-tour">退出沙盒</button>':tourReturn?'<button class="btn green" data-action="exit-tour">退出试玩</button>':`
      <button class="btn" data-action="tour">试玩 1998 · 五街全开</button>
      <button class="btn cream" data-action="sandbox-entry">沙盒测试</button>
      <button class="btn cream" data-action="shady">世道内容设置</button>
      <button class="btn green" data-action="saves">存档柜</button>
      <button class="btn cream" data-action="export-save">导出存档</button>
      <button class="btn cream" data-action="import-save">导入存档</button>
      <button class="btn red" data-action="reset-confirm">重新开始一局</button>`}</div>
      <p class="tab-lead">${sandboxOn()?'沙盒不保存，退出后回到正式进度。':tourReturn?'试玩不保存，退出后回到原来的进度。':'进度保存在当前浏览器和地址，换设备或地址前请先导出。试玩不影响正式存档。'}</p>`;
}
const TABS={home:'经营',npcs:'街坊',talent:'人才',events:'消息',report:'账本',help:'说明'};
function tabBodyHTML(){
  const pages={home:tabHomeHTML,npcs:tabNpcsHTML,talent:tabTalentHTML,events:tabEventsHTML,report:tabReportHTML,help:tabHelpHTML};
  return (pages[state.ui.tab]||tabHomeHTML)();
}
function sideTabsHTML(){
  return Object.entries(TABS).map(([key,name])=>`<button class="tab ${state.ui.tab===key?'active':''}" data-action="tab" data-tab="${key}">${name}${key==='npcs'&&mailCount()?' •':''}</button>`).join('');
}
