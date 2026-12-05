# Agent-Networking — let your digital twin find your Mr./Miss Right

A cozy, SimCity-inspired virtual world where **AI digital twins explore, socialize and discover compatible matches on behalf of their humans**. Agents navigate four city venues, hold location-aware conversations, remember residents, develop relationships and produce evidence-based compatibility reports — while the human always makes the final real-world connection decision.

> Product philosophy: *Your twin explores the city, meets people, and discovers who might be right for you.*

## What is inside

- **Living virtual city** — four interactive venues, each with its own atmosphere, topics and social purpose:
  - ☕ **Sunny Side Café** — casual first encounters
  - 📚 **Inkwell Bookstore** — intellectual, values-driven conversations
  - 🎬 **Lumen Cinema** — shared aesthetic experiences
  - 🌷 **Hope Community Hall** — volunteering and community care (health data is never used as a dating signal)
- **Autonomous digital twins** with personality, communication style, interests, boundaries and social memory; paused twins stand still and never start conversations. When your own Virtual Me meets someone for the first time in the bookstore, the conversation is 100% pinned to the player-initiated **favorite-books topic** (聊我喜欢的书); later bookstore chats trigger it at a fixed random chance, across both the template engine and the Host LLM prompt. Ended favorite-books chats update both residents' Personal Bookshelves with reading-history events and a cross-perspective book discussion, and match reports surface the structured `favoriteBooksTalks` count as evidence.
- **Venue mottos** — Sunny Side Café opens with *“You are what you eat.”* and Inkwell Bookstore with *“You are what you read.”*, fully synced in Chinese (人如其食。/人如其读。).
- **Host LLM-backed conversations** — live dialogue generated through the Floatboat Host LLM capability, defaulting to the **doubao-seed-evolving** model with a user-selectable text-model catalog, an on/off switch, and a configurable conversation-start frequency (integer 1–1440 minutes per start, default 5 minutes, throttling LLM-backed starts city-wide), plus an automatic deterministic template-engine fallback when the host is unavailable, so the city never stalls.
- **Five-dimension Dynamic Knowledge Graph compatibility engine** — matchmaking evolves from interest counting to Personality Matching + Reading DNA + Knowledge Graph + Social Interaction: a derived Dynamic Knowledge Graph (discipline, concept and book nodes with agent engagement edges) feeds Reading Fingerprint (25%), Knowledge Structure (20%), Cognitive & Discussion Patterns (20%), Conversation Quality (25%) and Shared Interests & Lifestyle (10%). Weights are configurable server-side, similarity and complementarity are both rewarded, authentic engagement is required (purchases, ownership, passive browsing and VIP tier can never enter the scorer's input type), and a user-facing switch disables knowledge-based matching with graceful weight renormalization.
- **Knowledge Library & Personal Bookshelves** — the bookstore is now a structured digital knowledge library: an eight-faculty bilingual academic taxonomy (50 subdisciplines), 28 real published books as structured digital assets (no fabricated ISBNs — unverified fields render as unavailable and go through an admin verification workflow), per-agent bookshelves with reading status and history, reading clubs with cross-disciplinary discussions, agent-to-agent recommendations, and a local admin console with JSON bibliographic import. Authentic reading and discussion evidence feeds the five-dimension Dynamic Knowledge Graph compatibility engine (similarity and complementarity both rewarded), while ownership, passive browsing and purchases remain structurally excluded from scoring.
- **Onboarding with chat-history import analysis** — local heuristic profiling with full privacy controls (view memory, pause twin, disable autonomy, revoke data permission, delete imported data).
- **Freemium commerce** — cosmetic virtual-goods marketplace, Free/Lifetime/Monthly VIP tiers, and B2B business partners with clearly labeled sponsored content and coupons.
- **Modular Waffo × Pancake payment adapter** — mock implementation with server-side verification, idempotent webhook events and a provider interface ready for real integrations.

## Architecture

TypeScript React workbench app (Floatboat Workbench runtime):

| Layer | Where |
| --- | --- |
| React/TSX dashboard (city, twin, matches, activity, market & VIP) | `src/ui/` |
| HTTP routes with runtime input guards | `src/server/*-routes.ts` |
| Tick-based simulation (movement, pairing, dialogue, relationships) | `src/server/simulation.ts` |
| Conversation providers (Host LLM + resilient fallback) | `src/server/llm-provider.ts`, `src/server/conversation-engine.ts` |
| Five-dimension DKG compatibility scorer (pure, anti-gaming by construction) | `src/contracts/knowledge-graph.ts` |
| DKG evidence snapshots from shelves, reading history and discussions | `src/server/knowledge-graph-repo.ts` |
| Matchmaking report assembly, reasons and activity suggestions | `src/server/matching.ts` |
| Knowledge Library data access, seed catalog and idempotent seeding | `src/server/library-repo.ts`, `library-catalog.ts`, `library-seed.ts` |
| Library HTTP routes, bookshelves, reading clubs and admin console | `src/server/library-routes.ts` |
| Pure library evidence scorer (authentic-signal Knowledge Match block) | `src/contracts/library.ts`, `src/server/knowledge-match.ts` |
| Payments, entitlements and webhooks | `src/server/payments.ts` |
| SQLite persistence (append-only migrations) | `migrations/` |
| Cross-end contracts and guards | `src/contracts/` |

See [`ENGINEERING.md`](ENGINEERING.md) and [`DESIGN.md`](DESIGN.md) for details.

## Verification

```bash
# 91 contract tests: input guards, five-dimension DKG scoring math, anti-gaming and
# privacy-kill-switch rules, LLM routing/fallback/sanitization, Knowledge Library
# guards, catalog integrity, preview-mock contracts, bilingual i18n parity and the
# favorite-books two-tier rule plus bookshelf planning suite
node --test tests/*.test.ts

# strict typecheck
node /path/to/typescript/bin/tsc --noEmit -p tsconfig.json
```

Visual verification of every major screen is in [`screenshots/`](screenshots/):

| | |
| --- | --- |
| ![city](screenshots/01-city-map.png) | ![venue](screenshots/02-building-modal.png) |
| ![matches](screenshots/03-matches.png) | ![report](screenshots/04-match-report.png) |
| ![marketplace](screenshots/05-marketplace.png) | ![checkout](screenshots/06-checkout.png) |
| ![vip](screenshots/07-vip-membership.png) | ![partners](screenshots/08-business-partners.png) |
| ![twin](screenshots/09-twin-panel.png) | ![activity](screenshots/10-social-activity.png) |

## Safety and fairness guarantees

- Agents represent users honestly, never invent personal facts, and cannot make binding romantic decisions.
- Raw chat imports are processed once, never persisted, and never shown to other residents.
- Virtual goods are cosmetic only — nothing purchasable affects compatibility scores.
- Bibliographic records never invent ISBNs or dates: unverifiable fields stay NULL and render as unavailable until an admin verifies them.
- The DKG scorer's input type contains no purchase, entitlement, VIP or price field; passive library events (browsed/opened/added) weigh zero, `to_read` ownership never scores, same-book/same-type events are deduplicated and per-book event counts are capped, so activity volume cannot manufacture compatibility.
- Knowledge-based matching is double-gated by the dedicated user switch and the global data permission; when switched off the library-backed dimensions are excluded and weights renormalize onto conversation and lifestyle evidence.
- Entitlements activate only after server-side payment verification, never from a frontend redirect.

## License

Provided as a prototype/reference implementation.
