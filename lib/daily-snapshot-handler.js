import { createHash, timingSafeEqual } from 'node:crypto';
import { validateSnapshot } from './daily-snapshot.js';

function digest(value) {
  return createHash('sha256').update(value).digest();
}

export function requireBearer(request, token) {
  const supplied = /^Bearer ([^\s,]+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token || !supplied || !timingSafeEqual(digest(token), digest(supplied))) {
    return Response.json({ error: 'Unauthorized' }, {
      status: 401,
      headers: { 'WWW-Authenticate': 'Bearer' },
    });
  }
  return null;
}

export function storageUnavailable() {
  return Response.json({ error: 'Snapshot storage unavailable' }, { status: 503 });
}

export async function saveSnapshotResponse(snapshot, store) {
  try {
    const result = await store(snapshot);
    return Response.json(result, { status: result.created ? 201 : 200 });
  } catch {
    return storageUnavailable();
  }
}

export async function handleDailySnapshot(request, { token, store }) {
  const unauthorized = requireBearer(request, token);
  if (unauthorized) return unauthorized;

  let snapshot;
  try {
    snapshot = await request.json();
  } catch {
    return Response.json({ error: 'Malformed JSON' }, { status: 400 });
  }

  try {
    validateSnapshot(snapshot);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 422 });
  }

  return saveSnapshotResponse(snapshot, store);
}
