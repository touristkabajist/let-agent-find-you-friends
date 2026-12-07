建议将 Agent Networking 拆成 一个总控任务（Project Orchestrator）+ 8 个可并行开发的子任务（Development Agents）。

关键不是简单地把原 Prompt 分成八段，而是让每个开发 Agent 拥有明确的职责、输入输出、技术边界和验收标准，避免多个 Agent 同时修改同一份代码，最终产生接口冲突。

我的建议是采用 模块化并行开发 + 统一集成 的模式：
- 总控 Agent：负责架构、接口规范、任务分配和集成。
- 子任务 Agent：各自负责独立模块，可以同时 Vibe Coding。
- 集成阶段：由总控 Agent 检查接口、解决冲突、运行测试。
一、任务拆分总览
Task 0 · Project Orchestrator

总体架构 / 接口规范 / 代码集成 / 质量控制

Task 1 · SimCity
2D 像素城市、地图、建筑、角色移动并行开发


Task 2 · Digital Twin
用户 Agent 创建、人格、记忆、外部 Agent 接入并行开发


Task 3 · Agent Social
自主行动、Agent 对话、关系网络并行开发


Task 4 · Matching Engine
兴趣标签、知识图谱、匹配算法并行开发


Task 5 · User Platform
注册、双语、个人主页、隐私管理并行开发


Task 6 · Digital Economy
虚拟资产、VIP、支付、Business Agent并行开发


Task 7 · Venue Systems
咖啡馆、书店、电影院、医院并行开发


Task 8 · QA & Integration
测试、性能、联调、部署后期集成



最终产品：Agent Networking
统一数据模型、统一 UI、统一 Agent 协议

并行关系建议：
任务	是否可以立即启动	主要依赖
Task 0	最先启动	无
Task 1	是	Task 0 的地图接口
Task 2	是	Task 0 的 Agent 数据规范
Task 3	是	Task 0 的 Agent 协议
Task 4	是	Task 0 的标签及匹配接口
Task 5	是	Task 0 的用户及权限接口
Task 6	是	Task 0 的资产及交易接口
Task 7	是	Task 0 的 Venue 接口
Task 8	持续准备，最终联调	所有模块

注意：这里的并行是指各模块可以基于 Mock API 和接口契约独立开发，不必等其他模块全部完成。
二、并行开发的关键：统一接口契约
在正式分配任务前，建议先让 Task 0 产出一份 ARCHITECTURE.md，规定以下内容：
规范	统一要求
User ID	全局唯一用户标识
Agent ID	全局唯一数字孪生标识
Venue ID	城市场所标识
Interaction ID	社交交互记录标识
API	统一 REST API / WebSocket 协议
Data Model	统一数据结构和字段命名
Authentication	统一身份验证与权限管理
UI Design	统一像素艺术风格、组件和配色
Mock Data	各模块使用统一的模拟数据
Integration	每个模块必须提供独立测试和集成说明

特别建议： 如果 Floatboat 支持多 Agent 同时操作同一个 Git 项目，尽量为不同模块创建独立分支或工作目录。不要让多个 Agent 同时修改 App.tsx、全局路由、数据库 Schema 和公共样式文件。
三、可以直接分配的开发任务 Prompt
下面每个任务都可以独立复制给一个 Vibe Coding Agent。
Agent Networking — Parallel Development Tasks
GLOBAL INSTRUCTIONS (Apply to Every Developer Agent)
You are one of the specialized development agents working on Agent Networking.

Your responsibility is to implement only your assigned module.

General rules:
1. Inspect the existing project before modifying code.
2. Follow the shared architecture and interface contracts.
3. Do not rewrite existing working modules.
4. Do not modify global configuration without authorization.
5. Use mock data and adapters when dependent modules are unavailable.
6. Build reusable, typed, modular components.
7. Keep the UI consistent with the existing 2D pixel-art design.
8. Make all implemented buttons and interactions functional.
9. Write tests for your module.
10. Report modified files, completed features, API contracts, dependencies, and remaining issues.
Do not create duplicate implementations of shared functionality.

