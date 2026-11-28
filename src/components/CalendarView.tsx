// Vue Calendrier : liste des Grands Prix de la saison avec statut, et mise en
// avant du prochain GP avec compte à rebours.

import { useEffect, useState } from 'react';
import { jolpica } from '../api';
import { useApi } from '../hooks/useApi';
import { useApp } from '../state/AppContext';
import { formatDate, formatTime } from '../utils/format';
import { lastFinishedRace, nextRace, raceStart, raceStatus } from '../utils/race';
import { Countdown } from './Countdown';
import { CacheBanner, ErrorState } from './ErrorState';
import { CountryFlag } from './badges';
import { RaceCard } from './RaceCard';
import { RaceCardSkeleton } from './Skeleton';

export function CalendarView({ onSelectRace }: { onSelectRace: (round: number) => void }) {
  const { season } = useApp();
  const { data: races, loading, error, fromCache, reload } = useApi(`calendrier-${season}`, (force) => jolpica.calendar(season, { force }));

  // Horloge locale rafraîchie toutes les 30 s pour faire évoluer les statuts.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  if (loading && !races) {
    return (
      <div className="view">
        <h1 className="view-title">Calendrier {season}</h1>
        {Array.from({ length: 6 }).map((_, i) => (
          <RaceCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error && !races) {
    return (
      <div className="view">
        <h1 className="view-title">Calendrier {season}</h1>
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  const list = races ?? [];
  const upcoming = nextRace(list, now);
  const live = list.find((r) => raceStatus(r, now) === 'live');
  const hero = live ?? upcoming;
  const heroStatus = hero ? raceStatus(hero, now) : undefined;
  const ordered = [...list].sort((a, b) => Number(a.round) - Number(b.round));

  return (
    <div className="view">
      <CacheBanner show={fromCache && !!error} />
      <h1 className="view-title">Calendrier <span className="view-title-year">{season}</span></h1>

      {hero && (
        <section className={`hero-card ${heroStatus === 'live' ? 'live' : ''}`} aria-label="Prochain Grand Prix">
          <div className="hero-head">
            <span className="hero-kicker">{heroStatus === 'live' ? '● Grand Prix en cours' : 'Prochain Grand Prix'}</span>
            <span className="hero-round">Manche {String(hero.round).padStart(2, '0')}</span>
          </div>
          <h2 className="hero-name">{hero.raceName}</h2>
          <p className="hero-meta">
            <CountryFlag country={hero.Circuit.Location.country} /> {hero.Circuit.circuitName} — {hero.Circuit.Location.locality},{' '}
            {hero.Circuit.Location.country}
          </p>
          <p className="hero-date">
            {formatDate(raceStart(hero))} · départ à {formatTime(raceStart(hero))}
          </p>
          {heroStatus === 'upcoming' ? (
            <Countdown target={raceStart(hero)} />
          ) : (
            <div className="countdown live-label">Course en cours — suivez les résultats dans l'onglet Résultats</div>
          )}
        </section>
      )}

      <div className="race-list">
        {ordered.map((race) => {
          const status = raceStatus(race, now);
          return (
            <RaceCard
              key={race.round}
              race={race}
              status={status}
              highlight={hero?.round === race.round}
              onClick={status === 'finished' ? () => onSelectRace(Number(race.round)) : undefined}
            />
          );
        })}
        {ordered.length === 0 && !loading && <p className="empty-note">Aucun Grand Prix trouvé pour cette saison.</p>}
      </div>

      {error && races && <ErrorState message={error} onRetry={reload} />}
      {!error && lastFinishedRace(list, now) === undefined && ordered.length > 0 && (
        <p className="empty-note">La saison {season} n'a pas encore commencé.</p>
      )}
    </div>
  );
}
