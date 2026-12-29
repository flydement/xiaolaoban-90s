'use strict';

/* 年代挑战在当年开放，错过后可补办。每次盖章只写日期，不用再次检查已交付的店铺。 */
const MEMORIES = {
  1992:['第一张进货票','在梧桐街经营两间铺子',()=>streetShops('wutong').length>=2,
    '一角钱一沓的复写纸，第一张抬头写着你的名字。墨水渗到了下一页，连那天的手印都还在。'],
  1993:['黑色 BP 机','开一家传呼台，或完成三封街坊传呼',()=>ownsBiz('pager')||finishedLetters()>=3,
    '“您好，这里是城南寻呼台。”别在皮带上的小黑盒刚响，就有人给你指路边的公用电话。'],
  1994:['空白磁带','任一家店把怀旧路线升至 3 级（如卡带铺的「随身听」）',()=>state.shops.some(s=>hasMode(s,'retro')>=3),
    '录音键和播放键得一起按。A 面的第一首歌前面，永远留着半句电台报时。'],
  1995:['公园月票','任一家店把周末路线升至 3 级（如台球室的「周末擂台」）',()=>state.shops.some(s=>hasMode(s,'weekend')>=3),
    '厂门口贴了新通知。这回周六也不用上班了，桥上的人把小孩举过肩膀看喷泉。'],
  1996:['三寸半软盘','经营设备至少 2 级的电脑行或打字复印店',()=>state.shops.some(s=>['pc','print'].includes(s.bizId)&&s.equip>=2),
    '标签上写着“重要文件”，只有 1.44 MB 的小方片，装下了第一本电子账。'],
  1997:['彩色灯球','同时经营一家歌舞厅和一家照相馆或婚纱影楼',()=>ownsBiz('karaoke')&&(ownsBiz('photo')||ownsBiz('wedding')),
    '舞厅的镜球转一圈，墙上的光点就跑一圈。相机快门按下，那些光也停在了胶片里。'],
  1998:['拨号上网卡','开一家小网吧，聘用一位技术员',()=>state.shops.some(s=>s.bizId==='netbar' && staffInfo(s).specialOk),
    '拨号声停了，屏幕上跳出一封新邮件。有人高兴得忘了告诉家里，电话线还占着。'],
  1999:['银色 VCD 碟','录像厅或音像店走数码路线，至少 3 级',()=>state.shops.some(s=>kinIn(['luxiang','yinxiangdian'],s.bizId)&&hasMode(s,'digital')>=3),
    '摁下出仓键，碟片慢慢滑出来。封套角上还贴着当年录像带出租的押金条。'],
  2000:['千禧纪念币','点亮世纪广场，六种行业都有在营业的铺子',()=>state.monument===3 && new Set(state.shops.map(s=>bizOf(s).sector)).size===Object.keys(SECTORS).length,
    '广场上挤满倒数的人。你把纪念币竖在柜台上，转了好久，停下时已经是下一年。']
};
function ownsBiz(id){ return state.shops.some(s=>s.bizId===id||bizOf(s).from===id); }
function finishedLetters(){ return STORY_KEYS.filter(k=>state.mail[k]?.status==='done').length; }
function stampStatus(year){
  const [, ,test]=MEMORIES[year];
  if(Object.hasOwn(state.stamps,year)) return '已盖章';
  if(Number(year)>getDate(state.day).year) return '未到年';
  return test()?'可盖章':'进行中';
}
function stampYear(year){
  if(!Object.hasOwn(MEMORIES,year)||stampStatus(year)!=='可盖章') return false;
  state.stamps[year]=state.day;
  logEvent('年代',year+'年「'+MEMORIES[year][0]+'」已收录，所有营业街知名度 +5。');
  return true;
}
function propSVG(year){
  const d='#382f2a',w='#ffefc7',g='#93b782',r='#b2452e',u='#40647a';
  let p='';
  switch(+year){
    case 1992:case 1995:
      p=rect(7,6,46,29,d)+rect(9,8,42,25,year==1992?w:'#b4d6bd')+rect(12,18,36,1,r)+
        pixelSign(year==1992?'进 货 单':'公 园 月 票',30,16,r,6)+rect(13,22,17,2,d)+rect(13,27,12,1,d)+
        rect(37,21,9,9,r)+rect(39,23,5,5,w);
      break;
    case 1993:
      p=rect(8,8,44,25,d)+rect(11,11,37,13,g)+pixelSign('BP  928',30,21,d,8)+rect(16,27,7,3,w)+rect(27,27,7,3,r)+rect(38,27,7,3,u);break;
    case 1994:
      p=rect(6,7,48,29,d)+rect(8,9,44,20,'#efb24f')+rect(10,11,40,5,w)+rect(13,18,34,9,d)+
        rect(16,20,5,5,w)+rect(39,20,5,5,w)+rect(22,20,16,5,'#80563a')+rect(20,31,20,3,'#b67149');break;
    case 1996:
      p=rect(14,4,32,32,'#203956')+rect(21,4,17,12,'#acb4ad')+rect(31,5,4,9,d)+rect(18,20,24,16,w)+rect(18,20,24,4,r)+rect(21,27,17,1,u)+rect(21,31,15,1,u);break;
    case 1997:
      p=rect(29,0,2,6,d)+'<circle cx="30" cy="21" r="16" fill="#553858"/>'+
        series(5,i=>series(5,j=>Math.abs(i-2)+Math.abs(j-2)>3?'':rect(16+6*i,7+6*j,5,5,[w,'#ffb094','#e9b53f','#76c6ba','#bc85bc'][(i+j)%5])));break;
    case 1998:
      p=rect(7,6,46,28,u)+rect(10,9,40,4,w)+rect(11,17,9,8,'#e8be61')+pixelSign('上网卡',35,24,w,7)+rect(10,29,29,2,g);break;
    case 1999:case 2000:
      p=`<circle cx="30" cy="20" r="17" fill="${d}"/><circle cx="30" cy="20" r="15" fill="${year==1999?'#aecbc8':'#e6aa46'}"/>`+
        (year==1999?'<path d="M30 20L17 13L24 6Z" fill="#fff5ba"/><path d="M30 20L42 28L36 33Z" fill="#e795a4"/><circle cx="30" cy="20" r="4" fill="#fff4d7" stroke="#433a3b"/>':pixelSign('2000',30,23,r,9));break;
  }
  return pixelSVG(60,40,p,'prop-art');
}
function openYear(y){
  const [name,goal,,story]=MEMORIES[y];
  const status=stampStatus(y);
  openModal(panelHead(y+' · '+name,YEARS[y][0])+
    `<div class="era-detail">${propSVG(y)}
      <div><p>${story}</p><b>${goal}</b><p>${status==='已盖章'?'于 '+getDate(state.stamps[y]).str+' 盖章留念。':'从 '+y+' 年起可随时完成，盖章后每条营业街永久增加 5 点知名度。'}</p></div></div>
      <div class="modal-actions"><button class="btn green" data-action="stamp" data-year="${y}" ${status!=='可盖章'?'disabled':''}>${status}</button>
      <button class="btn cream" data-action="album">返回纪念册</button><button class="btn teal" data-action="paper">翻阅晚报</button></div>`);
}

