-- Fluton Whack — global leaderboard (Supabase / Postgres)
-- Paste this whole file into: Supabase dashboard → SQL Editor → New query → Run
-- Safe to run twice (everything is "if not exists" / "or replace").

-- 1. one row per player; key is the lowercased name so "Amina" and "AMINA"
--    cannot both hold a row. The API only writes when the round is better.
create table if not exists public.scores (
  key        text primary key,
  name       text not null,
  score      integer not null check (score >= 0 and score <= 20000),
  combo      integer not null default 0,
  acc        integer not null default 0,
  session    text,
  created_at timestamptz not null default now()
);

-- 2. the board read is: order by score desc, combo desc, created_at asc limit 10
create index if not exists scores_rank_idx
  on public.scores (score desc, combo desc, created_at asc);

-- 3. row level security: the browser (anon key) may only read.
alter table public.scores enable row level security;

drop policy if exists "scores are readable" on public.scores;
create policy "scores are readable"
  on public.scores
  for select
  using (true);

-- no insert / update / delete policy on purpose: writes happen only through the
-- Vercel function, which uses the service_role key and bypasses RLS.
revoke all on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;

-- 4. optional: carry the four rows the old GitHub board had, so the players
--    who already made it do not lose their place. Comment this block out if
--    you prefer to start from an empty board.
insert into public.scores (key, name, score, combo, acc)
values
  ('king',    'king',    3085, 17, 97),
  ('levsage', 'LevSage', 2265, 41, 99),
  ('jackson', 'Jackson', 2025, 18, 100),
  ('fluton',  'FLUTON',   175, 10, 100)
on conflict (key) do nothing;

-- 5. check
select name, score, combo, acc from public.scores order by score desc limit 10;
