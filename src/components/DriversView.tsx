// Vue Pilotes : grille de tous les pilotes de la saison, favoris épinglés
// en haut, accès à la fiche détaillée de chaque pilote.

import { useMemo } from 'react';
import { jolpica, type Driver, type DriverStanding } from '../api';
import { useApi } from '../hooks/useApi';
import { useApp } from '../state/AppContext';
import { formatPoints } from '../utils/format';
import { Avatar, FavoriteButton, Flag } from './badges';
import { CacheBanner, ErrorState } from './ErrorState';
import { GridSkeleton } from './Skeleton';

export function DriversView({ onSelectDriver }: { onSelectDriver: (driverId: string) => void }) {
  const { season, favorites } = useApp();
  const drivers = useApi(`drivers-${season}`, (force) => jolpica.drivers(season, { force }));
  const standings = useApi(`dstand-${season}`, (force) => jolpica.driverStandings(season, undefined, { force }));

  const byId = useMemo(() => {
    const map = new Map<string, DriverStanding>();
    for (const s of standings.data ?? []) map.set(s.Driver.driverId, s);
    return map;
  }, [standings.data]);

  const loading = drivers.loading && !drivers.data;

  if (loading) {
    return (
      <div className="view">
        <h1 className="view-title">Pilotes {season}</h1>
        <GridSkeleton cards={12} />
      </div>
    );
  }

  if (drivers.error && !drivers.data) {
    return (
      <div className="view">
        <h1 className="view-title">Pilotes {season}</h1>
        <ErrorState message={drivers.error} onRetry={drivers.reload} />
      </div>
    );
  }

  const list = drivers.data ?? [];
  const favList = list.filter((d) => favorites.includes(d.driverId));
  const others = list.filter((d) => !favorites.includes(d.driverId));

  const card = (d: Driver) => {
    const s = byId.get(d.driverId);
    const team = s?.Constructors[0]?.name ?? '';
    return (
      <button type="button" key={d.driverId} className={`driver-card ${favorites.includes(d.driverId) ? 'is-fav' : ''}`} onClick={() => onSelectDriver(d.driverId)}>
        <FavoriteButton driverId={d.driverId} className="card-fav" />
        <Avatar driver={d} teamName={team} size={64} />
        <span className="driver-card-code">{d.code ?? `#${d.permanentNumber ?? '?'}`}</span>
        <span className="driver-card-name">
          {d.givenName} {d.familyName}
        </span>
        <span className="driver-card-meta">
          <Flag nationality={d.nationality} /> {d.nationality}
          {team && <> · {team}</>}
        </span>
        {s && <span className="driver-card-points">{formatPoints(s.points)}</span>}
      </button>
    );
  };

  return (
    <div className="view">
      <CacheBanner show={(drivers.fromCache || standings.fromCache) && !!(drivers.error || standings.error)} />
      <h1 className="view-title">
        Pilotes <span className="view-title-year">{season}</span>
      </h1>

      {drivers.error && drivers.data && <ErrorState message={drivers.error} onRetry={drivers.reload} />}

      {favList.length > 0 && (
        <section className="fav-section">
          <h2 className="section-label">★ Vos favoris</h2>
          <div className="drivers-grid">{favList.map(card)}</div>
        </section>
      )}

      <div className="drivers-grid">{others.map(card)}</div>
      {list.length === 0 && !loading && <p className="empty-note">Aucun pilote trouvé pour cette saison.</p>}
    </div>
  );
}
