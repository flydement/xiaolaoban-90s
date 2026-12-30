'use strict';

/* 城郊房产：北郊乡和江东滩两张地图，十二个村子。
   买下拆迁权 → 选盖什么、怎么补偿 → 施工 → 开盘，按月卖房回款，或者留着收租。
   房价随年份涨跌，投入是真金白银，买贵了、卖急了都会亏。一次性收支只进现金，不算进店铺利润和升级。 */
const REGIONS={
  north:{name:'北郊乡',short:'北郊',level:3,color:'#5f7d3a',cols:36,rows:26,area:'城北 · 菜地与果园',
    intro:'公交车到头还要再走两里地。菜地、果园、水库，六个村子，等着有人来谈。',
    roads:[[1,9,36,2],[12,1,2,26],[25,1,1,26],[1,18,36,1]],
    scenery:[['hills',1,1,11,8],['fields',14,1,11,8],['orchard',26,1,11,8],['fields',1,11,11,7],['pond',14,11,11,7],['fields',26,11,11,7],
      ['orchard',1,19,11,8],['fields',14,19,11,8],['fields',26,19,11,8]]},
  east:{name:'江东滩',short:'江东',level:6,color:'#3b7286',cols:36,rows:26,area:'江东 · 滩涂与货场',
    intro:'隔一条江，地价差三倍。都说桥一通就要翻身，六个村子的门口已经有人在量地。',
    roads:[[1,14,36,2],[18,6,2,18],[1,23,36,1]],
    scenery:[['river',1,1,36,5],['green',1,6,17,1],['green',20,6,17,1],['marsh',1,7,17,7],['fields',20,7,17,7],['fields',1,16,17,7],['marsh',20,16,17,7],
      ['rail',1,24,36,2],['green',1,26,36,1]]}
};
const REGION_IDS=Object.keys(REGIONS);
/* 新区扩建：每片还能往南再开两期，每期一条横街、一排地块。
   gaps 是纵街 [列, 宽]，from 是老纵街断头的下一行；steps 是 [名字, 老板等级, 要先用上几处, 造价, 地貌]。 */
