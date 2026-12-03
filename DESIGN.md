# Design — Agent-Networking

## Audience and primary jobs

- Primary user: a knowledge worker who wants dating discovery without swiping. Their main jobs are: create an honest digital twin, watch it socialize autonomously, review evidence-based compatibility, and stay the sole decision-maker for real-world contact.
- Secondary audience: B2B venue partners represented by labeled Business Agents and coupons/events.
- The first screen is always the product, never a marketing landing page: onboarding when no twin exists, otherwise the live city dashboard.

## Information architecture

- Fixed left sidebar (collapses to a top bar under 980px): Social World (city map), My Digital Twin, My Matches, Social Activity, Market & VIP (segmented tabs: Marketplace / VIP / Business partners).
- Onboarding is a full-screen three-step flow: import-vs-manual choice → chat analysis or blank form → editable profile review → confirmation.
- Modals handle building detail, twin editing, match reports and checkout, keeping the user’s place in the underlying view.
- The Digital Twin panel includes a Conversation engine card showing whether live dialogue is served by the Host LLM or the offline template fallback, with an enable switch and a one-click generation self-test.

## Flows and states

- **Onboarding**: import analysis returns interests/style/archetype/traits with privacy notices; every field remains editable; creation runs a welcome history backfill so matchmaking has immediate evidence.
- **City**: avatars transition smoothly between server-provided coordinates; hover reveals name and current activity; paused twins are grayscale and static; building modals show residents and live conversation bubbles, auto-refreshing while open.
- **Matches**: ranked cards with score color bands (green ≥70, amber ≥45, neutral below); free tier sees the top three with an explicit VIP upsell; the report modal presents evidence, sub-scores (VIP), reasons, activities, conversation history and the human-only connection request with demo accept/decline simulation.
- **Commerce**: category chips filter the catalog; owned items equip/unequip onto the twin; checkout walks through the four-step verified payment flow; VIP plan cards and clearly sponsored partner cards sit in separate tabs.
- Every async surface includes loading, empty, failure-with-retry, disabled/busy and success states; destructive privacy actions require inline confirmation.

## Visual language

- Warm cream canvas (`#faf4e8`), white-warm cards, muted green primary (`#5b8c7a`), muted blue and terracotta accents, soft 18px radii, low-opacity warm shadows — cozy and emotionally safe, explicitly not cyberpunk.
- Venues own distinct pastel identities (café terracotta, bookstore green, cinema periwinkle, community hall rose) reused consistently on map, modals and chips.
- Rounded avatar discs with colored identity rings; the user’s twin carries a pulsing ring and a “You” tag.
- Typography uses the system rounded stack, 14px base, compact 11–12.5px metadata, tabular numeric scores.

## Accessibility and responsiveness

- Lucide icon buttons carry aria-labels; switches use `role="switch"` with `aria-checked`; modals are `role="dialog" aria-modal`; live regions use `aria-live`; keyboard focus remains visible via default outlines and focus rings on inputs.
- Checked at 360 / 768 / 1280px: grids collapse to one column, the map keeps a 4:3 aspect ratio on narrow screens, and wide content scrolls only inside its own region.
- `prefers-reduced-motion` disables bobbing, transitions and modal animations.

## Verification status

- Visual acceptance is performed against the running workbench in the Host browser: onboarding flow, live map movement, building modal conversations, match report, checkout modal, VIP tabs and partner cards, including narrow-viewport and reduced-motion checks.
