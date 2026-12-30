'use strict';

/* 七条街的总平面。1 格 = 半间铺面，街坊里的每个记号占 2×2 格。
   blocks：一处固定建筑带着自己的铺面，字母是建筑，数字是门牌（重复数字是整栋），
           “.” 是院子和绿化。铺面必须有一边临路，check.mjs 逐间核对。
   roads： [x,y,宽,高]，两格宽是大街，一格宽是巷子。只连着待建街坊的路画成土路。
   scenery：河道、铁路、广场、操场、民房，只作街景，不占门牌。
   R、S、T 三片在东侧新路外，三期才开放。
   village：旧村改造后的街坊，area 是它在 scenery 里占的那片平房。
   exits： 大街在地图边上的出口，牌子指向邻街。 */
const STREET_PLANS = {
  // 老城：一条梧桐大街串起学校、小区和写字楼，护城河在南边。
  wutong:{cols:35,rows:23,
    blocks:{
      A:[1,1,'A A A','A A A','1 . 2'],
      B:[9,1,'B B B','B B B','3 4 5'],
      X:[16,1,'X X X','X X X','10 11 12'],
      C:[1,9,'6 . 7','C C C','C C C'],
      D:[9,9,'8 9 9','D D .','D D .'],
      U:[16,9,'17 18 19 20 .','U U U U .','U U U U .'],
      Y:[1,16,'13 14 15 16','Y Y Y .','Y Y Y .'],
      V:[10,16,'21 22 23 24 25','V V V V .','V V V V .'],
      R:[28,1,'R R R .','R R R .','29 30 31 32'],
      S:[28,9,'33 34 35 36','S S S .','S S S .'],
      T:[28,16,'37 38 39 40','41 T T T','42 T T T']
    },
    roads:[[1,7,35,2],[7,1,2,14],[1,15,35,1],[27,1,1,21],[15,1,1,6],[22,1,1,6],[15,9,1,6],[9,16,1,6]],
    scenery:[['houses',23,1,4,6],['houses',20,16,7,6],['canal',1,22,35,2],['green',26,9,1,6]],
    village:{area:1,block:[21,16,6,6],rows:[21,16,'26 27 28','W W W','W W W']},
    exits:[['mill',7,1,'↑'],['plaza',34,7,'→'],['west',34,15,'→']]
  },
  // 铁路在北，站房正对站前广场，公交、旅社和市场分列两侧。
  station:{cols:41,rows:27,
    blocks:{
      B:[1,3,'B B B .','B B B .','3 4 5 6'],
      A:[10,3,'A A A A','A A A A','1 . . 2'],
      Y:[19,3,'. Y Y Y .','. Y Y Y .','20 21 22 23 24'],
      C:[1,11,'8 9 9 14','C C C .','C C C .'],
      D:[19,11,'10 11 13 .','D D D .','D D D .'],
      E:[1,18,'7 12 15 .','E E E .','E E E .','. . . .'],
      X:[10,18,'16 17','X X','X X','18 19'],
      U:[14,18,'25 26 27','U U U','U U U','28 29 .'],
      V:[21,18,'30 31 32','V V V','V V V','33 34 35'],
      R:[34,3,'. R R R','. R R R','41 42 43 44'],
      S:[34,11,'45 46 47 48','S S S .','S S S .'],
      T:[34,18,'49 50 51 52','T T T .','T T T .','53 54 55 55']
    },
    roads:[[1,9,41,2],[33,3,1,24],[9,3,1,6],[18,3,1,6],[9,11,1,6],[18,11,1,6],[1,17,41,1],[9,18,1,8],[20,18,1,8],[1,26,41,1]],
    scenery:[['rail',1,1,41,2],['square',10,11,8,6],['houses',27,11,6,6],['houses',27,18,6,8],['green',1,27,41,1],['green',29,3,4,6]],
    village:{area:3,block:[27,18,6,8],rows:[27,18,'36 37 38','W W W','W W W','39 40 40']},
    exits:[['academy',1,9,'←'],['plaza',1,17,'←'],['wharf',27,26,'↓']]
  },
  // 厂区占满西北角，东边是货场和车间，南边是一排排职工宿舍。
  mill:{cols:39,rows:25,
    blocks:{
      A:[1,1,'A A A A A','A A A A A','. 1 2 3 .'],
      B:[13,1,'B B B B','B B B B','5 . . 6'],
      X:[22,1,'X X X .','X X X .','16 17 18 19'],
      C:[1,9,'4 7 8 9 10','C C C C .','C C C C .'],
      Y:[13,9,'20 21 22 23 24','. Y Y Y .','. Y Y Y .'],
      E:[24,9,'14 15 .','E E E','E E E'],
      D:[1,16,'11 12 13 13 .','D D D D .','D D D D .'],
      U:[13,16,'25 26 27 28 29','U U U U .','U U U U .'],
      V:[24,16,'30 31 32','V V V','V V V','33 34 35'],
      R:[32,1,'R R R .','R R R .','36 37 38 39'],
      S:[32,9,'40 41 42 43','. S S S','. S S S'],
      T:[32,16,'44 45 46 47','T T T .','T T T .','48 48 49 50']
    },
    roads:[[1,7,39,2],[31,1,1,24],[11,1,2,15],[21,1,1,6],[23,9,1,6],[1,15,39,1],[11,16,2,8],[23,16,1,8],[1,24,39,1]],
    scenery:[['dorms',1,22,10,2],['dorms',13,22,10,2],['green',30,1,1,6],['green',30,9,1,6],['green',30,16,1,8],['rail',1,25,39,1]],
    exits:[['academy',38,7,'→'],['wutong',11,24,'↓']]
  },
  // 沿江大道贯通东西，码头、鲜鱼市和步道贴着江堤，公园退在路北。
  wharf:{cols:43,rows:27,
    blocks:{
      E:[1,1,'E E E .','E E E .','10 15 19 .'],
      F:[10,1,'F F F','F F F','16 . 20'],
      D:[17,1,'D D D .','D D D .','17 18 21 .'],
      B:[1,8,'1 5 6 7','B B B B','B B B B','11 . 12 12'],
      U:[10,8,'33 34 35','U U U','U U U','36 37 38'],
      V:[17,8,'39 40 41 42','. V V V','. V V V','43 44 45 .'],
      C:[26,8,'. . . .','C C C C','C C C C','13 . . 14'],
      A:[1,18,'2 3 4 8 9','. A A A .','. A A A .'],
      X:[12,18,'22 23 24 25 26','. X X X .','. X X X .'],
      Y:[23,18,'27 28 29 30 31 32','. Y Y Y Y .','. Y Y Y Y .'],
      R:[36,1,'. R R R','. R R R','50 51 52 53'],
      S:[36,8,'54 55 56 57','S S S S','S S S S','58 58 59 60'],
      T:[36,18,'61 62 63 64','T T T .','T T T .']
    },
    roads:[[1,16,43,2],[1,7,43,1],[35,1,1,23],[9,1,1,15],[16,1,1,15],[25,1,1,15],[11,18,1,6],[22,18,1,6]],
    scenery:[['houses',26,1,9,6],['green',34,8,1,8],['river',1,24,43,4]],
    village:{area:0,block:[26,1,8,6],rows:[26,1,'W W W W','W W W W','46 47 48 49']},
    exits:[['station',8,1,'↑'],['west',1,16,'←']]
  },
  // 市民广场居中，环路四通八达，写字楼、展馆、礼堂和银行围着它。
  plaza:{cols:43,rows:27,
    blocks:{
      A:[1,1,'A A A A A','A A A A A','1 2 3 4 8'],
      X:[13,1,'. X X X .','. X X X .','22 23 24 25 26'],
      D:[25,1,'D D D D .','D D D D .','16 17 18 21 .'],
      V:[1,9,'39 40 41 42 43','. V V V .','. V V V .','44 45 . . .'],
      B:[13,9,'5 6 7 10 11','B B B B B','B B B B B','. 9 9 12 .'],
      Y:[25,9,'27 28 29 30 .','. Y Y Y .','. Y Y Y .','31 32 . . .'],
      E:[1,19,'15 15 19','E E E','E E E'],
      F:[7,19,'20 .','F F','F F'],
      U:[13,19,'33 34 35 36 37','38 U U U .','. U U U .'],
      C:[25,19,'13 14 . . .','C C C C .','C C C C .'],
      R:[36,1,'R R R R','R R R R','46 47 48 49'],
      S:[36,9,'50 51 52 53','S S S .','S S S .','54 54 55 56'],
      T:[36,19,'57 58 59 60','61 T T T','. T T T']
    },
    roads:[[1,7,43,2],[1,17,43,2],[35,1,1,24],[11,1,2,24],[23,1,2,24]],
    scenery:[['rail',1,25,43,2],['green',1,27,43,1]],
    exits:[['academy',11,1,'↑'],['station',42,7,'→'],['wutong',1,17,'←'],['west',11,24,'↓']]
  },
  // 校园和操场在西北，图书馆对门，生活区与实训车间在南。
  academy:{cols:38,rows:25,
    blocks:{
      A:[1,1,'A A A A','A A A A','1 4 8 .'],
      B:[19,1,'. B B B .','. B B B .','2 3 5 6 7'],
      C:[1,9,'9 9 14','C C C','C C C'],
      Y:[8,9,'20 21 22 23 24','. Y Y Y .','. Y Y Y .'],
      D:[19,9,'10 11 12','D D D','D D D'],
      E:[26,9,'13 15','E E','E E'],
      U:[1,16,'25 26 27','U U U','U U U','28 29 .'],
      V:[8,16,'30 31 32','V V V','V V V','33 34 35'],
      X:[19,16,'16 17 .','X X X','X X X','18 19 .'],
      R:[31,1,'R R R .','R R R .','40 41 42 43'],
      S:[31,9,'44 45 46 47','S S S S','S S S S'],
      T:[31,16,'48 49 50 51','T T T .','T T T .','52 53 54 54']
    },
    roads:[[1,7,38,2],[30,1,1,24],[9,1,1,6],[18,1,1,6],[7,9,1,6],[18,9,1,6],[25,9,1,6],[1,15,38,1],[7,16,1,8],[18,16,1,8],[25,16,1,8],[1,24,38,1]],
    scenery:[['track',10,1,8,6],['green',14,16,4,8],['houses',26,16,4,8],['green',29,1,1,6],['green',1,25,38,1]],
    village:{area:2,block:[26,16,4,8],rows:[26,16,'36 37','W W','W W','38 39']},
    exits:[['mill',1,7,'←'],['station',37,7,'→'],['plaza',18,24,'↓']]
  },
  // 新城按大街坊规划，广场和公园压着中轴，东侧是成片在建的住宅。
  west:{cols:48,rows:25,
    blocks:{
      A:[1,1,'A A A A','A A A A','1 3 4 9'],
      F:[11,1,'. F F F F .','. F F F F .','5 10 10 11 12 23'],
      B:[25,1,'B B B B','B B B B','2 6 7 8'],
      X:[34,1,'28 X X','29 X X','25 26 27'],
      C:[1,9,'13 14 18 24','C C C .','C C C .'],
      V:[11,9,'42 43 44 45 46 47','48 V V V V .','. V V V V .'],
      D:[25,9,'16 17 19 21','D D D .','D D D .'],
      E:[1,17,'15 15 20 22','E E E .','E E E .'],
      U:[11,17,'36 37 38 39 40 41','. U U U U .','. U U U U .'],
      Y:[25,17,'30 31 32 33','34 Y Y Y','35 Y Y Y'],
      R:[41,1,'R R R R','R R R R','49 50 51 52'],
      S:[41,9,'53 54 55 56','57 S S S','. S S S'],
      T:[41,17,'58 59 60 61','T T T .','T T T .']
    },
    roads:[[1,7,48,2],[1,15,33,2],[40,1,1,23],[40,15,9,2],[9,1,2,22],[23,1,2,22],[33,1,1,22],[1,23,48,1]],
    scenery:[['newtown',34,9,6,14],['green',1,24,48,2]],
    exits:[['wutong',1,23,'←'],['plaza',9,1,'↑'],['wharf',47,23,'→']]
  }
};

