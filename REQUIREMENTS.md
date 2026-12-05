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
