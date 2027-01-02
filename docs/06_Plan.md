# 06 — Implementation Plan

Project: **Live the Seerah ﷺ**
Doc revision: 2026-10-31
Owners: **two people**, split as `one on content + schema + pipeline` and
`one on client + design` (`proposal/` §40 collapsed; `01_PRD.md` header). Which
person takes which half is the owners' decision — this file's phase estimates
only assume the two halves run in parallel.

This is the only file in the context architecture that changes during building.
**Every completed task gets its checkbox ticked and its line in the Status Log at
the bottom filled in, in the SAME commit as the code.** Not later, not in a
summary commit. That is what makes this document and the repository
non-divergent, and it is a hard rule in `CLAUDE.md`.

> **Reference notation.** A bare `§N` is a section of
> [`proposal/Live_the_Seerah_Product_Design_Proposal.md`](../proposal/Live_the_Seerah_Product_Design_Proposal.md).
> A section of another file in `docs/` is always written with its file name
> (`02_AppFlow` §5, `04_TRD` §7, `05_Schema` A.7). A task is cited by its id
> (`1.4`, `3.12`), which is unique across this file.

```text
Task format — every task has all six fields. If a task cannot be written with
all six, it is not atomic; split it before starting.

  id        1.4
  does      one sentence of observable behaviour
  touches   files created or edited
  depends   task ids that must be ticked first
  verify    the exact command and what its output must be
  done      the state of the world when it is correct
```

**Sequencing rule.** Work strictly in numeric order. If a task's `verify` does not
pass, stop there — do not skip forward to a task that would mask the failure. A
skipped task is a bug that gets a second job later; a stopped build gets fixed
today.

---

## Phase 0 — Workspace and Guardrails

Nothing else is possible until the machine can build, and the machine has
measured quirks (`04_TRD` §2) that will otherwise eat hours. Estimated wall-clock:
half a day, one person.

### 0.1 — Pin the toolchain — done 2027-01-01

```text
does      a fresh shell in this repo can run node, npm, tsc and psql
touches   scripts/check-env.sh, package.json (engines)
depends   —
verify    bash scripts/check-env.sh
          prints "node v24.21.0 ok / npm 11.19.0 ok / psql 15.7 ok", exits 0;
          exits non-zero with a named line for anything missing
done      the PATH export from 04_TRD §2 lives in one script, not in anyone's
          muscle memory
```

`scripts/check-env.sh` must set `export PATH="$HOME/.nvm/versions/node/v24.21.0/bin:$PATH"`
and `export PATH="$HOME/postgresql/bin:$PATH"`, then assert exact versions. It
**fails** rather than warning: a teammate on Node 20 will otherwise get a
different `yaml`/`vite` resolution error three tasks later.

### 0.2 — Workspaces root — done 2027-01-01

```text
does      npm workspaces resolves packages/schema, packages/db,
          packages/pipeline, apps/server, apps/web
touches   package.json, tsconfig.base.json, .npmrc,
          <each of the five>/package.json, <each>/tsconfig.json
depends   0.1
verify    export PATH="$HOME/.nvm/versions/node/v24.21.0/bin:$PATH" \
          && npm ci && npm run typecheck --workspaces --if-present
          exits 0 with zero errors
done      the five units exist and each typechecks empty
```

`tsconfig.base.json` is `04_TRD` §3.5 verbatim, including
`noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. Every unit extends
it and may not turn anything off.

### 0.3 — Runner scripts — done 2027-01-01

```text
does      one command per pipeline stage, with no stage missing
touches   root package.json "scripts": dev, dev:server, dev:web, build, typecheck,
          lint, format, test, test:unit, test:int, test:e2e,
          content:validate, content:import, content:check, content:golden-text,
          content:contrast, content:bundle, content:audit, db:up, db:down, db:seed
depends   0.2
verify    npm run   (lists them) && for each content:* name, npm run content:check
          fails with "no migrations yet", NOT "script not found"
done      the §7 stage list of 04_TRD is executable vocabulary, so a stage can
          never be silently skipped
```

### 0.4 — Local Postgres recipe — done 2027-01-01

```text
does      one command starts and one stops a throwaway cluster
touches   scripts/dev-cluster.sh, scripts/dev-cluster-down.sh, .env.example
depends   0.1
verify    bash scripts/dev-cluster.sh && psql "$DATABASE_URL" -c "select 1"
          returns 1 row; then bash scripts/dev-cluster-down.sh removes
          /tmp/lseerah-db
done      05_Schema Part D's five lines are scripted. Prints credentials; writes
          them to nothing. No Docker (absent on this machine).
          This stays the TEST database after 0.8 exists: it is the only place a
          migration may be applied and thrown away between assertions, and it is
          the only environment where the CREATE ROLE in Part D's own recipe is
          legal. Supabase is the deploy target, never the test bed.
```

### 0.5 — ESLint + Prettier with the project's own rules — done 2027-01-01

```text
does      lint fails on the four things that matter here, not on style
touches   eslint.config.js, .prettierrc
depends   0.2
verify    add a temp file calling fetch() inside apps/web/src/screens/, run
          npm run lint, confirm it errors; delete it
done      rules: no-fetch-in-screens (02_AppFlow §2 rule 1), no-process.env in
          apps/web/src (04_TRD §8.2), no-direct-indexedb-in-components (must go
          through lib/), no-raw-html-in-markdown (04_TRD §8.3)
```

### 0.6 — CI

```text
does      every `04_TRD` §7 stage runs on push
touches   .github/workflows/ci.yml
depends   0.3, 0.5
verify    push the branch; Actions shows one job with steps in `04_TRD` §7's order and
          the bundle size report in the job summary
done      a red build is visible from the phone. Note `gh` is absent here
          (04_TRD §2), so the workflow file is authored and pushed; the status is
          read in the browser.
```

### 0.7 — Retire the duplicate figures — done 2027-01-01

```text
does      one copy of each diagram, referenced by both documents
touches   proposal/figures/ (deleted), proposal/*.md link targets,
          docs/figures/ (untouched)
depends   —
verify    find . -name "figure_*.png" | sed 's#.*/##' | sort | uniq -d   → empty
          and grep -rn "](figures/" proposal/ returns nothing
done      860 KB stops being duplicated. Do NOT move docs/figures/ — 18 links
          across README and the proposal point at it (04_TRD §4 reconciliation
          note 1).
```

### 0.8 — Provision and measure the hosted Postgres

```text
does      stand up the Supabase project that hosts the corpus, then replace
          04_TRD §3.7's three assumptions with numbers read off the live
          connection
touches   .env (never committed), .env.example, scripts/check-env.sh,
          docs/04_TRD.md §2 and §3.7 (the measured values are written into the doc)
