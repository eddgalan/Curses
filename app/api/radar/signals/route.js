import { getSignals } from '../../../../lib/radar-api.js';
import { querySignals } from '../../../../lib/daily-snapshot-store.js';

export const runtime = 'nodejs';

export function GET(request) {
  return getSignals(request, {
    token: process.env.AIRADAR_WRITE_TOKEN,
    query: querySignals,
  });
}
