// États d'erreur réseau : écran de retry plein panneau quand aucune donnée
// n'est disponible, bannière discrète quand on affiche le cache de secours.

import { RefreshIcon } from './icons';

export function ErrorState({
  message,
  onRetry,
  retryLabel = 'Réessayer',
}: {
  message: string;
  onRetry: () => void;
  retryLabel?: string;
}) {
  return (
    <div className="error-state" role="alert">
      <div className="error-icon">⚠</div>
      <p className="error-title">Impossible de charger les données</p>
      <p className="error-message">{message}</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        <RefreshIcon /> {retryLabel}
      </button>
    </div>
  );
}

export function CacheBanner({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="cache-banner" role="status">
      Mode hors ligne — dernières données connues affichées (cache local).
    </div>
  );
}
