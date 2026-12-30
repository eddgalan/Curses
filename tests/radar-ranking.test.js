import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import fixture from '../data/daily/2026-12-22.json' with { type: 'json' };
import { rankSignals, summarizeSignals } from '../lib/radar-ranking.js';

const signals = [
  {
    id: 'alpha', title: 'Automatización en la nube', tags: ['codigo-abierto'],
    captureDate: '2026-12-28', newsDate: '2026-12-24', position: 0,
    impact: 'high', confirmed: true, sourceCount: 2, sourceDomains: ['example.org', 'example.com'],
  },
  {
    id: 'beta', title: 'Herramienta para equipos', tags: ['automatizacion'],
    captureDate: '2026-12-28', newsDate: '2026-12-24', position: 1,
    impact: 'high', confirmed: false, sourceCount: 1, sourceDomains: ['example.com'],
  },
  {
    id: 'gamma', title: 'Nueva biblioteca', tags: ['codigo-abierto'],
    captureDate: '2026-12-29', newsDate: '2026-12-29', position: 0,
    impact: 'medium_high', confirmed: true, sourceCount: 1, sourceDomains: ['example.org'],
  },
];

test('impact outranks recency and ties preserve the capture’s editorial order', () => {
  const unordered = [signals[1], signals[2], signals[0]];
  assert.deepEqual(rankSignals(unordered).map(signal => signal.id), ['alpha', 'beta', 'gamma']);
  assert.deepEqual(rankSignals(unordered, { ascending: true }).map(signal => signal.id), ['gamma', 'alpha', 'beta']);
  assert.equal(unordered[0].id, 'beta');
});

test('combines accent-insensitive search across titles and tags with date and domain filters', () => {
  const ranked = rankSignals(signals, {
    search: '  automatizacion CÓDIGO abierto ', date: '2026-12-28', source: 'example.org',
  });
  assert.deepEqual(ranked.map(signal => signal.id), ['alpha']);
  assert.deepEqual(summarizeSignals(ranked), { total: 1, high: 1, confirmed: 1, references: 2, captures: 1 });
  assert.deepEqual(rankSignals(signals, { date: '2026-12-29', source: 'example.com' }), []);
});

test('counts distinct capture dates among the filtered signals', () => {
  assert.equal(summarizeSignals(rankSignals(signals)).captures, 2);
  assert.equal(summarizeSignals(rankSignals(signals, { source: 'example.com' })).captures, 1);
  assert.equal(summarizeSignals(rankSignals(signals, { search: 'biblioteca' })).captures, 1);
  assert.equal(summarizeSignals(rankSignals(signals, { date: '2026-12-29', source: 'example.com' })).captures, 0);
});

test('ranking loads healthy and legacy fixtures together when a URL is unusable', t => {
  const directory = mkdtempSync(join(tmpdir(), 'airadar-ranking-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const daily = join(directory, 'data', 'daily');
  mkdirSync(daily, { recursive: true });
  const legacy = structuredClone(fixture);
  legacy.date = '2026-12-23';
  legacy.signals[0].sources[0].url = 'https://example.com:65536/';
  for (const snapshot of [fixture, legacy]) {
    writeFileSync(join(daily, `${snapshot.date}.json`), JSON.stringify(snapshot));
  }

  const store = new URL('../lib/radar-ranking-store.js', import.meta.url);
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import { loadRadarRanking } from ${JSON.stringify(store.href)};
    console.log(JSON.stringify(await loadRadarRanking()));
  `], { cwd: directory, encoding: 'utf8', env: { ...process.env, AIRADAR_RANKING_MODE: 'fixtures' } });
  assert.equal(result.status, 0, result.stderr);
  const ranking = JSON.parse(result.stdout);
  assert.deepEqual(ranking.dates, [legacy.date, fixture.date]);
  assert.equal(ranking.signals.length, 2 * fixture.signals.length);
  const first = ranking.signals.find(signal => signal.captureDate === legacy.date && signal.position === 0);
  assert.equal(first.sourceCount, fixture.signals[0].sources.length - 1);
  assert.ok(!ranking.sources.includes('example.com'));
});
