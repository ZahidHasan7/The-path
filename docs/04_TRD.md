# 04 — Technical Requirements Document (TRD)

Project: **Live the Seerah ﷺ**
Doc revision: 2026-10-31
Status: **Locked.** Every version below was read from the npm registry on
2026-10-31 and every machine fact was measured on the development machine
described in `04_TRD` §2. Do not upgrade a dependency because a newer version exists;
upgrade by editing this file first, then the lockfile.

This document is the only place where technology choices are made. `02_AppFlow.md`
and `03_UI_Spec.md` assume it; `05_Schema.md` implements its storage decisions.

> **Reference notation.** A bare `§N` is a section of
> [`proposal/Live_the_Seerah_Product_Design_Proposal.md`](../proposal/Live_the_Seerah_Product_Design_Proposal.md).
> A section of another file in `docs/` is always written with its file name
> (`02_AppFlow` §5, `04_TRD` §7, `05_Schema` A.7, `06_Plan` 3.12).


---

## 1. Architectural Thesis

Three facts determine the entire stack:

```text
1. V1 ships no generative AI. (§30 puts Ask the Seerah in V3.) Therefore V1 needs
   no inference runtime, no vector store, no embeddings, no model keys.
2. V1 requires no account. (§30: "sign-in is optional and only needed for sync";
   sync is V2.) Therefore V1 needs no auth server, no session store, no RLS.
3. V1 must be fully usable offline after first install. (§30 offline content
   bundle; §39 offline + cold start < 2 s.) Therefore content cannot be fetched
   per screen.
```

Consequence — the product is **a static client plus a build-time content
pipeline**, not a CRUD API:

```text
AUTHORING PLANE (git + Postgres, offline-capable, no UI needed in V1)
  content/**/*.yaml  →  zod validation  →  Postgres (authoritative store)
                                              │
                                              ▼  `bundle` command
BUILD PLANE                                  content-bundle.json (+ version,
                                              hash, item count, errata list)
                                              │
                                              ▼  deploy
DELIVERY PLANE   static client (PWA)  +  2 read-only JSON endpoints
                                              │
                                              ▼
USER PLANE       client loads bundle once into IndexedDB; every screen reads
                 IndexedDB; the network is used only to check for a newer
                 bundle and to pull errata.
```

**The single most important rule in this document:** no screen in V1 fetches
content from the network. Content arrives as a versioned bundle. If an
implementation needs a per-item API endpoint to render a screen, the
architecture has been abandoned and the offline requirement is already failed —
stop and raise it instead of adding the endpoint.

### Why web-first, not native

Measured on this machine (2026-10-31):

```text
Xcode            not installed (Command Line Tools only) → no iOS build, no
                 simulator, no App Store submission possible from here
java on PATH     absent → an Android build needs the JDK 17 that Gradle
                 downloads, and AGP rejects JDK 25 (GeneratePrefabPackages fails)
Docker           absent → no compose-based Postgres; the local standalone
                 Postgres at /Users/apple/postgresql/bin is the only database
gh CLI           absent → GitHub Actions cannot be created from the CLI
```

A PWA is therefore not a stylistic preference, it is the only target this team
can build, run, test and deploy from the available hardware. It also satisfies
§39 better than a native shell would for a 46-item corpus. Expo/React Native and
EAS were evaluated in the earlier planning phase and are recorded in
`proposal/` §31 as a V2+ decision — **not** a V1 one. Building the client as
React DOM keeps a future React Native migration possible for the presentation
layer while the design tokens, schema and bundle format stay identical.

---

## 2. Development Machine Facts

Anything an agent tries that contradicts this table has been tried and measured
already.

```text
OS                 macOS 25.6.0, arm64
Shell              /bin/zsh  (not bash — see `04_TRD` §8.6)
Node               v24.21.0 via nvm. NOT on the default PATH.
                   Prefix every Node command with:
                   export PATH="$HOME/.nvm/versions/node/v24.21.0/bin:$PATH"
                   (nvm's default alias is 20; the v24.18.0 named in some tool
                   headers does not exist on disk — only v20.20.2 and v24.21.0)
npm                11.19.0
Postgres           15.7, standalone binaries in /Users/apple/postgresql/bin
                   (initdb, psql, pg_ctl, createdb). Nothing listens on 5432
                   by default; the dev cluster must be started explicitly.
Go                 1.26.7 at /Users/apple/go/bin/go. Prints a benign warning
                   "both GOPATH and GOROOT are the same directory". Not used
                   by this project; kept here so nobody "discovers" it as an
                   alternative backend mid-task.
jq                 /usr/bin/jq present
python3            present, but NO yaml module and NO PIL — do not write a
                   Python YAML validator; parse YAML with Node
                   (`yaml` is not in the locked list; use the `js-yaml` inside
                   an existing node_modules, or add it to §3 by editing this doc)
ImageMagick        absent; PNG inspection goes through `pngjs` in node_modules
Docker / Xcode / java / gh   absent (`04_TRD` §1)
Container runtimes  docker, podman, colima — all absent (re-measured 2026-10-31).
                   This is why `supabase start` is not a dev story here: the
                   local Supabase stack is Docker-only. §3.7 works around it.
supabase CLI        absent (2026-10-31). No Homebrew on this box and the
                   permission classifier blocks `curl | sh` installers, so
                   installing it is the owner's own terminal action, not a task
                   an agent can complete. Provisioning is therefore done in the
                   dashboard and measured over psql (06_Plan 0.8).
git                2.50.1; HTTPS push to GitHub works from this machine without
                   a prompt; SSH fails (Permission denied (publickey)) → always
                   use the https remote
Timezone of machine   Asia/Dhaka (relevant to §5.4; never assume UTC-local == dev box)
```

