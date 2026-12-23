# Paid status: app changes

Branch: `newStatus`. The database part (`supabase/migrations/002_paid_status.sql`) must be in the test DB first. It already is.

Line numbers are from before these changes and shift as you add lines. If a number doesn't match, search for the "Find" text.

- [x] 1. StatusDropdown.js
- [x] 2. orders/page.js
- [x] 3. app/page.js
- [x] 4. orders/[id]/page.js
- [x] 5. CustomerCarInfo.js
- [ ] 6. Test
- [ ] 7. Build and commit (build passes; the prop types and this file still need a commit)
- [ ] 8. Go live

---

## 1. `app/components/StatusDropdown.js` (done)

- `Paid` ("Apmokėtas") added above `Canceled`.
- `Finished` renamed to "Darbas baigtas".
- Colors: Finished is blue, Paid is green.

## 2. `app/screens/orders/page.js` (done)

- "Apmokėtas" filter button added, "Baigti" renamed to "Darbas baigtas".

## 3. `app/page.js` (done)

- Paid orders are loaded.
- "Viso pelnas" counts **only Paid** orders.
- Finished orders stay under "Aktyvūs užsakymai" until they are paid.
- The "Vykdomi užsakymai" number counts all unpaid orders: Active + Waiting for parts + Finished.
- New "Laukia apmokėjimo" number counts Finished orders.

## 4. `app/screens/orders/[id]/page.js` (done)

- `paid_at` is loaded with the order, read back after a status change, and passed to `CustomerCarInfo` together with `status`.

## 5. `app/components/cards/CustomerCarInfo.js` (done)

- [x] New props `paidAt` and `status`.
- [x] "Sukurtas", "Darbas baigtas" / "Atšauktas" and "Apmokėtas" each have their own card.
- [x] Prop types for `paidAt` and `status`.

---

## 6. Test

Run `npm run dev`. It uses the test DB. Open one order and change its status:

| Change                | Baigtas date                | Apmokėtas date |
| --------------------- | --------------------------- | -------------- |
| Vykdomas → Baigtas    | now                         | -              |
| Baigtas → Apmokėtas   | stays the same              | now            |
| Apmokėtas → Baigtas   | stays the same              | -              |
| Apmokėtas → Atšauktas | now, label says "Atšauktas" | -              |
| Atšauktas → Vykdomas  | -                           | -              |

Also check:

- [ ] "Viso pelnas" on the home page goes up by the order's profit after Baigtas → Apmokėtas, and back down if you undo it.
- [ ] A finished order stays under "Aktyvūs užsakymai" and disappears from there once it is paid.
- [ ] The "Apmokėtas" button shows the right orders and count.
- [ ] The dates are still there after reloading the order page.
- [ ] The order page looks right at phone width.

## 7. Build and commit

```bash
npm run build
```

```bash
git add -A
```

```bash
git commit -m "Add prop types for paid date and status"
```

## 8. Go live

Keep this order:

1. Run `002_paid_status.sql` on **prod**, if you haven't yet. Run `~/Backups/merselita/backup.sh` first.
2. On prod, correct or clear the closing dates of orders #49 and #50 if they came from testing. Note any finished order that is still unpaid.
3. Merge and push, then wait for Vercel to finish:

   ```bash
   git checkout main
   ```

   ```bash
   git pull
   ```

   ```bash
   git merge newStatus
   ```

   ```bash
   git push
   ```

4. Run this on prod **once**, right after the deploy, to mark the old finished orders as paid. Try it on the test DB first.

   Until this runs, "Viso pelnas" shows 0.00 € and all old finished orders appear under "Aktyvūs užsakymai", because only Paid orders count as done.

   ```sql
   begin;
   alter table public.orders disable trigger orders_set_closed_at;
   update public.orders set status = 'Paid', paid_at = closed_at where status = 'Finished';
   alter table public.orders enable trigger orders_set_closed_at;
   commit;
   ```

   If some orders are still unpaid, leave them out by adding their numbers, for example `where status = 'Finished' and id not in (51, 52)`.

   Don't run it again later: it would mark finished but unpaid orders as paid.

5. Open the live app and check "Viso pelnas", the "Apmokėtas" button and one old order.
