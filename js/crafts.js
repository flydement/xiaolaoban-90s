'use strict';

/* 每行两条路线。依次配置经营方式、专线名、六级节点、成为招牌后推荐给顾客的生意。 */
const RECIPES = {
  clock:[['skill','老钟返厂','换电池 校游丝 修机芯 定走时 百年钟修复 传世摆钟房','xiuxiu'],['regular','家电上门','维修簿 电线箱 零件柜 上门卡 家庭联保 家电巡修队','jiadianweixiu']],
  parcelshop:[['transit','快车托运','行李秤 编织袋 车次贴 站点调度 随车托运 行包直达车','lvguang'],['supply','商户集运','木箱 封条 月结簿 合单装车 城南货线 南北货运网','pifabu']],
  uniform:[['industry','厂区团购','帆布手套 胶鞋柜 春秋工服 作业包 工厂总单 劳保总仓','wujin'],['regular','家庭劳保','护袖 套鞋 雨披柜 保养卡 社区劳保站 四季换新社','caifeng']],
  seafood:[['tour','江边晚饭','冰桶 江虾盘 夜宵灯 江风桌 江景头桌 百船开江宴','lengyin'],['pair:retail','跟船到货','竹篓 船号牌 当日单 清晨分拣 渔船直供 码头早拍场','liangyou']],
  copyfax:[['office','商务急印','复写纸 双机位 通宵室 专送件 城南标书房 标书直送车','print'],['digital','会展传真','纸卷 分机 展商号 接单台 订货会专线 跨城电传网','expo']],

  xiaomaibu:[
    ['school','放学零嘴','玻璃弹珠 冰袋汽水 课间小窗 集卡换礼 校门口专柜 红领巾小集','wenjudian'],
    ['regular','街坊代办','公用电话 代收包裹 牛奶预订 煤票代买 楼栋配送站 全街便民总台','zahuo']],
  wenjudian:[
    ['school','开学套装','铅笔橡皮 包书纸 作业本套装 班级团购 学校供货单 校际订货会','baokanting'],
    ['office','办公文印','复写纸 文件夹 装订机 名片排版 办公室月结 城南速印社','print']],
  baokanting:[
    ['transit','赶车读物','晚报架 时刻表 口袋书 地图折页 月台售报点 随车流动书架','zaodiantan'],
    ['regular','送报上门','报刊目录 订户卡 送报车 楼道信箱 片区投递网 晨报直达班','xiaomaibu']],
  zaodiantan:[
    ['transit','车站早市','保温桶 油纸袋 手提豆浆 三分钟套餐 早班车餐 站台热食车','baokanting'],
    ['pair:retail','街坊搭伙','咸菜碟 双屉蒸笼 代售牛奶 粮店联票 菜场早餐角 街坊百家席','liangyou']],
  zahuo:[
    ['regular','家用百货','搪瓷盆 针线包 玻璃热水瓶 月用清单 街坊互助社 老邻居送货车','xiuxiu'],
    ['chain','联号杂货','统一价签 规格货柜 调货单 总店批价 联号货栈 城南杂货总号','xiaochaoshi']],
  xiuxiu:[
    ['transit','路边快修','鞋撑 快干胶 便携表带 手推车 车站急修点 随车补鞋箱','xiuche'],
    ['skill','老师傅手艺','放大镜 校时表 油蜡养护 老表翻新 百年修表牌 名表传习所','wujin']],
  xiuche:[
    ['industry','货运维修','补胎桶 车斗焊机 轴承架 三轮车检修 车队长包 流动救援车','wujin'],
    ['regular','单车保养','气筒 脚蹬子 车铃锁具 自行车年卡 上门修车组 全街保养铺','xiaomaibu']],
  lifadian:[
    ['regular','街坊快剪','围布 手推子 儿童高椅 月票 老少便民剪 院落巡剪班','zhensuo'],
    ['skill','港风烫染','发型画册 焗油机 定型喷雾 造型师座席 城里名剪 潮流发型秀','wedding']],
  caifeng:[
    ['industry','工装订单','耐磨布 样板尺 双针车 工号绣标 厂服长单 车间成衣线','wujin'],
    ['skill','量身定做','软尺 样衣架 锁边机 西装试版 私人裁衣室 旗袍传习班','lifadian']],
  wujin:[
    ['industry','机修配件','螺帽盒 扳手墙 电焊条 轴承库 厂区配套站 联厂备件仓','pifabu'],
    ['pair:trade','师傅合作','散卖钉子 工具箱 送货单 师傅赊账簿 修理铺联盟 百工工具行','xiuche']],
  lengyin:[
    ['summer','夏日冰品','泡沫箱 双棒冰 果汁机 刨冰台 冰山杯 冰雕水果船','skate'],
    ['winter','四季糖水','搪瓷锅 热奶茶 红豆沙 栗子羹 冬夜甜汤 围炉糖水宴','douhua']],
  liangyou:[
    ['regular','粮本配送','木斗 米面袋 搪瓷油壶 定量送粮 居民粮站 粮车送到家','zahuo'],
    ['pair:eat','后厨供货','磅秤 精面粉 散装油桶 仓储架 饭馆联供 饭庄联采仓','noodle']],
  taiqui:[
    ['weekend','周末擂台','记分板 彩球架 周赛奖牌 观众席 城区联赛 八球冠军杯','lengyin'],
    ['pair:eat','茶点包间','茶缸点心 软椅 叫餐铃 夜宵单 私房球局 球友俱乐部','dapaidang']],
  luxiang:[
    ['retro','港片之夜','手绘片单 双卡机 字幕调校 周末通宵场 经典影迷会 胶片珍藏周','dapaidang'],
    ['digital','光碟转型','AV视频线 碟片架 VCD机 环绕音箱 数码放映室 多厅连映场','yinxiangdian']],
  jieji:[
    ['weekend','格斗擂台','六键摇杆 排行黑板 双人对座 周赛擂台 市级街机赛 街机王中王','xiaomaibu'],
    ['mechanic','机板工房','备用按键 电烙铁 基板测试仪 机框改造 联机街机组 自制街机柜','jiadianweixiu']],
  dapaidang:[
    ['pair:play','散场夜宵','折叠桌 啤酒箱 热炒炉 散场菜单 通宵排档街 夜市百桌席','karaoke'],
    ['tour','江鲜招牌','水桶 活鱼缸 姜葱蒸笼 码头直供 江鲜一条龙 开江百鱼宴','tea']],
  xiaochaoshi:[
    ['regular','社区生鲜','塑料篮 电子秤 早市货台 冷柜拼单 生鲜到家 菜篮子直送','liangyou'],
    ['chain','连锁采购','条码贴 手推车 统一收银 总仓盘点 连锁配送 城南配送中心','pifabu']],
  zhensuo:[
    ['regular','社区服务','候诊凳 药袋标签 联系卡 街坊档案 社区值班室 里弄服务站','zaodiantan'],
    ['industry','工厂后勤','便携箱 工地药柜 夜班窗口 班组登记 厂区服务点 巡回服务车','caifeng']],
  yinxiangdian:[
    ['retro','磁带收藏','试听耳机 歌词簿 进口空白带 双卡录音座 绝版专柜 金曲母带库','tape'],
    ['digital','影碟新潮','展示碟架 VCD样机 立体声箱 影碟租赁 家庭影院厅 杜比试听厅','luxiang']],
  jiadianweixiu:[
    ['mechanic','电器维修','万用表 零件柜 显像管测试 返修台 长保服务站 城南维修总站','yinxiangdian'],
    ['pair:tech','电脑装机','螺丝刀组 软驱测试 接口线 内存扩容 电脑行联保 整机检测室','pc']],
  mianbaofang:[
    ['transit','旅途干粮','纸袋 咸面包 肉松卷 列车饭盒 长途口粮 站车联售柜','zaodiantan'],
    ['skill','奶油蛋糕','裱花嘴 转台 鲜奶柜 双层蛋糕 生日订制室 婚礼蛋糕塔','wedding']],
  lvguang:[
    ['transit','过路住宿','开水瓶 行李房 叫醒钟 车次黑板 站前接送 车站联订处','travel'],
    ['office','出差长租','书桌 电话分机 发票夹 会议角 单位协议房 商务公寓楼','print']],
  pifabu:[
    ['industry','厂货直销','样品袋 厂家目录 塑封机 订货电报 厂货展厅 厂商洽谈会','wujin'],
    ['supply','跨街配送','手推车 捆包机 送货三轮 分拣台 城市总仓 五街调拨站','xiaochaoshi']],
  dajiudian:[
    ['office','商务会议','传真台 投影机 同传耳机 会议厅 签约中心 城南峰会厅','print'],
    ['pair:trade','婚庆酒席','双喜灯 酒席台 花车队 影楼联单 新婚礼堂 百对集体婚礼','wedding']],
  baihuo:[
    ['weekend','周末展卖','橱窗模特 试衣间 中庭舞台 周末抽奖 城市购物节 全城百货周','lengyin'],
    ['chain','联营柜台','楼层导购 专柜租约 联销单 跨店积分 总店联营网 百柜同庆','caifeng']],
  yingcheng:[
    ['retro','老片重映','手写票根 红绒布幕 胶片修补 经典双片 回忆电影院 城南电影节','dapaidang'],
    ['digital','立体声厅','试听台 立体声解码 矩阵音箱 宽屏幕 全景影厅 环幕影厅','karaoke']],
  dafandian:[
    ['skill','名厨掌勺','食谱簿 冷菜台 砂锅间 师徒灶 招牌满席 百味名厨宴','liangyou'],
    ['office','商务包席','隔断屏风 包间电话 接待菜单 单位签单 城市宴宾厅 外宾宴会厅','tea']],
  douhua:[
    ['regular','老巷甜碗','红糖罐 桂花蜜 小圆子 订碗木牌 巷口糖水铺 百碗桂花会','lengyin'],
    ['industry','工友咸档','咸菜罐 辣油锅 大号饭桶 班车送餐 车间食堂单 工段送餐线','zaodiantan']],
  photo:[
    ['tour','景点快照','三脚架 海鸥相机 风光底板 码头冲印 城市明信片 江岸影展','travel'],
    ['office','证件快印','红蓝布景 四格相机 裁相刀 加急柜台 单位合影单 全厂全家福','print']],
  tape:[
    ['retro','随身听','磁头清洁带 试听角 空白磁带 录歌簿 街头金曲榜 电台点歌夜','karaoke'],
    ['school','校园广播','点歌卡 双卡录音机 校园采访 校庆合唱带 毕业专辑 校园金曲合辑','wenjudian']],
  pager:[
    ['transit','旅客寻呼','公话亭 找零盒 失物广播 到站留言 旅客接洽处 车站失物联查','lvguang'],
    ['digital','数字通信','数字屏 中文机 信号中继 短消息台 移动营业厅 全城漫游台','mobile']],
  print:[
    ['school','校园油印','蜡纸 铁笔 油印滚筒 讲义装订 校刊工作室 城南青年报','wenjudian'],
    ['office','商务快印','五笔字根表 针式打印机 名片机 传真收件 商务印务部 联号彩印厂','pc']],
  noodle:[
    ['industry','工友大碗','搪瓷碗 加面牌 卤蛋锅 班组餐券 夜班食堂 全厂早餐线','liangyou'],
    ['skill','手拉细面','揉面台 骨汤桶 明档 红油配方 老汤招牌 面艺传习馆','dapaidang']],
  skate:[
    ['weekend','周末花滑','护腕 彩灯串 双人滑道 花样赛 城市冰鞋杯 花滑邀请赛','lengyin'],
    ['school','学生训练','初学栏 分码鞋柜 练习课 校队训练营 青少年赛场 少年冰鞋队','tape']],
  karaoke:[
    ['retro','卡拉 OK','歌单本 双麦克风 伴奏带 混响器 城区歌友会 城南歌王赛','tape'],
    ['tour','舞厅夜色','旋转灯球 镜墙 伴舞台 乐队驻场 江畔舞会 露天乐队节','dapaidang']],
  wedding:[
    ['tour','外景婚纱','花束 反光板 外景车 江景画册 蜜月旅拍 江轮婚礼','photo'],
    ['skill','棚拍精修','柔光罩 手绘背景 双闪灯 手工修版 影楼名作 百年婚照展','lifadian']],
  pc:[
    ['mechanic','兼容机','大机箱 软驱 内存条 主板测试 装机作坊 整机老化房','jiadianweixiu'],
    ['office','单位采购','样机台 打印套件 机房布线 培训教室 单位电脑室 单位局域网','print']],
  furniture:[
    ['regular','成家套装','组合柜 三人沙发 席梦思 新房搭配 整屋送装 新居样板间','caifeng'],
    ['industry','厂价直销','板材样本 货车 组装线 展销会 木厂联营 城南家博会','wujin']],
  tea:[
    ['regular','街坊茶社','盖碗 竹椅 棋桌 收音机 老客雅座 百桌棋友会','baokanting'],
    ['tour','江畔评书','醒木 茶点托盘 茶艺台 评书台 游船茶会 码头书场','photo']],
  netbar:[
    ['digital','拨号上网','调制解调器 浏览器 电子邮箱 网页设计台 城市信息港 个人主页社','pc'],
    ['weekend','局域网','同轴线 网卡 集线器 组队包间 联机比赛 城南联机杯','jieji']],
  travel:[
    ['tour','江景团','导游旗 江景地图 渡轮票 夜航团 江南环线 两岸夜游节','photo'],
    ['transit','铁路专线','时刻表 硬卧票 团体车厢 跨省接驳 旅游专列 跨省联票网','lvguang']],
  music:[
    ['weekend','周末巡演','售票窗 乐手台 灯光架 联合演出 巡回音乐节 露天万人场','karaoke'],
    ['pair:play','文娱联票','海报墙 会员票根 影厅套票 舞池联动 全城文化卡 五街通票','tape']],
  mobile:[
    ['digital','移动通信','大哥大展示 选号册 翻盖机柜 短信体验 个人通信馆 短信俱乐部','pager'],
    ['chain','街区网点','代理柜 服务卡 连锁号簿 区域售后 全城服务网 城南总经销','pc']],
  expo:[
    ['industry','工业订货','样品台 搬运梯 洽谈桌 采购团 机械博览会 国货展销季','wujin'],
    ['office','国际展会','外语标牌 商务中心 传真间 参展专线 国际贸易周 国际商贸节','travel']],
  tower:[
    ['tour','城市观光','观光电梯 望远镜 旋转餐厅 纪念邮局 城市天际线 云顶观景台','travel'],
    ['chain','总部经济','办公室 会议层 调度大厅 品牌展廊 百店总部 城南商会总部','mobile']]
};
for(const routes of Object.values(RECIPES)){
  for(let i=0;i<routes.length;i++){
    const [mode,title,names,partner] = routes[i];
    routes[i]={mode,title,nodes:names.split(' '),partner};
  }
}

