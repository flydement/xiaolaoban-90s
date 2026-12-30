'use strict';

/* 街上的人和车。
   同一把尺：一格约 3.8 米，画 36 个像素。人高 16 像素（1.7 米），自行车长 18，小汽车长 40，巴士长 88。
   同一本账：图上一个小人约等于 25 人次/日，来自哪处地标就站在哪处地标附近。 */
const STREET_PX=36, PERSON_SHARE=25;
function sprite(w,h,art,css=''){
  return `<svg aria-hidden="true" class="${css}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" style="width:calc(var(--u) * ${(w/STREET_PX).toFixed(3)})">${art}</svg>`;
}

const CROWD_KIND={
  school:'pupil',library:'pupil',college:'student',campus:'student',
  office:'clerk',bank:'clerk',hub:'clerk',exhibition:'clerk',telecom:'clerk',police:'clerk',
  factory:'worker',workshop:'worker',yards:'worker',depot:'worker',canteen:'worker',logistics:'worker',
  rail:'traveller',bus:'traveller',hotel:'traveller',ferry:'traveller',terminal:'traveller',bridge:'traveller',
  market:'shopper',fish:'shopper',bazaar:'shopper',mall:'shopper',post:'shopper',
  garden:'family',square:'family',pier:'family',venue:'family',cinema:'family',stadium:'family',
  hospital:'resident',skyline:'clerk',techpark:'clerk',creative:'student',museum:'student',foodcourt:'worker',express:'worker',hyper:'shopper',theater:'family',sportpark:'family',
  nightmarket:'shopper',conference:'clerk',funfair:'family',bookcity:'student',autocity:'worker',outlet:'shopper',grandhotel:'traveller',youthflat:'clerk',ecommerce:'clerk',cityhall:'clerk'
};
const CROWD_NAMES={pupil:'学生',student:'大学生',clerk:'上班族',worker:'工人',traveller:'旅客',shopper:'赶集客',family:'游人',resident:'街坊'};
const COATS=['#c85a43','#3d6f8e','#2f7a62','#c0892f','#7a5aa0','#a8486a'];
function crowdKind(key){ return CROWD_KIND[key]||'resident'; }
// 8 × 16 的小人，衣着和随身物件说明来历。
function personArt(kind,x,n=0){
  const line='#2f2621',skin='#f0c79a',coat=COATS[n%COATS.length];
  const [top,legs,hair]={
    pupil:['#f4f6f2','#2c4b78',line],student:['#6f93b8','#3c5478',line],clerk:['#f5efdf','#3d3d49',line],
    worker:['#46719c','#365a80','#2f5276'],traveller:[coat,'#574a3f',line],shopper:[coat,'#4a4450',line],
    family:[coat,'#46536a',line],resident:[coat,'#4b4238',n%4===3?'#a7a097':line]
  }[kind];
  const small=kind==='pupil'?2:0,y=small;
  let a=rect(x+1,15,6,1,'#0000003d')+rect(x+2,y,4,2,hair)+rect(x+2,y+2,4,3,skin)+rect(x+2,y+2,1,1,hair)+
    rect(x+1,y+5,6,5,top)+rect(x+1,y+6,1,4,skin)+rect(x+6,y+6,1,4,skin)+rect(x+2,y+10,4,2,legs);
  a+=n%2?rect(x+2,y+12,1,3-small,legs)+rect(x+5,y+11,1,4-small,legs):rect(x+1,y+12,2,3-small,legs)+rect(x+5,y+12,2,3-small,legs);
  switch(kind){
    case 'pupil': a+=rect(x+3,y+5,2,2,'#d5352a')+rect(x,y+6,2,4,'#b4562e'); break;
    case 'student': a+=rect(x+6,y+7,2,3,'#d8c27d'); break;
    case 'clerk': a+=rect(x+3,y+5,1,4,'#a5332a')+rect(x+6,y+10,3,2,'#5e3b27'); break;
    case 'worker': a+=rect(x+1,y,6,1,hair)+rect(x+2,y+7,4,1,'#e9d79a'); break;
    case 'traveller': a+=rect(x-2,y+8,4,5,'#e7ecee')+rect(x-1,y+8,1,5,'#bd3c37')+rect(x+1,y+8,1,5,'#3a6ea5'); break;
    case 'shopper': a+=rect(x+6,y+9,3,3,'#d9a94f')+rect(x+6,y+8,2,1,'#6b4b2a'); break;
    case 'family': a+=rect(x+8,7,2,2,line)+rect(x+8,8,2,2,skin)+rect(x+7,10,4,3,COATS[(n+3)%6])+rect(x+8,13,1,2,legs)+rect(x+10,13,1,2,legs); break;
    default: if(n%3===0) a+=rect(x-1,y+9,2,4,'#8a6a3d');
  }
  return a;
}
function knotArt(kind,size,seed,wet=false){
  const step=kind==='family'?12:9,w=size*step+4;
  return sprite(w,20,series(size,i=>'<g transform="translate(0 4)">'+personArt(kind,2+i*step,seed+i)+'</g>'+
    (wet&&(seed+i)%2===0?rect(1+i*step,1,10,3,COATS[(seed+i*2)%6])+rect(3+i*step,0,6,1,COATS[(seed+i*2)%6])+rect(5+i*step,4,1,5,'#40352e'):'')));
}

