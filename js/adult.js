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
    side:['年份洋酒',22,'年份是昨天印的，价钱是照着年份定的。'],art:"不夜城"}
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
SUBSTITUTE_GROUPS.push(['karaoke','nightclub','bar'],['tea','cardroom']);
function adultLock(b){
  if(!b.adult) return '';
  return !shadyOn()?'未打开成人内容':!nightAllowed(activeStreet())?'只能开在站前街、建设路':'';
}
function businessPool(){ return shadyOn()&&nightAllowed(activeStreet())?[...Object.values(BIZ),...ADULT_SHOPS.map(b=>BIZ[b.id])]:Object.values(BIZ); }
function adultShops(){ return state.shops.filter(s=>bizOf(s).adult); }
function ownsAdult(id){ return shadyOn() && ownsBiz(id); }
// 关掉成人内容时，这些店按原价盘出去。
function closeAdultShops(){
  for(const s of adultShops()) state.cash+=bizOf(s).build;
  state.shops=state.shops.filter(s=>!bizOf(s).adult);
}
