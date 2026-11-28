// Vue Résultats : sélection d'une course de la saison puis détail complet
// (résultat final, grille de départ, qualifications, meilleur tour, pit stops).

import { useEffect, useMemo, useState } from 'react';
import { jolpica } from '../api';
import { useApi } from '../hooks/useApi';
import { useApp } from '../state/AppContext';
import { lastFinishedRace, raceStatus } from '../utils/race';
import { RaceDetail } from './RaceDetail';
import { RaceCardSkeleton } from './Skeleton';
import { CacheBanner, ErrorState } from './ErrorState';

export function ResultsView({ initialRound, onConsumedRound }: { initialRound: number | null; onConsumedRound: () => void }) {
  const { season } = useApp();
  const { data: races, loading, error, fromCache, reload } = useApi(`cal-${season}`, (force) => jolpica.calendar(season, { force }));
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const [selectedRound, setSelectedRound] = useState<number | null>(null);

  // Prèsélection : course demandée depuis le calendrier, sinon dernier GP joué.
  useEffect(() => {
    if (!races || races.length === 0) return;
    if (initialRound !== null) {
      setSelectedRound(initialRound);
      onConsumedRound();
      return;
    }
    if (selectedRound === null) {
      const last = lastFinishedRace(races, now);
      setSelectedRound(last ? Number(last.round) : Number(races[0].round));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [races, initialRound]);

  // Changement de saison : on retombe sur le dernier GP terminé de la saison.
  useEffect(() => {
    setSelectedRound(null);
  }, [season]);

  const ordered = useMemo(() => (races ? [...races].sort((a, b) => Number(a.round) - Number(b.round)) : []), [races]);

  if (loading && !races) {
    return (
      <div className="view">
        <h1 className="view-title">Résultats {season}</h1>
        {Array.from({ length: 5 }).map((_, i) => (
          <RaceCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error && !races) {
    return (
      <div className="view">
        <h1 className="view-title">Résultats {season}</h1>
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  return (
    <div className="view">
      <CacheBanner show={fromCache && !!error} />
      <h1 className="view-title">
        Résultats <span className="view-title-year">{season}</span>
      </h1>

      <div className="race-picker" role="tablist" aria-label="Choisir une course">
        {ordered.map((race) => {
          const status = raceStatus(race, now);
          const round = Number(race.round);
          return (
            <button
              key={race.round}
              type="button"
              role="tab"
              aria-selected={selectedRound === round}
              className={`race-chip ${selectedRound === round ? 'active' : ''} status-${status}`}
              onClick={() => setSelectedRound(round)}
            >
              <span className="chip-round">{String(round).padStart(2, '0')}</span>
              <span className="chip-name">{race.raceName.replace(' Grand Prix', '')}</span>
              {status === 'live' && <span className="chip-live">●</span>}
            </button>
          );
        })}
      </div>

      {selectedRound !== null && <RaceDetail key={`${season}-${selectedRound}`} season={season} round={selectedRound} />}
    </div>
  );
}
