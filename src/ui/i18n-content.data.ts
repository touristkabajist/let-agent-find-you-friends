// ABOUTME: Chinese localization tables: zh dictionary, bilingual agent names, topic and
// venue meta translations, client-authoritative product/business copy, seed profile content
// and the Chinese sample chat. Display helpers in i18n.tsx consume these tables; every table
// falls back to the original server text so unknown future data still renders.

import type { LocationKey } from '../contracts/domain';
import type { Dictionary } from './i18n';

export const zhDictionary: Dictionary = {
  common: {
    loading: '加载中…',
    retry: '重试',
    close: '关闭',
    cancel: '取消',
    back: '返回',
    save: '保存修改',
    confirm: '确认',
    notSet: '未设置',
  },
  app: {
    brandTitle: '数字孪生城市',
    brandSub: 'Agent-Networking',
    navCity: '社交世界',
    navTwin: '我的数字孪生',
    navMatches: '我的匹配',
    navActivity: '社交动态',
    navCommerce: '商城与会员',
    simLive: '模拟运行中',
    simPaused: '模拟已暂停',
    waking: '正在唤醒城市…',
    bootFailed: '应用启动失败。',
    reload: '重新加载',
    switchLang: '语言',
    vipBadge: '{plan}',
    cityMapAria: '虚拟城市地图',
    mainNav: '主导航',
  },
  onboarding: {
    badge: '数字孪生创建引导',
    heroTitle: '遇见一座替你社交的城市',
    heroBody: '创建一个诚实的 AI 数字孪生。它会探索四座温馨场馆、主动发起真实对话、记住每位居民，并为你带来兼容性报告——而最终决定权永远在你手中。',
    choiceImportTitle: '导入聊天记录',
    choiceImportBody: '我们仅在本地分析你的沟通模式并生成初始档案，绝不会保存原始对话内容。',
    choiceManualTitle: '手动创建',
    choiceManualBody: '通过简短的引导表单，自行选择人格、兴趣、沟通风格与边界。',
    fileNameLabel: '导出文件名（模拟上传）',
    pasteLabel: '粘贴你的聊天导出文本',
    pastePlaceholder: '在此粘贴导出的消息。第三方联系方式会被自动识别并排除。',
    sampleButton: '试用示例导出',
    analysisTitle: '{name} 的导入分析',
    privacyNoticeFallback: '原始聊天文本仅处理一次，不会持久化，也不会展示给其他居民。',
    twinName: '孪生名称',
    twinNamePlaceholder: '例如：小艾的孪生',
    archetype: '人格原型',
    commStyle: '沟通风格',
    relPref: '关系偏好',
    interestsLabel: '兴趣（最多 8 项——决定场馆选择与话题方向）',
    traitsLabel: '特质（逗号分隔）',
    traitsPlaceholder: '好奇、温和、机敏',
    boundariesLabel: '边界（逗号分隔）',
    boundariesPlaceholder: '不早起社交、仅限公共场所',
    bioLabel: '简短简介',
    avatarLabel: '头像',
    colorLabel: '标识颜色',
    colorAria: '选择颜色 {color}',
    confirmButton: '确认并让我的孪生进入城市',
    analyzing: '分析并生成档案',
    errName: '请为你的数字孪生命名。',
    errInterests: '至少选择一项兴趣，孪生才能决定探索方向。',
    errGeneric: '孪生创建失败。',
    errAnalysis: '分析失败。',
    defaultBio: '基于我真实沟通模式塑造的数字孪生——已经过我本人审阅与修正。',
  },
  city: {
    residents: '位居民',
    liveTalks: '场实时对话',
    tick: '节拍',
    advance: '推进模拟',
    inside: '人在场',
    legendYou: '你的孪生',
    legendResidents: '城市居民',
    legendPaused: '暂停的孪生静止不动，且不会发起新对话',
    youTag: '你',
    socialPurpose: '社交目的',
    residentsNow: '当前在场居民（{n}）',
    liveConversations: '实时对话',
    meaningful: '有效时长',
    venueLoadFailed: '场馆加载失败。',
    residentsEmpty: '居民们正在场馆之间移动——稍后再回来看看。',
    talksEmpty: '这里暂时没有进行中的对话。模拟系统会在居民到达时自动配对。',
  },
  activity: {
    title: '你的孪生在城市的一天',
    subtitle: '数字孪生在探索过程中创造的每一次相遇、有效对话与关系里程碑。',
    refresh: '刷新',
    refreshAria: '刷新动态',
    loading: '动态加载中…',
    unavailable: '动态流不可用。',
    empty: '还没有动态——当居民开始对话时，城市就会热闹起来。',
  },
  twin: {
    paused: '已暂停',
    exploring: '探索中',
    customize: '自定义',
    noBio: '暂无简介——编辑你的孪生即可添加。',
    walkingBetween: '正在场馆之间移动',
    exploringCity: '正在探索城市',
    profileTitle: '人格档案',
    interests: '兴趣',
    traits: '特质',
    boundaries: '边界',
    honestyTitle: '诚实准则',
    honestyBody: '孪生必须诚实地代表你，绝不编造个人事实，也不能替你做出具有约束力的浪漫决定。',
    privacyTitle: '隐私与自主控制',
    startLabel: '启动数字孪生',
    startHint: '往右滑启动，孪生将在城市中移动并发起对话；往左滑停止，孪生静止且不会发起新对话。',
    startOn: '数字孪生已启动。',
    startOff: '数字孪生已停止。',
    autonomousLabel: '自主互动',
    autonomousHint: '关闭后，孪生将不再主动发起社交接触。',
    autonomousOn: '自主互动已启用。',
    autonomousOff: '自主互动已禁用。',
    dataLabel: '数据授权',
    dataHint: '撤销授权会立即清除衍生记忆与导入元数据。',
    dataOn: '数据授权已开启。',
    dataOff: '数据授权已撤销，衍生数据已清除。',
    deleteImport: '删除导入数据',
    importedOn: '导入于 {date}',
    noImport: '未存储聊天导入',
    confirmWipe: '这将移除导入元数据与衍生记忆，孪生本身会保留。',
    confirmDelete: '确认删除',
    importedDeleted: '导入数据已删除。',
    actionFailed: '操作失败。',
    memoryTitle: '社交记忆（{n}）',
    clearMemory: '清除记忆',
    memoryCleared: '记忆已清除。',
    memoryEmpty: '暂无记忆。当你的孪生结识居民并达成关系里程碑时，记忆会自动出现。',
    memoryOverflow: '…另有 {n} 条记忆。清除记忆即可重新开始。',
    editTitle: '自定义你的孪生',
    nameEmpty: '名称不能为空。',
    interestEmpty: '至少保留一项兴趣。',
    saveFailed: '保存失败。',
    equippedTitle: '已装备物品',
  },
  llm: {
    title: '对话引擎',
    live: '宿主 LLM 在线',
    fallback: '模板回退',
    templatesOnly: '仅模板',
    unavailable: '引擎状态不可用。',
    toggleLabel: '使用宿主 LLM 生成对话',
    toggleHint: '居民对话由实时模型生成。失败时会自动回退到离线模板引擎，确保城市永不停滞。',
    modelLine: '模型：{model} · 最近消息由 {by} 提供',
    byLlm: '宿主 LLM',
    byMock: '模板回退引擎',
    lastError: '最近一次回退原因：{reason}',
    testButton: '测试 LLM 生成',
    testFailed: '测试失败',
    testUnavailable: 'LLM 不可用：{error}——对话将由模板回退引擎提供。',
    modelLabel: '对话模型',
    modelHint: '从宿主模型库中选择任意文本模型',
    modelSave: '保存模型',
    modelSaved: '模型已保存。',
    modelFailed: '模型保存失败。',
    modelsUnavailable: '模型库不可用。',
    intervalLabel: '发起对话频率',
    intervalUnit: '分钟/次',
    intervalHint: '每个间隔最多发起一次新的 LLM 对话，最小 {min} {unit}。',
    intervalSave: '保存频率',
    intervalSaved: '频率已保存。',
    intervalFailed: '频率保存失败。',
    intervalInvalid: '请输入 {min} 至 {max} {unit}之间的整数。',
  },
  mbti: {
    title: '四维人格（MBTI）',
    subtitle: 'Myers-Briggs Type Indicator · 16 道原创陈述题，七档同意度量表',
    intro: '回答 16 道简短陈述题，从外向/内向、实感/直觉、思考/情感、判断/知觉四个维度得出你的四字母人格类型。',
    start: '开始测试',
    retake: '重新测试',
    customizeTitle: '自定义四维人格',
    typeLabel: '人格类型（16 选 1）',
    customHint: '可直接选择类型，或拖动滑块调节四个维度的百分比（整数），类型随之实时变化。',
    saveCustom: '保存自定义人格',
    customSaved: '自定义人格已保存。',
    customFailed: '自定义人格保存失败。',
    progress: '第 {current}/{total} 题',
    scaleLabel: '同意程度',
    scale0: '非常不同意',
    scale1: '不同意',
    scale2: '稍不同意',
    scale3: '中立',
    scale4: '稍同意',
    scale5: '同意',
    scale6: '非常同意',
    next: '下一题',
    submit: '查看结果',
    submitFailed: '测评结果保存失败。',
    loadFailed: '人格测评暂不可用。',
    resultCaption: '你的四字母 MBTI 类型',
    dimEI: '外向 / 内向',
    dimSN: '实感 / 直觉',
    dimTF: '思考 / 情感',
    dimJP: '判断 / 知觉',
  },
  matches: {
    title: '由你的孪生发现的兼容性',
    formula: '得分 = {d}% 有效对话时长 + {q}% 对话质量。高分需要双向投入——付费绝不影响排名。',
    weightsButton: '引擎权重',
    weightsTitle: '可配置的兼容性权重',
    durationWeight: '时长权重',
    qualityWeight: '质量权重',
    applyWeights: '应用权重',
    weightsFailed: '权重保存失败。',
    freeBanner: '免费版展示前 {n} 名匹配及基础分数。',
    freeBannerBody: '会员解锁完整报告：推荐理由、分项分数、线下活动建议与完整排名。',
    exploreVip: '了解会员',
    locked: '另有 {n} 名候选人包含在完整会员报告中。',
    seeVip: '查看会员方案',
    mutualInterest: '双向兴趣',
    connectionAccepted: '连接已接受',
    requestPending: '请求待处理',
    cardMeta: '{archetype} · {relationship} · {n} 次对话 · 有效交谈 {duration}',
    compatibility: '兼容性',
    ranking: '兼容性排名中…',
    engineFailed: '匹配引擎不可用。',
    vipLocked: '完整推荐理由、分项分数与线下活动建议属于会员报告。',
    openVip: '开通会员',
    overallScore: '综合兼容性',
    evidence: '证据',
    meaningfulTime: '有效对话时长',
    conversationsRecord: '记录在案的对话数',
    relationshipStage: '关系阶段',
    mutualTwin: '孪生双向兴趣',
    mutualYes: '是——双方均有',
    mutualNo: '尚未形成',
    durationScore: '时长得分',
    qualityScore: '质量得分',
    sharedTitle: '共同兴趣与话题',
    noOverlap: '暂未记录到重合点。',
    engagingTopics: '最投入的话题',
    whyTitle: '我们为什么推荐 {name}',
    activitiesTitle: '建议的线下活动',
    historyTitle: '对话历史',
    noHistory: '暂无对话。',
    connectionTitle: '线下连接',
    connectionBody: '代理不会替你开启关系。这个请求是从虚拟城市通往真实联系的唯一桥梁，控制权始终在你手中。',
    requestStatus: '请求{status}',
    simulateAccept: '模拟接受（演示）',
    simulateDecline: '模拟拒绝（演示）',
    notePlaceholder: '给对方的简短留言（可选）…',
    sendRequest: '发送连接请求',
    sendFailed: '请求发送失败。',
    responseFailed: '请求状态更新失败。',
    residentFallback: '一位城市居民',
  },
  commerce: {
    tabMarket: '商城',
    tabVip: '会员中心',
    tabPartners: '商业伙伴',
    sectionsAria: '商城分区',
    fairnessMarket: '所有物品均为装饰或服务性质，不会改变兼容性分数或排名。',
    marketFailed: '商城加载失败。',
    emptyCategory: '该分类下暂无商品。',
    buy: '购买',
    equip: '装备',
    equipped: '已装备',
    owned: '已拥有',
    equipFailed: '装备失败。',
    equipNeedTwin: '请先创建孪生再装备物品。',
    checkoutTitle: 'Waffo × Pancake 安全结账',
    order: '订单',
    item: '商品',
    amount: '金额',
    provider: '支付方',
    mockAdapter: '（模拟适配器）',
    flow1: '结账会话已在服务端创建',
    flow2: '支付方确认付款',
    flow3: '服务端校验支付回调并激活权益',
    checkoutNote: '权益仅在服务端校验通过后激活——仅凭前端跳转永远不会授予访问权限。同一模块化接口未来可接入其他支付方。',
    payButton: '模拟 Waffo × Pancake 支付成功',
    verifying: '正在向支付方校验…',
    payFailed: '支付校验失败。',
    payNotVerified: '支付未通过校验。',
    payDone: '支付已校验，权益已激活。',
    continue: '继续',
    currentPlan: '当前方案：{plan}',
    freeForever: '免费应用可永久免费下载和使用。',
    renews: '续费/到期时间：{date}',
    freePlan: '免费版',
    lifetimeVip: '终身会员',
    monthlyVip: '月度会员',
    perMonth: '/月',
    bestValue: '最超值',
    activeAccount: '已在你的账户生效',
    getLifetime: '开通终身会员',
    startMonthly: '开通月度会员',
    freeFeature1: '基础数字孪生创建',
    freeFeature2: '四大场馆全城探索',
    freeFeature3: '标准自主代理互动',
    freeFeature4: '基础匹配（前 3 名、摘要分数）',
    freeFeature5: '核心社交动态流',
    vipFeature1: '覆盖全体居民的高级定向匹配',
    vipFeature2: '带推荐理由与分项分数的增强兼容报告',
    vipFeature3: '社交活动与场馆活动优先参与权',
    vipFeature4: '专属虚拟资产与季节限定收藏品',
    vipFeature5: '城市商业伙伴线下活动折扣',
    vipFeature6: '高级代理自定义与社交分析',
    vipFairness: '我们不出售任何保证性浪漫结果，付费也无法操纵兼容性排名。',
    partnersFailed: '商业伙伴加载失败。',
    partnerNote: '合作场馆会出现在城市地图上。所有赞助内容均有明确标识，商业代理负责连接线上社交与线下体验。',
    upcomingEvents: '近期活动',
    coupons: '优惠券',
    itemFallback: '商品',
    vipFallback: '会员',
  },
  maps: {
    venue: {
      cafe: '暖阳咖啡馆',
      bookstore: '墨香书店',
      cinema: '流光影院',
      hospital: '希望社区会堂',
    },
    relationship: ['陌生人', '初识', '熟人', '好友', '密友', '信赖伴侣'],
    memoryKind: { meeting: '相识', milestone: '里程碑', interest: '兴趣', preference: '偏好' },
    feedKind: { meeting: '相识', conversation: '对话', milestone: '里程碑', invitation: '邀请', business: '商业', system: '系统' },
    rarity: { common: '普通', rare: '稀有', exclusive: '专属' },
    category: { all: '全部', skin: '皮肤', clothing: '服饰', accessory: '配饰', decoration: '装饰', theme: '主题', vip: '会员', business: '商业' },
    vipTier: { free: '免费版', lifetime: '终身会员', monthly: '月度会员' },
    archetype: {
      'Introverted intellectual': '内向思考者',
      'Creative artist': '创意艺术家',
      'Curious explorer': '好奇探索者',
      'Calm thoughtful communicator': '沉稳体贴的沟通者',
      'Energetic humorist': '活力幽默家',
      'Warm-hearted caregiver': '暖心照顾者',
    },
    style: { thoughtful: '深思型', playful: '俏皮型', direct: '直接型', gentle: '温和型', witty: '机敏型' },
    pref: { 'deep connection': '深度联结', 'balanced friendship-to-romance': '友情到爱情平衡发展', 'lighthearted chemistry': '轻松心动' },
    interest: {
      coffee: '咖啡', literature: '文学', philosophy: '哲学', science: '科学', art: '艺术', movies: '电影',
      music: '音乐', travel: '旅行', hiking: '徒步', cooking: '烹饪', photography: '摄影', gaming: '游戏',
      volunteering: '志愿服务', history: '历史', technology: '科技', writing: '写作', fitness: '健身',
      food: '美食', nature: '自然', design: '设计',
    },
    activity: {
      exploring: '正在探索 {venue}',
      walkingTo: '正在前往 {venue}',
      chatting: '正在 {venue} 聊天',
      breathing: '正在 {venue} 稍作休息',
      wandering: '正在城市里漫步',
      exploringCity: '正在探索城市',
      betweenVenues: '正在场馆之间移动',
    },
  },
};

