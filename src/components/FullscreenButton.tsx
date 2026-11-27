import { useCallback, useEffect, useState } from 'react';

type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };

function isFs(): boolean {
  const d = document as FsDoc;
  return !!(document.fullscreenElement || d.webkitFullscreenElement);
}

export function toggleFullscreen(): void {
  const d = document as FsDoc;
  if (isFs()) {
    void (document.exitFullscreen?.() ?? d.webkitExitFullscreen?.());
  } else {
    const el = document.documentElement as FsEl;
    void (el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.());
  }
}

export default function FullscreenButton() {
  const [full, setFull] = useState(isFs());

  const sync = useCallback(() => setFull(isFs()), []);

  useEffect(() => {
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return;
      if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
      window.removeEventListener('keydown', onKey);
    };
  }, [sync]);

  return (
    <button className="mute fs-btn" onClick={toggleFullscreen} aria-label="Volledig scherm aan of uit" title="Volledig scherm (F)">
      {full ? '🗗' : '⛶'}
    </button>
  );
}
