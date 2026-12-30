'use strict';

/* 街道底图：路面、河道、铁路、院落和待建地。只画一次，换季、开发或拆建时才重画。
   坐标沿用平面图，1 格画成 16 个单位。 */
const CELL=16;
// 南北向街道上的车从上往下看，横街沿用侧面的车。
const LEAF={spring:['#3f7a4a','#7fb35c','#c9d978'],summer:['#245346','#5f924c','#a9c25e'],
  autumn:['#8a5a2b','#cf9440','#f0c766'],winter:['#6d6a55','#97937a','#c3bfa4']};
function seasonOf(month){ return month<3||month===12?'winter':month<6?'spring':month<9?'summer':'autumn'; }
function plainTree(x,y,leaf,s=1){
  return `<g transform="translate(${x} ${y}) scale(${s})">`+rect(-5,-1,11,3,'#00000026')+rect(-1,-6,3,8,'#6a4228')+
    artPath('M-8 -5v-8h3v-4h10v3h3v9h-3v3h-10v-3Z',leaf[0])+artPath('M-8 -8v-5h3v-4h9v3h2v5h-5v3h-7v-2Z',leaf[1])+
    rect(-5,-14,5,3,leaf[2])+'</g>';
}
function roofHouse(x,y,w,tone,flip=false){
  return rect(x+1,y+13,w,2,'#00000030')+rect(x,y+6,w,8,'#e8cf9f')+artPath(`M${x-1} ${y+7}l3-6h${w-4}l3 6Z`,tone)+
    rect(x+2,y+3,w-4,1,'#ffffff2e')+rect(x+(flip?w-6:3),y+9,3,5,'#6b4430')+rect(x+(flip?3:w-6),y+9,3,3,'#44646a')+
    rect(x+(flip?3:w-6),y-1,2,4,'#7a4b38');
}
// 稳定的散列，保证同一格每次画成同样的景物。
function mixCell(x,y,n){ return Math.abs((x*73856093^y*19349663)>>>3)%n; }

