create table if not exists matches (
  fixture_id bigint primary key,
  home_team text not null,
  away_team text not null,
  status text not null,
  minute integer,
  home_score integer default 0,
  away_score integer default 0,
  start_time timestamptz,
  updated_at timestamptz default now()
);
create table if not exists odds_snapshots (
  id uuid primary key default gen_random_uuid(),
  fixture_id bigint references matches(fixture_id),
  market text not null,
  home_odds numeric,
  draw_odds numeric,
  away_odds numeric,
  source_timestamp timestamptz not null,
  created_at timestamptz default now()
);
create table if not exists market_signals (
  id uuid primary key default gen_random_uuid(),
  fixture_id bigint references matches(fixture_id),
  signal_type text not null,
  decision text not null,
  market text not null,
  previous_odds numeric,
  current_odds numeric,
  percent_change numeric,
  direction text,
  severity text,
  confidence integer,
  reason_code text,
  explanation text,
  created_at timestamptz default now()
);
create table if not exists signal_resolutions (
  id uuid primary key default gen_random_uuid(),
  signal_id uuid references market_signals(id),
  fixture_id bigint references matches(fixture_id),
  result text not null,
  resolved_at timestamptz default now(),
  notes text
);
create table if not exists agent_runs (
  id uuid primary key default gen_random_uuid(),
  status text not null,
  started_at timestamptz default now(),
  ended_at timestamptz,
  events_processed integer default 0,
  signals_created integer default 0,
  errors_count integer default 0,
  notes text
);
