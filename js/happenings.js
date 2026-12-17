'use strict';

/* 每条街有自己的街坊插曲。挑选与结算均按事发地，玩家看哪张地图不影响抽取。 */
const SCENES_BY_STREET = {
  chalk:{street:'wutong',host:'director',title:'黑板报空出了一角',line:'居委会的黑板报要换新。刷一墙招工启事，还是画张老街吃喝地图？',
    plans:[['招聘信息栏','trade tech',.32,35],['粉笔美食图','eat',.45,21]]},
  antenna:{street:'wutong',host:'radio',title:'屋顶上的鱼骨天线',line:'邻居们在屋顶转天线，楼下有人喊“有雪花，再往左！”今晚的球赛怕是挤不下了。',
    plans:[['搬台彩电到店外','play eat',.48,16],['卖瓜子汽水','retail',.32,28]]},
  parcel:{street:'station',host:'master',title:'一麻袋南方样品',line:'站务室接到一批南边来的喇叭裤和电子表，托运人想找小店寄卖。车上还有一批没订餐的旅客。',
    plans:[['开样品寄卖架','retail trade',.28,40],['派人上车卖盒饭','eat',.56,20]]},
  redEye:{street:'station',host:'supplier',title:'凌晨两点的加班车',line:'绿皮车今天晚点了，广场上全是抱着包打盹的人。旅馆还有几张空床，公话亭外排起了队。',
    plans:[['举牌接旅客','service',.42,25],['多拉几条公话线','tech retail',.24,45]]},
  bonus:{street:'mill',host:'foreman',title:'劳保券盖了红章',line:'厂里的劳保券发下来了，背面还缺合作门店的章。工人最想换肥皂毛巾，也有人想换饭票。',
    plans:[['开日用品兑换柜','retail',.37,32],['换夜班饭票','eat',.25,45]]},
  cable:{street:'mill',host:'reporter',title:'厂区装有线电视',line:'家属楼里贴了通知，一家一根白色同轴线。有人准备修旧电视，也有人惦记看露天电影的最后一晚。',
    plans:[['上门接线修电视','trade tech',.48,25],['承包工人俱乐部','play',.34,38]]},
  flood:{street:'wharf',host:'captain',title:'靠岸的露天舞台',line:'一条平底船靠在码头，船舷系着彩灯。船工想卖点小吃，歌手还缺一套好音箱。',
    plans:[['用汽水瓶换小吃','eat retail',.32,30],['借出双卡音响','play',.55,18]]},
  postcard:{street:'wharf',host:'chair',title:'盖个轮渡纪念戳',line:'一群背相机的年轻人想在船票背面盖章。趁暑气没散，拉上沿江路的店家做本集戳册。',
    plans:[['影楼拍纪念照','trade',.43,26],['做张联程船票','service',.29,40]]},
  neon:{street:'plaza',host:'mayor',title:'广场第一块霓虹灯',line:'工人抬来几根彩色灯管。有人想挂在商场门口，也有人想让舞台先亮起来。',
    plans:[['点亮夜间商场','retail tech',.35,32],['照亮露天舞台','play eat',.27,42]]},
  fax:{street:'plaza',host:'chair',title:'传真机响了一整夜',line:'订货会的传真纸卷快用光了，参展商的名片散了一桌。先保住商务客的订单，还是接住散场的人流？',
    plans:[['加开商务专柜','tech service',.33,28],['发放散场餐券','eat',.5,21]]}
};
function availableScenes(){
  return Object.keys(SCENES_BY_STREET).filter(key=>{
    const e=SCENES_BY_STREET[key];
    return key!==state.flags.lastScene && streetShops(e.street).some(s=>e.plans.some(([,groups])=>groups.split(' ').includes(bizOf(s).sector)));
  });
}
function scenePlan(key,k){
  const e=SCENES_BY_STREET[key];
  const [name,groups,bonus,days]=e.plans[k];
  const businesses=Object.values(BIZ).filter(b=>groups.split(' ').includes(b.sector)).map(b=>b.id);
  const shops=streetShops(e.street).filter(s=>businesses.includes(s.bizId));
  const daily=shops.reduce((n,s)=>n+predictedDaily(s),0);
  const cost=round50(Math.max(200,daily*bonus*days*.22)*(state.npcs[e.host].favor>=50 ? .65:1));
  const names=groups.split(' ').map(g=>SECTORS[g].name).join('、');
  const label=STREETS[e.street].name+' · '+name+' · '+names+' +'+Math.round(bonus*100)+'%';
  const note=names+'流水 +'+Math.round(bonus*100)+'% 持续 '+days+' 天 · 当前匹配 '+shops.length+' 家';
  return {name,label,note,cost,businesses,days,bonus};
}
function presentScene(key){
  const scene=SCENES_BY_STREET[key];
  if(!scene) return;
  const choices=scene.plans.map((_,i)=>{
    const p=scenePlan(key,i);
    return {choice:'plan'+i,label:p.name+'（−'+money(p.cost)+'）',note:p.note+' · 好感 +8',disabled:state.cash<p.cost};
  });
  choices.push({choice:'pass',label:'先忙自己的生意',note:'不花钱，保留现有经营安排'});
  presentEvent({id:'local',scene:key,icon:portrait(scene.host),kicker:STREETS[scene.street].name+' · '+PEOPLE[scene.host].name+'来电',
    title:scene.title,body:scene.line,choices});
}
function settleScene(key,choice){
  const scene=SCENES_BY_STREET[key];
  state.flags.lastScene=key;
  if(choice==='pass'){
    logEvent('街坊',scene.title+' · 回绝了'+PEOPLE[scene.host].name+'的提议。');
    return;
  }
  const p=scenePlan(key,Number(choice.slice(-1)));
  const npc=state.npcs[scene.host];
  state.cash-=p.cost;
  npc.favor=Math.min(100,npc.favor+8);
  state.effects.push({street:scene.street,label:p.label,biz:p.businesses,mult:1+p.bonus,untilDay:state.day+p.days});
  logEvent('街坊',p.label+'，持续 '+p.days+' 天，花费 '+money(p.cost)+'。');
  toast(p.label,'ok');
}

