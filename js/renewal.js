'use strict';

// 年份控制图纸上市。旧图纸一直保留，每栋楼每年第一次动工享受优惠。
const FACADES={
  original:{year:1992,name:'原装街景',brief:'旧街原貌',rate:0,trim:'#86593c',wall:'#eac68f',light:'#fff1b1'},
  brick:{year:1992,name:'红砖青瓦',brief:'全天',rate:5,trim:'#95422f',wall:'#d78b5f',light:'#ffdf8a'},
  jade:{year:1992,name:'绿棚白瓷',brief:'工作日',rate:8,when:d=>!isWeekend(d),trim:'#106956',wall:'#f9efd8',light:'#d5f3c6'},
  stripe:{year:1993,name:'海魂雨篷',brief:'逢 5、10 日',rate:32,when:d=>getDate(d).day%5===0,trim:'#23598c',wall:'#c0dadb',light:'#fff9cd'},
  lightbox:{year:1994,name:'港风灯箱',brief:'休息日',rate:26,when:d=>isWeekend(d),trim:'#a02c51',wall:'#f5be96',light:'#fff097'},
  arcade:{year:1995,name:'南洋骑楼',brief:'5 至 9 月',rate:15,when:d=>[5,6,7,8,9].includes(getDate(d).month),trim:'#17677c',wall:'#f2d999',light:'#faf6da'},
  alloy:{year:1996,name:'银灰铝窗',brief:'10 至 4 月',rate:11,when:d=>![5,6,7,8,9].includes(getDate(d).month),trim:'#4e6271',wall:'#d7e4df',light:'#f4fbff'},
  neon:{year:1997,name:'霓虹夜市',brief:'每月 15 至 21 日',rate:30,when:d=>getDate(d).day>=15 && getDate(d).day<=21,trim:'#292850',wall:'#52487d',light:'#ff7fbe'},
  glass:{year:1998,name:'蓝玻新城',brief:'每月前 10 天',rate:20,when:d=>getDate(d).day<=10,trim:'#125580',wall:'#61b5cb',light:'#d6f9ff'},
  vcd:{year:1999,name:'流金唱片',brief:'每月后 10 天',rate:20,when:d=>getDate(d).day>20,trim:'#803a36',wall:'#e8a14b',light:'#fff5bd'},
  arch:{year:2000,name:'千禧圆顶',brief:'每月 1、11、21 日',rate:68,when:d=>d%10===0,trim:'#604485',wall:'#aaa1d1',light:'#ffefbc'}
};
const facadeKeys=Object.keys(FACADES);
function facadeAvailable(key,day=state.day){
  return typeof key==='string' && Object.hasOwn(FACADES,key) && FACADES[key].year<=getDate(day).year;
}
function readFacade(raw,day,building=null){
  if(!raw || (building && raw.building!==building) || !Number.isInteger(raw.day) || raw.day<0 ||
     raw.day>day || !facadeAvailable(raw.style,raw.day)) return null;
  return {style:raw.style,day:raw.day,paid:Math.max(0,numberOr(raw.paid)),building};
}
function facadeRate(key,day){
  const f=FACADES[key];
  return f && (!f.when || f.when(day))?f.rate:0;
}
function publicStyle(id,slot,key=slotBuilding(id,slot),looks=state.streets[id]?.looks){
  const item=looks?.[slot];
  return item?.building===key?item.style:'original';
}
function storeStyle(s){return s.facade?.style||'original';}
function matchingFacade(s,buildings=shopBuildings(s),looks=state.streets[shopStreet(s)].looks){
  const style=storeStyle(s),slot=DOOR_SLOT[s.doorId];
  return !!slot && style!=='original' && style===publicStyle(shopStreet(s),slot,adjacentBuildingId(s.doorId,buildings),looks);
}
function patrolChance(id,slot,day=state.day,looks=state.streets[id].looks){
  return Math.min(98,40+10*facilityLevel(id,slot,'police')+facadeRate(publicStyle(id,slot,'police',looks),day));
}
function renewalTarget(id,target){
  if(!Object.hasOwn(state.streets,id)) return null;
  const slot=String(target);
  if(Object.hasOwn(streetLayout(id).slots,slot)){
    const key=slotBuilding(id,slot);
    if(!key) return null;
    return {id,slot,key,record:state.streets[id].looks[slot],name:buildingName(id,slot)};
  }
  const shop=findShop(Number(target));
  if(!shop || shopStreet(shop)!==id) return null;
  return {id,slot,shop,record:shop.facade,name:doorById(shop.doorId).name+' · '+bizOf(shop).name};
}
function streetTargets(id=activeStreet()){
  if(!Object.hasOwn(state.streets,id)) return [];
  return [...Object.keys(streetLayout(id).slots),...streetShops(id).map(s=>s.id)].map(k=>renewalTarget(id,k)).filter(Boolean);
}
function renewalPlan(t,style){
  if(!t || !Object.hasOwn(FACADES,style)) return null;
  const {shop,id,key,record}=t, f=FACADES[style];
  const subsidy=!record || getDate(record.day).year<getDate(state.day).year;
  const base=shop?600+bizOf(shop).build*.36:(1000+BUILDINGS[key].bpros*52)*STREETS[id].rent;
  const cost=round50(base*(style==='original'?.35:1+(f.year-1992)*.15)*(subsidy?.75:1));
  const reason=!facadeAvailable(style)?f.year+' 年推出':(record?.style||'original')===style?'正在使用':cost>state.cash?'资金不足':'';
  const facade={style,day:state.day,paid:cost,building:key||null};
  return {t,style,cost,subsidy,reason,facade};
}
function setFacade(p){
  if(p.t.shop) p.t.shop.facade=p.facade;
  else state.streets[p.t.id].looks[p.t.slot]=p.facade;
}
function renovate(id,slot,style){
  const p=renewalPlan(renewalTarget(id,slot),style);
  if(!p || p.reason) return false;
  state.cash-=p.cost;
  setFacade(p);
  logEvent('翻新',STREETS[id].name+p.t.name+'换上「'+FACADES[style].name+'」，花费 '+money(p.cost)+'。');
  return true;
}
const RENEW_GROUPS={plain:'原装建筑',public:'固定建筑',shops:'自家店铺',all:'整条街'};
function renewalBatch(id,group,style){
  if(!Object.hasOwn(RENEW_GROUPS,group) || !facadeAvailable(style)) return null;
  const plans=streetTargets(id).filter(t=>{
    if(group==='plain') return !t.record || t.record.style==='original';
    if(group==='public') return !!t.key;
    if(group==='shops') return !!t.shop;
    return true;
  }).filter(t=>(t.record?.style||'original')!==style).map(t=>renewalPlan(t,style));
  const cost=plans.reduce((total,p)=>total+p.cost,0);
  return {plans,cost,reason:!plans.length?'没有需要翻新的建筑':cost>state.cash?'资金不足':''};
}
function renovateGroup(id,group,style,price){
  const p=renewalBatch(id,group,style);
  if(!p || p.reason || p.cost!==price) return false;
  for(const plan of p.plans) setFacade(plan);
  state.cash-=p.cost;
  logEvent('翻新',STREETS[id].name+'有 '+p.plans.length+' 处换上「'+FACADES[style].name+'」，总计 '+money(p.cost)+'。');
  return true;
}