const REGION_STEPS={
  north:{gaps:[[12,2],[25,1]],from:27,steps:[['青石岭',6,3,220000,['orchard','fields','hills']],['凤凰坡',8,6,900000,['fields','orchard','fields']]]},
  east:{gaps:[[18,2]],from:24,steps:[['江东南片',8,3,1100000,['marsh','fields']],['新江湾',10,6,2800000,['green','marsh']]]},
  lake:{gaps:[[10,1],[31,1]],from:21,steps:[['南湖镇',6,5,450000,['green','orchard','green']],['云雾山',9,9,1800000,['hills','hills','hills']]]},
  zone:{gaps:[[14,2],[27,1]],from:27,steps:[['开发区南区',7,2,900000,['yard','yard','yard']],['高新园',9,4,3200000,['yard','yard','yard']]]},
  port:{gaps:[[14,1],[28,1]],from:19,steps:[['外港',8,3,1800000,['sea','sea','sea']],['保税港区',10,6,4800000,['yard','yard','yard']]]},
  cbd:{gaps:[[11,2],[23,1],[34,2]],from:29,steps:[['新城南区',9,5,3600000,['yard','yard','yard','yard']],['中央公园区',10,9,8800000,['green','green','green','green']]]}
};
const STEP_NAMES=['一期','二期','三期'];
const stepRow=(region,step)=>REGIONS[region].rows+(step-1)*9;
const regionStep=r=>state.regions?.[r]||0;
function readRegions(raw){ return Object.fromEntries(Object.keys(REGION_STEPS).map(r=>[r,bounded(raw?.[r],0,2)])); }
// 某片新区眼下的总平面：原图加上已经扩出来的几排。
function regionPlan(r,step=regionStep(r)){
  const g=REGIONS[r],x=REGION_STEPS[r];
  if(!step) return g;
  const rows=stepRow(r,step+1),roads=[...g.roads,...x.gaps.map(([c,w])=>[c,x.from,w,rows-x.from+1])],scenery=[...g.scenery];
  for(let n=1;n<=step;n++){
    const y=stepRow(r,n)+1;let c=1;
    roads.push([1,y,g.cols,1]);
    [...x.gaps,[g.cols+1,0]].forEach(([at,w],i)=>{ scenery.push([x.steps[n-1][4][i],c,y+1,at-c,8]);c=at+w; });
  }
  return {...g,rows,roads,scenery};
}
function regionGrowPlan(r){
  const step=regionStep(r)+1,s=REGION_STEPS[r]?.steps[step-1];
  if(!s) return null;
  const used=regionUsed(r),lots=allLots(r).filter(l=>l.step===step);
  return {step,name:s[0],level:s[1],need:s[2],cost:s[3],used,lots,reason:state.level<s[1]?'老板 '+s[1]+' 级开放':used<s[2]?'先用上 '+s[2]+' 处（现在 '+used+'）':state.cash<s[3]?'资金不足':''};
}
const allLots=r=>REGIONS[r].kit?REGIONS[r].kit.all():Object.values(LANDS).filter(l=>l.region===r);
const regionUsed=r=>REGIONS[r].kit?REGIONS[r].kit.used():landsOf(r).filter(l=>lotOf(l.id)).length;
const lotLocked=l=>(l.step||0)>regionStep(l.region);
function growRegion(r){
  const p=regionGrowPlan(r);
  if(!p||p.reason) return false;
  state.cash-=p.cost;state.regionSpent=(state.regionSpent||0)+p.cost;state.regions[r]=p.step;
  logEvent('新区',REGIONS[r].name+STEP_NAMES[p.step]+'「'+p.name+'」通路，投入 '+money(p.cost)+'，多出 '+p.lots.length+' 块地。');
  return true;
}
function openRegionGrow(r){
  const g=REGIONS[r],p=regionGrowPlan(r),what=l=>l.note?l.note:l.kind?KINDS[l.kind].name+' · '+TRADES[l.trade][0]+' · '+l.level+' 级':l.homes?l.homes+' 户 · '+l.level+' 级 · 适合'+PRODUCTS[l.fit].name:SPOTS[l.spot]+' · 空地';
  if(!p) return openModal(panelHead(g.name+'扩建','两期都已建成')+'<div class="info-banner">这片新区已经扩到最大。</div>');
  openModal(panelHead(g.name+' · 扩建'+STEP_NAMES[p.step],'资金 '+money(state.cash))+`<div class="info-banner"><b>${p.name}</b><br>在南边再开一条横街、一整排地块。</div>
    ${p.lots.map(l=>`<div class="shelf-row"><span><b>${l.name}</b><small>${what(l)}</small></span></div>`).join('')}
    <p class="muted">条件：老板 ${p.level} 级、本区已用上 ${p.need} 处（现在 ${p.used}）、${money(p.cost)}。</p>
    <div class="modal-actions"><button class="btn green" data-action="do-region-grow" data-region="${r}" data-cost="${p.cost}" ${p.reason?'disabled':''}>${p.reason||'确认扩建 · '+money(p.cost)}</button><button class="btn cream" data-action="close-modal">再看看</button></div>`);
}
const growButton=r=>{ const p=regionGrowPlan(r);return p?`<button class="btn tiny ${p.reason?'cream':'gold'}" data-action="region-grow" data-region="${r}">扩建${STEP_NAMES[p.step]}</button>`:''; };
/* 盖什么：build 是建安费占拆迁费的倍数，value 是总价倍数，rent 是每月租金占总价的百分比。 */
const PRODUCTS={
  home:{name:'住宅小区',icon:'🏘️',build:1,value:1,rent:1.5,days:90,pace:24,unit:'套',note:'卖得最快'},
  shops:{name:'商业街',icon:'🏪',build:1.25,value:1.12,rent:2.4,days:80,pace:15,unit:'间',note:'租金最高'},
  park:{name:'工业园',icon:'🏭',build:.8,value:.9,rent:2,days:60,pace:18,unit:'栋',note:'造价低、工期短'}
};
const DEALS=[
  {name:'货币补偿',cost:1,stock:1,days:0,note:'按市价给钱。总有人觉得少，中途可能谈不拢'},
  {name:'原地回迁',cost:.7,stock:.8,days:20,note:'拆迁费省三成，盖好后分两成房子给村民，没有纠纷'},
  {name:'高价速迁',cost:1.35,stock:1,days:-25,note:'拆迁费多给三成五，家家痛快搬走，早 25 天完工'}
];
const SALE_MODES={
  cheap:{name:'平价走量',price:.9,pace:1.7},
  sell:{name:'随行就市',price:1,pace:1},
  dear:{name:'捂盘惜售',price:1.15,pace:.45},
  rent:{name:'整盘出租',price:1,pace:0}
};
// 建成以后还能改造。[售价每级 +%, 租金每级另 +%, 第一级占整盘市值的比例, 各类楼盘的叫法]
const RENEWS={
  face:{value:8,rent:0,cost:.05,names:{home:['外墙和园林','刷外墙、种树、修儿童乐园'],shops:['门头和步行街','统一门头、铺砖、装灯'],park:['厂房外观和道路','粉刷厂房、拓宽货车道']}},
  gear:{value:5,rent:8,cost:.045,names:{home:['电梯和水电','加装电梯、换水管电线'],shops:['空调和扶梯','中央空调、自动扶梯'],park:['供电和吊装','增容变压器、装行车']}},
  care:{value:0,rent:12,cost:.025,names:{home:['物业服务','门岗、保洁、报修热线'],shops:['招商和活动','引进名店、周末办活动'],park:['仓储和食堂','公共仓库、职工食堂']}}
};
const RENEW_MAX=3, RENEW_STEP=[1,1.3,1.7], BUYBACK=1.2, REUSE_COST=.25;
const LAND_MARGIN=2.95, LAND_FIT=1.22, LAND_DUMP=.8, WORKS_MAX=3, WORKS_GAIN=6;
// [地图, 位置, 村名, 建成后的名字, 级别, 户数, 拆迁费, 最适合盖什么, 村口见闻, 钉子户的话]
const LANDS=Object.fromEntries([
  ['shuiku','north',[15,2,8,6],'水库村','碧湖苑',3,36,45000,'home','推开窗就是水库，城里人周末骑车来钓鱼，都问这儿有没有房子。','我爹修的水库，我得住在看得见水的地方。'],
  ['guoyuan','north',[27,2,8,6],'果园村','梨花坞',4,48,90000,'home','春天满坡梨花。村支书说，来看花的比来买梨的多。','这棵老梨树一年结三百斤，你算过它值多少吗？'],
  ['zhuanyao','north',[3,11,8,6],'砖窑村','红砖里',3,30,52000,'park','三座砖窑停了两座，场地平整，拉砖的大路直通国道。','窑还热着呢，等我烧完这一窑。'],
  ['laoji','north',[27,11,8,6],'老集村','赶集坊',5,64,170000,'shops','逢五逢十赶集，人能从村头站到村尾，卖什么的都有。','我这个摊位摆了二十六年，换个楼上，谁还认得我？'],
  ['caiba','north',[3,20,8,6],'菜坝村','春晓园',6,82,320000,'home','全城一半的青菜从这儿出去。年轻人都进了城，想在家门口买楼房。','地没了，我早上起来干什么？'],
  ['doufu','north',[15,20,8,6],'豆腐村','磨坊街',7,76,560000,'shops','家家磨豆腐，天不亮就有人排队。名声在外，缺的是像样的门面。','石磨搬不走。它比我爷爷岁数还大。'],
  ['matou','east',[2,8,7,6],'旧码头村','江岸公馆',6,70,340000,'home','江面最宽的地方，晚上能看见整座城的灯。','我每天在这儿看船，看了六十年，电梯房能看见吗？'],
  ['huochang','east',[10,8,7,6],'货场村','通江物流园',7,54,540000,'park','铁路和江堤夹着的一块地，货车进出不用绕城。','我儿子在外头跑车，他回来找不到家怎么办？'],
  ['yutang','east',[21,8,7,6],'鱼塘村','映月湾',8,96,980000,'home','十几口鱼塘连成片，填一半留一半，就是现成的水景。','塘里还有三千尾鱼，你让它们搬到哪儿去？'],
  ['shachang','east',[29,8,7,6],'沙场村','江东工业城',8,60,900000,'park','地底下全是沙石，打桩省钱，厂子最爱这种地。','欠我的沙石款还没结清，谁来都不搬。'],
  ['dukou','east',[3,17,7,6],'渡口村','渡口不夜街',9,110,1700000,'shops','等船的人每天上千，桥修好以后，这里就是桥头。','我撑了三十年船。桥修好了，我就只剩这间屋子了。'],
  ['xingguang','east',[29,17,7,6],'星光村','江东新天地',10,160,3200000,'shops','规划图上，这里画了一个红圈。梁经理说，十年后没人记得它叫过星光村。','我不要钱。你告诉我，以后这地方还叫不叫星光？'],
  // 扩建后才开放：[地图, 横向位置, 第几期]
  ['shijiao','north',3,'石角村','青石小筑',6,58,260000,'home','满山青石，家家门口一对石墩子，坐得发亮。','这对石墩子是我奶奶的嫁妆，要搬就一起搬。',1],
  ['yaotian','north',15,'药田村','杏林坊',7,66,420000,'shops','种了三代药材，晒药的季节，整条路都是甘草味。','这味药要长六年，你等得起吗？',1],
  ['muchang','north',27,'木场村','松木工业园',7,52,380000,'park','锯木声从早响到晚，运木头的卡车把路压出两道沟。','锯子停了，我耳朵反倒睡不着。',1],
  ['chashan','north',3,'茶山村','云上茶舍',8,88,900000,'home','山上全是茶树，清明前的雾能漫进院子。','你先喝完这杯，再谈钱。',2],
  ['yizhan','north',15,'老驿村','驿站古街',9,104,1500000,'shops','老驿道从村里穿过，青石板上还有车辙。','马都没了，路还认得我。',2],
  ['caishi','north',27,'采石村','凤凰产业园',9,80,1200000,'park','山采平了一半，正好盖厂房。','这山我采了一辈子，留半座给我看看。',2],
  ['diweicun','east',3,'堤尾村','江枫里',8,102,1300000,'home','江堤的尽头，傍晚全村人都来堤上乘凉。','堤是我们一筐一筐土挑出来的。',1],
  ['wazha','east',21,'瓦渣村','江东汽配城',8,72,1050000,'park','满地碎瓦，据说从前是座官窑。','我挖出过一只整碗，你说这地值多少？',1],
  ['yuji','east',29,'渔集村','渔火市集',9,116,2100000,'shops','半夜开市，全城的鱼都从这儿过秤。','天亮前收摊，这么多年没人给我发过工资，也没人赶过我。',1],
  ['huwan','east',3,'芦湾村','新江湾花园',10,150,3600000,'home','芦苇长得比人高，白鹭站在水里不怕人。','鸟走了，你赔得起吗？',2],
  ['yanchang','east',21,'盐仓村','江东保税园',10,120,3200000,'park','老盐仓的墙厚得敲不响，存过全省的盐。','墙里都是盐，拆了也腌着我半辈子。',2],
  ['tatou','east',29,'塔头村','塔影天街',10,170,4800000,'shops','村口一座七层古塔，船工靠它认岸。','塔要留着。塔留着，我就搬。',2]
].map(([id,region,at,name,estate,level,homes,fee,fit,line,holdout,step=0])=>[id,{id,region,step,rect:step?[at,stepRow(region,step)+3,region==='north'?8:7,6]:at,name,estate,level,homes,fee,fit,line,holdout}]));
// 七条街里的旧村也可以自己当开发商，落成后进同一本房产账。
for(const [id,v] of Object.entries(VILLAGES)) LANDS['s-'+id]={id:'s-'+id,street:id,name:v.name,estate:v.estate,level:STREETS[id].level,homes:40,
  fee:round50(60000*Math.max(1,STREETS[id].level)**1.15),fit:'home',line:v.line};
