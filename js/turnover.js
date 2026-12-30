'use strict';

/* 年代更替：老行当到了年份就收场，由新行当接班；没被淘汰的老店换上新时代的店名和门脸。
   新行当和成人场所一样挂在 BIZ 上但不可枚举，“50 种生意”和名店录的口径不变。
   from 是它接替的老行当，year 是新行当上市的年份，老行当从这年起走下坡，到 gone 年元旦全部收场。 */
const HEIRS=[
  {id:'dvdrent',from:'luxiang',year:1998,gone:2000,name:'影碟租赁行',tier:2,size:'medium',build:26000,traffic:105,conv:.6,price:16,basePros:26,
    adapt:{school:1.1,home:1.25,estate:1.35},color:'#3f5f94',icon:'💿',desc:'一面墙全是碟片，押金五十，一晚一块五，过夜不加钱。',
    bye:'家家都有了影碟机，摆着长条板凳放录像的屋子再也坐不满。',
    recipes:[['regular','会员租碟','碟片架 会员卡 预约本 新片墙 上门送碟 城南影迷会','xiaomaibu'],['digital','高清试看','样机台 环绕音箱 投影幕 试看间 数码厅 私人影院','yinxiangdian']],
    fit:'三张连租 value 收藏版专柜 premium 周末连映 rest 碟片修复机 stock 暑假片单 summer 数码试看间 digital'},
  {id:'arcade',from:'jieji',year:2000,gone:2001,name:'电玩城',tier:3,size:'medium',build:42000,traffic:140,conv:.55,price:9,basePros:31,
    adapt:{home:1,mall:1.4},special:'技术员',color:'#5b3fa0',icon:'🎮',desc:'跳舞毯、投篮机、模拟赛车，代币换成了会员卡。',
    bye:'老机板一台台黑了屏，摇杆松得拧不紧。孩子们要玩的是会动的赛车座椅。',
    recipes:[['weekend','跳舞机大赛','跳舞毯 投篮机 赛车座 周末积分赛 灯光擂台 全城总决赛','skate'],['mechanic','整机维护','备件箱 感应卡 联网主板 体感机组 恒温机房 电玩研究所','pc']],
    fit:'代币套餐 value 体感包间 premium 亲子周末票 rest 礼品集采柜 stock 暑期通票 summer 奖票兑换台 show'},
  {id:'mp3',from:'tape',year:2000,gone:2001,name:'数码随身听店',tier:2,size:'small',build:12000,traffic:72,conv:.5,price:19,basePros:24,
    adapt:{school:1.35,office:1.1,home:.8},color:'#2f7f8c',icon:'🎧',desc:'指甲盖大的机器装得下三十首歌，柜台上摆着试听耳机。',
    bye:'磁带卖一盒少一盒，铅笔也不用再倒带了。',
    recipes:[['digital','数码下载','读卡器 曲库光盘 充电底座 歌单代录 高速拷歌 万首曲库','yinxiangdian'],['school','校园耳机','学生款 语言复读 耳机墙 开学礼盒 校园团购 校园之声','wenjudian']],
    fit:'学生优惠 value 发烧耳机柜 premium 开学礼盒 school 配件集采 stock 数码试听台 digital 点歌广告牌 radio'},
  {id:'simcard',from:'pager',year:2000,gone:2002,name:'手机卡号店',tier:3,size:'small',build:14000,traffic:86,conv:.6,price:19,basePros:28,
    adapt:{office:1.35,home:1.1,telecom:1.5},color:'#2c7a4b',icon:'📱',desc:'墙上贴满号码，尾数带八的单独锁在玻璃柜里。',
    bye:'寻呼台的话务员只剩一位。最后一条留言是：以后打我手机。',
    recipes:[['digital','入网套餐','号码墙 充值卡 短信包 彩铃 套餐顾问 全城营业点','mobile'],['transit','旅客卡','车站立牌 漫游卡 充电站 现场开卡 旅客专柜 一城一号','travel']],
    fit:'学生短信包 value 吉祥号专柜 premium 工作日快办 weekday 卡号集采 stock 春运漫游卡 transit 分店通兑 chain'},
  {id:'digiphoto',from:'photo',year:2001,gone:2003,name:'数码影像馆',tier:2,size:'small',build:15000,traffic:55,conv:.62,price:26,basePros:26,
    adapt:{home:1.15,school:1,office:1.25},color:'#4a6fa5',icon:'📸',desc:'拍完当场看样，修一修再打印。暗房改成了电脑桌。',
    bye:'胶卷销量连年往下掉，暗房的红灯好些日子没亮过了。',
    recipes:[['digital','数码冲印','读卡口 样片屏 修图桌 彩扩机 网上传片 城南影像库','print'],['office','证件快相','红蓝背景 三分钟取 制服架 单位集体照 上门拍摄 形象顾问','wedding']],
    fit:'加印半价 value 艺术写真间 premium 开学证件照 school 相纸集采 stock 假日全家福 rest 数码修图台 digital'},
  {id:'fitness',from:'skate',year:2001,gone:2003,name:'健身俱乐部',tier:3,size:'medium',build:48000,traffic:82,conv:.56,price:26,basePros:32,
    adapt:{office:1.4,home:1.15,school:.6,estate:1.4},color:'#c4662f',icon:'🏋️',desc:'跑步机排成一排对着窗，更衣柜的钥匙套在手腕上。',
    bye:'水磨石地面磨花了，四轮鞋凑不齐一双合脚的。年轻人说，现在兴办健身卡。',
    recipes:[['regular','会员年卡','跑步机 储物柜 体测仪 私人教练 团体操房 城南健康会','lengyin'],['weekend','周末操课','踏板操 动感单车 瑜伽垫 明星教练 周末公开课 万人健步','arcade']],
    fit:'次卡 value 私教专区 premium 午休快练 weekday 毛巾洗涤房 stock 新年塑形营 festival 金牌教练组 service'},
  {id:'ktv',from:'karaoke',year:2001,gone:2003,name:'量贩 KTV',tier:4,size:'medium',build:76000,traffic:100,conv:.62,price:39,basePros:40,
    adapt:{office:1.3,home:1.1,mall:1.35},color:'#a03a78',icon:'🎤',desc:'按小时算钱，包房里自己点歌，超市就开在走廊尽头。',
    bye:'舞池空了一半。年轻人想要一间关得上门的包房，不想在大厅里排队等一支歌。',
    recipes:[['weekend','欢唱通票','点歌屏 量贩超市 主题包房 下午场 生日派对 通宵欢唱','dapaidang'],['digital','数码曲库','触摸屏 高清片源 评分系统 新歌同步 录音成碟 十万曲库','yinxiangdian']],
    fit:'下午场套餐 value 豪华包房 premium 周末通票 rest 酒水集采 stock 跨年派对 festival 触屏曲库 digital'},
  {id:'comic',from:'yinxiangdian',year:2003,gone:2005,name:'动漫周边店',tier:4,size:'small',build:22000,traffic:78,conv:.58,price:25,basePros:31,
    adapt:{school:1.45,home:.9,mall:1.35},color:'#c65a7a',icon:'🎏',desc:'海报、手办、扭蛋机，柜台上还放着几张没卖完的唱片。',
    bye:'歌都能从网上下载了，新专辑到货那天，店门口没有人排队。',
    recipes:[['school','校园同好','贴纸墙 扭蛋机 漫画角 社团团购 校园展台 同好大会','mp3'],['digital','网上订货','论坛公告 代购单 预售簿 网店 限量首发 全国发货','netbar']],
    fit:'盲袋特价 value 限量手办柜 premium 开学文具联名 school 联合订货 stock 周末扭蛋会 rest 网店打包台 digital'}
];
const HEIR_OF=Object.fromEntries(HEIRS.map(b=>[b.from,b]));
const heirArt={
  dvdrent:series(4,i=>artDisc(6+11*i,9,5,'#cfe0e6')+artDisc(6+11*i,9,2,'#3f5f94'))+rect(0,16,45,3,'#5a4638'),
  arcade:series(3,i=>rect(2+15*i,1,11,17,'#2b2440')+rect(4+15*i,3,7,6,['#ff6fae','#6fe0ff','#ffe06f'][i])+rect(4+15*i,12,7,2,'#d8d2ee')),
  mp3:series(4,i=>rect(3+11*i,4,7,11,['#e9eef0','#e4735f','#5fb0c4','#3a3f46'][i])+rect(4+11*i,6,5,3,'#24343a')+artDisc(6.5+11*i,12,1.5,'#24343a')),
  simcard:rect(1,1,43,17,'#e9f2dc')+series(3,i=>pixelSign(['138','139','888'][i],9+14*i,9,i===2?'#b7301b':'#2c7a4b',7))+series(6,i=>rect(3+7*i,12,5,4,'#e6b84f')),
  digiphoto:rect(3,3,17,13,'#2b2f38')+rect(5,5,13,9,'#8cc6e8')+artDisc(31,10,7,'#2b2f38')+artDisc(31,10,4,'#8fa7b8')+rect(38,3,4,3,'#ffd75e'),
  fitness:rect(2,8,41,2,'#4b4f55')+series(4,i=>rect([4,8,34,38][i],[4,2,2,4][i],3,[10,14,14,10][i],'#c4662f'))+rect(0,17,45,2,'#4b4f55'),
  ktv:rect(1,1,43,17,'#2a1730')+series(3,i=>rect(3+14*i,3,11,9,'#5fd0e0')+rect(5+14*i,8,7,1,'#fff'))+rect(3,14,39,2,'#ff7fc0'),
  comic:rect(2,2,12,14,'#f3b0c4')+rect(16,2,12,14,'#a8d8e8')+rect(30,2,12,14,'#f6de8d')+series(3,i=>artDisc(8+14*i,7,3,'#ffd9b8')+rect(5+14*i,11,6,4,['#c65a7a','#3f7fa5','#c4662f'][i]))
};
for(const def of HEIRS){
  const {recipes,fit,adapt,bye,gone,...rest}=def,old=BIZ[def.from],terms=fit.split(' ');
  const hide=(table,value)=>Object.defineProperty(table,def.id,{value,enumerable:false});
  hide(BIZ,{...rest,sector:old.sector,adapt:{...old.adapt,...adapt}});
  hide(RECIPES,recipes.map(([mode,title,names,partner])=>({mode,title,nodes:names.split(' '),partner})));
  hide(FITOUTS,[0,1].map(slot=>[0,1,2].map(i=>terms.slice(6*slot+2*i,6*slot+2*i+2))));
  hide(DISPLAYS,heirArt[def.id]);
  for(const g of SUBSTITUTE_GROUPS) if(g.includes(def.from)) g.push(def.id);
}

