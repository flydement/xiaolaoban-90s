'use strict';

/* 主线《一张没画完的街图》。
   钱阿婆过世的老伴给城南描了一辈子门牌，想把七条街画进城里的地图，只画了一半。
   第 N 章收尾，老板才能升到 N+1 级；每章由街坊的委托、见面和生意三样串成，收尾二选一，影响一直留到结局。 */
const STORY=[null,
  {title:'门牌',street:'wutong',who:'landlord',piece:'wutong',
    open:'阿婆从樟木箱里翻出半张街图。墨线是老伴一笔笔描的，画到梧桐街就停了。“他说等街上热闹起来再接着画。城里的地图上，到现在也没有咱们这条街。”',
    tasks:[{goal:['count','wutong',1],text:'在梧桐街开出第一间铺子'},
      {letter:'principal0',text:'给沈校长回个电话'},
      {talk:'landlord',text:'陪钱阿婆认一认门牌',lines:[['landlord','一号是我家老头子写的头一块。那年下雪，墨在碗里结了冰，他拿嘴哈着气写。'],['me','这图上，每家店门口都点了个小点。'],['landlord','那是有人的店。空着的他不点。你开张那天，我替他补了一个。']]}],
    end:{title:'第一块门牌',line:'阿婆把半张街图铺在你的柜台上。纸边卷了，梧桐街那一块还清清楚楚。她问你，旧门牌怎么办。',
      picks:[{label:'照原样描一遍',note:'阿婆认你做自己人 · 全城租金 −3%',perk:{rent:3},done:'你趴在地上描了一下午。阿婆在旁边研墨，说这一撇像他。',echo:'一号门牌还是老钱的字，只是墨新了些。'},
        {label:'换上搪瓷新牌',note:'远远就能看见 · 每条营业街知名度 +20',perk:{fame:20},done:'蓝底白字，太阳一照发亮。阿婆把旧牌子包好，收回樟木箱。',echo:'搪瓷门牌换过两茬，旧的那块一直在阿婆枕头底下。'}]}},
  {title:'三分钟的站台',street:'station',who:'master',piece:'station',
    open:'阿婆说，老伴年轻时常去火车站写生，画稿托给了当时的扳道工。扳道工姓杜，如今当了站长。站前街正在招租，去那边落个脚，顺便问问。',
    tasks:[{open:'station',text:'入驻站前街'},
      {letter:'master0',text:'帮杜站长办一件事'},
      {talk:'supplier',text:'向何大勇打听画稿',lines:[['supplier','姓钱的画匠？我爹的板车上，车号就是他写的。一分钱没收，喝了我家两碗粥。'],['me','他有没有留下别的东西？'],['supplier','杜站长那儿有个铁皮饭盒，从来不装饭。你去问，就说是我说的。']]}],
    end:{title:'铁皮饭盒',line:'杜站长打开饭盒，里头是一张画在时刻表背面的站前街。“他画图的时候，火车停三分钟，他就画三分钟。画了四年。”',
      picks:[{label:'把画稿抄一份留给车站',note:'杜站长替你说话 · 站前街地标改建不看好感，费用省两成',perk:{pass:'station'},done:'抄件贴在了候车室。等车的人凑近了看，指着说，我家就在这儿。',echo:'候车室的画换过三次玻璃，画没换过。'},
        {label:'托何大勇沿线问问还有没有',note:'顺带打通货路 · 全城进货成本 −3%',perk:{stock:3},done:'何大勇的货车一站站问过去。画没问到，倒是问来了六个县的批发价。',echo:'何大勇的账本里夹着一张清单，记着沿线二十三站，没有一站漏问。'}]}},
  {title:'搬走的学校',street:'wutong',who:'principal',item:'一条身高线',
    open:'学校要搬了。沈校长收拾教室，在黑板旁边发现一排铅笔道，是历届学生的身高线。最底下那道写着：钱小满，一年级。那是阿婆的儿子，十几岁去了南方，再没回来。',
    tasks:[{flag:'schoolMoved',text:'送走梧桐街的学校',wait:()=>state.day<MOVE_DAY?'约 '+(MOVE_DAY-state.day)+' 天后搬迁':'今明两天就搬'},
      {letter:'principal1',text:'和沈校长一起留住身高线'},
      {talk:'radio',text:'请林晓燕帮忙找一个人',lines:[['radio','寻人启事我每天念三条。找钱、找猫、找人，找到过两只猫。'],['me','这回找的人叫钱小满，听说在南边跑船。'],['radio','那我夜里念。跑船的人，白天听不见广播。']]},
      {talk:'director',text:'跟周主任商量旧址',lines:[['director','楼是一定要盖的，图纸都批了。可墙拆之前，你要什么，跟我说一声。'],['me','黑板旁边那半面墙。'],['director','……行。我让他们最后拆那一间。']]}],
    end:{title:'半面墙',line:'墙锯下来了，用棉被裹着，停在路边。沈校长想带去新校区，周主任觉得应该留在老街。两个人都看着你。',
      picks:[{label:'让它跟着孩子们走',note:'学生记得你 · 零售店流水 +4%',perk:{sector:'retail',rate:4},done:'墙装上了卡车。新校区的走廊里，头一天就有人靠上去比个子。',echo:'新校区的走廊里，那排铅笔道已经画到了天花板边上。'},
        {label:'立在老街口',note:'过路的人都来比一比 · 文娱店流水 +4%',perk:{sector:'play',rate:4},done:'墙立在街口，加了个小雨棚。晚上散了录像，一群小青年轮着上去量。',echo:'街口那半面墙上，如今最高的一道，是个打篮球的姑娘。'}]}},
  {title:'汽笛响了三遍',street:'mill',who:'foreman',piece:'mill',
    open:'晓燕念了一个月的寻人启事，收到一封信。写信的是建设路的挡车工，说钱小满走之前在厂里干过两年，工作服还在更衣柜里。',
    tasks:[{open:'mill',text:'入驻建设路'},
      {letter:'foreman0',text:'帮高厂长解决工友的难处'},
      {talk:'reporter',text:'请陈见海查一查旧底片',lines:[['reporter','七八年的全厂大会？我师傅拍的。底片在暗房第三格，发霉的那盒。'],['me','后排左边第二个，能放大吗？'],['reporter','能。就是放大了你也看不清脸，那天他低着头，在画东西。']]}],
    end:{title:'更衣柜',line:'高厂长找来钥匙，打开了封着的柜子。工作服叠得方方正正，口袋里是建设路的街图，用细纱线缝在布上。儿子替父亲画的。',
      picks:[{label:'把工友们请来一起认',note:'厂里人都来帮衬 · 全城工资支出 −4%',perk:{wage:4},done:'一群退休女工围着那块布。谁家的窗，谁家的树，一样一样都对上了。',echo:'那块布上后来添了十一个名字，全是帮着认窗户的人。'},
        {label:'借这件事去局里说说厂子',note:'高厂长信得过你 · 建设路地标改建不看好感，费用省两成',perk:{pass:'mill'},done:'高厂长穿着那件旧工作服去了局里。回来她什么也没说，先把汽笛擦了一遍。',echo:'汽笛还在，每年厂庆拉一回。高厂长退休那天，是她自己拉的。'}]}},
  {title:'晚自习的灯',street:'academy',who:'dean',piece:'academy',
    open:'街图上职校南街那块是空的，边上有行小字：问罗。师范学院只有一位姓罗的老师。教过钱小满画图的，也是他。',
    tasks:[{open:'academy',text:'入驻职校南街'},
      {letter:'dean0',text:'让罗主任校门口的灯亮起来'},
      {talk:'police',text:'请严所长查一查户口底册',lines:[['police','钱小满，八〇年迁出，迁往地那栏写的是“船上”。我干了二十年，头一回见这么写的。'],['me','船叫什么名字？'],['police','底册上没有。不过你问的是船，这事归江边的人管。']]},
      {rogue:'tea',text:'去赴龙哥的茶局'}],
    end:{title:'一张没交的作业',line:'罗主任从讲台抽屉里拿出一张图，右上角打了个红勾，没写分数。“这是他的毕业设计，画的就是这条街。他说等回来再让我打分。”',
      picks:[{label:'请罗主任把分数补上',note:'老师傅们来给你捧场 · 工匠店流水 +4%',perk:{sector:'trade',rate:4},done:'罗主任写了个九十九，想了想，又写上：扣一分，迟交。',echo:'罗主任把那张九十九分的图讲了十年，每年都有学生问，扣的那一分后来补上没有。'},
        {label:'请学生用电脑重画一遍',note:'机房向你敞开 · 通信店流水 +4%',perk:{sector:'tech',rate:4},done:'机房通宵亮着。学生们说线条太稳了，不像手画的，又一笔笔把抖的地方添了回去。',echo:'那是学院机房存下的第一份图纸，文件名到现在还叫 xiaoman。'}]}},
  {title:'最后一班轮渡',street:'wharf',who:'captain',piece:'wharf',
    open:'江船长一听名字就放下了茶缸。“小满？在我船上干过水手。八三年发大水，他下去捞人，捞上来三个。”她停了很久。“第四回下去，没上来。”',
    tasks:[{open:'wharf',text:'入驻沿江路'},
      {letter:'captain0',text:'替江船长给夜归的人留灯'},
      {talk:'landlord',text:'把这件事告诉钱阿婆',lines:[['landlord','我知道。八三年秋天，有人在门缝里塞了三百块钱，还有一顶水手帽。我就知道了。'],['me','那您还让我找？'],['landlord','我想让人记得他是怎么没的，不是怎么走的。']]}],
    end:{title:'水手帽里的图',line:'江船长从舵舱里取出一卷油布，里面是沿江路。小满在船上画的，江面那一片用了整整一管蓝。油布背面写着：给爸，街还差两块。',
      picks:[{label:'在码头立一块小碑',note:'江船长站在你这边 · 沿江路地标改建不看好感，费用省两成',perk:{pass:'wharf'},done:'碑很矮，坐着刚好能靠。上面没写英雄，写的是：水手钱小满，会画图。',echo:'码头那块碑被人靠得发亮，总有人在旁边放一支蓝铅笔。'},
        {label:'把那三个人找来吃顿饭',note:'江边的人都认得你家灶台 · 餐饮店流水 +4%',perk:{sector:'eat',rate:4},done:'来了三个，带着七个孩子。阿婆数了两遍，说，够一桌半了。',echo:'每年秋天那三家人都来，桌子从一张拼到了四张。'}]}},
  {title:'一张票逛两条街',street:'station',who:'chair',item:'一沓联名信',
    open:'图还差两块。小满说的“两块”，是当年还没有的街：城中心的大道，和西边的荒地。董会长说，要让规划局把老街画上图，光有故事不够，得让他们看见这些街是连在一起的。',
    tasks:[{letter:'chair0',text:'和董会长把两条街连起来'},
      {sites:2,text:'对两处地标的改建拿出主意'},
      {talk:'supplier',text:'请何大勇发动沿街掌柜联名',lines:[['supplier','签名的事包在我身上。不过有几家说，签了要是得罪人怎么办。'],['me','第一个写我的名字。'],['supplier','那第二个写我的。字丑，你别笑。']]}],
    end:{title:'三百个名字',line:'联名信收齐了，掌柜、工人、学生、船员，三百多个名字，有的按了手印。董会长问，这封信怎么递。',
      picks:[{label:'坐联营巴士，一条街一条街念过去',note:'巴士成了活招牌 · 联营两街再各加 4%',perk:{link:4},done:'巴士走了一整天。到终点的时候，车上的人比名单上的还多。',echo:'那辆联营巴士退役后停在了公交博物馆，座位底下还贴着站名。'},
        {label:'请掌柜们一起去街道办',note:'周主任替大伙儿撑腰 · 全城租金 −3%',perk:{rent:3},done:'街道办的院子站满了人。周主任搬出所有的板凳，自己站着听完的。',echo:'周主任退休时只带走一样东西：那天坐断了腿的那条板凳。'}]}},
  {title:'广场钟声',street:'plaza',who:'mayor',piece:'plaza',
    open:'信递到了市里，回电话的是许市长本人。“新的城市地图明年付印。你们说的那几条街，图上确实没有。来百花大道，咱们当面说。”',
    tasks:[{open:'plaza',text:'入驻百花大道'},
      {letter:'mayor0',text:'帮许市长让广场有人气'},
      {talk:'reporter',text:'让陈见海把街图拍下来',lines:[['reporter','五块图，五种纸。我拍了一卷，只有一张能用，那张里有你的手。'],['me','把手裁掉吧。'],['reporter','不裁。没有手，人家以为是老古董。有手，才知道还有人在画。']]},
      {rogue:'last',text:'和龙哥把最后一面见完'}],
    end:{title:'规划局的长桌',line:'五块旧图拼在规划局的长桌上。许市长弯着腰看了很久，拿起笔，在新图纸的空白处画下了第六块。“百花大道，我来补。还差一块。”',
      picks:[{label:'请市长把钟楼也画上去',note:'世纪工程提前立项 · 三步造价各省一成',perk:{monument:10},done:'许市长在广场中间画了个小方块，标上：钟，待建。',echo:'钟楼的第一张草图，是许市长在开会时画的，旁边还记着食堂的菜单。'},
        {label:'请市长把店名一家家写上去',note:'地图上有了你的店 · 每条营业街知名度 +20',perk:{fame:20},done:'比例尺不够，写不下。许市长说，那就把比例尺改了。',echo:'那一版地图的比例尺很怪，因为要写得下每一家店的名字。'}]}},
  {title:'二十年后的房子',street:'west',who:'developer',piece:'west',
    open:'最后一块是西郊。小满在油布角上写过：西边是荒地，以后会有人住。梁经理的推土机已经开过去了。他说，图我有，可我那张图上，没有人。',
    tasks:[{open:'west',text:'入驻西郊新城'},
      {letter:'developer0',text:'帮梁经理让新城亮起灯'},
      {talk:'landlord',text:'带钱阿婆去看看新城',lines:[['landlord','这么宽的路。小满小时候在这儿捉过蛐蛐。'],['me','图上这一块，您想怎么画？'],['landlord','我不会画。你把有人的店点上就行。空着的，先空着。']]}],
    end:{title:'第七块',line:'西郊的图铺开了，一大半还是空白。阿婆拿起笔，在你的店门口点了一个点。手有点抖，点得很圆。',
      picks:[{label:'空白的地方就让它空着',note:'老街新城都听你的 · 梧桐街与西郊新城地标改建不看好感，费用省两成',perk:{pass:'west wutong'},done:'梁经理把图带回去，压在了办公桌的玻璃下面。那片空白，他一直没让人填。',echo:'新城建了十年，中间那片绿地始终没盖楼。图纸上写着：空着。'},
        {label:'请新住户来把它填满',note:'新客人带来新生意 · 商旅店流水 +4%',perk:{sector:'service',rate:4},done:'孩子画了滑梯，大人画了菜场。有个人画了一条河，梁经理说，明年就挖。',echo:'新城真的挖了一条河。河边的长椅上刻着画它的那个孩子的名字。'}]}},
  {title:'把老街画进地图',street:'plaza',who:'mayor',item:'新版城市地图',
    open:'七块图拼齐了，新地图开印前，还差最后三件事：老街的门楼、广场的钟、亮到天明的灯。许市长说，图上标了“待建”的，不能总是待建。',
    tasks:[{monument:1,text:'修复老街门楼'},{monument:2,text:'立起时钟塔'},{monument:3,text:'点亮世纪广场'}]}
];
const STORY_LAST=STORY.length-1;
const STORY_LETTERS=new Map(STORY.flatMap((c,n)=>c?c.tasks.filter(t=>t.letter).map(t=>[t.letter,n]):[]));