/* 四、五、六期：在地图南边横着加三排街坊，每排贯通东西。
   v 是往南延伸的纵街 [x,宽]，from 是它们跨过河、铁路或绿带的起点。
   新路和景物的第五个数是期数，没开到那一期就不画、不走人。 */
const SOUTH_SLOTS=['GHI','JKL','MNO'].map(s=>s.split(''));
const SOUTH_GRID={
  wutong:{from:22,v:[[9,1],[18,1],[27,1]]}, station:{from:27,v:[[9,1],[20,1],[33,1]]}, mill:{from:25,v:[[11,2],[23,1],[31,1]]},
  wharf:{from:24,v:[[11,1],[22,1],[35,1]]}, plaza:{from:25,v:[[11,2],[23,2],[35,1]]}, academy:{from:25,v:[[7,1],[18,1],[30,1]]},
  west:{from:24,v:[[9,2],[23,2],[40,1]]}
};
const SOUTH_PARKS=[[2,'estate'],[0,'pond'],[3,'newtown']]; // 每排留一块不开店的：小区、湖、在建楼盘
for(const [id,{from,v}] of Object.entries(SOUTH_GRID)){
  const plan=STREET_PLANS[id],{cols}=plan,add=(r,n)=>plan.roads.push([...r,n]);
  let y=plan.rows+1,number=Math.max(...Object.values({...plan.blocks,W:plan.village?.rows||[]}).flatMap(b=>b.slice(2).join(' ').split(' ').map(Number).filter(Boolean)));
  const edges=[...v,[cols+1,0]],gaps=edges.map(([x],i)=>{ const a=i?edges[i-1][0]+edges[i-1][1]:1;return [a,x-a]; });
  plan.heights=[plan.rows];
  SOUTH_SLOTS.forEach((slots,k)=>{
    const n=k+1,deep=k===1?8:6,top=k?y:y+2;
    if(!k) add([1,y,cols,2],n);
    for(const [x,w] of v) add(k?[x,top,w,deep]:[x,from,w,top+deep-from],n);
    add([1,top+deep,cols,k===1?2:1],n);
    let next=0;
    gaps.forEach(([x,w],g)=>{
      if(g===SOUTH_PARKS[k][0]){ plan.scenery.push([SOUTH_PARKS[k][1],x,top,w,deep,n]);return; }
      const slot=slots[next++],size=Math.min(5,Math.floor(w/2)),rest=w-size*2,wide=size===5?4:3;
      const front=Array.from({length:size},()=>++number).join(' ');
      const body=Array.from({length:size},(_,i)=>(g%2?i>=size-wide:i<wide)?slot:'.').join(' ');
      const rows=[front,body,body];
      if(k===1){ const big=++number;rows.push([big,big,...(size>3?['.']:[]),...(size>4?[++number]:[]),++number].slice(0,size).join(' ')); }
      plan.blocks[slot]=[x,top,...rows];
      if(rest) plan.scenery.push([rest>2?'estate':'green',x+size*2,top,rest,deep,n]);
    });
    y=top+deep+(k===1?2:1);
    if(k===2) plan.scenery.push(['green',1,y++,cols,1,n]);
    plan.heights.push(y-1);
  });
  plan.rows=y-1;
}
// 只看到开发到的地方：三期以前没有南边，之后每次多露一期待建地。
function planView(id,south){
  const plan=STREET_PLANS[id],hidden=SOUTH_SLOTS.slice(south).flat(),seen=r=>!r||r<=south;
  return {...plan,rows:plan.heights[south],roads:plan.roads.filter(r=>seen(r[4])),scenery:plan.scenery.filter(s=>seen(s[5])),
    blocks:Object.fromEntries(Object.entries(plan.blocks).filter(([slot])=>!hidden.includes(slot)))};
}
function blockRows(plan,slot){ return slot==='W'?plan.village.rows:plan.blocks[slot]; }
// 一片街坊连院子在内的外框。
function blockBounds(plan,slot){
  const [x,y,...rows]=blockRows(plan,slot);
  return [x,y,rows[0].split(' ').length*2,rows.length*2];
}
