'use strict';

/* 本地绘制的街景。小地块与城市地图共用同一组像素图。 */
function pixelSVG(w,h,body,css=''){
  return `<svg aria-hidden="true" class="${css}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" preserveAspectRatio="xMidYMax meet">${body}</svg>`;
}
function rect(x,y,w,h,color){
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
}
function series(n,fn){ return Array.from({length:n},(_,i)=>fn(i)).join(''); }
function pixelSign(text,x,y,color='#fff2cb',size=7){
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="900" fill="${color}" text-anchor="middle">${text}</text>`;
}
function tree(x,y){
  return `<g transform="translate(${x} ${y})"><path fill="#6a4228" d="M-2 -9h4v10h-4z"/>
    <path fill="#245346" d="M-9 -6v-10h3v-4h10v3h4v9h-3v3h-11v-1z"/>
    <path fill="#699450" d="M-9 -10v-6h3v-5h9v3h3v7h-6v3h-6v-2z"/>
    <path fill="#b8c963" d="M-7 -14v-3h3v-3h5v4h-4v2z"/></g>`;
}
function towerArt(x,y,w,h,wall,roof,cols=4,rows=3){
  return rect(x,y,w,h,wall)+rect(x-2,y-3,w+4,4,roof)+rect(x+w-4,y+1,4,h-1,'#56382a42')+
    rect(x,y+1,w,2,'#62412755')+series(rows,j=>series(cols,i=>{
      const dx=x+3+Math.floor(i*(w-4)/cols),dy=y+5+Math.floor(j*(h-6)/rows);
      return rect(dx,dy,Math.max(3,Math.floor((w-5)/cols)-2),5,(i+j)%4?'#2f545b':'#ffdd83')+rect(dx,dy,2,2,'#94b5b1');
    }));
}
function clockFace(x,y){
  return rect(x-5,y-5,11,11,'#763731')+rect(x-4,y-4,9,9,'#ffe8ae')+rect(x,y-3,1,4,'#493428')+rect(x,y,3,1,'#493428');
}
function coach(x,y,train=false){
  return `<g transform="translate(${x} ${y})">`+
    rect(1,1,62,16,'#352c29')+rect(2,0,60,15,train?'#234e3c':'#e8e4bf')+rect(2,10,60,4,train?'#d9b452':'#b73524')+
    series(8,i=>rect(4+7*i,2,5,6,train?'#fada92':'#25515d')+rect(4+7*i,2,5,2,'#82a8ab'))+
    rect(8,15,8,5,'#31282b')+rect(47,15,8,5,'#31282b')+rect(10,16,4,2,'#ada8a3')+rect(49,16,4,2,'#ada8a3')+'</g>';
}
function buildingScene(id,style='original'){
  const b=BUILDINGS[id], f=style==='original'?null:FACADES[style],tone=f?.trim||b.tone;
  const wall=f?.wall||'#f1d194',tile=f?.trim||'#ac482d',blue=f?.trim||'#356076',dark='#473633',cream=f?.light||'#fff1c3';
  if(b.art) return annexScene(id,f);
  let a=rect(0,44,120,8,'#8e9a5a')+rect(0,49,120,3,'#765b46');
  switch(id){
    case 'school':
    case 'college':
      a+=towerArt(10,21,100,25,wall,tone,12,2)+towerArt(43,11,34,35,'#ffe6b0',tile,3,3)+
        rect(46,12,27,21,cream)+clockFace(59,18)+rect(49,34,22,13,'#75422c')+rect(59,34,2,13,wall)+
        rect(59,0,1,10,dark)+rect(60,0,11,5,'#d33c27')+pixelSign(id==='school'?'中 学':'师 范',59,31,'#873426',6);
      break;
    case 'home':
      a+=towerArt(9,10,38,36,'#edbb89',tile)+towerArt(50,18,24,28,wall,tile,2,2)+
        towerArt(77,6,34,40,'#e2af75',tile,3,3)+rect(25,0,2,10,dark)+rect(20,2,14,1,dark)+
        rect(16,27,68,1,dark)+series(5,i=>rect(20+i*12,28,8,7,[cream,'#b44a33','#f5e3a3','#2c7d87','#ede9ce'][i]));
      break;
    case 'bank':
    case 'office':
      a+=towerArt(18,16,35,31,'#ccdecf',blue,4,3)+towerArt(66,25,38,22,wall,blue,4,2)+
        towerArt(42,5,38,42,'#87aeb4',blue,4,4)+rect(53,35,15,12,'#30484a');
      if(id==='bank') a+=rect(35,18,53,12,'#a8372a')+pixelSign('城 市 银 行',62,27);
      else a+=rect(44,10,4,35,'#ecddbf')+rect(73,10,4,35,'#ecddbf');
      break;
    case 'police':
      a+=towerArt(14,20,92,27,cream,blue,10,2)+rect(40,9,40,37,'#a6c5c0')+rect(35,4,50,8,blue)+
        rect(51,27,18,19,'#234753')+pixelSign('派 出 所',60,22,blue,8)+rect(22,35,6,12,blue)+rect(23,32,4,4,'#d94428');
      break;
    case 'rail':
      a+=towerArt(12,17,96,27,wall,tile,10,2)+rect(44,6,32,35,cream)+clockFace(60,12)+
        rect(25,19,70,11,'#ae3822')+pixelSign('红 星 车 站',60,27)+coach(1,32,true)+coach(65,32,true);
      break;
    case 'bus':
      a+=rect(10,16,97,5,blue)+rect(18,20,4,25,blue)+rect(96,20,4,25,blue)+rect(41,7,39,10,'#236345')+
        pixelSign('客 运 站',61,15)+coach(24,26)+rect(103,21,2,24,dark)+rect(99,17,10,8,'#bf3b25');
      break;
    case 'yards':
      a+=rect(17,8,4,39,'#996729')+rect(17,6,85,4,'#b07533')+rect(92,8,4,39,'#996729')+
        rect(64,9,1,14,dark)+rect(53,20,23,10,tile)+series(3,i=>rect(26+22*i,34,20,12,[blue,tile,'#af7a30'][i])+
          series(4,j=>rect(28+22*i+j*4,35,1,10,'#eedcb47f')));
      break;
    case 'factory':
      a+=series(3,i=>rect(22+i*21,5+i*3,8,37,tile)+rect(22+i*21,9+i*3,8,3,cream))+
        '<path d="M10 47V26L34 15V26L58 15V26L82 15V26L106 15V47Z" fill="#b7573c"/>'+
        series(11,i=>rect(15+i*8,31,5,11,i%4?blue:'#ffdb63'))+rect(46,22,32,8,cream)+pixelSign('纺 织 厂',62,29,'#a63725',6);
      break;
    case 'ferry':
      a+=rect(0,38,120,14,'#377482')+rect(0,45,60,2,'#94d8c7')+rect(80,41,35,2,'#94d8c7')+
        '<path fill="#263e54" d="M9 34h103l-12 12H23z"/>'+rect(21,23,80,12,cream)+rect(44,12,34,13,cream)+
        rect(30,5,10,18,tile)+rect(30,5,10,4,dark)+rect(43,9,36,4,blue)+series(8,i=>rect(25+i*9,26,6,6,blue))+
        rect(50,15,20,5,blue)+rect(20,35,82,3,tile);
      return a;
    case 'garden':
      a+=rect(0,38,120,9,'#7fa958')+'<path d="M62 47q8-8 28-8t28 8Z" fill="#4a93a4"/>'+rect(74,43,22,1,'#a7e7db')+
        tree(12,40)+tree(108,38)+'<path d="M20 20L40 6l20 14Z" fill="'+tile+'"/>'+rect(18,19,44,3,dark)+rect(38,3,4,4,'#ffcf5c')+
        series(4,i=>rect(22+i*11,22,3,21,i%3?'#8c3b2a':tile))+rect(20,37,40,2,'#8c3b2a')+rect(18,42,44,4,wall)+
        '<path d="M66 45q12-13 26 0" fill="none" stroke="'+cream+'" stroke-width="3"/>'+rect(70,27,24,8,blue)+rect(81,35,2,8,dark)+pixelSign('江滨公园',82,33,cream,5)+
        series(6,i=>rect(4+i*3,44,2,2,['#e35d4f','#f5d45e','#fff'][i%3]));
      break;
    case 'square':
      a+=tree(24,37)+tree(36,42)+tree(80,41)+tree(93,36)+rect(21,41,78,5,blue)+rect(26,41,68,2,'#a7e7db')+
        '<path d="M59 40Q56 8 38 26M61 40Q64 8 82 26M60 38V5" fill="none" stroke="#f8fff0" stroke-width="3"/>'+
        rect(47,30,26,4,'#99714a')+rect(56,34,8,8,wall);
      break;
    case 'venue':
      a+=rect(15,7,3,40,dark)+rect(100,7,3,40,dark)+rect(14,8,89,2,dark)+
        series(9,i=>rect(18+i*10,10,4,5,[tile,'#ffe165','#328284'][i%3]))+rect(22,39,77,7,'#894832')+
        rect(36,18,47,15,'#7a356b')+pixelSign('露天舞会',60,29,'#ffe895',9)+series(2,i=>rect(24+i*60,25,10,14,dark));
      break;
    case 'market':
      a+=series(3,i=>rect(8+i*36,25,31,22,'#b67347')+rect(12+i*36,29,23,10,dark)+
        series(6,j=>rect(9+i*36+j*5,19,5,10,j%2?cream:tone)+rect(10+i*36+j*5,36,4,4,[tile,'#bec656','#f7ad3b'][i])))+
        rect(40,7,39,12,'#aa3826')+pixelSign('集 贸 市 场',60,16);
      break;
    case 'hotel':
      a+=towerArt(16,13,86,34,wall,tile,10,3)+rect(32,35,44,4,tile)+rect(45,38,18,9,dark)+
        rect(77,2,13,39,'#902d2d')+series(3,i=>pixelSign('招待所'[i],83,13+i*11,cream,9));
      break;
    case 'exhibition':
      a+=rect(15,16,90,31,wall)+rect(12,13,96,5,tone)+rect(30,8,60,5,tone)+rect(49,4,22,5,tone)+
        rect(20,26,80,18,blue)+series(8,i=>rect(21+i*11,26,3,20,cream))+pixelSign('城 南 展 览 馆',60,25,'#aa3825');
      break;
  }
  return a+tree(9,47)+tree(112,48);
}
const SCENES=Object.fromEntries(Object.keys(BUILDINGS).map(id=>[id,pixelSVG(120,52,buildingScene(id),'block-scene')]));
// 校址迁走后，施工图保留地块轮廓，避免地图上只剩一行文字。
const CONSTRUCTION_SCENE=pixelSVG(120,52,
  rect(0,42,120,10,'#ad8e64')+rect(13,43,44,3,'#79583d')+
  rect(53,13,5,31,'#684735')+rect(21,11,74,4,'#d9a245')+
  rect(21,8,5,3,'#af5a2b')+rect(83,15,1,15,'#493427')+
  rect(78,29,10,3,'#493427')+rect(67,26,12,18,'#ad744b')+
  series(4,i=>rect(15+25*i,33,3,16,'#704a36')+rect(15+25*i,35,19,6,'#eab64c')+
    artPath('M'+(19+25*i)+' 35h5l-4 6h-5Z','#7d523b')),
  'block-scene');
// 窗内可用 45 × 19 像素。门面、招租清单共用柜台陈列，开店后一眼能看出行当。
function displayWindow(b){
  const ink='#372f31',cream='#fff1ba',blue='#25566c',red='#bd402c',jade='#21665b',
    white='#fff9de',gold='#edb044',trim='#966043',t=b.color;
  const circle=(x,y,r,fill,stroke='none',width=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const line=(d,c=ink,w=2)=>`<path fill="none" stroke="${c}" stroke-width="${w}" d="${d}"/>`;
  const path=(d,c)=>`<path fill="${c}" d="${d}"/>`;
  const wheels=series(2,i=>circle(10+i*24,12,6,'none',ink,2)+circle(10+i*24,12,1,ink));
  const shades=[t,red,cream,jade,gold,blue];
  const rows=series(2,j=>series(6,i=>rect(2+7*i,2+9*j,5,7,shades[(i+2*j)%6]))+rect(0,9+9*j,45,1,ink));
  const steam=line('M13 6v-4M21 5V0M29 6V2',white);
  const bowl=path('M5 7h33l-6 9H12z',cream)+rect(14,16,16,2,red)+rect(8,10,27,2,red);
  const cassette=rect(6,2,33,15,ink)+rect(9,4,27,8,cream)+rect(11,6,23,4,red)+
    series(2,i=>circle(15+14*i,8,3,ink)+circle(15+14*i,8,1,white))+rect(16,14,13,2,trim);
  const tv=rect(6,4,33,15,ink)+rect(8,6,23,11,blue)+rect(10,7,10,2,'#71acbd')+
    rect(33,6,4,3,cream)+rect(33,11,4,3,red)+line('M15 0l5 4 7-4',ink,1);
  switch(b.id){
    case 'clock': return circle(12,9,7,cream)+line('M12 4v5l4 2',red)+rect(24,3,16,14,ink)+rect(26,5,12,8,blue)+rect(34,13,5,2,red);
    case 'parcelshop': return series(3,i=>rect(2+i*14,4+i%2*3,12,11,gold)+rect(6+i*14,4+i%2*3,3,11,cream))+line('M1 17H43',ink,2);
    case 'uniform': return path('M3 8l7-5 7 5-2 4v6H5v-6z',jade)+path('M24 8l7-5 9 5-2 4v6H26v-6z',trim)+rect(11,9,3,2,cream)+rect(32,9,4,2,gold);
    case 'seafood': return path('M2 14q15-18 27 0l9-5v10l-9-4q-12 7-27-1z',blue)+circle(9,12,1,white)+steam;
    case 'copyfax': return rect(4,8,35,9,ink)+rect(8,2,24,8,white)+rect(12,4,15,1,blue)+rect(13,13,19,6,cream)+rect(34,10,3,2,red);
    case 'xiaomaibu': // 玻璃汽水瓶，押两角钱
      return series(5,i=>rect(3+8*i,6,6,12,[red,jade,gold,blue,red][i])+rect(4+8*i,2,4,4,ink)+
        rect(4+8*i,4,2,6,cream)+rect(3+8*i,11,6,4,white))+rect(0,17,45,2,trim);
    case 'wenjudian':
      return series(4,i=>rect(2+i*5,5,4,10,shades[i])+path('M'+(2+i*5)+' 5l2-4 2 4z',cream))+
        rect(1,11,20,7,red)+rect(25,3,17,15,t)+rect(28,3,13,14,cream)+rect(30,6,9,3,red)+rect(30,12,9,1,blue);
    case 'baokanting':
      return series(3,i=>rect(1+15*i,2,13,16,i===1?cream:white)+rect(2+15*i,3,11,3,red)+
        rect(3+15*i,8,5,5,[jade,t,trim][i])+series(3,j=>rect(9+15*i,8+2*j,4,1,ink))+rect(3+15*i,15,10,1,ink));
    case 'zaodiantan':
      return steam+series(2,i=>rect(4+i*19,8,18,10,trim)+rect(5+i*19,9,16,3,gold)+rect(5+i*19,14,16,2,gold)+
        series(2,j=>circle(9+i*19+j*7,6,3,white)))+rect(0,17,45,2,ink);
    case 'zahuo': return rows+rect(16,3,12,14,cream)+rect(19,0,6,5,red)+rect(16,8,12,5,t);
    case 'xiuxiu':
      return circle(13,9,9,ink)+circle(13,9,7,white)+line('M13 4v5l5 2',red)+
        path('M25 8h8l3 5 7 2v3H25z',trim)+rect(25,17,18,2,ink);
    case 'xiuche':
      return wheels+line('M10 12l7-9h13l-9 9H10M21 12l-5-11M34 12L29 1h6M13 2h8',jade,2)+rect(0,4,11,2,trim);
    case 'lifadian':
      return rect(8,0,10,19,blue)+series(3,i=>path('M8 '+(3+i*6)+'l10-3v4L8 '+(7+i*6)+'z',i===1?red:white))+
        circle(27,14,3,'none',ink,2)+circle(36,14,3,'none',ink,2)+line('M27 12L38 2M36 12L25 2');
    case 'caifeng':
      return rect(4,15,37,3,trim)+rect(10,3,24,5,ink)+rect(26,7,8,8,ink)+circle(34,7,5,ink)+
        circle(34,7,3,gold)+rect(11,7,2,7,ink)+rect(17,0,5,3,red)+rect(5,13,15,3,cream);
    case 'wujin':
      return line('M7 17l12-12M27 2v15M37 17V4',ink,4)+rect(14,1,9,6,cream)+rect(24,8,6,9,red)+rect(32,2,11,5,blue);
    case 'lengyin':
      return series(3,i=>rect(8+13*i,12,2,7,trim)+rect(4+13*i,3,10,11,[red,cream,blue][i])+
        rect(6+13*i,1,6,3,[red,cream,blue][i])+rect(6+13*i,4,2,8,white));
    case 'liangyou':
      return series(2,i=>path('M'+(4+i*15)+' 18v-9l3-4-2-4h10l-2 4 3 4v9z',cream)+rect(7+i*15,4,6,2,red)+rect(8+i*15,8,4,7,trim))+
        rect(35,5,8,13,gold)+rect(37,2,4,3,red)+rect(35,9,8,5,red);
    case 'taiqui':
      return rect(1,1,43,17,ink)+rect(3,3,39,13,jade)+circle(11,10,3,white)+line('M2 6l7 3',gold,1)+
        series(3,i=>series(i+1,j=>circle(24+i*5,9+5*j-2*i,2,[gold,red,white][(i+j)%3])));
    case 'luxiang': return tv+path('M17 8l7 4-7 4z',cream);
    case 'jieji':
      return series(2,i=>rect(5+i*20,0,15,19,ink)+rect(6+i*20,1,13,3,[red,blue][i])+
        rect(7+i*20,5,11,7,'#245453')+rect(9+i*20,6,4,3,gold)+rect(4+i*20,13,17,3,trim)+circle(16+i*20,12,2,red));
    case 'dapaidang':
      return line('M4 15h37M8 18v-3M37 18v-3')+series(5,i=>rect(9+i*6,1,1,14,trim)+
        series(3,j=>rect(7+i*6,3+j*4,5,3,shades[(i+j)%3])))+rect(4,15,37,2,red);
    case 'xiaochaoshi':return rows+path('M4 9h5l3 6h16l3-8h-21',ink)+circle(14,17,2,ink)+circle(26,17,2,ink);
    case 'zhensuo':
      return rect(10,0,25,19,white)+rect(20,2,5,15,red)+rect(15,7,15,5,red);
    case 'yinxiangdian':
      return rect(3,1,13,17,ink)+rect(29,1,13,17,ink)+series(2,i=>circle(9+i*26,11,5,trim)+circle(9+i*26,11,3,ink)+rect(8+i*26,3,3,2,white))+
        circle(22,10,8,cream,ink)+circle(22,10,3,t);
    case 'jiadianweixiu':return tv+series(6,i=>rect(9+3*i,7,3,8,shades[i]));
    case 'mianbaofang':
      return series(2,i=>rect(0,9+9*i,45,1,ink)+series(3,j=>circle(7+15*j,5+9*i,4,gold)+circle(10+15*j,5+9*i,4,trim)+rect(4+15*j,3+9*i,8,4,cream)));
    case 'lvguang':
      return line('M3 2v16M42 8v10M3 14h39')+rect(5,5,11,5,white)+rect(16,4,25,9,t)+rect(5,10,11,3,cream);
    case 'pifabu':
      return series(3,i=>rect(1+i*15,9,13,10,trim)+rect(6+i*15,9,3,8,cream))+rect(11,0,21,9,gold)+rect(19,0,4,9,trim);
    case 'dajiudian':
      return rect(1,2,43,16,t)+series(5,i=>pixelSign('★',6+8*i,13,cream,8));
    case 'baihuo':
      return series(3,i=>rect(5+14*i,3,7,9,ink)+rect(7+14*i,5,3,6,cream)+rect(2+14*i,7,13,12,[red,cream,t][i]));
    case 'yingcheng':
      return rect(1,0,43,19,ink)+series(9,i=>rect(3+i*5,1,2,2,white)+rect(3+i*5,16,2,2,white))+
        series(3,i=>rect(3+i*14,4,11,11,shades[i]))+path('M19 5l7 5-7 4z',white);
    case 'dafandian':
      return series(2,i=>rect(12+20*i,0,2,19,red)+circle(13+20*i,9,8,red)+rect(9+20*i,2,8,2,gold)+rect(9+20*i,14,8,2,gold)+pixelSign('福',13+20*i,12,cream,8));
    case 'douhua':return bowl+rect(9,6,26,4,white)+series(4,i=>rect(13+5*i,5+i%2,3,2,trim))+line('M30 6l9-5',ink);
    case 'photo':
      return rect(5,4,35,14,ink)+rect(7,5,31,4,cream)+rect(16,1,12,4,ink)+rect(32,2,5,2,red)+
        circle(22,10,8,ink)+circle(22,10,6,blue,cream)+circle(20,8,2,white);
    case 'tape':return cassette;
    case 'pager':
      return rect(4,2,37,16,ink)+rect(7,4,31,8,'#bbd473')+pixelSign('BP 928',22,11,ink,7)+
        series(3,i=>rect(10+i*9,14,5,2,[red,gold,blue][i]));
    case 'print':
      return rect(11,0,23,9,white)+series(3,i=>rect(14,1+2*i,17,1,blue))+rect(4,7,37,10,trim)+rect(4,7,37,3,cream)+
        rect(9,12,27,3,ink)+rect(11,14,23,5,white)+rect(36,8,3,2,jade);
    case 'noodle':return steam+bowl+line('M27 8L38 1M30 9L42 3',ink,1)+series(4,i=>rect(15+4*i,6,3,2,trim));
    case 'skate':
      return path('M10 1h12l2 6 10 3v3H10z',white)+rect(9,12,27,3,blue)+series(4,i=>circle(12+7*i,17,2,red))+rect(10,3,12,2,red);
    case 'karaoke':
      return rect(1,1,43,17,'#562447')+series(7,i=>rect(4+6*i,2,3,3,shades[i%6]))+pixelSign('K T V',23,15,white,10);
    case 'wedding':
      return path('M16 1l6 3 6-3-2 7 9 10H9l9-10z',white)+rect(17,7,10,2,red)+circle(22,8,2,t)+circle(8,4,3,red)+circle(37,5,3,red);
    case 'pc':
      return rect(5,0,25,15,cream)+rect(7,2,21,11,blue)+rect(9,4,8,2,'#b2e27d')+rect(3,16,29,3,trim)+
        rect(33,0,9,19,white)+rect(34,4,7,2,ink)+rect(36,12,2,2,red);
    case 'furniture':return rect(6,3,33,12,t)+rect(8,4,13,8,gold)+rect(23,4,14,8,gold)+rect(4,12,37,5,trim)+
      series(2,i=>rect(2+i*34,8,7,9,red)+rect(5+i*34,17,2,2,ink));
    case 'tea':
      return steam+path('M4 7h28l-5 10H10z',jade)+line('M32 8h6v5h-9',jade)+rect(6,6,24,2,cream)+rect(4,17,28,2,ink);
    case 'netbar':
      return series(2,i=>rect(2+22*i,1,19,14,cream)+rect(4+22*i,3,15,10,blue)+pixelSign('@',11+22*i,11,white,8)+rect(1+22*i,16,21,3,ink));
    case 'travel':
      return rect(9,1,2,18,ink)+path('M11 0l21 4-21 6z',red)+rect(22,11,20,8,trim)+rect(27,9,10,2,ink)+rect(31,12,3,6,cream);
    case 'music':
      return path('M0 0h17L7 11l5 8H0zM45 0H28l10 11-5 8h12z',red)+line('M19 13V5l10-2v9')+circle(17,13,3,ink)+circle(27,12,3,ink);
    case 'mobile':
      return series(3,i=>rect(5+14*i,0,2,8,ink)+rect(4+14*i,4,10,15,[ink,blue,trim][i])+
        rect(6+14*i,6,6,4,'#bad892')+series(3,j=>rect(6+14*i,11+2*j,6,1,cream)));
    case 'expo':
      return series(3,i=>rect(2+14*i,1,12,16,[red,t,jade][i])+rect(4+14*i,3,8,3,white)+rect(6+14*i,9,4,10,cream));
    case 'tower':
      return rect(1,0,43,19,blue)+pixelSign('2000',22,14,gold,13)+rect(3,16,39,1,white);
  }
  return rows;
}
const DISPLAYS=Object.fromEntries(Object.values(BIZ).map(b=>[b.id,displayWindow(b)]));

function storefront(shop,style=storeStyle(shop),day=state.day){
  const b=bizOf(shop), t=b.color;
  const dark='#413330', cream='#ffefbc', rank=craftRank(shop);
  const f=FACADES[style],windowColor=rank>=3?'#ffdc75':style==='glass'?'#75ccde':'#9fbdb2';
  let art=rect(0,0,100,40,f.wall)+rect(0,37,100,3,'#ad8964')+shopCanopy(style,t,rank)+rect(6,10,49,23,dark)+
    rect(8,12,45,19,windowColor)+rect(60,9,24,28,dark)+rect(62,11,20,26,style==='original'?'#826448':f.trim)+rect(64,12,16,14,windowColor)+
    rect(77,28,3,2,cream)+rect(88,13,7,18,'#ad3c28')+pixelSign('开',91.5,20,cream,6)+pixelSign('张',91.5,27,cream,6);
  art+='<g transform="translate(8 12)">'+DISPLAYS[b.id]+'</g>';
  art+=frontDetails(shop,style)+shopEraArt(day);
  const month=getDate(day).month;
  if(month===1 || month===2){
    art+=rect(87,11,10,20,'#b03422')+rect(92,6,1,6,'#77402c')+
      '<ellipse cx="92" cy="19" rx="7" ry="8" fill="#ce3724"/>'+rect(88,11,8,2,'#ffdc64')+
      rect(89,26,6,3,'#ffcd49')+pixelSign('福',92,23,'#ffdd71',8)+rect(91,29,2,6,'#ce3724');
  }
  return pixelSVG(100,40,art,'shop-scene');
}

function portrait(id){
  const {look,color}=PEOPLE[id]||ROGUES[id];
  const dark='#3b2a28',light='#ffd59f',hair=look==='granny'?'#b8aea7':dark;
  const long=['granny','bun','bob','headset','sailor'].includes(look);
  let p=rect(0,0,32,32,color)+rect(0,21,32,11,'#24181433')+
    rect(6,6,20,long?20:11,hair)+rect(9,3,14,6,hair)+rect(9,8,14,15,light)+rect(7,14,18,5,light)+
    rect(11,21,10,4,light)+rect(13,24,6,6,'#ecab76')+rect(9,8,5,3,hair)+rect(10,10,2,2,hair)+
    rect(11,13,3,1,dark)+rect(18,13,3,1,dark)+rect(12,15,2,2,dark)+rect(18,15,2,2,dark)+
    rect(15,18,2,1,'#d48c62')+rect(14,20,4,1,'#a14939')+rect(4,29,24,3,dark)+rect(8,26,16,6,'#f1dcba')+
    rect(5,28,8,4,color)+rect(19,28,8,4,color);
  if(['glasses','spectacles','granny','camera'].includes(look)) p+='<path fill="none" stroke="#322d29" d="M10 14h5v4h-5zM17 14h5v4h-5zM15 15h2"/>';
  if(['cap','train','sailor','flat'].includes(look)) p+=rect(6,4,20,5,look==='sailor'?'#fff6d5':color)+rect(8,8,16,3,dark)+rect(14,5,4,3,'#ffc857');
  if(look==='shades') p+=rect(9,12,14,2,dark)+rect(10,13,5,4,'#1c1a20')+rect(17,13,5,4,'#1c1a20')+rect(11,14,2,1,'#6d7486')+rect(18,14,2,1,'#6d7486')+rect(12,25,8,1,'#f2c04a')+rect(11,24,1,1,'#f2c04a')+rect(20,24,1,1,'#f2c04a')+rect(15,26,2,2,'#f2c04a');
  if(look==='headset') p+=rect(4,12,4,8,'#252e41')+rect(24,12,4,8,'#252e41')+rect(8,2,16,2,'#c8c6c6')+rect(22,19,3,3,dark)+rect(18,21,5,2,dark);
  if(look==='bun') p+=rect(12,1,8,4,hair)+rect(12,3,8,1,'#ef9c48');
  if(look==='bob') p+=rect(8,7,16,4,dark)+rect(17,9,5,3,dark);
  if(look==='tie') p+=rect(14,26,4,6,'#91302b')+rect(13,19,6,2,dark);
  if(look==='camera') p+=rect(11,27,10,5,dark)+rect(14,28,4,4,'#829596')+rect(15,29,2,2,dark);
  return pixelSVG(32,32,p,'portrait');
}

function streetPanorama(){
  const sky=rect(0,0,384,112,'#e7ae60')+rect(0,0,384,29,'#de8050')+rect(0,29,384,20,'#e39758')+
    '<circle cx="303" cy="39" r="28" fill="#ffed9a"/><path fill="#f5c97a" d="M12 20h28v-5h26v7h20v4H12zM185 13h18V9h31v5h15v3h-64z"/>'+
    series(18,i=>rect(23*i,26+i*13%30,22,55,'#ac7460'));
  const shops=['小卖部','录像厅','打字复印','照相馆','音像店'];
  let city=towerArt(6,33,38,43,'#cb8a62','#764639',4,4)+towerArt(47,43,37,38,'#ffdd96','#94522d',4,3)+
    towerArt(107,22,44,54,'#a3adb0','#40596a',5,5)+towerArt(153,30,32,48,'#ebbf88','#824632',3,4)+
    towerArt(238,36,34,47,'#8dadae','#456677',3,4)+towerArt(324,48,53,34,'#eab277','#813d2d',5,3);
  city+=series(5,i=>{
    const x=i*57+14, c=['#b5392c','#285569','#426748','#94432c','#254e5e'][i];
    return rect(x,52,56,37,'#f3c581')+rect(x,53,55,13,c)+pixelSign(shops[i],x+27,63,'#ffecac',9)+
      rect(x+4,70,29,17,'#513f34')+rect(x+36,69,15,19,'#306364')+
      series(4,j=>rect(x+6+j*7,73,5,10,j%2?'#f4c979':'#abcebb'))+
      series(8,j=>rect(x+j*7,66,7,5,j%2?'#fff3cb':c));
  });
  city+=rect(0,88,384,24,'#6f5545')+rect(0,88,384,4,'#f1ca8d')+series(12,i=>rect(i*34,103,16,2,'#dbc386'))+
    tree(6,92)+tree(126,92)+tree(299,89)+tree(372,90)+coach(303,78)+
    '<path stroke="#403132" fill="none" d="M0 11Q120 48 218 18Q304 45 384 22M0 14Q105 55 218 21Q324 52 384 26"/>'+
    rect(216,10,4,84,'#473530')+rect(208,15,20,3,'#473530')+rect(219,39,13,18,'#c0402e')+pixelSign('公',225,46)+pixelSign('话',225,54);
  return pixelSVG(384,112,sky+city,'panorama');
}
// 城市总图：干道照各街的出口牌连线，江在南，铁路从东北穿城。
function cityPlan(){
  const W=480,H=340,at=([x,y])=>[Math.round(x*W/100),Math.round(y*H/100)+4];
  const bend=(p,q)=>{ const [x,y]=at(p),[u,v]=at(q);return `M${x} ${y}H${Math.round((x+u)/2)}V${v}H${u}`; };
  const links=STREET_IDS.flatMap(id=>STREET_PLANS[id].exits.filter(([to])=>STREET_IDS.indexOf(to)>STREET_IDS.indexOf(id)).map(([to])=>bend(CITY_PINS[id],CITY_PINS[to]))).join('');
  const lanes=bend(REGION_PINS.north,CITY_PINS.mill)+bend(CITY_PINS.wharf,REGION_PINS.east)+bend(CITY_PINS.station,REGION_PINS.zone)+bend(CITY_PINS.academy,REGION_PINS.cbd)+bend(REGION_PINS.east,REGION_PINS.lake)+bend(REGION_PINS.east,REGION_PINS.port);
  const patch=(x,y,w,h,c,d)=>rect(x,y,w,h,c)+series(Math.floor(w/8),i=>rect(x+2+i*8,y+2,3,h-4,d));
  const map=rect(0,0,W,H,'#cfcb8b')+
    series(8,y=>series(12,x=>rect(8+x*29,62+y*25,25,21,(x+3*y)%4?'#ded7a3':'#b3bf7e')))+
    patch(8,6,70,22,'#8fa552','#6f8c43')+patch(124,8,78,20,'#b4a950','#cdbb5f')+patch(10,32,52,18,'#a08250','#8a6c40')+patch(130,32,64,16,'#7f9c4c','#648840')+
    series(9,i=>rect(366+i%3*38,96+Math.floor(i/3)*54,32,44,'#c9bd97')+rect(371+i%3*38,112+Math.floor(i/3)*54,22,13,['#c98a6a','#dccfae','#cfd8d8'][i%3])+rect(371+i%3*38,109+Math.floor(i/3)*54,22,3,['#a83a2e','#b5762b','#2f5f8f'][i%3])+rect(395+i%3*38,102+Math.floor(i/3)*54,3,23,'#a0573d'))+
    '<path d="M-4 278Q120 258 230 276T484 264" stroke="#5f9ea6" stroke-width="30" fill="none"/>'+
    '<path d="M-4 276Q120 256 230 274T484 262" stroke="#bee2cb" stroke-width="2" stroke-dasharray="14 8" fill="none"/>'+
    rect(14,300,76,30,'#5c9ba2')+rect(20,306,40,2,'#d4f1ea')+patch(110,300,60,30,'#94975f','#7f8f4f')+patch(268,304,86,26,'#b4a950','#cdbb5f')+series(6,i=>rect(332+i*20,300+i%2*14,17,9,['#c4452f','#3a69a0','#e0ac34'][i%3]))+
    '<path d="M210 -4Q300 62 484 62" stroke="#544439" stroke-width="6" fill="none"/><path d="M210 -4Q300 62 484 62" stroke="#e1ce9e" stroke-width="3" stroke-dasharray="3 2" fill="none"/>'+
    series(6,i=>rect(374+i*17,8+i%3*7,11,40-i%3*7,['#8fb0ba','#dccfae'][i%2])+series(3,j=>rect(376+i*17,14+i%3*7+j*8,7,3,'#466a78')))+
    '<path d="'+lanes+'" stroke="#a78f60" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="'+lanes+'" stroke="#ead9ad" stroke-width="4" fill="none" stroke-linejoin="round"/>'+
    '<path d="'+links+'" stroke="#b79f6d" stroke-width="10" fill="none" stroke-linejoin="round"/>'+
    '<path d="'+links+'" stroke="#fff0cc" stroke-width="7" fill="none" stroke-linejoin="round"/>'+
    [[112,24],[222,40],[28,150],[118,132],[246,140],[340,176],[118,210],[238,224],[346,92],[352,320],[180,322],[250,28]].map(p=>tree(...p)).join('');
  return pixelSVG(W,H,map,'town-plan');
}
