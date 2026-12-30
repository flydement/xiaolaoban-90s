'use strict';

/* BP 机名录。职务随剧情变化，旧校区搬迁后仍可联系校长。 */
const PEOPLE = {
  principal:{name:'沈文清',job:'中学校长',street:'wutong',gift:'龙井茶',look:'spectacles',color:'#477964',
    perk:'50 好感，学校、学院客源店流水 +8%',say:'小同学把橡皮落在柜台了，麻烦你替他留一天。'},
  director:{name:'周桂芳',job:'街道办主任',street:'wutong',gift:'土特产',look:'bun',color:'#b36041',
    perk:'40 好感可协调检查，80 好感全城租金 −10%',say:'门前三包写到黑板上了。街面整洁，街坊才愿意来。'},
  landlord:{name:'钱阿婆',job:'老街房东',street:'wutong',gift:'桂花糕',look:'granny',color:'#925783',
    perk:'50 好感租金 −5%，80 好感减至 −10%',say:'门牌别钉歪了，这是我家老头子当年一笔笔描的。'},
  police:{name:'严卫国',job:'派出所所长',street:'wutong',gift:'搪瓷杯',look:'cap',color:'#3b648a',
    perk:'50 好感可免费化解街头纠纷，80 好感台风加固免费',say:'挂在车把上的收音机，进店时可别忘了摘。'},
  radio:{name:'林晓燕',job:'电台主持人',street:'wutong',gift:'空白磁带',look:'headset',color:'#974468',
    perk:'50 好感，文娱店流水 +8%，80 好感再加 5%',say:'十点半，拧到九十六点八，今晚我念你的点歌信。'},
  master:{name:'杜长春',job:'火车站站长',street:'station',gift:'怀表',look:'train',color:'#315578',
    perk:'50 好感，站前街流水 +8%，80 好感再加 4%',say:'三分停靠，两分上客，还有一分钟给你卖茶叶蛋。'},
  supplier:{name:'何大勇',job:'供货商',street:'station',gift:'算盘',look:'flat',color:'#785234',
    perk:'50 好感，每笔进货省 15%，80 好感省 25%',say:'先看纸箱底下的生产日期，别只看上面那一层。'},
  foreman:{name:'高兰英',job:'纺织厂厂长',street:'mill',gift:'真丝围巾',look:'bob',color:'#815366',
    perk:'50 好感，建设路流水 +10%，80 好感全城工资补贴 5%',say:'我们三班倒，夜里两点换班的人也想吃碗热乎的。'},
  reporter:{name:'陈见海',job:'晚报摄影记者',street:'mill',gift:'彩色胶卷',look:'camera',color:'#357076',
    perk:'50 好感，每条营业街知名度 +20，80 好感增至 +35',say:'一张底片三十六格，我给老街的每个春天留一格。'},
  captain:{name:'江海燕',job:'轮渡船长',street:'wharf',gift:'帆布包',look:'sailor',color:'#35749b',
    perk:'50 好感，沿江路流水 +10%，80 好感再加 5%',say:'江风一起，把摊头那个红白蓝袋子压住喽。'},
  chair:{name:'董瑞丰',job:'商会会长',street:'wharf',gift:'老钢笔',look:'tie',color:'#846038',
    perk:'50 好感联营巴士两街各多 +4%，80 好感连锁店再加 5%',say:'一张车票两头做生意，总比各家守着自家橱窗好。'},
  mayor:{name:'许明华',job:'市长',street:'plaza',gift:'地方志',look:'glasses',color:'#43687a',
    perk:'50 好感，百花大道流水 +10%，80 好感世纪工程省 20%',say:'要是二十年后回到这里，你希望还能看见什么？'},
  dean:{name:'罗启明',job:'师范教务主任',street:'academy',gift:'英雄墨水',look:'spectacles',color:'#5b6a9c',
    perk:'50 好感，职校南街流水 +8%，80 好感再加 4%',say:'粉笔灰落在肩膀上，别拍，拍了还会落。'},
  developer:{name:'梁少平',job:'新城开发经理',street:'west',gift:'大哥大皮套',look:'tie',color:'#9a6a34',
    perk:'50 好感，西郊新城流水 +8%，80 好感再加 4%',say:'图纸上这儿是条河。别急，明年就挖。'}
};
function newContacts(){
  return Object.fromEntries(Object.keys(PEOPLE).map(id=>[id,{favor:0,lastGiftDay:-99}]));
}
function knows(id){ return !!state.streets[PEOPLE[id].street]; }
function favorRate(id,first,extra=0){
  const v=state.npcs[id].favor;
  return v>=80?first+extra:v>=50?first:0;
}
function socialRate(shop,buildings,network){
  const id=shopStreet(shop), b=bizOf(shop);
  let r=0;
  if(['school','college'].some(k=>b.adapt[k] && hasSource(buildings,[k]))) r+=favorRate('principal',8);
  if(b.sector==='play') r+=favorRate('radio',8,5);
  if(id==='station') r+=favorRate('master',8,4);
  if(id==='mill') r+=favorRate('foreman',10);
  if(id==='wharf') r+=favorRate('captain',10,5);
  if(id==='plaza') r+=favorRate('mayor',10);
  if(id==='academy') r+=favorRate('dean',8,4);
  if(id==='west') r+=favorRate('developer',8,4);
  if(network.chain) r+=favorRate('chair',0,5);
  return r;
}

