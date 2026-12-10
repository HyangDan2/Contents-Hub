import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCatalog } from '../domain/useCatalog';
import { assetUrl, docOf, fetchText, loadDetail, loadSummaries } from '../domain/data';
import type { Detail, Summary } from '../domain/types';
import { activeLyricIndex, formatDate, formatDuration, parseLrc, type LyricLine } from '../domain/format';
import EmptyState from '../components/EmptyState';
import { MetaList, Pill, RelationBlock, SourceNote, TagRow, MobileCrumbs } from '../components/DetailBits';
import { Loading, Missing } from './NovelView';

export default function MusicView() {
  const { id } = useParams();
  const { catalog, status } = useCatalog();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);
  const [position, setPosition] = useState(0);
  const [summaries, setSummaries] = useState<Record<string, Summary>>({});
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const item = useMemo(() => {
    if (!catalog || !id) return undefined;
    return catalog.items.find((entry) => entry.id === id) ?? catalog.items.find((entry) => entry.slug === id && entry.type === 'music');
  }, [catalog, id]);
  useEffect(() => {
    let alive = true;
    loadSummaries().then((next) => {
      if (alive) setSummaries(next);
    });
    return () => {
      alive = false;
    };
  }, []);

  const tracks = useMemo(() => {
    if (!catalog) return [];
    const albumOf = (id: string) => summaries[id]?.album ?? '';
    const number = (id: string) => summaries[id]?.track_number ?? 99;
    return catalog.items
      .filter((entry) => entry.type === 'music')
      .sort((a, b) => albumOf(a.id).localeCompare(albumOf(b.id), 'ko') || number(a.id) - number(b.id) || a.title.localeCompare(b.title, 'ko'));
  }, [catalog, summaries]);

  useEffect(() => {
    if (!item) return;
    let alive = true;
    setDetail(null);
    setError(null);
    setLyrics([]);
    setPosition(0);
    loadDetail(item)
      .then((next) => alive && setDetail(next))
      .catch((err: Error) => alive && setError(err.message));
    return () => {
      alive = false;
    };
  }, [item]);

  useEffect(() => {
    const lrcPath = (detail?.item as { lyrics?: { lrc_path?: string } } | undefined)?.lyrics?.lrc_path;
    if (!lrcPath) return;
    let alive = true;
    fetchText(lrcPath)
      .then((source) => alive && setLyrics(parseLrc(source)))
      .catch(() => alive && setLyrics([]));
    return () => {
      alive = false;
    };
  }, [detail]);

  if (status === 'loading') return <Loading />;
  if (!item) return <Missing kind="Music" />;
  if (error) return <EmptyState title="트랙을 불러오지 못했습니다">{error}</EmptyState>;
  if (!detail) return <Loading />;

  const doc = docOf(detail)!;
  const cover = assetUrl(doc.cover?.path);
  const audio = doc.external?.audio_url;
  const active = activeLyricIndex(lyrics, position);

  return (
    <section className="view view-music" aria-label="Music detail" data-testid="music-view">
      <div className="detail">
        <aside className="pane pane-left" aria-label="트랙 목록">
          <div className="crumbs">
            <Link to="/music">Music</Link>
            <span className="sep">/</span>
            <span>{doc.album ?? doc.title}</span>
          </div>
          <div className="pane-head">
            Tracks <b>{tracks.length}</b>
          </div>
          {tracks.map((track, index) => (
            <Link className={`list-item${track.id === doc.id ? ' is-current' : ''}`} to={`/music/${track.id}`} key={track.id}>
              <span className="no">{String(index + 1).padStart(2, '0')}</span>
              <span>
                <strong>{track.title}</strong>
                <small>{track.description.split('.')[0]}</small>
              </span>
            </Link>
          ))}
        </aside>

        <div className="pane pane-center">
          <MobileCrumbs to="/music" label="Music" title={doc.title} />
          <div className="music-wrap">
            <div className="album-head">
              <div className="album-art">
                {cover ? <img src={cover} alt={doc.cover?.alt ?? `${doc.album} 커버`} /> : <div className="ph">{doc.title.slice(0, 2)}</div>}
              </div>
              <div className="album-copy">
                <div className="reader-kicker">Music · {doc.id}</div>
                <h1>{doc.title}</h1>
                <div className="sub">
                  {doc.album} · {doc.track_number ? `${doc.track_number}번 트랙` : '트랙'} · {doc.authors?.[0]?.name ?? 'Hyangdani'} ·{' '}
                  {formatDuration(doc.duration_sec)}
                </div>
                <div className="player">
                  <div className="player-row">
                    <span className="track-pos mono" data-testid="elapsed">
                      {formatDuration(position)}
                    </span>
                    <div className="progress" aria-hidden="true">
                      <i style={{ width: `${doc.duration_sec ? Math.min(100, (position / doc.duration_sec) * 100) : 0}%` }} />
                    </div>
                    <span className="track-pos mono">{formatDuration(doc.duration_sec)}</span>
                  </div>
                  {audio ? (
                    <audio
                      ref={audioRef}
                      className="audio-el"
                      controls
                      preload="none"
                      src={audio}
                      onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
                      onLoadedMetadata={() => setPosition(0)}
                      data-testid="audio-player"
                    >
                      <track kind="captions" />
                    </audio>
                  ) : (
                    <p className="hint">음원 URL이 없습니다. 저장소 자산도 등록되지 않았습니다.</p>
                  )}
                  <div className="tag-row">
                    <span className="pill">SONA 연동</span>
                    {lyrics.length > 0 && <span className="pill soft">LRC {lyrics.length}줄</span>}
                    <Pill status={doc.status} />
                  </div>
                </div>
              </div>
            </div>

            {lyrics.length > 0 ? (
              <div className="lyrics" data-testid="lyrics">
                {lyrics.map((line, index) => (
                  <p key={`${line.time}-${index}`} className={index === active ? 'is-on' : ''}>
                    {line.text}
                  </p>
                ))}
              </div>
            ) : (
              <p className="hint">가사(LRC)가 등록되지 않았습니다.</p>
            )}

            <table className="track-table">
              <thead>
                <tr>
                  <th> </th>
                  <th>Title</th>
                  <th>Artist</th>
                  <th>Length</th>
                </tr>
              </thead>
              <tbody>
                {tracks.map((track, index) => (
                  <tr key={track.id} className={track.id === doc.id ? 'is-playing' : ''}>
                    <td className="n">{String(index + 1).padStart(2, '0')}</td>
                    <td>
                      <Link to={`/music/${track.id}`} className="linkish">
                        {track.title}
                      </Link>
                    </td>
                    <td>Hyangdani</td>
                    <td className="dur">{formatDuration(summaries[track.id]?.duration_sec)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="wt-note" style={{ textAlign: 'left' }}>
              음원 파일은 저장소에 복제하지 않고 SONA 공개 API를 참조합니다. 재생에 실패해도 트랙·앨범 정보는 유지됩니다.
            </p>
          </div>
        </div>

        <aside className="pane pane-right" aria-label="음악 정보">
          <div className="pane-head">Track</div>
          <div className="block">
            <MetaList
              rows={[
                ['ID', <span className="mono" key="id">{doc.id}</span>],
                ['앨범', doc.album ?? '—'],
                ['길이', <span className="mono" key="d">{doc.duration_sec?.toFixed(3)}s</span>],
                ['상태', <Pill key="s" status={doc.status} />],
                ['공개', doc.visibility],
                ['가사', doc.lyrics ? `LRC · ${doc.lyrics.language ?? '—'}` : '—'],
                ['수정', <span className="mono" key="u">{formatDate(doc.updated_at)}</span>],
              ]}
            />
          </div>
          <div className="block">
            <h3>크레딧</h3>
            {(doc.credits ?? []).map((credit) => (
              <div className="asset-row" key={`${credit.name}-${credit.role}`}>
                {credit.name}
                <span className="f">{credit.role}</span>
              </div>
            ))}
          </div>
          <div className="block">
            <h3>외부 연동 (SONA)</h3>
            <div className="asset-row mono" style={{ fontSize: '10.5px' }}>
              /sona/api/v1/tracks/{(doc.external?.track_id ?? '').slice(0, 6)}…
            </div>
            <div className="asset-row">
              workspace<span className="f">{doc.external?.workspace_path ?? '—'}</span>
            </div>
            {doc.external?.player_url && (
              <a className="select" href={doc.external.player_url} target="_blank" rel="noreferrer" style={{ marginTop: 8, justifyContent: 'space-between', width: '100%' }}>
                SONA 플레이어 <span>↗</span>
              </a>
            )}
          </div>
          <div className="block">
            <h3>태그</h3>
            <TagRow tags={doc.tags} />
          </div>
          <div className="block">
            <h3>관련 콘텐츠</h3>
            <RelationBlock relations={detail.relations} backlinks={detail.backlinks} />
          </div>
          <SourceNote path={`content/music/${doc.id}/music.json`} />
        </aside>
      </div>
    </section>
  );
}
