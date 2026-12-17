'use strict';

// 晚报夹页里的两份联销合同。当月题材借用报纸的旺季业态，当年题材随小城变迁。
const MONTHLY_ORDERS=[
  null,
  ['家属院办年货','landlord','阿婆把各家的年货单誊在挂历背面，大米、麻糖、搪瓷盆，按楼号来领。'],
  ['硬座车厢的小推车','master','返城的火车满员了。车厢里卖盒饭，站台上接住还要换车的旅客。'],
  ['红领巾开学包','principal','学生证、作业本、铅笔和塑料包书皮，报到那天别再让家长多跑一趟。'],
  ['春游冲印券','reporter','一卷彩色胶卷只剩两格，留一格给全班，留一格给在树下卖豆花的阿姨。'],
  ['礼堂办喜酒','director','新郎借齐了迎亲的自行车。请把红被面、喜宴和合影一块儿张罗起来。'],
  ['球迷通宵场','radio','桌上放着手抄赛程，收音机调到了体育台。球迷们想找个看完球还能玩两局的地方。'],
  ['玻璃瓶汽水节','captain','轮渡上要设个冰柜，空瓶拿回码头能退钱。顺便印几张旱冰场的双人票。'],
  ['厂区消夏晚会','foreman','厂礼堂门口扯起了白幕布，放完电影大伙还想吃点夜宵、唱两首歌。'],
  ['校园点歌信','principal','广播站收到一沓点歌信，得找人排印一张歌单，再录两盒带子轮着放。'],
  ['样品箱订货会','supplier','摊位按排编号，谁家样品订得好，就能收到一叠盖了公章的三联单。'],
  ['旧物翻新周','landlord','棉袄改小，胶鞋换底，电热毯查线头。过冬前咱们把老物件都修一修。'],
  ['年终大联欢','chair','商会定了几桌饭，联欢会的节目单还在加页。灯球和卡拉 OK 也别落下。']
];
const ANNUAL_ORDERS={
  1992:['南方来货展销台','director','绿皮车捎来的花布、电子表和玻璃弹珠摆满了柜台。街道办要办第一场展销会。','xiaomaibu zahuo xiuxiu xiuche zaodiantan liangyou'],
  1993:['腰间的数字传呼','radio','报几组数字，街坊就能知道在哪儿会面。点歌台想和寻呼台一起试办听众热线。','pager print baokanting'],
  1994:['双卡机录歌周','radio','点歌信塞满抽屉，好几家店都答应给空白带留一面。缺几个肯摆试听台的掌柜。','tape yinxiangdian karaoke'],
  1995:['双休日短途游','master','早上的硬座票突然抢手起来，搭趟慢车去江边，天黑前还能赶回来。','travel skate taiqui lvguang'],
  1996:['厂办五笔速成班','foreman','厂里要把手写账本录进电脑。机房还缺一批软盘和五笔字根表。','pc print jiadianweixiu'],
  1997:['全城同看一台晚会','reporter','家家搬出大彩电，摄影组想把这条街最亮的夜景收进一张彩色跨版。','photo wedding karaoke music'],
  1998:['拨号上网体验日','chair','第一次发电子邮件要多久？商会借来几台猫，想请老师傅给个体户演示一遍。','netbar pc mobile'],
  1999:['旧带换新碟','supplier','顾客拎着一袋录像带来换碟。咱们摆出台样机，让大家听听立体声。','luxiang yinxiangdian jieji'],
  2000:['千禧夜灯火通明','mayor','钟声要响了。广场边留几间亮灯的店，给倒数的街坊递杯热茶。','tower expo music dajiudian tea']
};
const ORDER_DAYS=14;
function orderKeys(day=state.day){
  const {month,year}=getDate(day);
  return ['m'+month,'y'+Math.min(2000,year)];
}
function orderBrief(key){
  const n=Number(key.slice(1)),monthly=key.startsWith('m');
  const [title,host,line,biz]=monthly?MONTHLY_ORDERS[n]:ANNUAL_ORDERS[n];
  const ids=(monthly?SEASONS[n][2]:biz).split(' ');
  return {title,host,line,ids,issue:monthly?n+' 月联销':n+' 年专场'};
}
function orderPlan(key,street,rush=false){
  if(!orderKeys().includes(key)||!state.streets[street]) return null;
  const brief=orderBrief(key);
  const shops=streetShops(street).filter(s=>brief.ids.includes(s.bizId));
  let base=0;
  for(const s of shops){
    const ctx=quoteContext(s);
    for(let i=0;i<ORDER_DAYS;i++) base+=dayQuote(s,state.day+i,ctx).daily;
  }
  const goal=Math.ceil(base*(rush?1.25:.95));
  const bond=round50(base*(rush ? .18:.08));
  const bonus=round50(base*(rush ? .30:.10));
  let reason='';
  if(state.order) reason='已有在办合同';
  else if(state.lastOrder && Math.floor(state.lastOrder.start/30)===Math.floor(state.day/30)) reason='下月再签';
  else if(!knows(brief.host)) reason='先入驻'+STREETS[PEOPLE[brief.host].street].name;
  else if(!base) reason='本街缺少对应店铺';
  else if(state.cash<bond) reason='押金不足';
  return {key,street,rush,base,goal,bond,bonus,reason,count:shops.length};
}
function signOrder(key,street,rush){
  const p=orderPlan(key,street,rush);
  if(!p || p.reason) return false;
  const {goal,bond,bonus}=p;
  state.cash-=bond;
  state.order={key,street,rush,start:state.day,goal,bond,bonus,sales:0};
  const name=orderBrief(key).title;
  logEvent('联销',STREETS[street].name+'承接「'+name+'」，押金 '+money(bond)+'，14 天内完成流水 '+money(goal)+'。');
  return true;
}
function orderSales(order,shop){
  return order.street===shopStreet(shop) && orderBrief(order.key).ids.includes(shop.bizId);
}
function closeOrder(){
  const o=state.order;
  if(!o || state.day<o.start+ORDER_DAYS) return;
  const {title,host}=orderBrief(o.key);
  const success=o.sales>=o.goal;
  const favor=o.rush?7:3;
  if(success){
    state.cash+=o.bond+o.bonus;
    state.ordersDone++;
    state.npcs[host].favor=Math.min(100,state.npcs[host].favor+favor);
  }
  state.lastOrder=o;
  state.order=null;
  const result=success?'押金已退，奖金 '+money(o.bonus)+'，'+PEOPLE[host].name+'好感 +'+favor:'未达标，扣除押金 '+money(o.bond);
  logEvent('联销','「'+title+'」流水 '+money(o.sales)+' / '+money(o.goal)+'。'+result+'。');
  toast('「'+title+'」'+result,success?'ok':'warn');
  if(success) playCue('coin');
}
function readOrder(o,day,ended){
  if(!o || !Number.isSafeInteger(o.start) || o.start<0 || o.start>day || !orderKeys(o.start).includes(o.key)) return null;
  if((o.start+ORDER_DAYS<=day)!==ended || !STREET_IDS.includes(o.street)) return null;
  if(![o.goal,o.bond,o.bonus,o.sales].every(n=>Number.isSafeInteger(n) && n>=0) || !o.goal) return null;
  return {key:o.key,street:o.street,start:o.start,goal:o.goal,bond:o.bond,bonus:o.bonus,sales:o.sales,rush:!!o.rush};
}

