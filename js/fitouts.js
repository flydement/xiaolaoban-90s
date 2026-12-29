'use strict';

// 两个位置各装一件。一次购入后可以随季节和定价调换，硬装与设备分别带动自己的位置。
const FITOUTS={
  // 名称与生效条件成对配置。前三项在前店，后三项在后场。
  xiaomaibu:'玻璃糖果柜 value 节礼展示架 premium 冰棍推车 summer 整箱进货架 stock 送奶订货簿 neighbor 联号兑票本 chain',
  wenjudian:'包书纸摊 school 精装钢笔柜 premium 班级订本台 weekday 铅芯分装机 stock 刻章工位 service 校园代送车 neighbor',
  baokanting:'早报快取架 weekday 周末画刊栏 rest 节日挂历墙 festival 邮政分拣架 stock 站台报袋 transit 跨街订报册 chain',
  zahuo:'针线散卖格 value 围巾手套架 winter 赶集地摊布 fair 旧瓶回收箱 stock 街坊借物台 neighbor 厂价联采单 pay',
  wujin:'论斤螺丝筐 value 工具样品架 premium 师傅赶集车 fair 余料回炉箱 stock 电钻试机台 service 工地送件箱 weekday',
  liangyou:'散装米斗 value 年货礼盒堆 festival 赶集油桶架 fair 防潮储粮缸 stock 里巷送粮车 neighbor 酒楼总供单 pair',
  xiaochaoshi:'平价特卖堆 value 假日试吃台 rest 清凉饮料柜 summer 保鲜周转箱 stock 街区提货单 neighbor 连锁结算台 chain',
  baihuo:'换季折扣车 value 节庆橱窗 festival 周末抽奖台 rest 仓库拣货车 stock 巨幅广告位 radio 联营会员卡 chain',
  furniture:'实木样板间 premium 成家套装厅 rest 年底清仓台 winter 板材裁切台 stock 入户设计车 service 交房联销处 match',
  uniform:'耐磨布样册 weekday 军绿棉衣架 winter 发薪日专柜 pay 布头回收袋 stock 班组量体室 service 工厂提货点 neighbor',

  xiuxiu:'胶底快补台 value 皮鞋护理椅 premium 集市配钥车 fair 鞋底压模机 stock 老表细修灯 service 熟客取件牌 neighbor',
  xiuche:'学生车气筒 school 车队检修位 weekday 夏季遮阳棚 summer 内胎翻新机 stock 焊接双工位 service 公路救援车 transit',
  lifadian:'快剪月票座 value 港式烫发椅 premium 新年焗油台 festival 毛巾蒸柜 stock 发型总监席 service 邻里预约簿 neighbor',
  caifeng:'校服展示架 school 新春唐装柜 festival 西装试衣镜 premium 排料纸样台 stock 师徒锁边车 service 厂服送样箱 pay',
  jiadianweixiu:'电扇检修台 summer 老电视快修角 value 音响试机间 rest 旧线路板箱 stock 返修测试架 service 小区上门车 neighbor',
  zhensuo:'便民取药窗 value 朝九值班台 weekday 假日服务铃 rest 药袋分装柜 stock 双人登记席 service 家庭档案格 neighbor',
  photo:'证件快照窗 weekday 艺术肖像棚 premium 周末外景车 rest 暗房冲洗槽 stock 手工调色台 service 景点联票架 neighbor',
  wedding:'江景样片墙 summer 礼服试穿厅 premium 假日花车队 rest 胶片恒温箱 stock 精修放大机 service 喜宴联单台 pair',
  clock:'手表快修格 value 落地钟展台 premium 冬季上门牌 winter 机芯清洗槽 stock 游丝校准仪 service 老街接件箱 match',

  zaodiantan:'上班快取窗 weekday 赶集豆浆摊 fair 热粥保温桶 winter 定量面团箱 stock 师傅双蒸笼 service 站前送餐车 transit',
  lengyin:'夏日刨冰车 summer 冬夜甜汤锅 winter 学生冰袋架 value 制冰储冰仓 stock 拼盘水果台 service 双休外摆棚 rest',
  dapaidang:'路边小炒桌 value 盛夏啤酒棚 summer 周末夜宵档 rest 冰鲜周转柜 stock 老灶炒锅 service 舞厅散场车 pair',
  mianbaofang:'通勤面包篮 weekday 精裱蛋糕柜 premium 新年糕点堆 festival 面粉称量台 stock 奶油打发机 service 车站外送箱 transit',
  dafandian:'机关午餐厅 weekday 新春团圆厅 festival 豪华宴会厅 premium 冷盘备料间 stock 传菜双通道 service 婚宴接待台 pair',
  douhua:'五角甜碗档 value 桂花冰粉摊 summer 生姜糖水锅 winter 黄豆浸泡缸 stock 卤汤分锅台 service 工友送餐桶 pay',
  noodle:'工友加面窗 value 牛腩砂锅档 winter 早班拉面台 weekday 汤料储藏间 stock 手拉面明档 service 夜班问餐亭 neighbor',
  tea:'乘凉竹椅阵 summer 冬日炭火桌 winter 假日评书台 rest 茶叶密封罐 stock 功夫茶专席 service 江岸茶会票 match',
  seafood:'开江鲜货车 fair 江畔露台夏座 summer 海味宴客桌 premium 渔船冰鲜箱 stock 活鲜分拣台 service 假日包船席 rest',

  taiqui:'周末擂台席 rest 平日练球桌 weekday 包厢计分牌 premium 联号球杆柜 chain 暑期训练卡 summer 业余教练席 service',
  luxiang:'周末双片厅 rest 午间半价厅 value 立体声雅座 premium 片带修补机 stock 暑假连映场 summer 碟机转换台 digital',
  jieji:'假日挑战台 rest 放学练习机 school 五角投币口 value 基板检修架 stock 暑期排行榜 summer 五街对战线 chain',
  yinxiangdian:'原版试听室 premium 平价租碟架 value 周末签售台 rest 翻录消磁器 stock 金曲点播机 radio 光碟压片台 digital',
  yingcheng:'双休日排片板 rest 工作日午场 weekday 首映贵宾席 premium 胶片拼接台 stock 贺岁联映机 festival 连锁兑票窗 chain',
  tape:'学生试听台 school 进口原带柜 premium 旧带交换摊 fair 复录卡座 stock 广播抄歌簿 radio 夜校送带箱 neighbor',
  skate:'假日花滑场 rest 平日练习栏 weekday 校队租鞋窗 school 鞋轮保养台 stock 夏夜灯光场 summer 双人教练席 service',
  karaoke:'周末点歌台 rest 练歌计时台 value 金曲包房 premium 连号歌单库 chain 电台伴唱带 radio 夜宵联单铃 pair',
  music:'假日乐队台 rest 单位包场厅 weekday 新年联欢幕 festival 演出器材库 stock 票务连锁窗 chain 广播转播间 radio',

  pager:'平价回呼亭 value 车站留言台 transit 单位选号席 weekday 充电电池柜 stock 寻呼接线席 service 数字中继器 digital',
  print:'讲义快印窗 school 名片设计席 premium 单位取件台 weekday 蜡纸裁切器 stock 五笔排版台 service 写字楼送件车 neighbor',
  pc:'装机报价台 value 品牌机展柜 premium 周末学习角 rest 配件拆装柜 stock 上门布线包 service 机房联网台 office',
  netbar:'平价计时桌 value 双休联机厅 rest 暑期培训机 summer 网费分时表 stock 网管值班台 service 同城对战机 chain',
  mobile:'单位团购台 weekday 彩壳手机柜 premium 假日选号摊 rest 配件统购箱 stock 维修接待桌 service 五街充值网 chain',
  copyfax:'商务急印窗 weekday 展会资料架 show 普通复印台 value 省墨制版机 stock 全天传稿室 service 远程接单器 digital',

  lvguang:'站台接客牌 transit 假日家庭房 rest 单位长包房 weekday 清洗熨衣间 stock 叫醒总机 service 跨街订房网 chain',
  pifabu:'大集样品摊 fair 厂货折扣厅 value 展会订货台 show 分拣打包机 stock 工厂配货车 neighbor 城南中转库 chain',
  dajiudian:'商务接待台 weekday 节日宴客厅 festival 江景套房 premium 床品周转间 stock 双语服务席 service 会展穿梭车 show',
  travel:'春运输票窗 transit 周末短途桌 rest 夏令营专席 summer 车票联络台 neighbor 随团讲解器 service 联号订票卡 chain',
  expo:'展会签到处 show 工作日洽谈厅 weekday 特装展位间 premium 复用展架库 stock 会务翻译室 service 外街展商名录 chain',
  tower:'千禧观景台 rest 公司前台 weekday 空中会客厅 premium 节电控制柜 stock 专属引导员 service 总部直拨线 chain',
  parcelshop:'春运行包秤 transit 集市捆货摊 fair 商户寄件窗 weekday 木箱回收架 stock 站台短驳车 neighbor 跨街联运簿 chain'
};
for(const [id,row] of Object.entries(FITOUTS)){
  const terms=row.split(' ');
  FITOUTS[id]=[0,1].map(slot=>[0,1,2].map(i=>terms.slice(6*slot+2*i,6*slot+2*i+2)));
}
const FIT_SLOTS=['前店','后场'];
const FIT_RULES={
  value:['薄利定价',10,(s)=>s.priceMode==='value'],
  premium:['精品定价',9,(s)=>s.priceMode==='premium'],
  weekday:['工作日',7,(_,d)=>!isWeekend(d)],
  rest:['休息日',24,(_,d)=>isWeekend(d)],
  fair:['逢 5、10 日',26,(_,d)=>getDate(d).day%5===0],
  winter:['10 至 4 月',10,(_,d)=>![5,6,7,8,9].includes(getDate(d).month)],
  summer:['5 至 9 月',14,(_,d)=>[5,6,7,8,9].includes(getDate(d).month)],
  service:['满员且平均服务 ≥80',8,s=>staffInfo(s).full && s.staff.reduce((n,p)=>n+p.service,0)>=80*s.staff.length],
  neighbor:['紧邻适配建筑',6,(s,d,c)=>adjacencyBonus(s,c.buildings)>0],
  chain:['外街有同业分店',9,(s,d,c)=>c.network.chain>0],
  school:['3、9 月',34,(_,d)=>[3,9].includes(getDate(d).month)],
  festival:['12 至 2 月',25,(_,d)=>[12,1,2].includes(getDate(d).month)],
  transit:['春运与暑运',18,(_,d)=>[1,2,7,8].includes(getDate(d).month)],
  pay:['每月 10 至 12 日',48,(_,d)=>[10,11,12].includes(getDate(d).day)],
  show:['每月 15 至 19 日',38,(_,d)=>getDate(d).day>=15&&getDate(d).day<=19],
  pair:['同街有专线搭档',8,(s,d,c)=>RECIPES[s.bizId].some(r=>c.shops.some(x=>shopStreet(x)===c.id&&kinIn([r.partner],x.bizId)))],
  match:['同款联动',9,(s,d,c)=>c.match>0],
  office:['办公专线 ≥3 级',9,s=>hasMode(s,'office')>=3],
  digital:['数码专线 ≥3 级',9,s=>hasMode(s,'digital')>=3],
  radio:['本店广告播出时',20,(s,d,c,advert)=>advert>1||activeEffects(d).some(e=>e.street===c.id&&e.label.startsWith('电台 · ')&&e.biz?.includes(s.bizId))],
  stock:['进货支出',12]
};
function readFitouts(raw,shop){
  return [0,1].map(slot=>{
    const value=raw?.[slot];
    const owned=[0,1,2].filter(i=>Array.isArray(value?.owned) && value.owned.includes(i) && fitLevel(shop,slot)>0);
    return {owned,active:owned.includes(value?.active)?value.active:-1};
  });
}
function fitLevel(s,slot){return slot?s.equip:s.hard;}
function fitOption(s,slot,i){
  const [name,key]=FITOUTS[s.bizId][slot][i];
  const [condition,rate,test]=FIT_RULES[key];
  const grade=Math.max(1,Math.ceil(fitLevel(s,slot)/2));
  const power=Math.round(rate*(1+.5*(grade-1)));
  return {name,key,power,test,grade,detail:condition+(test?'流水 +':' −')+power+'%'};
}
function fitModifiers(s){
  return [0,1].map(slot=>{
    const index=s.fitouts?.[slot]?.active;
    return index>=0?fitOption(s,slot,index):null;
  }).filter(Boolean);
}
function fitSales(s,day,context,advert){
  let rate=0;
  for(const f of context.fit){
    if(f.test && f.test(s,day,context,advert)) rate+=f.power;
  }
  return rate;
}
function fitPlan(s,slot,i){
  if(!s || ![0,1].includes(slot) || ![0,1,2].includes(i)) return null;
  const item=fitOption(s,slot,i);
  const fitouts=readFitouts(s.fitouts,s);
  const place=fitouts[slot];
  const cost=place.owned.includes(i)?0:round50((400+bizOf(s).build*[.52,.68,.85][i])*(1-masterDiscount(bizOf(s).sector)/100));
  const reason=!fitLevel(s,slot)?'需'+(slot?'设备':'硬装')+' 1 级':place.active===i?'已启用':cost>state.cash?'资金不足':'';
  if(cost) place.owned.push(i);
  place.active=i;
  return {item,cost,reason,projected:{...s,fitouts}};
}
function installFit(id,slot,index){
  const s=findShop(id);
  const p=fitPlan(s,slot,index);
  if(!p || p.reason) return false;
  s.fitouts=p.projected.fitouts;
  state.cash-=p.cost;
  logEvent('改装',shopLabel(s)+' · '+FIT_SLOTS[slot]+'启用「'+p.item.name+'」'+(p.cost?'，投入 '+money(p.cost):'，免费换装')+'。');
  return true;
}
