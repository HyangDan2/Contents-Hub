import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCatalog } from '../domain/useCatalog';
import { assetUrl, docOf, loadDetail } from '../domain/data';
import type { Detail } from '../domain/types';
import { formatDate } from '../domain/format';
import MediaViewer, { type ViewerImage } from '../components/MediaViewer';
import EmptyState from '../components/EmptyState';
import { AssetRows, MetaList, Pill, RelationBlock, SourceNote, TagRow, MobileCrumbs } from '../components/DetailBits';
import { Loading, Missing } from './NovelView';

const SHEET_TABS: { key: string; label: string }[] = [
  { key: 'character_sheet', label: 'Character Sheet' },
  { key: 'expression_sheet', label: 'Expression' },
  { key: 'costume_sheet', label: 'Costume' },
  { key: 'pose_reference', label: 'Pose' },
];

export default function CharacterView() {
  const { id } = useParams();
  const { catalog, status } = useCatalog();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState('character_sheet');
  const [viewer, setViewer] = useState<number | null>(null);

  const item = useMemo(() => {
    if (!catalog || !id) return undefined;
    return catalog.items.find((entry) => entry.id === id) ?? catalog.items.find((entry) => entry.slug === id && entry.type === 'character');
  }, [catalog, id]);
  const others = useMemo(() => (catalog ? catalog.items.filter((entry) => entry.type === 'character') : []), [catalog]);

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
  if (!item) return <Missing kind="Character" />;
  if (error) return <EmptyState title="캐릭터를 불러오지 못했습니다">{error}</EmptyState>;
  if (!detail) return <Loading />;

  const doc = docOf(detail)!;
  const sheets = doc.sheets ?? {};
  const assets = doc.assets ?? [];
  const assetById = new Map(assets.map((asset) => [asset.asset_id, asset]));
  const tabAssets = (sheets[tab] ?? []).map((assetId) => assetById.get(assetId)).filter(Boolean);
  const images: ViewerImage[] = assets
    .filter((asset) => asset.status === 'approved' && /^image\//.test(asset.mime ?? '') && (asset.path || asset.external_url))
    .map((asset) => ({ src: assetUrl(asset.path ?? asset.external_url) ?? '', alt: asset.alt ?? asset.asset_id, caption: asset.caption }));

  return (
    <section className="view view-character" aria-label="Character detail" data-testid="character-view">
      <div className="detail">
        <aside className="pane pane-left" aria-label="캐릭터 목록">
          <div className="crumbs">
            <Link to="/characters">Characters</Link>
            <span className="sep">/</span>
            <span>{doc.title}</span>
          </div>
          <div className="pane-head">
            Characters <b>{others.length}</b>
          </div>
          <div className="thumb-list">
            {others.map((entry) => (
              <Link className={`thumb-item${entry.id === doc.id ? ' is-current' : ''}`} to={`/characters/${entry.id}`} key={entry.id}>
                <span className="sq">
                  {entry.cover ? <img src={assetUrl(entry.cover.path) ?? ''} alt="" loading="lazy" /> : <span className="ph">—</span>}
                </span>
                <span>
                  <strong>{entry.title}</strong>
                  <small>
                    {entry.status}
                    {entry.id === doc.id ? ' · 현재' : ''}
                  </small>
                </span>
              </Link>
            ))}
          </div>
        </aside>

        <div className="pane pane-center">
          <MobileCrumbs to="/characters" label="Characters" title={doc.title} />
          <div className="char-wrap">
            <div className="char-hero">
              <div className="char-art">
                {images[0] ? (
                  <img
                    src={images[0].src}
                    alt={images[0].alt}
                    onClick={() => setViewer(0)}
                    style={{ cursor: 'zoom-in' }}
                    data-testid="character-art"
                  />
                ) : (
                  <div className="ph" aria-hidden="true">
                    {doc.title.slice(0, 2)}
                  </div>
                )}
                <span className="char-badge" data-testid="approved-badge">
                  {doc.status.toUpperCase()}
                  {doc.approved_version ? ` · ${doc.approved_version}` : ''}
                </span>
              </div>
              <div className="char-copy">
                <div className="reader-kicker">Character · {doc.id}</div>
                <h1>{doc.title}</h1>
                <div className="en">
                  {doc.profile?.name_en ?? doc.title} · {doc.profile?.role ?? '—'} · {doc.profile?.affiliation ?? '—'}
                </div>
                <p>{doc.description}</p>
                <TagRow tags={doc.tags} />
              </div>
            </div>

            <div className="sheet-tabs" role="tablist" aria-label="원화 시트">
              {SHEET_TABS.map((sheet) => (
                <button
                  key={sheet.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === sheet.key}
                  className={`sheet-tab${tab === sheet.key ? ' is-on' : ''}`}
                  onClick={() => setTab(sheet.key)}
                >
                  {sheet.label} {(sheets[sheet.key] ?? []).length}
                </button>
              ))}
            </div>

            <div className="sheet-grid" data-testid="sheet-grid">
              {tabAssets.length === 0 ? (
                <>
                  <div className="sheet-slot">
                    <b>{tab.toUpperCase()}</b>시트 미제작
                  </div>
                  <div className="sheet-slot">
                    <b>비고</b>빈 배열 = 미제작 (오류 아님)
                  </div>
                </>
              ) : (
                tabAssets.map((asset) => {
                  const src = assetUrl(asset?.path ?? asset?.external_url);
                  const viewerIndex = images.findIndex((image) => image.src === src);
                  return (
                    <button
                      type="button"
                      className="sheet-slot is-filled"
                      key={asset?.asset_id}
                      onClick={() => setViewer(viewerIndex >= 0 ? viewerIndex : 0)}
                      aria-label={`${asset?.alt ?? asset?.asset_id} 크게 보기`}
                    >
                      {src ? <img src={src} alt={asset?.alt ?? ''} loading="lazy" /> : <b>NO IMAGE</b>}
                    </button>
                  );
                })
              )}
            </div>

            {(doc.consistency_rules ?? []).length > 0 && (
              <>
                <div className="section-row" style={{ margin: '6px 0 0' }}>
                  <h2>일관성 규칙</h2>
                  <span>프롬프트에 그대로 넣는 고정값</span>
                </div>
                <div className="tag-row">
                  {(doc.consistency_rules ?? []).map((rule) => (
                    <span className="tag" key={rule}>
                      {rule}
                    </span>
                  ))}
                </div>
              </>
            )}

            {doc.profile?.appearance && (
              <>
                <div className="section-row" style={{ margin: '6px 0 0' }}>
                  <h2>외형</h2>
                </div>
                <p className="world-copy">{doc.profile.appearance}</p>
              </>
            )}
          </div>
        </div>

        <aside className="pane pane-right" aria-label="프로필">
          <div className="pane-head">Profile</div>
          <div className="block">
            <MetaList
              rows={[
                ['ID', <span className="mono" key="id">{doc.id}</span>],
                ['역할', doc.profile?.role ?? '—'],
                ['소속', doc.profile?.affiliation ?? '—'],
                ['상태', <Pill key="s" status={doc.status} />],
                ['공개', doc.visibility],
                ['승인 버전', <span className="mono" key="v">{doc.approved_version ?? '—'}</span>],
                ['수정', <span className="mono" key="u">{formatDate(doc.updated_at)}</span>],
                ['프로젝트', detail.project?.title ?? '—'],
              ]}
            />
          </div>
          <div className="block">
            <h3>프로필</h3>
            <MetaList
              rows={[
                ['성격', doc.profile?.personality ?? '—'],
                ['말투', doc.profile?.speech_style ?? '—'],
              ]}
            />
          </div>
          <div className="block">
            <h3>승인 자산</h3>
            <div className="asset-row">
              approved_asset_ids<span className="f">{(doc.approved_asset_ids ?? []).length}</span>
            </div>
            <AssetRows assets={assets.filter((asset) => (doc.approved_asset_ids ?? []).includes(asset.asset_id))} />
          </div>
          <div className="block">
            <h3>등장 작품</h3>
            <div className="rel-list">
              {(doc.appears_in ?? []).map((appearance) => {
                const target = catalog?.items.find((entry) => entry.id === appearance.work_id);
                return (
                  <Link className="rel" key={appearance.work_id} to={target ? `/library?q=${encodeURIComponent(target.title)}` : '/'}>
                    <span className="sq">
                      {target?.cover ? <img src={assetUrl(target.cover.path) ?? ''} alt="" loading="lazy" /> : <span className="ph">—</span>}
                    </span>
                    <span>
                      <b>{target?.title ?? appearance.work_id}</b>
                      <small>
                        {appearance.billing ?? '—'} · {appearance.note ?? ''}
                      </small>
                    </span>
                  </Link>
                );
              })}
              {(doc.appears_in ?? []).length === 0 && <p className="hint">등록된 등장 작품이 없습니다.</p>}
            </div>
          </div>
          <div className="block">
            <h3>관련 콘텐츠</h3>
            <RelationBlock relations={detail.relations} backlinks={detail.backlinks} />
          </div>
          <SourceNote path={`content/characters/${doc.id}/character.json`} extra="실험 원화는 status: experimental로 등록하며 파생 작업의 기준이 될 수 없습니다." />
        </aside>
      </div>

      {viewer !== null && images.length > 0 && (
        <MediaViewer images={images} index={viewer} onIndexChange={setViewer} onClose={() => setViewer(null)} />
      )}
    </section>
  );
}
