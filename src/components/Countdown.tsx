// Compte à rebours fluide vers le prochain Grand Prix (mise à jour chaque
// seconde, chiffres à chasse fixe).

import { useEffect, useState } from 'react';

export function Countdown({ target }: { target: Date }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const diff = Math.max(0, target.getTime() - now);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);

  const pad = (n: number) => String(n).padStart(2, '0');
  const tiles = [
    { value: pad(days), label: days > 1 ? 'jours' : 'jour' },
    { value: pad(hours), label: 'heures' },
    { value: pad(minutes), label: 'min' },
    { value: pad(seconds), label: 'sec' },
  ];

  return (
    <div className="countdown" aria-live="off">
      {tiles.map((t) => (
        <div className="countdown-tile" key={t.label}>
          <span className="countdown-value">{t.value}</span>
          <span className="countdown-label">{t.label}</span>
        </div>
      ))}
    </div>
  );
}
