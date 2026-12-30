'use strict';

/* ============================================================
   数据配置
   ============================================================ */
const DAY_MS = 1250;
// 每次发布加一。存档里记着它：旧页面不会去碰新版本写的存档。
const BUILD = 172, VERSION = '0.18.0';
const SAVE_KEY = 'xiaolaoban_90s_city_v3';
const PREVIOUS_SAVE_KEY = 'xiaolaoban_90s_street_v2';
const LEGACY_SAVE_KEY = 'xiaolaoban_90s_street_proto_v1';
const STREET = '梧桐街';
const RUMOR_DAY = 24;
const MOVE_DAY = 98;
const OFFICE_DELAY = 60;

const LEVELS = {
  1:{title:'小老板',unlock:'小铺租赁 · 八种小生意'},
  2:{title:'街面个体户',unlock:'站前街 · 中铺 · 小铺购买 · 照相馆、卡带铺'},
  3:{title:'街面能人',unlock:'职校南街 · 中铺购买 · 传呼台、旱冰场、街机厅'},
  4:{title:'街区老板',unlock:'建设路 · 整栋出租 · 批发部、歌舞厅'},
  5:{title:'城里老板',unlock:'整栋购买 · 电脑行、婚纱影楼、大酒店'},
  6:{title:'连锁掌柜',unlock:'沿江路 · 家具城、老茶楼 · 1998 年起可开小网吧'},
  7:{title:'商会理事',unlock:'演艺中心、旅行社 · 商会联营'},
  8:{title:'商界名人',unlock:'百花大道、西郊新城 · 通信商城'},
  9:{title:'商会领头人',unlock:'会展中心 · 世纪工程'},
  10:{title:'城市合伙人',unlock:'世纪大厦 · 城市纪念册'}
};
const GOALS = [
  null,null,
  {shops:2,fame:100,profit:20000},
  {shops:3,fame:400,profit:80000},
  {shops:5,fame:800,profit:250000},
  {shops:6,fame:1200,profit:800000},
  {shops:10,fame:1700,profit:1800000,streets:3,types:7},
  {shops:14,fame:2300,profit:3800000,streets:4,types:10},
  {shops:18,fame:3000,profit:7800000,streets:4,types:12},
  {shops:23,fame:3800,profit:15000000,streets:5,types:15},
  {shops:28,fame:4600,profit:30000000,streets:5,types:18,flagships:3}
];
const FAME_TIERS = [
  {min:0, name:'无名小巷', bonus:0},
  {min:100, name:'街坊都知道', bonus:0.05},
  {min:400, name:'小有名气', bonus:0.10},
  {min:800, name:'人气街', bonus:0.25},
  {min:1200, name:'全城人气街', bonus:0.45},
  {min:1300, name:'城市地标', bonus:0.70}
];
const HARD = [
  {name:'毛坯', cost:0, bonus:0, price:1},
  {name:'简装', cost:2000, bonus:6, price:1.02},
  {name:'精装', cost:6000, bonus:12, price:1.05},
  {name:'体面', cost:15000, bonus:18, price:1.09},
  {name:'扩厅', cost:32000, bonus:22, price:1.13},
  {name:'旗舰', cost:64000, bonus:26, price:1.18}
];
const EQUIP = [
  {name:'基础', costMult:0, bonus:0, conv:0, maint:0},
  {name:'小改', costMult:0.4, bonus:8, conv:0.05, maint:0.005},
  {name:'升级', costMult:1.0, bonus:14, conv:0.10, maint:0.01},
  {name:'添置', costMult:1.45, bonus:18, conv:0.14, maint:0.014},
  {name:'换代', costMult:2, bonus:21, conv:0.18, maint:0.019},
  {name:'成套', costMult:2.65, bonus:24, conv:0.23, maint:0.025}
];
const SIZE_TYPES = {
  small:{name:'小铺', rent:600, buy:20000, slots:1, hardFactor:0.6},
  medium:{name:'中铺', rent:2000, buy:60000, slots:2, hardFactor:1.0},
  large:{name:'整栋', rent:6000, buy:200000, slots:3, hardFactor:1.8}
};
const ROLE_BASE = {'店员':600, '技术员':1000, '理发师':900, '放映员':900, '厨师':1100, '店长':1500, '摄影师':1050};

const BUILDINGS = {
  school:{id:'school', name:'学校', icon:'🏫', traffic:400, consume:0.8, group:'学生、家长', police:65, bpros:45, tone:'#c9953d', desc:'放学高峰；寒暑假人流 ×0.4'},
  home:{id:'home', name:'居民小区', icon:'🏘️', traffic:300, consume:1.0, group:'家庭、老人', police:85, bpros:40, tone:'#ad6047', desc:'全天平稳，周末 +10%'},
  office:{id:'office', name:'写字楼', icon:'🏢', traffic:350, consume:1.3, group:'白领', police:75, bpros:50, tone:'#4e6f90', desc:'工作日 +20%，周末 -30%'},
  police:{id:'police', name:'派出所', icon:'🚓', traffic:0, consume:0, group:'治安', police:0, bpros:35, tone:'#3c675f', safe:true, desc:'本街发生纠纷时，有 40% 的机会由巡逻队直接化解。'}
};