/* 没被淘汰的老店与固定建筑，到年份换个叫法。名字随游戏日期变，读旧档或试玩也对得上。 */
const MODERN_SHOPS={lifadian:[1997,'美发厅'],zaodiantan:[1999,'早餐铺'],xiaomaibu:[2000,'便利店'],zahuo:[2001,'日用百货'],lengyin:[2001,'奶茶冷饮'],
  xiaochaoshi:[2001,'连锁超市'],netbar:[2001,'网吧'],print:[2001,'图文快印'],caifeng:[2001,'改衣定制'],lvguang:[2002,'快捷酒店'],pc:[2002,'数码电脑店'],xiuche:[2002,'车行快修']};
const MODERN_SITES={post:[1999,'邮政支局'],canteen:[1999,'职工餐厅'],hotel:[2001,'商务宾馆'],clinic:[2001,'社区医院'],library:[2001,'少年图书馆'],market:[2002,'生鲜市场']};
function thisYear(){ return state?getDate(state.day).year:1992; }
for(const [table,list] of [[BIZ,MODERN_SHOPS],[BUILDINGS,MODERN_SITES]]) for(const [id,[year,modern]] of Object.entries(list)){
  const old=table[id].name;
  Object.defineProperty(table[id],'name',{enumerable:true,get:()=>thisYear()>=year?modern:old});
}