// 三类广告只在选定街道生效。用同一套日历与进货模型估算收益。
const PROGRAMS=[
  {name:'早班车',dial:'FM 88.3',host:'小周',sectors:['eat','retail'],line:'车灯还亮着，巷口的油条已经出锅。',lift:.21,notes:[392,523,659,784,659,0,587,523,392,440,494,523]},
  {name:'午间热线',dial:'AM 738',host:'大勇',sectors:['trade','tech'],line:'表停了、电话没声了？打给街边的老师傅。',lift:.25,notes:[330,392,494,587,523,494,440,0,494,440,392,330]},
  {name:'今夜点歌台',dial:'FM 96.8',host:'晓燕',sectors:['play','service'],line:'把这首歌，送给末班车上还没回家的人。',lift:.24,notes:[294,370,440,494,554,0,494,440,370,330,370,294]}
];
function radioPlan(id,index){
  const program=PROGRAMS[index];
  const affected=streetShops(id).filter(s=>program.sectors.includes(bizOf(s).sector));
  const cost=round50((500+STREETS[id].level*150+affected.length*85)*(1-favorRate('radio',15,10)/100));
  let margin=0;
  for(const shop of affected){
    const ctx=quoteContext(shop),rate=stockRate(shop,ctx.network);
    for(let i=0;i<14;i++){
      const d=state.day+i,r=dayQuote(shop,d,ctx).daily;
      const after=dayQuote(shop,d,ctx,1+program.lift).daily;
      margin+=after-r-Math.round(after*rate)+Math.round(r*rate);
    }
  }
  return {program,cost,count:affected.length,net:margin-cost};
}
function buyRadio(id,index){
  if(!PROGRAMS[index] || !state.streets[id] || state.radioUntil>state.day) return false;
  const p=radioPlan(id,index);
  if(state.cash<p.cost || p.count===0) return false;
  state.cash-=p.cost;
  state.radioUntil=state.day+30;
  const biz=p.program.sectors.flatMap(k=>SECTORS[k].shops);
  const label='电台 · '+p.program.name+' · '+STREETS[id].name+' +'+Math.round(p.program.lift*100)+'%';
  state.effects.push({street:id,label,biz,mult:1+p.program.lift,untilDay:state.day+14});
  logEvent('电台',label+'，花费 '+money(p.cost)+'，投放 14 天。');
  return true;
}
function openRadio(index=0){
  const id=activeStreet(),p=radioPlan(id,index),r=p.program;
  const left=Math.max(0,state.radioUntil-state.day);
  const stationNames=PROGRAMS.map((s,i)=>`<button class="tab ${i===index?'active':''}" data-action="radio" data-index="${i}">${s.dial}</button>`).join('');
  const onAir=activeEffects().find(e=>e.label.startsWith('电台 · '));
  openModal(panelHead('城南广播电台',STREETS[id].name+' · 资金 '+money(state.cash))+
    `<div class="stereo">
      <i class="speaker"></i>
      <div class="dial"><b>${r.dial}</b><span class="tuner"><i style="left:${[19,52,84][index]}%"></i></span>
      <span>◀　STEREO　▶</span></div>
      <i class="speaker"></i>
    </div><div class="tabs shop-tabs">${stationNames}</div>
    <div class="radio-line"><div><b>${r.host} · ${r.name}</b><p>“${r.line}”</p></div>
      <button class="btn cream" data-action="listen" data-index="${index}">▶ 试听片头</button></div>
    ${onAir?`<div class="effect-item">${onAir.label}　还剩 ${onAir.untilDay-state.day} 天</div>`:''}
    <div class="info-banner">在${STREETS[id].name}为${r.sectors.map(k=>SECTORS[k].name).join('、')}打广告，14 天流水 +${Math.round(r.lift*100)}%。当前覆盖 ${p.count} 家店。
      扣掉进货与广告费，预计净收益 <b>${signed(p.net)}</b>。</div>
    <div class="modal-actions"><button class="btn green" data-action="advertise" data-index="${index}"
      ${left||!p.count||state.cash<p.cost?'disabled':''}>${left?left+' 天后可再投放':!p.count?'本街暂无匹配店铺':state.cash<p.cost?'资金不足':'投放广告 '+money(p.cost)}</button>
      <span class="muted">全城每 30 天可投一次，主持人晓燕好感 50 以上可享折扣。</span></div>`);
}