// 侧面车辆，车头朝右，轮子落在最下面一行。
function bikeWheel(x){ return `<circle cx="${x}" cy="13" r="2.8" fill="none" stroke="${TYRE}"/>`; }
function riderArt(x,shirt,cap){
  return rect(x+1,0,4,2,cap)+rect(x+1,2,4,2,'#f0c79a')+rect(x,4,5,5,shirt)+rect(x+4,5,4,1,'#f0c79a')+
    rect(x+1,9,4,2,'#3a4660')+rect(x+4,10,1,4,'#3a4660');
}
function bicycleArt(n=0){
  return sprite(19,16,bikeWheel(4)+bikeWheel(15)+artLine('M4 13l3-4h6l2 4M7 9l2 4 4-4M13 9V7h2','#23483f')+rect(5,8,4,1,'#2b2420')+
    riderArt(6,COATS[n%6],n%2?'#3b2d28':'#46719c')+(n%3===1?rect(1,7,4,3,'#8a6a3d'):''));
}
function motorbikeArt(){
  return sprite(21,16,wheelArt(4,13,3)+wheelArt(17,13,3)+artPath('M3 10h6l2 2h3l2-5h2v2l-1 4H5Z','#b22f26')+rect(3,8,8,2,'#2b2420')+
    rect(8,11,4,3,'#8f9290')+rect(1,13,6,1,'#d7d2c0')+rect(18,8,2,2,'#ffe7a0')+rect(14,6,3,1,TYRE)+
    rect(7,0,5,3,'#e8b23a')+rect(9,3,3,1,'#f0c79a')+rect(6,4,5,5,'#5b4a3d')+rect(10,5,4,1,'#f0c79a')+rect(8,9,5,2,'#33405a'));
}
// 货郎三轮：夏天卖冰棍，年底拉年货，平时送邮包。
function cargoTrikeArt(month){
  const ice=month>=6&&month<=8,festive=month<=2;
  const box=ice?rect(0,3,13,8,'#fff3d1')+rect(0,3,13,2,'#5495a9')+pixelSign('冰',6.5,10.5,'#be3524',6):
    rect(0,4,13,7,festive?'#c23f25':'#247352')+rect(6,4,1,7,'#f1c874')+rect(0,7,13,1,'#f5d482');
  return sprite(29,16,wheelArt(5,13,3)+bikeWheel(25)+artLine('M12 12h6l4-4 3 5M22 8V6h2','#23483f')+rect(0,11,14,1,'#3c332c')+box+
    riderArt(15,ice?'#ece4c2':'#477d55','#275940'));
}
function sideCarArt(color,taxi=false){
  return sprite(40,16,rect(2,14,36,1,'#00000040')+artPath('M1 7h6l5-6h15l6 6 6 1v6H1Z','#2b2a2a')+artPath('M2 8h6l5-6h13l6 6 6 1v3H2Z',color)+
    rect(12,3,7,5,'#b9d9da')+rect(20,3,7,5,'#8fb8bd')+rect(36,9,3,2,'#fff1ad')+rect(1,9,2,2,'#c84033')+(taxi?rect(17,0,6,2,'#ffd44c'):'')+
    wheelArt(9,13,3)+wheelArt(31,13,3));
}
function vanArt(){
  return sprite(37,20,artPath('M1 2h27l6 7 2 1v7H1Z','#2b2a2a')+artPath('M2 3h25l6 7 2 1v4H2Z','#e5b32e')+series(3,i=>rect(4+i*7,5,5,5,'#8fb8bd'))+
    rect(26,5,4,5,'#b9d9da')+rect(2,12,33,1,'#b0831b')+rect(34,11,2,2,'#fff1ad')+wheelArt(8,17,3)+wheelArt(29,17,3));
}
function truckArt(){
  return sprite(58,26,rect(1,6,37,13,'#2b2a2a')+rect(2,7,35,10,'#3f6b4d')+series(6,i=>rect(4+i*6,7,1,10,'#2c4d38'))+
    rect(5,3,14,4,'#c9a15c')+rect(20,4,12,3,'#a97e44')+artPath('M39 4h9l3 6h6v11H39Z','#2b2a2a')+artPath('M40 5h7l3 6h6v8H40Z','#4b7a5a')+
    rect(42,6,5,5,'#b9d9da')+rect(54,13,3,3,'#fff1ad')+rect(1,19,56,2,'#3a3532')+wheelArt(10,22,4)+wheelArt(29,22,4)+wheelArt(49,22,4));
}
function busArt(){
  return sprite(88,31,rect(1,2,86,25,'#352c29')+rect(2,1,84,24,'#e8e4bf')+rect(2,16,84,6,'#b73524')+series(8,i=>rect(5+i*9,5,7,8,'#25515d')+rect(5+i*9,5,7,2,'#82a8ab'))+
    rect(77,4,8,19,'#25515d')+rect(78,5,6,8,'#b9d9da')+rect(84,19,3,3,'#fff1ad')+pixelSign('联 营',34,21,'#fff2cb',5)+wheelArt(17,26,4.5)+wheelArt(69,26,4.5));
}
// 南北向马路上看到的是车顶。
function vehicleFromAbove(w,h,color,css=''){
  return sprite(w,h,rect(1,1,w-1,h-1,'#00000038')+rect(0,0,w-1,h-1,'#2b2a2a')+rect(1,1,w-3,h-3,color)+
    (h>60?series(5,i=>rect(3,12+i*14,w-7,8,'#ffffff30')):rect(3,Math.round(h*.24),w-7,Math.round(h*.13),'#a9ccd2')+rect(3,Math.round(h*.78),w-7,3,'#5f8890'))+
    rect(2,0,3,2,'#ffe7a0')+rect(w-6,0,3,2,'#ffe7a0'),css);
}
function bikeFromAbove(n,motor=false){
  return sprite(9,18,rect(4,0,1,18,TYRE)+rect(motor?3:4,1,motor?3:1,4,motor?'#b22f26':TYRE)+rect(1,4,7,1,'#6a5b4a')+rect(1,6,7,5,COATS[n%6])+rect(3,5,3,3,motor?'#e8b23a':'#3b2d28')+rect(3,12,3,3,'#2b2420'));
}