const landsOf=region=>allLots(region).filter(l=>!lotLocked(l));

/* 房价指数，1992 年为 100。九三年冲高，跟着调控回落，九八年房改以后一路往上。 */
const HOUSE_INDEX={1992:100,1993:134,1994:104,1995:88,1996:82,1997:88,1998:104,1999:114,2000:124,2001:138,2002:154,2003:172,2004:196,2005:220};
function yearIndex(y){ return HOUSE_INDEX[y]||(y<1992?96:220*1.05**(y-2005)); }
function houseIndex(day=state.day){
  const {year,month}=getDate(day),at=(month-6.5)/12,other=at<0?year-1:year+1,wave=((year*7+month*5)%9-4)*.6;
  return Math.round(yearIndex(year)*(1-Math.abs(at))+yearIndex(other)*Math.abs(at)+wave);
}
function indexWord(day=state.day){
  const gap=houseIndex(day)-houseIndex(Math.max(0,day-180)),y=getDate(day).year;
  const word=gap>7?'在涨':gap<-7?'在跌':'平稳';
  const news=y<=1992?'南边的地皮热传到了城南，打听的人多起来了。':y===1993?'地皮一天一个价。报上开始提“宏观调控”四个字。':y<=1995?'银根收紧，银行不放款，楼盘卖得慢。':
    y<=1997?'房价在底下趴着。有人说该抄底，说了两年。':y===1998?'单位停止分房，往后都得自己买。售楼处排起了队。':y<=2001?'按揭贷款办起来了，年轻人也敢买房了。':'一年一个价，老街坊见面先问你家那片涨了多少。';
  return {gap,word,news};
}