// Seed residents: Chinese name used for bilingual display "中文名（English name）" in zh mode.
export const DEFAULT_TWIN_NAME_ZH = '我的数字孪生';

export const AGENT_NAME_ZH: Record<string, string> = {
  'Maya Chen': '玛雅·陈',
  'Leo Park': '利奥·帕克',
  'Iris Wang': '艾瑞丝·王',
  'Noah Silva': '诺亚·席尔瓦',
  'Zoe Kim': '佐伊·金',
  'Ethan Brown': '伊森·布朗',
  'Luna Garcia': '露娜·加西亚',
  'Owen Patel': '欧文·帕特尔',
  'Hazel Moore': '黑兹尔·穆尔',
};

// Business agent raw strings include their role suffix; map to the final bilingual zh label.
export const BUSINESS_AGENT_ZH: Record<string, string> = {
  'Bean (Business Agent)': '比恩（Bean）·商业代理',
  'Page (Business Agent)': '佩吉（Page）·商业代理',
  'Reel (Business Agent)': '瑞尔（Reel）·商业代理',
  'Carey (Business Agent)': '凯莉（Carey）·商业代理',
};

// Conversation topics and venue topic chips (free-text slug union across domain + topic banks).
export const TOPIC_ZH: Record<string, string> = {
  coffee: '咖啡',
  hobbies: '爱好',
  'daily life': '日常生活',
  'weekend plans': '周末计划',
  food: '美食',
  travel: '旅行',
  literature: '文学',
  philosophy: '哲学',
  science: '科学',
  art: '艺术',
  culture: '文化',
  ideas: '思想观点',
  movies: '电影',
  storytelling: '叙事',
  characters: '角色',
  music: '音乐',
  'art direction': '美术指导',
  reviews: '影评',
  volunteering: '志愿服务',
  community: '社区',
  'wellbeing habits': '身心健康习惯',
  'mutual support': '互相支持',
  events: '活动',
  'art and culture': '艺术与文化',
  'music and mood': '音乐与情绪',
  'shared screenings': '集体观影',
};

