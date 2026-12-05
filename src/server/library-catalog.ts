// ABOUTME: Bilingual Knowledge Library seed catalog. Pure data module (no sqlite imports)
// so tests can validate catalog integrity without a database.
//
// Bibliographic policy: every book is a real, widely documented publication with stable
// title/author/publisher/year facts. ISBNs are intentionally NOT seeded — 13-digit edition
// identifiers must be admin-verified against an authoritative source; the UI renders NULL
// ISBNs as "unavailable" instead of guessing. verification_status starts as "pending".

import type { ReadingDifficulty, ReadingStatus } from '../contracts/library';

export interface SubdisciplineSeed {
  key: string;
  nameEn: string;
  nameZh: string;
}

export interface DisciplineSeed {
  key: string;
  nameEn: string;
  nameZh: string;
  icon: string;
  color: string;
  subdisciplines: SubdisciplineSeed[];
}

export interface BookTaxonomySeed {
  discipline: string;
  subdiscipline: string | null;
}

export interface BookSeed {
  slug: string;
  title: string;
  titleZh: string | null;
  edition: string | null;
  language: string;
  publicationDate: string;
  isbn: null;
  summary: string;
  summaryZh: string;
  difficulty: ReadingDifficulty;
  coverColor: string;
  coverImagePath: string | null;
  keywords: string[];
  sourceReference: string | null;
  authors: string[];
  publishers: string[];
  taxonomy: BookTaxonomySeed[];
  featured: boolean;
}

export interface ShelfBookSeed {
  slug: string;
  status: ReadingStatus;
}

export interface ShelfSeed {
  agentId: string;
  books: ShelfBookSeed[];
}

export interface DiscussionSeed {
  slug: string;
  bookSlug: string;
  topic: string;
  participants: Array<{ agentId: string; perspective: string }>;
  curiosity: number;
  engagement: number;
  depth: number;
  daysAgo: number;
}

export interface ReadingEventSeed {
  slug: string;
  titleEn: string;
  titleZh: string;
  bookSlug: string | null;
  descriptionEn: string;
  descriptionZh: string;
  inDays: number;
}

export interface RecommendationSeed {
  slug: string;
  fromAgent: string;
  toAgent: string;
  bookSlug: string;
  message: string;
  status: 'suggested' | 'accepted' | 'declined';
  daysAgo: number;
}

export interface KnowledgeProductSeed {
  productId: string;
  name: string;
  category: 'decoration' | 'theme' | 'clothing';
  priceCents: number;
  icon: string;
  color: string;
  rarity: 'common' | 'rare' | 'exclusive';
  description: string;
}

// ---------------------------------------------------------------------------
// Level 1 + 2: university-style academic taxonomy (bilingual, dynamically
// extensible at runtime through the admin discipline endpoints).
// ---------------------------------------------------------------------------

export const TAXONOMY_SEED: DisciplineSeed[] = [
  {
    key: 'nat_sci', nameEn: 'Natural Sciences', nameZh: '理学', icon: '🔬', color: '#6f9b8a',
    subdisciplines: [
      { key: 'mathematics', nameEn: 'Mathematics', nameZh: '数学' },
      { key: 'physics', nameEn: 'Physics', nameZh: '物理学' },
      { key: 'chemistry', nameEn: 'Chemistry', nameZh: '化学' },
      { key: 'biology', nameEn: 'Biology', nameZh: '生物学' },
      { key: 'earth_sciences', nameEn: 'Earth Sciences', nameZh: '地球科学' },
      { key: 'astronomy', nameEn: 'Astronomy', nameZh: '天文学' },
    ],
  },
  {
    key: 'engineering', nameEn: 'Engineering & Technology', nameZh: '工学', icon: '⚙️', color: '#6f86c9',
    subdisciplines: [
      { key: 'electrical_engineering', nameEn: 'Electrical Engineering', nameZh: '电气工程' },
      { key: 'computer_science', nameEn: 'Computer Science', nameZh: '计算机科学' },
      { key: 'mechanical_engineering', nameEn: 'Mechanical Engineering', nameZh: '机械工程' },
      { key: 'civil_engineering', nameEn: 'Civil Engineering', nameZh: '土木工程' },
      { key: 'chemical_engineering', nameEn: 'Chemical Engineering', nameZh: '化学工程' },
      { key: 'materials_science', nameEn: 'Materials Science', nameZh: '材料科学' },
      { key: 'energy_engineering', nameEn: 'Energy Engineering', nameZh: '能源工程' },
      { key: 'artificial_intelligence', nameEn: 'Artificial Intelligence', nameZh: '人工智能' },
    ],
  },
  {
    key: 'social_sciences', nameEn: 'Social Sciences', nameZh: '社会科学', icon: '🏛️', color: '#d9a84e',
    subdisciplines: [
      { key: 'economics', nameEn: 'Economics', nameZh: '经济学' },
      { key: 'sociology', nameEn: 'Sociology', nameZh: '社会学' },
      { key: 'psychology', nameEn: 'Psychology', nameZh: '心理学' },
      { key: 'political_science', nameEn: 'Political Science', nameZh: '政治学' },
      { key: 'anthropology', nameEn: 'Anthropology', nameZh: '人类学' },
      { key: 'education', nameEn: 'Education', nameZh: '教育学' },
      { key: 'geography', nameEn: 'Geography', nameZh: '地理学' },
    ],
  },
  {
    key: 'humanities', nameEn: 'Humanities', nameZh: '人文学科', icon: '📜', color: '#b5844f',
    subdisciplines: [
      { key: 'philosophy', nameEn: 'Philosophy', nameZh: '哲学' },
      { key: 'history', nameEn: 'History', nameZh: '历史学' },
      { key: 'literature', nameEn: 'Literature', nameZh: '文学' },
      { key: 'linguistics', nameEn: 'Linguistics', nameZh: '语言学' },
      { key: 'art_history', nameEn: 'Art History', nameZh: '艺术史' },
      { key: 'cultural_studies', nameEn: 'Cultural Studies', nameZh: '文化研究' },
    ],
  },
  {
    key: 'business', nameEn: 'Business & Management', nameZh: '商学', icon: '💼', color: '#d9835f',
    subdisciplines: [
      { key: 'finance', nameEn: 'Finance', nameZh: '金融学' },
      { key: 'accounting', nameEn: 'Accounting', nameZh: '会计学' },
      { key: 'management', nameEn: 'Management', nameZh: '管理学' },
      { key: 'marketing', nameEn: 'Marketing', nameZh: '市场营销学' },
      { key: 'entrepreneurship', nameEn: 'Entrepreneurship', nameZh: '创业学' },
      { key: 'international_business', nameEn: 'International Business', nameZh: '国际商务' },
    ],
  },
  {
    key: 'medicine', nameEn: 'Medicine & Health Sciences', nameZh: '医学', icon: '🩺', color: '#e58fb0',
    subdisciplines: [
      { key: 'medicine', nameEn: 'Medicine', nameZh: '医学' },
      { key: 'neuroscience', nameEn: 'Neuroscience', nameZh: '神经科学' },
      { key: 'public_health', nameEn: 'Public Health', nameZh: '公共卫生' },
      { key: 'pharmacology', nameEn: 'Pharmacology', nameZh: '药理学' },
      { key: 'biomedical_sciences', nameEn: 'Biomedical Sciences', nameZh: '生物医学' },
    ],
  },
  {
    key: 'arts', nameEn: 'Arts & Creative Industries', nameZh: '艺术', icon: '🎨', color: '#c07cd6',
    subdisciplines: [
      { key: 'music', nameEn: 'Music', nameZh: '音乐' },
      { key: 'fine_arts', nameEn: 'Fine Arts', nameZh: '美术' },
      { key: 'design', nameEn: 'Design', nameZh: '设计' },
      { key: 'architecture', nameEn: 'Architecture', nameZh: '建筑学' },
      { key: 'film_studies', nameEn: 'Film Studies', nameZh: '电影学' },
      { key: 'performing_arts', nameEn: 'Performing Arts', nameZh: '表演艺术' },
    ],
  },
  {
    key: 'interdisciplinary', nameEn: 'Interdisciplinary Studies', nameZh: '交叉学科', icon: '🔗', color: '#5f9ea0',
    subdisciplines: [
      { key: 'environmental_studies', nameEn: 'Environmental Studies', nameZh: '环境研究' },
      { key: 'sustainability', nameEn: 'Sustainability', nameZh: '可持续发展' },
      { key: 'cognitive_science', nameEn: 'Cognitive Science', nameZh: '认知科学' },
      { key: 'data_science', nameEn: 'Data Science', nameZh: '数据科学' },
      { key: 'sts', nameEn: 'Science and Technology Studies', nameZh: '科技与社会研究' },
      { key: 'behavioral_economics', nameEn: 'Behavioral Economics', nameZh: '行为经济学' },
    ],
  },
];

