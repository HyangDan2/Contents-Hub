import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../domain/useCatalog';
import { audience, loadSummaries } from '../domain/data';
import {
  TYPE_LABEL, TYPE_LABEL_KO, STATUS_ORDER, emptyFilters, filterItems, formatDate, formatDuration,
  sortedTags, statusDotClass, typeLabel, typePlural,
} from '../domain/format';
import type { ContentType, Item, Summary } from '../domain/types';
import type { LibraryFilters } from '../domain/format';
import Cover from '../components/Cover';
import EmptyState from '../components/EmptyState';
import ContractError from '../components/ContractError';
import { pathFor } from '../components/DetailBits';

const TYPES: ContentType[] = ['novel', 'character', 'world', 'story', 'music', 'motion', 'production'];

export default function LibraryView({ type, title }: { type?: ContentType; title?: string }) {
  const { status, catalog, error } = useCatalog();
  const [params, setParams] = useSearchParams();

  const filters = useMemo<LibraryFilters & { view: 'grid' | 'list' }>(
    () => ({
      ...emptyFilters(type ?? 'all'),
      type: type ?? ((params.get('type') as ContentType | null) ?? 'all'),
      query: params.get('q') ?? '',
      project: params.get('project') ?? 'all',
      status: (params.get('status') as Item['status'] | null) ?? 'all',
      tag: params.get('tag') ?? 'all',
      sort: (params.get('sort') as 'updated' | 'title' | 'type' | null) ?? 'updated',
      view: params.get('view') === 'list' ? 'list' : 'grid',
    }),
    [params, type],
  );

  if (status === 'error' && error) return <ContractError error={error} />;
  if (status === 'loading' || !catalog) {
    return (
      <div className="empty" role="status">
        <span className="glyph" aria-hidden="true">···</span>
        <h2>카탈로그를 불러오는 중…</h2>
      </div>
    );
  }

  const all = catalog.items;
  const scoped = type ? all.filter((item) => item.type === type) : all.filter((item) => item.type !== 'project');
  const visible = filterItems(scoped, filters);
  const projects = catalog.projects.filter((project) => (type ? (project.counts[type] ?? 0) > 0 : true));
  const tags = sortedTags(scoped).slice(0, 10);
  const isFiltered = filters.query !== '' || filters.project !== 'all' || filters.status !== 'all' || filters.tag !== 'all' || filters.type !== 'all';
  const heading = title ?? (type ? typePlural(type) : 'Library');

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (!value || value === 'all' || (key === 'sort' && value === 'updated') || (key === 'view' && value === 'grid')) next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  const grouped = type
    ? [{ key: type, label: heading, items: visible }]
    : TYPES.map((t) => ({ key: t, label: typePlural(t), items: visible.filter((item) => item.type === t) })).filter((group) => group.items.length > 0);

  return (
    <section className={`view view-overview`} aria-label={heading} data-testid="library-view" data-count={visible.length}>
      <div className="overview-body">
        <aside className="rail" aria-label="필터">
          <div className="rail-head">
            <b>Library</b>
            <span>{type ? `${TYPE_LABEL_KO[type]} ${scoped.length}` : `${all.length} items`}</span>
          </div>
          <ul className="rail-list">
            <li>
              <button
                type="button"
                className={`rail-item${filters.type === 'all' && !type ? ' is-current' : ''}`}
                style={{ width: '100%', border: 0, background: filters.type === 'all' && !type ? undefined : 'transparent', textAlign: 'left' }}
                onClick={() => update({ type: null })}
              >
                <span className="rail-dot" aria-hidden="true" />모든 콘텐츠<span className="count">{all.length}</span>
              </button>
            </li>
            {!type &&
              TYPES.map((t) => (
                <li key={t}>
                  <button
                    type="button"
                    className={`rail-item${filters.type === t ? ' is-current' : ''}`}
                    style={{ width: '100%', border: 0, background: filters.type === t ? undefined : 'transparent', textAlign: 'left' }}
                    onClick={() => update({ type: t })}
                  >
                    {typePlural(t)}<span className="count">{all.filter((item) => item.type === t).length}</span>
                  </button>
                </li>
              ))}
          </ul>

          {projects.length > 0 && (
            <>
              <div className="rail-sep" />
              <div className="rail-head">
                <b>Original IP</b>
                <span>{projects.length}</span>
              </div>
              <ul className="rail-list">
                {projects.map((project) => (
                  <li key={project.id}>
                    <button
                      type="button"
                      className={`rail-item${filters.project === project.id ? ' is-current' : ''}`}
                      style={{ width: '100%', border: 0, background: filters.project === project.id ? undefined : 'transparent', textAlign: 'left' }}
                      onClick={() => update({ project: filters.project === project.id ? null : project.id })}
                    >
                      {project.title}
                      <span className="count">{Object.values(project.counts).reduce((a, b) => a + b, 0)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="rail-sep" />
          <div className="rail-head">
            <b>Status</b>
            <span>live</span>
          </div>
          <ul className="rail-list">
            {STATUS_ORDER.map((value) => (
              <li key={value}>
                <button
                  type="button"
                  className={`rail-item${filters.status === value ? ' is-current' : ''}`}
                  style={{ width: '100%', border: 0, background: filters.status === value ? undefined : 'transparent', textAlign: 'left' }}
                  onClick={() => update({ status: filters.status === value ? null : value })}
                >
                  {value}
                  <span className="count">{scoped.filter((item) => item.status === value).length}</span>
                </button>
              </li>
            ))}
          </ul>

          {tags.length > 0 && (
            <>
              <div className="rail-sep" />
              <div className="rail-head">
                <b>Tags</b>
                <span>{tags.length}</span>
              </div>
              <div className="tag-row" style={{ padding: '0 8px' }}>
                {tags.map((tag) => (
                  <button
                    key={tag.tag}
                    type="button"
                    className={`tag${filters.tag === tag.tag ? ' is-on' : ''}`}
                    onClick={() => update({ tag: filters.tag === tag.tag ? null : tag.tag })}
                  >
                    {tag.tag} {tag.count}
                  </button>
                ))}
              </div>
            </>
          )}

          {audience === 'internal' && (
            <>
              <div className="rail-sep" />
              <div className="rail-head">
                <b>Internal only</b>
                <span>{all.filter((item) => item.published === false).length}</span>
              </div>
              <p className="hint" style={{ padding: '0 8px' }}>
                Private·미발행 항목은 이 프리뷰에만 있습니다. 공개 빌드에는 포함되지 않습니다.
              </p>
            </>
          )}
        </aside>

        <div className="library">
          <div className="toolbar">
            <label className="search">
              <svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="9" cy="9" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
                <path d="m13.6 13.6 3.4 3.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                placeholder="제목·태그·ID 검색"
                aria-label="콘텐츠 검색"
                data-testid="search-input"
                value={filters.query}
                onChange={(event) => update({ q: event.target.value })}
              />
            </label>
            <div className="chips" role="group" aria-label="유형 필터">
              <button
                type="button"
                className={`chip${filters.type === 'all' ? ' is-on' : ''}`}
                onClick={() => update({ type: null })}
                data-testid="chip-all"
              >
                전체
              </button>
              {TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`chip${filters.type === t ? ' is-on' : ''}`}
                  onClick={() => update({ type: t })}
                  data-testid={`chip-${t}`}
                >
                  {TYPE_LABEL_KO[t]}
                </button>
              ))}
            </div>
            <div className="toolbar-end">
              <label className="select" style={{ gap: 6 }}>
                <span className="sr-only">상태 필터</span>
                <select
                  value={filters.status}
                  onChange={(event) => update({ status: event.target.value })}
                  style={{ border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }}
                  data-testid="status-select"
                >
                  <option value="all">상태: 전체</option>
                  {STATUS_ORDER.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              <label className="select">
                <span className="sr-only">정렬</span>
                <select
                  value={filters.sort}
                  onChange={(event) => update({ sort: event.target.value })}
                  style={{ border: 0, background: 'transparent', font: 'inherit', color: 'inherit' }}
                  data-testid="sort-select"
                >
                  <option value="updated">최근 수정</option>
                  <option value="title">제목</option>
                  <option value="type">유형</option>
                </select>
              </label>
              <div className="view-toggle" role="group" aria-label="보기 방식">
                <button
                  type="button"
                  className={filters.view === 'grid' ? 'is-on' : ''}
                  aria-label="그리드 보기"
                  onClick={() => update({ view: null })}
                  data-testid="view-grid"
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                    <rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.4" fill="currentColor" />
                    <rect x="9" y="1.5" width="5.5" height="5.5" rx="1.4" fill="currentColor" />
                    <rect x="1.5" y="9" width="5.5" height="5.5" rx="1.4" fill="currentColor" />
                    <rect x="9" y="9" width="5.5" height="5.5" rx="1.4" fill="currentColor" />
                  </svg>
                </button>
                <button
                  type="button"
                  className={filters.view === 'list' ? 'is-on' : ''}
                  aria-label="리스트 보기"
                  onClick={() => update({ view: 'list' })}
                  data-testid="view-list"
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M1.5 3h13M1.5 8h13M1.5 13h13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div className="grid-scroll">
            {visible.length === 0 ? (
              <EmptyState glyph={isFiltered ? '⌕' : '∅'} title={isFiltered ? '조건에 맞는 콘텐츠가 없습니다' : '아직 공개된 콘텐츠가 없습니다'}>
                {isFiltered ? (
                  <button type="button" className="linkish" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
                    필터 초기화
                  </button>
                ) : (
                  <>
                    공개는 <code>visibility: Public</code> + <code>status: Published</code> 항목만 포함됩니다. 새 작품은{' '}
                    <code>content/</code>에 등록한 뒤 <code>node scripts/build-content-index.mjs</code>로 인덱스를 다시 만듭니다.
                  </>
                )}
              </EmptyState>
            ) : (
              grouped.map((group) => (
                <div key={group.key} style={{ marginBottom: 26 }}>
                  <div className="section-row">
                    <h2>{group.label}</h2>
                    <span>
                      {group.items.length}건 · {[...new Set(group.items.map((item) => item.status))].join(' · ')}
                    </span>
                  </div>
                  {filters.view === 'list' ? (
                    <div className="lib-list">
                      {group.items.map((item) => (
                        <ListRow key={item.id} item={item} />
                      ))}
                    </div>
                  ) : (
                    <div className="cards" data-testid="cards">
                      {group.items.map((item) => (
                        <Card key={item.id} item={item} />
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <aside className="rightbar" aria-label="현황">
          <div>
            <h2 className="panel-title">제작 현황</h2>
            {STATUS_ORDER.map((value) => {
              const count = scoped.filter((item) => item.status === value).length;
              const pct = scoped.length ? Math.round((count / scoped.length) * 100) : 0;
              return (
                <div className="stat-row" key={value}>
                  <span>{value}</span>
                  <div className="bar">
                    <i className={value === 'Published' ? '' : 'muted'} style={{ width: `${Math.max(pct, count ? 3 : 0)}%` }} />
                  </div>
                  <b>{count}</b>
                </div>
              );
            })}
          </div>

          <div>
            <h2 className="panel-title">최근 수정</h2>
            <ul className="recent">
              {[...scoped]
                .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
                .slice(0, 5)
                .map((item) => (
                  <li key={item.id}>
                    <Link to={pathFor(item.type, item.id)}>
                      <strong>{item.title}</strong>
                      <small>
                        {formatDate(item.updated_at)} · {item.id}
                      </small>
                    </Link>
                  </li>
                ))}
            </ul>
          </div>

          {audience === 'internal' && all.some((item) => item.published === false) && (
            <div>
              <h2 className="panel-title">공개 전환 대기</h2>
              {all
                .filter((item) => item.published === false)
                .slice(0, 4)
                .map((item) => (
                  <div className="pending" key={item.id} style={{ marginBottom: 8 }}>
                    <b>
                      {item.title} · {item.status}
                    </b>
                    <span>
                      {item.visibility} · {typeLabel(item.type)} → 공개 조건(P-1)을 충족할 때만 공개 빌드에 들어갑니다.
                    </span>
                    <span className="pill warn">internal only</span>
                  </div>
                ))}
            </div>
          )}

          <div>
            <h2 className="panel-title">Build</h2>
            <div className="pending">
              <b className="mono">{catalog.source.commit}</b>
              <span>generated {catalog.generated_at.replace('T', ' ').slice(0, 16)}</span>
              <span>
                audience {catalog.audience} · {catalog.counts.total} items
              </span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

function metaLine(item: Item, summary: Summary | undefined): string {
  const parts: string[] = [item.status];
  if (summary?.episodes) parts.push(`${summary.episodes}화`);
  if (summary?.chapters) parts.push(`${summary.chapters}장`);
  if (summary?.album) parts.push(summary.album);
  if (summary?.duration_sec) parts.push(formatDuration(summary.duration_sec));
  if (summary?.approved_version) parts.push(summary.approved_version);
  if (summary?.doc_type) parts.push(summary.phase ?? summary.doc_type);
  parts.push(formatDate(item.updated_at));
  return parts.join(' · ');
}

function useSummaries(): Record<string, Summary> {
  const [summaries, setSummaries] = useState<Record<string, Summary>>({});
  useEffect(() => {
    let alive = true;
    loadSummaries().then((next) => {
      if (alive) setSummaries(next);
    });
    return () => {
      alive = false;
    };
  }, []);
  return summaries;
}

function Card({ item }: { item: Item }) {
  const summaries = useSummaries();
  return (
    <Link className="card" to={pathFor(item.type, item.id)} data-testid={`card-${item.id}`}>
      <div style={{ position: 'relative' }}>
        <Cover cover={item.cover} title={item.title} square={item.type === 'music'} />
        <span className="card-type">
          {TYPE_LABEL[item.type]}
          {item.type === 'story' ? ' · 웹툰' : item.type === 'music' ? ' · SONA' : ''}
        </span>
        <span className="card-scope" title={item.visibility === 'Public' ? '공개' : '비공개'}>
          {item.visibility === 'Public' ? (
            <svg width="10" height="10" viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <path d="M2.6 8h10.8M8 2.4c1.9 1.7 1.9 9.5 0 11.2M8 2.4c-1.9 1.7-1.9 9.5 0 11.2" fill="none" stroke="currentColor" strokeWidth="1.1" />
            </svg>
          ) : (
            <svg width="10" height="10" viewBox="0 0 16 16" aria-hidden="true">
              <rect x="4" y="7" width="8" height="6" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <path d="M6.2 7V5.6a1.8 1.8 0 0 1 3.6 0V7" fill="none" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          )}
        </span>
      </div>
      <h3>{item.title}</h3>
      <p>{item.description}</p>
      <div className="meta">
        <span className={statusDotClass(item.status)} aria-hidden="true" />
        {metaLine(item, summaries[item.id])}
      </div>
    </Link>
  );
}

function ListRow({ item }: { item: Item }) {
  const summaries = useSummaries();
  return (
    <Link className="lib-row" to={pathFor(item.type, item.id)} data-testid={`row-${item.id}`}>
      <span className="sq">
        <Cover cover={item.cover} title={item.title} square />
      </span>
      <span style={{ minWidth: 0 }}>
        <strong>{item.title}</strong>
        <p>{item.description}</p>
      </span>
      <span className="tail">
        <span>{TYPE_LABEL[item.type]}</span>
        <span>{metaLine(item, summaries[item.id])}</span>
      </span>
    </Link>
  );
}