---

## 3. Locked Tech Stack

### 3.1 Client

| Package | Exact version | Purpose | Why this and not the alternative |
|---|---|---|---|
| `vite` | `8.3.5` | build + dev server | native ESM, first-class PWA plugin; CRA is unmaintained |
| `tailwindcss` | `4.3.3` | utility authoring over the `03_UI_Spec` tokens | v4 is CSS-first: no `tailwind.config.js`, the theme lives in `@theme` inside the same stylesheet that declares the custom properties, so there is still exactly one place a colour is written |
| `@tailwindcss/vite` | `4.3.3` | Vite plugin for the above | must match `tailwindcss` exactly; `@tailwindcss/postcss` is the alternative and is NOT used — one integration path, not two |
| `typescript` | `7.0.2` | type checking | strict mode only (`04_TRD` §3.5) |
| `react` | `19.3.1` | view layer | RN migration path (`04_TRD` §1); no RSC — there is no server rendering in V1 |
| `react-dom` | `19.3.1` | mount | must match `react` exactly |
| `react-router-dom` | `7.18.5` | routing | the 16 routes in `02_AppFlow.md` §1 are declarative; a file-based router would fight the route table |
| `@tanstack/react-query` | `5.105.0` | bundle/errata fetch + cache state machine | the app state machine in `02_AppFlow.md` §2 is `BOOT/READY/FETCHING/ERROR_FATAL`; react-query models exactly that, so no bespoke store is written |
| `zustand` | `5.0.16` | device-local UI state only, and only where react-query is the wrong shape | scoped: the boot/offline flag and the 14-day rolling daily-selection window (`02_AppFlow` §5). Never a content cache — that is IndexedDB's job — and never persisted through zustand's own middleware; a store that needs to survive a reload writes through the `05_Schema` Part B stores |
| `idb` | `8.0.4` | IndexedDB wrapper | 600 bytes, promise-based; the alternative (raw IDB) is where offline bugs hide |
| `zod` | `4.6.7` | the single schema definition shared by client, bundle builder and authoring validator | one source of truth beats a JSON Schema + codegen pair |
| `adhan` | `4.4.6` | prayer-time calculation | computes on-device from lat/lng/tz — **no API, no network, no permission** (§39 "computed on device") |
| `vite-plugin-pwa` | `2.0.0` | service worker + manifest | Workbox strategy declared in `04_TRD` §6.3 |
| `lucide-react` | `1.65.0` | icon set for the 4-tab nav and the component chrome | 24px stroke icons match `03_UI_Spec.md` §7; if a needed glyph is missing, ship an inline SVG — **never** add an icon font, and never add a second icon library |

**Arabic font:** ship a licensed Naskh webfont (the family named in
`03_UI_Spec.md` §5: `LMSans14`, with `Noto Naskh Arabic` as the second source)
as a subsetted `.woff2` in `apps/web/public/fonts/` with `font-display: swap`.
Never trust the system fallback — §39 says so explicitly and the tofu boxes in
`figure_14`/`figure_18` are the measured consequence of doing exactly that.

### 3.2 Authoring / build pipeline

| Package | Exact version | Purpose |
|---|---|---|
| `tsx` | `4.23.15` | run the TypeScript pipeline commands without a build step |
| `postgres` | `4.0.0` | Postgres client for the write side (drizzle driver) |
| `drizzle-orm` | `0.45.4` | schema definition + typed queries in `packages/db` |
| `drizzle-kit` | `0.31.11` | migration generation; `drizzle-kit generate` output is committed and reviewed |
| `yaml` | `2.9.1` | read `content/**/*.yaml` — the corpus is YAML, and `python3` here has no yaml module (`04_TRD` §2), so the parser is a Node dependency |
| `@electric-sql/pglite` | `0.5.13` | run the whole pipeline and its tests with zero Postgres setup, for CI and for a teammate's laptop |