/* 客流去向：四分之三留在地标门前的路上，其余沿街闲逛。人流图和小人共用这份分配。 */
function roadMap(id){
  const {plan}=streetLayout(id);
  return busyRoads(id).map(([x,y,w,h])=>{
    const flat=w>=h;
    return {x,y,w,h,flat,wide:flat?h:w,mid:flat?y-1+h/2:x-1+w/2,from:(flat?x:y)-1,length:flat?w:h,plan};
  });
}
function crowdSpots(id){
  const roads=roadMap(id),area=roads.reduce((n,r)=>n+r.length*r.wide,0);
  const spots=[];
  const roam=(key,people)=>roads.forEach(r=>spots.push({road:r,key,people:people*r.length*r.wide/area,from:r.from,to:r.from+r.length,side:0}));
  roam('home',150);
  for(const slot of Object.keys(streetLayout(id).slots)){
    const key=slotBuilding(id,slot),people=dailyTraffic(id,slot);
    if(!people) continue;
    const [x,y,w,h]=blockBounds(STREET_PLANS[id],slot);
    const near=roads.map(r=>{
      const touch=r.flat?r.y===y+h||r.y+r.h===y:r.x===x+w||r.x+r.w===x;
      const a=Math.max(r.from,(r.flat?x:y)-1),b=Math.min(r.from+r.length,(r.flat?x+w:y+h)-1);
      return {road:r,from:a,to:b,side:(r.flat?r.y>=y+h:r.x>=x+w)?-1:1,share:touch&&b>a?(b-a)*(r.wide>1?1.6:1):0};
    }).filter(n=>n.share);
    const total=near.reduce((n,r)=>n+r.share,0);
    for(const n of near) spots.push({...n,key,slot,people:people*.75*n.share/total});
    roam(key,people*(total?.25:1));
  }
  return {roads,spots};
}
function roadFlows(id=activeStreet()){
  const {roads,spots}=crowdSpots(id);
  return roads.map(r=>({...r,people:Math.round(spots.filter(s=>s.road===r).reduce((n,s)=>n+s.people,0))}));
}
function walkersHTML(){
  const id=activeStreet(),{month,year}=getDate(state.day);
  const wet=month>=6 && month<=8 && state.day%5<2;
  const {roads,spots}=crowdSpots(id);
  const clock=(typeof performance==='object'?performance.now():0)/1000;
  // 重画时接着当前钟点走，不会全体跳回起点。
  const timing=(dur,offset,laps=1)=>`--dur:${dur.toFixed(1)}s;animation-delay:-${((clock+offset)%(dur*laps)).toFixed(2)}s`;
  const people=[];
  // 每个来源按总人数取整再分到各段，小人总数才跟客流对得上。
  const sources=new Map();
  for(const s of spots){
    const token=s.key+(s.slot||'');
    if(!sources.has(token)) sources.set(token,{owed:0,seed:sources.size*7});
    const src=sources.get(token);
    src.owed+=s.people/PERSON_SHARE;
    while(src.owed>=.5){
      const seed=src.seed++,size=Math.min(1+seed%3,Math.max(1,Math.round(src.owed)));
      src.owed-=size;
      const r=s.road,local=!!s.slot,kind=crowdKind(s.key);
      const side=s.side||(seed%2?1:-1),lane=r.mid+side*(r.wide/2-(r.wide>1?.2+seed%3*.14:.14+seed%2*.1))+(r.flat&&side<0?.3:0);
      const pad=Math.min(.4,(s.to-s.from)/4),from=s.from+pad,to=s.to-pad,span=to-from;
      const dur=Math.max(5,span*(1.5+seed%4*.22)),rest=((seed*37+11)%89+5)/100;
      people.push([lane,`<span class="walker k-${kind}${local?' local':''}${r.flat?'':' north'}${seed%2?' rev':''}" data-n="${size}" style="--lane:${lane.toFixed(2)};--from:${from.toFixed(2)};--to:${to.toFixed(2)};--rest:${rest};${timing(dur,seed*3.7,local?2:1)}">${knotArt(kind,size,seed,wet)}</span>`]);
    }
  }
  people.sort((a,b)=>a[0]-b[0]);
  const onlookers=streetFolk(id,roads);

  const vehicle=(kind,art,r,side,rev,speed,offset,rest)=>`<span class="street-vehicle ${kind}${r.flat?'':' north'}${rev?' rev':''}" style="--lane:${(r.mid+side).toFixed(2)};--from:${r.from-1};--to:${r.from+r.length};--rest:${rest};${timing(r.length*speed,offset)}">${art}</span>`;
  const avenues=roads.filter(r=>r.wide>1),main=avenues.find(r=>r.flat)||roads.find(r=>r.flat)||roads[0];
  const lanes=avenues.length?avenues:[main];
  const right=r=>r.flat?(r.wide>1?.78:.42):(r.wide>1?-.42:-.2),left=r=>r.flat?(r.wide>1?-.12:.1):(r.wide>1?.42:.2);
  const cars=lanes.flatMap((r,i)=>series2(year>=1997?2:1,n=>{
    const back=(i+n)%2===1,color=['#a63b30','#c9b48a','#3f6f86','#4d7a63'][(i*2+n)%4];
    return vehicle('street-car',r.flat?sideCarArt(color,n===1):vehicleFromAbove(17,40,color),r,back?left(r):right(r),back,.62,i*5+n*8.3,(.75-n*.45-i*.08).toFixed(2));
  }));
  const small=roads.filter(r=>r.length>8),lane=roads.find(r=>r.flat&&r!==main)||main;
  const bikes=small.slice(0,year<1996?5:3).map((r,i)=>vehicle('commuter-bike',r.flat?bicycleArt(i):bikeFromAbove(i),r,i%2?left(r):right(r),i%2===1,1,i*6.1,(.25+i*.13).toFixed(2)));
  const works=streetBuildings(id).some(k=>['factory','yards','workshop','logistics','market','bazaar','depot'].includes(k));
  const {plan}=streetLayout(id),strip=(kind,art,[,x,y,w,h],dur)=>`<span class="street-vehicle ${kind}" style="--lane:${y-1+h/2+.4};--from:${x-11};--to:${x+w+1};--rest:.5;${timing(dur,9)}">${art}</span>`;
  const rail=plan.scenery.find(s=>s[0]==='rail'),river=plan.scenery.find(s=>s[0]==='river');
  return people.map(p=>p[1]).join('')+onlookers+bikes.join('')+
    vehicle('delivery-bike',cargoTrikeArt(month),main,right(main),false,1.1,3,.31)+
    vehicle('motorbike',lane.flat?motorbikeArt():bikeFromAbove(1,true),lane,left(lane),true,.55,5,.62)+
    cars.join('')+
    (year>=1994&&lanes[0].flat?vehicle('street-van',vanArt(),lanes[0],left(lanes[0]),true,.68,14,.12):'')+
    (works&&main.flat?vehicle('street-truck',truckArt(),main,right(main),false,.8,17,.88):'')+
    (linkRate(id)?vehicle('bus-sprite',main.flat?busArt():vehicleFromAbove(24,86,'#b73524'),main,right(main),false,.75,1,.6):'')+
    linesAt(id).filter(k=>TRANSIT_LINES[k].kind==='coach').map((k,i)=>vehicle('bus-sprite coach-line',main.flat?coachBusArt(railOf(k).lv,TRANSIT_LINES[k].color):vehicleFromAbove(24,86,TRANSIT_LINES[k].color),main,i%2?right(main):left(main),i%2===0,.8,11+i*13,.3+i*.35)).join('')+
    (rail&&linesAt(id).some(k=>TRANSIT_LINES[k].kind==='hsr')?strip('train-sprite bullet-train',bulletTrainArt(),rail,9):rail?strip('train-sprite',sprite(330,34,series(3,i=>`<g transform="translate(${i*110} 0) scale(1.7)">${coach(0,0,true)}</g>`)),rail,30):'')+
    (river?strip('boat-sprite',sprite(120,48,'<g transform="scale(2)">'+artPath('M2 12h56l-9 11H12Z','#263e54')+rect(12,5,34,8,'#fff1c3')+rect(20,0,8,6,'#ac482d')+series(5,i=>rect(15+i*6,7,4,3,'#356076'))+'</g>'),river,52):'');
}
// 治安看得见：乱的街口蹲着几个穿花衬衫的，安稳的街有联防巡逻，整治期间停着边三轮。他们不算客流。
function thugArt(x,n){
  return rect(x+1,15,6,1,'#0000003d')+rect(x+2,0,4,2,'#2f2621')+rect(x+2,2,4,3,'#f0c79a')+rect(x+2,3,4,1,'#1c1a20')+
    rect(x+1,5,6,5,['#a8486a','#c0892f','#3d6f8e'][n%3])+rect(x+2,6,1,1,'#ffe7a0')+rect(x+5,8,1,1,'#ffe7a0')+rect(x+3,5,2,1,'#f2c04a')+
    rect(x,6,1,4,'#f0c79a')+rect(x+7,6,1,4,'#f0c79a')+rect(x+2,10,2,5,'#2b2a33')+rect(x+4,10,2,5,'#36343f')+(n===0?rect(x+7,7,2,1,'#fff')+rect(x+9,7,1,1,'#e35d4f'):'');
}
function guardArt(x){
  return rect(x+1,15,6,1,'#0000003d')+rect(x+1,0,6,2,'#2f5d3e')+rect(x+3,0,2,1,'#e35d4f')+rect(x+2,2,4,3,'#f0c79a')+rect(x+1,5,6,5,'#3f7450')+
    rect(x+1,6,2,2,'#c8412c')+rect(x+6,6,1,4,'#f0c79a')+rect(x+2,10,2,5,'#2c5339')+rect(x+4,10,2,5,'#2c5339')+rect(x+7,8,3,1,'#333');
}
function sidecarBikeArt(){
  return sprite(32,18,wheelArt(5,15,3)+wheelArt(19,15,3)+wheelArt(27,15,3)+artPath('M4 12h8l2 2h4l2-6h2v3l-1 4H6Z','#2f5d3e')+rect(4,9,9,2,'#2b2420')+
    artPath('M18 9h12l1 5H18Z','#3f7450')+rect(20,7,8,2,'#2c5339')+rect(8,1,5,3,'#2f5d3e')+rect(10,4,3,1,'#f0c79a')+rect(7,5,6,5,'#3f7450')+rect(11,6,5,1,'#f0c79a')+
    rect(22,2,4,2,'#2f5d3e')+rect(22,4,4,2,'#f0c79a')+rect(21,6,6,3,'#3f7450')+rect(17,5,2,2,'#e35d4f'));
}
function streetFolk(id,roads){
  if(!shadyOn()) return '';
  const n=orderOf(id),r=roads.filter(r=>r.flat).sort((a,b)=>b.length*b.wide-a.length*a.wide)[0];
  if(!r) return '';
  // 只站在空位上：避开路口、斑马线和路边的树（每四格一棵）。
  const isRoad=crossTiles(r.plan.roads),cross=i=>isRoad(r.x+i,r.y-1)||isRoad(r.x+i,r.y+r.h);
  const free=series2(r.length,i=>i).filter(i=>i>1 && i<r.length-2 && i%4!==1 && ![-1,0,1].some(k=>cross(i+k)));
  if(!free.length) return '';
  const at=(kind,tag,art,x,side)=>`<span class="bystander ${kind}${side<0?' upper':''}" data-tag="${tag}" style="left:calc(var(--u) * ${r.from+free[Math.floor((free.length-1)*x)]});top:calc(var(--u) * ${(r.mid+side*(r.wide/2-.12)+(side<0?.42:0)).toFixed(2)})">${art}</span>`;
  const knot=k=>sprite(8+k*9,16,series(k,i=>thugArt(1+i*9,i)));
  let out='';
  if(n<50) out+=at('thugs','混混',knot(3),.3,-1);
  if(n<42) out+=at('thugs','混混',knot(2),.62,1);
  if(n<34) out+=at('thugs','混混',knot(3),.9,-1);
  if(n>=75) out+=at('guards','联防',sprite(22,16,guardArt(1)+guardArt(11)),.4,-1);
  if(sweeping()) out+=at('sidecar','整治',sidecarBikeArt(),.5,1);
  return out;
}
function series2(n,fn){ return Array.from({length:n},(_,i)=>fn(i)); }
function walkersSignature(){
  const st=streetLayout(),d=getDate(state.day),wet=d.month>=6&&d.month<=8&&state.day%5<2;
  return [st.id,st.phase,streetBuildings().join(),Math.round(totalFootTraffic()/100),linkRate(st.id),linesAt(st.id).map(k=>k+railOf(k).lv).join(),d.year,d.month,wet,shadyOn()?[orderOf(st.id)<34,orderOf(st.id)<42,orderOf(st.id)<50,orderOf(st.id)>=75,sweeping()].map(Number).join(''):''].join('|');
}

