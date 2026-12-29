'use client';

import { useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { impactLabels, rankSignals, summarizeSignals } from '../lib/radar-ranking.js';

const pageSize = 8;
const emptyFilters = { search: '', date: '', source: '' };
const dateFormat = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric', month: 'short', timeZone: 'UTC',
});
const captureFormat = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const numberFormat = new Intl.NumberFormat('es-MX');

function Filters({ dates, sources, filters, onChange, searchInput }) {
  return (
    <div className="ranking-toolbar" role="search" aria-label="Filtros del ranking">
      <label className="search-field">
        <span className="sr-only">Buscar señales y etiquetas</span>
        <span className="search-icon" aria-hidden="true" />
        <input
          ref={searchInput}
          type="search"
          value={filters.search}
          placeholder="Buscar señales y etiquetas"
          onChange={event => onChange('search', event.target.value)}
        />
      </label>
      <label>
        <span className="sr-only">Fecha de captura</span>
        <select value={filters.date} onChange={event => onChange('date', event.target.value)}>
          <option value="">Todas las capturas</option>
          {dates.map(date => <option key={date} value={date}>{captureFormat.format(new Date(date))}</option>)}
        </select>
      </label>
      <label>
        <span className="sr-only">Fuente</span>
        <select value={filters.source} onChange={event => onChange('source', event.target.value)}>
          <option value="">Todas las fuentes</option>
          {sources.map(source => <option key={source} value={source}>{source}</option>)}
        </select>
      </label>
    </div>
  );
}

function RankingSummary({ total, high, confirmed, references }) {
  return (
    <dl className="ranking-stats grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Resumen de resultados">
      <div className="stat"><dt>Señales</dt><dd>{numberFormat.format(total)}</dd></div>
      <div className="stat stat-highlight"><dt>Alto impacto</dt><dd>{numberFormat.format(high)}</dd></div>
      <div className="stat"><dt>Confirmadas</dt><dd>{numberFormat.format(confirmed)}</dd></div>
      <div className="stat"><dt>Referencias</dt><dd>{numberFormat.format(references)}</dd></div>
    </dl>
  );
}