/* 各客源的消费节奏由 dailyTraffic 结算。 */
const CITY_SOURCES = [
  ['rail','火车站','🚂',480,1.05,'旅客、接站人',68,57,'#96483a','春运和暑运客流增加，行李寄存、住宿需求大。'],
  ['bus','客运站','🚌',325,.94,'短途客、司机',63,36,'#39705d','赶集日增开小巴，早点摊最先忙起来。'],
  ['hotel','招待所','🛎',195,1.2,'出差客、游客',78,40,'#5d6991','夏季旅行团入住。前台的电话总在响。'],
  ['market','集贸市场','🍊',355,.9,'小商贩、街坊',57,42,'#ac5831','每逢五、十赶大集，零售和修配最忙。'],
  ['factory','纺织厂','🏭',470,.92,'三班工人',74,50,'#9e5239','每月十日发薪，连续三天工人集中采购。'],
  ['yards','货运场','🚛',270,1.1,'货车司机、批发商',62,38,'#9d783c','工作日货车排长队，批发和修理有客源。'],
  ['ferry','轮渡码头','⛴',330,1.12,'游客、船员',70,53,'#316387','五至九月加开夜航，游人多。'],
  ['garden','江滨公园','🌳',265,1.04,'家庭、情侣',82,45,'#487a4d','周末野餐、照相、喝冷饮。'],
  ['venue','露天舞池','🎶',220,1.15,'舞迷、年轻人',65,47,'#8c4778','周末办舞会，带动音像和夜宵。'],
  ['college','师范学院','🎓',385,.9,'大学生、教师',79,54,'#397676','开学季忙，寒暑假学生减少。'],
  ['square','百花广场','⛲',420,1.23,'逛街客、家庭',83,65,'#904a64','周末喷泉表演，全家一块儿出门。'],
  ['exhibition','展览馆','🏛',330,1.42,'外商、参展商',88,66,'#5c639b','每月十五到十九日开订货会，商务客翻倍。'],
  ['bank','金融街','🏦',280,1.55,'职员、商户',93,62,'#356553','工作日的正装客最肯为效率掏钱。']
];
const EXPANSION_SOURCES = [
  ['clinic','街坊卫生站','✚',195,1.00,'晨诊病患、陪诊家属',83,35,'#367e77','工作日门诊人多；休息日只留值班窗口。','office'],
  ['library','少年阅览室','📚',160,.88,'学生、借书街坊',78,38,'#a67a3c','周日开放半天，学生和家长集中到访。','school'],
  ['post','邮电支局','✉',220,1.13,'收寄包裹的旅客、商户',80,43,'#4b7447','每逢赶集日加开邮包窗口。','office'],
  ['depot','行李寄存处','🧳',180,1.02,'换乘旅客、跑单商贩',72,32,'#926447','春运、暑运行李格往往不够用。','hotel'],
  ['workshop','机修车间','⚙',270,1.03,'机修工、车队、采购员',68,42,'#866148','发薪后 3 天，车队与厂工集中检修。','factory'],
  ['canteen','职工食堂','🍚',215,.85,'换班职工、家属',75,36,'#9b654c','工作日饭点最忙，休息日客流回落。','market'],
  ['fish','江鲜早市','🐟',255,.96,'船工、买鲜货的街坊',61,38,'#35788b','逢集加摊，买鲜货的街坊更多。','market'],
  ['pier','滨江步道','🌉',225,1.07,'乘凉街坊、周末游客',75,45,'#4c856b','周末更热闹，夏季傍晚客流尤其旺。','garden'],
  ['cinema','老城礼堂','🎬',280,1.20,'影迷、演出观众',77,51,'#8d5277','休息日加映，散场后带动夜间消费。','venue'],
  ['hub','商务服务站','📠',260,1.32,'办展人员、商务客',90,55,'#526693','订货会期间加开公用传真和打字柜台。','exhibition']
];
CITY_SOURCES.push(...EXPANSION_SOURCES);
// 改建后才会出现的新地标。base 是同类老建筑：适配业态、淡旺季都从它那里继承。
const LANDMARK_SOURCES = [
  ['terminal','客运枢纽','🚏',470,1.08,'换乘旅客、长途司机',74,52,'#2f6f73','铁路公路一站换乘，逢赶集日加开班车。','bus'],
  ['bazaar','小商品城','🧦',510,.98,'批发商、赶集街坊',63,54,'#a4502f','三层档口，逢五、十外地客来打包进货。','market'],
  ['mall','购物中心','🛍',500,1.28,'逛街客、家庭',85,64,'#8a4a78','自动扶梯和冷气，周末全家出门逛。','square'],
  ['estate','商品房小区','🏘',420,1.16,'新住户、装修队',82,50,'#b0643f','新住户多，休息日添置家当。','home'],
  ['bridge','过江大桥','🌁',450,1.10,'过江客、司机、游人',74,56,'#3f6480','两岸的人走路就能过江，寒暑假游客更多。','rail'],
  ['campus','师范大学','🏫',500,.98,'大学生、教授',81,62,'#2f6b78','升格后扩招，开学季最忙，寒暑假清静。','college'],
  ['telecom','电信大楼','📡',330,1.38,'办号的市民、商户',90,58,'#41618f','装机、放号、交话费，展会期间更忙。','hub'],
  ['stadium','文化宫','🏀',370,1.16,'球迷、舞迷、学生',74,55,'#8b5a2f','周末有比赛和舞会，散场后一条街都是人。','cinema'],
  ['logistics','配送中心','📦',380,1.12,'司机、配货员、批发商',66,48,'#8a7234','工作日整天有车进出，配货单贴满黑板。','yards']
];
// 三期才有的新年代地标，同样按 base 继承淡旺季和适配。
const THIRD_LANDMARKS = [
  ['skyline','高层公寓','🏙',460,1.24,'白领住户、租客',86,56,'#5a7391','电梯直上二十六层，晚归的住户习惯下楼买点吃的。','home'],
  ['hospital','人民医院','🏥',430,1.12,'病人、陪护家属',88,54,'#3d8580','门诊楼一早就排队，陪护家属三餐都在街上解决。','clinic'],
  ['foodcourt','美食广场','🍢',440,1.10,'食客、下班职工',76,52,'#b85c32','四十个档口共用一片桌椅，饭点要端着盘子等位。','canteen'],
  ['hyper','仓储大卖场','🛒',540,1.06,'采购家庭、小店主',80,54,'#a8472f','免费班车拉来整车顾客，逢五逢十搞特价。','market'],
  ['express','快递分拨中心','📮',360,1.14,'快递员、发货商户',72,46,'#8b6a3a','流水线转到半夜，网上接单的商户都来这里发货。','depot'],
  ['creative','创意工场','🎨',350,1.26,'设计师、摄影师、访客',80,55,'#7a5a8c','老车间刷白了墙，变成工作室、展厅和咖啡吧。','workshop'],
  ['theater','江城大剧院','🎭',410,1.34,'观众、演职人员',86,64,'#8c3f55','夜场散戏后，带着节目单的人把周围坐满。','cinema'],
  ['sportpark','体育公园','⚽',400,1.08,'球友、跑步的街坊',82,53,'#4b7d49','灯光球场开到晚上十点，周末要提前排场地。','garden'],
  ['techpark','软件园','💾',480,1.38,'程序员、创业者',90,60,'#466a9c','玻璃楼里半夜还亮着灯，工作日的午饭能排出半条街。','hub'],
  ['museum','城市博物馆','🏺',390,1.18,'参观者、旅行团',88,62,'#8a6b4a','老街坊捐来的旧物件都在里头，办大展时客流翻倍。','exhibition']
];
// 四到六期的新地标。
const SOUTH_LANDMARKS = [
  ['nightmarket','夜市街','🏮',470,1.05,'宵夜客、摆摊的街坊',70,50,'#b4472f','天一擦黑灯笼全亮，油烟和叫卖声一直到后半夜。','market'],
  ['conference','会展中心','🎪',500,1.40,'参展商、采购团',90,62,'#3f6f8f','一个展接一个展，搭台的、参展的、订货的都要吃住。','exhibition'],
  ['funfair','游乐园','🎡',480,1.18,'带孩子的家庭、情侣',84,58,'#a8567d','摩天轮转一圈能看见整条街，周末排队排到路口。','venue'],
  ['bookcity','图书城','📖',400,1.08,'学生、爱书的街坊',86,56,'#7b6137','四层楼全是书，周末有签售，地上坐满看书的人。','library'],
  ['autocity','汽车城','🚗',380,1.42,'看车的、修车的、车队',74,54,'#4d6275','一排玻璃展厅，后院就是保养车间。','workshop'],
  ['outlet','名品折扣城','👜',540,1.34,'逛街客、外地游客',86,60,'#8a4560','换季打折那几天，停车场停的都是外地车。','square'],
  ['grandhotel','国际大酒店','🛎',360,1.52,'商务客、旅行团',90,64,'#8c6a35','门童拉开玻璃门，大堂里有人弹钢琴。','hotel'],
  ['youthflat','青年公寓','🛋',490,1.06,'刚上班的年轻人',78,52,'#4f7f8a','小单间住得满满当当，楼下的店越晚越热闹。','home'],
  ['ecommerce','电商产业园','💻',450,1.30,'店主、客服、打包工',80,56,'#5c5a9a','打包胶带的声音没停过，下午四点快递车准时来拉货。','hub'],
  ['cityhall','市民中心','🏛',430,1.16,'办事的市民、职员',94,60,'#5f7a5a','一个大厅办所有手续，等叫号的人顺便在街上转转。','office']
];
LANDMARK_SOURCES.push(...THIRD_LANDMARKS,...SOUTH_LANDMARKS);
CITY_SOURCES.push(...LANDMARK_SOURCES);

