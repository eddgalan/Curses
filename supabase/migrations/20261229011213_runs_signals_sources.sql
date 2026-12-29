alter table ai_radar.daily_snapshots rename to runs;
alter table ai_radar.daily_signals rename to signals;
alter table ai_radar.signals rename column snapshot_id to run_id;

create table ai_radar.sources (
  run_id uuid not null,
  signal_id text not null,
  source_id text not null,
  position integer not null check (position >= 0),
  name text not null,
  url text not null,
  type text not null check (type in ('primary', 'secondary')),
  accessed_on text not null,
  primary key (run_id, signal_id, source_id),
  unique (run_id, signal_id, position),
  foreign key (run_id, signal_id) references ai_radar.signals (run_id, signal_id)
);

insert into ai_radar.sources (run_id, signal_id, source_id, position, name, url, type, accessed_on)
select signals.run_id, signals.signal_id, source ->> 'id', ordinal - 1,
       source ->> 'name', source ->> 'url', source ->> 'type', source ->> 'accessed_on'
from ai_radar.signals as signals
cross join lateral jsonb_array_elements(signals.payload -> 'sources')
  with ordinality as entries(source, ordinal);

revoke all on ai_radar.sources from public, anon, authenticated, service_role;
grant select, insert on ai_radar.sources to ai_radar_writer;

alter table ai_radar.sources enable row level security;

create policy writer_reads_sources on ai_radar.sources
  for select to ai_radar_writer using (true);
create policy writer_inserts_sources on ai_radar.sources
  for insert to ai_radar_writer with check (true);
