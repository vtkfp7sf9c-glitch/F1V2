// ============================================================================
// Photos des pilotes : Jolpica ne fournit pas d'images, on tente donc
// l'API Wikipédia (CORS ouvert via origin=*, aucune clé requise) à partir du
// lien `url` du pilote fourni par Ergast/Jolpica. En cas d'échec, l'UI
// retombe sur un avatar à initiales. Les réponses (y compris les absences)
// sont mises en cache 7 jours.
// ============================================================================

import { fetchCached, type ApiResult } from './client';
import type { Driver } from './jolpica';

const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';
const PHOTO_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface WikiPage {
  pageid?: number;
  thumbnail?: { source: string };
  original?: { source: string };
}

interface WikiResponse {
  query?: { pages?: Record<string, WikiPage> };
}

export async function getDriverPhoto(driver: Driver, opts?: { force?: boolean }): Promise<ApiResult<string | null>> {
  const match = driver.url?.match(/en\.wikipedia\.org\/wiki\/(.+)$/);
  if (!match) return { data: null, fromCache: true };
  const title = decodeURIComponent(match[1]);
  const path =
    `?action=query&format=json&origin=*&redirects=1&prop=pageimages` +
    `&piprop=thumbnail|original&pithumbsize=480&titles=${encodeURIComponent(title)}`;
  const res = await fetchCached<WikiResponse>(WIKIPEDIA_API, path, { force: opts?.force, ttlMs: PHOTO_TTL_MS });
  const pages = Object.values(res.data.query?.pages ?? {});
  const photo = pages[0]?.original?.source ?? pages[0]?.thumbnail?.source ?? null;
  return { data: photo, fromCache: res.fromCache };
}
