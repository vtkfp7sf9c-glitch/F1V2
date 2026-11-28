// Hook de chargement de données API : gère les états chargement / erreur /
// cache et expose `reload()` (qui force un nouvel appel réseau, utilisé par
// l'écran de retry).

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, type ApiResult } from '../api/client';

export type Loader<T> = (force?: boolean) => Promise<ApiResult<T>>;

export interface ApiState<T> {
  data: T | undefined;
  loading: boolean;
  error: string | null;
  /** true si les données affichées viennent du cache (hors ligne / TTL). */
  fromCache: boolean;
  reload: () => void;
}

export function useApi<T>(key: string, loader: Loader<T>, enabled = true): ApiState<T> {
  const [state, setState] = useState<Omit<ApiState<T>, 'reload'>>({
    data: undefined,
    loading: enabled,
    error: null,
    fromCache: false,
  });
  // Le loader est conservé dans une ref : seul `key` déclenche un rechargement.
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const load = useCallback((force = false) => {
    setState((prev) => ({ ...prev, loading: true, error: force ? null : prev.error }));
    loaderRef
      .current(force)
      .then((res) => setState({ data: res.data, loading: false, error: null, fromCache: res.fromCache }))
      .catch((err: unknown) =>
        setState((prev) => ({
          // En cas d'erreur réseau, on conserve les dernières données connues.
          data: prev.data,
          loading: false,
          error: err instanceof ApiError ? err.message : 'Une erreur inattendue est survenue.',
          fromCache: prev.fromCache,
        })),
      );
  }, []);

  useEffect(() => {
    if (enabled) load(false);
    else setState((prev) => ({ ...prev, loading: false }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  const reload = useCallback(() => load(true), [load]);

  return { ...state, reload };
}
