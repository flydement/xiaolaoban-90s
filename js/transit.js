'use strict';

/* 交通跟着年代走：城乡大巴一开始就能跑，1997 年起批地铁，2003 年起批高铁。
   线路串起老街和新区：每月收票款，沿线店铺流水、新区收入和楼盘售价一起涨。票款只进现金。 */
const TRANSIT_KINDS={
  coach:{name:'城乡大巴',short:'大巴',days:15,rate:.072,lift:[0,2,3,4],land:[0,4,6,8],tiers:['','旧客车','中巴车队','空调大巴'],news:'跑得快，见效快，票价便宜。',built:'发车'},
  metro:{name:'地铁',short:'地铁',days:240,rate:.05,lift:[0,6,8,10],land:[0,12,16,20],tiers:['','四节编组','六节编组','两分钟一班'],news:'施工要八个月，沿街围挡时流水 −3%。通车后沿线生意和楼价一起涨。',built:'通车'},
  hsr:{name:'高铁',short:'高铁',days:300,rate:.045,lift:[0,9,12,15],land:[0,16,22,28],tiers:['','每日 12 对','每日 30 对','公交化开行'],news:'把外地客人一车一车送进城南，春运和暑假最旺。',built:'首发'}
};
const TRANSIT_LINES={
  ring:{kind:'coach',name:'城南环线',year:1992,level:3,cost:60000,color:'#c4662f',stops:['wutong','plaza','station','academy']},
  hill:{kind:'coach',name:'北郊班车',year:1992,level:4,cost:110000,color:'#6f8c43',stops:['academy','mill','north']},
  river:{kind:'coach',name:'过江专线',year:1993,level:6,cost:260000,color:'#2f8fa3',stops:['station','wharf','east']},
  tour:{kind:'coach',name:'南湖旅游车',year:1994,level:8,cost:480000,color:'#8c4778',stops:['west','wharf','lake']},
  one:{kind:'metro',name:'地铁一号线',year:1997,level:8,cost:9000000,color:'#c43f2f',stops:['wutong','west','plaza','station','cbd']},
  two:{kind:'metro',name:'地铁二号线',year:2000,level:9,cost:14000000,color:'#2c6fb0',stops:['mill','academy','plaza','wharf','east']},
  inter:{kind:'hsr',name:'江城城际高铁',year:2003,level:10,cost:30000000,color:'#1f5b8a',stops:['cbd','station','plaza','lake']},
  coast:{kind:'hsr',name:'沿海高铁',year:2006,level:10,cost:48000000,color:'#5a4a9c',stops:['north','mill','station','wharf','east']}
};
const FARES={cheap:['惠民票',.6,1.3],fair:['平价票',1,1],dear:['一口价高票',1.35,.6]};
const TRANSIT_MAX=3, TRANSIT_CAP=30, DIG_LOSS=3;

function newTransit(){ return {lines:{},told:{},earned:0,spent:0,last:0}; }
function readTransit(raw,s){
  const t=newTransit();
  if(!raw||typeof raw!=='object') return t;
  for(const k of ['earned','spent','last']) t[k]=Math.max(0,numberOr(raw[k]));
  for(const id of Object.keys(TRANSIT_LINES)) if(raw.told?.[id]===true) t.told[id]=true;
  for(const [id,l] of Object.entries(TRANSIT_LINES)){
    const o=raw.lines?.[id];
    if(!o||!['build','open'].includes(o.stage)||getDate(s.day).year<l.year) continue;
    t.lines[id]={stage:o.stage,until:o.stage==='build'?bounded(o.until,s.day,s.day+TRANSIT_KINDS[l.kind].days):0,lv:bounded(o.lv,1,TRANSIT_MAX),
      fare:Object.hasOwn(FARES,o.fare)?o.fare:'fair',feeder:o.feeder===true&&l.kind==='coach',paid:Math.max(0,numberOr(o.paid)),earned:Math.max(0,numberOr(o.earned))};
  }
  return t;
}
const railOf=id=>state.transit.lines[id];
const stopName=id=>(STREETS[id]||REGIONS[id]).name;
const linesAt=(place,stage='open')=>Object.keys(TRANSIT_LINES).filter(id=>TRANSIT_LINES[id].stops.includes(place)&&railOf(id)?.stage===stage);
const streetStops=id=>TRANSIT_LINES[id].stops.filter(k=>STREETS[k]);

