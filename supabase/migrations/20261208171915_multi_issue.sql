-- Multi-issue support: URL slugs, at most one current issue, atomic rollover.
--
-- APPLIED to production 2026-12-08 (version 20261208171915). Additive; the
-- code that reads issues.slug needs it. Original note: apply BEFORE deploying —
-- current production code ignores the new column, so this is safe any time.
--
-- Switching the live issue afterwards (SQL editor):
--   select public.set_current_issue('fall-2026');

begin;

-- 1. Slugs: /issues/<slug>. Backfilled from semester ("Spring 2026" → spring-2026).
alter table public.issues add column slug text;
update public.issues set slug = public.slugify(semester);
alter table public.issues alter column slug set not null;
alter table public.issues add constraint issues_slug_key unique (slug);

-- New issues get a unique slug automatically, so creating one in the Supabase
-- Table Editor can leave the field blank. Insert-only on purpose: renaming a
-- semester must not break its URL.
create or replace function public.set_issue_slug()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  base text := coalesce(nullif(public.slugify(new.semester), 'contributor'), 'issue');
  candidate text := base;
  n int := 1;
begin
  if new.slug is not null and new.slug <> '' then
    return new;
  end if;
  while exists (select 1 from public.issues where slug = candidate) loop
    n := n + 1;
    candidate := base || '-' || n;
  end loop;
  new.slug := candidate;
  return new;
end
$$;

create trigger issues_set_slug
  before insert on public.issues
  for each row execute function public.set_issue_slug();

-- 2. At most one current issue. Before this, flipping the new issue on before
--    flipping the old one off gave two "current" rows and blanked the homepage.
create unique index issues_one_current on public.issues ((true)) where is_current;

-- 3. Atomic rollover. Two statements on purpose: a non-deferrable unique index
--    is checked row by row, so a single UPDATE could briefly see two current
--    rows and fail depending on row order. Inside one function call it is
--    still a single transaction — no moment with zero current issues is
--    visible to readers.
create or replace function public.set_current_issue(p_slug text)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  target uuid;
begin
  select id into target from public.issues where slug = p_slug;
  if target is null then
    raise exception 'No issue with slug "%"', p_slug;
  end if;

  update public.issues set is_current = false where is_current and id <> target;
  update public.issues set is_current = true  where id = target;
end
$$;

revoke execute on function public.set_current_issue(text) from public, anon;
grant execute on function public.set_current_issue(text) to authenticated;

-- 4. Every issue page filters works by issue.
create index if not exists works_issue_id_idx on public.works (issue_id);

commit;
