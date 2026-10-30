# 02 — Application Flow & State Machine

> Normative for **routes, screens, states and transitions**. If a screen is not
> here, it does not exist in V1. Visual treatment: `03_UI_Spec.md`. Data behind
> each state: `05_Schema.md`.

> **Reference notation.** A bare `§N` is a section of
> [`proposal/Live_the_Seerah_Product_Design_Proposal.md`](../proposal/Live_the_Seerah_Product_Design_Proposal.md).
> A section of another file in `docs/` is always written with its file name
> (`02_AppFlow` §5, `04_TRD` §7, `05_Schema` A.7, `06_Plan` 3.12).


---

## 1. Route Table

Hash-free paths, React Router 7. Route ids are stable — analytics and tests
reference them, not the label text.

| id | path | screen | auth | offline |
|---|---|---|---|---|
| `home` | `/` | S01 Home | none | full |
| `item` | `/item/:itemId` | S02 Item detail | none | full |
| `evidence` | `/item/:itemId/evidence/:evidenceId` | S03 Evidence card (overlay route) | none | full |
| `situations` | `/situations` | S04 Situation picker | none | full |
| `situation` | `/situation/:slug` | S05 Situation results | none | full |
| `timeline` | `/timeline` | S06 Timeline | none | full |
| `event` | `/event/:slug` | S07 Event detail | none | full |
| `search` | `/search?q=` | S08 Search | none | full |
| `today` | `/today` | S09 Practice log / week | none | full |
| `settings` | `/settings` | S10 Settings | none | full |
| `city` | `/settings/city` | S11 City picker | none | full |
| `notifications` | `/settings/notifications` | S12 Notification settings | none | full |
| `privacy` | `/settings/privacy` | S13 Data & privacy | none | full |
| `sources` | `/about/sources` | S14 Sources & review status | none | full |
| `onboarding` | `/onboarding` | S15 First-run (city + what this is) | none | full |
| `notfound` | `*` | S16 Stale / not found | none | full |

Bottom navigation (4 tabs, always visible except on overlay routes):
`Home` · `Situations` · `Timeline` · `Today`. Settings is reached from the Home
header icon, **not** a fifth tab — keeping 4 tabs is a deliberate simplicity
constraint.

---

## 2. App-Level State Machine

```
BOOT
  │
  ├─ bundle present & fresh ────────────► READY
  ├─ bundle present & stale ────────────► READY  + BANNER_STALE
  ├─ bundle missing, network ok ────────► FETCHING
  ├─ bundle missing, network down ──────► ERROR_FATAL (retry)
  └─ bundle corrupt / schema mismatch ──► ERROR_FATAL (rebuild)

FETCHING ── success ──► READY
         ── timeout ──► ERROR_RETRY
         ── 404 ──────► ERROR_FATAL

READY ── first run (no city, no prefs) ──► ONBOARDING ──► READY
      ── time band changes ──────────────► RECOMPUTE_NOW (no navigation)
      ── day boundary crossed (local) ───► REROLL_TODAY
      ── user erases data ───────────────► ONBOARDING
```

**Rules**

- `READY` is the only state in which content renders. Every screen assumes the
  bundle is already local; **no screen performs a network fetch to show content.**
- `RECOMPUTE_NOW` re-renders the `NOW` block in place. It must not remount Home,
  must not lose scroll position, and must not re-roll `TODAY'S SEERAH` (that is
  daily, seeded — see `02_AppFlow` §5).
- A stale bundle never blocks reading. It blocks nothing; it only shows a banner.

---

## 3. S01 — Home

**Purpose:** answer "what should I do right now" within one second, four blocks,
no menus (proposal §4.1, `01_PRD` US-03).

| Order | Block | Source | Empty state |
|---|---|---|---|
| 1 | `NOW` | time band + prayer calc | if no city: band only, no countdown |
| 2 | `TODAY'S SEERAH` | daily seed (`02_AppFlow` §5) | never empty after first content |
| 3 | `IN THIS MOMENT` | 3 suggested situations | static, always available |
| 4 | `PRACTICE` | committed practice today | CTA to pick one |

