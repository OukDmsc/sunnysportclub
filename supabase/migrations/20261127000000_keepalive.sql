-- Keeps a free Supabase project active.
-- /api/health reads this table once a day through the Vercel cron job.
-- RLS is enabled with no public policies, so only the service role can read it.

create table if not exists public.keepalive (
  id smallint primary key default 1 check (id = 1),
  touched_at timestamptz not null default now()
);

insert into public.keepalive (id)
values (1)
on conflict (id) do nothing;

alter table public.keepalive enable row level security;
