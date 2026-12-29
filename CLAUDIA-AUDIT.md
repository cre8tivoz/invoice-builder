# invoice-builder — Code & Architecture Audit

**Scope:** read-only static audit of `cre8tivoz/invoice-builder` @ `833bf16` ("package updates", 2026-12-24), even with `piratuks/invoice-builder` upstream `main`. Performed for Witch Daddy Labs ahead of a design/UX rework.
**Method:** repository map read from root [AGENTS.md](../invoice-builder/AGENTS.md); code read directly (`apps/renderer`, `apps/desktop`, `apps/server`, `packages/core`, `packages/contracts`, `packages/pdf`, `e2e/`), plus `rg`/`wc` sweeps and `git log` analysis. No install, build, or test runs.
**Reviewer:** Claudia (subagent), 2026-12-29.

---

## Executive Summary (for Billy)

**Verdict: this fork is in unusually good shape — better than most commercial codebases this size.**

Invoice Builder is a desktop invoicing app (Electron) that also runs as a web/Docker app, built by a small team that clearly cares about craft. The code is rigorously typed TypeScript with **zero** `any` leakage and **zero** TODO/FIXME markers across ~40,000 source lines, which is genuinely rare.

What you'd inherit:

1. **A clean platform seam.** One UI codebase talks through a single "platform API" layer that switches between Electron IPC (desktop) and REST (web). For a UX rework this is the golden property: the renderer never touches Electron or fetch directly, so a design overhaul can't break the plumbing.
2. **Serious data discipline.** Invoices snapshot client/bank/currency details at issue time, and numbering uses database-level locks (the hard part of invoicing, done properly). Your invoices won't silently mutate when a client's details change later.
3. **Good security fundamentals** — Electron's dangerous defaults are all switched off, SQL is parameterised, containers run behind an nginx proxy with rate limiting.
4. **Modern, actively maintained stack** — React 19, Electron 44, Vite 8, TypeScript 6; 160 automated Dependabot updates in the log say dependency hygiene is taken seriously.

The two things to watch:

- **No automated browser-level test safety net.** Unit tests are strong (80% coverage gate in CI), but end-to-end tests are two tiny smoke tests totalling 71 lines. A visual/UX rework has the least protection exactly where it changes the most. Budget for e2e tests *before* the rework, not after.
- **Filters use hand-escaped SQL instead of parameters** in `packages/core` (web-reachable). It's escaped, so it is not a live exploit we could demonstrate, but it is the one place a future edit could introduce a real injection bug. Cheap to fix.

The biggest cost of the fork is **concept count, not rot**: 6 locales (~800 keys each), a dual SQLite + PostgreSQL core, three layout builder generations (V1/V2/preview), e-invoice XML compliance (UBL/XRechnung/PEPPOL), and a Docker deployment mode. You don't have to touch any of these to rework the UX — leave them alone. The leverage is `apps/renderer/src` (MUI theming, `CRUDPageRTK`, the layout builder shell), which is well-factored for exactly the kind of change you're planning.

**Bottom line: fork with confidence; the risk is scope creep into features you don't need, not the codebase fighting you.**

---

## 1. Architecture & Module Boundaries

### 1.1 Topology

npm-workspaces monorepo, well-partitioned:

| Workspace | Role | Source files |
|---|---|---|
| `apps/renderer` | React 19 + Vite + MUI + RTK Query renderer | 340 |
| `apps/desktop` | Electron main (`main/`), typed preload bridge (`preload/preload.ts`) | 37 |
| `apps/server` | Express 5 webserver mirroring the IPC surface as REST | 32 |
| `packages/contracts` | shared DTOs, enums, `IpcChannel` map, `ElectronAPI` type | 44 |
| `packages/core` | services, SQL, DB adapters, migrations | 70 |
| `packages/pdf` | react-pdf document components | — |
| `apps/website` + `docs/` | Docusaurus docs site | 36 md pages |