function RankingTable({ signals, offset, ascending, onSort }) {
  return (
    <div className="ranking-table-frame">
      <table className="ranking-table" role="table">
        <caption className="sr-only">Señales ordenadas por impacto</caption>
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader" className="rank-number"><span aria-hidden="true">#</span><span className="sr-only">Posición</span></th>
            <th scope="col" role="columnheader" className="rank-signal">Señal</th>
            <th scope="col" role="columnheader" className="rank-impact" aria-sort={ascending ? 'ascending' : 'descending'}>
              <button type="button" className="sort-button" onClick={onSort}>
                Impacto <span aria-hidden="true">{ascending ? '↑' : '↓'}</span>
              </button>
            </th>
            <th scope="col" role="columnheader" className="rank-sources">Fuentes</th>
            <th scope="col" role="columnheader" className="rank-status">Verificación</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {signals.map((signal, index) => (
            <tr key={`${signal.captureDate}/${signal.id}`} role="row">
              <td role="cell" className="rank-number">{offset + index + 1}</td>
              <th role="rowheader" scope="row" className="rank-signal">
                <span className="signal-title">{signal.title}</span>
                <time className="signal-date" dateTime={signal.newsDate}>{dateFormat.format(new Date(signal.newsDate))}</time>
                {signal.tags.length > 0 && (
                  <ul className="signal-tags flex flex-wrap gap-1" aria-label="Etiquetas">
                    {signal.tags.map(tag => <li key={tag}>{tag}</li>)}
                  </ul>
                )}
              </th>
              <td role="cell" className="rank-impact">
                <span className="mobile-label" aria-hidden="true">Impacto</span>
                <span className={`impact impact-${signal.impact}`}>{impactLabels[signal.impact]}</span>
              </td>
              <td role="cell" className="rank-sources">
                <span className="mobile-label" aria-hidden="true">Fuentes</span>
                {signal.sourceCount}
              </td>
              <td role="cell" className="rank-status">
                <span className="mobile-label" aria-hidden="true">Verificación</span>
                <span className={`verification ${signal.confirmed ? 'verification-confirmed' : ''}`}>
                  {signal.confirmed ? 'Primaria' : 'Secundaria'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Pagination({ currentPage, totalPages, onPage }) {
  const firstPage = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, index) => firstPage + index);

  return (
    <nav className="pagination flex flex-wrap gap-1" aria-label="Páginas del ranking">
      {totalPages > 5 && (
        <button type="button" aria-label="Página anterior" disabled={currentPage === 1} onClick={() => onPage(currentPage - 1)}>‹</button>
      )}
      {pages.map(page => (
        <button
          key={page}
          type="button"
          aria-label={`Página ${page}`}
          aria-current={currentPage === page ? 'page' : undefined}
          onClick={() => onPage(page)}
        >
          {page}
        </button>
      ))}
      {totalPages > 5 && (
        <button type="button" aria-label="Página siguiente" disabled={currentPage === totalPages} onClick={() => onPage(currentPage + 1)}>›</button>
      )}
    </nav>
  );
}

export function RadarRanking({ mode, dates, signals, sources }) {
  const searchInput = useRef(null);
  const [filters, setFilters] = useState(emptyFilters);
  const [ascending, setAscending] = useState(false);
  const [page, setPage] = useState(1);
  const ranked = useMemo(() => rankSignals(signals, { ...filters, ascending }), [signals, filters, ascending]);
  const summary = summarizeSignals(ranked);
  const totalPages = Math.ceil(summary.total / pageSize);
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const offset = (currentPage - 1) * pageSize;
  const displayed = ranked.slice(offset, offset + pageSize);
  const hasFilters = Boolean(filters.search.trim() || filters.date || filters.source);
  const captureCount = filters.date ? 1 : dates.length;
  const captureLabel = captureCount === 1 ? 'captura' : 'capturas';
  const localLabel = captureCount === 1 ? 'local' : 'locales';

  function changeFilter(field, value) {
    setFilters(previous => ({ ...previous, [field]: value }));
    setPage(1);
  }

  function changeSort() {
    setAscending(previous => !previous);
    setPage(1);
  }

  function clearFilters() {
    setFilters(emptyFilters);
    setPage(1);
    searchInput.current?.focus();
  }

  return (
    <>
      <Filters dates={dates} sources={sources} filters={filters} onChange={changeFilter} searchInput={searchInput} />
      <section className="ranking-content" aria-labelledby="ranking-heading">
        <div className="ranking-heading flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h1 id="ranking-heading">Ranking de señales</h1>
          <p>{captureCount} {captureLabel}{mode === 'fixtures' ? ` ${localLabel} (fixtures)` : ''}</p>
        </div>
        <RankingSummary {...summary} />
        {!!displayed.length && <RankingTable signals={displayed} offset={offset} ascending={ascending} onSort={changeSort} />}
        <div className={displayed.length ? 'ranking-footer flex flex-wrap items-center justify-between gap-2' : 'state-panel'}>
          <p role="status" aria-atomic="true">
            {displayed.length
              ? `${offset + 1}–${offset + displayed.length} de ${summary.total} ${summary.total === 1 ? 'señal' : 'señales'}`
              : hasFilters ? 'No hay señales que coincidan con los filtros.' : 'Todavía no hay señales disponibles.'}
          </p>
          {totalPages > 1 && <Pagination currentPage={currentPage} totalPages={totalPages} onPage={setPage} />}
          {!displayed.length && hasFilters && (
            <button className="state-action" type="button" onClick={clearFilters}>Limpiar filtros</button>
          )}
        </div>
      </section>
    </>
  );
}

export function RankingError() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  return (
    <section className="ranking-content" aria-labelledby="error-heading">
      <h1 id="error-heading">Ranking de señales</h1>
      <div className="state-panel">
        <p role="alert">No se pudieron cargar las señales.</p>
        <button
          className="state-action"
          type="button"
          disabled={isPending}
          onClick={() => startTransition(() => router.refresh())}
        >
          {isPending ? 'Reintentando…' : 'Reintentar'}
        </button>
      </div>
    </section>
  );
}