// 委托的两幕分别在入驻后与上一幕结案后计时。分支会改变回信和纪念品的来历。
const LETTERS = {
  principal:[
    {after:3,title:'铅笔头也有用',line:'校门口的小荣总拿铅笔头写字。我想把几家小店串起来，给孩子们做个小小的补给站。',goal:['sector','retail',1],alt:'印一批借笔卡',item:'三好学生奖状',finish:'小荣把作文写满了两页，题目是《我家门口的店》。'},
    {after:65,title:'最后一张合影',line:'搬家车已经订好。老教室黑板旁的身高线，能不能想个法子留住？',goal:['biz','photo print wenjudian',1],alt:'借台傻瓜相机',item:'毕业留念册',finish:'毕业生在照片背面写了句，十年后还在老校门口见。'}
  ],
  director:[
    {after:9,title:'纳凉会少了板凳',line:'小广场的电视机搬出来了，从后排看只有巴掌大。街坊们想凑点钱把场地整整齐齐。',goal:['work','wutong',1],alt:'租一排竹躺椅',item:'居委会红袖章',finish:'乘凉的人没散场，又帮你把路边的碎纸都捡干净了。'},
    {after:48,title:'关门后的灯火',line:'巷子里新添了灯泡，回家的人绕远路也要来看看。多开几扇亮堂的橱窗吧。',goal:['hard','wutong',3],alt:'认领一排路灯',item:'五好街区搪瓷牌',finish:'灯刚亮，邮递员就认出了你那块店招。'}
  ],
  landlord:[
    {after:17,title:'钥匙上的红绳',line:'还有几间小屋闲着，空太久木门会发潮。你替我挑两位肯长做的掌柜。',goal:['count','wutong',2],alt:'找木匠修门',item:'黄铜钥匙',finish:'钱阿婆打了两套钥匙，仔仔细细系上了红绳。'},
    {after:60,title:'留下自己的铺面',line:'这几年房契换了好几回手。你也该把第一块招牌的根扎下来了。',goal:['owned','all',1],alt:'先帮老人翻修屋顶',item:'蓝皮房产证套',finish:'旧樟木箱腾出来了，她把第一张收条夹在里面。'}
  ],
  police:[
    {after:34,title:'夜巡的热汤',line:'这阵子夜班排得紧，夜巡回来只剩半瓶凉开水。有没有能留个锅底的铺子？',goal:['sector','eat',1],alt:'送两只暖水壶',item:'军绿色水壶',finish:'巡逻队来还碗时，顺路找回了隔壁丢的车铃。'},
    {after:72,title:'车棚里的叮当声',line:'工人下班时车棚挤得水泄不通，二八大杠和小轮车常被推错。咱把车牌统一一下。',goal:['biz','xiuche xiuxiu wujin',1],alt:'订做一套铁牌',item:'自行车车牌',finish:'车棚管理员说，再也不用拿粉笔在挡泥板上写名字了。'}
  ],
  radio:[
    {after:50,title:'今晚点歌给谁',line:'邮袋里有封没有地址的点歌信，说收信人常在街边听歌。找个能放歌的门面，咱们一起播。',goal:['sector','play',1],alt:'借台双卡录音机',item:'手抄歌词本',finish:'第二天两个人一起来还磁带，谁也没肯说信是谁写的。'},
    {after:85,title:'小城金曲榜',line:'听众的选票铺满一桌，缺一家做招牌音像生意的店帮忙，咱们能办场现场倒计时。',goal:['route','play',3],alt:'赞助露天音箱',item:'红色随身听',finish:'播音室的玻璃窗外，几十个年轻人一起数到了零。'}
  ],
  master:[
    {after:2,title:'三分钟的站台',line:'新到一趟慢车，列车员想带几袋方便路上吃的。能在车站附近支个摊子吗？',goal:['count','station',2],alt:'托餐车带货',item:'硬板站台票',finish:'列车员寄回一沓票根，最远一张印着千里外的站名。'},
    {after:52,title:'春运编织袋',line:'旅客嫌拎着大包跑得慢。做个专门伺候过路客的招牌，让他们下车就看见。',goal:['mode','transit',3],alt:'搭一排寄存架',item:'红白蓝编织袋',finish:'车门关上的一刻，旅客隔着玻璃挥了好久的手。'}
  ],
  supplier:[
    {after:16,title:'两条街一张单',line:'我的三轮车每天空着半筐回来。你在两条街卖同一种货，我就能满载来回。',goal:['chain','all',2],alt:'帮忙买条新车胎',item:'复写订货单',finish:'账本上两条街头一回挨在了一起。'},
    {after:78,title:'总仓的卷闸门',line:'南边的货多，北边的铺缺。能不能给我腾间大屋，先把纸箱离地垫高？',goal:['biz','pifabu',1],alt:'帮租一间小库房',item:'木框算盘',finish:'货箱码成了小山，何老板拨了两下算盘，乐出了声。'}
  ],
  foreman:[
    {after:4,title:'汽笛响了三遍',line:'下班铃响了还要赶很远买日用品。能不能让大伙儿在厂门口就把事办了？',goal:['count','mill',3],alt:'组织厂车赶集',item:'蓝布工作帽',finish:'第一天夜班交接，路边亮了三个小摊。'},
    {after:56,title:'师傅带徒弟',line:'老钳工肯教，今年的学徒要有一技之长。你那儿有没有人愿意给他们打个样？',goal:['skill','all',4],alt:'添四套工具',item:'技术能手徽章',finish:'红榜贴上墙时，年轻人挤在一块儿找自己的名字。'}
  ],
  reporter:[
    {after:20,title:'报纸上的老招牌',line:'主编要我找家有绝活的店，拍张带街坊笑脸的头版照片。',goal:['flag','all',1],alt:'买块公益版面',item:'晚报号外',finish:'报纸印出来，老板的笑比店招还醒目。'},
    {after:67,title:'三十六张底片',line:'街景变化得太快，一卷胶片都不够。多拍几种不同的买卖，给以后留个样。',goal:['types','all',12],alt:'冲洗老档案',item:'彩色负片',finish:'底片迎着窗户的光，一整座小城都在手上。'}
  ],
  captain:[
    {after:5,title:'最后一班轮渡',line:'船上的游客总问上岸能去哪里坐坐。给我几个亮灯的门牌号，我好画在票背面。',goal:['count','wharf',3],alt:'印导览地图',item:'蓝边轮渡票',finish:'下船的人拿着小票，沿江一路找到了你的铺子。'},
    {after:50,title:'风里的露天舞会',line:'汽笛一响才开舞。江边的灯还缺几个，码头也需要人手，一块儿把夜场办热闹。',goal:['work','wharf',2],alt:'包一晚灯船',item:'霓虹舞会请柬',finish:'一艘慢船跟着音乐过了桥，岸上又跳起下一支舞。'}
  ],
  chair:[
    {after:22,title:'一票逛两街',line:'把两条街的掌柜凑一块儿难，先让客人坐上同一辆巴士试试。',goal:['bus','all',1],alt:'印联营折页',item:'联营月票',finish:'月票上的两个印戳一红一蓝，孩子们都想集齐。'},
    {after:70,title:'联号的算盘',line:'三条街共用一块金字招牌，顾客走到哪儿都认得，才叫联号。',goal:['chain','all',3],alt:'挂商会招牌',item:'金字小匾',finish:'老掌柜把三份契约订在一起，压上红印泥。'}
  ],
  mayor:[
    {after:7,title:'广场钟声',line:'新广场看着敞亮，周围还没什么人气。把小生意也请进来，别只留大楼。',goal:['count','plaza',4],alt:'办一回惠民集市',item:'广场奠基章',finish:'下班路上的人把空广场走出了一条抄近的小道。'},
    {after:80,title:'给未来的信',line:'市志最后一页留给了店家。选几块真正能留住人的招牌，写写它们是怎么做起来的。',goal:['flag','all',4],alt:'整理城市口述史',item:'千禧年首日封',finish:'市志还留着一页空白，等小城的下一代来写。'}
  ],
  dean:[
    {after:6,title:'晚自习的灯',line:'九点半熄灯，学生们还舍不得走。校门口要是有几家亮到十点的铺子，我也好跟家长交代。',goal:['count','academy',3],alt:'装两盏路灯',item:'借书证',finish:'传达室的大爷说，熄灯以后，校门口比校园里还亮堂。'},
    {after:58,title:'第一份工',line:'毕业分配的名额少了一半，孩子们得自己找事做。你那边要是有老师傅肯带，我把最踏实的几个送过去。',goal:['skill','all',6],alt:'印五百份简历',item:'派遣证',finish:'年底聚餐，六个徒弟凑钱请罗主任吃了一顿，没让他掏钱。'}
  ],
  developer:[
    {after:5,title:'样板间没人看',line:'楼盖好了，晚上亮灯的窗户数得过来。没有铺子，人家不敢搬。你带个头吧。',goal:['count','west',4],alt:'包一趟看房车',item:'售楼处沙盘小树',finish:'头一批住户搬来那天，先问的不是学校，是哪儿有早点。'},
    {after:62,title:'二十年后的房子',line:'图纸上写着“设计年限七十年”。我想让住进来的人二十年后还愿意住。先把底下的街做扎实。',goal:['work','west',3],alt:'种一排香樟',item:'小区平面图',finish:'香樟才齐腰高。梁经理在图纸背面写了一行字：等它长大。'}
  ]
};

