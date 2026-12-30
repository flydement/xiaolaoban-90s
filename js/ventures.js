'use strict';

/* 实业投资：城南开发区九家企业，国企改制、外企合资、民营和乡镇厂。
   竞标入股 → 按股份分红 → 扩产、技改、定经营路线 → 和三家对手抢市场，也可以高位转让。
   和房产一样只进现金，不影响店铺利润和升级。企业与资本均为虚构。 */
REGIONS.zone={name:'城南开发区',short:'开发区',level:5,color:'#8a5a2f',cols:40,rows:26,area:'开发区 · 工厂与合资企业',
  intro:'国企在改制，外商在看地，民营老板揣着现金。这里的企业公开招股，价高者得。',
  roads:[[1,9,40,2],[14,1,2,26],[27,1,1,26],[1,18,40,1]],
  scenery:[['yard',1,1,13,8],['yard',16,1,11,8],['yard',28,1,13,8],['yard',1,11,13,7],['yard',16,11,11,7],['yard',28,11,13,7],['yard',1,19,13,8],['yard',16,19,11,8],['yard',28,19,13,8]]};

const KINDS={
  state:{name:'国企改制',tone:'#a83a2e',note:'订单稳，老工人多。留用全员能加评分'},
  town:{name:'乡镇企业',tone:'#7a7a33',note:'便宜，机器旧，起步靠自己'},
  private:{name:'民营企业',tone:'#b5762b',note:'老板敢拼，怕价格战'},
  foreign:{name:'外企合资',tone:'#2f5f8f',note:'技术好，外方每月先抽 10% 技术费，最多控股 51%'}
};
const RIVALS={
  state:{name:'城南国资公司',color:'#a83a2e',like:{state:14,town:2,private:-4,foreign:2}},
  foreign:{name:'太平洋资本',color:'#2f5f8f',like:{state:2,town:-8,private:6,foreign:14}},
  private:{name:'瑞丰实业',color:'#b5762b',like:{state:4,town:10,private:9,foreign:-2}}
};
// 行业景气，1992 至 2005 年逐年一格。
const TRADES={
  textile:['纺织',[108,112,108,100,92,84,76,86,94,102,112,118,120,114]],
  food:['食品饮料',[96,102,106,108,106,104,100,102,106,108,110,114,116,118]],
  appliance:['家电',[104,116,122,118,110,98,88,90,92,96,100,102,104,104]],
  cement:['建材',[116,130,106,92,86,88,100,106,112,118,128,138,130,124]],
  medicine:['医药',[96,100,102,104,106,106,108,110,112,114,116,126,118,116]],
  electronics:['电子',[92,98,104,108,112,102,94,110,124,100,112,124,130,132]],
  motor:['摩托车',[98,108,118,124,126,120,108,102,96,94,92,90,88,88]]
};
const FIRMS=Object.fromEntries([
  ['canfactory',[3,2,9,6],'荷塘罐头厂','town','food',5,220000,'糖水橘子和午餐肉，出口到过东欧。如今仓库里堆着三十吨，标签还是俄文的。'],
  ['textilemill',[17,2,9,6],'红旗纺织二厂','state','textile',5,320000,'四千锭子，一千二百个工人，每月发工资前厂长都要去银行坐一上午。'],
  ['fanworks',[30,2,9,6],'春燕电扇厂','private','appliance',6,480000,'老板睡在车间里，样机拆了装、装了拆，说明年就要做空调。'],
  ['cementplant',[3,11,9,6],'长河水泥厂','state','cement',6,650000,'全城一半的楼用的是它的水泥。烟囱冒灰，厂门口的树常年是白的。'],
  ['pharma',[17,11,9,6],'光华制药厂','state','medicine',7,1100000,'一间中药老号，配方锁在两把钥匙的柜子里，厂长一把，老药工一把。'],
  ['soda',[30,11,9,6],'康乐可乐灌装厂','foreign','food',8,1700000,'美方出配方和冰柜，中方出地和工人。汽水从流水线下来，比说明书还准时。'],
  ['precision',[3,20,9,6],'东洋精密电子','foreign','electronics',8,2100000,'日方总工每天第一个到，用白手套摸机床。废品率写在大门口，千分之三。'],
  ['motorbike',[17,20,9,6],'飞驰摩托','private','motor',9,3400000,'县城里结婚的彩礼单上写着它的牌子。发动机是买来的，老板想自己造。'],
  ['chips',[30,20,9,6],'星海半导体','foreign','electronics',10,6800000,'进门要换三道衣服，空气比医院还干净。外方说技术可以谈，图纸不能拍照。'],
  // 开发区扩建后才招股：[横向位置, 第几期]
  ['dyeing',3,'彩云印染厂','town','textile',7,900000,'门口的水沟一天换一个颜色，工人说看沟就知道今天染什么布。',1],
  ['flour',17,'金穗食品集团','state','food',8,1500000,'全城的馒头有一半用它的面粉，厂里的猫比工人还胖。',1],
  ['fridge',30,'北极星冰箱','foreign','appliance',9,2900000,'德方专家当着全厂的面砸了七台不合格的冰箱。',1],
  ['biotech',3,'白鹭生物制药','foreign','medicine',9,4800000,'实验室的灯通宵亮着，保安知道每位研究员爱喝什么茶。',2],
  ['coach',17,'远航客车厂','state','motor',10,5600000,'新车下线都要绕厂一圈，老厂长坐第一排。',2],
  ['telecomworks',30,'天桥通信','private','electronics',10,8200000,'老板把铺盖卷搬进了实验室，说要让每个村子都打得通电话。',2]
].map(([id,at,name,kind,trade,level,value,line,step=0])=>[id,{id,region:'zone',step,rect:step?[at,stepRow('zone',step)+3,9,6]:at,name,kind,trade,level,value,line}]));
const STAKES=[[30,'参股 30%','只分红，扩产和路线由大股东定'],[51,'控股 51%','扩产、技改、路线你说了算'],[100,'全资收购','利润全归你，风险也全归你']];
const BIDS=[[100,'底价'],[112,'加价一成二'],[125,'加价两成五'],[140,'志在必得']];
const STANCES={steady:['稳扎稳打',1,0,'份额随实力走'],price:['降价抢市场',.72,4,'利润减 28%，份额每月多 4 点'],profit:['保利润',1.18,-3,'利润加 18%，份额每月少 3 点']};
const FIRM_BASE=.085, FIRM_TAX=.95, RIVAL_EVERY=150, RIVAL_WARN=30, RIVAL_HOLD=4, FIRM_STEP=5;