// ---------------------------------------------------------------------------
// Level 3: real published books as structured digital assets.
// ---------------------------------------------------------------------------

export const BOOK_SEED: BookSeed[] = [
  {
    slug: 'strang_linear_algebra',
    title: 'Introduction to Linear Algebra', titleZh: '线性代数导论', edition: '5th edition',
    language: 'en', publicationDate: '2016', isbn: null,
    summary: 'A clear, application-centered introduction to linear algebra covering vectors and matrices, subspaces, determinants, eigenvalues, singular value decomposition and linear transformations. The fifth edition emphasizes computation alongside theory, showing how the subject supports engineering, data analysis and the broader sciences.',
    summaryZh: '系统介绍向量空间、矩阵、线性变换与特征值，建立现代线性代数的核心知识体系，并展示其在科学与工程中的应用。第五版兼顾计算与理论，是全球广泛使用的经典教材。',
    difficulty: 'intermediate', coverColor: '#6f9b8a',
    coverImagePath: '/vendor/covers/strang-linear-algebra.png',
    keywords: ['linear algebra', 'matrices', 'eigenvalues', 'textbook'],
    sourceReference: 'Wellesley-Cambridge Press official catalog, 5th edition (2016). Cover image bundled as an authorized demo asset.',
    authors: ['Gilbert Strang'], publishers: ['Wellesley-Cambridge Press'],
    taxonomy: [{ discipline: 'nat_sci', subdiscipline: 'mathematics' }],
    featured: true,
  },
  {
    slug: 'hawking_brief_history',
    title: 'A Brief History of Time', titleZh: '时间简史', edition: null,
    language: 'en', publicationDate: '1988', isbn: null,
    summary: 'Hawking guides general readers from the Big Bang and black holes to the search for a unified theory of physics. Without heavy mathematics, the book explores the origin and fate of the universe, the nature of time, and the boundary where cosmology meets philosophy.',
    summaryZh: '霍金以通俗方式讲述宇宙的起源与命运，从大爆炸、黑洞到时间的本质，带领读者探索物理学与哲学交汇处的根本问题，是全球最具影响力的科普著作之一。',
    difficulty: 'intermediate', coverColor: '#6f9b8a', coverImagePath: null,
    keywords: ['cosmology', 'black holes', 'big bang', 'time'],
    sourceReference: null,
    authors: ['Stephen Hawking'], publishers: ['Bantam Books'],
    taxonomy: [
      { discipline: 'nat_sci', subdiscipline: 'physics' },
      { discipline: 'humanities', subdiscipline: 'philosophy' },
    ],
    featured: true,
  },
  {
    slug: 'dawkins_selfish_gene',
    title: 'The Selfish Gene', titleZh: '自私的基因', edition: null,
    language: 'en', publicationDate: '1976', isbn: null,
    summary: 'Dawkins reframes evolution through the gene’s-eye view, arguing that natural selection acts primarily on genes rather than individuals or groups. He introduces memes as cultural replicators and explains altruism, cooperation and animal behavior as consequences of selfish genes working through their hosts.',
    summaryZh: '道金斯以基因视角重新解释自然选择，提出进化的基本单位是基因而非个体，并引入“模因”概念解释文化传播，深刻改变了人们对利他、合作与动物行为的理解。',
    difficulty: 'intermediate', coverColor: '#6f9b8a', coverImagePath: null,
    keywords: ['evolution', 'genetics', 'altruism', 'memes'],
    sourceReference: null,
    authors: ['Richard Dawkins'], publishers: ['Oxford University Press'],
    taxonomy: [{ discipline: 'nat_sci', subdiscipline: 'biology' }],
    featured: false,
  },
  {
    slug: 'rudin_principles_analysis',
    title: 'Principles of Mathematical Analysis', titleZh: '数学分析原理', edition: '3rd edition',
    language: 'en', publicationDate: '1976', isbn: null,
    summary: 'Known affectionately as “Baby Rudin,” this compact classic builds rigorous real analysis from the real number system through sequences, continuity, differentiation, Riemann integration and multivariable calculus. Its terse proofs set the standard for mathematical precision expected of undergraduate mathematics majors.',
    summaryZh: '俗称“小 Rudin”的经典教材，从实数系出发，严谨构建序列、连续性、微分、黎曼积分与多元微积分体系，以简洁而精密的证明闻名，是数学专业本科生的分析学标杆。',
    difficulty: 'advanced', coverColor: '#6f9b8a', coverImagePath: null,
    keywords: ['real analysis', 'proofs', 'calculus', 'textbook'],
    sourceReference: null,
    authors: ['Walter Rudin'], publishers: ['McGraw-Hill'],
    taxonomy: [{ discipline: 'nat_sci', subdiscipline: 'mathematics' }],
    featured: false,
  },
  {
    slug: 'sagan_cosmos',
    title: 'Cosmos', titleZh: '宇宙', edition: null,
    language: 'en', publicationDate: '1980', isbn: null,
    summary: 'Companion to the landmark television series, Cosmos traces the history of scientific thought from ancient astronomy to space exploration. Sagan blends physics, biology and philosophy into a sweeping account of how humans discovered their place in an immense and intelligible universe.',
    summaryZh: '与同名经典纪录片相伴的科普名著，追溯从古代天文到太空探索的科学思想史，萨根以诗意笔触融合物理、生物与哲学，讲述人类如何在浩瀚宇宙中认识自身。',
    difficulty: 'introductory', coverColor: '#6f9b8a', coverImagePath: null,
    keywords: ['astronomy', 'history of science', 'popular science'],
    sourceReference: null,
    authors: ['Carl Sagan'], publishers: ['Random House'],
    taxonomy: [{ discipline: 'nat_sci', subdiscipline: 'astronomy' }],
    featured: false,
  },
  {
    slug: 'martin_clean_code',
    title: 'Clean Code', titleZh: '代码整洁之道', edition: null,
    language: 'en', publicationDate: '2008', isbn: null,
    summary: 'A practical handbook of software craftsmanship arguing that code is read far more often than it is written. Martin names the principles of meaningful names, small functions, clean tests and disciplined refactoring, with Java examples that illustrate how teams keep large codebases maintainable.',
    summaryZh: '软件工艺领域的实践经典，强调代码被阅读的次数远多于编写。书中通过命名、函数设计、测试与重构等原则与 Java 示例，指导团队保持大型代码库的可维护性。',
    difficulty: 'intermediate', coverColor: '#6f86c9', coverImagePath: null,
    keywords: ['software engineering', 'refactoring', 'testing', 'code quality'],
    sourceReference: null,
    authors: ['Robert C. Martin'], publishers: ['Prentice Hall'],
    taxonomy: [{ discipline: 'engineering', subdiscipline: 'computer_science' }],
    featured: false,
  },
  {
    slug: 'russell_norvig_aima',
    title: 'Artificial Intelligence: A Modern Approach', titleZh: '人工智能：一种现代方法', edition: '4th edition',
    language: 'en', publicationDate: '2020', isbn: null,
    summary: 'The standard university textbook on AI, surveying intelligent agents, search, probabilistic reasoning, machine learning, natural language processing, perception and robotics. The fourth edition expands deep learning coverage while keeping the unifying theme of rational decision-making under uncertainty.',
    summaryZh: '全球高校广泛采用的人工智能标准教材，系统覆盖智能体、搜索、概率推理、机器学习、自然语言处理、感知与机器人，第四版大幅扩充深度学习内容，贯穿不确定条件下理性决策的主线。',
    difficulty: 'advanced', coverColor: '#6f86c9', coverImagePath: null,
    keywords: ['artificial intelligence', 'machine learning', 'agents', 'textbook'],
    sourceReference: null,
    authors: ['Stuart Russell', 'Peter Norvig'], publishers: ['Prentice Hall'],
    taxonomy: [
      { discipline: 'engineering', subdiscipline: 'artificial_intelligence' },
      { discipline: 'engineering', subdiscipline: 'computer_science' },
    ],
    featured: false,
  },
  {
    slug: 'grainger_power_systems',
    title: 'Power System Analysis', titleZh: '电力系统分析', edition: null,
    language: 'en', publicationDate: '1994', isbn: null,
    summary: 'A foundational engineering text on electric power systems covering circuit modeling, transformers, transmission lines, load flow, fault analysis and protection. Its worked examples explain how generation, networks and loads are designed and operated as one reliable grid.',
    summaryZh: '电力系统领域的工程基础教材，涵盖电路建模、变压器、输电线路、潮流计算、故障分析与保护，通过大量算例说明发电、电网与负荷如何作为可靠整体设计与运行。',
    difficulty: 'advanced', coverColor: '#6f86c9', coverImagePath: null,
    keywords: ['power systems', 'electrical grid', 'load flow', 'fault analysis'],
    sourceReference: null,
    authors: ['John J. Grainger', 'William D. Stevenson Jr.'], publishers: ['McGraw-Hill'],
    taxonomy: [{ discipline: 'engineering', subdiscipline: 'electrical_engineering' }],
    featured: false,
  },
  {
    slug: 'norman_design_everyday',
    title: 'The Design of Everyday Things', titleZh: '设计心理学', edition: 'Revised edition',
    language: 'en', publicationDate: '2013', isbn: null,
    summary: 'Norman shows how everyday objects confuse users because designers neglect human psychology. Through doors, switches and appliances, he introduces affordances, signifiers, feedback and error-tolerant design, establishing user-centered design as a discipline rather than a matter of taste.',
    summaryZh: '诺曼从门、开关与家电等日常物品出发，揭示糟糕设计源于对人类心理的忽视，系统提出可供性、意符、反馈与容错设计等概念，奠定了以用户为中心的设计学科基础。',
    difficulty: 'introductory', coverColor: '#c07cd6', coverImagePath: null,
    keywords: ['user-centered design', 'affordances', 'usability', 'psychology'],
    sourceReference: null,
    authors: ['Don Norman'], publishers: ['Basic Books'],
    taxonomy: [
      { discipline: 'arts', subdiscipline: 'design' },
      { discipline: 'interdisciplinary', subdiscipline: 'cognitive_science' },
    ],
    featured: false,
  },
  {
    slug: 'kahneman_fast_slow',
    title: 'Thinking, Fast and Slow', titleZh: '思考，快与慢', edition: null,
    language: 'en', publicationDate: '2011', isbn: null,
    summary: 'Nobel laureate Kahneman summarizes decades of research on the two systems driving human thought: fast intuition and slow deliberation. He documents cognitive biases, heuristics and framing effects, showing why even experts make predictable errors in judgment and choice.',
    summaryZh: '诺奖得主卡尼曼总结数十年研究，提出驱动思维的两套系统：快速直觉与缓慢深思，揭示认知偏差、启发式与框架效应如何让专家也犯下可预测的判断错误。',
    difficulty: 'introductory', coverColor: '#d9a84e', coverImagePath: null,
    keywords: ['cognitive bias', 'decision making', 'heuristics', 'behavioral science'],
    sourceReference: null,
    authors: ['Daniel Kahneman'], publishers: ['Farrar, Straus and Giroux'],
    taxonomy: [
      { discipline: 'social_sciences', subdiscipline: 'psychology' },
      { discipline: 'interdisciplinary', subdiscipline: 'behavioral_economics' },
    ],
    featured: true,
  },
  {
    slug: 'piketty_capital',
    title: 'Capital in the Twenty-First Century', titleZh: '21世纪资本论', edition: null,
    language: 'en', publicationDate: '2014', isbn: null,
    summary: 'Drawing on centuries of tax and estate records, Piketty documents how the rate of return on capital tends to outpace economic growth, concentrating wealth. His analysis of inequality across nations sparked worldwide debate and policy proposals for progressive capital taxation.',
    summaryZh: '皮凯蒂基于数百年税收与遗产记录，论证资本回报率长期倾向于高于经济增长率，从而推动财富集中。其跨国不平等分析引发全球辩论与累进资本税政策讨论。',
    difficulty: 'advanced', coverColor: '#d9a84e', coverImagePath: null,
    keywords: ['inequality', 'capital', 'economic history', 'tax policy'],
    sourceReference: null,
    authors: ['Thomas Piketty'], publishers: ['Harvard University Press'],
    taxonomy: [{ discipline: 'social_sciences', subdiscipline: 'economics' }],
    featured: false,
  },
  {
    slug: 'diamond_ggs',
    title: 'Guns, Germs, and Steel', titleZh: '枪炮、病菌与钢铁', edition: null,
    language: 'en', publicationDate: '1997', isbn: null,
    summary: 'Diamond asks why Eurasian societies came to dominate much of the world, rejecting racial explanations in favor of geography, agriculture, domesticable species and disease immunity. The Pulitzer-winning book reframes human history as an ecological and technological accident of continents.',
    summaryZh: '戴蒙德追问为何欧亚社会长期主导世界，摒弃种族解释，转向地理、农业、可驯化物种与疾病免疫等因素，这部普利策奖著作将人类历史重构为大陆生态与技术条件的产物。',
    difficulty: 'intermediate', coverColor: '#d9a84e', coverImagePath: null,
    keywords: ['geography', 'civilization', 'agriculture', 'pulitzer prize'],
    sourceReference: null,
    authors: ['Jared Diamond'], publishers: ['W. W. Norton'],
    taxonomy: [
      { discipline: 'social_sciences', subdiscipline: 'anthropology' },
      { discipline: 'social_sciences', subdiscipline: 'geography' },
    ],
    featured: false,
  },
  {
    slug: 'cialdini_influence',
    title: 'Influence: The Psychology of Persuasion', titleZh: '影响力', edition: 'Revised edition',
    language: 'en', publicationDate: '2006', isbn: null,
    summary: 'Cialdini distills years of field research into six principles of persuasion: reciprocity, commitment, social proof, authority, liking and scarcity. With experiments and sales-floor stories, the book explains how compliance professionals shape decisions and how readers can defend against manipulation.',
    summaryZh: '西奥迪尼将多年田野研究提炼为互惠、承诺、社会认同、权威、喜好与稀缺六大说服原则，结合实验与销售场景解释顺从心理，并帮助读者识别与抵御操纵。',
    difficulty: 'introductory', coverColor: '#d9a84e', coverImagePath: null,
    keywords: ['persuasion', 'psychology', 'marketing', 'compliance'],
    sourceReference: null,
    authors: ['Robert Cialdini'], publishers: ['Harper Business'],
    taxonomy: [
      { discipline: 'social_sciences', subdiscipline: 'psychology' },
      { discipline: 'business', subdiscipline: 'marketing' },
    ],
    featured: false,
  },
  {
    slug: 'russell_western_philosophy',
    title: 'A History of Western Philosophy', titleZh: '西方哲学史', edition: null,
    language: 'en', publicationDate: '1945', isbn: null,
    summary: 'Russell surveys Western philosophy from the pre-Socratics through the early twentieth century, connecting thinkers to their political and cultural circumstances. Witty and opinionated, the book won the Nobel laureate a huge general audience and remains a gateway to the discipline’s canon.',
    summaryZh: '罗素纵览从前苏格拉底到二十世纪初的西方哲学，将思想家置于政治与文化语境中解读，文笔犀利、观点鲜明，既是诺奖作者的畅销名著，也是进入哲学经典的重要门径。',
    difficulty: 'advanced', coverColor: '#b5844f', coverImagePath: null,
    keywords: ['philosophy', 'intellectual history', 'canon'],
    sourceReference: null,
    authors: ['Bertrand Russell'], publishers: ['Simon & Schuster'],
    taxonomy: [{ discipline: 'humanities', subdiscipline: 'philosophy' }],
    featured: false,
  },
  {
    slug: 'orwell_1984',
    title: 'Nineteen Eighty-Four', titleZh: '1984', edition: null,
    language: 'en', publicationDate: '1949', isbn: null,
    summary: 'Orwell’s dystopian novel imagines a totalitarian state ruled by surveillance, historical revisionism and the Party’s demand that power be accepted as an end in itself. Through Winston Smith’s doomed rebellion, it coined enduring warnings about language, truth and political control.',
    summaryZh: '奥威尔的反乌托邦小说描绘监控、历史篡改与权力至上的极权国家，通过温斯顿注定失败的反抗，提出关于语言、真相与政治控制的持久警示，“老大哥”等术语由此进入日常语言。',
    difficulty: 'introductory', coverColor: '#b5844f', coverImagePath: null,
    keywords: ['dystopia', 'totalitarianism', 'surveillance', 'fiction'],
    sourceReference: null,
    authors: ['George Orwell'], publishers: ['Secker & Warburg'],
    taxonomy: [{ discipline: 'humanities', subdiscipline: 'literature' }],
    featured: false,
  },
  {
    slug: 'harari_sapiens',
    title: 'Sapiens: A Brief History of Humankind', titleZh: '人类简史', edition: null,
    language: 'en', publicationDate: '2015', isbn: null,
    summary: 'Harari tells the story of Homo sapiens across the cognitive, agricultural and scientific revolutions, arguing that shared fictions—money, nations, corporations and human rights—enable large-scale cooperation. The sweeping synthesis made deep-history questions a mainstream reading topic.',
    summaryZh: '赫拉利以认知革命、农业革命与科学革命为线索讲述智人历史，提出货币、国家、公司与人权等“共同想象”支撑了大规模合作，让宏大历史问题成为大众阅读议题。',
    difficulty: 'introductory', coverColor: '#b5844f', coverImagePath: null,
    keywords: ['human history', 'civilization', 'cooperation', 'big history'],
    sourceReference: null,
    authors: ['Yuval Noah Harari'], publishers: ['Harper'],
    taxonomy: [
      { discipline: 'humanities', subdiscipline: 'history' },
      { discipline: 'social_sciences', subdiscipline: 'anthropology' },
    ],
    featured: true,
  },
  {
    slug: 'ries_lean_startup',
    title: 'The Lean Startup', titleZh: '精益创业', edition: null,
    language: 'en', publicationDate: '2011', isbn: null,
    summary: 'Ries adapts lean manufacturing to startups, proposing build-measure-learn loops, minimum viable products and validated learning instead of elaborate business plans. The method treats entrepreneurship as management under extreme uncertainty and has reshaped how both new ventures and large firms innovate.',
    summaryZh: '赖斯将精益思想引入创业，提出“开发—测量—认知”循环、最小可行产品与经证实的认知，替代冗长商业计划，把创业定义为高度不确定性下的管理活动，深刻影响创新实践。',
    difficulty: 'introductory', coverColor: '#d9835f', coverImagePath: null,
    keywords: ['entrepreneurship', 'MVP', 'innovation', 'management'],
    sourceReference: null,
    authors: ['Eric Ries'], publishers: ['Crown Business'],
    taxonomy: [
      { discipline: 'business', subdiscipline: 'entrepreneurship' },
      { discipline: 'business', subdiscipline: 'management' },
    ],
    featured: false,
  },
  {
    slug: 'porter_competitive_strategy',
    title: 'Competitive Strategy', titleZh: '竞争战略', edition: null,
    language: 'en', publicationDate: '1980', isbn: null,
    summary: 'Porter’s framework of five forces—rivalry, entrants, substitutes, suppliers and buyers—gave strategists a structural way to analyze industry profitability. Alongside generic strategies of cost leadership and differentiation, it remains the backbone of business-school strategy teaching.',
    summaryZh: '波特提出五力模型——同业竞争、新进入者、替代品、供应商与买方——为行业盈利分析提供结构化框架，配合成本领先与差异化等通用战略，至今仍是商学院战略教学的主干。',
    difficulty: 'advanced', coverColor: '#d9835f', coverImagePath: null,
    keywords: ['strategy', 'five forces', 'industry analysis', 'competitive advantage'],
    sourceReference: null,
    authors: ['Michael E. Porter'], publishers: ['Free Press'],
    taxonomy: [{ discipline: 'business', subdiscipline: 'management' }],
    featured: false,
  },
  {
    slug: 'graham_intelligent_investor',
    title: 'The Intelligent Investor', titleZh: '聪明的投资者', edition: null,
    language: 'en', publicationDate: '1949', isbn: null,
    summary: 'Graham, mentor to Warren Buffett, introduces value investing: Mr. Market’s mood swings, margin of safety and the distinction between investment and speculation. Its principles of disciplined, long-term analysis made it the foundational text for generations of fund managers.',
    summaryZh: '作为沃伦·巴菲特的导师，格雷厄姆系统阐述价值投资：市场先生的情绪波动、安全边际以及投资与投机的分野，其纪律化长期分析原则成为几代基金经理的奠基读物。',
    difficulty: 'intermediate', coverColor: '#d9835f', coverImagePath: null,
    keywords: ['value investing', 'margin of safety', 'finance', 'long-term'],
    sourceReference: null,
    authors: ['Benjamin Graham'], publishers: ['Harper & Brothers'],
    taxonomy: [{ discipline: 'business', subdiscipline: 'finance' }],
    featured: false,
  },
  {
    slug: 'mukherjee_emperor_maladies',
    title: 'The Emperor of All Maladies: A Biography of Cancer', titleZh: '众病之王：癌症传', edition: null,
    language: 'en', publicationDate: '2010', isbn: null,
    summary: 'This Pulitzer-winning “biography” of cancer weaves ancient descriptions, the rise of chemotherapy, radical surgery, immunology and targeted therapy into one narrative. Mukherjee pairs rigorous science with patient stories, framing oncology as a long human contest of humility and ingenuity.',
    summaryZh: '这部普利策奖作品以“传记”笔法书写癌症：从古代记述到化疗、根治性手术、免疫学与靶向治疗的演进，融合严谨科学与患者故事，展现肿瘤学史上人类的谦逊与智慧。',
    difficulty: 'advanced', coverColor: '#e58fb0', coverImagePath: null,
    keywords: ['cancer', 'oncology', 'medical history', 'pulitzer prize'],
    sourceReference: null,
    authors: ['Siddhartha Mukherjee'], publishers: ['Scribner'],
    taxonomy: [{ discipline: 'medicine', subdiscipline: 'medicine' }],
    featured: false,
  },
  {
    slug: 'gawande_being_mortal',
    title: 'Being Mortal', titleZh: '最好的告别', edition: null,
    language: 'en', publicationDate: '2014', isbn: null,
    summary: 'Surgeon-writer Gawande confronts how modern medicine fails people at the end of life, where nursing homes and aggressive procedures often override personal priorities. Through family stories and hospice research, he argues care should serve dignity and meaning, not merely longer survival.',
    summaryZh: '外科医生葛文德直面现代医学在生命终点的失灵：疗养院与激进治疗常常压过个人意愿。通过家庭故事与安宁疗护研究，他主张医疗应守护尊严与意义，而非只追求延长生存。',
    difficulty: 'introductory', coverColor: '#e58fb0', coverImagePath: null,
    keywords: ['end of life', 'hospice', 'aging', 'medical ethics'],
    sourceReference: null,
    authors: ['Atul Gawande'], publishers: ['Metropolitan Books'],
    taxonomy: [
      { discipline: 'medicine', subdiscipline: 'public_health' },
      { discipline: 'medicine', subdiscipline: 'medicine' },
    ],
    featured: false,
  },
  {
    slug: 'walker_why_we_sleep',
    title: 'Why We Sleep', titleZh: '我们为什么要睡觉', edition: null,
    language: 'en', publicationDate: '2017', isbn: null,
    summary: 'Neuroscientist Walker synthesizes research on REM and deep sleep, showing how sleep regulates memory, emotions, immunity and metabolism, while chronic short sleep raises risks from dementia to heart disease. The book turned sleep hygiene into a mainstream public-health conversation.',
    summaryZh: '神经科学家沃克综合快速眼动与深睡眠研究，阐明睡眠如何调节记忆、情绪、免疫与代谢，长期睡眠不足如何升高痴呆与心脏病风险，推动睡眠健康成为公共卫生议题。',
    difficulty: 'introductory', coverColor: '#e58fb0', coverImagePath: null,
    keywords: ['sleep', 'neuroscience', 'health', 'memory'],
    sourceReference: null,
    authors: ['Matthew Walker'], publishers: ['Scribner'],
    taxonomy: [{ discipline: 'medicine', subdiscipline: 'neuroscience' }],
    featured: false,
  },
  {
    slug: 'gombrich_story_art',
    title: 'The Story of Art', titleZh: '艺术的故事', edition: null,
    language: 'en', publicationDate: '1950', isbn: null,
    summary: 'Gombrich’s survey of painting, sculpture and architecture from cave art to modernism has introduced millions to art history. Written in plain language without jargon, it emphasizes how each generation solves the problems inherited from the one before, making stylistic change feel human and logical.',
    summaryZh: '贡布里希从洞穴壁画到现代主义，通俗讲述绘画、雕塑与建筑的演进，强调每一代人如何回应前人留下的问题，让风格变迁显得合乎人性与逻辑，是数百万人的艺术史入门。',
    difficulty: 'introductory', coverColor: '#c07cd6', coverImagePath: null,
    keywords: ['art history', 'painting', 'architecture', 'survey'],
    sourceReference: null,
    authors: ['E.H. Gombrich'], publishers: ['Phaidon'],
    taxonomy: [
      { discipline: 'humanities', subdiscipline: 'art_history' },
      { discipline: 'arts', subdiscipline: 'fine_arts' },
    ],
    featured: false,
  },
  {
    slug: 'levitin_brain_music',
    title: 'This Is Your Brain on Music', titleZh: null, edition: null,
    language: 'en', publicationDate: '2006', isbn: null,
    summary: 'A musician turned neuroscientist explains what happens in the brain when we listen, remember and perform music. Covering pitch, rhythm, emotion and expertise, the book turns concert-hall experience into a tour of attention, memory and the cognitive architecture of sound.',
    summaryZh: '由音乐人转型的神经科学家解释大脑在聆听、记忆与演奏音乐时的运作，涵盖音高、节奏、情绪与专业技能，把音乐厅体验转化为注意力、记忆与声音认知架构的导览。',
    difficulty: 'introductory', coverColor: '#c07cd6', coverImagePath: null,
    keywords: ['music', 'cognitive science', 'neuroscience', 'perception'],
    sourceReference: null,
    authors: ['Daniel J. Levitin'], publishers: ['Dutton'],
    taxonomy: [
      { discipline: 'arts', subdiscipline: 'music' },
      { discipline: 'interdisciplinary', subdiscipline: 'cognitive_science' },
    ],
    featured: false,
  },
  {
    slug: 'carson_silent_spring',
    title: 'Silent Spring', titleZh: '寂静的春天', edition: null,
    language: 'en', publicationDate: '1962', isbn: null,
    summary: 'Carson documents how pesticides such as DDT accumulate through food chains, killing birds and harming human health. Her meticulous science and lyrical writing launched the modern environmental movement, leading to regulatory reform and the founding of the Environmental Protection Agency.',
    summaryZh: '卡森以详实科学证据记录 DDT 等杀虫剂如何沿食物链累积、伤害鸟类与人类健康，严谨而富有诗意的写作催生了现代环保运动，直接推动监管改革与环保机构建立。',
    difficulty: 'introductory', coverColor: '#5f9ea0', coverImagePath: null,
    keywords: ['environment', 'pesticides', 'ecology', 'conservation'],
    sourceReference: null,
    authors: ['Rachel Carson'], publishers: ['Houghton Mifflin'],
    taxonomy: [
      { discipline: 'interdisciplinary', subdiscipline: 'environmental_studies' },
      { discipline: 'nat_sci', subdiscipline: 'biology' },
    ],
    featured: true,
  },
  {
    slug: 'thaler_sunstein_nudge',
    title: 'Nudge', titleZh: '助推', edition: null,
    language: 'en', publicationDate: '2008', isbn: null,
    summary: 'Thaler and Sunstein show how “choice architecture” quietly steers decisions in cafeterias, pensions and organ donation. Combining behavioral economics with libertarian paternalism, they argue gentle, reversible nudges can improve outcomes without banning options or coercing citizens.',
    summaryZh: '塞勒与桑斯坦展示“选择架构”如何在食堂、养老金与器官捐赠中悄悄影响决策，融合行为经济学与自由家长主义，论证温和、可逆的助推能在不禁止选择的前提下改善结果。',
    difficulty: 'intermediate', coverColor: '#5f9ea0', coverImagePath: null,
    keywords: ['behavioral economics', 'choice architecture', 'public policy'],
    sourceReference: null,
    authors: ['Richard H. Thaler', 'Cass R. Sunstein'], publishers: ['Yale University Press'],
    taxonomy: [
      { discipline: 'interdisciplinary', subdiscipline: 'behavioral_economics' },
      { discipline: 'social_sciences', subdiscipline: 'psychology' },
    ],
    featured: false,
  },
  {
    slug: 'pinker_mind_works',
    title: 'How the Mind Works', titleZh: null, edition: null,
    language: 'en', publicationDate: '1997', isbn: null,
    summary: 'Pinker synthesizes cognitive science and evolutionary psychology to explain perception, reasoning, emotion and social relationships as computational adaptations. Drawing on linguistics, neuroscience and anthropology, he argues the mind is an engineered system shaped by natural selection.',
    summaryZh: '平克综合认知科学与进化心理学，将感知、推理、情绪与社会关系解释为计算性适应机制，横跨语言学、神经科学与人类学，论证心智是自然选择塑造的精密系统。',
    difficulty: 'advanced', coverColor: '#5f9ea0', coverImagePath: null,
    keywords: ['cognitive science', 'evolutionary psychology', 'mind', 'language'],
    sourceReference: null,
    authors: ['Steven Pinker'], publishers: ['W. W. Norton'],
    taxonomy: [
      { discipline: 'interdisciplinary', subdiscipline: 'cognitive_science' },
      { discipline: 'social_sciences', subdiscipline: 'psychology' },
    ],
    featured: false,
  },
  {
    slug: 'silver_signal_noise',
    title: 'The Signal and the Noise', titleZh: '信号与噪声', edition: null,
    language: 'en', publicationDate: '2012', isbn: null,
    summary: 'Statistician Silver examines why so many predictions fail—in politics, earthquakes, finance and sports—and how Bayesian thinking, probabilistic judgment and humility separate accurate forecasts from overconfident noise. The book became a touchstone for data-literacy in the analytics era.',
    summaryZh: '统计学家西尔剖析政治、地震、金融与体育领域预测失败的原因，展示贝叶斯思维、概率判断与谦逊态度如何区分准确预测与过度自信的噪声，成为分析时代数据素养的标杆读物。',
    difficulty: 'intermediate', coverColor: '#5f9ea0', coverImagePath: null,
    keywords: ['prediction', 'bayesian', 'statistics', 'forecasting'],
    sourceReference: null,
    authors: ['Nate Silver'], publishers: ['Penguin Press'],
    taxonomy: [{ discipline: 'interdisciplinary', subdiscipline: 'data_science' }],
    featured: false,
  },
];

