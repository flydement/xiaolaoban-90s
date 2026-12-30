'use strict';

/* 世道：九十年代不只有霓虹灯。
   每条街有治安，全城有风声。帮派收钱、店里开后门、江湖借贷、街头的事，都从这两个数进出。
   成人题材包括帮派、赌、骗、债、失业和夜场。夜场只写生意和人，不写露骨的内容，画面上只有招牌和门帘。
   孩子不出场，有学校、阅览室、公园的街开不了夜场。玩家可以整套关掉。 */
const ROGUES={
  dragon:{name:'龙哥',job:'本名雷振龙，管着车站到码头的“规矩”',look:'shades',color:'#4a3a52'},
  lender:{name:'九哥',job:'茶楼二楼的账房',look:'shades',color:'#5a4630'},
  host:{name:'梅姐',job:'夜场主持',look:'bun',color:'#6b2f55'}
};
const ORDER_START={wutong:68,station:46,mill:58,wharf:48,plaza:64,academy:66,west:44};
const TOLL_RATE=.04, LOAN_RATE=.1, SWEEP_MONTH=5;
const NATIONAL_SWEEP=[1470,1770]; // 1996 年 4 月到次年 1 月，全国严打
// 后门生意：流水加成写在这里，风险由风声决定。
const SIDES={
  luxiang:['通宵翻录带',26,'后半夜挂块毯子，放没有准映证的翻录带。'],
  yingcheng:['枪版录像',18,'新片还没到，枪版先到了。'],
  tape:['翻录磁带',24,'一盘母带，后屋八台双卡机一起转。'],
  yinxiangdian:['打口碟',24,'边上锯了一道口子的洋碟，懂的人才问价。'],
  taiqui:['押钱的球局',26,'一局五块，墙上的粉笔记的不是分数。'],
  jieji:['后间老虎机',28,'帘子后头三台机器，只让成年人进。'],
  tea:['抽头的牌局',22,'二楼包间的麻将桌，茶钱按局收。'],
  karaoke:['勾兑洋酒',22,'瓶子是真的，酒兑过两道茶水。'],
  ktv:['虚报包时',20,'墙上的钟比外头快一刻钟，没有客人会去对表。'],
  music:['黄牛票',18,'最好的二十个位子，从来不在窗口卖。'],
  dapaidang:['无证散酒',20,'塑料桶装的散白酒，没有厂名。'],
  dafandian:['换标的名酒',18,'老瓶装新酒，封口贴得比原厂还齐。'],
  seafood:['禁渔期江鲜',22,'禁渔的牌子立在江边，鱼从后门进来。'],
  xiaomaibu:['没税票的外烟',20,'柜台下面那条烟，盒子上没有中文。'],
  zahuo:['冒牌洗衣粉',18,'袋子上多印了一笔，不细看看不出来。'],
  baokanting:['地下小报',18,'压在晚报底下的小报，全是编的内幕。'],
  xiaochaoshi:['冒牌日化',16,'洗发水的牌子，比真的多一个点。'],
  xiuche:['来路不明的旧车',24,'钢印磨过的二手车，便宜一半。'],
  clock:['来路不明的手表',22,'表是好表，就是没人说得清从哪儿来。'],
  jiadianweixiu:['旧机翻新',20,'换个壳，擦一擦，旧彩电又成了新的。'],
  pc:['盗版光盘',24,'一张盘装三十个软件，五块钱。'],
  mobile:['水货手机',26,'没有入网许可，便宜八百。'],
  pager:['炒靓号',16,'尾号带八的号码，私下加价。'],
  netbar:['不登记的通宵机',22,'后排二十台，不登记，包夜八块。'],
  print:['代刻公章',22,'电线杆上那串电话，打过来是你后屋。'],
  copyfax:['代办假执照',20,'急着签合同的人，不问证是哪儿办的。'],
  lvguang:['不查证件的房',20,'住店不登记，多收十块。'],
  parcelshop:['夹带的包裹',24,'单子上写的是棉被，分量不太对。'],
  pifabu:['没报关的电器',24,'纸箱上的字被黑笔涂掉了。']
};

// 夜场：歌舞厅和演艺中心后半夜的另一场。只有这两条街可能开，街上来了学生或带孩子的游人就得关。
const NIGHT_BIZ=['karaoke','ktv','music','nightclub','revue'], NIGHT_STREETS=['station','mill'];
const MINOR_CROWDS=['pupil','student','family'];
function nightAllowed(id){
  return NIGHT_STREETS.includes(id) && !streetBuildings(id).some(k=>MINOR_CROWDS.includes(crowdKind(k)));
}
function nightOn(shop){ return shadyOn() && !!shop.night && NIGHT_BIZ.includes(shop.bizId) && nightAllowed(shopStreet(shop)); }

/* 街头的事。每件只发生一次，选什么都算数。
   f 里：cost/gain 按老板级别折算；order 本街治安，heat 风声，face 名声，favor 经办人好感，rate [行业,%,天]，risk [概率,话,罚几倍,停业天数]。 */
