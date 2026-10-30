# Live the Seerah ﷺ

> **Don't just read the Seerah. Live it.**

**Revised 2026-10-28.** This README is the concept overview. The normative
specification is [`proposal/Live_the_Seerah_Product_Design_Proposal.md`](proposal/Live_the_Seerah_Product_Design_Proposal.md).
Where the two disagree, the proposal wins.

Before implementation, read three sections of the proposal: **§41 Open
Decisions** (eight choices this document deliberately does not make), **§42
Figure Errata** (four diagrams that still contradict the prose), and **§43
Change Log** (what was corrected and why).

**Live the Seerah** is a proposed context-aware digital companion designed to help Muslims connect the life, character, teachings, and practices of Prophet Muhammad ﷺ with ordinary moments of daily life.

Instead of being only a digital Seerah library, the product is built around a different question:

> **“What should I do now, and how did the Prophet ﷺ live this situation?”**

The central product model is:

**SEERAH → SUNNAH → CONTEXT → ACTION**

---

## Vision

The goal is not to replace classical Seerah books or scholarship.

The goal is to make the knowledge they preserve more accessible, structured, contextual, and actionable—so that a user can move from **learning about the Prophetic model** to **practicing it in everyday life**.

The concept is built around three connected dimensions:

**TIME × SITUATION × CHARACTER**

- **Time:** What is happening in the user's day?
- **Situation:** What is the user experiencing?
- **Character:** What Prophetic quality or principle is relevant?

This turns the application from a chapter reader into a **daily Seerah companion**.

---

## Why This Project?

Traditional Seerah is naturally chronological:

> Birth → Prophethood → Makkah → Hijrah → Madinah → Major Events → Farewell Hajj → Final Days

Chronology remains important, but everyday users also need answers to questions such as:

- How should I behave when I am angry?
- How did the Prophet ﷺ treat family members?
- How should I speak to people?
- How did he respond to mistakes or criticism?
- How should I behave while eating, travelling, working, or dealing with money?
- What Prophetic example is relevant to what I am facing **right now**?

Live the Seerah is designed around that second layer.

---

## Core Product Flow

```text
                    USER
                      │
                      ▼
              CURRENT CONTEXT
          time • situation • goals
                      │
                      ▼
               SEERAH ENGINE
                      │
                      ▼
              VERIFIED EVIDENCE
          Qur'an • Hadith • Seerah
                      │
                      ▼
             RELEVANT PRINCIPLE
                      │
                      ▼
               PRACTICAL ACTION
                      │
                      ▼
              PRACTICE / REFLECT
                      │
                      └──────► NEXT MOMENT
```

![Product Flow](docs/figures/figure_1.png)

---

# Product Principles

### 1. Daily-first, not chapter-first

The home screen should answer:

> **What should I do right now?**

A user should not need to navigate through a book before receiving something useful for the current moment.

### 2. Evidence before automation

Religious claims must have a source trail.

The system should distinguish between:

- Qur'anic evidence
- Authenticated hadith
- Other clearly identified hadith material
- Established Seerah reports
- Scholarly interpretation
- Product-created practice suggestions

### 3. Historical fact is not automatically an instruction

The application should distinguish between:

**Historical Fact → Prophetic Practice → Prophetic Command/Recommendation → Character → Scholarly Interpretation → User Practice**

A historical event should not automatically be presented as something every Muslim is required to imitate.

### 4. AI is an interface, not the religious authority

AI can help with:

- retrieval
- personalization
- search
- summarization
- explanation
- translation
- contextual presentation
- connecting related material

But the product should not allow a language model to invent religious claims or become the source of authority.

### 5. Measure practice, not spirituality

The system can track consistency and habits, but it should avoid reducing someone's religious state to a single “score”.

This rule has a corollary that is easy to break by accident: five computed axes
("Character — Strong", "Speech — Improving") is the same score with extra steps.
Qualitative labels are chosen by the user about themselves and are never derived
from telemetry. See proposal §28.

### 6. Context comes from what the user says and the clock, not from sensing