const SCENERY={
  houses(x,y,w,h,leaf){
    let art=rect(x,y,w,h,'#cbbd90');
    for(let j=0;j+18<=h;j+=20) for(let i=0;i+20<=w;i+=22){
      const n=mixCell(x+i,y+j,7);
      art+=n===3?plainTree(x+i+11,y+j+17,leaf):n===5?rect(x+i+3,y+j+8,14,1,'#6d5743')+
        series(3,k=>rect(x+i+4+k*4,y+j+9,3,5,['#b4483a','#f3e6c4','#3c6d83'][k])):
        roofHouse(x+i+2,y+j+2,17,['#8c4a38','#6f5a4c','#a35a3d','#586066'][n%4],n%2===1);
    }
    return art;
  },
  dorms(x,y,w,h){
    let art=rect(x,y,w,h,'#c6b88c');
    for(let i=4;i+44<=w;i+=50)
      art+=rect(x+i+2,y+h-4,42,2,'#00000030')+rect(x+i,y+6,44,h-10,'#bd7a56')+rect(x+i-1,y+4,46,4,'#7c4636')+
        series(2,r=>series(7,k=>rect(x+i+3+k*6,y+11+r*8,4,4,(k+r)%4?'#38555b':'#ffdd83'))+rect(x+i+1,y+17+r*8,42,1,'#8d5540'));
    return art;
  },
  // 拆迁工地：围挡、碎砖、塔吊和盖到一半的楼。
  razed(x,y,w,h){
    let art=rect(x,y,w,h,'#b89a6c');
    for(let j=6;j+12<=h;j+=18) for(let i=4;i+16<=w;i+=20) art+=rect(x+i,y+j,9+mixCell(x+i,y+j,5),3,'#a0573d')+rect(x+i+3,y+j-3,5,3,'#cbb48a')+rect(x+i+10,y+j+3,4,2,'#7c6a4c');
    const cx=x+Math.max(4,w/2-22),cy=y+h/2-24;
    art+=rect(cx+8,cy+12,30,36,'#b9a07e')+series(5,r=>rect(cx+8,cy+14+r*7,30,1,'#7d6850'))+series(4,k=>rect(cx+10+k*8,cy+12,1.5,36,'#8f7a5c'))+
      rect(cx+2,cy,2,48,'#c08a2c')+rect(cx-2,cy,38,2,'#c08a2c')+rect(cx+28,cy+2,1,8,'#3c3026');
    return art+series(Math.floor(w/8),i=>rect(x+i*8,y+h-6,8,5,i%2?'#f3e6c4':'#c4543c'));
  },
  // 建成的小区：六层楼、花坛和自行车棚；地方窄就只留绿地。
  estate(x,y,w,h,leaf){
    if(w<40) return SCENERY.green(x,y,w,h,leaf);
    let art=rect(x,y,w,h,'#a9ba70')+rect(x,y+h/2-3,w,5,'#ddcda6');
    for(let j=0;j+46<=h;j+=50) for(let i=3;i+34<=w;i+=44)
      art+=rect(x+i+2,y+j+42,32,3,'#00000030')+rect(x+i,y+j+8,32,35,(i+j)%3?'#ecd9b4':'#d9b79a')+rect(x+i-1,y+j+5,34,4,'#a34a35')+
        series(4,r=>series(4,k=>rect(x+i+3+k*7,y+j+12+r*7,4,4,(k+r)%4?'#557b86':'#ffdd83')))+rect(x+i+13,y+j+37,6,6,'#5b4030')+
        plainTree(x+i+38,y+j+44,leaf,.7);
    return art;
  },
  newtown(x,y,w,h,leaf,year){
    let art=rect(x,y,w,h,'#c9b98d');
    for(let j=0;j+52<=h;j+=56) for(let i=0;i+40<=w;i+=46){
      const done=year>=1997||mixCell(x+i,y+j,3)>(year>=1995?0:1); // 新城逐年交房
      art+=rect(x+i+5,y+j+48,34,3,'#00000030')+rect(x+i+6,y+j+10,30,39,done?'#dfe3d2':'#b9a07e')+
        (done?rect(x+i+4,y+j+7,34,4,'#4a7285')+series(5,r=>series(4,k=>rect(x+i+9+k*7,y+j+14+r*7,4,4,(k+r)%5?'#557b86':'#ffdd83'))):
          series(5,r=>rect(x+i+6,y+j+12+r*7,30,1,'#7d6850'))+rect(x+i+1,y+j+2,2,48,'#c08a2c')+rect(x+i-1,y+j+2,34,2,'#c08a2c')+rect(x+i+26,y+j+4,1,8,'#3c3026'));
    }
    return art;
  },
  canal(x,y,w,h,leaf){
    return rect(x,y,w,h,'#4c8f95')+rect(x,y,w,4,'#cdbb92')+rect(x,y+3,w,2,'#8a7a5c')+
      series(Math.floor(w/26),i=>rect(x+6+i*26,y+11+(i%3)*5,12,1,'#a9dcd4'))+
      series(Math.floor(w/64),i=>plainTree(x+26+i*64,y+5,leaf,.8));
  },
  river(x,y,w,h){
    const boat=(bx,by,c)=>artPath(`M${bx} ${by}h34l-6 8h-22Z`,'#38485a')+rect(bx+9,by-7,14,7,c)+rect(bx+12,by-5,3,3,'#2d4b58')+rect(bx+17,by-5,3,3,'#2d4b58');
    return rect(x,y,w,h,'#377f90')+rect(x,y+h*.45,w,h*.55,'#2f7086')+rect(x,y,w,5,'#d6c59c')+rect(x,y+5,w,2,'#7f7259')+
      series(Math.floor(w/20),i=>rect(x+4+i*20,y,2,5,'#8a7a5c'))+
      series(Math.floor(w/17),i=>rect(x+(i*17+i%4*5)%w,y+14+(i*11)%(h-18),10,1,i%3?'#7fc0c4':'#c7ebe0'))+
      boat(x+40,y+h-16,'#e8d8ac')+boat(x+w*.55,y+h-22,'#c4543c')+boat(x+w-90,y+h-14,'#e8d8ac');
  },
  pond(x,y,w,h,leaf){
    const cx=x+w/2,cy=y+h/2,rx=w/2-9,ry=h/2-16;
    return SCENERY.green(x,y,w,h,leaf)+`<ellipse cx="${cx}" cy="${cy}" rx="${rx+3}" ry="${ry+3}" fill="#e3d3a4"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#4c97a3"/>`+
      series(5,i=>rect(cx-rx*.6+i%3*rx*.45,cy-ry*.6+i*ry*.3,9,1,'#b5e2da'))+artPath(`M${cx-12} ${cy+4}h22l-4 6h-14Z`,'#7a4a34')+rect(cx-6,cy-3,11,2,'#c4543c')+rect(cx-5,cy-1,1,5,'#4b3627')+rect(cx+3,cy-1,1,5,'#4b3627')+
      plainTree(x+8,y+h-3,leaf,.9)+plainTree(x+w-9,y+h-5,leaf,.9)+plainTree(x+w-10,y+18,leaf,.8);
  },
  rail(x,y,w,h){
    const tracks=Math.max(1,Math.round(h/16));
    return rect(x,y,w,h,'#a3957c')+series(tracks,t=>series(Math.ceil(w/6),i=>rect(x+i*6,y+t*16+3,3,10,'#6b5140'))+
      rect(x,y+t*16+5,w,1.5,'#d9dbd3')+rect(x,y+t*16+10,w,1.5,'#d9dbd3'));
  },
  square(x,y,w,h){
    const cx=x+w/2,cy=y+h/2,taxi=(tx,ty)=>rect(tx,ty,13,6,'#b8402d')+rect(tx+3,ty+1,6,4,'#3d5963')+rect(tx,ty+2,1,2,'#ffe08a');
    return rect(x,y,w,h,'#ddcda6')+series(Math.floor(h/8),j=>series(Math.floor(w/8),i=>(i+j)%2?rect(x+i*8,y+j*8,8,8,'#d1bf95'):''))+
      artDisc(cx,cy,22,'#c2ae83')+artDisc(cx,cy,18,'#e9dcba')+rect(cx-6,cy-26,12,34,'#a34731')+rect(cx-7,cy-29,14,4,'#6d2d23')+clockFace(cx,cy-17)+
      rect(cx-9,cy+7,18,4,'#8d7a5b')+series(4,i=>taxi(x+8+i*17,y+h-12))+
      series(3,i=>rect(x+6,y+10+i*13,12,3,'#7b5b3c'))+series(3,i=>rect(x+w-18,y+10+i*13,12,3,'#7b5b3c'));
  },
  track(x,y,w,h){
    const oval=(d,c)=>`<rect x="${x+d}" y="${y+d}" width="${w-2*d}" height="${h-2*d}" rx="${(h-2*d)/2}" fill="${c}"/>`;
    return rect(x,y,w,h,'#8fae5e')+oval(4,'#b8573c')+oval(8,'#cf6d4c')+oval(9,'#b8573c')+oval(13,'#cf6d4c')+oval(18,'#7ea653')+
      rect(x+w/2-.5,y+18,1,h-36,'#eef2d8')+`<circle cx="${x+w/2}" cy="${y+h/2}" r="9" fill="none" stroke="#eef2d8"/>`+
      rect(x+26,y+h/2-7,2,14,'#fff')+rect(x+w-28,y+h/2-7,2,14,'#fff');
  },
  green(x,y,w,h,leaf){
    return rect(x,y,w,h,'#9fb068')+series(Math.max(1,Math.floor(w*h/420)),i=>{
      const cx=8+mixCell(x+i*31,y+i*17,Math.max(1,w-14)),cy=16+mixCell(x+i*13,y+i*41,Math.max(1,h-16));
      return plainTree(x+Math.min(w-8,cx),y+Math.min(h-2,cy),leaf,.9);
    });
  }
};

