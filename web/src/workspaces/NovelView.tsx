import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../domain/useCatalog';
import { assetUrl, docOf, loadDetail } from '../domain/data';
import type { Detail } from '../domain/types';
import { formatDate } from '../domain/format';
import Markdown from '../components/Markdown';
import EmptyState from '../components/EmptyState';
import { AssetRows, MetaList, Pill, RelationBlock, SourceNote, TagRow, MobileCrumbs } from '../components/DetailBits';

const SCALE_KEY = 'contents-hub.reader-scale';

export default function NovelView() {
  const { id } = useParams();
  const { catalog, status } = useCatalog();
  const [params, setParams] = useSearchParams();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(() => {
    const saved = Number(localStorage.getItem(SCALE_KEY));
    return Number.isFinite(saved) && saved >= 0.8 && saved <= 2 ? saved : 1;
  });

  const item = useMemo(() => {
    if (!catalog || !id) return undefined;
    return catalog.items.find((entry) => entry.id === id) ?? catalog.items.find((entry) => entry.slug === id && entry.type === 'novel');
  }, [catalog, id]);

  useEffect(() => {
    if (!item) return;
    let alive = true;
    setDetail(null);
    setError(null);
    loadDetail(item)
      .then((next) => alive && setDetail(next))
      .catch((err: Error) => alive && setError(err.message));
    return () => {
      alive = false;
    };
  }, [item]);

  useEffect(() => {
    localStorage.setItem(SCALE_KEY, String(scale));
  }, [scale]);

  if (status === 'loading') return <Loading />;
  if (!item) return <Missing kind="Novel" />;
  if (error) return <EmptyState title="작품을 불러오지 못했습니다">{error}</EmptyState>;
  if (!detail) return <Loading />;

  const doc = docOf(detail)!;
  const chapters = [...(doc.chapters ?? [])].sort((a, b) => a.number - b.number);
  const requested = Number(params.get('ch'));
  const current = chapters.find((chapter) => chapter.number === requested) ?? chapters[0];
  if (!current) return <EmptyState title="회차가 아직 없습니다">이 소설에는 등록된 회차가 없습니다.</EmptyState>;

  const index = chapters.indexOf(current);
  const prev = chapters[index - 1];
  const next = chapters[index + 1];
  const selectChapter = (number: number) => {
    const nextParams = new URLSearchParams(params);
    nextParams.set('ch', String(number));
    setParams(nextParams, { replace: true });
  };

  return (
    <section className="view view-novel" aria-label="Novel detail" data-testid="novel-view">
      <div className="detail">
        <aside className="pane pane-left" aria-label="회차 목록">
          <div className="crumbs">
            <Link to="/novels">Novels</Link>
            <span className="sep">/</span>
            <span>{doc.title}</span>
          </div>
          <div className="pane-head">
            Chapters <b>{chapters.length}</b>
          </div>
          {chapters.map((chapter) => (
            <Link
              key={chapter.number}
              className={`list-item${chapter.number === current.number ? ' is-current' : ''}`}
              to={`/novels/${doc.id}?ch=${chapter.number}`}
              replace
            >
              <span className="no">{String(chapter.number).padStart(2, '0')}</span>
              <span>
                <strong>{chapter.title}</strong>
                <small>
                  {chapter.words ? `${chapter.words.toLocaleString('ko-KR')}자 · ` : ''}
                  {chapter.published_at ? formatDate(chapter.published_at) : doc.updated_at.slice(0, 10)}
                </small>
                <span className="tagline">
                  <span className={`mini${chapter.status === 'Published' ? ' is-pub' : ''}`}>{chapter.status}</span>
                </span>
              </span>
            </Link>
          ))}
        </aside>

        <div className="pane pane-center">
          <MobileCrumbs to="/novels" label="Novels" title={doc.title} />
          <article className="reader" style={{ fontSize: undefined }}>
            <div className="reader-kicker">
              Novel · {doc.id} · ch.{String(current.number).padStart(2, '0')}
            </div>
            <h1>{current.title}</h1>
            <div className="byline">
              <span>{doc.authors?.[0]?.name ?? 'HD2Lab'}</span>
              <span>·</span>
              <span>{current.published_at ? formatDate(current.published_at) : formatDate(doc.updated_at)}</span>
              <span>·</span>
              <span>{doc.serialization?.state ?? '—'}</span>
              <div className="reader-controls">
                <select
                  className="rc-btn mobile-only"
                  aria-label="회차 선택"
                  value={current.number}
                  onChange={(event) => selectChapter(Number(event.target.value))}
                >
                  {chapters.map((chapter) => (
                    <option key={chapter.number} value={chapter.number}>
                      {chapter.number}. {chapter.title}
                    </option>
                  ))}
                </select>
                <button className="rc-btn" type="button" aria-label="글자 작게" onClick={() => setScale((s) => Math.max(0.85, Number((s - 0.1).toFixed(2))))}>
                  A−
                </button>
                <button className="rc-btn" type="button" aria-label="글자 크게" onClick={() => setScale((s) => Math.min(1.6, Number((s + 0.1).toFixed(2))))}>
                  A+
                </button>
                <span className="rc-btn mono" style={{ display: 'grid', placeItems: 'center' }} data-testid="reader-scale">
                  {Math.round(scale * 100)}%
                </span>
              </div>
            </div>

            {current.published_url && (
              <p className="hint" style={{ marginTop: -12, marginBottom: 18 }}>
                공개 열람 정본: {' '}
                <a className="linkish" href={current.published_url} target="_blank" rel="noreferrer">
                  HD2 Stories {current.number}화 ↗
                </a>
              </p>
            )}

            <div className="prose" style={{ fontSize: `${16.5 * scale}px` }} data-testid="reader-prose">
              <Markdown path={current.path} className="md prose" />
            </div>

            <nav className="chapter-nav" aria-label="회차 이동">
              {prev ? (
                <Link to={`/novels/${doc.id}?ch=${prev.number}`} replace>
                  <small>PREV</small>
                  <strong>{prev.title}</strong>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link className="next" to={`/novels/${doc.id}?ch=${next.number}`} replace>
                  <small>NEXT</small>
                  <strong>{next.title}</strong>
                </Link>
              ) : (
                <span />
              )}
            </nav>
          </article>
        </div>

        <aside className="pane pane-right" aria-label="메타데이터">
          <div className="pane-head">Metadata</div>
          <div className="block">
            {doc.cover && (
              <div style={{ marginBottom: 12, borderRadius: 'var(--radius-card)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                <img src={assetUrl(doc.cover.path) ?? ''} alt={doc.cover.alt} style={{ display: 'block', width: '100%' }} />
              </div>
            )}
            <MetaList
              rows={[
                ['ID', <span className="mono" key="id">{doc.id}</span>],
                ['유형', 'Novel · 원작'],
                ['프로젝트', detail.project ? <Link className="linkish" to={`/library?project=${detail.project.id}`} key="p">{detail.project.title}</Link> : '—'],
                ['상태', <Pill key="s" status={doc.status} />],
                ['공개', doc.visibility],
                ['버전', <span className="mono" key="v">{doc.version}</span>],
                ['연재', doc.serialization?.state ?? '—'],
                ['수정', <span className="mono" key="u">{formatDate(doc.updated_at)}</span>],
                ['회차', `${chapters.length}장`],
              ]}
            />
          </div>
          <div className="block">
            <h3>태그</h3>
            <TagRow tags={doc.tags} />
          </div>
          <div className="block">
            <h3>자산</h3>
            <AssetRows assets={doc.assets} showPrivate />
          </div>
          <div className="block">
            <h3>관련 콘텐츠</h3>
            <RelationBlock relations={detail.relations} backlinks={detail.backlinks} />
          </div>
          <SourceNote path={`content/novels/${doc.id}/novel.json`} extra={doc.external ? undefined : undefined} />
        </aside>
      </div>
    </section>
  );
}

export function Loading() {
  return (
    <div className="empty" role="status">
      <span className="glyph" aria-hidden="true">···</span>
      <h2>불러오는 중…</h2>
    </div>
  );
}

export function Missing({ kind }: { kind: string }) {
  return (
    <div className="view" style={{ display: 'grid', placeItems: 'center' }}>
      <EmptyState glyph="404" title={`${kind} 항목을 찾을 수 없습니다`} testId="not-found">
        주소의 ID를 확인해 주세요. 목록은 <Link className="linkish" to="/">Library</Link>에서 볼 수 있습니다.
      </EmptyState>
    </div>
  );
}
