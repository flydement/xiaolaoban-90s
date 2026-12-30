'use strict';

/* 自由建设区：南湖度假区和东站新城。空地上盖什么由你定，
   收益看地段、季节、左邻右舍、全区搭配和人气。只进现金，不算店铺利润和升级。 */
REGIONS.lake={name:'南湖度假区',short:'南湖',level:4,color:'#2f7f86',cols:40,rows:28,area:'城南 · 山水与假日',
  intro:'一湖水、半面山、十一块空地。盖酒店还是开农家乐，挨着谁、赶哪个季节，都有讲究。',
  roads:[[1,9,40,2],[1,20,40,1],[10,11,1,9],[31,11,1,9]],
  scenery:[['hills',1,1,20,8],['hills',21,1,20,8],['green',1,11,9,9],['green',32,11,9,9],['lakewater',11,11,20,9],['orchard',1,21,20,8],['green',21,21,20,8]]};
REGIONS.cbd={name:'东站新城',short:'新城',level:8,color:'#5b5a8c',cols:45,rows:28,area:'东站 · 高楼与商圈',
  intro:'新火车站一开，周围全是吊车。十二块地皮，能盖多高，看你敢投多少。',
  roads:[[1,9,45,2],[1,19,45,1],[11,1,2,28],[23,1,1,28],[34,1,2,28]],
  scenery:[['yard',1,1,10,8],['yard',13,1,10,8],['yard',24,1,10,8],['yard',36,1,10,8],['yard',1,11,10,8],['yard',13,11,10,8],['yard',24,11,10,8],['yard',36,11,10,8],
    ['yard',1,20,10,9],['yard',13,20,10,9],['yard',24,20,10,9],['yard',36,20,10,9]]};
const AREA_IDS=['lake','cbd'];
const SPOTS={hill:'山脚',shore:'湖畔',gate:'路口',station:'站前',avenue:'大道',park:'公园边'};
const PLOTS=Object.fromEntries([
  ['lake','hill',[[2,2],[12,2],[22,2],[32,2]],['松风坡','望湖坡','采茶坡','云顶坡']],
  ['lake','shore',[[1,12],[17,12],[33,12]],['西岸码头','湖心岛','东岸芦滩']],
  ['lake','gate',[[2,22],[12,22],[22,22],[32,22]],['汽车站口','牌坊口','集市口','林荫口']],
  ['cbd','station',[[2,2],[14,2],[25,2],[37,2]],['站前一号','站前二号','站前三号','站前四号']],
  ['cbd','avenue',[[2,12],[14,12],[25,12],[37,12]],['大道西一','大道西二','大道东一','大道东二']],
  ['cbd','park',[[2,21],[14,21],[25,21],[37,21]],['公园一号','公园二号','公园三号','公园四号']],
  // 扩建后才开放，最后一格是第几期
  ['lake','gate',[1,12,21,33],['老街口','石桥头','戏台边','渡船口'],1],
  ['lake','hill',[1,12,21,33],['云雾坡','听泉坡','日出坡','杜鹃坡'],2],
  ['cbd','avenue',[2,14,25,37],['南大道一','南大道二','南大道三','南大道四'],1],
  ['cbd','park',[2,14,25,37],['中央公园东','中央公园南','中央公园西','中央公园北'],2]
].flatMap(([area,spot,at,names,step=0])=>at.map((p,i)=>{
  const [x,y]=step?[p,stepRow(area,step)+3]:p,id=area+'-'+spot+(step?i+4:i);
  return [id,{id,region:area,spot,step,name:names[i],rect:[x,y,8,6],level:REGIONS[area].level}];
})));
const plotsOf=area=>Object.values(PLOTS).filter(p=>p.region===area);
// 隔一条路或一片绿地也算邻居。
function nextTo(a,b){
  const gap=(i,j)=>Math.max(a.rect[i],b.rect[i])-Math.min(a.rect[i]+a.rect[j],b.rect[i]+b.rect[j]),x=gap(0,2),y=gap(1,3);
  return a!==b&&a.region===b.region&&(x<0&&y<=4||y<0&&x<=4);
}
for(const p of Object.values(PLOTS)) p.near=plotsOf(p.region).filter(q=>nextTo(p,q)).map(q=>q.id);

