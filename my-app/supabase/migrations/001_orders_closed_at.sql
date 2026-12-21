-- Saves when an order was closed (status Finished or Canceled) in
-- orders.closed_at. The column itself was added in the Table Editor
-- (timestamptz, nullable, no default); this adds the rule that fills it.
--
-- Rules:
--   open   -> closed  (e.g. Active -> Finished)     closed_at = now
--   closed -> closed  (Finished <-> Canceled)       closed_at kept (first close)
--   closed -> open    (order reopened)              closed_at cleared
--   status not changed                              closed_at left as it was
--
-- Run it once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run again: it replaces the function and trigger.

-- Make sure the column exists (does nothing if it was already added).
alter table public.orders add column if not exists closed_at timestamptz;

create or replace function public.set_order_closed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  closed_statuses constant text[] := array['Finished', 'Canceled'];
  is_closed boolean;
  was_closed boolean := false;
begin
  is_closed := new.status::text = any (closed_statuses);

  if tg_op = 'UPDATE' then
    -- Status saved again with the same value: leave the date alone.
    if new.status is not distinct from old.status then
      return new;
    end if;
    was_closed := coalesce(old.status::text = any (closed_statuses), false);
  end if;

  if not coalesce(is_closed, false) then
    new.closed_at := null;
  elsif was_closed and old.closed_at is not null then
    new.closed_at := old.closed_at;
  else
    new.closed_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists orders_set_closed_at on public.orders;

create trigger orders_set_closed_at
  before insert or update of status on public.orders
  for each row
  execute function public.set_order_closed_at();
