// Assemblage de l'application : en-tête, navigation par onglets (haut sur
// desktop, bas sur mobile) et vues. La sélection d'une course (depuis le
// calendrier) ou d'un pilote (depuis les classements/pilotes) ouvre une vue
// de détail par-dessus l'onglet courant.

import { useCallback, useState } from 'react';
import { BottomNav, Header, type Tab } from './components/navigation';
import { CalendarView } from './components/CalendarView';
import { StandingsView } from './components/StandingsView';
import { ResultsView } from './components/ResultsView';
import { DriversView } from './components/DriversView';
import { DriverDetail } from './components/DriverDetail';

export default function App() {
  const [tab, setTab] = useState<Tab>('calendrier');
  const [pendingRaceRound, setPendingRaceRound] = useState<number | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);

  const goTab = useCallback((next: Tab) => {
    setTab(next);
    setSelectedDriverId(null);
    if (next !== 'resultats') setPendingRaceRound(null);
  }, []);

  const openRaceResults = useCallback((round: number) => {
    setPendingRaceRound(round);
    setTab('resultats');
  }, []);

  const openDriver = useCallback((driverId: string) => {
    setSelectedDriverId(driverId);
  }, []);

  return (
    <div className="app">
      <Header tab={tab} onTab={goTab} />
      <main className="main" key={selectedDriverId ?? `${tab}-${pendingRaceRound ?? ''}`}>
        {selectedDriverId ? (
          <DriverDetail driverId={selectedDriverId} onBack={() => setSelectedDriverId(null)} />
        ) : tab === 'calendrier' ? (
          <CalendarView onSelectRace={openRaceResults} />
        ) : tab === 'classements' ? (
          <StandingsView onSelectDriver={openDriver} />
        ) : tab === 'resultats' ? (
          <ResultsView initialRound={pendingRaceRound} onConsumedRound={() => setPendingRaceRound(null)} />
        ) : (
          <DriversView onSelectDriver={openDriver} />
        )}
      </main>
      <BottomNav tab={tab} onTab={goTab} />
      <footer className="app-footer">
        Données : <a href="https://api.jolpi.ca/docs/" target="_blank" rel="noreferrer">API Jolpica-F1</a> (successeur d'Ergast) ·
        Photos : Wikipédia · Application 100 % client, aucune donnée personnelle collectée.
      </footer>
    </div>
  );
}
