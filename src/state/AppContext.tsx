// État global léger (React Context, sans librairie externe) :
// - la saison sélectionnée (persistée en localStorage),
// - les pilotes favoris (persistés en localStorage).

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

const SEASON_KEY = 'f1tracker:season:v1';
const FAVORITES_KEY = 'f1tracker:favorites:v1';

export const MIN_SEASON = 1950;

export function currentSeason(): number {
  return new Date().getFullYear();
}

interface AppContextValue {
  season: number;
  setSeason: (season: number) => void;
  seasons: number[];
  favorites: string[];
  isFavorite: (driverId: string) => boolean;
  toggleFavorite: (driverId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readStoredSeason(): number {
  const raw = Number(localStorage.getItem(SEASON_KEY));
  return Number.isInteger(raw) && raw >= MIN_SEASON ? raw : currentSeason();
}

function readStoredFavorites(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [season, setSeasonState] = useState<number>(readStoredSeason);
  const [favorites, setFavorites] = useState<string[]>(readStoredFavorites);

  const setSeason = useCallback((next: number) => {
    localStorage.setItem(SEASON_KEY, String(next));
    setSeasonState(next);
  }, []);

  const toggleFavorite = useCallback((driverId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(driverId) ? prev.filter((id) => id !== driverId) : [...prev, driverId];
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo<AppContextValue>(() => {
    const seasons: number[] = [];
    for (let y = currentSeason(); y >= MIN_SEASON; y--) seasons.push(y);
    return {
      season,
      setSeason,
      seasons,
      favorites,
      isFavorite: (id) => favorites.includes(id),
      toggleFavorite,
    };
  }, [season, setSeason, favorites, toggleFavorite]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp doit être utilisé dans un <AppProvider>');
  return ctx;
}