/* 店里的客人：按当日流水和客单价折算，站在橱窗前。 */
function shopCustomers(shop,daily=predictedDaily(shop)){
  return Math.round(daily/(bizOf(shop).price*priceInfo(shop).price*HARD[shop.hard].price));
}
function patronsHTML(shop,customers){
  const most=shop.size==='large'?12:shop.size==='medium'?7:6,n=Math.min(most,Math.ceil(customers/PERSON_SHARE));
  if(!n) return '';
  const kinds=streetBuildings(shopStreet(shop)).filter(k=>bizOf(shop).adapt[k]&&BUILDINGS[k].traffic).map(crowdKind);
  const near=adjacentBuildingId(shop.doorId);
  if(near&&bizOf(shop).adapt[near]) kinds.unshift(crowdKind(near),crowdKind(near));
  return `<span class="patrons">${sprite(n*8+3,16,series(n,i=>{
    const kind=kinds.length?kinds[i%kinds.length]:'resident';
    return personArt(kind==='family'?'resident':kind,1+i*8,i+shop.id);
  }))}</span>`;
}

/* 客流条：今天多少人、从哪儿来、比平常多还是少。 */
function usualTraffic(id=activeStreet()){
  const start=state.day-state.day%30;
  return memo('usual:'+id+':'+start,()=>Math.round(series2(30,i=>totalFootTraffic(id,start+i)).reduce((a,b)=>a+b,0)/30));
}
function trafficSources(id=activeStreet()){
  const list=Object.keys(streetLayout(id).slots).map(slot=>({slot,key:slotBuilding(id,slot),people:dailyTraffic(id,slot)})).filter(s=>s.people);
  return list.sort((a,b)=>b.people-a.people);
}
function flowStripHTML(){
  const id=activeStreet(),total=totalFootTraffic(id),usual=usualTraffic(id),gap=Math.round((total/usual-1)*100);
  const parts=trafficSources(id);
  return `<div class="flow-strip"><button class="flow-total ${state.ui.flow?'on':''}" data-action="flow" aria-pressed="${!!state.ui.flow}">
      <span>今日客流</span><b>${fmt(total)}</b><em class="${gap<-2?'down':gap>2?'up':''}">${gap>2?'▲ 比平常 +'+gap+'%':gap<-2?'▼ 比平常 −'+-gap+'%':'和平常差不多'}</em><i>${state.ui.flow?'关人流图':'看人流图'}</i></button>
    <div class="flow-parts">${parts.map(p=>`<button style="flex-grow:${p.people};--tone:${BUILDINGS[p.key].tone}" data-action="pan-slot" data-slot="${p.slot}" title="${buildingName(id,p.slot)} ${p.people} 人" aria-label="${buildingName(id,p.slot)}带来 ${p.people} 人">
      <span class="who">${sprite(12,16,personArt(crowdKind(p.key),2,1))}</span><span class="what"><span>${buildingName(id,p.slot)}</span><b>${p.people}</b></span></button>`).join('')}</div></div>${
    state.ui.flow?`<div class="flow-note"><span>冷清</span>${FLOW_HEAT.map(c=>`<i style="--heat:${c}"></i>`).join('')}<span>拥挤</span><span>· 数字是今天走过这段路的人次，图上一个小人约等于 ${PERSON_SHARE} 人次。整条街共享全部客流，紧邻地标的铺子另有加成。</span></div>`:''}`;
}

