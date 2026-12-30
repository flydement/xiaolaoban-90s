'use strict';

/* 旧村改造：二期通车后，城边的平房可以拆迁，盖起小区，腾出的地开成临街铺面。
   未拆时只是街景；state.streets[id].village 记进度：wait 缓议、build 施工、done 落成。 */
const VILLAGE_ASK=30, VILLAGE_WAIT=180, VILLAGE_DAYS=[120,75,110];
const VILLAGES={
  wutong:{name:'柳巷',estate:'柳巷新村',who:'landlord',
    line:'柳巷的平房下雨就漏，三十几户共用两个水龙头。钱阿婆的老姐妹住在巷底，托她来问：都说要拆，拆了住哪儿？',
    ends:['推土机走了，六层楼立起来了。搬回来的人先找的不是电梯，是原来那棵槐树。','先盖的楼先住人，没有一户在外头过年。巷底那位阿婆分到一楼，窗台上还是那几盆葱。']},
  station:{name:'铁道棚户',estate:'铁道新村',who:'master',
    line:'铁路边的棚户是当年修路工人自己搭的，火车一过，碗柜里的碗跟着响。杜站长说，该让他们睡个安稳觉了。',
    ends:['隔音墙砌好那晚，好几户人家反倒睡不着，说太静了。','老工友们分在同一个单元，楼道里又听见有人喊换班。']},
  wharf:{name:'渔家湾',estate:'渔家湾花园',who:'captain',
    line:'渔家湾年年防汛都要搬一回家。江海燕把水位线指给你看，最高那道刻在门框上头。',
    ends:['新楼的地基比最高的水位线还高两尺。渔网晾在阳台上，风一吹，整栋楼都是江的味道。','回迁那天放了船笛。老渔民把旧门框锯下来带走了，上面刻着二十年的水位。']},
  academy:{name:'菜园村',estate:'菜园新村',who:'dean',
    line:'菜园村的菜地早没了，剩下几排平房租给了学徒。罗主任说，村里人想盖楼，缺个肯牵头的。',
    ends:['楼下留了一小块花坛。不到一个月，里头种满了小白菜。','村里人住进了新楼，把多出来的房间照旧租给学徒，租金没涨。']}
};
const villageOf=(id,street=state.streets[id])=>Object.hasOwn(VILLAGES,id)?street?.village:null;
const villageCost=id=>round50(8000*Math.max(2,STREETS[id].level)**1.35*(1-favorRate('mayor',0,10)/100));
const villageStake=id=>round50(landFee(LANDS['s-'+id])*2);
// 地图上画成什么样：平房、工地，还是小区。
function villageLook(id){ return villageOf(id)?.stage==='done'?2:villageOf(id)?.stage==='build'?1:0; }
function villageBlock(id){
  if(!Object.hasOwn(VILLAGES,id)) return '不能改造';
  const st=state.streets[id],v=villageOf(id);
  return !st?'先入驻街道':v?.stage==='done'?'已落成':v?.stage==='build'?'施工中':!st.belt?'先完成本街二期扩建':'';
}
function startVillage(id,plan){
  if(![0,1,2].includes(plan)||villageBlock(id)) return false;
  const cost=[0,villageCost(id),villageStake(id)][plan],v=VILLAGES[id];
  if(state.cash<cost) return false;
  state.cash-=cost;
  state.streets[id].village={stage:'build',plan,paid:cost,until:state.day+VILLAGE_DAYS[plan]};
  const npc=state.npcs[v.who];npc.favor=Math.min(100,npc.favor+[4,10,2][plan]);
  logEvent('变迁',STREETS[id].name+v.name+'开始拆迁，'+VILLAGE_DAYS[plan]+' 天后建成'+v.estate+'。'+['','你垫资先盖回迁楼，住户一户不少。','这回你自己当开发商，盖好了自己卖。'][plan]);
  return true;
}
function tickVillages(){
  for(const id of streetKeys()){
    const v=villageOf(id);
    if(v?.stage!=='build'||state.day<v.until) continue;
    state.streets[id].village={stage:'done',plan:v.plan,paid:v.paid,day:state.day};
    if(v.plan===1) siteThanks(id,'estate');
    if(v.plan===2) openStreetEstate(id);
    logEvent('变迁',STREETS[id].name+VILLAGES[id].estate+'落成，新开 '+VILLAGE_LAND[id].doors.length+' 间门面。'+VILLAGES[id].ends[v.plan%2]);
    if(!modalOpen) return presentVillageDone(id);
  }
  if(modalOpen||state.day<numberOr(state.nextSiteDay)) return;
  const id=streetKeys().find(k=>!villageBlock(k)&&(villageOf(k)?villageOf(k).until<=state.day:state.day>=state.streets[k].openedDay+VILLAGE_ASK));
  if(id){ state.nextSiteDay=state.day+SITE_GAP;presentVillage(id); }
}
function presentVillage(id){
  if(villageBlock(id)) return false;
  const v=VILLAGES[id],cost=villageCost(id),stake=villageStake(id),homes=LANDS['s-'+id],lot={product:'home',deal:0},n=VILLAGE_LAND[id].doors.length,b=BUILDINGS.estate;
  const gain='建成'+v.estate+'（基础客流 '+b.traffic+' 人/日），腾出的地新开 '+n+' 间铺面';
  state.streets[id].village={stage:'wait',until:state.day+VILLAGE_WAIT};
  presentEvent({id:'village',scene:id,icon:portrait(v.who),kicker:STREETS[id].name+' · 旧村改造 · '+PEOPLE[v.who].name,title:v.name+'拆不拆',body:v.line,choices:[
    {choice:'v0',label:'市里统一拆迁',note:'不花钱，工期 '+VILLAGE_DAYS[0]+' 天。'+gain+'。'},
    {choice:'v1',label:'我来垫资，先盖回迁楼（−'+money(cost)+'）',disabled:state.cash<cost,
      note:'工期 '+VILLAGE_DAYS[1]+' 天。'+gain+'；落成后全街流水 +10% 持续 '+SITE_THANKS+' 天。'+(state.cash<cost?'<br><b>资金不足</b>':'')},
    {choice:'v2',label:'我来开发，自己卖房（−'+money(stake)+'）',disabled:state.cash<stake,
      note:'工期 '+VILLAGE_DAYS[2]+' 天。'+gain+'；另有 '+landUnits(homes,lot)+' 套房子归你卖，按今天房价总值 '+money(Math.round(unitPrice('s-'+id,lot)*landUnits(homes,lot)))+'。'+(state.cash<stake?'<br><b>资金不足</b>':'')},
    {choice:'later',label:'先不拆',note:VILLAGE_WAIT+' 天后再议。想早点动工，随时点地图上的'+v.name+'。'}]});
  return true;
}
function settleVillage(id,choice){
  if(choice!=='later'&&startVillage(id,Number(choice.slice(1)))) toast(VILLAGES[id].name+'开始拆迁','ok');
}
function presentVillageDone(id){
  const v=villageOf(id);
  if(v?.stage!=='done') return false;
  const b=BUILDINGS.estate,info=VILLAGES[id];
  presentEvent({id:'village-done',scene:id,icon:b.icon,kicker:STREETS[id].name+' · 落成',title:info.estate+'交房了',body:SCENES.estate+info.ends[v.plan%2]+(v.plan===2?'<br>楼盘已经开卖，在「房产账」里定价。':''),
    choices:[{choice:'go',label:'去看新铺面',note:'楼下新开 '+VILLAGE_LAND[id].doors.length+' 间门面，适合家具城、五金店这类添置家当的生意。'},{choice:'ok',label:'先忙手头的事'}]});
  return true;
}
function readVillage(old,id,st,day){
  if(!Object.hasOwn(VILLAGES,id)||!st.belt||!old) return null;
  const plan=[1,2].includes(old.plan)?old.plan:0,paid=Math.max(0,numberOr(old.paid));
  switch(old.stage){
    case 'wait': return {stage:'wait',until:bounded(old.until,day,day+VILLAGE_WAIT)};
    case 'build': return {stage:'build',plan,paid,until:bounded(old.until,day,day+VILLAGE_DAYS[plan])};
    case 'done': return {stage:'done',plan,paid,day:bounded(old.day,0,day)};
  }
  return null;
}
// 点地图上的旧村或工地。
function openVillage(id){
  if(!villageBlock(id)) return presentVillage(id);
  const v=VILLAGES[id],s=villageOf(id),land=VILLAGE_LAND[id].doors.length;
  if(!v||s?.stage==='done') return;
  openModal(panelHead(v.name+(s?.stage==='build'?' · 拆迁中':''),STREETS[id].name+' · 旧村改造')+
    `<div class="source-view">${SCENES.estate}<div><b>${v.estate} · 基础客流 ${BUILDINGS.estate.traffic} 人/日</b><p>${s?.stage==='build'?'还有 '+Math.max(0,s.until-state.day)+' 天落成。':v.line}</p></div></div>
    <div class="info-banner">平房拆掉后盖成小区，腾出的地新开 ${land} 间临街铺面。${s?.stage==='build'?'':villageBlock(id)+'，就能在这里拿主意。'}</div>
    ${s?.stage==='build'||!state.streets[id]?'':'<button class="btn teal" data-action="street-expansion" data-street="'+id+'">看扩建计划</button>'}`);
}
function villageHTML(id=activeStreet()){
  if(!Object.hasOwn(VILLAGES,id)||villageLook(id)===2) return '';
  const v=VILLAGES[id],s=villageOf(id),busy=s?.stage==='build';
  return `<button class="village-land" style="${blockPosition(STREET_PLANS[id].village.block)}" data-action="village" data-street="${id}" data-slot="W">
    <b>${v.name}</b><span>${busy?'拆迁中 · 剩 '+Math.max(0,s.until-state.day)+' 天':'旧村 · '+(villageBlock(id)?'二期后可改造':'可以改造')}</span></button>`;
}
function villageRows(){
  return Object.entries(VILLAGES).map(([id,v])=>{
    const s=villageOf(id);
    return `<button class="change-row ${s?.stage==='wait'||!s?'quiet':s.stage}" data-action="${state.streets[id]?'go-site':'city'}" data-street="${id}" data-slot="W">
      <span class="unknown">🏚️</span><i>→</i>${s?.stage==='done'||s?.stage==='build'?SCENES.estate:'<span class="unknown">？</span>'}
      <span><b>${STREETS[id].name} · ${v.name}</b><small>${s?.stage==='done'?v.estate+'已落成':s?.stage==='build'?'拆迁中 · 剩 '+Math.max(0,s.until-state.day)+' 天':villageBlock(id)||'可以改造'}</small></span></button>`;
  }).join('');
}
