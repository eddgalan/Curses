import { importDailySnapshot } from '../../../../lib/radar-api.js';
import { storeDailySnapshot } from '../../../../lib/daily-snapshot-store.js';

export const runtime = 'nodejs';

export function POST(request) {
  return importDailySnapshot(request, {
    token: process.env.AIRADAR_WRITE_TOKEN,
    store: storeDailySnapshot,
  });
}
