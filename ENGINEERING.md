# Engineering — Agent-Networking

## Entry and composition

- `src/server/index.ts` is the only server entry. It creates the workbench server, instantiates the `SimulationEngine`, runs idempotent seeding, registers all route modules and starts both the HTTP listener and the 2.2s simulation tick.
- `src/ui/main.tsx` mounts `src/ui/App.tsx`, which owns bootstrap (`/api/me`), the onboarding gate, dashboard navigation and 2.5s city-state polling.
- `src/contracts/` holds the cross-end domain model (`domain.ts`) and untrusted-input runtime guards (`guards.ts`). The browser never imports server, database or Host SDK modules.

## Module responsibilities

| Module | Responsibility |
| --- | --- |
| `server/agent-repo.ts` | Users, digital twins, memories, activity feed, settings |
| `server/social-repo.ts` | Conversations, messages, relationships, connection requests |
| `server/commerce-repo.ts` | Products, entitlements, payment orders/events, B2B businesses |
| `server/conversation-engine.ts` | Swappable async `ConversationProvider` interface, mock template dialogue, location/interest-aware banks, anti-repetition, observable quality scoring; `DialogContext.topic` pins a recorded conversation topic (including the player favorite-books bank) over interest-weighted bank selection |
| `server/llm-provider.ts` | Host LLM provider (`host.llm.generateText` + `listModels`), persona-aware prompts, output sanitization, settings-aware resilient wrapper with mock fallback and status/self-test |
| `server/llm-routes.ts` | `/api/llm/status`, mode toggle, model catalog/selection, start-rate and self-test endpoints |
| `server/mbti-routes.ts` | MBTI quiz/customizer routes plus history read and the weekly run trigger; validated inputs scored by pure contract functions |
| `server/mbti-scheduler.ts` | Weekly MBTI assessment every Monday 00:00 (UTC+8): deterministic per-agent/per-week Likert answers, idempotent settings marker, restart catch-up and append-only history writes |
| `server/library-catalog.ts`, `library-repo.ts`, `library-seed.ts`, `library-tick.ts` | Bilingual taxonomy/book seed catalog (pure data, test-importable), Knowledge Library repositories, idempotent upgrade-safe seeding and the throttled bookstore browsing tick hook |
| `server/library-routes.ts` | Library HTTP boundary: browsing/search, Personal Bookshelf writes, reading events, discussions, recommendations and the local admin console (all bodies guarded) |
| `contracts/library.ts`, `server/knowledge-match.ts` | Pure intellectual-compatibility scorer plus its thin server wrapper; deliberately isolated from the romantic compatibility engine |
| `server/simulation.ts` | Tick loop: movement, venue scheduling, pairing, dialogue driving, relationship progression, seed history backfill; pins the favorite-books topic when the player's own Virtual Me joins a bookstore conversation |
| `server/matching.ts` | Weighted compatibility (default 0.4 duration / 0.6 quality), mutual-interest gating, reasons (including the favorite-books bookstore evidence reason) and real-world activity suggestions |
| `server/payments.ts` | Modular `PaymentProvider` interface, mock Waffo × Pancake adapter, webhook signature verification, idempotent events, entitlement activation |
| `server/import-analysis.ts` | Local heuristic chat-history profiling; raw text is never persisted |
| `server/seed.ts` | Idempotent demo residents, catalog, businesses and backfilled social history |
| `server/*-routes.ts` | HTTP boundaries; every body passes a guard, errors map through `HttpStatusError` + `wrap` |

## Persistence

- Append-only migrations: `0001_initial.sql` (host scaffold), `0002_agent_networking.sql` (all business tables), `0003_mbti_history.sql` (append-only `mbti_history`) and `0004_knowledge_library.sql` (disciplines, subdisciplines, books, authors/publishers, many-to-many book taxonomy, personal bookshelves, reading history, reading events, book discussions and recommendations). Schema changes always arrive as new migration files.
- Static assets: authorized demo covers live in `public/covers/` and are served from `/vendor/...` via the manifest `build.staticAssets` declaration; procedural CSS covers are the default and the admin cover-upload flow is intentionally not wired to arbitrary file input.
- Meaningful conversation duration is accumulated per 30 simulation-second tick of active dialogue; idle time is never counted. Quality components (reciprocity, depth, engagement, continuity) are stored on each ended conversation and feed both relationships and matchmaking.
- Payment orders carry a unique idempotency key; webhook events dedupe on `provider_event_id`; entitlements activate only from verified provider events, never from a frontend redirect.

## Knowledge Library design decisions

