// Vue Classements : onglets Pilotes / Écuries. Points, victoires, podiums
// (agrégés depuis les résultats de la saison), évolution de position par
// rapport au Grand Prix précédent, et favoris épinglés en haut.

import { useEffect, useMemo, useState } from 'react';
import { jolpica, type DriverStanding, type RaceWithResults } from '../api';
import { useApi } from '../hooks/useApi';
import { useApp } from '../state/AppContext';
import { formatPoints } from '../utils/format';
import { lastFinishedRace, raceStatus } from '../utils/race';
import { Avatar, FavoriteButton, Flag, TeamDot } from './badges';
import { CacheBanner, ErrorState } from './ErrorState';
import { TableSkeleton } from './Skeleton';

type Mode = 'drivers' | 'constructors';

/** Compte les podiums par pilote et par écurie sur une saison. */
function countPodiums(seasonResults: RaceWithResults[]): {
  byDriver: Map<string, number>;
  byConstructor: Map<string, number>;
} {
  const byDriver = new Map<string, number>();
  const byConstructor = new Map<string, number>();
  for (const race of seasonResults) {
    for (const r of race.Results) {
      const pos = parseInt(r.position, 10);
      if (Number.isFinite(pos) && pos >= 1 && pos <= 3) {
        byDriver.set(r.Driver.driverId, (byDriver.get(r.Driver.driverId) ?? 0) + 1);
        byConstructor.set(r.Constructor.constructorId, (byConstructor.get(r.Constructor.constructorId) ?? 0) + 1);
      }
    }
  }
  return { byDriver, byConstructor };
}

/** Flèche d'évolution : position au GP précédent - position actuelle. */
function DeltaBadge({ delta }: { delta: number | null }) {
  if (delta === null) return <span className="delta delta-new">Nouveau</span>;
  if (delta > 0) return <span className="delta delta-up">▲{delta}</span>;
  if (delta < 0) return <span className="delta delta-down">▼{Math.abs(delta)}</span>;
  return <span className="delta delta-same">–</span>;
}

