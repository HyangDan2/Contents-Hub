import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCatalog } from '../domain/useCatalog';
import { docOf, loadDetail } from '../domain/data';
import type { Detail } from '../domain/types';
import { formatDate } from '../domain/format';
import EmptyState from '../components/EmptyState';
import { MetaList, Pill, RelationBlock, TagRow, MobileCrumbs } from '../components/DetailBits';
import { Loading } from './NovelView';

const RESULT_CLASS: Record<string, string> = {
  pass: 'pill',
  fail: 'pill warn',
  hold: 'pill warn',
  pending: 'pill soft',
  'not-run': 'pill soft',
};

export default function ProductionView() {
  const { id } = useParams();
  const { catalog, status } = useCatalog();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const records = useMemo(() => (catalog ? catalog.items.filter((entry) => entry.type === 'production') : []), [catalog]);
  const item = useMemo(() => {
    if (!id) return records[0];
    return records.find((entry) => entry.id === id) ?? records.find((entry) => entry.slug === id);
  }, [records, id]);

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
  if (records.length === 0) {
    return (
      <EmptyState glyph="◫" title="제작 기록이 이 빌드에 없습니다" testId="production-empty">
        Production 문서(워크오더·프롬프트·QA·릴리스)는 <code>production/</code>에 있고 공개 배포에는 절대 포함하지 않습니다(P-6).
        전체 기록은 저장소를 clone한 로컬 프리뷰에서 볼 수 있습니다.
      </EmptyState>
    );
  }
  if (error) return <EmptyState title="제작 기록을 불러오지 못했습니다">{error}</EmptyState>;
  if (!detail || !docOf(detail)) return <Loading />;

  const doc = docOf(detail)!;
  const kv = [
    ['ID', <span className="mono" key="id">{doc.id}</span>],
    ['문서', doc.doc_type ?? '—'],
    ['단계', doc.phase ?? '—'],
    ['결과', <span className={RESULT_CLASS[doc.result ?? 'pending'] ?? 'pill soft'} key="r">{doc.result ?? 'pending'}</span>],
    ['게이트', doc.gate ?? '—'],
    ['프로젝트', detail.project ? <Link className="linkish" to={`/library?project=${detail.project.id}`} key="p">{detail.project.title}</Link> : '—'],
    ['상태', <Pill key="s" status={doc.status} />],
    ['공개', doc.visibility],
    ['수정', <span className="mono" key="u">{formatDate(doc.updated_at)}</span>],
  ] as [string, React.ReactNode][];

  return (
    <section className="view view-production" aria-label="Production" data-testid="production-view">
      <div className="prod-wrap">
        <aside className="prod-list" aria-label="제작 기록">
          <div className="pane-head">
            Production <b>{records.length}</b>
          </div>
          {records.map((record) => (
            <Link className={`list-item${record.id === doc.id ? ' is-current' : ''}`} to={`/production/${record.id}`} key={record.id}>
              <span className="no">{record.id.split('-')[1]?.slice(0, 2).toUpperCase() ?? '--'}</span>
              <span>
                <strong>{record.title}</strong>
                <small>{record.status}</small>
              </span>
            </Link>
          ))}
        </aside>

        <div className="prod-body">
          <MobileCrumbs to="/production" label="Production" title={doc.title} />
          <select
            className="select mobile-only"
            aria-label="제작 기록 선택"
            value={doc.id}
            onChange={(event) => {
              window.location.hash = `#/production/${event.target.value}`;
            }}
          >
            {records.map((record) => (
              <option key={record.id} value={record.id}>
                {record.title}
              </option>
            ))}
          </select>

          <div>
            <div className="reader-kicker">Production · {doc.doc_type} · {doc.phase}</div>
            <h1 style={{ margin: '8px 0 6px', fontSize: 24, letterSpacing: '-0.5px' }}>{doc.title}</h1>
            <p className="hint">{doc.description}</p>
          </div>

          <div className="block" style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-card)', padding: 16 }}>
            <MetaList rows={kv} />
          </div>

          <div>
            <div className="section-row">
              <h2>증빙</h2>
              <span>{(doc.evidence ?? []).length}</span>
            </div>
            <ul className="evidence">
              {(doc.evidence ?? []).length === 0 && <li className="hint">등록된 증빙이 없습니다.</li>}
              {(doc.evidence ?? []).map((entry) => (
                <li key={entry.label}>
                  <b>{entry.label}</b>
                  {entry.path && <code>{entry.path}</code>}
                  {entry.url && (
                    <a className="linkish" href={entry.url} target="_blank" rel="noreferrer">
                      열기 ↗
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="section-row">
              <h2>승인 기록</h2>
              <span>{(doc.approvals ?? []).length}</span>
            </div>
            <ul className="evidence">
              {(doc.approvals ?? []).length === 0 && <li className="hint">아직 승인 기록이 없습니다.</li>}
              {(doc.approvals ?? []).map((approval, index) => (
                <li key={`${approval.by}-${index}`}>
                  <b>{approval.by}</b>
                  <code>
                    {approval.decision} · {approval.at}
                  </code>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="section-row">
              <h2>미검증 (UNVERIFIED)</h2>
              <span>{(doc.unverified ?? []).length}</span>
            </div>
            <ul className="evidence">
              {(doc.unverified ?? []).length === 0 && <li className="hint">미검증 항목이 남아 있지 않습니다.</li>}
              {(doc.unverified ?? []).map((entry) => (
                <li key={entry}>
                  <span className="pill warn">UNVERIFIED</span>
                  <span>{entry}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="section-row">
              <h2>태그</h2>
            </div>
            <TagRow tags={doc.tags} />
          </div>

          <div>
            <div className="section-row">
              <h2>관련 기록</h2>
            </div>
            <RelationBlock relations={detail.relations} backlinks={detail.backlinks} />
          </div>
        </div>
      </div>
    </section>
  );
}
