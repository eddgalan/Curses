import { Suspense } from 'react';
import { connection } from 'next/server';
import { loadRadarRanking } from '../lib/radar-ranking-store.js';
import { RadarRanking, RankingError } from './radar-ranking.js';

async function RankingData() {
  await connection();
  try {
    const ranking = await loadRadarRanking();
    return <RadarRanking {...ranking} />;
  } catch {
    return <RankingError />;
  }
}

function RankingLoading() {
  return (
    <section className="ranking-content" aria-labelledby="loading-heading">
      <h1 id="loading-heading">Ranking de señales</h1>
      <p className="state-panel" role="status">Cargando señales…</p>
    </section>
  );
}

export default function Page() {
  return (
    <main className="radar-shell">
      <Suspense fallback={<RankingLoading />}>
        <RankingData />
      </Suspense>
    </main>
  );
}