export function StandingsView({ onSelectDriver }: { onSelectDriver: (driverId: string) => void }) {
  const { season, favorites } = useApp();
  const [mode, setMode] = useState<Mode>('drivers');

  const calendar = useApi(`cal-${season}`, (force) => jolpica.calendar(season, { force }));
  const races = calendar.data ?? [];
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  // Dernier tour réellement joué (sert aussi pour la saison en cours).
  const lastRound = useMemo(() => {
    const last = lastFinishedRace(races, now);
    if (last) return Number(last.round);
    const anyRace = races.length > 0 ? Number(races[races.length - 1].round) : 0;
    return anyRace;
  }, [races, now]);

  const roundKey = lastRound > 0 ? lastRound : 'final';
  const drivers = useApi(`dstand-${season}-${roundKey}`, (force) => jolpica.driverStandings(season, lastRound > 0 ? lastRound : undefined, { force }), lastRound > 0 || races.length > 0);
  const driversPrev = useApi(`dstand-${season}-${Math.max(1, lastRound - 1)}`, (force) => jolpica.driverStandings(season, lastRound - 1 > 0 ? lastRound - 1 : undefined, { force }), lastRound > 1);
  const constructors = useApi(`cstand-${season}-${roundKey}`, (force) => jolpica.constructorStandings(season, lastRound > 0 ? lastRound : undefined, { force }), mode === 'constructors');
  const constructorsPrev = useApi(`cstand-${season}-${Math.max(1, lastRound - 1)}`, (force) => jolpica.constructorStandings(season, lastRound - 1 > 0 ? lastRound - 1 : undefined, { force }), mode === 'constructors' && lastRound > 1);
  const seasonResults = useApi(`sresults-${season}`, (force) => jolpica.seasonResults(season, { force }));

  const podiums = useMemo(() => (seasonResults.data ? countPodiums(seasonResults.data) : null), [seasonResults.data]);

  const prevDriverPos = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of driversPrev.data ?? []) map.set(s.Driver.driverId, parseInt(s.position, 10));
    return map;
  }, [driversPrev.data]);

  const prevConstructorPos = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of constructorsPrev.data ?? []) map.set(s.Constructor.constructorId, parseInt(s.position, 10));
    return map;
  }, [constructorsPrev.data]);

  const loading = (mode === 'drivers' ? drivers.loading : constructors.loading) && !(mode === 'drivers' ? drivers.data : constructors.data);
  const error = mode === 'drivers' ? drivers.error : constructors.error;
  const fromCache = (mode === 'drivers' ? drivers.fromCache : constructors.fromCache) || seasonResults.fromCache;
  const reload = mode === 'drivers' ? drivers.reload : constructors.reload;

  const driverRows = useMemo(() => {
    return (drivers.data ?? []).map((s) => ({
      standing: s,
      podiums: podiums?.byDriver.get(s.Driver.driverId) ?? 0,
      delta: prevDriverPos.has(s.Driver.driverId)
        ? prevDriverPos.get(s.Driver.driverId)! - parseInt(s.position, 10)
        : null,
      favorite: favorites.includes(s.Driver.driverId),
    }));
  }, [drivers.data, podiums, prevDriverPos, favorites]);

  const constructorRows = useMemo(() => {
    return (constructors.data ?? []).map((s) => ({
      standing: s,
      podiums: podiums?.byConstructor.get(s.Constructor.constructorId) ?? 0,
      delta: prevConstructorPos.has(s.Constructor.constructorId)
        ? prevConstructorPos.get(s.Constructor.constructorId)! - parseInt(s.position, 10)
        : null,
    }));
  }, [constructors.data, podiums, prevConstructorPos]);

  const favoriteRows = driverRows.filter((r) => r.favorite);

  const roundLabel = useMemo(() => {
    if (lastRound <= 0) return null;
    const race = races.find((r) => Number(r.round) === lastRound);
    if (!race) return `après la manche ${lastRound}`;
    const status = raceStatus(race, now);
    return status === 'finished' ? `après le ${race.raceName}` : `après la manche ${lastRound}`;
  }, [lastRound, races, now]);

  return (
    <div className="view">
      <CacheBanner show={fromCache && !!(drivers.error || constructors.error || seasonResults.error)} />
      <h1 className="view-title">
        Classements <span className="view-title-year">{season}</span>
      </h1>

      <div className="segmented" role="tablist" aria-label="Type de classement">
        <button type="button" role="tab" aria-selected={mode === 'drivers'} className={mode === 'drivers' ? 'active' : ''} onClick={() => setMode('drivers')}>
          Pilotes
        </button>
        <button type="button" role="tab" aria-selected={mode === 'constructors'} className={mode === 'constructors' ? 'active' : ''} onClick={() => setMode('constructors')}>
          Écuries
        </button>
      </div>

      {roundLabel && <p className="standings-subtitle">Classement {roundLabel}</p>}

      {loading && <TableSkeleton rows={10} />}

      {error && !(mode === 'drivers' ? drivers.data : constructors.data) && <ErrorState message={error} onRetry={reload} />}

      {mode === 'drivers' && !loading && drivers.data && (
        <>
          {favoriteRows.length > 0 && (
            <section className="fav-section">
              <h2 className="section-label">★ Vos favoris</h2>
              <table className="standings-table">
                <tbody>
                  {favoriteRows.map((r) => (
                    <DriverRow key={r.standing.Driver.driverId} row={r} onSelect={onSelectDriver} />
                  ))}
                </tbody>
              </table>
            </section>
          )}
          <table className="standings-table">
            <thead>
              <tr>
                <th>#</th>
                <th></th>
                <th>Pilote</th>
                <th>Écurie</th>
                <th className="num">Pts</th>
                <th className="num">Victoires</th>
                <th className="num">Podiums</th>
              </tr>
            </thead>
            <tbody>
              {driverRows.map((r) => (
                <DriverRow key={r.standing.Driver.driverId} row={r} onSelect={onSelectDriver} full />
              ))}
            </tbody>
          </table>
        </>
      )}

      {mode === 'constructors' && !loading && constructors.data && (
        <table className="standings-table">
          <thead>
            <tr>
              <th>#</th>
              <th></th>
              <th>Écurie</th>
              <th className="num">Pts</th>
              <th className="num">Victoires</th>
              <th className="num">Podiums</th>
            </tr>
          </thead>
          <tbody>
            {constructorRows.map((r) => (
              <tr key={r.standing.Constructor.constructorId} className="standing-row">
                <td className="pos">{r.standing.position}</td>
                <td><DeltaBadge delta={r.delta} /></td>
                <td>
                  <span className="team-cell">
                    <TeamDot name={r.standing.Constructor.name} />
                    <strong>{r.standing.Constructor.name}</strong>
                  </span>
                </td>
                <td className="num points">{formatPoints(r.standing.points)}</td>
                <td className="num">{r.standing.wins}</td>
                <td className="num">{r.podiums}</td>
              </tr>
            ))}
            {constructorRows.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-note">Classement constructeurs disponible à partir de 1958.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}

function DriverRow({
  row,
  onSelect,
  full = false,
}: {
  row: { standing: DriverStanding; podiums: number; delta: number | null; favorite: boolean };
  onSelect: (driverId: string) => void;
  full?: boolean;
}) {
  const { standing } = row;
  const team = standing.Constructors[0]?.name ?? '';
  return (
    <tr className={`standing-row clickable ${row.favorite ? 'is-fav' : ''}`} onClick={() => onSelect(standing.Driver.driverId)}>
      <td className="pos">{standing.position}</td>
      <td>{full && <DeltaBadge delta={row.delta} />}</td>
      <td>
        <span className="driver-cell">
          <Avatar driver={standing.Driver} teamName={team} size={34} />
          <span className="driver-names">
            <strong>
              {standing.Driver.code ?? standing.Driver.familyName}
              <Flag nationality={standing.Driver.nationality} />
            </strong>
            <small>
              {standing.Driver.givenName} {standing.Driver.familyName}
            </small>
          </span>
          <FavoriteButton driverId={standing.Driver.driverId} />
        </span>
      </td>
      <td className="team-name-cell">
        <TeamDot name={team} /> {team}
      </td>
      <td className="num points">{formatPoints(standing.points)}</td>
      <td className="num">{standing.wins}</td>
      <td className="num">{row.podiums}</td>
    </tr>
  );
}
