import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import fixture from '../data/daily/2026-12-22.json' with { type: 'json' };
import { getRuns, getSignals, importDailySnapshot } from '../lib/radar-api.js';
import { validateSnapshot } from '../lib/daily-snapshot.js';

const token = 'test-token';
const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
const baseUrl = 'http://localhost/api/radar';

function importRequest(body) {
  return new Request(`${baseUrl}/import-daily`, { method: 'POST', headers, body });
}

test('import checks the date and file, then returns the normal persistence receipt', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'airadar-import-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, `${fixture.date}.json`);
  const body = JSON.stringify({ date: fixture.date });
  const receipt = { id: 'test-id', created: true, date: fixture.date, signal_count: fixture.signals.length };
  let calls = 0;
  const dependencies = {
    token,
    dataDirectory: directory,
    store: async snapshot => {
      assert.deepEqual(snapshot, fixture);
      return { ...receipt, created: ++calls === 1 };
    },
  };

  for (const invalid of ['{', '{}', '{"date":"../secrets"}', '{"date":"2026-02-30"}', '{"date":"0000-01-01"}']) {
    assert.equal((await importDailySnapshot(importRequest(invalid), dependencies)).status, 400);
  }
  assert.equal((await importDailySnapshot(importRequest(body), dependencies)).status, 404);

  writeFileSync(path, JSON.stringify({ ...fixture, date: '2026-12-21' }));
  assert.equal((await importDailySnapshot(importRequest(body), dependencies)).status, 422);
  assert.equal(calls, 0);

  writeFileSync(path, JSON.stringify(fixture));
  const initial = await importDailySnapshot(importRequest(body), dependencies);
  const repeat = await importDailySnapshot(importRequest(body), dependencies);
  assert.equal(initial.status, 201);
  assert.deepEqual(await initial.json(), receipt);
  assert.equal(repeat.status, 200);
  assert.deepEqual(await repeat.json(), { ...receipt, created: false });
});

test('all Radar handlers authenticate before accessing storage', async () => {
  const fail = () => assert.fail('Storage accessed without authorization');
  const result = await importDailySnapshot(new Request(`${baseUrl}/import-daily`, {
    method: 'POST', body: '{',
  }), { token, store: fail });
  assert.equal(result.status, 401);
  for (const [path, handler] of [['signals', getSignals], ['runs', getRuns]]) {
    const response = await handler(new Request(`${baseUrl}/${path}`), { token, query: fail });
    assert.equal(response.status, 401);
  }
});

test('signals forwards validated filters and supplies defaults', async () => {
  const expected = { date: fixture.date, count: 2, order: 'asc', status: 'primary_source_confirmed', tag: 'models' };
  const rows = [{ run_id: 'test-id', date: fixture.date, position: 0, signal: fixture.signals[0] }];
  const url = `${baseUrl}/signals?date=${fixture.date}&count=2&corder=asc&status=primary_source_confirmed&tag=models`;
  const response = await getSignals(new Request(url, { headers }), {
    token,
    query: async filters => {
      assert.deepEqual(filters, expected);
      return rows;
    },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await response.json(), { signals: rows });

  const empty = await getSignals(new Request(`${baseUrl}/signals`, { headers }), {
    token,
    query: async filters => {
      assert.deepEqual(filters, { date: null, count: 5, order: 'desc', status: null, tag: null });
      return [];
    },
  });
  assert.deepEqual(await empty.json(), { signals: [] });
});

test('query endpoints reject invalid filters before accessing storage', async () => {
  const query = () => assert.fail('Storage was accessed for an invalid filter');
  for (const search of ['date=2026-02-30', 'date=0000-01-01', 'count=0', 'count=101',
    'count=1e1', 'corder=random', 'status=unknown', 'tag=Not-a-tag']) {
    const response = await getSignals(new Request(`${baseUrl}/signals?${search}`, { headers }), { token, query });
    assert.equal(response.status, 400, search);
  }
  const response = await getRuns(new Request(`${baseUrl}/runs?date=today`, { headers }), { token, query });
  assert.equal(response.status, 400);
});

test('runs returns metadata and hides connection details on storage failure', async () => {
  const request = new Request(`${baseUrl}/runs?date=${fixture.date}`, { headers });
  const rows = [{ id: 'test-id', date: fixture.date, signal_count: fixture.signals.length }];
  const response = await getRuns(request, {
    token,
    query: async filters => {
      assert.deepEqual(filters, { date: fixture.date });
      return rows;
    },
  });
  assert.deepEqual(await response.json(), { runs: rows });

  const failure = await getRuns(request, {
    token,
    query: () => { throw new Error('postgres://private:password@private-host'); },
  });
  assert.equal(failure.status, 503);
  assert.deepEqual(await failure.json(), { error: 'Snapshot storage unavailable' });
});

test('snapshot tags can be omitted or supplied as unique lowercase labels', () => {
  validateSnapshot(fixture);
  const tagged = structuredClone(fixture);
  tagged.signals[0].tags = ['language-models'];
  validateSnapshot(tagged);
  tagged.signals[0].tags.push('language-models');
  assert.throws(() => validateSnapshot(tagged), /duplicate items/);
  tagged.signals[0].tags = ['Not a tag'];
  assert.throws(() => validateSnapshot(tagged), /must match pattern/);
});
