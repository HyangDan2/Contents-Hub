import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useCatalog } from '../domain/useCatalog';
import { assetUrl, docOf, loadDetail } from '../domain/data';
import type { Detail } from '../domain/types';
import { formatDate } from '../domain/format';
import EmptyState from '../components/EmptyState';
import MediaViewer, { type ViewerImage } from '../components/MediaViewer';
import { AssetRows, MetaList, Pill, RelationBlock, SourceNote, TagRow, MobileCrumbs } from '../components/DetailBits';
import { Loading, Missing } from './NovelView';

export default function StoryView() {
  const { id } = useParams();
  const { catalog, status } = useCatalog();
  const [params, setParams] = useSearchParams();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewer, setViewer] = useState<number | null>(null);

  const item = useMemo(() => {
    if (!catalog || !id) return undefined;
    return catalog.items.find((entry) => entry.id === id) ?? catalog.items.find((entry) => entry.slug === id && entry.type === 'story');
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

  if (status === 'loading') return <Loading />;
  if (!item) return <Missing kind="Story" />;
  if (error) return <EmptyState title="작품을 불러오지 못했습니다">{error}</EmptyState>;
  if (!detail) return <Loading />;

  const doc = docOf(detail)!;
  const episodes = [...(doc.episodes ?? [])].sort((a, b) => a.number - b.number);
  const requested = Number(params.get('ep'));
  const current = episodes.find((episode) => episode.number === requested) ?? episodes[episodes.length - 1];
  const assetById = new Map((doc.assets ?? []).map((asset) => [asset.asset_id, asset]));
  const cuts = (current?.cuts ?? []).map((assetId) => assetById.get(assetId)).filter(Boolean);
  const cutImages: ViewerImage[] = cuts
    .map((asset) => ({ src: assetUrl(asset?.external_url ?? asset?.path) ?? '', alt: asset?.alt ?? '컷' }))
    .filter((image) => image.src);

  const selectEpisode = (number: number) => {
    const next = new URLSearchParams(params);
    next.set('ep', String(number));
    setParams(next, { replace: true });
  };

  return (
    <section className="view view-story" aria-label="Stories detail" data-testid="story-view">
      <div className="detail">
        <aside className="pane pane-left" aria-label="회차 목록">
          <div className="crumbs">
            <Link to="/stories">Stories</Link>
            <span className="sep">/</span>
            <span>{doc.title}</span>
          </div>
          <div className="pane-head">
            Episodes <b>{episodes.length}</b>
          </div>
          {[...episodes].reverse().map((episode) => (
            <Link
              key={episode.number}
              className={`list-item${episode.number === current?.number ? ' is-current' : ''}`}
              to={`/stories/${doc.id}?ep=${episode.number}`}
              replace
            >
              <span className="no">{String(episode.number).padStart(2, '0')}</span>
              <span>
                <strong>{episode.title}</strong>
                <small>
                  {episode.cut_count ? `${episode.cut_count}컷 · ` : ''}
                  {episode.published_at ? formatDate(episode.published_at) : '—'}
                </small>
                <span className="tagline">
                  <span className={`mini${episode.status === 'Published' ? ' is-pub' : ''}`}>{episode.status}</span>
                </span>
              </span>
            </Link>
          ))}
        </aside>

        <div className="pane pane-center">
          <MobileCrumbs to="/stories" label="Stories" title={doc.title} />
          <div className="wt-stage">
            <div style={{ display: 'grid', justifyItems: 'center', gap: 6 }}>
              <div className="reader-kicker">
                {doc.title} · {current ? `${current.number}화` : '회차 없음'}
              </div>
              <h2 style={{ margin: 0, fontSize: 19, letterSpacing: '-0.4px', textAlign: 'center' }}>{current?.title}</h2>
              <p className="hint">
                {doc.production_spec ? `${doc.production_spec.width}×${doc.production_spec.height} · 상단 세이프 ${Number(doc.production_spec.safe_top) * 100}% · 하단 ${Number(doc.production_spec.safe_bottom) * 100}%` : ''}
              </p>
              {current && (
                <select
                  className="select mobile-only"
                  aria-label="회차 선택"
                  value={current.number}
                  onChange={(event) => selectEpisode(Number(event.target.value))}
                >
                  {[...episodes].reverse().map((episode) => (
                    <option key={episode.number} value={episode.number}>
                      {episode.number}. {episode.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {cutImages.length > 0 ? (
              <div className="wt-frame wt-frames" data-testid="cut-gallery">
                {cutImages.map((image, index) => (
                  <button
                    type="button"
                    key={image.src}
                    onClick={() => setViewer(index)}
                    style={{ border: 0, padding: 0, background: 'transparent', display: 'block' }}
                    aria-label={`${index + 1}번째 컷 크게 보기`}
                  >
                    <img src={image.src} alt={image.alt} loading={index < 3 ? 'eager' : 'lazy'} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="wt-frame" data-testid="empty-cut">
                <div className="wt-cut">
                  <span className="safe">
                    <span>SAFE 10%</span>
                  </span>
                  <div className="wire" aria-hidden="true">
                    <span className="w-bubble" />
                    <span className="w-fig" />
                    <span className="w-bubble right" />
                  </div>
                  <b>CUT 01 · {doc.production_spec?.width ?? 1080} × {doc.production_spec?.height ?? 1920}</b>
                  <span>이 회차의 컷 자산이 아직 등록되지 않았습니다</span>
                  <span className="safe bottom">
                    <span>SAFE 12%</span>
                  </span>
                </div>
              </div>
            )}
            <p className="wt-note">
              세로 스크롤 컷 뷰어입니다. 컷 자산이 없을 때는 빈 프레임과 제작 상태를 그대로 보여 주며, 가짜 컷을 만들지 않습니다.
            </p>
          </div>
        </div>

        <aside className="pane pane-right" aria-label="제작 상태">
          <div className="pane-head">Production</div>
          <div className="block">
            <MetaList
              rows={[
                ['ID', <span className="mono" key="id">{doc.id}</span>],
                ['형식', `${doc.format} · ${doc.production_spec?.width}×${doc.production_spec?.height}`],
                ['상태', <Pill key="s" status={doc.status} />],
                ['공개', 'Public · HD2 Stories'],
                ['회차', `${episodes.length} / ${episodes.filter((episode) => episode.status === 'Published').length} Published`],
                ['수정', <span className="mono" key="u">{formatDate(doc.updated_at)}</span>],
              ]}
            />
          </div>
          <div className="block">
            <h3>공개 열람 (정본)</h3>
            {doc.external?.work_url ? (
              <>
                <div className="asset-row">HD2 Stories<span className="f">work</span></div>
                <div className="asset-row mono" style={{ fontSize: '10.5px' }}>
                  /stories/works/{doc.external.work_slug}/
                </div>
                <a className="select" href={doc.external.work_url} target="_blank" rel="noreferrer" style={{ marginTop: 8, justifyContent: 'space-between', width: '100%' }}>
                  작품 페이지 열기 <span>↗</span>
                </a>
              </>
            ) : (
              <p className="hint">외부 열람 URL이 없습니다.</p>
            )}
          </div>
          <div className="block">
            <h3>제작 기준</h3>
            <MetaList
              rows={[
                ['캔버스', `${doc.production_spec?.width}×${doc.production_spec?.height}`],
                ['세이프', `T ${Number(doc.production_spec?.safe_top) * 100}% · B ${Number(doc.production_spec?.safe_bottom) * 100}%`],
                ['컷 높이', `≥ ${doc.production_spec?.cut_min_height}px`],
                ['말풍선', String(doc.production_spec?.speech_bubble_rule ?? '—')],
              ]}
            />
          </div>
          <div className="block">
            <h3>태그</h3>
            <TagRow tags={doc.tags} />
          </div>
          <div className="block">
            <h3>자산 (외부 컷)</h3>
            <AssetRows assets={(doc.assets ?? []).filter((asset) => asset.kind !== 'cut').slice(0, 4)} />
            <div className="asset-row">
              cut assets<span className="f">{(doc.assets ?? []).filter((asset) => asset.kind === 'cut').length}</span>
            </div>
          </div>
          <div className="block">
            <h3>관련 콘텐츠</h3>
            <RelationBlock relations={detail.relations} backlinks={detail.backlinks} />
          </div>
          <SourceNote path={`content/stories/${doc.id}/story.json`} />
        </aside>
      </div>

      {viewer !== null && cutImages.length > 0 && (
        <MediaViewer images={cutImages} index={viewer} onIndexChange={setViewer} onClose={() => setViewer(null)} />
      )}
    </section>
  );
}
