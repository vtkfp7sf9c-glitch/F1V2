// Fiche pilote : identité (numéro, écurie, nationalité, photo), statistiques
// de la saison (points, victoires, podiums, pole positions calculés depuis
// les résultats et qualifications de la saison) et résultats récents.

import { useMemo } from 'react';
import { jolpica, type Driver } from '../api';
import { useApi } from '../hooks/useApi';
import { useApp } from '../state/AppContext';
import { ageFromBirth, formatPoints, formatShortDate } from '../utils/format';
import { raceStart } from '../utils/race';
import { Avatar, BackButton, FavoriteButton, Flag, TeamDot } from './detail-helpers';
import { CacheBanner, ErrorState } from './ErrorState';
import { Skeleton, TableSkeleton } from './Skeleton';

export function DriverDetail({ driverId, onBack }: { driverId: string; onBack: () => void }) {
  const { season } = useApp();

  const drivers = useApi(`drivers-${season}`, (force) => jolpica.drivers(season, { force }));
  const standings = useApi(`dstand-${season}`, (force) => jolpica.driverStandings(season, undefined, { force }));
  const seasonResults = useApi(`sresults-${season}`, (force) => jolpica.seasonResults(season, { force }));
  const seasonQualifying = useApi(`squali-${season}`, (force) => jolpica.seasonQualifying(season, { force }));

  const driver: Driver | undefined = useMemo(() => drivers.data?.find((d) => d.driverId === driverId), [drivers.data, driverId]);
  const standing = useMemo(() => standings.data?.find((s) => s.Driver.driverId === driverId), [standings.data, driverId]);

  // Statistiques de la saison calculées depuis résultats + qualifications.
  const stats = useMemo(() => {
    const results = (seasonResults.data ?? []).flatMap((r) => r.Results.map((res) => ({ race: r, res })));
    const mine = results.filter((x) => x.res.Driver.driverId === driverId);
    const podiums = mine.filter((x) => parseInt(x.res.position, 10) >= 1 && parseInt(x.res.position, 10) <= 3).length;
    const wins = mine.filter((x) => x.res.position === '1').length;
    const poles = (seasonQualifying.data ?? [])
      .flatMap((r) => r.QualifyingResults)
      .filter((q) => q.Driver.driverId === driverId && q.position === '1').length;
    const best = mine.reduce<number | null>((acc, x) => {
      const p = parseInt(x.res.position, 10);
      if (!Number.isFinite(p)) return acc;
      return acc === null ? p : Math.min(acc, p);
    }, null);
    const recent = [...mine].sort((a, b) => Number(b.race.round) - Number(a.race.round)).slice(0, 8);
    return { podiums, wins, poles, best, races: mine.length, recent };
  }, [seasonResults.data, seasonQualifying.data, driverId]);

  const loading = (drivers.loading || standings.loading) && !driver;
  const error = drivers.error ?? standings.error;

  if (loading) {
    return (
      <div className="view">
        <div className="driver-header skeleton-card">
          <Skeleton className="sk-avatar-lg" />
          <div className="sk-lines">
            <Skeleton className="sk-line w40" />
            <Skeleton className="sk-line w60" />
          </div>
        </div>
        <TableSkeleton rows={6} />
      </div>
    );
  }

  if ((error && !driver) || !driver) {
    return (
      <div className="view">
        <BackButton onBack={onBack} />
        <ErrorState message={error ?? 'Pilote introuvable pour cette saison.'} onRetry={() => { drivers.reload(); standings.reload(); }} />
      </div>
    );
  }

  const team = standing?.Constructors[0]?.name ?? '';

  return (
    <div className="view">
      <CacheBanner show={(drivers.fromCache || standings.fromCache || seasonResults.fromCache) && !!(drivers.error || standings.error || seasonResults.error)} />
      <BackButton onBack={onBack} />

      <header className="driver-header">
        <Avatar driver={driver} teamName={team} size={96} />
        <div className="driver-id">
          <div className="driver-id-top">
            <span className="driver-number">#{driver.permanentNumber ?? '—'}</span>
            <span className="driver-code">{driver.code ?? driver.familyName.slice(0, 3).toUpperCase()}</span>
            <FavoriteButton driverId={driver.driverId} className="fav-lg" />
          </div>
          <h1 className="driver-name">
            {driver.givenName} {driver.familyName}
          </h1>
          <p className="driver-meta">
            <Flag nationality={driver.nationality} /> {driver.nationality}
            {driver.dateOfBirth && <> · {ageFromBirth(driver.dateOfBirth)} ans</>}
            {team && (
              <>
                {' '}· <TeamDot name={team} /> <strong>{team}</strong>
              </>
            )}
          </p>
        </div>
      </header>

      <h2 className="section-label">Statistiques {season}</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{standing ? formatPoints(standing.points) : '—'}</span>
          <span className="stat-label">Points</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{standing?.wins ?? stats.wins}</span>
          <span className="stat-label">Victoires</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.podiums}</span>
          <span className="stat-label">Podiums</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.poles}</span>
          <span className="stat-label">Pole positions</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.races}</span>
          <span className="stat-label">Courses</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.best !== null ? `P${stats.best}` : '—'}</span>
          <span className="stat-label">Meilleur résultat</span>
        </div>
      </div>

      <h2 className="section-label">Derniers résultats</h2>
      {seasonResults.loading && !seasonResults.data && <TableSkeleton rows={6} />}
      {seasonResults.error && !seasonResults.data && <ErrorState message={seasonResults.error} onRetry={seasonResults.reload} />}
      {stats.recent.length > 0 && (
        <table className="standings-table">
          <thead>
            <tr>
              <th>Course</th>
              <th>Date</th>
              <th className="num">Position</th>
              <th className="num">Pts</th>
            </tr>
          </thead>
          <tbody>
            {stats.recent.map(({ race, res }) => (
              <tr key={race.round} className="standing-row">
                <td>
                  <strong>{race.raceName}</strong>
                </td>
                <td>{formatShortDate(raceStart(race))}</td>
                <td className="num pos">{res.positionText}</td>
                <td className="num points">{res.points !== '0' ? formatPoints(res.points) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {!seasonResults.loading && seasonResults.data && stats.recent.length === 0 && (
        <p className="empty-note">Aucun résultat cette saison.</p>
      )}
    </div>
  );
}