/* [区, 名称, 图标, 级别, 造价, 对路地段, 春夏秋冬, 喜欢挨着, 怕挨着, 一句话] */
const VENUES=Object.fromEntries([
  ['camp','lake','露营地','⛺',4,60000,'hill',[1.15,1.25,1.15,.45],['fishing','cable'],['funfair'],'半夜能听见松针落在帐篷上。'],
  ['farm','lake','农家乐','🐓',4,80000,'gate',[1.15,1,1.2,.75],['fishing','folk'],['hotel'],'柴火鸡，自己去后院抓。'],
  ['fishing','lake','垂钓中心','🎣',4,95000,'shore',[1.15,.95,1.25,.65],['farm','camp','lakefood'],['water','funfair'],'钓上来按斤算，钓不上来也按钟头算。'],
  ['lakefood','lake','湖鲜酒楼','🐟',5,150000,'shore',[1,1.05,1.2,.85],['hotel','fishing'],[],'二楼靠窗那桌，要提前三天订。'],
  ['folk','lake','民俗村','🏮',5,190000,'gate',[1.1,.85,1.1,1.1],['farm','spring'],['water'],'打年糕、看皮影，老外举着相机不肯走。'],
  ['water','lake','水上乐园','🌊',6,280000,'shore',[.75,2.1,.8,.2],['funfair','lakefood'],['fishing','spring'],'全城的孩子整个夏天都在问几点开门。'],
  ['cable','lake','观光缆车','🚠',6,320000,'hill',[1.15,1.05,1.3,.6],['camp','ski','hotel'],[],'三分半钟，刚好够说一句憋了很久的话。'],
  ['hotel','lake','湖景酒店','🏨',7,480000,'shore',[1,1.2,1.1,.8],['spring','lakefood','cable'],['farm','funfair'],'早上拉开窗帘，雾还趴在水面上。'],
  ['ski','lake','室内滑雪场','⛷️',7,520000,'hill',[.7,1.05,.75,1.65],['cable','spring'],[],'南方人第一次摔在雪上，笑了半天。'],
  ['spring','lake','温泉山庄','♨️',8,680000,'hill',[.95,.55,1.15,1.5],['hotel','folk','ski'],['water','funfair'],'打井打到第三口，水是烫手的。'],
  ['funfair','lake','欢乐世界','🎡',8,820000,'gate',[1.05,1.35,1.05,.65],['water','folk'],['spring','camp','fishing'],'摩天轮升到顶，能看见梧桐街的屋顶。'],
  ['zoo','lake','野生动物园','🦒',7,560000,'gate',[1.15,1.1,1.2,.6],['folk','camp','funfair'],['ski'],'长颈鹿低下头，和二楼的客人对看了半分钟。'],
  ['golf','lake','高尔夫球场','⛳',8,740000,'hill',[1.15,.95,1.3,.6],['hotel','spring','vineyard'],['farm','water'],'谈成的生意比打进的球多。'],
  ['vineyard','lake','葡萄酒庄','🍇',9,900000,'hill',[.95,1.05,1.5,.7],['hotel','lakefood','golf'],['funfair'],'地窖里最早那一桶，写着开业那天的日期。'],
  ['foodhall','cbd','美食广场','🍜',8,700000,'station',[1,1,1,1.05],['mall','office'],[],'一张饭卡刷遍全国小吃。'],
  ['pcmall','cbd','电脑城','💾',8,1100000,'station',[1,1.1,1.1,.9],['office','condo'],['grand'],'楼上装机，楼下卖盘，门口有人问你要不要软件。'],
  ['condo','cbd','高层公寓','🏢',8,1400000,'park',[1.05,1,1.05,.9],['mall','foodhall'],['pcmall'],'十八楼，第一次有人站在自己家里看飞机。'],
  ['multiplex','cbd','国际影城','🎬',9,1700000,'avenue',[.95,1.15,.95,1.1],['mall','foodhall'],[],'八个厅，八部片子，一桶爆米花。'],
  ['mall','cbd','百货大厦','🛍️',9,2400000,'station',[.95,.95,1.05,1.3],['foodhall','multiplex','condo'],[],'自动扶梯开张那天，有人专程来坐了六趟。'],
  ['office','cbd','甲级写字楼','🏬',9,2800000,'avenue',[1,1,1.05,.95],['grand','bank','foodhall'],[],'早上八点五十，电梯口站满了打领带的人。'],
  ['bank','cbd','证券大厦','📈',9,3200000,'avenue',[1.05,.95,1.05,1],['office','grand'],['foodhall'],'大厅里红红绿绿，椅子都是自己带的。'],
  ['expo','cbd','会展中心','🎪',10,4200000,'park',[1.35,.8,1.4,.6],['grand','office'],[],'春秋两季，全国的名片都在这里换。'],
  ['grand','cbd','五星级酒店','🌟',10,5200000,'avenue',[1.05,.95,1.15,.95],['expo','office','bank'],['pcmall'],'门童会说四种语言的“欢迎光临”。'],
  ['arena','cbd','万人体育馆','🏟️',9,2600000,'park',[1.05,1.05,1.1,1],['foodhall','grand','lifemall'],['condo'],'演唱会散场，整条大道都在合唱。'],
  ['lifemall','cbd','主题乐园商城','🎠',10,4600000,'avenue',[1,1.15,1,1.2],['condo','multiplex','arena'],['bank'],'旋转木马装在六楼，孩子们以为自己在天上。'],
  ['hqtower','cbd','集团总部大楼','🏙️',10,6200000,'station',[1,1,1.05,1],['grand','bank','expo'],['pcmall'],'顶层那盏灯，常常亮到下半夜。'],
  ['skytower','cbd','电视塔','🗼',10,7500000,'park',[1.05,1.15,1.1,.85],['expo','mall','multiplex'],[],'三百二十米。从此全城的人都用它认方向。']
].map(([id,area,name,icon,level,cost,spot,season,likes,hates,line])=>[id,{id,area,name,icon,level,cost,spot,season,likes,hates,line}]));
const AREA_SETS={
  lake:[['一晚上不够住',['hotel','spring','lakefood'],12],['全家总动员',['funfair','water','folk'],12],['山野周末',['camp','fishing','farm'],10],['冰火两重天',['ski','spring','cable'],10],['贵客临门',['golf','vineyard','hotel'],12]],
  cbd:[['逛吃看',['mall','foodhall','multiplex'],12],['谈笑有老板',['office','grand','expo'],12],['新城人家',['condo','pcmall','foodhall'],10],['天际线',['skytower','bank','office'],12],['今夜无眠',['arena','lifemall','multiplex'],12]]
};
const AREA_PRICES={cheap:['薄利揽客',.86,14,'收入 −14%，人气往上走'],fair:['明码实价',1,0,'收入和人气都稳'],dear:['高端路线',1.18,-14,'收入 +18%，人气往下掉']};
const FESTS={
  lake:[['fishing','开渔节',['fishing','lakefood','farm']],['lantern','湖灯会',['folk','hotel','spring']],['splash','泼水狂欢周',['water','funfair']],['climb','登山大赛',['cable','camp','ski']]],
  cbd:[['sale','购物节',['mall','foodhall','multiplex']],['fair','招商洽谈会',['expo','office','grand','bank']],['tech','电脑节',['pcmall','condo']],['light','灯光秀',['skytower','grand','multiplex']]]
};
const FEST_DAYS=60, FEST_GAP=120, FEST_BOOST=35, LEVEL_GAIN=[0,1,1.6,2.3], AREA_RATE=.072, PLOT_MAX=3;
/* [标题, 正文, 选项 [标签, 说明, 效果, 结果]]。cost、gain 按全区月收入的倍数算，heat 是人气。 */
const AREA_SCENES={
  lake:{
    algae:['湖水发绿','入夏以后，湖面起了一层绿。游客拍照要挑角度，钓鱼的收了竿。',[['请人清淤，种水草','全区月收入的四成，人气 +10',{cost:.4,heat:10},'水草长起来以后，野鸭先回来了。'],['每天早上捞一遍','月收入的一成',{cost:.1},'捞的人成了湖上最早的一道风景。'],['说是特色','人气 −12',{heat:-12},'有人在留言簿上画了一只绿色的鸭子。']]],
    crew:['剧组来选景','导演站在湖心，伸手比了个框：“就这儿。封三天，行不行？”',[['封湖三天，免费拍','月收入的两成，人气 +14',{cost:.2,heat:14},'电视剧播出那个冬天，旅行社把这里印进了封面。'],['收场地费','进账月收入的三成',{gain:.3},'剧组走后，留下一条没拆的木栈道。'],['不拍，别惊了鱼','没有变化',{},'导演去了隔壁县。那部戏后来没播。']]],
    lost:['孩子走散了','广播响了三遍。一位母亲站在售票处，手里攥着一只小凉鞋。',[['停掉广播里的歌，全员去找','人气 +8',{heat:8},'孩子蹲在后厨看人杀鱼，二十分钟就找着了。'],['修一个走失儿童服务站','月收入的一成半，人气 +12',{cost:.15,heat:12},'服务站里常备着糖和小人书，后来有孩子故意走散。']]],
    bus:['旅行社要回扣','一车五十人，天天来。条件是每个人头给导游提成。',[['给，要的就是人','进账三成，人气 −8',{gain:.3,heat:-8},'客人是多了，也有人说这地方太会做生意。'],['不给，自己开直通车','月收入的两成半，人气 +9',{cost:.25,heat:9},'直通车第一站就是梧桐街。'],['谈个团体票','人气 +3',{heat:3},'导游撇撇嘴，还是把团带来了。']]],
    storm:['一夜大风','天亮以后，栈道上全是断枝，两只游船底朝天。',[['当天修好，不关门','月收入的三成，人气 +6',{cost:.3,heat:6},'第一批客人踩着刨花进来。'],['关三天慢慢修','月收入的一成，人气 −3',{cost:.1,heat:-3},'关门那三天，湖边安静得像从前。']]]
  },
  cbd:{
    dust:['满城都是工地','住户联名写信：窗户不敢开，晾出去的衣服越晒越脏。',[['加围挡，天天洒水','月收入的两成，人气 +10',{cost:.2,heat:10},'洒水车放的是《兰花草》，后来孩子们跟着跑。'],['晚上不开工','月收入的一成，人气 +5',{cost:.1,heat:5},'吊车的灯十点准时灭，对面楼的人这才睡得着。'],['等盖完就好了','人气 −12',{heat:-12},'有人把口罩挂在了规划图上。']]],
    tenant:['大租户要进场','一家外地大公司想包下整层，条件是第一年租金减半。',[['答应，招牌值钱','月收入的三成，人气 +12',{cost:.3,heat:12},'它的招牌亮起来以后，隔壁三层一周租完。'],['按价来，不打折','进账两成',{gain:.2},'对方砍了一个礼拜，最后还是签了。']]],
    elevator:['电梯停了','下班高峰，电梯卡在十一楼。里面有九个人，其中一个在过生日。',[['全部电梯换新','月收入的三成半，人气 +12',{cost:.35,heat:12},'物业给那位过生日的人补了一个蛋糕。'],['修好，登门道歉','月收入的一成，人气 +2',{cost:.1,heat:2},'九个人后来每年聚一次。'],['贴张告示','人气 −9',{heat:-9},'告示被人改成了“请锻炼身体”。']]],
    night:['夜里太黑','写字楼一下班，整片新城只剩红绿灯还在闪。',[['沿街装灯，留夜市','月收入的两成，人气 +11',{cost:.2,heat:11},'第一晚只来了四个摊，第二个月要抽签。'],['让楼顶广告牌整夜亮着','进账一成，人气 −3',{gain:.1,heat:-3},'有人写信说，卧室里像在放电影。']]]
  }
};

