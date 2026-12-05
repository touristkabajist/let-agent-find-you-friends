# Design — Agent-Networking

## Audience and primary jobs

- Primary user: a knowledge worker who wants dating discovery without swiping. Their main jobs are: create an honest digital twin, watch it socialize autonomously, review evidence-based compatibility, and stay the sole decision-maker for real-world contact.
- Secondary audience: B2B venue partners represented by labeled Business Agents and coupons/events.
- The first screen is always the product, never a marketing landing page: onboarding when no twin exists, otherwise the live city dashboard.

## Information architecture

- Fixed left sidebar (collapses to a top bar under 980px): Social World (city map), My Digital Twin, My Matches, Knowledge Library (segmented tabs: Browse / Personal Bookshelf / Reading Clubs / Library Admin), Social Activity, Market & VIP (segmented tabs: Marketplace / VIP / Business partners).
- Onboarding is a full-screen three-step flow: import-vs-manual choice → chat analysis or blank form → editable profile review → confirmation.
- Modals handle building detail, twin editing, match reports (including the separate intellectual-compatibility block), book detail with bookshelf actions and checkout, keeping the user’s place in the underlying view.
- The Digital Twin panel includes a Conversation engine card showing whether live dialogue is served by the Host LLM or the offline template fallback, with an enable switch and a one-click generation self-test.

## Flows and states

- **Onboarding**: import analysis returns interests/style/archetype/traits with privacy notices; every field remains editable; creation runs a welcome history backfill so matchmaking has immediate evidence.
- **City**: avatars transition smoothly between server-provided coordinates; hover reveals name and current activity; paused twins are grayscale and static; building modals show residents and live conversation bubbles, auto-refreshing while open. Venue descriptions open with a motto (“You are what you eat.” / “You are what you read.”, with synced Chinese 人如其食。/人如其读。), and the bookstore modal lists the player-initiated favorite-books topic chip (聊我喜欢的书); a first player meeting in the bookstore pins that topic end-to-end (template bank and LLM prompt) while later visits trigger it randomly, and ended favorite-books chats update both Personal Bookshelves with reading-history events and a cross-perspective discussion, feeding the intellectual-compatibility block and the structured `favoriteBooksTalks` match evidence.
- **Matches**: ranked cards with score color bands (green ≥70, amber ≥45, neutral below) and an intellectual-fit chip (similarity / complementarity / balanced) on detailed reports; free tier sees the top three with an explicit VIP upsell. The report modal presents the five-dimension Dynamic Knowledge Graph breakdown (Reading Fingerprint, Knowledge Structure, Cognitive & Discussion Patterns, Conversation Quality, Shared Interests) with effective weights and evidence states, similarity vs complementarity scores, an experimental-indicator notice, the existing evidence/reasons/activities/conversation history and the human-only connection request with demo accept/decline simulation. A banner explains when knowledge-based matching is switched off, and the master toggle lives in the Digital Twin privacy card alongside data permission.
- **Commerce**: category chips filter the catalog; owned items equip/unequip onto the twin; checkout walks through the four-step verified payment flow; VIP plan cards and clearly sponsored partner cards sit in separate tabs. Knowledge-themed digital assets appear as ordinary cosmetic products.
- **Knowledge Library**: browse filters narrow the book grid (discipline → subdiscipline → level/featured/search); the book modal adds titles to the Personal Bookshelf with one of three reading states while recording reading-history events; bookshelf reads are public per resident but writes stay owner-only; reading-club forms create discussions and recommendations with busy, success and inline-error states; the admin console exposes verify/feature toggles, a bilingual book editor, per-row JSON import results and dynamic taxonomy extension.
- Every async surface includes loading, empty, failure-with-retry, disabled/busy and success states; destructive privacy actions require inline confirmation.

## Visual language

- Warm cream canvas (`#faf4e8`), white-warm cards, muted green primary (`#5b8c7a`), muted blue and terracotta accents, soft 18px radii, low-opacity warm shadows — cozy and emotionally safe, explicitly not cyberpunk.
- Venues own distinct pastel identities (café terracotta, bookstore green, cinema periwinkle, community hall rose) reused consistently on map, modals and chips.
- Rounded avatar discs with colored identity rings; the user’s twin carries a pulsing ring and a “You” tag.
- Typography uses the system rounded stack, 14px base, compact 11–12.5px metadata, tabular numeric scores.
- Knowledge Library visuals: each of the eight disciplines owns a pastel identity color reused on taxonomy chips, procedural 2:3 book covers and knowledge-profile bars; records with an authorized bundled cover render the image with an image-error fallback to the procedural cover; verification state is always visible (green “Verified” vs muted “Pending verification”), and unavailable bibliographic fields render an explicit unavailable label instead of blank space or invented data.

## Accessibility and responsiveness

- Lucide icon buttons carry aria-labels; switches use `role="switch"` with `aria-checked`; modals are `role="dialog" aria-modal`; live regions use `aria-live`; keyboard focus remains visible via default outlines and focus rings on inputs.
- Checked at 360 / 768 / 1280px: grids collapse to one column, the map keeps a 4:3 aspect ratio on narrow screens, and wide content scrolls only inside its own region.
- `prefers-reduced-motion` disables bobbing, transitions and modal animations.

## Verification status

- Visual acceptance is performed against the running workbench in the Host browser: onboarding flow, live map movement, building modal conversations, match report (with the intellectual-compatibility block), checkout modal, VIP tabs and partner cards, plus Knowledge Library bilingual taxonomy browsing, search/filters, book detail with unavailable-field handling, bookshelf status transitions, per-resident knowledge profiles, reading clubs and the admin verify/feature/import flows, including narrow-viewport and reduced-motion checks.
