'use strict';

/* 投资总览：六片新区一张表，外加十四面锦旗。 */
REGION_IDS.splice(0,REGION_IDS.length,...Object.keys(REGIONS).sort((a,b)=>REGIONS[a].level-REGIONS[b].level));
const doneLands=()=>Object.values(state.land.lots).filter(l=>l.stage!=='build').length;
const kindsBuilt=area=>new Set(areaBuilt(area).map(p=>plotOf(p.id).type)).size;
// [名称, 要做什么, 奖金, 目标, 进度]
const HONORS={
  roof:['安居之光','建成 1 个楼盘',30000,1,doneLands],
  town:['半城新楼','建成 6 个楼盘',300000,6,doneLands],
  boss:['股东大会','同时持股 3 家企业',150000,3,()=>myFirms().length],
  empire:['实业大王','同时持股 6 家企业',800000,6,()=>myFirms().length],
  lake:['南湖四季','南湖开出 6 种建筑',150000,6,()=>kindsBuilt('lake')],
  match:['天作之合','凑成 2 套新区搭配',200000,2,()=>AREA_IDS.reduce((n,a)=>n+areaSets(a).length,0)],
  city:['新城天际线','新城开出 6 种建筑',1500000,6,()=>kindsBuilt('cbd')],
  tower:['三百二十米','电视塔扩建到 3 级',2000000,3,()=>Math.max(0,...areaBuilt('cbd').map(p=>plotOf(p.id)).filter(o=>o.type==='skytower').map(o=>o.lv))],
  sail:['一帆风顺','跑满 10 船',150000,10,()=>state.port.count],
  far:['远渡重洋','跑通 3 趟欧洲线',400000,3,()=>state.port.far],
  road:['四通八达','开通 4 条线路',600000,4,()=>Object.values(state.transit.lines).filter(o=>o.stage==='open').length],
  speed:['高铁时代','高铁首发',5000000,1,()=>['inter','coast'].filter(id=>railOf(id)?.stage==='open').length],
  million:['月进百万','投资单月进账 100 万',500000,1000000,()=>investLast()],
  crown:['城南首富','投资单月进账 800 万',3000000,8000000,()=>investLast()]
};
const investLast=()=>state.land.last+state.firms.last+AREA_IDS.reduce((n,a)=>n+state.areas.ui[a].last,0)+state.port.last+state.transit.last+state.shares.last;
function readHonors(raw){ return Object.fromEntries(Object.keys(HONORS).filter(k=>raw?.[k]===true).map(k=>[k,true])); }
function checkHonors(){
  for(const [k,[name,,prize,goal,now]] of Object.entries(HONORS)){
    if(state.honors[k]||now()<goal) continue;
    state.honors[k]=true;state.cash+=prize;state.fameBuff+=5;
    logEvent('锦旗','得到「'+name+'」，奖金 '+money(prize)+'，全城知名度 +5。');
    toast('🎖️ '+name+' · 奖金 '+money(prize),'ok');
  }
}
function investMonth(){
  landMonth();firmMonth();areaMonth();portMonth();transitMonth();shareMonth();
  const sum=investLast();
  if(sum) toast('🏙️ 投资进账 '+(sum<0?'−':'')+money(Math.abs(sum)),sum<0?'warn':'ok');
  checkHonors();
}
function holdingRows(){
  const land=r=>Object.keys(state.land.lots).filter(id=>LANDS[id].region===r&&lotOf(id).stage!=='sold').length;
  return REGION_IDS.map(r=>{
    const g=REGIONS[r],open=state.level>=g.level;
    const note=r==='zone'?'上月分红 '+shortMoney(state.firms.last):r==='port'?'上月 '+shortMoney(state.port.last):AREA_IDS.includes(r)?'上月 '+shortMoney(state.areas.ui[r].last):land(r)+' 个在手楼盘';
    return `<button class="store-line" data-action="region" data-region="${r}"><b>${g.name}</b><span>${open?regionCount(r)+' · '+note:g.level+' 级开放'} ›</span></button>`;
  }).join('');
}
function openHoldings(){
  const spent=state.land.spent+state.firms.spent+state.port.spent+state.transit.spent+state.shares.spent+(state.regionSpent||0)+AREA_IDS.reduce((n,a)=>n+state.areas.ui[a].spent,0),earned=state.land.earned+state.firms.earned+state.port.earned+state.transit.earned+state.shares.earned+AREA_IDS.reduce((n,a)=>n+state.areas.ui[a].earned,0);
  const got=Object.keys(state.honors).length;
  openModal(panelHead('投资总览','资金 '+money(state.cash))+`<div class="sum-grid"><div class="sum-cell"><span>累计投入</span><b>${money(spent)}</b></div><div class="sum-cell"><span>累计进账</span><b>${money(earned)}</b></div>
      <div class="sum-cell"><span>上月投资进账</span><b>${signed(investLast())}</b></div><div class="sum-cell"><span>锦旗</span><b>${got} / ${Object.keys(HONORS).length}</b></div></div>
    <div class="section-title">六片新区</div>${holdingRows()}
    <div class="section-title">固定建筑</div><button class="store-line" data-action="shares"><b>参股车站、酒店、夜市、汽车城</b><span>${Object.keys(state.shares.lots).length?Object.keys(state.shares.lots).length+' 处 · 上月分红 '+shortMoney(state.shares.last):'最多 49%，按月分红'} ›</span></button>
    <div class="section-title">账本</div><div class="modal-actions"><button class="btn cream" data-action="land-book">房产账</button><button class="btn cream" data-action="firm-book">实业账</button><button class="btn cream" data-action="area-book" data-area="lake">南湖经营</button><button class="btn cream" data-action="area-book" data-area="cbd">新城经营</button><button class="btn cream" data-action="port-book">航运账</button><button class="btn cream" data-action="transit">交通规划</button></div>
    <div class="section-title">锦旗 · 达成后月底自动发奖</div>${Object.entries(HONORS).map(([k,[name,todo,prize,goal,now]])=>`<div class="shelf-row"><span><b>${state.honors[k]?'🎖️ ':''}${name}</b><small>${todo} · ${state.honors[k]?'已得奖金 ':'奖金 '}${money(prize)}</small></span><small>${state.honors[k]?'✓':shortMoneyless(Math.min(goal,Math.max(0,now())))+' / '+shortMoneyless(goal)}</small></div>`).join('')}
    <p class="muted">投资收支只进现金，不算进店铺利润和升级进度。</p>`);
}
const shortMoneyless=n=>n>=10000?Math.round(n/10000)+' 万':n;
function investLink(){
  const on=Object.keys(state.land.lots).length+myFirms().length+Object.keys(state.areas.plots).length+Object.keys(state.port.docks).length;
  return `<button class="btn cream wide land-link" data-action="holdings">投资总览 · ${on?'上月进账 '+shortMoney(investLast()):'六片新区，拆迁、办厂、度假、航运'} ›</button>`+transitLink();
}