/* 人流图：路越红越粗人越多，圆圈是地标带来的人，铺面标出当日来客。 */
const FLOW_HEAT=['#f7e3a6','#f3c169','#ea9440','#d9622b','#b8321d'];
function flowHeat(people,most){ return FLOW_HEAT[Math.min(4,Math.floor(people/Math.max(1,most)*4.99))]; }
function flowMapHTML(){
  if(!state.ui.flow) return '';
  const id=activeStreet(),plan=streetLayout(id).plan,roads=roadFlows(id),C=36;
  const density=r=>r.people/r.length,most=Math.max(...roads.map(density));
  let art=`<rect width="${plan.cols*C}" height="${plan.rows*C}" fill="#2a2119" opacity=".5"/>`;
  for(const r of [...roads].sort((a,b)=>density(a)-density(b))){
    const wide=(r.flat?r.h:r.w)*C*(.35+.55*density(r)/most),mid=r.mid*C,a=r.from*C,b=(r.from+r.length)*C;
    art+=`<path d="M${r.flat?a+' '+mid+'H'+b:mid+' '+a+'V'+b}" stroke="${flowHeat(density(r),most)}" stroke-width="${wide.toFixed(1)}"/>`;
  }
  const tag=(x,y,text,fill)=>`<g transform="translate(${x} ${y})"><rect x="${-text.length*4.6-5}" y="-10" width="${text.length*9.2+10}" height="19" fill="${fill}" stroke="#2f2621"/><text y="5" text-anchor="middle" font-size="14" font-weight="900" fill="#2f2621">${text}</text></g>`;
  let tags='';
  for(const r of roads.filter(r=>r.length>5)){
    const at=(r.from+r.length*(r.flat?.36:.62))*C;
    tags+=tag(r.flat?at:r.mid*C,r.flat?r.mid*C:at,fmt(r.people),'#fff6d8');
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${plan.cols*C} ${plan.rows*C}">${art}${tags}</svg>`;
}
