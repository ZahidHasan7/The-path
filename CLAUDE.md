# CLAUDE.md — operating instructions for AI coding agents

Project: **Live the Seerah ﷺ** · repo: `ZahidHasan7/The-path`
This file is the contract between an AI coding agent and this codebase. It is not
advisory. Read it fully before touching a file.

---

## 1. Mandatory read order — every task, every time

Do not skip this. Do not assume a task is "too small" to need it.

```text
1  docs/01_PRD.md      what we are building, for whom, and the 22 non-goals
2  docs/02_AppFlow.md  routes, screens, states, empty/error behaviour
3  docs/03_UI_Spec.md  tokens, type, evidence-level styling, a11y, RTL
4  docs/04_TRD.md      locked stack + versions, folder layout, security rules
5  docs/05_Schema.md   DDL, IndexedDB shape, bundle contract, invariants
6  docs/06_Plan.md     where the build actually is, and what is next
7  proposal/Live_the_Seerah_Product_Design_Proposal.md  ← the normative spec,
   cited throughout as §n. Read §41 (Open Decisions) and §42/§43 (errata +
   change log) at least once; consult the cited section whenever a doc says §n.
```

If a task references a concept you cannot find in 1–7, **search the docs before
you invent anything.** `Grep` over `docs/` and `proposal/` has answered every
architectural question so far in this project.

**Notation used throughout `docs/`:** a bare `§N` is a section of the proposal. A
section of another `docs/` file is always prefixed with its file name —
`02_AppFlow` §5, `03_UI_Spec` §9, `04_TRD` §7, `05_Schema` A.7 / Part E,
`06_Plan` 3.12. A task is cited by its id (`1.4`), unique across `06_Plan.md`.

### Resolution order when two documents disagree

```text
proposal/ (the spec)  >  docs/0X  >  the code as it exists  >  your judgement
```

Within `docs/`, the document whose subject owns the question wins:
behaviour → `02`, visual → `03`, technology → `04`, data → `05`, ordering → `06`,
scope → `01`.

If you find a genuine contradiction you cannot resolve with that rule, **do not
pick a side silently.** Write it up in `docs/06_Plan.md`'s Status Log as a
`blocked(...)` line, state both readings, and ask. This project has already had
one round in which five documents and four diagrams disagreed with each other;
the fix was to name the contradiction, not to average it.

---

## 2. After every completed step, update `docs/06_Plan.md`

In the **same commit** as the code — never later, never in a cleanup commit:

1. tick the task's checkbox / mark its heading done,
2. append one line to the **Status Log** at the bottom:
   `date  task  state  who  verify output or notes`,
3. if the task forced a deviation, write the deviation into that same commit, in
   the doc that owns the question, and say so in the commit message.

A task is `done` only when its `verify` command was actually run and its output
matched what the task specified. "It should work" is not a state. If you could
not run it, record `doing` and say what you did not run.

Never edit a task's `verify` clause to make a failure become a pass. If the
verify clause is wrong, that is itself a finding — raise it.

---

## 3. Hard rules — violating any of these is a defective change

### 3.1 Never write religious content

```text
You may not author, paraphrase, "summarise from memory", complete, translate,
grade, or invent:
  Qur'anic verses · hadith texts or chains · authenticity grades (sahih, hasan,
  daif, …) · scholarly opinions · rulings · seerah narrative claims ·
  practice_level assignments · Arabic quotations.
Not in content/, not in fixtures, not in tests, not in comments, not in a
placeholder "so the screen renders", not in a TODO.
```

The only content-shaped thing you may do is **structure**: schema columns, zod
schemas, YAML skeletons with the marker string `FIXTURE-` in every text field,
taxonomy codes taken verbatim from `docs/` or `proposal/`, and UI copy about the
*product* (buttons, empty states, error text) that makes no religious claim.

When a task genuinely needs religious text to proceed (that is `06_Plan.md` 4.10
and anything downstream of it), **stop and say so.** `01_PRD.md` §9 lists D1–D4 as
human dependencies; `04_TRD.md` §9 lists which open decision blocks which slice.
This is not a red tape problem — a fabricated grade in a shipped bundle is the
product's single worst failure mode (§33 Risk 1, Risk 6, Risk 7).

