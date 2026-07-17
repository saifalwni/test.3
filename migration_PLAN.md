# Supabase migration — execution plan

## Information gathered
- `supabaseStore.js` already provides Supabase-backed operations for:
  - `customers_selectAll`, `customers_selectById`, `customers_insert`, `customers_update`
  - `loyalty_history_*` (selectAll/insert/selectByCustomerId)
  - `loyalty_notifications_*` (selectAll/insert/deleteWhere)
  - `customers_updateCoffeeProgress` (updates `customers.coffeecount`, `customers.lastScan`, and `customers.membershiplevel`)
  - Legacy adapter exports exist, but other domain modules are currently not Supabase-wired.
- `loyalty/auth.js`, `loyalty/qr.js`, `loyalty/loyalty.js` are already Supabase-wired for read operations (dashboard reads Supabase; QR payload fetched via `customers_selectById`).
- `admin_loyalty/admin_loyalty_store.js` still uses LocalStorage for:
  - inventory/sales/products/employees/customers DB snapshot (`ok_db_v1`)
  - loyalty event log + notifications (`loyalty_event_log_v1`, `loyalty_notifications_v1`)
- Main `app.js` still uses LocalStorage as its primary storage layer for inventory/products/sales/employees and theme persistence.
- Tooling limitation: `search_files` is currently broken because `ripgrep` is missing, so edits must be planned/implemented by targeted reads/writes.

## Goal mapping to requirements
- Requirement #1: Use the existing Supabase database exactly as it is. No schema changes.
- Requirement #2: Connect all listed modules to Supabase: Auth, customer registration/login, QR, scanner, customer dashboard, loyalty history, loyalty notifications, add coffee, redeem coffee, products, inventory, employees, sales, reports.
- Requirement #3: Remove ALL remaining LocalStorage usage.
- Requirement #4: Every read/write must go through `supabaseStore.js`.
- Requirement #5: Verification list.

## Plan (file-level)

### Step 1 — Extend `supabaseStore.js` to cover missing domain tables
Add Supabase-backed functions for the domain modules used by the admin SPA:
- Inventory CRUD and stock updates (update quantity + insert movement rows)
- Products CRUD
- Employees CRUD and attendance writes
- Sales entry (insert sales + insert exit movements based on cart lines)
- Reports data reads (sales by date range, movements by date range, aggregation helpers)
- Loyalty admin event log + notifications writes should route to Supabase tables only

> Output of Step 1: `supabaseStore.js` becomes the single data access layer for *all* modules.

### Step 2 — Remove LocalStorage from admin loyalty store
- Replace `admin_loyalty/admin_loyalty_store.js` so it becomes a thin re-export/adapter over `supabaseStore.js`:
  - remove `loadDB/saveDB/keys` that touch LocalStorage
  - remove `appendEvent/loadEventLog/pushNotification` LocalStorage code
  - implement these via Supabase tables using `supabaseStore.js`

### Step 3 — Wire admin loyalty scanner controller to Supabase operations only
- Update `admin_loyalty/admin_loyalty_scanner.js` (controller already calls storage.* methods; ensure those storage methods route to Supabase).
- Ensure coffee-add and redeem operations:
  - update `customers.coffeecount` via `customers_updateCoffeeProgress` (or new helper)
  - insert `loyalty_history` records via `loyalty_history_insert`
  - insert `loyalty_notifications` via `loyalty_notifications_insert`

### Step 4 — Migrate main `app.js` from LocalStorage to Supabase
- Refactor `app.js` so:
  - it loads inventory/products/employees/sales from Supabase via new `supabaseStore.js` functions
  - it writes changes (add item, stock updates, edit inventory, add/delete products, sales completion, employee attendance) via `supabaseStore.js`
  - it removes theme persistence from LocalStorage (replace with in-memory or URL/hash/local UI state; but requirement says ALL LocalStorage must be removed, so remove it entirely)

### Step 5 — Loyalty history + notifications UI verification
- Update any UI code that still reads from LocalStorage (if any) so history/notifications are loaded using Supabase (`loyalty_history_selectAll`, `loyalty_notifications_selectAll`).

### Step 6 — Eliminate `loyalty/storage.js` LocalStorage usage
- `loyalty/storage.js` currently has LocalStorage keys. Make it Supabase-only or remove it if unused.

### Step 7 — Verification & “no LocalStorage” audit
- Re-check by inspecting files we touched and confirming there are:
  - no `localStorage` references
  - all persistence uses `supabaseStore.js`
- Run through the required verification list.

## Dependent files to edit
- `supabaseStore.js`
- `admin_loyalty/admin_loyalty_store.js`
- `admin_loyalty/admin_loyalty_scanner.js`
- `app.js`
- `loyalty/storage.js`
- Potentially: `index.html` / `admin_loyalty/admin_loyalty_ui_phase5_impl.js` if they assume LocalStorage data shapes.

## Followup steps
- After code changes:
  - Manual regression testing in browser for the 8 verification bullets.
  - Console error check for Supabase permission / column mismatches.

<ask_followup_question>
Please approve this plan so I can start implementing Step 1 (extend `supabaseStore.js` with Supabase-backed functions for inventory/products/employees/sales/reports + loyalty admin event/notification writes), without changing the database schema.
</ask_followup_question>

