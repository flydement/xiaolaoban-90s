'use strict';

/* 夜场经营：节目、班底、分成、保安、名头，和茶楼二楼的骰局。
   演员都是成年人，进门查身份证。文字写生意和人，不写露骨内容。 */
const SHOWS=[
  ['霓虹歌舞',26,6,'老歌、伦巴和魔术，穿得整齐，卖的是热闹。'],
  ['脱衣舞',42,11,'过了十二点才上，灯光压得很低，台下不许拍照。'],
  ['贵宾专场',60,18,'只开六张桌子，一晚一张帖子，来的都是不留名的人。']
];
const SHARES=[['三成',20,-9],['四六',34,2],['对半',48,9]];
const GUARDS=[['不请',0,1],['两位',.25,.5],['一队',.7,.2]];
const CAST_MAX=4, CAST_BIG=6, CAST_TOP=8;
function castMax(shop){ return {nightclub:CAST_BIG,revue:CAST_TOP}[shop.bizId]||CAST_MAX; }
// 身价 = 对流水的加成。心愿成了，人就离开这一行，或换个身份留下。
const TROUPE={
  hong:['阿红',29,'领舞',9,'从前是挡车工，鞋底永远擦得很干净。','想盘下一间裁缝铺','阿红的裁缝铺开在省城，第一件衣服是给你做的。'],
  lily:['丽丽',26,'脱衣舞',10,'台下话很少，台上灯一亮就像换了个人。','想把夜大念完，考会计证','丽丽考下了会计证，后来你的账是她查的，一分都没饶你。'],
  mei:['梅姐',38,'主持',7,'能让最难缠的客人自己把酒杯放下。','想带姐妹们办个正经演出队','梅姐的演出队下过四十个乡镇，海报上每个人都是真名。'],
  jun:['阿军',31,'萨克斯',6,'厂乐队散了，只剩他还每天练两小时。','想录一盘自己的磁带','阿军的磁带卖了三百盘，你店里放坏了两盘。'],
  sha:['莎莎',27,'伦巴',8,'一个人从东北坐了四天火车来的。','想把母亲接来看一次海','莎莎寄来过一张海边的照片，她母亲把裤脚卷得很高。'],
  long:['小龙',28,'霹雳舞',7,'膝盖上有三道疤，每一道都说得出是哪支曲子。','想开一间成人舞蹈班','小龙的舞蹈班收过一位六十三岁的学生，就是从前的门卫。'],
  yun:['云姐',35,'脱衣舞',10,'干了八年，从不许新来的替客人挡酒。','想还清前夫留下的债','云姐还清最后一笔债那天，请全场喝了汽水。'],
  bai:['白先生',44,'魔术',6,'变过一只鸽子，后来鸽子自己飞走了。','想找回当年一起跑码头的搭档','白先生找到了搭档，两个人在公园里变给退休的人看。']
};
const NIGHT_SCENES={
  drunk:['包厢里的醉客','一个老板把酒泼在演员身上，说钱已经付过了。全场都在看你怎么办。',[
    ['请他出去，今后不接待',{fame:-3,mood:14,face:1},'他骂骂咧咧地走了。后台有人把你的茶续满了。'],
    ['当众让他道歉、赔衣服',{gain:.3,mood:8,heat:3},'他赔了三件衣服的钱，道歉的声音很小，但每个人都听见了。'],
    ['赔笑脸，再送一瓶酒',{gain:.8,mood:-18,face:-1},'酒喝完了。那一晚后台没有人说话。']]],
  poach:['对面来挖人','对街的新场子放出话来，工钱翻一倍，签约先给金项链。你的人在后台收拾化妆箱，收得很慢。',[
    ['加一笔安家费',{cost:.8,mood:16},'化妆箱又放回了原处。'],
    ['把账本摊开，让大家自己算',{mood:7,fame:2},'算到半夜，有人说，那边连工伤都不管。'],
    ['扣下身份证，谁也别走',{mood:-30,heat:10,face:-3},'门锁上了。第二天，锁是从里面砸开的。']]],
  undercover:['第三桌的客人','第三桌的人一晚上只点了一杯茶，手表对得比谁都准。梅姐说，那双鞋是发的。',[
    ['今晚只演歌舞，早点散场',{fame:-4,heat:-14},'他把茶喝完，走的时候在门口看了一眼消防栓。'],
    ['照常演，赌他不是',{fame:6,risk:[.45,'他亮了证件，把灯打开了。',1.5,5]},'他看完了整场，走的时候鼓了掌。'],
    ['过去坐下，把营业执照摊给他看',{heat:-6,face:1},'他翻了两页，说：“后门别堵着。”']]],
  tycoon:['留在桌上的钥匙','一位常客把车钥匙压在一张名片底下，说想单独见见领舞，价钱你开。',[
    ['把钥匙还给他，讲清这里只卖票',{mood:18,fame:2,face:2},'你说，这里只卖门票。他愣了一下，第二天照样买了票。'],
    ['问她本人，她说不去就不去',{mood:9},'她说不去。你去回了话，前后不到一分钟。'],
    ['替她收下',{gain:2.5,mood:-40,heat:12,face:-4},'她把化妆镜扣在桌上，再没有跟你说过一句话。']]],
  blackout:['跳闸','最热闹的时候，全场突然黑了。有人笑，有人喊，靠门那桌闻到了焦味。',[
    ['停演三晚，把线路全换了',{cost:.7,mood:10,fame:2,order:2},'换下来的旧线，胶皮一碰就碎。'],
    ['点蜡烛，清唱',{fame:9,mood:4},'阿军的萨克斯响了四十分钟，没有人提前走。'],
    ['换根粗保险丝接着演',{gain:.5,risk:[.35,'后半夜线槽着了，幸好人都出来了。',2,8]},'灯亮了，掌声更响了。你一整晚都在看天花板。']]],
  poster:['贴到学校门口的海报','贴海报的图省事，把夜场的单子一路贴到了职校南街。罗主任撕下一张，放在你桌上。',[
    ['连夜去撕干净，登门道歉',{cost:.2,face:2,heat:-5},'你撕了七十一张，天快亮的时候，罗主任拿来了一桶热水。'],
    ['换个贴海报的，今后只在店里挂',{fame:-2,heat:-3},'从那以后，海报只挂在门里头。'],
    ['推说是同行干的',{heat:8,face:-2},'他没有争，只把那张海报叠好收了起来。']]],
  tape:['有人在卖录像','地摊上出现了偷拍的夜场录像带，十五块一盘。封面上能认出丽丽的侧脸。',[
    ['全买下来烧掉，报案追源头',{cost:1.1,mood:20,face:2,heat:-4},'一共四十六盘。火烧起来的时候，她们都站在旁边看着。'],
    ['全场收相机，搜出一台机器',{mood:8,fame:-2},'机器藏在一只皮包里，镜头正对着台上。'],
    ['找到那人，要他分成',{gain:1.5,mood:-35,heat:12,face:-4},'他很爽快。第一笔钱送来的那天，后台空了一半。']]],
  lastbus:['散场以后','凌晨两点半，散场的演员要走三公里。昨晚有人跟了她们一路。',[
    ['包一辆车，挨个送到楼下',{cost:.4,mood:15},'司机是下岗的老冯。他每次都等楼上的灯亮了才走。'],
    ['请联防队陪一段',{mood:8,order:3},'两支手电，一前一后。'],
    ['提醒大家结伴走',{mood:-6},'她们结伴走了。路上谁也没说话。']]]
};
const DICE_PLAYS=5;