function newAreas(){ return {plots:{},ui:Object.fromEntries(AREA_IDS.map(a=>[a,{heat:50,price:'fair',fest:null,next:0,last:0,earned:0,spent:0}]))}; }
function readAreas(raw,s){
  const out=newAreas();
  if(!raw||typeof raw!=='object') return out;
  for(const a of AREA_IDS){
    const o=raw.ui?.[a]||{},u=out.ui[a];
    u.heat=Math.max(0,Math.min(100,numberOr(o.heat,50)));u.price=Object.hasOwn(AREA_PRICES,o.price)?o.price:'fair';u.next=bounded(o.next,0,s.day+200);
    for(const k of ['last','earned','spent']) u[k]=Math.max(0,numberOr(o[k]));
    if(o.fest&&FESTS[a].some(f=>f[0]===o.fest.key)) u.fest={key:o.fest.key,until:bounded(o.fest.until,0,s.day+FEST_DAYS)};
  }
  for(const p of Object.values(PLOTS)){
    const o=raw.plots?.[p.id];
    if(!o||!Object.hasOwn(VENUES,o.type)||VENUES[o.type].area!==p.region) continue;
    out.plots[p.id]={type:o.type,lv:bounded(o.lv,1,PLOT_MAX),until:bounded(o.until,0,s.day+200),paid:Math.max(0,numberOr(o.paid)),earned:Math.max(0,numberOr(o.earned))};
  }
  return out;
}
const plotOf=id=>state.areas.plots[id];
const plotOpen=o=>!!o&&o.until<=state.day;
const areaBuilt=(area,plots=state.areas.plots)=>plotsOf(area).filter(p=>plotOpen(plots[p.id]));
function areaSets(area,plots=state.areas.plots){ const have=new Set(areaBuilt(area,plots).map(p=>plots[p.id].type));return AREA_SETS[area].filter(s=>s[1].every(t=>have.has(t))); }
// 新区之间互相带人：郊区楼盘的住户爱去南湖，工厂的客商都住新城。
function areaLink(area){
  return area==='lake'?Math.min(12,Object.values(state.land.lots).filter(l=>l.stage!=='build').length*2):Math.min(15,myFirms().length*3);
}
function areaWide(area,plots){ return 1+(areaSets(area,plots).reduce((n,s)=>n+s[2],0)+areaLink(area))/100; }
const SEASON_AT={spring:0,summer:1,autumn:2,winter:3};
// 一块地的收益拆开算，面板直接照着说给玩家听。
function plotParts(id,plots=state.areas.plots,day=state.day){
  const p=PLOTS[id],o=plots[id],w=VENUES[o.type],u=state.areas.ui[p.region],parts=[];
  const near=p.near.map(n=>plots[n]).filter(plotOpen).map(n=>n.type);
  const likes=near.filter(t=>w.likes.includes(t)).length,hates=near.filter(t=>w.hates.includes(t)).length;
  const twins=areaBuilt(p.region,plots).filter(q=>q.id!==id&&plots[q.id].type===o.type).length;
  if(w.spot===p.spot) parts.push([SPOTS[p.spot]+'对路',22]);
  if(likes) parts.push(['好邻居 ×'+likes,likes*12]);
  if(hates) parts.push(['冤家邻居 ×'+hates,-hates*15]);
  const line=transitLand(p.region);if(line) parts.push(['通了车',line]);
  if(twins) parts.push(['同类重复',-Math.min(45,twins*18)]);
  const fest=u.fest&&u.fest.until>day&&FESTS[p.region].find(f=>f[0]===u.fest.key);
  if(fest&&fest[2].includes(o.type)) parts.push([fest[1],FEST_BOOST]);
  return parts;
}
function plotIncome(id,plots=state.areas.plots,day=state.day,season=null){
  const p=PLOTS[id],o=plots[id],w=VENUES[o.type],u=state.areas.ui[p.region];
  const s=season??w.season[SEASON_AT[seasonOf(getDate(day).month)]],cycle=p.region==='cbd'?(houseIndex(day)/100)**.35:1;
  return Math.round(w.cost*AREA_RATE*LEVEL_GAIN[o.lv]*Math.max(.3,1+plotParts(id,plots,day).reduce((n,x)=>n+x[1],0)/100)*s*cycle*areaWide(p.region,plots)*(.7+u.heat*.006)*AREA_PRICES[u.price][1]);
}
function areaIncome(area,plots=state.areas.plots,day=state.day,season=null){ return areaBuilt(area,plots).reduce((n,p)=>n+plotIncome(p.id,plots,day,season),0); }
// 盖下去以后全区每月多赚多少，按全年平均算，已经算上对邻居和搭配的影响。
function buildPlan(id,type){
  const p=PLOTS[id],w=VENUES[type];
  if(!p||!w||w.area!==p.region) return null;
  const plots={...state.areas.plots,[id]:{type,lv:1,until:0,paid:0,earned:0}},gain=areaIncome(p.region,plots,state.day,1)-areaIncome(p.region,state.areas.plots,state.day,1);
  const reason=plotOf(id)?'已经盖了':lotLocked(p)?'先扩建'+REGIONS[p.region].name:state.level<w.level?w.level+' 级开放':state.cash<w.cost?'资金不足':'';
  return {cost:w.cost,days:40+Math.round(Math.sqrt(w.cost)/60)*2,gain,reason,parts:plotParts(id,plots)};
}
function spendArea(area,cost){ state.cash-=cost;state.areas.ui[area].spent+=cost; }
function earnArea(area,sum){ state.cash+=sum;state.areas.ui[area].earned+=sum; }
function buildPlot(id,type){
  const p=buildPlan(id,type);
  if(!p||p.reason) return false;
  const area=PLOTS[id].region;
  spendArea(area,p.cost);state.areas.plots[id]={type,lv:1,until:state.day+p.days,paid:p.cost,earned:0};
  logEvent('新区',REGIONS[area].name+PLOTS[id].name+'动工，盖'+VENUES[type].name+'，投入 '+money(p.cost)+'，'+p.days+' 天。');
  return true;
}
function plotUpgrade(id){
  const o=plotOf(id);
  if(!plotOpen(o)) return null;
  const area=PLOTS[id].region,w=VENUES[o.type],cost=round50(w.cost*[0,.55,.8][o.lv]||0),next={...state.areas.plots,[id]:{...o,lv:o.lv+1}};
  return {cost,gain:o.lv<PLOT_MAX?areaIncome(area,next,state.day,1)-areaIncome(area,state.areas.plots,state.day,1):0,reason:o.lv>=PLOT_MAX?'已满级':state.cash<cost?'资金不足':''};
}
function upgradePlot(id){
  const p=plotUpgrade(id);
  if(!p||p.reason) return false;
  const o=plotOf(id);
  spendArea(PLOTS[id].region,p.cost);o.paid+=p.cost;o.lv++;
  logEvent('新区',VENUES[o.type].name+'扩建到 '+o.lv+' 级，投入 '+money(p.cost)+'。');
  return true;
}
function razePlot(id){
  const o=plotOf(id);
  if(!plotOpen(o)) return false;
  const back=round50(o.paid*.3);
  earnArea(PLOTS[id].region,back);delete state.areas.plots[id];
  logEvent('新区','拆了'+PLOTS[id].name+'的'+VENUES[o.type].name+'，收回 '+money(back)+'。');
  return true;
}
// 一键扩建：最多动用一半现金，先办回本快的。
function boostPlan(area){
  const plots=JSON.parse(JSON.stringify(state.areas.plots));let left=state.cash/2,cost=0,n=0;const before=areaIncome(area,plots,state.day,1),lifts={};
  for(;;){
    const pick=areaBuilt(area,plots).filter(p=>plots[p.id].lv<PLOT_MAX).map(p=>{ const o=plots[p.id],c=round50(VENUES[o.type].cost*[0,.55,.8][o.lv]);
      return [p.id,c,plotIncome(p.id,plots,state.day,1)*(LEVEL_GAIN[o.lv+1]/LEVEL_GAIN[o.lv]-1)/c]; }).filter(x=>x[1]<=left).sort((a,b)=>b[2]-a[2])[0];
    if(!pick) break;
    plots[pick[0]].lv++;plots[pick[0]].paid+=pick[1];left-=pick[1];cost+=pick[1];n++;lifts[pick[0]]=plots[pick[0]].lv;
  }
  return {n,cost,gain:areaIncome(area,plots,state.day,1)-before,plots,lifts};
}
function boostArea(area){
  const p=boostPlan(area);
  if(!p.n) return false;
  spendArea(area,p.cost);state.areas.plots=p.plots;
  logEvent('新区',REGIONS[area].name+'一键扩建 '+p.n+' 次，投入 '+money(p.cost)+'。');
  return true;
}
function setPrice(area,key){ if(!AREA_IDS.includes(area)||!Object.hasOwn(AREA_PRICES,key)) return false;state.areas.ui[area].price=key;return true; }
function festPlan(area){
  const u=state.areas.ui[area],income=areaIncome(area),wait=u.fest?Math.max(0,u.fest.until-FEST_DAYS+FEST_GAP-state.day):0,cost=round50(income*.22);
  return {cost,wait,reason:!income?'先开张一处':wait?wait+' 天后再办':state.cash<cost?'资金不足':''};
}
function holdFest(area,key){
  const f=FESTS[area]?.find(f=>f[0]===key),p=f&&festPlan(area);
  if(!p||p.reason) return false;
  spendArea(area,p.cost);const u=state.areas.ui[area];
  u.fest={key,until:state.day+FEST_DAYS};u.heat=Math.min(100,u.heat+6);
  logEvent('新区',REGIONS[area].name+'办起'+f[1]+'，热闹 '+FEST_DAYS+' 天。');
  return true;
}
function heatTarget(area){
  const built=areaBuilt(area),kinds=new Set(built.map(p=>plotOf(p.id).type)).size,lv=built.reduce((n,p)=>n+plotOf(p.id).lv-1,0);
  return Math.max(10,Math.min(100,34+kinds*4+lv*1.5+AREA_PRICES[state.areas.ui[area].price][2]));
}
function areaMonth(){
  let sum=0;
  for(const area of AREA_IDS){
    const u=state.areas.ui[area];let got=0;
    for(const p of areaBuilt(area)){ const n=plotIncome(p.id);plotOf(p.id).earned+=n;got+=n; }
    if(got) logEvent('新区',REGIONS[area].name+'本月进账 '+money(got)+'，人气 '+Math.round(u.heat)+'。');
    earnArea(area,got);u.last=got;sum+=got;
    u.heat=Math.round((u.heat+(heatTarget(area)-u.heat)*.3)*10)/10;
  }
  return sum;
}
function tickAreas(){
  for(const [id,o] of Object.entries(state.areas.plots)) if(o.until===state.day){
    logEvent('新区',PLOTS[id].name+'的'+VENUES[o.type].name+'开张。'+VENUES[o.type].line);
    toast(VENUES[o.type].icon+' '+VENUES[o.type].name+'开张','ok');
    const set=areaSets(PLOTS[id].region).find(s=>s[1].includes(o.type));
    if(set) logEvent('新区','凑成「'+set[0]+'」，全区收入 +'+set[2]+'%。');
  }
  if(modalOpen) return;
  for(const area of AREA_IDS){
    const u=state.areas.ui[area];
    if(areaBuilt(area).length<3) continue;
    if(!u.next){ u.next=state.day+30;continue; }
    if(state.day<u.next) continue;
    u.next=state.day+90+mixCell(state.day,area.length,45);
    const keys=Object.keys(AREA_SCENES[area]);
    return void presentArea(area+':'+keys[mixCell(state.day,17,keys.length)]);
  }
}
function presentArea(scene){
  const [area,key]=String(scene).split(':'),e=AREA_IDS.includes(area)&&Object.hasOwn(AREA_SCENES[area],key)?AREA_SCENES[area][key]:null;
  if(!e) return false;
  const base=areaIncome(area);
  presentEvent({id:'area',scene,icon:area==='lake'?'🏞️':'🌆',kicker:REGIONS[area].name,title:e[0],body:e[1],choices:e[2].map(([label,note,x],i)=>{
    const cost=x.cost?round50(base*x.cost):0,poor=cost>state.cash;
    return {choice:'a'+i,label:label+(cost?'（−'+money(cost)+'）':x.gain?'（+'+money(round50(base*x.gain))+'）':''),note:note+(poor?'<br><b>资金不足</b>':''),disabled:poor};
  }).concat(e[2].every(c=>c[2].cost)?[{choice:'skip',label:'先放一放',note:'人气 −6'}]:[])});
  return true;
}
function settleArea(scene,choice){
  const [area,key]=scene.split(':'),u=state.areas.ui[area];
  if(choice==='skip'){ u.heat=Math.max(0,u.heat-6);return; }
  const pick=AREA_SCENES[area]?.[key]?.[2][Number(choice.slice(1))];
  if(!pick) return;
  const x=pick[2],base=areaIncome(area);
  if(x.cost) spendArea(area,round50(base*x.cost));
  if(x.gain) earnArea(area,round50(base*x.gain));
  u.heat=Math.max(0,Math.min(100,u.heat+(x.heat||0)));
  logEvent('新区',REGIONS[area].name+'「'+AREA_SCENES[area][key][0]+'」：'+pick[3]);toast(pick[3],'ok');
}