for(const [id,name,icon,traffic,consume,group,police,bpros,tone,desc,art] of CITY_SOURCES){
  BUILDINGS[id]={id,name,icon,traffic,consume,group,police,bpros,tone,desc,art};
}
for(const source of LANDMARK_SOURCES) BUILDINGS[source[0]].base=source.at(-1);

const BIZ = {
  xiaomaibu:{id:'xiaomaibu', name:'小卖部', tier:1, size:'small', build:3000, traffic:100, conv:0.75, price:4, basePros:10, adapt:{school:1.3, home:1.0}, icon:'🏪', color:'#c9793a', desc:'汽水、瓜子、玻璃弹珠，学生和街坊天天来。'},
  wenjudian:{id:'wenjudian', name:'文具店', tier:1, size:'small', build:3000, traffic:90, conv:0.70, price:3, basePros:10, adapt:{school:1.4, home:0.95}, icon:'✏️', color:'#406a9e', desc:'作业本、橡皮、贴纸，守在学校门口最稳。'},
  baokanting:{id:'baokanting', name:'报刊亭', tier:1, size:'small', build:2000, traffic:80, conv:0.70, price:2, basePros:8, adapt:{office:1.25, school:0.85, home:0.9}, icon:'📰', color:'#6d8052', desc:'报纸、杂志、连环画，白领路过顺手买一份。'},
  zaodiantan:{id:'zaodiantan', name:'早点摊', tier:1, size:'small', build:2500, traffic:120, conv:0.70, price:3, basePros:8, adapt:{home:1.25, office:1.0, school:0.85}, icon:'🥟', color:'#c9653f', desc:'豆浆油条茶叶蛋，早起的人离不开这一口。'},
  zahuo:{id:'zahuo', name:'杂货铺', tier:1, size:'small', build:3500, traffic:90, conv:0.70, price:6, basePros:10, adapt:{home:1.25, school:0.85}, icon:'🧺', color:'#a06a44', desc:'锅碗瓢盆、针头线脑，过日子缺啥来这儿。'},
  xiuxiu:{id:'xiuxiu', name:'修鞋修表', tier:1, size:'small', build:2000, traffic:50, conv:0.80, price:8, basePros:8, adapt:{home:1.15, school:0.85}, icon:'🛠️', color:'#7b6b5f', desc:'修修补补又三年，手艺好就有回头客。'},
  xiuche:{id:'xiuche', name:'修车铺', tier:1, size:'small', build:3000, traffic:60, conv:0.60, price:5, basePros:8, adapt:{school:1.15, home:0.95, office:0.9}, icon:'🚲', color:'#b34f45', desc:'打气补胎配钥匙，学生骑车路过常光顾。'},
  lifadian:{id:'lifadian', name:'理发店', tier:2, size:'small', build:5000, traffic:60, conv:0.80, price:12, basePros:18, adapt:{home:1.25, office:1.1}, icon:'💈', color:'#b84d73', special:'理发师', desc:'剪头烫头吹发型，街坊每月都要来一次。'},
  caifeng:{id:'caifeng', name:'裁缝铺', tier:2, size:'small', build:5000, traffic:50, conv:0.70, price:15, basePros:18, adapt:{home:1.2, office:0.9}, icon:'🧵', color:'#8c5fa3', desc:'改裤脚、做衬衫，手巧的裁缝不愁客。'},
  wujin:{id:'wujin', name:'五金店', tier:2, size:'small', build:6000, traffic:70, conv:0.60, price:15, basePros:18, adapt:{home:1.1, school:0.9}, icon:'🔧', color:'#667787', desc:'螺丝、灯泡、水管、油漆，装修修东西都来。'},
  lengyin:{id:'lengyin', name:'冷饮店', tier:2, size:'small', build:5500, traffic:80, conv:0.70, price:5, basePros:18, adapt:{school:1.3, home:1.0, office:1.0}, icon:'🍧', color:'#2f8fa3', desc:'冰棍、汽水、刨冰，夏天最受欢迎的铺子。'},
  liangyou:{id:'liangyou', name:'粮油店', tier:2, size:'small', build:6000, traffic:70, conv:0.60, price:14, basePros:18, adapt:{home:1.25}, icon:'🌾', color:'#b18a3c', desc:'米面粮油，居民小区里的刚需生意。'},
  taiqui:{id:'taiqui', name:'台球室', tier:2, size:'medium', build:12000, traffic:90, conv:0.60, price:12, basePros:18, adapt:{school:1.25, office:0.95}, icon:'🎱', color:'#2f7453', desc:'几张大案子，台费不贵，年轻人一泡一下午。'},
  luxiang:{id:'luxiang', name:'录像厅', tier:2, size:'medium', build:15000, traffic:100, conv:0.50, price:15, basePros:18, adapt:{school:1.1, home:1.0}, icon:'📼', color:'#5e4691', special:'放映员', desc:'港片武侠片循环放，门口总有人探头问“下一场啥”。'},
  jieji:{id:'jieji', name:'街机厅', tier:3, size:'medium', build:25000, traffic:140, conv:0.50, price:4, basePros:28, adapt:{school:1.45, home:0.85}, icon:'🕹️', color:'#c43f2f', special:'技术员', desc:'《街头霸王》《拳皇》一摆上，放学后别想有空机。'},
  /* 4 级业态：中铺 / 小铺 */
  dapaidang:{id:'dapaidang', name:'大排档', tier:4, size:'medium', build:25000, traffic:110, conv:0.60, price:15, basePros:40, adapt:{home:1.25, office:1.0, school:0.9}, icon:'🍻', color:'#a84a32', special:'厨师', desc:'炒粉、烤串、啤酒，夜宵一直热闹到后半夜。'},
  xiaochaoshi:{id:'xiaochaoshi', name:'小超市', tier:4, size:'medium', build:30000, traffic:150, conv:0.70, price:15, basePros:40, adapt:{home:1.3, office:1.15, school:0.9}, icon:'🛒', color:'#2f7d6b', desc:'货架一排排摆开，油盐酱醋日用百货都能一次买齐。'},
  zhensuo:{id:'zhensuo', name:'诊所药房', tier:4, size:'medium', build:25000, traffic:80, conv:0.80, price:20, basePros:40, adapt:{home:1.25, office:0.95, school:0.9}, icon:'💊', color:'#4f8a5b', desc:'量血压、拿常用药，街坊小毛病先来这里看看。'},
  yinxiangdian:{id:'yinxiangdian', name:'音像店', tier:4, size:'small', build:12000, traffic:60, conv:0.60, price:15, basePros:40, adapt:{school:1.25, home:1.1, office:0.9}, icon:'💿', color:'#7b4f9e', desc:'磁带、CD、海报，年轻人追星淘碟的老地方。'},
  jiadianweixiu:{id:'jiadianweixiu', name:'家电维修', tier:4, size:'small', build:10000, traffic:50, conv:0.80, price:25, basePros:40, adapt:{home:1.15, office:1.05}, icon:'📺', color:'#56687a', desc:'修电视、修风扇、修收录机，手艺好就不怕没生意。'},
  mianbaofang:{id:'mianbaofang', name:'面包房', tier:4, size:'small', build:12000, traffic:70, conv:0.70, price:15, basePros:40, adapt:{home:1.2, office:1.15, school:0.9}, icon:'🥐', color:'#c28a3a', desc:'奶油蛋糕和刚出炉的面包，整条街都闻得到香味。'},
  lvguang:{id:'lvguang', name:'旅馆', tier:4, size:'large', build:70000, traffic:70, conv:0.80, price:40, basePros:40, adapt:{home:1.15, office:1.1, school:0.9}, icon:'🛏️', color:'#6b5b95', desc:'南来北往的旅客落脚处，街坊来客和出差的人都住这儿。'},
  pifabu:{id:'pifabu', name:'批发部', tier:4, size:'large', build:60000, traffic:100, conv:0.60, price:30, basePros:40, adapt:{home:1.1, office:1.0}, icon:'📦', color:'#7a6a4f', desc:'成箱进货、整批出货，街上的小卖部和杂货铺都从这儿拿货。'},
  /* 5 级业态：整栋 */
  dajiudian:{id:'dajiudian', name:'大酒店', tier:5, size:'large', build:300000, traffic:60, conv:0.70, price:300, basePros:55, adapt:{office:1.3, home:0.9, school:0.8}, icon:'🏨', color:'#1f5c8a', special:'店长', desc:'整条街最气派的门脸，请客办酒都往这儿带。'},
  baihuo:{id:'baihuo', name:'百货商场', tier:5, size:'large', build:200000, traffic:150, conv:0.70, price:80, basePros:55, adapt:{home:1.2, office:1.2}, icon:'🏬', color:'#b34a54', desc:'一层到三层什么都有，周末一家人能逛上半天。'},
  yingcheng:{id:'yingcheng', name:'影城', tier:5, size:'large', build:150000, traffic:100, conv:0.60, price:35, basePros:55, adapt:{school:1.2, home:1.05}, icon:'🎬', color:'#5b3f8c', special:'放映员', desc:'两块大银幕，新片首映夜门口挤满了人。'},
  dafandian:{id:'dafandian', name:'大饭店', tier:5, size:'large', build:160000, traffic:100, conv:0.70, price:50, basePros:55, adapt:{office:1.3, home:1.05}, icon:'🍽️', color:'#9f4130', special:'厨师', desc:'红地毯、大圆桌、包间和大堂，办席都认这块招牌。'}
};