- **Bibliographic honesty.** Every seeded book is a real, widely documented publication. ISBNs are never seeded from memory: `kl_books.isbn` starts NULL and renders as “unavailable — pending verification” until an admin verifies the record through the admin endpoint. The same rule applies to optional dates/editions, and `isValidIsbn` rejects malformed identifiers at the guard layer.
- **Idempotent, upgrade-safe seeding.** `seedKnowledgeLibraryIfNeeded` runs independently of the city seed and checks each entity (taxonomy, books, shelves, discussions, events, recommendations, knowledge products) before inserting, so existing cities receive the full library on the next startup without touching social history.
- **Romantic score isolation.** `scoreKnowledgeCompatibility` is a pure function in `contracts/library.ts` on its own 0–100 scale. `matching.ts` never imports library data for `compatibilityScore`; the knowledge block is attached separately (detailed reports only) and its input type contains no purchase or entitlement fields, so ownership and payments can never influence romantic ranking.
- **Metadata is not full-text reading.** Reading-history events (browsed/opened/added/started/finished/recommended/discussed) describe interactions with metadata and bookshelf state; nothing implies the agent read a full text it has no license to.
- **Many-to-many taxonomy.** Books join disciplines and subdisciplines through `kl_book_taxonomy`, and the admin endpoints can extend both levels at runtime, matching the dynamic-taxonomy requirement.

## Player-initiated bookstore topic design decisions

- **Pinning rule.** `pinnedConversationTopic(location, involvesUserAgent)` (pure, in `conversation-engine.ts`) returns `FAVORITE_BOOKS_TOPIC` (`'favorite books'`, Chinese label 聊我喜欢的书 in `TOPIC_ZH`) only for bookstore conversations involving the user-owned twin (`agents.user_id = 'u_local'`); NPC-only pairings and every other venue keep the random venue-topic draw. The constant lives in `contracts/domain.ts` and is also appended to the bookstore `topics` array, so venue chips and the LLM venue-topic prompt advertise it without changing the existing topic order.
- **Both generation paths stay on-subject.** `DialogContext.topic` is optional: live simulation passes the stored topic, seed/backfill paths omit it and keep deterministic legacy output. The mock engine resolves an exact-matching topic bank first (`FAVORITE_BOOKS_BANK`) before falling back to interest weighting; the Host LLM prompt adds an explicit `Conversation topic:` steering line when a topic is present.
- **Matching evidence, not score manipulation.** `matching.ts` counts favorite-books conversations and adds a localized evidence reason (pattern-localized in `i18n.tsx` reasonText). The 0.4/0.6 weighted compatibility formula is untouched, and bookshelf, purchase or entitlement fields never enter romantic scoring.

## External side effects and mock boundaries

- **LLM conversations (new):** live dialogue is generated through the Host LLM capability (`manifest.capabilities: ["llm"]`). The default model is `doubao-seed-evolving` (`contracts/llm.ts`, `WORKBENCH_LLM_MODEL`); the plain `doubao-seed` id was de-provisioned and the gateway surfaced it as `LLM_HTTP_503`, which is how an unknown/unavailable model fails. Users can pick any text model from the live Host catalog (`GET /api/llm/models`); `PUT /api/llm/model` validates the id against the catalog before persisting it to the `llm_model` setting, and `LlmConversationProvider` resolves the model per call (no cache) so a switch takes effect immediately. `PUT /api/llm/start-interval` stores the conversation-start frequency in integer minutes per start (bounded 1–1440 by `guardStartInterval`; fractional values are rejected), and `POST /api/llm/mode` toggles LLM generation on/off with transparent template-engine fallback and `lastServedBy`/`lastError` status. Persona/venue/history-aware prompts are sent with output sanitization (label/quote stripping, whitespace collapse, 280-char clamp). Seed backfill always uses the deterministic mock so boot stays fast and host-independent.
- Payments remain a mock adapter behind `PaymentProvider` (including the documented webhook route `/api/webhooks/waffo-pancake` with HMAC-style signature verification). Production integrations replace these implementations without touching routing, simulation or scoring.
- The simulation tick is async with a reentrancy guard so overlapping LLM latency never stacks ticks; the manual tick route awaits completion.
- Conversation starts are rate-limited by `server/conversation-gate.ts` (`ConversationStartGate`): while the provider reports `isLlmEnabled()`, `pairConversations` starts at most one new conversation per configured interval across the whole city, regardless of tick cadence or manual ticks. The interval source is settings-backed (`llm_start_interval_minutes`, default 5 minutes, integer range 1–1440 minutes/time) and re-read on every tick, so UI changes apply without an engine restart; the engine clamps unreadable or legacy out-of-range values to the contract bounds instead of breaking pairing. Replies inside an ongoing conversation and deterministic seed/backfill mock generation are not throttled; mock-only providers (LLM mode off, no `isLlmEnabled` gate) keep the original unthrottled pairing pace.
- Health/medical data is never collected or used; the hospital venue only models volunteering and community activities.
- **Weekly MBTI assessment:** `MbtiWeeklyScheduler` wakes every 60s and, when the current Monday 00:00 (UTC+8) boundary is newer than the persisted `mbti_last_scheduled_for` marker, runs one assessment per user-owned twin (`agents.user_id IS NOT NULL`; NPC residents are excluded). Answers come from `generateScheduledAnswers`, an FNV-seeded deterministic RNG keyed by agent id plus the week boundary, so a given agent-week always reproduces the same test while weeks vary. Every result appends an immutable `mbti_history` row (`source = scheduled`); quiz and customizer submissions append rows with the same append-only contract, and the weekly marker makes both the interval loop and startup catch-up idempotent (no duplicate runs for a missed week). The current-result settings KV is never overwritten by scheduled runs.