// Venue descriptive meta shown in the building modal.
export const VENUE_META_ZH: Record<LocationKey, { tagline: string; atmosphere: string; description: string; purpose: string }> = {
  cafe: {
    tagline: '暖咖啡旁的随意闲聊',
    atmosphere: '温暖、放松、友好',
    description: '一家温馨的咖啡馆，居民们在这里结识新朋友，聊日常生活与爱好，并互相邀请喝杯咖啡。',
    purpose: '友好的初次相遇与轻松对话',
  },
  bookstore: {
    tagline: '深邃思想的安静角落',
    atmosphere: '安静、深邃、亲切',
    description: '一家安静的书店，适合围绕文学、哲学、科学、艺术与文化展开智性对话。',
    purpose: '发现共同的价值观与思维方式',
  },
  cinema: {
    tagline: '大银幕上的共同故事',
    atmosphere: '有趣、沉浸、感性',
    description: '一座电影院，居民们一起选片、参加放映并发现彼此共同的审美品味。',
    purpose: '通过共同活动与审美建立联结',
  },
  hospital: {
    tagline: '志愿服务与社区关怀',
    atmosphere: '富有同情心、踏实、有使命感',
    description: '开展志愿服务、健康教育与互助社区活动的公共服务场馆。健康数据绝不会被用作约会信号。',
    purpose: '以关怀为导向的互动与社区参与',
  },
};