/* 拓展业态。年代开放的是额外选择，升级和通关不依赖等待特定年份。 */
Object.assign(BIZ, {
  douhua:{id:'douhua',name:'豆花铺',tier:1,size:'small',build:2200,traffic:115,conv:.68,price:3,basePros:9,adapt:{home:1.4,school:.85,office:.75},icon:'🥣',color:'#ae673d',desc:'铝锅揭盖，甜的放白糖，咸的淋辣油。'},
  photo:{id:'photo',name:'照相馆',tier:2,size:'small',build:6800,traffic:42,conv:.62,price:20,basePros:18,adapt:{home:1.1,school:.95,office:1.2},icon:'📷',color:'#556581',desc:'海鸥相机、红蓝幕布，一卷胶片要省着拍。'},
  tape:{id:'tape',name:'卡带铺',tier:2,size:'small',build:5600,traffic:83,conv:.58,price:9,basePros:19,adapt:{school:1.35,home:.92,office:.8},icon:'📻',color:'#944b75',desc:'玻璃柜里排满了磁带，铅笔能倒带。'},
  pager:{id:'pager',name:'传呼台',tier:3,size:'small',build:9600,traffic:68,conv:.65,price:14,basePros:24,adapt:{office:1.4,home:1.05},icon:'📟',color:'#2d6b6a',desc:'“请速回电。”柜台边的公用电话一刻也不停。'},
  print:{id:'print',name:'打字复印',tier:3,size:'small',build:8800,traffic:95,conv:.74,price:9,basePros:23,adapt:{school:1.1,office:1.4,home:.65},icon:'🖨️',color:'#4d6894',desc:'五笔打字、油印试卷，一摞红头文件等着取。'},
  noodle:{id:'noodle',name:'牛肉面馆',tier:3,size:'medium',build:17500,traffic:125,conv:.68,price:10,basePros:26,adapt:{office:1.05,home:1.15,school:.85},icon:'🍜',color:'#ae492a',special:'厨师',desc:'大搪瓷碗盛面，倒半勺辣子，热汤管够。'},
  skate:{id:'skate',name:'旱冰场',tier:3,size:'medium',build:21500,traffic:105,conv:.66,price:9,basePros:28,adapt:{school:1.45,home:1.05},icon:'🛼',color:'#355e90',desc:'一双四轮鞋，两盏彩灯，跟着鼓点倒滑。'},
  karaoke:{id:'karaoke',name:'歌舞厅',tier:4,size:'medium',build:36000,traffic:88,conv:.6,price:28,basePros:36,adapt:{office:1.15,home:1},icon:'🎤',color:'#943f7e',desc:'迪斯科灯球一转，卡拉 OK 点歌单传到后排。'},
  wedding:{id:'wedding',name:'婚纱影楼',tier:5,size:'medium',build:57000,traffic:28,conv:.44,price:180,basePros:43,adapt:{home:1.25,office:.94},icon:'💐',color:'#aa4564',special:'摄影师',desc:'窗边一套白纱，墙上挂着新人的放大彩照。'},
  pc:{id:'pc',name:'电脑行',tier:5,size:'small',build:38000,traffic:35,conv:.45,price:90,basePros:38,adapt:{office:1.35,school:1,home:.6},icon:'🖥️',color:'#386e87',special:'技术员',desc:'组装兼容机，装软驱，顺带教客人用鼠标。'},
  furniture:{id:'furniture',name:'家具城',tier:6,size:'large',build:245000,traffic:60,conv:.48,price:260,basePros:48,adapt:{home:1.4,office:1.14},icon:'🛋️',color:'#845231',special:'店长',desc:'组合柜、席梦思、折叠餐桌，送货三轮车排成队。'},
  tea:{id:'tea',name:'老茶楼',tier:6,size:'medium',build:98000,traffic:130,conv:.63,price:34,basePros:44,adapt:{home:1.2,office:1.2},icon:'🍵',color:'#567338',desc:'竹椅、盖碗、收音机，老茶客一坐就是半天。'},
  netbar:{id:'netbar',name:'小网吧',tier:6,year:1998,size:'medium',build:145000,traffic:175,conv:.75,price:32,basePros:50,adapt:{home:1,office:1.25},icon:'🖱️',color:'#275478',special:'技术员',desc:'拨号声响起，第一封电子邮件发给了远方的笔友。'},
  travel:{id:'travel',name:'旅行社',tier:7,size:'small',build:85000,traffic:55,conv:.48,price:90,basePros:46,adapt:{office:1.25,home:1.1},icon:'🧳',color:'#2f7379',desc:'一面小红旗，硬座团、轮渡团说走就走。'},
  music:{id:'music',name:'演艺中心',tier:7,size:'large',build:490000,traffic:210,conv:.65,price:105,basePros:54,adapt:{office:1.1,home:1},icon:'🎭',color:'#8a4256',special:'店长',desc:'工人合唱团和巡演乐队轮番登场。'},
  mobile:{id:'mobile',name:'通信商城',tier:8,size:'medium',build:260000,traffic:95,conv:.48,price:128,basePros:50,adapt:{office:1.4,home:1},icon:'📞',color:'#27647a',special:'技术员',desc:'从大哥大到翻盖机，号码簿越来越厚。'},
  expo:{id:'expo',name:'会展中心',tier:9,size:'large',build:1250000,traffic:280,conv:.55,price:118,basePros:58,adapt:{home:.85,office:1.5},icon:'🏛️',color:'#825337',special:'店长',desc:'展台铺上红绒布，样品和名片装了满满一皮箱。'},
  tower:{id:'tower',name:'世纪大厦',tier:10,size:'large',build:2600000,traffic:315,conv:.7,price:128,basePros:62,adapt:{office:1.5,home:.95},icon:'🌇',color:'#915529',special:'店长',desc:'旋转餐厅和观光电梯，能看见当年起家的小铺。'}
});

