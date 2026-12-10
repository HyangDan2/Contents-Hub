// Pure presentation helpers (no React): labels, durations, LRC parsing, filtering.
import type { ContentType, Item, Status } from './types';

export const TYPE_LABEL: Record<ContentType, string> = {
  project: 'Project',
  novel: 'Novel',
  character: 'Character',
  world: 'World',
  story: 'Story',
  music: 'Music',
  motion: 'Motion',
  production: 'Production',
};

export const TYPE_PLURAL: Record<ContentType, string> = {
  project: 'Projects',
  novel: 'Novels',
  character: 'Characters',
  world: 'Worlds',
  story: 'Stories',
  music: 'Music',
  motion: 'Motion',
  production: 'Production',
};

export const TYPE_LABEL_KO: Record<ContentType, string> = {
  project: '프로젝트',
  novel: '소설',
  character: '캐릭터',
  world: '세계관',
  story: '웹툰',
  music: '음악',
  motion: '모션',
  production: '제작',
};

export const STATUS_ORDER: Status[] = ['Published', 'Approved', 'Review', 'In Production', 'Draft', 'Archived'];

export const REL_LABEL: Record<string, string> = {
  original_of: '원작',
  derived_from: '파생',
  features: '등장',
  set_in: '배경 세계',
  sound_of: '사운드트랙',
  animated_from: '영상 파생',
  sequel_of: '후속작',
  prequel_of: '전편',
  related_to: '연관',
  uses_asset: '자산 사용',
};

export function typePlural(type: ContentType): string {
  return TYPE_PLURAL[type] ?? type;
}

export function typeLabel(type: ContentType): string {
  return TYPE_LABEL[type] ?? type;
}

export function formatDuration(seconds: number | undefined | null): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '—';
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export function formatDate(value: string | undefined | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(date)
    .replace(/\.\s*$/, '')
    .replace(/\. /g, '.');
}

export function formatBytes(bytes: number | undefined | null): string {
  if (!bytes || bytes < 0) return '—';
  const units = ['B', 'KiB', 'MiB', 'GiB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

export function statusDotClass(status: Status): string {
  switch (status) {
    case 'Published':
      return 'dot';
    case 'Approved':
      return 'dot d-approved';
    case 'Review':
      return 'dot d-review';
    default:
      return 'dot d-draft';
  }
}

export function statusPillClass(status: Status): string {
  switch (status) {
    case 'Published':
      return 'pill';
    case 'Approved':
      return 'pill info';
    case 'Review':
      return 'pill warn';
    default:
      return 'pill soft';
  }
}

export interface LibraryFilters {
  query: string;
  type: ContentType | 'all';
  project: string | 'all';
  status: Status | 'all';
  tag: string | 'all';
  sort: 'updated' | 'title' | 'type';
}

export function emptyFilters(type: ContentType | 'all' = 'all'): LibraryFilters {
  return { query: '', type, project: 'all', status: 'all', tag: 'all', sort: 'updated' };
}

export function filterItems(items: Item[], filters: LibraryFilters): Item[] {
  const query = filters.query.trim().toLowerCase();
  const result = items.filter((item) => {
    if (filters.type !== 'all' && item.type !== filters.type) return false;
    if (filters.project !== 'all' && item.project_id !== filters.project) return false;
    if (filters.status !== 'all' && item.status !== filters.status) return false;
    if (filters.tag !== 'all' && !item.tags.includes(filters.tag)) return false;
    if (!query) return true;
    const haystack = [item.title, item.description, item.id, item.slug, ...item.tags].join(' ').toLowerCase();
    return haystack.includes(query);
  });
  return result.sort((a, b) => {
    if (filters.sort === 'title') return a.title.localeCompare(b.title, 'ko');
    if (filters.sort === 'type') return a.type === b.type ? a.title.localeCompare(b.title, 'ko') : a.type.localeCompare(b.type);
    return b.updated_at.localeCompare(a.updated_at);
  });
}

export interface LyricLine {
  time: number;
  text: string;
}

/** Parse an LRC file into timed lines; metadata tags ([ti:]…) are ignored. */
export function parseLrc(source: string): LyricLine[] {
  const lines: LyricLine[] = [];
  for (const raw of source.split(/\r?\n/)) {
    const matches = [...raw.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
    if (matches.length === 0) continue;
    const text = raw.replace(/\[[^\]]*\]/g, '').trim();
    if (!text) continue;
    for (const m of matches) {
      const minutes = Number(m[1]);
      const seconds = Number(m[2]);
      const fraction = m[3] ? Number(m[3].padEnd(3, '0')) / 1000 : 0;
      lines.push({ time: minutes * 60 + seconds + fraction, text });
    }
  }
  return lines.sort((a, b) => a.time - b.time);
}

export function activeLyricIndex(lines: LyricLine[], position: number): number {
  let index = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].time <= position) index = i;
    else break;
  }
  return index;
}

export function sortedTags(items: Item[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function countBy<T extends string>(values: T[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const value of values) out[value] = (out[value] ?? 0) + 1;
  return out;
}