/* 画面：每种建筑单独画，地块宽 128，地面线在 82。 */
const hut=(x,y,w,h,wall,roof)=>rect(x+2,y+h,w,3,'#00000028')+rect(x,y+8,w,h-8,wall)+artPath(`M${x-4} ${y+9}l6 -9h${w-4}l6 9Z`,roof)+rect(x+w/2-3,y+h-10,7,10,'#5b4030')+rect(x+4,y+13,6,5,'#557b86')+rect(x+w-10,y+13,6,5,'#557b86');
const glassTower=(x,y,w,h,glass,frame)=>rect(x+3,y+3,w,h,'#00000024')+rect(x,y,w,h,frame)+series(Math.floor((h-6)/7),j=>rect(x+3,y+4+j*7,w-6,4,j%3===1?'#cfe6e4':glass))+rect(x+w/2-5,y+h-9,10,9,'#2d4b58');
const WORK_ART={
  camp:l=>series(2+l,i=>{ const x=12+i*23%92,y=50+i%2*18;return artPath(`M${x} ${y+14}l11 -18l11 18Z`,['#d3743c','#3f7a86','#c9a53a','#7a5a92','#4f8a4a'][i])+artPath(`M${x+8} ${y+14}l3 -9l3 9Z`,'#3a2c24'); })+rect(100,74,14,3,'#6a4228')+artPath('M103 74l4 -9l4 9Z','#e8842c'),
  farm:l=>hut(14,44,42,34,'#e4d2a4','#8a5a35')+hut(66,50,34+l*5,28,'#dcc48e','#a3452f')+series(3,i=>rect(62+i*8,82,4,3,'#f6f0dc'))+rect(8,66,3,14,'#6a4228')+rect(5,62,9,5,'#c9a53a'),
  fishing:l=>rect(8,46,112,34,'#4c8f95')+series(6,i=>rect(16+i*18,54+i%3*7,8,1,'#a9dcd4'))+rect(20,60,50+l*10,5,'#a8834f')+series(1+l,i=>artPath(`M${26+i*22} 48l9 -8l9 8Z`,i%2?'#e8d8ac':'#c4543c')+rect(34+i*22,48,1.5,12,'#5a5146')),
  lakefood:l=>rect(16,46,96,34,'#8c3b2c')+series(6,i=>rect(21+i*15,52,9,10,'#ffdd83'))+rect(16,64,96,3,'#e0b25a')+artPath('M6 47l12 -12h92l12 12Z','#35605a')+(l>1?rect(34,24,60,14,'#8c3b2c')+series(4,i=>rect(39+i*14,28,8,6,'#ffdd83'))+artPath('M26 25l10 -10h56l10 10Z','#35605a'):'')+rect(57,66,14,14,'#4a2c22'),
  folk:l=>hut(8,48,32,30,'#e8dcc0','#55606a')+hut(88,48,32,30,'#e8dcc0','#55606a')+rect(48,38,5,42,'#9c3a2a')+rect(75,38,5,42,'#9c3a2a')+rect(44,42,40,7,'#c0452e')+artPath('M38 38l8 -9h36l8 9Z','#3f5a55')+series(2+l,i=>artDisc(46+i*36/(1+l),56,3,'#e2472f')),
  water:l=>rect(8,56,112,26,'#58b4c4')+series(5,i=>rect(16+i*21,64+i%2*8,10,1.5,'#e2f7f4'))+rect(20,20,5,48,'#e8e0c8')+rect(14,16,20,6,'#d8492f')+artLine('M28 22Q60 24 54 46T84 66','#f0b429',6)+(l>1?artLine('M28 28Q96 26 92 50T108 68','#d8492f',5):'')+(l>2?artPath('M80 40l12 -14l12 14Z','#4f8a4a'):''),
  cable:l=>artPath('M50 82L92 18L128 82Z','#7c9668')+artPath('M82 34L92 18L102 34L96 32L91 37Z','#eef0e4')+rect(8,58,30,22,'#d8d2c0')+rect(6,54,34,5,'#a3452f')+artLine('M22 52L92 20','#3f3a34',1.2)+series(1+l,i=>rect(34+i*16,48-i*7.3,11,9,['#d8492f','#f0b429','#3f7a86','#7a5a92'][i])+rect(36+i*16,50-i*7.3,7,4,'#cfe6e4')),
  hotel:l=>towerArt(34,42-l*8,60,38+l*8,'#ead9b8','#3f7a86',6,3+l)+towerArt(12,56,24,24,'#dcc8a0','#3f7a86',2,2)+towerArt(92,56,24,24,'#dcc8a0','#3f7a86',2,2)+rect(56,70,16,10,'#4a3a30'),
  ski:l=>artPath('M10 80V56L74 22H112V80Z','#dfe8ea')+artPath('M10 56L74 22H112L104 30H76L14 62Z','#5a87a8')+artPath('M20 78L96 44V78Z','#ffffff')+series(1+l,i=>rect(40+i*16,66-i*7,3,6,['#d8492f','#3f7a86','#f0b429','#7a5a92'][i])+rect(37+i*16,72-i*7,10,1.5,'#4a3a30')),
  spring:l=>hut(10,42,46,36,'#e2cfa6','#4a5a58')+series(1+l,i=>artDisc(74+i%2*28,58+Math.floor(i/2)*18,11,'#b9a888')+artDisc(74+i%2*28,58+Math.floor(i/2)*18,8.5,'#6fb5b8')+rect(72+i%2*28,40+Math.floor(i/2)*18,2,7,'#ffffffb0')+rect(77+i%2*28,37+Math.floor(i/2)*18,2,8,'#ffffff80')),
  funfair:l=>`<circle cx="46" cy="44" r="30" fill="none" stroke="#d8492f" stroke-width="3"/>`+series(4,i=>artLine(`M${(46-30*Math.cos(i*.785)).toFixed(1)} ${(44-30*Math.sin(i*.785)).toFixed(1)}L${(46+30*Math.cos(i*.785)).toFixed(1)} ${(44+30*Math.sin(i*.785)).toFixed(1)}`,'#e8d8ac',1.2))+series(8,i=>rect(+(43+30*Math.cos(i*.785)).toFixed(1),+(42+30*Math.sin(i*.785)).toFixed(1),7,6,['#f0b429','#3f7a86','#7a5a92','#4f8a4a'][i%4]))+artPath('M46 44L32 82h5L46 50L55 82h5Z','#5a5146')+series(l,i=>artPath(`M${80+i%2*22} ${80-Math.floor(i/2)*22}v-12l10 -10l10 10v12Z`,i%2?'#3f7a86':'#d8492f')+rect(88+i%2*22,68-Math.floor(i/2)*22,4,12,'#ffeab8')),
  zoo:l=>rect(8,48,112,34,'#a9c078')+rect(8,46,112,3,'#8a6a45')+series(9,i=>rect(12+i*13,46,2,16,'#8a6a45'))+series(l,i=>rect(26+i*30,34,3,34,'#e0b25a')+rect(26+i*30,30,9,5,'#e0b25a')+rect(18+i*30,58,14,8,'#e0b25a')+rect(18+i*30,64,2,14,'#c4923c')+rect(29+i*30,64,2,14,'#c4923c')+rect(21+i*30,60,3,3,'#8a5a35'))+rect(96,52,20,30,'#c4543c')+rect(100,64,12,18,'#3a2c24'),
  golf:l=>rect(6,46,116,36,'#7fae55')+artPath('M14 76q22 -26 50 -10t52 -12v18H14Z','#97c468')+artPath('M22 70q10 -8 22 0q-10 8 -22 0Z','#ecdcae')+series(l,i=>rect(54+i*24,46-i*3,1.5,24,'#f3ead4')+artPath(`M${55.5+i*24} ${46-i*3}l11 4l-11 4Z`,'#d8492f')+artDisc(54+i*24,71-i*3,2,'#35502e'))+rect(8,40,28,20,'#ead9b8')+artPath('M4 41l7 -9h22l7 9Z','#a3452f'),
  vineyard:l=>series(3,j=>rect(48,54+j*10,72,2,'#8a6a45')+series(9,i=>artDisc(51+i*8,53+j*10,3.5,i%2?'#5d7a45':'#6f8f4a')+artDisc(52+i*8,57+j*10,1.6,'#7a3a6a')))+rect(8,40-l*3,36,42+l*3,'#e6d6b4')+artPath(`M3 ${41-l*3}l9 -11h28l9 11Z`,'#7c3a48')+rect(19,62,14,20,'#5b3a30')+series(l,i=>artDisc(13+i*12,54,4,'#a8743f')),
  arena:l=>artPath(`M8 78V56Q64 ${26-l*4} 120 56V78Z`,'#d8dfe0')+artLine(`M8 56Q64 ${26-l*4} 120 56`,'#c4452f',5)+series(10,i=>rect(14+i*10.4,60,6,16,i%2?'#5f93a8':'#7fb0be'))+rect(50,64,28,18,'#2d4b58')+series(l,i=>rect(20+i*38,30,2,20,'#5a5146')+rect(16+i*38,28,10,4,'#ffe6a8')),
  lifemall:l=>rect(8,44-l*4,112,38+l*4,'#eecfd4')+rect(6,40-l*4,116,6,'#b0486a')+series(6,i=>rect(14+i*17,52-l*2,12,9,['#f0b429','#5f93a8','#d8492f','#7ab06a','#8a6ab0','#e58a4a'][i]))+artPath(`M44 ${41-l*4}L64 ${22-l*4}L84 ${41-l*4}Z`,'#f0b429')+rect(62,16-l*4,3,8,'#b0486a')+rect(46,66,36,16,'#cfe6e4'),
  hqtower:l=>glassTower(24,22-l*8,34,60+l*8,'#6f9ab8','#2d3f58')+glassTower(66,34-l*8,38,48+l*8,'#5f86a8','#2d3f58')+rect(16,70,96,12,'#c9ced0')+rect(56,48,12,5,'#2d3f58')+rect(38,14-l*8,3,10,'#c4452f'),
  foodhall:l=>rect(8,50,112,32,'#e6d3aa')+rect(6,44,116,8,'#c4452f')+series(4,i=>rect(14+i*27,56,20,5,['#f0b429','#3f7a86','#d8492f','#4f8a4a'][i])+rect(14+i*27,63,20,17,'#ffe6a8')+rect(18+i*27,68,5,6,'#8a5a35'))+(l>1?rect(30,32,68,12,'#e6d3aa')+series(5,i=>rect(35+i*13,35,8,5,'#557b86')):'')+pixelSign('美食',64,51,'#fff2cb',8),
  pcmall:l=>rect(18,40-l*7,92,42+l*7,'#c8d0d2')+series(2+l,j=>rect(18,46-l*7+j*13,92,5,j%2?'#e0ac34':'#3a69a0')+series(8,i=>rect(22+i*11,52-l*7+j*13,7,5,'#466a78')))+rect(98,28-l*7,10,40,'#d8492f')+pixelSign('电脑城',58,38-l*7,'#264c78',9),
  condo:l=>towerArt(16,34-l*8,40,48+l*8,'#e8d4b0','#a3563a',4,5+l)+towerArt(70,26-l*8,40,56+l*8,'#ead9bc','#a3563a',4,6+l)+series(3,i=>rect(58+i*4,76,3,6,'#699450')),
  multiplex:l=>rect(12,40,104,42,'#4a3550')+rect(12,36,104,6,'#f0b429')+series(2+l,i=>rect(17+i*20,48,15,18,['#d8492f','#3f7a86','#e0ac34','#4f8a4a','#c98aa0'][i])+rect(19+i*20,51,11,6,'#f3e2be'))+rect(50,70,28,12,'#2a1c30')+pixelSign('国际影城',64,33,'#8c2f2a',10),
  mall:l=>rect(10,42-l*5,108,40+l*5,'#e9dcc0')+rect(8,38-l*5,112,6,'#a83a2e')+series(1+l,j=>series(8,i=>rect(15+i*13,49-l*5+j*11,9,6,'#6f9aa8')))+rect(44,64,40,18,'#cfe6e4')+rect(62,64,3,18,'#7c6b56')+rect(40,60,48,4,'#f0b429')+pixelSign('百货大厦',64,34-l*5,'#a83a2e',9),
  office:l=>glassTower(40,30-l*9,48,52+l*9,'#5f93a8','#35505e')+rect(14,60,28,22,'#cfd6d4')+rect(86,64,28,18,'#cfd6d4')+series(3,i=>rect(18+i*8,65,5,8,'#5f93a8'))+rect(62,20-l*9,3,10,'#35505e'),
  bank:l=>rect(18,46-l*7,92,36+l*7,'#d8ccb0')+series(7,i=>rect(24+i*13,54-l*7,5,28+l*7,'#f3ead4'))+artPath(`M12 ${48-l*7}L64 ${30-l*7}L116 ${48-l*7}Z`,'#b9a888')+rect(34,62,60,9,'#1e2624')+series(9,i=>rect(37+i*6.2,64+i%3,4,4,i%3?'#e2472f':'#4fae5a')),
  expo:l=>artPath('M6 60Q64 '+(22-l*5)+' 122 60V82H6Z','#dfe6e4')+artLine('M6 60Q64 '+(22-l*5)+' 122 60','#3a69a0',5)+series(9,i=>rect(12+i*12,62,8,14,'#6f9aa8'))+series(2+l,i=>rect(14+i*24,30,1.5,18,'#5a5146')+rect(15+i*24,30,10,6,['#d8492f','#f0b429','#3f7a86','#4f8a4a','#7a5a92'][i])),
  grand:l=>towerArt(36,30-l*9,56,52+l*9,'#f0dfbd','#8a6a2c',6,5+l)+rect(22,66,84,16,'#d8c090')+rect(48,62,32,5,'#8a6a2c')+series(5,i=>artDisc(50+i*7,24-l*9,2,'#f4c430'))+rect(57,68,14,14,'#4a2c22'),
  skytower:l=>artPath('M58 82L62 30h4L70 82Z','#c4ccd0')+artPath('M44 82L62 60h4L84 82h-8L64 68L52 82Z','#9aa6ac')+artDisc(64,40-l*3,8+l,'#c4452f')+rect(54-l,40-l*3,20+l*2,2.5,'#ffe6a8')+artDisc(64,22-l*3,5,'#c4452f')+rect(63,-4-l*4,2,24,'#5a5146')+series(3,i=>rect(22+i*36,76,14,6,'#699450'))
};
Object.assign(SCENERY,{
  lakewater(x,y,w,h){
    return rect(x,y,w,h,'#a9b468')+`<rect x="${x+3}" y="${y+4}" width="${w-6}" height="${h-8}" rx="26" fill="#d6c59c"/><rect x="${x+7}" y="${y+8}" width="${w-14}" height="${h-16}" rx="22" fill="#4a96a0"/>`+
      series(16,i=>rect(x+24+(i*53)%(w-62),y+16+(i*23)%(h-34),14,1,i%3?'#7fc4c6':'#d4f1ea'))+
      [[34,40],[w-70,h-44]].map(([a,b])=>artPath(`M${x+a} ${y+b}h26l-5 6h-16Z`,'#8a5a35')+artPath(`M${x+a+12} ${y+b-2}v-16l11 16Z`,'#f6efdc')).join('');
  },
  plot(x,y,w,h,leaf,year,id){
    const p=PLOTS[id],o=plotOf(id),lake=p.region==='lake',floor=lake?'#c3c078':'#cfc6ac';
    let art=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${floor}"/>`;
    if(!o) return art+series(4,i=>rect(x+8+i*30,y+h-20,2,12,'#8a6a45'))+rect(x+6,y+h-16,106,2,'#b59a6a')+rect(x+44,y+26,40,22,'#f3e6c4')+rect(x+62,y+48,4,18,'#8a6a45')+pixelSign('招建',x+64,y+42,'#8c3b2c',12)+plainTree(x+18,y+h-22,leaf,.8)+plainTree(x+w-14,y+h-20,leaf,.8);
    if(!plotOpen(o)) return art+SCENERY.razed(x+4,y+4,w-8,h-8,leaf);
    return art+`<g transform="translate(${x} ${y-14})">${WORK_ART[o.type](o.lv)}</g>`+(lake?plainTree(x+8,y+h-4,leaf,.6)+plainTree(x+w-6,y+h-4,leaf,.6):'')+series(o.lv,i=>artDisc(x+w-8-i*8,y+7,3,'#f4c430'));
  }
});

