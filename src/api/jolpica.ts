// ============================================================================
// Source de données historique : Jolpica-F1 (successeur d'Ergast), sans clé.
// Base : https://api.jolpi.ca/ergast/f1 — endpoints compatibles Ergast.
// Toutes les fonctions renvoient un ApiResult<T> (donnée + indicateur cache)
// et acceptent { force } pour relancer un appel réseau malgré le cache.
// ============================================================================

import { fetchCached, type ApiResult, type FetchOptions } from './client';

export const JOLPICA_BASE = 'https://api.jolpi.ca/ergast/f1';

// ---------------------------------------------------------------------------
// Types (les champs Ergast sont des chaînes de caractères)
// ---------------------------------------------------------------------------

export interface Circuit {
  circuitId: string;
  circuitName: string;
  Location: { locality: string; country: string; lat: string; long: string };
}

export interface SessionInfo {
  date: string;
  time?: string;
}

export interface Race {
  season: string;
  round: string;
  raceName: string;
  url: string;
  Circuit: Circuit;
  date: string;
  time?: string;
  FirstPractice?: SessionInfo;
  SecondPractice?: SessionInfo;
  ThirdPractice?: SessionInfo;
  Qualifying?: SessionInfo;
  Sprint?: SessionInfo;
  SprintQualifying?: SessionInfo;
  SprintShootout?: SessionInfo;
}

export interface Driver {
  driverId: string;
  code?: string;
  permanentNumber?: string;
  givenName: string;
  familyName: string;
  dateOfBirth: string;
  nationality: string;
  url: string;
}

export interface Constructor {
  constructorId: string;
  name: string;
  nationality: string;
  url: string;
}

export interface DriverStanding {
  position: string;
  positionText: string;
  points: string;
  wins: string;
  Driver: Driver;
  Constructors: Constructor[];
}

export interface ConstructorStanding {
  position: string;
  positionText: string;
  points: string;
  wins: string;
  Constructor: Constructor;
}

interface StandingsLists {
  season: string;
  round: string;
  DriverStandings?: DriverStanding[];
  ConstructorStandings?: ConstructorStanding[];
}

export interface FastestLap {
  rank: string;
  lap: string;
  time: string;
}

export interface Result {
  number: string;
  position: string;
  positionText: string;
  points: string;
  grid: string;
  laps: string;
  status: string;
  Time?: { millis: string; time: string };
  FastestLap?: FastestLap;
  Driver: Driver;
  Constructor: Constructor;
}

export interface QualifyingResult {
  number: string;
  position: string;
  Driver: Driver;
  Constructor: Constructor;
  Q1?: string;
  Q2?: string;
  Q3?: string;
}

export interface PitStop {
  driverId: string;
  lap: string;
  stop: string;
  time: string;
  duration?: string;
}

export type RaceWithResults = Race & { Results: Result[] };
export type RaceWithQualifying = Race & { QualifyingResults: QualifyingResult[] };
export type RaceWithPitStops = Race & { PitStops: PitStop[] };

// ---------------------------------------------------------------------------
// Enveloppes MRData
// ---------------------------------------------------------------------------

interface MrEnvelope {
  MRData: { limit: string; offset: string; total: string } & Record<string, unknown>;
}

type RaceTablePage = MrEnvelope & { MRData: MrEnvelope['MRData'] & { RaceTable: { season: string; Races: Race[] } } };
type DriverTablePage = MrEnvelope & { MRData: MrEnvelope['MRData'] & { DriverTable: { Drivers: Driver[] } } };
type StandingsPage = MrEnvelope & { MRData: MrEnvelope['MRData'] & { StandingsTable: { StandingsLists: StandingsLists[] } } };

// ---------------------------------------------------------------------------
// Helpers internes
// ---------------------------------------------------------------------------

/** Requête simple (une seule page) suivie d'une extraction. */
async function single<Page, T>(
  path: string,
  extract: (page: Page) => T,
  opts?: FetchOptions,
): Promise<ApiResult<T>> {
  const res = await fetchCached<Page>(JOLPICA_BASE, path, opts);
  return { data: extract(res.data), fromCache: res.fromCache };
}

/**
 * Pagination générique : Jolpica pagine ses réponses (limit/offset), on
 * agrège toutes les pages jusqu'à épuisement de MRData.total.
 */
async function paginate<Page, Item>(
  path: string,
  select: (page: Page) => Item[] | undefined,
  opts?: FetchOptions,
  limit = 100,
): Promise<ApiResult<Item[]>> {
  const items: Item[] = [];
  let offset = 0;
  let total = Infinity;
  let fromCache = false;
  for (let pageIndex = 0; pageIndex < 40 && items.length < total; pageIndex++) {
    const sep = path.includes('?') ? '&' : '?';
    const res = await fetchCached<Page & MrEnvelope>(
      JOLPICA_BASE,
      `${path}${sep}limit=${limit}&offset=${offset}`,
      opts,
    );
    fromCache = fromCache || res.fromCache;
    const pageItems = select(res.data) ?? [];
    items.push(...pageItems);
    total = Number(res.data.MRData.total);
    offset += pageItems.length;
    if (pageItems.length === 0) break;
  }
  return { data: items, fromCache };
}

/**
 * Pagination « saison complète » pour results/qualifying : l'API pagine les
 * LIGNES (résultats/qualifs), pas les courses — une course peut donc être
 * à cheval sur deux pages. On avance `offset` du nombre de lignes lues et on
 * fusionne les morceaux de chaque course par numéro de manche.
 */
