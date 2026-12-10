// Data access: generated JSON only. Local preview builds read data/_private/ (all
// records); the release build reads data/ (Public ∧ Published only).
import { catalogSchema, detailSchema } from './schema';
import type { Catalog, ContentDoc, Detail, Item, Summary } from './types';

const BASE = import.meta.env.BASE_URL || '/Contents-Hub/';
const INTERNAL = import.meta.env.VITE_AUDIENCE === 'internal' || (import.meta.env.DEV && import.meta.env.VITE_AUDIENCE !== 'public');
const DATA_ROOT = INTERNAL ? `${BASE}data/_private/` : `${BASE}data/`;

export const audience: 'public' | 'internal' = INTERNAL ? 'internal' : 'public';
export const dataRoot = DATA_ROOT;

export class DataContractError extends Error {
  readonly url: string;
  readonly detail: string;
  constructor(url: string, detail: string) {
    super(`Data contract error: ${url} — ${detail}`);
    this.name = 'DataContractError';
    this.url = url;
    this.detail = detail;
  }
}

let catalogPromise: Promise<Catalog> | null = null;
let summariesPromise: Promise<Record<string, Summary>> | null = null;
const detailCache = new Map<string, Promise<Detail>>();

async function getJson(url: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { headers: { accept: 'application/json' } });
  } catch (error) {
    throw new DataContractError(url, `network failure (${(error as Error).message})`);
  }
  if (!response.ok) throw new DataContractError(url, `HTTP ${response.status}`);
  try {
    return await response.json();
  } catch (error) {
    throw new DataContractError(url, `invalid JSON bytes (${(error as Error).message})`);
  }
}

export function loadCatalog(): Promise<Catalog> {
  if (!catalogPromise) {
    const url = `${DATA_ROOT}index.json`;
    catalogPromise = getJson(url).then((raw) => {
      const parsed = catalogSchema.safeParse(raw);
      if (!parsed.success) {
        throw new DataContractError(url, parsed.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; '));
      }
      return parsed.data as Catalog;
    });
    catalogPromise.catch(() => {
      catalogPromise = null;
    });
  }
  return catalogPromise;
}

export function loadSummaries(): Promise<Record<string, Summary>> {
  if (!summariesPromise) {
    summariesPromise = getJson(`${DATA_ROOT}summaries.json`)
      .then((raw) => raw as Record<string, Summary>)
      .catch(() => ({}));
  }
  return summariesPromise;
}

export function loadDetail(item: Item): Promise<Detail> {
  const cached = detailCache.get(item.id);
  if (cached) return cached;
  // item.detail is data/items/<id>.json; the internal preview keeps the same layout under data/_private/.
  const url = `${dataRoot}${item.detail.replace(/^data\//, '')}`;
  const promise = getJson(url).then((raw) => {
    const parsed = detailSchema.safeParse(raw);
    if (!parsed.success) {
      throw new DataContractError(url, parsed.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; '));
    }
    return parsed.data as unknown as Detail;
  });
  promise.catch(() => detailCache.delete(item.id));
  detailCache.set(item.id, promise);
  return promise;
}

/** Resolve a repository-relative path or absolute URL into a fetchable URL. */
export function assetUrl(path: string | undefined | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${BASE}${path.replace(/^\.?\//, '')}`;
}

export async function fetchText(path: string): Promise<string> {
  const url = assetUrl(path);
  if (!url) throw new DataContractError(String(path), 'empty path');
  const response = await fetch(url);
  if (!response.ok) throw new DataContractError(url, `HTTP ${response.status}`);
  return response.text();
}

export function findItem(catalog: Catalog, id: string | undefined): Item | undefined {
  if (!id) return undefined;
  return catalog.items.find((item) => item.id === id) ?? catalog.items.find((item) => item.slug === id);
}

export function typedItems(catalog: Catalog, type: Item['type']): Item[] {
  return catalog.items.filter((item) => item.type === type);
}

export function docOf(detail: Detail | null): ContentDoc | null {
  return detail ? (detail.item as unknown as ContentDoc) : null;
}
