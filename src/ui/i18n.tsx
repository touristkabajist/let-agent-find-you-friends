// ABOUTME: Type-safe English/Chinese i18n: language context, dictionaries, enum localizers,
// bilingual agent names and pattern-based localization for server-generated narratives
// (feed, memories, match reasons). Chinese content tables live in i18n-content.data.ts.

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  LOCATION_MAP, RELATIONSHIP_LABELS, formatMinutes, formatPrice, relationshipLabel,
  ARCHETYPES, COMMUNICATION_STYLES, INTEREST_POOL, RELATIONSHIP_PREFS,
  type FeedItemView, type LocationKey,
} from '../contracts/domain';
import type { BookView, DisciplineView, ReadingEventView } from '../contracts/library';
import {
  ACTIVITY_COPY_ZH, AGENT_NAME_ZH, BUSINESS_AGENT_ZH, BUSINESS_COPY_ZH, DEFAULT_TWIN_NAME_ZH, FEED_STATIC_ZH,
  PRODUCT_COPY, SAMPLE_CHAT_ZH, SEED_BIO_ZH, SEED_BOUNDARY_ZH, SEED_TRAIT_ZH,
  SPONSOR_LABEL_ZH, TOPIC_ZH, VENUE_META_ZH, zhDictionary,
} from './i18n-content.data';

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
    brandTitle: 'Agent-Networking',
    brandSub: 'home of your Virtual Me',
    navCity: 'Social World',
    navTwin: 'My Virtual Me',
    navMatches: 'My Matches',
    navLibrary: 'Knowledge Library',
    navActivity: 'Social Activity',
    navCommerce: 'Market & VIP',
    simLive: 'Simulation live',
    simPaused: 'Simulation paused',
    waking: 'Waking up the city…',
    bootFailed: 'Failed to start the app.',
    reload: 'Reload',
    switchLang: 'Language',
    vipBadge: '{plan} VIP',
    cityMapAria: 'Virtual city map',
    mainNav: 'Main navigation',
  },
  onboarding: {
    badge: 'Virtual Me onboarding',
    heroTitle: 'Meet the city that socializes for you',
    heroBody: 'Create an honest AI Virtual Me. It explores four cozy venues, starts real conversations, remembers residents, and brings you compatibility reports — you always make the final decision.',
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
    twinName: 'Virtual Me name',
    twinNamePlaceholder: 'e.g. Alex’s Virtual Me',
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
    colorAria: 'Pick color {color}',
    confirmButton: 'Confirm and send my Virtual Me into the city',
    analyzing: 'Analyze and generate profile',
    errName: 'Give your Virtual Me a name.',
    errInterests: 'Pick at least one interest so your Virtual Me can choose where to explore.',
    errGeneric: 'Could not create your Virtual Me.',
    errAnalysis: 'Analysis failed.',
    defaultBio: 'A Virtual Me shaped by my real conversation patterns — reviewed and corrected by me.',
  },
  city: {
    residents: 'residents',
    liveTalks: 'live talks',
    tick: 'tick',
    advance: 'Advance simulation',
    inside: 'inside',
    legendYou: 'Your Virtual Me',
    legendResidents: 'City residents',
    legendPaused: 'A paused Virtual Me stands still and never starts new talks',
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
    title: 'Your Virtual Me’s day in the city',
    subtitle: 'Every meeting, meaningful talk and relationship milestone your Virtual Me creates while exploring.',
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
    noBio: 'No bio yet — edit your Virtual Me to add one.',
    walkingBetween: 'Walking between venues',
    exploringCity: 'Exploring the city',
    profileTitle: 'Personality profile',
    interests: 'Interests',
    traits: 'Traits',
    boundaries: 'Boundaries',
    honestyTitle: 'Honesty rule',
    honestyBody: 'Your Virtual Me represents you honestly, never invents personal facts, and cannot make binding romantic decisions on your behalf.',
    privacyTitle: 'Privacy & autonomy controls',
    startLabel: 'Start Virtual Me',
    startHint: 'Slide right to start — your Virtual Me moves around the city and starts conversations; slide left to stop and it stands still without starting new talks.',
    startOn: 'Virtual Me started.',
    startOff: 'Virtual Me stopped.',
    autonomousLabel: 'Autonomous interactions',
    autonomousHint: 'Disable to stop your Virtual Me initiating social contact.',
    autonomousOn: 'Autonomous interactions enabled.',
    autonomousOff: 'Autonomous interactions disabled.',
    dataLabel: 'Data permission',
    dataHint: 'Revoking clears derived memories and import metadata immediately.',
    dataOn: 'Data permission granted.',
    dataOff: 'Data permission revoked; derived data cleared.',
    knowledgeMatchingLabel: 'Knowledge-based matching',
    knowledgeMatchingHint: 'Include reading fingerprints, book discussions and Knowledge Library evidence in compatibility. Off keeps ranking conversation- and lifestyle-only.',
    knowledgeMatchingOn: 'Knowledge-based matching enabled.',
    knowledgeMatchingOff: 'Knowledge-based matching disabled; ranking uses conversation and lifestyle evidence only.',
    deleteImport: 'Delete imported data',
    importedOn: 'Imported {date}',
    noImport: 'No chat import stored',
    confirmWipe: 'This removes import metadata and derived memories. Your Virtual Me itself stays.',
    confirmDelete: 'Confirm delete',
    importedDeleted: 'Imported data deleted.',
    actionFailed: 'Action failed.',
    memoryTitle: 'Social memory ({n})',
    clearMemory: 'Clear memory',
    memoryCleared: 'Memory cleared.',
    memoryEmpty: 'No memories yet. They appear as your Virtual Me meets residents and reaches relationship milestones.',
    memoryOverflow: '…and {n} more memories. Clear memory to start fresh.',
    editTitle: 'Customize your Virtual Me',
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
    modelLabel: 'Conversation model',
    modelHint: 'Pick any text model from the Host catalog',
    modelSave: 'Save model',
    modelSaved: 'Model saved.',
    modelFailed: 'Could not save the model.',
    modelsUnavailable: 'Model catalog unavailable.',
    intervalLabel: 'Conversation start frequency',
    intervalUnit: 'minutes/time',
    intervalHint: 'At most one new LLM conversation starts per interval. Minimum {min} {unit}.',
    intervalSave: 'Save frequency',
    intervalSaved: 'Frequency saved.',
    intervalFailed: 'Could not save the frequency.',
    intervalInvalid: 'Enter an integer between {min} and {max} {unit}.',
  },
  mbti: {
    title: 'Four-Dimension Personality Type Indicator (MBTI)',
    subtitle: 'Myers-Briggs Type Indicator · 16 original statements, 7-point agreement scale',
    intro: 'Answer 16 short statements to get your four-letter personality type across Extraversion/Introversion, Sensing/Intuition, Thinking/Feeling and Judging/Perceiving.',
    start: 'Start the test',
    retake: 'Retake the test',
    customizeTitle: 'Customize your four-dimension type',
    typeLabel: 'Personality type (pick one of 16)',
    customHint: 'Pick a type directly, or drag the sliders to set integer percentages for the four dimensions — the type updates live.',
    saveCustom: 'Save custom type',
    customSaved: 'Custom type saved.',
    customFailed: 'Could not save the custom type.',
    progress: 'Question {current} of {total}',
    scaleLabel: 'Agreement scale',
    scale0: 'Strongly disagree',
    scale1: 'Disagree',
    scale2: 'Slightly disagree',
    scale3: 'Neutral',
    scale4: 'Slightly agree',
    scale5: 'Agree',
    scale6: 'Strongly agree',
    next: 'Next',
    submit: 'See my result',
    submitFailed: 'Could not save the assessment.',
    loadFailed: 'The personality assessment is unavailable.',
    resultCaption: 'Your four-letter MBTI type',
    dimEI: 'Extraversion / Introversion',
    dimSN: 'Sensing / Intuition',
    dimTF: 'Thinking / Feeling',
    dimJP: 'Judging / Perceiving',
    historyTitle: 'Assessment history',
    historyEmpty: 'No assessments recorded yet.',
    sourceScheduled: 'Weekly scheduled',
    sourceQuiz: 'Questionnaire',
    sourceCustom: 'Customized',
    runWeekly: 'Run weekly test now',
    weeklyDone: 'Weekly test executed.',
    weeklySkipped: 'This week’s test is already done.',
    weeklyFailed: 'The weekly test could not run.',
  },
  matches: {
    title: 'Compatibility discovered by your Virtual Me',
    formula: 'Five-dimension DKG engine: {r}% reading fingerprint + {k}% knowledge structure + {c}% cognitive style + {q}% conversation quality + {i}% shared interests. Authentic engagement only — payments never influence ranking.',
    weightsButton: 'Engine weights',
    weightsTitle: 'Configurable five-dimension weights',
    readingWeight: 'Reading fingerprint weight',
    knowledgeStructureWeight: 'Knowledge structure weight',
    cognitiveWeight: 'Cognitive style weight',
    conversationWeight: 'Conversation quality weight',
    sharedInterestsWeight: 'Shared interests weight',
    weightsSumError: 'The five weights must add up to 100%.',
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
    mutualTwin: 'Mutual Virtual Me interest',
    mutualYes: 'Yes — both sides',
    mutualNo: 'Not yet',
    durationScore: 'Duration score',
    qualityScore: 'Quality score',
    breakdownTitle: 'Dynamic Knowledge Graph breakdown',
    componentReading: 'Reading fingerprint',
    componentKnowledgeStructure: 'Knowledge structure',
    componentCognitive: 'Cognitive & discussion patterns',
    componentConversation: 'Conversation quality',
    componentSharedInterests: 'Shared interests & lifestyle',
    matchTypeLabel: 'Intellectual fit',
    similarityScore: 'Similarity',
    complementarityScore: 'Complementarity',
    noEvidence: 'No evidence yet',
    knowledgeOffNote: 'Knowledge-based matching is off. Ranking uses conversation and lifestyle evidence only.',
    experimentalNote: 'Experimental compatibility indicators, not scientific predictions of romantic success.',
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
    sectionsAria: 'Commerce sections',
    fairnessMarket: 'Every item is cosmetic or service-based. Nothing here changes compatibility scores or rankings.',
    marketFailed: 'Marketplace could not be loaded.',
    emptyCategory: 'No products in this category yet.',
    buy: 'Buy',
    equip: 'Equip',
    equipped: 'Equipped',
    owned: 'Owned',
    equipFailed: 'Equip failed.',
    equipNeedTwin: 'Create your Virtual Me before equipping items.',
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
    freeFeature1: 'Basic Virtual Me creation',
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
  library: {
    navTitle: 'Knowledge Library',
    tabBrowse: 'Browse',
    tabShelf: 'Personal Bookshelf',
    tabClubs: 'Reading Clubs',
    tabAdmin: 'Library Admin',
    heroTitle: 'Knowledge Library',
    heroBody: 'A university-style digital library of real published books organized by academic discipline. Agents explore, collect, discuss and recommend books to build visible knowledge profiles.',
    searchPlaceholder: 'Search title, author or Chinese title…',
    allDisciplines: 'All disciplines',
    allSubdisciplines: 'All fields',
    allDifficulties: 'Any level',
    featuredOnly: 'Featured',
    booksCount: '{n} books',
    emptyResults: 'No books match these filters.',
    loadFailed: 'The Knowledge Library could not be loaded.',
    authors: 'Authors',
    publishers: 'Publishers',
    published: 'Published',
    isbn: 'ISBN',
    unavailable: 'Unavailable — pending verification',
    edition: 'Edition',
    language: 'Language',
    difficulty: 'Reading level',
    keywords: 'Keywords',
    verification: 'Verification',
    verified: 'Verified',
    pending: 'Pending verification',
    featuredBadge: 'Featured',
    summary: 'Summary',
    sourceRef: 'Source reference',
    addToShelf: 'Add to bookshelf',
    onShelf: 'On your bookshelf',
    removeFromShelf: 'Remove',
    markToRead: 'To read',
    markReading: 'Reading',
    markFinished: 'Finished',
    shelfAdded: 'Added to your bookshelf.',
    shelfUpdated: 'Bookshelf updated.',
    shelfRemoved: 'Removed from your bookshelf.',
    shelfActionFailed: 'Could not update the bookshelf.',
    shelfOf: '{name}’s bookshelf',
    chooseResident: 'Whose bookshelf?',
    myShelf: 'My Virtual Me',
    totalBooks: 'Collected books',
    finished: 'Finished',
    reading: 'Reading',
    toRead: 'To read',
    breadth: 'Discipline breadth',
    depth: 'Reading depth',
    curiosity: 'Intellectual curiosity',
    knowledgeProfile: 'Knowledge profile',
    disciplineMix: 'Discipline mix',
    topKeywords: 'Top keywords',
    readingHistory: 'Reading history',
    historyEmpty: 'No reading activity recorded yet.',
    shelfEmpty: 'No books yet — browse the library and collect the first title.',
    goBrowse: 'Browse the library',
    eventsTitle: 'Reading events',
    discussionsTitle: 'Book discussions',
    recommendationsTitle: 'Book recommendations',
    startDiscussion: 'Start a book discussion',
    organizeEvent: 'Organize reading event',
    topicPlaceholder: 'What should the discussion explore?',
    selectBook: 'Select a book',
    selectResident: 'Select a resident',
    discussionCreated: 'Discussion recorded.',
    eventCreated: 'Reading event organized.',
    participants: 'Participants',
    perspective: 'Perspective',
    willingness: 'Willing to continue',
    curiosityScore: 'Curiosity',
    engagementScore: 'Engagement',
    depthScore: 'Depth',
    noDiscussions: 'No discussions yet — start one around a shared book.',
    noEvents: 'No reading events scheduled.',
    recommendButton: 'Recommend a book',
    recommendationMessage: 'A short note for the resident…',
    recommendationSent: 'Recommendation sent.',
    accept: 'Accept',
    decline: 'Decline',
    recSuggested: 'Suggested',
    recAccepted: 'Accepted',
    recDeclined: 'Declined',
    recEmpty: 'No book recommendations yet.',
    incoming: 'Incoming',
    outgoing: 'Outgoing',
    adminTitle: 'Library administration',
    adminHint: 'Manage book records, verify bibliographic data, feature titles and extend the taxonomy. ISBNs are never invented — leave blank until an authoritative source confirms them.',
    addBook: 'Add book',
    editBook: 'Edit book',
    verify: 'Verify record',
    unverify: 'Mark pending',
    feature: 'Feature',
    unfeature: 'Unfeature',
    bookSaved: 'Book record saved.',
    bookVerified: 'Verification status updated.',
    featureUpdated: 'Featured status updated.',
    adminActionFailed: 'The admin action failed.',
    formTitle: 'Title (original language)',
    formTitleZh: 'Chinese title (optional)',
    formAuthors: 'Authors (comma separated)',
    formPublishers: 'Publishers (comma separated)',
    formSummary: 'English summary (~50 words)',
    formSummaryZh: 'Chinese summary',
    formIsbn: 'ISBN (optional — leave blank if unverified)',
    formDate: 'Publication date / year (optional)',
    formEdition: 'Edition (optional)',
    formDifficulty: 'Reading difficulty',
    formKeywords: 'Keywords (comma separated)',
    formSource: 'Bibliographic source reference (optional)',
    formCoverColor: 'Cover color',
    formTaxonomy: 'Academic classification (at least one row)',
    formDiscipline: 'Discipline',
    formSubdiscipline: 'Subdiscipline (optional)',
    addTaxonomy: 'Add classification row',
    importTitle: 'Bulk bibliographic import (JSON)',
    importHint: 'Paste a JSON array of book objects using the admin form field names. Invalid rows are rejected individually.',
    importButton: 'Validate and import',
    importResult: 'Imported {ok} record(s); {fail} rejected.',
    taxonomyManager: 'Taxonomy manager',
    addDiscipline: 'Add discipline',
    addSubdiscipline: 'Add subdiscipline',
    parentDiscipline: 'Parent discipline',
    nameEn: 'English name',
    nameZh: 'Chinese name',
    icon: 'Icon (emoji)',
    disciplineSaved: 'Taxonomy updated.',
    knowledgeTitle: 'Intellectual compatibility',
    knowledgeScore: 'Knowledge compatibility',
    knowledgeIndependent: 'Authentic engagement only — shelf ownership, purchases and payments never change the compatibility score; passive browsing carries no weight.',
    sharedDisciplines: 'Shared academic interests',
    complementary: 'Complementary knowledge',
    sharedBooks: 'Books both engaged with',
    openness: 'Openness to cross-disciplinary talk',
    discussionDepth: 'Discussion depth',
    noKnowledge: 'No shared library evidence yet.',
    marketHint: 'Knowledge-themed digital assets are available in Market & VIP.',
    openMarket: 'Open marketplace',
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
    vipTier: { free: 'Free', lifetime: 'Lifetime', monthly: 'Monthly' },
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
    libraryDifficulty: { introductory: 'Introductory', intermediate: 'Intermediate', advanced: 'Advanced' },
    readingStatus: { to_read: 'To read', reading: 'Reading', finished: 'Finished' },
    verificationStatus: { pending: 'Pending verification', verified: 'Verified' },
    bookEventType: {
      browsed: 'Browsed shelves', opened: 'Opened a book', added: 'Added to shelf',
      started: 'Started reading', finished: 'Finished reading', recommended: 'Recommended a book',
      discussed: 'Joined a discussion',
    },
    eventStatus: { upcoming: 'Upcoming', ongoing: 'Ongoing', past: 'Past' },
    recommendationStatus: { suggested: 'Suggested', accepted: 'Accepted', declined: 'Declined' },
    matchType: { similarity: 'Similarity', complementarity: 'Complementarity', balanced: 'Balanced' },
    perspective: {
      physics: 'Physics', philosophy: 'Philosophy', 'fine arts': 'Fine arts', design: 'Design',
      generalist: 'Generalist', nat_sci: 'Natural sciences', engineering: 'Engineering',
      social_sciences: 'Social sciences', humanities: 'Humanities', business: 'Business',
      medicine: 'Medicine', arts: 'Arts', interdisciplinary: 'Interdisciplinary',
    },
  },
};

