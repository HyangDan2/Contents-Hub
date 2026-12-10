import { useEffect, useState } from 'react';
import { loadCatalog } from './data';
import type { Catalog } from './types';

interface CatalogState {
  status: 'loading' | 'ready' | 'error';
  catalog: Catalog | null;
  error: Error | null;
}

let shared: CatalogState = { status: 'loading', catalog: null, error: null };
const listeners = new Set<(state: CatalogState) => void>();

function emit(next: CatalogState) {
  shared = next;
  for (const listener of listeners) listener(next);
}

function ensureLoaded() {
  if (shared.status !== 'loading') return;
  loadCatalog()
    .then((catalog) => emit({ status: 'ready', catalog, error: null }))
    .catch((error: Error) => emit({ status: 'error', catalog: null, error }));
}

/** One shared catalogue fetch for the whole app (the index is the only listing source). */
export function useCatalog(): CatalogState {
  const [state, setState] = useState<CatalogState>(shared);
  useEffect(() => {
    listeners.add(setState);
    ensureLoaded();
    setState(shared);
    return () => {
      listeners.delete(setState);
    };
  }, []);
  return state;
}