function newLand(){ return {works:{north:0,east:0},lots:{},earned:0,spent:0,last:0}; }
function readLand(raw,s){
  const land=newLand();
  if(!raw||typeof raw!=='object') return land;
  for(const r of Object.keys(land.works)) land.works[r]=bounded(raw.works?.[r],0,WORKS_MAX);
  for(const k of ['earned','spent','last']) land[k]=Math.max(0,numberOr(raw[k]));
  for(const [id,l] of Object.entries(LANDS)){
    const o=raw.lots?.[id];
    if(!o||!Object.hasOwn(PRODUCTS,o.product)||!DEALS[o.deal]||l.street&&s.streets[l.street]?.village?.plan!==2) continue;
    const base={product:o.product,deal:o.deal,paid:Math.max(0,numberOr(o.paid)),earned:Math.max(0,numberOr(o.earned)),cut:bounded(o.cut,0,1)};
    for(const k of Object.keys(RENEWS)){ const n=bounded(o.ups?.[k],0,RENEW_MAX);if(n) (base.ups||={})[k]=n; }
    const total=landUnits(l,base);
    if(o.stage==='build'&&!l.street) land.lots[id]={...base,stage:'build',until:bounded(o.until,s.day,s.day+400),ask:Number.isFinite(o.ask)?bounded(o.ask,0,s.day+400):null};
    else if(o.stage==='open') land.lots[id]={...base,stage:'open',left:bounded(o.left,0,total),mode:Object.hasOwn(SALE_MODES,o.mode)?o.mode:'sell',day:bounded(o.day,0,s.day)};
    else if(o.stage==='sold') land.lots[id]={...base,stage:'sold',left:0,day:bounded(o.day,0,s.day)};
  }
  return land;
}
const lotOf=id=>state.land.lots[id];
// 地价跟着房价走，但走得慢些：低谷拿地便宜，高点拿地贵。
function landFee(l,day=state.day){ return round50(l.fee*(houseIndex(day)/100)**.6*(1-favorRate('developer',5,5)/100)); }
function landUnits(l,lot){ return Math.max(1,Math.round(l.homes*{home:3,shops:1.2,park:.4}[lot.product]*DEALS[lot.deal].stock*(lot.cut?.9:1))); }
function landPlan(id,product,deal){
  const l=LANDS[id],p=PRODUCTS[product],d=DEALS[deal];
  if(!l||l.street||!p||!d) return null;
  const fee=landFee(l),cost=round50(fee*d.cost+fee*p.build),total=landUnits(l,{product,deal});
  const reason=lotOf(id)?'已动工':lotLocked(l)?'先扩建'+REGIONS[l.region].name:state.level<l.level?l.level+' 级开放':state.cash<cost?'资金不足':'';
  const days=45+p.days+d.days,income=Math.round(unitPrice(id,{product,deal})*total);
  return {cost,total,days,income,rent:Math.round(income*p.rent/100),reason,fit:l.fit===product};
}
// 一套多少钱：按拆迁费定底价，再乘房价指数、对不对路和周边配套。
function unitPrice(id,lot,day=state.day){
  const l=LANDS[id],p=PRODUCTS[lot.product],full=landUnits(l,{product:lot.product,deal:0});
  const works=l.region?state.land.works[l.region]*WORKS_GAIN+builtIn(l.region,id)*2+transitLand(l.region):0;
  return l.fee*LAND_MARGIN*p.value*(l.fit===lot.product?LAND_FIT:1)*houseIndex(day)/100*(1+works/100)*(1+renewRate(lot,'value')/100)/full;
}
function builtIn(region,except){ return landsOf(region).filter(l=>l.id!==except&&['open','sold'].includes(lotOf(l.id)?.stage)).length; }
function monthlySales(id,lot=lotOf(id),mode=lot.mode){
  const m=SALE_MODES[mode],p=PRODUCTS[lot.product];
  if(mode==='rent') return {sold:0,income:Math.round(unitPrice(id,lot)*lot.left*p.rent/100*(1+renewRate(lot,'rent')/100))};
  const heat=Math.max(.6,Math.min(1.35,1+indexWord().gap/60));
  const sold=Math.min(lot.left,Math.max(1,Math.round(landUnits(LANDS[id],lot)*p.pace/100*m.pace*heat)));
  return {sold,income:Math.round(sold*unitPrice(id,lot)*m.price)};
}
const renewLv=(lot,k)=>lot?.ups?.[k]||0;
const renewSum=lot=>Object.keys(RENEWS).reduce((n,k)=>n+renewLv(lot,k),0);
function renewRate(lot,kind){ return Object.entries(RENEWS).reduce((n,[k,r])=>n+renewLv(lot,k)*r[kind],0); }
// 整盘按没改造过的市价估，改造费、改用途都照它算：卖掉几套，工程也不会变便宜。
function wholeValue(id,lot){ return unitPrice(id,{...lot,ups:null})*landUnits(LANDS[id],lot); }
function renewCost(id,k,lot=lotOf(id)){ return round50(wholeValue(id,lot)*RENEWS[k].cost*RENEW_STEP[renewLv(lot,k)]); }
function renewStep(id,k,lot=lotOf(id)){
  if(lot?.stage!=='open'||!Object.hasOwn(RENEWS,k)) return null;
  const lv=renewLv(lot,k);
  if(lv>=RENEW_MAX) return {lv,reason:'已升满'};
  const next={...lot,ups:{...lot.ups,[k]:lv+1}},cost=renewCost(id,k,lot);
  return {lv,cost,next,value:Math.round((unitPrice(id,next)-unitPrice(id,lot))*lot.left),rent:monthlySales(id,next,'rent').income-monthlySales(id,lot,'rent').income,reason:state.cash<cost?'资金不足':''};
}
function renewLot(id,k){
  const p=renewStep(id,k),lot=lotOf(id);
  if(!p||p.reason) return false;
  spendLot(lot,p.cost);lot.ups=p.next.ups;
  logEvent('房产',LANDS[id].estate+'「'+RENEWS[k].names[lot.product][0]+'」改造到 '+(p.lv+1)+' 级，花了 '+money(p.cost)+'。');
  return true;
}
function spendLot(lot,cost){ state.cash-=cost;lot.paid+=cost;state.land.spent+=cost; }
// 卖掉的楼盘可以整盘买回来，价钱比捂盘还高一截，不能靠倒手赚钱。
function buybackCost(id){ const lot=lotOf(id);return round50(unitPrice(id,lot)*landUnits(LANDS[id],lot)*BUYBACK); }
function buyBack(id){
  const lot=lotOf(id),cost=lot?.stage==='sold'?buybackCost(id):Infinity;
  if(state.cash<cost) return false;
  spendLot(lot,cost);Object.assign(lot,{stage:'open',mode:'rent',left:landUnits(LANDS[id],lot),day:state.day});
  logEvent('房产','花 '+money(cost)+' 把'+LANDS[id].estate+'整盘买了回来，先出租。');
  return true;
}
// 改用途：一套没卖时才行，街里的回迁小区不能改。
function reusePlan(id,product){
  const l=LANDS[id],lot=lotOf(id);
  if(lot?.stage!=='open'||l.street||!Object.hasOwn(PRODUCTS,product)||product===lot.product) return null;
  const next={...lot,product};next.left=landUnits(l,next);
  const cost=round50(wholeValue(id,lot)*REUSE_COST);
  return {next,cost,value:Math.round(unitPrice(id,next)*next.left)-lotValue(id),rent:monthlySales(id,next,'rent').income-monthlySales(id,lot,'rent').income,reason:lot.left<landUnits(l,lot)?'已卖出一部分，不能改':state.cash<cost?'资金不足':''};
}
function reuseLot(id,product){
  const p=reusePlan(id,product),lot=lotOf(id);
  if(!p||p.reason) return false;
  spendLot(lot,p.cost);Object.assign(lot,{product,left:p.next.left});
  logEvent('房产',LANDS[id].estate+'改成了'+PRODUCTS[product].name+'，花了 '+money(p.cost)+'。');
  return true;
}
/* 一键改造：出租的盘按多收的租金排回本快慢；在售的盘只做涨价比花费多的。最多动用一半资金。 */
function renewAllPlan(region){
  const rows=[],budget=state.cash/2;let cost=0,rent=0,value=0,short=0;
  const lots=Object.fromEntries(Object.entries(state.land.lots).filter(([id,x])=>x.stage==='open'&&(!region||LANDS[id].region===region)));
  for(let n=0;n<Object.keys(lots).length*9;n++){
    const best=Object.entries(lots).flatMap(([id,lot])=>Object.keys(RENEWS).map(k=>({id,k,p:renewStep(id,k,lot),lease:lot.mode==='rent'})))
      .filter(r=>r.p.cost&&(r.lease||r.p.value>r.p.cost)).sort((a,b)=>score(b)-score(a));
    if(!best.length) break;
    const r=best.find(x=>cost+x.p.cost<=budget);
    if(!r){ short=best.length;break; }
    rows.push({id:r.id,k:r.k,cost:r.p.cost,lease:r.lease});lots[r.id]=r.p.next;cost+=r.p.cost;if(r.lease) rent+=r.p.rent;value+=r.p.value;
  }
  return {rows,cost,rent,value,short};
  function score(r){ return r.lease?r.p.rent/r.p.cost:(r.p.value/r.p.cost-1)/12; }
}
function renewAll(region,cost){
  const p=renewAllPlan(region);
  return !!p.rows.length&&p.cost===cost&&p.rows.every(r=>renewLot(r.id,r.k));
}
function lotValue(id){ const lot=lotOf(id);return Math.round(unitPrice(id,lot)*lot.left); }
function investLand(id,product,deal){
  const p=landPlan(id,product,deal),l=LANDS[id];
  if(!p||p.reason) return false;
  state.cash-=p.cost;state.land.spent+=p.cost;
  // 货币补偿有六成村子会出一户谈不拢的，按村名固定，读档重来也一样。
  const ask=deal===0&&['guoyuan','laoji','caiba','matou','yutang','shachang','xingguang','shijiao','chashan','caishi','diweicun','yuji','huwan','tatou'].includes(id)?state.day+20:null;
  state.land.lots[id]={stage:'build',product,deal,paid:p.cost,earned:0,cut:0,until:state.day+p.days,ask};
  logEvent('房产','拿下'+REGIONS[l.region].name+l.name+'，投入 '+money(p.cost)+'，'+p.days+' 天后建成'+l.estate+'。');
  return true;
}
function openLot(id,lot){
  Object.assign(lot,{stage:'open',mode:'sell',day:state.day});
  delete lot.until;delete lot.ask;
  lot.left=landUnits(LANDS[id],lot);
  logEvent('房产',LANDS[id].estate+'建成开盘，共 '+lot.left+' '+PRODUCTS[lot.product].unit+'。');
}
function setSale(id,mode){
  const lot=lotOf(id);
  if(lot?.stage!=='open'||!Object.hasOwn(SALE_MODES,mode)) return false;
  lot.mode=mode;return true;
}
function takeIn(lot,income){ state.cash+=income;lot.earned+=income;state.land.earned+=income; }
function closeLot(id,lot){ Object.assign(lot,{stage:'sold',left:0,day:state.day});delete lot.mode;
  const net=lot.earned-lot.paid;logEvent('房产',LANDS[id].estate+'清盘，'+(net<0?'亏了 ':'净赚 ')+money(Math.abs(net))+'。'); }
function dumpLot(id){
  const lot=lotOf(id);
  if(lot?.stage!=='open') return false;
  takeIn(lot,Math.round(lotValue(id)*LAND_DUMP));closeLot(id,lot);
  return true;
}
function worksCost(region){ return round50(landsOf(region).reduce((n,l)=>n+l.fee,0)*.05*2**state.land.works[region]); }
function buildWorks(region){
  const cost=worksCost(region);
  if(!Object.hasOwn(REGIONS,region)||state.level<REGIONS[region].level||state.land.works[region]>=WORKS_MAX||state.cash<cost) return false;
  state.cash-=cost;state.land.spent+=cost;state.land.works[region]++;
  logEvent('房产',REGIONS[region].name+WORKS_NAMES[state.land.works[region]-1]+'，片区房价 +'+WORKS_GAIN+'%。');
  return true;
}
const WORKS_NAMES=['修通柏油路','接上自来水和电网','开通公交专线'];

