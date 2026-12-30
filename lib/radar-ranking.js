export const impactLabels = {
  high: 'Alto',
  medium_high: 'Medio-alto',
  medium: 'Medio',
  low: 'Bajo',
};

const impactWeight = { high: 4, medium_high: 3, medium: 2, low: 1 };

function normalizeSearch(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('-', ' ');
}

export function rankSignals(signals, { search = '', date = '', source = '', ascending = false } = {}) {
  const terms = normalizeSearch(search).trim().split(/\s+/).filter(Boolean);
  const direction = ascending ? 1 : -1;

  return signals.filter(signal => {
    if (date && signal.captureDate !== date) return false;
    if (source && !signal.sourceDomains.includes(source)) return false;
    if (!terms.length) return true;

    const searchable = normalizeSearch([signal.title, ...signal.tags].join(' '));
    return terms.every(term => searchable.includes(term));
  }).sort((left, right) => (
    direction * (impactWeight[left.impact] - impactWeight[right.impact])
    || right.newsDate.localeCompare(left.newsDate)
    || right.captureDate.localeCompare(left.captureDate)
    || left.position - right.position
  ));
}

export function summarizeSignals(signals) {
  const captureDates = new Set();
  let high = 0;
  let confirmed = 0;
  let references = 0;
  for (const signal of signals) {
    captureDates.add(signal.captureDate);
    high += Number(signal.impact === 'high');
    confirmed += Number(signal.confirmed);
    references += signal.sourceCount;
  }
  return { total: signals.length, high, confirmed, references, captures: captureDates.size };
}