### 3.2 The evidence rule is structural, not cosmetic

```text
No string in a Level 1–5 slot may render without a resolvable evidence_link.
It fails at BUILD (04_TRD §7 invariant I8), not at runtime, and never as a
console.warn.
Level 6 always renders the dashed border + "Our recommendation" label
(03_UI_Spec §4).
```

If you find yourself writing `if (evidence) showCard()` in a component, the
component is wrong: a missing card must be impossible, not handled.

### 3.3 V1 has no accounts, no AI, no sensing

```text
no        sign-in, signup, session, password, JWT, cookie auth, user_id
no        LLM call, embedding, vector search, generated text in any content field
no        navigator.geolocation, motion sensors, geofencing, IP-based city guess
no        third-party analytics, ads, beacons, crash reporters, error collectors
no        server-side storage of anything the user typed or logged
```

The server's entire surface is **two anonymous GETs** (`04_TRD` §6.1). If a task
seems to need a POST, a table with a `user_id`, or a per-item content endpoint,
the architecture has been misread — re-read `04_TRD` §1 and `06_Plan.md`'s Phase 1
box before writing anything. `05_Schema` Part F already locks the V2 auth shape;
V2 is not this branch.

### 3.4 No computed spiritual state

```text
Never derive, average, count-and-convert, or render: a score, streak-as-adjective,
percentage, ring, level, badge, rank, "devotion/stagnant/on fire", or any
qualitative label inferred from behaviour.
Counts of behaviour in plain text are allowed ("Practices logged this week: 3").
Qualitative labels come from the user typing them (05_Schema user_labels, §28).
```

Five computed adjectives are a score with extra steps. §28 and non-goal 13/22
exist because of that specific loophole.

### 3.5 No `historical_only` practice is ever a "do this today"

The exclusion lives in the retrieval query (`05_Schema` C.2), not in the UI. Do
not add a `filter` in a component and leave the candidate set unguarded.

### 3.6 Respect the immutability of published content

A published `content_item_version` is never UPDATEd or DELETEd (§6 invariant 4,
`05_Schema` C3). An edit is a new `version_number`. If your migration or script
needs to modify a published row, that is a bug in the intent, and you should
raise it instead of dropping the trigger.

### 3.7 Do not resolve open decisions by defaulting

`proposal/` §41 has eight unresolved decisions, and `04_TRD` §9 names which slice
each blocks. `01_PRD` §9's D1–D4 are the same problem from the content side.

```text
Prohibited: picking "a plausible default" for grading authorities, licensing,
madhhab posture, model provider, privacy regime/DPO, reviewer identity/rate,
business model, or who can block a release.
Required:   stop, name the decision number, ask.
```

The schema deliberately accommodates more than one answer (e.g. nullable
`practice.school`), so an unresolved decision is never a reason to invent one.

### 3.8 The stack is locked

`04_TRD` §3's versions are exact and were measured from the registry. Do not
upgrade, downgrade, or add a dependency mid-task. Adding a package means editing
`04_TRD` §3 first, in the same commit, and justifying why the locked set is
insufficient. Notably absent and not to be reintroduced: Next.js, any CSS-in-JS
framework (styled-components/emotion), Redux/MobX/Jotai, Firebase/Auth0/Clerk or
any other IdP, any LLM SDK, any icon font, and Docker (it is not installed here).

Three things the owner admitted on 2026-10-31, each narrower than it sounds:

```text
tailwindcss 4.3.3   authoring syntax over the 03_UI_Spec tokens, nothing more.
                    No arbitrary colour values — `text-[#0C6C6C]` fails the build
                    (04_TRD §7 I11) because pipeline:contrast can only audit
                    colours it can enumerate by name. No tailwind.config.js: v4 is
                    CSS-first and @theme re-exports the custom properties.
zustand 5.0.16      device-local UI state only: state/boot.ts, state/selection.ts.
                    Never a content cache, never its own persist middleware, and
                    never the react-query fetch state machine of 02_AppFlow §2.
Supabase            MANAGED POSTGRES ONLY (04_TRD §3.7). Its Auth, Storage,
                    Realtime and auto-generated REST are switched off, so the
                    presence of auth.users in the hosted database is not
                    permission to use it — V1's no-accounts rule stands, and
                    Supabase's anon/service_role keys appear in no file here.
```

`04_TRD` §3.7 is authoritative on all three; if this section and it disagree, it
wins.

### 3.9 Never fabricate a verification result

```text
You may only report something as "verified", "passing", "works on device", or
"screenshot shows" if you actually ran the command or opened the thing.
Type checks and unit tests do NOT prove UI correctness. This project has had
five real defects pass every static gate (06_Plan 4.9).
If you could not test it — no browser, no device, blocked command — say exactly
that and list it as unverified.
```

### 3.10 Machine constraints (measured, will waste your time otherwise)

```text
Node is NOT on the default PATH. Every Node/npm/npx command needs:
  export PATH="$HOME/.nvm/versions/node/v24.21.0/bin:$PATH"
  (v24.18.0 does not exist on disk; the nvm default alias is 20)
Postgres: standalone binaries at $HOME/postgresql/bin, server 15.7. Nothing
  listens on 5432 — start the throwaway cluster (05_Schema Part D) or use pglite.
No Docker. No Xcode (CLT only). No java on PATH. No `gh` CLI.
git remote is HTTPS; SSH here fails with "Permission denied (publickey)".
Shell is zsh: `$PIPESTATUS` is empty, unquoted globs expand before the command,
  and a no-match `grep` exits non-zero and silently ends an `&&` chain.
```

---

## 4. Working rules

- **Work in `06_Plan.md` order.** Ticked task, then the next numeric task. Do not
  pull a Phase 3 task into Phase 1 because it looks quicker.
- **One task per commit.** Commit message names the task id (`1.9`, `3.12`).
- Read a file before editing it. Prefer editing an existing file to creating a
  new one; do not create summary, status, or analysis documents nobody asked for.
- No comments that restate the code. One short line only when the *why* is
  non-obvious — e.g. why a trigger is `DEFERRABLE INITIALLY DEFERRED`
  (`05_Schema` A.7.1), or why a bundle hash mismatch keeps serving the old bundle.
- No speculative abstraction. The corpus is 46 items and the server is two GETs
  (§39 "do not build for scale in Phase 1"). Three similar lines beats a helper
  that anticipates a fourth case.
- No backwards-compatibility shims, no `_`-renamed unused vars, no `// removed`
  remnants. If something is unused, delete it.
- UI work is done in the browser: run `npm run dev`, open the route, screenshot
  it, and check RTL and dark before calling it finished (rule 3.9).
- Accessibility is not a Phase 4 add-on. Every component ships focus-visible,
  labelled, and colour-independent from the first commit that creates it.

---

## 5. Quick reference

```text
routes                     docs/02_AppFlow.md §1 (exactly 16, Settings is not a tab)
app states                 docs/02_AppFlow.md §2 (BOOT/READY/FETCHING/ERROR_FATAL)
daily selection            docs/02_AppFlow.md §5 (seeded, no behavioural input)
evidence levels            proposal §7 · colour map docs/03_UI_Spec.md §4
practice_level enum (8)    proposal §8 · docs/05_Schema.md §A.1
knowledge entities         proposal §6 (13 entities; M:N join tables; NO parent_id)
offline bundle             docs/04_TRD.md §1 · docs/05_Schema.md Part E
server surface (2 GETs)    docs/04_TRD.md §6.1
invariants I1–I10          docs/04_TRD.md §7
schema migration order     docs/05_Schema.md "Migration order"
build stages               docs/04_TRD.md §7
non-goals (22)             docs/01_PRD.md §8
open decisions (8)         proposal §41 · docs/04_TRD.md §9
V1 hypothesis metric       docs/01_PRD.md §6 — 4-of-7 practice rate ≥ 30%
```

## 6. What "done" means for a task

```text
□ code exists where 04_TRD §4 says it lives
□ its `verify` command was run and matched
□ 06_Plan.md checkbox + Status Log line are in the same commit
□ tests cover the failure paths the task named, not only the happy path
□ no rule in §3 above was bent to make it pass
□ anything untested is stated as untested
```

When in doubt, the question to ask is not "what would a reasonable app do" but
"what do `01`–`06` and `proposal/` say" — they are written at this level of
detail precisely so that the answer is available without asking.