This matches the repository map in `AGENTS.md` exactly (read at repo root as required).

### 1.2 Seam quality — the good

- **`packages/contracts` is a real contract package**, not a dumping ground: `IpcChannel` (`packages/contracts/src/ipc/channels.ts`) names every channel once; the preload exposes an `ElectronAPI` that is type-checked via `satisfies ElectronAPI` (`apps/desktop/preload/preload.ts:160`). Renderer, preload, main, and the webserver all derive their surfaces from these contracts — changes break at compile time, not runtime.
- **The renderer is platform-agnostic by construction.** `apps/renderer/src/shared/api/platformApi.ts` (663 lines) is the only file that knows about `window.electronAPI` vs REST; every entity has an RTK Query API (`shared/api/*Api.ts`) that transparently works in both modes. This is the single most valuable property for a UX rework.
- **One service layer, two transports.** `apps/desktop/main/ipc/invoices.ts` and `apps/server/controllers/invoices.ts` are both thin adapters over `@invoice-builder/core/services/invoices` — identical business logic for desktop and web.
- **Dependency direction is clean.** `contracts` depends on nothing; `core` depends on `contracts`; renderer/server/desktop depend on both. No reverse or lateral imports were found in the sample read.

### 1.3 Boundary findings

| # | Finding | Severity | Location |
|---|---|---|---|
| A1 | **`sqlite3` listed in root `dependencies` even though `packages/core` owns it.** Deliberate, and documented (`AGENTS.md` exception note): electron-builder walks the root manifest to decide what to package, and an empty root `dependencies` silently ships zero `node_modules`, breaking the packaged app. Necessary, but it is a trap for anyone "cleaning up" the root manifest. | minor | `package.json:17`, `AGENTS.md` (workspace conventions) |
| A2 | `apps/server/database.ts:213-218` uses `declare module 'express'` to patch `Request` with `db/sessionId/workspaceId`. Unofficial Express extension point; fine today, small future-friction risk. | minor | `apps/server/database.ts:213` |
| A3 | `apps/desktop/preload/preload.ts:76` ships a stub `getDatabaseList` that always returns `[]` while the web path (`shared/api/dbSelectorApi.ts:61`) does a real query — a silent behavioural difference between desktop and web for the same UI call. | minor | `apps/desktop/preload/preload.ts:76`, `apps/renderer/src/shared/api/dbSelectorApi.ts:30-31` |
| A4 | Three layout-builder generations coexist: `LayoutBuilder.tsx` (561 lines), `V1LayoutBuilder.tsx` (421), `V2LayoutBuilder.tsx` (750), plus preview variants, in `apps/renderer/src/pages/layouts/`. Migration-era scaffolding; dead weight and confusion risk for new designers. | minor | `apps/renderer/src/pages/layouts/` |

### 1.4 Module boundaries score: **A (9/10).** The contracts-first design is textbook; only the root-sqlite3 packaging caveat (documented) and layout-builder generational overlap detract.

---

## 2. Code Quality & Slop Detection

### 2.1 TypeScript strictness