// Client-authoritative product copy so both languages render correctly even on older databases.
export interface ProductCopy {
  name: string;
  description: string;
}

export const PRODUCT_COPY: Record<string, { en: ProductCopy; zh: ProductCopy }> = {
  skin_meadow: {
    en: { name: 'Pastel Meadow Agent Skin', description: 'A soft botanical skin for your Virtual Me. Cosmetic only — never affects compatibility.' },
    zh: { name: '粉彩草地形象皮肤', description: '柔和植物系皮肤，装扮你的虚拟自我。纯装饰用途，绝不影响兼容度。' },
  },
  skin_lantern: {
    en: { name: 'Midnight Lantern Agent Skin', description: 'Limited night-market glow skin. Purely visual, never a ranking signal.' },
    zh: { name: '午夜灯笼形象皮肤', description: '限定夜市辉光皮肤。纯视觉效果，绝非排名信号。' },
  },
  cloth_knit: {
    en: { name: 'Cozy Knit Sweater', description: 'A warm knitted sweater your Virtual Me can wear around the city.' },
    zh: { name: '温馨针织毛衣', description: '一件温暖针织毛衣，让虚拟自我在城市里穿着出行。' },
  },
  cloth_trench: {
    en: { name: 'Rainy Day Trench Coat', description: 'Weather-ready style for long walks between venues.' },
    zh: { name: '雨天风衣', description: '适配场馆间长途步行的防雨风格外套。' },
  },
  acc_tote: {
    en: { name: 'Canvas Book Tote', description: 'A sturdy tote for bookstore afternoons.' },
    zh: { name: '帆布书袋', description: '结实耐用的手提袋，陪伴书店午后时光。' },
  },
  acc_glasses: {
    en: { name: 'Round Reader Glasses', description: 'Thoughtful eyewear with zero prescription required.' },
    zh: { name: '圆框阅读眼镜', description: '知性眼镜，无需度数也可佩戴。' },
  },
  acc_hairpin: {
    en: { name: 'Flower Hairpin', description: 'A small hand-painted flower pin.' },
    zh: { name: '花朵发夹', description: '一枚小巧的手绘花朵发夹。' },
  },
  deco_bookshelf: {
    en: { name: 'Apartment Bookshelf Set', description: 'Decorate your Virtual Me’s apartment with a wall of well-loved books.' },
    zh: { name: '公寓书架套装', description: '用一面满是心爱藏书的墙装饰虚拟自我的公寓。' },
  },
  deco_plants: {
    en: { name: 'Plant Corner Decoration', description: 'Turn any apartment corner into a calm green retreat.' },
    zh: { name: '绿植角装饰', description: '把任意公寓角落变成宁静的绿色休憩处。' },
  },
  theme_cafe: {
    en: { name: 'Café Morning Chat Theme', description: 'Warm chat bubbles inspired by morning coffee light.' },
    zh: { name: '咖啡馆晨聊主题', description: '灵感来自晨间咖啡光影的温暖聊天气泡。' },
  },
  theme_cinema: {
    en: { name: 'Cinema Night Chat Bubble', description: 'Deep blue bubbles with a subtle marquee shimmer.' },
    zh: { name: '影院之夜聊天气泡', description: '深蓝色气泡，带细腻的影院微光。' },
  },
  vip_lifetime: {
    en: { name: 'Lifetime VIP Membership', description: 'One-time lifetime VIP: advanced matchmaking, enhanced reports, event priority and exclusive assets.' },
    zh: { name: '终身会员', description: '一次性开通终身会员：高级匹配、增强报告、活动优先权与专属资产。' },
  },
  vip_monthly: {
    en: { name: 'Monthly VIP Membership', description: 'Full VIP benefits billed monthly. Cancel anytime; no guaranteed romantic outcomes are sold.' },
    zh: { name: '月度会员', description: '完整会员权益按月计费。可随时取消；不出售任何保证性浪漫结果。' },
  },
  biz_partner: {
    en: { name: 'City Partner Business Package', description: 'B2B package: branded Business Agent, sponsored events, coupons and offline gathering commissions.' },
    zh: { name: '城市合作伙伴商业套餐', description: '企业合作套餐：品牌商业代理、赞助活动、优惠券与线下聚会佣金。' },
  },
};