function heirOf(id){ return HEIR_OF[id]; }
function retired(id,year=thisYear()){ const h=heirOf(id);return !!h&&year>=h.gone; }
// 新行当已经上市、老行当还没收场的那几年。
function aging(id,year=thisYear()){ const h=heirOf(id);return !!h&&year>=h.year&&year<h.gone; }
// 清单里写的是老行当时，接班的新行当同样算数。
function kinIn(list,id){ return list.includes(id)||!!BIZ[id].from&&list.includes(BIZ[id].from); }
function currentBiz(id,year=thisYear()){ return retired(id,year)?heirOf(id).id:id; }
// 街上现在能见到的正经生意：去掉已收场的，加上已上市的。
function tradePool(){ return [...Object.values(BIZ).filter(b=>!retired(b.id)),...HEIRS.filter(h=>thisYear()>=h.year).map(h=>BIZ[h.id])]; }
// 名店录只要求还开得成的行当；收场前留过影的照样算。
function masterable(id){ return !!state.masters[id]||!retired(id); }

function heirCost(shop){ return round50(BIZ[heirOf(shop.bizId).id].build*.45); }
/* 转型：铺子、硬装、外观、员工和定价都留下。付费转型保留设备和专线（最高 4 级），
   不花钱的只换招牌，设备和专线从头来。 */
