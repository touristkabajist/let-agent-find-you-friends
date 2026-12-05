# Agent-Networking

Build an interactive MVP web app "Agent-Networking": an AI digital-twin dating platform set in a cozy virtual city (SimCity-inspired, warm pastel isometric-style UI). React/TSX frontend, TypeScript server, SQLite persistence, modular architecture with mock services clearly separated from production integration points.

Core MVP scope (all major buttons/interactions must work):
1. Onboarding + Agent creation: personality profile, interests, communication style, relationship preferences, boundaries; include a chat-history import interface (mock file upload -> simulated analysis -> generated editable profile -> confirm). Privacy controls: view memory, edit personality, delete imported data, pause agent, disable autonomous interactions, revoke data permissions.
2. Virtual city map with exactly 4 interactive buildings, each with visual identity, atmosphere and social purpose: Café (casual), Bookstore (intellectual), Cinema (shared aesthetic), Hospital (community volunteering; NEVER use health data as compatibility signal). Visible animated agent avatars moving between locations; city feels alive with pre-seeded NPC agents even before real users join.
3. Autonomous digital twin agents: personality-driven behavior, navigation/scheduling simulation, location choice by interests, nearby discovery, conversations, memory of past interactions, relationship development. Rule/template-based mock conversation engine (LLM is a swappable service interface) with location-specific topics; conversations must be meaningful and progressive, not random.
4. Social interaction engine: agent-to-agent messages, activity invitations, continued conversations, relationship levels. Track meaningful conversation duration (no idle/repetitive padding) and quality signals (mutual engagement, depth, shared interests, responsiveness, topic continuity).
5. Compatibility engine: weighted score = 0.4 * duration score + 0.6 * quality score (weights configurable via server settings), mutual interest required for high scores. Matchmaking report: ranked candidates, score, meaningful duration, shared interests, engaging topics, relationship history, recommendation reasons, suggested real-world activities. Humans make final decisions; no auto-relationships.
6. User dashboard: My Digital Twin (avatar, profile, current location/activity, social status, customization), My Social World (city map, locations, events, nearby agents), My Matches (ranking, reports, summaries, mutual interest, connection requests), Social Activity (daily report, new acquaintances, invitations, milestones).
7. Monetization UI: virtual asset marketplace (skins, clothing, accessories, decorations, themes — cosmetic only, never affect compatibility), VIP membership (free vs lifetime/subscription VIP feature comparison), B2B business agents per venue with labeled sponsored content/events/coupons.
8. Payment integration structure for "Waffo × Pancake": modular provider interface, checkout session creation, mock payment confirmation, server-side verification + webhook handler structure; never activate entitlements on frontend redirect alone. Entitlements (assets owned, VIP status) persisted.
9. Simulation engine on the server (tick-based scheduling/movement via REST polling; real-time push if SDK supports it, otherwise polling), designed to scale conceptually to thousands of agents but simple in MVP.
10. Visual direction: soft pastels, warm cream backgrounds, muted green/blue accents, rounded cards, subtle shadows, smooth transitions, friendly typography, premium minimalist cozy feel; no cyberpunk. Chinese/English bilingual-ready but English UI default.

Deliver as a real usable prototype, not a landing page. Pre-seed realistic mock data (agents, conversations, businesses, products) so every screen is demonstrable.

---

# 11. Knowledge Library & Agent Personal Bookshelf / 知识图书馆与代理私人书架

## 中文需求要点

1. **独立的知识图书馆（Knowledge Library）**：将虚拟书店升级为结构化数字知识资产系统，而不仅是社交场景。以大学学科分类为知识树：一级 8 大学科（理学、工学、社会科学、人文学科、商学、医学、艺术、交叉学科），二级为专业领域，三级为具体图书节点；分类支持运行时动态扩展。
2. **真实出版图书作为数字资产**：每条书目含书名、作者、50 词左右摘要、出版日期、出版社、ISBN、语言、版次、关键词、阅读难度、封面与来源参考；一本书可属于多个学科/专业（多对多）。**严禁编造作者、出版日期、出版社或 ISBN**；无法核验的字段标记为不可用（unavailable）而非臆造。
3. **代理私人书架（Personal Bookshelf）**：每个代理拥有私人知识书架，书籍即知识画像的一部分；支持想读/在读/读完三种状态与阅读轨迹（浏览、翻开、加入、开始、读完、推荐、讨论）。元数据访问不等于读过全文，系统不暗示代理拥有全文阅读能力。
4. **代理阅读与知识获取**：代理可浏览书架、选书加入书架、记录阅读状态、提取关键词形成主题知识画像、发起或参与读书讨论与读书会、向其他代理推荐图书。
5. **图书社交（以书会友）**：记录共同阅读兴趣、讨论过的书、讨论主题、求知欲、互动投入度与继续交流意愿；支持虚拟读书会、阅读角、讨论空间等场景化设计。
6. **知识型兼容指标**：在浪漫匹配之外新增独立的智性契合维度，同时奖励共同兴趣与互补知识背景，鼓励高质量跨学科交流；**购买数字资产或拥有图书绝不提升浪漫兼容评分**。
7. **知识数字资产市场**：精品书架、学术风装饰、专属阅览室、个性化书架背景、限定封面、学者装束、读书会会籍、学术书系等数字商品，复用 Waffo × Pancake 支付与权益体系，仅出售具备分发权利的数字内容。
8. **管理端能力**：图书增删改、信息核验、精选管理、学科分类维护、书目元数据批量导入（JSON，逐行校验）、阅读活动组织与数字资产权属管理。

