import { getRuns } from '../../../../lib/radar-api.js';
import { queryRuns } from '../../../../lib/daily-snapshot-store.js';

export const runtime = 'nodejs';

export function GET(request) {
  return getRuns(request, {
    token: process.env.AIRADAR_WRITE_TOKEN,
    query: queryRuns,
  });
}