`pglite` exists so the pipeline is not blocked on someone starting a Postgres
cluster. It is **not** a second database — `postgres`+`drizzle` remain
authoritative; pglite is an embeddable Postgres running the identical DDL. It is
chosen over sqlite because `05_Schema.md` depends on Postgres-only features that a
sqlite port would silently drop: real `CREATE TYPE` enums, the `CHECK` constraints
that carry §7/§8's rules, `UNIQUE NULLS NOT DISTINCT`, partial unique indexes, and
the `DEFERRABLE INITIALLY DEFERRED` constraint triggers of A.7. A schema that
cannot enforce its own invariants is not the same schema.

### 3.3 Server (delivery plane)

| Package | Exact version | Purpose |
|---|---|---|
| `hono` | `4.13.14` | the two read-only endpoints (`04_TRD` §6.1) + static serving |
| `@hono/node-server` | `2.1.5` | Node runtime for the above |
| `ms` | `2.1.3` | cache-control durations as literals |

Total server surface: **two GET endpoints**. No POST in V1. Every other byte is
a static file. This is a deliberate consequence of `04_TRD` §1 and must not grow without
editing this document.

### 3.4 Test tooling

| Package | Exact version | Purpose |
|---|---|---|
| `vitest` | `5.0.5` | unit + integration runner |
| `@vitest/coverage-v8` | `5.0.5` | must match `vitest` |
| `jsdom` | `30.1.3` | DOM for component tests |
| `@testing-library/react` | `16.3.3` | screen tests |
| `@testing-library/jest-dom` | `7.0.1` | the a11y/relation matchers used by `03_UI_Spec.md` §9's checks |
| `@testing-library/user-event` | `14.6.8` | interactions |
| `prettier` | `3.9.10` | formatting; no per-file style debates |
| `eslint` | `10.17.0` | the four project rules of `06_Plan` 0.5 (flat config) |
| `@eslint/js` | `10.0.1` | recommended baseline rules for `eslint` 10 |
| `@babel/eslint-parser` | `8.1.8` | parses `.ts`/`.tsx` for ESLint without loading the TypeScript compiler API; `typescript-eslint` 8.79.0 refuses TypeScript 7.0 (`typescript <6.1.0` peer) and this project's `tsc` is 7.0.2 |
| `@babel/core` | `8.1.9` | required peer of `@babel/eslint-parser` |
| `globals` | `17.15.1` | browser / node global sets for the ESLint file blocks |
| `@types/node` | `24.19.5` | type definitions for server, pipeline and scripts (Node 24) |

### 3.5 TypeScript compiler settings (locked)

```jsonc
{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "skipLibCheck": true
  }
}
```

`noUncheckedIndexedAccess` is not optional style here: `candidates[seed % length]`
in `02_AppFlow.md` §5 and every `evidence_links[0]` access are exactly the
class of bug that silently renders `undefined` into a religious citation.

### 3.6 Not locked, and deliberately absent

```text
styled-components / emotion / Panda                — one styling path: Tailwind
                                                     utilities over CSS custom
                                                     properties (§3.1, §3.7)
Redux / MobX / Jotai / Recoil                      — zustand (§3.1) + react-query;
                                                     one global-store library is the
                                                     ceiling, and §3.1 names the two
                                                     stores allowed to exist
Next.js / SSR                                     — no server rendering in V1
Firebase / Auth0 / Clerk / any IdP                 — no accounts in V1 (`04_TRD` §1).
                                                     Supabase IS used, but only as
                                                     managed Postgres; see §3.7
any LLM SDK, pgvector, embeddings lib, Qdrant     — Phase 3; adding one in Phase 1
                                                     is scope drift (§30)
any analytics SDK (GA, PostHog, Mixpanel, Segment)— §35 class-A rule; the 13-event
                                                     taxonomy in 02_AppFlow §16 is
                                                     device-local and never leaves
any location / motion / geolocation permission    — §10, §29, Product Principle 6
```

### 3.7 Supabase: adopted, and narrowed to one job

Owner decision, 2026-10-31: **Supabase is the hosted Postgres. Nothing else.**
It replaces "someone runs Postgres" as an ops arrangement. It does not replace
`05_Schema`, the migration files, `drizzle`, or the two-GETs server.

```text
IN    managed Postgres reached by the pipeline and the read endpoints over a
      plain connection string. `postgres` (postgres.js, §3.2) + drizzle stay
      authoritative.
OUT   Supabase Auth — off. Supabase Storage — off. Realtime — off.
      Auto-generated REST (PostgREST) — off, and the `anon` / `service_role`
      keys are not referenced by any file in this repo. V1 has no client-side
      database access at all: the client reads a bundle from IndexedDB
      (05_Schema Part B), never a table.
```

