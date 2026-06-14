# StockSpace

> A cloud-based, multi-tenant inventory management SaaS application built for small to medium businesses — real-time stock tracking, intelligent low-stock alerting, granular transaction logging, and sales analytics, accessible from any device with zero installation beyond a one-time PWA setup.

**Live Demo:** [https://stock-manager-b22c0.web.app](https://stock-manager-b22c0.web.app)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js (SPA), CSS-in-JS, PWA (service worker + manifest) |
| Backend & Database | Google Firebase Firestore (NoSQL, real-time) |
| Authentication | Firebase Authentication (email/password, password reset, re-auth) |
| Hosting | Firebase Hosting with global CDN |
| File Processing | SheetJS (xlsx) — client-side Excel import/export, no server needed |
| Charts | Recharts — composable React chart library |
| Security | Firestore Security Rules — server-side role and org enforcement |

---

## Architecture

### Multi-Tenancy
StockSpace is a true multi-tenant SaaS platform. Every business that signs up receives a fully isolated organization workspace. All data — products, activity logs, users — is tagged with a unique `orgId` and filtered at both the application and database security rule level. Organizations have complete data privacy from one another. No user from one organization can read or write data belonging to another, even with direct API access.

### Data Model
```
organizations/{orgId}    — business name, owner
users/{userId}           — name, email, role, orgId
products/{productId}     — name, group, stock, moq, minStock, orgId
activityLog/{logId}      — full audit entry with orgId, transactionType, delta, signed change
```

### Security Model (Firestore Rules)
- All reads and writes require authentication
- Every collection is protected by server-side rules verifying `orgId` ownership
- Role checks (`admin`, `manager`, `viewer`) are enforced at the database level, not just the UI
- Managers can update stock but cannot create, delete, or manage products or users
- Viewers have read-only access across all pages
- Activity log entries are **permanently immutable** — `update` and `delete` operations are blocked at the rules level for all roles including admin, providing a tamper-proof audit trail
- Password changes and account deletion require re-authentication

---

## Features

### 1. Authentication & Onboarding
- Public signup flow — any business creates a free account with business name, user name, email, and password
- First user of each organization is automatically assigned the Admin role
- Login with email and password
- Forgot password — sends a Firebase password reset email
- All authentication handled by Firebase Auth with industry-standard security

---

### 2. Real-Time Stock Update
The core feature of the application. A full-page product table allows staff to update stock levels with minimal friction.

**Transaction Type System** — replaces the old blunt Add/Subtract toggle with semantically correct transaction types:

| Type | Direction | Use Case |
|---|---|---|
| Restock | + | Received new stock from supplier |
| Sale | - | Sold to customer |
| Write-off | - | Expired, damaged, or lost stock |
| Return | + | Customer return |
| Adjustment | ± | Manual correction of stock count (signed delta) |

- **Transaction selector** — color-coded pill buttons, one click to switch mode
- **Context banner** — always shows the active transaction type and its description
- **Enter-to-update** — type a quantity and press Enter to instantly commit
- **Focus advance** — after a successful update, focus moves to the next product's input for rapid sequential entry
- **Atomic transactions** — all stock updates use Firestore transactions, preventing data corruption from simultaneous multi-user writes
- **Negative stock protection** — subtracting more than current stock is blocked with a clear error message
- **Signed adjustment** — adjustment mode accepts positive or negative integers; all other types accept positive integers only and apply direction automatically

---

### 3. Product Management
- Add products manually via modal (name, group, stock, MOQ, min stock threshold)
- **Duplicate detection** — before creating, queries Firestore for existing products with the same name; shows a yellow warning with "Add Anyway" / "Cancel" — soft block, not hard block
- **Edit product** — inline edit modal for name, group, MOQ, and min stock threshold; stock is intentionally excluded and can only be changed via transactions
- **Delete product** — admin-only, with confirmation dialog; deletion is logged to the activity log with full context
- Bulk import products from Excel (`.xlsx`, `.xls`) using SheetJS — supports case-insensitive column headers (`name`, `group`, `stock`, `moq`, `minStock`)
- **Bulk duplicate detection** — before committing a bulk import, checks all product names against existing inventory and shows all duplicates as badges with a confirm flow
- Preview imported data before committing, with row-level validation and error reporting
- Batch writes to Firestore in chunks of 499 for imports exceeding Firestore's single batch limit
- Export full inventory to Excel — respects active filters and search
- Search by product name
- **Multi-select group filter** — toggle multiple groups simultaneously; "All" clears selection; active count hint shown
- Sort by any column (name, group, stock, min stock, MOQ) with ascending/descending toggle
- **Inline min stock editing** — click the Min Stock cell to edit the threshold directly in the table; Enter to save, Escape to cancel

---

### 4. Stock Threshold System (Min Stock vs MOQ)

A key architectural improvement over naive inventory tools:

| Field | Meaning |
|---|---|
| `MOQ` | Minimum Order Quantity — supplier constraint, how much you must order at once |
| `minStock` | Per-product low-stock threshold — the point at which YOU consider stock low |

- Products are flagged **LOW** when `stock < minStock` (not MOQ)
- If `minStock` is not set, falls back to `moq` for backwards compatibility
- Each product has its own threshold — pencils might warn at 10, rice might warn at 50kg
- Min stock is settable at creation time or inline in the stock table at any time
- All downstream features (Order Statement, Analytics, export) use `minStock` with MOQ fallback

---

### 5. Per-Product Stock History
- Click any product name in the Stock page to open a slide-in history drawer
- Shows the complete transaction history for that specific product
- Paginated — loads 30 entries at a time, cursor-based Firestore pagination
- Summary strip shows total stock in, total stock out, and transaction count
- Sticky table header while scrolling
- Each entry shows: timestamp, transaction type (color-coded badge), signed delta, stock after, and user who made the change
- Clicking the overlay closes the drawer

---

### 6. Order Statement
- Auto-generated list of all products currently below their min stock threshold (MOQ fallback for unset)
- Displays current stock, min stock, MOQ, and quantity to order (`minStock − stock`) for each product
- Shows "using MOQ (x)" in the min stock column for products without a threshold set
- **Urgency classification:**
  - `OUT OF STOCK` — zero stock
  - `CRITICAL` — below 25% of threshold
  - `LOW` — below threshold
- Summary cards: total products to restock, total units to order, out-of-stock count
- Filter by product group
- Search by product name
- Export to Excel
- Clean empty state when all products are above threshold

---

### 7. Activity Log
A permanent, tamper-proof audit trail of every inventory action.

**Logged events:**
- All five transaction types (restock, sale, write-off, return, adjustment)
- Product creation (manual and bulk import) — with real Firestore document IDs even for batch imports
- Product deletion — logs final stock value at time of deletion

**Each log entry stores:**
`orgId`, `productId`, `productName`, `productGroup`, `userId`, `userName`, `transactionType`, `delta` (signed), `quantity` (absolute), `oldStock`, `newStock`, `timestamp`

**Performance — cursor-based pagination:**
- Fetches 50 entries per page using Firestore `limit()` + `startAfter()` cursor pattern
- Uses `getDocs` (one-shot fetch) instead of `onSnapshot` — no live listener on historical data
- Date preset filter (`Last 24h`, `Last 7d`, `Last 30d`, `Last Year`, `All time`) is pushed server-side as a Firestore `where('timestamp', '>=', ...)` clause — fast regardless of log size
- "Load more" button appends next page within the same date window

**Client-side filters (within loaded pages):**
- **Multi-select transaction type filter** — toggle any combination of transaction types simultaneously; driven dynamically from `TRANSACTION_TYPES` constant
- **User filter** — dropdown of all users seen in loaded entries
- **Product search** — searches within loaded entries; hint nudges user to load more for broader search
- Change display shows signed delta (`+10`, `−5`) instead of raw quantity
- Export to Excel — exports currently filtered view with correct labels

---

### 8. Analytics
Four configurable views with a period selector: 7, 14, 30, 60, 90 days, 6 months, 1 year, All time.

**Architectural fix:** Analytics correctly separates transaction types:
- `sale` transactions → counted as units sold (velocity)
- `writeoff` transactions → counted as stock loss (separate metric)
- `restock`, `return`, `adjustment` → excluded from both velocity and loss metrics
- Query uses Firestore `in` operator to fetch only relevant types, reducing data transfer

**Sales Velocity**
- Ranks products by total units sold in the selected period
- Average units per day calculated as `totalSold / days` (null for all-time — rate is meaningless without a bounded period)
- Bar chart of top 15 products with gradient blue color coding
- Sortable table with rank, total sold, avg/day, and write-off count per product
- Exportable to Excel

**Slow Movers**
- Products with average daily sales below a configurable threshold (units/day)
- Threshold adjustable in real time
- Not available for "All time" — requires a bounded period for meaningful rate calculation

**Overstocked**
- Products with more days of supply than a configurable threshold
- Days of supply = `currentStock / avgDailyVelocity`
- Products with zero sales velocity but positive stock shown as `∞ days`
- Not available for "All time" — same reason as slow movers
- Correctly uses `Infinity` (not string `'∞'`) for comparisons

**Summary cards:** total products, units sold, write-offs, slow mover count

**All-time cap:** capped at 2000 most recent relevant transactions to prevent unbounded Firestore reads

---

### 9. User Management (Admin only)
- Admins add new team members directly from the app — creates both a Firebase Auth account and a Firestore user document in one operation
- Three roles with distinct permissions:
  - **Admin** — full access: manage products, users, view all data, delete products
  - **Manager** — update stock, view all reports, cannot add/delete products or manage users
  - **Viewer** — read-only access to all pages
- Role can be changed inline via dropdown in the user table
- Users can be removed from the organization
- All users are scoped to the organization — admins cannot see or manage users from other organizations

---

### 10. Settings
- **Profile tab** — update display name; color-coded avatar generated from email shown throughout the app
- **Security tab** — change password with re-authentication (requires current password before setting new one)
- **Organization tab** (admin only) — update business name shown in the sidebar
- **Account tab** — sign out, and delete account with password confirmation; admin account deletion also removes the organization document; all deletions are irreversible and enforce re-authentication

---

### 11. Progressive Web App (PWA)
- Installable on Android via Chrome's "Add to Home Screen" — launches fullscreen without browser chrome
- iOS installable via Safari's Share → Add to Home Screen
- Service worker caches core assets for faster loading on repeat visits
- App manifest configured with StockSpace branding, blue theme color, and standalone display mode

---

## Performance & Scalability

- Firestore composite indexes on `orgId + name`, `orgId + timestamp`, `orgId + transactionType + timestamp` ensure queries remain fast as data grows
- All stock updates use atomic Firestore transactions to handle concurrent writes correctly
- **Cursor-based pagination** on Activity Log and Product History — `limit()` + `startAfter()` pattern; page size 50 for logs, 30 for product history
- `getDocs` used for historical data (activity log, analytics, product history) — no unnecessary real-time listeners
- `onSnapshot` used only where live updates add genuine value (stock table, order statement)
- Analytics filters pushed to Firestore query level using `where('transactionType', 'in', [...])` — only relevant entries fetched
- Bulk product imports batched in chunks of 499 to respect Firestore's 500-operation batch limit
- Firebase free tier (Spark plan) supports up to 50,000 reads and 20,000 writes per day — sufficient for dozens of active business accounts before any cost is incurred

---

## Project Structure

```
src/
├── components/
│   ├── AddProductModal.jsx    — manual + bulk Excel import with duplicate detection
│   ├── Layout.jsx             — sidebar navigation, responsive shell
│   └── ProductHistory.jsx     — per-product paginated transaction history drawer
├── context/
│   └── AuthContext.js         — Firebase Auth state, role, orgId
├── pages/
│   ├── StockPage.jsx          — main stock table, transaction types, inline editing
│   ├── OrderStatement.jsx     — auto-generated restock list
│   ├── ActivityLog.jsx        — paginated audit log with multi-select filters
│   ├── Analytics.jsx          — velocity, slow movers, overstock views
│   ├── UserManagement.jsx     — team management (admin only)
│   ├── Settings.jsx           — profile, security, org, account
│   ├── Login.jsx
│   └── Signup.jsx
├── utils/
│   └── stockUtils.js          — all Firestore write operations, TRANSACTION_TYPES constant
├── firebase.js                — Firebase app initialization
└── App.js                     — routing, protected routes
```

---

## Key Engineering Decisions

**Why `transactionType` instead of `add`/`subtract`?**
A binary add/subtract model cannot distinguish a sale from a write-off or a customer return from a restock. The five transaction types allow meaningful analytics (only sales count toward velocity), correct audit trails, and future extensibility without schema changes.

**Why `minStock` separate from `MOQ`?**
MOQ is a supplier constraint — the minimum you must order. It has no relationship to when your stock is "low." Conflating them (as most simple tools do) produces incorrect low-stock alerts. `minStock` is a per-product operational threshold set by the business.

**Why immutable activity logs?**
The activity log exists for accountability — who changed what stock and why. Making it deletable defeats the purpose. Firestore rules enforce immutability at the database level, not just the UI, so no client code can bypass it.

**Why cursor-based pagination over `onSnapshot` for logs?**
Historical log data doesn't need real-time updates. `onSnapshot` on a large collection keeps an open WebSocket and re-delivers the entire result set on every change anywhere in the collection. `getDocs` with cursor pagination fetches only the requested page once, dramatically reducing reads and latency at scale.

**Why soft-block on duplicate detection?**
A hard block on duplicate product names would break legitimate use cases (same product name, different supplier or packaging). The warning + "Add Anyway" pattern respects user intent while surfacing the risk.

---

## Local Development

```bash
# Clone the repo
git clone https://github.com/yourusername/stockspace.git
cd stockspace

# Install dependencies
npm install

# Add your Firebase config to src/firebase.js
# (create a Firebase project at console.firebase.google.com)

# Start development server
npm start

# Build for production
npm run build

# Deploy to Firebase Hosting
firebase deploy
```

**Required Firebase services:**
- Firestore Database
- Firebase Authentication (Email/Password provider enabled)
- Firebase Hosting

**Firestore indexes required** (auto-created via console link on first query):
- `activityLog`: `orgId ASC, timestamp DESC`
- `activityLog`: `orgId ASC, transactionType ASC, timestamp DESC`
- `products`: `orgId ASC, name ASC`
- `products`: `orgId ASC, timestamp DESC`

---

## License

MIT License — see `LICENSE` for details.

---

*Built with React, Firebase, and SheetJS. Designed for real businesses.*