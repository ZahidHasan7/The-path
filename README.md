# Live the Seerah ﷺ

> **Don't just read the Seerah. Live it.**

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

---

# Core Experience

## Home

The home screen is centered around **Now / Next / Today**.

```text
┌──────────────────────────────────────┐
│          LIVE THE SEERAH             │
│                                      │
│  Assalamu Alaikum                   │
│  7:10 AM                            │
│                                      │
│  YOUR NEXT PRACTICE                 │
│  Fajr + Morning Remembrance         │
│                                      │
│  TODAY'S SEERAH                     │
│  Kindness in everyday interaction   │
│                                      │
│  IN THIS MOMENT                     │
│  Going to work?                     │
│  Explore Prophetic guidance         │
└──────────────────────────────────────┘
```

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

A content item can contain:

```text
Event
Practice
Situation
Time
Action
Prophetic Response
Hadith
Qur'an Reference
Seerah Source
Authenticity
Context
Applicability
Scholarly Interpretation
Practice Level
```

![Seerah Engine](docs/figures/figure_5.png)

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
Scholar references
Context
Reviewer
Review date
Version
```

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

![Product Transformation](docs/figures/figure_18.png)

The objective is not to make the user finish more chapters.

The objective is to help the user **live more intentionally**.

---

# MVP Scope

The first version should prove one thing:

> **Can the application successfully turn ordinary daily life into opportunities to practice the Sunnah and Prophetic character?**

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

- Daily contextual home
- Curated Seerah timeline
- Search
- Evidence-backed content
- Know → Understand → Live
- Daily practice
- Basic personalization
- Initial “Ask the Seerah” retrieval experience

![MVP Scope](docs/figures/figure_18.png)

---

# Roadmap

## Phase 1 — Foundation

```text
Content model
    ↓
Evidence architecture
    ↓
Database
    ↓
Initial Seerah dataset
    ↓
Core mobile/web UX
```

## Phase 2 — Context

```text
Prayer / time context
    ↓
Daily modes
    ↓
Occasion-aware content
    ↓
Personalized practices
```

## Phase 3 — AI

```text
Verified corpus
    ↓
Retrieval system
    ↓
RAG
    ↓
Ask the Seerah
    ↓
Citation-aware answers
```

## Phase 4 — Intelligence

```text
Context engine
      +
Knowledge graph
      +
User goals
      +
Life situations
      ↓
Adaptive Seerah Companion
```

---

# Success Metrics

The application should prioritize **meaningful engagement** rather than raw reading volume.

Possible metrics:

```text
Practices completed
Practice consistency
Days intentionally engaged
Knowledge areas explored
User retention
Evidence/source views
Search success
Ask the Seerah answer quality
```

Avoid a single:

> **“Seerah Score: 87%”**

The product should encourage progress without pretending to measure someone's religiosity.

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

A possible repository structure:

```text
live-the-seerah/
│
├── README.md
│
├── docs/
│   ├── figures/
│   │   ├── figure_1.png
│   │   ├── figure_2.png
│   │   ├── ...
│   │   └── figure_18.png
│   │
│   ├── proposal/
│   ├── architecture/
│   └── content-governance/
│
├── app/
├── backend/
├── database/
├── content/
└── research/
```

---

# Status

**Stage:** Product concept / architecture / proposal

This repository is currently focused on defining the product, UX, content model, evidence architecture, governance, and technical direction before large-scale implementation.

---

# Design Philosophy

**Don't just read what happened.**

**Understand what it teaches.**

**Recognize where it applies.**

**Practice it in your own life.**

### SEERAH → SUNNAH → CONTEXT → ACTION

---

## Documentation

The included `/docs/figures` directory contains the design diagrams used throughout this proposal and README.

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
