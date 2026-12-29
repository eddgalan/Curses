create role ai_radar_writer nologin;
create schema ai_radar;

create table ai_radar.daily_snapshots (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  schema_version text not null,
  timezone text not null,
  language text not null,
  saved_at timestamptz not null,
  methodology text not null,
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  unique (date, fingerprint)
);

create table ai_radar.daily_signals (
  snapshot_id uuid not null references ai_radar.daily_snapshots (id),
  signal_id text not null,
  position integer not null check (position >= 0),
  payload jsonb not null,
  primary key (snapshot_id, signal_id),
  unique (snapshot_id, position)
);

revoke all on schema ai_radar from public, anon, authenticated, service_role;
revoke all on all tables in schema ai_radar from public, anon, authenticated, service_role;

grant usage on schema ai_radar to ai_radar_writer;
grant select, insert on ai_radar.daily_snapshots, ai_radar.daily_signals to ai_radar_writer;

alter table ai_radar.daily_snapshots enable row level security;
alter table ai_radar.daily_signals enable row level security;

create policy writer_reads_snapshots on ai_radar.daily_snapshots
  for select to ai_radar_writer using (true);
create policy writer_inserts_snapshots on ai_radar.daily_snapshots
  for insert to ai_radar_writer with check (true);
create policy writer_reads_signals on ai_radar.daily_signals
  for select to ai_radar_writer using (true);
create policy writer_inserts_signals on ai_radar.daily_signals
  for insert to ai_radar_writer with check (true);