function newStory(){ return {chapter:1,talks:{},picks:{}}; }
// 旧存档没有主线：已经到的等级算走过，收尾的选择留给玩家补。
function readStory(s){
  const old=s.story;
  if(!old||typeof old!=='object') return {...newStory(),chapter:Math.min(STORY_LAST,s.level)};
  const story={...newStory(),chapter:bounded(old.chapter,Math.min(STORY_LAST,s.level),STORY_LAST)};
  for(const [n,c] of STORY.entries()){
    if(!c) continue;
    if(n<story.chapter && [0,1].includes(old.picks?.[n])) story.picks[n]=old.picks[n];
    for(const t of c.tasks) if(t.talk && old.talks?.[n+':'+t.talk]) story.talks[n+':'+t.talk]=1;
  }
  return story;
}
// 试玩和沙盒直接站在某一章，前面的选择都取第一项。
function storyAt(n){
  return {...newStory(),chapter:n,picks:Object.fromEntries(STORY.flatMap((c,i)=>c?.end&&i<n?[[i,0]]:[]))};
}
function currentChapter(){ return state.story.chapter; }
function storyEnded(){ return state.monument===MONUMENT.length; }
function storyTask(n,t){
  if(n<currentChapter()) return {met:true,note:'已完成'};
  if(t.goal){const p=goalProgress(t.goal);return {met:p.met,note:p.label+' '+p.now+'/'+p.need};}
  if(t.open){
    const st=STREETS[t.open],met=!!state.streets[t.open];
    return {met,note:met?'已入驻':state.level<st.level?'老板 '+st.level+' 级开放':'入驻费 '+money(st.cost)};
  }
  if(t.letter){
    const m=state.mail[t.letter],{id,person}=storyInfo(t.letter);
    return {met:m?.status==='done',note:m?.status==='done'?'已回信':!knows(id)?'先入驻'+STREETS[person.street].name:m?mailBadge(t.letter):letterDue(t.letter)!=null?mailBadge(t.letter)+' 前后来电':'等候来电'};
  }
  if(t.talk){
    const met=!!state.story.talks[n+':'+t.talk];
    return {met,note:met?'已见面':knows(t.talk)?PEOPLE[t.talk].job+' · 等你去':'先入驻'+STREETS[PEOPLE[t.talk].street].name};
  }
  if(t.rogue){
    const met=state.shady.dragon[t.rogue]!=null;
    return {met,note:met?'已经了结':dragonReady(t.rogue)?'世道 · 他在等你':'先赴龙哥的茶局'};
  }
  if(t.flag) return {met:!!state.flags[t.flag],note:state.flags[t.flag]?'已搬迁':t.wait()};
  if(t.sites){
    const now=decidedSites();
    return {met:now>=t.sites,note:'已表态 '+now+'/'+t.sites+' 处'};
  }
  return {met:state.monument>=t.monument,note:state.monument>=t.monument?'已完工':state.level<9?'老板 9 级开放':MONUMENT[t.monument-1].condition};
}
function decidedSites(){
  return Object.values(state.streets).reduce((n,st)=>n+Object.values(st.sites).filter(s=>s.stage!=='notice'||s.plan!=null).length,0);
}
// 世道关着的时候，龙哥那两场戏不算进主线。
function chapterTasks(n){ return STORY[n].tasks.filter(t=>!t.rogue||shadyOn()); }
function storyTasks(n=currentChapter()){ return chapterTasks(n).map(t=>({t,...storyTask(n,t)})); }
function storyReady(){
  const n=currentChapter();
  return !!STORY[n].end && storyTasks(n).every(t=>t.met);
}
function storyPicks(){
  return Object.entries(state.story.picks).map(([n,i])=>STORY[n].end.picks[i]);
}
// 收尾留下的长期影响。rent/stock/wage/link/monument 是百分点，fame 是每条营业街的点数。
function storyPerk(key){ return storyPicks().reduce((n,p)=>n+(p.perk[key]||0),0); }
function storySector(sector){ return storyPicks().reduce((n,p)=>n+(p.perk.sector===sector?p.perk.rate:0),0); }
function storyPass(id){ return storyPicks().some(p=>p.perk.pass?.split(' ').includes(id)); }