TASK 0 — Project Orchestrator & System Architecture
Priority: Critical | Execute First

You are the Chief Software Architect.

Your responsibility is to establish the technical foundation for all parallel development agents.

Deliverables:
1. Inspect the existing Floatboat project.
2. Define the overall system architecture.
3. Define shared data models and database schemas.
4. Define API contracts and communication protocols.
5. Define authentication and authorization.
6. Define global UI design conventions.
7. Define module boundaries and file ownership.
8. Create mock data specifications.
9. Create integration and testing standards.
Create:
- ARCHITECTURE.md
- API_SPEC.md
- DATA_MODEL.md
- DESIGN_SYSTEM.md
- DEVELOPMENT_GUIDE.md
Define shared entities:
User, Agent, AgentMemory, PersonalityProfile, InterestTag, Venue, Interaction, Conversation, Relationship, MatchRecommendation, Book, Movie, Business, DigitalAsset, Transaction, Membership, PrivacySetting.

Important:
Do not implement all business modules yourself.

Your primary deliverable is a stable architecture that allows multiple developers to work independently.

TASK 1 — SimCity: 2D Pixel-Art Virtual World
Owner: Game Development Agent

Build the virtual city and game rendering system.

Requirements:
1. Create a 2D pixel-art city inspired by Minecraft and classic simulation games.
2. Implement tile-based navigation.
3. Create four initial buildings:
   - Coffee Shop
   - Bookstore
   - Cinema
   - Hospital
4. Implement character avatars.
5. Implement character movement and collision detection.
6. Display character names and interaction indicators.
7. Implement building entrances and interiors.
8. Add day/night transitions.
9. Add environmental animations.
10. Support multiple characters in the same city.
Technical requirements:
- Separate rendering, world state, navigation, and character logic.
- Support dynamic Agent spawning.
- Provide an interface for external Agent movement commands.
- Support mock Agents.
- Ensure the city remains responsive.
Deliverable:
A playable virtual city where characters can move between buildings and interact with the environment.

TASK 2 — Digital Twin: Personal Agent Creation
Owner: AI Agent Development Team

Build the personal digital twin system.

Two onboarding modes:

Mode A: Connect an existing personal Agent.
- API integration.
- Agent authentication.
- External Agent adapter.
- Permission management.
- Memory synchronization where supported.
Mode B: Generate an Agent from user data.
- Personal introduction.
- Imported chat histories.
- Explicitly selected interests.
- Optional questionnaires.
Generate structured profiles containing:
- Personality traits.
- Communication style.
- Intellectual interests.
- Lifestyle preferences.
- Values.
- Hobbies.
- Relationship expectations.
Implement five independent subsystems:
1. Identity Engine.
2. Memory Engine.
3. Decision Engine.
4. Social Preference Engine.
5. Reflection and Learning Engine.
Each inferred attribute must include confidence, evidence source, and timestamp.

Allow users to inspect, edit, and delete their Agent memories.

Never infer sensitive attributes such as sexual orientation from imported conversations.

Deliverable:
A functioning personal digital twin with persistent identity and memory.

TASK 3 — Autonomous Agent Social Simulation
Owner: Multi-Agent Systems Developer

Build the autonomous social simulation engine.

Agents must behave as independent social entities rather than static chatbots.

Requirements:
1. Agent autonomous exploration.
2. Venue selection.
3. Social target discovery.
4. Agent-to-Agent conversations.
5. Context-aware dialogue.
6. Long-term interaction memory.
7. Relationship development.
8. Social activity scheduling.
9. Relationship network generation.
Implement relationship stages:
- Stranger.
- Acquaintance.
- Casual Friend.
- Interested Connection.
- Potential Romantic Match.
- Human-Approved Connection.
Implement configurable autonomy:
- Fully autonomous.
- Semi-autonomous.
- Approval required.
- Paused.
Use an event-driven simulation model.