const TRACK_MAX = 6;
const TRACK_LIMIT = TRACK_MAX*2;
const REFERRAL_RATE = 12;
const REFERRAL_CAP = 24;
function isFlagship(s){return !!s.tracks?.some(rank=>rank>=5);}
function dualMaster(s){return craftRank(s)===TRACK_LIMIT;}
function referralTargets(s){
  return RECIPES[s.bizId].filter((_,i)=>s.tracks?.[i]>=5).map(r=>r.partner);
}
const RANK_COST = [0,.26,.48,.8,1.25,1.9,2.6];
const RANK_POWER = [0,1,1.9,3,4.2,6,7.5];
const FACILITIES = {
  retail:[['毛坯','货架','沿街橱窗','自选卖场','联营专柜','中庭展厅'],['排面陈列','收银台','条码机','冷藏货架','电子盘点机','联网收款台']],
  trade:[['毛坯','工作台','样品橱窗','师傅工坊','学徒间','名师传习馆'],['老工具','成套工具','精工台','台式电钻','精密量具','数控加工台']],
  eat:[['毛坯','灶间','堂食区','明档厨房','雅座包间','宴客楼'],['煤球炉','双眼灶','冷藏柜','抽油烟机','蒸汽烤箱','中央配餐线']],
  play:[['毛坯','隔音墙','灯光墙','包场大厅','分区包厢','演出剧场'],['单声道','立体声','调音台','低音炮','环绕音响','舞台调光台']],
  tech:[['毛坯','接线台','演示区','机房专线','样机展厅','技术体验馆'],['基础线路','稳压器','备用电源','数字交换机','局域网络','机房总控台']],
  service:[['毛坯','接待处','洽谈室','迎宾大厅','贵宾休息室','商务会馆'],['登记簿','内线电话','传真机','自动总机','电脑登记台','联网预订台']]
};
function facilityName(s,kind,level){
  return FACILITIES[bizOf(s).sector][kind==='hard'?0:1][level];
}
function craftRank(shop){ return (shop.tracks?.[0]||0)+(shop.tracks?.[1]||0); }
function hasMode(shop,key){
  const idx = RECIPES[shop.bizId].findIndex(r=>r.mode===key);
  return shop.tracks?.[idx]||0;
}