/* 经营中的事，只找控股的厂。[标题, 文字, 选项 [标签, 说明, 效果, 结果]]
   cost 按企业估值的比例出钱，share 份额，tech 技术，gain 一次性分红（估值比例），stake 股份。 */
const FIRM_SCENES={
  pricewar:['价格战','{rival}一夜之间全线降价两成，经销商的电话打到了车间。',[
    ['跟着降，谁也别想多占','花估值 4%，份额不变',{cost:.04},'两家打了三个月，最高兴的是商场门口排队的人。'],
    ['不跟，把钱砸进新产品','花估值 9%，技术 +1，份额 −4',{cost:.09,tech:1,share:-4},'新品上市那天，对手的降价海报还没撕。'],
    ['让出低端','不花钱，份额 −9',{share:-9},'仓库空了，机器也停了两条线。']]],
  debt:['三角债','下游欠着你，你欠着原料厂，原料厂欠着电厂。一圈人坐在招待所里，谁也不先开口。',[
    ['请大家吃饭，当面三方抹账','花估值 2%',{cost:.02},'抹到半夜，一张条子转了四只手，最后回到你这里。'],
    ['先垫钱稳住原料','花估值 5%，份额 +5',{cost:.05,share:5},'别家断料的那个月，只有你的烟囱在冒烟。'],
    ['拿货抵债','份额 −3，收回估值 2%',{share:-3,gain:.02},'你收了四百台没有插头的电风扇。']]],
  engineer:['总工要走','{rival}开了三倍工资，总工把辞职信压在图纸底下，等你看见。',[
    ['给他股份','股份 −3，技术 +1',{stake:-3,tech:1},'他把信收回去，在背面画了一张新的电路。'],
    ['加工资留人','花估值 3%',{cost:.03},'他留下了，条件是换一台不漏油的机床。'],
    ['让他走，送一程','技术 −1',{tech:-1},'他走时带走了一支铅笔。半年后寄来一封信，指出了三处错。']]],
  order:['一张大单','广交会上来了个客商，要的量抵你半年的产能，交期四十五天，晚一天罚百分之一。',[
    ['接，三班倒','花估值 3%，份额 +6，分红估值 7%',{cost:.03,share:6,gain:.07},'最后一箱装车时天刚亮，货车司机按了一声长喇叭。'],
    ['接一半，剩下的介绍给同行','分红估值 3%，份额 +1',{gain:.03,share:1},'同行后来还了你这个人情。'],
    ['不接，怕砸牌子','没有变化',{},'客商走了。第二年他又来了，说去年那家交了一船废品。']]],
  smoke:['河水变了颜色','下游的鱼死了一片。环保局的人拿着瓶子来取样，陈见海的相机挂在胸前。',[
    ['停产装治污设备','花估值 7%，份额 +3',{cost:.07,share:3},'出水口养了两缸金鱼，谁来都先看鱼。'],
    ['认罚，再慢慢改','花估值 3%，份额 −4',{cost:.03,share:-4},'报纸登在第三版，照片里能看清厂名。'],
    ['请下游村子坐下来谈','花估值 4%，份额 +1',{cost:.04,share:1},'赔了鱼钱，还帮他们打了一口深井。']]],
  partner:['外商想合作','一位外商参观完车间，说设备他出，条件是要一部分股份。',[
    ['拿股份换技术','股份 −8，技术 +2',{stake:-8,tech:2},'新设备的说明书有四种文字，没有中文。工人们用红笔一页页译了出来。'],
    ['只买设备，不让股份','花估值 12%，技术 +2',{cost:.12,tech:2},'机器进门那天，拆了半面墙。'],
    ['谢谢，我们自己来','份额 +1',{share:1},'他在留言簿上写了一行字，翻译说是“祝你好运”。']]]
};