function clubOf(shop){ return shop.club||{show:1,share:1,guard:0,fame:0,mood:60,cast:[],months:0}; }
function readClub(raw){
  if(!raw||typeof raw!=='object') return null;
  return {show:bounded(raw.show,0,2),share:bounded(raw.share,0,2),guard:bounded(raw.guard,0,2),fame:bounded(raw.fame,0,100),
    mood:bounded(raw.mood,0,100),months:bounded(raw.months,0,999),
    cast:[...new Set(Array.isArray(raw.cast)?raw.cast:[])].filter(k=>Object.hasOwn(TROUPE,k)).slice(0,CAST_TOP)};
}
// 同一位演员只在一家登台；圆了心愿的不再出现。
function cleanTroupe(s){
  const seen=new Set(Object.keys(s.shady.wishes));
  for(const shop of s.shops) if(shop.club) shop.club.cast=shop.club.cast.filter(k=>!seen.has(k)&&seen.add(k));
}
function nightRate(shop){
  if(!nightOn(shop)) return 0;
  const c=clubOf(shop);
  return SHOWS[c.show][1]+c.cast.reduce((n,k)=>n+TROUPE[k][3],0)+Math.round(c.fame/5)-(c.mood<30?15:0);
}
function nightTake(shop){
  if(!nightOn(shop)) return 0;
  return Math.max(0,predictedDaily(shop)-predictedDaily({...shop,night:false}))*30;
}
function clubCost(shop){
  const c=clubOf(shop);
  return Math.round(nightTake(shop)*SHARES[c.share][1]/100+GUARDS[c.guard][1]*shadyUnit());
}
function nightClubs(){ return state.shops.filter(nightOn); }
function freeTroupe(){
  const busy=new Set([...Object.keys(state.shady.wishes),...state.shops.flatMap(s=>s.club?.cast||[])]);
  return Object.keys(TROUPE).filter(k=>!busy.has(k));
}
function signFee(key){ return Math.round(shadyUnit()*TROUPE[key][3]/12); }
function setClub(id,key,value){
  const s=findShop(id),size={show:SHOWS,share:SHARES,guard:GUARDS}[key]?.length;
  if(!s||!nightOn(s)||!size||!Number.isInteger(value)||value<0||value>=size||clubOf(s)[key]===value) return false;
  s.club=clubOf(s);s.club[key]=value;
  return true;
}
function signCast(id,key){
  const s=findShop(id);
  if(!s||!nightOn(s)||!freeTroupe().includes(key)||clubOf(s).cast.length>=castMax(s)||state.cash<signFee(key)) return false;
  state.cash-=signFee(key);s.club=clubOf(s);s.club.cast.push(key);
  logEvent('世道',TROUPE[key][0]+'在'+shopLabel(s)+'登台。');
  return true;
}
function dropCast(id,key){
  const c=findShop(id)?.club,i=c?c.cast.indexOf(key):-1;
  if(i<0) return false;
  c.cast.splice(i,1);
  return true;
}
// 月底：付班底和保安，心气与名头跟着走。心气见底，人会走。
function clubMonth(shop,charge){
  const c=shop.club=clubOf(shop),cost=clubCost(shop);
  charge(shopStreet(shop),cost);c.months++;
  c.mood=bounded(c.mood+SHARES[c.share][2]+[-4,1,3][c.guard]-(c.show===2?4:0)+(ownsAdult('bath')?3:0)+(ownsAdult('lingerie')?4:0),0,100);
  c.fame=bounded(c.fame+(c.mood>=60?6:c.mood>=30?2:-6)+c.cast.length+(ownsAdult('bar')?3:0)+(ownsAdult('midnight')?5:0),0,100);
  if(c.mood<20 && c.cast.length){
    const gone=c.cast.pop();
    logEvent('世道',TROUPE[gone][0]+'没有打招呼，从'+shopLabel(shop)+'走了。');
    toast(TROUPE[gone][0]+'离开了夜场，班底心气太低','warn');
  }
}
function wishOf(shop){
  const c=clubOf(shop);
  return c.mood>=70 && c.months>=3?c.cast[c.months%c.cast.length]:undefined;
}
function tickNight(){
  const z=state.shady,clubs=nightClubs();
  if(!clubs.length || state.day<z.nightNext) return false;
  z.nightNext=state.day+20+randInt(0,10);
  const shop=clubs[randInt(0,clubs.length-1)],wish=wishOf(shop);
  if(wish && Math.random()<.5) return presentWish(shop.id,wish);
  // 保安越足，越少出事。
  if(Math.random()>GUARDS[clubOf(shop).guard][2]) return false;
  const keys=Object.keys(NIGHT_SCENES).filter(k=>k!==z.nightLast);
  return presentNight(keys[randInt(0,keys.length-1)],shop.id);
}
function nightPicks(key){ return NIGHT_SCENES[key][2].map(([label,f,done])=>({label,f,done})); }
function presentNight(key,shopId){
  const s=findShop(shopId);
  if(!Object.hasOwn(NIGHT_SCENES,key)||!s||!nightOn(s)) return false;
  const [title,body]=NIGHT_SCENES[key];
  presentEvent({id:'night',scene:key,shopId:s.id,icon:portrait('host'),kicker:'夜场 · '+shopLabel(s),title,body,choices:rogueChoices(nightPicks(key))});
  return true;
}
function wishPicks(key){
  const [name,,,power]=TROUPE[key];
  return [
    {label:'出一笔钱，送'+name+'走',f:{cost:power/5,face:3,mood:15},done:name+'把后台的钥匙放在你手里，鞠了一躬。班底少了一个人，那晚的掌声比哪天都长。'},
    {label:'预支工钱，让'+name+'自己攒',f:{cost:power/12,face:1,mood:8},done:name+'把借条写得很工整，贴在化妆镜旁边，每还一笔就划掉一行。'},
    {label:'劝'+name+'再干两年',f:{gain:power/12,mood:-14},done:name+'点了点头，把那句话收了回去，再也没有提过。'}];
}
function presentWish(shopId,key){
  const s=findShop(shopId);
  if(!s||!nightOn(s)||!clubOf(s).cast.includes(key)) return false;
  const [name,age,act,,line,wish]=TROUPE[key];
  presentEvent({id:'wish',scene:key,shopId:s.id,icon:portrait('host'),kicker:'夜场 · '+shopLabel(s),title:name+'有话想说',
    body:name+'，'+age+' 岁，'+act+'。'+line+'散场以后留下来帮你数完了票根，才开口：'+wish+'。',choices:rogueChoices(wishPicks(key))});
  return true;
}
function settleNight(evt,i){
  const s=findShop(evt.shopId),wish=evt.id==='wish';
  if(!s) return;
  const p=(wish?wishPicks(evt.scene):nightPicks(evt.scene))[i],c=s.club=clubOf(s);
  c.mood=bounded(c.mood+(p.f.mood||0),0,100);c.fame=bounded(c.fame+(p.f.fame||0),0,100);
  if(wish && i===0){ dropCast(s.id,evt.scene);state.shady.wishes[evt.scene]=1; }
  if(wish && i>0) c.months=0;
  if(!wish) state.shady.nightLast=evt.scene;
  const title=wish?TROUPE[evt.scene][0]+'的心愿':NIGHT_SCENES[evt.scene][0],text=applyRogue(p,shopStreet(s),null,s);
  logEvent('世道',title+' · '+text);
  shadyAfter={title,who:'host',text,note:effectNote(p.f),shop:s.id};
}
function wishEchoes(){ return Object.keys(state.shady.wishes).map(k=>TROUPE[k][6]).slice(-3); }

