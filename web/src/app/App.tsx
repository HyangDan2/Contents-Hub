import { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Header, { Drawer, TabBar } from './Header';
import LibraryView from '../workspaces/LibraryView';
import NovelView from '../workspaces/NovelView';
import CharacterView from '../workspaces/CharacterView';
import WorldView from '../workspaces/WorldView';
import StoryView from '../workspaces/StoryView';
import MusicView from '../workspaces/MusicView';
import MotionView from '../workspaces/MotionView';
import ProductionView from '../workspaces/ProductionView';
import EmptyState from '../components/EmptyState';
import { audience } from '../domain/data';

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    const main = document.querySelector('.app-main');
    if (main) main.scrollTop = 0;
  }, [location.pathname, location.search]);

  useEffect(() => {
    document.body.dataset.audience = audience;
  }, []);

  return (
    <div className="app app-shell">
      <Header onOpenMenu={() => setMenuOpen(true)} />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<LibraryView />} />
          <Route path="/library" element={<LibraryView />} />
          <Route path="/novels" element={<LibraryView type="novel" title="Novels" />} />
          <Route path="/characters" element={<LibraryView type="character" title="Characters" />} />
          <Route path="/worlds" element={<LibraryView type="world" title="Worlds" />} />
          <Route path="/stories" element={<LibraryView type="story" title="Stories" />} />
          <Route path="/music" element={<LibraryView type="music" title="Music" />} />
          <Route path="/motion" element={<LibraryView type="motion" title="Motion" />} />
          <Route path="/production" element={<ProductionView />} />
          <Route path="/production/:id" element={<ProductionView />} />
          <Route path="/novels/:id" element={<NovelView />} />
          <Route path="/characters/:id" element={<CharacterView />} />
          <Route path="/worlds/:id" element={<WorldView />} />
          <Route path="/stories/:id" element={<StoryView />} />
          <Route path="/music/:id" element={<MusicView />} />
          <Route path="/motion/:id" element={<MotionView />} />
          <Route
            path="*"
            element={
              <div style={{ display: 'grid', placeItems: 'center', height: '100%' }}>
                <EmptyState glyph="404" title="페이지를 찾을 수 없습니다" testId="route-404">
                  주소를 확인하거나 Library로 돌아가세요.
                </EmptyState>
              </div>
            }
          />
        </Routes>
      </main>
      <TabBar />
      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} />
      <footer className="sr-only">© 2026 HD²Lab · Beyond Dimensions</footer>
    </div>
  );
}
