// ABOUTME: Type-safe English/Chinese i18n: language context, dictionaries and enum-localization helpers.

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LOCATION_MAP, relationshipLabel, type LocationKey } from '../contracts/domain';
import { ARCHETYPES, COMMUNICATION_STYLES, INTEREST_POOL, RELATIONSHIP_PREFS } from '../contracts/domain';

export type Lang = 'en' | 'zh';

const STORAGE_KEY = 'app-language';

type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? Widen<U>[]
    : { [K in keyof T]: Widen<T[K]> };

const en = {
  common: {
    loading: 'Loading…',
    retry: 'Retry',
    close: 'Close',
    cancel: 'Cancel',
    back: 'Back',
    save: 'Save changes',
    confirm: 'Confirm',
    notSet: 'Not set',
  },
  app: {
    brandSub: 'digital twin city',
    navCity: 'Social World',
    navTwin: 'My Digital Twin',
    navMatches: 'My Matches',
    navActivity: 'Social Activity',
    navCommerce: 'Market & VIP',
    simLive: 'Simulation live',
    simPaused: 'Simulation paused',
    waking: 'Waking up the city…',
    bootFailed: 'Failed to start the app.',
    reload: 'Reload',
    switchLang: 'Language',
  },
  onboarding: {
    badge: 'Digital twin onboarding',
    heroTitle: 'Meet the city that socializes for you',
    heroBody: 'Create an honest AI digital twin. It explores four cozy venues, starts real conversations, remembers residents, and brings you compatibility reports — you always make the final decision.',
    choiceImportTitle: 'Import chat history',
    choiceImportBody: 'We analyze only your communication patterns on-device, build a starter profile, and never store the raw conversations.',
    choiceManualTitle: 'Build manually',
    choiceManualBody: 'Choose personality, interests, style and boundaries yourself in a short guided form.',
    fileNameLabel: 'Export file name (mock upload)',
    pasteLabel: 'Paste your own chat export text',
    pastePlaceholder: 'Paste exported messages here. Third-party contact details are detected and excluded automatically.',
    sampleButton: 'Try a sample export',
    analysisTitle: 'Import analysis for {name}',
    privacyNoticeFallback: 'Raw chat text is processed once, never persisted and never shown to other residents.',
    twinName: 'Twin name',
    twinNamePlaceholder: 'e.g. Alex’s Twin',
    archetype: 'Personality archetype',
    commStyle: 'Communication style',
    relPref: 'Relationship preference',
    interestsLabel: 'Interests (up to 8 — these guide venue choices and topics)',
    traitsLabel: 'Traits (comma separated)',
    traitsPlaceholder: 'curious, gentle, witty',
    boundariesLabel: 'Boundaries (comma separated)',
    boundariesPlaceholder: 'no early socials, public venues only',
    bioLabel: 'Short bio',
    avatarLabel: 'Avatar',
    colorLabel: 'Signature color',
    confirmButton: 'Confirm and send my twin into the city',
    analyzing: 'Analyze and generate profile',
    errName: 'Give your digital twin a name.',
    errInterests: 'Pick at least one interest so your twin can choose where to explore.',
    errGeneric: 'Could not create the twin.',
    errAnalysis: 'Analysis failed.',
    defaultBio: 'A digital twin shaped by my real conversation patterns — reviewed and corrected by me.',
  },
  city: {
    residents: 'residents',
    liveTalks: 'live talks',
    tick: 'tick',
    advance: 'Advance simulation',
    inside: 'inside',
    legendYou: 'Your twin',
    legendResidents: 'City residents',
    legendPaused: 'Paused twins stand still and never start new talks',
    youTag: 'You',
    socialPurpose: 'Social purpose',
    residentsNow: 'Residents here now ({n})',
    liveConversations: 'Live conversations',
    meaningful: 'meaningful',
    venueLoadFailed: 'Could not load the venue.',
    residentsEmpty: 'Residents are walking between venues — check back in a moment.',
    talksEmpty: 'No active talk here right now. The simulation pairs residents automatically as they arrive.',
  },
  activity: {
    title: 'Your twin’s day in the city',
    subtitle: 'Every meeting, meaningful talk and relationship milestone your digital twin creates while exploring.',
    refresh: 'Refresh',
    refreshAria: 'Refresh feed',
    loading: 'Loading activity…',
    unavailable: 'Activity feed unavailable.',
    empty: 'No activity yet — the city comes alive as residents start talking.',
  },
  twin: {
    paused: 'Paused',
    exploring: 'Exploring',
    customize: 'Customize',
    noBio: 'No bio yet — edit your twin to add one.',
    walkingBetween: 'Walking between venues',
    exploringCity: 'Exploring the city',
    profileTitle: 'Personality profile',
    interests: 'Interests',
    traits: 'Traits',
    boundaries: 'Boundaries',
    honestyTitle: 'Honesty rule',
    honestyBody: 'The twin represents you honestly, never invents personal facts, and cannot make binding romantic decisions on your behalf.',
    privacyTitle: 'Privacy & autonomy controls',
    pauseLabel: 'Pause digital twin',
    pauseHint: 'A paused twin stands still and never starts conversations.',
    pauseOn: 'Twin paused.',
    pauseOff: 'Twin resumed.',
    autonomousLabel: 'Autonomous interactions',
    autonomousHint: 'Disable to stop the twin initiating social contact.',
    autonomousOn: 'Autonomous interactions enabled.',
    autonomousOff: 'Autonomous interactions disabled.',
    dataLabel: 'Data permission',
    dataHint: 'Revoking clears derived memories and import metadata immediately.',
    dataOn: 'Data permission granted.',
    dataOff: 'Data permission revoked; derived data cleared.',
    deleteImport: 'Delete imported data',
    importedOn: 'Imported {date}',
    noImport: 'No chat import stored',
    confirmWipe: 'This removes import metadata and derived memories. The twin itself stays.',
    confirmDelete: 'Confirm delete',
    importedDeleted: 'Imported data deleted.',
    actionFailed: 'Action failed.',
    memoryTitle: 'Social memory ({n})',
    clearMemory: 'Clear memory',
    memoryCleared: 'Memory cleared.',
    memoryEmpty: 'No memories yet. They appear as your twin meets residents and reaches relationship milestones.',
    memoryOverflow: '…and {n} more memories. Clear memory to start fresh.',
    editTitle: 'Customize your twin',
    nameEmpty: 'Name cannot be empty.',
    interestEmpty: 'Keep at least one interest.',
    saveFailed: 'Save failed.',
    equippedTitle: 'Equipped item',
  },
  llm: {
    title: 'Conversation engine',
    live: 'Host LLM live',
    fallback: 'Template fallback',
    templatesOnly: 'Templates only',
    unavailable: 'Engine status unavailable.',
    toggleLabel: 'Generate dialogue with the Host LLM',
    toggleHint: 'Live model output for resident conversations. Failures fall back automatically to the offline template engine, so the city never stalls.',
    modelLine: 'Model: {model} · Last message served by: {by}',
    byLlm: 'Host LLM',
    byMock: 'template fallback',
    lastError: 'Last fallback reason: {reason}',
    testButton: 'Test LLM generation',
    testFailed: 'Test failed',
    testUnavailable: 'LLM unavailable: {error} — template fallback will serve conversations.',
  },
  matches: {
    title: 'Compatibility discovered by your twin',
    formula: 'Score = {d}% meaningful duration + {q}% conversation quality. High scores require mutual engagement — payments never influence ranking.',
    weightsButton: 'Engine weights',
    weightsTitle: 'Configurable compatibility weights',
    durationWeight: 'Duration weight',
    qualityWeight: 'Quality weight',
    applyWeights: 'Apply weights',
    weightsFailed: 'Could not save weights.',
    freeBanner: 'Free plan shows the top {n} matches with basic scores.',
    freeBannerBody: 'VIP unlocks full reports: recommendation reasons, sub-scores, activity ideas and the complete ranking.',
    exploreVip: 'Explore VIP',
    locked: '{n} more candidates are part of the full VIP report.',
    seeVip: 'See VIP options',
    mutualInterest: 'Mutual interest',
    connectionAccepted: 'Connection accepted',
    requestPending: 'Request pending',
    cardMeta: '{archetype} · {relationship} · {n} conversations · {duration} meaningful talk',
    compatibility: 'compatibility',
    ranking: 'Ranking compatibility…',
    engineFailed: 'Matchmaking engine unavailable.',
    vipLocked: 'Full recommendation reasons, sub-scores and real-world activity ideas are VIP reports.',
    openVip: 'Open VIP membership',
    overallScore: 'overall compatibility',
    evidence: 'Evidence',
    meaningfulTime: 'Meaningful conversation time',
    conversationsRecord: 'Conversations on record',
    relationshipStage: 'Relationship stage',
    mutualTwin: 'Mutual twin interest',
    mutualYes: 'Yes — both sides',
    mutualNo: 'Not yet',
    durationScore: 'Duration score',
    qualityScore: 'Quality score',
    sharedTitle: 'Shared interests & topics',
    noOverlap: 'No overlap recorded yet.',
    engagingTopics: 'Most engaging topics',
    whyTitle: 'Why we recommend {name}',
    activitiesTitle: 'Suggested real-world activities',
    historyTitle: 'Conversation history',
    noHistory: 'No conversations yet.',
    connectionTitle: 'Real-world connection',
    connectionBody: 'Agents never start relationships for you. This request is the only bridge from the virtual city to real contact, and you stay in control.',
    requestStatus: 'Request {status}',
    simulateAccept: 'Simulate acceptance (demo)',
    simulateDecline: 'Simulate decline (demo)',
    notePlaceholder: 'A short note for the other human (optional)…',
    sendRequest: 'Send connection request',
    sendFailed: 'Could not send the request.',
    responseFailed: 'Could not update the request.',
    residentFallback: 'A resident of the city',
  },
  commerce: {
    tabMarket: 'Marketplace',
    tabVip: 'VIP membership',
    tabPartners: 'Business partners',
    fairnessMarket: 'Every item is cosmetic or service-based. Nothing here changes compatibility scores or rankings.',
    marketFailed: 'Marketplace could not be loaded.',
    emptyCategory: 'No products in this category yet.',
    buy: 'Buy',
    equip: 'Equip',
    equipped: 'Equipped',
    owned: 'Owned',
    equipFailed: 'Equip failed.',
    equipNeedTwin: 'Create your twin before equipping items.',
    checkoutTitle: 'Waffo × Pancake secure checkout',
    order: 'Order',
    item: 'Item',
    amount: 'Amount',
    provider: 'Provider',
    mockAdapter: '(mock adapter)',
    flow1: 'Checkout session created server-side',
    flow2: 'Provider confirms payment',
    flow3: 'Server verifies webhook and activates entitlement',
    checkoutNote: 'Entitlements activate only after server-side verification — a frontend redirect alone never grants access. The same modular interface supports adding other payment providers later.',
    payButton: 'Simulate successful Waffo × Pancake payment',
    verifying: 'Verifying with provider…',
    payFailed: 'Payment verification failed.',
    payNotVerified: 'Payment was not verified.',
    payDone: 'Payment verified and entitlement activated.',
    continue: 'Continue',
    currentPlan: 'Current plan: {plan}',
    freeForever: 'The free app stays free to download and use forever.',
    renews: 'Renews/expires {date}',
    freePlan: 'Free',
    lifetimeVip: 'Lifetime VIP',
    monthlyVip: 'Monthly VIP',
    perMonth: '/month',
    bestValue: 'Best value',
    activeAccount: 'Active on your account',
    getLifetime: 'Get lifetime VIP',
    startMonthly: 'Start monthly VIP',
    freeFeature1: 'Basic digital twin creation',
    freeFeature2: 'City exploration across all four venues',
    freeFeature3: 'Standard autonomous Agent interactions',
    freeFeature4: 'Basic matchmaking (top 3, summary scores)',
    freeFeature5: 'Core social activity feed',
    vipFeature1: 'Advanced targeted matchmaking across every resident',
    vipFeature2: 'Enhanced compatibility reports with reasons and sub-scores',
    vipFeature3: 'Priority access to social events and venue activities',
    vipFeature4: 'Exclusive virtual assets and seasonal collectibles',
    vipFeature5: 'Offline event discounts with city business partners',
    vipFeature6: 'Advanced Agent customization and social analytics',
    vipFairness: 'We never sell guaranteed romantic outcomes, and no payment can manipulate compatibility rankings.',
    partnersFailed: 'Business partners could not be loaded.',
    partnerNote: 'Partner venues appear on the city map. All sponsored content is clearly labeled, and Business Agents connect online socializing with real-world experiences.',
    upcomingEvents: 'Upcoming events',
    coupons: 'Coupons',
    itemFallback: 'Item',
    vipFallback: 'VIP',
  },
  maps: {
    venue: {
      cafe: 'Sunny Side Café',
      bookstore: 'Inkwell Bookstore',
      cinema: 'Lumen Cinema',
      hospital: 'Hope Community Hall',
    },
    relationship: ['Stranger', 'Acquaintance', 'Friendly', 'Close friend', 'Trusted friend', 'Trusted bond'],
    memoryKind: { meeting: 'meeting', milestone: 'milestone', interest: 'interest', preference: 'preference' },
    feedKind: { meeting: 'meeting', conversation: 'conversation', milestone: 'milestone', invitation: 'invitation', business: 'business', system: 'system' },
    rarity: { common: 'common', rare: 'rare', exclusive: 'exclusive' },
    category: { all: 'all', skin: 'skin', clothing: 'clothing', accessory: 'accessory', decoration: 'decoration', theme: 'theme', vip: 'vip', business: 'business' },
    vipTier: { free: 'free', lifetime: 'lifetime', monthly: 'monthly' },
    archetype: {
      'Introverted intellectual': 'Introverted intellectual',
      'Creative artist': 'Creative artist',
      'Curious explorer': 'Curious explorer',
      'Calm thoughtful communicator': 'Calm thoughtful communicator',
      'Energetic humorist': 'Energetic humorist',
      'Warm-hearted caregiver': 'Warm-hearted caregiver',
    },
    style: { thoughtful: 'thoughtful', playful: 'playful', direct: 'direct', gentle: 'gentle', witty: 'witty' },
    pref: { 'deep connection': 'deep connection', 'balanced friendship-to-romance': 'balanced friendship-to-romance', 'lighthearted chemistry': 'lighthearted chemistry' },
    interest: {
      coffee: 'coffee', literature: 'literature', philosophy: 'philosophy', science: 'science', art: 'art', movies: 'movies',
      music: 'music', travel: 'travel', hiking: 'hiking', cooking: 'cooking', photography: 'photography', gaming: 'gaming',
      volunteering: 'volunteering', history: 'history', technology: 'technology', writing: 'writing', fitness: 'fitness',
      food: 'food', nature: 'nature', design: 'design',
    },
    activity: {
      exploring: 'Exploring {venue}',
      walkingTo: 'Walking to {venue}',
      chatting: 'Chatting at {venue}',
      breathing: 'Taking a breath at {venue}',
      wandering: 'Wandering the city',
      exploringCity: 'Exploring the city',
      betweenVenues: 'Walking between venues',
    },
  },
};