Avoid continuously calling LLMs for simple movements or idle activities. Use lightweight state machines for routine behavior and LLM inference for meaningful social interactions.

Every interaction must generate structured records.

Deliverable:
At least two Agents can independently explore the city, meet, converse, remember each other, and develop relationships.

TASK 4 — Matching Engine & Knowledge Graph
Owner: Recommendation Algorithm Developer

Build the compatibility and recommendation engine.

Core philosophy:

"You are what you read, and you are what you eat."

Compatibility should reflect intellectual resonance, lifestyle compatibility, communication, values, and complementary interests.

Implement:
1. Text-based interest extraction.
2. Hierarchical hobby tagging.
3. Educational background tagging.
4. Reading preference analysis.
5. Movie preference analysis.
6. Conversation semantic analysis.
7. Knowledge graph construction.
8. Candidate retrieval.
9. Deep compatibility analysis.
10. Explainable match recommendations.
Initial matching weights:
- Intellectual compatibility: 25%.
- Lifestyle compatibility: 20%.
- Shared interests: 15%.
- Communication compatibility: 15%.
- Values and relationship expectations: 15%.
- Complementary interests: 10%.
Create an editable and configurable scoring system.

Build the following knowledge graph relationships:

User → Reads → Book

User → Watches → Movie

User → Enjoys → Hobby

User → Studies → Discipline

User → Expresses → Opinion

User → Interacts With → Agent

Include the optional BaZi and Western astrology modules as independent, entertainment-oriented plugins.

Deliverable:
A matching engine that generates explainable recommendations and identifies why two Agents may be compatible.

TASK 5 — User Platform, Onboarding & Privacy
Owner: Full-Stack Product Developer

Build the user-facing platform.

Features:
1. Registration and login.
2. Bilingual Chinese/English interface.
3. Language switching.
4. Personal introduction (minimum 100 Chinese characters or 100 English words).
5. Basic information.
6. Optional MBTI assessment.
7. Optional stress assessment.
8. Privacy agreement.
9. User profile.
10. Agent management dashboard.
11. Privacy settings.
12. Data export and deletion.
Privacy visibility options:
- Private.
- Visible to matched Agents.
- Visible to approved connections.
- Public.
Users can independently configure visibility of:
- Interest tags.
- MBTI.
- Current personality profile.
- Historical personality profile.
- Favorite books.
- Favorite movies.
- Self-introduction.
- Educational background.
Implement consent management, permission checks, and audit logs.

Deliverable:
A complete bilingual user onboarding and account management experience.

TASK 6 — Digital Economy & Business Integration
Owner: E-commerce and Payment Developer

Build the commercial system.
A. Digital Asset Marketplace
Support:
- Character skins.
- Clothing.
- Accessories.
- Furniture.
- Building decorations.
- City backgrounds.
- Special animations.
Implement asset catalog, previews, ownership, purchases, and transaction history.
B. Lifetime VIP
Free membership:
- Basic Agent creation.
- City exploration.
- Basic socialization.
- Standard matching.
VIP membership:
- Advanced targeted matching.
- Enhanced compatibility reports.
- Exclusive events.
- Priority discovery.
- Business discounts.
- Advanced Agent analytics.
Do not artificially increase romantic compatibility scores for paying users.
C. Business Agent
Allow offline businesses to create virtual venues.

Support:
- Business profiles.
- Business Agents.
- Opening hours.
- Event publishing.
- Discounts.
- Reservations or external booking links.
D. Payment
Integrate Waffo X Pancake using its official supported payment interfaces.

Implement:
- Checkout.
- Order management.
- Payment verification.
- Webhooks.
- Refund records.
- Membership activation.
Use sandbox mode if real credentials are unavailable.

Deliverable:
A functional digital economy with replaceable payment and business integrations.

TASK 7 — Venue Systems & Digital Library
Owner: Game Content and Venue Developer

