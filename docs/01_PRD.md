# 01 — Product Requirements Document

> **Read this first.** Normative for *what* we are building and *what we are not*.
> Source of truth for scope conflicts: this file beats `README.md` and the
> proposal's marketing prose. Where it cites a bare `§n`, it means
> [`proposal/Live_the_Seerah_Product_Design_Proposal.md`](../proposal/Live_the_Seerah_Product_Design_Proposal.md);
> a section of another file in `docs/` is always prefixed with its file name.

| | |
|---|---|
| **Version** | 1.0 — 2026-10-31 |
| **Stage** | V1 / MVP, web-first |
| **Owners** | Two people. `proposal/` §40's six roles collapse into **one owner on content + schema + pipeline** and **one owner on client + design**; who takes which half is the owners' decision, not this document's. The per-phase estimates in `06_Plan.md` assume the two halves run in parallel. |
| **Companion docs** | `02_AppFlow` `03_UI_Spec` `04_TRD` `05_Schema` `06_Plan` |

---

## 1. Problem

Muslims are taught the Seerah as a **chronology** — birth, prophethood, Makkah,
Hijrah, Madinah, battles, farewell hajj. The knowledge is superbly preserved and
almost entirely organised around *what happened* rather than *what I am facing at
3pm today*.

The result is a gap between knowledge and behaviour. A user can recognise Badr
and Uhud and still not know how the Prophet ﷺ spoke when he was angry, how he
treated a servant, or what he did leaving his house — precisely the situations
that recur twenty times a day. Existing apps do not close this gap: prayer apps
own the time slot but carry adhkar as undated lists; hadith apps own retrieval by
book and number but not by life situation; Seerah apps are chapter-shaped.

**The problem we solve:** a Muslim should not have to read dozens of books to
discover how the Seerah applies to the moment they are currently in.

---

## 2. Product Model

```
SEERAH  →  SUNNAH  →  CONTEXT  →  ACTION  →  PRACTICE  →  REFLECTION
what     what he     where this   what I    I attempt    I notice it
happened  taught     meets my day  do now    it today     worked
```

The organising axis is **TIME × SITUATION × CHARACTER** (§3), not books. The unit
of value is one **content item** delivered at one moment, ending in one logged
action.

**The product is a trust business.** The differentiator is not the UI; it is that
every religious claim resolves to a named, graded, reviewed source (§7). An agent
building this must treat the evidence trail as a feature of equal priority to the
home screen.

---

## 3. Target Personas

### P1 — "Daily routine" (primary, V1)

25–45, prays five times, already has a prayer app and probably Muslim Pro on the
phone. Reads Seerah occasionally, feels the gap between knowing and doing. Uses
the phone in short bursts: 20 seconds at Fajr, 40 seconds before a meeting, 2
minutes at night. **Wants:** one clear thing to do now, with proof it is real.
**Rejects:** guilt copy, streak pressure, a wall of text, anything that feels like
a lecture.

### P2 — "Character seeker" (primary, V1)

Any age, actively working on a specific trait — anger, speech, patience,
generosity. Arrives through a *situation*, not through the clock. Will read the
evidence card and check the hadith number. **Wants:** "how did he actually handle
this," with sources. **Rejects:** self-help framing stripped of evidence.

### P3 — "New learner / revert" (secondary, V2)

Needs transliteration, glossary and slower progression. V1's content must not
*exclude* them (Arabic + transliteration + translation is mandatory in the data
model), but no V1 story is written for them.

### Explicitly not served in V1

Scholars and students of knowledge (they need full isnad and ikhtilaf — this app
is deliberately shallower), users wanting fiqh rulings (`01_PRD` §8 non-goal 12), and
organisations or masjid deployments.

---

## 4. Jobs To Be Done

| # | Job | Persona |
|---|---|---|
| JTBD-1 | When my day has a gap, tell me one Prophetic practice that fits it, so I act instead of scrolling. | P1 |
| JTBD-2 | When I am in a hard situation, show me how the Prophet ﷺ handled it, with proof, so I respond well. | P2 |
| JTBD-3 | When I do the thing, let me record it, so I can see a week of attempts rather than a vague feeling. | P1, P2 |
| JTBD-4 | When I see a religious claim, let me verify it in two taps, so I trust the app. | P1, P2 |
| JTBD-5 | When I am offline on a plane or in a basement, keep working, so the companion is dependable. | P1 |

---

## 5. MVP User Stories

`P0` = V1 cannot ship without it. `P1` = V1 should have it. Acceptance criteria
are testable statements; the coding agent implements to these, not to vibes.

### Onboarding & context

**US-01 (P0) — First run without an account**
As a new user, I can start using the app immediately with no signup.
- AC: app is fully functional with zero accounts, zero permissions requested.
- AC: no screen offers login; there is nothing to log into in V1.

**US-02 (P0) — Set my city for prayer times**
As a user, I enter my city manually so prayer times work without granting location.
- AC: a searchable city list is bundled; choosing one persists locally.
- AC: prayer times compute offline via `adhan`; no network call occurs.
- AC: skipping this is allowed; `NOW` then shows time-band content only, no prayer countdown.
- AC: a wrong/unknown city shows an inline error and keeps the previous value.