const ANNEX_BUSINESSES = {
  clock:{id:'clock',name:'家电钟表快修',sector:'trade',tier:2,size:'small',build:4800,traffic:49,conv:.72,price:16,basePros:15,adapt:{home:1.15,clinic:.85,post:.92,workshop:1.28},icon:'⏱️',color:'#7d6655',desc:'带着螺丝刀接活，代换电池、修风扇和走慢的挂钟。'},
  parcelshop:{id:'parcelshop',name:'托运行李铺',sector:'service',tier:3,size:'small',build:8600,traffic:85,conv:.62,price:19,basePros:22,adapt:{rail:1.48,depot:1.5,post:1.3,yards:1.1},icon:'📦',color:'#83622f',desc:'编织袋打包、行李代托运，有票就接单。'},
  uniform:{id:'uniform',name:'工装劳保店',sector:'retail',tier:4,size:'medium',build:26000,traffic:105,conv:.53,price:39,basePros:28,adapt:{factory:1.42,workshop:1.48,canteen:1.1,yards:1.15},icon:'🧤',color:'#547244',desc:'批量订做厂服，柜台备着棉纱手套和胶鞋。'},
  seafood:{id:'seafood',name:'江鲜排档',sector:'eat',tier:5,size:'medium',build:57000,traffic:132,conv:.63,price:42,basePros:34,adapt:{ferry:1.45,fish:1.55,pier:1.42,venue:1.05},icon:'🍲',color:'#a34d43',special:'厨师',desc:'早上收渔船鲜货，晚上支起露天桌椅。'},
  copyfax:{id:'copyfax',name:'商务快印社',sector:'tech',tier:6,size:'medium',build:110000,traffic:105,conv:.64,price:52,basePros:45,adapt:{office:1.35,hub:1.55,exhibition:1.4,college:1.15},icon:'📠',color:'#315c85',special:'技术员',desc:'能接急件、做标书，也给订货会商户留一条传真线。'}
};
Object.assign(BIZ,ANNEX_BUSINESSES);

