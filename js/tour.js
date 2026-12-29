'use strict';

// 临时体验剧本。正式进度只保留引用，所有试玩动作走同一引擎，存档出口统一禁用。
let tourReturn=null;
const TOUR_SHOPS={
  wutong:{1:'wenjudian',2:'taiqui',3:'xiaomaibu',4:'lifadian',5:'luxiang',6:'print',7:'dapaidang',8:'jieji',9:'lvguang'},
  station:{1:'baokanting',2:'taiqui',3:'zaodiantan',4:'noodle',5:'photo',6:'xiaochaoshi',7:'dapaidang',8:'pager',9:'dajiudian',10:'zhensuo',11:'xiuche',13:'liangyou',14:'wedding'},
  mill:{1:'noodle',2:'wujin',3:'dapaidang',4:'xiaochaoshi',5:'xiuxiu',6:'luxiang',7:'zhensuo',8:'jiadianweixiu',9:'karaoke',10:'pager',11:'caifeng',13:'pifabu',15:'zahuo'},
  wharf:{1:'lengyin',2:'tea',3:'photo',4:'wedding',5:'dapaidang',6:'tape',7:'skate',8:'karaoke',9:'travel',10:'taiqui',11:'noodle',12:'music',13:'jieji',14:'douhua',17:'pc',20:'mianbaofang'},
  plaza:{1:'mobile',2:'print',3:'pc',4:'wedding',5:'travel',6:'xiaochaoshi',7:'yinxiangdian',8:'tea',9:'expo',10:'karaoke',11:'baokanting',14:'skate',17:'pager'}
};
// 1998 年各街已经走过一轮改建，沿江路正在公示大桥方案。
const tourSite=(id,slot,plan)=>({stage:'done',plan,paid:0,day:1500,now:plan===2?STREETS[id].slots[slot]:SITES[id][slot].plans[plan].to,...(plan===2?{kept:true}:{})});
const TOUR_SITES={
  get wutong(){return {B:tourSite('wutong','B',2)};},
  get station(){return {B:tourSite('station','B',0),D:tourSite('station','D',0)};},
  get mill(){return {A:tourSite('mill','A',2),B:tourSite('mill','B',0)};},
  get wharf(){return {C:tourSite('wharf','C',2),A:{stage:'notice',plan:null,until:2300}};},
  get plaza(){return {A:tourSite('plaza','A',0),B:tourSite('plaza','B',2)};}
};
function startTour(intro=false){
  if(tourReturn || pendingEvent) return;
  tourReturn={original:state,intro,sequence:candSeq};
  closeModal();
  state=newState();
  Object.assign(state,{
    day:2250,cash:4850000,level:10,monument:2,nextRandomDay:2315,
    cumProfit:34650000,totalRevenue:62160000,buildingIds:['home','office','police','office'],
    flags:{rumor:true,schoolMoved:true,officeBuilt:true}
  });
  for(const [n,id] of CLASSIC_STREET_IDS.entries()){
    state.streets[id]={...newStreet(),openedDay:n*300};
    // 暑期巡街时就能看到不同年份的实景，保留原装铺面和扩建区供试改。
    state.streets[id].sites=TOUR_SITES[id];
    const styles=['jade','stripe','arcade','lightbox','alloy','neon','glass'];
    const looks=state.streets[id].looks;
    for(const [i,slot] of Object.keys(STREETS[id].slots).entries()){
      if(i===2 || i===4) continue;
      const building=slotBuilding(id,slot);
      const style=styles[(i+n*2)%styles.length],day=style==='glass'?2160:2040;
      looks[slot]={building,style,day,paid:3500};
      const level=i===0?3:i===1?2:1;
      state.streets[id].facilities[slot]={building,level,paid:5000};
    }
    for(const door of STREETS[id].doors){
      const b=BIZ[TOUR_SHOPS[id][door.number]];
      if(!b) continue;
      const s=businessPlan(door,b).shop;
      s.id=state.nextShopId++;
      s.builtDay=state.day-240;
      s.hard=2;s.equip=2;s.repBonus=7;
      s.tracks=door.number%4===0?[1,5]:door.number%4===1?[5,1]:[2,2];
      if(s.bizId==='pifabu') s.tracks=[1,5];
      if(door.number%5===0){s.tracks=[6,6];s.hard=5;s.equip=5;}
      if(door.number%3===1){
        s.hard=Math.max(3,s.hard);s.equip=Math.max(3,s.equip);
        s.fitouts=[{active:1,owned:[1]},{active:0,owned:[0]}];
      }
      if(door.number%4!==3){
        const style=door.number%3===0 && looks[DOOR_SLOT[door.id]]?.style || styles[(door.number+n)%styles.length];
        s.facade={style,day:style==='glass'?2180:2060,paid:3000,building:null};
      }
      s.staff=Array.from({length:SIZE_TYPES[door.size].slots},(_,i)=>({
        ...makeGenericStaff(i===0 && b.special?b.special:'店员'),service:84
      }));
      s.prosperity=prosperityTarget(s);
      state.shops.push(s);
    }
  }
  state.masters=readMasters(state);
  state.story=storyAt(STORY_LAST);
  state.shady={...newShady(tourReturn.original.shady.on),next:state.day+45,done:{fakeNote:0,badWine:0,layoff:0,sweep:1},dragon:{tea:1,last:0}};
  for(const [i,id] of Object.keys(PEOPLE).entries()){
    const npc=state.npcs[id];
    npc.favor=i%2?54:68;
    npc.lastGiftDay=state.day-14;
    for(const stage of [0,1]){
      if(stage && (id==='captain'||id==='chair'||id==='mayor')) continue;
      const day=id==='captain'?state.day-18:id==='chair'?state.day-23:id==='mayor'?state.day-16:state.day-320+stage*150;
      state.mail[id+stage]={status:'done',from:day-9,until:day+20,choice:'complete',doneDay:day};
    }
  }
  for(let year=1992;year<=1997;year++) state.stamps[year]=(year-1992)*360+20;
  state.link={a:'wutong',b:'wharf',until:state.day+60};
  selectStreet('wharf');
  // 用真实日结跑完六月，给玩家留下一张可核对的上月账单。
  for(let i=0;i<30;i++) advanceDay();
  document.getElementById('toasts')?.replaceChildren();
  logEvent('试玩','1998 年 7 月。师范学院放暑假了，沿江路 15 号铺正好空着，适合尝试拨号上网。');
  render();
}
function endTour(){
  if(!tourReturn) return;
  closeModal();
  const {original,intro,sequence}=tourReturn;
  document.getElementById('toasts')?.replaceChildren();
  state=original;
  candSeq=sequence;
  tourReturn=null;
  render();
  if(intro) openIntro();
}