Three constraints that are not opinions, and the reason each exists:

```text
1  Connection mode. Use the direct connection (db.<ref>.supabase.co:5432) or the
   SESSION pooler. Never the transaction pooler on :6543. Supabase documents that
   transaction mode disables prepared statements, and §3.2's `postgres` driver
   runs parameterised statements through the extended protocol — whether that
   survives a transaction pooler is a property of the driver at a version, not
   something this paragraph may settle by assertion. So 06_Plan 0.8 **tests it**:
   apply migration 0000 twice, once through a :6543 URL and once through :5432, and
   record which succeeds. The rule stands regardless of the outcome — migrations
   and the A.7 constraint triggers run over direct or session pooler only —
   because a silently re-plumbed connection is the failure mode that shows up as a
   schema bug three phases later. `check-env.sh` asserts `DATABASE_URL` does not
   contain `:6543`.
2  Version. 05_Schema depends on `UNIQUE NULLS NOT DISTINCT` (A.3 `narration`,
   A.6 `evidence_link`), which is PostgreSQL 15+. Supabase's connecting-to-postgres page does not state a
   default major version, so do not assume one: 06_Plan 0.8 reads
   `SELECT current_setting('server_version_num')::int` off the provisioned
   project and records the measured number here. Fail the setup if it is < 150000.
3  Privileges. The connection role on a managed project is not guaranteed to hold
   CREATEROLE or superuser. The migration set therefore contains NO `CREATE ROLE`,
   `ALTER ROLE`, `GRANT`/`REVOKE` on a role it did not create, and no writes into
   a schema it does not own (`auth`, `storage`, `realtime` and friends are the
   expected names, but 06_Plan 0.8 records the actual `pg_roles` and `pg_namespace`
   sets into this section). 0.8 also measures
   `SELECT rolsuper, rolcreaterole FROM pg_roles WHERE rolname = current_user`
   instead of this paragraph being taken on trust.
```

Local development does **not** move to Supabase. There is no Docker on this
machine (§2) and the local Supabase stack requires it, so `supabase start` is not
available; and `06_Plan` Phase 1's migration tests need a database that is safe to
drop between assertions. The throwaway cluster of `05_Schema` Part D stays the
test database — that is what its `initdb`/`pg_ctl` recipe at :55432 is for — and
Supabase is the environment the reviewed migrations are *applied* to. Two
environments, one DDL, no divergence, because pglite (§3.2) runs the identical SQL
in CI.

---

## 4. Repository Layout (locked)

The implementation tree extends the current repo root
(`The-path-initial-design-and-proposal/`) rather than forking a new repository.
Monorepo with npm workspaces so `@seerah/schema` is imported by client, pipeline
and server as source, not as a published package.

```text
/                                  ← npm workspaces root
├── CLAUDE.md   .cursorrules       ← agent operating instructions
├── docs/                          ← THIS CONTEXT ARCHITECTURE (01–06) + figures/
├── proposal/                      ← the normative spec (sections cited as §n)
├── README.md
├── .gitignore                     ← already committed (ef11b0e)
│
├── content/                       ← the reviewed corpus IS source code (§34)
│   ├── quran/                     ← {surah}:{ayah}.yaml — text + licensed translation
│   ├── hadith/                    ← {collection}-{number}.yaml — arabic/translit/eng/chain/grade
│   ├── seerah/                    ← report files grouped by source work
│   ├── items/                     ← content_item + practices, one file per item
│   ├── taxonomy/                  ← situations.yaml, time_bands.yaml, traits.yaml, periods.yaml, events.yaml
│   └── scholarly-review/          ← review_queue.csv, signoffs.csv, errata.yaml
│
├── packages/
│   ├── schema/                    ← zod schemas + TS types. THE single source of truth.
│   │   └── src/{evidence,content,taxonomy,context,bundle,analytics}.ts
│   ├── db/                        ← drizzle schema + SQL migrations + seed/publish
│   │   ├── src/{schema.ts,client.ts,publish.ts,bundle.ts}
│   │   └── migrations/0000_….sql  ← committed, reviewed, never hand-edited after merge
│   └── pipeline/                  ← the CLI: validate → import → check → bundle
│       └── src/{cli.ts,load-yaml.ts,validate.ts,import.ts,checks/*,golden-text.ts}
│
├── apps/
│   ├── server/                    ← hono: 2 endpoints + static hosting
│   │   └── src/{index.ts,rules/release.ts,rules/errata.ts,rules/static.ts}
│   └── web/                       ← the PWA client
│       ├── public/{manifest.webmanifest,fonts/,icons/}
│       └── src/
│           ├── main.tsx  App.tsx  routes.tsx
│           ├── screens/{Home,Item,Evidence,Situations,Situation,Timeline,Event,
│           │            Search,Today,Settings,City,Notifications,Privacy,Sources,
│           │            Onboarding,NotFound}.tsx     ← 1:1 with 02_AppFlow §1
│           ├── components/{EvidenceCard,Block,Chip,Badge,Sheet,Toast,Empty,
│           │               Skeleton,ErrorState,ArabicText,Citation}.tsx
│           ├── lib/{context-engine,bundle-loader,idb,prayer-times,hijri,
│           │        selection,search,analytics,theme}.ts
│           ├── state/{boot.ts,selection.ts}  ← zustand, §3.1 scope only; no
│           │        content in here (pipeline:check I12)
│           ├── db/schema.ts          ← IndexedDB object stores (05_Schema Part B)
│           └── styles/{tailwind.css,tokens.css,dark.css,rtl.css,type.css}
│                   ↑ @import "tailwindcss" + the @theme block that re-exports the
│                     custom properties. styles/ is the only place a hex may
│                     appear — tokens.css for §2, dark.css for §3 (I11); v4 has no
│                     tailwind.config.js, so do not create one
│
├── design/                        ← architecture notes, non-figure assets
├── research/                      ← licensing notes, grading policy, reviewer roster
├── scripts/                       ← dev-cluster.sh, check-env.sh, palette-contrast.test
├── tests/e2e/                     ← offline + RTL + golden-text flows
└── .github/workflows/ci.yml       ← 04_TRD §7
```