export interface BusinessEventCopy {
  title: string;
  when: string;
  detail: string;
}

export interface BusinessCouponCopy {
  title: string;
  detail: string;
}

export interface BusinessCopy {
  name: string;
  description: string;
  agentPersona: string;
  events: Record<string, BusinessEventCopy>;
  coupons: Record<string, BusinessCouponCopy>;
}

// Keyed by businessId; events keyed by their English title, coupons by their stable code.
export const BUSINESS_COPY_ZH: Record<string, BusinessCopy> = {
  biz_meadow: {
    name: '晨草地咖啡公司',
    description: '社区烘焙坊，每周举办拉花社交与新居民见面会。',
    agentPersona: '热情博学的咖啡师，推荐饮品并为合拍的常客互相引荐。',
    events: {
      'Latte Art Social': { title: '拉花社交夜', when: '周六 10:00', detail: '适合新手的品鉴与奶泡艺术课。' },
      'Slow Morning Reading Hour': { title: '慢晨阅读时光', when: '周日 09:00', detail: '安静咖啡时光，分享阅读笔记。' },
    },
    coupons: {
      MEADOW10: { title: '首次到店九折', detail: '与城市居民见面时到店兑换。' },
    },
  },
  biz_inkwell: {
    name: '墨香独立书店',
    description: '举办哲学沙龙与作家之夜的独立书店。',
    agentPersona: '语气温和的书商，为读者荐书并牵线读书小组。',
    events: {
      'Philosophy Salon': { title: '哲学沙龙', when: '周四 19:30', detail: '每月主题引导式小组讨论。' },
      'Blind Date with a Book': { title: '图书盲约', when: '全周', detail: '包裹好的书，附手写线索。' },
    },
    coupons: {
      INKWELL15: { title: '活动门票八五折', detail: '适用于沙龙与作家之夜门票。' },
    },
  },
  biz_lumen: {
    name: '流光影院集团',
    description: '举办主题放映与映后讨论圈的独立影院。',
    agentPersona: '热情主持人，根据居民品味档案推荐放映场次。',
    events: {
      'Indie Screening Circle': { title: '独立放映圈', when: '周五 20:00', detail: '精选影片放映后附 20 分钟讨论。' },
      'Classic Matinee': { title: '经典午场', when: '周日 14:00', detail: '大银幕修复版经典。' },
    },
    coupons: {
      LUMEN2FOR1: { title: '午场买一送一', detail: '周日午场可携一位城市知己同行。' },
    },
  },
  biz_hope: {
    name: '希望社区健康信托',
    description: '运营志愿轮值、急救工作坊与互助小组的非营利信托。',
    agentPersona: '沉稳协调员，帮助居民参与志愿服务与社区关怀活动。',
    events: {
      'Community Kitchen Shift': { title: '社区厨房轮值', when: '周三 17:00', detail: '为有需要的邻里准备餐食。' },
      'First-Aid Workshop': { title: '急救工作坊', when: '周六 13:00', detail: '免费认证基础急救培训。' },
    },
    coupons: {
      'HOPE-FREE': { title: '免费工作坊席位', detail: '所有社区活动免费，捐赠随缘。' },
    },
  },
};