// 新街区的客群按行业匹配，再给各家招牌生意单列强项。
const SECTORS = {
  retail:{name:'零售',shops:'xiaomaibu wenjudian baokanting zahuo wujin liangyou xiaochaoshi baihuo furniture',rates:{market:1.22,rail:.85,factory:1.16,college:.85,square:1.25,exhibition:.65}},
  trade:{name:'手艺',shops:'xiuxiu xiuche lifadian caifeng jiadianweixiu zhensuo photo wedding',rates:{factory:1.15,yards:1.1,bus:.9,market:.94,garden:.84,square:.85,bank:.85}},
  eat:{name:'餐饮',shops:'zaodiantan lengyin dapaidang mianbaofang dafandian douhua noodle tea',rates:{bus:1.18,rail:1.06,factory:1.25,ferry:.92,garden:1.15,venue:.85,college:1.04,square:1,exhibition:.95}},
  play:{name:'文娱',shops:'taiqui luxiang jieji yinxiangdian yingcheng tape skate karaoke music',rates:{factory:.92,college:1.38,venue:1.2,garden:.75,square:1.2,hotel:.75}},
  tech:{name:'通信',shops:'pager print pc netbar mobile',rates:{rail:.97,yards:.95,factory:.87,college:1.35,bank:1.25,exhibition:1.17,square:.8}},
  service:{name:'商旅',shops:'lvguang pifabu dajiudian travel expo tower',rates:{rail:1.35,hotel:1.16,bus:.85,ferry:1.35,bank:1.08,exhibition:1.25}}
};
for(const [key,sector] of Object.entries(SECTORS)){
  sector.shops = sector.shops.split(' ').concat(Object.values(ANNEX_BUSINESSES).filter(b=>b.sector===key).map(b=>b.id));
  for(const id of sector.shops){
    BIZ[id].sector = key;
    Object.assign(BIZ[id].adapt,{...sector.rates,...(ANNEX_BUSINESSES[id]?BIZ[id].adapt:{})});
  }
}
for(const [id,rates] of Object.entries({
  wenjudian:{college:1.55},baokanting:{rail:1.45,bus:1.3},xiaomaibu:{rail:1.3,bus:1},wujin:{yards:1.5},
  xiuxiu:{rail:1.1},xiuche:{yards:1.6,bus:1.4},photo:{garden:1.6,ferry:1.35},wedding:{garden:1.6,hotel:1.35},
  dapaidang:{venue:1.35,ferry:1.3},lengyin:{garden:1.5},tape:{rail:1},tea:{hotel:1.45,bank:1.3},
  pifabu:{yards:1.55,factory:1.4,market:1.3},travel:{garden:1.45},pager:{bus:1.25},print:{exhibition:1.5},
  karaoke:{hotel:1.4},mobile:{market:1.05},zhensuo:{college:.95,hotel:.8},furniture:{yards:1.2,bank:1.1}
})) Object.assign(BIZ[id].adapt,rates);

const EXPANSION_FIT = {
  clinic:{eat:.87,retail:.92,trade:.72}, library:{retail:1.15,play:.85,tech:.8},
  post:{service:1.2,tech:1.06,retail:.78}, depot:{service:1.18,eat:.92,trade:.82},
  workshop:{trade:1.23,retail:1.08,service:1.06}, canteen:{eat:1.16,retail:.96},
  fish:{eat:1.28,retail:.93,service:.84}, pier:{eat:1.08,play:1.24,trade:.92},
  cinema:{play:1.27,eat:1.10,retail:.85}, hub:{tech:1.31,service:1.21,retail:.89}
};
for(const b of Object.values(BIZ)){
  for(const [source,fit] of Object.entries(EXPANSION_FIT)){
    if(fit[b.sector] && !b.adapt[source]) b.adapt[source]=fit[b.sector];
  }
  for(const {id,base} of Object.values(BUILDINGS)) if(base && b.adapt[base]) b.adapt[id]=b.adapt[base];
}
Object.assign(BIZ.mobile.adapt,{telecom:1.5});Object.assign(BIZ.pager.adapt,{telecom:1.42});
Object.assign(BIZ.furniture.adapt,{estate:1.55,logistics:1.3});Object.assign(BIZ.wujin.adapt,{estate:1.35});
Object.assign(BIZ.parcelshop.adapt,{logistics:1.5});Object.assign(BIZ.uniform.adapt,{bazaar:1.35});