Reconciliation with `proposal/` §34: §34 proposes `design/figures/` and a flat
`app/`+`backend/`+`database/`. This document is authoritative for the
implementation tree and differs in two specific, deliberate ways, both of which
must be respected rather than "tidied":

```text
1. Figures stay in docs/figures/. They are referenced by 18 relative links across
   README.md and proposal/, and a second byte-identical copy exists in
   proposal/figures/. Moving them breaks every link at once for zero engineering
   gain. Task 0.7 retires the duplicate; nothing moves.
2. app/backend/database become apps/web, apps/server and packages/db, because
   npm workspaces require a package.json per unit and `04_TRD` §1 means "backend" is a
   2-endpoint static server, not a service.
```

---

## 5. Core Technical Requirements

### 5.1 Context engine (client, pure function)

```text
input   local clock, device timezone, user's declared city (§30: manually
        entered — no geolocation), the loaded taxonomy
output  a `ContextVector { time_band, hijri_date, weekday, active_band_priority }`
rules   deterministic; pure; no network; no permission; no inference about the
        user's life beyond what they tapped (Product Principle 6)
        mode precedence is crisis > user-declared > occasion > time band (§10)
test    property test: same inputs → same ContextVector, for 400 random
        (date, tz, city) triples
```

### 5.2 Retrieval (client, over IndexedDB)

```text
retrieval(context, situation?) → ordered content_item_version ids
must satisfy §6's five invariants, in particular multi-path reachability:
one narration reachable from its situation, its trait, its event and today's
slot. Implemented as join-table queries, NEVER a parent_id walk (§6 erratum).
Ordering: match score = exact situation (4) > time_band (2) > trait (1) >
occasion (1); ties broken by content_item.id ascending so ordering is stable
across days and never drifts for a user who returns.
```

### 5.3 Daily selection

Implement `02_AppFlow.md` §5 exactly:

```text
seed = hash(bundleVersion + localDateISO)          → uint32
item = candidates[seed % candidates.length]        → deterministic per day
window = last 14 distinct selections, rolling      → no immediate repeat
candidates excludes every practice whose practice_level = 'historical_only'
NO behavioural input. Do not "improve" this with a preference model; that is
V2 personalization and it invalidates the V1 experiment (§30).
```

### 5.4 Hijri date and prayer times

```text
hijri     Intl.DateTimeFormat('en-u-ca-islamic-umalqura', …)
          measured working on Node v24.21.0: 2026-10-31 → "Jumada I 20, 1448 AH"
          if the runtime lacks the calendar (older iOS ICU), show the Hijri slot
          as a "—" with the sources screen explaining why; do NOT bundle a
          conversion table and do not call a Hijri API
prayer    adhan.PrayerTimes(coordinates, date, params) with the convention the
          user chose in Settings; 15 parameters ship as named presets
          no network call on this path, ever (§39)
timezone  resolvedOptions().timeZone for the device; the city record stores its
          own IANA zone (used when it differs from the device, e.g. travel)
```

### 5.5 Evidence rendering (hard gate)