// 每月底回款一次。
function landMonth(){
  let sum=0;const lines=[];
  for(const [id,lot] of Object.entries(state.land.lots)){
    if(lot.stage!=='open') continue;
    const {sold,income}=monthlySales(id,lot);
    takeIn(lot,income);sum+=income;lot.left-=sold;
    lines.push(LANDS[id].estate+(sold?'卖出 '+sold+' '+PRODUCTS[lot.product].unit:'收租')+' '+money(income));
    if(!lot.left) closeLot(id,lot);
  }
  state.land.last=sum;
  if(sum){ logEvent('房产','本月回款 '+money(sum)+'：'+lines.join('，')+'。');}
}
// 一天最多问一件事，弹窗开着就顺延。
function tickLand(){
  if(modalOpen) return;
  for(const [id,lot] of Object.entries(state.land.lots)){
    if(lot.stage!=='build') continue;
    if(lot.ask!=null&&state.day>=lot.ask) return void presentHoldout(id);
    if(state.day>=lot.until){ openLot(id,lot);return void presentOpening(id); }
  }
}
function presentHoldout(id){
  const l=LANDS[id],lot=lotOf(id);
  if(lot?.stage!=='build'||lot.ask==null) return false;
  const pay=round50(l.fee*.12);
  presentEvent({id:'holdout',scene:id,icon:portrait('landlord'),kicker:REGIONS[l.region].name+' · '+l.name,title:'还有一户没搬',body:'“'+l.holdout+'”<br>全村都搬空了，只有这一户还亮着灯。',choices:[
    {choice:'pay',label:'坐下来，再添一笔（−'+money(pay)+'）',note:'工期不变。'+(state.cash<pay?'<br><b>资金不足</b>':''),disabled:state.cash<pay},
    {choice:'around',label:'改图纸，把他家留下来',note:'少盖一成，工期不变，全城知名度 +6。'},
    {choice:'wait',label:'不催，等他想通',note:'工期多 40 天。'}]});
  return true;
}
function settleHoldout(id,choice){
  const lot=lotOf(id),l=LANDS[id];
  if(lot?.stage!=='build'||lot.ask==null) return;
  lot.ask=null;
  if(choice==='pay'){ const pay=round50(l.fee*.12);state.cash-=pay;lot.paid+=pay;state.land.spent+=pay;logEvent('房产',l.name+'最后一户搬了，走的时候把钥匙擦干净放在窗台上。'); }
  else if(choice==='around'){ lot.cut=1;state.fameBuff+=6;logEvent('房产',l.name+'的图纸改了，新楼中间留着一座老屋，后来成了街坊认路的记号。'); }
  else{ lot.until+=40;logEvent('房产',l.name+'停了四十天。那户人家搬走前，请工地上的人吃了顿饭。'); }
}
function presentOpening(id){
  const l=LANDS[id],lot=lotOf(id);
  if(lot?.stage!=='open') return false;
  const p=PRODUCTS[lot.product];
  presentEvent({id:'opening',scene:id,icon:p.icon,kicker:(l.region?REGIONS[l.region].name:STREETS[l.street].name)+' · 开盘',title:l.estate+'开盘了',
    body:'共 '+lot.left+' '+p.unit+'，现价每'+p.unit+' '+money(Math.round(unitPrice(id,lot)))+'，总值 '+money(lotValue(id))+'。房价指数 '+houseIndex()+'，'+indexWord().word+'。怎么卖，随时可以改。',
    choices:Object.entries(SALE_MODES).map(([k,m])=>({choice:k,label:m.name,note:saleNote(id,k)}))});
  return true;
}
function saleNote(id,mode){
  const lot=lotOf(id),q=monthlySales(id,lot,mode),m=SALE_MODES[mode],unit=PRODUCTS[lot.product].unit;
  return mode==='rent'?'不卖，每月收租约 '+money(q.income)+'，房子还在手里，等涨价':
    '每月约卖 '+q.sold+' '+unit+'，回款 '+money(q.income)+(m.price===1?'':'，单价'+(m.price>1?'高 ':'低 ')+Math.round(Math.abs(m.price-1)*100)+'%')+'，约 '+Math.ceil(lot.left/q.sold)+' 个月清盘';
}
// 街上的旧村由自己开发时，小区落成即开盘。
function openStreetEstate(street){
  const id='s-'+street,lot={product:'home',deal:0,paid:state.streets[street].village.paid,earned:0,cut:0};
  state.land.lots[id]=lot;openLot(id,lot);
}