depends   —
blocked   the owner creates the project and its database password in the
          dashboard. There is no Docker on this machine and no supabase CLI
          (04_TRD §2), so `supabase start` is unavailable and every installer for
          the CLI is a `curl | sh` the permission classifier blocks. An agent must
          not write a CLI invocation into a script and report this step done.
verify    SELECT current_setting('server_version_num')::int → ≥ 150000, and the
          value is recorded in 04_TRD §3.7; below 150000, stop — UNIQUE NULLS NOT
          DISTINCT (05_Schema A.3 and A.6) is a syntax error there and will read
          like a typo
          SELECT rolsuper, rolcreaterole FROM pg_roles WHERE rolname = current_user
          → both recorded. Also record `SELECT rolname FROM pg_roles ORDER BY 1`
          and `SELECT nspname FROM pg_namespace WHERE nspname NOT LIKE 'pg_%'`
          into 04_TRD §3.7, so "which roles and schemas belong to the platform" is
          a measurement this project holds rather than a guess repeated per task.
          Then grep packages/db/migrations for CREATE ROLE,
          ALTER ROLE and GRANT/REVOKE on any role just recorded → zero hits
          (05_Schema, Migration order)
          DATABASE_URL reaches :5432 directly or through the SESSION pooler;
          grep the env files for ':6543' → zero hits. Then prove the rule instead
          of trusting it: apply 0000_enums once through a :6543 URL and once
          through :5432, and record in 04_TRD §3.7 which succeeded. Transaction
          mode disables prepared statements (Supabase-documented); whether §3.2's
          postgres.js driver survives that is a version property, and the answer
          belongs in the doc as a measurement, not as a guess.
          Auth, Storage, Realtime and the auto-generated REST API are all OFF in
          the dashboard; grep -rn "service_role\|SUPABASE_KEY\|supabase-js"
          apps packages → zero hits
done      the hosted database is a measured environment rather than a second
          schema to argue about. Tests still run on pglite and 0.4's throwaway
          cluster; Supabase is where reviewed migrations land, nothing more.
```

**Phase 0 exit:** `npm ci && npm run lint && npm run typecheck && npm test` are
all green on CI, and a teammate clone can reach that state with
`scripts/check-env.sh` + `scripts/dev-cluster.sh`. On a fresh clone,
`check-env.sh` must also refuse a `:6543` `DATABASE_URL` (0.8).

---

## Phase 1 — Database

> ### ⚠ Deviation from the original phase framing, deliberate and on purpose
>
> The plan this document replaces said **"Phase 1: DB & Auth"**. Auth is not
> here, and that is not an oversight:
>
> ```text
> §30            "No account required — sign-in is optional and only needed
>                 for sync." Sync is V2 (§31 Phase 2).
> §35 / Risk 8   the product stores religion, health and marital context. In V1
>                 none of it ever reaches a server, so the exposure is nil.
>                 An account is the thing that creates the exposure.
> 04_TRD §1      V1's server is two anonymous GETs. There is no write path to
>                 authorise and no user row to protect with RLS.
> 05_Schema F.1  RLS in V1 would be a large, untested surface guarding tables
>                 that store nothing.
> ```
>
> So **Phase 1 builds identity-free by design**, and `05_Schema` Part F locks
> the V2 auth/RLS shape now so that V2 does not invent it under pressure. The
> client still leaves the seam: `settings` and the six private IndexedDB stores
> (Part B) are keyed so a later `app_user_id` can be attached without a data
> migration.
>
> If you (human or agent) are asked to "add auth to Phase 1", the correct answer
> is this box, not a login screen.

Estimated wall-clock: 3–5 days of the schema/pipeline owner's part-time hours, and it is
the only phase that can be completed with **zero religious content authored** —
use placeholder fixtures so Phase 1 never blocks on D1–D4 (`01_PRD` §9).

### 1.1 — Enum types — done 2027-01-01

```text
does      every enum in 05_Schema §A.1 exists in the database
touches   packages/db/src/enums.ts, packages/db/migrations/0000_enums.sql
depends   0.4
verify    psql "$DATABASE_URL" -c "select t.typname, enum_range(null::practice_level)"
          one row per type; practice_level lists exactly the eight §8 values in
          order; a migration test asserts count = 8
done      no enum is defined anywhere else in the codebase, ever
```

`practice_level` has exactly eight values because §8 makes it a closed enum.
Adding a ninth is a spec change that goes through `proposal/`, not a migration.

### 1.2 — Drizzle schema for §A.2 and §A.3 — done 2027-01-01

```text
does      licence, grade_source, licence-gated sources, hadith_collection,
          narration, seerah_report, quran_reference exist with every CHECK from
          05_Schema
touches   packages/db/src/schema/{licence,sources}.ts, migrations/0001_licence.sql,
          migrations/0002_sources.sql
depends   1.1
verify    npm run typecheck && a unit test per CHECK that attempts the illegal
          row and expects a rejected insert:
            narration without grade_source_id            → fails   (§7 rule 1)
            narration with scholars_differ and no notes  → fails   (§8 rule 5)
            licence('cleared') with null holder          → fails
            two narrations, same collection+book+number  → fails
          test:int exits 0
done      05_Schema A.2/A.3 compile and their constraints are proven by tests,
          not by reading
```

### 1.3 — Taxonomy tables — done 2027-01-01

```text
does      period, time_band + time_band_enabled, situation, character_trait,
          event with A.4's CHECKs
touches   packages/db/src/schema/taxonomy.ts, migrations/0003_taxonomy.sql
depends   1.1
verify    migrations test asserts: event with date_confidence 'exact' and both
          date columns null → fails; a ninth value inserted into
          time_band.position → fails; situation.family is never used as a FK
          (grep for 'REFERENCES situation' returns nothing)
done      the axes of §3 exist. There is no parent_id column anywhere — grep the
          migrations for `parent_id` and assert zero hits (05_Schema A.4).
```

### 1.4 — content_item and content_item_version — done 2027-01-01

```text
does      the identity/version split of 05_Schema A.5, including the two
          CHECKs on status and is_generated, plus the C1 partial unique index
touches   packages/db/src/schema/items.ts, migrations/0004_items.sql
depends   1.2, 1.3
verify    migrations test:
            INSERT a second 'published' version for one item  → fails (C1)
            is_generated = true with status 'published'       → fails (§6 inv 3)
            a version with no reviewed_by but status 'approved' → fails
            UPDATE a version with status 'published'          → SUCCEEDS here
          test:int green
done      §6 invariant 4 is half true: C1 makes one published version per item
          impossible. The other half — immutability (C3) and the publish
          sign-off gate (C2) — is installed in 1.9 after review_record exists,
          so the fourth assertion above (a published UPDATE succeeding) is
          expected until 1.9 flips it to failing. Do not pull C3 forward to
          make 1.4 look complete; it would break 1.8's own inserts.
