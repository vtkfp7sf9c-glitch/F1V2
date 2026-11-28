// Navigation par onglets : barre horizontale en haut sur desktop, barre
// fixe en bas de l'écran sur mobile (gérée en CSS via media query).

import { CalendarIcon, ChatIcon, FlagIcon, HelmetIcon, TrophyIcon } from './icons';
import { useApp } from '../state/AppContext';

export type Tab = 'calendrier' | 'classements' | 'resultats' | 'pilotes' | 'chat';

export const TABS: Array<{ id: Tab; label: string; icon: (p: { size?: number }) => React.ReactNode }> = [
  { id: 'calendrier', label: 'Calendrier', icon: (p) => <CalendarIcon {...p} /> },
  { id: 'classements', label: 'Classements', icon: (p) => <TrophyIcon {...p} /> },
  { id: 'resultats', label: 'Résultats', icon: (p) => <FlagIcon {...p} /> },
  { id: 'pilotes', label: 'Pilotes', icon: (p) => <HelmetIcon {...p} /> },
  { id: 'chat', label: 'Chat IA', icon: (p) => <ChatIcon {...p} /> },
];

export function SeasonSelector() {
  const { season, setSeason, seasons } = useApp();
  return (
    <label className="season-selector">
      <span className="season-selector-label">Saison</span>
      <select value={season} onChange={(e) => setSeason(Number(e.target.value))} aria-label="Choisir la saison">
        {seasons.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Header({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="brand" aria-label="F1 Tracker">
          <span className="brand-f1">F1</span>
          <span className="brand-tracker">TRACKER</span>
        </div>
        <SeasonSelector />
      </div>
      <nav className="top-tabs" aria-label="Navigation principale">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`tab-btn ${tab === t.id ? 'active' : ''}`}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => onTab(t.id)}
          >
            {t.icon({ size: 18 })}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </header>
  );
}

export function BottomNav({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <nav className="bottom-nav" aria-label="Navigation principale (mobile)">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`bottom-nav-btn ${tab === t.id ? 'active' : ''}`}
          aria-current={tab === t.id ? 'page' : undefined}
          onClick={() => onTab(t.id)}
        >
          {t.icon({ size: 22 })}
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