// 街道的经营参数。门牌、路网和街景的平面图在 plans.js。
const STREETS = {
  wutong:{
    name:'梧桐街',area:'城南',color:'#386f59',level:1,cost:0,rent:1,
    intro:'校铃一响就是生意。留意旧校址的动静，转行时可以保留硬装。',
    slots:{A:'school',B:'home',C:'office',D:'police'},
    medium:[2,5,7,8]
  },
  station:{
    name:'站前街',area:'城东',color:'#865337',level:2,cost:12000,rent:1.12,
    intro:'绿皮车一到，半条街都是提着编织袋的旅客。赶早班车、卖快餐和修车最对路。',
    slots:{A:'rail',B:'bus',C:'hotel',D:'market',E:'home'},
    medium:[2,4,6,7,10,12,14]
  },
  mill:{
    name:'建设路',area:'城北',color:'#9a4737',level:4,cost:95000,rent:.84,
    intro:'纺织厂的汽笛管着上下班。租金低，职工爱实惠，批发部还能给全城的零售店配货。',
    slots:{A:'factory',B:'yards',C:'bus',D:'home',E:'market'},
    medium:[1,3,4,6,7,9,12,14]
  },
  wharf:{
    name:'沿江路',area:'江畔',color:'#346e89',level:6,cost:420000,rent:1.24,
    intro:'轮渡、露天舞池和一江晚风。暑假游客多，文娱、婚纱和夜宵的生意兴旺。',
    slots:{A:'ferry',B:'garden',C:'venue',D:'hotel',E:'college',F:'home'},
    medium:[2,4,5,7,8,10,11,13,15,16,18,19,21]
  },
  plaza:{
    name:'百花大道',area:'中心区',color:'#82527e',level:8,cost:1650000,rent:1.65,
    intro:'广场钟声、展会和高楼。铺租最贵，商务客舍得花，适合做全城的总店。',
    slots:{A:'office',B:'square',C:'college',D:'exhibition',E:'bank',F:'rail'},
    medium:[1,4,6,8,10,12,14,16,18,19,20,21]
  },
  academy:{
    name:'职校南街',area:'学府区',color:'#2e776b',level:3,cost:46000,rent:.98,
    intro:'实训楼、公交总站和图书馆一带，开学日卖文具，放学后修车、修电器。',
    slots:{A:'college',B:'library',C:'workshop',D:'bus',E:'home'},
    medium:[2,4,6,7,10,12,14]
  },
  west:{
    name:'西郊新城',area:'城西',color:'#826538',level:8,cost:1160000,rent:1.45,
    intro:'商业银行、长途车站和乔迁的新住户聚在一起，家装、百货、商务通信都能找到客源。',
    slots:{A:'bank',B:'home',C:'bus',D:'market',E:'hub',F:'square'},
    medium:[1,4,6,8,11,12,14,16,18,19,20,21]
  }
};
const FIRST_STREET = 'wutong';
const STREET_IDS = Object.keys(STREETS);
const CLASSIC_STREET_IDS=STREET_IDS.slice(0,5);
// 分期只影响开放的街坊：一期开 X、Y，二期开 U、V，全图从入驻第一天就能看到。
const STREET_EXPANSION = {
  wutong:{name:'街坊南巷',level:2,fee:7200,shops:2,sources:['clinic','library']},
  station:{name:'东站货客巷',level:3,fee:22000,shops:2,sources:['post','depot']},
  mill:{name:'厂东生活区',level:5,fee:68000,shops:2,sources:['workshop','canteen']},
  wharf:{name:'江堤夜市',level:7,fee:225000,shops:2,sources:['fish','pier']},
  plaza:{name:'礼堂商务区',level:9,fee:540000,shops:2,sources:['cinema','hub']},
  academy:{name:'实训后街',level:4,fee:39500,shops:2,sources:['post','canteen']},
  west:{name:'乔迁集市',level:9,fee:365000,shops:2,sources:['clinic','depot']}
};
const BELT_SOURCES={wutong:['garden','post'],station:['market','canteen'],mill:['depot','clinic'],
  wharf:['hotel','fish'],plaza:['square','bank'],academy:['workshop','library'],west:['exhibition','garden']};
// 三期在东侧新路外，三处新年代的地标。站前街和建设路不放学生和孩子常去的场所。
const THIRD_SOURCES={wutong:['skyline','hospital','foodcourt'],station:['express','hyper','skyline'],mill:['express','creative','foodcourt'],
  wharf:['theater','sportpark','foodcourt'],plaza:['techpark','theater','skyline'],academy:['techpark','sportpark','creative'],west:['hyper','hospital','museum']};
const THIRD_NAMES={wutong:'梧桐东里',station:'东站物流新街',mill:'厂东创业街',wharf:'江湾新天地',plaza:'中央商务东区',academy:'科教东园',west:'西郊新市心'};
// 南边三期。站前街、建设路不放学生和孩子会去的地方。
const SOUTH_SOURCES={
  wutong:['nightmarket bookcity youthflat','cityhall mall museum','grandhotel sportpark theater'],
  station:['grandhotel nightmarket logistics','outlet autocity foodcourt','ecommerce youthflat conference'],
  mill:['youthflat nightmarket autocity','ecommerce hyper techpark','grandhotel logistics outlet'],
  wharf:['grandhotel funfair nightmarket','skyline outlet museum','conference bookcity youthflat'],
  plaza:['cityhall outlet funfair','conference grandhotel hospital','ecommerce skyline bookcity'],
  academy:['bookcity youthflat foodcourt','funfair ecommerce nightmarket','cityhall skyline hospital'],
  west:['funfair youthflat nightmarket','cityhall conference autocity','outlet grandhotel sportpark']};
const SOUTH_NAMES={wutong:'河南里 梧桐南苑 南城新区',station:'道南新街 南货场商圈 南站新城',mill:'铁南坊 机电南街 厂南新区',
  wharf:'江南岸 南岸商圈 江南新城',plaza:'百花南里 会展南区 南中轴',academy:'学府南里 书香南苑 科教南城',west:'西郊南里 南湖商圈 西南新区'};