```

### 1.5 — evidence_link — done 2027-01-01

```text
does      evidence_link with the one-source-of-three CHECK and the level-1–4
          grade requirement
touches   packages/db/src/schema/evidence.ts, migrations/0005_evidence.sql
depends   1.4
verify    migrations test: a link with narration_id AND quran_reference_id →
          fails; a link with kind 'narration' and null narration_id → fails;
          a level 'l2_sahih_hadith' link with null grade_source_id → fails
          (§6 invariant 1); quote_snapshot null → fails
done      every claim in the app will be backed by a row that cannot be
          half-filled
```

### 1.6 — The four M:N join tables — done 2027-01-01

```text
does      item_situation, item_time_band, item_trait, item_event, each with both
          index directions
touches   packages/db/src/schema/joins.ts, migrations/0006_joins.sql
depends   1.4, 1.5
verify    `\d item_situation` shows PK (version_id, situation_id) AND index
          idx_is_situation (situation_id); repeat for all four. A migrations
          test asserts `EXISTS (SELECT 1 FROM pg_indexes WHERE
          tablename='item_trait' AND indexname='idx_it_trait')`.
done      multi-path reachability — the product — is indexed from both sides
```

### 1.7 — practice, practice_step, practice_evidence_link — done 2027-01-01

```text
does      A.6's practice tables with the §8 rules as CHECKs
touches   packages/db/src/schema/practice.ts, migrations/0007_practice.sql
depends   1.5
verify    migrations test: practice_level 'contextual' with null conditions →
          fails (§8 r3); 'fard' with null level_source_id → fails (§8 r2);
          is_product_recommendation with null derivation_note → fails;
          two steps with the same order_index → fails
done      the theological load-bearing field is machine-enforced
```

### 1.8 — Governance tables — done 2027-01-01

```text
does      review_record, errata_entry, release, release_errata
touches   packages/db/src/schema/governance.ts, migrations/0008_governance.sql,
          migrations/0010_release.sql