/* 地图。区域图沿用街道地图的画布、拖动和缩放。 */
const activeRegion=()=>Object.hasOwn(REGIONS,state.ui.region||'')?state.ui.region:null;
Object.assign(SCENERY,{
  fields(x,y,w,h){
    return rect(x,y,w,h,'#a9a45f')+series(Math.ceil(h/28),j=>series(Math.ceil(w/44),i=>{
      const px=x+i*44,py=y+j*28,pw=Math.min(42,x+w-px),ph=Math.min(26,y+h-py),n=mixCell(px,py,4);
      return pw<6||ph<6?'':rect(px,py,pw,ph,['#8fa552','#a08250','#b4a950','#7f9c4c'][n])+series(Math.floor(pw/6),k=>rect(px+2+k*6,py+2,2,ph-4,['#6f8c43','#8a6c40','#cdbb5f','#648840'][n]));
    }));
  },
  orchard(x,y,w,h,leaf){
    return rect(x,y,w,h,'#9fb068')+series(Math.floor(h/26),j=>series(Math.floor(w/22),i=>plainTree(x+11+i*22,y+22+j*26,leaf,.75)+rect(x+8+i*22,y+13+j*26,2,2,'#f0d8dc')));
  },
  hills(x,y,w,h,leaf){
    const hill=(cx,by,r,c)=>artPath(`M${cx-r} ${by}l${r*.4} ${-r*.45}h${r*.25}l${r*.15} ${-r*.2}h${r*.35}l${r*.2} ${r*.25}h${r*.2}l${r*.45} ${r*.4}Z`,c);
    return rect(x,y,w,h,'#9fb068')+hill(x+w*.32,y+h*.55,w*.3,'#6f8a5a')+hill(x+w*.66,y+h*.7,w*.32,'#5d7a50')+hill(x+w*.38,y+h*.92,w*.36,'#7f9a58')+
      series(6,i=>plainTree(x+14+i*(w-24)/5.4,y+h-3-(i%2)*8,leaf,.7));
  },
  pond(x,y,w,h,leaf){
    return rect(x,y,w,h,'#a9b468')+`<rect x="${x+8}" y="${y+10}" width="${w-16}" height="${h-22}" rx="18" fill="#cdbb92"/><rect x="${x+11}" y="${y+13}" width="${w-22}" height="${h-28}" rx="16" fill="#4c8f95"/>`+
      series(7,i=>rect(x+24+(i*37)%(w-60),y+24+(i*17)%(h-54),12,1,'#a9dcd4'))+rect(x+w/2-3,y+h-26,6,18,'#8a6a45')+plainTree(x+12,y+h-3,leaf,.8)+plainTree(x+w-12,y+h-5,leaf,.8);
  },
  marsh(x,y,w,h){
    return rect(x,y,w,h,'#a7a56c')+series(Math.floor(w*h/900),i=>{
      const px=x+4+mixCell(x+i*29,y+i*13,Math.max(1,w-26)),py=y+6+mixCell(x+i*7,y+i*43,Math.max(1,h-16));
      return i%3?rect(px,py,1,7,'#6f7f45')+rect(px+3,py-2,1,9,'#7f8f4f')+rect(px+6,py+1,1,6,'#6f7f45'):rect(px,py,18,5,'#5f979a')+rect(px+4,py+2,7,1,'#a9dcd4');
    });
  },
  shoprow(x,y,w,h,leaf){
    let art=rect(x,y,w,h,'#d8c79c')+rect(x,y+h/2-4,w,8,'#c7b487');
    for(const by of [y+6,y+h/2+8]) for(let i=3,n=0;i+22<=w;i+=25,n++)
      art+=rect(x+i+1,by+32,22,2,'#00000030')+rect(x+i,by+6,22,26,['#e2c79a','#d3a37f','#e8d9b4'][n%3])+rect(x+i,by+3,22,4,'#7c4636')+rect(x+i+1,by+14,20,5,['#b4402f','#2f6f7c','#3f7a4a','#b5862b'][(n+(by>y+h/2?2:0))%4])+
        rect(x+i+3,by+9,4,3,'#ffdd83')+rect(x+i+14,by+9,4,3,'#557b86')+rect(x+i+3,by+21,9,8,'#44646a')+rect(x+i+14,by+21,5,11,'#5b4030');
    return art+plainTree(x+w-5,y+h/2+3,leaf,.6);
  },
  factories(x,y,w,h){
    let art=rect(x,y,w,h,'#c0b48e');
    for(const [j,by] of [y+8,y+h/2+4].entries()) for(let i=4;i+50<=w;i+=58)
      art+=rect(x+i+2,by+34,48,3,'#00000030')+rect(x+i,by+12,48,23,j?'#c9d3cf':'#dcd2b6')+series(4,k=>artPath(`M${x+i+k*12} ${by+12}v-7l12 7Z`,j?'#4a7285':'#a34a35'))+
        series(5,k=>rect(x+i+3+k*9,by+17,6,4,'#557b86'))+rect(x+i+17,by+24,14,11,'#5d6468')+rect(x+i+18,by+26,12,1,'#8b9498');
    return art+rect(x+w-9,y+10,5,h/2-8,'#a0573d')+rect(x+w-9,y+14,5,2,'#f3e6c4');
  }
});
const LOT_ART={home:'estate',shops:'shoprow',park:'factories'};
function lotKind(id){
  const lot=lotOf(id);return !lot?'houses':lot.stage==='build'?'razed':LOT_ART[lot.product];
}
function regionSignature(){
  const r=activeRegion();
  const kit=REGIONS[r].kit;
  return [r,regionStep(r),seasonOf(getDate(state.day).month),state.land.works[r],...landsOf(r).map(l=>kit?kit.sign(l):lotKind(l.id)+renewSum(lotOf(l.id)))].join('|');
}
// 改造过的楼盘看得出来：先添花坛，再立路灯，最后挂上彩旗和门楼。
function renewArt(x,y,w,h,n,leaf){
  if(!n) return '';
  const by=y+h-7;let art='';
  for(let i=6;i<w-10;i+=12) art+=rect(x+i,by,8,4,leaf[0])+rect(x+i+2,by-1,2,2,'#e2574c')+rect(x+i+5,by-1,2,2,'#ffd45e');
  if(n>=4) for(let i=12;i<w-8;i+=30) art+=rect(x+i,by-16,2,16,'#3b4650')+rect(x+i-2,by-18,6,3,'#ffe9a0');
  if(n>=7){ const m=Math.round(x+w/2);art+=rect(m-17,by-19,4,20,'#a8812f')+rect(m+13,by-19,4,20,'#a8812f')+rect(m-20,by-24,40,6,'#c9402f')+rect(m-15,by-22,30,2,'#ffd45e'); }
  return art;
}
function regionPicture(r){
  const plan=regionPlan(r),leaf=LEAF[seasonOf(getDate(state.day).month)],box=([x,y,w,h])=>[(x-1)*CELL,(y-1)*CELL,w*CELL,h*CELL];
  let art=rect(0,0,plan.cols*CELL,plan.rows*CELL,'#a9a45f');
  for(const [kind,...a] of plan.scenery) art+=SCENERY[kind](...box(a),leaf,getDate(state.day).year);
  for(const l of landsOf(r)) art+=SCENERY[plan.kit?plan.kit.art:lotKind(l.id)](...box(l.rect),leaf,0,l.id)+(plan.kit?'':renewArt(...box(l.rect),renewSum(lotOf(l.id)),leaf));
  // 柏油路是一级配套，没修之前都是土路。
  art+=roadArt(plan,()=>!!plan.kit||state.land.works[r]>0,leaf,.55);
  return pixelSVG(plan.cols*CELL,plan.rows*CELL,art,'ground-art');
}
function lotStatus(l){
  const lot=lotOf(l.id),p=lot&&PRODUCTS[lot.product];
  if(!lot) return state.level<l.level?l.level+' 级开放':l.homes+' 户 · 可拆迁';
  if(lot.stage==='build') return p.name+'施工 · 剩 '+Math.max(0,lot.until-state.day)+' 天';
  if(lot.stage==='sold') return '已清盘 · '+(lot.earned>=lot.paid?'净赚 ':'亏 ')+shortMoney(Math.abs(lot.earned-lot.paid));
  return (lot.mode==='rent'?'出租中 · ':'在售 · 剩 ')+lot.left+' '+p.unit+(renewSum(lot)?' · 改造 '+renewSum(lot)+' / 9':'');
}
function regionTile(l){
  const kit=REGIONS[l.region].kit;
  if(kit) return kit.tile(l);
  const lot=lotOf(l.id);
  return {cls:lot?lot.stage:state.level<l.level?'locked':'ready',name:lot&&lot.stage!=='build'?l.estate:l.name,status:lotStatus(l),action:'land',key:'land'};
}
function regionCount(r){ return REGIONS[r].kit?REGIONS[r].kit.count():landsOf(r).filter(l=>lotOf(l.id)).length+'/'+landsOf(r).length+' 房产'; }
function regionGridHTML(){
  const r=activeRegion();
  return landsOf(r).map(l=>{
    const t=regionTile(l);
    return `<button class="village-land land-lot ${t.cls}" style="${blockPosition(l.rect)}" data-action="${t.action}" data-${t.key}="${l.id}">
      <b>${t.name}</b><span>${t.status}</span></button>`;
  }).join('')+transitStopsHTML(r,regionPlan(r));
}
function regionTraffic(){
  const plan=regionPlan(activeRegion()),flat=plan.roads.filter(r=>r[2]>r[3]);
  const arts=[bicycleArt(1),truckArt(),bicycleArt(2),motorbikeArt(),sideCarArt('#3f6f86'),bicycleArt(3)];
  return flat.flatMap(([x,y,w,h],i)=>[0,1,2].map(n=>`<span class="street-vehicle ${n%2?'rev':''}" style="--lane:${(y-1+h/2+(n%2?-.05:h>1?.75:.4)).toFixed(2)};--from:${x-2};--to:${x+w};--rest:${(.2+n*.3).toFixed(2)};--dur:${26+n*7+i*5}s;animation-delay:-${n*9+i*4}s">${arts[(i*3+n)%6]}</span>`)).join('');
}
function regionHeadHTML(){
  const r=activeRegion(),g=REGIONS[r],lots=landsOf(r);
  if(g.kit) return g.kit.head(g);
  const t=indexWord(),works=state.land.works[r],busy=lots.filter(l=>lotOf(l.id)).length;
  return `<div class="map-title-wrap"><h2>${g.name}<span class="count-pill">${busy}/${lots.length} 已开发</span></h2><span class="map-sub">${g.area}</span></div>
    <div class="map-legend">${zoomHTML()}
    <button class="btn tiny green" data-action="land-book">房产账</button>${lots.some(l=>lotOf(l.id)?.stage==='open')?`<button class="btn tiny gold" data-action="land-renew-open" data-region="${r}">一键改造</button>`:''}
    <button class="btn tiny teal" data-action="land-works" data-region="${r}">配套 ${works}/${WORKS_MAX}</button>
    ${growButton(r)}<button class="btn tiny gold" data-action="city">回到城市地图</button></div>
    <div class="land-strip"><b>房价指数 ${houseIndex()}</b><em class="${t.gap>7?'up':t.gap<-7?'down':''}">${t.gap>7?'▲':t.gap<-7?'▼':'■'} ${t.word}</em><span>${t.news}</span></div>`;
}
function regionNav(r){
  const g=regionPlan(r),tint={fields:'#a9a45f',orchard:'#8ea65a',hills:'#6f8a5a',pond:'#4a93a4',marsh:'#94975f',river:'#4a93a4',rail:'#7c6b56',green:'#8ea65a',yard:'#a9ba70',sea:'#2f7086',lakewater:'#4a96a0'},lots=landsOf(r);
  let art=rect(0,0,g.cols,g.rows,'#a9a45f');
  for(const [k,x,y,w,h] of g.scenery) art+=rect(x-1,y-1,w,h,tint[k]);
  for(const [x,y,w,h] of g.roads) art+=rect(x-1,y-1,w,h,'#58534a');
  for(const l of lots){ const [x,y,w,h]=l.rect;art+=rect(x-1,y-1,w,h,g.kit?g.kit.tone(l):{houses:'#d9c79a',razed:'#c98a4a'}[lotKind(l.id)]||'#ffd257'); }
  return `<nav id="map-nav" aria-label="村落快速定位"><button class="pan-view" data-action="pan" aria-label="小地图，点按移动视野" style="aspect-ratio:${g.cols}/${g.rows}">${pixelSVG(g.cols,g.rows,art,'mini-plan')}<i id="view-window"></i></button>
    <div class="pan-list">${lots.map(l=>`<button class="pan-go" data-action="pan-land" data-land="${l.id}" style="--tone:${g.kit?g.kit.tone(l):lotOf(l.id)?'#b0643f':g.color}">${l.name}</button>`).join('')}</div></nav>`;
}
// 新区都在城市地图里，街道栏只留一个入口。
function regionTabs(){
  return `<button class="street-tab region-tab" data-action="city" style="--street:#b57d28"><b>城市地图</b><small>${REGION_IDS.length} 片新区 ›</small></button>`;
}

