import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCatalog } from '../domain/useCatalog';
import { assetUrl, docOf, loadDetail } from '../domain/data';
import type { Detail } from '../domain/types';
import { formatDate } from '../domain/format';
import Markdown from '../components/Markdown';
import EmptyState from '../components/EmptyState';
import { MetaList, Pill, RelationBlock, SourceNote, TagRow, MobileCrumbs } from '../components/DetailBits';
import { Loading, Missing } from './NovelView';

export default function WorldView() {
  const { id } = useParams();
  const { catalog, status } = useCatalog();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const item = useMemo(() => {
    if (!catalog || !id) return undefined;
    return catalog.items.find((entry) => entry.id === id) ?? catalog.items.find((entry) => entry.slug === id && entry.type === 'world');
  }, [catalog, id]);
  const others = useMemo(() => (catalog ? catalog.items.filter((entry) => entry.type === 'world') : []), [catalog]);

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
  if (!item) return <Missing kind="World" />;
  if (error) return <EmptyState title="세계관을 불러오지 못했습니다">{error}</EmptyState>;
  if (!detail) return <Loading />;

  const doc = docOf(detail)!;
  const places = doc.places ?? [];
  const timeline = [...(doc.timeline ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const cast = doc.cast ?? [];

  return (
    <section className="view view-world" aria-label="World detail" data-testid="world-view">
      <div className="detail">
        <aside className="pane pane-left" aria-label="세계관 목록">
          <div className="crumbs">
            <Link to="/worlds">Worlds</Link>
            <span className="sep">/</span>
            <span>{doc.title}</span>
          </div>
          <div className="pane-head">
            Worlds <b>{others.length}</b>
          </div>
          <div className="thumb-list">
            {others.map((entry) => (
              <Link className={`thumb-item${entry.id === doc.id ? ' is-current' : ''}`} to={`/worlds/${entry.id}`} key={entry.id}>
                <span className="sq">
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
          <MobileCrumbs to="/worlds" label="Worlds" title={doc.title} />
          <div className="world-wrap">
            <div>
              <div className="reader-kicker">World · {doc.id}</div>
              <h1 style={{ margin: '8px 0 4px', fontSize: 28, letterSpacing: '-0.7px' }}>{doc.title}</h1>
              <p className="hint">{doc.description}</p>
            </div>

            {doc.summary_path && (
              <div className="world-copy" data-testid="world-summary">
                <Markdown path={doc.summary_path} />
              </div>
            )}

            <div>
              <div className="section-row">
                <h2>주요 장소</h2>
                <span>{places.length}</span>
              </div>
              {places.length === 0 ? (
                <p className="hint">등록된 장소가 없습니다. 공개된 회차·제작 기록이 늘면 여기에 채웁니다.</p>
              ) : (
                <div className="place-grid">
                  {places.map((place) => (
                    <div className="place-card" key={place.id}>
                      <b>{place.name}</b>
                      <span>{place.description ?? '—'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="section-row">
                <h2>사건 · 타임라인</h2>
                <span>{timeline.length}</span>
              </div>
              {timeline.length === 0 ? (
                <p className="hint">아직 연표가 없습니다. 추정 날짜를 만들지 않습니다.</p>
              ) : (
                <div className="timeline">
                  {timeline.map((event, index) => (
                    <div className="tl-row" key={`${event.at}-${index}`}>
                      <span className="at">{event.at}</span>
                      <span className="ev">{event.event}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="section-row">
                <h2>등장인물</h2>
                <span>{cast.length}</span>
              </div>
              <div className="rel-list">
                {cast.length === 0 && <p className="hint">연결된 캐릭터가 없습니다.</p>}
                {cast.map((member) => {
                  const character = catalog?.items.find((entry) => entry.id === member.character_id);
                  return (
                    <Link className="rel" key={member.character_id} to={character ? `/characters/${character.id}` : '/'}>
                      <span className="sq">
                        {character?.cover ? <img src={assetUrl(character.cover.path) ?? ''} alt="" loading="lazy" /> : <span className="ph">—</span>}
                      </span>
                      <span>
                        <b>{character?.title ?? member.character_id}</b>
                        <small>{member.relation ?? ''}</small>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <aside className="pane pane-right" aria-label="세계관 정보">
          <div className="pane-head">Metadata</div>
          <div className="block">
            <MetaList
              rows={[
                ['ID', <span className="mono" key="id">{doc.id}</span>],
                ['연대', doc.era ?? '—'],
                ['상태', <Pill key="s" status={doc.status} />],
                ['공개', doc.visibility],
                ['프로젝트', detail.project ? <Link className="linkish" to={`/library?project=${detail.project.id}`} key="p">{detail.project.title}</Link> : '—'],
                ['수정', <span className="mono" key="u">{formatDate(doc.updated_at)}</span>],
                ['규칙', (doc.rules ?? []).length],
              ]}
            />
          </div>
          <div className="block">
            <h3>태그</h3>
            <TagRow tags={doc.tags} />
          </div>
          <div className="block">
            <h3>관련 콘텐츠</h3>
            <RelationBlock relations={detail.relations} backlinks={detail.backlinks} />
          </div>
          <SourceNote path={`content/worlds/${doc.id}/world.json`} />
        </aside>
      </div>
    </section>
  );
}
