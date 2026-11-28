// Détail d'une course : onglets Résultat / Grille / Qualifications / Pit stops.
// Chaque section gère son propre chargement et ses erreurs (ex. pit stops
// indisponibles avant 2011).

import { useMemo, useState } from 'react';
import { jolpica, type QualifyingResult, type Result } from '../api';
import { useApi } from '../hooks/useApi';
import { formatPoints, formatShortDate } from '../utils/format';
import { raceStart } from '../utils/race';
import { Avatar, CountryFlag, Flag, TeamDot } from './badges';
import { CacheBanner, ErrorState } from './ErrorState';
import { Skeleton, TableSkeleton } from './Skeleton';

type Section = 'result' | 'grid' | 'qualif' | 'pit';

const SECTIONS: Array<{ id: Section; label: string }> = [
  { id: 'result', label: 'Résultat' },
  { id: 'grid', label: 'Grille' },
  { id: 'qualif', label: 'Qualifications' },
  { id: 'pit', label: 'Pit stops' },
];

export function RaceDetail({ season, round }: { season: number; round: number }) {
  const results = useApi(`results-${season}-${round}`, (force) => jolpica.raceResults(season, round, { force }));
  const qualifying = useApi(`quali-${season}-${round}`, (force) => jolpica.raceQualifying(season, round, { force }));
  const pitStops = useApi(`pit-${season}-${round}`, (force) => jolpica.racePitStops(season, round, { force }));

  const [section, setSection] = useState<Section>('result');

  const race = results.data ?? qualifying.data ?? pitStops.data ?? null;
  const resultList = results.data?.Results ?? [];

  // Meilleur tour de la course (FastestLap rank 1).
  const bestLap = useMemo(() => {
    const withLap = resultList.filter((r) => r.FastestLap);
    withLap.sort((a, b) => parseInt(a.FastestLap!.rank, 10) - parseInt(b.FastestLap!.rank, 10));
    return withLap[0]?.FastestLap ?? null;
  }, [resultList]);
  const bestLapDriver = useMemo(() => {
    if (!bestLap) return null;
    return resultList.find((r) => r.FastestLap?.rank === '1')?.Driver ?? null;
  }, [bestLap, resultList]);

  const gridList = useMemo(() => {
    return [...resultList].sort((a, b) => {
      const ga = a.grid === '0' ? 999 : parseInt(a.grid, 10);
      const gb = b.grid === '0' ? 999 : parseInt(b.grid, 10);
      return ga - gb;
    });
  }, [resultList]);

  const loading = results.loading && !results.data;

  return (
    <section className="race-detail">
      <CacheBanner show={(results.fromCache || qualifying.fromCache || pitStops.fromCache) && !!(results.error || qualifying.error || pitStops.error)} />

      {loading && <TableSkeleton rows={10} />}

      {results.error && !results.data && <ErrorState message={results.error} onRetry={results.reload} />}

      {race && !loading && (
        <>
          <header className="race-detail-header">
            <p className="race-detail-kicker">
              Manche {String(race.round).padStart(2, '0')} · {formatShortDate(raceStart(race))}
            </p>
            <h2 className="race-detail-name">{race.raceName}</h2>
            <p className="race-detail-meta">
              <CountryFlag country={race.Circuit.Location.country} /> {race.Circuit.circuitName} — {race.Circuit.Location.locality},{' '}
              {race.Circuit.Location.country}
            </p>
            {bestLap && bestLapDriver && (
              <p className="best-lap">
                🏁 Meilleur tour : <strong>{bestLapDriver.code ?? bestLapDriver.familyName}</strong> — tour {bestLap.lap},{' '}
                <strong>{bestLap.time}</strong>
              </p>
            )}
          </header>

          <div className="segmented" role="tablist" aria-label="Sections de la course">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={section === s.id}
                className={section === s.id ? 'active' : ''}
                onClick={() => setSection(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>

          {section === 'result' && (
            <ResultTable results={resultList} loading={results.loading && !results.data} error={results.error} onRetry={results.reload} />
          )}

          {section === 'grid' && <GridTable results={gridList} />}

          {section === 'qualif' && (
            <QualifyingTable
              data={qualifying.data?.QualifyingResults ?? []}
              loading={qualifying.loading && !qualifying.data}
              error={qualifying.error}
              onRetry={qualifying.reload}
            />
          )}

          {section === 'pit' && (
            <PitStopsTable
              stops={pitStops.data?.PitStops ?? []}
              drivers={resultList}
              loading={pitStops.loading && !pitStops.data}
              error={pitStops.error}
              onRetry={pitStops.reload}
            />
          )}
        </>
      )}
    </section>
  );
}

function driverLabel(r: Result) {
  return (
    <span className="driver-cell">
      <Avatar driver={r.Driver} teamName={r.Constructor.name} size={30} />
      <span className="driver-names">
        <strong>
          {r.Driver.code ?? r.Driver.familyName} <Flag nationality={r.Driver.nationality} />
        </strong>
        <small>{r.Constructor.name}</small>
      </span>
    </span>
  );
}

function ResultTable({
  results,
  loading,
  error,
  onRetry,
}: {
  results: Result[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  if (loading) return <TableSkeleton rows={12} />;
  if (error && results.length === 0) return <ErrorState message={error} onRetry={onRetry} />;
  if (results.length === 0) return <p className="empty-note">Aucun résultat disponible pour cette course.</p>;
  return (
    <table className="standings-table results-table">
      <thead>
        <tr>
          <th>Pos</th>
          <th>Pilote</th>
          <th className="num">Départ</th>
          <th className="num">Tours</th>
          <th>Temps / Écart</th>
          <th className="num">Pts</th>
        </tr>
      </thead>
      <tbody>
        {results.map((r) => (
          <tr key={r.Driver.driverId} className={`standing-row ${r.FastestLap?.rank === '1' ? 'best-lap-row' : ''}`}>
            <td className="pos">
              {r.positionText}
              {r.FastestLap?.rank === '1' && <span className="mt-badge" title="Meilleur tour">MT</span>}
            </td>
            <td>{driverLabel(r)}</td>
            <td className="num">{r.grid === '0' ? 'Pit' : r.grid}</td>
            <td className="num">{r.laps}</td>
            <td className="gap">{r.Time?.time ?? r.status}</td>
            <td className="num points">{r.points !== '0' ? formatPoints(r.points) : '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function GridTable({ results }: { results: Result[] }) {
  if (results.length === 0) return <p className="empty-note">Grille de départ indisponible.</p>;
  return (
    <table className="standings-table results-table">
      <thead>
        <tr>
          <th>Départ</th>
          <th>Pilote</th>
          <th>Écurie</th>
          <th className="num">Arrivée</th>
        </tr>
      </thead>
      <tbody>
        {results.map((r) => (
          <tr key={r.Driver.driverId} className="standing-row">
            <td className="pos">{r.grid === '0' ? 'Pit' : r.grid}</td>
            <td>{driverLabel(r)}</td>
            <td className="team-name-cell">
              <TeamDot name={r.Constructor.name} /> {r.Constructor.name}
            </td>
            <td className="num">{r.positionText}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function QualifyingTable({
  data,
  loading,
  error,
  onRetry,
}: {
  data: QualifyingResult[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  if (loading) return <TableSkeleton rows={12} />;
  if (error && data.length === 0) return <ErrorState message={error} onRetry={onRetry} />;
  if (data.length === 0) return <p className="empty-note">Qualifications indisponibles pour cette course.</p>;
  return (
    <table className="standings-table results-table">
      <thead>
        <tr>
          <th>Pos</th>
          <th>Pilote</th>
          <th className="num">Q1</th>
          <th className="num">Q2</th>
          <th className="num">Q3</th>
        </tr>
      </thead>
      <tbody>
        {data.map((q) => (
          <tr key={q.Driver.driverId} className={`standing-row ${q.position === '1' ? 'best-lap-row' : ''}`}>
            <td className="pos">{q.position}{q.position === '1' && <span className="mt-badge" title="Pole position">Pole</span>}</td>
            <td>
              <span className="driver-cell">
                <Avatar driver={q.Driver} teamName={q.Constructor.name} size={30} />
                <span className="driver-names">
                  <strong>
                    {q.Driver.code ?? q.Driver.familyName} <Flag nationality={q.Driver.nationality} />
                  </strong>
                  <small>{q.Constructor.name}</small>
                </span>
              </span>
            </td>
            <td className="num mono">{q.Q1 ?? '—'}</td>
            <td className="num mono">{q.Q2 ?? '—'}</td>
            <td className="num mono">{q.Q3 ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PitStopsTable({
  stops,
  drivers,
  loading,
  error,
  onRetry,
}: {
  stops: import('../api').PitStop[];
  drivers: Result[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const driverById = useMemo(() => {
    const map = new Map<string, Result>();
    for (const d of drivers) map.set(d.Driver.driverId, d);
    return map;
  }, [drivers]);

  if (loading) return <TableSkeleton rows={8} />;
  if (error && stops.length === 0) return <ErrorState message={error} onRetry={onRetry} />;
  if (stops.length === 0) return <p className="empty-note">Aucun arrêt au stand enregistré (données disponibles à partir de 2011).</p>;

  const grouped = new Map<string, typeof stops>();
  for (const s of stops) {
    const arr = grouped.get(s.driverId) ?? [];
    arr.push(s);
    grouped.set(s.driverId, arr);
  }

  return (
    <div className="pit-groups">
      {[...grouped.entries()].map(([driverId, list]) => {
        const r = driverById.get(driverId);
        const d = r?.Driver;
        return (
          <div className="pit-group" key={driverId}>
            <div className="pit-driver">
              {d ? (
                <>
                  <Avatar driver={d} teamName={r?.Constructor.name} size={28} />
                  <strong>
                    {d.code ?? d.familyName} <Flag nationality={d.nationality} />
                  </strong>
                </>
              ) : (
                <strong>{driverId}</strong>
              )}
              <span className="pit-count">{list.length} arrêt{list.length > 1 ? 's' : ''}</span>
            </div>
            <ul className="pit-list">
              {list.map((s) => (
                <li key={`${s.lap}-${s.stop}`}>
                  <span>Arrêt {s.stop}</span>
                  <span className="mono">tour {s.lap}</span>
                  <span className="mono">{s.duration ?? s.time}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

// Squelette affiché pendant le chargement global de la course.
export function RaceDetailSkeleton() {
  return <Skeleton className="sk-block" />;
}
