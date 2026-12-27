# StockSpace

> Multi-tenant inventory management SaaS with a **multi-agent LLM pipeline** for natural-language search and demand forecasting — real-time stock tracking, role-based access, and print-ready reporting. Built with React + Firebase + Gemini.

**[Live Demo](https://stock-manager-b22c0.web.app)** · **[Repository](https://github.com/KavyaSingla244/stockspace)**

---

## The Problem

Most businesses in India track inventory in WhatsApp messages, paper registers, or a shared Excel file. When that file gets corrupted, when two people edit it at the same time, or when the person who maintains it leaves — the business loses its entire stock history with no recovery path.

The tools that do exist fall into two categories: **too simple** (basic add/subtract with no audit trail, no roles, no analytics) or **too expensive and complex** (Zoho Inventory, Tally, Vyapar — built for accountants, not shop floor staff, and priced per user per month).

StockSpace sits in the gap: a real multi-tenant SaaS with database-enforced roles, a tamper-resistant audit trail, and an **agentic AI layer** for forecasting and search — but with a UI that a shop manager can use without training, accessible from any phone, and free to use.

### What makes it different

| | Typical free tools | StockSpace |
|---|---|---|
| Multi-user with roles | ❌ single user or no role enforcement | ✅ Admin / Manager / Viewer, enforced by Firestore Security Rules |
| Audit trail | ❌ last write wins, no history | ✅ append-only log, enforced by the rules: stock can't change without a matching entry, and entries can't be edited or deleted |
| Low-stock alerting | ❌ generic threshold or none | ✅ per-product `minStock` separate from supplier MOQ |
| Demand forecasting | ❌ none | ✅ Gemini AI predicts days-to-stockout from 14-day history |
| Natural language search | ❌ none | ✅ multi-agent pipeline with self-critique and validation |
| Mobile experience | ❌ squeezed desktop table | ✅ purpose-built card layouts for every page |
| Data isolation | ❌ shared database, no tenancy | ✅ multi-tenant — every read and write is checked against the caller's org by the rules |
| Transaction types | ❌ add / subtract | ✅ Sale, Restock, Write-off, Return, Adjustment — each tracked separately so analytics are meaningful |

---

## Demo

### AI Search — Natural Language Activity Log
![AI Search Demo](./docs/AI-Search-bar.gif)

### Mobile Sign-In Flow
![Mobile Sign-In](./docs/SignInPage-MobileUI.gif)

---

## Screenshots

| Dashboard | Dashboard Features |
|---|---|
| ![Dashboard](./docs/DashboardAnalytics.png) | ![Features](./docs/DashboardFeatures.png) |

| Inventory Analytics | Value & Sales |
|---|---|
| ![Inventory Analytics](./docs/Inventory-Analytics.png) | ![Value & Sales](./docs/ValuesAndSales-Analytics.png) |

| Activity Log | Mobile Dashboard |
|---|---|
| ![Activity Log](./docs/ActivityLog.png) | ![Mobile Dashboard](./docs/MobileUI-Dashboard.png) |

| Mobile Analytics | Mobile Sign-In |
|---|---|
| ![Mobile Analytics](./docs/MobileUI-AnalyticsPage.png) | ![Mobile Sign-In](./docs/SignInPage-MobileUI.gif) |

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React.js, CSS-in-JS, PWA |
| Database | Firebase Firestore (real-time, NoSQL) |
| Auth | Firebase Auth — email/password, Google & GitHub OAuth |
| AI / LLM Orchestration | Gemini 3.5 Flash-Lite via **Firebase AI Logic** (no API key in the client) + **App Check** — multi-agent pipeline, JSON-mode output, response validation |
| File Processing | SheetJS — client-side Excel import/export |
| Charts | Recharts |
| Testing | Jest (fully mocked Firestore — no live DB calls) |
| CI/CD | GitHub Actions — runs on every push to `main` |
| Hosting | Firebase Hosting + CDN |

---

## Features

### AI Features (Gemini via Firebase AI Logic) — Multi-Agent Architecture

StockSpace's AI search isn't a single prompt-and-pray API call — it's a **tiered, multi-agent pipeline** with self-correction and validation built in, designed the way a production LLM feature actually needs to work: fast by default, thorough when it matters, and never silently wrong.

```
User query
    │
    ▼
┌─────────────┐   off-topic / ambiguous → clarify or reject
│ Gatekeeper  │   (classifies intent, zero execution knowledge — security boundary)
└──────┬──────┘
       │ valid inventory query
       ▼
  ┌─────────┐              ┌──────────────────────────────┐
  │  Quick  │  low conf.   │            Deep               │
  │ (1 call)│ ───────────► │  Coordinator → plans tool use │
  └────┬────┘              │  Specialist  → extracts filters│
       │                   │  Critic      → reviews & sends │
       │                   │                back for revision│
       │                   │              (up to 2 rounds)   │
       │                   │  Validator   → final sanity check│
       │                   └────────────┬──────────────────┘
       ▼                                ▼
              Filters applied to UI, with confidence + interpretation shown
```

- **Gatekeeper agent** — isolated classification call with no execution knowledge, so a prompt-injected query can't be tricked into acting, only into being (correctly) rejected
- **Quick tier** — single-call filter extraction with a confidence score; low-confidence results auto-suggest escalating to Deep instead of silently guessing
- **Deep tier** — Coordinator plans which specialist tools a query needs → Filter Specialist extracts structured parameters → Critic agent reviews the output against the original query and can send it back for revision (up to 2 rounds) → Validator agent performs a final logic check before anything touches the UI
- **Closed-vocabulary grounding** — the Specialist is given the org's actual known product groups and users at inference time, so it can only select from what's real instead of hallucinating a category that doesn't exist
- **Live agent progress UI** — Deep tier streams each agent's status (running / done / flagged) to the user in real time, not just a spinner
- **Transparency by design** — every AI-applied filter set shows an "AI interpreted this as…" tag with confidence level and tier used; all filters remain fully manually editable afterward
- **Session-level response caching** — identical queries are served from cache instead of re-hitting the model, with separate TTLs per agent tier (Gatekeeper 10 min, Quick 5 min, Deep 24h — deep results are the most expensive to recompute)
- **Structured output enforcement** — every agent is constrained to a strict JSON schema with defensive multi-pass parsing, so a malformed model response degrades gracefully instead of crashing the UI

### Demand Forecasting
- Predicts days until stockout per product using 14-day sales history; recommends order quantities
- Results cached in Firestore for 24h so Gemini is called at most once per product per day regardless of how many users are active
- AI-suggested restock quantities shown alongside min-stock-based quantities in the Order Statement; user can override per product

### Core Inventory
- **5 transaction types** — Restock, Sale, Write-off, Return, Adjustment — each with correct direction, color coding, and audit trail entry
- **Real-time stock updates** — each stock change and its audit-log entry are written in a single Firestore transaction, so concurrent updates can't lose writes and a log entry can't exist without its stock change (or vice versa)
- **Negative stock protection** — blocked at the transaction level, not just the UI
- **Transaction notes** — optional free-text note per update (200 char); shown in history and log
- **Inline min stock editing** — click the threshold cell to edit in-table; Enter to save

### Multi-Tenancy & Security
- **Security Rules are the backend** — `firestore.rules` checks every read and write against the caller's org and role, so a modified client gets the same answer as the real one. 39 emulator tests cover them (see Testing)
- **Tenant isolation** — another org can't read, query or write your data, even by guessing document IDs
- **Three roles** — **Admin** (everything), **Manager** (inventory), **Viewer** (read-only). Nobody can change their own role or org
- **Invite links** — admins invite by email; the invitee creates their own login from a single-use link that fixes their org and role. A removed member loses access immediately
- **Append-only audit log** — entries can't be edited or deleted by anyone, they're stamped with server time and the real caller, and a stock change is rejected unless a matching entry is written in the same transaction. The one allowed edit is refreshing a renamed product's name, and only to its actual current name
- Everything users type is HTML-escaped before it goes into printed reports, which blocks stored XSS through product names or notes
- OAuth error handling — benign popup events silently ignored; genuine failures surfaced clearly

### Reporting & Export
- **Print-ready reports** — inventory snapshot, order statement, activity log, product history, analytics — all via a shared `printUtils.js`, zero PDF library, zero server roundtrip
- **Excel export** — every table exports to `.xlsx` via SheetJS, respecting active filters
- **Bulk Excel import** — with preview, row validation, duplicate detection, and batched writes that commit each product together with its audit entry

### Analytics
- **Sales Velocity** — units sold per product per day, bar chart, exportable
- **Slow Movers / Overstocked** — configurable thresholds, real-time recompute
- **Revenue & Margin** — best sellers by revenue, per-product margin %, revenue by group (pie chart)
- **Dead Stock** — products with stock on hand but zero sales in period, with capital-at-risk column
- Two-page layout: **Inventory & Stock** and **Value & Sales** — intentionally separated so operational and financial metrics don't compete

### Other
- PWA — installable on Android and iOS, service worker asset caching
- Full mobile layouts — every page has a purpose-built card/sheet UI below 640px, not a squeezed desktop view
- Per-product stock history — paginated drawer/bottom sheet with notes column and print
- Low-stock badge on nav — live count visible from any page, not just Stock

---

## Architecture Decisions

**Multi-agent over single-prompt** — a single "extract filters from this query" call has no way to catch its own mistakes. Splitting classification (Gatekeeper), planning (Coordinator), extraction (Specialist), review (Critic), and final validation (Validator) into isolated agents means each has one job, failures are attributable to a specific stage, and the Critic loop catches errors — like a hallucinated product category — before they ever reach the UI.

**Tiered inference (Quick vs. Deep)** — not every query needs a 5-agent review loop. Quick tier optimizes for latency on simple queries and self-reports confidence; only low-confidence or genuinely ambiguous queries escalate to the full Deep pipeline. This is a cost- and latency-aware design choice, not just a feature toggle.

**Closed-vocabulary grounding to prevent hallucination** — LLMs asked to categorize free text will confidently invent a category if you let them. Passing the org's real product groups and usernames into the prompt at inference time — and instructing the model to fall back rather than guess when there's no match — is a concrete hallucination-mitigation technique, not just prompt polish.

**`minStock` vs `MOQ`** — MOQ is a supplier constraint (minimum you must order). It has no relationship to when stock is "low." Conflating them, as most simple tools do, produces incorrect alerts. `minStock` is a separate per-product operational threshold with MOQ as fallback.

**Audit log written in the same transaction** — the log entry is written with `transaction.set` inside the same `runTransaction` as the stock update. If it used `addDoc` instead, the log write would sit outside the transaction: it could succeed when the stock update fails, and a transaction retry under contention would write duplicate entries.

**Security Rules instead of a server** — Cloud Functions need the paid Blaze plan, so the free Spark plan's Security Rules act as the backend. They can do more than allow or deny: `getAfter()` lets a rule inspect the *whole* batch or transaction it belongs to. That's how the rules require an org and its founding admin profile to be created together, an invite to be consumed in the same batch that uses it, and a stock change to come with a matching log entry, which the product points to through `lastLogId`.

**Invite links instead of admin-created accounts** — creating someone else's login from the browser signs the admin out and would need rules that let users set their own role. An invite instead fixes the org, role and email. Its random ID in the link is what grants access, and it's deleted in the same batch that uses it, so it works once.

**Cursor-based pagination on logs** — historical data doesn't need real-time updates. `onSnapshot` on a large collection re-delivers the full result set on every change. `getDocs` + `startAfter()` fetches only the requested page once.

**Client-side print** — writing clean HTML to a popup and calling `window.print()` hands rendering, pagination, and printer selection to the OS print pipeline. No PDF library, no server, works identically across browsers.

**Mocked Firestore in tests** — unit tests verify business logic, not Firebase's SDK. The suite runs in milliseconds with no network access, no Firebase project, and no credentials — including in CI.

**No API key in the browser** — Gemini calls go through Firebase AI Logic (`firebase/ai`). Firebase's proxy adds the key it holds server-side, and App Check (Fraud Defense, formerly reCAPTCHA Enterprise) rejects requests that don't come from this app. A `prebuild` check refuses to build while a `REACT_APP_GEMINI_API_KEY` is set, because Create React App embeds *every* `REACT_APP_*` variable in the bundle wherever a library reads `process.env` as an object, and the Firebase SDK does. Removing the code isn't enough; the variable has to go too.

**Gemini 24h cache** — forecasts are written to `forecasts/{orgId}_{productId}` in Firestore after each Gemini call. Subsequent reads (Dashboard, Order Statement) hit the cache — Gemini is called at most once per product per day regardless of how many users are active.

---

## Known Limitations & Roadmap

These are known gaps, listed openly. They're the next pieces of work:

- **No per-org AI quotas.** App Check stops scripts outside the app, and Firebase AI Logic has a per-user rate limit, but a signed-in user of a real org could still use up the shared Gemini quota. Plan: count calls per org in Firestore and check the count before calling.
- **A removed member's login still exists.** Removing them deletes their profile, which revokes all data access through the rules, but deleting the Auth account itself needs the Admin SDK.
- **Products aren't yet guaranteed to be logged when they're created or deleted.** The app always writes the log entry in the same batch, but the rules enforce that only for stock *changes*.

---

## Local Setup

```bash
git clone https://github.com/KavyaSingla244/stockspace.git
cd stockspace
npm install
```

Create a `.env` file in the root:

```env
REACT_APP_FIREBASE_API_KEY=...
REACT_APP_FIREBASE_AUTH_DOMAIN=...
REACT_APP_FIREBASE_PROJECT_ID=...
REACT_APP_FIREBASE_STORAGE_BUCKET=...
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=...
REACT_APP_FIREBASE_APP_ID=...
REACT_APP_RECAPTCHA_SITE_KEY=...   # App Check (Fraud Defense / reCAPTCHA Enterprise site key, public by design)
# REACT_APP_GEMINI_MODEL=...       # optional; defaults to gemini-3.5-flash-lite
```

There's no Gemini key here: the Gemini key is held by Firebase AI Logic in your Firebase project. Turn it on once in the Firebase console under **AI Logic → Get started**, and pick the **Gemini Developer API**. If a `REACT_APP_GEMINI_API_KEY` is set, `npm run build` refuses to run.

```bash
npm start                                          # dev server (your Firebase project)
npm test                                           # unit tests, watch mode
npm test -- --coverage --watchAll=false            # unit tests, single run + coverage
npm run test:rules                                 # Security Rules tests on the emulator (needs Java 11+)
npm run build && firebase deploy                   # production deploy (hosting + firestore.rules)
```

**Run the whole app locally with no Firebase project.** These start local Auth and Firestore emulators with `firestore.rules` applied, then point the app at them:

```bash
npm run emulators          # terminal 1
npm run start:emulators    # terminal 2
```

**Required Firebase services:** Firestore, Authentication (Email/Password + Google + GitHub), Hosting

---

## Testing

```
Module                    | Lines | Branches | What it protects
--------------------------|-------|----------|------------------
utils/stockUtils.js       | 95%   | 90.5%    | Transaction math, negative-stock guard, log written inside the transaction, lastLogId
utils/accountUtils.js     | 100%  | 80.6%    | Signup/invite/deletion issue exactly the batches the rules expect
utils/analyticsUtils.js   | 100%  | 93.6%    | Velocity, revenue, margin, dead-stock calculations
utils/aiPipeline.js       | 93.3% | 82.1%    | Critic revision loop, validator warnings, retries, fallbacks, caching
utils/gemini.js           | 100%  | 81.3%    | AI Logic call config (JSON mode, no key), defensive JSON parsing
utils/forecastUtils.js    | 62.2% | 60%      | Model-output validation, no caching of failed/malformed responses
utils/printUtils.js       | 100%  | 90%      | HTML escaping of all user-supplied report content
components/AddProductModal | 94.8% | 90.4%    | Duplicate detection, validation, Excel import parsing
```

**Security Rules: 39 tests against the Firestore emulator** (`rules-tests/`). They use the same batches and transactions as the app, and cover:
- tenant isolation (reads, queries and writes across orgs)
- every role boundary
- signup: you can't make yourself admin of an existing org
- invites: you can't upgrade the role, reuse the link, or use someone else's link
- the audit trail: stock can't change without a matching entry, entries can't be forged, edited or deleted
- batch sizes the app relies on (249-product imports, 499-entry renames)

To make sure the tests catch real problems, they were checked against deliberately weakened rules. With everything open, all 30 "must be denied" tests fail.

CI runs both suites on every push and PR to `main` via GitHub Actions: unit tests, and rules tests on the emulator. No Firebase project or credentials needed.

---

## Project Structure

```
firestore.rules                 # Security Rules — the app's backend
rules-tests/
└── firestore.rules.test.mjs    # 39 emulator tests for the rules
src/
├── __mocks__/                  # Firestore mock for Jest
├── components/
│   ├── AddProductModal.js      # manual + bulk import, duplicate detection
│   ├── AddProductModal.test.js
│   ├── Layout.js               # shell, nav, live low-stock badge
│   └── ProductHistory.js       # paginated per-product drawer
├── context/
│   └── AuthContext.js
├── pages/
│   ├── Dashboard.js            # stats, AI forecast, sales chart, inventory value
│   ├── StockPage.js            # stock table, 5 transaction types, notes
│   ├── OrderStatement.js       # restock list with AI quantities
│   ├── ActivityLog.js          # paginated log, NL search, multi-filter
│   ├── Analytics.js            # velocity, revenue, margin, dead stock
│   ├── UserManagement.js       # roles, invite links, pending invites
│   ├── Settings.js
│   ├── LandingPage.js
│   ├── Login.js / Signup.js
│   └── PrivacyPolicy.js / TermsOfService.js
└── utils/
    ├── stockUtils.js           # inventory writes, TRANSACTION_TYPES
    ├── accountUtils.js         # signup, invites, membership, account deletion
    ├── stockUtils.test.js
    ├── analyticsUtils.js       # sales/revenue/margin calculations
    ├── analyticsUtils.test.js
    ├── aiPipeline.js           # multi-agent orchestration: Gatekeeper → Coordinator → Specialist → Critic → Validator
    ├── gemini.js               # Firebase AI Logic wrapper (JSON mode) + JSON parsing
    ├── forecastUtils.js        # demand forecast prompt, 24h Firestore cache
    └── printUtils.js           # shared browser print utility
```

---

*Built with React, Firebase, and a multi-agent Gemini pipeline. Tested with Jest. Designed for real businesses.*