const SHADY_SCENES={
  fakeNote:{street:'wutong',who:'police',title:'一张连号的百元',line:'晚上盘账，水印对不上。白天只收过三张大票，你记得那个人的帽子。严所长说，这个月是第十一家了。',picks:[
    {label:'交到派出所，认亏',f:{cost:.4,order:4,face:1,favor:6},done:'严所长把钞票夹进本子，写了你的名字。“肯交的，你是第二个。”',echo:'那张假钞后来成了派出所的教材，底下写着：由热心掌柜上交。'},
    {label:'混在零钱里花出去',f:{order:-4,heat:8,face:-1},done:'它在街上转了四天，又回到你的钱匣子里。你认得那道折痕。',echo:'那张假钞你花出去了。它转了四天又回来，你一直记得那道折痕。'},
    {label:'复印贴在店门口提醒大家',f:{cost:.2,order:3,face:1,rate:['retail',6,30]},done:'整条街都学会了摸水印。那顶帽子再没来过。'}]},
  pyramid:{street:'wutong',who:'director',from:1993,title:'楼上的发财课',line:'阿婆楼上租给了一家“公司”，白天拉着窗帘喊口号。三千九买一台摇摆机，拉两个人就能回本。楼下理发的已经把结婚的钱交了。',picks:[
    {label:'挨家挨户劝人别交钱',f:{order:6,face:2,favor:8},done:'你敲了四十二扇门，挨了六顿骂。有九户把钱要了回来。',echo:'被你拦下的那九户人家，每年腊月都送一条鱼来。'},
    {label:'报给街道办清场',f:{order:8,heat:-4,face:1,favor:5},done:'周主任带人拉开窗帘，屋里坐着六十多个人，没人敢看窗外。'},
    {label:'把店后面的仓库租给他们',f:{gain:4,order:-9,heat:10,face:-2},done:'租金一次付清。两个月后人去楼空，墙上留着一行字：明天会更好。',echo:'仓库墙上那句“明天会更好”，你刷了三遍白灰，天一潮还是会透出来。'}]},
  labor:{street:'station',who:'master',title:'出站口的招工牌',line:'“电子厂，包吃住，月薪六百”。牌子后头停着一辆没牌照的面包车，上车先收三百押金。杜站长说，上星期有人被拉到黑砖窑，走了四天才走回来。',picks:[
    {label:'站在牌子旁边，把实话说给他们听',f:{order:6,face:2,favor:8,grudge:.35},done:'你说了一下午，嗓子哑了。面包车空着开走，司机摇下车窗看了你一眼。',echo:'后来出站口立了块真的招工栏，第一张是你贴的。'},
    {label:'腾间铺子，办个正经职介点',f:{cost:1.2,order:5,face:1,rate:['service',8,45]},done:'头一天来了七十个人，你把板凳全借来了。'},
    {label:'收他们一份场地费',f:{gain:2.5,order:-8,heat:10,face:-2},done:'钱是现结的，票子很新。有个背蛇皮袋的朝你点头，说谢谢老板。',echo:'那个背蛇皮袋的人跟你说过谢谢。你后来在晚报上见过那座砖窑的照片。'}]},
  honeyTrap:{street:'station',who:'master',title:'三楼的敲门声',line:'出差的采购员在招待所认识了一个女人，门刚关上，“丈夫”就带着两个人踹了进来。他交出了公款，不敢报案，在站台上坐了一夜。杜站长说，这个月已经第四个了。',picks:[
    {label:'陪他去报案，替他保密',f:{order:7,face:2,favor:6,heat:-3,grudge:.3},done:'严所长只问了时间和房号。一个星期后，“丈夫”和“妻子”在另一个县被抓，两个人根本不认识。',echo:'那位采购员后来每年寄一张明信片来，从不写寄件人。'},
    {label:'让招待所装猫眼，夜里查登记',f:{cost:.6,order:5,rate:['service',7,40]},done:'三十六个猫眼，装了一个下午。那伙人看了一眼，换了条街。'},
    {label:'这种事，少打听',f:{order:-5,face:-1},done:'他坐早班车走了。站台的长椅上，留着半包没抽完的烟。'}]},
  highway:{street:'station',who:'supplier',title:'国道上的木头',line:'何大勇的货车半夜被横在路上的木头拦下。三个人，两把刀，一车货。他人没事，就是手一直抖，打火机点了七次。',picks:[
    {label:'凑钱，几家货车结队走',f:{cost:1,order:4,face:1,favor:10},done:'五辆车首尾相连，头车挂了盏大灯。那一段路，从此没再出事。',echo:'何大勇的车队后来有了四十辆车，夜里过国道，还是头尾相连。'},
    {label:'陪他去做笔录、画人像',f:{order:7,face:1,favor:6,heat:-4},done:'画像贴出去第九天，有人在修车铺认出了其中一双鞋。'},
    {label:'交买路钱，图个太平',f:{cost:.6,order:-6,rate:['retail',5,30]},done:'货到得很准时。第二个月，价钱涨了一倍。'}]},
  layoff:{street:'mill',who:'foreman',title:'红纸上的三百个名字',line:'优化组合的名单贴在厂门口，红纸，毛笔字。有人站在前面看了一上午，说没找到自己，其实在第二行。高厂长在办公室里没有开灯。',picks:[
    {label:'招两位下来的女工',f:{cost:1,order:6,face:2,favor:10},done:'她们早来了四十分钟，把你的玻璃擦了三遍，才问工资怎么算。',echo:'那两位女工后来自己开了店，招牌上写着：下岗再就业一号。'},
    {label:'替大伙儿把补偿的账算清楚',f:{order:4,face:1,favor:8,heat:3},done:'你和陈见海算到凌晨三点，少发的数目，是四十一万七千。',echo:'那笔四十一万七千的补偿，厂里分了五年，一分没少。'},
    {label:'低价收下抵工资的布',f:{gain:2,order:-5,face:-1},done:'工人拿布抵工资，一匹作价八十，你给三十。她们没还价。'}]},
  copper:{street:'mill',who:'reporter',title:'后半夜的铜',line:'有人推着板车敲你的后门，麻袋里是车间的铜线。你认得他，挡车工老冯，厂里欠了他八个月工资。他说，就这一回。',picks:[
    {label:'劝他推回去，先借他一个月的钱',f:{cost:.5,order:4,face:2},done:'他推着车在厂门口站了很久，最后把麻袋放回了墙根。',echo:'老冯把钱还你的时候，利息是一袋自家种的花生。'},
    {label:'照价收下，什么也不问',f:{gain:2.2,order:-7,heat:12,face:-2,risk:[.35,'保卫科顺着铜线找到了你的后院。',2,4]},done:'你没问，他也没说。板车轮子缺油，响了一路。',echo:'老冯判了两年。那辆板车一直停在你后院，没人来取。'},
    {label:'给保卫科打电话',f:{order:5,heat:-5},done:'保卫科来得很快。老冯看了你一眼，把手伸了出去。',echo:'老冯出来以后，过你的店门口总要绕到马路对面。'}]},
  backstage:{street:'mill',who:'reporter',title:'歌舞团的后台',line:'俱乐部租给了一个外地歌舞团，海报上写的是汇演，过了十二点跳的是脱衣舞。陈见海去后台拍照，被一个叫阿红的演员拦下。她二十九岁，从前是挡车工。她说，拍可以，先帮我们把身份证要回来，团长扣了四个月。',picks:[
    {label:'去把身份证要回来，愿走的帮买车票',f:{cost:1,order:6,face:3,favor:8,grudge:.35},done:'七张身份证，用皮筋捆着。四个人当晚就走了，阿红留下来，说先把钱算清楚。',echo:'阿红后来在省城开了家裁缝铺，招牌照片寄给了你，背面写着：自己的名字，自己的店。'},
    {label:'报案，说有人扣押证件和工钱',f:{order:7,face:1,heat:-5},done:'团长在后门被拦住，皮包里有一沓工资条，没有一张是发出去过的。'},
    {label:'买两张票，看完就走',f:{cost:.1,order:-5,heat:4,face:-1},done:'灯很暗，前排有人在笑。阿红的眼睛一直看着最后一排的安全出口。',echo:'你记得那晚的灯，也记得台上那个人，一直在看出口。'}]},
  nightBoat:{street:'wharf',who:'captain',title:'没开灯的船',line:'江船长说，最近后半夜有船不开灯靠岸，卸的是彩电和外烟，一台比商场便宜一千二。船上的人托她问你，要不要拿一批。',picks:[
    {label:'把船号记下来，交上去',f:{order:8,face:1,favor:8,heat:-6,grudge:.4},done:'三天后江面上亮了一夜的灯。江船长把茶缸往桌上一放：“该开灯的，都开了。”',echo:'那条不开灯的船后来被改成了航标船，天天亮着。'},
    {label:'拿二十台',f:{gain:4,order:-7,heat:16,face:-1,risk:[.4,'缉私队对着编号，一台一台找上门来。',3,5]},done:'箱子上的字用黑笔涂了。二十台，两天卖完。'},
    {label:'不沾这个，也不多嘴',f:{order:-3},done:'你把后窗关上了。马达声响到四点。'}]},
  badWine:{street:'wharf',who:'chair',title:'便宜得不像话的散酒',line:'码头来了一批散白酒，比进价低六成。隔壁县已经有人喝了看不见东西。董会长压低声音：“你店里那两桶，是不是也是这个人送的？”',picks:[
    {label:'当街全倒了，挨家去通知',f:{cost:1.6,order:9,face:3,favor:10},done:'酒顺着台阶流进江里。你跑了二十三家，有一家的桶已经开了，还没卖。',echo:'那年隔壁县死了人，沿江路一个都没有。没人给你发过奖状，可是人人都知道。'},
    {label:'退给贩子，把钱要回来',f:{order:-4,heat:4,face:-1},done:'他很爽快地退了钱，把两桶酒装上车，往下一条街去了。',echo:'那两桶酒去了下一条街。你后来再没打听过。'},
    {label:'先送去化验',f:{cost:.6,order:5,face:1,heat:-3},done:'化验单上一行红字。董会长拿着它，把整条码头的酒桶都贴了封条。'}]},
  shares:{street:'plaza',who:'chair',title:'认购证',line:'广场上排了两天两夜的队，有人用绳子把自己和前面的人绑在一起。一张认购证，黑市已经炒到面值的十倍。有人兜里揣着“庄家的消息”，问你跟不跟。',picks:[
    {label:'拿一笔闲钱，赌一把',f:{cost:3,bet:[.42,8]},done:'你在广场站到天亮，手心里那张纸全湿了。'},
    {label:'给排队的人卖水、卖板凳',f:{gain:1.2,rate:['eat',12,14]},done:'板凳卖了三百条。股票的事你没弄懂，板凳的事很清楚。',echo:'那年炒股票的人，大多没赚过卖板凳的。'},
    {label:'劝老街坊把养老钱留住',f:{order:4,face:2,favor:5},done:'钱阿婆把存折又塞回了枕头底下。“我不懂，我听你的。”'}]},
  brawl:{street:'plaza',who:'mayor',title:'舞厅门口的酒瓶',line:'两拨人在舞厅门口打起来，一个看场子的小伙子头上缝了十一针。他不肯说是谁打的，只说龙哥会管他。他今年二十，领子上还别着劳务市场的牌子。',picks:[
    {label:'垫上医药费，给他找份正经活',f:{cost:1,order:6,face:2},done:'他在你的后厨洗了一个月碗，第一次领到写着自己名字的工资条。',echo:'那个缝了十一针的小伙子，后来当了厨师长，不许店里任何人打架。'},
    {label:'联名请市里给舞厅定个关门时间',f:{order:8,favor:6,rate:['play',-5,30]},done:'过了十二点，广场第一次听得见钟响。'},
    {label:'擦干净地，照常营业',f:{order:-6,heat:4},done:'血迹用冷水擦才掉。第二天晚上，门口站着的换了个人。'}]},
  fakeDegree:{street:'academy',who:'dean',title:'电线杆上的电话',line:'“办证”，后面一串号码，刷了一层又一层。罗主任查出三张假毕业证，其中一张的主人已经在医院上了半年班。',picks:[
    {label:'陪罗主任把三张都追回来',f:{order:6,face:2,favor:10},done:'最后一张在急诊室找到。那个人摘下胸牌，说，我晚上都睡不着。',echo:'学院后来的毕业证上有了编号，第一个查询电话装在你店里。'},
    {label:'出钱，把整条街的电线杆刷干净',f:{cost:.5,order:4,face:1},done:'白漆刷到第三天，又有人来写。你又刷了一遍。'},
    {label:'介绍给要办执照的朋友',f:{gain:1.8,order:-6,heat:12,face:-2,risk:[.3,'刻章的被抓了，本子里记着你的店名。',2,4]},done:'本子上记了一笔介绍费，字很工整。'}]},
  lottery:{street:'academy',who:'police',title:'开码的晚上',line:'巷子里开始传一张印着打油诗的纸，说能猜中今晚的码。实训楼的门卫老周把半年工资押在了一只“羊”上，坐在台阶上等到天亮。',picks:[
    {label:'把老周的账接下来，换他戒了',f:{cost:1.1,order:4,face:2},done:'他把那沓打油诗交给你生炉子。火很旺。',echo:'老周戒了。他把每个月省下的钱换成硬币，存在你店里的一个罐子里。'},
    {label:'带严所长去端了开码的点',f:{order:9,heat:-6,favor:8,grudge:.4},done:'一间裁缝铺的阁楼，三部电话，一本厚账。账上有半条街的名字。'},
    {label:'替他们收单，抽一成',f:{gain:3.2,order:-9,heat:16,face:-3,risk:[.4,'那本账被翻了出来，你的名字在第一页。',3,6]},done:'头一晚就抽了不少。有人问你，羊还能不能追。',echo:'追码追没了房子的那家人，搬走时把钥匙挂在了你的门把手上。'}]},
  demolish:{street:'west',who:'developer',title:'断了电的那一家',line:'整片都拆平了，中间还剩一栋小楼。水停了，电断了，夜里有人往院子里扔砖。梁经理说不是他的人，可他没有看你。',picks:[
    {label:'拉一根电线过去，再请记者来',f:{cost:.6,order:7,face:3,favor:-6,grudge:.4},done:'灯亮的时候，楼里的老太太在窗口站了很久。第二天，扔砖的没再来。',echo:'那栋小楼最后按新价补了钱。拆的那天，老太太把灯泡拧下来送给了你。'},
    {label:'坐下来，替两边谈一个价',f:{cost:1,order:5,face:1,favor:8},done:'谈了四个晚上。梁经理加了两成，老太太要求留一棵枣树。'},
    {label:'劝她早点搬，好让新街开张',f:{gain:2.5,order:-6,face:-2,favor:6},done:'她搬走的那天没有说话，回头看了三次。',echo:'新城的街心那块地，原来有栋小楼和一棵枣树。现在没有人记得了，你记得。'}]},
  wages:{street:'west',who:'developer',title:'包工头跑了',line:'腊月将近，工棚里四十七个人，等了一个星期，等来一间空办公室。他们没有闹，就坐在你的店门口，怕挡着生意，还往两边让了让。',picks:[
    {label:'先垫路费，让人回家过年',f:{cost:2.2,order:8,face:3,favor:4},done:'四十七张借条，有的按手印，有的画了个圈。开春以后，还回来四十四张。',echo:'四十七张借条，还回来四十四张。另外三张你一直留着，怕他们哪天找来。'},
    {label:'带他们去劳动局，坐着等',f:{order:5,face:2,heat:2},done:'坐到第三天，有人出来问，你们是哪个工地的。'},
    {label:'拉下卷帘门，等他们散了',f:{order:-7,face:-2},done:'第二天开门，台阶扫得干干净净，垃圾装在一个水泥袋里。',echo:'那年冬天他们走的时候，把你门口的台阶扫干净了。'}]}
};
const DRAGON={
  tea:{title:'龙哥的茶局',line:'茶楼包间，一张桌子，两只杯子。龙哥把金链子塞进领口，亲手给你倒茶。“街上的事，总得有人管。你有铺子，我有人。一起做，还是各做各的？”',picks:[
    {label:'入伙，在他的场子里占一份',f:{gain:6,heat:22,allOrder:-6,face:-3},done:'他笑了，杯子碰得很响。出门的时候，下楼的人都给你让路。',echo:'你和龙哥喝过一杯茶。那条楼梯上的人给你让过路，你后来宁愿自己挤。'},
    {label:'把茶喝完，话说清楚：各做各的',f:{face:1,heat:-4},done:'你放下杯子，说家里等着盘账。他没拦你，只说，茶钱他付。',echo:'那杯茶你喝完了，话也说清楚了。茶钱是龙哥付的。'},
    {label:'口袋里开着录音机',f:{heat:-18,allOrder:4,face:1,police:15,grudge:.6},done:'一盘九十分钟的磁带，严所长听了两遍。第二遍，他把门关上了。',echo:'那盘磁带还锁在派出所的柜子里，标签上写的是：邓丽君精选。'}]},
  last:{title:'第二个被捞上来的人',line:'风声一天比一天紧，龙哥来找你，一个人，没戴链子。他站在柜台外面，问能不能借一晚。“出了这条街，我没有认识的人。”墙上挂着那顶水手帽，他看见了，忽然不说话了。',picks:[
    {label:'把帽子取下来，放到他手里',f:{allOrder:14,heat:-30,face:3,police:8},done:'“八三年秋天，江里捞上来三个人。我是第二个。”他坐了很久。天亮的时候，自己走去了派出所。',echo:'龙哥判了九年。每年秋天，码头会收到一封信，里面只有一支蓝铅笔。'},
    {label:'给严所长打电话，愿意作证',f:{allOrder:10,heat:-20,face:2,police:15,reward:2},done:'他听见你拨号，没有跑。“应该的。”他说，然后把身份证放在了柜台上。',echo:'你在法庭上说了四十分钟。龙哥从头到尾没有看你，只在最后点了一下头。'},
    {label:'给他一张去南方的票',f:{gain:6,heat:18,allOrder:3,face:-2},done:'他留下一个信封，走后门。火车是三点四十的。第二天街上少了很多人，也安静了很多。',echo:'龙哥坐上了三点四十的火车。你有时候还会听见后门响，每次都是风。'}]}
};
const TOLL_LINES={
  wutong:'三个穿花衬衫的把你店里的凳子坐满了，一人要一瓶汽水，没有付钱。“这条街，以后我们照看。”',
  station:'“车站这一片，灯泡碎了、玻璃碎了，都得有人管。”他说着，用打火机轻轻敲你的橱窗。',
  mill:'发薪日，厂门口站了几个生面孔。他们不拦工人，只拦掌柜。',
  wharf:'有人往你门口卸了一筐死鱼，然后客客气气地敲门，问要不要帮忙搬走。',
  plaza:'西装，皮鞋，名片上印着“安保顾问”。茶还没凉，价钱已经写在了名片背面。',
  west:'新街还没通路灯。昨晚三家卷帘门被喷了同一个电话号码。'
};
const SHADY_NEWS={1992:'本市开展集中整治车匪路霸，请司机结伴夜行。',1993:'多地出现“摇摆机”传销，工商部门提醒：高回报必有诈。',1994:'警方通报：百元假钞近期频现，收款请看水印。',
  1995:'纺织系统再就业服务站挂牌，首日登记四百余人。',1996:'严打专项行动展开，举报电话二十四小时值守。',1997:'假酒专项检查覆盖全市，散装白酒须验证入市。',
  1998:'海关通报打私成果，水货家电集中销毁。',1999:'民工工资专户试点，欠薪企业将上黑名单。',2000:'老街治安联防十周年，掌柜们自己的巡逻队。'};

