import assert from 'node:assert/strict';
import test from 'node:test';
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
  assert.deepEqual(summarizeSignals(ranked), { total: 1, high: 1, confirmed: 1, references: 2 });
  assert.deepEqual(rankSignals(signals, { date: '2026-12-29', source: 'example.com' }), []);
});