// 沿线店铺流水加成；地铁施工期间围挡挡生意。
function transitRate(street){
  const up=linesAt(street).reduce((n,id)=>{ const o=railOf(id);return n+TRANSIT_KINDS[TRANSIT_LINES[id].kind].lift[o.lv]*FARES[o.fare][2]; },0);
  const dig=linesAt(street,'build').some(id=>TRANSIT_LINES[id].kind==='metro')?DIG_LOSS:0;
  return Math.round((Math.min(TRANSIT_CAP,up)-dig)*10)/10;
}
// 沿线新区收入、楼盘售价的加成。
function transitLand(region){
  return Math.round(Math.min(45,linesAt(region).reduce((n,id)=>{ const o=railOf(id);return n+TRANSIT_KINDS[TRANSIT_LINES[id].kind].land[o.lv]*FARES[o.fare][2]; },0)));
}
// 地铁和大巴重了两站以上，大巴的客人会被抽走；改成接驳车反而能给地铁喂客。
function metroRivals(id){
  if(TRANSIT_LINES[id].kind!=='coach') return [];
  return Object.keys(TRANSIT_LINES).filter(m=>TRANSIT_LINES[m].kind==='metro'&&railOf(m)?.stage==='open'&&TRANSIT_LINES[m].stops.filter(k=>TRANSIT_LINES[id].stops.includes(k)).length>=2);
}
function feedersOf(id){ return Object.keys(TRANSIT_LINES).filter(c=>railOf(c)?.stage==='open'&&railOf(c).feeder&&metroRivals(c).includes(id)).length; }
function transitParts(id,o=railOf(id),day=state.day){
  const l=TRANSIT_LINES[id],{month}=getDate(day),parts=[],mine=streetStops(id),on=mine.filter(k=>streetShops(k).length).length;
  const spread=Math.round(-40*(1-on/mine.length));
  if(spread) parts.push(['沿线还有 '+(mine.length-on)+' 条街没有你的店',spread]);
  if([1,2,7,8].includes(month)&&l.kind!=='metro') parts.push([month<3?'春运':'暑运',l.kind==='hsr'?45:25]);
  if(metroRivals(id).length) parts.push(o.feeder?['改跑接驳',-12]:['客人改坐地铁',-35]);
  const feed=feedersOf(id);if(feed) parts.push(['大巴接驳 ×'+feed,feed*10]);
  return parts;
}
function transitIncome(id,o=railOf(id),day=state.day){
  const l=TRANSIT_LINES[id],k=TRANSIT_KINDS[l.kind];
  return Math.round(l.cost*k.rate*[0,1,1.7,2.5][o.lv]*FARES[o.fare][1]*Math.max(.2,1+transitParts(id,o,day).reduce((n,p)=>n+p[1],0)/100));
}
function transitPlan(id){
  const l=TRANSIT_LINES[id];if(!l) return null;
  const k=TRANSIT_KINDS[l.kind],o=railOf(id),year=getDate(state.day).year,lv=o?o.lv+1:1;
  const cost=round50(l.cost*[0,1,.6,.9][Math.min(3,lv)]);
  const reason=o?.stage==='build'?'施工中':lv>TRANSIT_MAX?'已满级':year<l.year?l.year+' 年才批':state.level<l.level?'老板 '+l.level+' 级开放':
    streetStops(id).filter(s=>state.streets[s]).length<2?'先入驻沿线两条街':state.cash<cost?'资金不足':'';
  return {cost,lv,reason,days:o?0:k.days};
}
function buildTransit(id){
  const p=transitPlan(id);if(!p||p.reason) return false;
  const l=TRANSIT_LINES[id],t=state.transit;
  state.cash-=p.cost;t.spent+=p.cost;
  if(railOf(id)){ railOf(id).lv=p.lv;railOf(id).paid+=p.cost;logEvent('交通',l.name+'升到'+TRANSIT_KINDS[l.kind].tiers[p.lv]+'。'); }
  else{ t.lines[id]={stage:'build',until:state.day+p.days,lv:1,fare:'fair',feeder:false,paid:p.cost,earned:0};logEvent('交通',l.name+'开工，'+p.days+' 天后'+TRANSIT_KINDS[l.kind].built+'。'); }
  return true;
}
function setFare(id,key){ const o=railOf(id);if(!o||!Object.hasOwn(FARES,key)) return false;o.fare=key;return true; }
function toggleFeeder(id){ const o=railOf(id);if(!o||!metroRivals(id).length) return false;o.feeder=!o.feeder;return true; }
function tickTransit(){
  const t=state.transit,year=getDate(state.day).year;
  for(const [id,o] of Object.entries(t.lines)){
    if(o.stage!=='build'||o.until>state.day) continue;
    const l=TRANSIT_LINES[id],text=l.name+'今天'+TRANSIT_KINDS[l.kind].built+'！'+l.stops.map(stopName).join('—')+'。';
    o.stage='open';o.until=0;state.fameBuff+={coach:1,metro:8,hsr:15}[l.kind];
    logEvent('交通',text);toast((l.kind==='coach'?'🚌 ':l.kind==='metro'?'🚇 ':'🚄 ')+text,'ok');
  }
  for(const [id,l] of Object.entries(TRANSIT_LINES)){
    if(t.told[id]||year<l.year||state.level<l.level) continue;
    t.told[id]=true;
    logEvent('交通',l.name+'可以立项了，去全城图的「交通规划」看看。');
    if(l.kind!=='coach') toast('📢 '+l.name+'获批，可以在「交通规划」里开工','ok');
  }
}
function transitMonth(){
  let sum=0;
  for(const [id,o] of Object.entries(state.transit.lines)) if(o.stage==='open'){ const n=transitIncome(id);o.earned+=n;sum+=n; }
  state.cash+=sum;state.transit.earned+=sum;state.transit.last=sum;
  if(sum) logEvent('交通','本月票款 '+money(sum)+'。');
  return sum;
}