function newShady(on=null){
  return {on,heat:0,face:0,order:{},toll:{},done:{},next:40,loan:null,grudge:null,partner:false,dragon:{},raids:0,
    nightNext:0,nightLast:null,wishes:{},dice:{day:-1,n:0,net:0}};
}
function readShady(raw,s){
  const z=newShady();
  if(!raw||typeof raw!=='object') return {...z,next:s.day+20};
  z.on=typeof raw.on==='boolean'?raw.on:null;
  z.heat=bounded(raw.heat,0,100);z.face=bounded(raw.face,-99,99);z.raids=bounded(raw.raids,0,9999);
  z.next=bounded(raw.next,0,s.day+60);
  z.partner=raw.partner===true;
  for(const id of Object.keys(s.streets)){
    if(Number.isFinite(raw.order?.[id])) z.order[id]=bounded(raw.order[id],0,100);
    if(['pay','no','over'].includes(raw.toll?.[id])) z.toll[id]=raw.toll[id];
  }
  for(const k of Object.keys(SHADY_SCENES)) if([0,1,2].includes(raw.done?.[k])) z.done[k]=raw.done[k];
  if(raw.done?.sweep===1) z.done.sweep=1;
  for(const k of Object.keys(DRAGON)) if([0,1,2].includes(raw.dragon?.[k])) z.dragon[k]=raw.dragon[k];
  z.nightNext=bounded(raw.nightNext,0,s.day+40);
  if(Object.hasOwn(NIGHT_SCENES,raw.nightLast)) z.nightLast=raw.nightLast;
  for(const k of Object.keys(TROUPE)) if(raw.wishes?.[k]) z.wishes[k]=1;
  if(raw.dice) z.dice={day:bounded(raw.dice.day,-1,s.day),n:bounded(raw.dice.n,0,DICE_PLAYS+3),net:numberOr(raw.dice.net)};
  if(raw.loan && numberOr(raw.loan.sum)>0) z.loan={sum:bounded(raw.loan.sum,1,1e8),from:bounded(raw.loan.from,0,s.day),missed:bounded(raw.loan.missed,0,3)};
  if(raw.grudge && s.streets[raw.grudge.street]) z.grudge={street:raw.grudge.street,day:bounded(raw.grudge.day,0,s.day+30)};
  return z;
}
function shadyOn(){ return state.shady.on===true; }
function shadyUnit(){ return round50(500*state.level**1.6); }
function orderOf(id){ return state.shady.order[id]??ORDER_START[id]; }
function shiftOrder(id,n){ if(state.streets[id]) state.shady.order[id]=bounded(orderOf(id)+n,0,100); }
function shiftHeat(n){ state.shady.heat=bounded(state.shady.heat+n,0,100); }
function orderName(n){ return n<35?'很乱':n<50?'乱':n<70?'平常':n<82?'安稳':'夜不闭户'; }
// 治安差，天黑没人逛；治安好，晚上也有人。
function orderRate(id){
  if(!shadyOn()) return 0;
  const n=orderOf(id);
  return n<50?-(50-n)/4:n>=82?4:0;
}
function sideOf(shop){ return Object.hasOwn(SIDES,shop.bizId)?SIDES[shop.bizId]:null; }
function sideRate(shop){ return shadyOn() && shop.side && sideOf(shop)?sideOf(shop)[1]:0; }
function sideShops(){ return shadyOn()?state.shops.filter(s=>sideRate(s)||nightRate(s)):[]; }
function dealNames(s){ return [sideRate(s)&&sideOf(s)[0],nightRate(s)&&'午夜场'].filter(Boolean).join('、'); }
function shutDeals(s){ s.side=false;s.night=false; }
function sweeping(day=state.day){ return getDate(day).month===SWEEP_MONTH || day>=NATIONAL_SWEEP[0]&&day<NATIONAL_SWEEP[1]; }
function raidChance(day=state.day){
  return Math.min(.75,(.04+state.shady.heat/160)*(sweeping(day)?2:1)*(state.npcs.police.favor>=50?.7:1)*(ownsAdult('mansion')?.7:1));
}
function setNight(id,on){
  const s=findShop(id);
  if(!s || !shadyOn() || !!s.night===on || on && !(NIGHT_BIZ.includes(s.bizId) && nightAllowed(shopStreet(s)))) return false;
  s.night=on;
  if(on){
    s.club=clubOf(s);state.shady.nightNext=Math.max(state.shady.nightNext,state.day+10);
    shiftHeat(6);state.shady.face=bounded(state.shady.face-1,-99,99); }
  logEvent('世道',shopLabel(s)+(on?'挂起门帘，开了午夜场。':'撤了午夜场。'));
  return true;
}
function closedFor(shop){
  return Math.max(0,...activeEffects().filter(e=>e.shop===shop.id && e.mult===0).map(e=>e.untilDay-state.day));
}
function shutShop(shop,days,why){
  state.effects.push({label:shopLabel(shop)+' · '+why,street:shopStreet(shop),shop:shop.id,biz:null,mult:0,untilDay:state.day+days});
}
function setSide(id,on){
  const s=findShop(id);
  if(!s || !shadyOn() || !sideOf(s) || !!s.side===on) return false;
  s.side=on;
  if(on){ shiftHeat(3);state.shady.face=bounded(state.shady.face-1,-99,99); }
  logEvent('世道',shopLabel(s)+(on?'开了后门：':'关了后门：')+sideOf(s)[0]+'。');
  return true;
}