// 院子里的一格：什么单位的院子，就摆什么东西。
function yardArt(x,y,key,leaf,n){
  const base=rect(x,y,32,32,['garden','square','library','college','campus'].includes(key)?'#a9ba70':'#d4c398');
  const bench=rect(x+7,y+20,18,3,'#7b5b3c')+rect(x+8,y+23,2,4,'#4b3627')+rect(x+22,y+23,2,4,'#4b3627');
  switch(key){
    case 'school': case 'college': case 'campus':
      return base+(n%2?rect(x+15,y+3,2,25,'#8a8478')+rect(x+17,y+4,10,6,'#d33c27')+rect(x+11,y+27,10,3,'#8f7c5b'):
        plainTree(x+10,y+26,leaf)+plainTree(x+23,y+29,leaf,.8));
    case 'factory': case 'workshop': case 'yards': case 'depot': case 'logistics':
      return base+series(3,i=>rect(x+3+i*9,y+14-(i%2)*4,8,13+(i%2)*4,['#356076','#ac482d','#af7a30'][i])+rect(x+3+i*9,y+18,8,1,'#ffffff40'))+rect(x+2,y+27,28,2,'#00000030');
    case 'bus': case 'rail': case 'terminal':
      return base+rect(x+3,y+7,26,3,'#356076')+rect(x+5,y+10,2,15,'#4b4a45')+rect(x+25,y+10,2,15,'#4b4a45')+bench;
    case 'fish': case 'market': case 'bazaar':
      return base+series(2,i=>rect(x+3+i*14,y+9,12,4,i%2?'#fff1c3':'#b4483a')+rect(x+4+i*14,y+13,10,11,'#8f6a46')+rect(x+5+i*14,y+15,8,3,i%2?'#e9a03b':'#8fb35c'));
    case 'home': case 'estate':
      return base+rect(x+3,y+12,26,1,'#6d5743')+rect(x+3,y+8,1,18,'#6d5743')+rect(x+28,y+8,1,18,'#6d5743')+
        series(4,i=>rect(x+5+i*6,y+13,4,8,['#b4483a','#f3e6c4','#3c6d83','#e5b04c'][i]));
    case 'garden': case 'square': case 'pier': case 'ferry': case 'bridge':
      return base+plainTree(x+9,y+17,leaf,.9)+plainTree(x+25,y+30,leaf)+bench;
    default:
      return base+(n%2?plainTree(x+16,y+27,leaf,1.15):plainTree(x+8,y+19,leaf,.8)+bench);
  }
}
// 还没开发的地：菜畦、荒坡、几户平房，插着规划木牌。
function rawLand(x,y,w,h,leaf){
  let art=rect(x,y,w,h,'#b9a96f');
  for(let j=0;j+16<=h;j+=16) for(let i=0;i+32<=w;i+=32){
    const n=mixCell(x+i,y+j,6),px=x+i,py=y+j;
    art+=n<3?rect(px+1,py+1,30,14,n===1?'#a08250':'#93a45a')+series(4,k=>rect(px+3+k*7,py+2,3,12,n===1?'#8a6c40':'#6f8c43')):
      n===3?roofHouse(px+7,py,18,'#7d6752'):n===4?plainTree(px+9,py+15,leaf,.9)+rect(px+19,py+9,8,3,'#8f8a5a'):
      rect(px+4,py+6,8,2,'#a49458')+rect(px+18,py+10,9,2,'#a49458');
  }
  return art;
}
// 旧村动工时整片围起来，落成后同街零散的平房也一起换新。
function sceneKind(plan,kind,i,look){
  if(kind!=='houses'||!plan.village||!look) return kind;
  const here=i===plan.village.area;
  return look===2?(here?'green':'estate'):here?'razed':kind;
}
function crossTiles(roads){
  const at=new Set();
  for(const [x,y,w,h] of roads) for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) at.add(i+','+j);
  return (x,y)=>at.has(x+','+y);
}
// 路面、标线和行道树，街道图和城郊图共用。
function roadArt(plan,paved,leaf,shade){
  const u=n=>(n-1)*CELL,box=(r,pad=0)=>[u(r[0])-pad,u(r[1])-pad,r[2]*CELL+2*pad,r[3]*CELL+2*pad],isRoad=crossTiles(plan.roads);
  let art='';
  for(const r of plan.roads) if(paved(r)) art+=rect(...box(r,1.5),'#efe1bd');
  for(const r of plan.roads) art+=rect(...box(r),paved(r)?'#666157':'#a78b5e');
  for(const r of plan.roads){
    const [x,y,w,h]=r,flat=w>=h,length=flat?w:h,wide=flat?h:w,good=paved(r);
    for(let i=0;i<length;i++){
      const cx=flat?x+i:x,cy=flat?y:y+i;
      const cross=flat?isRoad(cx,y-1)||isRoad(cx,y+h):isRoad(x-1,cy)||isRoad(x+w,cy);
      if(cross) continue;
      if(!good){ art+=rect(u(cx)+(flat?3:5),u(cy)+(flat?5:3),flat?9:2,flat?2:9,'#8e744b');continue; }
      if(wide>1) art+=flat?rect(u(cx)+3,u(y)+CELL*wide/2-1,10,2,'#f2dba0'):rect(u(x)+CELL*wide/2-1,u(cy)+3,2,10,'#f2dba0');
      else art+=flat?rect(u(cx)+5,u(y)+7.5,5,1,'#8d8777'):rect(u(x)+7.5,u(cy)+5,1,5,'#8d8777');
      // 路口外侧的斑马线。
      const near=k=>flat?isRoad(cx+k,y-1)||isRoad(cx+k,y+h):isRoad(x-1,cy+k)||isRoad(x+w,cy+k);
      if(wide>1 && i>0 && i<length-1 && (near(1)||near(-1))){
        const side=near(1)?9:1;
        art+=series(wide*4-1,k=>flat?rect(u(cx)+side,u(y)+3+k*4,6,2,'#f5ead0'):rect(u(x)+3+k*4,u(cy)+side,2,6,'#f5ead0'));
      }else if(wide>1 && i%4===1){
        const a=flat?[u(cx)+8,u(y)+13]:[u(x)+6,u(cy)+12],b=flat?[u(cx)+8,u(y+h)-1]:[u(x+w)-6,u(cy)+12];
        art+=plainTree(...a,leaf,shade)+plainTree(...b,leaf,shade);
      }
    }
  }
  return art;
}
function groundArt(id,phase,month,buildingAt,look=STREET_LAYOUTS[id][phase].slots.W?2:0,year=1992){
  const {plan,south}=STREET_LAYOUTS[id][phase],leaf=LEAF[seasonOf(month)],u=n=>(n-1)*CELL;
  const layout=STREET_LAYOUTS[id][phase],open=new Set(Object.keys(layout.slots));
  const box=(r,pad=0)=>[u(r[0])-pad,u(r[1])-pad,r[2]*CELL+2*pad,r[3]*CELL+2*pad];
  let art=rect(0,0,plan.cols*CELL,plan.rows*CELL,'#b7a878');
  plan.scenery.forEach(([kind,...r],i)=>{ art+=SCENERY[sceneKind(plan,kind,i,look)](...box(r),leaf,year); });
  for(const slot of [...Object.keys(plan.blocks),...(open.has('W')?['W']:[])]){
    const r=blockBounds(plan,slot);
    if(!open.has(slot)){ art+=rawLand(...box(r),leaf);continue; }
    art+=rect(...box(r),'#d8c79c')+series(r[3],j=>rect(u(r[0]),u(r[1]+j),r[2]*CELL,1,'#c7b487'));
    const [x,y,...rows]=blockRows(plan,slot);
    rows.forEach((row,j)=>row.split(' ').forEach((t,i)=>{
      if(t==='.') art+=yardArt(u(x+i*2),u(y+j*2),buildingAt(slot),leaf,i+j);
    }));
  }
  // 路面：先铺人行道，再铺路，最后画线。待建街坊旁的支路还是土路。
  const touches=(r,slot)=>{
    const [x,y,w,h]=blockBounds(plan,slot);
    return r[0]<=x+w && r[0]+r[2]>=x && r[1]<=y+h && r[1]+r[3]>=y;
  };
  const paved=r=>(r[4]||0)<=south && (Math.min(r[2],r[3])>1 || [...open].some(slot=>touches(r,slot)));
  art+=roadArt(plan,paved,leaf,id===FIRST_STREET?.72:.55);
  return pixelSVG(plan.cols*CELL,plan.rows*CELL,art,'ground-art');
}
function groundSignature(){
  const id=activeStreet(),st=streetLayout(id);
  return [id,st.phase,seasonOf(getDate(state.day).month),streetBuildings(id).join(),villageLook(id),id==='west'?Math.min(1997,getDate(state.day).year):''].join('|');
}
function groundHTML(){
  const id=activeStreet(),st=streetLayout(id);
  return groundArt(id,st.phase,getDate(state.day).month,slot=>slotBuilding(id,slot),villageLook(id),getDate(state.day).year);
}

