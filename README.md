# StockSpace

> A cloud-based, multi-tenant inventory management SaaS application built for small to medium businesses — real-time stock tracking, intelligent low-stock alerting, granular transaction logging, sales and revenue analytics, and print-ready reporting, accessible from any device with zero installation beyond a one-time PWA setup.

**Live Demo:** [https://stock-manager-b22c0.web.app](https://stock-manager-b22c0.web.app)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js (SPA), CSS-in-JS, PWA (service worker + manifest) |
| Backend & Database | Google Firebase Firestore (NoSQL, real-time) |
| Authentication | Firebase Authentication (email/password, Google & GitHub OAuth, password reset, re-auth) |
| Hosting | Firebase Hosting with global CDN |
| File Processing | SheetJS (xlsx) — client-side Excel import/export, no server needed |
| Charts | Recharts — composable React chart library (bar charts, pie charts) |
| Reporting | Native browser print pipeline — client-generated, print-ready HTML reports, no server or PDF library required |
| Security | Firestore Security Rules — server-side role and org enforcement |

---

## Architecture

### Multi-Tenancy
StockSpace is a true multi-tenant SaaS platform. Every business that signs up receives a fully isolated organization workspace. All data — products, activity logs, users — is tagged with a unique `orgId` and filtered at both the application and database security rule level. Organizations have complete data privacy from one another. No user from one organization can read or write data belonging to another, even with direct API access.

### Data Model
```
organizations/{orgId}    — business name, owner
users/{userId}           — name, email, role, orgId
products/{productId}     — name, group, stock, moq, minStock, costPrice, sellingPrice, supplier, orgId
activityLog/{logId}      — full audit entry with orgId, transactionType, delta, signed change, optional note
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

### 1. Landing Page
A full marketing/conversion landing page that wraps around the login experience for unauthenticated visitors at `/`.

- **Hero split-screen** — left branding panel with a multi-tone navy/indigo/teal gradient background, an ambient scrolling product-ticker effect (faint live-feed-style rows of product names, quantities, and stock status looping continuously), four animated floating glassmorphic cards (Low Stock Alert, Sale Logged, Sales Velocity sparkline, Team Active avatars) positioned around the panel, a gradient-text headline, colour-coded feature pills, and a 4-stat row (items tracked, uptime, sync speed, free)
- Right panel houses the actual `Login` component inline — same component, no duplication
- **Scroll-to-explore** sections below the fold, each on a full-bleed alternating tinted background (light blue → light purple → light green) to avoid the flat, colourless feel of a single-tone page:
  - **Stock Management** — feature copy + a hand-drawn SVG mockup of the real Stock Update screen (sidebar, transaction pills, table rows, low-stock highlighting) built from an actual app screenshot rather than a generic illustration
  - **Smart Analytics** — feature copy + SVG mockup of the real Analytics screen (stat cards, sales velocity bar chart, table)
  - **Team Access** — feature copy + SVG mockup of a Users/roles screen (avatar list, role badges)
- **Stats bar** — full-width blue gradient strip with 5 inline stats (Free forever, Real-time sync, Transaction types, Unlimited products & users, Role-based access)
- **How It Works** — 4-step numbered card row (Create organisation → Add products → Invite team → Track & analyse) with hover lift and connecting arrows between cards
- **CTA banner** — dark gradient panel with grid overlay and radial glow, "Create free account" and "Sign in" buttons
- **Footer** — Product / Legal / Connect link columns, dark background, hash-anchor links (`/#features`, `/#analytics`, `/#team`, `/#howitworks`) that smooth-scroll to the corresponding section via `id` attributes and `scroll-behavior: smooth`
- Every section uses `IntersectionObserver`-driven scroll-reveal (fade + translateY) for a polished, non-jarring entrance as the user scrolls
- Fully responsive: on mobile, the hero compresses to a short headline + tagline, floating cards and the background ticker are hidden (desktop-only), and all full-bleed sections collapse to a single column with reduced padding

---

### 2. Authentication & Onboarding
- Public signup flow — any business creates a free account with business name, user name, email, and password
- **Social sign-up/sign-in** — Google and GitHub OAuth via Firebase popup providers; first-time social sign-in automatically creates a default organization and admin account in one step
- Robust OAuth error handling — benign popup events (`auth/popup-closed-by-user`, `auth/cancelled-popup-request`) are silently ignored rather than surfaced as errors; genuine failures (e.g. `auth/popup-blocked`) show a clear, actionable message
- First user of each organization is automatically assigned the Admin role
- Login with email and password
- Forgot password — sends a Firebase password reset email
- All authentication handled by Firebase Auth with industry-standard security
- Fully responsive split-screen signup/login layout — branding panel on desktop, stacked single-column flow on mobile with floating-label inputs sized to prevent iOS auto-zoom
- **Password strength meter** on signup — 3-segment colour bar (red/amber/green) with a live "Too short / Good / Strong" label as the user types
- Signup page mirrors the landing page's gradient/floating-card visual language (rocket "up in 60 seconds" card, "Always Free" feature checklist card, role-access summary card, Excel-import confirmation card) for visual consistency across the whole unauthenticated funnel
- Inline trust badges (Secure, Free forever, Instant setup) beneath the signup form

---

### 3. Dashboard (Home)
A new landing page for authenticated users, replacing the previous behaviour of dropping straight into the Stock table with no orientation.

- Personalised greeting (Good morning/afternoon/evening + display name) with today's full date
- **At-a-glance stat cards**: Total Products, Low Stock count (with out-of-stock sub-count), Units Sold Today (with transaction count), and Inventory Value
- **Sales Activity section** (clearly labelled and visually separated from inventory value, to avoid mixing operational and financial metrics):
  - 7-day sales bar chart (units sold per day, current day highlighted) built with Recharts, pulling live data from `activityLog`
  - Low Stock Alerts panel — scrollable list of products below threshold, sorted by severity, each row showing how many more units are needed to clear the threshold
- **Inventory Value section** (separate header, separate row, intentionally distinct from sales activity):
  - Empty state with a friendly nudge and direct link to Stock page if no products have a cost price set yet
  - **Value by Group** — horizontal bar breakdown showing which product groups hold the most tied-up capital
  - **Highest-Value Products** — ranked top 5 by `stock × costPrice`, with mini progress bars and a "units × cost price" caption per row
- **Recent Activity feed** — last 10 transactions across the whole organisation, shown as compact rows with type icon, signed delta, and relative time
- All sections degrade gracefully — every panel has a considered empty state (no data yet) rather than rendering blank or broken
- `/dashboard` is now the default route after login (previously `/stock`); `/` and `/login` redirect logged-in users straight to it

---

### 4. Real-Time Stock Update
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
- **Context banner** — always shows the active transaction type and its description, plus a hint pointing at the note feature
- **Transaction notes** — optional free-text note (200 char limit) attachable to any stock update, explaining context such as "damaged batch" or "delivered by Sharma supplier". Surfaced as an explicit, clearly labelled **"Add note" / "Note added"** pill button (not a small ambiguous icon) so it's impossible to miss or confuse with the delete/edit controls. On desktop it sits on its own row beneath the quantity input, separated from the destructive delete button; on mobile it's a full-width button below the quantity row. Opens as an inline popover with a textarea and character counter
- **Enter-to-update** — type a quantity and press Enter to instantly commit
- **Focus advance** — after a successful update, focus moves to the next product's input for rapid sequential entry
- **Atomic transactions** — all stock updates use Firestore transactions, preventing data corruption from simultaneous multi-user writes
- **Negative stock protection** — subtracting more than current stock is blocked with a clear error message
- **Signed adjustment** — adjustment mode accepts positive or negative integers; all other types accept positive integers only and apply direction automatically

---

### 5. Product Management
- Add products manually via modal (name, group, stock, MOQ, min stock threshold), with required fields visually separated from optional fields under clear section labels
- **Duplicate detection** — before creating, queries Firestore for existing products with the same name; shows a yellow warning with "Add Anyway" / "Cancel" — soft block, not hard block
- **Edit product** — inline edit modal for name, group, MOQ, min stock threshold, **cost price**, and **supplier**, organised under "Basic Details" and "Sourcing & Value" sections; stock is intentionally excluded and can only be changed via transactions. Editing displays a live-computed inventory value badge (`stock × cost price`) for quick sanity checking
- **Delete product** — admin-only, with confirmation dialog; deletion is logged to the activity log with full context
- Bulk import products from Excel (`.xlsx`, `.xls`) using SheetJS — supports case-insensitive column headers (`name`, `group`, `stock`, `moq`, `minStock`, `costPrice`, `supplier`)
- **Bulk duplicate detection** — before committing a bulk import, checks all product names against existing inventory and shows all duplicates as badges with a confirm flow
- Preview imported data before committing, with row-level validation and error reporting, including a preview column for cost price and supplier
- Batch writes to Firestore in chunks of 499 for imports exceeding Firestore's single batch limit
- Export full inventory to Excel — respects active filters and search, and now includes cost price, computed inventory value, and supplier columns
- **Print full inventory snapshot** — one-click print of the current filtered/sorted product list (name, group, stock, min stock, MOQ, cost price, computed inventory value, supplier, and low-stock status), opened directly in the browser's native print dialog
- Search by product name
- **Multi-select group filter** — toggle multiple groups simultaneously; "All" clears selection; active count hint shown
- Sort by any column (name, group, stock, min stock, MOQ) with ascending/descending toggle
- **Inline min stock editing** — click the Min Stock cell to edit the threshold directly in the table; Enter to save, Escape to cancel
- **Supplier field per product** — optional, surfaced as a subtle "via {supplier}" hint under the product name on desktop and as a labeled meta item on mobile cards

---

### 6. Stock Threshold System (Min Stock vs MOQ)

A key architectural improvement over naive inventory tools:

| Field | Meaning |
|---|---|
| `MOQ` | Minimum Order Quantity — supplier constraint, how much you must order at once |
| `minStock` | Per-product low-stock threshold — the point at which YOU consider stock low |

- Products are flagged **LOW** when `stock < minStock` (not MOQ)
- If `minStock` is not set, falls back to `moq` for backwards compatibility
- Each product has its own threshold — pencils might warn at 10, rice might warn at 50kg
- Min stock is settable at creation time or inline in the stock table at any time
- All downstream features (Order Statement, Analytics, Dashboard, export, print) use `minStock` with MOQ fallback

---

### 7. Low-Stock Notifications (App-Wide)
- A live Firestore listener in the shared `Layout` component computes the organisation's current low-stock count on every render, independent of which page is open
- **Red badge** with the live count appears directly on the **Stock** nav item in both the desktop sidebar and the mobile bottom nav bar — visible from anywhere in the app, not just the Stock page itself
- **Bell icon** in the mobile top header — turns red-tinted with the same badge count when there's anything to action, links straight to Stock
- Desktop sidebar shows an additional **low-stock summary card** above the user profile block when the count is greater than zero, with a one-line nudge ("Tap to restock") and a direct link
- Badge count caps display at "99+" to avoid layout overflow with very large inventories

---

### 8. Stock Value & Sourcing Tracking
- **Cost price per unit** — optional field set at creation or via the edit modal; used to compute inventory value (`stock × costPrice`) throughout the app, including the new Dashboard breakdown views
- **Selling price** — used together with cost price to compute per-product profit margin in Analytics
- **Supplier name** — optional free-text field per product, surfaced in the Stock table, Order Statement, exports, and Excel import/preview
- Inventory value and margin calculations gracefully degrade — fields display `—` rather than breaking when cost/selling price is unset, so the feature works incrementally without requiring data backfill

---

### 9. Per-Product Stock History
- Click any product name in the Stock page to open a stock history view — a slide-in side drawer on desktop, a bottom sheet on mobile with a drag handle and rounded top
- Shows the complete transaction history for that specific product, including any attached **note** per entry (shown inline in its own column on desktop, and as a highlighted note box on each mobile card)
- Paginated — loads 30 entries at a time, cursor-based Firestore pagination
- Summary strip shows total stock in, total stock out, and transaction count
- Sticky table header while scrolling (desktop)
- Each entry shows: timestamp, transaction type (color-coded badge), signed delta, stock after, user who made the change, and note (if any)
- **Print stock history** — one-click print of the full loaded transaction history for that product, including the current stock summary and notes column
- Clicking the overlay closes the drawer/sheet

---

### 10. Order Statement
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
- **Print order statement** — formatted, landscape-oriented printable restocking sheet, ideal for handing to a supplier or warehouse team
- Clean empty state when all products are above threshold
- Fully redesigned mobile layout: compact 3-column summary cards, horizontally scrollable group filter pills, and per-product cards showing all four key numbers (current, min, MOQ, to order) in a 4-cell grid for fast scanning without horizontal scroll

---

### 11. Activity Log
A permanent, tamper-proof audit trail of every inventory action.

**Logged events:**
- All five transaction types (restock, sale, write-off, return, adjustment), including any attached note
- Product creation (manual and bulk import) — with real Firestore document IDs even for batch imports
- Product deletion — logs final stock value at time of deletion

**Each log entry stores:**
`orgId`, `productId`, `productName`, `productGroup`, `userId`, `userName`, `transactionType`, `delta` (signed), `quantity` (absolute), `oldStock`, `newStock`, `notes` (optional), `timestamp`

**Performance — cursor-based pagination:**
- Fetches 50 entries per page using Firestore `limit()` + `startAfter()` cursor pattern
- Uses `getDocs` (one-shot fetch) instead of `onSnapshot` — no live listener on historical data
- Date preset filter (`Last 24h`, `Last 7d`, `Last 30d`, `Last Year`, `All time`) is pushed server-side as a Firestore `where('timestamp', '>=', ...)` clause — fast regardless of log size
- "Load more" button appends next page within the same date window

**Client-side filters and sorting (within loaded pages):**
- **Multi-select transaction type filter** — toggle any combination of transaction types simultaneously; driven dynamically from `TRANSACTION_TYPES` constant
- **User filter** — dropdown of all users seen in loaded entries
- **Product search** — searches within loaded entries; hint nudges user to load more for broader search
- **Column sorting** — click any sortable column header (Time, Change, Old Stock, New Stock, User) to sort ascending/descending; active column is visually highlighted with a directional arrow indicator. On mobile, the same sort options are presented as a horizontally scrollable pill row with icon labels and an inline direction arrow
- Change display shows signed delta (`+10`, `−5`) instead of raw quantity
- Export to Excel — exports currently filtered and sorted view with correct labels
- **Print activity log** — print-ready, landscape report of the currently filtered and sorted entries

**Mobile-specific UI:**
- Card-based layout replaces the table entirely below 640px, with product name, type badge, signed delta, stock flow (`old → new`), user, and timestamp per card
- Filters, sort, and period selection consolidated into a single card panel with horizontally scrollable pill rows (no native scrollbar shown) to avoid the cramped multi-row wrapping of the original layout

---

### 12. Analytics
A two-page analytics suite with a shared period selector (7, 14, 30, 60, 90 days, 6 months, 1 year, All time), reorganized from a single page into two focused views.

**Architectural fix:** Analytics correctly separates transaction types:
- `sale` transactions → counted as units sold (velocity) and revenue
- `writeoff` transactions → counted as stock loss (separate metric)
- `restock`, `return`, `adjustment` → excluded from both velocity and loss metrics
- Query uses Firestore `in` operator to fetch only relevant types, reducing data transfer

#### Page 1 — Inventory & Stock
**Sales Velocity**
- Ranks products by total units sold in the selected period
- Average units per day calculated as `totalSold / days` (null for all-time — rate is meaningless without a bounded period)
- Bar chart of top 15 products with gradient blue color coding
- Sortable table with rank, total sold, avg/day, and write-off count per product
- Exportable to Excel and **printable** as a formatted report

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

#### Page 2 — Value & Sales 
- **Best Sellers** — products ranked by units sold, with revenue and margin columns alongside the existing units-sold bar chart
- **Revenue** — products ranked by total revenue generated (`unitsSold × sellingPrice`, with graceful fallback to cost price if no selling price is set), with its own bar chart formatted in ₹
- **Least Sold** — products with the fewest units sold (excluding zero-sale products, which are tracked separately as Dead Stock)
- **Dead Stock** — products with stock on hand but zero sales in the selected period, showing capital tied up (`stock × costPrice`) so businesses can identify inventory worth liquidating or discounting
- **Revenue by Group** — pie chart breakdown of revenue share across product groups, color-coded with an 8-color palette
- **Per-product margin %** — computed from cost price and selling price where both are set (`(sellingPrice − costPrice) / sellingPrice × 100`)
- Summary cards: total revenue (₹, Indian numbering format), units sold, dead stock SKU count, products sold
- Export to Excel and print, both respecting the active period
- All revenue/margin calculations degrade gracefully to `—` when cost or selling price data isn't available, so the page is useful even with partial product data

**Page-level tabs** let users switch between Inventory & Stock and Value & Sales without losing their selected period.

**All-time cap:** capped at 2000 most recent relevant transactions to prevent unbounded Firestore reads

**Mobile UI:** every table across both pages has a corresponding stacked-card view with rank badges, group tags, and color-coded metric badges, consistent with the rest of the app's mobile card pattern.

---

### 13. User Management (Admin only)
- Admins add new team members directly from the app — creates both a Firebase Auth account and a Firestore user document in one operation
- Three roles with distinct permissions:
  - **Admin** — full access: manage products, users, view all data, delete products
  - **Manager** — update stock, view all reports, cannot add/delete products or manage users
  - **Viewer** — read-only access to all pages
- Role can be changed inline via dropdown in the user table
- Users can be removed from the organization
- All users are scoped to the organization — admins cannot see or manage users from other organizations
- **Mobile-redesigned**: the desktop table is replaced with per-user cards (avatar, name, email, inline role dropdown, remove button) on small screens; the add-user form and role-info cards collapse to single-column layouts; all text inputs use 16px font size to prevent unwanted iOS zoom-on-focus

---

### 14. Settings
- **Profile tab** — update display name; color-coded avatar generated from email shown throughout the app
- **Security tab** — change password with re-authentication (requires current password before setting new one)
- **Organization tab** (admin only) — update business name shown in the sidebar
- **Account tab** — sign out, and delete account with password confirmation; admin account deletion also removes the organization document; all deletions are irreversible and enforce re-authentication
- **Mobile-redesigned**: the desktop sidebar-plus-content layout is replaced with a horizontally scrollable pill-style tab bar above a single content column; all action buttons go full-width for easier tapping; danger-zone buttons (delete account confirm/cancel) stack vertically instead of sitting side by side

---

### 15. Print-Ready Reporting 
A shared, dependency-free print utility (`utils/printUtils.js`) powers a "🖨️ Print" button placed beside every "⬇ Export Excel" button across the app:

| Page | What gets printed |
|---|---|
| Stock Page | Full inventory snapshot — stock, min stock, MOQ, cost price, computed inventory value, supplier, status |
| Order Statement | Restock list with urgency classification, formatted for landscape paper |
| Activity Log | Currently filtered and sorted transaction history |
| Product History | Full transaction history for a single product, including notes |
| Analytics — Sales Velocity | Ranked sales velocity report for the selected period |
| Analytics — Value & Sales | Best-seller / revenue report with margin data |

**How it works:**
- Opens a blank popup window and writes clean, self-contained HTML (no external stylesheet dependencies) with alternating row shading and a printed timestamp
- Automatically triggers the OS-level print dialog via `window.print()`, which surfaces any printer connected to the device — USB, network, or virtual PDF printer
- Defaults to landscape orientation with 1cm page margins for wide tables
- Column widths are explicitly configured per report so printed tables stay readable rather than auto-collapsing
- Each cell can carry inline color/weight styling (e.g. red for low stock, green for revenue) so the printed report retains the same at-a-glance visual cues as the in-app UI
- No PDF generation library or server roundtrip required — entirely client-side

---

### 16. Legal & Trust Pages
- **Privacy Policy** (`/privacy`) and **Terms of Service** (`/tos`) — full, India-aware legal pages (referencing the IT Act 2000 and the Digital Personal Data Protection Act, 2023) covering data collected, third-party processors (Firebase, Google OAuth, GitHub OAuth), data retention and deletion rights, liability limitations appropriate to a free SaaS product, and governing law
- Both pages are publicly accessible (no auth required) and styled consistently with the rest of the app — sticky branded navbar, gradient hero banner, numbered sections, and cross-links between the two documents and back to the app
- No Cookie Policy page — deliberately omitted, as the app uses only a strictly necessary Firebase Auth session token in `localStorage` and no tracking or advertising cookies, so a cookie consent banner is not legally required
- Footer "Legal" column links directly to both pages; footer "Connect" column links to the real GitHub profile and a `mailto:` link to the support email; footer "Product" column smooth-scrolls to the corresponding landing-page sections

---

### 17. Progressive Web App (PWA)
- Installable on Android via Chrome's "Add to Home Screen" — launches fullscreen without browser chrome
- iOS installable via Safari's Share → Add to Home Screen
- Service worker caches core assets for faster loading on repeat visits
- App manifest configured with StockSpace branding, blue theme color, and standalone display mode

---

### 18. Mobile-First Responsive Overhaul 
Every page in the application now has a purpose-built mobile layout rather than a squeezed-down desktop view, using a consistent `useIsMobile()` hook (640–768px breakpoint depending on page) throughout:

- **Landing Page, Login, Signup**: hero panels compress to a short headline and tagline on mobile, decorative floating cards and the background ticker effect are hidden entirely (desktop-only, since they'd clip or overlap on narrow screens), and the form panel slides up over the hero as a rounded bottom-sheet-style card; all inputs use 16px font size to prevent iOS zoom-on-focus; primary buttons and tap targets are sized to at least 44–52px
- **Dashboard**: stat card grid collapses from 4 columns to 2; sales chart and low-stock panel stack vertically instead of side-by-side; inventory value breakdown cards do the same
- **Stock Page, Order Statement, Activity Log, Analytics, User Management**: tables are fully replaced with card-based layouts on mobile, each card surfacing the same information with appropriate visual hierarchy
- **Product History**: desktop side drawer becomes a bottom sheet with a drag handle, rounded top corners, and a `92dvh` max height that leaves a visible peek of the page behind it
- **Settings**: sidebar tab navigation becomes a horizontally scrollable pill bar
- **Filters and sort controls**: desktop's inline filter rows become consolidated card panels with horizontally scrollable pill groups (scrollbar hidden via `scrollbarWidth: none` for a cleaner native-app feel)
- **Form inputs**: all text/number inputs on mobile use `fontSize: 16px` to prevent iOS Safari's automatic zoom-on-focus behavior
- **Action buttons**: full-width on mobile for larger, more reliable tap targets
- **Notes feature**: uses a deliberately different interaction pattern per platform — inline popover on desktop (low friction, space to spare), full-width labelled button + popover on mobile (avoids a tiny icon-only tap target that's easy to miss)
- Desktop layouts and underlying business logic were left completely untouched during this overhaul — every mobile change is purely additive UI, gated behind the `isMobile` check

---

## Performance & Scalability

- Firestore composite indexes on `orgId + name`, `orgId + timestamp`, `orgId + transactionType + timestamp` ensure queries remain fast as data grows
- All stock updates use atomic Firestore transactions to handle concurrent writes correctly
- **Cursor-based pagination** on Activity Log and Product History — `limit()` + `startAfter()` pattern; page size 50 for logs, 30 for product history
- `getDocs` used for historical data (activity log, analytics, product history) — no unnecessary real-time listeners
- `onSnapshot` used only where live updates add genuine value (stock table, order statement, user management, dashboard low-stock count, dashboard today's-activity feed)
- Analytics filters pushed to Firestore query level using `where('transactionType', 'in', [...])` — only relevant entries fetched
- Bulk product imports batched in chunks of 499 to respect Firestore's 500-operation batch limit
- Client-side sort and print operations work entirely on already-fetched data — no additional Firestore reads triggered by sorting or printing
- Firebase free tier (Spark plan) supports up to 50,000 reads and 20,000 writes per day — sufficient for dozens of active business accounts before any cost is incurred

---

## Project Structure

```
src/
├── components/
│   ├── AddProductModal.jsx    — manual + bulk Excel import with duplicate detection, cost price & supplier
│   ├── Layout.jsx             — responsive shell: sidebar nav (desktop), top bar + bottom nav (mobile), live low-stock badge
│   └── ProductHistory.jsx     — per-product paginated transaction history (drawer/bottom sheet) with notes column and print
├── context/
│   └── AuthContext.js         — Firebase Auth state, role, orgId
├── pages/
│   ├── LandingPage.jsx        — marketing/conversion page wrapping Login, feature sections, CTA, footer
│   ├── Dashboard.jsx          — post-login home: stats, sales chart, low stock, inventory value, recent activity
│   ├── StockPage.jsx          — main stock table, transaction types, notes, inline editing, print
│   ├── OrderStatement.jsx     — auto-generated restock list with print
│   ├── ActivityLog.jsx        — paginated audit log with multi-select filters, sorting, print
│   ├── Analytics.jsx          — Inventory & Stock + Value & Sales pages, charts, print
│   ├── UserManagement.jsx     — team management (admin only)
│   ├── Settings.jsx           — profile, security, org, account
│   ├── Login.jsx              — also embedded inline inside LandingPage
│   ├── Signup.jsx             — supports email/password and Google/GitHub OAuth
│   ├── PrivacyPolicy.jsx
│   └── TermsOfService.jsx
├── utils/
│   ├── stockUtils.js           — all Firestore write operations, TRANSACTION_TYPES constant, optional notes param
│   └── printUtils.js           — shared client-side print-to-browser-dialog utility
├── firebase.js                 — Firebase app initialization, Google/GitHub OAuth providers
└── App.js                      — routing, protected routes, /dashboard as default authenticated landing route
```

---

## Key Engineering Decisions

**Why `transactionType` instead of `add`/`subtract`?**
A binary add/subtract model cannot distinguish a sale from a write-off or a customer return from a restock. The five transaction types allow meaningful analytics (only sales count toward velocity and revenue), correct audit trails, and future extensibility without schema changes.

**Why `minStock` separate from `MOQ`?**
MOQ is a supplier constraint — the minimum you must order. It has no relationship to when your stock is "low." Conflating them (as most simple tools do) produces incorrect low-stock alerts. `minStock` is a per-product operational threshold set by the business.

**Why immutable activity logs?**
The activity log exists for accountability — who changed what stock and why. Making it deletable defeats the purpose. Firestore rules enforce immutability at the database level, not just the UI, so no client code can bypass it.

**Why cursor-based pagination over `onSnapshot` for logs?**
Historical log data doesn't need real-time updates. `onSnapshot` on a large collection keeps an open WebSocket and re-delivers the entire result set on every change anywhere in the collection. `getDocs` with cursor pagination fetches only the requested page once, dramatically reducing reads and latency at scale.

**Why soft-block on duplicate detection?**
A hard block on duplicate product names would break legitimate use cases (same product name, different supplier or packaging). The warning + "Add Anyway" pattern respects user intent while surfacing the risk.

**Why client-side print instead of a PDF library?**
Generating PDFs server-side or via a heavy client library (e.g. jsPDF, pdfmake) adds bundle size and complexity for a feature the browser already does well. Writing clean HTML into a popup and calling `window.print()` hands the entire rendering, pagination, and printer-selection problem to the OS print pipeline — which already handles page breaks, scaling, and printer discovery correctly, and works identically across desktop and mobile browsers.

**Why split Analytics into two pages instead of one?**
The original single-page Analytics mixed operational stock metrics (velocity, slow movers, overstock) with financial metrics (revenue, margin, dead stock) in one set of tabs. As cost/selling price and revenue tracking were added, splitting into "Inventory & Stock" and "Value & Sales" kept each page's tab bar focused and let the two concerns evolve independently without one page becoming overcrowded.

**Why a separate notes modal pattern for mobile vs desktop?**
A small inline popover works well on desktop where there's room to spare, but the same popover anchored to a table row on a narrow mobile screen either gets clipped or covers adjacent rows. A full-width labelled button + popover on mobile gives the note feature proper visual weight and a comfortably large tap target, while desktop keeps the faster, lower-friction inline popover. Both platforms deliberately use an explicit text label ("Add note" / "Note added") rather than an icon-only button, since an unlabelled icon sitting next to a delete button proved easy to overlook or misidentify during testing.

**Why a dedicated Dashboard instead of landing on Stock after login?**
Dropping users straight into a dense product table with no summary gave no orientation — especially for a first-time user with an empty inventory, or a returning user who just wants a quick health check before diving into a specific page. The Dashboard answers "is everything okay?" in one glance (low stock, today's sales, inventory value) and links onward to the detailed page for anything that needs action.

**Why separate "Sales Activity" from "Inventory Value" on the Dashboard, instead of one combined section?**
Units sold today and capital tied up in stock are answering two different business questions — operational velocity versus financial exposure — and conflating them in a single card or chart led to a cluttered, hard-to-scan dashboard. Giving each its own labelled section, including the empty state for inventory value being shown only when no cost prices exist yet, keeps each concern legible on its own.

**Why no Cookie Policy?**
A cookie consent banner exists to get consent for *non-essential* cookies (advertising, cross-site tracking, analytics). StockSpace uses none of these — the only browser storage in use is the Firebase Auth session token in `localStorage`, which is strictly necessary for the app to function and is exempt from consent requirements under most cookie law frameworks. Adding a banner anyway would just be friction for the user with no corresponding legal or product benefit.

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
# Enable Google and GitHub providers under Authentication → Sign-in method
# if you want OAuth sign-up/sign-in to work

# Start development server
npm start

# Build for production
npm run build

# Deploy to Firebase Hosting
firebase deploy
```

**Required Firebase services:**
- Firestore Database
- Firebase Authentication (Email/Password provider enabled; Google and GitHub providers optional but recommended)
- Firebase Hosting

**Firestore indexes required** (auto-created via console link on first query):
- `activityLog`: `orgId ASC, timestamp DESC`
- `activityLog`: `orgId ASC, transactionType ASC, timestamp DESC`
- `activityLog`: `orgId ASC, productId ASC, timestamp DESC` *(required for Product History)*
- `products`: `orgId ASC, name ASC`
- `products`: `orgId ASC, timestamp DESC`

---

## License

MIT License — see `LICENSE` for details.

---

*Built with React, Firebase, and SheetJS. Designed for real businesses.*