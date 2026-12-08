export const groups = [
  { name: '北欧追极光', color: '#3c776b', places: '特罗姆瑟 · 冰岛 · 拉普兰', view: [66, 6] },
  { name: '俄罗斯看风情', color: '#aa6257', places: '贝加尔湖 · 莫斯科', view: [60, 74] },
  {
    name: '南半球过夏天',
    color: '#bd791f',
    places: '黄金海岸 · 悉尼 · 新西兰北岛',
    view: [-31, 161],
  },
  {
    name: '去国外看雪',
    color: '#547592',
    places: '北海道 · 江原道 · 阿拉木图 · 瑞士',
    view: [47, 89],
  },
];
const defaultNote = '我想对你说，略略略略略';
export const destinations = [
  {
    id: 'tromso',
    name: '特罗姆瑟',
    country: '挪威',
    group: 0,
    coord: [69.65, 18.96],
    theme: '极光与峡湾',
    intro: '白天坐缆车看雪山伸进峡湾，夜里跟着追光团去找一片晴空。',
    activities: ['Fjellheisen 山顶缆车', '峡湾雪山之旅', '夜间追极光'],


    factor: '能否看到极光取决于云量和太阳活动，多留几个晚上更从容。',


    note: defaultNote,
  },
  {
    id: 'iceland',
    name: '冰岛',
    country: '冰岛',
    group: 0,
    coord: [64.15, -21.94],
    theme: '瀑布与黑沙滩',
    intro: '从雷克雅未克出发，在金色瀑布前听水声，再去南岸看黑色火山沙。',
    activities: ['黄金圈间歇泉与瀑布', '南岸黑沙滩', '地热温泉'],


    factor: '冬季日照和路况限制每天能走的距离，建议集中游览南岸。',


    note: defaultNote,
  },
  {
    id: 'lapland',
    name: '芬兰拉普兰',
    country: '芬兰',
    group: 0,
    coord: [66.5, 25.73],
    theme: '雪林与桑拿',
    intro: '从罗瓦涅米走进白色森林，坐驯鹿雪橇，回到木屋里暖一暖。',
    activities: ['圣诞老人村与北极圈', '驯鹿雪橇', '森林桑拿'],


    factor: '玻璃屋会明显推高住宿开销，可以单独考虑住一晚。',


    note: defaultNote,
  },
  {
    id: 'baikal',
    name: '贝加尔湖',
    country: '俄罗斯',
    group: 1,
    coord: [53.2, 107.34],
    theme: '蓝冰与湖岛',
    intro: '在奥利洪岛看冰层里的气泡，傍晚去萨满岩等落日。',
    activities: ['奥利洪岛北线与合波角', '蓝冰与气泡冰', '萨满岩日落'],


    factor: '蓝冰景观通常在二月中旬至三月下旬更好。春节出行要核对冰况和开放路线。',


    note: defaultNote,
  },
  {
    id: 'moscow',
    name: '莫斯科',
    country: '俄罗斯',
    group: 1,
    coord: [55.75, 37.62],
    theme: '红场与艺术',
    intro: '从红场的彩色穹顶走进地铁站，冬天也能慢慢看建筑和艺术。',
    activities: ['红场与圣瓦西里大教堂', '莫斯科地铁建筑', '特列季亚科夫画廊'],


    factor: '订票前确认当前旅行提醒、入境要求、支付方式和保险保障。',


    note: defaultNote,
  },
  {
    id: 'gold-coast',
    name: '黄金海岸',
    country: '澳大利亚',
    group: 2,
    coord: [-28.02, 153.43],
    theme: '沙滩与雨林',
    intro: '把两个白天留给沙滩，想换风景时再去雨林找瀑布。',
    activities: ['冲浪者天堂沙滩', 'Burleigh Heads 海边散步', '春溪国家公园'],


    factor: '要给布里斯班机场到海岸的地面交通留出时间。',


    note: defaultNote,
  },
  {
    id: 'sydney',
    name: '悉尼',
    country: '澳大利亚',
    group: 2,
    coord: [-33.87, 151.21],
    theme: '海港与海岸步道',
    intro: '从歌剧院旁边坐上渡轮，第二天沿邦迪的悬崖步道看海。',
    activities: ['悉尼歌剧院与海港大桥', '邦迪至库吉步道', '曼利海滩渡轮'],


    factor: '直飞或转机的抵离时间会影响第一天和最后一天能玩多久。',


    note: defaultNote,
  },
  {
    id: 'north-island',
    name: '新西兰北岛',
    country: '新西兰',
    group: 2,
    coord: [-36.85, 174.76],
    theme: '海岛与地热',
    intro: '从奥克兰的海港去怀赫科岛，看葡萄园一路延伸到海湾。',
    activities: ['怀赫科岛酒庄与海滩', '科罗曼德半岛海岸', '罗托鲁瓦地热'],


    factor: '自驾距离会占用假期，集中游览北岛更从容。',


    note: defaultNote,
  },
  {
    id: 'hokkaido',
    name: '北海道',
    country: '日本',
    group: 3,
    coord: [43.06, 141.35],
    theme: '小樽与温泉',
    intro: '白天沿小樽运河看雪，傍晚到登别泡一次露天温泉。',
    activities: ['札幌冬日街区', '小樽运河', '登别温泉'],


    factor: '冬季降雪会影响铁路班次，返程前一晚住回交通方便的地方。',


    note: defaultNote,
  },
  {
    id: 'gangwon',
    name: '江原道',
    country: '韩国',
    group: 3,
    coord: [37.66, 128.67],
    theme: '雪林与牧场',
    intro: '从月精寺的杉林走到大关岭牧场，看雪从树梢一直铺到山脊。',
    activities: ['月精寺杉林步道', '大关岭牧场', '镜浦海边'],


    factor: '冬季山间公交班次较少，出门前确认末班车与步道开放情况。',

    note: defaultNote,
  },
  {
    id: 'almaty',
    name: '阿拉木图',
    country: '哈萨克斯坦',
    group: 3,
    coord: [43.24, 76.89],
    theme: '天山雪峰与山城',
    intro: '从阿拉木图出发，一天里就能从城市街道走到天山脚下。',
    activities: ['琼布拉克观光缆车', '麦迪奥山谷', '天山雪景'],


    factor: '观光缆车运行受风雪影响，行程里留一个可调换的市区日。',


    note: defaultNote,
  },
  {
    id: 'alps',
    name: '瑞士阿尔卑斯山',
    country: '瑞士',
    group: 3,
    coord: [46.02, 7.75],
    theme: '雪峰与山城',
    intro: '在采尔马特醒来，抬头看马特洪峰，再坐上山间列车。',
    activities: ['采尔马特山镇', '马特洪峰观景', '因特拉肯与少女峰地区'],


    factor: '山地铁路和上山项目费用较高，云层也会影响观景。',

    note: defaultNote,
  },
];