**Elements & actions**

```
header            greeting (no name in V1) · time · settings icon → /settings
NOW               band label · next prayer + countdown · one practice link
                  tap → /item/:id      [skip] → advances to next NOW candidate
TODAY'S SEERAH    title · one-line summary · evidence badge · [Open] → /item/:id
IN THIS MOMENT    3 chips → /situation/:slug · [See all] → /situations
PRACTICE          committed practice · [I practiced this] · [Change]
                  if none committed → [Choose a practice] → /situations
```

**States:** `loading` (skeleton ×4 blocks, <300ms, never a spinner) ·
`ready` · `no_city` (NOW shows band, hides countdown, inline link to `/city`) ·
`no_content` (only possible pre-launch: a single honest empty card, never blank) ·
`offline` (identical to ready — the app is offline-first, so there is no
"offline" degradation to display).

**Edge cases**

- Between two bands with no content for the current one → show the nearest band
  with the label "Later today", never an empty `NOW`.
- Maghrib in winter (band collapse) → bands are prayer-anchored; if two bands
  resolve to the same 20-minute window, the higher-precedence mode wins (§10) and
  the other is queued, not dropped.
- User opens at 03:00 → `night` band; do not show `morning` content because the
  clock reads "early".
- App left open across the local midnight boundary → `REROLL_TODAY` fires,
  `PRACTICE` block resets, an already-logged practice is **not** cleared.

---

## 4. S02 — Item Detail (Know → Understand → Live)

```
back → source screen
┌──────────────────────────────┐
│ title                        │
│ evidence badge (L1..L6)      │
├──────────────────────────────┤
│ KNOW      what he ﷺ did/said │
│           [Arabic] [translit]│
│           [translation]      │
│           [ Read evidence ]  │──► S03
├──────────────────────────────┤
│ UNDERSTAND  why it matters   │
│             context · scholars differ flag │
├──────────────────────────────┤
│ LIVE   one practice          │
│        practice_level chip   │
│        conditions (if contextual) │
│  [ Commit to today ]  [ I practiced this ] │
└──────────────────────────────┘
related: situation chips · event link · trait link
```

**Actions**

- `Commit to today` → writes local commitment, button becomes `I practiced this`,
  Home `PRACTICE` block updates immediately.
- `I practiced this` → logs `practiced` with local timestamp; second tap offers
  `Undo`. Undo must be one tap from the same button, never in settings.
- `Read evidence` → S03 overlay route (deep-linkable, back returns to the same
  scroll position).
- Related chips → `/situation/:slug`, `/event/:slug`.

**States:** `loading` (skeleton) · `ready` · `corrected` (this version replaced an
earlier one: a persistent note "Corrected on <date> — see the sources screen",
content visible, `Commit` allowed) · `retired` (item withdrawn by errata: show the
replacement if one exists, else the §22.2 notice) · `not_found` → S16.

**There is no `in_review` state in V1, and building one would be a mistake.**
`05_Schema` C2 makes it structurally impossible for an unsigned version to reach
`published`, so no client can ever receive one; corpus-wide review status is shown
on S14 as an aggregate ("46 of 46 items reviewed and signed off"), never as a
per-item pending banner.

**Edge cases**

- A `historical_only` item opened from `TODAY'S SEERAH` → `Commit` is not rendered
  at all (§8 rule 4), and the Live section reads "Understanding", not "Practice".
- `contextual` practice with conditions → conditions render inline above the
  button, never behind a tap (§8 rule 3).
- Item with 4 evidence links → all listed; no "and 3 more" truncation in V1.
- Long Arabic (a full ayah) → wraps, never ellipsised; horizontal scroll is a bug.

---

## 5. Daily Selection (deterministic, offline)