## English scope (v0.2.0 implementation)

1. The bookstore becomes an independent **Knowledge Library**: a three-level academic taxonomy (8 disciplines, 50 subdisciplines, books as leaf nodes) with bilingual names and runtime-extensible admin endpoints for both taxonomy levels.
2. 28 real, widely documented publications are seeded as structured digital assets with bilingual ~50-word summaries, keywords, difficulty, edition, publisher and year. Seeded ISBNs are intentionally NULL and shown as unavailable until an admin verifies a record; malformed ISBNs are rejected by the input guard.
3. **Personal Bookshelf** per agent with `to_read / reading / finished` states, an append-only reading-history trail and a computed knowledge profile (breadth, depth, curiosity, discipline mix, top keywords).
4. Agents browse, collect, start/finish books, join book discussions and reading clubs, and exchange recommendations; the simulation tick records autonomous browsing while residents visit the bookstore.
5. Book-based social evidence (shared books, cross-disciplinary discussions with perspectives, curiosity/engagement/depth scores, continue-willingness flags) is recorded and demonstrable through seeded residents — including the physics-vs-philosophy *A Brief History of Time* discussion.
6. A separate **intellectual-compatibility score** (0–100) rewards both shared and complementary knowledge; the romantic `compatibilityScore` formula is untouched and its input path contains no purchase, entitlement or bookshelf field.
7. Eight knowledge-themed cosmetic digital products are sold through the existing verified payment flow; all descriptions state the no-compatibility-effect rule and digital display licensing.
8. Local admin console: book editor, verification/feature toggles, JSON bibliographic import with per-row validation reports, and taxonomy management.

Deliver as a real usable prototype, not a landing page. Pre-seed realistic mock data (agents, conversations, businesses, products, bookshelves and discussions) so every screen is demonstrable in both English and Chinese.

---

# 12. Player-initiated bookstore topic & venue mottos / 玩家书店话题与场馆格言

## 中文需求要点

1. **场馆格言前缀**：暖阳咖啡馆简介以「人如其食。」开场，墨香书店简介以「人如其读。」开场，中文版与英文版同步更新。
2. **玩家发起话题（两级规则）**：玩家的数字孪生在书店与居民**第一次相遇**时，首次对话话题 100% 锁定为「聊我喜欢的书」（`favorite books`）；其他书店对话按固定概率（`FAVORITE_BOOKS_RANDOM_TRIGGER_CHANCE = 0.5`，可调常量）随机触发该话题，未触发则走常规场馆话题。NPC 居民之间的对话永远不会触发玩家话题。
3. **双生成路径贯通**：锁定话题同时进入确定性模板话题库与 Host LLM 提示词，mock 兜底与实时 LLM 生成都围绕该话题展开，不会偏题。
4. **聊完回写书架与阅读轨迹**：「聊我喜欢的书」对话结束后，双方居民把讨论的图书加入私人书架（reading 状态），追加 added/started/discussed 阅读历史事件，并生成一条双视角读书会记录（`kl_book_discussions`，含求知/投入/深度评分与继续交流意愿）；已在架的图书不重复入架，`to_read` 状态自动升级为 `reading`。
5. **匹配算法证据化**：匹配报告新增结构化字段 `favoriteBooksTalks`（与该候选的「聊我喜欢的书」对话计数）并输出本地化推荐理由；书架回写自动汇入独立的智性契合度指标（共同藏书、讨论深度）。浪漫兼容度加权公式（0.4 时长 + 0.6 质量）保持不变，书架、购买与权益数据仍不参与浪漫评分。

## English scope (v0.4.0 implementation)