// 每条路线的增幅都直接用于结算与预览。不同业态分享经营规律，实际组合各不相同。
const ROUTE_MODES = {
  school:{needs:['school','college'],text:'学校或学院在街，开学月再加成',peak:10,base:2,gate:'equip'},
  office:{needs:['office','exhibition','bank'],text:'商务客多，工作日订单集中',peak:8,base:2,gate:'hard'},
  industry:{needs:['factory','yards','market'],text:'工厂、货场或市场长单，另省耗材',peak:7,base:2,gate:'equip'},
  transit:{needs:['rail','bus','ferry'],text:'车站或轮渡乘客，春运及暑运更旺',peak:10,base:2,gate:'equip'},
  tour:{needs:['garden','ferry','hotel','square','venue'],text:'景区、广场、舞池或旅店，周末更旺',peak:9,base:2,gate:'hard'},
  regular:{text:'低价或平价留老客，有小区更好，额外涨繁荣',peak:6,base:2,gate:'hard'},
  weekend:{text:'周末爆满，平日也有少量回头客',peak:19,base:3,gate:'hard'},
  summer:{text:'5 至 9 月旺季，全年付制冷费',peak:15,base:2,gate:'equip'},
  winter:{text:'10 至 4 月旺季，全年付燃料费',peak:11,base:2,gate:'hard'},
  skill:{text:'平均服务 ≥80 且专业岗位到岗，可走高价路线',peak:9,base:2,gate:'hard'},
  mechanic:{text:'设备 2 级发挥全效，降低了设备维护费',peak:7,base:3,gate:'equip'},
  chain:{text:'同业跨街开分店，每多一条街加成提升',peak:12,base:2,gate:'hard'},
  supply:{text:'外街零售、餐饮店越多，供货收入越高，还能为它们省耗材',peak:12,base:2,gate:'equip'},
  retro:{text:'1994 年起走红，1999 年后怀旧专场抵消一部分衰退',peak:10,base:5,gate:'hard'},
  digital:{text:'数码生意逐年走强，1998 年起不受旧技术衰退影响',peak:12,base:2,gate:'equip'},
  pair:{text:'同街有互补店即可联营',peak:9,base:2,gate:'hard'}
};
function routeInfo(shop,index,buildings=shopBuildings(shop),shops=state.shops,day=state.day){
  const route = RECIPES[shop.bizId][index];
  const [type,partner] = route.mode.split(':');
  const rule = ROUTE_MODES[type];
  const street = shopStreet(shop);
  const {year,month} = getDate(day);
  const weekend = isWeekend(day);
  const staff = staffInfo(shop);
  const units = shop.staff.length;
  const rank = shop.tracks?.[index]||0;
  let strength = rule.needs ? Number(hasSource(buildings,rule.needs)) : 0;
  let extra = 0, status = '', detail = rule.text;
  switch(type){
    case 'school':
      if(strength && [3,9].includes(month)) extra=4;
      if([1,2,7,8].includes(month)) strength*=.3;
      break;
    case 'office': if(weekend) strength*=.45; break;
    case 'transit': if(strength && [1,2,7,8].includes(month)) extra=3; break;
    case 'tour': if(strength && weekend) extra=4; break;
    case 'regular':
      strength=shop.priceMode==='premium' ? .15:1;
      if(hasSource(buildings,['home'])) extra=1;
      break;
    case 'weekend': strength=Number(weekend); break;
    case 'summer': strength=Number(month>=5 && month<=9); break;
    case 'winter': strength=Number(month<=4 || month>=10); break;
    case 'skill': {
      const avg = units ? shop.staff.reduce((sum,p)=>sum+p.service,0)/units : 0;
      strength = Number(avg>=80 && staff.specialOk);
      status = '当前平均服务 '+Math.floor(avg);
      if(strength && shop.priceMode==='premium') extra=2;
      break;
    }
    case 'mechanic': strength=Math.min(1,shop.equip/2); break;
    case 'chain': {
      const branches = shops===state.shops && frozenCache
        ? [...(shopIndex().biz[shop.bizId]||[])].filter(id=>id!==street).length
        : new Set(shops.filter(s=>s.bizId===shop.bizId && shopStreet(s)!==street).map(shopStreet)).size;
      strength=Math.min(1,branches/3);
      status='外街分店覆盖 '+branches+' 街';
      break;
    }
    case 'supply': {
      const tally=()=>shops.filter(s=>shopStreet(s)!==street && ['retail','eat'].includes(bizOf(s).sector)).length;
      const count=shops===state.shops?shopMemo('clients:'+street,tally):tally();
      strength=Math.min(1,count/8);
      status='外街供货 '+count+' 家';
      break;
    }
    case 'retro': strength=year>=1999 ? .5:year>=1994?1:.2; break;
    case 'digital': strength=Math.min(1,Math.max(0,(year-1993)/5)); break;
    case 'pair':
      detail='同街有'+SECTORS[partner].name+'店即可联营';
      { const seek=()=>shops.some(s=>s.doorId!==shop.doorId && shopStreet(s)===street && bizOf(s).sector===partner);
        strength=Number(shops===state.shops?shopMemo('pair:'+shop.doorId+partner,seek):seek()); }
      break;
  }
  const points = RANK_POWER[rank];
  const rate = Math.round(10*(rule.base+strength*(rule.peak-rule.base)+extra)*points)/10;
  const bonus = rank*(type==='regular'?3:type==='skill'||type==='weekend'?2:1);
  const fee = Math.round(bizOf(shop).build * points * (['summer','winter','digital','weekend'].includes(type) ? .011:.004));
  return {route,type,rank,rate,bonus,fee,detail,status:status||(strength>=1?'旺销':strength>0?'部分生效':'基础收益'),gate:rule.gate};
}
function routeTotals(shop,buildings,shops,day){
  const total = {rate:0,bonus:0,fee:0};
  for(let i=0;i<2;i++){
    if(!shop.tracks?.[i]) continue;
    const route = routeInfo(shop,i,buildings,shops,day);
    total.rate+=route.rate;
    total.bonus+=route.bonus;
    total.fee+=route.fee;
  }
  if(dualMaster(shop)) total.fee=Math.round(total.fee*.8);
  return total;
}
function routeCost(shop,index,rank){
  const {mode} = RECIPES[shop.bizId][index];
  const factor = ({regular:.8,skill:1.1,chain:.9,weekend:1.15,digital:1.25,supply:1.15})[mode]||1;
  return round50(bizOf(shop).build*RANK_COST[rank]*factor);
}
function routePlan(shop,index){
  const info=routeInfo(shop,index);
  const next=info.rank+1;
  const tracks=[...(shop.tracks||[0,0])];
  let reason='';
  if(next>TRACK_MAX) return {info,reason:'专线已满级'};
  if(next>=3 && shop[info.gate]<Math.min(2,next-2)) reason='需'+(info.gate==='hard'?'硬装':'设备')+Math.min(2,next-2)+'级';
  else if(next>=4 && !staffInfo(shop).full) reason='需满员';
  else if(next>=5 && !staffInfo(shop).specialOk) reason='需'+bizOf(shop).special;
  tracks[index]=next;
  const projected = {...shop,tracks};
  const cost = routeCost(shop,index,next);
  if(!reason && cost>state.cash) reason='资金不足';
  return {info,reason,cost,projected,nextInfo:routeInfo(projected,index),name:info.route.nodes[next-1]};
}
function investRoute(id,index){
  const shop=findShop(id);
  if(!shop || ![0,1].includes(index)) return false;
  const p=routePlan(shop,index);
  if(p.reason) return false;
  state.cash-=p.cost;
  shop.tracks=p.projected.tracks;
  registerMaster(shop);
  logEvent('招牌',shopLabel(shop)+'添置了「'+p.name+'」，花费 '+money(p.cost)+'。');
  return true;
}
function dropRoute(id,index){
  const shop=findShop(id);
  if(!shop || ![0,1].includes(index) || !shop.tracks?.[index]) return false;
  const rank=shop.tracks[index];
  const refund=Math.round(routeCost(shop,index,rank)*.35);
  state.cash+=refund;
  shop.tracks[index]--;
  logEvent('招牌',shopLabel(shop)+'撤回「'+RECIPES[shop.bizId][index].nodes[rank-1]+'」，收回 '+money(refund)+'。');
  return true;
}

// 连升逐级复用单次升级的校验。预览不消费资金，确认时重新核对可达级别和总价。
function routeBundle(shop,index){
  let projected=shop,cost=0;
  const names=[];
  while(projected.tracks[index]<TRACK_MAX){
    const p=routePlan(projected,index);
    if(p.reason || cost+p.cost>state.cash) break;
    cost+=p.cost;
    projected=p.projected;
    names.push(p.name);
  }
  return {projected,cost,names,rank:projected.tracks[index]};
}
function investBundle(id,index,rank,price){
  const s=findShop(id);
  if(!s || ![0,1].includes(index)) return false;
  const p=routeBundle(s,index);
  if(p.names.length<2 || p.rank!==rank || p.cost!==price) return false;
  state.cash-=p.cost;
  s.tracks=p.projected.tracks;
  registerMaster(s);
  logEvent('招牌',shopLabel(s)+'「'+RECIPES[s.bizId][index].title+'」连升至 '+rank+' 级，花费 '+money(price)+'。');
  return true;
}