const STORY_KEYS=Object.keys(LETTERS).flatMap(id=>[id+'0',id+'1']);
function storyInfo(key){
  const id=key.slice(0,-1), stage=Number(key.slice(-1));
  return {id,stage,person:PEOPLE[id],story:LETTERS[id][stage]};
}
function goalProgress([kind,target,need]){
  const shops=STREET_IDS.includes(target)?streetShops(target):state.shops;
  let now=0, label='';
  const street=STREETS[target]?.name;
  switch(kind){
    case 'sector': label=SECTORS[target].name+'店'; now=shops.filter(s=>bizOf(s).sector===target).length; break;
    case 'count': label=street+'在营店铺'; now=shops.length; break;
    case 'work': label=street+'共建等级合计'; now=Object.values(state.streets[target]?.works||{}).reduce((sum,w)=>sum+workSum(w),0); break;
    case 'hard': label=street+'硬装等级合计'; now=shops.reduce((sum,s)=>sum+s.hard,0); break;
    case 'owned': label='自有门面'; now=shops.filter(s=>!s.rented).length; break;
    case 'biz': {
      const keys=target.split(' ');
      label=keys.map(k=>BIZ[currentBiz(k)].name).join('或');
      now=shops.filter(s=>kinIn(keys,s.bizId)).length; break;
    }
    case 'route': label=SECTORS[target].name+'单店路线点数'; now=Math.max(0,...shops.filter(s=>bizOf(s).sector===target).map(craftRank)); break;
    case 'mode': label='单条车站客源路线等级（如早点摊「车站早市」）'; now=Math.max(0,...shops.map(s=>hasMode(s,target))); break;
    case 'skill': label='服务达 80 的员工'; now=shops.flatMap(s=>s.staff).filter(p=>p.service>=80).length;break;
    case 'types': label='在营业态种类'; now=new Set(shops.map(s=>s.bizId)).size;break;
    case 'chain': {
      label='同一业态跨街数';
      const ids=new Set(shops.map(s=>s.bizId));
      now=Math.max(0,...Array.from(ids,b=>new Set(shops.filter(s=>s.bizId===b).map(shopStreet)).size));break;
    }
    case 'bus': label='运营中的联营巴士'; now=Number(state.link?.until>state.day); break;
    case 'flag': label='专线达到 5 级的招牌店'; now=shops.filter(isFlagship).length; break;
  }
  return {now,need,label,met:now>=need};
}
function letterDue(key){
  const {person,stage,story,id}=storyInfo(key);
  const opening=state.streets[person.street]?.openedDay;
  const prior=state.mail[id+'0'];
  if(opening==null || (stage && prior?.status!=='done')) return null;
  return (stage?prior.doneDay:opening)+story.after;
}
function mailCount(){
  return Object.values(state.mail).filter(m=>m.status==='new'||m.status==='active').length;
}
function postLetters(){
  const arrived=[];
  for(const key of STORY_KEYS){
    const {person,story,id,stage}=storyInfo(key);
    let m=state.mail[key];
    if(m?.status==='done') continue;
    if(m && ['active','new'].includes(m.status) && state.day>=m.until){
      logEvent(phoneNow().word,person.name+'的「'+story.title+'」已过期，30 天后重新邀约。');
      m.status='later';
      m.until=state.day+30;
    }
    if(m && (m.status!=='later'||state.day<m.until)) continue;
    const due=letterDue(key);
    if(due==null || state.day<due || (stage && state.npcs[id].favor<20)) continue;
    state.mail[key]={status:'new',from:state.day,until:state.day+30};
    logEvent(phoneNow().word,person.name+phoneNow().verb+'。「'+story.title+'」30 天内可接。');
    arrived.push(person.name);
  }
  if(arrived.length){
    toast((phoneNow().year<1999?'📟 ':'📱 ')+arrived.slice(0,2).join('、')+(arrived.length>2?'等':'')+phoneNow().verb+'，请查看'+phoneNow().name,'ok');
    if(typeof playCue==='function') playCue(phoneNow().cue);
  }
}
function letterValue(key){
  const {person,stage}=storyInfo(key);
  return round50((stage?2400:750)*STREETS[person.street].level**1.65);
}
function answerLetter(key,action){
  const m=state.mail[key];
  if(!m || !STORY_KEYS.includes(key) || m.until<=state.day || !['active','new'].includes(m.status)) return false;
  const {id,story,person}=storyInfo(key);
  const value=letterValue(key);
  if(action==='take' && m.status==='new'){
    m.status='active';
    m.until=state.day+75;
    logEvent('委托','答应了'+person.name+'的「'+story.title+'」，75 天内办妥并回电。');
  }else if(action==='later' && m.status==='new'){
    m.status='later';
    m.until=state.day+30;
    logEvent(phoneNow().word,'已约好 30 天后再聊「'+story.title+'」。');
  }else{
    if(action==='complete'){
      if(m.status!=='active' || !goalProgress(story.goal).met) return false;
    }else if(action!=='sponsor'||state.cash<value) return false;
    const full=action==='complete', gain=full?26:14;
    state.cash+=full?value:-value;
    state.npcs[id].favor=Math.min(100,state.npcs[id].favor+gain);
    m.status='done'; m.doneDay=state.day; m.choice=action;
    if(full) state.effects.push({label:person.name+'推荐 · '+STREETS[person.street].name+' +15%',street:person.street,mult:1.15,untilDay:state.day+45});
    logEvent('回信',person.name+' · '+story.title+' · '+(full?story.finish:'多谢帮忙'+story.alt+'。')+' 好感 +'+gain+'，收到「'+story.item+'」。');
    toast('收到「'+story.item+'」 · 好感 +'+gain,'ok');
  }
  return true;
}