export type Dictionary = Widen<typeof en>;

const zh: Dictionary = {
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
    brandSub: '数字孪生城市',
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
    pauseLabel: '暂停数字孪生',
    pauseHint: '暂停后的孪生静止不动，且不会发起任何对话。',
    pauseOn: '孪生已暂停。',
    pauseOff: '孪生已恢复。',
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
    freeBannerBody: 'VIP 解锁完整报告：推荐理由、分项分数、线下活动建议与完整排名。',
    exploreVip: '了解 VIP',
    locked: '另有 {n} 名候选人包含在完整 VIP 报告中。',
    seeVip: '查看 VIP 方案',
    mutualInterest: '双向兴趣',
    connectionAccepted: '连接已接受',
    requestPending: '请求待处理',
    cardMeta: '{archetype} · {relationship} · {n} 次对话 · 有效交谈 {duration}',
    compatibility: '兼容性',
    ranking: '兼容性排名中…',
    engineFailed: '匹配引擎不可用。',
    vipLocked: '完整推荐理由、分项分数与线下活动建议属于 VIP 报告。',
    openVip: '开通 VIP 会员',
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
    tabVip: 'VIP 会员',
    tabPartners: '商业伙伴',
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
    flow3: '服务端校验 Webhook 并激活权益',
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
    lifetimeVip: '终身 VIP',
    monthlyVip: '月度 VIP',
    perMonth: '/月',
    bestValue: '最超值',
    activeAccount: '已在你的账户生效',
    getLifetime: '开通终身 VIP',
    startMonthly: '开通月度 VIP',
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
    vipFallback: 'VIP',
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
    vipTier: { free: '免费版', lifetime: '终身 VIP', monthly: '月度 VIP' },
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

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  venueName: (key: LocationKey) => string;
  relationship: (level: number) => string;
  enumLabel: (section: 'memoryKind' | 'feedKind' | 'rarity' | 'category' | 'vipTier', value: string) => string;
  archetypeLabel: (value: string) => string;
  styleLabel: (value: string) => string;
  prefLabel: (value: string) => string;
  interestLabel: (value: string) => string;
  localizeActivity: (activity: string, locationKey: LocationKey | null) => string;
  timeAgo: (iso: string) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function readInitialLang(): Lang {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'zh') return stored;
  } catch {
    // storage unavailable — fall through to browser language
  }
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