```text
Rule: no string in a Level 1–5 slot may render without its evidence card
      attached (§4.1, §7).
Implementation: the zod schema for a Level 1–5 body block REQUIRES a resolvable
      evidence_link id; a bundle containing a Level 1–5 string whose
      evidence_link is missing fails the build in `04_TRD` §7. Do not implement this as a
      console warning or a runtime "if" in the component — build-time failure is
      the only version of this rule that cannot regress.
Rule: a Level 6 block renders with the dashed-border treatment and the "Our
      recommendation" label (`03_UI_Spec` §4).
```

### 5.6 Offline storage

```text
IndexedDB database `lseerah`, versioned; object stores per 05_Schema Part B.
On first successful bundle load the full corpus is written in ONE transaction;
a partially-written bundle must be invisible (write to a staging store, then
swap the `meta.active_bundle_version` pointer).
The app is READ-ONLY against the corpus. The only client writes are:
practice_log, practice_commitment, declared context (city, band prefs),
notification settings, theme, onboarding state, local analytics events.
```

### 5.7 Performance budgets (from §39)

```text
bundle download      ≤ 25 MB on first install; delta thereafter
cold start           < 2 s to interactive home on a mid-range Android
client JS            ≤ 180 KB gzipped for the home route (measure at build,
                     fail the CI job at 200 KB)
IndexedDB read       < 40 ms for a retrieval query at 46 items; re-measure at
                     the §39 scale target of 132 items / 500 evidence links
spinner              nothing shows a spinner longer than 300 ms (02_AppFlow §15)
```

---

## 6. Interfaces

### 6.1 Server API — complete surface

```text
GET /v1/releases/latest
    200 { bundle_version, schema_version, content_hash (sha256, hex),
          url, size_bytes, item_count, notes, published_at,
          min_supported_bundle_version }
    cache-control: no-store

GET /v1/errata
    200 { items: [{ content_item_slug, version_number, action:
                    "corrected" | "retracted", reason, note,
                    fixed_in_version_number, published_at }] }
    cache-control: public, max-age=300, must-revalidate
```

Behavioural contract:

```text
* Both endpoints are anonymous. No auth header is accepted, sent or required.
* Both are read-only. There is no POST/PUT/DELETE route; a client that needs
  one has broken 05_Schema's data model.
* 5xx or a stale response must never blank the UI: the client keeps serving the
  bundle it already has (02_AppFlow §2 FETCHING/ERROR_FATAL semantics).
* `content_hash` mismatch after download → discard, keep serving the previous
  bundle, show the "update failed" toast. Never render an unverified bundle.
* A `schema_version` the client does not understand → the ERROR_FATAL screen
  with the "please update" copy; do not attempt a partial render.
```

### 6.2 Client internal API (the seam that keeps tests honest)

```text
contextEngine(clock, tz, city)        → ContextVector
retrieval(db, context, situation?)    → RetrievalResult
selection(db, bundleVersion, date)    → { itemId, reason }
prayerTimes(city, date, convention)   → { fajr, sunrise, dhuhr, asr, maghrib, isha }
evidence(linkId)                      → EvidenceCardViewModel | never undefined
logPractice(itemId, date, status)     → void (device-local)
```

Each is a pure function or a single-transaction IndexedDB call, each is tested
in isolation, and no screen calls `fetch` except through `bundle-loader`.

### 6.3 Service worker strategy

```text
/app/assets/*          precache, cache-first, immutable (content-hashed filenames)
/bundle/v*.json        runtime cache, cache-first, explicit version in URL
/fonts/*               precache, cache-first — Arabic must render with no network
/, /home, /item/*      network-first with cache fallback, 300 ms timeout
                       (so a returning user sees a fresh shell instantly offline)
/v1/*                  network-only; failures are handled by the app, never by
                       a cached error response
```

Never let the SW serve `/v1/releases/latest` from cache: it defeats delta
updates and errata propagation, and a retracted item staying on-device for a
week is the §22.2 failure mode.

---

## 7. Build, Validation and CI Gates

The pipeline is the safety system. Ordered, and each stage must be a separate
command so a failure names itself:

```text
pipeline:validate    zod-parse every content/taxonomy file            §6 entities
pipeline:import      upsert into Postgres inside ONE transaction
pipeline:check       invariant lints (below)
pipeline:golden-text render each quoted string, compare byte-for-byte against
                     the stored source (§39) — the test that would have caught
                     the figure_14/figure_18 tofu
pipeline:contrast    recompute WCAG ratios for every pair in 03_UI_Spec §9's
                     light and dark tables; fail below AA for body text and below
                     3:1 for the rules/borders §9 calls meaning-carrying; also
                     assert §3's dark hexes (06_Plan 2.6)
pipeline:bundle      emit content-bundle.json + hash + size report
pipeline:audit       size budgets `04_TRD` §5.7
```

`pipeline:check` invariants (all build failures, no warnings):