`TODAY'S SEERAH` must be **the same item for all users on a given local date**
(so content authors can reason about it, and so no behavioural profiling is
needed), and must not repeat within a rolling 14-day window.

```
seed        = hash( bundleVersion + localDateISO )
candidates  = published items eligible for the current band, excluding the
              last 14 days of shown item ids
choice      = candidates[ seed % candidates.length ]
```

- The rolling window is stored locally (`shownHistory`, max 14 entries).
- Crossing midnight changes the item; that is expected.
- If `candidates` is empty (tiny corpus), fall back to the full eligible set
  rather than showing nothing — and log it as a content gap, not an error.
- **No user-behaviour input enters this selection in V1.** Personalization is V2.

---

## 6. S03 — Evidence Card

Overlay sheet, route-backed, dismissible by swipe/back.

```
EVIDENCE                              [L2 · sahih]
Sahih al-Bukhari 6114. Book of Adab.
graded sahih by <grade_source name>
ARABIC:  …
TRANSLITERATION: …
TRANSLATION: …
Context: …
Reviewer: <name> · Reviewed: <date> · Version: 3
[ Report an error ]        ← creates a local report draft, queued for next sync
```

**States:** `ready` · `missing_grade_source` → **build must have failed**; if
rendered, show `unverified` in red and never a blank grade · `report_submitted`
→ confirmation inline, no network in V1 (stored locally, exported on request).

`Report an error` never edits content. It writes a local record (§22.2 rule 1).

---

## 7. S04/S05 — Situations

S04: a grid of the 8 V1 situations, each with an item count.
S05: ordered list of items for that situation, band-relevant ones first.

```
tap chip → /situation/anger
  ├─ 5 items, each: title · trait · level badge · [Open]
  ├─ "Related traits" row
  └─ if 0 items → EMPTY_STATE_SITUATION
```

**Empty state (required, designed):** "We haven't finished gathering verified
material on this yet. Try: [Family] [Conflict] [Search]" — an honest content gap,
never an error, never a spinner. Situations with zero published items **stay
visible** in the grid; hiding them would misrepresent the corpus.

---

## 8. S06/S07 — Timeline

S06: 16 milestones in chronological order, grouped by `period`. Vertical list,
not a horizontal scroller (a scroller hides the arc, which is the point).
S07: event detail → narrative · `date_confidence` chip · linked items · sources.

```
date_confidence rendering
  exact       "c. 622 CE"
  approximate "c. 622 CE (approximate)"
  disputed    "date disputed by historians"   ← must be visible, not a tooltip
  unknown     "date not established"
```

Never convert an `approximate` or `disputed` date into a precise Gregorian one
(§12).

---

## 9. S08 — Search

```
idle → type (debounce 150ms) → results | empty | error
```

- Matches: item title/summary, situation, trait, time band, narrator name,
  collection, reference number (a query like `bukhari 6114` must resolve).
- Results grouped: `Items` · `Situations` · `Events`.
- **Empty:** "No verified match for *query*. The app only answers from reviewed
  material. Try a situation: … " + a `Report a gap` link. Never "AI is thinking",
  never a guess (§17).
- **Error:** only possible from a corrupt index → offer `Rebuild index`.
- Zero results is a **logged event** (§32 metric <10%) but shows no error UI.

---

## 10. S09 — Practice Log / Week

```
Today: committed practice · [I practiced this] / [Undo]
Week:  7 day cells, filled if ≥1 practice logged
Counts: "Practices logged this week: 3" · "Days engaged: 4"
Areas:  user-typed labels only, with [Add your own word]
```

**Hard prohibitions in this screen** (PRD non-goal 13/22, §28):
no streak counter, no percentage, no ring, no "on fire", no computed adjective, no
share card, nothing shown to another person. Counts of behaviour, in plain text.

**States:** `empty` (first week: "Log your first practice from Home") · `ready` ·
`data_corrupt` → offer reset, never silently zero.