/* 月底：帮派抽成、分红、借款利息和临检都从当月结清。 */
function shadyMonth(){
  if(!shadyOn()) return;
  const z=state.shady,charge=(id,n)=>{ state.streets[id].closedCosts+=n;state.closedCosts+=n; };
  for(const s of nightClubs()) clubMonth(s,charge);
  for(const id of streetKeys()){
    const st=state.streets[id],mine=sideShops().filter(s=>shopStreet(s)===id).reduce((n,s)=>n+(nightRate(s)?2:1),0);
    if(z.toll[id]==='pay'){
      const fee=Math.round(st.monthRevenue*TOLL_RATE);
      if(fee){ charge(id,fee);logEvent('世道',STREETS[id].name+'交了 '+money(fee)+' “看场费”。'); }
    }
    const drift=Math.sign(ORDER_START[id]-orderOf(id))*Math.min(1,Math.abs(ORDER_START[id]-orderOf(id)));
    shiftOrder(id,drift+(workBreakdown(id).safe||0)-Math.min(6,mine*2)-(z.toll[id]==='pay'?2:0));
  }
  if(z.partner){ state.cash+=shadyUnit();shiftHeat(6);logEvent('世道','龙哥的场子分来 '+money(shadyUnit())+'。'); }
  const venues=adultShops(),open=[...new Set([...sideShops(),...venues])];
  shiftHeat(Math.min(40,venues.reduce((n,s)=>n+bizOf(s).heat,0)+open.reduce((n,s)=>n+(sideRate(s)?5:0)+(nightRate(s)?SHOWS[clubOf(s).show][2]:0),0))-6);
  const p=raidChance(state.day-1);
  for(const s of open){
    if(Math.random()>=Math.min(.85,p*(nightRate(s)?1.6:1))) continue;
    const fine=Math.max(shadyUnit(),Math.round(predictedDaily(s)*(sideRate(s)+nightRate(s)+(bizOf(s).adult?30:0))/100*25)),what=dealNames(s)||'超范围经营';
    if(s.club) s.club.fame=Math.max(0,s.club.fame-20);
    shutDeals(s);s.prosperity=Math.max(0,s.prosperity-8);
    charge(shopStreet(s),fine);shutShop(s,6,'查封整顿');
    shiftHeat(-18);z.raids++;
    logEvent('世道',shopLabel(s)+'的「'+what+'」被查，罚 '+money(fine)+'，停业 6 天。');
    toast('🚨 '+shopLabel(s)+'被查封 6 天，罚 '+money(fine),'warn');
    break; // 一个月最多端一处，其余的会收到风声。
  }
  if(z.loan) charge(FIRST_STREET,Math.round(z.loan.sum*LOAN_RATE));
}
// 利息已经扣过。账上见红，九哥的人就上门。
function shadyAfterMonth(){
  const z=state.shady;
  if(!shadyOn() || !z.loan) return;
  if(state.cash>=0){ z.loan.missed=0;return; }
  z.loan.missed++;
  const shop=[...state.shops].sort((a,b)=>b.equip-a.equip||a.id-b.id)[0];
  if(!shop) return;
  if(z.loan.missed<3){
    shutShop(shop,3,'被人堵门');shiftOrder(shopStreet(shop),-4);
    logEvent('世道','九哥的人坐在'+shopLabel(shop)+'门口要账，停业 3 天。');
    toast('九哥的人上门要账，'+shopLabel(shop)+'停业 3 天','warn');
  }else{
    shop.equip=0;shop.fitouts=readFitouts(shop.fitouts,shop);shutShop(shop,8,'设备被搬走');z.loan=null;
    logEvent('世道','九哥搬走了'+shopLabel(shop)+'的全部设备抵债，两清。');
    toast('设备被搬走抵债，借款两清','warn');
  }
}
function loanLimit(){ return shadyUnit()*20; }
function takeLoan(){
  if(!shadyOn() || state.shady.loan || !state.shops.length) return false;
  state.shady.loan={sum:loanLimit(),from:state.day,missed:0};
  state.cash+=loanLimit();shiftHeat(4);
  logEvent('世道','在茶楼二楼借了 '+money(loanLimit())+'，月息 10%。');
  return true;
}
function repayLoan(){
  const l=state.shady.loan;
  if(!l || state.cash<l.sum) return false;
  state.cash-=l.sum;state.shady.loan=null;
  logEvent('世道','还清九哥 '+money(l.sum)+'，借条当面撕了。');
  return true;
}

