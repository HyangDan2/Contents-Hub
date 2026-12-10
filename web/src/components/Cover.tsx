import type { Cover as CoverType } from '../domain/types';
import { assetUrl } from '../domain/data';

/** 3:4 (works) or 1:1 (music) artwork, with a token placeholder instead of fake art. */
export default function Cover({
  cover,
  title,
  square = false,
  className = '',
}: {
  cover: CoverType | null;
  title: string;
  square?: boolean;
  className?: string;
}) {
  const url = assetUrl(cover?.path);
  return (
    <div className={`card-art${square ? ' square' : ''} ${className}`.trim()}>
      {url ? (
        <img src={url} alt={cover?.alt ?? `${title} 표지`} loading="lazy" decoding="async" />
      ) : (
        <div className="ph" aria-hidden="true">
          {initials(title)}
        </div>
      )}
    </div>
  );
}

function initials(title: string): string {
  const stripped = title.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
  const words = stripped.split(/\s+/).filter(Boolean);
  if (words.length === 0) return '—';
  if (/^[A-Za-z0-9]/.test(words[0])) {
    return words.slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }
  return words[0].slice(0, 1);
}
