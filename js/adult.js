'use strict';

/* 成人场所：只在打开「世道」后，于站前街和建设路出现。
   它们挂在 BIZ 上但不可枚举，所以 50 种生意、名店录、铺满压测和行业风潮都照旧；按 id 取用时与普通业态一样。 */
const ADULT_FIT={rail:1.35,bus:1.2,hotel:1.5,terminal:1.45,factory:1.35,yards:1.25,logistics:1.25,workshop:1.15,depot:1,canteen:1.1,
  market:1,bazaar:1.05,mall:1.1,home:.8,estate:.9,post:.8,clinic:.75};
const ADULT_SHOPS=[
  {id:'bar',name:'深夜酒吧',sector:'play',tier:3,size:'small',build:26000,traffic:80,conv:.62,price:23,basePros:30,color:'#6a3350',icon:'🍸',heat:3,
    desc:'吧台只有九张高凳，十点以后才开灯。未成年人不得入内。',perk:'全城夜场名头每月 +3',
    recipes:[['weekend','周末驻唱','高脚凳 点唱机 驻唱台 爵士夜 不插电专场 城南不眠夜','karaoke'],['tour','旅人酒单','酒水牌 洋酒柜 调酒台 异乡特调 旅人留言墙 百城酒单','lvguang']],
    fit:'畅饮腕带 value 单桶藏酒格 premium 周末吉他台 rest 空瓶回收架 stock 调酒师专座 service 舞厅联票夹 pair',
    side:['走私洋酒',18,'标签上没有中文，酒倒是真的。'],art:"BAR"},
  {id:'adultshop',name:'成人用品店',sector:'retail',tier:4,year:1993,size:'small',build:34000,traffic:52,conv:.62,price:58,basePros:32,color:'#7b3f63',icon:'🎁',heat:-3,
    desc:'磨砂玻璃门，穿白大褂的店员，牛皮纸袋包得方方正正。凭身份证购买。',perk:'持证科普，每月风声 −3',
    recipes:[['regular','隐私柜台','磨砂门 牛皮纸袋 咨询窗 会员编号 上门封包 无名专柜','zhensuo'],['chain','持证连锁','许可证框 科普册 统一药柜 夜间窗口 联号配送 城南健康总号','bar']],
    fit:'计生科普架 value 进口专柜 premium 夜间售货窗 rest 防潮密封柜 stock 执业药师席 service 分号调货单 chain',
    side:['没报关的进口货',18,'盒子上的字母，没有一个人认得全。'],art:"夜"},
  {id:'bath',name:'桑拿洗浴城',sector:'service',tier:5,size:'medium',build:165000,traffic:112,conv:.6,price:62,basePros:42,special:'店长',color:'#2f6f7c',icon:'♨️',heat:5,
    desc:'大池、蒸房、搓澡、修脚，二楼是通宵的躺椅大厅，只接待成年客人。',perk:'全城班底心气每月 +3',
    recipes:[['winter','冬夜大池','铜水龙头 木桶汤 蒸房 药浴池 通宵躺椅厅 四季汤宫','lvguang'],['tour','旅途解乏','寄存柜 修脚椅 搓背台 贵宾小间 夜车接站 南北名汤馆','bar']],
    fit:'早场澡票 value 贵宾汤池 premium 厂区发薪专场 pay 余热回收炉 stock 老师傅搓背台 service 站前接客车 transit',
    side:['不开票的贵宾卡',20,'一张金卡两本账，只有一本给人看。'],art:"汤"},
  {id:'cardroom',name:'棋牌会所',sector:'play',tier:6,size:'medium',build:230000,traffic:88,conv:.62,price:98,basePros:44,special:'店长',color:'#36543b',icon:'🀄',heat:7,
    desc:'十二间包房，自动麻将机刚从南方运来。门口写着：十八岁以下免进。',perk:'茶楼骰局每天多 3 把',
    recipes:[['weekend','通宵联赛','计分牌 自动牌桌 茶水铃 会员杯 通宵联赛 城南雀王战','tea'],['office','老板包房','隔音门 红木椅 单线电话 私人茶柜 商会包月房 天字号房','bath']],
    fit:'钟点散台 value 紫檀包房 premium 周末擂台 rest 牌具修补台 stock 专属茶艺师 service 茶楼联号牌 pair',
    side:['抽头的大牌局',28,'最里头那间不挂号牌，桌上不放零钱。'],art:"发"},
  {id:'nightclub',name:'不夜城夜总会',sector:'play',tier:7,size:'large',build:980000,traffic:170,conv:.62,price:165,basePros:50,special:'店长',color:'#8a2f6b',icon:'🌃',heat:9,
    desc:'旋转楼梯、升降舞台、二十四间包厢。能开午夜场，演员位比别家多两个。',perk:'午夜场可签 6 位演员',
    recipes:[['weekend','不夜大秀','霓虹字 升降台 乐队池 巨星海报 跨年大秀 不夜城之夜','bar'],['pair:service','贵宾通宵','代客泊车 香槟塔 包厢管家 贵宾金卡 直通酒店 环城夜宴','dajiudian']],
    fit:'散客舞池票 value 帝王包厢 premium 周末巨星台 rest 酒水集采仓 stock 楼面经理席 service 酒店直通车 pair',
    side:['年份洋酒',22,'年份是昨天印的，价钱是照着年份定的。'],art:"不夜城"},
  // 10 级专属：本钱大、来钱快，风声也最重。
  {id:'lingerie',name:'蕾丝内衣行',sector:'retail',tier:10,size:'small',build:320000,traffic:92,conv:.62,price:148,basePros:60,color:'#a03a5c',icon:'🎀',heat:4,
    desc:'丝绒帘子后面是试衣间，香港来的蕾丝论件编号。只接待成年客人。',perk:'全城班底心气每月 +4',
    recipes:[['regular','量身定制','软尺 丝绒帘 试衣镜 量身档案 夜场专供 一人一版','bar'],['chain','港版专柜','蕾丝样册 玻璃柜 进口编号 当季图录 联号调货 港城内衣总汇','adultshop']],
    fit:'特价花车 value 真丝专柜 premium 周末夜场 rest 防潮抽屉柜 stock 量身师傅席 service 分号样品箱 chain',
    side:['水货名牌',20,'商标是真的，只是缝上去的时间晚了一点。'],art:"蕾丝"},
  {id:'midnight',name:'午夜影院',sector:'play',tier:10,size:'medium',build:880000,traffic:170,conv:.62,price:132,basePros:62,special:'放映员',color:'#7a2436',icon:'🎞️',heat:9,
    desc:'零点开场，只放成人片。双人沙发座，验过身份证才撕票。',perk:'全城夜场名头每月 +5',
    recipes:[['weekend','零点首映','暗场灯 双人座 午夜海报 整夜连映 会员影展 城南零点场','lingerie'],['tour','过夜票','寄存牌 毛毯柜 夜宵窗 候车连场 车票抵用 通宵专线','lovehotel']],
    fit:'后排散座 value 双人包厢 premium 周末连映 rest 拷贝保管柜 stock 验票老师傅 service 酒店联票 pair',
    side:['没过审的拷贝',26,'片盒上写着《农业科教片》，一共四盘。'],art:"零点"},
  {id:'lovehotel',name:'鸳鸯主题酒店',sector:'service',tier:10,size:'medium',build:1050000,traffic:150,conv:.66,price:158,basePros:62,special:'店长',color:'#b0476f',icon:'💞',heat:8,
    desc:'圆床、镜顶、粉红灯，二十间房二十个主题，按钟点也按夜。凭身份证入住。',perk:'本街其他成人场所流水 +10%',
    recipes:[['winter','暖房过冬','暖风机 圆床 玫瑰浴缸 情人套餐 跨年包夜 二十景套房','bath'],['regular','老客专房','静音门 专属房号 免登大堂 生日布置 贵宾门卡 百年好合房','lingerie']],
    fit:'钟点特价 value 镜顶套房 premium 周末情侣夜 rest 布草周转柜 stock 夜班管家 service 影院联票 pair',
    side:['不登记的客房',26,'登记簿上，每晚都住着同一位“王先生”。'],art:"鸳鸯"},
  {id:'revue',name:'金粉大剧院',sector:'play',tier:10,size:'large',build:4200000,traffic:330,conv:.66,price:198,basePros:66,special:'店长',color:'#b5862b',icon:'💃',heat:12,
    desc:'三层看台，全城最大的脱衣舞台。能开午夜场，八位演员同台。',perk:'午夜场可签 8 位演员',
    recipes:[['weekend','金粉夜','金色大幕 旋转台 羽毛行头 水晶灯阵 巡演巨星 金粉之夜','nightclub'],['pair:service','名流包厢','丝绒座 望远镜 香槟车 后台通道 包厢年票 名流之夜','mansion']],
    fit:'站席夜票 value 金箔包厢 premium 周末双场 rest 行头总仓 stock 舞美总监席 service 公馆专车 pair',
    side:['黄牛包厢票',26,'票面五十，到手五百，门口的人谁也不认识谁。'],art:"金粉"},
  {id:'mansion',name:'一号公馆',sector:'play',tier:10,size:'large',build:5600000,traffic:210,conv:.7,price:365,basePros:68,special:'店长',color:'#5b2a86',icon:'🗝️',heat:14,
    desc:'没有招牌，只有门牌。会员推荐才进得来，舞伴、酒窖、牌室和汤池都在一栋楼里。',perk:'全城临检概率降三成',
    recipes:[['office','会员名册','铜门牌 引荐信 私人酒窖 单线专机 商会专场 一号金册','cardroom'],['tour','外宾之夜','接机车队 翻译台 雪茄房 海鲜夜宴 专列包厢 环球贵宾夜','revue']],
    fit:'平日体验卡 value 一号套间 premium 周末假面舞会 rest 恒温酒库 stock 金牌管家 service 剧院专车 pair',
    side:['第二本会员册',28,'这一本从不离开保险柜，连你也只翻过一次。'],art:"壹号"}
];
for(const b of ADULT_SHOPS){
  const {recipes,fit,side,art,...rest}=b,terms=fit.split(' ');
  const hide=(table,value)=>Object.defineProperty(table,b.id,{value,enumerable:false});
  hide(BIZ,{...rest,adult:true,adapt:{...ADULT_FIT}});
  hide(RECIPES,recipes.map(([mode,title,names,partner])=>({mode,title,nodes:names.split(' '),partner})));
  hide(FITOUTS,[0,1].map(slot=>[0,1,2].map(i=>terms.slice(6*slot+2*i,6*slot+2*i+2))));
  hide(DISPLAYS,rect(0,0,45,19,'#1d1426')+rect(1,1,43,17,b.color)+rect(3,3,39,13,'#1d1426')+pixelSign(art,22.5,14,'#ff8fc4',art.length>2?11:12)+
    series(7,i=>rect(4+i*6,1,2,1,'#ffe07a')+rect(4+i*6,17,2,1,'#ffe07a')));
  hide(SIDES,side);
}
SUBSTITUTE_GROUPS.push(['karaoke','nightclub','bar'],['tea','cardroom'],['nightclub','revue'],['adultshop','lingerie']);
const ADULT_TOP=ADULT_SHOPS.filter(b=>b.tier===GOALS.length-1);
function adultLock(b){
  if(!b.adult) return '';
  return !shadyOn()?'未打开成人内容':!nightAllowed(activeStreet())?'只能开在站前街、建设路':'';
}
function businessPool(){ return shadyOn()&&nightAllowed(activeStreet())?[...tradePool(),...ADULT_SHOPS.map(b=>BIZ[b.id])]:tradePool(); }
function adultShops(){ return state.shops.filter(s=>bizOf(s).adult); }
function ownsAdult(id){ return shadyOn() && ownsBiz(id); }
// 主题酒店给同街别的成人场所和午夜场带客。
function adultPull(shop){
  if(!shadyOn()||shop.bizId==='lovehotel'||!(bizOf(shop).adult||nightRate(shop))) return 0;
  const id=shopStreet(shop);
  return shopMemo('lovers:'+id,()=>state.shops.some(s=>s.bizId==='lovehotel'&&shopStreet(s)===id))?10:0;
}
// 关掉成人内容时，这些店按原价盘出去。
function closeAdultShops(){
  for(const s of adultShops()) state.cash+=bizOf(s).build;
  state.shops=state.shops.filter(s=>!bizOf(s).adult);
}