/* 出事的顺序：报复、严打、收钱、街头的事。每次只来一件。 */
function dragonGone(){ return state.shady.dragon.last!=null; }
function tollStreet(){
  const z=state.shady;
  if(dragonGone() || z.partner || Object.values(z.toll).filter(t=>t==='no').length>=3) return null;
  return streetKeys().find(id=>TOLL_LINES[id] && !z.toll[id] && state.day>=state.streets[id].openedDay+40 && streetShops(id).length>=2)||null;
}
function shadyPool(){
  const year=getDate(state.day).year;
  return Object.keys(SHADY_SCENES).filter(k=>{
    const e=SHADY_SCENES[k];
    return state.shady.done[k]==null && year>=(e.from||0) && state.streets[e.street] && streetShops(e.street).length>=1;
  });
}
function tickShady(){
  const z=state.shady;
  if(!shadyOn()) return;
  for(const s of state.shops) if(s.night && !nightOn(s)){
    s.night=false;
    logEvent('世道',STREETS[shopStreet(s)].name+'来了带孩子的客人，'+bizOf(s).name+'的午夜场停了。');
  }
  if(modalOpen || !state.shops.length) return;
  if(z.grudge && state.day>=z.grudge.day) return void presentSmash();
  if(!z.done.sweep && state.day>=NATIONAL_SWEEP[0] && state.day<NATIONAL_SWEEP[1]) return void presentSweep();
  if(tickNight()) return;
  if(state.day<z.next) return;
  z.next=state.day+26+randInt(0,12);
  const toll=tollStreet(),pool=shadyPool();
  if(toll) presentToll(toll);
  else if(pool.length) presentShady(pool[randInt(0,pool.length-1)]);
}
function effectNote(f,who){
  const u=shadyUnit(),part=[];
  const add=(n,name,flip)=>{ if(n) part.push(name+' '+(n>0?'+':'−')+Math.abs(n)); };
  if(f.gain) part.push('到手 '+money(f.gain*u));
  if(f.reward) part.push('奖金 '+money(f.reward*u));
  if(f.bet) part.push(Math.round(f.bet[0]*100)+'% 拿回 '+money(f.bet[1]*u)+'，其余血本无归');
  add(f.order,'本街治安');add(f.allOrder,'各街治安');add(f.heat,'风声');add(f.face,'名声');add(f.mood,'班底心气');add(f.fame,'夜场名头');
  if(f.favor) add(f.favor,PEOPLE[who].name+'好感');
  if(f.police) add(f.police,PEOPLE.police.name+'好感');
  if(f.rate) part.push('本街'+SECTORS[f.rate[0]].name+'店流水 '+(f.rate[1]>0?'+':'−')+Math.abs(f.rate[1])+'% · '+f.rate[2]+' 天');
  if(f.risk) part.push(Math.round(f.risk[0]*100)+'% 会出事');
  if(f.grudge) part.push('可能招来报复');
  return part.join(' · ')||'没有别的影响';
}
function rogueChoices(picks,who){
  return picks.map((p,i)=>{
    const cost=Math.round((p.f.cost||0)*shadyUnit()),poor=cost>0&&state.cash<cost;
    return {choice:'pick'+i,label:p.label+(cost?'（−'+money(cost)+'）':''),note:poor?'现钱不够':effectNote(p.f,who),disabled:poor};
  });
}
function presentShady(key){
  const e=Object.hasOwn(SHADY_SCENES,key)?SHADY_SCENES[key]:null;
  if(!e || !shadyOn() || !state.streets[e.street] || state.shady.done[key]!=null) return false;
  presentEvent({id:'shady',scene:key,icon:portrait(e.who),kicker:'世道 · '+STREETS[e.street].name,title:e.title,body:e.line,choices:rogueChoices(e.picks,e.who)});
  return true;
}
function presentDragon(key){
  if(!shadyOn() || !Object.hasOwn(DRAGON,key) || state.shady.dragon[key]!=null || !dragonReady(key)) return false;
  const e=DRAGON[key];
  presentEvent({id:'dragon',scene:key,icon:portrait('dragon'),kicker:'世道 · 龙哥',title:e.title,body:e.line,choices:rogueChoices(e.picks)});
  return true;
}
function dragonReady(key){ return key==='tea'?currentChapter()>=5:currentChapter()>=8 && state.shady.dragon.tea!=null; }
function applyRogue(p,street,who,target){
  const f=p.f,u=shadyUnit(),z=state.shady;
  state.cash+=Math.round(((f.gain||0)+(f.reward||0)-(f.cost||0))*u);
  if(f.order && street) shiftOrder(street,f.order);
  if(f.allOrder) for(const id of streetKeys()) shiftOrder(id,f.allOrder);
  shiftHeat(f.heat||0);z.face=bounded(z.face+(f.face||0),-99,99);
  const warm=(id,n)=>{ state.npcs[id].favor=bounded(state.npcs[id].favor+n,0,100); };
  if(f.favor && who) warm(who,f.favor);
  if(f.police) warm('police',f.police);
  if(f.rate) state.effects.push({label:p.label+' · '+SECTORS[f.rate[0]].name+(f.rate[1]>0?' +':' −')+Math.abs(f.rate[1])+'%',street,
    biz:Object.values(BIZ).filter(b=>b.sector===f.rate[0]).map(b=>b.id),mult:1+f.rate[1]/100,untilDay:state.day+f.rate[2]});
  if(f.grudge && Math.random()<f.grudge && !dragonGone()) z.grudge={street:street||streetKeys().at(-1),day:state.day+8+randInt(0,8)};
  let tail=p.done;
  if(f.bet){
    const won=Math.random()<f.bet[0];
    if(won) state.cash+=Math.round(f.bet[1]*u);
    tail+=won?' 中签了。到手 '+money(f.bet[1]*u)+'，腿是软的。':' 没中。广场上的纸片扫了三车。';
  }
  if(f.risk && Math.random()<f.risk[0]){
    const shop=target||streetShops(street)[0]||state.shops[0],fine=Math.round(f.risk[2]*u);
    state.cash-=fine;shiftHeat(-8);if(shop) shutShop(shop,f.risk[3],'配合调查');
    tail+=' '+f.risk[1]+'罚 '+money(fine)+'，停业 '+f.risk[3]+' 天。';
  }
  return tail;
}
function presentToll(id){
  if(!shadyOn() || !TOLL_LINES[id] || !state.streets[id] || state.shady.toll[id]) return false;
  const police=state.npcs.police.favor>=30,many=streetShops(id).length>=4||state.npcs.director.favor>=30,cost=shadyUnit(),rich=state.cash>=cost;
  presentEvent({id:'toll',scene:id,icon:portrait('dragon'),kicker:'世道 · '+STREETS[id].name,title:'有人来收“看场费”',body:TOLL_LINES[id],choices:[
    {choice:'pay',label:'按月交，图个清静',note:'每月抽本街流水 '+TOLL_RATE*100+'% · 本街治安每月 −2 · 名声 −1'},
    {choice:'report',label:'当面打电话给严所长',note:police?'本街治安 +8 · 严所长好感 +4 · 35% 遭报复':'需严所长好感 30',disabled:!police},
    {choice:'union',label:'叫上左邻右舍，一起不交（−'+money(cost)+'）',note:!many?'需本街 4 家店，或周主任好感 30':rich?'挂起联防铜锣 · 本街治安 +12 · 名声 +2 · 10% 遭报复':'现钱不够',disabled:!many||!rich},
    {choice:'stand',label:'一个人顶着，不交',note:'名声 +1 · 65% 遭报复'}]});
  return true;
}
function settleToll(id,choice){
  const z=state.shady,odds={report:.35,union:.1,stand:.65}[choice]||0;
  z.toll[id]=choice==='pay'?'pay':'no';
  z.face=bounded(z.face+{pay:-1,report:0,union:2,stand:1}[choice],-99,99);
  if(choice==='report'){ shiftOrder(id,8);state.npcs.police.favor=bounded(state.npcs.police.favor+4,0,100); }
  if(choice==='union'){ state.cash-=shadyUnit();shiftOrder(id,12); }
  if(Math.random()<odds) z.grudge={street:id,day:state.day+6+randInt(0,8)};
  logEvent('世道',STREETS[id].name+' · '+{pay:'答应按月交看场费。',report:'严所长骑着摩托来了，那几个人先走了。',union:'掌柜们在门口挂了一排铜锣，一家响，家家响。',stand:'你没交。他们笑了笑，记下了门牌。'}[choice]);
}
function stopToll(id){
  const z=state.shady;
  if(z.toll[id]!=='pay') return false;
  z.toll[id]='no';z.face=bounded(z.face+1,-99,99);
  if(Math.random()<.6 && !dragonGone()) z.grudge={street:id,day:state.day+6+randInt(0,8)};
  logEvent('世道',STREETS[id].name+'不再交看场费。');
  return true;
}
function presentSmash(savedId){
  const z=state.shady,g=z.grudge;
  if(!g) return false;
  const shops=streetShops(g.street);
  if(!shops.length || dragonGone()){ z.grudge=null;return false; }
  if(savedId==null && orderOf(g.street)>=72){
    z.grudge=null;shiftOrder(g.street,2);
    logEvent('世道','半夜有人摸到'+STREETS[g.street].name+'，被联防队的手电照了个正着。');
    toast('联防队半夜拦下了来砸店的人','ok');
    return false;
  }
  const shop=findShop(savedId)||shops[randInt(0,shops.length-1)],cost=shadyUnit(),rich=state.cash>=cost;
  presentEvent({id:'smash',shopId:shop.id,icon:portrait('dragon'),kicker:'世道 · '+shopLabel(shop),title:'一地玻璃',
    body:'凌晨三点，邻居敲醒了你。橱窗碎了，柜台翻在地上，墙上用红漆写着两个字：懂了？',choices:[
    {choice:'fix',label:'连夜收拾，明天照开（−'+money(cost)+'）',note:rich?'停业 1 天':'现钱不够',disabled:!rich},
    {choice:'report',label:'什么都别动，等严所长来取证',note:'停业 5 天 · 本街治安 +6 · 严所长好感 +5'},
    {choice:'bow',label:'去茶楼赔个不是',note:'停业 2 天 · 今后每月交看场费 · 名声 −2'}]});
  return true;
}
function settleSmash(shopId,choice){
  const z=state.shady,shop=findShop(shopId),id=z.grudge?.street;
  z.grudge=null;
  if(!shop||!id) return;
  if(choice==='fix') state.cash-=shadyUnit();
  if(choice==='report'){ shiftOrder(id,6);state.npcs.police.favor=bounded(state.npcs.police.favor+5,0,100); }
  if(choice==='bow'){ z.toll[id]='pay';z.face=bounded(z.face-2,-99,99); }
  const days={fix:1,report:5,bow:2}[choice];
  shutShop(shop,days,'橱窗被砸');
  logEvent('世道',shopLabel(shop)+'被砸，停业 '+days+' 天。');
}
function presentSweep(){
  const n=sideShops().length;
  presentEvent({id:'sweep',icon:portrait('police'),kicker:'世道 · 全国严打',title:'街口的大喇叭',body:'“从重从快”四个字刷上了围墙。严所长把帽子放在你柜台上，说这回不一样，到明年一月为止，谁的面子都不好使。',choices:[
    {choice:'close',label:n?'关掉全部 '+n+' 处后门生意':'本来就没有后门，请他喝杯茶',note:'风声归零 · 各街治安 +8 · 名声 +1'},
    {choice:'keep',label:'点点头，照旧',note:'风声 +10 · 严打期间临检概率翻倍'}]});
  return true;
}
function settleSweep(choice){
  state.shady.done.sweep=1;
  if(choice==='keep'){ shiftHeat(10);return; }
  for(const s of sideShops()) shutDeals(s);
  state.shady.heat=0;state.shady.face=bounded(state.shady.face+1,-99,99);
  for(const id of streetKeys()) shiftOrder(id,8);
  logEvent('世道','严打开始，全城后门生意都关了。');
}
function settleShady(evt,choice){
  const z=state.shady,i=Number(choice.slice(4));
  if(evt.id==='toll') return settleToll(evt.scene,choice);
  if(evt.id==='smash') return settleSmash(evt.shopId,choice);
  if(evt.id==='sweep') return settleSweep(choice);
  if(['night','wish'].includes(evt.id)) return settleNight(evt,i);
  const e=evt.id==='dragon'?DRAGON[evt.scene]:SHADY_SCENES[evt.scene],p=e.picks[i];
  if(evt.id==='dragon'){
    z.dragon[evt.scene]=i;
    if(evt.scene==='tea' && i===0){
      z.partner=true;
      for(const id of Object.keys(z.toll)) if(z.toll[id]==='pay') z.toll[id]='over';
    }
    if(evt.scene==='last'){
      z.partner=false;z.grudge=null;
      for(const id of Object.keys(z.toll)) z.toll[id]='over';
    }
  }else z.done[evt.scene]=i;
  const text=applyRogue(p,e.street,e.who);
  logEvent('世道',e.title+' · '+text);
  shadyAfter={title:e.title,who:evt.id==='dragon'?'dragon':e.who,text,note:effectNote(p.f,e.who),story:evt.id==='dragon'};
}
let shadyAfter=null;
// 沙盒：本街还没演过的事，轮完再从头来。
function stageShady(){
  const id=activeStreet(),keys=Object.keys(SHADY_SCENES).filter(k=>SHADY_SCENES[k].street===id);
  if(!shadyOn() || !keys.length) return false;
  if(keys.every(k=>state.shady.done[k]!=null)) for(const k of keys) delete state.shady.done[k];
  return presentShady(keys.find(k=>state.shady.done[k]==null));
}
function restoreShady(d){
  switch(d.id){
    case 'shady': return presentShady(d.scene);
    case 'night': return presentNight(d.scene,d.shopId);
    case 'wish': return presentWish(d.shopId,d.scene);
    case 'dragon': return presentDragon(d.scene);
    case 'toll': return presentToll(d.scene);
    case 'smash': return presentSmash(d.shopId);
    case 'sweep': return shadyOn() && !state.shady.done.sweep && presentSweep();
  }
  return false;
}
// 选完以后给一段收尾，不只弹个提示。
function openShadyAfter(){
  const a=shadyAfter;
  shadyAfter=null;
  if(!a) return;
  openModal(panelHead(a.title,'世道')+`<div class="story-open">${portrait(a.who)}<div><p>${a.text}</p><p class="muted">${a.note}</p></div></div>
    <div class="confirm-actions"><button class="btn green" data-action="${a.story?'story':a.shop?'club':'close-modal'}" data-shop="${a.shop||''}">${a.story?'回到主线':a.shop?'回到夜场':'回到街上'}</button></div>`);
}