/* 图：车、站牌和全城图上的线路 */
function coachBusArt(lv,color){
  return sprite(88,31,rect(1,2,86,25,'#352c29')+rect(2,1,84,24,lv>2?'#f2f1ea':lv>1?'#d9e4e0':'#e3cf9c')+rect(2,17,84,5,color)+(lv>2?rect(2,3,84,12,'#27414f')+series(7,i=>rect(12+i*10,3,1,12,'#5d7c88')):series(8,i=>rect(5+i*9,5,7,8,'#25515d')+rect(5+i*9,5,7,2,'#82a8ab')))+
    (lv>1?'':rect(14,-2,46,3,'#8b6a3a'))+rect(77,4,8,19,'#25515d')+rect(78,5,6,8,'#b9d9da')+rect(84,19,3,3,'#fff1ad')+wheelArt(17,26,4.5)+wheelArt(69,26,4.5));
}
function bulletTrainArt(){
  const car=x=>rect(x,6,86,22,'#f4f6f7')+rect(x,20,86,3,'#2f6fb0')+rect(x+4,10,78,7,'#24404f')+series(7,i=>rect(x+14+i*11,10,2,7,'#f4f6f7'))+rect(x+86,10,3,16,'#7d8a90');
  return sprite(330,34,car(34)+car(123)+rect(212,6,84,22,'#f4f6f7')+rect(212,20,84,3,'#2f6fb0')+rect(216,10,72,7,'#24404f')+
    artPath('M296 6q22 4 32 18l-4 4h-28Z','#f4f6f7')+artPath('M300 9q10 3 15 8h-15Z','#24404f')+rect(296,22,30,2,'#2f6fb0')+
    artPath('M34 6Q12 10 2 24l4 4h28Z','#f4f6f7')+artPath('M30 9q-10 3-15 8h15Z','#24404f')+rect(4,22,30,2,'#2f6fb0')+rect(6,28,318,3,'#4a4f55'));
}
const STOP_ICON={
  coach:rect(2,2,14,12,'#c4662f')+rect(4,4,10,5,'#fff2cb')+rect(4,11,3,2,'#fff2cb')+rect(11,11,3,2,'#fff2cb'),
  metro:rect(1,1,16,14,'#c43f2f')+artLine('M4 12V4L9 9L14 4V12','#fff6e0',2.4),
  hsr:rect(1,1,16,14,'#1f5b8a')+artPath('M3 11Q5 4 13 4h2v7Z','#f4f6f7')+rect(8,6,5,2,'#24404f')+rect(3,12,12,1,'#f4f6f7')
};
function transitStopsHTML(place,plan){
  const road=plan.roads.filter(r=>r[2]>r[3]).sort((a,b)=>b[3]-a[3]||b[2]-a[2])[0];
  if(!road) return '';
  const kinds=[...new Set([...linesAt(place),...linesAt(place,'build')].map(id=>TRANSIT_LINES[id].kind))];
  return kinds.map((k,i)=>{
    const open=linesAt(place).filter(id=>TRANSIT_LINES[id].kind===k),name=TRANSIT_KINDS[k].short+(open.length?'站':'施工');
    return `<button class="transit-stop ${k}${open.length?'':' digging'}" style="${blockPosition([road[0]+3+i*3,road[1],2,1])}" data-action="transit" aria-label="${stopName(place)}${name}"><svg viewBox="0 0 18 16" aria-hidden="true">${STOP_ICON[k]}</svg><b>${name}</b></button>`;
  }).join('');
}
function transitNet(){
  const at=id=>{ const p=CITY_PINS[id]||REGION_PINS[id];return p[0]+' '+p[1]; };
  return `<svg class="transit-net" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${Object.entries(TRANSIT_LINES).filter(([id])=>railOf(id)).map(([id,l],i)=>
    `<path class="${railOf(id).stage}" transform="translate(${(i%4-1.5)*.7} ${(i%4-1.5)*.7})" d="M${l.stops.map(at).join('L')}" stroke="${l.color}" stroke-width="${{coach:3,metro:5,hsr:6}[l.kind]}"/>`).join('')}</svg>`;
}

