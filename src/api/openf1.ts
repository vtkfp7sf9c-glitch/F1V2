// ============================================================================
// Point d'entrée prévu pour une future couche LIVE (API OpenF1).
//
// OpenF1 fournit les données de session en direct (positions, pneus, tours...).
// Pour l'activer plus tard sans refonte : implémenter ici des fonctions qui
// renvoient le même contrat ApiResult<T> que jolpica.ts en appelant
// `fetchCached(OPENF1_BASE, ...)` avec un TTL très court (ex. 5 s), puis
// exposer les hooks correspondants dans src/hooks. Les composants UI n'auront
// qu'à consommer ces nouvelles sources via useApi.
// ============================================================================

import { ApiError } from './client';

export const OPENF1_BASE = 'https://api.openf1.org/v1';

/** Exemple de contrat pour la couche live (à implémenter le moment venu). */
export async function getLiveSession(): Promise<never> {
  throw new ApiError("La couche live (OpenF1) n'est pas encore activée.");
}