The product knows the time, the prayer band, the Hijri date, the weekday, and
whatever the user has tapped or declared. It does not infer mood, detect
departure, or read behaviour to guess a life situation. Grief, illness and
marriage tags are special-category data and are treated as such. See §10 and §35.

---

# Core Experience

## Home

The home screen has four canonical blocks, matching `figure_3`: **Now / Today's
Seerah / In This Moment / Practice**. (Earlier drafts described it as "Now / Next
/ Today" and labelled the first block "Your Next Practice"; both are superseded.)

```text
┌──────────────────────────────────────┐
│          LIVE THE SEERAH             │
│                                      │
│  Assalamu Alaikum                    │
│  7:10 AM                             │
│                                      │
│  NOW                                 │
│  Next: Fajr 05:42                    │
│  Wake-up remembrance                 │
│                                      │
│  TODAY'S SEERAH                      │
│  Kindness in everyday interaction    │
│                                      │
│  IN THIS MOMENT                      │
│  Going to work?                      │
│  Explore Prophetic guidance          │
│                                      │
│  PRACTICE                            │
│  Speak gently to three people today. │
│  [ I practiced this ]                 │
└──────────────────────────────────────┘
```

`NOW` is derived from the clock and prayer times. `IN THIS MOMENT` is chosen by
the user, never inferred. No block may show Level 1–5 text without its evidence
card.

![Home Information Architecture](docs/figures/figure_3.png)

---

# One Complete Day

The defining experience is a continuous day loop.

```text
WAKE UP
   │
   ▼
Morning Sunnah
   │
   ▼
FAJR
   │
   ▼
Morning Seerah
   │
   ▼
LEAVE HOME
   │
   ▼
Work / Study
   │
   ▼
Speech + Honesty + Relationships
   │
   ▼
DHUHR
   │
   ▼
Food + Social Interaction
   │
   ▼
ASR
   │
   ▼
Stress / Conflict / Character
   │
   ▼
FAMILY
   │
   ▼
MAGHRIB
   │
   ▼
Evening Practices
   │
   ▼
ISHA
   │
   ▼
Reflection
   │
   ▼
SLEEP
   │
   ▼
Night Sunnah
   │
   └────────────► NEXT DAY
```

![Day in the Life](docs/figures/figure_4.png)

---

# TIME × SITUATION × CHARACTER

The knowledge system should not rely on only one category.

### Time

Examples:

- before Fajr
- morning
- midday
- afternoon
- evening
- night
- Ramadan
- Jumu'ah
- Eid
- Hajj
- travel

### Situation

Examples:

- anger
- sadness
- conflict
- eating
- sleeping
- work
- marriage
- family
- money
- illness
- fear
- grief
- injustice
- receiving help
- making a mistake

### Character

Examples:

- mercy
- patience
- truthfulness
- humility
- courage
- justice
- generosity
- forgiveness
- gratitude
- self-control
- compassion
- trustworthiness

![Time Situation Character](docs/figures/figure_2.png)

---

# Seerah Engine

The project should store Seerah knowledge as **structured, connected data**, not only long articles.

A content item is composed from typed entities and many-to-many links:

```text
content_item
  ├── cites            narration | quran_reference | seerah_report   (M:N)
  ├── about            situation                                     (M:N)
  ├── for_band         time_band                                     (M:N)
  ├── illustrates      character_trait                               (M:N)
  ├── from_event       event  ──occurred_in──►  period               (M:N)
  └── practice         1..N, each with one practice_level and its own
                       evidence links
```

The earlier flat list of fourteen "fields" mixed entities, attributes and tags,
which is not implementable; the full model, cardinalities and invariants are in
proposal §6.

![Seerah Engine](docs/figures/figure_5.png)

> **Figure erratum:** `figure_5` draws `Event → Practice → Evidence`, placing
> practice upstream of evidence. That contradicts principle 2 above. Evidence
> comes first; the figure is queued for regeneration (§42).

This allows one item of evidence to be discovered through multiple paths:

```text
"Anger"
   │
   ├──► Prophetic response
   ├──► Character: self-control
   ├──► Related Seerah event
   └──► Today's practice
```

---

# Evidence Architecture

Every substantive religious claim should carry evidence metadata.

```text
LEVEL 1  ── Qur'an
LEVEL 2  ── Sahih / strongly authenticated Hadith
LEVEL 3  ── Other clearly identified Hadith
LEVEL 4  ── Established Seerah report
LEVEL 5  ── Scholarly interpretation
LEVEL 6  ── Product recommendation
```

The UI should make the distinction obvious:

> **Prophetic Practice:** Evidence-backed

versus

> **Today's Challenge:** Suggested by Live the Seerah

![Evidence Architecture](docs/figures/figure_6.png)

Three rules that the levels only work with:

```text
- A grade names its source. Levels 2 and 3 are meaningless without saying who
  graded it, and authorities differ — "scholars differ" is a supported state.
- Level 6 is reviewed too. A product-invented suggestion still needs sign-off
  and a written note on which Level 1-4 evidence it derives from.
- No generated text may occupy a Level 1-5 slot. Those levels are authored,
  reviewed and stored before they are ever displayed.
```

---

# Historical Fact vs. Sunnah

A major design requirement is avoiding accidental overclaiming.

The data model should distinguish:

```text
Historical Fact
      │
      ├── Prophetic Practice
      ├── Prophetic Command
      ├── Prophetic Recommendation
      ├── Prophetic Character
      ├── Historical Context
      ├── Scholarly Interpretation
      └── User Practice
```

This creates a clear boundary between **what happened**, **what was taught**, **how scholars interpret it**, and **what the application recommends the user practice**.

The distinction is carried in data by a closed `practice_level` enum, so that no
author has to invent a category at write time:

```text
fard · sunnah_muakkadah · sunnah_ghayr_muakkadah · mustahabb · mubah · adab
· historical_only · contextual
```

`historical_only` items are never surfaced as "a practice to do today", and
`contextual` items must render their conditions beside the practice rather than
behind a tap. Full rules in proposal §8.

---

# Ask the Seerah

One signature feature is an evidence-grounded conversational experience.

### Example

**User:**

> “Someone at work took credit for my work. How should I respond?”

### System flow

```text
USER QUESTION
     │
     ▼
INTENT DETECTION
     │
     ▼
RETRIEVE VERIFIED SOURCES
     │
     ▼
AUTHENTICITY / CONTEXT FILTER
     │
     ▼
RELATED SEERAH PRINCIPLES
     │
     ▼
GROUNDED RESPONSE
     │
     ▼
ATTACH SOURCES
     │
     ▼
PRACTICAL ACTION
```

![Ask the Seerah](docs/figures/figure_8.png)

The response should be structured around:

```text
YOUR SITUATION
      ↓
RELEVANT PROPHETIC PRINCIPLES
      ↓
RELEVANT SOURCES
      ↓
WHAT THIS DOES NOT MEAN
      ↓
WHAT YOU CAN DO
      ↓
READ EVIDENCE
```

The key idea is **not**:

> “AI says…”

It is:

> **Verified sources + contextual retrieval + transparent explanation**

Two constraints that the concept needs in order to hold that promise:

```text
- The "What this does not mean" slot is the highest-risk text in the product,
  because it states a scholarly position. It is filled only from reviewed Level 5
  corpus content, and omitted entirely when no reviewed entry exists.
- Quotations are verified outside the model. Every string presented as a
  narration, verse or dated claim must resolve to a corpus record, or the whole
  response is rejected in favour of a "no verified answer" state.
```

Ruling-class questions — divorce, inheritance, contract validity, medical
exemptions — are refused and escalated to a qualified scholar, not answered in
softer language.

**Availability:** Ask the Seerah is a V3 feature. Earlier drafts listed it in the
MVP while the roadmap placed it in Phase 3; see §MVP Scope below and proposal §31.

---

# AI / RAG Architecture

The AI layer should operate over a controlled and reviewed corpus.

```text
USER
  │
  ▼
APP INTERFACE
  │
  ▼
CONTEXT ENGINE
  │
  ▼
SEERAH KNOWLEDGE GRAPH
  │
  ▼
VERIFIED RELIGIOUS CONTENT
  │
  ▼
HUMAN / SCHOLAR REVIEW
  │
  ▼
RETRIEVAL (RAG)
  │
  ▼
AI EXPLANATION
  │
  ▼
CITED RESPONSE
```

![AI Governance](docs/figures/figure_7.png)

![Grounded RAG Pipeline](docs/figures/figure_16.png)

The chain above is **not** a single runtime path — it does not mean a scholar is
in the request loop. It is two planes:

```text
control plane (offline, human, slow)
  authoring → verification → scholarly review → approved version → corpus

data plane (online, automated, fast)
  user → context engine → retrieval over approved versions
       → citation verifier → constrained generation → cited response
```

Scholar review gates writes to the corpus. The runtime guarantee is that
unpublished versions are unretrievable and that every claim resolves to an
evidence card. See proposal §18 and §36.

---

# Live Mode

**Live Mode** is the long-term defining feature.

The system can use context such as:

```text
Current time
      +
Prayer time
      +
Islamic calendar
      +
Day of week
      +
Selected goals
      +
Current activity
      +
Life context
      ↓
Relevant Prophetic guidance
```

Example modes:

```text
Morning Mode
Work / Study Mode
Friday Mode
Ramadan Mode
Travel Mode
Family Mode
Hajj Mode
Grief / Janazah Mode
Night Mode
```

![Live Mode Context Engine](docs/figures/figure_9.png)

The important principle is that **special contexts can override normal daily contexts**.

Overrides need a tie-break, so precedence is fixed:

```text
1. crisis / safety support
2. mode the user declared (travel, hajj, grief, guests)
3. occasion (Ramadan, Jumu'ah, Dhul Hijjah, Eid)
4. time band (morning, midday, afternoon, evening, night)
```

Exactly one mode owns the `NOW` block; the rest stay browsable. Overrides never
suppress prayer-time or obligation-level content.

`figure_9` shows **Location** as a context signal, which the text never declared.
It is now declared: optional, coarse, requested once, off by default, and **not**
part of V1 — prayer times work from a manually typed city. No motion sensing, no
geofencing, no inferred mood. Proposal §10 and §29.

---

# Seerah Timeline

Chronology remains a major exploration feature.

```text
Before Prophethood
        ↓
First Revelation
        ↓
Early Makkah
        ↓
Public Da'wah
        ↓
Persecution
        ↓
Ta'if
        ↓
Isra and Mi'raj
        ↓
Hijrah
        ↓
Madinah
        ↓
Badr
        ↓
Uhud
        ↓
Khandaq
        ↓
Hudaybiyyah
        ↓
Conquest of Makkah
        ↓
Farewell Hajj
        ↓
Final Days
```

![Seerah Timeline](docs/figures/figure_10.png)

The timeline is a **secondary exploration layer**, while the daily/contextual experience remains the primary product.

---

# Know → Understand → Live

Each content item should follow a simple three-layer learning pattern.

```text
┌──────────────┐
│     KNOW     │
│ What happened│
│ / What was  │
│ established  │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│  UNDERSTAND  │
│ Meaning +    │
│ context + why│
└──────┬───────┘
       │
       ▼
┌──────────────┐
│     LIVE     │
│ What can I   │
│ practice now?│
└──────────────┘
```

![Know Understand Live](docs/figures/figure_11.png)

The final layer is the point of the product:

> **Turn knowledge into behavior.**

---

# Practice System

Instead of overwhelming a new user with hundreds of practices, the application can introduce manageable habits.

Example:

```text
Week 1  → Morning remembrance
Week 2  → Better speech
Week 3  → Generosity
Week 4  → Family kindness
```

Possible practice areas:

- Worship
- Character
- Family
- Food
- Sleep
- Work
- Business
- Social life
- Speech
- Leadership
- Charity
- Community

---

# Personalization

The same verified knowledge can be presented differently depending on the user's life context.

```text
                    KNOWLEDGE
                        │
        ┌───────────────┼───────────────┐
        ▼               ▼               ▼
      STUDENT          PARENT          MANAGER
        │               │               │
        ▼               ▼               ▼
     Learning         Children        Justice /
     & discipline     & mercy         leadership
```

Other personas can include:

- businessperson
- traveller
- person preparing for marriage
- community member
- learner focused on character

![Personalization](docs/figures/figure_12.png)

**Availability:** V2, not V1. Personalization changes ordering only — the Phase 2
exit gate is an audit proving the same item, the same evidence card and the same
`practice_level` render for every persona. If it changes what is *true* rather
than what appears *first*, that is a defect.

---

# Scholar Review & Governance

Religious content should pass through a review process before publication.

```text
CONTENT SUBMISSION
       │
       ▼
SOURCE VERIFICATION
       │
       ▼
HADITH / EVIDENCE VERIFICATION
       │
       ▼
CONTEXT VERIFICATION
       │
       ▼
SCHOLARLY REVIEW
       │
       ▼
APPROVED
       │
       ▼
PUBLISHED
```

![Scholar Review Workflow](docs/figures/figure_13.png)

Each approved content item can retain audit metadata such as:

```text
Source
Book
Hadith number
Narrator / chain metadata
Authenticity grading
Grading authority (grade_source)
Scholar references
Context
Reviewer
Review date
Version
```

**Governance starts in Phase 1; the scholar portal does not.** Review is a
process — a named roster, one review queue (a spreadsheet is enough), a dated
sign-off per item version, and a build rule that nothing renders in a Level 1–5
slot without it. The portal is Phase 2 tooling that replaces the spreadsheet.
Published content can also be wrong later, so there is an errata path: confirmed
errors withdraw the item from retrieval immediately and produce a new version
through the normal pipeline. Proposal §22.1 and §22.2.

---

# Knowledge Graph

The long-term knowledge layer is better modeled as a graph than as isolated articles.

```text
                 PROPHET ﷺ
                     │
        ┌────────────┼────────────┐
        ▼            ▼            ▼
      ACTIONS     CHARACTER      EVENTS
        │            │            │
        ▼            ▼            ▼
     Eating        Mercy        Badr
     Sleeping      Justice      Uhud
     Speaking      Patience     Hijrah
     Travelling    Courage      Hudaybiyyah
        │
        ▼
    SITUATIONS
        │
   ┌────┼─────┐
   ▼    ▼     ▼
 Food  Anger Family
   │    │     │
   ▼    ▼     ▼
Practice Practice Practice
```

![Knowledge Graph](docs/figures/figure_14.png)

This makes contextual retrieval possible.

> **Figure erratum:** `figure_14` renders this as a strict tree with `Practice`
> as a leaf under `Situations`. It is a graph — one narration links to a
> situation, a character trait, an event and a time band at once, and one
> practice may be supported by several narrations. A single `parent_id` column is
> not a valid implementation. Typed edges and bounded traversal: proposal §23.

---

# High-Level Technical Architecture

```text
                    MOBILE / WEB APP
                           │
                           ▼
                       API LAYER
                           │
        ┌──────────────────┼──────────────────┐
        ▼                  ▼                  ▼
   USER SERVICE       CONTENT API       CONTEXT ENGINE
        │                  │                  │
        ▼                  ▼                  ▼
    USER DATA         SEERAH DATA       TIME / PRAYER /
                                      CALENDAR / CONTEXT
                           │
                           ▼
                SEERAH KNOWLEDGE GRAPH
                           │
             ┌─────────────┼─────────────┐
             ▼             ▼             ▼
           QUR'AN        HADITH        SEERAH
             └─────────────┼─────────────┘
                           ▼
                    EVIDENCE LAYER
                           │
                           ▼
                    SCHOLAR REVIEW
                           │
                           ▼
                       AI / RAG
                           │
                           ▼
                 PERSONALIZED RESPONSE
```

![Technical Architecture](docs/figures/figure_15.png)

---

# Contextual Intelligence

The long-term system can reason about **where the user is in the day**.

```text
06:00  → Morning Mode
12:45  → Work + Dhuhr
15:45  → Afternoon Mode
18:20  → Family + Maghrib
21:30  → Night Mode
23:00  → Sleep Preparation
```

Special contexts can override these:

```text
Ramadan
   ↓
Ramadan Mode

Jumu'ah
   ↓
Friday Mode

Travel
   ↓
Travel Mode

Hajj
   ↓
Hajj Mode

Illness / Grief
   ↓
Special Support Context
```

![Contextual Intelligence](docs/figures/figure_17.png)

---

# Product Transformation

The central transformation is:

```text
Traditional
SEERAH READING
      │
      ▼
  KNOWLEDGE
      │
      ▼
  CONTEXT
      │
      ▼
 PRACTICE
      │
      ▼
 DAILY HABIT
```

The objective is not to make the user finish more chapters.

> **Caption correction:** `figure_18` was placed here as "Product
> Transformation". It is actually the **MVP → V2 → V3 roadmap** and belongs to
> §Roadmap below. The transformation model is text-authoritative; a matching
> diagram is queued as `figure_19` (proposal §42).

The objective is to help the user **live more intentionally**.

---

# MVP Scope

The first version should prove one thing:

> **Can the application successfully turn ordinary daily life into opportunities to practice the Sunnah and Prophetic character?**

![MVP Scope](docs/figures/figure_18.png)

### V1 should focus on

**Daily**

- Morning
- Daytime
- Evening
- Sleep

**Situations**

- anger
- sadness
- conflict
- travel
- guests
- money
- family
- mistakes

**Core features**

```text
Contextual home            NOW / TODAY'S SEERAH / IN THIS MOMENT / PRACTICE
Time-band context          clock, prayer times, hijri date, weekday — typed city
Situation picker           the user taps it; nothing is inferred
Evidence-backed content    every Level 1-5 claim renders with its evidence card
Know → Understand → Live   enforced by the schema, not by convention
Daily practice + log       commit, mark practiced, see the days
Curated Seerah timeline    read-only, 16 milestones
Structured search          exact match + tag filter
Offline bundle             the whole app works with no network after install
```

**Not in V1**

```text
Ask the Seerah / any generative surface   → V3
Semantic search                           → V3
Personalization by persona                → V2
Location, geofencing, motion sensing      → not planned
Scholar portal tooling                    → V2   (the review process is V1)
Accounts, cloud sync                      → V2
Streaks, badges, sharing                  → not planned
```

Earlier drafts put "Basic personalization" and an "initial Ask the Seerah
experience" in V1 while the roadmap placed them in Phases 2 and 3 and `figure_18`
placed them in V2 and V3 — which made V1 equal to three phases at once.

**The hypothesis is provable without AI.** Whether the app can turn ordinary
moments into practice is a question about content, timing and the practice loop.
If those work, the AI layer is a strong bet over a known corpus. If they don't,
RAG would only have made a failed product more expensive.

### V1 Content Volume And Thresholds

"Initial Seerah dataset" is the critical path, not the app:

```text
≈ 132 published content items  (4 time bands ×8, 8 situations ×10,
  16 timeline milestones, 4 weekly habit items)
≈ 350-500 evidence links
≈ 210-360 hours of combined author + reviewer effort
```

Acceptance thresholds (proposed, need an owner — proposal §41):

```text
100% of published items carry an evidence link and a dated sign-off
>= 60% of new users log a practice on day 1
>= 30% log >= 1 practice on >= 4 of their first 7 days   ← the hypothesis test
< 10% of searches return zero results
```

---

# Roadmap

Phases now map one-to-one onto the MVP / V2 / V3 ladder in `figure_18`, and each
carries an entry and exit gate so a phase can be declared finished.

## Phase 1 = MVP — Foundation And The Daily Loop

```text
Content model (§6 schema)
    ↓
Evidence architecture + grading-source policy
    ↓
Database + versioned content pipeline + review queue
    ↓
Reviewed corpus: ~132 items, starting week 1, in parallel with the build
    ↓
Core mobile/web UX: contextual home, item template, practice log, tag search,
                    offline bundle
```

```text
entry  schema signed off · reviewer roster named · sources and licences cleared
exit   V1 acceptance thresholds met on a real cohort
time   12-16 weeks, bound by content rather than by code
```

No generative AI and no retrieval infrastructure is built in this phase.

## Phase 2 = V2 — Context Depth And Personalization

```text
Life-context declaration (travel, marriage, grief, illness), on device
    ↓
Persona-based prioritization (ordering only)
    ↓
Occasion-aware modes with fixed precedence
    ↓
Accounts, sync, and the scholar portal tooling
```

```text
entry  Phase 1 exit met · privacy review passed for special-category tags
exit   audit proves personalization changed ordering, never evidence
```

## Phase 3 = V3 — Retrieval And Ask The Seerah

```text
Verified corpus export + chunking of approved versions only
    ↓
Hybrid retrieval (lexical over tags, vector over prose)
    ↓
Citation verifier + refusal and escalation policy
    ↓
Ask the Seerah, behind the golden-set gate
```

```text
entry  evaluation harness and golden set exist and run in CI
exit   citation precision >= 0.95 · unsupported-claim rate <= 0.5%
       refusal correctness 100% on the adversarial set
```

This gate is absolute. A partial pass ships to a small pilot with human review of
every transcript, not to general users.

## Phase 4 = V4 — Intelligence

```text
Context Engine
      +
Knowledge Graph (typed edges, bounded traversal)
      +
User goals
      +
Life situations
      ↓
Adaptive Seerah Companion
```

```text
entry  three shipped phases of real usage data, and a deliberate decision on
       whether adaptive recommendation is wanted at all
```

---

# Success Metrics

The application should prioritize **meaningful engagement** rather than raw reading volume.

Possible metrics:

```text
Practices attempted            (renamed from "completed" — the app observes a
                                tap, not the act)
Practice consistency
Days intentionally engaged
Knowledge areas explored       ("areas improved" is removed as a metric: it
                                cannot be measured without computing the score
                                this section forbids)
User retention
Evidence/source views
Search success
Ask the Seerah answer quality  (defined and gated in proposal §38, not a
                                thumbs-up average)
```

Avoid a single:

> **“Seerah Score: 87%”**

The product should encourage progress without pretending to measure someone's religiosity.

Numbers the app must be instrumented for from Phase 1, because retrofitting
analytics is how a product discovers it never had a signal:

```text
day-1 practice activation      >= 60%
4-of-7-day practice rate       >= 30%     ← the MVP hypothesis test
D7 / D30 retention             40% / 20%
zero-result searches           < 10%
notification opt-out rate      < 15%
```

All of these are counts of behaviour. None is aggregated into a user-facing
score, and none is reported per user to a third party (proposal §35).

---

# Important Product Boundary

The project should **not** position itself as:

> “A replacement for Seerah books.”

A stronger framing is:

> **“No Muslim should have to read dozens of books merely to discover how the Seerah applies to ordinary life.”**

Classical books and scholarship remain the foundation.

**Live the Seerah** becomes the accessible, structured, contextual interface to that knowledge.

---

# Project Structure

The implementation tree is defined normatively in proposal §34 — that version is
authoritative and this one no longer duplicates it. It differs from the earlier
README sketch by adding `ai/` (Phase 3), `content/items/` and
`content/taxonomy/` (the §6 entities need a home), and by moving diagrams to
`design/figures/`.

The repository as it exists today is:

```text
The-path-initial-design-and-proposal/
├── README.md                                   ← this file
├── docs/figures/figure_1..18.png
└── proposal/
    ├── Live_the_Seerah_Product_Design_Proposal.md
    └── figures/figure_1..18.png                ← byte-identical duplicate
```

The duplication is an accident of relative image paths: the proposal resolves
`figures/…` against itself, the README against `docs/`. Keep **one** copy and
point both documents at it, or the two sets will drift — and note that four
figures already contradict the prose (proposal §42), which means someone has to
re-export them anyway.

---

# Status

**Stage:** working specification, revised 2026-10-28.

The product concept, UX model, content architecture, evidence ladder, governance
direction and long-term vision are defined here and in the proposal. What the
revision added is the part that was missing: a schema, the grading and
practice-level policies, the governance required before the first item publishes,
an honest V1 boundary with numbers attached, and the open decisions this document
cannot make on its own.

**Eight decisions remain open and need an owner** — permitted grading authorities,
source editions and licences, the madhhab posture, model provider terms, privacy
regimes, the reviewer roster, the business model, and who can block a release on
the quality gates. Proposal §41.

**Not yet validated.** No scholar, lawyer or user has reviewed this. It is a
strong brief, not evidence that the brief is correct; §30's threshold measurement
on a real cohort is the first test that matters.

---

# Design Philosophy

**Don't just read what happened.**

**Understand what it teaches.**

**Recognize where it applies.**

**Practice it in your own life.**

### SEERAH → SUNNAH → CONTEXT → ACTION

---

## Documentation

### Context architecture (build specification)

`docs/` now carries the six documents an AI coding agent reads before any task.
They translate this proposal into an unambiguous build contract; the proposal
stays normative, and `docs/` implements it.

| File | Owns |
|---|---|
| `docs/01_PRD.md` | problem, personas, 14 user stories, success metrics, 22 non-goals, dependencies D1–D7 |
| `docs/02_AppFlow.md` | the 16 routes, app state machine, per-screen states, error/empty matrix, local event taxonomy |
| `docs/03_UI_Spec.md` | measured palette + contrast, typography, evidence-level styling, components, RTL, accessibility |
| `docs/04_TRD.md` | locked stack with exact versions, folder layout, pipeline stages, security constraints |
| `docs/05_Schema.md` | Postgres DDL, IndexedDB shape, bundle contract, RLS/auth deferred to V2 |
| `docs/06_Plan.md` | atomic dependency-ordered task list, Phase 0–4, status log |
| `CLAUDE.md` · `.cursorrules` | the agent's operating contract: read order, hard rules, mandatory plan update |

Two things the docs decide that this README's prose does not: V1 is a **web PWA
with no accounts and no generative AI**, and its server is **two anonymous GET
endpoints** plus a static content bundle. The reasoning is in `04_TRD.md` §1, and
the deliberate deviation from the "Phase 1: DB & Auth" framing is argued in
`06_Plan.md`'s Phase 1 box and `05_Schema.md` Part F.

A third, decided by the owner on 2026-10-31: the corpus database is hosted on
**Supabase as managed Postgres only** — its Auth, Storage, Realtime and
auto-generated REST API are switched off, so hosting there does not put a write
path, an account system, or user data on any server (`04_TRD.md` §3.7). Styling is
Tailwind utilities written over the design tokens, and `zustand` holds two small
pieces of device-local state (`04_TRD.md` §3.1).

### Diagrams

`docs/figures/` and `proposal/figures/` currently hold byte-identical copies of
the same eighteen diagrams; the proposal resolves its image links against its own
folder, so both copies are live until one is retired (§Project Structure).

Four figures contradict the prose they illustrate and are listed for
regeneration in proposal §42: `figure_5` (practice before evidence), `figure_7`
(governance drawn as a runtime hop), `figure_14` (a graph drawn as a tree), and
`figure_18` (the roadmap, mis-captioned as the transformation model in both
documents). In `figure_14` and `figure_18` the ﷺ glyph and some arrows export as
replacement boxes — the same font defect that would reach the app, so it is
tracked as Risk 10 rather than as cosmetic.

Sections that exist only in the proposal, because they are specification rather
than pitch: §35 privacy and special-category data · §36 AI refusal and citation
verification · §37 corpus sources and licensing · §38 evaluation gates · §39
non-functional requirements · §40 team, timeline and cost · §41 open decisions.

---

## Final Vision

The long-term experience is simple:

```text
WAKE UP
   ↓
MORNING SUNNAH
   ↓
FAJR
   ↓
SEERAH
   ↓
WORK / STUDY
   ↓
CHARACTER
   ↓
FOOD / PEOPLE / PROBLEMS
   ↓
PRAYER
   ↓
FAMILY
   ↓
REFLECTION
   ↓
SLEEP
   ↓
NEXT DAY
```

A user does not merely **read the Seerah**.

They carry its lessons into the day.

> **Live the Seerah ﷺ**
