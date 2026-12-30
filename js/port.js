'use strict';

/* 临江新港：修码头、备货、发船。买价今天就知道，卖价要到岸那天才知道。
   行情由货、港口和日期算出，不用随机数，读档重来结果相同。 */
REGIONS.port={name:'临江新港',short:'新港',level:7,color:'#2f5b78',cols:42,rows:29,area:'下游 · 码头与远洋',
  intro:'江水到这里变成咸的。修好泊位，货就能去港岛、南洋、东瀛和欧洲。',
  roads:[[1,9,42,2],[1,18,42,1],[14,1,1,18],[28,1,1,18]],
  scenery:[['yard',1,1,13,8],['yard',15,1,13,8],['yard',29,1,14,8],['yard',1,11,13,7],['yard',15,11,13,7],['yard',29,11,14,7],['sea',1,19,42,11]]};
const DOCK_MAX=3;
const DOCKS=Object.fromEntries([
  ['yard',[3,2,9,6],'货柜堆场',420000,'每级，每条船多装三成五'],
  ['cold',[17,2,9,6],'冷库',380000,'能运水果和海鲜，每级冷货多卖 3%'],
  ['customs',[31,2,9,6],'报关行',360000,'每级查验概率减三成。1 级开东瀛线，2 级开欧洲线'],
  ['crane',[3,11,9,6],'龙门吊',520000,'每级，往返天数减一成'],
  ['light',[17,11,9,6],'灯塔',300000,'每级，遇上风浪的概率减三成'],
  ['club',[31,11,9,6],'海员俱乐部',280000,'每级，备货成本减 1.5%'],
  ['b1',[2,20,11,8],'一号泊位',850000,'每级，这条船多装六成'],
  ['b2',[16,20,11,8],'二号泊位',1500000,'每级，这条船多装六成'],
  ['b3',[30,20,11,8],'三号泊位',2400000,'每级，这条船多装六成'],
  // 扩建后才能修：[横向位置, 第几期]
  ['b4',2,'四号泊位',2800000,'每级，这条船多装六成',1],
  ['b5',16,'五号泊位',3200000,'每级，这条船多装六成',1],
  ['b6',30,'六号泊位',3600000,'每级，这条船多装六成',1],
  ['bond',3,'保税仓',2600000,'每级，所有货多卖 2%',2],
  ['railyard',17,'疏港铁路',3000000,'直通开发区。每级，自家厂的货进价再减 2%，出口单分红多 3%',2],
  ['deep',31,'深水航道',3400000,'每级，每条船多装两成。1 级开北美线',2]
].map(([id,at,name,cost,note,step=0])=>[id,{id,region:'port',step,rect:step?[at,stepRow('port',step)+(step===1?2:3),step===1?11:9,step===1?8:6]:at,name,cost,note,level:7,berth:/^b\d$/.test(id)}]));
const BERTHS=Object.keys(DOCKS).filter(id=>DOCKS[id].berth);
const CARGO={cloth:['服装','👕',['textilemill','dyeing']],toy:['玩具','🧸',[]],appliance:['家电','📺',['fanworks','fridge']],can:['食品','🥫',['canfactory','flour']],fruit:['水果','🍊',[],true],seafood:['海鲜','🦐',[],true],
  // 下面这些只有自家厂出，入股了才装得上船。
  soda:['汽水','🥤',['soda'],false,true],cement:['建材','🧱',['cementplant'],false,true],medicine:['中成药','💊',['pharma','biotech'],false,true],motor:['车辆','🏍️',['motorbike','coach'],false,true],chip:['电子件','📟',['precision','chips','telecomworks'],false,true]};