**US-03 (P0) — The home screen answers "now"**
As a user, on opening the app I see one immediate thing to do.
- AC: exactly four blocks render, in this order: `NOW`, `TODAY'S SEERAH`,
      `IN THIS MOMENT`, `PRACTICE` (§4.1).
- AC: `NOW` content changes when the time band changes, without a reload.
- AC: the screen is useful within 1 second of load on a mid-range device.

### Content & evidence

**US-04 (P0) — Know → Understand → Live**
As a user, every item teaches one thing, explains why, and ends in one action.
- AC: an item renders three ordered sections; `LIVE` always contains exactly one
      practice with a single action button.
- AC: an item with no `practice_level` fails validation and cannot be built.

**US-05 (P0) — See the evidence behind any claim**
As a user, I can verify what I'm being told in two taps.
- AC: every Level 1–5 string opens an evidence card showing source work, book,
      reference number, grade, **grading authority name**, reviewer and version.
- AC: a Level 1–5 string with no attached evidence link cannot be published —
      the build fails (§7, §6 invariant 2).
- AC: Arabic renders correctly with diacritics where present, plus transliteration
      plus translation. Never one without the other two in V1.

**US-06 (P0) — Distinguish what is religion from what is the app's suggestion**
As a user, I always know whether a line is Prophetic evidence or product advice.
- AC: Level 6 items are visually labelled "Suggested by Live the Seerah" and never
      display a book or hadith number.
- AC: `historical_only` content is never rendered inside a "practice today" slot
      (§8 rule 4).

**US-07 (P0) — Browse the Seerah chronologically**
As a user, I can walk the timeline as a secondary activity.
- AC: 16 curated milestones render in order, each opening an event page that links
      to its items and its evidence.
- AC: every event shows its `date_confidence` (`exact` / `approximate` /
      `disputed` / `unknown`) — `unknown` renders visibly, not hidden (§12).

### Situations

**US-08 (P0) — Find help for what I'm feeling**
As a user in a hard moment, I tap a situation and get relevant guidance.
- AC: 8 situations available at V1 launch: anger, sadness, conflict, travel,
      guests, money, family, mistakes.
- AC: each shows its items in under 200ms from the local bundle, offline.
- AC: an empty situation shows a designed empty state, never a blank list.

**US-09 (P0) — Search**
As a user, I can find content by word or tag.
- AC: exact + tag search over situation, character trait, time band and free text.
- AC: zero results renders a "no verified answer" state that suggests situations,
      not a shrug (§32 target: <10% zero-result rate).
- AC: semantic/embedding search is **not** in V1 (§30).

### Practice loop — the hypothesis

**US-10 (P0) — Commit and mark practiced**
As a user, I commit to one practice today and record doing it.
- AC: one tap commits, one tap marks practiced; both are undoable.
- AC: a practiced entry is timestamped to the local day boundary, not UTC.
- AC: marking never shows confetti, badges, or "you're on fire". Copy stays plain.

**US-11 (P0) — See my week, not my worth**
As a user, I can look back at days engaged.
- AC: a week view shows which days had ≥1 logged practice.
- AC: **no** score, streak, level, rank, percentile or adjective is computed
      anywhere (§28). Counts only.
- AC: qualitative labels ("Developing", "Strong") are user-typed and optional;
      the app never assigns them.

**US-12 (P1) — Weekly habit track**
As a new user, I'm given one small habit per week rather than 100 practices.
- AC: weeks 1–4 defined (morning remembrance, speech, generosity, family
      kindness); a user may skip or reorder.

### Notifications

**US-13 (P1) — Meaningful, rare nudges**
As a user, I get reminded at real moments, not spammed.
- AC: triggers limited to: prayer time, time-band boundary, occasion (Friday,
      Ramadan, Dhul Hijjah), and a user-set time (§29).
- AC: default budget ≤3/day, ≤1 outside prayer times; prayer reminders opt-in per
      prayer; a single mute-all that actually mutes all.
- AC: no motion sensing, no geofencing, no inferred state (§10).

### Trust & data

**US-14 (P0) — My private life stays on my device**
As a user, my sensitive tags never leave my phone unless I explicitly sync.
- AC: situation tags, practice log and reflections are written to local storage
      only; V1 has no server write path for them (§35 class A).
- AC: "Erase everything" deletes local data in one action and is reversible only
      by re-entering content.
- AC: no analytics SDK, no ad SDK, no third-party script that sees content choices.

---

## 6. Success Metrics

Instrumented from the first beta build, not retrofitted (§32).

| Metric | Target | Meaning |
|---|---|---|
| Day-1 practice activation | ≥ 60% | one logged practice on day 1 |
| **4-of-7 practice rate** | **≥ 30%** | **the hypothesis test — §30** |
| D7 / D30 retention | 40% / 20% | companion, not novelty |
| Zero-result searches | < 10% | corpus covers demand |
| Evidence card open rate | baseline only | trust signal, no target in V1 |
| Notification opt-out | < 15% | fatigue guard |