/* 面板 */
function plotStatus(p){
  const o=plotOf(p.id);
  return !o?(state.level<p.level?p.level+' 级开放':SPOTS[p.spot]+' · 可建设'):plotOpen(o)?o.lv+' 级 · 月入 '+shortMoney(plotIncome(p.id)):'施工 · 剩 '+(o.until-state.day)+' 天';
}
for(const area of AREA_IDS) REGIONS[area].kit={
  all:()=>plotsOf(area),used:()=>plotsOf(area).filter(p=>plotOf(p.id)).length,art:'plot',paved:true,
  sign:p=>[plotOf(p.id)?.type,plotOf(p.id)?.lv,plotOpen(plotOf(p.id))].join(),
  tone:p=>!plotOf(p.id)?'#d9c79a':plotOpen(plotOf(p.id))?'#ffd257':'#c98a4a',
  count:()=>plotsOf(area).filter(p=>plotOf(p.id)).length+'/'+landsOf(area).length+' 建筑',
  tile:p=>{ const o=plotOf(p.id);return {cls:o?(plotOpen(o)?'open':'build'):state.level<p.level?'locked':'ready',name:o?VENUES[o.type].name:p.name,status:plotStatus(p),action:'plot',key:'plot'}; },
  head:g=>{
    const u=state.areas.ui[area],fest=u.fest?.until>state.day&&FESTS[area].find(f=>f[0]===u.fest.key);
    return kitHead(g,`<button class="btn tiny green" data-action="area-book" data-area="${area}">经营 ›</button><button class="btn tiny teal" data-action="area-advice" data-area="${area}">建筑推荐</button>`,
      `<b>人气 ${Math.round(u.heat)}</b><em>本月约 ${shortMoney(areaIncome(area))}</em><span>${fest?fest[1]+'还有 '+(u.fest.until-state.day)+' 天。':areaBuilt(area).length?areaSets(area).map(s=>'「'+s[0]+'」+'+s[2]+'%').join('　')||'凑齐一套搭配，全区都加收入。点「经营」看清单。':g.intro}</span>`);
  }
};
function kitHead(g,buttons,strip){
  return `<div class="map-title-wrap"><h2>${g.name}<span class="count-pill">${g.kit.count()}</span></h2><span class="map-sub">${g.area}</span></div>
    <div class="map-legend">${zoomHTML()}${buttons}${growButton(Object.keys(REGIONS).find(r=>REGIONS[r].name===g.name))}<button class="btn tiny gold" data-action="city">回到城市地图</button></div>
    <div class="land-strip">${strip}</div>`;
}
const partText=parts=>parts.map(([n,v])=>n+' '+(v>0?'+':'−')+Math.abs(v)+'%').join(' · ');
const names=list=>list.map(t=>VENUES[t].name).join('、');
const seasonText=w=>{ const top=Math.max(...w.season),low=Math.min(...w.season),at=n=>'春夏秋冬'[w.season.indexOf(n)];return top-low<.25?'四季平稳':at(top)+'天最旺，'+at(low)+'天最淡'; };
/* 建筑推荐：把全区空地一起考虑，挑先盖哪块、盖什么。算法是一处一处往上加，每次挑全区多赚最多（或回本最快）的那处，
   盖满后再逐处换换看，有更好的就换。邻居、抢客、整套搭配都按盖好以后的样子算。最多动用一半资金。 */