// 出厂价：入股便宜 5%，控股后每级扩产再便宜 1%；每级技改让卖价多 1%。
const EXPORT_DAYS=60, EXPORT_GAIN=1.1, EXPORT_SHARE=1.5, GEAR_RATE=.1, GEAR_CUT=.3;
// 同一种货有两家厂时，轮到出口单先到期的那家。
function cargoFirm(cargo){ return CARGO[cargo][2].filter(id=>firmOf(id)?.owner==='me').sort((a,b)=>(firmOf(a).exp||0)-(firmOf(b).exp||0))[0]||null; }
// 出口单给厂里加几成分红，疏港铁路修好以后更多。
const exportRate=()=>Math.round((EXPORT_GAIN-1)*100)+dockLv('railyard')*3;
const firmCargo=id=>Object.keys(CARGO).find(k=>CARGO[k][2].includes(id));
const SEAWAYS={
  hk:{name:'港岛',days:10,rate:1.075,storm:2,likes:['fruit','seafood','soda'],need:0},
  nanyang:{name:'南洋',days:22,rate:1.17,storm:6,likes:['appliance','cloth','cement','motor'],need:0},
  japan:{name:'东瀛',days:26,rate:1.21,storm:7,likes:['seafood','can','medicine'],need:1},
  europe:{name:'欧洲',days:48,rate:1.42,storm:11,likes:['toy','cloth','chip'],need:2},
  america:{name:'北美',days:60,rate:1.56,storm:12,likes:['toy','appliance','motor'],need:3,dock:'deep'}
};
const SHIP_BASE=200000, INSURE=.02, PRICE_SWING=8;
function newPort(){ return {docks:{},trips:{},auto:{},count:0,far:0,month:0,last:0,earned:0,spent:0}; }
function readPort(raw,s){
  const out=newPort();
  if(!raw||typeof raw!=='object') return out;
  for(const k of ['count','far','earned','spent']) out[k]=Math.max(0,Math.round(numberOr(raw[k])));
  for(const k of ['month','last']) out[k]=Math.round(numberOr(raw[k]));
  for(const id of Object.keys(DOCKS)){ const lv=bounded(raw.docks?.[id],0,DOCK_MAX);if(lv) out.docks[id]=lv; }
  const line=o=>o&&Object.hasOwn(CARGO,o.cargo)&&Object.hasOwn(SEAWAYS,o.dest)?{cargo:o.cargo,dest:o.dest,ins:!!o.ins}:null;
  for(const b of BERTHS){
    if(!out.docks[b]) continue;
    const o=raw.trips?.[b],t=line(o),a=line(raw.auto?.[b]);
    if(a) out.auto[b]=a;
    if(t) out.trips[b]={...t,start:bounded(o.start,0,s.day),until:bounded(o.until,0,s.day+120),paid:Math.max(0,numberOr(o.paid)),load:Math.max(0,numberOr(o.load)),risk:['storm','check'].includes(o.risk)?o.risk:null};
  }
  return out;
}
const dockLv=id=>state.port.docks[id]||0;
// 每 30 天一个节点，中间平滑过渡。买卖行情各走各的。
function seaPrice(cargo,place,day=state.day){
  const k=Object.keys(CARGO).indexOf(cargo)*11+Object.keys(SEAWAYS).indexOf(place)*5+7,at=n=>100-PRICE_SWING+mixCell(n*29+k,k*3+n,PRICE_SWING*2+1);
  const m=Math.floor(day/30),t=day/30-m;
  return Math.round((at(m)*(1-t)+at(m+1)*t)*10)/10;
}
const priceTrend=(cargo,place)=>{ const d=seaPrice(cargo,place)-seaPrice(cargo,place,Math.max(0,state.day-8));return d>1?'▲':d<-1?'▼':'■'; };
function dockPlan(id){
  const lv=dockLv(id),cost=round50(DOCKS[id].cost*(1+lv*.7));
  return {lv,cost,reason:lotLocked(DOCKS[id])?'先扩建新港':state.level<DOCKS[id].level?DOCKS[id].level+' 级开放':lv>=DOCK_MAX?'已满级':state.port.trips[id]?'船回来再扩':state.cash<cost?'资金不足':''};
}
function buildDock(id){
  const p=DOCKS[id]&&dockPlan(id);
  if(!p||p.reason) return false;
  state.cash-=p.cost;state.port.spent+=p.cost;state.port.docks[id]=p.lv+1;
  logEvent('新港',DOCKS[id].name+(p.lv?'扩建到 '+(p.lv+1)+' 级':'建成')+'，投入 '+money(p.cost)+'。');
  return true;
}
function cargoLock(cargo){ return CARGO[cargo][3]&&!dockLv('cold')?'要有冷库':CARGO[cargo][4]&&!cargoFirm(cargo)?'先入股'+CARGO[cargo][2].map(id=>FIRMS[id].name).join('或'):''; }
function wayLock(dest){ return SEAWAYS[dest].dock&&!dockLv(SEAWAYS[dest].dock)?DOCKS[SEAWAYS[dest].dock].name+' 1 级开通':dockLv('customs')<SEAWAYS[dest].need?'报关行 '+SEAWAYS[dest].need+' 级开通':''; }
function saleOf(load,cargo,dest,day){
  const maker=cargoFirm(cargo), w=SEAWAYS[dest],fit=w.likes.includes(cargo)?1.35:.75,cold=CARGO[cargo][3]?dockLv('cold')*.03:0;
  return load*(1+(w.rate-1)*fit+cold)*(1+(maker?firmOf(maker).tech*.01:0)+dockLv('bond')*.02)*seaPrice(cargo,dest,day)/100;
}
function voyage(berth,{cargo,dest,ins}){
  const w=SEAWAYS[dest],own=cargoFirm(cargo),cut=own?.05+(controls(firmOf(own))?firmOf(own).cap*.01:0)+dockLv('railyard')*.02:0;
  const load=SHIP_BASE*(1+(dockLv(berth)-1)*.6)*(1+dockLv('yard')*.35)*(1+dockLv('deep')*.2);
  const goods=load*seaPrice(cargo,'home')/100*(1-dockLv('club')*.015-cut),cost=round50(goods+(ins?load*INSURE:0));
  const days=Math.max(6,Math.round(w.days*(1-dockLv('crane')*.1))),sale=Math.round(saleOf(load,cargo,dest,state.day));
  return {load,cost,days,sale,profit:sale-cost,own,cut,storm:Math.round(w.storm*(1-dockLv('light')*.3)*10)/10,check:Math.round(9*(1-dockLv('customs')*.3)*10)/10,
    reason:!dockLv(berth)?'先修泊位':state.port.trips[berth]?'船在海上':cargoLock(cargo)||wayLock(dest)||(state.cash<cost?'资金不足':'')};
}
function setSail(berth,plan){
  if(!BERTHS.includes(berth)||!Object.hasOwn(CARGO,plan.cargo)||!Object.hasOwn(SEAWAYS,plan.dest)) return false;
  const v=voyage(berth,plan);
  if(v.reason) return false;
  const z=state.port,roll=mixCell(state.day*7+z.count*13,BERTHS.indexOf(berth)*17+z.count,1000)/10;
  state.cash-=v.cost;z.month-=v.cost;z.spent+=v.cost;z.count++;
  z.trips[berth]={...plan,start:state.day,until:state.day+v.days,paid:v.cost,load:v.load,risk:roll<v.storm?'storm':roll<v.storm+v.check?'check':null};
  return true;
}
// 跑完自动再发同一条线；眼下不赚钱，或发完手头太紧，就停在港里等。
function setAuto(berth,plan){ if(!dockLv(berth)) return false;if(plan) state.port.auto[berth]={...plan};else delete state.port.auto[berth];return true; }
function landTrip(berth){
  const z=state.port,t=z.trips[berth],sum=Math.round(saleOf(t.load,t.cargo,t.dest,state.day)),net=sum-t.paid;
  state.cash+=sum;z.month+=sum;z.earned+=sum;if(t.dest==='europe') z.far++;
  delete z.trips[berth];
  exportDone(t);
  logEvent('新港',CARGO[t.cargo][0]+'到'+SEAWAYS[t.dest].name+'，卖了 '+money(sum)+'，'+(net<0?'亏 ':'赚 ')+money(Math.abs(net))+'。');
  toast('🚢 '+SEAWAYS[t.dest].name+'线'+(net<0?'亏 ':'赚 ')+money(Math.abs(net)),net<0?'warn':'ok');
}
// 自家厂的货到岸：厂里接到出口单，分红和份额都涨；远洋回程捎设备款，抵下一次扩产技改。
function exportDone(t){
  const id=cargoFirm(t.cargo),f=id&&firmOf(id);
  if(!f) return;
  f.exp=state.day+EXPORT_DAYS;f.share=Math.min(75,f.share+EXPORT_SHARE);f.ships=(f.ships||0)+1;
  const gear=SEAWAYS[t.dest].need?round50(t.load*GEAR_RATE):0;
  if(gear) f.gear=(f.gear||0)+gear;
  logEvent('实业',FIRMS[id].name+'拿到'+SEAWAYS[t.dest].name+'的出口单，'+EXPORT_DAYS+' 天内分红 +'+exportRate()+'%'+(gear?'，回程捎来价值 '+money(gear)+' 的设备':'')+'。');
}
// 一键配船：空泊位挨个挑眼下每天赚得最多的航线，自家厂没有出口单的先排。一律投保。
// 分散航线：先去眼下船最少的港口，同一港口里再挑最划算的货；快钱优先：只比每天赚多少，多半都跑港岛。
const FLEET_MODES={spread:['分散航线','各港口轮着去，远洋近海都有'],fast:['快钱优先','只比每天赚多少，多半跑近的']};
let fleetMode='spread';
function fleetPlan(mode=fleetMode){
  const used={},rows=[],busy={};let cash=state.cash;
  for(const t of Object.values(state.port.trips)) busy[t.dest]=(busy[t.dest]||0)+1;
  const crowd=r=>mode==='spread'?busy[r.plan.dest]||0:0;
  for(const b of BERTHS){
    if(!dockLv(b)||state.port.trips[b]) continue;
    const best=Object.keys(CARGO).flatMap(cargo=>Object.keys(SEAWAYS).map(dest=>{
      const plan={cargo,dest,ins:true},v=voyage(b,plan),own=v.own;
      return {b,plan,v,score:v.profit/v.days*(own&&!used[own]&&(firmOf(own).exp||0)<state.day+v.days?1.6:1)*(used[cargo]?(mode==='spread'?.5:.8):1)};
    })).filter(r=>!r.v.reason&&r.v.profit>0&&r.v.cost<=cash).sort((x,y)=>crowd(x)-crowd(y)||y.score-x.score)[0];
    if(!best) continue;
    rows.push(best);busy[best.plan.dest]=(busy[best.plan.dest]||0)+1;cash-=best.v.cost;used[best.plan.cargo]=1;if(best.v.own) used[best.v.own]=1;
  }
  return {rows,cost:rows.reduce((n,r)=>n+r.v.cost,0),profit:rows.reduce((n,r)=>n+r.v.profit,0)};
}
function sendFleet(cost){
  const p=fleetPlan();
  if(!p.rows.length||p.cost!==cost) return false;
  return p.rows.every(r=>setSail(r.b,r.plan));
}
function openFleet(mode=fleetMode){
  fleetMode=mode;
  const p=fleetPlan(),shut=Object.keys(SEAWAYS).filter(wayLock).map(k=>SEAWAYS[k].name+'（'+wayLock(k)+'）');
  openModal(panelHead('一键配船','资金 '+money(state.cash))+`<div class="land-picks two">${Object.entries(FLEET_MODES).map(([k,x])=>`<button class="land-pick ${mode===k?'on':''}" aria-pressed="${mode===k}" data-action="fleet" data-key="${k}"><b>${x[0]}</b><small>${x[1]}</small></button>`).join('')}</div>`+(p.rows.map(r=>`<div class="shelf-row"><span><b>${DOCKS[r.b].name} · ${CARGO[r.plan.cargo][1]} ${CARGO[r.plan.cargo][0]} → ${SEAWAYS[r.plan.dest].name}</b><small>${r.v.own?FIRMS[r.v.own].name+'出货，进价 −'+Math.round(r.v.cut*100)+'% · ':''}${r.v.days} 天 · 本钱 ${money(r.v.cost)} · 按今天行情赚 ${money(r.v.profit)}</small></span></div>`).join('')||`<div class="info-banner">${BERTHS.some(b=>dockLv(b))?(BERTHS.some(b=>dockLv(b)&&!state.port.trips[b])?'眼下没有赚钱又付得起的航线，过几天再看。':'船都在海上，回港再安排。'):'先去新港修一个泊位。'}</div>`)+
    `<p class="muted">都会投保。自家厂还没有出口单的优先装。卖价按到岸那天算，可能有出入。${shut.length?'还没开的航线：'+shut.join('、')+'。':''}</p><div class="modal-actions">${p.rows.length?`<button class="btn green" data-action="fleet-go" data-cost="${p.cost}">全部发船 · ${money(p.cost)}</button>`:''}<button class="btn cream" data-action="port-book">航运账</button></div>`);
}
// 工厂面板里的出口一栏。
function exportHTML(id){
  const cargo=firmCargo(id),f=firmOf(id),on=(f.exp||0)>state.day,sea=BERTHS.filter(b=>state.port.trips[b]&&cargoFirm(state.port.trips[b].cargo)===id),idle=BERTHS.find(b=>dockLv(b)&&!state.port.trips[b]);
  const cheap=5+(controls(f)?f.cap:0)+dockLv('railyard')*2;
  return `<div class="section-title">出口 · 临江新港</div><div class="info-banner"><b>${on?'出口单在手，分红 +'+exportRate()+'%，还剩 '+(f.exp-state.day)+' 天':sea.length?sea.length+' 船'+CARGO[cargo][0]+'在海上':'还没有出口单'}</b><br>${CARGO[cargo][1]} ${CARGO[cargo][0]}走自家船，进价 −${cheap}%${f.tech?'，卖价 +'+f.tech+'%':''}。每船到岸，60 天分红 +${exportRate()}%，份额 +${EXPORT_SHARE}。${f.ships?'已出口 '+f.ships+' 船。':''}${f.gear?'<br>远洋船捎回的设备值 '+money(f.gear)+'，抵下次扩产技改，最多抵三成。':'东瀛、欧洲、北美线回程还捎设备，抵扩产技改的钱。'}</div>
    ${idle?`<button class="btn teal wide" data-action="export" data-dock="${idle}" data-cargo="${cargo}">装${CARGO[cargo][0]}发船 · ${DOCKS[idle].name}空着</button>`:`<button class="btn cream wide" data-action="region" data-region="port">${state.level<REGIONS.port.level?'看看临江新港（'+REGIONS.port.level+' 级开放）':BERTHS.some(b=>dockLv(b))?'去新港看船':'去新港修泊位'}</button>`}`;
}
function tickPort(){
  const z=state.port;
  for(const b of BERTHS){
    const t=z.trips[b];
    if(t){
      if(t.risk&&state.day>=(t.start+t.until)/2){
        if(t.risk==='check'){
          const fee=round50(t.paid*.03);
          t.risk=null;t.until+=6;t.paid+=fee;state.cash-=fee;z.month-=fee;z.spent+=fee;
          logEvent('新港',SEAWAYS[t.dest].name+'海关开箱查验，晚 6 天，花掉 '+money(fee)+'。');
        }else if(t.ins){ t.risk=null;t.until+=6;logEvent('新港',SEAWAYS[t.dest].name+'线遇上风浪，船长绕行避风，晚 6 天，损失由保险赔付。'); }
        else if(!modalOpen) presentStorm(b);
      }
      if(!t.risk&&state.day>=t.until) landTrip(b);
    }
    const a=z.auto[b];
    if(a&&!z.trips[b]){ const v=voyage(b,a);if(!v.reason&&v.profit>v.cost*.02&&state.cash>=v.cost*2) setSail(b,a); }
  }
}
function presentStorm(berth){
  const t=state.port.trips[berth];
  if(t?.risk!=='storm') return false;
  const fee=round50(t.paid*.03);
  presentEvent({id:'storm',scene:berth,icon:'🌊',kicker:'临江新港 · '+SEAWAYS[t.dest].name+'线',title:'船在风浪里',body:'电报断断续续：“浪高六米，货舱进水。怎么走，你拿主意。”这一船没有买保险。',choices:[
    {choice:'around',label:'绕路避风（−'+money(fee)+'）',note:'晚 10 天，货一件不少。'+(state.cash<fee?'<br><b>资金不足</b>':''),disabled:state.cash<fee},
    {choice:'dump',label:'抛掉一部分货，稳住船',note:'少两成货，准时到岸。'},
    {choice:'brave',label:'闯过去',note:'一半机会毫发无伤，一半机会少掉四成五。'}]});
  return true;
}
function settleStorm(berth,choice){
  const z=state.port,t=z.trips[berth];
  if(t?.risk!=='storm') return;
  t.risk=null;let line='船长绕开了风眼，晚到十天。';
  if(choice==='around'){ const fee=round50(t.paid*.03);state.cash-=fee;z.month-=fee;z.spent+=fee;t.paid+=fee;t.until+=10; }
  else if(choice==='dump'){ t.load*=.8;line='二十箱货漂在海上，船直起了腰。'; }
  else if(mixCell(t.start,z.count+3,2)) line='天亮的时候，海面平得像什么都没发生过。';
  else{ t.load*=.55;line='船回来了，甲板空了一半。'; }
  logEvent('新港',line);toast(line,'ok');
}
function portMonth(){ const z=state.port,n=Math.round(z.month);z.last=n;z.month=0;if(n) logEvent('新港','本月贸易净进账 '+(n<0?'−':'')+money(Math.abs(n))+'。');return n; }