// 主线里的委托不等日子：一进章节就来信。约到以后的，可以主动去找。
function tickStory(){
  const n=currentChapter();
  if(n>1) for(const {t} of storyTasks(n)) if(t.letter && !state.mail[t.letter] && knows(storyInfo(t.letter).id)) callLetter(t.letter);
  if(storyReady() && !modalOpen) presentStoryEnd();
}
function callLetter(key){
  const m=state.mail[key],{id,person,story}=storyInfo(key);
  if(!knows(id) || m&&m.status!=='later') return false;
  state.mail[key]={status:'new',from:state.day,until:state.day+30};
  logEvent('主线',person.name+'的「'+story.title+'」，30 天内可接。');
  return true;
}
function finishTalk(id){
  const n=currentChapter(),key=n+':'+id;
  if(!chapterTasks(n).some(t=>t.talk===id) || !knows(id) || state.story.talks[key]) return false;
  state.story.talks[key]=1;
  state.npcs[id].favor=Math.min(100,state.npcs[id].favor+4);
  logEvent('主线','见了'+PEOPLE[id].name+'，好感 +4。');
  return true;
}
function presentStoryEnd(n=currentChapter()){
  const c=STORY[n];
  if(!c?.end || state.story.picks[n]!=null || (n===currentChapter()?!storyReady():n>currentChapter())) return false;
  presentEvent({id:'story',scene:String(n),icon:portrait(c.who),kicker:'主线 · 第'+chapterNo(n)+'章 · '+c.title,title:c.end.title,body:c.end.line,
    choices:c.end.picks.map((p,i)=>({choice:'pick'+i,label:p.label,note:p.note}))});
  return true;
}
function settleStory(scene,choice){
  const n=Number(scene),pick=STORY[n]?.end?.picks[Number(choice.slice(4))];
  if(!pick || state.story.picks[n]!=null) return;
  state.story.picks[n]=Number(choice.slice(4));
  logEvent('主线','第'+chapterNo(n)+'章「'+STORY[n].title+'」 · '+pick.done);
  if(n!==currentChapter()) return;
  state.story.chapter++;
  const got=STORY[n].piece?'收好了'+STREETS[STORY[n].piece].name+'的街图':'收下「'+STORY[n].item+'」';
  toast('📖 第'+chapterNo(n)+'章完 · '+got,'ok');
}

