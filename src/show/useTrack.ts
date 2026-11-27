import { useEffect, useState } from 'react';
import { findPreview, type Preview } from './itunes';

/** Zoekt het nummer op via iTunes; valt terug op een eigen mp3 als er niets gevonden wordt. */
export function useTrack(term: string, wantTitle = '', fallback?: string): { loading: boolean; preview: Preview | null; src: string | null } {
  const [st, setSt] = useState<{ loading: boolean; preview: Preview | null }>({ loading: !!term, preview: null });
  useEffect(() => {
    let alive = true;
    if (!term) {
      setSt({ loading: false, preview: null });
      return;
    }
    setSt({ loading: true, preview: null });
    void findPreview(term, wantTitle).then((p) => alive && setSt({ loading: false, preview: p }));
    return () => {
      alive = false;
    };
  }, [term, wantTitle]);
  return { ...st, src: st.preview?.previewUrl ?? (st.loading ? null : fallback ?? null) };
}
