'use strict';

// 每种样式单独画檐口、门廊和立柱。窗内保留对应生意的商品，固定建筑保留原有轮廓。
function artPath(d,color){return '<path fill="'+color+'" d="'+d+'"/>';}
function artLine(d,color,width=1){return '<path fill="none" stroke="'+color+'" stroke-width="'+width+'" d="'+d+'"/>';}
function artDisc(x,y,r,color){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>';}
const TYRE='#262423', HUB='#c9c3ab';
function wheelArt(x,y,r){ return artDisc(x,y,r,TYRE)+artDisc(x,y,r*.45,HUB); }
function shopCanopy(key,brand,rank){
  const {trim:t,light:l,wall:w}=FACADES[key];
  const dark='#342d32',cream='#fff1c6';
  let art=rect(0,0,100,11,'#45292740');
  switch(key){
    case 'brick':
      art+=series(4,i=>rect(0,11+7*i,100,1,'#944832')+series(8,j=>rect(4+13*j+6*(i%2),12+7*i,1,6,'#994732')))+
        artPath('M0 8h4V5h8V2h8V0h60v2h8v3h8v3h4v2H0Z','#2b5352')+
        series(12,i=>rect(3+i*8,7,5,3,'#77a290'))+rect(0,10,100,1,dark)+rect(0,33,100,4,t);
      break;
    case 'jade':
      art+=series(6,i=>rect(i*18,9,1,29,'#acc0ad'))+series(3,i=>rect(0,13+i*9,100,1,'#c4c8b7'))+
        rect(0,0,100,3,'#174537')+series(10,i=>rect(i*10,3,10,5,i%2?t:'#308a69')+rect(i*10+1,8,8,3,t))+
        rect(0,5,100,1,l)+rect(0,34,100,3,t);
      break;
    case 'stripe':
      art+=series(10,i=>artPath(`M${i*10+3} 0h10l-3 8h-10Z`,i%2?l:t)+rect(i*10,8,10,2,i%2?'#dec98e':'#273d61'))+
        rect(0,33,100,4,t)+rect(0,34,100,1,l)+rect(56,9,2,27,'#fffcea');
      break;
    case 'lightbox':
      art+=rect(0,0,100,10,t)+rect(2,2,96,6,l)+series(8,i=>rect(4+i*12,3,8,4,i%2?'#d33759':'#f39244'))+
        rect(0,10,5,27,t)+rect(85,10,15,27,t)+rect(87,12,11,21,l)+rect(0,34,100,3,t);
      break;
    case 'arcade':
      art+=rect(0,0,100,5,t)+rect(0,5,100,3,l)+
        series(3,i=>artLine(`M${i*33+1} 16q16 -20 32 0`,t,3))+
        series(4,i=>rect([0,55,84,96][i],10,4,27,l)+rect([0,55,84,96][i],11,4,3,t))+
        rect(0,34,100,3,l);
      break;
    case 'alloy':
      art+=rect(0,0,100,11,t)+series(4,i=>rect(0,i*2+1,100,1,i===2?brand:l))+
        series(3,i=>rect([1,56,84][i],9,3,28,t)+rect([2,57,85][i],9,1,28,l))+
        rect(0,33,100,4,t);
      break;
    case 'neon':
      art+=rect(0,0,100,11,t)+rect(0,1,100,2,'#69f9f6')+rect(0,8,100,2,l)+
        series(7,i=>artPath(`M${i*14+2} 4h6v-1h2v2h2v1h-2v2h-2V7h-6Z`,'#fff1a1'))+
        artLine('M2 10v24h54V10M58 36V10h28v26','#93ffed',2)+rect(88,11,10,23,l)+rect(0,37,100,2,l);
      break;
    case 'glass':
      art+=rect(0,0,100,10,t)+series(5,i=>rect(i*20,2,18,6,'#288db5')+artPath(`M${i*20+8} 2h6l-5 6h-6Z`,l))+
        rect(2,9,2,28,l)+rect(56,9,3,28,t)+rect(85,9,2,28,l)+rect(0,34,100,3,t);
      break;
    case 'vcd':
      art+=rect(0,0,100,10,t)+rect(0,1,100,1,l)+rect(0,8,100,1,l)+
        series(6,i=>artDisc(8+16*i,5,4,l)+artDisc(8+16*i,5,2,w)+artDisc(8+16*i,5,1,t))+
        rect(1,8,4,28,t)+rect(84,9,16,28,t)+rect(0,33,100,4,t)+rect(0,34,100,1,l);
      break;
    case 'arch':
      art+=rect(0,0,100,11,t)+artPath('M3 10V5H8V3H18V1H82V3H92V5H97V10Z',l)+
        rect(0,9,100,2,t)+rect(1,10,3,27,t)+rect(85,10,3,27,t)+pixelSign('2 0 0 0',48,8,t,8);
      break;
    default:
      art+=series(10,i=>rect(i*10,0,10,7+(i%2),i%2?cream:brand))+rect(0,8,100,2,'#6b3a2955');
  }
  if(rank>=3) art+=series(10,i=>rect(i*10+3,9,3,2,'#fff998'));
  return art;
}
function potPlant(x,y){
  return rect(x,y,6,4,'#ab4933')+rect(x-1,y,8,1,'#f2944b')+
    rect(x+1,y-6,4,6,'#285a43')+rect(x-1,y-4,7,3,'#589856')+rect(x+2,y-7,2,6,'#a1c24b');
}
function frontDetails(shop,style){
  let art='';
  if(shop.hard>=1) art+=rect(57,37,30,2,'#f0d796')+rect(60,37,24,2,'#a23123');
  if(shop.hard>=2) art+=potPlant(90,34);
  if(shop.hard>=3) art+=rect(5,32,51,2,'#fff1b2')+rect(8,34,45,2,'#754531');
  if(shop.hard>=4) art+=rect(56,9,3,27,'#a17c39')+rect(84,9,3,27,'#a17c39')+rect(56,11,31,2,'#ffde77');
  if(shop.hard>=5) art+=rect(59,10,25,5,'#693b2d')+series(5,i=>rect(61+i*5,11,2,3,'#ffdc6e'));
  if(shop.equip>=1) art+=rect(64,28,6,4,'#2b3634')+rect(65,29,3,1,'#9fe079');
  if(shop.equip>=2) art+=rect(8,12,45,1,'#fff2b5');
  if(shop.equip>=3) art+=rect(86,9,14,7,'#413b39')+rect(87,10,12,5,'#f1dfbb')+series(3,i=>rect(88,11+i,7,1,i%2?'#fff1c4':'#78827d'))+rect(96,11,2,3,'#617772');
  if(shop.equip>=4) art+=rect(66,16,12,8,'#36414c')+rect(67,17,10,5,'#9abddd')+rect(68,18,4,1,'#fff7e6');
  if(shop.equip>=5) art+=rect(8,30,45,2,'#ffeb87')+series(4,i=>rect(12+i*12,30,3,2,'#d63626'));
  if(shop.fitouts?.[0]?.active>=0) art+=rect(41,25,12,7,'#8c382d')+pixelSign(['惠','新','优'][shop.fitouts[0].active],47,31,'#ffeeb2',6);
  if(shop.fitouts?.[1]?.active>=0) art+=rect(71,30,6,4,'#fff0cb')+rect(72,31,4,1,'#d46a35');
  if(isFlagship(shop)) art+=rect(0,11,8,20,'#992b22')+pixelSign('★',4,dualMaster(shop)?19:24,'#ffdb53',7);
  if(dualMaster(shop)) art+=pixelSign('★',4,27,'#ffdb53',7)+rect(0,31,8,2,'#ffdb53');
  if(style==='glass') art+=artPath('M24 13h9L19 31h-9ZM36 13h4L26 31h-4Z','#fff7da70');
  return art;
}

function streetLamp(x,y,lamp){
  return rect(x-1,y-21,2,22,'#493a35')+rect(x-3,y-2,6,3,'#664e39')+rect(x-4,y-23,8,4,'#392d2b')+
    rect(x-3,y-24,6,5,lamp)+rect(x-2,y-25,4,1,'#4d4142');
}
function publicFrame(style,level,key){
  const {trim:t,wall:w,light:l}=FACADES[style];
  let art='';
  switch(style){
    case 'brick':
      art+=series(2,i=>{
        const x=8+i*68;
        return rect(x,38,36,9,w)+series(4,j=>rect(x+9*j+2,38,2,5,t)+rect(x+9*j+6,43,2,4,t))+
          rect(x-2,36,40,3,'#285451')+rect(x-1,34,38,2,'#62837c');
      });
      break;
    case 'jade':
      art+=series(2,i=>{
        const x=1+i*92;
        return rect(x+3,31,22,15,w)+rect(x+5,33,17,8,'#486e6c')+rect(x+12,33,2,8,l)+
          rect(x,27,27,5,t)+series(5,j=>rect(x+j*5+1,31,4,3,'#298d67'))+rect(x+1,25,25,2,l);
      });
      break;
    case 'stripe':
      art+=series(2,i=>{
        const x=i*84;
        return rect(x+4,33,2,14,t)+rect(x+30,33,2,14,t)+series(6,j=>rect(x+j*6,27,6,8,j%2?t:l))+
          rect(x+3,42,30,5,t)+rect(x+3,40,30,2,w);
      });
      break;
    case 'lightbox':
      art+=series(2,i=>{
        const x=3+i*101;
        return rect(x+4,15,5,34,'#5c3d33')+rect(x,9,13,31,t)+rect(x+2,11,9,27,l)+
          series(3,j=>pixelSign((i?'新风貌':'好街坊')[j],x+6,19+j*8,t,7));
      });
      break;
    case 'arcade':
      art+=series(2,i=>{
        const x=i*79;
        return rect(x,26,41,5,l)+rect(x,26,41,2,t)+series(2,j=>artLine(`M${x+j*19+2} 46v-9q9 -14 18 0v9`,l,4))+
          rect(x,45,41,2,t);
      });
      break;
    case 'alloy':
      art+=series(2,i=>{
        const x=2+98*i;
        return rect(x,14,18,33,t)+series(5,j=>rect(x+2,17+j*6,14,4,w)+rect(x+2,17+j*6,14,1,l))+
          rect(x+6,8,6,7,t)+rect(x+8,5,2,4,l);
      });
      break;
    case 'neon':
      art+=artLine('M3 47V8h8M117 47V8h-8',t,6)+artLine('M3 47V8h8M117 47V8h-8',l,2)+
        series(15,i=>rect(i*8+2,Math.round(5+6*Math.sin(i*Math.PI/14)),4,3,[l,'#f9e281','#46ffeb'][i%3]))+
        rect(0,46,120,3,t)+rect(0,47,120,1,'#6cf7fe');
      break;
    case 'glass':
      art+=series(2,i=>{
        const x=i*102;
        return rect(x,16,18,31,t)+series(4,j=>rect(x+2,18+j*7,14,5,w)+rect(x+3,18+j*7,4,4,l))+
          artPath(`M${x} 16l18 -9v9Z`,w)+rect(x+8,15,2,31,l);
      });
      break;
    case 'vcd':
      art+=series(2,i=>{
        const x=11+i*97;
        return rect(x-3,24,6,23,t)+artDisc(x,22,11,t)+artDisc(x,22,9,l)+artDisc(x,22,5,w)+artDisc(x,22,3,t)+
          rect(x-8,43,16,4,w);
      });
      break;
    case 'arch':
      art+=artLine('M5 46V15Q60 -9 115 15V46',t,7)+artLine('M5 46V15Q60 -9 115 15V46',l,2)+
        rect(43,0,34,10,t)+pixelSign('2 0 0 0',60,8,l,8);
      break;
  }
  if(level>=1) art+=series(2,i=>rect(13+i*67,45,26,4,'#90462c')+series(3,j=>potPlant(15+i*67+8*j,44)));
  if(level>=2) art+=streetLamp(9,47,l)+streetLamp(111,47,l);
  if(level>=3 && key==='ferry'){
    art+=artLine('M69 13V1','#543b25')+artPath('M70 1h18l-4 3 4 3H70Z','#ca3b29')+pixelSign('★',77,7,'#ffe7a8',6);
  }else if(level>=3) art+=artPath('M35 49V33h3v16Zm47 0V33h3v16Z','#753520')+
    artPath('M29 34l8 -5h46l8 5H29Z','#583721')+rect(39,30,42,8,'#a32119')+pixelSign('★ 地 标 ★',60,37,'#ffe277',7);
  return art;
}
const portraitCache=new Map();
function publicPortrait(key,style='original',level=0){
  const modern=MODERN_SITES[key]&&thisYear()>=MODERN_SITES[key][0];
  if(style==='original'&&!level&&!modern) return SCENES[key];
  const token=[key,style,level,modern?1:0].join('/');
  if(!portraitCache.has(token)){
    const art=modernSign(key,buildingScene(key,style))+publicFrame(style,level,key);
    portraitCache.set(token,pixelSVG(120,52,art,'block-scene'));
  }
  return portraitCache.get(token);
}
function sitePortrait(id,slot,style=publicStyle(id,slot)){
  return publicPortrait(slotBuilding(id,slot),style,facilityLevel(id,slot));
}
function facadeArt(t,style){
  return t.shop?storefront(t.shop,style):sitePortrait(t.id,t.slot,style);
}

// 柜台抽屉上的搪瓷图标，尺寸按 24 × 20 设计。
function counterIcon(key){
  const ink='#362921',paper='#ffefb8',ruby='#b74028',green='#24665d',gold='#e6ab45';
  let art='';
  switch(key){
    case 'city':
      art=artPath('M1 4L8 1l8 3 7-3v15l-7 3-8-3-7 3Z',ink)+
        artPath('M2 5l6-3 8 3 6-3v13l-6 3-8-3-6 3Z','#d6cf88')+artPath('M8 2l8 3v13l-8-3Z','#e9db9f')+
        artLine('M2 14l4-4 3 1 5-3 4 1 4-3',green,2)+rect(11,4,5,5,ruby)+rect(13,9,1,4,ruby)+rect(12,5,2,2,paper);
      break;
    case 'radio':
      art=artLine('M16 7L22 1',ink,1.8)+rect(1,5,22,14,ink)+rect(2,6,20,12,'#cc6241')+
        rect(3,7,10,10,ink)+series(4,i=>rect(4,8+2*i,8,1,'#948571'))+rect(14,7,7,3,paper)+
        rect(17,7,1,3,ruby)+artDisc(17.5,14,3,ink)+artDisc(17.5,14,2,gold);
      break;
    case 'album':
      art=rect(3,1,18,18,ink)+rect(4,2,16,16,green)+rect(7,2,1,16,'#94b397')+
        series(3,i=>rect(2,4+5*i,4,2,gold))+rect(10,4,8,8,paper)+rect(11,5,6,4,'#81aeb1')+
        artPath('M11 10l2-4 4 4Z','#57884d')+rect(10,14,8,1,gold);
      break;
    case 'paper':
      art=rect(2,4,18,15,ink)+rect(3,5,16,13,'#b9a786')+rect(5,1,18,17,ink)+rect(6,2,16,15,'#fff4d5')+
        rect(7,3,14,3,ruby)+rect(7,7,14,1,ink)+rect(7,9,6,6,green)+series(3,i=>rect(14,9+i*2,7,1,ink));
      break;
    case 'brand':
      art=rect(1,4,22,15,ink)+rect(2,5,20,13,paper)+rect(4,9,9,8,green)+rect(15,9,5,9,'#7c4331')+
        rect(16,10,3,4,'#b3d4c3')+rect(1,2,22,3,ruby)+rect(2,1,20,1,'#ffb66b')+
        series(6,i=>rect(i*4,5,4,3,i%2?paper:ruby))+pixelSign('小',8.5,16,paper,7);
  }
  return pixelSVG(24,20,art,'counter-icon');
}
function lockIcon(){
  return pixelSVG(20,20,artLine('M5 10V6h1V4h8v2h1v4','#645346',2)+rect(3,9,14,10,'#655443')+
    rect(4,10,12,7,'#dbc493')+rect(9,12,2,4,'#654e3e'),'padlock');
}

// 外街十处设施用各自的轮廓、设备和招牌，隔着小地图也能区分。
function annexScene(id,f){
  const trim=f?.trim||BUILDINGS[id].tone,wall=f?.wall||'#f2d6a3',light=f?.light||'#fff6d0';
  const ink='#493c34',blue='#264f5c',ruby='#ae3726',amber='#ffc445';
  let art=rect(0,45,120,7,'#b8b477')+rect(0,49,120,3,'#867161');
  switch(id){
    case 'clinic':
      art+=towerArt(12,18,96,28,wall,trim,10,2)+rect(37,7,46,40,light)+rect(34,5,52,5,trim)+
        rect(56,12,7,18,ruby)+rect(50,18,19,6,ruby)+rect(46,32,28,15,blue)+rect(47,33,11,12,'#94cdd0')+
        rect(61,33,12,12,'#94cdd0')+rect(10,30,25,7,trim)+pixelSign('卫生站',22,36,light,6);
      break;
    case 'library':
      art+=towerArt(10,18,100,28,wall,trim,9,2)+artPath('M33 46V16L59 9l28 7v30Z',trim)+rect(47,31,26,16,ink)+
        artPath('M38 2l21 4 22-4v16l-22 4-21-4Z',light)+artLine('M59 6v16M41 7l15 3M41 11l15 3M62 10l15-3M62 14l15-3',trim,1)+
        pixelSign('阅 览 室',60,30,light,7)+series(7,i=>rect(49+3*i,35+i%3,2,10-i%3,[amber,'#739cad',ruby][i%3]));
      break;
    case 'post':
      art+=towerArt(12,12,91,34,wall,trim,8,2)+rect(13,24,90,9,trim)+rect(42,33,20,14,blue)+
        rect(37,4,38,18,trim)+rect(41,6,30,14,light)+artLine('M41 7l15 9 15-9',trim,2)+pixelSign('邮 电 支 局',53,31,light,7)+
        rect(85,30,15,18,'#215b40')+rect(83,30,19,3,trim)+rect(87,35,11,3,ink)+rect(89,40,7,4,light);
      break;
    case 'depot':
      art+=rect(11,16,98,31,wall)+artPath('M7 17L20 9h80l13 8Z',trim)+rect(16,21,62,25,ink)+
        series(10,i=>rect(17+i%5*12,22+Math.floor(i/5)*12,11,11,i%2?trim:blue)+rect(19+i%5*12,24+Math.floor(i/5)*12,3,2,light))+
        rect(80,20,22,25,trim)+pixelSign('寄存',91,29,light,9)+artLine('M87 36v-4h8v4',ink,2)+
        rect(82,35,19,10,'#99623a')+rect(86,35,2,10,amber)+rect(95,35,2,10,amber);
      break;
    case 'workshop':
      art+=rect(20,4,11,34,ink)+rect(21,8,9,4,ruby)+rect(88,9,10,29,trim)+
        artPath('M9 46V18L34 9v9L59 9v9L84 9v9L109 9v37Z',wall)+rect(8,21,103,6,trim)+
        rect(29,28,62,19,blue)+series(4,i=>rect(34+i*16,30,3,17,'#77929c'))+
        '<g transform="translate(61 27)">'+series(8,i=>`<g transform="rotate(${i*45})">${rect(-3,-16,6,8,amber)}</g>`)+
        artDisc(0,0,12,amber)+artDisc(0,0,6,ink)+'</g>';
      break;
    case 'canteen':
      art+=rect(11,19,98,27,wall)+rect(6,16,107,6,trim)+series(3,i=>rect(17+30*i,26,25,15,blue)+
        rect(17+30*i,38,25,5,light)+rect(20+30*i,34,10,4,ruby))+
        rect(33,12,54,14,ruby)+pixelSign('职 工 食 堂',60,22,'#fff0ae',8)+
        series(3,i=>artLine(`M${50+9*i} 12q-4 -3 0 -5t0 -6`,light,3));
      break;
    case 'fish':
      art+=rect(15,18,90,28,wall)+rect(22,25,76,20,blue)+
        series(10,i=>rect(10+i*10,15,10,10,i%2?light:trim))+
        artPath('M40 9l8-6h16l9 5 8-5v12l-8-5-9 5H48Z',blue)+rect(46,7,4,3,light)+
        series(4,i=>rect(14+24*i,35,21,11,trim)+rect(15+24*i,33,19,5,'#9edbd3')+
          artPath(`M${18+24*i} 33l6-4h6l-5 4h-4l-3 2Z`,light));
      break;
    case 'pier':
      art=rect(0,32,120,20,'#37848c')+series(8,i=>rect(i*16,36+i%3*6,10,2,'#a9e2d5'))+
        rect(18,7,5,39,trim)+rect(97,7,5,39,trim)+artLine('M0 25L20 8q40 34 80 0l20 17',light,3)+
        series(7,i=>rect(30+10*i,16+(3-Math.abs(3-i))*3,2,12-(3-Math.abs(3-i))*3,trim))+
        rect(0,28,120,5,wall)+rect(0,31,120,3,trim)+artPath('M34 42h39l-7 6H39Z',ruby)+rect(45,36,18,6,light);
      return art;
    case 'cinema':
      art+=rect(12,15,96,31,wall)+rect(20,10,80,36,trim)+rect(29,6,62,7,trim)+rect(45,3,30,6,trim)+
        rect(26,12,68,17,ruby)+series(10,i=>rect(29+i*7,13,2,2,amber)+rect(29+i*7,26,2,2,amber))+
        pixelSign('老 城 礼 堂',60,24,light,9)+rect(19,29,82,5,light)+
        series(4,i=>rect(27+i*18,34,12,12,ink)+rect(29+i*18,35,8,7,blue));
      break;
    case 'hub':
      art+=towerArt(12,23,98,24,wall,trim,9,2)+towerArt(29,10,62,37,wall,trim,6,3)+
        rect(41,2,38,44,trim)+series(4,i=>rect(45,5+i*7,30,4,i===1?light:'#8fbcd2'))+
        rect(46,31,28,16,blue)+rect(59,31,2,16,light)+rect(15,25,24,10,ruby)+pixelSign('FAX',27,33,light,8);
      break;
    // 改建后的新地标。
    case 'terminal':
      art+=artPath('M4 20Q60 -6 116 20v5H4Z',trim)+artPath('M8 20Q60 -2 112 20Z',light)+rect(8,24,104,22,wall)+
        series(8,i=>rect(11+i*13,26,10,17,blue)+rect(11+i*13,26,10,4,'#94cdd0'))+rect(38,8,44,12,ruby)+pixelSign('客 运 枢 纽',60,17,light,7)+
        '<g transform="translate(10 32) scale(.75)">'+coach(0,0)+'</g><g transform="translate(64 32) scale(.75)">'+coach(0,0,true)+'</g>';
      break;
    case 'bazaar':
      art+=rect(8,14,104,32,wall)+rect(6,11,108,5,trim)+rect(26,2,68,12,ruby)+pixelSign('小 商 品 城',60,11,'#ffe89a',9)+
        series(16,i=>rect(9+i%8*13,18+Math.floor(i/8)*14,11,11,i%3?ink:blue)+rect(9+i%8*13,18+Math.floor(i/8)*14,11,3,[ruby,trim,'#3a7d6a',amber][i%4])+
          (i%3?rect(11+i%8*13,24+Math.floor(i/8)*14,3,4,amber)+rect(15+i%8*13,23+Math.floor(i/8)*14,3,5,light):''))+
        rect(8,31,104,1,trim);
      break;
    case 'mall':
      art+=rect(10,12,100,34,wall)+rect(38,4,44,42,trim)+rect(42,8,36,30,'#8fc2cf')+series(3,i=>rect(42,15+i*8,36,1,light))+series(3,i=>rect(50+i*9,8,1,30,light))+
        artLine('M44 37L58 23M62 37L76 23',ink,2)+rect(12,16,24,9,ruby)+pixelSign('购物',24,23,light,7)+rect(84,16,24,9,ruby)+pixelSign('中心',96,23,light,7)+
        series(2,i=>rect(13+i*72,29,22,15,blue)+rect(16+i*72,32,5,12,light)+rect(25+i*72,33,5,11,amber))+rect(48,38,24,8,ink)+rect(59,38,2,8,light);
      break;
    case 'estate':
      art+=series(3,i=>{const x=8+i*36,y=[8,3,10][i];return rect(x,y,31,46-y,i%2?light:wall)+rect(x-1,y-2,33,4,trim)+
        series(4,j=>series(3,k=>rect(x+3+k*9,y+5+j*8,7,5,(i+j+k)%3?blue:amber)+rect(x+3+k*9,y+10+j*8,7,1,trim)))+rect(x+13,39,6,7,ink);})+
        rect(40,43,42,3,trim)+rect(47,37,28,6,ruby)+pixelSign('新 苑',61,43,light,6);
      break;
    case 'bridge':
      art=rect(0,34,120,18,'#37848c')+series(7,i=>rect(4+i*17,40+i%3*4,9,1,'#a9e2d5'))+
        rect(30,3,6,43,trim)+rect(84,3,6,43,trim)+rect(28,1,10,4,ruby)+rect(82,1,10,4,ruby)+
        artLine('M0 27L33 5Q60 34 87 5l33 22',light,2)+series(9,i=>rect(3+i*14,[19,10,8,20,25,20,8,10,19][i],1,28-[19,10,8,20,25,20,8,10,19][i],light))+
        rect(0,28,120,5,wall)+rect(0,33,120,2,ink)+rect(12,24,14,4,ruby)+rect(14,22,9,2,light)+rect(62,24,14,4,amber)+rect(64,22,9,2,light)+pixelSign('过江大桥',60,46,light,8);
      return art;
    case 'campus':
      art+=towerArt(8,22,104,25,wall,trim,12,2)+rect(40,4,40,43,light)+rect(38,2,44,4,trim)+series(4,i=>series(4,j=>rect(44+i*9,9+j*6,6,4,blue)))+
        artDisc(60,-1,1,ruby)+rect(33,33,54,3,trim)+series(5,i=>rect(36+i*12,36,3,11,light))+rect(42,29,36,7,ruby)+pixelSign('师 范 大 学',60,35,light,6);
      break;
    case 'telecom':
      art+=rect(12,24,96,22,wall)+rect(38,8,40,38,trim)+series(5,i=>rect(41,11+i*6,34,4,i%2?'#a9d0dd':'#7fb0c4'))+
        rect(57,-1,2,9,ink)+artLine('M50 5l8-6 8 6M53 2h10',ruby,1)+artDisc(88,18,6,light)+artDisc(88,18,3,trim)+rect(87,18,2,7,ink)+
        rect(14,28,22,8,'#1f7a55')+pixelSign('电信',25,35,light,7)+rect(80,28,25,8,'#1f7a55')+pixelSign('IC 卡',92,35,light,6)+
        series(2,i=>rect(15+i*68,37,18,9,blue));
      break;
    case 'stadium':
      art+=artPath('M6 24Q60 -8 114 24v6H6Z',trim)+artPath('M12 23Q60 -3 108 23Z',light)+artLine('M34 11L30 24M60 4V24M86 11L90 24',trim,1)+
        rect(9,26,102,20,wall)+series(12,i=>rect(11+i*8.4,31,5,15,i%2?blue:ink))+rect(40,24,40,11,ruby)+pixelSign('文 化 宫',60,32,light,8)+
        artDisc(60,13,5,'#d9702f')+artLine('M55 13h10M60 8v10',ink,1);
      break;
    case 'logistics':
      art+=artPath('M6 20L18 8h84l12 12Z',trim)+rect(8,20,104,26,wall)+rect(34,10,52,9,blue)+pixelSign('配 送 中 心',60,17,light,7)+
        series(4,i=>rect(12+i*25,25,21,20,ink)+series(4,j=>rect(13+i*25,26+j*3,19,2,i%2?'#7e8b8d':'#9aa7a5'))+rect(14+i*25,39,8,6,'#b98a4c')+rect(23+i*25,37,8,8,'#d0a565'))+
        rect(76,33,30,11,ruby)+rect(98,35,9,9,amber)+wheelArt(82,45,3)+wheelArt(100,45,3);
      break;
    case 'skyline':
      art+=series(4,i=>{const x=8+i*27,y=[6,-2,2,9][i];return rect(x,y,22,46-y,i%2?wall:light)+rect(x-1,y-2,24,3,trim)+
        series(Math.floor((40-y)/5),j=>rect(x+2,y+4+j*5,18,3,(i+j)%4?'#7fa9bb':amber)+rect(x+10,y+4+j*5,2,3,trim));})+rect(38,38,44,8,trim)+pixelSign('高 层 公 寓',60,44,light,6);
      break;
    case 'hospital':
      art+=rect(8,16,104,30,'#f4f1e4')+rect(6,13,108,4,trim)+rect(40,2,40,44,'#ffffff')+rect(38,0,44,3,trim)+rect(55,5,10,3,ruby)+rect(58,2,4,9,ruby)+
        series(9,i=>i>2&&i<6?'':rect(12+i*11,21,7,6,blue)+rect(12+i*11,31,7,6,blue))+series(3,i=>rect(43+i*12,14,9,5,'#8fc2cf')+rect(43+i*12,22,9,5,'#8fc2cf'))+
        rect(36,29,48,7,ruby)+pixelSign('人 民 医 院',60,35,light,6)+rect(48,37,24,9,'#8fc2cf')+rect(59,37,2,9,light)+rect(90,38,19,8,light)+rect(90,41,19,2,ruby)+wheelArt(94,46,2)+wheelArt(105,46,2);
      break;
    case 'foodcourt':
      art+=artPath('M4 18L16 6h88l12 12Z',trim)+rect(8,18,104,28,wall)+rect(28,8,64,9,ruby)+pixelSign('美 食 广 场',60,15,light,8)+
        series(6,i=>rect(10+i*17,21,15,4,[ruby,amber,blue][i%3])+rect(10+i*17,26,15,9,ink)+rect(12+i*17,28,11,4,'#f0b04a')+rect(10+i*17,34,15,3,light))+
        series(5,i=>rect(14+i*21,41,12,2,'#7a4a2c')+rect(19+i*21,43,2,3,ink)+rect(12+i*21,42,2,4,amber)+rect(27+i*21,42,2,4,amber));
      break;
    case 'hyper':
      art+=rect(5,14,110,32,wall)+rect(5,11,110,6,trim)+rect(26,3,68,14,amber)+rect(28,5,64,10,ruby)+pixelSign('仓储大卖场',60,13,light,8)+
        rect(40,22,40,24,'#8fc2cf')+series(4,i=>rect(40+i*10,22,1,24,light))+rect(8,22,28,10,light)+pixelSign('特价',22,30,ruby,8)+rect(84,22,28,10,light)+pixelSign('班车',98,30,blue,8)+
        series(4,i=>rect(9+i*7,38,5,4,'#a7b3b5')+rect(10+i*7,42,1,3,ink)+rect(13+i*7,42,1,3,ink))+rect(87,35,24,9,light)+rect(89,37,16,3,blue)+wheelArt(92,45,2.5)+wheelArt(106,45,2.5);
      break;
    case 'express':
      art+=rect(6,14,108,32,'#d9d4c4')+rect(6,10,108,6,trim)+rect(30,4,60,10,blue)+pixelSign('快递分拨中心',60,12,light,7)+
        series(5,i=>rect(9+i*21,20,18,18,ink)+rect(11+i*21,26,7,6,'#c79a5c')+rect(15+i*21,30,9,8,'#b98a4c'))+rect(6,38,108,3,'#4a4f55')+series(9,i=>rect(9+i*12,34+i%2,6,4,i%2?'#d0a565':'#b98a4c'))+
        rect(18,40,26,6,amber)+rect(38,38,8,8,light)+wheelArt(23,46,2.5)+wheelArt(40,46,2.5);
      break;
    case 'creative':
      art+=artPath('M6 20V12l18-9v9l18-9v9l18-9v9l18-9v9l18-9v9l18-9V20Z',trim)+rect(6,18,108,28,'#a85c44')+series(7,i=>rect(6,20+i*4,108,1,'#8f4a35'))+
        rect(12,23,30,19,'#8fc2cf')+series(3,i=>rect(12+i*10,23,1,19,ink))+rect(12,32,30,1,ink)+rect(46,22,30,10,ink)+pixelSign('创 意',61,30,amber,8)+
        rect(52,34,18,12,light)+rect(60,34,1,12,ink)+artDisc(94,31,9,amber)+artPath('M94 22a9 9 0 0 1 0 18Z',blue)+rect(90,28,8,6,ruby)+rect(82,-3,7,12,'#8f4a35');
      break;
    case 'theater':
      art+=artPath('M4 30Q30 -6 60 4Q92 -6 116 30v4H4Z',light)+artPath('M10 30Q34 2 60 10Q88 2 110 30Z',trim)+series(7,i=>rect(20+i*13,16+Math.abs(3-i)*3,2,16-Math.abs(3-i)*3,light))+
        rect(6,30,108,16,'#e7dcc4')+series(9,i=>rect(10+i*12,32,7,14,i%2?'#8fc2cf':blue))+rect(32,33,56,8,ruby)+pixelSign('江城大剧院',60,40,light,7);
      break;
    case 'sportpark':
      art=rect(0,0,120,52,'#7fa35c')+rect(8,10,70,34,'#4f8a50')+series(4,i=>rect(8+i*18,10,9,34,'#5a9858'))+artLine('M10 12h66v30H10ZM43 12v30M10 21h8v12h-8M76 21h-8v12h8',light,1)+artDisc(43,27,6,light)+artDisc(43,27,5,'#5a9858')+
        rect(84,12,30,24,'#c9694a')+artLine('M86 14h26v20H86ZM99 14v20',light,1)+series(3,i=>rect([4,80,115][i],-2,2,16,ink)+rect([1,77,111][i],-3,8,4,'#fff1ad'))+rect(36,42,48,9,ruby)+pixelSign('体 育 公 园',60,49,light,7);
      return art;
    case 'techpark':
      art+=rect(6,8,34,38,'#9cc4d2')+rect(80,4,34,42,'#9cc4d2')+series(7,i=>rect(6,11+i*5,34,1,light)+rect(80,8+i*5,34,1,light))+series(3,i=>rect(14+i*9,8,1,38,trim)+rect(88+i*9,4,1,42,trim))+
        rect(38,20,44,26,wall)+rect(38,24,44,6,'#6f9fb3')+rect(36,16,48,5,trim)+rect(42,32,36,8,blue)+pixelSign('软 件 园',60,39,light,7)+rect(50,41,20,5,ink)+series(4,i=>rect(9+i*8,17+i%3*10,4,3,amber)+rect(84+i*7,13+i%3*10,4,3,amber));
      break;
    case 'nightmarket':
      art=rect(0,6,120,40,'#2c2f45')+series(3,r=>artLine(`M4 ${8+r*3}Q30 ${15+r*3} 60 ${8+r*3}T116 ${8+r*3}`,'#6d5a4a',.7))+series(12,i=>artDisc(9+i*9.4,13+i%3*3,2.4,i%2?ruby:amber))+
        rect(36,16,48,9,ruby)+pixelSign('夜 市 街',60,23,'#ffe9a8',8)+
        series(6,i=>rect(5+i*19,28,16,4,[ruby,amber,blue][i%3])+rect(6+i*19,32,14,10,'#6d4630')+rect(7+i*19,33,12,4,'#ffd27a')+rect(9+i*19,37,3,3,light)+rect(14+i*19,37,3,3,'#d9702f')+rect(6+i*19,42,1,4,ink)+rect(19+i*19,42,1,4,ink));
      break;
    case 'conference':
      art+=artPath('M2 26Q30 -6 60 10Q92 -8 118 24v6H2Z',light)+artPath('M8 25Q32 0 60 14Q90 -2 112 24Z','#7fb0c4')+series(9,i=>artLine(`M${14+i*11.5} 26L${20+i*10} 10`,light,.8))+
        rect(4,28,112,18,'#cfe0e2')+series(14,i=>rect(7+i*8,31,6,15,i%3?blue:'#8fc2cf'))+rect(34,27,52,8,trim)+pixelSign('会 展 中 心',60,34,light,7)+series(3,i=>rect(10+i*7,16,1,14,ink)+rect(11+i*7,16,5,4,[ruby,amber,blue][i]));
      break;
    case 'funfair':
      art=rect(0,34,120,12,'#c9d39a')+`<circle cx="36" cy="20" r="21" fill="none" stroke="${ruby}" stroke-width="2"/><circle cx="36" cy="20" r="16" fill="none" stroke="${light}"/>`+
        series(8,i=>{const a=i*Math.PI/4,x=36+21*Math.cos(a),y=20+21*Math.sin(a);return artLine(`M36 20L${x.toFixed(1)} ${y.toFixed(1)}`,light,.8)+rect(+(x-3).toFixed(1),+(y-1).toFixed(1),6,5,[ruby,amber,blue,'#5b9a5e'][i%4]);})+
        artLine('M36 20L26 46M36 20L46 46',ink,2)+artPath('M70 26L88 8l18 18Z',ruby)+artPath('M79 17l9 -9 9 9v9h-6l-3 -9 -3 9h-6Z',light)+rect(72,26,32,3,amber)+series(4,i=>rect(74+i*9,29,1.5,15,ink)+rect(72+i*9,34,6,4,[blue,ruby,light,amber][i]))+rect(70,43,36,3,trim)+
        rect(48,38,28,8,blue)+pixelSign('游 乐 园',62,45,light,6);
      return art;
    case 'bookcity':
      art+=rect(10,10,100,36,wall)+series(4,i=>rect(6+i*3,8-i*3,108-i*6,3,i%2?light:trim))+series(3,r=>rect(14,14+r*9,92,7,'#5b3f2c')+series(22,k=>rect(15+k*4.1,15+r*9+(k*7+r)%3,3,6-(k*7+r)%3,[ruby,blue,amber,'#5b8a5e',light][(k*3+r)%5])))+
        rect(36,20,48,10,ink)+pixelSign('图 书 城',60,28,amber,8)+rect(50,36,20,10,'#8fc2cf')+rect(59,36,2,10,light);
      break;
    case 'autocity':
      art+=rect(5,12,110,34,wall)+rect(3,8,114,6,trim)+rect(34,2,52,10,blue)+pixelSign('汽 车 城',60,10,light,8)+rect(9,18,102,22,'#a9d0d8')+series(6,i=>rect(9+i*20,18,1.5,22,light))+
        series(3,i=>artPath(`M${13+i*34} 38v-6l5 -6h12l6 6v6Z`,[ruby,light,'#2f5f7a'][i])+rect(19+i*34,28,10,4,ink)+wheelArt(18+i*34,39,2.6)+wheelArt(31+i*34,39,2.6))+rect(5,42,110,4,'#8d8777');
      break;
    case 'outlet':
      art+=series(5,i=>rect(4+i*23,[14,8,12,6,14][i],21,46-[14,8,12,6,14][i],[wall,light,'#e6c9b0',wall,light][i])+artPath(`M${3+i*23} ${[14,8,12,6,14][i]}l11.5 -7 11.5 7Z`,i%2?ruby:trim)+rect(7+i*23,31,15,15,'#7fa9bb')+rect(6+i*23,28,17,4,[ruby,amber,blue][i%3])+rect(9+i*23,[18,13,16,11,18][i],5,6,blue)+rect(17+i*23,[18,13,16,11,18][i],5,6,blue))+
        rect(30,18,60,9,ink)+pixelSign('名品折扣城',60,25,amber,8);
      break;
    case 'grandhotel':
      art+=rect(28,-2,64,48,wall)+rect(26,-4,68,4,trim)+series(6,r=>series(8,k=>rect(32+k*7.4,3+r*5.4,5,3.6,(k*3+r)%4?'#6f93a8':amber)))+rect(8,24,20,22,light)+rect(92,24,20,22,light)+series(3,i=>rect(11+i*5,28,3,14,blue)+rect(95+i*5,28,3,14,blue))+
        rect(24,33,72,8,ruby)+pixelSign('国际大酒店',60,40,'#ffe9a8',8)+rect(48,41,24,5,'#8fc2cf')+rect(40,41,3,5,amber)+rect(77,41,3,5,amber);
      break;
    case 'youthflat':
      art+=series(2,b=>rect(8+b*54,[2,8][b],50,46-[2,8][b],b?light:wall)+rect(6+b*54,[0,6][b],54,3,trim)+series([6,5][b],r=>series(6,k=>rect(11+b*54+k*8,[6,12][b]+r*6,6,4,(k+r*2+b)%3?blue:amber)+((k+r)%4===1?rect(11+b*54+k*8,[9,15][b]+r*6,6,1.5,[ruby,'#e5b04c','#5b8a5e'][(k+r)%3]):''))))+
        rect(36,34,48,8,'#2f7a78')+pixelSign('青 年 公 寓',60,41,light,7)+rect(54,42,12,4,ink);
      break;
    case 'ecommerce':
      art+=rect(6,8,60,38,'#aebfd2')+rect(4,5,64,4,trim)+series(5,r=>rect(9,12+r*5,54,3,'#5f86a3')+rect(12+r*9%40,12+r*5,8,3,amber))+rect(66,20,48,26,wall)+rect(66,17,48,4,ruby)+series(2,i=>rect(70+i*22,28,18,18,ink)+series(3,k=>rect(72+i*22,41-k*5,7-k,5,'#c79a5c')+rect(80+i*22,42-k*4,6,4,'#b98a4c')))+
        rect(12,36,48,8,blue)+pixelSign('电商产业园',36,43,light,7);
      break;
    case 'cityhall':
      art+=rect(6,20,108,26,light)+rect(4,16,112,5,trim)+artPath('M34 16L60 0l26 16Z',wall)+artDisc(60,10,4,ruby)+series(10,i=>rect(10+i*10.6,23,4,20,wall)+rect(15+i*10.6,26,5,12,blue))+rect(32,21,56,9,ruby)+pixelSign('市 民 中 心',60,28,'#ffe9a8',8)+
        rect(48,34,24,12,'#8fc2cf')+rect(59,34,2,12,light)+rect(20,-2,1.5,18,ink)+rect(21.5,-2,9,6,ruby)+series(3,i=>rect(40-i*3,43+i,40+i*6,1.5,'#c9bda0'));
      break;
    case 'museum':
      art+=artPath('M10 20L22 4h76l12 16Z',trim)+rect(14,20,92,22,wall)+rect(8,42,104,4,'#b5a380')+series(8,i=>rect(18+i*12,21,5,21,light)+rect(17+i*12,20,7,2,trim))+
        rect(30,7,60,10,ink)+pixelSign('城市博物馆',60,15,amber,8)+rect(50,26,20,16,ink)+rect(59,26,2,16,light)+artDisc(34,44,3,'#4a7a6a')+rect(32,38,4,4,'#4a7a6a')+artDisc(86,44,3,'#4a7a6a')+rect(84,38,4,4,'#4a7a6a');
      break;
  }
  return art+tree(8,47)+tree(111,47);
}