async function seasonRaces<LeafKey extends 'Results' | 'QualifyingResults'>(
  path: string,
  leafKey: LeafKey,
  opts?: FetchOptions,
): Promise<ApiResult<Array<Race & Record<LeafKey, unknown[]>>>> {
  const byRound = new Map<string, Race & Record<LeafKey, unknown[]>>();
  let offset = 0;
  let total = Infinity;
  let fromCache = false;
  for (let pageIndex = 0; pageIndex < 40 && offset < total; pageIndex++) {
    const res = await fetchCached<
      MrEnvelope & { MRData: MrEnvelope['MRData'] & { RaceTable: { Races: Array<Race & Record<LeafKey, unknown[]>> } } }
    >(JOLPICA_BASE, `${path}?limit=100&offset=${offset}`, opts);
    fromCache = fromCache || res.fromCache;
    const races = res.data.MRData.RaceTable?.Races ?? [];
    let rows = 0;
    for (const race of races) {
      const leaf = (race[leafKey] as unknown[]) ?? [];
      rows += leaf.length;
      const existing = byRound.get(race.round);
      if (existing) existing[leafKey].push(...leaf);
      else byRound.set(race.round, { ...race, [leafKey]: [...leaf] } as Race & Record<LeafKey, unknown[]>);
    }
    total = Number(res.data.MRData.total);
    if (races.length === 0) break;
    offset += Math.max(rows, 1);
  }
  const data = [...byRound.values()].sort((a, b) => Number(a.round) - Number(b.round));
  return { data, fromCache };
}

// ---------------------------------------------------------------------------
// Endpoints exposés
// ---------------------------------------------------------------------------

export type SeasonParam = number | 'current';

export const jolpica = {
  /** Calendrier complet d'une saison. */
  calendar: (season: SeasonParam, opts?: FetchOptions) =>
    paginate<RaceTablePage, Race>(`/${season}.json`, (d) => d.MRData.RaceTable?.Races, opts),

  /** Pilotes ayant participé à une saison. */
  drivers: (season: SeasonParam, opts?: FetchOptions) =>
    paginate<DriverTablePage, Driver>(`/${season}/drivers.json`, (d) => d.MRData.DriverTable?.Drivers, opts),

  /** Classement pilotes, au dernier tour connu ou à un tour précis. */
  driverStandings: (season: SeasonParam, round?: number, opts?: FetchOptions) =>
    single<StandingsPage, DriverStanding[]>(
      `/${season}${round ? `/${round}` : ''}/driverStandings.json`,
      (d) => d.MRData.StandingsTable?.StandingsLists?.[0]?.DriverStandings ?? [],
      opts,
    ),

  /** Classement constructeurs, au dernier tour connu ou à un tour précis. */
  constructorStandings: (season: SeasonParam, round?: number, opts?: FetchOptions) =>
    single<StandingsPage, ConstructorStanding[]>(
      `/${season}${round ? `/${round}` : ''}/constructorStandings.json`,
      (d) => d.MRData.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings ?? [],
      opts,
    ),

  /** Résultats de la course (contient aussi la grille via le champ `grid`). */
  raceResults: (season: SeasonParam, round: number, opts?: FetchOptions) =>
    single<RaceTablePage & { MRData: RaceTablePage['MRData'] & { RaceTable: { Races: RaceWithResults[] } } }, RaceWithResults | null>(
      `/${season}/${round}/results.json`,
      (d) => d.MRData.RaceTable?.Races?.[0] ?? null,
      opts,
    ),

  /** Qualifications d'une course. */
  raceQualifying: (season: SeasonParam, round: number, opts?: FetchOptions) =>
    single<RaceTablePage & { MRData: RaceTablePage['MRData'] & { RaceTable: { Races: RaceWithQualifying[] } } }, RaceWithQualifying | null>(
      `/${season}/${round}/qualifying.json`,
      (d) => d.MRData.RaceTable?.Races?.[0] ?? null,
      opts,
    ),

  /** Arrêts au stand d'une course (disponibles à partir de 2011). */
  racePitStops: (season: SeasonParam, round: number, opts?: FetchOptions) =>
    single<RaceTablePage & { MRData: RaceTablePage['MRData'] & { RaceTable: { Races: RaceWithPitStops[] } } }, RaceWithPitStops | null>(
      `/${season}/${round}/pitstops.json`,
      (d) => d.MRData.RaceTable?.Races?.[0] ?? null,
      opts,
    ),

  // Note : Jolpica plafonne `limit` à 100 lignes — une saison complète
  // (~480 résultats) est donc découpée en ~5 requêtes fusionnées par manche.
  /** Tous les résultats d'une saison. */
  seasonResults: (season: SeasonParam, opts?: FetchOptions): Promise<ApiResult<RaceWithResults[]>> =>
    seasonRaces(`/${season}/results.json`, 'Results', opts) as Promise<ApiResult<RaceWithResults[]>>,

  /** Toutes les qualifications d'une saison (pour compter les pole positions). */
  seasonQualifying: (season: SeasonParam, opts?: FetchOptions): Promise<ApiResult<RaceWithQualifying[]>> =>
    seasonRaces(`/${season}/qualifying.json`, 'QualifyingResults', opts) as Promise<ApiResult<RaceWithQualifying[]>>,
};
