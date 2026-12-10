import { Link } from 'react-router-dom';
import type { Asset, RelationView, Backlink, Status } from '../domain/types';
import { REL_LABEL, STATUS_ORDER, formatBytes, formatDate, statusPillClass, typeLabel } from '../domain/format';
import { assetUrl } from '../domain/data';
import Cover from './Cover';

export function MetaList({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="kv">
      {rows.map(([label, value], index) => (
        <div key={`${label}-${index}`} style={{ display: 'contents' }}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Pill({ status }: { status: Status | string }) {
  const known = STATUS_ORDER.includes(status as Status) ? (status as Status) : null;
  const className = known ? statusPillClass(known) : 'pill soft';
  return <span className={className}>{status}</span>;
}

export function TagRow({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <div className="tag-row">
      {tags.map((tag) => (
        <span className="tag" key={tag}>
          {tag}
        </span>
      ))}
    </div>
  );
}

export function AssetRows({ assets, showPrivate = false }: { assets: Asset[]; showPrivate?: boolean }) {
  if (assets.length === 0) return <p className="hint">등록된 자산이 없습니다.</p>;
  return (
    <>
      {assets.map((asset) => {
        const size = asset.bytes ? formatBytes(asset.bytes) : asset.external_url ? 'external' : '—';
        return (
          <div className="asset-row" key={asset.asset_id}>
            <span className="mono" style={{ fontSize: '10.5px' }}>
              {asset.asset_id}
            </span>
            <span className={`pill ${asset.status === 'approved' ? 'soft' : 'warn'}`} style={{ marginLeft: 'auto' }}>
              {asset.status}
            </span>
            <span className="f">{size}</span>
            {showPrivate && asset.path && <span className="f">{asset.path.split('/').slice(-1)[0]}</span>}
          </div>
        );
      })}
    </>
  );
}

export function RelationBlock({ relations, backlinks }: { relations: RelationView[]; backlinks: Backlink[] }) {
  if (relations.length === 0 && backlinks.length === 0) {
    return <p className="hint">연결된 콘텐츠가 없습니다.</p>;
  }
  return (
    <div className="rel-list">
      {relations.map((relation) => (
        <Link className="rel" key={`out-${relation.target_id}-${relation.rel}`} to={pathFor(relation.type, relation.target_id)}>
          <span className="sq">
            {relation.cover ? <img src={assetUrl(relation.cover.path) ?? ''} alt="" loading="lazy" /> : <PlaceSquare title={relation.title ?? relation.target_id} />}
          </span>
          <span>
            <b>{relation.title ?? relation.target_id}</b>
            <small>
              {REL_LABEL[relation.rel] ?? relation.rel} · {relation.status ?? '—'}
            </small>
          </span>
        </Link>
      ))}
      {backlinks.map((link) => (
        <Link className="rel" key={`in-${link.source_id}-${link.rel}`} to={pathFor(link.type, link.source_id)}>
          <span className="sq">
            <PlaceSquare title={link.title} />
          </span>
          <span>
            <b>{link.title}</b>
            <small>
              {typeLabel(link.type)} · {REL_LABEL[link.rel] ?? link.rel} · {link.status}
            </small>
          </span>
        </Link>
      ))}
    </div>
  );
}

function PlaceSquare({ title }: { title: string }) {
  return (
    <div className="ph" style={{ fontSize: '10px' }}>
      {title.slice(0, 2)}
    </div>
  );
}

export function CardCoverLink({ to, cover, title, square = false, badge }: {
  to: string;
  cover: { path: string; alt: string; width?: number | null; height?: number | null } | null;
  title: string;
  square?: boolean;
  badge?: string;
}) {
  return (
    <Link to={to} aria-label={title} style={{ display: 'block' }}>
      <Cover cover={cover} title={title} square={square} />
      {badge && <span className="sr-only">{badge}</span>}
    </Link>
  );
}

export function MobileCrumbs({ to, label, title }: { to: string; label: string; title: string }) {
  return (
    <div className="mobile-crumbs">
      <Link to={to} aria-label={`${label} 목록으로`}>
        ← {label}
      </Link>
      <span>{title}</span>
    </div>
  );
}

export function pathFor(type: string | null, id: string): string {
  switch (type) {
    case 'novel':
      return `/novels/${id}`;
    case 'character':
      return `/characters/${id}`;
    case 'world':
      return `/worlds/${id}`;
    case 'story':
      return `/stories/${id}`;
    case 'music':
      return `/music/${id}`;
    case 'motion':
      return `/motion/${id}`;
    case 'production':
      return `/production/${id}`;
    case 'project':
      return `/library?project=${id}`;
    default:
      return '/';
  }
}

export function SourceNote({ path, extra }: { path: string; extra?: string }) {
  return (
    <p className="source-note">
      <b>원본</b> <span className="mono">{path}</span>
      {extra && (
        <>
          <br />
          {extra}
        </>
      )}
    </p>
  );
}

export function UpdatedLine({ value }: { value: string }) {
  return <span className="mono" style={{ fontSize: '11px' }}>{formatDate(value)}</span>;
}