// 扩建区经营事故。影响只落在事发街和指定行业，所有选项都会在到期后解除。
const DISTRICT_INCIDENTS = {
  books:{street:'wutong',title:'阅览室漏雨',text:'连夜下雨，少年阅览室的书架蒙上塑料布，南巷上的孩子都不出门了。要合资补屋顶，还是借街坊的棚子先营业？',groups:['retail','play'],slot:'Y',full:850,partial:300,days:8,drop:.22},
  diversion:{street:'station',title:'站前临时封路',text:'早班车抵站，站前路却在挖排水管。可以安排带路车，也可以先搭一块木牌，把客人往能通行的巷口引。',groups:['eat','service'],slot:'Y',full:1600,partial:500,days:9,drop:.25},
  outage:{street:'mill',title:'车间轮流停电',text:'机修车间和门面都要轮流限电。租一台发电机能保住机器，也能先改用手工接件。',groups:['trade','tech'],slot:'X',full:3000,partial:950,days:8,drop:.30},
  highwater:{street:'wharf',title:'江水漫过台阶',text:'江堤边的摊桌得挪走，游客却已经到了。租车把摊搬到高处，或先让半条夜市转到内街。',groups:['eat','play'],slot:'Y',full:4400,partial:1300,days:7,drop:.32},
  power:{street:'plaza',title:'礼堂跳闸',text:'展商在等传真，礼堂里又有夜场。可以连夜请电工换开关，也可以和周边店分时用电。',groups:['tech','play','service'],slot:'X',full:6200,partial:1900,days:10,drop:.26},
  practice:{street:'academy',title:'实训周临时停课',text:'实训课改了地点，课间客流绕到北门。可安排临时摊点，或等学生回来。',groups:['trade','retail'],slot:'X',full:2100,partial:650,days:8,drop:.22},
  movein:{street:'west',title:'乔迁车堵在巷口',text:'搬家车辆挤住集市入口，送货只能从小巷绕行。可派人引导，也可暂时改约送货。',groups:['retail','service'],slot:'Y',full:4800,partial:1450,days:9,drop:.25}
};
function availableCrises(){
  return Object.keys(DISTRICT_INCIDENTS).filter(key=>{
    const e=DISTRICT_INCIDENTS[key];
    return state.flags.lastCrisis!==key && state.streets[e.street]?.expanded &&
      streetShops(e.street).some(s=>e.groups.includes(bizOf(s).sector));
  });
}
function crisisPlan(key,choice){
  const e=Object.hasOwn(DISTRICT_INCIDENTS,key)?DISTRICT_INCIDENTS[key]:null;
  if(!e || !state.streets[e.street]?.expanded || !['repair','adapt','wait'].includes(choice)) return null;
  const level=facilityLevel(e.street,e.slot);
  const fee=choice==='wait'?0:round50((choice==='repair'?e.full:e.partial)*(1-.12*level));
  const days=choice==='repair'?0:Math.max(2,e.days-(choice==='adapt'?3:0)-level);
  const loss=choice==='repair'?0:Math.round(e.drop*100*(choice==='adapt'?.48:1)*(1-.08*level));
  return {e,fee,days,loss,names:e.groups.map(g=>SECTORS[g].name).join('、'),
    biz:Object.values(BIZ).filter(b=>e.groups.includes(b.sector)).map(b=>b.id)};
}
function presentCrisis(key){
  if(!crisisPlan(key,'wait')) return;
  const choices=[['repair','出钱尽快恢复'],['adapt','采用临时方案'],['wait','先等街区恢复']].map(([choice,label])=>{
    const p=crisisPlan(key,choice);
    return {choice,label:label+(p.fee?' · '+money(p.fee):' · 免费'),disabled:state.cash<p.fee&&p.fee>0,
      note:p.days?p.names+'流水 −'+p.loss+'%，持续 '+p.days+' 天':'事发街道本次不减流水'};
  });
  const e=DISTRICT_INCIDENTS[key];
  presentEvent({id:'district-crisis',scene:key,icon:'🚧',kicker:STREETS[e.street].name+' · 扩建区突发事件',
    title:e.title,body:e.text,choices});
}
function settleCrisis(key,choice){
  const p=crisisPlan(key,choice);
  if(!p || (p.fee>0 && state.cash<p.fee)) return false;
  state.flags.lastCrisis=key;
  state.cash-=p.fee;
  const label=STREETS[p.e.street].name+' · '+p.e.title;
  if(p.days) state.effects.push({street:p.e.street,biz:p.biz,label,mult:1-p.loss/100,untilDay:state.day+p.days});
  logEvent('突发',label+'：'+(p.fee?'支出 '+money(p.fee)+'；':'')+
    (p.days?p.names+'流水 −'+p.loss+'%，'+p.days+' 天后恢复。':'及时恢复营业，无后续减收。'));
  return true;
}