function newFirms(){ return {lots:{},warn:null,nextRival:0,nextScene:0,earned:0,spent:0,last:0}; }
function readFirms(raw,s){
  const out=newFirms();
  if(!raw||typeof raw!=='object') return out;
  for(const k of ['earned','spent','last']) out[k]=Math.max(0,numberOr(raw[k]));
  out.nextRival=bounded(raw.nextRival,0,s.day+RIVAL_EVERY+RIVAL_WARN);out.nextScene=bounded(raw.nextScene,0,s.day+200);
  for(const id of Object.keys(FIRMS)){
    const o=raw.lots?.[id];
    if(!o) continue;
    if(Object.hasOwn(RIVALS,o.owner)) out.lots[id]={owner:o.owner,day:bounded(o.day,0,s.day)};
    else if(o.owner==='me'){
      out.lots[id]={owner:'me',stake:bounded(o.stake,5,FIRMS[id].kind==='foreign'?51:100),share:Math.max(5,Math.min(75,numberOr(o.share,35))),tech:bounded(o.tech,0,FIRM_STEP),cap:bounded(o.cap,0,FIRM_STEP),
        stance:Object.hasOwn(STANCES,o.stance)?o.stance:'steady',kept:!!o.kept,...(o.lead?{lead:true}:{}),...Object.fromEntries(['exp','gear','ships'].filter(k=>o[k]>0).map(k=>[k,k==='exp'?bounded(o[k],0,s.day+60):Math.round(numberOr(o[k]))])),paid:Math.max(0,numberOr(o.paid)),earned:Math.max(0,numberOr(o.earned)),day:bounded(o.day,0,s.day)};
    }
  }
  const w=raw.warn;
  if(w&&FIRMS[w.id]&&RIVALS[w.rival]&&!out.lots[w.id]) out.warn={id:w.id,rival:w.rival,until:bounded(w.until,s.day,s.day+RIVAL_WARN)};
  return out;
}
const firmOf=id=>state.firms.lots[id];
const myFirms=()=>Object.entries(state.firms.lots).filter(([,f])=>f.owner==='me');
const controls=f=>f.stake>=51||f.lead;
function tradeIndex(trade,day=state.day){
  const {year,month}=getDate(day),row=TRADES[trade][1],at=y=>row[Math.max(0,Math.min(row.length-1,y-1992))],t=(month-6.5)/12,other=t<0?year-1:year+1;
  return Math.round(at(year)*(1-Math.abs(t))+at(other)*Math.abs(t));
}
// 对手的底牌：由企业、对手和所在季度定死，读档重来也一样。显示给玩家的是一个区间。
function rivalBid(id,rival,day=state.day){
  const f=FIRMS[id],q=Math.floor(day/90),n=mixCell(q*13+Object.keys(FIRMS).indexOf(id)*7+3,Object.keys(RIVALS).indexOf(rival)*31+q,15);
  return 100+n+RIVALS[rival].like[f.kind];
}
function rivalRange(id,rival){ const b=rivalBid(id,rival),off=mixCell(b,FIRMS[id].level*7,7);return [b-off,b+6-off]; }
function bidScore(id,bid,kept){ return BIDS[bid][0]+(FIRMS[id].kind==='state'?(kept?10:-4):0)+favorRate(FIRMS[id].kind==='state'?'mayor':'chair',4,4); }
function stakeOptions(id){ return STAKES.map((s,i)=>i).filter(i=>FIRMS[id].kind!=='foreign'||STAKES[i][0]<=51); }
function bidCost(id,stake,bid){ return round50(FIRMS[id].value*STAKES[stake][0]/100*BIDS[bid][0]/100*(tradeIndex(FIRMS[id].trade)/100)); }
function bidLock(id){ const f=FIRMS[id];return firmOf(id)?'已经成交':lotLocked(f)?'先扩建开发区':state.level<f.level?f.level+' 级开放':''; }
// 一次投标，当场开标。没中退回标金，只扣三厘手续费。
function placeBid(id,stake,bid,kept=false){
  const f=FIRMS[id];
  if(!f||bidLock(id)||!stakeOptions(id).includes(stake)||!BIDS[bid]) return null;
  const cost=bidCost(id,stake,bid);
  if(state.cash<cost) return null;
  const mine=bidScore(id,bid,kept),scores=Object.keys(RIVALS).map(r=>[r,rivalBid(id,r)]).sort((a,b)=>b[1]-a[1]),win=mine>=scores[0][1];
  if(state.firms.warn?.id===id) state.firms.warn=null;
  if(win){
    state.cash-=cost;state.firms.spent+=cost;
    state.firms.lots[id]={owner:'me',stake:STAKES[stake][0],share:35+(kept&&f.kind==='state'?6:0),tech:f.kind==='foreign'?2:0,cap:0,stance:'steady',kept:kept&&f.kind==='state',paid:cost,earned:0,day:state.day};
    logEvent('实业','中标'+f.name+'，'+STAKES[stake][1]+'，出资 '+money(cost)+'。');
  }else{
    state.cash-=Math.round(cost*.003);
    state.firms.lots[id]={owner:scores[0][0],day:state.day};
    logEvent('实业',f.name+'竞标落选，'+RIVALS[scores[0][0]].name+'以 '+scores[0][1]+' 分拿下。');
  }
  return {win,mine,scores,cost};
}
// 对手已经买走的，可以溢价收购控股权。对手至少捂 180 天。
function buyoutPlan(id){
  const f=FIRMS[id],o=firmOf(id);
  if(!f||!o||o.owner==='me') return null;
  const cost=round50(f.value*.51*1.55*(tradeIndex(f.trade)/100)),wait=Math.max(0,o.day+180-state.day);
  return {cost,wait,reason:wait?RIVALS[o.owner].name+wait+' 天内不卖':state.level<f.level?f.level+' 级开放':state.cash<cost?'资金不足':''};
}
function buyout(id){
  const p=buyoutPlan(id),f=FIRMS[id];
  if(!p||p.reason) return false;
  const from=RIVALS[firmOf(id).owner].name;
  state.cash-=p.cost;state.firms.spent+=p.cost;
  state.firms.lots[id]={owner:'me',stake:51,share:32,tech:f.kind==='foreign'?2:1,cap:0,stance:'steady',kept:false,paid:p.cost,earned:0,day:state.day};
  logEvent('实业','从'+from+'手里收购'+f.name+' 51% 股份，出资 '+money(p.cost)+'。');
  return true;
}
/* 整厂月利 = 估值 × 基础利率 × 景气 × 产能 × 技术 × 市场份额 × 路线；你按股份分。 */
function firmProfit(id,f=firmOf(id)){
  const x=FIRMS[id];
  const total=x.value*FIRM_BASE*(tradeIndex(x.trade)/100)**1.6*(1+f.cap*.22)*(1+f.tech*.08)*(.5+f.share/70)*STANCES[f.stance][1]*(f.kept?.94:1)*(x.kind==='foreign'?.9:1)*(x.kind==='town'?.95:1)*((f.exp||0)>state.day?1+exportRate()/100:1);
  return {total:Math.round(total),mine:Math.round(total*FIRM_TAX*f.stake/100)};
}
function shareDrift(id,f=firmOf(id)){
  const held=Object.values(state.firms.lots).filter(o=>o.owner!=='me').length,year=getDate(state.day).year;
  const push=2+(year-1992)*.35+held*.4;
  return Math.round((f.tech*1.5+f.cap*.7+STANCES[f.stance][2]-push)*10)/10;
}
function firmValue(id,f=firmOf(id)){ return Math.round(firmProfit(id,{...f,stance:'steady',exp:0}).mine*8.5); }
function firmUpgrade(id,key){
  const f=firmOf(id),x=FIRMS[id];
  if(!f||f.owner!=='me'||!['cap','tech'].includes(key)) return null;
  const lv=f[key],full=round50(x.value*f.stake/100*(key==='cap'?.2:.15)*(1+lv*.45));
  const off=Math.floor(Math.min(f.gear||0,full*GEAR_CUT)/50)*50,cost=full-off;
  const next=firmProfit(id,{...f,[key]:lv+1}).mine-firmProfit(id,f).mine;
  return {lv,cost,off,gain:next,reason:lv>=FIRM_STEP?'已满级':!controls(f)?'控股才能决定':state.cash<cost?'资金不足':''};
}
function upgradeFirm(id,key){
  const p=firmUpgrade(id,key);
  if(!p||p.reason) return false;
  const f=firmOf(id);
  state.cash-=p.cost;state.firms.spent+=p.cost;f.paid+=p.cost;f[key]++;if(p.off&&!(f.gear-=p.off)) delete f.gear;
  logEvent('实业',FIRMS[id].name+(key==='cap'?'扩产到 ':'技改到 ')+f[key]+' 级，投入 '+money(p.cost)+'。');
  return true;
}
function setStance(id,key){
  const f=firmOf(id);
  if(f?.owner!=='me'||!controls(f)||!Object.hasOwn(STANCES,key)) return false;
  f.stance=key;return true;
}
// 转让：对手里最想要这类企业的一家接手。
function sellFirm(id){
  const f=firmOf(id),x=FIRMS[id];
  if(f?.owner!=='me') return false;
  const value=firmValue(id),buyer=Object.keys(RIVALS).sort((a,b)=>RIVALS[b].like[x.kind]-RIVALS[a].like[x.kind])[0],net=f.earned+value-f.paid;
  state.cash+=value;state.firms.earned+=value;
  state.firms.lots[id]={owner:buyer,day:state.day};
  logEvent('实业',x.name+'股份转让给'+RIVALS[buyer].name+'，作价 '+money(value)+'，前后'+(net<0?'亏 ':'赚 ')+money(Math.abs(net))+'。');
  return true;
}
function firmMonth(){
  let sum=0;const lines=[];
  for(const [id,f] of myFirms()){
    const {mine}=firmProfit(id,f);
    sum+=mine;f.earned+=mine;lines.push(FIRMS[id].name+' '+money(mine));
    f.share=Math.max(5,Math.min(75,Math.round((f.share+shareDrift(id,f))*10)/10));
  }
  state.cash+=sum;state.firms.earned+=sum;state.firms.last=sum;
  if(sum){ logEvent('实业','本月分红 '+money(sum)+'：'+lines.join('，')+'。');}
}
function tickFirms(){
  const z=state.firms;
  if(z.warn&&state.day>=z.warn.until){
    const {id,rival}=z.warn;z.warn=null;
    z.lots[id]={owner:rival,day:state.day};
    logEvent('实业',RIVALS[rival].name+'拿下了'+FIRMS[id].name+'。');
    toast(RIVALS[rival].name+'拿下了'+FIRMS[id].name,'warn');
  }
  if(state.level<REGIONS.zone.level) return;
  if(!z.nextRival) z.nextRival=state.day+RIVAL_EVERY;
  if(!z.nextScene) z.nextScene=state.day+60;
  if(!z.warn&&state.day>=z.nextRival){
    z.nextRival=state.day+RIVAL_EVERY;
    const open=Object.keys(FIRMS).filter(id=>!bidLock(id)),held=Object.values(z.lots).filter(o=>o.owner!=='me').length;
    if(open.length&&held<RIVAL_HOLD){
      const [id,rival]=open.flatMap(id=>Object.keys(RIVALS).map(r=>[id,r])).sort((a,b)=>rivalBid(...b)-rivalBid(...a))[0];
      z.warn={id,rival,until:state.day+RIVAL_WARN};
      logEvent('实业',RIVALS[rival].name+'放话要收'+FIRMS[id].name+'，'+RIVAL_WARN+' 天后签约。想要就抢在前头竞标。');
      toast(RIVALS[rival].name+'盯上了'+FIRMS[id].name+'，'+RIVAL_WARN+' 天后签约','warn');
    }
  }
  if(modalOpen||state.day<z.nextScene) return;
  const mine=myFirms().filter(([,f])=>controls(f));
  if(!mine.length) return;
  z.nextScene=state.day+75+mixCell(state.day,7,40);
  const [id]=mine[mixCell(state.day,3,mine.length)],keys=Object.keys(FIRM_SCENES).filter(k=>k!=='partner'||FIRMS[id].kind!=='foreign');
  presentFirmScene(id+':'+keys[mixCell(state.day,11,keys.length)]);
}
function sceneRival(id){ return Object.keys(RIVALS).sort((a,b)=>RIVALS[b].like[FIRMS[id].kind]-RIVALS[a].like[FIRMS[id].kind])[0]; }
function presentFirmScene(scene){
  const [id,key]=String(scene).split(':'),f=firmOf(id),e=Object.hasOwn(FIRM_SCENES,key)?FIRM_SCENES[key]:null;
  if(!e||f?.owner!=='me') return false;
  const base=FIRMS[id].value*f.stake/100;
  presentEvent({id:'firm',scene,icon:'🏭',kicker:'城南开发区 · '+FIRMS[id].name,title:e[0],body:e[1].replace('{rival}',RIVALS[sceneRival(id)].name),choices:e[2].map(([label,note,x],i)=>{
    const cost=x.cost?round50(base*x.cost):0,poor=cost>state.cash;
    return {choice:'f'+i,label:label+(cost?'（−'+money(cost)+'）':''),note:note+(poor?'<br><b>资金不足</b>':''),disabled:poor};
  })});
  return true;
}
function settleFirmScene(scene,choice){
  const [id,key]=scene.split(':'),f=firmOf(id),pick=FIRM_SCENES[key]?.[2][Number(choice.slice(1))];
  if(!pick||f?.owner!=='me') return;
  const x=pick[2],base=FIRMS[id].value*f.stake/100;
  if(x.cost){ const c=round50(base*x.cost);state.cash-=c;f.paid+=c;state.firms.spent+=c; }
  if(x.gain){ const g=round50(base*x.gain);state.cash+=g;f.earned+=g;state.firms.earned+=g; }
  if(x.share) f.share=Math.max(5,Math.min(75,f.share+x.share));
  if(x.tech) f.tech=Math.max(0,Math.min(FIRM_STEP,f.tech+x.tech));
  // 让出股份也不丢掉经营权。
  if(x.stake){ if(controls(f)) f.lead=true;f.stake=Math.max(20,f.stake+x.stake); }
  logEvent('实业',FIRMS[id].name+'「'+FIRM_SCENES[key][0]+'」：'+pick[3]);
  toast(pick[3],'ok');
}