// 右下角的小地图：路网、已开街坊、待建地和当前视野。
function miniPlan(id=activeStreet()){
  const st=streetLayout(id),{plan}=st;
  const tint={pond:'#4a93a4',rail:'#7c6b56',river:'#4a93a4',canal:'#4a93a4',square:'#e6d8b2',track:'#c9694a',green:'#8ea65a',houses:'#b3a47c',dorms:'#b3a47c',newtown:'#b3a47c',razed:'#c98a4a',estate:'#c98f72'};
  let art=rect(0,0,plan.cols,plan.rows,'#a99b70');
  plan.scenery.forEach(([kind,x,y,w,h],i)=>{ art+=rect(x-1,y-1,w,h,tint[sceneKind(plan,kind,i,villageLook(id))]); });
  for(const [x,y,w,h] of plan.roads) art+=rect(x-1,y-1,w,h,'#58534a');
  for(const slot of st.waiting){ const [x,y,w,h]=blockBounds(plan,slot);art+=rect(x-1,y-1,w,h,'#8f8a5c'); }
  for(const slot of Object.keys(st.slots)){ const [x,y,w,h]=st.blocks[slot];art+=rect(x-1,y-1,w,h,BUILDINGS[slotBuilding(id,slot)]?.tone||'#d9a245'); }
  for(const door of st.doors){ const [x,y,w,h]=st.blocks[door.id],s=shopByDoor(door.id);art+=rect(x-.85,y-.85,w-.3,h-.3,s?'#ffd257':'#f3e6c4'); }
  return pixelSVG(plan.cols,plan.rows,art,'mini-plan');
}