/* 押大小：三颗骰子，豹子通吃。一天五把，开了棋牌会所多三把。 */
let diceShown=null;
function dicePlays(){ return DICE_PLAYS+(ownsAdult('cardroom')?3:0); }
function diceLeft(){ const d=state.shady.dice;return Math.max(0,dicePlays()-(d.day===state.day?d.n:0)); }
function diceStakes(){ return [.2,1,4].map(n=>Math.round(shadyUnit()*n)); }
function rollDice(bet,level){
  const stake=diceStakes()[level],z=state.shady;
  if(!shadyOn()||!['big','small','triple'].includes(bet)||!stake||state.cash<stake||!diceLeft()) return false;
  const faces=[0,0,0].map(()=>1+Math.min(5,Math.floor(Math.random()*6))),sum=faces[0]+faces[1]+faces[2];
  const triple=faces[0]===faces[1]&&faces[1]===faces[2],won=bet==='triple'?triple:!triple&&(sum>=11)===(bet==='big');
  const gain=won?stake*(bet==='triple'?24:1):-stake;
  state.cash+=gain;z.dice={day:state.day,n:dicePlays()-diceLeft()+1,net:z.dice.net+gain};
  shiftHeat(level);
  diceShown={faces,sum,triple,gain,day:state.day};
  logEvent('世道','骰局 '+faces.join('、')+(gain>0?'，赢 ':'，输 ')+money(Math.abs(gain))+'。');
  return true;
}
function dieArt(n){
  const at={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}[n];
  return pixelSVG(16,16,rect(0,0,16,16,'#3b2a28')+rect(1,1,14,14,'#fff6dc')+at.map(i=>rect(3+i%3*4,3+Math.floor(i/3)*4,2,2,n===1||n===4?'#b7301b':'#2b2a33')).join(''),'die');
}
function openDice(){
  if(!shadyOn()) return openShady();
  const r=diceShown?.day===state.day?diceShown:null,left=diceLeft(),stakes=diceStakes(),net=state.shady.dice.net;
  const names={big:['押大','11 至 17 点 · 1 赔 1'],small:['押小','4 至 10 点 · 1 赔 1'],triple:['押豹子','三颗一样 · 1 赔 24']};
  openModal(panelHead('茶楼二楼 · 押大小','今天还能押 '+left+' 把 · 现金 '+money(state.cash))+
    `<div class="dice-tray" role="status">${(r?r.faces:[6,1,4]).map(dieArt).join('')}<b>${r?r.sum+' 点'+(r.triple?' · 豹子':r.sum>=11?' · 大':' · 小')+'　'+signed(r.gain):'九哥把盅盖上：“买定离手。”'}</b></div>
    ${Object.entries(names).map(([bet,[name,odds]])=>`<div class="shelf-row"><span><b>${name}</b><small>${odds}</small></span><div class="bet-row">${stakes.map((n,i)=>
      `<button class="btn tiny ${i===2?'red':'cream'}" data-action="dice" data-mode="${bet}" data-index="${i}" ${!left||state.cash<n?'disabled':''}>${shortMoney(n)}</button>`).join('')}</div></div>`).join('')}
    <p class="muted">豹子通吃大小，所以庄家总占便宜：大小每押 100 平均输 2.8，豹子平均输 30.6。押得越大，风声越紧。至今${net>=0?'赢了 ':'输了 '}${money(Math.abs(net))}。只用游戏里的钱。</p>
    <div class="modal-actions"><button class="btn green" data-action="shady">下楼</button></div>`,'dice');
}
function moodName(n){ return n<30?'想走':n<60?'凑合':n<80?'踏实':'一条心'; }
function openClub(id){
  const s=findShop(id);
  if(!s||!nightOn(s)) return s?openShopModal(id,'base'):closeModal();
  const c=clubOf(s),take=nightTake(s),cost=clubCost(s),free=freeTroupe();
  const pick=(key,rows)=>`<div class="price-list club-list">${rows.map(([name,...lines],i)=>`<button class="price-option ${c[key]===i?'selected':''}" data-action="club-set" data-shop="${id}" data-mode="${key}" data-index="${i}" aria-pressed="${c[key]===i}"><b>${name}</b>${lines.map(l=>`<small>${l}</small>`).join('')}</button>`).join('')}</div>`;
  openModal(panelHead(bizOf(s).name+' · 午夜场',shopLabel(s)+' · 只接待成年人，进门查身份证')+
    `<div class="heat-box club-box"><b>流水 +${nightRate(s)}%　每月约收 ${money(take)}，付班底和保安 ${money(cost)}，净 ${signed(take-cost)}</b>
      <small>名头 ${c.fame}</small><i><em style="width:${c.fame}%"></em></i><small>班底心气 ${c.mood} · ${moodName(c.mood)}</small><i><em class="${c.mood<30?'low':'ok'}" style="width:${c.mood}%"></em></i></div>
    <div class="section-title">节目</div>${pick('show',SHOWS.map(([n,r,h,l])=>[n,'流水 +'+r+'% · 每月风声 +'+h,l]))}
    <div class="section-title">班底 · ${c.cast.length}/${castMax(s)}</div>
    ${c.cast.map(k=>castRow(k,`<button class="btn tiny cream" data-action="cast-drop" data-shop="${id}" data-key="${k}">解约</button>`)).join('')||'<p class="muted">还没有签约的演员，现在是临时搭的班子。</p>'}
    ${c.cast.length<castMax(s)&&free.length?`<details class="cast-pool" open><summary>可以签的人 · ${free.length}</summary>${free.map(k=>castRow(k,`<button class="btn tiny teal" data-action="cast-sign" data-shop="${id}" data-key="${k}" ${state.cash<signFee(k)?'disabled':''}>签约 ${shortMoney(signFee(k))}</button>`)).join('')}</details>`:''}
    <div class="section-title">分成</div>${pick('share',SHARES.map(([n,p,m])=>[n,'夜场收入的 '+p+'% 给班底','心气每月 '+(m>0?'+':'−')+Math.abs(m)]))}
    <div class="section-title">保安</div>${pick('guard',GUARDS.map(([n,p,o],i)=>[n,p?'每月 '+money(p*shadyUnit()):'不花钱','出事概率 '+o*100+'% · 心气 '+['−4','+1','+3'][i]]))}
    <p class="muted">心气高，名头涨得快，也会有人跟你说心里话；低于 30 流水打折，低于 20 会有人不辞而别。贵宾专场每月另扣心气 4。</p>
    <div class="modal-actions"><button class="btn cream" data-action="shop-pane" data-shop="${id}" data-pane="base">回到店面</button><button class="btn red" data-action="night" data-shop="${id}" data-mode="off">撤掉午夜场</button></div>`,'club');
}
function castRow(k,button){
  const [name,age,act,power,line]=TROUPE[k];
  return `<div class="shelf-row"><span><b>${name} · ${act}</b><small>${age} 岁 · 流水 +${power}% · ${line}</small></span>${button}</div>`;
}