function modernized(shop,full=true){ return switched(shop,heirOf(shop.bizId).id,full); }
function switched(shop,id,full=true){
  const next=BIZ[id],old=bizOf(shop);
  const s={...shop,bizId:next.id,equip:full?shop.equip:0,tracks:full?shop.tracks.map(r=>Math.min(4,r)):[0,0],
    prosperity:Math.max(next.basePros,Math.round(shop.prosperity*(full?.85:.6))),side:false,night:full&&shop.night,club:shop.club,
    staff:shop.staff.map(p=>old.special&&old.special!==next.special&&p.role===old.special?{...p,role:next.special||'店员'}:p)};
  s.fitouts=readFitouts(null,s);
  return s;
}
function modernize(id,full=true){
  const shop=findShop(id);
  if(!shop||!(aging(shop.bizId)||retired(shop.bizId))) return false;
  const cost=full?heirCost(shop):0,from=bizOf(shop).name;
  if(cost>state.cash) return false;
  state.cash-=cost;
  Object.assign(shop,modernized(shop,full));
  logEvent('转型',STREETS[shopStreet(shop)].name+doorById(shop.doorId).name+'从'+from+'改成'+bizOf(shop).name+(cost?'，投入 '+money(cost):'，只换了招牌')+'。');
  return true;
}
function agingShops(list=state.shops){ return list.filter(s=>aging(s.bizId)||retired(s.bizId)); }
function agingBanner(shop){
  const h=heirOf(shop.bizId);
  if(!h||!aging(shop.bizId)) return '';
  const cost=heirCost(shop),gain=settledProfit(modernized(shop))-settledProfit(shop);
  return `<div class="warn-banner era-banner"><span><b>${bizOf(shop).name}这行到 ${h.gone} 年元旦收场。</b>${h.bye}提前改成${h.name}：保留硬装、设备、员工和 4 级以内的专线，预计月利变化 <b>${signed(gain)}</b>。</span>
    <button class="btn green" data-action="modernize" data-shop="${shop.id}" ${cost>state.cash?'disabled':''}>转型 ${money(cost)}</button></div>`;
}