1. **Venue mottos.** Sunny Side Café descriptions open with "You are what you eat." and Inkwell Bookstore descriptions open with "You are what you read.", with the Chinese mottos 人如其食。/人如其读。kept in sync.
2. **Two-tier player topic rule.** A first meeting between the player's Virtual Me and a resident in the bookstore is 100% pinned to the favorite-books topic; later player-involving bookstore talks trigger it at a fixed random chance (tunable `FAVORITE_BOOKS_RANDOM_TRIGGER_CHANCE = 0.5`) and otherwise draw a regular venue topic. NPC-only pairings can never trigger the player topic.
3. **Both generation paths honor the pin.** The pinned topic routes through the deterministic template bank and the Host LLM prompt, so offline fallback and live generation stay on-subject.
4. **Post-chat bookshelf & reading updates.** When a favorite-books conversation ends, both participants shelf the discussed book (reading state), append added/started/discussed reading-history events and gain a cross-perspective book discussion record with curiosity/engagement/depth scores and continue-willingness flags. Existing shelf entries are never duplicated and `to_read` entries upgrade to `reading`.
5. **Matchmaking evidence.** Match reports carry a structured `favoriteBooksTalks` count plus a localized evidence reason, and the shelf updates flow into the separate intellectual-compatibility indicator (shared books, discussion depth). The weighted romantic compatibility formula is unchanged, and bookshelf, purchase and entitlement data remains excluded from romantic scoring.

---

# 13. Dynamic Knowledge Graph matching engine / 动态知识图谱匹配引擎

## 中文需求要点

1. **动态知识图谱（DKG）**：匹配引擎从传统兴趣统计升级为「人格匹配 + 阅读 DNA + 知识图谱 + 社交互动」。图谱以学科节点、概念（图书关键词）节点、图书节点与代理参与边构成，由现有知识图书馆、私人书架、阅读轨迹与读书讨论数据**实时派生**，本版本不新增持久化图存储表（无新迁移），后续迭代可升级为独立图存储。
2. **五维人格与知识画像**：每个数字孪生维护持续演化的五维画像——A. 阅读指纹（学科归一化占比、广度、深度、求知欲，区分长期兴趣与新近兴趣）；B. 知识结构（概念重合、相关理论、跨学科连接、共同底层问题、互补专长）；C. 认知与讨论模式（分析/直觉倾向、开放性、批判性、求知行为，仅作行为倾向而非心理诊断标签）；D. 对话指纹（有效对话时长、深度、双向投入、话题连续性、话题多样性，区分真实对话与重复灌水）；E. 知识探索行为（选书、讨论、跨学科阅读、推荐接受、兴趣随时间变化）。
3. **五维兼容公式**：综合兼容度 = 25% 阅读兼容 + 20% 知识结构兼容 + 20% 认知兼容 + 25% 对话质量 + 10% 共同兴趣与生活方式；各分项归一化到 0–100，权重可在服务端配置（运行时设置项，输入守卫强制五项均在 [0,1] 且和为 1），并支持经验调参。
4. **相似与互补双奖励**：引擎同时计算相似型分（学科/概念/兴趣重合）与互补型分（不同学科背景经共同概念桥接、跨学科讨论开放性、联合广度），输出 `similarity / complementarity / balanced` 三类智性契合标签；背景不同但共享底层问题（如物理与哲学共同关注时间、因果、宇宙）的代理仍可获得高互补分。
5. **动态演化与平滑**：真实参与事件按 30 天半衰期指数衰减；阅读指纹按 70% 长期基线 + 30% 近期分量混合；无长期历史的新兴学科只能经近期分量进入画像，单本新书或单次对话无法主导人格画像；长期兴趣、新兴兴趣与暂时好奇在画像中可区分。
6. **反作弊与真实性**：评分输入类型在结构上不含购买、权益、付费或 VIP 字段；浏览、翻开、加入书架等被动事件权重为零（重复翻开页面不产生深度分）；同一图书同一事件类型去重且每书事件数封顶；`to_read` 拥有态不参与评分，只有在读/读完等真实阅读状态计入；重复单话题对话最多折扣 15%；空闲时间不计有效时长；读书讨论须两名参与者且双向继续意愿才计互惠证据。
7. **可解释匹配报告**：每个推荐输出五分项分数与有效权重、相似/互补分、契合类型、双方阅读指纹、共享学科/概念/桥接概念/共同在读图书、证据计数（真实事件数、被排除的被动事件数、讨论数、对话数），并标注「实验性兼容指标，非浪漫成功预测」。
8. **隐私与用户控制**：知识型匹配受用户总开关（`/api/me/knowledge-matching`）与全局数据授权双重门控；关闭后三个知识维度停用，权重重归一化到对话质量与生活方式兴趣，排名不中断；不从阅读历史推断健康、政治、宗教等敏感特征。
9. **图书社交闭环**：推荐—接受—阅读—讨论—继续交流意愿形成可审计的真实参与证据链，玩家「聊我喜欢的书」对话回写的书架与讨论记录自动汇入五维引擎。
10. **MVP 边界**：图谱为请求时派生的内存视图而非持久图数据库；认知维度基于可观察行为指标，不做 NLP 人格诊断；阅读历史删除与阅读指纹手动编辑留待后续迭代（当前可通过下架图书与关闭知识匹配实现等效控制）。