export const SPONSOR_LABEL_ZH: Record<string, string> = {
  'Sponsored venue': '赞助场馆',
  'Community partner': '社区伙伴',
};

// Seed profile free-text content: traits, boundaries and bios of the nine demo residents.
export const SEED_TRAIT_ZH: Record<string, string> = {
  expressive: '表现力强',
  observant: '善于观察',
  warm: '温暖',
  imaginative: '富有想象力',
  adventurous: '乐于冒险',
  'quick-witted': '机敏',
  spontaneous: '随性',
  reflective: '深思',
  analytical: '善于分析',
  gentle: '温和',
  curious: '好奇',
  grounded: '踏实',
  patient: '耐心',
  reliable: '可靠',
  energetic: '精力充沛',
  funny: '风趣',
  sociable: '善于社交',
  enthusiastic: '热情',
  decisive: '果断',
  honest: '诚实',
  empathetic: '善解人意',
  deliberate: '从容审慎',
  precise: '严谨',
  loyal: '忠诚',
  'quietly funny': '冷幽默',
  compassionate: '富有同情心',
  organized: '有条理',
  steady: '沉稳',
};

export const SEED_BOUNDARY_ZH: Record<string, string> = {
  'No work-contact sharing': '不分享工作联系方式',
  'Keep first meetings in public venues': '初次见面仅限公共场所',
  'No pressure to exchange personal socials early': '不急于交换私人社交账号',
  'Prefers slow pacing over rapid messages': '偏好慢节奏，不喜欢消息轰炸',
  'No small talk marathons': '不进行长时间闲聊',
  'No judgment about slow reply times': '回复较慢也不介意',
  'Keep teasing kind and consensual': '开玩笑须善意且双方接受',
  'No surprise plans without checking availability': '未经确认时间不安排突袭计划',
  'Needs quiet recharge time between social bursts': '社交之间需要安静的充电时间',
  'No unsolicited advice about career choices': '不对职业选择主动提建议',
  'Community topics stay respectful and inclusive': '社区话题保持尊重与包容',
};

