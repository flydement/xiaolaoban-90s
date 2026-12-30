'use strict';

/* 固定建筑的变迁：传闻公示 → 拿主意 → 施工 → 落成。
   梧桐街的学校沿用第一版的时间表（flags、plot、buildingIds），其余 13 处走这里的通用流程。
   每处三条路：0 照市里的方案，1 自己牵头改成别的，2 出钱把原来的留下。 */
const SITE_NOTICE=30, SITE_GAP=12, SITE_FAVOR=[0,30,45], SITE_KEPT_FLOW=.15, SITE_LEAD_FAME=25, SITE_THANKS=180;
const SITES={
  wutong:{
    B:{at:MOVE_DAY+OFFICE_DELAY+45,who:'landlord',title:'老巷要拆了？',
      line:'居委会的黑板上贴出了旧城改造的告示，小区这几栋筒子楼都在红线里。钱阿婆把告示从头念到尾，又念了一遍。',
      plans:[{to:'estate',days:60,pitch:'拆掉筒子楼，盖六层带电梯井的商品房，回迁一半住户。',end:'搬回来的老街坊提着煤球炉，找不到该往哪儿放。新来的住户在楼下问，哪家面馆开得早。'},
        {to:'mall',days:70,pitch:'拉上几位掌柜入股，沿街建一座购物中心，回迁户住后排。',end:'剪彩那天自动扶梯坏了一回，全街的人还是排着队上去下来，坐了三趟。'}],
      keep:{pitch:'出钱修屋顶、通下水，把老巷留下来。',end:'钱阿婆把修好的门牌擦了又擦。报社来拍照，标题叫《拆不掉的一条巷》。'}}
  },
  station:{
    B:{at:40,who:'master',title:'客运站不够停了',
      line:'十来辆长途车挤在一个院子里，倒车全靠喊。杜站长说，铁路和公路想合用一个候车大厅。',
      plans:[{to:'terminal',days:45,pitch:'铁路公路合建客运枢纽，八个发车口，候车厅装吊扇。',end:'头一班车六点整开出。广播里报站名，报到第三遍才有人听清。'},
        {to:'logistics',days:40,pitch:'客车迁出去，院子改成零担货运配送中心。',end:'铁皮棚下堆满了编织袋，写着各地的收货人。搬运工说，这儿的箱子去过的地方比我多。'}],
      keep:{pitch:'添两座雨棚，重画停车线，原地凑合得更像样。',end:'雨棚搭好那天正下雨，司机们摇下车窗，难得没人按喇叭。'}},
    D:{at:130,who:'supplier',title:'露天摊要进楼',
      line:'集贸市场的塑料棚一到雨天就兜水。何大勇听工商所的人说，要把露天摊全收进一栋楼里去。',
      plans:[{to:'bazaar',days:50,pitch:'盖三层小商品城，一户一个卷闸门。',end:'两百个卷闸门同一个早上拉开，那声音像打雷。'},
        {to:'mall',days:60,pitch:'招商引资，改成带专柜的购物中心。',end:'卖袜子的老张站在一楼看了半天玻璃柜，转身去三楼租了个小格子。'}],
      keep:{pitch:'换新棚顶、铺水泥地，还让菜农进得来。',end:'水泥地上还留着头一天踩出的脚印。菜农说，明年认得出是自己的。'}}
  },
  mill:{
    B:{at:45,who:'reporter',title:'龙门吊停了三天',
      line:'货运场的龙门吊三天没响。陈见海拍了张空场子的照片，编辑问他，这地方往后做什么用。',
      plans:[{to:'logistics',days:45,pitch:'并入新成立的配货公司，建库房、装电话总机。',end:'配货单一张张贴上黑板，司机们端着搪瓷缸子抢单，比球赛热闹。'},
        {to:'estate',days:60,pitch:'地皮置换，盖厂里双职工盼了八年的宿舍楼。',end:'分房名单贴出来那晚，整条建设路的灯都没熄。'}],
      keep:{pitch:'凑钱大修吊车，保住铁路专用线。',end:'龙门吊又响了，声音还是那么难听。街坊说，听着踏实。'}},
    A:{at:140,who:'foreman',title:'纺织厂的明天',
      line:'织机响了三十年，仓库里的布却越堆越高。高厂长把门关上说，局里给了三个方案，厂子怎么走，要听听街上人的意见。',
      plans:[{to:'estate',days:70,pitch:'厂区迁往开发区，旧址盖住宅小区，工人优先买房。',end:'烟囱留了一根，立在小区花园中间。夜里换班的铃声没有了，好些人反而睡不着。'},
        {to:'bazaar',days:50,pitch:'厂房隔成档口，办服装批发城，织女当老板娘。',end:'原来的挡车工一人守一个档口，嗓门都是在车间里练出来的。'}],
      keep:{pitch:'垫钱进新织机，转产工装和床品，厂子不搬。',end:'头一批新床单出厂，高厂长留了一条没舍得用，叠在办公室的铁柜里。'}}
  },
  wharf:{
    C:{at:45,who:'chair',title:'舞池上的新图纸',
      line:'露天舞池一下雨就散场。董会长拿来一卷图纸，说江边该有个下雨天也能去的地方。',
      plans:[{to:'stadium',days:50,pitch:'建工人文化宫，楼下球场，楼上舞厅和放映室。',end:'开馆第一场是工会拔河赛，绳子断了，两边一起坐在地上笑。'},
        {to:'mall',days:60,pitch:'临江盖购物中心，顶楼做旋转餐厅。',end:'旋转餐厅转一圈要四十分钟，点一杯汽水能看两遍江。'}],
      keep:{pitch:'给舞池搭个透明顶棚，彩灯全换新的。',end:'第一个雨夜没有散场。雨点打在顶棚上，正好踩在三步的拍子里。'}},
    A:{at:140,who:'captain',title:'江上要架桥',
      line:'测量队在江边插了一排小红旗。江船长数了三遍，说桥墩的位置，正好是轮渡开了二十年的航线。',
      plans:[{to:'bridge',days:70,pitch:'建过江大桥，轮渡停航，码头改成桥头广场。',end:'通车那天全城的人都走上了桥。江船长走在最后，到江心的时候停了一会儿。'},
        {to:'terminal',days:45,pitch:'桥往下游挪，码头扩建成水陆联运客运站。',end:'候船室和候车室只隔一道门，总有人坐错了边，干脆就换条路回家。'}],
      keep:{pitch:'保留轮渡，改成夜游船，桥修到上游去。',end:'汽笛照旧六点响第一声。买票的人里，一半只是想再坐一次。'}}
  },
  plaza:{
    A:{at:45,who:'mayor',title:'写字楼要换招牌',
      line:'电信局看中了百花大道的写字楼，想装程控交换机。许市长说，全城的电话要升到七位数，总得有栋像样的楼。',
      plans:[{to:'telecom',days:50,pitch:'建电信大楼，营业厅朝街，楼顶立微波塔。',end:'放号那天队伍绕了大楼一圈。有人只为要一个好记的号码，站了整夜。'},
        {to:'mall',days:60,pitch:'办公搬走，沿街改成购物中心。',end:'橱窗里的假人穿着今年的新款，保洁阿姨说，这姑娘怎么从来不眨眼。'}],
      keep:{pitch:'整修外立面，留住楼里的老租户。',end:'电梯换了新的。老租户们还是走楼梯，说走惯了。'}},
    B:{at:140,who:'mayor',title:'喷泉底下还有一层',
      line:'百花广场的喷泉管子锈了。规划局提出，与其修，不如往地下再挖一层。',
      plans:[{to:'mall',days:70,pitch:'地下建商场，地面重铺，喷泉改成玻璃天窗。',end:'孩子们趴在天窗上往下看，底下吃刨冰的人抬头冲他们挥手。'},
        {to:'stadium',days:60,pitch:'一半改成体育馆，留一半给早上打拳的人。',end:'第一场篮球赛停了两回电。黑灯的时候，全场的人一起数数。'}],
      keep:{pitch:'换水管、修灯组，喷泉一个音符也不少。',end:'喷泉重新开了。放的还是那首曲子，跳得比从前高半米。'}}
  },
  academy:{
    C:{at:45,who:'dean',title:'车间腾给谁',
      line:'实训车间的旧车床要报废了。罗主任说，学校想跟着时代走，学生们想学的已经不是车钳铣。',
      plans:[{to:'telecom',days:45,pitch:'与电信局共建通信实训楼，楼下是营业厅。',end:'学生们轮流守营业厅，头一个月就把全街的电话都修了一遍。'},
        {to:'logistics',days:40,pitch:'改成汽车运输班的实训场，兼做零担配送。',end:'教练车后头跟着送货车，全南街的人都学会了听倒车。'}],
      keep:{pitch:'捐一批新机床，让老师傅继续带徒弟。',end:'新机床开了第一刀。老师傅把铁屑捡起来看了看，点点头，什么也没说。'}},
    A:{at:140,who:'dean',title:'师范要升格',
      line:'省里的文件下来了，师范学院有机会升本科。地方不够，罗主任拿着图纸在操场上走了一下午。',
      plans:[{to:'campus',days:60,pitch:'合并周边地块建新校区，教学楼加到八层。',end:'新校牌挂上去的时候，看门的大爷让人往左挪了三回，说这回要挂一百年。'},
        {to:'stadium',days:55,pitch:'教学区迁走，操场改成向街坊开放的体育馆。',end:'下了课的学生和下了班的工人抢同一块场地，最后并成了一队。'}],
      keep:{pitch:'修旧如旧，加固老教学楼，保留梧桐操场。',end:'加固的钢架刷成了砖红色。毕业多年的人回来，愣是没看出哪里动过。'}}
  },
  west:{
    C:{at:45,who:'developer',title:'公交总站往哪儿摆',
      line:'新城的人越住越多，早班车挤得关不上门。梁经理说，要么把车站做大，要么让出地来做别的。',
      plans:[{to:'terminal',days:45,pitch:'建综合客运枢纽，市内公交和长途车一站换乘。',end:'头班车满员开出。司机从后视镜里看了一眼，说这才像个城。'},
        {to:'logistics',days:40,pitch:'车站外迁，改建配送中心，专送新房家具。',end:'送家具的卡车排到了路口，每辆车上都绑着一张崭新的床垫。'}],
      keep:{pitch:'原地加两条发车道，多添几班车。',end:'等车的人还是那么多，只是不用再跑着追了。'}},
    D:{at:130,who:'developer',title:'新城缺个大商场',
      line:'新住户买件衣裳还得坐车进老城。梁经理把集贸市场那块地圈了又圈，问你怎么看。',
      plans:[{to:'mall',days:60,pitch:'建购物中心，带停车场和儿童乐园。',end:'儿童乐园的海洋球三天丢了一半，后来在每家每户的沙发底下找到了。'},
        {to:'bazaar',days:50,pitch:'建建材小商品城，装修一站配齐。',end:'整条街都是电钻声。搬完家的人又回来租档口，说这行当我已经学会了。'}],
      keep:{pitch:'市场不搬，添冷柜、分好干湿区。',end:'卖菜的大姐给老主顾留了最嫩的一把。她说，商场里可没人给你抹零。'}}
  }
};
const SITE_KEYS=Object.entries(SITES).flatMap(([id,slots])=>Object.keys(slots).map(slot=>id+':'+slot));
function siteSpec(id,slot){ return SITES[id]?.[slot]; }
function siteCost(id,slot,plan){
  if(!plan) return 0;
  const base=BUILDINGS[STREETS[id].slots[slot]].bpros*170*Math.max(2,STREETS[id].level)**1.35;
  return round50(base*(plan===1?1:.7)*(1-favorRate('mayor',0,10)/100)*(storyPass(id)?.8:1));
}

