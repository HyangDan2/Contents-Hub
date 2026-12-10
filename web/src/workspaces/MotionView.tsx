import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCatalog } from '../domain/useCatalog';
import { assetUrl, docOf, loadDetail } from '../domain/data';
import type { Detail } from '../domain/types';
import { formatDate, formatDuration } from '../domain/format';
import EmptyState from '../components/EmptyState';
import { MetaList, Pill, RelationBlock, SourceNote, TagRow, MobileCrumbs } from '../components/DetailBits';
import { Loading, Missing } from './NovelView';

export default function MotionView() {
  const { id } = useParams();
  const { catalog, status } = useCatalog();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const item = useMemo(() => {
    if (!catalog || !id) return undefined;
    return catalog.items.find((entry) => entry.id === id) ?? catalog.items.find((entry) => entry.slug === id && entry.type === 'motion');
  }, [catalog, id]);
  const others = useMemo(() => (catalog ? catalog.items.filter((entry) => entry.type === 'motion') : []), [catalog]);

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

  if (status === 'loading') return <Loading />;
  if (!item) return <Missing kind="Motion" />;
  if (error) return <EmptyState title="영상을 불러오지 못했습니다">{error}</EmptyState>;
  if (!detail) return <Loading />;

  const doc = docOf(detail)!;
  const poster = assetUrl(doc.cover?.path);
  const videoUrl = doc.video?.url;

  return (
    <section className="view view-motion" aria-label="Motion detail" data-testid="motion-view">
      <div className="detail">
        <aside className="pane pane-left" aria-label="영상 목록">
          <div className="crumbs">
            <Link to="/motion">Motion</Link>
            <span className="sep">/</span>
            <span>{doc.title}</span>
          </div>
          <div className="pane-head">
            Motions <b>{others.length}</b>
          </div>
          <div className="thumb-list">
            {others.map((entry) => (
              <Link className={`thumb-item${entry.id === doc.id ? ' is-current' : ''}`} to={`/motion/${entry.id}`} key={entry.id}>
                <span className="sq" style={{ width: 44, height: 30 }}>
                  {entry.cover ? <img src={assetUrl(entry.cover.path) ?? ''} alt="" loading="lazy" /> : <span className="ph">—</span>}
                </span>
                <span>
                  <strong>{entry.title}</strong>
                  <small>{entry.status}</small>
                </span>
              </Link>
            ))}
          </div>
        </aside>

        <div className="pane pane-center">
          <MobileCrumbs to="/motion" label="Motion" title={doc.title} />
          <div className="motion-wrap">
            <div className="video-shell">
              {videoUrl ? (
                <video controls preload="none" poster={poster ?? undefined} style={{ width: '100%', display: 'block', aspectRatio: '16 / 9' }} data-testid="video-player">
                  <source src={videoUrl} />
                  <track kind="captions" />
                </video>
              ) : (
                <>
                  {poster ? <img src={poster} alt={doc.cover?.alt ?? doc.title} /> : <div style={{ aspectRatio: '16 / 9', display: 'grid', placeItems: 'center' }} className="ph">MV</div>}
                  <div className="scrim" />
                  <div className="play-overlay">
                    <span aria-hidden="true">
                      <svg width="26" height="26" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M4.5 2.6 13 8l-8.5 5.4Z" fill="currentColor" />
                      </svg>
                    </span>
                  </div>
                  <div className="video-controls">
                    <div className="vc-row">
                      <span className="vc-time" data-testid="video-unpublished">
                        공개 URL 없음 · {doc.video?.provider ?? '—'} 프로젝트 기록만 있음
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="section-row" style={{ margin: '2px 0 0' }}>
              <h2>{doc.title}</h2>
              <span>{doc.authors?.[0]?.name ?? 'HD2Lab'} · {formatDuration(doc.duration_sec)}</span>
            </div>
            <p className="wt-note" style={{ textAlign: 'left', maxWidth: 'none' }}>{doc.description}</p>
            {!videoUrl && (
              <p className="hint">
                렌더 산출물의 공개 URL이 확인되지 않아 플레이어를 비워 두었습니다. 포스터는 렌더 프레임이며, 공개가 확인되면
                <code> motion.json</code>의 <code>video.url</code>만 채우면 재생됩니다.
              </p>
            )}
          </div>
        </div>

        <aside className="pane pane-right" aria-label="영상 정보">
          <div className="pane-head">Render</div>
          <div className="block">
            <MetaList
              rows={[
                ['ID', <span className="mono" key="id">{doc.id}</span>],
                ['길이', <span className="mono" key="d">{doc.duration_sec?.toFixed(3)}s</span>],
                ['해상도', <span className="mono" key="r">{doc.resolution ? `${doc.resolution.width}×${doc.resolution.height}` : '—'}</span>],
                ['fps', <span className="mono" key="f">{doc.fps ?? '—'}</span>],
                ['상태', <Pill key="s" status={doc.status} />],
                ['공개', doc.visibility],
                ['수정', <span className="mono" key="u">{formatDate(doc.updated_at)}</span>],
              ]}
            />
          </div>
          <div className="block">
            <h3>출처</h3>
            <div className="asset-row">
              provider<span className="f">{doc.video?.provider ?? '—'}</span>
            </div>
            <div className="asset-row mono" style={{ fontSize: '10.5px' }}>
              {doc.video?.project_ref ?? 'project ref 없음'}
            </div>
          </div>
          <div className="block">
            <h3>태그</h3>
            <TagRow tags={doc.tags} />
          </div>
          <div className="block">
            <h3>관련 콘텐츠</h3>
            <RelationBlock relations={detail.relations} backlinks={detail.backlinks} />
          </div>
          <SourceNote path={`content/motion/${doc.id}/motion.json`} extra="비공개 상태에서는 공개 빌드에 포함되지 않습니다." />
        </aside>
      </div>
    </section>
  );
}