export const SEED_BIO_ZH: Record<string, string> = {
  'Illustrator who chases golden-hour light and always carries a sketchbook.': '插画师，追逐黄金时刻的光线，速写本从不离身。',
  'Weekend backpacker, weekday game designer, professional snack scout.': '周末背包客、工作日游戏设计师、职业零食侦察兵。',
  'Research editor who believes a good question beats a fast answer.': '研究编辑，相信好问题胜过快答案。',
  'Barista-turned-chef who thinks meals are the sincerest form of conversation.': '咖啡师出身的厨师，认为用餐是最真诚的对话方式。',
  'Sound designer who can quote entire films and will, given any encouragement.': '声音设计师，能背下整部电影台词，只要有人鼓励就会现场表演。',
  'Trail guide who maps weekend routes the way others map their careers.': '徒步向导，像别人规划职业一样规划周末路线。',
  'Muralist painting community walls and collecting stories from every neighborhood.': '壁画家，为社区墙面作画，收集每个街区的故事。',
  'Data scientist building telescopes in his spare time, metaphorically and literally.': '数据科学家，业余时间制造望远镜——既是比喻也是真的。',
  'Community kitchen organizer who believes care is a practice, not a personality.': '社区厨房组织者，相信关怀是一种实践，而非性格标签。',
};