**The V1 hypothesis:** can the app turn ordinary daily life into opportunities to
practise the Sunnah? Measured by the 4-of-7 rate. If it misses after a real
cohort, fix content selection and timing — **do not add AI to compensate.**

---

## 7. Content Scope For V1

Content is the critical path, not code (§30). The proposal's full V1 corpus is
~132 items ≈ 210–360 hours of combined author and reviewer effort. For two people
working part-time, **V1 ships a reduced corpus of 46 items** and proves the same
hypothesis:

```
time-band items    4 bands × 5  =  20
situation items    4 areas × 5  =  20   (anger, family, speech, money)
timeline items     6 milestones =   6   → 46 items, ~120-180 evidence links
```

The remaining 4 situations (sadness, conflict, travel, guests) and 10 timeline
milestones ship as content-only updates — no code change, because the schema and
the taxonomy already carry them. **This is why the taxonomy is authored for all 8
situations on day one even though only 4 have content.**

---

## 8. Out Of Scope — Non-Goals

The agent must not build any of these, and must not scaffold "for later". Each
line exists because it has already been proposed once in this project's history.

```
 1. Ask the Seerah / any generative AI surface           → V3, gated by §38
 2. RAG, embeddings, vector store, chunking pipelines    → V3
 3. Semantic search                                      → V3
 4. Native iOS app                                       → post-V1 (no Xcode on
 5. Native Android app                                      this machine: measured
 6. Personalization by persona / life context            → V2, ordering only
 7. Location permission, geofencing, motion sensing      → never planned (§10)
 8. Inferred mood, detected departure, behavioural       → never planned
    profiling
 9. Accounts, login, password reset, OAuth               → V2
10. Cloud sync, multi-device                             → V2
11. Scholar portal / reviewer CMS                        → V2 (a CSV queue is
                                                           the V1 tool, §22.1)
12. Fatwa, rulings, or answering fiqh questions          → never; escalate (§36)
13. Streaks, points, badges, levels, leagues             → never (§28)
14. Social: sharing, leaderboards, family/community      → never planned
    feeds
15. Audio recitation, video, animated seerah             → not scoped
16. Duas/adhkar library as a standalone feature          → different product
17. Qibla compass, prayer-time app features beyond       → consume adhan
    the countdown                                          locally, do not compete
18. Multiple languages / i18n framework for UI strings   → V2 (Arabic script +
                                                           RTL rendering IS V1)
19. User-generated content, comments, ratings            → never
20. Monetisation, paywall, subscription, donations       → §41.7, undecided
21. Push notification infrastructure / a notification     → V1 uses local
    server                                                 scheduling only
22. A "Seerah Score", percentage, or any computed         → never (§28)
    spiritual adjective
```

**Also out of scope: shipping any item that a qualified reviewer has not signed
off** (§22.1, §41.6). This is not only a product gate — `05_Schema` C2 makes it
technical: a `content_item_version` cannot reach `published` without an approved
`final_signoff` review record, so an unsigned item cannot enter a bundle at all.
There is therefore **no "in review" state in the client**, and no item that a user
can see while awaiting sign-off.

V1 ships to a private beta of 15–25 people (§41.6 is the gate that ends that beta,
not a date).

---

## 9. Assumptions & Dependencies

| # | Dependency | Status | Blocks |
|---|---|---|---|
| D1 | **Named qualified reviewer(s)** | **OPEN — §41.6, longest lead time in the project** | US-05, US-06, public launch |
| D2 | Permitted grading authorities | OPEN (§41.1) | schema `grade_source` seed |
| D3 | Madhhab posture: neutral vs single-school | OPEN (§41.3) | `practice_level` assignment |
| D4 | Source editions + translation licensing | OPEN (§41.2) | all content ingest |
| D5 | V1 corpus authored (46 items) | NOT STARTED | everything user-facing |
| D6 | Postgres 15.7 on the dev machine | ✓ measured | schema (test database) |
| D7 | Node 24.21 via nvm | ✓ measured | build |
| D8 | Supabase project provisioned, managed Postgres only (`04_TRD` §3.7) | **NOT STARTED — owner console action** | `06_Plan` 0.8, and applying reviewed migrations anywhere real. No Docker and no supabase CLI here (`04_TRD` §2), so an agent cannot create it; Auth, Storage, Realtime and REST must be left OFF |

D1–D4 are human decisions; the `§41.n` numbers are items of
proposal §41's open-decision list, cited in that form throughout `docs/`. **An agent must not resolve them by picking a
plausible default.** If a task requires one, stop and ask. D8 is a human *action*
rather than a decision — the choice is already made, only the clicking is not.

---

## 10. Glossary

```
content item     the published unit a user reads; composed from typed entities
evidence level   1 Qur'an · 2 sahih hadith · 3 other graded hadith · 4 seerah
                 report · 5 scholarly interpretation · 6 product suggestion
time band        morning / midday / afternoon / evening / night / before-Fajr
situation        a user-experience tag (anger, guests, money…)
practice         one concrete behaviour with one practice_level
practice log     the user's local record of attempting a practice
walking skeleton one real item travelling the full chain: YAML → validate →
                 Postgres → bundle → render → log
```