function transitCard(id){
  const l=TRANSIT_LINES[id],k=TRANSIT_KINDS[l.kind],o=railOf(id),p=transitPlan(id),open=o?.stage==='open',view=o||{stage:'open',lv:1,fare:'fair'};
  const parts=open?transitParts(id):[],regions=l.stops.filter(s=>REGIONS[s]);
  const lift=n=>Math.round(k.lift[n]*FARES[view.fare][2]*10)/10,land=n=>Math.round(k.land[n]*FARES[view.fare][2]);
  return `<div class="transit-card" style="--tone:${l.color}"><h4>${l.name}<small>${open?k.tiers[o.lv]:o?'还有 '+(o.until-state.day)+' 天'+k.built:l.year+' 年起 · '+l.level+' 级'}</small></h4>
    <p class="transit-route">${l.stops.map(s=>`<span>${stopName(s)}</span>`).join('')}</p>
    <p class="muted">沿线店铺流水 +${lift(view.lv)}%${regions.length?' · '+regions.map(stopName).join('、')+(regions.some(r=>AREA_IDS.includes(r))?'收入':'楼盘售价')+' +'+land(view.lv)+'%':''} · ${open?'本月':'预计每月'}票款 ${money(transitIncome(id,view))}</p>
    ${parts.length?`<div class="breakdown">${parts.map(([a,n])=>`<span>${a} ${n>0?'+':''}${n}%</span>`).join('')}</div>`:''}
    ${open?`<div class="modal-actions" role="group" aria-label="${l.name}票价">${Object.entries(FARES).map(([f,[name]])=>`<button class="btn tiny ${o.fare===f?'green':'cream'}" data-action="transit-fare" data-line="${id}" data-key="${f}" aria-pressed="${o.fare===f}">${name}</button>`).join('')}
      ${metroRivals(id).length?`<button class="btn tiny gold" data-action="transit-feeder" data-line="${id}">${o.feeder?'恢复长线':'改跑地铁接驳'}</button>`:''}</div>`:''}
    ${o?.stage==='build'||o?.lv===TRANSIT_MAX?'':`<button class="btn ${o?'teal':'green'} wide" data-action="transit-build" data-line="${id}" ${p.reason?'disabled':''}>${p.reason||(o?'升级到'+k.tiers[p.lv]:'开工，工期 '+p.days+' 天')} · ${money(p.cost)}</button>`}</div>`;
}
function openTransit(){
  const t=state.transit,on=Object.values(t.lines).filter(o=>o.stage==='open').length;
  openModal(panelHead('交通规划','资金 '+money(state.cash))+`<div class="sum-grid"><div class="sum-cell"><span>已开线路</span><b>${on} / ${Object.keys(TRANSIT_LINES).length}</b></div><div class="sum-cell"><span>上月票款</span><b>${money(t.last)}</b></div>
      <div class="sum-cell"><span>累计投入</span><b>${money(t.spent)}</b></div><div class="sum-cell"><span>累计票款</span><b>${money(t.earned)}</b></div></div>
    ${Object.entries(TRANSIT_KINDS).map(([k,g])=>`<div class="section-title">${g.name}</div><p class="muted">${g.news}</p>${Object.keys(TRANSIT_LINES).filter(id=>TRANSIT_LINES[id].kind===k).map(transitCard).join('')}`).join('')}
    <p class="muted">惠民票：票款 −40%，沿线加成 ×1.3。高票价：票款 +35%，沿线加成 ×0.6。同一条街的线路加成相加，最多 +${TRANSIT_CAP}%。票款只进现金，不算升级进度。</p>
    <button class="btn cream wide" data-action="city">看全城图上的线路 ›</button>`);
}
function transitLink(){
  const on=Object.values(state.transit.lines).filter(o=>o.stage==='open').length;
  return `<button class="btn cream wide land-link" data-action="transit">交通规划 · ${on?on+' 条线，上月票款 '+shortMoney(state.transit.last):'大巴、地铁、高铁'} ›</button>`;
}
