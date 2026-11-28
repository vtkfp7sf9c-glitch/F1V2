// Petits composants visuels réutilisés un peu partout.

import { useEffect, useState } from 'react';
import type { Driver } from '../api/jolpica';
import { getDriverPhoto } from '../api/photos';
import { flagForCountry, flagForNationality } from '../utils/flags';
import { teamColor } from '../utils/teams';
import { StarIcon } from './icons';
import { useApp } from '../state/AppContext';

/** Emoji drapeau à partir d'une nationalité Ergast (« British »...). */
export function Flag({ nationality, size }: { nationality: string; size?: number }) {
  return (
    <span className="flag" title={nationality} style={size ? { fontSize: size } : undefined}>
      {flagForNationality(nationality)}
    </span>
  );
}

/** Emoji drapeau à partir d'un nom de pays hôte (« Bahrain »...). */
export function CountryFlag({ country, size }: { country: string; size?: number }) {
  return (
    <span className="flag" title={country} style={size ? { fontSize: size } : undefined}>
      {flagForCountry(country)}
    </span>
  );
}

/** Pastille de couleur de l'écurie. */
export function TeamDot({ name }: { name: string }) {
  return <span className="team-dot" style={{ backgroundColor: teamColor(name) }} title={name} />;
}

/**
 * Avatar d'un pilote : photo Wikipédia si disponible, sinon initiales sur
 * fond de couleur d'écurie.
 */
export function Avatar({ driver, teamName, size = 44 }: { driver: Driver; teamName?: string; size?: number }) {
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    setPhoto(null);
    getDriverPhoto(driver)
      .then((res) => {
        if (!cancelled) setPhoto(res.data);
      })
      .catch(() => {
        if (!cancelled) setPhoto(null);
      });
    return () => {
      cancelled = true;
    };
  }, [driver]);

  const initials = `${driver.givenName[0] ?? ''}${driver.familyName[0] ?? ''}`.toUpperCase();
  const bg = teamName ? teamColor(teamName) : '#2a2d36';

  if (photo) {
    return <img className="avatar" src={photo} alt={`${driver.givenName} ${driver.familyName}`} style={{ width: size, height: size }} loading="lazy" />;
  }
  return (
    <div className="avatar avatar-fallback" style={{ width: size, height: size, backgroundColor: bg, fontSize: size * 0.36 }}>
      {initials}
    </div>
  );
}

/** Bouton étoile pour marquer un pilote favori. */
export function FavoriteButton({ driverId, className = '' }: { driverId: string; className?: string }) {
  const { isFavorite, toggleFavorite } = useApp();
  const active = isFavorite(driverId);
  return (
    <button
      type="button"
      className={`fav-btn ${active ? 'active' : ''} ${className}`}
      aria-pressed={active}
      aria-label={active ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      title={active ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      onClick={(e) => {
        e.stopPropagation();
        toggleFavorite(driverId);
      }}
    >
      <StarIcon filled={active} />
    </button>
  );
}