/* 面板 */
let landDraft={id:'',product:'home',deal:0};
function openLand(id,product,deal){
  const l=LANDS[id],lot=lotOf(id);
  if(!l||l.street&&!lot) return;
  const place=l.region?REGIONS[l.region].name:STREETS[l.street].name;
  if(lot) return openHolding(id,l,lot,place);
  if(product==null&&landDraft.id!==id) landDraft={id,product:l.fit,deal:1};
  if(product!=null) landDraft={id,product,deal};
  const d=landDraft,p=landPlan(id,d.product,d.deal),net=p.income-p.cost;
  const pick=(kind,key,on,name,note)=>`<button class="land-pick ${on?'on':''}" aria-pressed="${on}" data-action="land-draft" data-land="${id}" data-${kind}="${key}"><b>${name}</b><small>${note}</small></button>`;
  openModal(panelHead(l.name,place+' · '+l.homes+' 户 · 资金 '+money(state.cash))+
    `<div class="info-banner">${l.line}</div>
    <div class="section-title">拆了盖什么</div><div class="land-picks">${Object.entries(PRODUCTS).map(([k,x])=>pick('product',k,d.product===k,x.icon+' '+x.name+(l.fit===k?' · 对路':''),x.note+(l.fit===k?'，这里能多卖 '+Math.round((LAND_FIT-1)*100)+'%':''))).join('')}</div>
    <div class="section-title">怎么补偿村民</div><div class="land-picks">${DEALS.map((x,i)=>pick('deal',i,d.deal===i,x.name,x.note)).join('')}</div>
    <div class="sum-grid"><div class="sum-cell"><span>总投入</span><b>${money(p.cost)}</b></div><div class="sum-cell"><span>工期</span><b>${p.days} 天</b></div>
      <div class="sum-cell"><span>按今天房价全卖完</span><b>${money(p.income)}</b></div><div class="sum-cell"><span>预计净赚</span><b class="${net<0?'neg':'pos'}">${signed(net)}</b></div></div>
    <p class="muted">共 ${p.total} ${PRODUCTS[d.product].unit}，建成后按月回款；留着出租，每月约 ${money(p.rent)}。房价指数 ${houseIndex()}，${indexWord().word}，开盘时可能更高，也可能更低。</p>
    <div class="modal-actions"><button class="btn green" data-action="land-invest" data-land="${id}" data-cost="${p.cost}" ${p.reason?'disabled':''}>${p.reason||'投资拆迁 · '+money(p.cost)}</button><button class="btn cream" data-action="close-modal">再看看</button></div>`);
}
function openHolding(id,l,lot,place){
  const p=PRODUCTS[lot.product],open=lot.stage==='open',net=lot.earned-lot.paid;
  openModal(panelHead(lot.stage==='build'?l.name+' · 施工中':l.estate,place+' · '+p.name+' · '+lotStatus(l))+
    `<div class="sum-grid"><div class="sum-cell"><span>投入</span><b>${money(lot.paid)}</b></div><div class="sum-cell"><span>已回款</span><b>${money(lot.earned)}</b></div>
      <div class="sum-cell"><span>${open?'手里还值':'共'}</span><b>${open?money(lotValue(id)):landUnits(l,lot)+' '+p.unit}</b></div><div class="sum-cell"><span>${open?'卖完预计净赚':lot.stage==='sold'?'净赚':'完工'}</span><b class="${open&&net+lotValue(id)<0||lot.stage==='sold'&&net<0?'neg':'pos'}">${open?signed(net+lotValue(id)):lot.stage==='sold'?signed(net):getDate(lot.until).str}</b></div></div>
    ${open?`<div class="section-title">怎么卖 · 随时可改</div><div class="land-picks two">${Object.entries(SALE_MODES).map(([k,m])=>`<button class="land-pick ${lot.mode===k?'on':''}" aria-pressed="${lot.mode===k}" data-action="land-sale" data-land="${id}" data-mode="${k}"><b>${m.name}</b><small>${saleNote(id,k)}</small></button>`).join('')}</div>
      ${renewHTML(id,l,lot)}
      <button class="btn cream wide" data-action="land-dump" data-land="${id}">整盘转手，马上拿 ${money(Math.round(lotValue(id)*LAND_DUMP))}（八折）</button>`:
      `<div class="info-banner">${lot.stage==='build'?'推土机在干活，完工后来问你怎么卖。':'房子都住上了人。路灯是后来装的，院子里已经有人晒被子。'}</div>${lot.stage==='sold'?`<button class="btn green wide" data-action="land-buyback" data-land="${id}" data-cost="${buybackCost(id)}" ${state.cash<buybackCost(id)?'disabled':''}>整盘买回来 · ${money(buybackCost(id))}</button><p class="muted">比市价贵两成。买回来先出租，每月约收 ${money(monthlySales(id,{...lot,left:landUnits(l,lot)},'rent').income)}，之后可以升级改造，也可以再卖。</p>`:''}`}
    <div class="modal-actions"><button class="btn cream" data-action="land-book">房产账</button></div>`);
}
function openLandBook(){
  const lots=Object.entries(state.land.lots),t=indexWord(),open=lots.filter(([,x])=>x.stage==='open'),value=open.reduce((n,[id])=>n+lotValue(id),0);
  const next=open.reduce((n,[id,x])=>n+monthlySales(id,x).income,0);
  openModal(panelHead('房产账','房价指数 '+houseIndex()+' · '+t.word)+
    `<div class="info-banner">${t.news}</div>
    <div class="sum-grid"><div class="sum-cell"><span>累计投入</span><b>${money(state.land.spent)}</b></div><div class="sum-cell"><span>累计回款</span><b>${money(state.land.earned)}</b></div>
      <div class="sum-cell"><span>手里房产</span><b>${money(value)}</b></div><div class="sum-cell"><span>本月底预计回款</span><b>${money(next)}</b></div></div>
    <div class="section-title">房价走势 · 1992 年为 100</div>${indexChartHTML()}
    <div class="section-title">我的楼盘</div>${lots.map(([id,x])=>`<button class="store-line" data-action="land" data-land="${id}"><b>${x.stage==='build'?LANDS[id].name:LANDS[id].estate}</b><span>${lotStatus(LANDS[id])} ›</span></button>`).join('')||'<p class="muted">还没有楼盘。到北郊乡或江东滩挑一个村子，投资拆迁。</p>'}
    ${open.length?'<button class="btn green wide" data-action="land-renew-open">一键改造全部楼盘 ›</button>':''}
    <div class="modal-actions">${['north','east'].map(r=>`<button class="btn cream" data-action="region" data-region="${r}">去${REGIONS[r].name}</button>`).join('')}</div>
    <p class="muted">房产收支只进现金，不算进店铺利润和升级进度。</p>`);
}
// 只画到今天，往后的行情没人知道。
function openRenewAll(region){
  const p=renewAllPlan(region),by={};
  for(const r of p.rows) (by[r.id]||=[]).push(r);
  const held=Object.entries(state.land.lots).filter(([id,x])=>x.stage==='open'&&(!region||LANDS[id].region===region)).length;
  openModal(panelHead((region?REGIONS[region].name:'全部楼盘')+' · 一键改造','资金 '+money(state.cash)+' · 最多动用一半')+
    (p.rows.length?`<div class="sum-grid"><div class="sum-cell"><span>花费</span><b>${money(p.cost)}</b></div><div class="sum-cell"><span>楼盘增值</span><b class="pos">${signed(p.value)}</b></div><div class="sum-cell"><span>每月多收租</span><b class="pos">${signed(p.rent)}</b></div><div class="sum-cell"><span>改造</span><b>${Object.keys(by).length} 处 ${p.rows.length} 项</b></div></div>
      ${Object.entries(by).map(([id,rows])=>`<div class="shelf-row"><span><b>${LANDS[id].estate}${rows[0].lease?' · 出租':' · 在售'}</b><small>${Object.keys(RENEWS).filter(k=>rows.some(r=>r.k===k)).map(k=>RENEWS[k].names[lotOf(id).product][0]+' '+renewLv(lotOf(id),k)+' → '+(renewLv(lotOf(id),k)+rows.filter(r=>r.k===k).length)+' 级').join('，')}</small></span><b>${money(rows.reduce((n,r)=>n+r.cost,0))}</b></div>`).join('')}`:
      `<div class="info-banner">${!held?'手里没有在租在售的楼盘。卖完的可以点进去整盘买回来，再改造出租。':p.short?'资金的一半还不够做下一项。':'能划算改造的都做完了。改成出租后，还能再升提高租金的项目。'}</div>`)+
    `<p class="muted">出租的盘先做回本快的；在售的盘只做涨价比花费多的。${p.short&&p.rows.length?'资金到上限了，办完还可以接着点。':''}</p>
    <div class="modal-actions">${p.rows.length?`<button class="btn green" data-action="land-renew-all" data-region="${region||''}" data-cost="${p.cost}">全部改造 · ${money(p.cost)}</button>`:''}<button class="btn cream" data-action="land-book">房产账</button></div>`);
}
function openReuse(id){
  const l=LANDS[id],lot=lotOf(id);
  if(lot?.stage!=='open'||l.street) return;
  openModal(panelHead(l.estate+' · 改用途','现在是'+PRODUCTS[lot.product].name+' · 资金 '+money(state.cash))+
    `<div class="info-banner">这里最适合${PRODUCTS[l.fit].name}。改造等级会保留；卖出过一部分就不能再改。</div>
    ${Object.entries(PRODUCTS).filter(([k])=>k!==lot.product).map(([k,x])=>{ const p=reusePlan(id,k);return `<div class="shelf-row"><span><b>${x.icon} 改成${x.name}${l.fit===k?' · 对路':''}</b><small>整盘市值 ${signed(p.value)} · 月租 ${signed(p.rent)}</small></span><button class="btn small green" data-action="land-reuse" data-land="${id}" data-product="${k}" ${p.reason?'disabled':''}>${p.reason||money(p.cost)}</button></div>`; }).join('')}
    <div class="modal-actions"><button class="btn cream" data-action="land" data-land="${id}">返回楼盘</button></div>`);
}
function renewHTML(id,l,lot){
  return `<div class="section-title">升级改造 · 售价 +${renewRate(lot,'value')}%，租金另 +${renewRate(lot,'rent')}%</div>
    ${Object.entries(RENEWS).map(([k,r])=>{ const p=renewStep(id,k),[name,note]=r.names[lot.product];return `<div class="shelf-row"><span><b>${name} · ${p.lv} / ${RENEW_MAX} 级</b><small>${note}。${p.cost?'下一级：'+(r.value?'手里房子增值 '+money(p.value)+'，':'')+'整盘出租每月多收 '+money(p.rent):'已经是最好的了'}</small></span><button class="btn small green" data-action="land-renew" data-land="${id}" data-track="${k}" ${p.reason?'disabled':''}>${p.reason||money(p.cost)}</button></div>`; }).join('')}
    ${lot.left<landUnits(l,lot)?'<p class="muted">改造费按整盘算。房子卖得越多，留在手里的越少，改造越不划算。</p>':''}
    ${l.street?'':`<button class="btn cream wide" data-action="land-reuse-open" data-land="${id}">改用途 ›</button>`}`;
}
function indexChartHTML(){
  const now=Math.floor(state.day/30),from=Math.max(0,now-59),pts=series2(now-from+1,i=>houseIndex((from+i)*30));
  if(pts.length<2) return '<p class="muted">过了这个月就有走势。</p>';
  const max=Math.max(...pts)+6,min=Math.min(...pts)-6,x=i=>(i/(pts.length-1)*300).toFixed(1),y=v=>(70-(v-min)/(max-min)*64).toFixed(1);
  return `<svg class="index-chart" viewBox="0 0 300 74" preserveAspectRatio="none" role="img" aria-label="房价指数从 ${pts[0]} 到 ${pts.at(-1)}"><polyline points="${pts.map((v,i)=>x(i)+','+y(v)).join(' ')}" fill="none" stroke="#b0432f" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
    <div class="index-ends"><span>${getDate(from*30).str} · ${pts[0]}</span><span>最高 ${Math.max(...pts)} · 最低 ${Math.min(...pts)}</span><b>今天 ${pts.at(-1)}</b></div>`;
}
function openWorks(region){
  const g=REGIONS[region];if(!g) return;
  const n=state.land.works[region],cost=worksCost(region),lock=n>=WORKS_MAX?'已修完':state.level<g.level?g.level+' 级开放':state.cash<cost?'资金不足':'';
  openModal(panelHead(g.name+' · 片区配套','资金 '+money(state.cash))+
    `<div class="info-banner">每修一项，整片房价 +${WORKS_GAIN}%，在售和以后开盘的都算。片区里每建成一个楼盘，其他楼盘再涨 2%。</div>
    ${WORKS_NAMES.map((name,i)=>`<div class="shelf-row"><span><b>${i<n?'✓ ':''}${name}</b><small>${i<n?'已完成':i===n?money(cost):'先完成上一项'}</small></span></div>`).join('')}
    <div class="modal-actions"><button class="btn green" data-action="land-build-works" data-region="${region}" ${lock?'disabled':''}>${lock||WORKS_NAMES[n]+' · '+money(cost)}</button></div>`);
}