// 时代大事采用游戏内时间表。效果独立于是否翻阅报纸，避免读档重复发放。
const YEARS = {
  1992:['春风吹过梧桐街','包里揣着第一笔本钱，看看哪间空铺适合挂上你的店招。'],
  1993:['有事请呼我','传呼台业务走俏，传呼台和打字复印店流水 +15%。'],
  1994:['把喜欢的歌录下来','卡带铺、音像店和歌舞厅流水 +18%，怀旧路线走红。'],
  1995:['双休日来了','此后周六也休息，周末全城流水 +10%，文娱另加 10%。'],
  1996:['电脑搬进客厅','电脑行、家电维修流水 +15%，街机和录像厅开始分流。'],
  1997:['舞厅里的彩灯','歌舞厅、照相馆、婚纱影楼和演艺中心本年流水 +20%。'],
  1998:['听见猫叫了吗','小网吧开放。数码路线成型，通信和上网生意升温。'],
  1999:['一张碟换一盒带','录像、磁带与传呼业务退潮，改走数码路线可抵消衰退。'],
  2000:['钟声跨过千禧年','通信商城、电脑行和世纪大厦流水再加 12%，经营可以继续。']
};
const SEASONS = [
  null,
  ['年货大集','家家置办年货，粮油和百货好卖。','liangyou xiaochaoshi zahuo baihuo',22],
  ['春运返程','车站人潮带旺快餐和住宿。','lvguang zaodiantan noodle travel',20],
  ['开学铃声','新书包、新铅笔，校门口又排起长队。','wenjudian baokanting print',15],
  ['春游合影','班级出游，照相馆洗印忙。','photo travel douhua',18],
  ['红双喜','迎亲的自行车队挂满大红花。','wedding caifeng furniture dafandian',24],
  ['球桌挑战赛','录像带回放和台球赛都挤满了人。','taiqui luxiang jieji',18],
  ['汽水要冰的','放假去江边，来瓶冰汽水。','lengyin xiaomaibu skate',24],
  ['露天电影节','晚风一吹，搬板凳抢个好位置。','yingcheng dapaidang karaoke',22],
  ['校园广播站','新生报到，磁带和文印需求旺。','tape yinxiangdian print wenjudian',18],
  ['秋季订货会','一手样品，一手名片。','pifabu expo pc wujin',20],
  ['添件过冬衣','修表换鞋、做大衣，也该修修暖风机了。','xiuxiu caifeng jiadianweixiu',24],
  ['迎新联欢','单位订席，舞厅和演艺中心连开晚场。','music karaoke dajiudian dafandian',25]
];
function eraRate(shop,day=state.day){
  const {year}=getDate(day),id=shop.bizId;
  let rate=0, decline=0;
  if(year>=1993 && ['pager','print'].includes(id)) rate+=15;
  if(year>=1994 && ['tape','yinxiangdian','karaoke'].includes(id)) rate+=18;
  if(year>=1995 && isWeekend(day)) rate+=bizOf(shop).sector==='play'?20:10;
  if(year>=1996 && ['pc','jiadianweixiu'].includes(id)) rate+=15;
  if(year>=1996 && ['jieji','luxiang'].includes(id)) decline+=year>=1998?16:7;
  if(year===1997 && ['karaoke','photo','wedding','music'].includes(id)) rate+=20;
  if(year>=1998 && ['netbar','mobile'].includes(id)) rate+=22;
  if(year>=1999 && ['tape','yinxiangdian','luxiang','pager'].includes(id)) decline+=year>=2000?32:24;
  if(year>=2000 && ['mobile','pc','tower'].includes(id)) rate+=12;
  // 新行当上市后，老行当逐年走下坡；接班的赶上好时候。
  if(aging(id,year)) decline=Math.max(decline,year===heirOf(id).gone-1?28:16);
  if(BIZ[id].from) rate+=15;
  if(year>=1998 && hasMode(shop,'digital')) decline=0;
  else if(hasMode(shop,'retro')) decline=Math.round(decline*.65);
  return rate-decline;
}
function seasonRate(shop,day=state.day){
  const {month,year}=getDate(day),news=seasonIssue(month,year);
  return kinIn(news[2].split(' '),shop.bizId)?news[3]:0;
}
function publishNews(){
  const {month,year,day}=getDate(state.day);
  if(day!==1) return;
  const issue=seasonIssue(month);
  logEvent('晚报',issue[0]+' · '+issue[1]+' 本月相关店铺流水 +'+issue[3]+'%。');
  if(month===1){
    logEvent('街景',annualNews(year)+'，今年首次翻新享七五折。');
    toast(annualNews(year),'ok');
  }
  if(month===1 && eraNews(year)){ logEvent('行当',eraNews(year)+'。');toast(eraNews(year),'ok'); }
  if(month===1 && YEARS[year]){
    logEvent('年代',YEARS[year][0]+' · '+YEARS[year][1]);
    toast('📰 '+year+' · '+YEARS[year][0],'ok');
  }
}