function lookup(dict: Dictionary, key: string): string | undefined {
  const parts = key.split('.');
  let current: unknown = dict;
  for (const part of parts) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : undefined;
}

const VENUE_NAME_TO_KEY: Record<string, LocationKey> = Object.fromEntries(
  (Object.keys(LOCATION_MAP) as LocationKey[]).map((key) => [LOCATION_MAP[key].name, key]),
);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang);

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // persistence is best-effort
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  }, [lang]);

  const value = useMemo<I18nValue>(() => {
    const dict = lang === 'zh' ? zh : en;

    const t: I18nValue['t'] = (key, vars) => {
      let text = lookup(dict, key) ?? lookup(en, key) ?? key;
      if (vars) {
        for (const [name, replacement] of Object.entries(vars)) {
          text = text.replaceAll(`{${name}}`, String(replacement));
        }
      }
      return text;
    };

    const venueName: I18nValue['venueName'] = (key) =>
      lang === 'zh' ? zh.maps.venue[key] : LOCATION_MAP[key].name;

    const relationship: I18nValue['relationship'] = (level) => {
      const clamped = Math.max(0, Math.min(zh.maps.relationship.length - 1, level));
      return lang === 'zh' ? zh.maps.relationship[clamped] : relationshipLabel(clamped);
    };

    const enumLabel: I18nValue['enumLabel'] = (section, raw) => {
      const source = dict.maps[section] as Record<string, string>;
      return source[raw] ?? raw;
    };

    const archetypeLabel: I18nValue['archetypeLabel'] = (raw) =>
      (dict.maps.archetype as Record<string, string>)[raw] ?? raw;
    const styleLabel: I18nValue['styleLabel'] = (raw) =>
      (dict.maps.style as Record<string, string>)[raw] ?? raw;
    const prefLabel: I18nValue['prefLabel'] = (raw) =>
      (dict.maps.pref as Record<string, string>)[raw] ?? raw;
    const interestLabel: I18nValue['interestLabel'] = (raw) =>
      (dict.maps.interest as Record<string, string>)[raw] ?? raw;

    const localizeActivity: I18nValue['localizeActivity'] = (activity, locationKey) => {
      if (lang === 'en') return activity;
      const venue = locationKey ? venueName(locationKey) : undefined;
      const match = activity.match(/^(Exploring|Walking to|Chatting at|Taking a breath at) (.+)$/);
      if (match) {
        const action = match[1];
        const venueText = venue ?? (VENUE_NAME_TO_KEY[match[2]] ? venueName(VENUE_NAME_TO_KEY[match[2]]) : match[2]);
        const templateKey = action === 'Exploring' ? 'exploring'
          : action === 'Walking to' ? 'walkingTo'
            : action === 'Chatting at' ? 'chatting' : 'breathing';
        return zh.maps.activity[templateKey].replace('{venue}', venueText);
      }
      if (activity === 'Wandering the city') return zh.maps.activity.wandering;
      if (activity === 'Exploring the city') return zh.maps.activity.exploringCity;
      if (activity === 'Walking between venues') return zh.maps.activity.betweenVenues;
      return activity;
    };

    const timeAgo: I18nValue['timeAgo'] = (iso) => {
      const then = new Date(iso).getTime();
      if (!Number.isFinite(then)) return '';
      const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000));
      if (lang === 'zh') {
        if (seconds < 60) return '刚刚';
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes} 分钟前`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours} 小时前`;
        const days = Math.floor(hours / 24);
        if (days < 30) return `${days} 天前`;
        return new Date(iso).toLocaleDateString('zh-CN');
      }
      if (seconds < 60) return 'just now';
      const minutes = Math.floor(seconds / 60);
      if (minutes < 60) return `${minutes}m ago`;
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return `${hours}h ago`;
      const days = Math.floor(hours / 24);
      if (days < 30) return `${days}d ago`;
      return new Date(iso).toLocaleDateString();
    };

    return {
      lang, setLang, t, venueName, relationship, enumLabel,
      archetypeLabel, styleLabel, prefLabel, interestLabel, localizeActivity, timeAgo,
    };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within I18nProvider');
  return context;
}

export const ALL_ARCHETYPES = ARCHETYPES;
export const ALL_STYLES = COMMUNICATION_STYLES;
export const ALL_PREFS = RELATIONSHIP_PREFS;
export const ALL_INTERESTS = INTEREST_POOL;