const ADVICE={rich:['赚得最多','先盖月收入高的'],fast:['回本最快','先盖投入小、见效快的']};
let adviceMode='rich';
function areaAdvice(area,mode=adviceMode){
  const ready=Object.fromEntries(Object.entries(state.areas.plots).filter(([k])=>PLOTS[k].region===area).map(([k,o])=>[k,{...o,until:0}]));
  const income=plots=>areaIncome(area,plots,state.day,1),lot=type=>({type,lv:1,until:0,paid:0,earned:0});
  const types=Object.values(VENUES).filter(w=>w.area===area&&w.level<=state.level),empty=new Set(plotsOf(area).filter(p=>!lotLocked(p)&&!plotOf(p.id)).map(p=>p.id));
  // 同一种最多两处，电视塔一座，已经盖好的也算；能盖的种类还少时放宽到四处，剩下的地留给以后解锁的。
  const built={},most=w=>w.id==='skytower'?1:types.length>7?2:4;
  for(const o of Object.values(ready)) built[o.type]=(built[o.type]||0)+1;
  const base=income(ready),picked={},score=(gain,cost)=>mode==='fast'?gain/cost:gain;
  let plots={...ready},now=base,room=Math.floor(state.cash/2);
  while(empty.size){
    let best=null;
    for(const id of empty) for(const w of types){
      if(w.cost>room||(built[w.id]||0)>=most(w)) continue;
      const gain=income({...plots,[id]:lot(w.id)})-now;
      // 三年回不了本的不推荐。
      if(gain*36<w.cost) continue;
      if(!best||score(gain,w.cost)>score(best.gain,best.w.cost)) best={id,w,gain};
    }
    if(!best) break;
    empty.delete(best.id);picked[best.id]=best.w;built[best.w.id]=(built[best.w.id]||0)+1;room-=best.w.cost;now+=best.gain;plots={...plots,[best.id]:lot(best.w.id)};
  }
  if(mode==='rich') for(const id of Object.keys(picked)) for(const w of types){
    if(w===picked[id]||w.cost>room+picked[id].cost||(built[w.id]||0)>=most(w)) continue;
    const next={...plots,[id]:lot(w.id)},sum=income(next);
    if(sum>now){ room+=picked[id].cost-w.cost;built[picked[id].id]--;built[w.id]=(built[w.id]||0)+1;picked[id]=w;plots=next;now=sum; }
  }
  const had=new Set(areaSets(area,ready).map(s=>s[0]));
  const rows=Object.entries(picked).map(([id,w])=>({id,w,cost:w.cost,gain:plotIncome(id,plots,state.day,1),parts:plotParts(id,plots),days:buildPlan(id,w.id).days})).sort((a,b)=>b.gain-a.gain);
  return {rows,cost:rows.reduce((n,r)=>n+r.cost,0),gain:now-base,left:empty.size,sets:areaSets(area,plots).filter(s=>!had.has(s[0]))};
}
function buildAdvice(area,mode,cost){
  const p=areaAdvice(area,mode);
  if(!p.rows.length||p.cost!==cost||p.cost>state.cash) return false;
  for(const r of p.rows) buildPlot(r.id,r.w.id);
  return true;
}
function openAdvice(area,mode=adviceMode){
  adviceMode=mode;
  const g=REGIONS[area],p=areaAdvice(area,mode);
  openModal(panelHead(g.name+' · 建筑推荐','资金 '+money(state.cash)+' · 最多动用一半')+
    `<div class="land-picks two">${Object.entries(ADVICE).map(([k,x])=>`<button class="land-pick ${mode===k?'on':''}" aria-pressed="${mode===k}" data-action="area-advice" data-area="${area}" data-key="${k}"><b>${x[0]}</b><small>${x[1]}</small></button>`).join('')}</div>
    <div class="info-banner">${p.rows.length?`推荐盖 ${p.rows.length} 处，全部开张后每月约多 <b>${money(p.gain)}</b>，约 ${Math.max(1,Math.ceil(p.cost/p.gain))} 个月回本。${p.sets.length?'凑成'+p.sets.map(s=>'「'+s[0]+'」全区 +'+s[2]+'%').join('、')+'。':''}${p.left?'还有 '+p.left+' 块空地，等资金或等级够了、能盖别的种类时再看，免得都盖成一样的。':''}`:
      plotsOf(area).some(x=>!lotLocked(x)&&!plotOf(x.id))?'现在的资金和等级，没有三年内能回本的。攒一攒再来。':'空地都盖满了。可以扩建已有的，或者开发下一期。'}</div>
    ${p.rows.length?`<button class="btn green wide" data-action="advice-build" data-area="${area}" data-key="${mode}" data-cost="${p.cost}">照推荐全盖 · ${money(p.cost)}</button>`:''}
    ${p.rows.map(r=>`<div class="shelf-row work-row"><span><b>${PLOTS[r.id].name} → ${r.w.icon} ${r.w.name}</b><small>${[SPOTS[PLOTS[r.id].spot]+' · 每月约 +'+money(r.gain)+' · '+r.days+' 天建成',partText(r.parts)].filter(Boolean).join('<br>')}</small></span>
      <button class="btn tiny green" data-action="plot-build" data-plot="${r.id}" data-type="${r.w.id}" data-back="advice">${money(r.cost)}</button></div>`).join('')}
    <p class="muted">每处的月收入按全部盖好以后算，已算上邻居、同类抢客、全区搭配。单盖一处后，推荐会按新的样子重算。</p>
    <div class="modal-actions"><button class="btn cream" data-action="area-book" data-area="${area}">经营账</button><button class="btn cream" data-action="region" data-region="${area}">看地图</button></div>`);
}
// 单块空地的推荐标签：回本最快、赚得最多、能凑成搭配。
function plotTags(id,plans){
  const fit=plans.filter(([,b])=>!b.reason&&b.gain>0);
  if(!fit.length) return {};
  const tags={},tag=(w,t)=>{ (tags[w.id]||=[]).push(t); };
  tag(fit.reduce((a,x)=>x[1].gain/x[1].cost>a[1].gain/a[1].cost?x:a)[0],'回本最快');
  tag(fit.reduce((a,x)=>x[1].gain>a[1].gain?x:a)[0],'赚得最多');
  const area=PLOTS[id].region,plots=Object.fromEntries(Object.entries(state.areas.plots).map(([k,o])=>[k,{...o,until:0}])),had=areaSets(area,plots).map(s=>s[0]);
  for(const [w] of fit) for(const s of areaSets(area,{...plots,[id]:{type:w.id,lv:1,until:0}})) if(!had.includes(s[0])) tag(w,'凑成「'+s[0]+'」');
  return tags;
}
function openParcel(id,razing=false){
  const p=PLOTS[id],o=plotOf(id);
  if(!p) return;
  const sub=REGIONS[p.region].name+' · '+SPOTS[p.spot]+' · 资金 '+money(state.cash);
  const near=p.near.filter(n=>!lotLocked(PLOTS[n])).map(n=>PLOTS[n].name+(plotOf(n)?'（'+VENUES[plotOf(n).type].name+'）':'')).join('、');
  if(!o){
    const plans=Object.values(VENUES).filter(w=>w.area===p.region).map(w=>[w,buildPlan(id,w.id)]).sort((a,b)=>(a[0].level>state.level)-(b[0].level>state.level)||b[1].gain/b[1].cost-a[1].gain/a[1].cost);
    const tags=plotTags(id,plans);
    plans.sort((a,b)=>(tags[b[0].id]?1:0)-(tags[a[0].id]?1:0));
    return openModal(panelHead(p.name+' · 盖什么',sub)+`<div class="info-banner">邻居：${near}。喜欢挨着的加收入，冤家减收入；同一种盖多了会互相抢客。</div>
      <button class="btn teal wide" data-action="area-advice" data-area="${p.region}">看全区建筑推荐 ›</button>
      ${plans.map(([w,b])=>`<div class="shelf-row work-row"><span><b>${w.icon} ${w.name}${(tags[w.id]||[]).map(t=>`<i class="pick-tag">${t}</i>`).join('')} · 每月约 ${b.gain<0?'−':'+'}${money(Math.abs(b.gain))}</b><small>${[partText(b.parts),'喜欢'+names(w.likes)+(w.hates.length?'，怕'+names(w.hates):''),seasonText(w)+'，'+SPOTS[w.spot]+'最好',b.days+' 天建成'].filter(Boolean).join('<br>')}</small></span>
        <button class="btn tiny green" data-action="plot-build" data-plot="${id}" data-type="${w.id}" ${b.reason?'disabled':''}>${b.reason&&b.reason!=='资金不足'?b.reason:money(b.cost)}</button></div>`).join('')}
      <p class="muted">月收入按全年平均算，已计入对邻居和全区搭配的影响。</p>`);
  }
  const w=VENUES[o.type],up=plotUpgrade(id);
  openModal(panelHead(w.icon+' '+w.name,p.name+' · '+sub)+`<div class="info-banner">${w.line}</div>
    ${plotOpen(o)?`<div class="sum-grid"><div class="sum-cell"><span>本季每月</span><b>${money(plotIncome(id))}</b></div><div class="sum-cell"><span>等级</span><b>${o.lv} / ${PLOT_MAX}</b></div>
      <div class="sum-cell"><span>投入</span><b>${money(o.paid)}</b></div><div class="sum-cell"><span>已进账</span><b>${money(o.earned)}</b></div></div>
    <p class="muted">${partText(plotParts(id))||'没有加成也没有拖累'}。${seasonText(w)}。喜欢${names(w.likes)}${w.hates.length?'，怕'+names(w.hates):''}。</p>
    ${razing?`<div class="info-banner"><b>拆掉只收回 ${money(round50(o.paid*.3))}，不能反悔。</b></div>`:''}
    <div class="modal-actions">${razing?`<button class="btn red" data-action="plot-raze" data-plot="${id}">确认拆掉</button><button class="btn cream" data-action="plot" data-plot="${id}">不拆了</button>`:
      `<button class="btn green" data-action="plot-up" data-plot="${id}" ${up.reason?'disabled':''}>${up.reason||'扩建 '+money(up.cost)+' · 每月约 +'+money(up.gain)}</button><button class="btn cream" data-action="plot-ask" data-plot="${id}">拆掉重盖</button>`}</div>`:
    `<div class="info-banner">施工中，${getDate(o.until).str}开张。</div>`}`);
}
function openArea(area){
  const g=REGIONS[area],u=state.areas.ui[area],fest=festPlan(area),b=boostPlan(area),have=new Set(areaBuilt(area).map(p=>plotOf(p.id).type)),target=heatTarget(area);
  openModal(panelHead(g.name+' · 经营','人气 '+Math.round(u.heat)+' · 资金 '+money(state.cash))+
    `<div class="sum-grid"><div class="sum-cell"><span>本月底预计进账</span><b>${money(areaIncome(area))}</b></div><div class="sum-cell"><span>人气正往</span><b>${Math.round(target)} ${target>u.heat+1?'▲':target<u.heat-1?'▼':'■'}</b></div>
      <div class="sum-cell"><span>累计投入</span><b>${money(u.spent)}</b></div><div class="sum-cell"><span>累计进账</span><b>${money(u.earned)}</b></div></div>
    <button class="btn green wide" data-action="area-boost" data-area="${area}" data-cost="${b.cost}" ${b.n?'':'disabled'}>${b.n?'一键扩建 '+b.n+' 次 · '+money(b.cost)+' · 每月约 +'+money(b.gain):areaBuilt(area).length?'没有办得起的扩建（最多动用一半资金）':'先盖一处'}</button>
    <button class="btn teal wide" data-action="area-advice" data-area="${area}">建筑推荐 · 空地盖什么 ›</button>
    <div class="section-title">定价</div><div class="land-picks">${Object.entries(AREA_PRICES).map(([k,x])=>`<button class="land-pick ${u.price===k?'on':''}" aria-pressed="${u.price===k}" data-action="area-price" data-area="${area}" data-key="${k}"><b>${x[0]}</b><small>${x[3]}</small></button>`).join('')}</div>
    <div class="section-title">办活动 · ${FEST_DAYS} 天，相关建筑收入 +${FEST_BOOST}%</div><div class="land-picks two">${FESTS[area].map(f=>`<button class="land-pick" data-action="area-fest" data-area="${area}" data-key="${f[0]}" ${fest.reason?'disabled':''}><b>${f[1]}</b><small>${names(f[2])}<br>${fest.reason||money(fest.cost)}</small></button>`).join('')}</div>
    <div class="section-title">搭配 · 凑齐全区加收入</div>${AREA_SETS[area].map(s=>`<div class="shelf-row"><span><b>${s[1].every(t=>have.has(t))?'✓ ':''}${s[0]} · +${s[2]}%</b><small>${s[1].map(t=>(have.has(t)?'✓':'○')+VENUES[t].name).join('　')}</small></span></div>`).join('')}
    <p class="muted">${area==='lake'?'每建成一处自己的楼盘，南湖收入 +2%，最多 +12%。':'每持股一家企业，新城收入 +3%，最多 +15%。'}现在 +${areaLink(area)}%。品种越多、等级越高，人气越旺。</p>
    <div class="modal-actions"><button class="btn cream" data-action="region" data-region="${area}">看地图</button><button class="btn cream" data-action="holdings">投资总览</button></div>`);
}