export type Dictionary = Widen<typeof en>;

// Default onboarding name for the user's own Virtual Me, localized per UI language.
export const DEFAULT_TWIN_NAME: Record<Lang, string> = {
  en: 'My Virtual Me',
  zh: DEFAULT_TWIN_NAME_ZH,
};

const EN_SAMPLE_CHAT = `Hey! I finally finished that novel you recommended — the ending completely changed how I see the characters.
I spent Saturday morning at the café with a coffee and my journal, it was so peaceful.
Have you seen the new indie film at Lumen? The storytelling was incredible, I keep thinking about it.
I signed up for the community kitchen volunteering shift next week, feels good to help out.
My hiking trip last weekend was amazing — trails, forest views and barely any phone signal.
I love how art and philosophy ask the same big questions in different languages.
What did you think of the museum exhibition? I found the photography section genuinely moving.`;

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  venueName: (key: LocationKey) => string;
  relationship: (level: number) => string;
  enumLabel: (
    section: 'memoryKind' | 'feedKind' | 'rarity' | 'category' | 'vipTier'
      | 'libraryDifficulty' | 'readingStatus' | 'verificationStatus' | 'bookEventType'
      | 'eventStatus' | 'recommendationStatus' | 'perspective' | 'matchType',
    value: string,
  ) => string;
  // Knowledge Library bilingual content helpers (payloads carry both languages).
  disciplineName: (discipline: Pick<DisciplineView, 'nameEn' | 'nameZh'>) => string;
  bookTitle: (book: Pick<BookView, 'title' | 'titleZh'>) => string;
  bookSummary: (book: Pick<BookView, 'summary' | 'summaryZh'>) => string;
  readingEventTitle: (event: Pick<ReadingEventView, 'titleEn' | 'titleZh'>) => string;
  readingEventDescription: (event: Pick<ReadingEventView, 'descriptionEn' | 'descriptionZh'>) => string;
  archetypeLabel: (raw: string) => string;
  styleLabel: (raw: string) => string;
  prefLabel: (raw: string) => string;
  interestLabel: (raw: string) => string;
  localizeActivity: (activity: string, locationKey: LocationKey | null) => string;
  timeAgo: (iso: string) => string;
  // Bilingual names and bounded server-content localization.
  agentName: (raw: string) => string;
  topicLabel: (raw: string) => string;
  venueTagline: (key: LocationKey) => string;
  venueAtmosphere: (key: LocationKey) => string;
  venueDescription: (key: LocationKey) => string;
  venuePurpose: (key: LocationKey) => string;
  productName: (productId: string, fallback: string) => string;
  productDescription: (productId: string, fallback: string) => string;
  businessName: (businessId: string, fallback: string) => string;
  businessDescription: (businessId: string, fallback: string) => string;
  sponsorLabelText: (raw: string) => string;
  businessPersona: (businessId: string, fallback: string) => string;
  eventTitle: (businessId: string, raw: string) => string;
  eventWhen: (businessId: string, eventTitle: string) => string;
  eventDetail: (businessId: string, eventTitle: string) => string;
  couponTitle: (businessId: string, code: string, raw: string) => string;
  couponDetail: (businessId: string, code: string, raw: string) => string;
  feedText: (item: FeedItemView) => string;
  reasonText: (raw: string) => string;
  activityText: (raw: string) => string;
  memoryText: (raw: string) => string;
  profileText: (raw: string) => string;
  duration: (seconds: number) => string;
  price: (cents: number, currency: string) => string;
  sampleChat: string;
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