// 元旦收场：同一行当的店一起拿主意。一天只问一行，剩下的第二天接着问。
function presentRetire(){
  const first=state.shops.find(s=>retired(s.bizId));
  if(!first) return false;
  const h=heirOf(first.bizId),shops=state.shops.filter(s=>s.bizId===first.bizId),cost=shops.reduce((n,s)=>n+heirCost(s),0);
  presentEvent({id:'retire',icon:h.icon,kicker:'时代更替 · '+thisYear()+' 年',title:bizOf(first).name+'收场了',
    body:h.bye+'你的 '+shops.length+' 家店要改行做'+h.name+'。铺子、硬装、外观和员工都留下。',
    choices:[{choice:'full',label:'像样地转型 · '+money(cost),note:'保留设备和 4 级以内的专线',disabled:cost>state.cash},
      {choice:'plain',label:'先换块招牌',note:'不花钱，设备和专线从头再来'}]});
  return true;
}
function settleRetire(choice){
  const id=state.shops.find(s=>retired(s.bizId))?.bizId;
  const shops=state.shops.filter(s=>s.bizId===id);
  for(const s of shops) modernize(s.id,choice==='full');
  if(shops.length) toast(shops.length+' 家店改成'+bizOf(shops[0]).name,'ok');
}
// 每年元旦的行当消息。
function eraNews(year){
  const fresh=HEIRS.filter(h=>h.year===year).map(h=>h.name),last=HEIRS.filter(h=>h.gone===year+1&&h.year<=year).map(h=>BIZ[h.from].name),
    over=HEIRS.filter(h=>h.gone===year).map(h=>BIZ[h.from].name);
  return [fresh.length?'新行当：'+fresh.join('、'):'',last.length?last.join('、')+'今年是最后一年':'',over.length?over.join('、')+'从街上消失':''].filter(Boolean).join('。');
}
// 晚报里过了时的词，到年份换一版。
const LATE_SEASONS={6:['球桌挑战赛','新到的影碟和台球赛都挤满了人。','taiqui luxiang jieji',18],9:['开学数码季','新生报到，随身听和文印需求旺。','tape yinxiangdian print wenjudian',18]};
function seasonIssue(month,year=thisYear()){
  const [title,line,biz,rate]=year>=2000&&LATE_SEASONS[month]||SEASONS[month];
  return [title,line,biz.split(' ').map(id=>currentBiz(id,year)).join(' '),rate];
}

/* 门脸的年代细节：1996 年起装空调外机，2001 年起换电子屏和玻璃门。 */
function eraGrade(year=thisYear()){ return year>=2001?2:year>=1996?1:0; }
function airUnit(x,y){ return rect(x,y,9,6,'#d9d8cc')+rect(x,y+5,9,1,'#8d8c80')+artDisc(x+4,y+3,2,'#77776d')+rect(x+7,y+1,1,3,'#8d8c80'); }
function shopEraArt(day){
  const g=eraGrade(getDate(day).year);
  return (g?airUnit(86,3):'')+(g>1?rect(88,13,7,18,'#17211f')+pixelSign('营',91.5,20,'#7dff8a',6)+pixelSign('业',91.5,27,'#7dff8a',6)+
    rect(61,10,22,27,'#c9e6ea')+rect(71,10,2,27,'#7f979c')+rect(68,22,2,6,'#4f6468')+rect(74,22,2,6,'#4f6468')+rect(64,13,3,6,'#fff'):'');
}
// 固定建筑改名后，墙上的字也跟着换。
const MODERN_SIGNS=[['>集 贸 市 场<','>生 鲜 市 场<'],['>招<','>商<'],['>待<','>务<'],['>所<','>楼<'],
  ['>卫生站<','>社区医院<'],['>阅 览 室<','>图 书 馆<'],['>邮 电 支 局<','>邮 政 支 局<'],['>职 工 食 堂<','>职 工 餐 厅<']];
function modernSign(key,art){
  if(!MODERN_SITES[key]||thisYear()<MODERN_SITES[key][0]) return art;
  return MODERN_SIGNS.reduce((a,[from,to])=>a.replace(from,to),art);
}