depends   1.4
verify    migrations test: two review_records same (version,stage,reviewer) →
          fails; errata row with a null note → fails; release row with
          size_bytes > 26214400 → fails (§39's 25 MB)
done      §22.1's process has a place to live. `reviewer` stays free text until
          D1 names humans (01_PRD §9); do NOT create a reviewer table or a user
          table to "prepare" for that.
```

### 1.9 — Constraint triggers — done 2027-01-01

```text
does      C2 and C4 as DEFERRABLE INITIALLY DEFERRED CONSTRAINT TRIGGERs, C3 as
          a plain BEFORE trigger, exactly as 05_Schema A.7.1 writes them
touches   packages/db/migrations/0009_triggers.sql
depends   1.4, 1.5, 1.7, 1.8
verify    the four A.7.3 cases, each as its own test, in this order:
          1. one transaction: version → evidence_link → practice with the link
             → COMMIT                                     succeeds
          2. one transaction: version → practice, no link → COMMIT  fails, and
             the version row is gone afterwards (query it — assert absence)
          3. UPDATE of a published version                fails at the statement
          4. publish without an approved final_signoff    fails at COMMIT
          Also assert the migration contains NO plain CREATE TRIGGER for
          trg_assert_publishable / trg_assert_practice_evidence (A.7.1's last
          paragraph): grep the SQL and expect zero matches.
done      05_Schema's first-bug trap is provably avoided. Do not add
          `SET CONSTRAINTS ALL IMMEDIATE` anywhere to make a test pass.
```

### 1.10 — Fixture content (not real corpus) — done 2027-01-01

```text
does      deterministic, obviously-fake fixtures covering every table, so Phases
          2–4 build against real shapes while D1–D4 stay open
touches   packages/db/test/fixtures/{licence,taxonomy,items,practices}.ts
depends   1.9
verify    npm run test:int seeds the fixtures into pglite and 46 fake
          content_item_versions are queryable; a grep of every fixture string
          asserts the marker `FIXTURE-` so real religious text can never be
          mistaken for a fixture, or vice versa
done      the build is unblocked without anyone inventing a single hadith.
          FIXTURE content is the ONLY content in the repo until §41 decisions
          land. Never write religious text to make a test pass.
```

### 1.11 — zod schemas mirroring the DDL — done 2027-01-02

```text
does      packages/schema exports one zod schema per 05_Schema entity and per
          the Part E bundle shape
touches   packages/schema/src/{evidence,content,taxonomy,context,bundle}.ts
depends   1.1..1.10
verify    `zod` schemas are `.strict()`; a test feeds each schema one valid
          fixture and three near-misses (missing grade_source, extra unknown
          key, practice_level 'sunnah' — the invalid abbreviation) and expects
          rejection of all three
done      one schema definition, three consumers (pipeline, server, client).
          `strictObject` matters: a typo'd key must fail the build rather than
          silently drop an evidence link (04_TRD §8.3).
```

### 1.12 — Seed the taxonomy and licence rows

```text
does      the real, non-religious taxonomy is authored from the spec: 8
          situations, 8 time bands (4 enabled), the trait list, the 3–4 periods
touches   content/taxonomy/{situations,time_bands,traits,periods}.yaml
depends   1.11
verify    npm run content:validate passes on all four files; content:check
          asserts situation count = 8, time_band count = 8, enabled = 4
          (01_PRD §7), and that no enabled band has priority > 8
done      the §3 axes exist for all 8 situations on day one, so shipping the
          other 4 later is content-only, not a code change
```

**Phase 1 exit:** the empty-but-correct database, its constraints proven by
tests, and a taxonomy. No religious content. Nothing user-facing yet.

---

## Phase 2 — Core Pipeline and Delivery

The "API" of this architecture is a build pipeline plus two static endpoints
(`04_TRD` §1, §6.1). Estimated 3–4 days.

### 2.1 — YAML loader

```text
does      content/**/*.yaml parses into typed objects via 1.11's schemas
touches   packages/pipeline/src/load-yaml.ts
depends   1.12
verify    npm run content:validate exits 0; deliberately break one file
          (remove `confirmed_by`) and confirm the error message names the file,
          the line and the zod path, then restore it
done      python3 is not involved (04_TRD §2: it has no yaml module)
```

### 2.2 — `pipeline:validate`

```text
does      every YAML file is schema-checked before the database sees it
touches   packages/pipeline/src/validate.ts, cli wiring
depends   2.1
verify    npm run content:validate; with the deliberate break from 2.1 it must
          exit non-zero and import must not run
done      the trust boundary of 04_TRD §8.3
```

### 2.3 — `pipeline:import`

```text
does      upsert the whole content tree into Postgres in ONE transaction, with
          pipeline-supplied deterministic uuids
touches   packages/db/src/{client,publish}.ts, packages/pipeline/src/import.ts
depends   2.2, 1.9
verify    npm run content:import twice → row counts identical (idempotent);
          kill it mid-way on a deliberate error and assert zero partial rows
          (the transaction rolled back); deterministic ids: the same slug yields
          the same uuid across two separate runs
done      05_Schema A.0's id rule holds; re-running never duplicates
```

### 2.4 — `pipeline:check` (invariants I1–I10)

```text
does      the ten build-failure invariants of 04_TRD §7, each its own module
touches   packages/pipeline/src/checks/{i1..i10}.ts, checks/index.ts
depends   2.3
verify    for each invariant there is one test that seeds a violating row and
          one that seeds a valid row; `npm run content:check` on the fixtures
          exits 0. I7's historical_only exclusion and I8's
          Level-1–5-without-evidence-card must both be proven to FAIL the build,
          not warn.
done      no rule in this architecture is enforced by a console.warn
```

### 2.5 — `pipeline:golden-text`

```text
does      each narration's rendered Arabic equals its stored source
          byte-for-byte
touches   packages/pipeline/src/golden-text.ts, tests/golden/*.txt
depends   2.3
verify    npm run content:golden-text exits 0 on fixtures; inject one
          variation-selector or drop one tatweel in a fixture string and confirm
          it fails, then revert
done      §39's cheapest defence, and the test that would have caught the
          replacement boxes in figure_14 / figure_18
```

### 2.6 — `pipeline:contrast`

```text
does      recompute every WCAG ratio in 03_UI_Spec §9 (both the light table and
          the dark table) and fail below AA for body text, below 3:1 for the
          rules and borders §9 names as meaning-carrying
touches   scripts/contrast.test.ts (or pipeline equivalent)
depends   0.3
verify    the known measured values reproduce — including #B48C2C = 3.12 against
          --surface, which must be reported as an accent-only failure and NOT
          "fixed" by changing the hex; the test asserts gold is never used for
          text and --gold-700 is
          the test additionally asserts, from 03_UI_Spec §3's hexes and fails the
          build if any is violated: dark --teal-500 is #2AA0A0 (not #14888A,
          3.99 with --ink-inverse), no --navy-500 in the dark block (1.00 against
          dark --surface), dark --gold-700 exists (light #8A671A on dark
          --gold-050 is 2.96), and L6's left rule is --ink-muted (not
          --border-strong, 2.11 / 1.95)
done      03_UI_Spec §9's rules are executable, and the spec's own measured
          numbers are pinned against drift — including the four dark values that
          review corrected
```

### 2.7 — Deterministic bundle builder

```text
does      emit content-bundle.json in exactly 05_Schema Part E's shape
touches   packages/db/src/bundle.ts, packages/pipeline/src/bundle.ts
depends   2.4, 2.5
verify    npm run content:bundle writes the file; a test asserts every E1–E4
          rule: counts match array lengths, every Level 1–5 string has a
          resolvable evidence id, quoteAr matches the narration row byte-for-byte,
          sha256 equals the value recorded in the release table
done      one document, one hash. Two consecutive builds produce byte-identical
          output — assert that; it catches nondeterministic key ordering.
```

### 2.8 — Server: `GET /v1/releases/latest`

```text
does      the endpoint and its exact response shape from 04_TRD §6.1
touches   apps/server/src/{index.ts,rules/release.ts}
depends   2.7
verify    with the server running, curl -s localhost:PORT/v1/releases/latest |
          jq 'keys' returns exactly the 9 documented keys; response has
          cache-control: no-store; there is no Authorization header involved
done      anonymous, read-only, one file of state
```

### 2.9 — Server: `GET /v1/errata`

```text
does      the second endpoint, from release_errata
touches   apps/server/src/rules/errata.ts
depends   2.8
verify    curl returns { items: [ … ] } for a fixture errata row, with
          cache-control: public, max-age=300, must-revalidate;
          DELETE /v1/errata returns 404 or 405 — assert 405, since a matched
          route with a wrong method must not look like a missing route
done      §22.2's retraction propagation has a channel
```

### 2.10 — Static serving + headers

```text
does      serve the built client and the bundle with 04_TRD §8.4's headers
touches   apps/server/src/rules/static.ts
depends   2.9
verify    curl -I on / and on /bundle/v1.json shows CSP, HSTS, nosniff,
          no-referrer and the Permissions-Policy with geolocation=(),
          accelerometer=(), gyroscope=() present
done      the privacy posture of §10 and §29 is a response header, not a promise
```

**Phase 2 exit:** `npm run content:bundle && npm run build && npm start` serves a
hashed bundle over HTTPS-shaped headers with fixtures, and every invariant that
can break the product breaks the **build**.

---

## Phase 3 — UI Integration

Client first against the fixture bundle; no screen ships before the one before it
works. Estimated 6–9 days across both owners (design/system and screens split
naturally).

### 3.1 — Design tokens as CSS

```text
does      every colour, type, spacing, radius and elevation token from
          03_UI_Spec §2, §3, §6 as custom properties, light and dark
touches   apps/web/src/styles/{tailwind.css,tokens.css,dark.css,type.css,rtl.css},
          apps/web/vite.config.ts (the @tailwindcss/vite plugin)
depends   0.2
verify    a test parses the token tables in `03_UI_Spec` §2 and §3 and does a
          TWO-WAY check against the token files together (light from tokens.css,
          dark from dark.css; the split between those two files is a layout choice,
          but §2's hexes must be found somewhere in styles/ and §3's somewhere
          else is not allowed to become a third source): every declared hex appears
          verbatim
          (light #F2F5F4, #FFFFFF, #0C1C34, #5C6C74, #0C6C6C, #B48C2C, #8A671A,
          #DCECE4, #EDF5F2, #F7EFDC, #14344C, #D5DCDA, #AAB5B2, #A32B1E,
          #FBEAE7, #1F6B4A; dark #0C1420, #16283A, #E8EDEB, #7FB3AE and the rest
          of `03_UI_Spec` §3 — and specifically dark #2AA0A0, which replaces the
          3.99-ratio #14888A, plus the dark --gold-700 and --toast entries §3 now
          defines), and every hex in styles/*.css appears in
          `03_UI_Spec` §2/§3. Then grep apps/web/src for a
          `#` hex literal outside styles/ → zero hits, AND grep for Tailwind
          arbitrary colour values `-\[[^\]]*#`, `-\[[^\]]*hsl(`, `-\[[^\]]*rgb(`
          → zero hits (04_TRD §7 I11). @theme in tailwind.css must reference the
          custom properties, not restate them: a second list of hexes is the same
          defect in a new file.
done      the palette is one directory. No component may write a hex literal, and
          Tailwind's escape hatch does not bypass that.
```

### 3.2 — Arabic font + the ﷺ glyph gate

```text
does      subsetted Naskh woff2 loaded with font-display swap, plus the build-time
          cmap check and the defined text fallback for ﷺ (U+FDFA)
touches   apps/web/public/fonts/, vite font plugin config,
          apps/web/src/components/ArabicText.tsx, scripts/glyph-check.ts
depends   3.1
verify    npm run build runs scripts/glyph-check and FAILS if U+FDFA is absent
          from the subset; ArabicText renders at 22px/2.05 line-height per
          03_UI_Spec §5; a snapshot test asserts the fallback string is used when
          the glyph is reported unavailable
done      03_UI_Spec §5's tofu rule and §39's script requirement. This is task
          3.2 rather than later because every content component depends on it.
```

### 3.3 — Vite + React Router shell with all 16 routes

```text
does      the route table of 02_AppFlow §1, each route pointing at a placeholder
          screen file with the right name
touches   apps/web/src/{main.tsx,App.tsx,routes.tsx,screens/*.tsx}
depends   3.1
verify    a test walks the 16 ids and asserts the path matches the table exactly
          (/settings/city, /item/:itemId/evidence/:evidenceId, …); bottom nav
          shows exactly 4 tabs and Settings is NOT one of them
done      the surface is fixed and enumerable. No route may be added later
          without editing 02_AppFlow first.
```

### 3.4 — IndexedDB layer and the staging-swap

```text
does      Part B's stores, one-transaction bundle write, meta pointer flip
touches   apps/web/src/db/schema.ts, apps/web/src/lib/idb.ts, lib/bundle-loader.ts
depends   3.3
verify    test: a simulated failure mid-write leaves the PREVIOUS bundle fully
          readable and meta.activeBundleVersion unchanged; data_erased deletes
          the database (test that all 12 stores are gone); reading items never
          returns a mutated object
done      offline install works or nothing else matters (04_TRD §5.6)
```

### 3.5 — Bundle fetch, hash verification, errata poll

```text
does      react-query hooks for /v1/releases/latest and /v1/errata implementing
          02_AppFlow §2's BOOT/FETCHING/READY/ERROR_FATAL transitions
touches   apps/web/src/lib/{api,release}.ts, App-level provider
depends   3.4, 2.8, 2.9
verify    tests with the fetch mocked: content_hash mismatch → the old bundle is
          still served and the failed-update toast shows; schemaVersion unknown
          → ERROR_FATAL with the update copy; a retracted slug disappears from
          retrieval within one poll; offline first run → ERROR_FATAL with retry,
          not a blank screen
done      §22.2's propagation path, proven with a mocked 500 before Phase 4.
          Not a zustand job — react-query already models BOOT/FETCHING/READY/
          ERROR_FATAL; a store mirroring it here is the second source of truth
          04_TRD §3.1 admits zustand only to avoid.
```

### 3.6 — Context engine + prayer times + Hijri

```text
does      lib/context-engine.ts (pure), lib/prayer-times.ts (adhan), lib/hijri.ts
          (Intl) per 04_TRD §5.1 and §5.4
touches   those three files + tests
depends   3.3
verify    property test: 400 random (date, tz, city) triples give the same
          ContextVector twice. Snapshot the 8 bands. Assert 2026-10-31 in
          Asia/Dhaka yields 20 Jumada I 1448 (the value measured in 04_TRD §5.4);
          assert zero network calls on this path (no fetch mock is installed and
          the test fails if one is attempted).
done      §39's "computed on device, no round-trip" and no location permission
          requested anywhere (grep: no navigator.geolocation in src)
```

### 3.7 — Retrieval + deterministic daily selection

```text
does      lib/selection.ts implementing 02_AppFlow §5's seed/window exactly
touches   lib/{search,selection}.ts + tests
depends   3.4, 3.6
verify    same bundleVersion + same localDate → same itemId across 200 runs;
          same date + different bundleVersion → may differ; midnight local
          changes it; shownHistory never exceeds 14 entries; a candidate set
          containing only historical_only items falls back and records the
          content gap rather than showing nothing (02_AppFlow §5). Assert the
          selection function's signature accepts NO behavioural input — a test
          that passes a practice_log into it must not compile.
done      the V1 experiment is measurable only if this is fixed; V2
          personalization is a different task, not an edit to this one.
          zustand's one legitimate job: state/selection.ts holds the window in
          memory for rendering. The durable copy stays in the 05_Schema Part B
          store — no zustand persist middleware (04_TRD §3.1), and I12 keeps
          content rows out of the store entirely.
```

### 3.8 — Evidence Card + Block primitives

```text
does      EvidenceCard, Block, Chip, Badge, Sheet, Toast per 03_UI_Spec §7 and
          the level-6 dashed-border rule of `03_UI_Spec` §4
touches   apps/web/src/components/*
depends   3.2
verify    a component test renders all six evidence levels and asserts L6 is
          distinguishable in greyscale (border style + label text, not colour
          alone — 03_UI_Spec §9); a test asserts no Level 1–5 block can render
          without an evidence id (undefined id → the ErrorState, never a silent
          omission)
done      the product's central promise is one component. Build it before the
          screens that use it.
```

### 3.9 — S01 Home

```text
does      the four blocks of §4.1 and 02_AppFlow §3, in order, with band-driven
          NOW content
touches   screens/Home.tsx
depends   3.7, 3.8
verify    RTL snapshot + LTR snapshot; skeleton shows <300ms and the test asserts
          no spinner component exists on this screen (02_AppFlow §15);
          RECOMPUTE_NOW does not remount Home or scroll-jump (test asserts the
          same node identity); a corpus with zero items for the current band
          shows the empty state, not a crash
done      the screen the hypothesis is measured on
```

### 3.10 — S02 Item detail

```text
does      Know → Understand → Live with evidence cards inline, the practice block
          and the contextual conditions shown beside the practice
touches   screens/Item.tsx
depends   3.9
verify    all three layers render from one fixture item; contextual practice shows
          its `conditions` WITHOUT a tap (§8 rule 3); historical_only item shows
          understanding and offers no "log it" affordance (§8 rule 4); a Level 6
          block shows "Our recommendation"
done      §14's template is visible and the two §8 rules are UI-true
```

### 3.11 — S03 Evidence Card route + sheet

```text
does      the overlay route, dismiss by swipe/back, screen-reader labelled
touches   screens/Evidence.tsx, components/Sheet wiring
depends   3.10
verify    deep link /item/x/evidence/y renders standalone; back returns to the
          item with scroll preserved; an axe check passes on the sheet
          (role=dialog, focus trap, aria-modal); attribution text from licence
          rows renders when licence_status is cleared_with_attribution
done      §7's card and §37's attribution obligation
```

### 3.12 — S04/S05 Situations

```text
does      the picker for 8 situations (4 with content, 4 showing the honest empty
          state) and the results list
touches   screens/{Situations,Situation}.tsx
depends   3.7, 3.10
verify    all 8 chips render from taxonomy (not from a code list); an
          empty-content situation shows the "not yet authored" state and does NOT
          show items belonging to another situation; results ordering equals
          item_situation.weight then slug (05_Schema C.1)
done      the picker never guesses (Product Principle 6)
```

### 3.13 — S06/S07 Timeline + event detail

```text
does      16 milestones grouped by period, with date_confidence chips rendered
          per 02_AppFlow §8
touches   screens/{Timeline,Event}.tsx
depends   3.7, 1.12 (the period/event fixtures)
verify    orderIndex ordering; a 'disputed' event shows "date disputed by
          historians" visibly, not as a tooltip; an 'unknown' event shows "date
          not established" and never a fabricated year; no approximate date is
          converted to a precise Gregorian one (assert on a fixture)
done      §12's honesty about the historical record
```

### 3.14 — S08 Search

```text
does      exact + tag-filter search over the local index (02_AppFlow §9)
touches   screens/Search.tsx, lib/search.ts
depends   3.7
verify    zero results for a nonsense query shows the empty state and records
          search_performed with result_count 0 (feeds the <10% metric of
          01_PRD §6); no LIKE against user input reaches any server (there are no
          server queries — assert no fetch during the test); diacritic-insensitive
          matching for Arabic queries
done      structured search only; semantic search is V3 (§30)
```

### 3.15 — S09 Practice log / week

```text
does      commit, mark practiced, undo, week cells, plain-text counts, user-typed
          labels
touches   screens/Today.tsx, lib/analytics.ts
depends   3.10, 3.4
verify    marking writes practice_log with a LOCAL date string, never a UTC day
          (B5); counts render as "Practices logged this week: 3" / "Days
          engaged: 4"; a test asserts NO component renders a percentage, ring,
          streak or adjective (grep the screen's source for them); user_labels
          stores the user's own words; data_corrupt offers reset and never
          silently zeroes; practice_committed / practice_marked /
          practice_unmarked fire locally with the documented fields
done      §28's hard prohibitions are enforced by the test suite
```

### 3.16 — S10–S14 Settings, city, notifications, privacy, sources

```text
does      the four settings screens + About/sources, with the "Use my location"
          button deliberately ABSENT
touches   screens/{Settings,City,Notifications,Privacy,Sources}.tsx
depends   3.6, 3.15
verify    city is typed and chosen from the bundled list, and a test asserts no
          call to navigator.geolocation exists in the whole app; notification
          settings cap at 3/day with the §29 fatigue budget enforced in code;
          privacy screen states §35's class A/B/C in plain language and names the
          placeholders that §41.5 leaves OPEN; sources screen lists every
          grade_source and licence row with its status
done      the promise the user can audit
```

### 3.17 — S15 Onboarding and S16 not-found

```text
does      first-run city + "what this is", and the stale/deep-link fallback
touches   screens/{Onboarding,NotFound}.tsx, App-level BOOT wiring
depends   3.5, 3.16
verify    a fresh install with no city lands on Onboarding and Home works
          immediately after without a reload; /item/does-not-exist renders S16
          with a route back to Today (02_AppFlow §15's matrix); "user erases
          data" returns to Onboarding
done      the first 60 seconds of the cohort that answers the hypothesis
```

### 3.18 — PWA, service worker and offline manifest

```text
does      manifest, icons, and the SW strategies of 04_TRD §6.3
touches   apps/web/public/, vite-plugin-pwa config
depends   3.17
verify    build, serve, hard-kill the network, reload — Home, Item, Situations,
          Timeline, Search all render from IndexedDB; assert
          /v1/releases/latest is NOT answered from cache (test the SW route
          matching directly); fonts come from cache so Arabic never regresses to
          a system fallback offline
done      §30's offline bundle requirement, proven in a browser rather than in
          prose. A manual device pass is still required in Phase 4.
```

### 3.19 — RTL layout

```text
does      full right-to-left per 03_UI_Spec §8 using logical properties
touches   styles/rtl.css, dir switching, every screen from 3.9–3.17
depends   3.9..3.18
verify    grep for `margin-left|margin-right|padding-left|padding-right|left:|
          right:` in src → zero hits (logical properties only); dir=rtl snapshot
          for all 16 routes; numerals are not mirrored; the bottom-nav order and
          the back affordance flip correctly; nothing that should stay
          left-aligned (Arabic quotation inside an English item) moves wrongly
done      §39 requires RTL from Phase 1 of the build, not as a later skin
```

**Phase 3 exit:** a person can install it, get a city, see a band-appropriate
item, open the evidence card, log the practice, browse the timeline and search —
fully offline, in both directions, on fixtures.

---

## Phase 4 — Edge Cases, Hardening and Release Gates

Estimated 3–4 days. This phase also contains the tasks that make the real corpus
safe to drop in.

### 4.1 — The empty/tiny-corpus matrix

```text
does      every screen behaves when its slice of the corpus is empty
touches   screens/*.tsx, lib/*
depends   3.19
verify    run all 16 routes against a bundle with 0 items, 1 item, and 14 items
          in one band (which stresses the rolling window of 02_AppFlow §5); no
          route shows an unhandled error, a blank region, or `undefined`
done      46 items is small; the fallbacks must be built while it is small
```

### 4.2 — Error and offline matrix

```text
does      02_AppFlow §15's rows are each reproduced deliberately
touches   lib/error.ts, screens/*
depends   4.1
verify    for each row: force the condition (throttled network via devtools
          protocol in the e2e harness, corrupt hash, 500 from the release
          endpoint, unknown schemaVersion, retracted slug, item id unknown),
          assert the exact state + the copy + the recovery affordance
done      a checklist, not a hope
```

### 4.3 — Time and calendar edge cases

```text
does      band computation survives the days where prayer times do the strange
          things they do
touches   lib/{context-engine,prayer-times}.ts
depends   3.6
verify    property tests over: 2026-06-21 (longest night, high latitude), the
          Gregorian year boundary, a hijri month boundary, a 30-day month,
          device timezone changes mid-day, DST transitions in 4 zones,
          midnight exactly on a band boundary, and a city whose IANA zone differs
          from the device zone (04_TRD §5.4)
done      none of these can be discovered by a dev in Dhaka in October
```

### 4.4 — Script and glyph edge cases

```text
does      the golden-text test from 2.5 runs against the CLIENT renderer too, and
          the ﷺ fallback path is exercised end to end
touches   tests/e2e/golden-text.spec.ts, components/ArabicText.tsx
depends   3.2, 3.8
verify    render every fixture quotation in the browser at body size, screenshot
          it, and assert zero U+FFFD and zero missing-glyph boxes in the capture;
          force the unavailable-glyph path and assert the defined text fallback
          appears instead of a box
done      the measured defect that produced the tofu in figure_14 / figure_18 is
          closed in the product, not only in the pipeline
```

### 4.5 — Accessibility pass

```text
does      03_UI_Spec §9's rules are each verified, not assumed
touches   styles, components, aria wiring on every screen
depends   3.19
verify    axe-core over all 16 routes reports zero critical/serious; keyboard-only
          traversal reaches every action; every evidence card has a text label
          that carries the level WITHOUT relying on colour; contrast checks pass
          at the largest dynamic type size; focus rings visible in both themes;
          a screen reader announces the L6 dashed-border item as a recommendation
done      proposal §39 + `03_UI_Spec` §9; and the accessibility tree is the only thing standing between
          this product and unintentional misguidance
```

### 4.6 — Performance budgets

```text
does      04_TRD §5.7's numbers are measured and CI-enforced
touches   vite config, bundle audit script, ci.yml
depends   3.18
verify    npm run content:audit fails the job when the home-route JS exceeds
          180 KB gzipped (the 200 KB hard fail from `04_TRD` §5.7), the bundle exceeds
          25 MB, or cold start to interactive Home exceeds 2 s on a throttled
          profile; assert no spinner in the app can outlive 300 ms
done      budgets are only real if a build can fail on them
```

### 4.7 — Security review tasks

```text
does      04_TRD §8's constraints each get an automated guard
touches   eslint rules, a CI grep, csp config, dependency audit
depends   3.18
verify    a deliberate violation of each is caught and then reverted:
          process.env in apps/web/src → lint error; a fetch to any origin other
          than the app's own → lint error; a committed .env → the pre-existing
          .gitignore keeps it untracked AND the CI grep fails; a CSP report-only
          run against the real app produces zero violations
done      S1–S7 of §8.5 are code, not policy
```

### 4.8 — Retraction end-to-end

```text
does      a retracted item leaves the app within one poll
touches   lib/release.ts, retrieval, screens
depends   3.5, 4.2
verify    add an errata 'retracted' row, rebuild, and assert the item is gone from
          Home, Situations, Timeline, Search and the daily candidate set; a
          user's existing practice_log entry for it is NOT deleted (their history
          stays) but the item link shows the retraction note; a deep link to it
          renders S16 with the note
done      §22.2 and 04_TRD S5 — the one religious-safety path most likely to be
          half-implemented
```

### 4.9 — Device verification (manual, mandatory)

```text
does      a human opens the app on real hardware and screenshots it
touches   docs/verification/ (captures + notes)
depends   4.5
verify    iPhone Safari (standalone + in-browser), Android Chrome, desktop
          Firefox, and offline in all three; each checked in LTR and RTL, light
          and dark. The output is a screenshot set, not a claim.
done      five real defects shipped past every static gate in this project's
          earlier rounds. Type checks prove correctness, not rightness. Any
          unverified item is listed as unverified — never reported as passing.
```

### 4.10 — Real content ingestion

```text
does      the 46 fixture items are replaced by authored content, in batches
touches   content/items/**, content/hadith/**, content/quran/**, content/seerah/**
depends   4.8, and BLOCKED BY D1–D4 (01_PRD §9, 04_TRD §9)
verify    after each batch: npm run content:validate && content:check &&
          content:golden-text all pass with ZERO `FIXTURE-` strings left in the
          tree; a human reviewer signs off every published item, which C2
          enforces at the database, so an unsigned batch simply cannot bundle
done      this task cannot be completed by an agent. Content authoring, grading
          and sign-off are the named humans' work (§41.1, §41.2, §41.6). If you
          are an agent and reach 4.10 without those decisions resolved, STOP and
          report — do not write religious text.
```

### 4.11 — Release cut and measurement wiring

```text
does      a versioned release with the §32 metrics instrumented from the first
          beta build
touches   release row, analytics events, docs/verification/
depends   4.10
verify    the 4-of-7 hypothesis is computable from a device export alone, using
          entry_point to attribute each logged practice to its source
          (02_AppFlow §16) — prove it by simulating 7 local days of events and
          producing the ratio; no server-side aggregation exists to compute it
done      the instrument is verified BEFORE the beta, because a metric nobody can
          read is how §41.8's "decoration" outcome happens
```

**Phase 4 exit / V1 release gate** — all of:

```text
□ Phase 0–3 exits all still green on CI
□ 4.1, 4.2, 4.3, 4.4, 4.6, 4.7, 4.8 all pass with zero skipped assertions
□ 4.5 reports zero critical/serious axe findings on all 16 routes
□ 4.9 has screenshots for every listed device; anything untested is named
□ 4.10: 46 authored items, every one with an approved final_signoff row
□ §30's acceptance thresholds evaluated, and §41.8's owner has signed the release
□ no FIXTURE- string anywhere in the tree or in any built bundle
□ no AI, no account, no location permission, no analytics egress — grep-verified
```

---

## Deliberately absent from this plan

These are not forgotten; they are outside V1 and adding them is scope drift
against §30:

```text
auth / accounts / sync / RLS        V2 — 05_Schema Part F locks the shape.
                                     Supabase hosting the corpus (0.8) does NOT
                                     make this available: its Auth, Storage,
                                     Realtime and REST are switched off, and
                                     turning one on is the V2 decision above, not
                                     a dashboard toggle an agent may use to
                                     "unblock" a task
Ask the Seerah, any AI surface       V3 — §38's gates exist before it starts
embeddings, pgvector, retrieval      V3
personalization, recommendation      V2 — and 3.7 must not be edited for it
native iOS / Android shells          not buildable here (04_TRD §1); V2+ decision
scholar portal tooling               V2 — the PROCESS is here (1.8), the portal
                                     is not
streaks, badges, share cards, social not planned (§28, non-goal 13/22)
semantic search                      V3
other languages                      V2+ — the i18n baseline is here (3.19, 3.2)
```

## Status Log

Append one line per completed task, in the same commit as the code. Newest at
the bottom. `verify` means the task's `verify` command was actually run and its
output matched.

```text
date         task   state   who      verify output / notes
2026-10-31   —      plan    Zahid    context architecture 01–06 written; no code yet
2027-01-01   0.1    done    Buffy    fresh env -i shell: bash scripts/check-env.sh → "node v24.21.0 ok / npm 11.19.0 ok / psql 15.7 ok", exit 0; :6543 DATABASE_URL refused, exit 1
2027-01-01   0.2    done    Buffy    npm ci exit 0; npm run typecheck --workspaces --if-present → 5 workspaces, zero errors
2027-01-01   0.3    done    Buffy    npm run lists all 20 scripts; every content:* and db:seed → exit 1 "no migrations yet" (cli stub), no "script not found"
2027-01-01   0.4    done    Buffy    bash scripts/dev-cluster.sh → export DATABASE_URL=…:55432/seerah_authoring; psql "$DATABASE_URL" -c "select 1" → 1 row; dev-cluster-down.sh → /tmp/lseerah-db removed
2027-01-01   0.5    done    Buffy    temp probes (deleted after): fetch in screens, process.env in web, indexedDB in components, dangerouslySetInnerHTML → 4 errors, one per rule; npm run lint clean exit 0; eslint deps added to 04_TRD §3.4
2027-01-01   0.7    done    Buffy    17 links rewritten to ../docs/figures/ (all 17 targets exist); uniq -d empty; proposal/figures/ deleted; proposal §34 prose tree left as written (04_TRD §4 reconciliation note 1 rules)
2027-01-01   0.8    blocked(owner creates the Supabase project and DB password; no Docker, no supabase CLI — 06_Plan 0.8)    Buffy    not started
2027-01-01   0.6    doing   Buffy    run 53156781965 on b538d2f: install, typecheck, lint, unit tests = success; bundle size report step = success; pipeline:validate = failure (0.3 stub "no migrations yet"); later stages skipped → job red until 2.2, so 0.6 stays doing
2027-01-01   1.1    done    Buffy    0000_enums.sql applied to the 0.4 cluster: psql select typname, enum_range(null::practice_level) from pg_type where typtype='e' → 9 rows (one per §A.1 type), practice_level = 8 §8 values in order; tests/integration/enums.test.ts on pglite → 2 passed (9 types, 8 values); npm run typecheck, lint exit 0; drizzle-orm 0.45.4 in packages/db, @electric-sql/pglite 0.5.13 at root (both already in 04_TRD §3.2)
2027-01-01   1.2    done    Buffy    0001_licence.sql + 0002_sources.sql on pglite: tests/integration/sources.test.ts → 9 tests passed (valid rows accepted; no grade_source_id, scholars_differ without notes, cleared licence with null holder, redistribution on unverified, level_ceiling outside l2/l3, duplicate collection+book+number incl. null book_number, surah 115 / ayah 0 all rejected); npm run typecheck, lint exit 0
2027-01-01   1.3    done    Buffy    0003_taxonomy.sql on pglite: tests/integration/taxonomy.test.ts → 8 tests passed (event 'exact' with no date rejected, ninth time_band.position rejected, priority 9 / hijri_month 13 / hijri_day 31 / duplicate order_index rejected; migrations contain no parent_id and no REFERENCES situation); npm run typecheck, lint exit 0
2027-01-01   1.4    done    Buffy    0004_items.sql on pglite: tests/integration/items.test.ts → 10 tests passed (valid item+version accepted; second 'published' version rejected by C1; is_generated 'published' rejected, is_generated draft accepted; 'approved' with null reviewed_by and reviewed_at rejected; version_number 0 and unknown kind rejected; UPDATE of a published version still SUCCEEDS as 1.4 expects); npm run typecheck, lint exit 0
2027-01-01   1.5    done    Buffy    0005_evidence.sql on pglite: tests/integration/evidence.test.ts → 8 tests passed (valid narration and quran links accepted; narration_id + quran_reference_id rejected; kind narration with null narration_id rejected; kind quran with null quran_reference_id rejected; l2 link with null grade_source_id rejected; l6_product without grade accepted; null quote_snapshot rejected; same source twice on one version rejected); npm run typecheck, lint exit 0
2027-01-01   1.6    done    Buffy    0006_joins.sql on pglite: tests/integration/joins.test.ts → 7 tests passed (one link accepted in each join table; pg_index for each shows PK (version_id, axis_id); pg_indexes shows idx_is_situation / idx_itb_band / idx_it_trait / idx_ie_event; duplicate link and weight 0 / 11 rejected); 1.3 grep check narrowed to 0003_taxonomy.sql since 0006 legitimately references situation; npm run typecheck, lint exit 0
2027-01-01   1.7    done    Buffy    0007_practice.sql on pglite: tests/integration/practice.test.ts → 9 tests passed (valid practice+step accepted; contextual with null/empty conditions rejected, with conditions accepted; 'fard' with null level_source_id rejected, historical_only accepted; product recommendation without derivation_note rejected; duplicate step order_index, duplicate practice order_index on a version, step order_index 0 and unknown effort rejected); npm run typecheck, lint exit 0
2027-01-01   1.8    done    Buffy    0008_governance.sql + 0010_release.sql on pglite: tests/integration/governance.test.ts → 8 tests passed (review_record, errata_entry, release, release_errata accepted; duplicate (version, stage, reviewer) rejected; unknown reviewer_role rejected; errata with null note rejected; duplicate errata (slug, version, action) rejected; size_bytes 26214401 and 0 rejected, 26214400 accepted; unknown status and duplicate bundle_version rejected); npm run typecheck, lint exit 0
2027-01-01   1.9    done    Buffy    0009_triggers.sql on pglite: tests/integration/triggers.test.ts → 6 tests passed (A.7.3 case 1 transaction version→link→practice→COMMIT succeeds; case 2 no link fails at COMMIT and the version row is gone; case 3 UPDATE and DELETE of a published version fail at the statement; case 4 publish without approved final_signoff fails at COMMIT, rejected signoff also fails; migration has 2 CONSTRAINT TRIGGERs and no plain trigger for them). DEVIATION: fn_block_mutation returned OLD for BEFORE UPDATE, which silently discards every draft UPDATE; now returns NEW for UPDATE and OLD for DELETE, recorded in 05_Schema A.7. All 11 migrations apply on the 0.4 cluster (26 tables, 3 triggers). tests/integration/items.test.ts updated for C2/C3; npm run typecheck, lint exit 0
2027-01-01   0.6    doing   Buffy    ci.yml: integration test against pglite moved above the pipeline stages, so the Phase 1 migration tests run while pipeline:validate still fails at the 0.3 stub; pipeline stages keep the 04_TRD §7 order
2027-01-01   1.10   done    Buffy    packages/db/test/fixtures/{licence,taxonomy,items,practices}.ts + index.ts + tests/integration/fixtures.test.ts; npm run test:int → 10 files, 69 tests passed (10 files) including 2 new fixture tests: 46 content_item_versions queryable, every Part A table non-empty; packages/db typecheck exit 0; lint exit 0
2027-01-02   1.11   done    Buffy    packages/schema/src/{taxonomy,evidence,content,context,bundle}.ts + index.ts; zod 4.6.7 added to @seerah/schema (04_TRD §3.2) with exports . → src/index.ts; tests/unit/schema.test.ts → 67 tests passed: every schema accepts its valid fixture and rejects an unknown key, plus missing grade_source, practice_level 'sunnah' and the DDL refinements; @seerah/schema typecheck exit 0; lint exit 0
```

States: `todo` · `doing` · `done` · `blocked(<reason>)` · `skipped(NOT ALLOWED)`
— a blocked task records which `01_PRD` §9 dependency or `04_TRD` §9 open decision
blocks it, by number.
