# Paid status: app changes

Branch: `newStatus`. The database part (`supabase/migrations/002_paid_status.sql`) must be in the test DB first. It already is.

Line numbers are from before these changes and shift as you add lines. If a number doesn't match, search for the "Find" text.

- [ ] 1. StatusDropdown.js
- [ ] 2. orders/page.js
- [ ] 3. app/page.js
- [ ] 4. orders/[id]/page.js
- [ ] 5. CustomerCarInfo.js
- [ ] 6. Test
- [ ] 7. Build and commit
- [ ] 8. Go live

---

## 1. `app/components/StatusDropdown.js`

You already added `Paid`. Two small fixes:

**Order in the menu.** Move the `Paid` line above `Canceled`, so the menu follows the order of the work:

```js
  { value: "Finished", label: "Baigtas" },
  { value: "Paid", label: "Apmokėtas" },
  { value: "Canceled", label: "Atšauktas" },
```

**Background color.** It's now blue text on a green background. Use the matching blue background:

```js
  Paid: { color: colors.accent, backgroundColor: colors.accentSoft },
```

## 2. `app/screens/orders/page.js`

Adds the "Apmokėti" filter button. In `STATUS_FILTERS` (line 16), add the `Paid` line after `Finished`:

```js
  { value: "Finished", label: "Baigti" },
  { value: "Paid", label: "Apmokėti" },
  { value: "Canceled", label: "Atšaukti" },
```

Nothing else changes here. "Visi" includes paid orders automatically.

## 3. `app/page.js`

Without these two changes, "Viso pelnas" drops every time an order is marked as paid.

**Line 80: load paid orders too**

Find:

```js
.in("status", ["Active", "Waiting for parts", "Finished"]);
```

Replace with:

```js
.in("status", ["Active", "Waiting for parts", "Finished", "Paid"]);
```

**Line 337: count paid orders in the profit**

Find:

```js
.filter((order) => order.status === "Finished")
```

Replace with:

```js
.filter((order) => ["Finished", "Paid"].includes(order.status))
```

## 4. `app/screens/orders/[id]/page.js`

`paid_at` goes next to `closed_at` everywhere.

**Line 50: a place to keep the date.** Add below `closedAt`:

```js
  const [closedAt, setClosedAt] = useState(null);
  const [paidAt, setPaidAt] = useState(null);
```

**Line 220, in `fetchOrderDetails`: load it from the database.** Add below `closed_at,`:

```
    closed_at,
    paid_at,
```

**Line 249, in `fetchOrderDetails`: save it to state.** Add below `setClosedAt`:

```js
      setClosedAt(data.closed_at);
      setPaidAt(data.paid_at);
```

**Lines 280-283, in `saveStatus`: read it back after a status change.** Replace the comment and the select with:

```js
      // closed_at and paid_at are set by the orders_set_closed_at trigger in
      // the database (supabase/migrations/002_paid_status.sql); read them
      // back so the dates update without a reload.
      .select("status, closed_at, paid_at")
```

**Line 293, in `saveStatus`: update the screen.** Add below `setClosedAt`:

```js
    setClosedAt(data.closed_at);
    setPaidAt(data.paid_at);
```

**Line 542: pass it to the info card.** Add two lines below `closedAt={closedAt}`:

```jsx
          closedAt={closedAt}
          paidAt={paidAt}
          status={status}
```

## 5. `app/components/cards/CustomerCarInfo.js`

**Line 25: accept the new props**

```js
const CustomerCarInfo = ({
  customer,
  car,
  mileage,
  createdAt,
  closedAt,
  paidAt,
  status,
}) => {
```

**Lines 42-48: show the dates.** Replace the whole date block, from the "Both dates share one card" comment to its closing `</div>`, with:

```jsx
      {/* All order dates share one card, in the order they happen. */}
      <div style={styles.field}>
        <span style={styles.label}>Sukurtas</span>
        <span style={styles.value}>{formatDateTime(createdAt) ?? "-"}</span>
        <span style={{ ...styles.label, marginTop: space.sm }}>
          {status === "Canceled" ? "Atšauktas" : "Baigtas"}
        </span>
        <span style={styles.value}>{formatDateTime(closedAt) ?? "-"}</span>
        <span style={{ ...styles.label, marginTop: space.sm }}>Apmokėtas</span>
        <span style={styles.value}>{formatDateTime(paidAt) ?? "-"}</span>
      </div>
```

**Line 95: prop types.** Add below `closedAt`:

```js
  closedAt: PropTypes.string,
  paidAt: PropTypes.string,
  status: PropTypes.string,
```

---

## 6. Test

Run `npm run dev`. It uses the test DB. Open one order and change its status:

| Change | Baigtas date | Apmokėtas date |
|---|---|---|
| Vykdomas → Baigtas | now | - |
| Baigtas → Apmokėtas | stays the same | now |
| Apmokėtas → Baigtas | stays the same | - |
| Apmokėtas → Atšauktas | now, label says "Atšauktas" | - |
| Atšauktas → Vykdomas | - | - |

Also check:

- [ ] "Viso pelnas" on the home page is the same before and after Baigtas → Apmokėtas.
- [ ] The "Apmokėti" button shows the right orders and count.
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
git commit -m "Add Paid status with paid date"
```

## 8. Go live

Keep this order:

1. Run `002_paid_status.sql` on **prod**, if you haven't yet. Run `~/Backups/merselita/backup.sh` first.
2. Merge and push, then wait for Vercel to finish:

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

3. On prod, correct or clear the closing dates of orders #49 and #50 if they came from testing. Check that no "Baigtas" order is still unpaid.
4. Run this on prod **once** to mark the old finished orders as paid. Try it on the test DB first.

   ```sql
   begin;
   alter table public.orders disable trigger orders_set_closed_at;
   update public.orders set status = 'Paid', paid_at = closed_at where status = 'Finished';
   alter table public.orders enable trigger orders_set_closed_at;
   commit;
   ```

   Don't run it again later: it would mark finished but unpaid orders as paid.
5. Open the live app and check "Viso pelnas", the "Apmokėti" button and one old order.