// 地块上现在是什么：有改建记录就看记录，否则是图纸上的原建筑。学校看旧字段。
function slotNow(id,slot,street=state.streets[id],ids=state.buildingIds){
  if(id===FIRST_STREET && slot==='A') return ids.includes('school')?'school':ids.filter(k=>k==='office').length>1?'office':null;
  const s=street?.sites?.[slot];
  return s?.stage==='build'?null:s?.stage==='done'?s.now:streetLayout(id,street).slots[slot];
}
// 建筑清单带着地块对照表，试算“如果这里变成别的”只要换掉其中一格。
function buildingList(plan){
  const list=Object.values(plan).filter(Boolean);
  list.plan=plan;
  return list;
}
function supposeSite(id,slot,key){
  return buildingList({...streetBuildings(id).plan,[slot]:key});
}
function buildingBase(key){ return BUILDINGS[key]?.base||key; }
// 新建筑沿用同类老建筑的客群：升格后的校园还是校园。
function hasSource(buildings,keys){ return buildings.some(k=>keys.includes(k)||keys.includes(BUILDINGS[k].base)); }

function siteStatus(id,slot){
  if(id===FIRST_STREET && slot==='A'){
    if(state.plot) return {stage:'build',days:state.plot.daysLeft,to:'office',school:true};
    if(state.flags.schoolMoved) return {stage:'done',to:'office',school:true};
    return state.flags.rumor?{stage:'notice',days:MOVE_DAY-state.day,to:'office',plan:0,school:true}:null;
  }
  const s=state.streets[id]?.sites?.[slot];
  if(!s) return null;
  const to=s.stage==='done'||s.stage==='build'?s.now:SITES[id][slot].plans[s.plan||0].to;
  return {...s,days:Math.max(0,(s.until||0)-state.day),to};
}
function siteLabel(id,slot){
  const s=siteStatus(id,slot);
  if(!s||s.stage==='done') return '';
  if(s.stage==='build') return BUILDINGS[s.to].name+'施工中 · 剩 '+s.days+' 天';
  return (s.plan==null?'公示':s.school?'要搬迁':'待开工')+' · 剩 '+s.days+' 天';
}
// 还可能改建的地标：动工前提醒玩家，投入只退一半。
function siteMoving(id,slot){
  if(id===FIRST_STREET && slot==='A') return !state.flags.schoolMoved;
  return !!siteSpec(id,slot) && state.streets[id]?.sites?.[slot]?.stage!=='done';
}
function siteDue(id,slot){
  const st=state.streets[id],spec=siteSpec(id,slot);
  return st&&spec&&!st.sites[slot]?st.openedDay+spec.at:null;
}
function openSites(){
  return streetKeys().flatMap(id=>Object.keys(STREETS[id].slots).map(slot=>({id,slot,status:siteStatus(id,slot)})))
    .filter(s=>s.status&&s.status.stage!=='done');
}
// 预计影响：本街在营的店，今天这样的日子，每天多收还是少收。
function siteImpact(id,slot,key){
  return frozen(()=>{
    const list=supposeSite(id,slot,key);
    return streetShops(id).reduce((sum,s)=>sum+predictedDaily(s,list)-predictedDaily(s),0);
  });
}
function sitePlan(id,slot,plan){
  const s=state.streets[id]?.sites?.[slot],spec=siteSpec(id,slot);
  if(!spec || ![0,1,2].includes(plan)) return null;
  const from=STREETS[id].slots[slot],p=plan===2?{...spec.keep,to:from,days:0}:spec.plans[plan];
  const cost=siteCost(id,slot,plan),need=SITE_FAVOR[plan];
  const friend=state.npcs[spec.who].favor>=need || (plan>0 && storyPass(id));
  const reason=!s||s.stage!=='notice'?'不在公示期':s.plan!=null?'意见已递交':!friend?'需'+PEOPLE[spec.who].name+'好感 '+need:state.cash<cost?'资金不足':'';
  return {...p,plan,cost,need,reason,from,who:spec.who};
}
// 出过力的人，街坊会记着：半年里照顾生意。
function siteThanks(id,key){
  state.effects.push({label:'街坊念你的好 · '+BUILDINGS[key].name+' +10%',street:id,biz:null,mult:1.1,untilDay:state.day+SITE_THANKS});
}
function decideSite(id,slot,plan){
  const p=sitePlan(id,slot,plan);
  if(!p||p.reason) return false;
  const s=state.streets[id].sites[slot];
  state.cash-=p.cost;
  s.plan=plan;s.paid=p.cost;
  const npc=state.npcs[p.who];
  npc.favor=Math.min(100,npc.favor+(plan?10:6));
  if(plan===2){
    Object.assign(s,{stage:'done',now:p.from,day:state.day,kept:true});
    delete s.until;
    siteThanks(id,p.from);
    logEvent('变迁',STREETS[id].name+'「'+BUILDINGS[p.from].name+'」原址保留，修缮费 '+money(p.cost)+'。'+p.end);
  }else logEvent('变迁',STREETS[id].name+'「'+BUILDINGS[p.from].name+'」'+(plan?'由你牵头，':'按市里方案')+'改建'+BUILDINGS[p.to].name+'，公示期满开工。');
  return true;
}
// 停用一处建筑：共建、翻新、设施各退一半。
function closePlot(id,slot,name){
  const st=state.streets[id];
  for(const [key,tag,note] of [['works','共建','共建款'],['looks','翻新','上次翻新款'],['facilities','设施','设施款']]){
    const spent=st[key][slot];
    if(!spent) continue;
    const refund=Math.round(spent.paid*.5);
    state.cash+=refund;
    delete st[key][slot];
    logEvent(tag,name+'停用，返还'+note+' '+money(refund)+'。');
  }
}
/* 每天最多弹一件事；同一条街同时只动一处，全城两次公示至少隔 12 天。 */
function tickSites(){
  for(const id of streetKeys()) for(const slot of Object.keys(SITES[id]||{})){
    const s=state.streets[id].sites[slot],spec=SITES[id][slot];
    if(!s||s.stage==='done'||state.day<s.until) continue;
    if(s.stage==='notice'){
      const plan=s.plan||0,p=spec.plans[plan],from=BUILDINGS[STREETS[id].slots[slot]].name;
      closePlot(id,slot,STREETS[id].name+'「'+from+'」');
      Object.assign(s,{stage:'build',plan,until:state.day+p.days,now:p.to});
      logEvent('变迁',STREETS[id].name+'「'+from+'」开工改建'+BUILDINGS[p.to].name+'，工期 '+p.days+' 天，期间没有客流。');
      toast('🏗️ '+STREETS[id].name+from+'围起挡板，'+p.days+' 天后变成'+BUILDINGS[p.to].name,'warn');
    }else{
      s.stage='done';s.day=state.day;delete s.until;
      if(s.plan===1) siteThanks(id,s.now);
      logEvent('变迁',STREETS[id].name+'「'+BUILDINGS[s.now].name+'」落成。'+spec.plans[s.plan].end);
      if(!modalOpen) return presentSiteDone(id,slot);
    }
  }
  if(modalOpen || state.day<numberOr(state.nextSiteDay)) return;
  for(const id of streetKeys()){
    const slots=Object.keys(SITES[id]||{});
    if(slots.some(slot=>['notice','build'].includes(state.streets[id].sites[slot]?.stage))) continue;
    if(id===FIRST_STREET && !state.flags.officeBuilt) continue;
    const slot=slots.filter(k=>siteDue(id,k)!=null && siteDue(id,k)<=state.day).sort((a,b)=>SITES[id][a].at-SITES[id][b].at)[0];
    if(slot) return startNotice(id,slot);
  }
}
function startNotice(id,slot){
  state.streets[id].sites[slot]={stage:'notice',plan:null,until:state.day+SITE_NOTICE};
  state.nextSiteDay=state.day+SITE_GAP;
  logEvent('变迁',STREETS[id].name+'「'+BUILDINGS[STREETS[id].slots[slot]].name+'」改建方案公示 '+SITE_NOTICE+' 天，'+PEOPLE[SITES[id][slot].who].name+'来问你的意见。');
  presentSite(id,slot);
}
function siteForecastNote(id,slot,key){
  if(!streetShops(id).length) return '';
  const n=siteImpact(id,slot,key);
  return Math.abs(n)<1?'本街现有店铺基本不受影响':'本街现有店铺每天约 '+(n<0?'−':'+')+money(Math.abs(n));
}
function presentSite(id,slot){
  const spec=siteSpec(id,slot),s=state.streets[id]?.sites?.[slot];
  if(!spec||s?.stage!=='notice'||s.plan!=null) return false;
  const from=BUILDINGS[STREETS[id].slots[slot]],best=key=>Object.values(BIZ).filter(b=>b.adapt[key]).sort((a,b)=>b.adapt[key]-a.adapt[key]).slice(0,3).map(b=>b.name).join('、');
  const choices=[0,1,2].map(n=>{
    const p=sitePlan(id,slot,n),b=BUILDINGS[p.to];
    const head=n===0?'照市里的方案，建'+b.name:n===1?'我来牵头，改建'+b.name+'（−'+money(p.cost)+'）':'把'+from.name+'留下来（−'+money(p.cost)+'）';
    const gain=n===2?'不停业，这里客流 +15%，知名度 +'+SITE_LEAD_FAME+'，全街流水 +10% 持续 '+SITE_THANKS+' 天':
      '工期 '+p.days+' 天 · '+from.traffic+' → '+b.traffic+' 人/日 · 适合'+best(p.to)+'<br>落成后'+siteForecastNote(id,slot,p.to)+(n?'，知名度 +'+SITE_LEAD_FAME+'，全街流水再 +10% 持续 '+SITE_THANKS+' 天':'');
    return {choice:'site'+n,label:head,note:p.pitch+'<br>'+gain+(p.reason?'<br><b>'+p.reason+'</b>':''),disabled:!!p.reason};
  });
  choices.push({choice:'later',label:'让我再想想',note:'公示还剩 '+(s.until-state.day)+' 天，点地图上的'+from.name+'可再来。过期按市里的方案开工。'});
  presentEvent({id:'site',scene:id+':'+slot,icon:portrait(spec.who),kicker:STREETS[id].name+' · 改建公示 · '+PEOPLE[spec.who].name,title:spec.title,body:spec.line,choices});
  return true;
}
function settleSite(scene,choice){
  if(choice==='later') return;
  const [id,slot]=scene.split(':'),plan=Number(choice.slice(4));
  if(decideSite(id,slot,plan)) toast(plan===2?STREETS[id].name+BUILDINGS[STREETS[id].slots[slot]].name+'留下来了':'意见已递交，公示期满开工','ok');
}
function presentSiteDone(id,slot){
  const s=state.streets[id]?.sites?.[slot],spec=siteSpec(id,slot);
  if(s?.stage!=='done') return false;
  const b=BUILDINGS[s.now],fit=Object.values(BIZ).filter(x=>x.adapt[s.now]).sort((x,y)=>y.adapt[s.now]-x.adapt[s.now]).slice(0,5);
  presentEvent({id:'site-done',scene:id+':'+slot,icon:b.icon,kicker:STREETS[id].name+' · 落成',title:b.name+'开门了',
    body:SCENES[s.now]+spec.plans[s.plan].end,
    choices:[{choice:'go',label:'去'+STREETS[id].name+'看看',note:b.desc+' 适合'+fit.map(x=>x.name).join('、')+'。'},{choice:'ok',label:'先忙手头的事'}]});
  return true;
}
function readSites(old,id,day){
  const sites={};
  for(const [slot,spec] of Object.entries(SITES[id]||{})){
    const s=old?.[slot];
    if(!s||!['notice','build','done'].includes(s.stage)) continue;
    const plan=[0,1,2].includes(s.plan)?s.plan:null,paid=Math.max(0,numberOr(s.paid));
    if(s.stage==='notice'){
      if(plan!==2) sites[slot]={stage:'notice',plan,paid,until:bounded(s.until,day,day+SITE_NOTICE)};
    }else if(s.stage==='build'){
      if(plan==null||plan===2) continue;
      sites[slot]={stage:'build',plan,paid,until:bounded(s.until,day,day+spec.plans[plan].days),now:spec.plans[plan].to};
    }else if(plan!=null){
      sites[slot]={stage:'done',plan,paid,day:bounded(s.day,0,day),now:plan===2?STREETS[id].slots[slot]:spec.plans[plan].to,...(plan===2?{kept:true}:{})};
    }
  }
  return sites;
}

