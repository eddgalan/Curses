import { handleDailySnapshot } from '../../../lib/daily-snapshot-handler.js';
import { storeDailySnapshot } from '../../../lib/daily-snapshot-store.js';

export const runtime = 'nodejs';

export function POST(request) {
  return handleDailySnapshot(request, {
    token: process.env.AIRADAR_WRITE_TOKEN,
    store: storeDailySnapshot,
  });
}
