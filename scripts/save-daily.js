import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { readSnapshot, today, validateDay } from '../lib/daily-snapshot.js';

async function submit(snapshot) {
  try {
    process.loadEnvFile(fileURLToPath(new URL('../.env.local', import.meta.url)));
  } catch (error) {
    if (error.code !== 'ENOENT') throw new Error('Cannot load .env.local');
  }

  const baseUrl = process.env.AIRADAR_API_URL;
  const token = process.env.AIRADAR_WRITE_TOKEN;
  if (!baseUrl || !token) {
    throw new Error('Configure AIRADAR_API_URL and AIRADAR_WRITE_TOKEN first');
  }

  let endpoint;
  try {
    endpoint = new URL('/api/daily-snapshots', baseUrl);
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname);
    if (endpoint.username || endpoint.password ||
        (endpoint.protocol !== 'https:' && !(endpoint.protocol === 'http:' && loopback))) {
      throw new Error();
    }
  } catch {
    throw new Error('AIRADAR_API_URL must be an HTTPS base URL or a loopback HTTP URL');
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(snapshot),
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
    });
    if (![200, 201].includes(response.status)) {
      throw new Error(`HTTP ${response.status}`);
    }

    const receipt = await response.json();
    if (!receipt || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(receipt.id) ||
        receipt.created !== (response.status === 201) || receipt.date !== snapshot.date ||
        receipt.signal_count !== snapshot.signals.length) {
      throw new Error('Invalid API receipt');
    }
    const { id, created, date, signal_count } = receipt;
    return { id, created, date, signal_count };
  } catch (error) {
    const status = /^HTTP \d{3}$/.test(error.message) ? ` (${error.message})` : '';
    throw new Error(`Save unconfirmed${status}. Keep the local snapshot and retry with npm run save-daily -- --day ${snapshot.date} --apply`);
  }
}

try {
  const { values } = parseArgs({
    options: { day: { type: 'string' }, apply: { type: 'boolean' }, help: { type: 'boolean' } },
  });
  if (values.help) {
    console.log('Usage: npm run save-daily -- [--day YYYY-MM-DD] [--apply]');
  } else {
    const day = validateDay(values.day ?? today());
    const path = fileURLToPath(new URL(`../data/daily/${day}.json`, import.meta.url));
    const snapshot = readSnapshot(path, day);
    const result = values.apply
      ? await submit(snapshot)
      : { date: snapshot.date, signal_count: snapshot.signals.length };
    console.log(JSON.stringify(result));
  }
} catch (error) {
  console.error(JSON.stringify({ error: error instanceof SyntaxError ? 'Malformed snapshot JSON' : error.message }));
  process.exitCode = 1;
}
