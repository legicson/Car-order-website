-- Adds the Paid status and the date an order was paid (orders.paid_at).
-- Replaces the function from 001_orders_closed_at.sql, which does not know
-- "Paid" and would clear closed_at. Do not run 001 again after this file.
--
-- Rules (closed_at = work finished, or canceled when status is Canceled):
--   in progress -> Finished            closed_at = now,  paid_at empty
--   in progress -> Paid                closed_at = now,  paid_at = now
--   Finished    -> Paid                closed_at kept,   paid_at = now
--   Paid        -> Finished            closed_at kept,   paid_at cleared
--   any         -> Canceled            closed_at = now,  paid_at cleared
--   Canceled    -> Finished / Paid     closed_at = now
--   any         -> in progress         both cleared
--   status not changed                 both left as they were
--
-- Run it in Supabase: SQL Editor -> New query -> paste -> Run.
-- Run it BEFORE deploying the app version that uses paid_at.
-- Safe to run again.

alter table public.orders add column if not exists paid_at timestamptz;

alter table public.orders drop constraint if exists orders_status_check;

alter table public.orders add constraint orders_status_check
  check (status in ('New', 'Active', 'Waiting for parts', 'Finished', 'Paid', 'Canceled'));

create or replace function public.set_order_closed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  old_status text;
begin
  if tg_op = 'UPDATE' then
    -- Status saved again with the same value: leave the dates alone.
    if new.status is not distinct from old.status then
      return new;
    end if;
    old_status := old.status;
  end if;

  if new.status in ('Finished', 'Paid') then
    if old_status in ('Finished', 'Paid') then
      new.closed_at := old.closed_at;
    else
      new.closed_at := now();
    end if;
  elsif new.status = 'Canceled' then
    new.closed_at := now();
  else
    new.closed_at := null;
  end if;

  if new.status = 'Paid' then
    new.paid_at := now();
  else
    new.paid_at := null;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_set_closed_at on public.orders;

create trigger orders_set_closed_at
  before insert or update of status on public.orders
  for each row
  execute function public.set_order_closed_at();
