import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parseSourceUrl, readSnapshot } from './daily-snapshot.js';
import { queryRankingRows } from './daily-snapshot-store.js';

const dailyDirectory = join(process.cwd(), 'data', 'daily');

async function readFixtureRows() {
  const files = await readdir(dailyDirectory);
  return files.filter(file => /^\d{4}-\d{2}-\d{2}\.json$/.test(file)).flatMap(file => {
    const snapshot = readSnapshot(join(dailyDirectory, file), file.slice(0, -5), { allowLegacySourceUrls: true });
    if (!snapshot.signals.length) return [{ capture_date: snapshot.date, signal_id: null }];

    return snapshot.signals.map((signal, position) => ({
      capture_date: snapshot.date,
      signal_id: signal.id,
      position,
      title: signal.title,
      news_date: signal.news_date,
      impact: signal.impact.level,
      verification: signal.status.verification,
      tags: signal.tags,
      source_urls: signal.sources.map(source => source.url),
    }));
  });
}

export async function loadRadarRanking() {
  const mode = process.env.AIRADAR_RANKING_MODE || 'supabase';
  if (mode !== 'supabase' && mode !== 'fixtures') {
    throw new Error('Invalid AIRADAR_RANKING_MODE');
  }

  const rows = mode === 'fixtures' ? await readFixtureRows() : await queryRankingRows();
  const dates = [...new Set(rows.map(row => row.capture_date))].sort().reverse();
  const signals = rows.filter(row => row.signal_id !== null).map(row => {
    const domains = row.source_urls.map(url => parseSourceUrl(url)?.hostname.replace(/^www\./, '')).filter(Boolean);
    return {
      id: row.signal_id,
      captureDate: row.capture_date,
      position: row.position,
      title: row.title,
      newsDate: row.news_date,
      impact: row.impact,
      confirmed: row.verification === 'primary_source_confirmed',
      tags: row.tags ?? [],
      sourceCount: domains.length,
      sourceDomains: [...new Set(domains)],
    };
  });
  const sources = [...new Set(signals.flatMap(signal => signal.sourceDomains))].sort();
  return { mode, dates, signals, sources };
}