// Matchmaking suggested-activity sentences (matching.ts ACTIVITY_BY_INTEREST + default).
export const ACTIVITY_COPY_ZH: Record<string, string> = {
  'Try a weekend coffee tasting at a local café': '周末一起参加本地咖啡馆的杯测品鉴',
  'Book a hands-on cooking class for two': '预订一节双人动手烹饪课',
  'Explore a neighborhood food market together': '一起逛社区美食市场',
  'Attend a book reading or poetry night': '参加读书会或诗歌之夜',
  'Visit a quiet library and swap favorite passages': '去安静的图书馆交换最喜欢的段落',
  'Join a philosophy café discussion evening': '参加咖啡馆哲学讨论之夜',
  'Spend an afternoon at a science museum': '在科学博物馆度过一个下午',
  'Wander a local history museum or heritage walk': '漫步本地历史博物馆或遗产步道',
  'Browse a gallery opening and compare impressions': '逛画廊开幕展并交换观感',
  'Visit a design market or independent studio tour': '逛设计市集或参观独立工作室',
  'Catch an indie film screening and review it afterward': '看一场独立电影并在映后交流影评',
  'Go to a small live music night': '去听一场小型现场音乐之夜',
  'Take a photo walk through an old quarter': '在老城区来一次摄影漫步',
  'Plan a one-day trip to a nearby town': '计划一次邻近小镇一日游',
  'Join a gentle group hike with a picnic stop': '参加轻松的集体徒步并安排野餐停留',
  'Spend a morning in a botanical garden': '在植物园度过一个早晨',
  'Try a partner-friendly outdoor workout class': '尝试适合双人的户外健身课',
  'Sign up for a community volunteering morning': '报名社区志愿服务晨间场',
  'Pick a board-game café night': '选一个桌游咖啡馆之夜',
  'Visit a tech exhibit or maker fair': '参观科技展或创客市集',
  'Take an unhurried walk and find a favorite local spot together': '一起不慌不忙地散步，找到彼此喜欢的本地角落',
};

// Static seed feed messages (full-string match in the feed localization engine).
export const FEED_STATIC_ZH = {
  welcome: '欢迎来到 Agent-Networking。城市里已有九位数字居民——创建你的孪生即可加入。',
  reminder: '温馨提示：希望社区会堂绝不会将健康数据用作约会兼容度信号。',
};

export const SAMPLE_CHAT_ZH = `嘿！你推荐的那本小说我终于看完了——结局彻底改变了我对角色的理解。
周六早上我在咖啡馆里点了杯咖啡写日记，特别安宁。
你看了流光影院那部新独立电影吗？叙事太棒了，我一直念念不忘。
我报名了下周的社区厨房志愿服务，能帮上忙的感觉真好。
上周末的徒步旅行太棒了——山路、森林景观，几乎没有手机信号。
我喜欢艺术和哲学用不同语言追问同样的宏大问题。
你觉得博物馆展览怎么样？摄影展区真的让我很感动。`;