/* 界面：地图标牌、建筑面板里的公示栏、街区变迁录。 */
function siteFlagHTML(id,slot){
  const s=siteStatus(id,slot);
  return s?.stage==='notice'?`<span class="site-flag">${siteLabel(id,slot)}</span>`:'';
}
function siteNoticeHTML(id,slot){
  const s=siteStatus(id,slot);
  if(!s) return '';
  if(s.school) return s.stage==='notice'?`<div class="info-banner warn">街坊传闻学校要搬，约 ${s.days} 天后见分晓。旧址会先围挡施工，再盖写字楼。</div>`:'';
  if(s.stage==='done') return `<p class="muted">${getDate(s.day).str} ${s.kept?'原址修缮，街坊合力留下':'落成，原址是'+BUILDINGS[STREETS[id].slots[slot]].name}。${s.kept?'客流 +15%。':''}</p>`;
  if(s.plan==null) return `<div class="info-banner warn">改建公示中，还剩 ${s.days} 天。${PEOPLE[SITES[id][slot].who].name}在等你的意见，过期按市里方案改建${BUILDINGS[s.to].name}。
    <button class="btn gold wide" data-action="site" data-street="${id}" data-slot="${slot}">看方案，拿主意</button></div>`;
  return `<div class="info-banner">${s.days} 天后开工，改建${BUILDINGS[s.to].name}。开工后这里暂时没有客流，共建、翻新、设施投入各退一半。</div>`;
}
function openPlot(id,slot){
  const s=siteStatus(id,slot);
  if(s?.stage!=='build') return;
  const b=BUILDINGS[s.to],doors=streetLayout(id).neighbors[slot];
  const fit=Object.values(BIZ).filter(x=>x.adapt[s.to]).sort((x,y)=>y.adapt[s.to]-x.adapt[s.to]).slice(0,8);
  openModal(panelHead(buildingName(id,slot)+' · 施工中','还有 '+s.days+' 天落成'+b.name)+
    `<div class="source-view">${SCENES[s.to]}<div><b>${b.name} · 预计 ${b.traffic} 人/日 · 消费力 ×${b.consume}</b><p>${b.desc}</p></div></div>
    <div class="info-banner">施工期间这里没有客流，邻近的 ${doors.join('、')} 号铺暂时失去紧邻加成。落成后${siteForecastNote(id,slot,s.to)||'两旁铺面重新热闹起来'}。</div>
    <div class="section-title">落成后适配的业态</div><div class="breakdown">${fit.map(x=>`<span>${x.name} ×${x.adapt[s.to]}</span>`).join('')}</div>`);
}
function siteRows(){
  const rows=STREET_IDS.flatMap(id=>[...(id===FIRST_STREET?['A']:[]),...Object.keys(SITES[id])].map(slot=>({id,slot})));
  return rows.map(({id,slot})=>{
    const s=siteStatus(id,slot),from=STREETS[id].slots[slot],open=!!state.streets[id];
    const now=s?.stage==='done'?(s.kept?'原址保留':BUILDINGS[s.to].name+'已落成'):s?siteLabel(id,slot):open?'暂无动静':'未入驻';
    const to=s&&(s.stage!=='notice'||s.plan!=null)?s.to:null;
    return `<button class="change-row ${s?.stage||'quiet'}" data-action="${open?'go-site':'city'}" data-street="${id}" data-slot="${slot}">
      ${SCENES[from]}<i>→</i>${to?SCENES[to]:'<span class="unknown">？</span>'}
      <span><b>${STREETS[id].name} · ${BUILDINGS[from].name}</b><small>${now}</small></span></button>`;
  }).join('');
}
function openChanges(){
  const total=SITE_KEYS.length+1,done=STREET_IDS.flatMap(id=>Object.keys(STREETS[id].slots).map(slot=>state.streets[id]&&siteStatus(id,slot))).filter(s=>s?.stage==='done').length;
  openModal(panelHead('街区变迁录','七条街 · '+done+' / '+total+' 处地标已有结果')+
    `<p class="muted">入驻一条街后，那里的老地标会陆续公示改建。照市里的方案、自己牵头或出钱留住，三选一，选定后不再更改。</p>
    <div class="change-list">${siteRows()}</div>
    <div class="section-title">旧村改造</div><div class="change-list">${villageRows()}</div>`);
}
