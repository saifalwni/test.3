# TODO — Supabase migration completion

## Plan approval pending
- [ ] Inspect remaining modules and identify LocalStorage usage.
- [ ] Replace `admin_loyalty/admin_loyalty_store.js` LocalStorage event log + notifications with Supabase-backed calls via `supabaseStore.js`.
- [ ] Remove all LocalStorage from `loyalty/storage.js` and the main `app.js` (or refactor them to use Supabase exclusively).
- [ ] Ensure every read/write goes through `supabaseStore.js` for all listed modules (auth, registration/login, QR, scanner, dashboard, loyalty history/notifications, add/redeem coffee, products, inventory, employees, sales, reports).
- [ ] Update UI modules to use the new `supabaseStore.js` functions (no direct storage calls).

## Verification (after code changes)
- [ ] Register creates a customer in Supabase.
- [ ] Login works.
- [ ] QR loads correctly.
- [ ] Scanner updates coffee count.
- [ ] Loyalty History inserts records.
- [ ] Notifications insert correctly.
- [ ] Customer Dashboard reads live data.
- [ ] No LocalStorage is used anymore.