/* 地图与面板 */
Object.assign(SCENERY,{
  yard(x,y,w,h,leaf){
    return rect(x,y,w,h,'#b9ad86')+rect(x+3,y+3,w-6,h-6,'#a9ba70')+series(Math.floor(w/30),i=>plainTree(x+14+i*30,y+h-2,leaf,.55));
  },
  firm(x,y,w,h,leaf,year,id){
    const f=FIRMS[id],o=firmOf(id),tone=KINDS[f.kind].tone,size=o?.owner==='me'?o.cap:0,flag=!o?'#d9cfae':o.owner==='me'?'#f4c430':RIVALS[o.owner].color;
    let art=rect(x,y,w,h,'#cfc3a0')+rect(x,y+h-15,w,9,'#8f8a7c')+series(Math.floor(w/14),i=>rect(x+3+i*14,y+h-11,6,1,'#e8dfc4'));
    if(f.kind==='foreign') art+=rect(x+16,y+18,82,54,'#e6ecec')+rect(x+16,y+14,82,5,tone)+series(4,r=>rect(x+20,y+23+r*11,74,6,'#5f93a8'))+rect(x+50,y+60,14,12,'#2d4b58');
    else art+=rect(x+12,y+34,88,38,f.kind==='state'?'#c98a6a':'#dccfae')+series(5,i=>artPath(`M${x+12+i*17.6} ${y+34}v-13l17.6 13Z`,tone))+series(6,i=>rect(x+18+i*13,y+43,8,7,'#557b86'))+rect(x+46,y+55,18,17,'#5d4a3c');
    if(['textile','cement','medicine','food'].includes(f.trade)&&f.kind!=='foreign') art+=rect(x+107,y+18,8,54,'#a0573d')+rect(x+107,y+24,8,3,'#f3e6c4')+rect(x+105,y+8,7,5,'#d9d4c6')+rect(x+112,y+2,9,5,'#e8e3d4');
    if(size) art+=series(Math.min(3,size),i=>rect(x+104+i*0,y+72-14*(i+1)+(f.kind==='foreign'?0:8),32,12,i%2?'#c9d3cf':'#dcd2b6')+rect(x+106,y+75-14*(i+1)+(f.kind==='foreign'?0:8),28,3,'#557b86'));
    return art+rect(x+6,y+12,1.5,60,'#5a5146')+rect(x+7.5,y+12,16,10,flag);
  }
});
function firmStatus(x){
  const f=firmOf(x.id),w=state.firms.warn;
  if(!f) return state.level<x.level?x.level+' 级开放':w?.id===x.id?RIVALS[w.rival].name+' '+Math.max(0,w.until-state.day)+' 天后签约':'招股竞标中';
  return f.owner==='me'?'持股 '+f.stake+'% · 份额 '+Math.round(f.share)+'%':RIVALS[f.owner].name+'控股';
}
function firmTile(x){
  const f=firmOf(x.id),cls=f?(f.owner==='me'?'open':'rival'):state.level<x.level?'locked':'ready';
  return {cls,name:x.name,status:firmStatus(x),action:'firm',key:'firm'};
}
REGIONS.zone.kit={all:()=>Object.values(FIRMS),used:()=>myFirms().length,art:'firm',paved:true,tile:firmTile,
  sign:x=>[firmOf(x.id)?.owner,firmOf(x.id)?.cap].join(),tone:x=>firmOf(x.id)?.owner==='me'?'#ffd257':KINDS[x.kind].tone,count:()=>myFirms().length+'/'+landsOf('zone').length+' 企业',
  head:g=>{
    const w=state.firms.warn,held=Object.keys(state.firms.lots).length-myFirms().length;
    return kitHead(g,'<button class="btn tiny green" data-action="firm-book">实业账</button>',w?`<b>${RIVALS[w.rival].name}盯上了${FIRMS[w.id].name}</b><span>还有 ${Math.max(0,w.until-state.day)} 天签约，想要就先竞标。</span>`:`<b>对手已拿下 ${held} 家</b><span>${g.intro}</span>`);
  }};