// 同时试算公共建筑客流、紧邻店联动和店面收入，预览始终不修改实际街景。
function renewalEstimate(id,plans){ return frozen(()=>renewalEstimateNow(id,plans)); }
function renewalEstimateNow(id,plans){
  const looks={...state.streets[id].looks},updates=new Map(),sites=new Set();
  for(const p of plans){
    if(p.t.shop) updates.set(p.t.shop.id,p.facade);
    else {looks[p.t.slot]=p.facade;sites.add(p.t.slot);}
  }
  let profit=0,matches=0;
  for(const s of streetShops(id)){
    if(updates.size===plans.length && !updates.has(s.id)) continue;
    const projected=updates.has(s.id)?{...s,facade:updates.get(s.id)}:s;
    const affected=updates.has(s.id)||sites.has(DOOR_SLOT[s.doorId]);
    if(affected && matchingFacade(projected,shopBuildings(s),looks)) matches++;
    profit+=forecast(projected,looks).profit-forecast(s).profit;
  }
  return {profit,matches,looks};
}

// 城南晚报的年度评选。一年只刊登一条街，达标即可交稿，也可以多经营一阵冲金牌。
const STREET_THEMES=[
  ['街坊便民周','旧木窗一推，卖豆浆的和修鞋的就能打声招呼。','经营零售或餐饮店',s=>['retail','eat'].includes(bizOf(s).sector)],
  ['有事请留言','公用电话旁的小本子，今天又添了两页号码。','经营传呼、报刊或文印生意',s=>['pager','baokanting','print','copyfax'].includes(s.bizId)],
  ['金曲点播台','谁家双卡机空着？晚报听众把点歌单送来了。','怀旧专线至少 3 级',s=>hasMode(s,'retro')>=3],
  ['双休好去处','头一个空出来的周六，街边的冰鞋全租光了。','周末或观光专线至少 3 级',s=>hasMode(s,'weekend')>=3||hasMode(s,'tour')>=3],
  ['师傅带徒弟','年轻人抱着机箱上门，老师傅让他先认插口。','手艺或科技店设备达到 4 级',s=>['trade','tech'].includes(bizOf(s).sector)&&s.equip>=4],
  ['不夜城留影','彩灯映在水洼里，影楼师傅催着最后一对新人靠拢。','文娱或摄影店硬装达到 4 级',s=>(bizOf(s).sector==='play'||['wedding','photo'].includes(s.bizId))&&s.hard>=4],
  ['第一次触网','电话线占了一晚上，机房门口还排着人。','经营配齐专业岗位的小网吧或电脑行',s=>['netbar','pc'].includes(s.bizId)&&staffInfo(s).full&&staffInfo(s).specialOk],
  ['从磁带到光碟','老歌还是那首歌，播放键旁多了出仓键。','同店怀旧和数码专线均达到 5 级',s=>hasMode(s,'digital')>=5&&hasMode(s,'retro')>=5],
  ['世纪第一街','老匾没舍得摘，新楼顶上先装了一座钟。','一家店硬装、设备、双线全部升满',s=>s.hard===HARD.length-1&&s.equip===EQUIP.length-1&&dualMaster(s)]
];
function yearTheme(year){return STREET_THEMES[(year-1992)%STREET_THEMES.length];}
function streetContest(id=activeStreet()){ return frozen(()=>streetContestNow(id)); }
function streetContestNow(id){
  const year=getDate(state.day).year,theme=yearTheme(year),shops=streetShops(id);
  const current=streetTargets(id).filter(t=>t.record && t.record.style!=='original' && getDate(t.record.day).year===year);
  const fixed=current.filter(t=>t.key),stores=current.filter(t=>t.shop);
  const matched=shops.filter(s=>matchingFacade(s));
  const needs=year===1992?1:year<=1995?2:3;
  const silver=[
    ['今年翻新固定建筑',fixed.length,1],['今年翻新自家店铺',stores.length,needs],
    ['店铺与紧邻建筑同款',matched.length,1]
  ];
  const gold=[
    [theme[2],shops.filter(theme[3]).length,1],
    ['前店、后场都已改装',shops.filter(s=>s.fitouts?.every(item=>item.active>=0)).length,needs],
    year===1992?['专线达到 5 级的招牌店',shops.filter(isFlagship).length,1]:
      ['双线满级的店铺',shops.filter(dualMaster).length,year<=1995?1:2]
  ];
  if(year>=1996) gold.push(['本街升为地标的固定建筑',Object.values(state.streets[id].facilities).filter(f=>f.level===3).length,1]);
  if(year>2000){
    const spotlight=STREET_IDS[(year-2001)%STREET_IDS.length];
    gold.push(['本届主场 · '+STREETS[spotlight].name,Number(id===spotlight),1],
      ['同街不同风格的店铺',new Set(shops.map(storeStyle).filter(k=>k!=='original')).size,4]);
  }
  const done=rows=>rows.every(([,now,need])=>now>=need);
  const grade=done(silver)?(done(gold)?2:1):0;
  const prize=round50((4500+Math.min(8,year-1992)*1500)*STREETS[id].rent*(grade===2?3:1));
  return {id,year,theme,silver,gold,grade,prize,rate:grade===2?18:9,record:state.awards[year],
    subject:matched[0],left:(year-1992)*360+300-state.day};
}
function enterContest(id,year,grade,reward){
  if(!Object.hasOwn(state.streets,id) || !['cash','press'].includes(reward)) return false;
  const p=streetContest(id);
  if(p.record || p.year!==year || !p.grade || p.grade!==grade) return false;
  const s=p.subject,building=adjacentBuildingId(s.doorId);
  state.awards[year]={day:state.day,street:id,reward,grade,style:storeStyle(s),biz:s.bizId,building,shops:streetShops(id).length};
  if(reward==='cash') state.cash+=p.prize;
  else state.effects.push({label:year+' 街景头版 · '+STREETS[id].name,street:id,mult:1+p.rate/100,untilDay:state.day+90});
  logEvent('评选',year+' 年「'+p.theme[0]+'」'+STREETS[id].name+'获得'+(p.grade===2?'金牌':'银牌')+
    (reward==='cash'?'，领取奖金 '+money(p.prize):'，头版推荐 90 天，流水 +'+p.rate+'%')+'。');
  return true;
}
function readAwards(s){
  const awards={};
  for(const [y,a] of Object.entries(s.awards||{})){
    if(!a || !Number.isInteger(a.day) || a.day<0 || a.day>s.day || String(getDate(a.day).year)!==y ||
      ![1,2].includes(a.grade) || !Object.hasOwn(s.streets,a.street) || !['cash','press'].includes(a.reward) ||
      !facadeAvailable(a.style,a.day) || a.style==='original' || !Object.hasOwn(BIZ,a.biz) || !Object.hasOwn(BUILDINGS,a.building)) continue;
    awards[y]={day:a.day,grade:a.grade,street:a.street,reward:a.reward,style:a.style,biz:a.biz,building:a.building,shops:bounded(a.shops,1,CITY_DOOR_COUNT)};
  }
  return awards;
}
function annualNews(year){
  const styles=facadeKeys.filter(key=>FACADES[key].year===year).map(key=>FACADES[key].name);
  return (styles.length?'新图纸「'+styles.join('、')+'」 · ':'')+'街景评选「'+yearTheme(year)[0]+'」';
}

// 12 月 30 日仅在可以领奖时停一次，继续推进即可跨年。
function contestDeadline(){
  if(state.day%360!==299 || state.awards[getDate(state.day).year]) return null;
  let best=null;
  for(const id of [activeStreet(),...streetKeys().filter(k=>k!==activeStreet())]){
    const p=streetContest(id);
    if(p.grade && p.grade>(best?.grade||0)) best=p;
  }
  return best;
}