```text
I1  every evidence_link has source work, book/chapter, reference number, grade,
    grade_source and a confirming reviewer
I2  every practice has ≥1 evidence_link at Level 1–4, OR is Level 6 with a
    non-empty derivation note AND a reviewer sign-off
I3  no Level 1–5 slot contains text flagged as AI-generated
I4  no published content_item_version is modified (immutability; edits create
    a version)
I5  every event.date_confidence ∈ {exact, approximate, disputed, unknown}
I6  every practice has exactly one practice_level, and level_source is present
    for the first six enum values (§8)
I7  every contextual practice has non-empty conditions; every practice_level
    'historical_only' is excluded from the daily-selection candidate set
I8  every Level 1–5 string resolves to an evidence_link present in the bundle
I9  every taxonomy code referenced by an item exists in content/taxonomy
I10 no narration is used by two items with contradictory grades
I11 no hex colour literal and no Tailwind arbitrary colour value (`text-[#…]`,
    `bg-[#…]`, `border-[hsl(…)]`) anywhere outside `apps/web/src/styles/` — the
    token files themselves, `tokens.css` for §2 and `dark.css` for §3, are the only
    permitted locations. This is the guard that makes §3.7's Tailwind
    adoption safe: `pipeline:contrast` can only audit colours it can enumerate by
    name, and `#B48C2C` at 3.12 against `--surface` is exactly the value a
    hand-written literal would smuggle past it.
I12 no `zustand` store holds content items, evidence links or bundle data —
    those reach components through the IndexedDB retrieval layer (§5.2) and a
    store that copies them creates a second source of truth that can disagree
    with the offline bundle
```

`scripts/check-env.sh` asserts the three §3.7 constraints before any database
command runs: `DATABASE_URL` is not a `:6543` transaction pooler,
`current_setting('server_version_num')::int` ≥ 150000, and the connection role is
not being relied on for `CREATE ROLE` (migrations are grepped for it, §3.7 item 3).

CI (`v1` = every push, `main` gate = merge):

```text
typecheck → lint → unit tests → pipeline:validate/check/golden-text/contrast →
bundle → integration test of the pipeline against pglite → client tests →
build → size budgets → `npm audit --omit=dev` advisory report (non-blocking,
but a High must be filed and answered before release)
```

No AI eval jobs exist in V1 (§38's golden set and citation gates are Phase 3);
do not stub them or add empty files for them.

---

## 8. Security & Safety Constraints

### 8.1 Data minimisation is the security model

```text
V1 stores NO user data on any server. There is no user table, no session table,
no email, no name, no device identifier, no IP-based profile. The practice log,
declared situations, city and analytics events exist only in the device's
IndexedDB. That is the whole §35 exposure surface for V1 and it is why
"no accounts" is a security requirement, not a convenience.
Consequences an agent will be tempted to violate, and must not:
  - do not add a "backup your progress" endpoint in V1
  - do not send analytics events anywhere
  - do not put the city in a query string to a third party. The client contacts no
    third party at all (`04_TRD` §3.6); the one third party in the system is §3.7's
    content host, and it never sees a city, a prayer time or a log — those are
    IndexedDB-only
  - do not log request bodies server-side; access logs carry path + status only
  - the hosted corpus database (§3.7) is a **content** processor, not a user-data
    one: no table in `05_Schema` Part A has a column that could identify a person,
    and there is no write path into it from a client. That is what keeps a managed
    Postgres compatible with the paragraph above. Add Supabase to the processor
    list required by `§41.5` — that decision is the owner's and is still open —
    but do not treat its presence as authorising a user table.
```

### 8.2 Secrets

```text
* No secret exists in the client bundle. There is nothing to hide from a user
  who opens devtools — the corpus is public by design.
* Server env: PORT, DATABASE_URL, LOG_LEVEL. Nothing else in V1.
* `DATABASE_URL` is the Supabase Postgres connection string (§3.7) in direct or
  session-pooler form. Supabase's `anon` and `service_role` keys do not exist in
  this project's env, because Auth, Storage, Realtime and the auto-generated REST
  API are all off. A grep for `service_role`, `supabase-js` or `SUPABASE_KEY`
  under `apps/` and `packages/` must return zero hits; if one appears, someone has
  re-opened the accounts decision that §3.7 closed.
* Env access is server-only. The build MUST fail if client code references
  `process.env`; enforce with a `vite` alias that maps process.env to a Proxy
  which throws, plus a CI grep for `process.env` under apps/web/src.
* .gitignore already blocks .env*, *.pem, *.key, service-account*.json. Never
  commit one "just for local dev"; use scripts/dev-cluster.sh with a throwaway
  cluster (05_Schema Part D) whose credentials are printed, not stored.
* Any secret that does get committed is revoked by rotating it, not by rewriting
  history. History rewriting requires the owner's explicit go-ahead.
