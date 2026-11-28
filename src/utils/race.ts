// Statut d'un Grand Prix calculé côté client (Jolpica n'expose pas de champ
// "status" fiable sur les courses).

import type { Race } from '../api/jolpica';

export type RaceStatus = 'finished' | 'live' | 'upcoming';

/** Durée estimée d'un Grand Prix (course + ceremonies) pour repérer le "live". */
const RACE_WINDOW_MS = 3 * 60 * 60 * 1000;

/** Instant de départ (départ de la course) en Date. */
export function raceStart(race: Pick<Race, 'date' | 'time'>): Date {
  // Ergast fournit l'heure en UTC ("15:00:00Z") ; fallback 15:00Z si absente.
  return new Date(`${race.date}T${race.time ?? '15:00:00Z'}`);
}

export function raceStatus(race: Pick<Race, 'date' | 'time'>, now = new Date()): RaceStatus {
  const start = raceStart(race).getTime();
  const t = now.getTime();
  if (t < start) return 'upcoming';
  if (t <= start + RACE_WINDOW_MS) return 'live';
  return 'finished';
}

/** Premier GP non terminé (en cours ou à venir), sinon undefined. */
export function nextRace(races: Race[], now = new Date()): Race | undefined {
  return races.find((r) => raceStatus(r, now) !== 'finished');
}

/** Dernier GP terminé, sinon undefined. */
export function lastFinishedRace(races: Race[], now = new Date()): Race | undefined {
  const finished = races.filter((r) => raceStatus(r, now) === 'finished');
  return finished[finished.length - 1];
}