// ---------------------------------------------------------------------------
// Agent Personal Bookshelf seeds. Owen (npc_8) is the math/physics collector;
// Iris (npc_3) is the philosophy/literature collector. Both finished Hawking,
// which powers the seeded cross-disciplinary discussion below.
// ---------------------------------------------------------------------------

export const SHELF_SEED: ShelfSeed[] = [
  {
    agentId: 'agent_npc_8',
    books: [
      { slug: 'strang_linear_algebra', status: 'finished' },
      { slug: 'hawking_brief_history', status: 'finished' },
      { slug: 'dawkins_selfish_gene', status: 'finished' },
      { slug: 'rudin_principles_analysis', status: 'reading' },
      { slug: 'sagan_cosmos', status: 'finished' },
      { slug: 'martin_clean_code', status: 'finished' },
      { slug: 'russell_norvig_aima', status: 'reading' },
      { slug: 'grainger_power_systems', status: 'to_read' },
      { slug: 'kahneman_fast_slow', status: 'finished' },
      { slug: 'thaler_sunstein_nudge', status: 'reading' },
      { slug: 'pinker_mind_works', status: 'to_read' },
      { slug: 'silver_signal_noise', status: 'finished' },
    ],
  },
  {
    agentId: 'agent_npc_3',
    books: [
      { slug: 'hawking_brief_history', status: 'finished' },
      { slug: 'russell_western_philosophy', status: 'finished' },
      { slug: 'orwell_1984', status: 'finished' },
      { slug: 'harari_sapiens', status: 'reading' },
      { slug: 'diamond_ggs', status: 'finished' },
      { slug: 'cialdini_influence', status: 'to_read' },
      { slug: 'norman_design_everyday', status: 'finished' },
      { slug: 'gombrich_story_art', status: 'finished' },
      { slug: 'carson_silent_spring', status: 'reading' },
      { slug: 'piketty_capital', status: 'to_read' },
    ],
  },
  {
    agentId: 'agent_npc_1',
    books: [
      { slug: 'norman_design_everyday', status: 'finished' },
      { slug: 'gombrich_story_art', status: 'reading' },
      { slug: 'levitin_brain_music', status: 'to_read' },
      { slug: 'sagan_cosmos', status: 'finished' },
    ],
  },
  {
    agentId: 'agent_npc_2',
    books: [
      { slug: 'carson_silent_spring', status: 'reading' },
      { slug: 'sagan_cosmos', status: 'finished' },
      { slug: 'silver_signal_noise', status: 'to_read' },
    ],
  },
  {
    agentId: 'agent_npc_4',
    books: [
      { slug: 'gawande_being_mortal', status: 'finished' },
      { slug: 'carson_silent_spring', status: 'finished' },
      { slug: 'walker_why_we_sleep', status: 'reading' },
    ],
  },
  {
    agentId: 'agent_npc_5',
    books: [
      { slug: 'levitin_brain_music', status: 'finished' },
      { slug: 'orwell_1984', status: 'finished' },
      { slug: 'gombrich_story_art', status: 'to_read' },
    ],
  },
  {
    agentId: 'agent_npc_6',
    books: [
      { slug: 'diamond_ggs', status: 'finished' },
      { slug: 'harari_sapiens', status: 'reading' },
      { slug: 'carson_silent_spring', status: 'finished' },
    ],
  },
  {
    agentId: 'agent_npc_7',
    books: [
      { slug: 'gombrich_story_art', status: 'finished' },
      { slug: 'norman_design_everyday', status: 'finished' },
      { slug: 'orwell_1984', status: 'reading' },
    ],
  },
  {
    agentId: 'agent_npc_9',
    books: [
      { slug: 'gawande_being_mortal', status: 'reading' },
      { slug: 'carson_silent_spring', status: 'finished' },
      { slug: 'russell_western_philosophy', status: 'to_read' },
    ],
  },
];