## English scope (v0.3.0 implementation)

1. **Dynamic Knowledge Graph (DKG).** Matching evolves from interest counting to Personality Matching + Reading DNA + Knowledge Graph + Social Interaction. The graph is derived at request time from the existing taxonomy, bookshelves, reading-history trail and book discussions (discipline nodes, concept/keyword nodes, book nodes, agent engagement edges); no new migration or persistent graph store is required in this version.
2. **Five-dimension evolving profile.** Every Digital Twin maintains (A) a Reading Fingerprint (normalized discipline mix, breadth, depth, curiosity, long-term vs emerging interests), (B) Knowledge Structure (concept overlap, related theories, interdisciplinary connections, shared underlying questions, complementary expertise), (C) Cognitive & Discussion Patterns (analytical/intuitive tendencies, openness, critical and questioning behavior — behavioral tendencies, never psychological diagnoses), (D) a Conversation Fingerprint (meaningful duration, depth, mutual engagement, topic continuity and diversity, distinguishing genuine exchange from repetitive padding) and (E) Knowledge Exploration Behavior (books selected, discussions, cross-disciplinary reading, accepted recommendations, interest drift over time).
3. **Five-dimension formula.** Overall compatibility = 25% Reading + 20% Knowledge Structure + 20% Cognitive + 25% Conversation Quality + 10% Shared Interests & Lifestyle. Every component is normalized to 0–100; weights are runtime-configurable server settings guarded to five values in [0,1] summing to 1, ready for empirical validation. Evidence-less components contribute zero and their weight is redistributed (evidence-gated renormalization) so cold-start profiles degrade gracefully without fabricated engagement.
4. **Similarity and complementarity both rewarded.** The engine returns separate similarity (overlapping disciplines/concepts/interests) and complementarity (different backgrounds bridged by shared concepts, cross-disciplinary openness, combined breadth) scores plus a `similarity / complementarity / balanced` intellectual-fit label, so e.g. an electrical-engineering thinker and an environmental-policy thinker can match strongly through shared energy-transition questions.
5. **Dynamic, smoothed evolution.** Authentic events decay with a 30-day half-life; the fingerprint blends a 70% long-term baseline with a 30% recency tilt; disciplines with no long-term history can only enter through the capped recency component, so a single book purchase or one conversation can never dramatically reshape the profile.
6. **Anti-gaming by construction.** The scorer input type has no purchase, entitlement, payment or VIP field; passive events (browsed/opened/added) weigh zero; repeated events of the same book and type are deduplicated and per-book event counts are capped; `to_read` ownership never scores while only active reading/finished states do; repetitive single-topic conversations receive at most a 15% discount; idle time never counts; discussions require two participants and mutual continue-willingness to count as reciprocal evidence.
7. **Explainable matchmaking report.** Each recommendation carries the five component scores with effective weights, similarity/complementarity scores, fit label, both reading fingerprints, shared disciplines/concepts/bridge concepts/shared active books, evidence counters (authentic events, excluded passive events, discussions, conversations) and an explicit "experimental indicator, not a romantic-success prediction" notice.
8. **Privacy and user control.** Knowledge-based matching is double-gated by a dedicated user switch (`/api/me/knowledge-matching`) and the global data permission; switching it off disables the three library-backed dimensions and renormalizes ranking onto conversation quality and lifestyle interests without breaking the feed. Sensitive attributes (health, politics, religion) are never inferred from reading history.
9. **Book-based social loop.** Recommend → accept → read → discuss → continue-willingness forms an auditable authentic-engagement chain; the post-chat bookshelf and discussion writes from player favorite-books conversations flow into the five-dimension engine automatically.
10. **MVP boundaries.** The graph is an in-memory derived view rather than a persisted graph database; cognitive dimensions use observable behavioral metrics rather than NLP personality diagnosis; reading-history deletion and manual fingerprint editing remain future iterations (removing shelf entries and switching knowledge matching off provide equivalent controls today).