/* 界面 */
function shadyWord(){
  const n=state.shady.heat;
  return n<15?'风平浪静':n<40?'有人在打听':n<65?'盯上你了':'随时会来';
}
function shadyCardHTML(){
  if(state.shady.on===null && !tourReturn) return '<button class="shady-card ask" data-action="shady"><span>新内容 · 成人向</span><b>世道</b><small>帮派、骗局、下岗、严打，默认没开。看看 ›</small></button>';
  if(!shadyOn()) return '';
  const rough=streetKeys().filter(id=>orderOf(id)<50).length,z=state.shady;
  const bits=[rough?rough+' 条街不太平':'街面太平',sideShops().length?'后门 '+sideShops().length+' 处':'',z.loan?'欠九哥 '+shortMoney(z.loan.sum):''].filter(Boolean);
  return `<button class="shady-card" data-action="shady"><span>世道${sweeping()?' · 治安整治中':''}</span><b>风声 ${z.heat} · ${shadyWord()}</b><small>${bits.join(' · ')} ›</small><i><em style="width:${z.heat}%"></em></i></button>`;
}
function orderPillHTML(id){
  if(!shadyOn()) return '';
  const n=orderOf(id);
  return `<button class="order-pill ${n<50?'bad':n>=70?'good':''}" data-action="shady" aria-label="治安 ${n}，${orderName(n)}">治安 ${n} · ${orderName(n)}</button>`;
}
function openShady(){
  const z=state.shady;
  if(!shadyOn()) return openModal(panelHead('世道','成人向内容 · 现在'+(z.on===null?'还没开':'关着'))+
    `<p>九十年代有霓虹灯，也有收看场费的、卖假酒的、开发财课的，有贴在厂门口的下岗名单，也有严打的大喇叭。</p>
    <p>打开以后，每条街会有治安，全城会有风声；店里可以开后门多赚一笔，也可能被查封；主线里会多出一个人，龙哥。</p>
    <p class="muted">含帮派、赌博、诈骗、欠债、失业和脱衣舞夜场等题材，仅限成年玩家。夜场只有经营和剧情描写，没有露骨文字和画面；有学生和孩子的街开不了。随时可以关掉，关掉后经营数值与原来一样。</p>
    <div class="modal-actions"><button class="btn red" data-action="shady-set" data-mode="on">我已满 18 岁，打开</button><button class="btn cream" data-action="close-modal">不用了</button></div>`,'shady');
  const loan=z.loan,sides=sideShops();
  const rows=streetKeys().map(id=>{
    const n=orderOf(id),rate=orderRate(id);
    return `<div class="order-row ${n<50?'bad':n>=70?'good':''}"><b>${STREETS[id].name}</b><i><em style="width:${n}%"></em></i><span>${n} · ${orderName(n)}${rate?' · 流水 '+(rate>0?'+':'−')+Math.abs(rate)+'%':''}</span>
      ${z.toll[id]==='pay'?`<button class="btn tiny red" data-action="toll-stop" data-street="${id}">不交了</button>`:z.toll[id]==='no'?'<small>没交看场费</small>':''}</div>`;
  }).join('');
  const pct=Math.round(raidChance()*100);
  const dragon=Object.keys(DRAGON).find(k=>z.dragon[k]==null && dragonReady(k));
  openModal(panelHead('世道',getDate(state.day).str+(sweeping()?' · 治安整治中，临检概率翻倍':''))+
    `<div class="heat-box"><b>风声 ${z.heat} · ${shadyWord()}</b><i><em style="width:${z.heat}%"></em></i><small>${sides.length||adultShops().length?'按现在的风声，月底每处后门或成人场所有 '+pct+'% 可能被查，夜场更高，每月最多查封一处。':'你没有后门生意，风声每月自己会淡下去。'}</small></div>
    ${dragon?`<button class="story-visit" data-action="dragon" data-scene="${dragon}">${portrait('dragon')}<b>${DRAGON[dragon].title}</b> ›</button>`:''}
    <div class="section-title">各街治安</div>${rows}
    <p class="muted">低于 50，天黑没人逛，流水下降；82 以上晚上也热闹。派出所的「治安」共建每级每月 +1，后门生意和看场费会往下拉。五月是每年的治安整顿月。</p>
    <div class="section-title">后门生意 · ${sides.length} 处</div>
    ${sides.map(s=>`<div class="shelf-row"><span><b>${shopLabel(s)}</b><small>${dealNames(s)} · 流水 +${sideRate(s)+nightRate(s)}%</small></span>${nightRate(s)?`<button class="btn tiny teal" data-action="club" data-shop="${s.id}">打理</button>`:''}<button class="btn tiny cream" data-action="deals-off" data-shop="${s.id}">关掉</button></div>`).join('')||'<p class="muted">有些店的「店面」页里能开后门。赚得快，也容易进去。</p>'}
    <div class="section-title">成人场所 · ${adultShops().length} 家</div>
    ${adultShops().map(s=>`<div class="shelf-row"><span><b>${shopLabel(s)}</b><small>${bizOf(s).perk} · 每月风声 ${bizOf(s).heat>0?'+':'−'}${Math.abs(bizOf(s).heat)}</small></span><button class="btn tiny cream" data-action="open-shop" data-id="${s.id}">进店</button></div>`).join('')||'<p class="muted">站前街和建设路的空铺里能开酒吧、洗浴城、棋牌会所、成人用品店和夜总会。开店列表里选「成人场所」。</p>'}
    <p class="muted">10 级专属：${ADULT_TOP.map(b=>b.name).join('、')}。${state.level<GOALS.length-1?'现在 '+state.level+' 级。':'已经可以开，本钱大，来钱也最快。'}</p>
    <div class="section-title">茶楼二楼</div>
    <button class="story-visit" data-action="dice-open">${dieArt(5)}<b>押大小</b> 今天还能押 ${diceLeft()} 把 ›</button>
    <div class="shelf-row">${portrait('lender')}<span><b>${loan?'欠 '+money(loan.sum):'茶楼二楼，随时能借 '+money(loanLimit())}</b><small>${loan?'每月利息 '+money(loan.sum*LOAN_RATE)+'，本金一次还清':'月息 10%。月底账上见红，他的人会上门；连着三次，搬走设备抵债'}</small></span>
      ${loan?`<button class="btn tiny green" data-action="loan-pay" ${state.cash<loan.sum?'disabled':''}>还清</button>`:`<button class="btn tiny red" data-action="loan-take" ${state.shops.length?'':'disabled'}>借</button>`}</div>
    <div class="modal-actions"><button class="btn cream" data-action="shady-set" data-mode="off">关掉世道内容${adultShops().length?'（'+adultShops().length+' 家成人场所按原价退还）':''}</button></div>`,'shady');
}
function setShady(on){
  const z=state.shady;
  if(z.on===on) return false;
  z.on=on;
  if(on) z.next=Math.max(z.next,state.day+12);
  else{
    // 关掉就不留尾巴：借的钱抹平，砸店和查封也撤掉。
    z.loan=null;z.grudge=null;z.partner=false;closeAdultShops();
    for(const s of state.shops) shutDeals(s);
    state.effects=state.effects.filter(e=>!e.shop);
  }
  return true;
}
function sideHTML(shop){
  const side=sideOf(shop),stage=NIGHT_BIZ.includes(shop.bizId);
  if(!shadyOn() || !side) return '';
  const on=!!shop.side,delta=forecast({...shop,side:true}).profit-forecast({...shop,side:false}).profit;
  const street=shopStreet(shop),free=nightAllowed(street),late=nightOn(shop);
  const extra=!stage?'':`<div class="upgrade-row side-row"><div class="upgrade-info"><b>午夜场 · 流水 +${late?nightRate(shop):nightRate({...shop,night:true})}%</b>
    <span>${free?'过了十二点，门帘放下，海报上的“汇演”换成脱衣舞。只卖成人票，进门查身份证。节目、演员、分成都由你定。付完班底，30 天约多赚 '+money(forecast({...shop,night:true}).profit-forecast({...shop,night:false}).profit-(free?clubCost({...shop,night:true}):0))+'，每月风声 +'+SHOWS[clubOf(shop).show][2]+'、本街治安 −4，临检最先查这里。':
      STREETS[street].name+'有学生或带孩子的客人来往，不能开。只有站前街和建设路可以。'}</span></div>
    ${late?`<button class="btn teal" data-action="club" data-shop="${shop.id}">打理夜场</button>`:''}<button class="btn ${late?'cream':'red'}" data-action="night" data-shop="${shop.id}" data-mode="${late?'off':'on'}" ${free?'':'disabled'}>${late?'撤掉':free?'开午夜场':'不能开'}</button></div>`;
  return `<div class="section-title">后门生意</div><div class="upgrade-row side-row"><div class="upgrade-info"><b>${side[0]} · 流水 +${side[1]}%</b>
    <span>${side[2]} 30 天约多赚 ${money(delta)}，每月风声 +5、本街治安 −2。被查要罚款并停业 6 天。</span></div>
    <button class="btn ${on?'cream':'red'}" data-action="side" data-shop="${shop.id}" data-mode="${on?'off':'on'}">${on?'关掉':'开后门'}</button></div>${extra}`;
}
function shadyNewsHTML(){
  const year=getDate(state.day).year;
  return shadyOn()?`<div class="paper-lead social"><h3>社会新闻</h3><p>${SHADY_NEWS[Math.min(2000,year)]}</p></div>`:'';
}
function shadyEpilogue(){
  if(!shadyOn()) return [];
  const z=state.shady,echo=[];
  for(const [k,i] of Object.entries(z.done)) if(SHADY_SCENES[k]?.picks[i].echo) echo.push(SHADY_SCENES[k].picks[i].echo);
  const lines=[...echo.slice(-4),...wishEchoes(),...Object.entries(z.dragon).map(([k,i])=>DRAGON[k].picks[i].echo)];
  lines.push(z.face>=6?'那些年不太平，你的店门口始终亮着灯。有人说，看见那盏灯，就知道走对了路。':
    z.face<=-4?'你赚到了钱。有几条街，你后来很少再走。':'那些年谁都不容易。有的事你做对了，有的事你只是没有说。');
  return lines;
}