let bidDraft={id:'',stake:1,bid:1,kept:1};
function openFirm(id,change){
  const x=FIRMS[id],f=firmOf(id);
  if(!x) return;
  const sub=KINDS[x.kind].name+' · '+TRADES[x.trade][0]+' · 资金 '+money(state.cash);
  if(f?.owner==='me') return openMyFirm(id,x,f,sub);
  if(f) return openRivalFirm(id,x,f,sub);
  if(bidDraft.id!==id) bidDraft={id,stake:1,bid:1,kept:1};
  Object.assign(bidDraft,change);
  const d=bidDraft,cost=bidCost(id,d.stake,d.bid),mine=bidScore(id,d.bid,!!d.kept),lock=bidLock(id)||(state.cash<cost?'资金不足':'');
  const sample={owner:'me',stake:STAKES[d.stake][0],share:35+(d.kept&&x.kind==='state'?6:0),tech:x.kind==='foreign'?2:0,cap:0,stance:'steady',kept:!!d.kept&&x.kind==='state'};
  const month=firmProfit(id,sample).mine,index=tradeIndex(x.trade);
  const ranges=Object.keys(RIVALS).map(r=>[r,...rivalRange(id,r)]).sort((a,b)=>b[2]-a[2]),top=Math.max(...ranges.map(r=>r[2])),low=Math.max(...ranges.map(r=>r[1]));
  const odds=mine>=top?'稳中':mine<low?'必输':'看运气';
  const pick=(key,value,on,name,note)=>`<button class="land-pick ${on?'on':''}" aria-pressed="${on}" data-action="bid-draft" data-firm="${id}" data-key="${key}" data-value="${value}"><b>${name}</b><small>${note}</small></button>`;
  openModal(panelHead(x.name,sub)+
    `<div class="info-banner">${x.line}</div><p class="muted">${KINDS[x.kind].name}：${KINDS[x.kind].note}。${TRADES[x.trade][0]}景气 ${index}（100 为平常年份）。</p>
    <div class="section-title">买多少股份</div><div class="land-picks">${stakeOptions(id).map(i=>pick('stake',i,d.stake===i,STAKES[i][1],STAKES[i][2])).join('')}</div>
    ${x.kind==='state'?`<div class="section-title">老工人怎么办</div><div class="land-picks two">${pick('kept',1,!!d.kept,'全员留用','评分 +10，起步份额 +6，利润 −6%')}${pick('kept',0,!d.kept,'只留骨干','评分 −4，利润不打折')}</div>`:''}
    <div class="section-title">出什么价</div><div class="land-picks two">${BIDS.map((b,i)=>pick('bid',i,d.bid===i,b[1],money(bidCost(id,d.stake,i)))).join('')}</div>
    <div class="section-title">同场竞标 · 你 ${mine} 分</div>
    ${ranges.map(([r,a,b])=>`<div class="shelf-row"><span><b>${RIVALS[r].name}</b><small>打听到的评分 ${a} 到 ${b}</small></span></div>`).join('')}
    <div class="sum-grid"><div class="sum-cell"><span>胜算</span><b>${odds}</b></div><div class="sum-cell"><span>出资</span><b>${money(cost)}</b></div><div class="sum-cell"><span>起步每月分红</span><b>${money(month)}</b></div><div class="sum-cell"><span>大约回本</span><b>${Math.ceil(cost/month)} 个月</b></div></div>
    <p class="muted">没中标退回标金，只收 0.3% 手续费；企业归对手，180 天后才能溢价收购。</p>
    <div class="modal-actions"><button class="btn green" data-action="bid" data-firm="${id}" data-cost="${cost}" ${lock?'disabled':''}>${lock||'投标 · '+money(cost)}</button><button class="btn cream" data-action="close-modal">再看看</button></div>`);
}
function openRivalFirm(id,x,f,sub){
  const p=buyoutPlan(id),sample={stake:51,share:32,tech:x.kind==='foreign'?2:1,cap:0,stance:'steady'},month=firmProfit(id,sample).mine;
  openModal(panelHead(x.name,sub)+`<div class="info-banner">${x.line}<br><b>现在由${RIVALS[f.owner].name}控股。</b>对手手里的企业越多，你的厂丢份额越快。</div>
    <div class="sum-grid"><div class="sum-cell"><span>收购 51% 要</span><b>${money(p.cost)}</b></div><div class="sum-cell"><span>起步每月分红</span><b>${money(month)}</b></div></div>
    <div class="modal-actions"><button class="btn green" data-action="buyout" data-firm="${id}" ${p.reason?'disabled':''}>${p.reason||'溢价收购 · '+money(p.cost)}</button></div>`);
}
function openMyFirm(id,x,f,sub){
  const now=firmProfit(id),drift=shareDrift(id),up=['cap','tech'].map(k=>[k,firmUpgrade(id,k)]),value=firmValue(id),net=f.earned+value-f.paid,lead=controls(f);
  openModal(panelHead(x.name,sub)+
    `<div class="sum-grid"><div class="sum-cell"><span>每月分红 · 持股 ${f.stake}%</span><b>${money(now.mine)}</b></div><div class="sum-cell"><span>市场份额 · 每月 ${drift>=0?'+':'−'}${Math.abs(drift)}</span><b class="${drift<0?'neg':'pos'}">${Math.round(f.share)}%</b></div>
      <div class="sum-cell"><span>${TRADES[x.trade][0]}景气</span><b>${tradeIndex(x.trade)}</b></div><div class="sum-cell"><span>投入 / 已分红</span><b>${shortMoney(f.paid)} / ${shortMoney(f.earned)}</b></div></div>
    ${lead?`<div class="section-title">扩产与技改</div>${up.map(([k,p])=>`<div class="shelf-row"><span><b>${k==='cap'?'扩产':'技改'} · ${p.lv}/${FIRM_STEP} 级</b><small>${p.lv>=FIRM_STEP?'已到顶':'每月分红约 +'+money(p.gain)+'，份额每月多 '+(k==='cap'?'0.7':'1.5')+' 点'+(p.off?'，进口设备抵了 '+money(p.off):'')}</small></span><button class="btn tiny teal" data-action="firm-up" data-firm="${id}" data-key="${k}" ${p.reason?'disabled':''}>${p.reason||money(p.cost)}</button></div>`).join('')}
    <div class="section-title">经营路线</div><div class="land-picks">${Object.entries(STANCES).map(([k,s])=>`<button class="land-pick ${f.stance===k?'on':''}" aria-pressed="${f.stance===k}" data-action="firm-stance" data-firm="${id}" data-key="${k}"><b>${s[0]}</b><small>${s[3]}</small></button>`).join('')}</div>`:
      '<div class="info-banner">你是小股东，只管分红。份额会慢慢被对手吃掉，行情好的时候可以转让。</div>'}
    ${exportHTML(id)}
    <button class="btn cream wide" data-action="firm-sell" data-firm="${id}">转让全部股份，作价 ${money(value)} · 前后${net<0?'亏 ':'赚 '}${money(Math.abs(net))}</button>
    <p class="muted">作价约等于 8 个半月分红，随景气、份额和升级涨跌。</p><div class="modal-actions"><button class="btn cream" data-action="firm-book">实业账</button></div>`);
}
function openFirmBook(){
  const z=state.firms,mine=myFirms(),year=getDate(state.day).year;
  openModal(panelHead('实业账',year+' 年 · 资金 '+money(state.cash))+
    `<div class="sum-grid"><div class="sum-cell"><span>累计投入</span><b>${money(z.spent)}</b></div><div class="sum-cell"><span>累计分红和转让</span><b>${money(z.earned)}</b></div>
      <div class="sum-cell"><span>手里股份</span><b>${money(mine.reduce((n,[id])=>n+firmValue(id),0))}</b></div><div class="sum-cell"><span>本月底预计分红</span><b>${money(mine.reduce((n,[id])=>n+firmProfit(id).mine,0))}</b></div></div>
    <div class="section-title">我的企业</div>${mine.map(([id])=>firmLine(id)).join('')||'<p class="muted">还没有企业。到城南开发区挑一家，投标入股。</p>'}
    <div class="section-title">对手</div>${Object.entries(RIVALS).map(([r,v])=>`<div class="shelf-row"><span><b>${v.name}</b><small>${Object.entries(z.lots).filter(([,o])=>o.owner===r).map(([id])=>FIRMS[id].name).join('、')||'还没有出手'}</small></span></div>`).join('')}
    <div class="section-title">行业景气 · 100 为平常年份</div><div class="breakdown">${Object.entries(TRADES).map(([k,[name]])=>`<span>${name} ${tradeIndex(k)}${tradeIndex(k)>tradeIndex(k,Math.max(0,state.day-180))+2?' ▲':tradeIndex(k)<tradeIndex(k,Math.max(0,state.day-180))-2?' ▼':''}</span>`).join('')}</div>
    <div class="modal-actions"><button class="btn cream" data-action="region" data-region="zone">去城南开发区</button><button class="btn cream" data-action="land-book">房产账</button></div>
    <p class="muted">实业收支只进现金，不算进店铺利润和升级进度。</p>`);
}
function firmLine(id){ return `<button class="store-line" data-action="firm" data-firm="${id}"><b>${FIRMS[id].name}</b><span>${firmStatus(FIRMS[id])} · 月分红 ${shortMoney(firmProfit(id).mine)} ›</span></button>`; }
function showBid(id,r){
  const x=FIRMS[id];
  openModal(panelHead(r.win?'中标了':'没中',x.name+' · 开标结果')+
    `${[['你',r.mine,'me'],...r.scores.map(([k,n])=>[RIVALS[k].name,n,k])].sort((a,b)=>b[1]-a[1]||(a[2]==='me'?-1:1)).map(([name,n],i)=>`<div class="shelf-row"><span><b>${i?'':'🏆 '}${name}</b><small>${n} 分</small></span></div>`).join('')}
    <div class="modal-actions"><button class="btn green" data-action="firm" data-firm="${id}">${r.win?'进厂看看':'看看还能怎么办'}</button><button class="btn cream" data-action="close-modal">回到地图</button></div>`);
}
