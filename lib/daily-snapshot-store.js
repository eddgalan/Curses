import postgres from 'postgres';
import { snapshotFingerprint } from './daily-snapshot.js';

let connection;

function database() {
  if (connection) return connection;
  const url = new URL(process.env.SUPABASE_DATABASE_URL);
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
    throw new Error('Expected a Postgres connection URL');
  }

  // Keep driver settings under server control, independent of URL options.
  url.search = '';
  connection = postgres(url.toString(), {
    ssl: { rejectUnauthorized: true },
    prepare: false,
    max: 1,
    connect_timeout: 10,
    onnotice: () => {},
  });
  return connection;
}

export function storeDailySnapshot(snapshot, sql = database()) {
  const fingerprint = snapshotFingerprint(snapshot);
  return sql.begin('isolation level read committed', async transaction => {
    const [revision] = await transaction`
      insert into ai_radar.runs
        (date, schema_version, timezone, language, saved_at, methodology, fingerprint)
      values
        (${snapshot.date}, ${snapshot.schema_version}, ${snapshot.timezone},
         ${snapshot.language}, ${snapshot.saved_at}, ${snapshot.methodology}, ${fingerprint})
      on conflict (date, fingerprint) do nothing
      returning id
    `;

    if (revision) {
      await transaction`
        insert into ai_radar.signals (run_id, signal_id, position, payload)
        select ${revision.id}, signal ->> 'id', ordinal - 1, signal
        from jsonb_array_elements(${transaction.json(snapshot.signals)})
          with ordinality as entries(signal, ordinal)
      `;
      await transaction`
        insert into ai_radar.sources
          (run_id, signal_id, source_id, position, name, url, type, accessed_on)
        select signals.run_id, signals.signal_id, source ->> 'id', ordinal - 1,
               source ->> 'name', source ->> 'url', source ->> 'type', source ->> 'accessed_on'
        from ai_radar.signals as signals
        cross join lateral jsonb_array_elements(signals.payload -> 'sources')
          with ordinality as entries(source, ordinal)
        where signals.run_id = ${revision.id}
      `;
      return {
        id: revision.id,
        created: true,
        date: snapshot.date,
        signal_count: snapshot.signals.length,
      };
    }

    // READ COMMITTED gives this statement a fresh view after a concurrent insert commits.
    const [existing] = await transaction`
      select runs.id, count(signals.signal_id)::integer as signal_count
      from ai_radar.runs as runs
      left join ai_radar.signals as signals on signals.run_id = runs.id
      where runs.date = ${snapshot.date} and runs.fingerprint = ${fingerprint}
      group by runs.id
    `;
    return { ...existing, created: false, date: snapshot.date };
  });
}

export function querySignals({ date, count, order, status, tag }, sql = database()) {
  const dateFilter = date ? sql`where date = ${date}` : sql``;
  const verificationFilter = status
    ? sql`and signals.payload #>> '{status,verification}' = ${status}` : sql``;
  const tagFilter = tag ? sql`and (signals.payload -> 'tags') ? ${tag}` : sql``;
  const newsOrder = order === 'asc' ? sql`asc` : sql`desc`;

  return sql`
    with latest_runs as (
      select distinct on (date) id, date
      from ai_radar.runs
      ${dateFilter}
      order by date, saved_at desc, id desc
    )
    select runs.id as run_id, runs.date::text as date, signals.position, signals.payload as signal
    from latest_runs as runs
    join ai_radar.signals as signals on signals.run_id = runs.id
    where true
      ${verificationFilter}
      ${tagFilter}
    order by (signals.payload ->> 'news_date') ${newsOrder}, runs.date desc, signals.position
    limit ${count}
  `;
}

export function queryRuns({ date }, sql = database()) {
  const dateFilter = date ? sql`where runs.date = ${date}` : sql``;
  return sql`
    select runs.id, runs.date::text as date, runs.schema_version, runs.timezone, runs.language,
           runs.saved_at, runs.methodology, count(signals.signal_id)::integer as signal_count
    from ai_radar.runs as runs
    left join ai_radar.signals as signals on signals.run_id = runs.id
    ${dateFilter}
    group by runs.id
    order by runs.date desc, runs.saved_at desc, runs.id desc
  `;
}
