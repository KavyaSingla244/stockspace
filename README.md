# StockSpace

> Multi-tenant inventory management SaaS — real-time stock tracking, AI-powered demand forecasting, role-based access, and print-ready reporting. Built with React + Firebase.

**[Live Demo](https://stock-manager-b22c0.web.app)** · **[Repository](https://github.com/KavyaSingla244/stockspace)**

---

## The Problem

Most businesses in India track inventory in WhatsApp messages, paper registers, or a shared Excel file. When that file gets corrupted, when two people edit it at the same time, or when the person who maintains it leaves — the business loses its entire stock history with no recovery path.

The tools that do exist fall into two categories: **too simple** (basic add/subtract with no audit trail, no roles, no analytics) or **too expensive and complex** (Zoho Inventory, Tally, Vyapar — built for accountants, not shop floor staff, and priced per user per month).

StockSpace sits in the gap: a real multi-tenant SaaS with proper role enforcement, a tamper-proof audit trail, and AI-powered forecasting — but with a UI that a shop manager can use without training, accessible from any phone, and free to use.

### What makes it different

| | Typical free tools | StockSpace |
|---|---|---|
| Multi-user with roles | ❌ single user or no role enforcement | ✅ Admin / Manager / Viewer, enforced at DB level |
| Audit trail | ❌ last write wins, no history | ✅ immutable log, every change attributed to a user |
| Low-stock alerting | ❌ generic threshold or none | ✅ per-product `minStock` separate from supplier MOQ |
| Demand forecasting | ❌ none | ✅ Gemini AI predicts days-to-stockout from 14-day history |
| Mobile experience | ❌ squeezed desktop table | ✅ purpose-built card layouts for every page |
| Data isolation | ❌ shared database, no tenancy | ✅ true multi-tenant — orgs are cryptographically isolated |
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
| AI | Google Gemini 1.5 Flash — demand forecasting, NL search |
| File Processing | SheetJS — client-side Excel import/export |
| Charts | Recharts |
| Testing | Jest (fully mocked Firestore — no live DB calls) |
| CI/CD | GitHub Actions — runs on every push to `main` |
| Hosting | Firebase Hosting + CDN |

---

## Features

### AI Features (Gemini API)
- **Demand Forecasting** — predicts days until stockout per product using 14-day sales history; recommends order quantities; results cached in Firestore for 24h so Gemini is called at most once per product per day
- **Natural Language Activity Search** — type "who sold the most last week" or "write-offs by Rahul" and the AI pre-populates all filters automatically; shows an "AI interpreted this as…" transparency tag; manual filters remain fully editable after
- **AI Order Quantities** — Order Statement shows AI-suggested restock qty alongside the min-stock-based qty; user can override per product; final totals update instantly

### Core Inventory
- **5 transaction types** — Restock, Sale, Write-off, Return, Adjustment — each with correct direction, color coding, and audit trail entry
- **Real-time stock updates** — atomic Firestore transactions prevent race conditions across concurrent users
- **Negative stock protection** — blocked at the transaction level, not just the UI
- **Transaction notes** — optional free-text note per update (200 char); shown in history and log
- **Inline min stock editing** — click the threshold cell to edit in-table; Enter to save

### Multi-Tenancy & Security
- Every org's data is fully isolated — `orgId` scoped at both app and Firestore Security Rules level
- Three roles enforced server-side: **Admin**, **Manager**, **Viewer**
- Activity log is **permanently immutable** — `update` and `delete` blocked at rules level for all roles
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

**`minStock` vs `MOQ`** — MOQ is a supplier constraint (minimum you must order). It has no relationship to when stock is "low." Conflating them, as most simple tools do, produces incorrect alerts. `minStock` is a separate per-product operational threshold with MOQ as fallback.

**Immutable audit log** — `update` and `delete` are blocked at Firestore rules level, not just the UI. No client code can bypass this regardless of role.

**Cursor-based pagination on logs** — historical data doesn't need real-time updates. `onSnapshot` on a large collection re-delivers the full result set on every change. `getDocs` + `startAfter()` fetches only the requested page once.

**Client-side print** — writing clean HTML to a popup and calling `window.print()` hands rendering, pagination, and printer selection to the OS print pipeline. No PDF library, no server, works identically across browsers.

**Mocked Firestore in tests** — unit tests verify business logic, not Firebase's SDK. The suite runs in milliseconds with no network access, no Firebase project, and no credentials — including in CI.

**Gemini 24h cache** — forecasts are written to `forecasts/{orgId}_{productId}` in Firestore after each Gemini call. Subsequent reads (Dashboard, Order Statement) hit the cache — Gemini is called at most once per product per day regardless of how many users are active.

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
utils/stockUtils.js       | 100%  | 93.3%    | Transaction math, negative-stock guard, audit log correctness
utils/analyticsUtils.js   | 98.6% | 93.6%    | Velocity, revenue, margin, dead-stock calculations
components/AddProductModal | 92.6% | 90%      | Duplicate detection, validation, Excel import parsing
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
    ├── forecastUtils.js        # Gemini API, 24h Firestore cache
    └── printUtils.js           # shared browser print utility
```

---

*Built with React, Firebase, and Gemini. Tested with Jest. Designed for real businesses.*