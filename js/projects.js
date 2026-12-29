'use strict';

// 商圈企划：只有主动报名才进入日结。每条街独立，每个企划最多获奖一次。
const PROJECTS = {
  wutong: [
    {title:'书包与早点',story:'校铃响前，早点摊出笼，文具店把铅笔摆到门边。',level:1,cost:900,prize:1500,days:10,need:7,rate:8,groups:['retail','eat'],unique:2},
    {title:'街坊修补日',story:'不舍得丢的钟表、衣服和工具，街里有人接手。',level:2,cost:2400,prize:3900,days:14,need:10,rate:10,groups:['trade','retail'],unique:3,skilled:2}
  ],
  station: [
    {title:'第一班车早餐网',story:'让赶第一班车的人吃上一顿热饭，也能顺手买份报纸。',level:2,cost:2100,prize:3300,days:12,need:8,rate:9,groups:['eat','retail'],unique:3,near:['rail','bus'],nearCount:1},
    {title:'行李不过夜',story:'给候车的人安排寄存、投宿和一通报平安的电话。',level:4,cost:6100,prize:9700,days:16,need:12,rate:11,groups:['service','tech'],unique:3,expanded:true}
  ],
  mill: [
    {title:'下班一刻钟',story:'换班铃一响，工友们能吃上饭，也能修好车。',level:4,cost:4500,prize:7200,days:14,need:10,rate:10,groups:['eat','trade'],unique:3,near:['factory','yards'],nearCount:1},
    {title:'车间到柜台',story:'货场周边的不只是货箱，还能给铺子供零件、修设备。',level:5,cost:9500,prize:15200,days:18,need:13,rate:11,groups:['trade','service','retail'],unique:4,skilled:2}
  ],
  wharf: [
    {title:'轮渡散场后',story:'最后一班轮渡靠岸，让晚归的人还有一盏灯、一碗汤。',level:6,cost:7500,prize:11900,days:14,need:10,rate:10,groups:['eat','play'],unique:3,near:['ferry','garden'],nearCount:1},
    {title:'江堤周末集',story:'从江鲜到周末节目，把客人从轮渡口一路留到夜市。',level:7,cost:14500,prize:23400,days:18,need:13,rate:12,groups:['eat','play','service'],unique:4,expanded:true}
  ],
  plaza: [
    {title:'订货会便利一条街',story:'订货商下午见客户，得找得到名片、传真和住宿。',level:8,cost:16500,prize:26000,days:16,need:11,rate:11,groups:['tech','service'],unique:3,near:['exhibition','hotel'],nearCount:1},
    {title:'千禧夜开场',story:'灯光亮到午夜，店铺门面和室内服务都不能掉链子。',level:9,cost:28000,prize:44800,days:20,need:15,rate:12,groups:['tech','play','service'],unique:4,skilled:2,expanded:true}
  ],
  academy:[
    {title:'实训周采购单',story:'开课前补齐实训材料，修车师傅顺手教学生紧链条。',level:3,cost:3200,prize:5200,days:12,need:8,rate:9,groups:['retail','trade'],unique:3,near:['college','workshop'],nearCount:1},
    {title:'晚自习补给站',story:'晚课散场还有热饭和纸笔，不必跑到车站。',level:4,cost:6500,prize:10500,days:15,need:10,rate:10,groups:['retail','eat'],unique:4,expanded:true}
  ],
  west:[
    {title:'新家开门宴',story:'乔迁的新住户要添家具、补五金，还想请亲友吃饭。',level:8,cost:12500,prize:20000,days:16,need:11,rate:11,groups:['retail','eat'],unique:4,near:['home','market'],nearCount:1},
    {title:'城西便民办事日',story:'从传真到寄物，想让新来的街坊不用再跑老城区。',level:9,cost:21500,prize:34500,days:18,need:13,rate:12,groups:['service','tech'],unique:4,expanded:true,skilled:2}
  ]
};
const PROJECT_LIFT_DAYS=24, PROJECT_RETRY_DAYS=7;
function projectInfo(id,n){
  return STREET_IDS.includes(id) && (n===0 || n===1)?PROJECTS[id][n]:null;
}
function projectChecks(id,p,shops=streetShops(id)){
  const selected=shops.filter(s=>p.groups.includes(bizOf(s).sector));
  const sectors=new Set(selected.map(s=>bizOf(s).sector));
  const checks=p.groups.map(g=>({label:SECTORS[g].name+'至少有一间',now:Number(sectors.has(g)),need:1}));
  checks.push({label:'上述行业的不同生意（同业不重复）',now:new Set(selected.map(s=>s.bizId)).size,need:p.unique});
  if(p.near) checks.push({label:'上述行业紧邻'+p.near.map(key=>BUILDINGS[key].name).join('或'),now:selected.filter(s=>[adjacentBuildingId(s.doorId)].some(k=>k&&(p.near.includes(k)||p.near.includes(buildingBase(k))))).length,need:p.nearCount});
  if(p.skilled) checks.push({label:'上述行业店铺：任一专线≥3 级且满员',now:selected.filter(s=>Math.max(...s.tracks)>=3 && staffInfo(s).full).length,need:p.skilled});
  if(p.expanded) checks.push({label:'街区已扩建',now:Number(state.streets[id].expanded),need:1});
  return checks;
}
function projectReady(checks){return checks.every(r=>r.now>=r.need);}
function cleanProjects(s){
  const active={},results={};
  for(const id of STREET_IDS){
    if(!Object.hasOwn(s.streets,id)) continue;
    const history={};
    for(const n of [0,1]){
      const p=projectInfo(id,n),v=s.projectResults?.[id]?.[n];
      if(!v || !Number.isInteger(v.end)||v.end<p.days||v.end>s.day||!Number.isInteger(v.earned)||v.earned<0||v.earned>p.days) continue;
      history[n]={end:v.end,earned:v.earned};
    }
    if(Object.keys(history).length) results[id]=history;
    const a=s.streetProjects?.[id],p=projectInfo(id,a?.n);
    if(!p || !Number.isInteger(a.start)||a.start<0||a.start>s.day||s.day>=a.start+p.days||
       stateProjectBlocked(history[a.n],p,a.start)) continue;
    active[id]={n:a.n,start:a.start,earned:bounded(a.earned,0,s.day-a.start)};
  }
  return {active,results};
}
function stateProjectBlocked(record,p,day){
  return !!record && (record.earned>=p.need || record.end+PROJECT_RETRY_DAYS>day);
}
function projectStatus(id,n){
  const p=projectInfo(id,n);
  if(!p || !Object.hasOwn(state.streets,id)) return '街区未入驻';
  const record=state.projectResults[id]?.[n];
  if(record?.earned>=p.need) return '已完成，不可重复领奖';
  if(state.streetProjects[id]) return '本街已有企划正在进行';
  if(stateProjectBlocked(record,p,state.day)) return '再等 '+(record.end+PROJECT_RETRY_DAYS-state.day)+' 天可重试';
  if(state.level<p.level) return '老板 '+p.level+' 级解锁';
  if(!streetShops(id).length) return '本街至少先开一间店';
  if(state.cash<p.cost) return '启动资金不足';
  return '';
}
function startProject(id,n){
  if(projectStatus(id,n)) return false;
  const p=projectInfo(id,n);
  state.cash-=p.cost;
  state.streetProjects[id]={n,start:state.day,earned:0};
  logEvent('企划',STREETS[id].name+'启动「'+p.title+'」，投入 '+money(p.cost)+'。');
  return true;
}
// advanceDay 刚结束昨日日结：先记录昨日期间的店铺组合，再结算到期企划。
// 现金奖是一次性收支，不计入营业利润；推广从新的一天开始，随日期到期。
function tickProjects(){
  for(const id of Object.keys(state.streetProjects)){
    const a=state.streetProjects[id],p=projectInfo(id,a.n);
    if(projectReady(projectChecks(id,p))) a.earned++;
    if(state.day<a.start+p.days) continue;
    const won=a.earned>=p.need;
    (state.projectResults[id]??={})[a.n]={end:state.day,earned:a.earned};
    delete state.streetProjects[id];
    if(won){
      state.cash+=p.prize;
      state.effects.push({label:'企划 · '+p.title,street:id,biz:p.groups.flatMap(g=>SECTORS[g].shops),
        mult:1+p.rate/100,untilDay:state.day+PROJECT_LIFT_DAYS});
    }
    const note=won?'获 '+money(p.prize)+'，指定行业获 '+PROJECT_LIFT_DAYS+' 天推广':'达标 '+a.earned+'／'+p.need+' 天，未获补助，启动费不退';
    logEvent('企划',STREETS[id].name+'「'+p.title+'」结项：'+note+'。');
    toast('商圈企划 · '+p.title+'：'+note,won?'ok':'warn');
  }
}
function projectProgress(id){
  const a=state.streetProjects[id];
  return a?{...a,p:projectInfo(id,a.n),elapsed:state.day-a.start}:null;
}
function projectsShortcut(){
  const id=activeStreet(),a=projectProgress(id);
  const wins=Object.entries(state.projectResults).reduce((sum,[key,rows])=>
    sum+Object.entries(rows).filter(([n,r])=>r.earned>=projectInfo(key,Number(n)).need).length,0);
  return '<button class="year-headline project-shortcut" data-action="projects"><span>商圈企划</span><b>'+
    (a?a.p.title:'七街经营挑战')+'</b><small>'+(a?'达标 '+a.earned+'/'+a.p.need:'全城 '+wins+'/'+(STREET_IDS.length*2))+' ›</small></button>';
}
function openProjects(id=activeStreet(),confirm=-1){
  if(!STREET_IDS.includes(id) || !Object.hasOwn(state.streets,id)) return;
  const a=projectProgress(id),shops=streetShops(id);
  const tabs=STREET_IDS.filter(key=>state.streets[key]).map(key=>
    '<button class="btn tiny '+(key===id?'teal':'cream')+'" data-action="projects" data-street="'+key+'" aria-pressed="'+(key===id)+'">'+STREETS[key].name+'</button>').join('');
  const cards=PROJECTS[id].map((p,n)=>{
    const checks=projectChecks(id,p,shops),ready=projectReady(checks),reason=projectStatus(id,n);
    const r=state.projectResults[id]?.[n],running=a?.n===n;
    const summary=running?'剩 '+(p.days-a.elapsed)+' 天 · 已达标 '+a.earned+'／'+p.need+' 天 · '+(ready?'当前组合达标':'当前组合未达标'):
      r?(r.earned>=p.need?'已结项 · 达标 '+r.earned+'／'+p.days+' 天':'上次未通过 · 达标 '+r.earned+'／'+p.days+' 天'):
      p.days+' 天内达标 '+p.need+' 天';
    const rows=checks.map(v=>'<li><span>'+v.label+'</span><b class="'+(v.now>=v.need?'pos':'warn-text')+'">'+v.now+'／'+v.need+'</b></li>').join('');
    const data=' data-street="'+id+'" data-index="'+n+'"';
    const go=running?'<button class="btn cream" data-action="project-until" data-day="'+(a.start+p.days)+'">快进到结项日</button>':reason?'<small class="muted">'+reason+'</small>':
      confirm===n?'<div class="warn-banner">'+(ready?'确认扣除启动费？':'现在尚未达标。可在企划开始后补齐；未通过不退启动费。')+'</div>'+
        '<div class="modal-actions"><button class="btn green" data-action="project-start"'+data+'>确认 '+money(p.cost)+'</button>'+
        '<button class="btn cream" data-action="projects" data-street="'+id+'">返回</button></div>':
      '<button class="btn teal" data-action="projects"'+data+'>查看报名 · '+money(p.cost)+'</button>';
    return '<section class="project-card"><h3>'+p.title+'</h3><p>'+p.story+'</p><p><strong>'+summary+'</strong></p>'+
      '<ul>'+rows+'</ul><small>启动 '+money(p.cost)+' · 通过获 '+money(p.prize)+'，另有 '+PROJECT_LIFT_DAYS+' 天指定行业流水 +'+p.rate+'%</small>'+
      '<div class="project-actions">'+go+'</div></section>';
  }).join('');
  openModal(panelHead('商圈企划',STREETS[id].name+' · 看店铺组合、控预算、拿商圈推广')+
    '<div class="modal-actions project-switch">'+tabs+'</div><div class="info-banner">每天结算一次，达标天数不必连续。每街同时进行一项，全城各街可并行。开始前可先补齐条件，也可留出几天调整。</div>'+
    '<div class="project-list">'+cards+'</div>');
}
