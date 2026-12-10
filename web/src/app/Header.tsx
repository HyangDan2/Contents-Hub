import { useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCatalog } from '../domain/useCatalog';
import { audience } from '../domain/data';
import type { ContentType } from '../domain/types';
import ThemeSwitch from '../components/ThemeSwitch';

export const NAV: { label: string; path: string; type?: ContentType }[] = [
  { label: 'Overview', path: '/' },
  { label: 'Novels', path: '/novels', type: 'novel' },
  { label: 'Characters', path: '/characters', type: 'character' },
  { label: 'Worlds', path: '/worlds', type: 'world' },
  { label: 'Stories', path: '/stories', type: 'story' },
  { label: 'Music', path: '/music', type: 'music' },
  { label: 'Motion', path: '/motion', type: 'motion' },
  { label: 'Production', path: '/production', type: 'production' },
];

const MARK = (
  <span className="mark" aria-hidden="true" />
);

export default function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { catalog } = useCatalog();
  const location = useLocation();
  const path = location.pathname;
  const counts = useMemo(() => catalog?.counts.by_type ?? {}, [catalog]);

  const isCurrent = (target: string) => (target === '/' ? path === '/' : path === target || path.startsWith(`${target}/`));

  return (
    <header className="site-header" data-testid="site-header">
      <Link className="brand" to="/" aria-label="HD2Lab Contents Hub 홈">
        {MARK}
        <span className="brand-name">HD2Lab</span>
        <em>Contents Hub</em>
      </Link>

      <nav className="header-nav" aria-label="콘텐츠 유형">
        {NAV.map((entry) => (
          <Link
            key={entry.path}
            className={`nav-tab${isCurrent(entry.path) ? ' is-current' : ''}`}
            to={entry.path}
            data-testid={`nav-${entry.path === '/' ? 'overview' : entry.path.slice(1)}`}
          >
            {entry.label}
          </Link>
        ))}
      </nav>

      <div className="header-actions">
        {audience === 'internal' && (
          <span className="preview-badge" title="로컬 프리뷰: Private 항목까지 보입니다">
            <span className="pdot" aria-hidden="true" />내부 프리뷰
          </span>
        )}
        <ThemeSwitch />
        <button className="menu-button" type="button" aria-label="메뉴 열기" onClick={onOpenMenu} data-testid="menu-open">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 5.5H17M3 10H17M3 14.5H17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <span className="sr-only" data-testid="counts">
        {Object.entries(counts).map(([type, count]) => `${type}:${count}`).join(' ')}
      </span>
    </header>
  );
}

export function Drawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { catalog } = useCatalog();
  const location = useLocation();
  const counts = useMemo(() => catalog?.counts.by_type ?? {}, [catalog]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <>
      <button className="drawer-scrim" type="button" aria-label="메뉴 닫기" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="콘텐츠 유형 메뉴" data-testid="drawer">
        <div className="drawer-head">
          <b>Contents</b>
          <button className="drawer-close" type="button" aria-label="메뉴 닫기" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <nav className="drawer-nav">
          {NAV.map((entry) => {
            const current = entry.path === '/' ? location.pathname === '/' : location.pathname.startsWith(entry.path);
            return (
              <Link
                key={entry.path}
                className={`drawer-link${current ? ' is-current' : ''}`}
                to={entry.path}
                onClick={onClose}
              >
                {entry.label}
                {entry.type && <span className="count">{counts[entry.type] ?? 0}</span>}
              </Link>
            );
          })}
          <div className="drawer-sep" />
          <a className="drawer-link" href="https://hyangdan2.github.io/" target="_blank" rel="noreferrer">
            HD2Lab ↗
          </a>
        </nav>
      </aside>
    </>
  );
}

export function TabBar() {
  const location = useLocation();
  const items = [
    { label: 'Library', path: '/', d: 'M2.4 2.4h6.4v6.4H2.4zM11.2 2.4h6.4v6.4h-6.4zM2.4 11.2h6.4v6.4H2.4zM11.2 11.2h6.4v6.4h-6.4z' },
    { label: 'Novels', path: '/novels', d: 'M3.2 3.6h5.2a2 2 0 0 1 2 2v10.8H5.2a2 2 0 0 1-2-2ZM16.8 3.6h-3.2a2 2 0 0 0-2 2v10.8h3.2a2 2 0 0 0 2-2Z' },
    { label: 'Stories', path: '/stories', d: 'M2.6 4h14.8v12H2.6zM5.4 7.4h9.2M5.4 10.4h9.2' },
    { label: 'Music', path: '/music', d: 'M7.4 14.6V5.4l8-1.6v9.2' },
    { label: 'Motion', path: '/motion', d: 'M2.6 4.4h14.8v11.2H2.6zM8.4 7.6 13 10l-4.6 2.4Z' },
  ];
  return (
    <nav className="tabbar" aria-label="모바일 메뉴">
      {items.map((item) => {
        const current = item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path);
        return (
          <Link key={item.path} className={current ? 'is-current' : ''} to={item.path}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d={item.d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
