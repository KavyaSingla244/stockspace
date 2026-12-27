# StockSpace

> Multi-tenant inventory management SaaS with a **multi-agent LLM pipeline** for natural-language search and demand forecasting — real-time stock tracking, role-based access, and print-ready reporting. Built with React + Firebase + Gemini.

**[Live Demo](https://stock-manager-b22c0.web.app)** · **[Repository](https://github.com/KavyaSingla244/stockspace)**

---

## The Problem

Most businesses in India track inventory in WhatsApp messages, paper registers, or a shared Excel file. When that file gets corrupted, when two people edit it at the same time, or when the person who maintains it leaves — the business loses its entire stock history with no recovery path.

The tools that do exist fall into two categories: **too simple** (basic add/subtract with no audit trail, no roles, no analytics) or **too expensive and complex** (Zoho Inventory, Tally, Vyapar — built for accountants, not shop floor staff, and priced per user per month).

StockSpace sits in the gap: a real multi-tenant SaaS with role-based access, a per-user audit trail, and an **agentic AI layer** for forecasting and search — but with a UI that a shop manager can use without training, accessible from any phone, and free to use.

### What makes it different

| | Typical free tools | StockSpace |
|---|---|---|
| Multi-user with roles | ❌ single user or no role enforcement | ✅ Admin / Manager / Viewer roles |
| Audit trail | ❌ last write wins, no history | ✅ append-only log, every change attributed to a user and written atomically with the stock change |
| Low-stock alerting | ❌ generic threshold or none | ✅ per-product `minStock` separate from supplier MOQ |
| Demand forecasting | ❌ none | ✅ Gemini AI predicts days-to-stockout from 14-day history |
| Natural language search | ❌ none | ✅ multi-agent pipeline with self-critique and validation |
| Mobile experience | ❌ squeezed desktop table | ✅ purpose-built card layouts for every page |
| Data isolation | ❌ shared database, no tenancy | ✅ multi-tenant — every document is scoped to an `orgId` |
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
| AI / LLM Orchestration | Google Gemini 1.5 Flash — multi-agent pipeline, structured JSON output, prompt engineering, response validation |
| File Processing | SheetJS — client-side Excel import/export |
| Charts | Recharts |
| Testing | Jest (fully mocked Firestore — no live DB calls) |
| CI/CD | GitHub Actions — runs on every push to `main` |
| Hosting | Firebase Hosting + CDN |

---

## Features

### AI Features (Gemini API) — Multi-Agent Architecture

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
- Every product, log entry and user is scoped to an `orgId`, and all queries filter on it
- Three roles: **Admin**, **Manager**, **Viewer**
- Activity log is append-only in normal use; Admins can purge entries older than a chosen date, and renaming a product rewrites its name in past entries
- Everything users type is HTML-escaped before it goes into printed reports, which blocks stored XSS through product names or notes
- OAuth error handling — benign popup events silently ignored; genuine failures surfaced clearly

### Reporting & Export
- **Print-ready reports** — inventory snapshot, order statement, activity log, product history, analytics — all via a shared `printUtils.js`, zero PDF library, zero server roundtrip
- **Excel export** — every table exports to `.xlsx` via SheetJS, respecting active filters
- **Bulk Excel import** — with preview, row validation, duplicate detection, and batch Firestore writes (499 ops/batch)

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

**Cursor-based pagination on logs** — historical data doesn't need real-time updates. `onSnapshot` on a large collection re-delivers the full result set on every change. `getDocs` + `startAfter()` fetches only the requested page once.

**Client-side print** — writing clean HTML to a popup and calling `window.print()` hands rendering, pagination, and printer selection to the OS print pipeline. No PDF library, no server, works identically across browsers.

**Mocked Firestore in tests** — unit tests verify business logic, not Firebase's SDK. The suite runs in milliseconds with no network access, no Firebase project, and no credentials — including in CI.

**Gemini 24h cache** — forecasts are written to `forecasts/{orgId}_{productId}` in Firestore after each Gemini call. Subsequent reads (Dashboard, Order Statement) hit the cache — Gemini is called at most once per product per day regardless of how many users are active.

---

## Known Limitations & Roadmap

These are known gaps, listed openly. They're the next pieces of work:

- **The Gemini key is in the client bundle.** `REACT_APP_*` variables are compiled into the JavaScript, so the key can be pulled out in the browser. Plan: move all LLM calls into a Cloud Function with per-org rate limiting.
- **Firestore Security Rules aren't in this repo yet.** Role and tenant checks currently live in the client. Plan: commit `firestore.rules` and test it against the emulator with `@firebase/rules-unit-testing`.
- **Adding a team member happens on the client.** `createUserWithEmailAndPassword` in the browser switches the admin's session to the new user, and removing a member doesn't delete their Auth account. Plan: an Admin SDK Cloud Function that creates the user, sets the role as a custom claim, and sends an invite.
- **Signup isn't atomic.** The organization and user documents are two separate writes. Plan: a batched write, or create both in a Cloud Function.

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
REACT_APP_GEMINI_API_KEY=...
```

```bash
npm start                                          # dev server
npm test                                           # watch mode
npm test -- --coverage --watchAll=false            # single run + coverage
npm run build && firebase deploy                   # production deploy
```

**Required Firebase services:** Firestore, Authentication (Email/Password + Google + GitHub), Hosting

---

## Testing

```
Module                    | Lines | Branches | What it protects
--------------------------|-------|----------|------------------
utils/stockUtils.js       | 77.6% | 85%      | Transaction math, negative-stock guard, log written inside the transaction
utils/analyticsUtils.js   | 100%  | 93.6%    | Velocity, revenue, margin, dead-stock calculations
utils/forecastUtils.js    | 68.5% | 60.9%    | Model-output validation, no caching of failed/malformed responses
utils/printUtils.js       | 100%  | 90%      | HTML escaping of all user-supplied report content
components/AddProductModal | 95.1% | 90%      | Duplicate detection, validation, Excel import parsing
```

CI runs the full suite on every push and PR to `main` via GitHub Actions — no third-party service, free for public repositories.

---

## Project Structure

```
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
│   ├── UserManagement.js
│   ├── Settings.js
│   ├── LandingPage.js
│   ├── Login.js / Signup.js
│   └── PrivacyPolicy.js / TermsOfService.js
└── utils/
    ├── stockUtils.js           # all Firestore writes, TRANSACTION_TYPES
    ├── stockUtils.test.js
    ├── analyticsUtils.js       # sales/revenue/margin calculations
    ├── analyticsUtils.test.js
    ├── aiPipeline.js           # multi-agent orchestration: Gatekeeper → Coordinator → Specialist → Critic → Validator
    ├── forecastUtils.js        # Gemini API, 24h Firestore cache
    └── printUtils.js           # shared browser print utility
```

---

*Built with React, Firebase, and a multi-agent Gemini pipeline. Tested with Jest. Designed for real businesses.*