## Deliberate MVP trade-offs

- The city uses a CSS top-down animated map rather than Three.js/Phaser: no extra build dependency, deterministic rendering, and positions still come from the same simulation state. A 3D renderer can consume the identical `/api/city/state` contract later.
- The browser polls REST endpoints (2.5s) instead of opening a WebSocket; the simulation tick remains server-authoritative, so a push transport can be added without changing business logic.
- `simulation.ts` exceeds the file-size guidance intentionally: it is one cohesive engine (movement + pairing + dialogue driving). If it grows further, split movement/scheduling from conversation progression.
- `manifest.capabilities` declares `llm` because live resident dialogue calls the Host LLM gateway; no other Host capability is used.

## Internationalization (English / 中文)

- `ui/i18n.tsx` owns the `I18nProvider` context, the English dictionary (type source via `Widen<T>`), persisted language preference (`localStorage: app-language`, browser-language fallback, `<html lang>` sync) and all display helpers: `t`, enum/venue/relationship localizers, `agentName` (bilingual `中文名（English）` for seed residents in zh mode; user-entered names fall back raw), `topicLabel`, venue meta, product/business copy tables, `duration`/`price` formatters and pattern-based rebuilders for server-generated narratives (`feedText`, `reasonText`, `activityText`, `memoryText`).
- `ui/i18n-content.data.ts` holds the Chinese dictionary and every zh content table (agent names, topics, venue meta, 14 products keyed by `productId`, 4 business partners keyed by `businessId` with event/coupon maps, seed traits/boundaries/bios, activity suggestions, sample chat). The client i18n layer is the display authority for bounded server content so older database rows render translated without migrations; unknown values always fall back to the raw server text.
- English product terminology uses "Virtual Me" (no user-facing "twin" copy); internal identifiers (`TwinPanel`, view ids, CSS classes, LLM prompts, server variable names) intentionally keep the legacy naming. Chinese UI keeps Latin only for brand names (`Agent-Networking`, `Waffo × Pancake`), technical ids (`doubao-seed-evolving`, error codes), coupon/order codes, the `US$` currency symbol and generated dialog content, which is not machine-translated.
- Brand hierarchy flips per language via `app.brandTitle`/`app.brandSub`: zh renders 数字孪生城市 as the large heading with `Agent-Networking` as the small subtitle (`.brand-sub-name` disables uppercase), en keeps `Agent-Networking` large. Onboarding prefills the Virtual Me name from `DEFAULT_TWIN_NAME` (`My Virtual Me` / 我的数字孪生) and re-syncs it on language switch only while the field still holds a default or empty value, so user-typed names are never overwritten.

## Verification

- `node --test tests/*.test.ts` runs 66 contract tests (the original guard/scoring/i18n/LLM/MBTI suite plus Knowledge Library guards, the isolated intellectual-compatibility scorer, seed catalog integrity — including the no-fabricated-ISBN assertion and bilingual summary checks — workbench.preview mock contract validation, knowledge-product copy parity, Chinese dictionary coverage and the eight favorite-books pinning/bank/prompt/bilingual-copy tests in `tests/favorite-books.test.ts`) without touching the production database.
- Strict typecheck with the bundled toolchain: `node "/d/Program Files/Floatboat/resources/workbench-toolchain/node_modules/typescript/bin/tsc" --noEmit -p tsconfig.json`.
- Host `check_workbench_project` runs strict TypeScript and the full server/UI build.
- Runtime verification uses `workbench_runtime open` followed by browser exercise of onboarding, city ticks, building modals, matchmaking, marketplace checkout, the LLM engine card/self-test and privacy toggles.
