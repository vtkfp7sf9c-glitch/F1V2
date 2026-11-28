// Carte d'un Grand Prix dans le calendrier.

import type { Race } from '../api/jolpica';
import { formatShortDate } from '../utils/format';
import { raceStart, type RaceStatus } from '../utils/race';
import { CountryFlag } from './badges';

const STATUS_LABEL: Record<RaceStatus, string> = {
  finished: 'Terminé',
  live: 'En cours',
  upcoming: 'À venir',
};

export function RaceCard({
  race,
  status,
  highlight = false,
  onClick,
}: {
  race: Race;
  status: RaceStatus;
  highlight?: boolean;
  onClick?: () => void;
}) {
  const start = raceStart(race);
  return (
    <button
      type="button"
      className={`race-card ${highlight ? 'highlight' : ''} status-${status}`}
      onClick={onClick}
      disabled={!onClick}
    >
      <span className="race-round">{String(race.round).padStart(2, '0')}</span>
      <span className="race-main">
        <span className="race-name">{race.raceName}</span>
        <span className="race-meta">
          <CountryFlag country={race.Circuit.Location.country} />
          {race.Circuit.Location.country} · {race.Circuit.circuitName}
        </span>
        <span className="race-date">{formatShortDate(start)}</span>
      </span>
      <span className={`status-badge status-${status}`}>{status === 'live' ? '● ' : ''}{STATUS_LABEL[status]}</span>
    </button>
  );
}
