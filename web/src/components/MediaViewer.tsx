import { useEffect, useRef, useState } from 'react';

export interface ViewerImage {
  src: string;
  alt: string;
  caption?: string;
}

/** Fullscreen image viewer: zoom, gallery step, keyboard and touch navigation. */
export default function MediaViewer({
  images,
  index,
  onIndexChange,
  onClose,
}: {
  images: ViewerImage[];
  index: number;
  onIndexChange: (next: number) => void;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(1);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const touchStart = useRef<number | null>(null);
  const current = images[index];

  useEffect(() => {
    setZoom(1);
  }, [index]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') onIndexChange((index + 1) % images.length);
      if (event.key === 'ArrowLeft') onIndexChange((index - 1 + images.length) % images.length);
      if (event.key === '+' || event.key === '=') setZoom((z) => Math.min(4, z + 0.25));
      if (event.key === '-') setZoom((z) => Math.max(0.5, z - 0.25));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, images.length, onClose, onIndexChange]);

  if (!current) return null;

  const fullscreen = () => {
    const node = stageRef.current?.closest('.viewer') as HTMLElement | null;
    if (!node) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void node.requestFullscreen?.().catch(() => undefined);
  };

  return (
    <div
      className="viewer"
      role="dialog"
      aria-modal="true"
      aria-label={current.alt}
      data-testid="media-viewer"
      onTouchStart={(event) => {
        touchStart.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStart.current;
        if (Math.abs(delta) > 48) {
          onIndexChange(delta > 0 ? (index - 1 + images.length) % images.length : (index + 1) % images.length);
        }
        touchStart.current = null;
      }}
    >
      <div className="viewer-head">
        <b>{current.alt}</b>
        <span className="spacer" />
        <button className="viewer-btn" type="button" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} aria-label="축소">
          A−
        </button>
        <span className="viewer-btn" aria-live="polite" style={{ display: 'grid', placeItems: 'center' }}>
          {Math.round(zoom * 100)}%
        </span>
        <button className="viewer-btn" type="button" onClick={() => setZoom((z) => Math.min(4, z + 0.25))} aria-label="확대">
          A+
        </button>
        <button className="viewer-btn" type="button" onClick={fullscreen} aria-label="전체 화면">
          ⤢
        </button>
        <button className="viewer-btn" type="button" onClick={onClose} data-testid="viewer-close" aria-label="닫기">
          ✕
        </button>
      </div>
      <div className="viewer-stage" ref={stageRef}>
        <img
          src={current.src}
          alt={current.alt}
          style={{ transform: `scale(${zoom})`, cursor: zoom > 1 ? 'grab' : 'zoom-in' }}
          onClick={() => setZoom((z) => (z >= 2 ? 1 : Math.min(4, z + 0.5)))}
        />
      </div>
      <div className="viewer-foot">
        <span>
          {index + 1} / {images.length}
        </span>
        <span>{current.caption ?? ''}</span>
        <span style={{ marginLeft: 'auto' }}>← → 이동 · ± 확대 · Esc 닫기</span>
      </div>
    </div>
  );
}