export const DISCUSSION_SEED: DiscussionSeed[] = [
  {
    slug: 'disc_hawking_time',
    bookSlug: 'hawking_brief_history',
    topic: 'What does time mean outside the universe?',
    participants: [
      { agentId: 'agent_npc_8', perspective: 'physics' },
      { agentId: 'agent_npc_3', perspective: 'philosophy' },
    ],
    curiosity: 0.92, engagement: 0.85, depth: 0.8, daysAgo: 3,
  },
  {
    slug: 'disc_gombrich_style',
    bookSlug: 'gombrich_story_art',
    topic: 'How artistic styles reflect the societies that produce them',
    participants: [
      { agentId: 'agent_npc_1', perspective: 'fine arts' },
      { agentId: 'agent_npc_7', perspective: 'design' },
    ],
    curiosity: 0.78, engagement: 0.74, depth: 0.66, daysAgo: 6,
  },
];

export const READING_EVENT_SEED: ReadingEventSeed[] = [
  {
    slug: 'evt_hawking_club',
    titleEn: 'Reading Club: A Brief History of Time',
    titleZh: '读书会：《时间简史》',
    bookSlug: 'hawking_brief_history',
    descriptionEn: 'A cross-disciplinary reading club meeting at Inkwell Bookstore. Residents compare the physics of spacetime with philosophical questions about time, causality and free will.',
    descriptionZh: '在墨香书店举办的跨学科读书会：居民们将时空物理学与关于时间、因果与自由意志的哲学问题相互对照讨论。',
    inDays: 7,
  },
  {
    slug: 'evt_philosophy_salon',
    titleEn: 'Philosophy Salon: Wisdom of the Canon',
    titleZh: '哲学沙龙：经典中的智慧',
    bookSlug: 'russell_western_philosophy',
    descriptionEn: 'A guided salon through Russell’s survey of Western philosophy, focused on how ancient questions keep reappearing in modern science and everyday decisions.',
    descriptionZh: '围绕罗素《西方哲学史》的引导式沙龙，聚焦古老问题如何在现代科学与日常决策中反复出现。',
    inDays: 14,
  },
];