---

## 11. S10–S13 — Settings

```
/settings                 → City · Notifications · Data & privacy ·
                            About & sources · App version · Content version
/settings/city            → search list · selected city · [Use my location] is
                            ABSENT in V1 (PRD non-goal 7)
/settings/notifications   → master toggle · per-prayer toggles · band-boundary
                            toggle · occasion toggle · quiet hours · default-off
                            for anything not prayer-bound
/settings/privacy         → what is stored, where it is (this device), [Export my
                            data] · [Erase everything] (type-to-confirm)
/about/sources            → source works used, grading authorities, reviewer
                            roster, review-status aggregate ("46 of 46 signed
                            off"), licence notes
```

`Erase everything` clears the local DB + preferences, keeps the content bundle,
and routes to `onboarding`. It is the US-14 acceptance criterion and must be
reachable in ≤3 taps from Home.

---

## 12. S15 — Onboarding

Three screens, skippable at every step, no account, no permissions.

```
1  What this is      "One practice, right now, from the Prophet's ﷺ life."
                     [Skip] [Next]
2  Set city          search · [Skip — I'll use it without prayer times]
3  First practice    shows the real NOW item · [I'll try this today]
```

Completion is not required to reach Home. A skipped city is a supported steady
state, not a degraded one.

---

## 13. S16 — Stale / Not Found

Reached from an old deep link or a retired item.

```
"This item was updated or withdrawn on <date>."
[ Open the current version ]   ← when a replacement exists
[ Back to today ]
```
Never a bare 404. Retired items must redirect (§22.2 rule 5).

---

## 14. Notification Tap Routing

```
prayer reminder        → /            (NOW block, that prayer)
band boundary          → /            (NOW block)
occasion (Friday)      → /situation/… or the occasion item
user-set practice      → /item/:id
```

Tapping never opens a web view or an interstitial. Notification → content, one
hop.

---

## 15. Global Error & Empty Matrix

| Condition | Surface | Recovery |
|---|---|---|
| bundle missing, offline | full-screen `ERROR_FATAL` | retry + "check you've opened it before" |
| bundle schema version mismatch | full-screen | force re-download |
| item id unknown | S16 | back to today |
| item retired | redirect to replacement, else S16 | — |
| item superseded by a corrected version | open the current version + the `corrected` banner | reader sees what changed |
| item present but unreviewed | **cannot occur** — `05_Schema` C2 blocks `published` without an approved `final_signoff` | if it is ever seen, the bundle build is defective; fail the build |
| situation has 0 items | designed empty state | suggest other situations |
| search 0 results | honest no-match state | suggest situations, log gap |
| no city set | band-only `NOW`, inline link | `/city` |
| notifications denied | settings shows off state, no nagging | user re-enables |
| local storage full | toast + settings hint | offer erase log only |
| clock/timezone changed | recompute bands, do not backfill logs | — |

**Nothing in V1 shows a spinner longer than 300ms**, because nothing in V1 waits
on a network. If a spinner appears, the architecture is wrong — flag it.

---

## 16. Event Taxonomy (local counts only)

Counted on device, aggregated only in the export the user triggers. No third
party receives any of it (US-14).

```
app_open                    band, has_city, bundle_version
home_now_shown              item_id, band
home_now_skipped            item_id, band
item_opened                 item_id, entry_point
evidence_card_opened        item_id, evidence_id, level
practice_committed          practice_id, item_id
practice_marked             practice_id, item_id, local_date
practice_unmarked           practice_id
situation_opened            slug
search_performed            query_hash, result_count
timeline_event_opened       slug
notification_tapped         type, route
data_erased                 —
```

`entry_point` values: `home_now` · `home_today` · `home_moment` · `situation` ·
`search` · `timeline` · `event` · `related` · `notification` · `direct_link`.
This one field is what makes the 4-of-7 hypothesis measurable by source.
