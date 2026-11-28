// Petits éléments partagés par les vues de détail (bouton retour).

import { BackIcon } from './icons';

export { Avatar, FavoriteButton, Flag, TeamDot } from './badges';

export function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button type="button" className="back-btn" onClick={onBack}>
      <BackIcon /> Retour
    </button>
  );
}