const PHASE_SLOTS=[null,['X','Y'],['U','V'],['R','S','T'],...SOUTH_SLOTS];
const PHASE_NAMES=['','一期','二期','三期','四期','五期','六期'];
const DOORS=[], EXPANSION_DOORS=[], BELT_DOORS=[], VILLAGE_DOORS=[], THIRD_DOORS=[], SOUTH_DOORS=[], DOOR_SLOT={}, STREET_BELTS={}, STREET_THIRDS={}, STREET_SOUTH={}, VILLAGE_LAND={};

// 从平面图读出一片街坊：建筑占地、门牌占地和门牌所属的建筑。
function readBlock(plan,slot){
  const [x,y,...rows]=blockRows(plan,slot),rects={};
  rows.forEach((row,j)=>row.split(' ').forEach((token,i)=>{
    if(token==='.') return;
    const rect=rects[token]||=[x+i*2,y+j*2,2,2];
    rect[2]=Math.max(rect[2],x+i*2+2-rect[0]);
    rect[3]=Math.max(rect[3],y+j*2+2-rect[1]);
  }));
  return rects;
}
function readPhase(id,slots,register,sizeOf){
  const plan=STREET_PLANS[id],blocks={},neighbors={},doors=[];
  for(const slot of slots){
    const rects=readBlock(plan,slot);
    blocks[slot]=rects[slot];
    neighbors[slot]=[];
    for(const [token,rect] of Object.entries(rects)){
      if(token===slot) continue;
      const number=Number(token),doorId=id===FIRST_STREET?'d'+number:id+'-'+number;
      blocks[doorId]=rect;
      neighbors[slot].push(number);
      DOOR_SLOT[doorId]=slot;
      doors.push({id:doorId,number,street:id,rect});
    }
  }
  doors.sort((a,b)=>a.number-b.number);
  doors.forEach((door,i)=>{
    const {rect}=door;
    delete door.rect;
    door.size=rect[2]*rect[3]>4?'large':sizeOf(door.number,i);
    door.name=door.number+'号'+(door.size==='large'?'整栋':'铺');
    register.push(door);
  });
  return {blocks,neighbors,doors};
}
for(const [id,street] of Object.entries(STREETS)){
  const {cols}=STREET_PLANS[id],ex=STREET_EXPANSION[id],[X,Y]=ex.sources,[U,V]=BELT_SOURCES[id];
  Object.assign(street,{id,cols,rows:STREET_PLANS[id].heights[0]},
    readPhase(id,Object.keys(street.slots),DOORS,n=>street.medium.includes(n)?'medium':'small'));
  Object.assign(ex,{slots:{X,Y}},readPhase(id,PHASE_SLOTS[1],EXPANSION_DOORS,(n,i)=>i%2?'medium':'small'));
  STREET_BELTS[id]={slots:{U,V},...readPhase(id,PHASE_SLOTS[2],BELT_DOORS,(n,i)=>i%3?'medium':'small'),
    level:Math.min(10,ex.level+1),fee:ex.fee*2,shops:3};
  const [R,S,T]=THIRD_SOURCES[id];
  STREET_THIRDS[id]={name:THIRD_NAMES[id],slots:{R,S,T},...readPhase(id,PHASE_SLOTS[3],THIRD_DOORS,(n,i)=>i%3===1?'small':'medium'),
    level:Math.min(10,ex.level+3),fee:ex.fee*8,shops:8};
  STREET_SOUTH[id]=SOUTH_SLOTS.map((slots,k)=>({name:SOUTH_NAMES[id].split(' ')[k],
    slots:Object.fromEntries(SOUTH_SOURCES[id][k].split(' ').map((b,i)=>[slots[i],b])),...readPhase(id,slots,SOUTH_DOORS,(n,i)=>i%4===1?'small':'medium'),
    level:Math.min(10,ex.level+4+k),fee:ex.fee*[14,24,40][k],shops:[12,18,25][k]}));
  if(STREET_PLANS[id].village) VILLAGE_LAND[id]={slots:{W:'estate'},...readPhase(id,['W'],VILLAGE_DOORS,(n,i)=>i%2?'medium':'small')};
}
const DOOR_INDEX=Object.fromEntries([...DOORS,...EXPANSION_DOORS,...BELT_DOORS,...VILLAGE_DOORS,...THIRD_DOORS,...SOUTH_DOORS].map(d=>[d.id,d]));
const CITY_DOOR_COUNT=Object.keys(DOOR_INDEX).length;

const RANDOM_FADS = [
  {title:'街机旋风', desc:'《街头霸王》火遍了全城，学生放学就往游戏厅钻，冷饮也跟着卖疯了。', biz:['jieji','lengyin'], boost:1.4},
  {title:'录像带热潮', desc:'港片录像带一票难求，录像厅门口排起长队，小卖部和早点摊也跟着热闹。', biz:['luxiang','xiaomaibu','zaodiantan'], boost:1.35},
  {title:'台球热', desc:'年轻人突然都爱打两杆，台球室人满为患，隔壁冷饮店也跟着沾光。', biz:['taiqui','lengyin'], boost:1.4},
  {title:'复习季', desc:'学校贴出了考试安排，文具店和早点摊的生意明显好起来了。', biz:['wenjudian','zaodiantan'], boost:1.3},
  {title:'夜宵风潮', desc:'入夏以后街上夜生活多了起来，大排档和早点摊的生意都跟着旺了。', biz:['dapaidang','zaodiantan'], boost:1.35},
  {title:'周末逛商场', desc:'城里时兴周末全家逛商场，百货商场和小超市的人气一路走高。', biz:['baihuo','xiaochaoshi','lengyin'], boost:1.3}
];

const NAMES = ['王建国','李秀兰','张卫东','陈小红','刘志强','赵丽娟','孙德福','周小军','吴桂芳','郑国庆','冯春梅','许建军','何玉英','高志明','林小燕','罗大山','梁美华','宋德顺','唐晓东','谢桂兰'];
const ROLE_POOL = ['店员','店员','店员','技术员','技术员','技术员','理发师','理发师','放映员','厨师','厨师','店长','摄影师'];
