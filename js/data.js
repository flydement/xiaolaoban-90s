'use strict';

/* ============================================================
   数据配置
   ============================================================ */
const DAY_MS = 1250;
const SAVE_KEY = 'xiaolaoban_90s_street_v2';
const LEGACY_SAVE_KEY = 'xiaolaoban_90s_street_proto_v1';
const STREET = '梧桐街';
const RUMOR_DAY = 24;
const MOVE_DAY = 98;
const OFFICE_DELAY = 60;

const LEVELS = {
  1:{title:'小老板', unlock:'1 级业态 · 小铺租赁'},
  2:{title:'街面个体户', unlock:'2 级业态 · 小铺购买 · 中铺租赁'},
  3:{title:'街面能人', unlock:'3 级业态 · 中铺购买'},
  4:{title:'街区老板', unlock:'4 级业态 · 整栋招租（旅馆/批发部）· 厨师岗位'},
  5:{title:'城里老板', unlock:'5 级业态（大酒店、百货商场等）· 整栋购买'}
};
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
  {name:'体面', cost:15000, bonus:18, price:1.09}
];
const EQUIP = [
  {name:'基础', costMult:0, bonus:0, conv:0, maint:0},
  {name:'小改', costMult:0.4, bonus:8, conv:0.05, maint:0.005},
  {name:'升级', costMult:1.0, bonus:14, conv:0.10, maint:0.01}
];
const SIZE_TYPES = {
  small:{name:'小铺', rent:600, buy:20000, slots:1, hardFactor:0.6},
  medium:{name:'中铺', rent:2000, buy:60000, slots:2, hardFactor:1.0},
  large:{name:'整栋', rent:6000, buy:200000, slots:3, hardFactor:1.8}
};
const ROLE_BASE = {'店员':600, '技术员':1000, '理发师':900, '放映员':900, '厨师':1100, '店长':1500};

const BUILDINGS = {
  school:{id:'school', name:'学校', icon:'🏫', traffic:400, consume:0.8, group:'学生、家长', police:65, bpros:45, tone:'#c9953d', desc:'放学高峰；寒暑假人流 ×0.4'},
  home:{id:'home', name:'居民小区', icon:'🏘️', traffic:300, consume:1.0, group:'家庭、老人', police:85, bpros:40, tone:'#ad6047', desc:'全天平稳，周末 +10%'},
  office:{id:'office', name:'写字楼', icon:'🏢', traffic:350, consume:1.3, group:'白领', police:75, bpros:50, tone:'#4e6f90', desc:'工作日 +20%，周末 -30%'},
  police:{id:'police', name:'派出所', icon:'🚓', traffic:0, consume:0, group:'治安', police:0, bpros:35, tone:'#3c675f', safe:true, desc:'覆盖治安 +25，闹事概率 -40%'}
};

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

/* 门面：4 小铺 + 4 中铺 + 1 整栋（4 级解锁） */
const DOORS = [
  {id:'d1', name:'1号铺', size:'small'},
  {id:'d2', name:'2号铺', size:'medium'},
  {id:'d3', name:'3号铺', size:'small'},
  {id:'d4', name:'4号铺', size:'small'},
  {id:'d5', name:'5号铺', size:'medium'},
  {id:'d6', name:'6号铺', size:'small'},
  {id:'d7', name:'7号铺', size:'medium'},
  {id:'d8', name:'8号铺', size:'medium'},
  {id:'d9', name:'9号整栋', size:'large'}
];
/* 门面在地图第 5 行，从左到右对应 1 至 9 号铺；上方相邻的固定建筑分组（9号整栋不紧邻固定建筑） */
const DOOR_SLOT = {d1:'slotA', d2:'slotA', d3:'home', d4:'home', d5:'home', d6:'office', d7:'office', d8:'police'};

const RANDOM_FADS = [
  {title:'街机旋风', desc:'《街头霸王》火遍了全城，学生放学就往游戏厅钻，冷饮也跟着卖疯了。', biz:['jieji','lengyin'], boost:1.4},
  {title:'录像带热潮', desc:'港片录像带一票难求，录像厅门口排起长队，小卖部和早点摊也跟着热闹。', biz:['luxiang','xiaomaibu','zaodiantan'], boost:1.35},
  {title:'台球热', desc:'年轻人突然都爱打两杆，台球室人满为患，隔壁冷饮店也跟着沾光。', biz:['taiqui','lengyin'], boost:1.4},
  {title:'复习季', desc:'学校贴出了考试安排，文具店和早点摊的生意明显好起来了。', biz:['wenjudian','zaodiantan'], boost:1.3},
  {title:'夜宵风潮', desc:'入夏以后街上夜生活多了起来，大排档和早点摊的生意都跟着旺了。', biz:['dapaidang','zaodiantan'], boost:1.35},
  {title:'周末逛商场', desc:'城里时兴周末全家逛商场，百货商场和小超市的人气一路走高。', biz:['baihuo','xiaochaoshi','lengyin'], boost:1.3}
];

const NAMES = ['王建国','李秀兰','张卫东','陈小红','刘志强','赵丽娟','孙德福','周小军','吴桂芳','郑国庆','冯春梅','许建军','何玉英','高志明','林小燕','罗大山','梁美华','宋德顺','唐晓东','谢桂兰'];
const ROLE_POOL = ['店员','店员','店员','技术员','技术员','技术员','理发师','理发师','放映员','厨师','厨师','店长'];

/* 供 Node 测试直接读取数据 */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DAY_MS, SAVE_KEY, LEGACY_SAVE_KEY, STREET, RUMOR_DAY, MOVE_DAY, OFFICE_DELAY,
    LEVELS, FAME_TIERS, HARD, EQUIP, SIZE_TYPES, ROLE_BASE, BUILDINGS, BIZ, DOORS, DOOR_SLOT,
    RANDOM_FADS, NAMES, ROLE_POOL };
}