- `tsconfig.base.json` sets `"strict": true`, plus `noFallthroughCasesInSwitch` and `forceConsistentCasingInFileNames`. Workspace configs add `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `moduleDetection: force`. **Strictness is genuine and layered.**
- Slop signal: `rg ': any|as any|any\[\]'` across `apps/` and `packages/` (excluding tests) returns **zero matches**. 40k source lines, zero `any`. No `TODO`/`FIXME`/`HACK` comments anywhere. This is far above baseline for a 1,762-star community project.

### 2.2 Duplication & patterns

- **Deliberate, boundary-driven duplication.** `apps/desktop/main/ipc/*.ts` (16 files, ~23-24 lines each) and `apps/server/controllers/*.ts` (13 files) are structurally identical one-liner registrations per entity. It looks repetitive but is homogeneous and mechanical — the right trade for a hand-rolled dual transport.
- Renderer entity pages (`businesses/clients/banks/items/units/categories/currencies`) share `GenericList`/`CRUDPageRTK` scaffolding, so page-level duplication is contained — e.g., `apps/renderer/src/pages/items/List.tsx` is a 60-line config around shared components.
- `packages/core/src/services/invoices.ts` is a **1,680-line monolith**: entity handlers, snapshot logic, numbering, duplication, e-invoice XML entry all in one file. Internally well-commented (the locking invariants around line 1069 are explained in plain English) but it is the file where change risk concentrates.

### 2.3 Error handling

- Consistent `{ success, key, message, data }` response envelope everywhere (`packages/contracts/src/types/response.ts`), with `mapDatabaseError` normalising sqlite/pg error shapes into i18n keys. Applied uniformly in services, controllers, and IPC handlers — genuinely consistent, not copy-paste drift.

### 2.4 Code quality score: **A (9/10).** Zero slop markers, real strictness, contained duplication. The `invoices.ts` monolith is the only structural concern.

---

## 3. Security

### 3.1 Electron (desktop) — good posture

- `nodeIntegration: false`, `contextIsolation: true` on the main window (`apps/desktop/main/main.ts:34-35`); the offscreen print window adds `sandbox: true` (`apps/desktop/main/ipc/receipt.ts:12`).
- Preload bridge (`apps/desktop/preload/preload.ts`) exposes a narrow, named, typed whitelist — no `ipcRenderer` object passthrough, no raw `require`, and every `on(...)` subscription returns an unsubscribe function (proper listener hygiene).
- `openUrl` → `shell.openExternal` (`apps/desktop/main/ipc/index.ts:16-18`) is unvalidated in the handler, but every call site passes hardcoded strings (`apps/renderer/src/pages/settings/menu/Menu.tsx:221-325`); recommend an `https:` scheme allowlist anyway as cheap hardening.
- Receipt printing loads renderer-supplied HTML via a `data:` URL in a sandboxed offscreen window (`apps/desktop/main/ipc/receipt.ts:17`) — acceptable given the HTML originates from the same renderer.
- findings: none critical. Single-user desktop app with single-tenant local DB keyed per window (`apps/desktop/main/database.ts`).

### 3.2 SQL handling in `packages/core` — one real weakness

- The overwhelming majority of SQL is parameterised (`?`/`$n` placeholders; see `packages/core/src/db/client.ts`, `setup.ts`, `services/*.ts`) with identifiers interpolated only from code-defined field arrays — safe.
- **The exception is filter construction.** `packages/core/src/utils/filterFunctions.ts` builds WHERE/HAVING clauses by string interpolation with manual `''` escaping (`getWhereClauseFromFilters`, ~lines 12-58, e.g. `clauses.push(\`${clientNameSnapshotColumn} = '${value.replace(/'/g, "''")}'\`)`), and the `date` filter interpolates `value.split(',')` parts with **no escaping at all** (~line 37). This is reachable from the web mode (query param parsed by `parseFilter`, `apps/server/utils/functions.ts:8-36`, which checks `type` is a valid enum and `value` is a string but not its content). We did not demonstrate a working injection (values pass through escaping/context that doesn't obviously break), but hand-rolled escaping of externally-supplied values is a defect regardless of exploitability. Fix: build clause/value pairs and parameterise with `?`.
- Dynamic SQL elsewhere (import/export table rebuild in `packages/core/src/services/importExport.ts:155-165, 281-282`) interpolates only internally-owned table names — safe by construction, worth a comment saying so.

### 3.3 Webserver / Docker — proportionate for a local/LAN tool

- **No user authentication** exists — the "session" (`apps/server/session.ts`) is a per-browser workspace binding, not a login. The docs and compose comments frame Docker as local/LAN behind nginx; the backend port is deliberately not published (`docker-compose.standalone.yml:37-38`). Do not expose this beyond a trusted network.
- Good: session cookie is `httpOnly`, `sameSite: lax`, `secure` when TLS/production (`apps/server/controllers/database.ts:83-88`); rate limiters on session creation and DB listing (`createSessionAuthorizationLimiter`, `listDbLimiter` in `apps/server/utils/functions.ts`); CORS pinned to the configured frontend origin (`apps/server/main.ts:24-29`); SQLite path-traversal guard on `POST /api/databases` (`controllers/database.ts:53-58`).
- The `printReceipt`/PDF surface returns `Content-Disposition` from `result.data.profile.fileExtension` — an internal constant, not user input; fine.
- `POST /api/databases/test` will connect to any host:port a caller supplies (SSRF-shaped). Acceptable on localhost context, a liability if the webserver is ever exposed.

### 3.4 Security score: **B+ (7.5/10).** Nothing critical for the desktop product you're forking; the `filterFunctions` interpolation (major) and the general no-auth model of the web mode (inherent design, not a bug) are the items to keep on the radar.

---

## 4. Data Layer

- **Dual-database core.** `packages/core/src/db/client.ts` implements one `DatabaseAdapter` interface over sqlite3 and pg, including a `?→$n` placeholder translation and a documented UTC timestamp normalisation (comments at ~lines 54-57). Ambitious and it holds together.
- **Schema in code.** `packages/core/src/db/setup.ts` (769 lines) declares ~30 tables (`CREATE TABLE IF NOT EXISTS`, lines 130-591) with per-dialect column types/default values. Durable, readable, no ORM tax — but schema changes always touch a big hand-maintained file.
- **Migrations:** `packages/core/src/db/migrationRunner.ts` runs timestamped scripts (`packages/core/src/migrations/`, 3 to date) inside a transaction with `PRAGMA foreign_keys` toggling and a `migrations` ledger table; scripts are idempotent (`20261218-01-business-invoice-numbering-scope.ts` checks for column existence before `ALTER TABLE`). Migration files are compiled/bundled separately (`scripts/build-migrations.cjs`) for packaging into Docker/Electron.
- **Concurrency is the standout.** `packages/core/src/services/invoices.ts:1054-1090`: `BEGIN IMMEDIATE` (SQLite) vs `BEGIN` + `SELECT ... FOR UPDATE` on the business row (Postgres), a per-connection write serialiser for SQLite (`runInvoiceWrite`, ~line 1018), and business-then-invoice lock ordering with deadlock-avoiding retry. Invoice numbering correctness is the thing most homegrown invoicing apps get wrong; this repo gets it right and documents the invariants in comments (see also recent commits "Fix atomic business invoice numbering and padded quote collisions", 2026-12-19).
- **Snapshots:** invoice client/bank/currency/business/style-profile details are copied into snapshot tables at issue time — correct archival semantics for financial records.
- **Backup story:** thin but honest — `scripts/backup-data.cjs` is a `docker cp` wrapper and root `package.json` exposes `docker:backup-data`; the Docker volumes hold `/app-data`; there is `exportAllData`/`importAllData` for JSON round-trip. **No scheduled/automated backups** — acceptable for desktop, a gap for server deployments.

Data layer score: **A- (8.5/10)**. Migration and locking mechanics exceed commercial norms; backups are manual.

---

## 5. Tests

| Measure | Value |
|---|---|
| Test files (`*.test.*`, `__tests__/`) | 95 across apps/packages |
| Source (.ts/.tsx, non-test) | ~400 |
| Vitest unit/integration | jsdom, coverage-gated at **80% lines/functions/statements/branches** across renderer, desktop, server, core (`vitest.config.ts:26-30`); CI enforces (`npm run test:coverage`, `.github/workflows/main.yml`) |
| E2E (Playwright) | **2 specs, 71 lines total** — `e2e/desktop/electron.spec.ts` (7 lines: launches shell, asserts a non-devtools window appears) and `e2e/web/v2-layout.spec.ts` (59 lines: creates two DBs via the REST API, restarts browser, asserts the right layout record reappears) |

**Assessment:** the unit story is real — service-level tests for SQL/migrations (`packages/core/src/db/__tests__`, `services/__tests__`, `migrations/__tests__`), renderer component tests co-located per feature, `apps/renderer/src/mocks/` with an MSW-style mock API, and tests for the desktop preload and IPC layers. But the pyramid is inverted where it matters for you: **no E2E coverage of invoice creation, numbering, PDF preview, or any user journey**. One e2e spec doesn't even render a page (it uses the `request` fixture only). The 80% unit gate cannot catch a broken design system regression, a routing change, or aRenderer/IPC contract drift that only manifests at runtime. Tests score: **B (7/10)**.

---

## 6. Dependencies & Lockfile Health

- ~2,220 packages resolved in a single root `package-lock.json` (workspace rule from `AGENTS.md`: no per-workspace lockfiles). Pinned via `overrides` where needed.
- Stack is current, not stale: Electron ^44.2.0, React ^19.3.1, Vite ^8.4.1, TypeScript ~6.0.3, ESLint ^10, Express ^5.3, MUI ^9.x, RTK ^2.12, Playwright ^1.65, sqlite3 ^6.0.1, react-pdf, exceljs, dompurify.
- **Dependency hygiene is demonstrably active:** 160 Dependabot commits in `git log`, plus targeted `overrides` pinning security-relevant transitive deps (semver, minimatch, tar, websocket-driver, dompurify, serialize-javascript, app-builder-lib/global-agent). This is a maintainer who ships patch responses.
- Caveats worth knowing, none blocking: (1) `sqlite3` needs an Electron rebuild (`scripts/postinstall.cjs`, `SKIP_ELECTRON_REBUILD` in `Dockerfile`) — native-module friction at every Electron major upgrade; `better-sqlite3` would be the modern choice but swapping is not worth it for you; (2) the **root `dependencies` entry for `sqlite3`** is load-bearing for packaging (see A1) — removing it breaks the packaged app silently; (3) MUI 9 + React 19 is a recent pairing; expect occasional minor breakage on upgrades.
- No `npm audit`/install was run (read-only constraint); advisories should be re-checked at fork time with `npm audit --package-lock-only`.

Dependency score: **A- (8.5/10)**.

---

## 7. Repository Hygiene

- **Community files, all present and decent:** `CONTRIBUTING.md`, `code-of-conduct.md`, `SECURITY.md` (private GitHub advisory reporting, scope list, disclosure guidance), `LICENSE` (MIT) plus `LICENSE-DISCLAIMER.md`, `.github/ISSUE_TEMPLATE/` (bug report + feature request templates), `PULL_REQUEST_TEMPLATE.md`, `.github/FUNDING.yml`, `dependabot.yml`.
- **CI (`.github/workflows/`):** `main.yml` (PR: npm ci → build migrations → coverage-gated tests → ESLint → Prettier), `release.yml` (tagged artifacts on Windows/Linux runners), `docker-publish.yml` (image to GHCR), `pages.yml` (docs site to GitHub Pages, `onBrokenLinks: 'throw'`). Sensible, minimal permissions blocks (`contents: read`).
- **Docs:** 36 markdown pages in `docs/` served by a Docusaurus site (`apps/website`); per-feature user guides, an honest 540-line changelog (`docs/history.md`, human-written, release-by-release), development docs. Coverage of features appears complete (guides exist for every entity incl. e-invoices, layouts, presets, style profiles).
- **Release process:** script-driven per OS (`release:win/linux/mac` in root `package.json`) with electron-builder config in `apps/desktop/electron-builder.yml`; tags `v3.x` present through `v3.4.0`; version synced by `scripts/sync-version.cjs` (3.5.0 on main).
- **Hygiene score: A (9/10).** Missing only CodeQL/secret-scanning and a top-level test docs page.

---

## 8. Fork-and-Improve Assessment (for Witch Daddy Labs)

**Where the leverage is:**

- `apps/renderer/src/shared/components/layout/` — the `CRUDPageRTK` page shell, theming, and feedback components are the product's design system. Restyle/rebuild here and ~15 entity pages inherit it.
- `apps/renderer/src/shared/api/*Api.ts` — RTK Query + `platformApi` means you can rework screens with zero risk to data plumbing.
- `apps/renderer/src/i18n/` — 6 language files, auto-sorted by `scripts/sort-i18n.js`, all copy in `t()` keys; a rework that changes labels has a single systematic place to do it.
- `packages/pdf/` — PDF generation is a separate package; if the UX rework includes document design, it's isolated by design.

**What will bite early:**

1. **No e2e net under a visual rework** (§5) — write Playwright journeys for the top 5 flows first.
2. **Layout builder generation sprawl** (§1.3 A4) — pick V2, understand the layout JSON contract (`docs/guides/layout-json.md`, `packages/contracts/src/types/layouts.ts`), and avoid touching V1 or the migration paths unless a user flow forces it.
3. **The `invoices.ts` monolith** (§2.2) — any UX work that changes invoice fields lands in a 1,680-line file with concurrency invariants; read the lock comments (~`services/invoices.ts:1069`) before editing.
4. **Schema changes** flow through `setup.ts` + a migration file; the double-write is mechanical but easy to half-do; tests exist for migrations — keep them green.

**Leave alone:** the SQLite/Postgres adapter duality (unless you only ever ship desktop — then consider deleting pg later, never first), e-invoice XML compliance (it's done and certified-ish; don't destabilise it), Docker/nginx deployment, the auto-updater, and three years of `docs/history.md` changelog discipline (keep appending to it — it's a fork asset).

---

## 9. Upstream Contribution Options

- **CONTRIBUTING.md is permissive and standard:** fork → branch (`feature/{issue}-{name}` / `bugfix/...`) → `npm install` → `npm test` → PR with clear title; PRs reviewed "within 5 days"; ESLint/Prettier enforced; contributions licensed MIT. **No CLA and no DCO/sign-off requirement** — nothing legally complicated about contributing back or carrying changes in your fork (MIT also lets you keep changes private indefinitely).
- **Entry points are good:** issue templates for bugs and features, a real Code of Conduct, `SECURITY.md` for private disclosure, Dependabot-driven "update dependency" PRs historically merged quickly, and an active maintainer (primary author Evaldas L.; a handful of external contributors with merged commits — Jay Hemnani, StephenGrosjean, Matt Van Horn, others).
- Upstream is **active and current** (latest commit 2026-12-24; your fork is level with upstream `main`) — expect a steady merge burden if you track upstream, which is a *good* problem (continued security patches) as long as your rework stays in the renderer where merge conflicts stay local.
- Practical route for Witch Daddy Labs: route design-system restyling through PRs that only touch `apps/renderer/src/shared/components/**` + i18n — the narrowest, most reviewable diff shape for this maintainer.

---

## Verdict: Scored Summary

| Dimension | Score | One-line justification |
|---|---|---|
| Architecture | **9/10** | Contracts-first monorepo; single platform seam in the renderer; narrow typed preload. |
| Code quality | **9/10** | `strict: true` everywhere, zero `any`, zero TODO/FIXME, consistent error envelope; `invoices.ts` monolith is the one wart. |
| Security | **7.5/10** | Electron defaults correctly hardened, parameterised SQL, hardened Docker posture; hand-escaped filter interpolation and unauthenticated web mode are the caveats. |
| Tests | **7/10** | Genuine 80%-gated unit/integration coverage vs 95 test files; e2e is 2 specs / 71 lines — effectively absent. |
| Docs | **9/10** | 36-page Docusaurus site, honest changelog, development docs; missing a "how to test this repo" page. |
| **Overall** | **8.3/10** | Fork-ready. The codebase will not fight a UX rework; the test pyramid will. |

### Top findings

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | **major** | Filter WHERE/HAVING clauses build SQL by string interpolation with manual `''` escaping (and an unescaped date-range branch), reachable from web-mode query params. | `packages/core/src/utils/filterFunctions.ts` (all branches; date branch ~line 37) | Return `{sql, params}` pairs from filter builders and bind values with `?` in every call site (`services/*.ts`). |
| 2 | **major** | E2E coverage is effectively absent (2 specs, 71 lines, no invoice-creation/PDF/numbering journey) while CI's only behavioural gate is unit coverage — highest-risk gap for the planned UX rework. | `e2e/desktop/electron.spec.ts`, `e2e/web/v2-layout.spec.ts` | Add Playwright journeys for create-invoice, convert-quote, apply-payment, PDF preview, and layout-switch before the rework begins. |
| 3 | **major** | Web server has no authentication — any client that can reach the port can enumerate (`GET /api/databases`) and open arbitrary local SQLite files in `app-data/`. Fine for localhost/nginx-published Docker, dangerous if ever exposed. | `apps/server/controllers/database.ts:16-24, 46-94` | Document the trust boundary as a hard deployment invariant, and/or add an optional shared-secret env (`WEBSERVER_TOKEN`) checked in `requireDB`, and an allowlist for `GET /api/databases`. |
| 4 | **minor** | `shell.openExternal` is invoked with an unvalidated URL in the main process (all current call sites are hardcoded, so no live risk). | `apps/desktop/main/ipc/index.ts:16-18` | Allowlist `https:` and the project's own hosts before calling `shell.openExternal`. |
| 5 | **minor** | `getDatabaseList` in the Electron preload always returns an empty list while web returns real data — same UI code, silently different behaviour per platform. | `apps/desktop/preload/preload.ts:76` | Implement the desktop side (read the data directory) or make the renderer treat `[]` as unsupported and hide the database picker on desktop. |
| 6 | **minor** | `packages/core/src/services/invoices.ts` is a 1,680-line monolith holding entity CRUD, snapshot duplication, numbering, transactions, and locking invariants. | `packages/core/src/services/invoices.ts` | Split into `invoiceCrud.ts`, `invoiceNumbering.ts`, `invoiceDuplication.ts` behind the existing exports; pure mechanical move, no behavioural change. |
| 7 | **minor** | Three layout-builder generations (`LayoutBuilder`, `V1LayoutBuilder`, `V2LayoutBuilder` ≈ 1,730 combined lines) coexist with preview variants — confusion and dead-code risk during the design rework. | `apps/renderer/src/pages/layouts/` | Map call sites to the current generation, mark the others deprecated in code comments, and remove after the rework stabilises. |
| 8 | **minor** | Preload exposes a dead `ping: () => console.log('pong')` debug leftover. | `apps/desktop/preload/preload.ts:39` | Delete it and its contract entry. |
| 9 | **minor** | Root `package.json` `dependencies` contains `sqlite3` purely as an electron-builder packaging workaround; removing it silently ships a broken app. | `package.json:17` + `AGENTS.md` exception | Keep it, but also encode the check as a CI packaging assertion (asar list must contain `sqlite3`) so the workaround is enforced, not just documented. |
| 10 | **minor** | Backups are manual (`scripts/backup-data.cjs` is a `docker cp` wrapper); no scheduled backup or retention for server deployments. | `scripts/backup-data.cjs`, `docker-compose*.yml` | Add a documented cron/sidecar example to the docs site with retention, and surface `docker:backup-data` in the deployment guide. |

**Final recommendation:** proceed with the fork. Sequence: (1) write the e2e journeys from finding 2; (2) rebase the renderer design system (`apps/renderer/src/shared/components/layout/`), leaving core, contracts, and PDF alone; (3) contribute filter parameterisation (finding 1) upstream — it's a small, reviewable, maintainer-friendly PR that also protects your fork.