const containers=(x,y,n)=>series(n,i=>rect(x+i%4*20,y-Math.floor(i/4)*10,19,9,['#c4452f','#3a69a0','#e0ac34','#4f8a4a'][(i*3+Math.floor(i/4))%4])+rect(x+3+i%4*20,y+2-Math.floor(i/4)*10,1,5,'#ffffff50')+rect(x+9+i%4*20,y+2-Math.floor(i/4)*10,1,5,'#ffffff50'));
Object.assign(SCENERY,{
  sea(x,y,w,h){
    return rect(x,y,w,h,'#2f7086')+rect(x,y,w,8,'#b8ad92')+rect(x,y+8,w,3,'#7f7259')+series(60,i=>rect(x+(i*67)%(w-20),y+20+(i*29)%(h-26),12,1,i%3?'#5fa5ae':'#c7ebe0'))+
      artPath(`M${x+w*.3} ${y+h-10}h30l-6 7h-18Z`,'#38485a')+rect(x+w*.3+8,y+h-16,12,6,'#e8d8ac');
  },
  dock(x,y,w,h,leaf,year,id){
    const lv=dockLv(id),d=DOCKS[id];
    if(d.berth){
      const t=state.port.trips[id];
      let art=rect(x,y,w,30,lv?'#a9a18c':'#bdb08c')+rect(x,y+30,w,4,'#6d6655');
      if(!lv) return art+series(6,i=>rect(x+12+i*28,y+34,5,26,'#7a6345'))+rect(x+54,y+4,60,20,'#f3e6c4')+pixelSign('待建泊位',x+84,y+18,'#8c3b2c',11);
      art+=containers(x+8,y+18,2+lv*2)+rect(x+118,y-6,4,38,'#e0862c')+rect(x+146,y-6,4,38,'#e0862c')+rect(x+100,y-8,66,5,'#e0862c')+rect(x+130,y-3,2,14,'#3a3a36');
      if(t) return art+series(5,i=>rect(x+20+i*30,y+58+i%2*14,16,1.5,'#c7ebe0'));
      return art+artPath(`M${x+6} ${y+66}h${w-18}l-12 24h-${w-44}Z`,'#8c2f2a')+rect(x+8,y+64,w-22,5,'#e8e0cc')+containers(x+26,y+55,3+lv)+rect(x+w-52,y+36,24,28,'#f0ead8')+rect(x+w-49,y+41,18,4,'#466a78')+rect(x+w-44,y+26,9,10,'#e0862c');
    }
    let art=rect(x,y,w,h,'#c8bd9c');
    if(!lv) return art+rect(x+48,y+28,48,22,'#f3e6c4')+rect(x+70,y+50,4,20,'#8a6a45')+pixelSign('待建',x+72,y+44,'#8c3b2c',12)+plainTree(x+20,y+h-8,leaf,.8)+plainTree(x+w-18,y+h-8,leaf,.8);
    const body={
      bond:()=>rect(x+12,y+38-lv*4,120,38+lv*4,'#d9d2bc')+rect(x+10,y+33-lv*4,124,6,'#2f5b78')+series(4,i=>rect(x+18+i*29,y+52,21,24,i<lv+1?'#7f8f96':'#a9a18c')+series(4,j=>rect(x+18+i*29,y+55+j*5,21,1,'#5a686e')))+pixelSign('保税仓',x+72,y+48-lv*4,'#2f5b78',9),
      railyard:()=>series(1+lv,j=>rect(x+4,y+76-j*17,136,1.5,'#5a5146')+rect(x+4,y+80-j*17,136,1.5,'#5a5146')+series(12,i=>rect(x+7+i*11.4,y+74-j*17,3,8,'#8a6a45')))+series(lv,j=>rect(x+10+j*14,y+62-j*17,26,12,'#3f6a4a')+rect(x+14+j*14,y+65-j*17,8,4,'#cfe6e4')+series(3,i=>rect(x+39+j*14+i*24,y+63-j*17,21,11,['#c4452f','#3a69a0','#e0ac34'][(i+j)%3]))),
      deep:()=>rect(x+6,y+26,132,50,'#2f7086')+series(8,i=>rect(x+12+(i*41)%116,y+32+(i*13)%38,11,1,'#7fc4c6'))+series(lv,i=>artPath(`M${x+22+i*42} ${y+58}h18l-3 7h-12Z`,'#c4452f')+rect(x+30+i*42,y+42,2,16,'#5a5146')+artDisc(x+31+i*42,y+41,3.5,i%2?'#4fae5a':'#e2472f')),
      yard:()=>containers(x+30,y+62,4+lv*4),
      cold:()=>series(lv,i=>rect(x+14+i*40,y+34,36,40,'#e2ebee')+rect(x+12+i*40,y+30,40,5,'#5a87a8')+rect(x+24+i*40,y+54,16,20,'#8fa9b4')+artLine(`M${x+32+i*40} ${y+39}v10m-5 -5h10`,'#5a87a8',2)),
      customs:()=>towerArt(x+34,y+42-lv*7,76,34+lv*7,'#dcd3bc','#2f5b78',7,1+lv)+rect(x+64,y+62,16,14,'#4a3a30')+rect(x+70,y+20-lv*7,2,18,'#5a5146')+rect(x+72,y+20-lv*7,14,8,'#c4452f'),
      crane:()=>series(lv,i=>rect(x+20+i*42,y+20,4,54,'#e0862c')+rect(x+44+i*42,y+20,4,54,'#e0862c')+rect(x+12+i*42,y+16,42,6,'#c96f1e')+rect(x+32+i*42,y+22,2,18,'#3a3a36')+rect(x+24+i*42,y+40,19,9,['#3a69a0','#c4452f','#4f8a4a'][i])),
      light:()=>artPath(`M${x+58} ${y+76}L${x+63} ${y+26-lv*4}h18L${x+86} ${y+76}Z`,'#f0ead8')+series(3,i=>rect(x+61,y+36+i*14,22,6,'#c4452f'))+rect(x+61,y+16-lv*4,22,11,'#ffe08a')+artPath(`M${x+58} ${y+17-lv*4}l14 -10l14 10Z`,'#8c2f2a')+artPath(`M${x+84} ${y+18-lv*4}L${x+136} ${y+6}v24Z`,'#ffe08a55'),
      club:()=>rect(x+24,y+46-lv*5,96,30+lv*5,'#5a7f94')+rect(x+20,y+42-lv*5,104,5,'#f0ead8')+series(5,i=>artDisc(x+36+i*18,y+56-lv*2,5,'#f0ead8')+artDisc(x+36+i*18,y+56-lv*2,3.5,'#ffdd83'))+rect(x+64,y+62,16,14,'#4a2c22')+pixelSign('海员俱乐部',x+72,y+38-lv*5,'#2f5b78',9)
    };
    return art+body[id]();
  }
});
function dockStatus(d){
  const lv=dockLv(d.id),t=state.port.trips[d.id];
  if(!lv) return state.level<d.level?d.level+' 级开放':'可建 · '+shortMoney(d.cost);
  return !d.berth?lv+' 级':t?SEAWAYS[t.dest].name+'线 · '+(t.risk==='storm'&&!t.ins&&state.day>=(t.start+t.until)/2?'遇风浪':'剩 '+Math.max(0,t.until-state.day)+' 天'):lv+' 级 · 等发船';
}
REGIONS.port.kit={all:()=>Object.values(DOCKS),used:()=>Object.keys(state.port.docks).length,art:'dock',paved:true,
  sign:d=>dockLv(d.id)+(state.port.trips[d.id]?'s':''),tone:d=>dockLv(d.id)?'#ffd257':'#d9c79a',
  count:()=>Object.keys(state.port.docks).length+'/'+landsOf('port').length+' 设施',
  tile:d=>({cls:dockLv(d.id)?(state.port.trips[d.id]?'build':'open'):state.level<d.level?'locked':'ready',name:d.name,status:dockStatus(d),action:'dock',key:'dock'}),
  head:g=>{ const idle=BERTHS.find(b=>dockLv(b)&&!state.port.trips[b]),out=Object.keys(state.port.trips).length;
    return kitHead(g,`<button class="btn tiny green" data-action="port-book">航运账</button>`,idle?`<b>${DOCKS[idle].name}空着</b><button class="btn tiny gold" data-action="fleet">一键配船</button>`:`<b>${out?out+' 条船在海上':'先修一号泊位'}</b><span>${g.intro}</span>`); }};
