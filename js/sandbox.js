'use strict';

// 沙盒借用试玩的存档防线。资金和等级都属于临时副本，刷新/退出还原正式档。
function sandboxOn(){return tourReturn?.mode==='sandbox';}
function sandboxEntry(intro=false){
  if(tourReturn||pendingEvent)return;
  openModal(panelHead('沙盒测试','不会覆盖正式存档，也不能导出为正式档')+
    '<div class="info-banner">选 1998 年空白场景快速搭建，或复制正式进度试改。打开七街、满级工具和检查点都只对本次沙盒生效。</div>'+
    '<div class="modal-actions"><button class="btn green" data-action="start-sandbox" data-mode="blank" data-origin="'+(intro?'intro':'help')+'">1998 空白场景</button>'+
    '<button class="btn teal" data-action="start-sandbox" data-mode="copy" data-origin="'+(intro?'intro':'help')+'">复制当前进度</button></div>');
}
function startSandbox(mode,intro=false){
  if(tourReturn||pendingEvent||!['blank','copy'].includes(mode))return false;
  const original=state,sequence=candSeq;
  closeModal();
  tourReturn={original,intro,sequence,mode:'sandbox',checkpoint:null};
  if(mode==='copy') state=JSON.parse(JSON.stringify(original));
  else{
    state=newState();state.shady.on=original.shady.on;
    Object.assign(state,{day:2280,cash:1000000,nextRandomDay:2310,buildingIds:['office','home','office','police'],
      flags:{schoolMoved:true,officeBuilt:true,rumor:true}});
    state.streets[FIRST_STREET].openedDay=state.day;
  }
  state.paused=true;state.ui.sound=false;state.waitForShop=false;
  render();openSandbox();
  return true;
}
function sandboxOpenAll(){
  for(const r of REGION_IDS) state.regions[r]=2;
  for(const id of STREET_IDS){
    state.streets[id]??={...newStreet(),openedDay:state.day};
    state.streets[id].expanded=true;state.streets[id].belt=true;state.streets[id].third=true;state.streets[id].south=3;
    if(VILLAGES[id]) state.streets[id].village={stage:'done',plan:0,paid:0,day:state.day};
  }
}
function sandboxFill(ids,pattern='mix'){
  const candidates=Object.values(BIZ).filter(b=>!businessLock(b));
  const used=new Set(state.shops.map(s=>s.doorId));
  const bySize=Object.fromEntries(Object.keys(SIZE_TYPES).map(size=>[size,candidates.filter(b=>b.size===size)]));
  for(const id of ids){
    if(!state.streets[id])continue;
    for(const d of streetLayout(id).doors){
      const pool=bySize[d.size];
      if(used.has(d.id)||!pool.length) continue;
      const b=pattern==='same'?pool.find(b=>b.id==='xiuche')||pool[0]:pool[(7*d.number+ids.indexOf(id))%pool.length];
      const s=businessSetup(d,b);
      s.id=state.nextShopId++;s.builtDay=state.day;
      state.shops.push(s);used.add(d.id);
    }
  }
}
function sandboxTop(){
  state.level=GOALS.length-1;
  if(currentChapter()<STORY_LAST) state.story=storyAt(STORY_LAST);
}
function sandboxMax(ids){
  for(const id of ids){
    const st=state.streets[id];if(!st)continue;
    for(const slot of Object.keys(streetLayout(id).slots)){
      const building=slotBuilding(id,slot);if(!building)continue;
      st.facilities[slot]={building,level:3,paid:st.facilities[slot]?.paid||0};
      st.works[slot]={building,index:st.works[slot]?.index??0,level:3,second:3,paid:st.works[slot]?.paid||0};
    }
    for(const s of streetShops(id)){
      s.hard=HARD.length-1;s.equip=EQUIP.length-1;s.tracks=[TRACK_MAX,TRACK_MAX];
      const b=bizOf(s);s.staff=Array.from({length:SIZE_TYPES[s.size].slots},(_,n)=>
        ({...makeGenericStaff(n===0&&b.special?b.special:'店员'),service:100}));
      for(const sfit of s.fitouts){
        sfit.owned=[0,1,2];if(sfit.active<0)sfit.active=0;
      }
    }
  }
  state.masters=readMasters(state);
}
function sandboxAction(key){
  if(!sandboxOn()||pendingEvent)return false;
  // 只有白名单内的显式操作会有副作用，正式和 1998 剧本即使伪造点击也无效。
  switch(key){
    case 'cash':state.cash+=1000000;break;
    case 'level':sandboxTop();break;
    case 'roads':sandboxOpenAll();break;
    case 'era':{
      const year=getDate(state.day).year,next=[1997,2000,2003,2006].find(y=>y>year);
      if(!next) return false;
      state.day=(next-1992)*360-60;state.dayBooked=false;state.nextRandomDay=state.day+30;tickTransit();break;
    }
    case 'fill':sandboxFill([activeStreet()]);break;
    case 'rivals':sandboxFill([activeStreet()],'same');break;
    case 'max-street':sandboxMax([activeStreet()]);break;
    case 'max-all':sandboxTop();sandboxMax(streetKeys());break;
    case 'stress':
      sandboxTop();sandboxOpenAll();sandboxFill(streetKeys());sandboxMax(streetKeys());break;
    case 'incident':{
      const key=Object.keys(DISTRICT_INCIDENTS).find(k=>DISTRICT_INCIDENTS[k].street===activeStreet());
      if(!crisisPlan(key,'wait'))return false;
      state.paused=true;presentCrisis(key);return true;
    }
    case 'site':{
      const id=activeStreet(),busy=Object.keys(SITES[id]).find(k=>['notice','build'].includes(state.streets[id].sites[k]?.stage));
      if(busy) state.streets[id].sites[busy].until=state.day;
      const next=Object.keys(SITES[id]).filter(k=>!state.streets[id].sites[k]).sort((a,b)=>SITES[id][a].at-SITES[id][b].at)[0];
      if(!busy&&!next) return false;
      state.paused=true;
      if(busy) tickSites();else startNotice(id,next);
      render();if(!modalOpen) openSandbox();
      return true;
    }
    case 'shady':state.paused=true;return stageShady();
    case 'night':{
      const s=nightClubs().find(s=>shopStreet(s)===activeStreet()),keys=Object.keys(NIGHT_SCENES);
      state.paused=true;
      return !!s && presentNight(keys[(keys.indexOf(state.shady.nightLast)+1)%keys.length],s.id);
    }
    case 'snapshot':tourReturn.checkpoint={state:JSON.parse(JSON.stringify(state)),sequence:candSeq};break;
    case 'restore':{
      const point=tourReturn.checkpoint;if(!point)return false;
      state=JSON.parse(JSON.stringify(point.state));candSeq=point.sequence;break;
    }
    default:return false;
  }
  state.paused=true;render();openSandbox();return true;
}
function sandboxStep(days){
  if(!sandboxOn()||pendingEvent||![1,7,30].includes(days))return;
  closeModal();state.paused=true;
  for(let i=0;i<days&&!modalOpen&&!pendingEvent;i++) advanceDay();
  render();if(!modalOpen)openSandbox();
}
function openSandbox(){
  if(!sandboxOn())return;
  const id=activeStreet(),n=streetShops(id).length,all=state.shops.length;
  const controls=[
    ['cash','增加 ¥100 万'],['level','老板升到最高级'],['roads','开七街、六期和旧村'],['era','跳到下个年代（地铁/高铁）'],
    ['fill','本街空铺补齐'],['rivals','本街空铺布置同业'],['max-street','本街店铺设施拉满'],
    ['max-all','全城现有店铺设施拉满'],['stress','全城满铺满级压测'],
    ['incident','演练本街突发事件'],['site','推进本街地标改建'],['shady','演练本街世道事件'],['night','演练本街夜场事件'],['snapshot','设临时检查点'],['restore','恢复检查点']
  ].map(([key,title])=>'<button class="btn '+(key==='stress'?'gold':'cream')+'" data-action="sandbox-act" data-mode="'+key+'" '+
    ((key==='era'&&getDate(state.day).year>=2006||key==='site'&&!Object.keys(SITES[id]).some(k=>state.streets[id].sites[k]?.stage!=='done')||key==='restore'&&!tourReturn.checkpoint||key==='shady'&&!shadyOn()||key==='night'&&!nightClubs().some(s=>shopStreet(s)===id)||key==='incident'&&!state.streets[id].expanded)?'disabled':'')+'>'+title+'</button>').join('');
  openModal(panelHead('沙盒控制台',STREETS[id].name+' · '+n+' 间在营 · 全城 '+all+' 间 · '+money(state.cash))+
    '<div class="info-banner">沙盒进度不会保存。拉满包括硬装、设备、双专线、员工和公共设施。满铺压测只补空铺，已开的店不会被替换。跨日仍会跑真实日结及事件。</div>'+
    '<div class="action-grid sandbox-controls">'+controls+'</div>'+
    '<div class="modal-actions">'+[1,7,30].map(d=>'<button class="btn teal" data-action="sandbox-step" data-day="'+d+'">推进 '+d+' 天</button>').join('')+
    '<button class="btn red" data-action="exit-tour">退出沙盒</button></div>'+
    '<p class="muted">“布置同业”会优先把空小铺排成修车铺；其它规格使用同一可开业态。先开最高级可覆盖更多铺型。</p>','sandbox-console');
}
function nextVacancy(){
  const id=activeStreet(),doors=streetLayout(id).doors;
  const allowed=d=>!shopByDoor(d.id)&&state.level>=({small:1,medium:2,large:4}[d.size]);
  const first=doors.findIndex(d=>d.id===state.ui.vacancy);
  for(let offset=1;offset<=doors.length;offset++){
    const d=doors[(first+offset)%doors.length];
    if(!allowed(d))continue;
    const el=document.querySelector('#mapGrid [data-door="'+d.id+'"]');
    if(el){
      state.ui.vacancy=d.id;el.scrollIntoView({block:'nearest',inline:'center'});el.focus({preventScroll:true});syncViewport();
      return;
    }
  }
  toast('本街没有当前等级可用的空铺','warn');
}
