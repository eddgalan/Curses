import { join } from 'node:path';
import schema from '../schemas/daily-signals.schema.json' with { type: 'json' };
import { readSnapshot, validateDay } from './daily-snapshot.js';
import { requireBearer, saveSnapshotResponse, storageUnavailable } from './daily-snapshot-handler.js';

const signalProperties = schema.properties.signals.items.properties;
const verificationStatuses = signalProperties.status.properties.verification.enum;
const tagPattern = new RegExp(signalProperties.tags.items.pattern);

export async function importDailySnapshot(request, {
  token, store, dataDirectory = join(process.cwd(), 'data', 'daily'),
}) {
  const unauthorized = requireBearer(request, token);
  if (unauthorized) return unauthorized;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Malformed JSON' }, { status: 400 });
  }

  let day;
  try {
    day = requestDate(body?.date);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }

  let snapshot;
  try {
    snapshot = readSnapshot(join(dataDirectory, `${day}.json`), day);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return Response.json({ error: 'Daily snapshot not found' }, { status: 404 });
    }
    if (error.code && error.code !== 'ERR_ENCODING_INVALID_ENCODED_DATA') {
      return Response.json({ error: 'Daily snapshot unavailable' }, { status: 503 });
    }
    return Response.json({ error: 'Daily file does not satisfy the snapshot contract' }, { status: 422 });
  }
  return saveSnapshotResponse(snapshot, store);
}

function requestDate(date) {
  try {
    validateDay(date);
    if (!date.startsWith('0000-')) return date;
  } catch {
    // Use the same message for schema and PostgreSQL calendar restrictions.
  }
  throw new Error('date must be a valid YYYY-MM-DD date');
}

function queryDate(params) {
  const date = params.get('date');
  return date ? requestDate(date) : null;
}

function signalFilters(params) {
  const date = queryDate(params);
  const rawCount = params.get('count') || '5';
  const count = Number(rawCount);
  if (!/^\d+$/.test(rawCount) || count < 1 || count > 100) {
    throw new Error('count must be an integer from 1 to 100');
  }
  const order = params.get('corder') || 'desc';
  if (order !== 'asc' && order !== 'desc') {
    throw new Error('corder must be asc or desc');
  }
  const status = params.get('status') || null;
  if (status && !verificationStatuses.includes(status)) {
    throw new Error('status must be primary_source_confirmed or secondary_sources_only');
  }
  const tag = params.get('tag') || null;
  if (tag && !tagPattern.test(tag)) {
    throw new Error('tag must be lowercase kebab-case');
  }
  return { date, count, order, status, tag };
}

async function queryResponse(request, { token, query }, parse, field) {
  const unauthorized = requireBearer(request, token);
  if (unauthorized) return unauthorized;

  let filters;
  try {
    filters = parse(new URL(request.url).searchParams);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }

  try {
    const rows = await query(filters);
    return Response.json({ [field]: rows }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return storageUnavailable();
  }
}

export function getSignals(request, dependencies) {
  return queryResponse(request, dependencies, signalFilters, 'signals');
}

export function getRuns(request, dependencies) {
  return queryResponse(request, dependencies, params => ({ date: queryDate(params) }), 'runs');
}