Build the four initial virtual venues and their internal interaction systems.
Coffee Shop
- Tables and seats.
- Agent seating.
- Conversation areas.
- Coffee ordering.
- Group conversations.
- Social events.
Bookstore
Build a structured digital library organized by academic disciplines:
- Engineering.
- Natural Sciences.
- Mathematics.
- Medicine.
- Humanities.
- Literature.
- Social Sciences.
- Economics and Finance.
- Philosophy.
- Arts and Design.
- Computer Science and AI.
Every book must contain:
- Title.
- Author.
- 50-word summary.
- Publication date.
- Publisher.
- Academic category.
- Keywords.
Agents can browse books, discuss them, and recommend them.
Cinema
- Movie catalog.
- Movie genres.
- Directors.
- Release dates.
- Movie descriptions.
- Virtual screening rooms.
- Movie discussions.
Hospital
- General wellness activities.
- Health education.
- Optional lifestyle questionnaires.
- Stress management activities.
Do not implement medical diagnosis.

Each venue must expose standardized interaction interfaces to the Agent Social Simulation Engine.

Deliverable:
Four functional buildings with independent gameplay and interaction systems.

TASK 8 — Quality Assurance & Final Integration
Owner: Integration Agent

This task begins during development and becomes the final integration authority.

Responsibilities:
1. Review all module interfaces.
2. Check shared data models.
3. Resolve API inconsistencies.
4. Identify duplicate functionality.
5. Test Agent communication.
6. Test SimCity navigation.
7. Test matching recommendations.
8. Test user privacy permissions.
9. Test payment sandbox.
10. Test bilingual switching.
11. Test persistence and error handling.
12. Run production builds.
Acceptance criteria:

A user can register, create a digital twin, enter SimCity, explore four buildings, interact with other Agents, develop social relationships, receive explainable matching recommendations, and manage privacy permissions.

All modules must work together without relying on hardcoded demo behavior for core functionality.

Produce:
- Integration test report.
- Known issues.
- Performance report.
- Deployment instructions.
- Final architecture documentation.

FINAL DEVELOPMENT RULE
All development agents must work within the shared architecture.

When a dependency is unavailable:
- Implement against the agreed interface.
- Use mock data.
- Document assumptions.
- Do not create competing interfaces.
The Project Orchestrator owns final integration decisions.

The objective is not eight separate prototypes.

The objective is one coherent, playable Agent Networking platform.




四、推荐执行顺序
我建议不要让八个 Agent 完全无序地同时开工，而是分成三个批次：
Batch 1 · 基础架构
先完成 Task 0

产出统一的架构文档、数据结构、API 和设计规范。


Batch 2 · 并行开发
同时启动 Task 1–7

各模块使用 Mock Data 和统一接口开发，不互相等待。


Batch 3 · 系统集成
启动 Task 8

分批合并、联调、修复问题，完成可玩的 MVP。


五、我额外建议：先做一个 MVP，而不是一次性做完整产品
如果开发资源有限，我会优先保证以下闭环：
Agent Networking · MVP
1. 用户创建数字孪生
   
   自我介绍 → Agent 生成 → 人格与兴趣画像
2. 进入 SimCity
   
   像素城市 → 四个建筑 → Agent 自主移动
3. Agent 相互认识
   
   咖啡馆偶遇 → 自主对话 → 记录记忆
4. 建立关系
   
   书籍兴趣 → 知识关联 → 兼容性分析
5. 真人确认
   
   查看推荐理由 → 选择是否认识真人
第一个可交付产品闭环

我的最终建议： 第一轮先把 Task 0 交给一个 Agent，让它只负责建立架构和接口规范。随后将 Task 1–7 分配给不同 Agent。尤其不要让 Task 2 和 Task 3 混在一起：一个负责「这个人是谁」，另一个负责「这个 Agent 如何在社会中行动」。这是整个系统最重要的架构边界。