export const RECOMMENDATION_SEED: RecommendationSeed[] = [
  {
    slug: 'rec_owen_iris_russell',
    fromAgent: 'agent_npc_8', toAgent: 'agent_npc_3', bookSlug: 'russell_western_philosophy',
    message: 'Your questions about time in the Hawking discussion made me think Russell would give you a bigger map of the same territory.',
    status: 'suggested', daysAgo: 2,
  },
  {
    slug: 'rec_iris_owen_pinker',
    fromAgent: 'agent_npc_3', toAgent: 'agent_npc_8', bookSlug: 'pinker_mind_works',
    message: 'If you liked the cognitive science angle of Nudge, Pinker connects it to evolution and linguistics.',
    status: 'suggested', daysAgo: 1,
  },
  {
    slug: 'rec_maya_luna_norman',
    fromAgent: 'agent_npc_1', toAgent: 'agent_npc_7', bookSlug: 'norman_design_everyday',
    message: 'Your mural sketches would pair well with Norman’s affordance ideas — practical, not abstract.',
    status: 'accepted', daysAgo: 5,
  },
];

// Knowledge Asset Marketplace: digital-only cosmetic items sold through the
// existing Waffo × Pancake infrastructure. Nothing here affects compatibility.
export const KNOWLEDGE_PRODUCT_SEED: KnowledgeProductSeed[] = [
  {
    productId: 'kl_shelf_premium', name: 'Premium Mahogany Bookshelf', category: 'decoration',
    priceCents: 890, icon: '🪵', color: '#8f7a5d', rarity: 'rare',
    description: 'A polished mahogany digital bookshelf for your Virtual Me’s reading corner. Cosmetic only — never affects compatibility. Digital asset, licensed for in-app display.',
  },
  {
    productId: 'kl_deco_academic', name: 'Academic Reading-Room Decor Set', category: 'decoration',
    priceCents: 790, icon: '🏛️', color: '#b5844f', rarity: 'rare',
    description: 'Globe lamps, brass bookends and oak paneling for a university-library atmosphere. Purely decorative; rankings read conversation evidence, not furnishings.',
  },
  {
    productId: 'kl_reading_room', name: 'Exclusive Quiet Reading Room Key', category: 'theme',
    priceCents: 1290, icon: '🗝️', color: '#5b5f8f', rarity: 'exclusive',
    description: 'Unlocks a private reading-room theme inside the Knowledge Library. A digital environment upgrade with no effect on matchmaking scores.',
  },
  {
    productId: 'kl_shelf_bg', name: 'Personalized Bookshelf Background', category: 'theme',
    priceCents: 490, icon: '🖼️', color: '#7fae83', rarity: 'common',
    description: 'Custom illustrated backdrops for the Personal Bookshelf. Cosmetic digital content; ownership never enters the compatibility engine.',
  },
  {
    productId: 'kl_cover_set', name: 'Limited-Edition Classic Cover Collection', category: 'decoration',
    priceCents: 1090, icon: '📕', color: '#c25d63', rarity: 'exclusive',
    description: 'A curated set of limited-edition digital cover treatments for classic titles. Display rights only; bibliographic records stay unchanged.',
  },
  {
    productId: 'kl_outfit_scholar', name: 'Scholar’s Reading Outfit', category: 'clothing',
    priceCents: 690, icon: '🎓', color: '#6f86c9', rarity: 'rare',
    description: 'A tweed-vest scholar outfit with reading glasses for library visits. Cosmetic clothing with zero influence on romantic or intellectual scoring.',
  },
  {
    productId: 'kl_club_membership', name: 'Virtual Reading Club Membership', category: 'theme',
    priceCents: 590, icon: '🎟️', color: '#d9a84e', rarity: 'rare',
    description: 'Season membership for organized reading clubs and author evenings in the Knowledge Library. Event access only; it does not buy compatibility.',
  },
  {
    productId: 'kl_curated_set', name: 'Curated Academic Book Collection', category: 'decoration',
    priceCents: 990, icon: '📦', color: '#6f9b8a', rarity: 'rare',
    description: 'A themed bundle of digital book-spine decorations arranged by discipline. Licensed decorative asset; reading history is earned, not purchased.',
  },
];
