'use strict';

// 游戏从星期日开局。挂历只显示已经知道的约定，不提前泄露突发事件。
function weekday(day){return '周'+'日一二三四五六'[day%7];}
function agenda(start,end){
  const list=[];
  function add(day,tag,label,action,urgent=false){
    if(day>=start && day<end && day>=state.day) list.push({day,tag,label,action,urgent});
  }
  for(const key of STORY_KEYS){
    const m=state.mail[key];
    if(m?.status==='done') continue;
    const {id,person,story,stage}=storyInfo(key);
    const jump='data-action="person" data-npc="'+id+'"';
    const title=person.name+' · '+story.title;
    if(m?.status==='new' || m?.status==='active'){
      add(m.until-1,m.status==='new'?'回电':'交付',title+'，最后一天',jump,true);
    }else{
      if(stage && state.npcs[id].favor<20) continue;
      const day=m?.status==='later'?m.until:letterDue(key);
      if(day!=null) add(day,phoneNow(day).word,title,jump);
    }
  }
  if(state.order) add(state.order.start+ORDER_DAYS,'联销',orderBrief(state.order.key).title+' · 合同结算','data-action="orders"');
  for(const [id,a] of Object.entries(state.streetProjects)){
    const p=projectInfo(id,a.n);
    add(a.start+p.days,'企划',STREETS[id].name+' · '+p.title+'结项','data-action="projects" data-street="'+id+'"');
  }
  if(state.radioUntil>state.day) add(state.radioUntil,'广播','电台再次开放广告位','data-action="radio"');
  if(state.link) add(state.link.until,'巴士','联营巴士到期，可重新选线','data-action="city"');
  for(const {id,slot,status:s} of openSites()){
    const name=STREETS[id].name+' · '+BUILDINGS[STREETS[id].slots[slot]].name,go=`data-action="go-site" data-street="${id}" data-slot="${slot}"`;
    if(s.stage==='build') add(state.day+s.days,'落成',STREETS[id].name+' · '+(s.school?'新写字楼':BUILDINGS[s.to].name)+'竣工',go);
    else if(s.school) add(MOVE_DAY,'搬迁','梧桐街 · 学校搬迁传闻将有分晓',go,true);
    else add(state.day+s.days,s.plan==null?'公示':'开工',name+(s.plan==null?'改建公示截止':'开工改建'+BUILDINGS[s.to].name),s.plan==null?`data-action="site" data-street="${id}" data-slot="${slot}"`:go,s.plan==null);
  }
  if(shadyOn()){
    if(state.shady.loan) for(let d=Math.ceil((state.day+1)/30)*30;d<end;d+=30) add(d,'利息','九哥的账 · '+money(state.shady.loan.sum*LOAN_RATE),'data-action="shady"');
    for(let d=Math.ceil(start/30)*30;d<end;d+=30) if(getDate(d).month===SWEEP_MONTH) add(d,'整治','治安整顿月，临检概率翻倍','data-action="shady"');
  }
  for(const e of activeEffects()){
    if(e.label.startsWith('电台 · ')) add(e.untilDay,'广播',e.label+' 结束','data-action="radio"');
  }
  for(let d=Math.ceil(start/30)*30;d<end;d+=30){
    const {year,month}=getDate(d);
    if(month===1) add(d,'街景',annualNews(year),'data-action="renewals"');
    if(month===12 && !state.awards[year]) add(d+29,'评选',yearTheme(year)[0]+' · 最后交稿日','data-action="contest"',true);
    if(month===1 && YEARS[year]) add(d,'年代',YEARS[year][0],'data-action="year" data-year="'+year+'"');
    add(d,'晚报',seasonIssue(month,year)[0]+' · 当月行情和联销单发布','data-action="paper"');
    add(d+29,'月结','营业结束后扣除本月费用','data-action="tab" data-tab="report"');
  }
  return list.sort((a,b)=>a.day-b.day || Number(b.urgent)-Number(a.urgent));
}
function openCalendar(focus=state.day){
  const now=state.day,first=now-now%30;
  const selected=bounded(focus,now,first+179);
  const start=selected-selected%30;
  const {year,month}=getDate(start),events=agenda(start,start+30);
  const entries=events.filter(e=>e.day===selected);
  const rows=events.map(e=>`<button class="calendar-entry ${e.urgent?'urgent':''} ${e.day===selected?'picked':''}" ${e.action}>
    <b>${getDate(e.day).day} 日</b><em>${e.tag}</em><span>${e.label}</span>›</button>`).join('');
  const squares=series(30,i=>{
    const day=start+i,items=events.filter(e=>e.day===day);
    return `<button class="calendar-date ${day===now?'today':''} ${isWeekend(day)?'rest':''} ${day===selected?'chosen':''}"
      ${day<now?'disabled':''} data-action="calendar" data-day="${day}" aria-label="${month} 月 ${i+1} 日 ${weekday(day)} ${items.map(e=>e.tag).join(' ')}">
      <b>${i+1}</b>${items.length?`<i class="${items[0].urgent?'urgent':''}">${items[0].tag}${items.length>1?'⁺':''}</i>`:''}</button>`;
  });
  const date=getDate(selected),soon=selected>now && selected-now<=30;
  openModal(panelHead('店主挂历',getDate(now).str+' · '+weekday(now)+' · '+(30-now%30)+' 天后月结')+
    `<div class="wall-calendar"><div class="calendar-main">
      <div class="calendar-top">
        <button data-action="calendar" aria-label="上个月" data-day="${Math.max(now,start-30)}" ${start===first?'disabled':''}>‹</button>
        <b>${year} 年 ${month} 月</b>
        <button data-action="calendar" aria-label="下个月" data-day="${start+30}" ${start===first+150?'disabled':''}>›</button>
      </div>
      <div class="dates">${[...'日一二三四五六'].map(s=>'<b>'+s+'</b>').join('')}
        ${series(start%7,()=>'<span></span>')}${squares}</div>
      <div class="calendar-label"><b>${month} 月 ${date.day} 日 · ${weekday(selected)} · ${isWeekend(selected)?'休息日':'工作日'}</b>
        <p>${entries.map(e=>e.label).join('。')||'没有已知安排。'}</p>
        ${soon && state.shops.length?`<button class="btn tiny teal" data-action="until-date" data-day="${selected}">快进至这天 · ${selected-now} 天</button>`:''}
      </div></div>
      <div class="agenda"><div class="section-title">${month} 月记事 · ${seasonIssue(month,year)[0]}</div>
        ${rows||'本月暂无安排。'}</div></div>
      <div class="modal-note">红色日期是休息日，1995 年起双休。可选 30 天内的日期快进，遇待选择事件或回电、交付的最后一天会停下。后篇传呼需保持 20 好感。</div>
      <div class="modal-actions"><button class="btn cream" data-action="calendar">回到今天</button>
      <button class="btn teal" data-action="pager">${phoneNow().word}记录</button><button class="btn cream" data-action="paper">城南晚报</button></div>`);
}