/* 界面 */
function chapterNo(n){ return '一二三四五六七八九十'[n-1]; }
function storyCardHTML(){
  const n=currentChapter(),c=STORY[n];
  if(storyEnded()) return '<button class="story-card done" data-action="story"><span>主线 · 完</span><b>一张画完了的街图</b><small>重读故事 ›</small></button>';
  const tasks=storyTasks(n),left=tasks.filter(t=>!t.met),missed=missedPicks();
  return `<button class="story-card" data-action="story">${portrait(c.who)}<span>主线 · 第${chapterNo(n)}章</span><b>${c.title}</b>
    <small>${left.length?left[0].t.text+' · '+left[0].note:'可以收尾了'}</small>
    <i>${tasks.map(t=>`<em class="${t.met?'on':''}"></em>`).join('')}</i>${missed.length?'<u>有 '+missed.length+' 章等你补选结局</u>':''}</button>`;
}
function missedPicks(){
  return STORY.flatMap((c,n)=>c?.end && n<currentChapter() && state.story.picks[n]==null?[n]:[]);
}
function storyMapHTML(){
  return `<div class="street-pieces" aria-label="街图拼到的部分">${STREET_IDS.map(id=>{
    const n=STORY.findIndex(c=>c?.piece===id),got=n<currentChapter();
    return `<div class="${got?'got':''}">${got?miniPlan(id):'<span>？</span>'}<small>${got?STREETS[id].name:'还差这块'}</small></div>`;
  }).join('')}</div>`;
}
function storyTaskHTML({t,met,note}){
  let act='';
  if(!met){
    if(t.goal) act='data-action="go-street" data-street="'+t.goal[1]+'"|去开店';
    else if(t.open) act='data-action="city" data-street="'+t.open+'"|去看看';
    else if(t.letter){
      const {id,person}=storyInfo(t.letter);
      act=!knows(id)?'data-action="city" data-street="'+person.street+'"|去看看':state.mail[t.letter]?.status==='later'?'data-action="call-letter" data-key="'+t.letter+'"|现在就去找':'data-action="person" data-npc="'+id+'"|去见面';
    }
    else if(t.talk) act=knows(t.talk)?'data-action="story-talk" data-npc="'+t.talk+'"|去聊聊':'data-action="city" data-street="'+PEOPLE[t.talk].street+'"|去看看';
    else if(t.rogue) act='data-action="dragon" data-scene="'+(dragonReady(t.rogue)?t.rogue:'tea')+'"|去见他';
    else if(t.sites) act='data-action="changes"|变迁录';
    else if(t.monument) act='data-action="monument"|去投资';
  }
  const [attr,label]=act.split('|');
  return `<div class="story-task ${met?'met':''}"><i>${met?'✓':'○'}</i><span><b>${t.text}</b><small>${note}</small></span>${label?`<button class="btn tiny teal" ${attr}>${label} ›</button>`:''}</div>`;
}
function openStory(n=currentChapter()){
  n=bounded(n,1,currentChapter());
  const c=STORY[n],now=n===currentChapter(),pick=c.end?.picks[state.story.picks[n]];
  const talks=chapterTasks(n).filter(t=>t.talk && state.story.talks[n+':'+t.talk]);
  const before=n>1?STORY[n-1].end.picks[state.story.picks[n-1]]:null;
  openModal(panelHead('第'+chapterNo(n)+'章 · '+c.title,'主线《一张没画完的街图》 · '+STREETS[c.street].name)+
    `<div class="story-open">${portrait(c.who)}<div>${before?`<p class="muted">${before.done}</p>`:''}<p>${c.open}</p></div></div>
    ${now?`<div class="story-tasks">${storyTasks(n).map(storyTaskHTML).join('')}</div>
      <p class="muted">${n<STORY_LAST?'本章收尾后，生意也达标，就能升到 '+(n+1)+' 级「'+LEVELS[n+1].title+'」。':'三件事办完，新地图付印。'}</p>
      ${storyReady()?'<button class="btn gold wide" data-action="story-end" data-chapter="'+n+'">这一章，收个尾 ›</button>':''}`:
      `${talks.map(t=>talkHTML(t.lines)).join('')}
      ${pick?`<div class="letter-paper"><b>${c.end.title} · ${pick.label}</b><br>${pick.done}</div><p class="muted">${pick.note}</p>`:
        c.end?`<button class="btn gold wide" data-action="story-end" data-chapter="${n}">补上这一章的选择 ›</button>`:''}`}
    <div class="section-title">拼到的街图</div>${storyMapHTML()}
    <div class="story-index">${STORY.map((x,i)=>x?`<button class="${i===n?'here':''}" data-action="story" data-chapter="${i}" ${i>currentChapter()?'disabled':''}>${i>currentChapter()?'第'+chapterNo(i)+'章':x.title}</button>`:'').join('')}</div>`,'story');
}
function mainTag(){ return '<em class="main-tag">主线</em>'; }
function storyVisitHTML(id){
  const n=currentChapter(),t=chapterTasks(n).find(t=>t.talk===id);
  if(!t||state.story.talks[n+':'+id]) return '';
  return `<button class="story-visit" data-action="story-talk" data-npc="${id}">${mainTag()}<b>${t.text}</b> ›</button>`;
}
function storyWants(id){
  const n=currentChapter();
  return chapterTasks(n).some(t=>(t.talk===id||t.letter?.slice(0,-1)===id) && !storyTask(n,t).met);
}
function talkHTML(lines){
  return `<div class="story-talk">${lines.map(([who,line])=>who==='me'?`<div class="me"><p>${line}</p></div>`:`<div>${portrait(who)}<p><b>${PEOPLE[who].name}</b>${line}</p></div>`).join('')}</div>`;
}
function openStoryTalk(id){
  const n=currentChapter(),t=chapterTasks(n).find(t=>t.talk===id);
  if(!t||!knows(id)) return;
  openModal(panelHead(t.text,'第'+chapterNo(n)+'章 · '+STORY[n].title)+talkHTML(t.lines)+
    `<div class="confirm-actions"><button class="btn green" data-action="story-talked" data-npc="${id}">记下了</button></div>`);
}
// 结局：七年里的选择、留住和改建的地标，一条条回来。
function epilogueHTML(){
  const lines=storyPicks().map(p=>p.echo);
  const kept=[],changed=[];
  for(const id of streetKeys()) for(const [slot,s] of Object.entries(state.streets[id].sites)){
    if(s.stage!=='done') continue;
    (s.kept?kept:changed).push(STREETS[id].name+BUILDINGS[s.kept?STREETS[id].slots[slot]:s.now].name);
  }
  if(kept.length) lines.push('有些东西没有变：'+kept.join('、')+'。');
  if(changed.length) lines.push('有些地方认不出了：'+changed.join('、')+'。阿婆说，认不出也好，说明有人住。');
  lines.push(...shadyEpilogue());
  return `<div class="epilogue">${storyMapHTML()}${lines.map(l=>'<p>'+l+'</p>').join('')}</div>`;
}
