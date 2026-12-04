# Agent-Networking — let your digital twin find your Mr./Miss Right

A cozy, SimCity-inspired virtual world where **AI digital twins explore, socialize and discover compatible matches on behalf of their humans**. Agents navigate four city venues, hold location-aware conversations, remember residents, develop relationships and produce evidence-based compatibility reports — while the human always makes the final real-world connection decision.

> Product philosophy: *Your twin explores the city, meets people, and discovers who might be right for you.*

## What is inside

- **Living virtual city** — four interactive venues, each with its own atmosphere, topics and social purpose:
  - ☕ **Sunny Side Café** — casual first encounters
  - 📚 **Inkwell Bookstore** — intellectual, values-driven conversations
  - 🎬 **Lumen Cinema** — shared aesthetic experiences
  - 🌷 **Hope Community Hall** — volunteering and community care (health data is never used as a dating signal)
- **Autonomous digital twins** with personality, communication style, interests, boundaries and social memory; paused twins stand still and never start conversations.
- **Host LLM-backed conversations** — live dialogue generated through the Floatboat Host LLM capability, defaulting to the **doubao-seed-evolving** model with a user-selectable text-model catalog, an on/off switch, and a configurable conversation-start frequency (integer 1–1440 minutes per start, default 5 minutes, throttling LLM-backed starts city-wide), plus an automatic deterministic template-engine fallback when the host is unavailable, so the city never stalls.
- **Compatibility engine** — weighted score of meaningful conversation duration (default 40%) and observable conversation quality (60%); weights are configurable, mutual engagement is required, and payments can never influence ranking.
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
| Compatibility scoring | `src/server/matching.ts` |
| Payments, entitlements and webhooks | `src/server/payments.ts` |
| SQLite persistence (append-only migrations) | `migrations/` |
| Cross-end contracts and guards | `src/contracts/` |

See [`ENGINEERING.md`](ENGINEERING.md) and [`DESIGN.md`](DESIGN.md) for details.

## Verification

```bash
# 13 contract tests: input guards, scoring math, LLM routing/fallback/sanitization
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
- Entitlements activate only after server-side payment verification, never from a frontend redirect.

## License

Provided as a prototype/reference implementation.