```

### 8.3 Input and injection

```text
* Every content file crosses the trust boundary through zod. Unknown keys are
  rejected (`strictObject`), so a typo'd key fails the build instead of
  silently dropping an evidence link.
* DB access is drizzle parameterised only. No string-built SQL, no `sql.raw`
  outside migrations.
* Search is exact-match + taxonomy filter on a client-side index; there is no
  LIKE against user input and no server query to inject into.
* Markdown is rendered through a sanitising renderer with no raw HTML and no
  script execution. Corpus text is Arabic/English religious text: it never needs
  HTML, so disable it rather than filter it.
```

### 8.4 Transport and headers

```text
TLS 1.2+ only, HSTS max-age=31536000; includeSubDomains
Content-Security-Policy: default-src 'self'; script-src 'self';
  style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:;
  connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
Referrer-Policy: no-referrer            (a grief/anxiety session URL must never
                                         leak via the Referer header)
X-Content-Type-Options: nosniff
Permissions-Policy: geolocation=(), microphone=(), camera=(), accelerometer=(),
                     gyroscope=(), magnetometer=()   ← §10, §29: no sensing
Cross-Origin-Opener-Policy: same-origin
```

`style-src 'unsafe-inline'` is required by CSS custom-property theming; accept
it, do not add `script-src 'unsafe-inline'`.

### 8.5 Religious-content safety rules (the product's real threat model)

These are engineering constraints because they are enforced in code, not in prose.

```text
S1  An AI-generated string may never occupy a Level 1–5 slot (§6 invariant 3).
    In V1 there is no generation path at all; the schema has no field that
    accepts `generated: true` for Levels 1–5, so the rule is structural.
S2  Fabrication boundary: every grade must name a grade_source (I1). An item
    without one cannot be published.
S3  Historical fact ≠ instruction: `historical_only` practices are excluded
    from daily candidates by I7, not by a UI convention.
S4  Ruling requests: the app has no free-text question surface in V1. If a
    future surface is added, the 7 blocked categories and the escalation copy
    in §36 ship with it, in the same commit, as a hard requirement.
S5  Retraction: a `retracted` errata entry must remove the item from retrieval
    on the next poll; test that path in Phase 4 (06_Plan.md task 4.8).
S6  No computed spiritual score: §28's labels are user-authored strings. No
    aggregate, average, percentage or adjective may be derived from practice_log
    and shown to the user. "Streak" is a count, never an adjective.
S7  Contrast and colour: no meaning carried by colour alone (`03_UI_Spec` §4);
    the Level 6 signal is a dashed border + label, and must survive greyscale.
```

### 8.6 Shell and tooling traps on this machine

Documented so a teammate does not lose an afternoon:

```text
* zsh, not bash: `$PIPESTATUS` is empty — use `cmd; echo "exit=$?"`, never
  `cmd | tail -5; echo ${PIPESTATUS[0]}`
* an unquoted `--include=*.go` / `*.yaml` glob is expanded by zsh BEFORE the
  tool runs and fails; always quote glob arguments
* a no-match `grep` exits non-zero and silently truncates an `&&` chain —
  run the remaining steps separately
* `go build ./cmd/api` would drop a Mach-O `api` binary in the module dir and
  deleting it is a workspace edit that permission tooling may refuse; Go is not
  used here anyway (`04_TRD` §2)
* `npx expo start` prints its QR only on a real TTY; if a phone-scanning step
  ever appears, render the QR separately to a file
```

---

## 9. Decisions That Are NOT Made Here

Inherited from `proposal/` §41 and unresolved. An agent must stop and ask rather
than pick a plausible default. Each blocks a specific slice of work:

```text
§41.1 permitted grading authorities + how "scholars differ" displays
      blocks: taxonomy seed data, I2, I6, level_source columns → Phase 1 content
      work can proceed on schema; item authoring cannot.
§41.2 which editions/translations/datasets and under what licence
      blocks: content/quran, content/hadith ingestion; the `licence` rows
§41.3 madhhab-aware / neutral / single-school
      blocks: §8 levels on contested items; schema supports both (a nullable
      `school` column exists) but nothing may be published until decided
§41.5 privacy regimes + DPO contact
      blocks: the published privacy screen copy (02_AppFlow /route/privacy ships
      as a structure with placeholders marked OPEN per §41.5)
§41.6 named reviewers + scope + rate
      blocks: review_record rows cannot carry a real actor; use the CSV queue in
      content/scholarly-review until named
§41.7 business model
      blocks: nothing in Phase 1–4; noted because it changes §32 targets
§41.8 who can block a release on the thresholds
      blocks: nothing technically; every gate in `04_TRD` §7 is advisory until this is
      owned
```

`§41.4` (model provider) is explicitly deferred to Phase 3 and must not be
re-solved here.