let sailDraft={cargo:'cloth',dest:'hk',ins:true};
function openDock(id,change){
  const d=DOCKS[id];
  if(!d) return;
  const p=dockPlan(id),grow=`<button class="btn ${p.lv?'cream':'green'}" data-action="dock-up" data-dock="${id}" ${p.reason?'disabled':''}>${p.reason||(p.lv?'扩到 '+(p.lv+1)+' 级 · ':'建设 · ')+money(p.cost)}</button>`;
  const head=panelHead(d.name+(p.lv?' · '+p.lv+' 级':''),'临江新港 · 资金 '+money(state.cash)),t=state.port.trips[id],a=state.port.auto[id];
  if(!d.berth||!p.lv) return openModal(head+`<div class="info-banner">${d.note}。最高 ${DOCK_MAX} 级。</div><div class="modal-actions">${grow}<button class="btn cream" data-action="port-book">航运账</button></div>`);
  const stop=a?`<p class="muted">定期航线：${CARGO[a.cargo][0]} → ${SEAWAYS[a.dest].name}，${a.ins?'投保':'不投保'}。回港后只要眼下有赚头、资金够两船，就自动再发。</p><button class="btn cream wide" data-action="sail-auto" data-dock="${id}" data-off="1">停掉定期航线</button>`:'';
  if(t) return openModal(head+`<div class="info-banner">${CARGO[t.cargo][1]} ${CARGO[t.cargo][0]}正在去${SEAWAYS[t.dest].name}，${getDate(t.until).str}前后到岸。</div>
    <div class="sum-grid"><div class="sum-cell"><span>本钱</span><b>${money(t.paid)}</b></div><div class="sum-cell"><span>按今天行情能卖</span><b>${money(Math.round(saleOf(t.load,t.cargo,t.dest,state.day)))}</b></div></div>${stop||`<button class="btn green wide" data-action="sail-auto" data-dock="${id}">回来后自动再跑这条线</button>`}`);
  Object.assign(sailDraft,change);
  if(cargoLock(sailDraft.cargo)) sailDraft.cargo='cloth';
  if(wayLock(sailDraft.dest)) sailDraft.dest='hk';
  const s=sailDraft,v=voyage(id,s),pick=(key,value,on,name,note,lock)=>`<button class="land-pick ${on?'on':''}" aria-pressed="${on}" data-action="sail-draft" data-dock="${id}" data-key="${key}" data-value="${value}" ${lock?'disabled':''}><b>${name}</b><small>${lock||note}</small></button>`;
  openModal(head+`<div class="section-title">装什么货 · 本地进价，100 为平常</div><div class="land-picks">${Object.entries(CARGO).map(([k,c])=>pick('cargo',k,s.cargo===k,c[1]+' '+c[0],'进价 '+Math.round(seaPrice(k,'home'))+' '+priceTrend(k,'home')+(cargoFirm(k)?'，自家厂 −'+Math.round(voyage(id,{...s,cargo:k}).cut*100)+'%':''),cargoLock(k))).join('')}</div>
    <div class="section-title">去哪里 · 当地卖价</div><div class="land-picks two">${Object.entries(SEAWAYS).map(([k,w])=>pick('dest',k,s.dest===k,w.name+' · '+voyage(id,{...s,dest:k}).days+' 天','卖价 '+Math.round(seaPrice(s.cargo,k))+' '+priceTrend(s.cargo,k)+'，爱买'+w.likes.map(x=>CARGO[x][0]).join('、'),wayLock(k))).join('')}</div>
    <div class="section-title">保险</div><div class="land-picks two">${pick('ins',1,s.ins,'投保','多付货值 2%，遇风浪不亏货')}${pick('ins',0,!s.ins,'不投保','遇风浪由你拿主意')}</div>
    <div class="sum-grid"><div class="sum-cell"><span>本钱</span><b>${money(v.cost)}</b></div><div class="sum-cell"><span>按今天行情赚</span><b class="${v.profit<0?'neg':'pos'}">${signed(v.profit)}</b></div>
      <div class="sum-cell"><span>平均每月</span><b>${signed(Math.round(v.profit/v.days*30))}</b></div><div class="sum-cell"><span>风浪 / 查验</span><b>${v.storm}% / ${v.check}%</b></div></div>
    ${v.own?`<div class="info-banner">🏭 ${FIRMS[v.own].name}出货：到岸后 60 天分红 +${exportRate()}%，份额 +${EXPORT_SHARE}${SEAWAYS[s.dest].need?'，捎回 '+money(round50(v.load*GEAR_RATE))+' 的设备':''}。</div>`:''}
    <p class="muted">卖价按到岸那天算，可能比今天高，也可能更低。</p>
    <div class="modal-actions"><button class="btn green" data-action="sail" data-dock="${id}" data-cost="${v.cost}" ${v.reason?'disabled':''}>${v.reason||'发船 · '+money(v.cost)}</button><button class="btn teal" data-action="sail" data-dock="${id}" data-cost="${v.cost}" data-auto="1" ${v.reason?'disabled':''}>发船并设为定期</button>${grow}</div>${stop}`);
}
function openPortBook(){
  const z=state.port;
  openModal(panelHead('航运账','跑过 '+z.count+' 船 · 资金 '+money(state.cash))+`<div class="sum-grid"><div class="sum-cell"><span>累计投入（含货款）</span><b>${money(z.spent)}</b></div><div class="sum-cell"><span>累计卖货</span><b>${money(z.earned)}</b></div>
    <div class="sum-cell"><span>本月净进账</span><b>${signed(Math.round(z.month))}</b></div><div class="sum-cell"><span>上月净进账</span><b>${signed(z.last)}</b></div></div>
    <div class="section-title">泊位</div>${BERTHS.map(b=>`<button class="store-line" data-action="dock" data-dock="${b}"><b>${DOCKS[b].name}</b><span>${dockStatus(DOCKS[b])}${z.auto[b]?' · 定期':''} ›</span></button>`).join('')}
    <div class="section-title">行情 · 100 为平常</div><div class="table-scroll"><table class="month-table"><thead><tr><th>货</th><th>本地进价</th>${Object.values(SEAWAYS).map(w=>`<th>${w.name}</th>`).join('')}</tr></thead><tbody>${Object.entries(CARGO).map(([k,c])=>`<tr><td>${c[0]}</td>${['home',...Object.keys(SEAWAYS)].map(p=>`<td>${Math.round(seaPrice(k,p))} ${priceTrend(k,p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="modal-actions"><button class="btn green" data-action="fleet">一键配船</button><button class="btn cream" data-action="region" data-region="port">去临江新港</button><button class="btn cream" data-action="holdings">投资总览</button></div>`);
}