function orderStatus(o){
  const left=o.start+ORDER_DAYS-state.day;
  if(left>0) return o.sales>=o.goal?'已达标 · '+left+' 天后结账':'还剩 '+left+' 天';
  return o.sales>=o.goal?'已完成 · 奖金 '+money(o.bonus):'已到期 · 扣押金 '+money(o.bond);
}
function orderShortcut(){
  const o=state.order;
  const label=o?'「'+orderBrief(o.key).title+'」'+orderStatus(o):'晚报夹页 · 供销合同';
  return `<button class="order-shortcut" data-action="orders"><span>${label}</span><b>›</b>
    ${o?`<span class="bar"><i style="width:${Math.min(100,o.sales*100/o.goal)}%"></i></span>`:''}</button>`;
}
function contractNames(brief){
  return brief.ids.map(k=>BIZ[k].name).join('、');
}
function orderReceipt(o){
  const f=orderBrief(o.key);
  const left=o.start+ORDER_DAYS-state.day;
  return `<div class="contract"><div class="contract-head"><b>${f.title}</b><em>${orderStatus(o)}</em></div>
    <p>${STREETS[o.street].name} · ${o.rush?'加急单':'普通单'} · ${getDate(o.start).str} 签约 · ${PEOPLE[f.host].name}经办</p>
    <p>流水 ${money(o.sales)} / ${money(o.goal)}　押金 ${money(o.bond)}　奖金 ${money(o.bonus)}</p>
    <div class="bar"><i style="width:${Math.min(100,o.sales*100/o.goal)}%"></i></div>
    ${left>0?`<p>本街的${contractNames(f)}都计入，包括新开的店。到 ${getDate(o.start+ORDER_DAYS).str} 自动结算。</p>
      <div class="modal-actions"><button class="btn cream" data-action="go-street" data-street="${o.street}">去${STREETS[o.street].name} ›</button>
      ${activeStreet()===o.street?'<button class="btn teal" data-action="radio">投放广播广告</button>':''}</div>`:''}</div>`;
}
function openOrders(){
  const id=activeStreet(),st=STREETS[id];
  const offers=orderKeys().map(key=>{
    const b=orderBrief(key),p=orderPlan(key,id);
    const buttons=[p,orderPlan(key,id,true)].map(plan=>`<div class="order-option">
      <b>${plan.rush?'加急单 · 125%':'普通单 · 95%'}</b>
      ${plan.count?`<span>目标 ${money(plan.goal)}<br>奖金 ${money(plan.bonus)} · 好感 +${plan.rush?7:3}</span>`:''}
      <button class="btn tiny ${plan.rush?'teal':'green'}" data-action="order-pick" data-key="${key}" data-mode="${plan.rush?'rush':'regular'}" ${plan.reason?'disabled':''}>
        ${plan.reason||'核对押金 '+money(plan.bond)}</button></div>`).join('');
    return `<article class="contract"><div class="contract-head"><b>${b.title}</b><em>${b.issue}</em></div>
      <p>${PEOPLE[b.host].name}　“${b.line}”</p>
      <p>${contractNames(b)}　·　${st.name}匹配 ${p.count} 家${p.base?'，预计 14 天流水 '+money(p.base):''}</p>
      <div class="path-grid">${buttons}</div></article>`;
  }).join('');
  openModal(panelHead('城南晚报 · 供销合同',st.name+' · '+getDate(state.day).str+' · 资金 '+money(state.cash)+' · 已完成 '+state.ordersDone+' 单')+
    (state.order?orderReceipt(state.order):
      '<div class="info-banner">全城每月可签一份。按当前街未来 14 天的预计流水定目标。签约交押金，达标退回并发奖金，未达标扣押金。可先切换街道再比较。</div>'+offers)+
    (state.lastOrder?'<div class="section-title">上期存根</div>'+orderReceipt(state.lastOrder):'')+
    '<div class="modal-actions"><button class="btn cream" data-action="paper">翻阅晚报</button><button class="btn teal" data-action="city">城市地图</button></div>');
}
function confirmOrder(key,rush){
  const id=activeStreet(),p=orderPlan(key,id,rush);
  if(!p || p.reason) return;
  const brief=orderBrief(key);
  openModal(panelHead('核对「'+brief.title+'」',STREETS[id].name+' · '+(rush?'加急单':'普通单')+' · '+PEOPLE[brief.host].name+'经办')+
    `<div class="contract">
      <p>即日起 14 天内，${STREETS[id].name}的${contractNames(brief)}合计流水需达到 <b>${money(p.goal)}</b>，目标签约后固定。</p>
      <p>签约扣押金 <b>${money(p.bond)}</b>，剩余 ${money(state.cash-p.bond)}。达标后退还押金并另奖 ${money(p.bonus)}，未达标押金不退。</p>
      <p>结算日为 ${getDate(state.day+ORDER_DAYS).str}。签约后无法撤销，本月无法再签其他合同。</p></div>
      <div class="modal-actions"><button class="btn green" data-action="sign-order" data-key="${key}" data-mode="${rush?'rush':'regular'}">盖章签约 −${money(p.bond)}</button>
      <button class="btn cream" data-action="orders">返回比较</button></div>`);
}
