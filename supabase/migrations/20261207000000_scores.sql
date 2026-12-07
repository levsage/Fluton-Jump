-- Fluton Whack — global leaderboard.
-- One row per player (key = lower(name)); a player's row only ever moves up.
create table if not exists public.scores (
  key        text primary key,                    -- lower(name), the dedupe key
  name       text not null,                       -- name as typed (12 chars max)
  score      integer not null check (score >= 0 and score <= 20000),
  combo      integer not null default 0,
  acc        integer not null default 0,
  session    text,                                -- optional browser id
  created_at timestamptz not null default now()
);

create index if not exists scores_rank_idx on public.scores (score desc, combo desc, created_at asc);

-- the API talks to this table with the service-role key only
alter table public.scores enable row level security;

drop policy if exists "scores are readable" on public.scores;
create policy "scores are readable"
  on public.scores for select
  using (true);

-- no insert/update/delete policy on purpose: anon clients can read, never write
revoke all on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;
