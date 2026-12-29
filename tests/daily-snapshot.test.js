import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import fixture from '../data/daily/2026-10-22.json' with { type: 'json' };
import recentFixture from '../data/daily/2026-12-22.json' with { type: 'json' };
import { readSnapshot, snapshotFingerprint, validateSnapshot } from '../lib/daily-snapshot.js';
import { handleDailySnapshot } from '../lib/daily-snapshot-handler.js';

test('both checked-in snapshots satisfy the daily contract', () => {
  validateSnapshot(fixture);
  validateSnapshot(recentFixture);
});

test('schema format checks reject impossible dates, timestamps without an offset and invalid URIs', () => {
  const invalid = [
    snapshot => { snapshot.date = '2026-02-30'; },
    snapshot => { snapshot.signals[0].news_date = '2026-10-99'; },
    snapshot => { snapshot.saved_at = '2026-10-22T10:00:00'; },
    snapshot => { snapshot.signals[0].sources[0].url = 'https://not a uri'; },
  ];
  for (const change of invalid) {
    const snapshot = structuredClone(fixture);
    change(snapshot);
    assert.throws(() => validateSnapshot(snapshot), /must match format/);
  }
});

test('IDs and evidence references are scoped correctly', () => {
  const [signal] = fixture.signals;
  assert.throws(() => validateSnapshot({ ...fixture, signals: [signal, signal] }), /duplicate.*signal ID/);

  const duplicateSource = structuredClone(fixture);
  duplicateSource.signals[0].sources.push(signal.sources[0]);
  assert.throws(() => validateSnapshot(duplicateSource), /duplicate source IDs/);

  const missingSource = structuredClone(fixture);
  missingSource.signals[0].evidence.source_ids.push('missing-evidence');
  assert.throws(() => validateSnapshot(missingSource), /missing source/);
});

test('a dated file is required and its capture date must match its filename', t => {
  const directory = mkdtempSync(join(tmpdir(), 'airadar-contract-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, '2026-10-23.json');
  assert.throws(() => readSnapshot(path, '2026-10-23'), /ENOENT/);
  writeFileSync(path, JSON.stringify(fixture));
  assert.throws(() => readSnapshot(path, '2026-10-23'), /date does not match/);
});

test('fingerprints ignore saved_at and object key order and preserve editorial order', () => {
  const reorderKeys = value => {
    if (Array.isArray(value)) return value.map(reorderKeys);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).reverse().map(([key, child]) => [key, reorderKeys(child)]));
    }
    return value;
  };
  const fingerprint = snapshotFingerprint(fixture);
  assert.equal(snapshotFingerprint(reorderKeys(fixture)), fingerprint);
  assert.equal(snapshotFingerprint({ ...fixture, saved_at: recentFixture.saved_at }), fingerprint);
  assert.notEqual(snapshotFingerprint({ ...fixture, methodology: 'New content' }), fingerprint);
  assert.notEqual(snapshotFingerprint({ ...fixture, signals: [...fixture.signals].reverse() }), fingerprint);
});

test('preview returns date and count without calling fetch or reading API configuration', () => {
  const script = fileURLToPath(new URL('../scripts/save-daily.js', import.meta.url));
  const noNetwork = 'data:text/javascript,globalThis.fetch=()=>{throw Error("network called")}';
  const child = spawnSync(process.execPath, ['--import', noNetwork, script, '--day', fixture.date], {
    encoding: 'utf8',
    env: { ...process.env, AIRADAR_API_URL: 'invalid', AIRADAR_WRITE_TOKEN: '' },
  });
  assert.equal(child.status, 0, child.stderr);
  assert.deepEqual(JSON.parse(child.stdout), { date: fixture.date, signal_count: fixture.signals.length });
});

const token = 'test-token';
const receipt = {
  id: 'e66ba53e-022f-42ea-99f2-ea39dcb8554f',
  date: fixture.date,
  signal_count: fixture.signals.length,
};

function request(body, authorization) {
  const headers = authorization ? { Authorization: authorization } : {};
  return new Request('http://localhost/api/daily-snapshots', { method: 'POST', headers, body });
}

test('API authenticates before reading JSON and fails closed without a configured token', async () => {
  const store = () => assert.fail('Storage called for an unauthenticated request');
  for (const authorization of [undefined, 'Bearer wrong-token', 'Basic test-token', 'Bearer test-token, other']) {
    const response = await handleDailySnapshot(request('{', authorization), { token, store });
    assert.equal(response.status, 401);
    assert.equal(response.headers.get('www-authenticate'), 'Bearer');
  }
  const response = await handleDailySnapshot(request('{', `Bearer ${token}`), { store });
  assert.equal(response.status, 401);
});

test('API distinguishes malformed JSON, invalid contracts and unavailable storage', async () => {
  const unavailable = 'postgres://private:password@private-host';
  let calls = 0;
  const store = () => { calls += 1; throw new Error(unavailable); };
  for (const [body, status] of [['{', 400], ['[]', 422], [JSON.stringify(fixture), 503]]) {
    const response = await handleDailySnapshot(request(body, `Bearer ${token}`), { token, store });
    assert.equal(response.status, status);
    const error = await response.json();
    assert.ok(error.error);
    assert.ok(!error.error.includes(unavailable));
  }
  assert.equal(calls, 1);
});

test('API returns a receipt for both new and existing revisions', async () => {
  for (const created of [true, false]) {
    const store = async snapshot => {
      assert.deepEqual(snapshot, fixture);
      return { ...receipt, created };
    };
    const response = await handleDailySnapshot(request(JSON.stringify(fixture), `bearer ${token}`), { token, store });
    assert.equal(response.status, created ? 201 : 200);
    assert.deepEqual(await response.json(), { ...receipt, created });
  }
});