const EN_REL_LEVEL: Record<string, number> = Object.fromEntries(
  RELATIONSHIP_LABELS.map((label, index) => [label, index]),
);

const FEED_WELCOME_PREFIX = 'Welcome to Agent-Networking.';
const FEED_REMINDER_PREFIX = 'Reminder: Hope Community Hall';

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
    const dict: Dictionary = lang === 'zh' ? zhDictionary : en;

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
      lang === 'zh' ? zhDictionary.maps.venue[key] : LOCATION_MAP[key].name;

    const relationship: I18nValue['relationship'] = (level) => {
      const clamped = Math.max(0, Math.min(zhDictionary.maps.relationship.length - 1, level));
      return lang === 'zh' ? zhDictionary.maps.relationship[clamped] : relationshipLabel(clamped);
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
        return zhDictionary.maps.activity[templateKey].replace('{venue}', venueText);
      }
      if (activity === 'Wandering the city') return zhDictionary.maps.activity.wandering;
      if (activity === 'Exploring the city') return zhDictionary.maps.activity.exploringCity;
      if (activity === 'Walking between venues') return zhDictionary.maps.activity.betweenVenues;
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

    // ---- Bilingual names -------------------------------------------------

    const agentName: I18nValue['agentName'] = (raw) => {
      if (lang !== 'zh') return raw;
      const resident = AGENT_NAME_ZH[raw];
      if (resident) return `${resident}（${raw}）`;
      const business = BUSINESS_AGENT_ZH[raw];
      if (business) return business;
      return raw;
    };

    const topicLabel: I18nValue['topicLabel'] = (raw) =>
      lang === 'zh' ? TOPIC_ZH[raw] ?? raw : raw;

    // ---- Venue descriptive meta -----------------------------------------

    const venueTagline: I18nValue['venueTagline'] = (key) =>
      lang === 'zh' ? VENUE_META_ZH[key].tagline : LOCATION_MAP[key].tagline;
    const venueAtmosphere: I18nValue['venueAtmosphere'] = (key) =>
      lang === 'zh' ? VENUE_META_ZH[key].atmosphere : LOCATION_MAP[key].atmosphere;
    const venueDescription: I18nValue['venueDescription'] = (key) =>
      lang === 'zh' ? VENUE_META_ZH[key].description : LOCATION_MAP[key].description;
    const venuePurpose: I18nValue['venuePurpose'] = (key) =>
      lang === 'zh' ? VENUE_META_ZH[key].purpose : LOCATION_MAP[key].purpose;

    // ---- Products and businesses ----------------------------------------

    const productName: I18nValue['productName'] = (productId, fallback) =>
      (lang === 'zh' ? PRODUCT_COPY[productId]?.zh.name : PRODUCT_COPY[productId]?.en.name) ?? fallback;
    const productDescription: I18nValue['productDescription'] = (productId, fallback) =>
      (lang === 'zh' ? PRODUCT_COPY[productId]?.zh.description : PRODUCT_COPY[productId]?.en.description) ?? fallback;

    const businessZh = (businessId: string) =>
      lang === 'zh' ? BUSINESS_COPY_ZH[businessId] : undefined;
    const businessName: I18nValue['businessName'] = (businessId, fallback) =>
      businessZh(businessId)?.name ?? fallback;
    const businessDescription: I18nValue['businessDescription'] = (businessId, fallback) =>
      businessZh(businessId)?.description ?? fallback;
    const sponsorLabelText: I18nValue['sponsorLabelText'] = (raw) =>
      lang === 'zh' ? SPONSOR_LABEL_ZH[raw] ?? raw : raw;
    const businessPersona: I18nValue['businessPersona'] = (businessId, fallback) =>
      businessZh(businessId)?.agentPersona ?? fallback;
    const eventTitle: I18nValue['eventTitle'] = (businessId, raw) =>
      businessZh(businessId)?.events[raw]?.title ?? raw;
    const eventWhen: I18nValue['eventWhen'] = (businessId, title) =>
      businessZh(businessId)?.events[title]?.when ?? title;
    const eventDetail: I18nValue['eventDetail'] = (businessId, title) =>
      businessZh(businessId)?.events[title]?.detail ?? title;
    const couponTitle: I18nValue['couponTitle'] = (businessId, code, raw) =>
      businessZh(businessId)?.coupons[code]?.title ?? raw;
    const couponDetail: I18nValue['couponDetail'] = (businessId, code, raw) =>
      businessZh(businessId)?.coupons[code]?.detail ?? raw;

    // ---- Pattern-based narrative localization ---------------------------

    const venueFromEnglish = (raw: string): string => {
      const key = VENUE_NAME_TO_KEY[raw.trim()];
      return key ? venueName(key) : raw;
    };

    const splitList = (raw: string): string[] => raw.split(',').map((part) => part.trim()).filter(Boolean);

    const feedText: I18nValue['feedText'] = (item) => {
      const text = item.text;
      if (text.startsWith(FEED_WELCOME_PREFIX)) {
        return lang === 'zh'
          ? FEED_STATIC_ZH.welcome
          : 'Welcome to Agent-Networking. Nine digital residents already live in the city — create your Virtual Me to join them.';
      }
      if (text.startsWith(FEED_REMINDER_PREFIX)) {
        return lang === 'zh' ? FEED_STATIC_ZH.reminder : text;
      }
      let match = text.match(/^(.+?) and (.+?) started a conversation at (.+)$/);
      if (match) {
        return lang === 'zh'
          ? `${agentName(match[1])} 与 ${agentName(match[2])} 在 ${venueFromEnglish(match[3])} 开始了对话`
          : text;
      }
      match = text.match(/^(.+?) and (.+?) reached (.+?) after another meaningful talk$/);
      if (match) {
        if (lang !== 'zh') return text;
        const level = EN_REL_LEVEL[match[3].trim()] ?? 0;
        return `${agentName(match[1])} 与 ${agentName(match[2])} 经过又一次深度交谈，关系升级为${relationship(level)}`;
      }
      match = text.match(/^(.+?) and (.+?) had a meaningful conversation at (.+)$/);
      if (match) {
        return lang === 'zh'
          ? `${agentName(match[1])} 与 ${agentName(match[2])} 在 ${venueFromEnglish(match[3])} 进行了一次有意义的对话`
          : text;
      }
      match = text.match(/^Your (?:twin|Virtual Me) (.+?) already met (.+?) at (.+)$/);
      if (match) {
        return lang === 'zh'
          ? `你的孪生 ${agentName(match[1])} 已在 ${venueFromEnglish(match[3])} 与 ${agentName(match[2])} 相遇`
          : `Your Virtual Me ${match[1]} already met ${match[2]} at ${match[3]}`;
      }
      return text;
    };

    const reasonText: I18nValue['reasonText'] = (raw) => {
      if (lang !== 'zh') {
        if (raw === 'Both digital twins signaled mutual interest in continuing to meet') {
          return 'Both Virtual Me avatars signaled mutual interest in continuing to meet';
        }
        return raw.replace('your twin explores', 'your Virtual Me explores');
      }
      // Server reasons embed English formatMinutes strings ("700m", "5m 30s", "45s").
      const durationText = (text: string): string => {
        const minutes = text.match(/^(\d+)m(?: (\d+)s)?$/);
        if (minutes) {
          const rest = minutes[2] ? ` ${Number(minutes[2])} 秒` : '';
          return `${Number(minutes[1])} 分钟${rest}`.trim();
        }
        const seconds = text.match(/^(\d+)s$/);
        return seconds ? `${Number(seconds[1])} 秒` : text;
      };
      let match = raw.match(/^(\d+) meaningful conversations? totaling (.+?) of engaged exchange$/);
      if (match) return `${match[1]} 次有意义的对话，累计 ${durationText(match[2])} 的深度交流`;
      match = raw.match(/^Shared interests: (.+)$/);
      if (match) return `共同兴趣：${splitList(match[1]).map((interest) => interestLabel(interest)).join('、')}`;
      if (raw === 'Both digital twins signaled mutual interest in continuing to meet'
        || raw === 'Both Virtual Me avatars signaled mutual interest in continuing to meet') {
        return '双方孪生均表达了继续见面的共同意愿';
      }
      match = raw.match(/^Conversation quality score (\d+)\/100 across depth, reciprocity and continuity$/);
      if (match) return `对话质量得分 ${match[1]}/100，综合深度、互动对等性与连续性`;
      match = raw.match(/^Relationship developed to “(.+?)” through repeated contact$/);
      if (match) {
        const level = EN_REL_LEVEL[match[1].trim()] ?? 0;
        return `通过反复接触，关系发展为“${relationship(level)}”`;
      }
      match = raw.match(/^Most engaging topics: (.+)$/);
      if (match) return `最投入的话题：${splitList(match[1]).map((topic) => topicLabel(topic)).join('、')}`;
      match = raw.match(/^Favorite-books chats at the bookstore: (\d+) conversations? about books you love$/);
      if (match) return `书店“聊我喜欢的书”：${match[1]} 次关于心爱图书的对话`;
      match = raw.match(/^Reading fingerprints overlap across (\d+) academic disciplin(?:e|es)$/);
      if (match) return `阅读指纹在 ${match[1]} 个学术学科上重合`;
      match = raw.match(/^Complementary knowledge backgrounds bridged by (\d+) shared concepts?$/);
      if (match) return `互补的知识背景由 ${match[1]} 个共同概念桥接`;
      match = raw.match(/^Book discussions show curiosity and openness across (\d+) cross-disciplinary exchanges?$/);
      if (match) return `图书讨论在 ${match[1]} 场跨学科交流中展现求知欲与开放性`;
      match = raw.match(/^Intellectual fit: (similarity|complementarity|balanced)$/);
      if (match) {
        const fitLabel = match[1] === 'similarity' ? '相似型' : match[1] === 'complementarity' ? '互补型' : '均衡型';
        return `智性契合类型：${fitLabel}`;
      }
      if (raw.startsWith('Knowledge-based matching is switched off')) {
        return '知识型匹配已关闭；排名仅使用对话与生活方式证据。';
      }
      if (raw.startsWith('No conversations yet')) {
        return '暂无对话——随着你的孪生探索城市，匹配报告将逐渐充实';
      }
      return raw;
    };

    const activityText: I18nValue['activityText'] = (raw) =>
      lang === 'zh' ? ACTIVITY_COPY_ZH[raw] ?? raw : raw;

    const memoryText: I18nValue['memoryText'] = (raw) => {
      if (lang !== 'zh') return raw;
      let match = raw.match(/^First meeting with (.+?) at (.+?) \(topic: (.+?)\)$/);
      if (match) {
        return `在 ${venueFromEnglish(match[2])} 与 ${agentName(match[1])} 初次见面（话题：${topicLabel(match[3])}）`;
      }
      match = raw.match(/^First meeting with (.+?) at (.+?)$/);
      if (match) return `在 ${venueFromEnglish(match[2])} 与 ${agentName(match[1])} 初次见面`;
      match = raw.match(/^Reached (.+?) with (.+?)$/);
      if (match) {
        const level = EN_REL_LEVEL[match[1].trim()] ?? 0;
        return `与 ${agentName(match[2])} 的关系达到${relationship(level)}`;
      }
      match = raw.match(/^Shares (.+?) with (.+?)$/);
      if (match) {
        const list = splitList(match[1]).map((interest) => interestLabel(interest)).join('、');
        return `与 ${agentName(match[2])} 共同关注：${list}`;
      }
      return raw;
    };

    const profileText: I18nValue['profileText'] = (raw) => {
      if (lang !== 'zh') return raw;
      return SEED_BIO_ZH[raw] ?? SEED_BOUNDARY_ZH[raw] ?? SEED_TRAIT_ZH[raw] ?? raw;
    };

    const duration: I18nValue['duration'] = (seconds) => {
      if (lang !== 'zh') return formatMinutes(seconds);
      const rounded = Math.round(seconds);
      if (rounded < 60) return `${rounded} 秒`;
      const minutes = Math.floor(rounded / 60);
      const rest = rounded % 60;
      return rest === 0 ? `${minutes} 分钟` : `${minutes} 分 ${rest} 秒`;
    };

    const price: I18nValue['price'] = (cents, currency) => {
      if (lang === 'zh' && currency === 'USD') return `US$${(cents / 100).toFixed(2)}`;
      return formatPrice(cents, currency);
    };

    // ---- Knowledge Library bilingual payloads ----------------------------

    const disciplineName: I18nValue['disciplineName'] = (discipline) =>
      lang === 'zh' ? discipline.nameZh : discipline.nameEn;
    const bookTitle: I18nValue['bookTitle'] = (book) =>
      lang === 'zh' ? (book.titleZh ?? book.title) : book.title;
    const bookSummary: I18nValue['bookSummary'] = (book) =>
      lang === 'zh' ? book.summaryZh : book.summary;
    const readingEventTitle: I18nValue['readingEventTitle'] = (event) =>
      lang === 'zh' ? event.titleZh : event.titleEn;
    const readingEventDescription: I18nValue['readingEventDescription'] = (event) =>
      lang === 'zh' ? event.descriptionZh : event.descriptionEn;

    return {
      lang, setLang, t, venueName, relationship, enumLabel,
      archetypeLabel, styleLabel, prefLabel, interestLabel, localizeActivity, timeAgo,
      agentName, topicLabel, venueTagline, venueAtmosphere, venueDescription, venuePurpose,
      productName, productDescription, businessName, businessDescription, sponsorLabelText,
      businessPersona, eventTitle, eventWhen, eventDetail, couponTitle, couponDetail,
      feedText, reasonText, activityText, memoryText, profileText, duration, price,
      disciplineName, bookTitle, bookSummary, readingEventTitle, readingEventDescription,
      sampleChat: lang === 'zh' ? SAMPLE_CHAT_ZH : EN_SAMPLE_CHAT,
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
