import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import type { Layout, TextFmt } from './config';

interface Ctx {
  editing: boolean;
  /** Voorbeeld in de bewerk-modus: het onderdeel staat stil (geen timers, geen berichten naar telefoons). */
  preview: boolean;
  /** Welk scherm wordt bewerkt (cue | play | gift): posities gelden per scherm. */
  scope: string;
  actId: string;
  edit: (actId: string, patch: Record<string, unknown>) => void;
  getLayout: (actId: string, id: string) => Layout;
  getFmt: (actId: string, key: string) => TextFmt;
  setFmt: (actId: string, key: string, patch: TextFmt | null) => void;
  focus: { actId: string; key: string } | null;
  setFocus: (f: { actId: string; key: string } | null) => void;
  setLayout: (actId: string, id: string, l: Layout) => void;
}
export const EditCtx = createContext<Ctx>({ editing: false, preview: false, scope: 'play', actId: '', edit: () => undefined, getLayout: () => ({}), getFmt: () => ({}), setFmt: () => undefined, focus: null, setFocus: () => undefined, setLayout: () => undefined });

/** Tekstblok met opmaak (uitlijning, vet, cursief, grootte, kleur); in de bewerk-modus direct te typen. */
export function Editable({ actId, field, value, className, prefix, suffix }: { actId: string; field: string; value: string; className?: string; prefix?: string; suffix?: string }) {
  const { editing, edit, scope, getFmt, setFocus } = useContext(EditCtx);
  const key = `${scope}.${field}`;
  const f = getFmt(actId, key);
  const style: CSSProperties = {
    textAlign: f.align,
    fontWeight: f.bold === undefined ? undefined : f.bold ? 900 : 400,
    fontStyle: f.italic === undefined ? undefined : f.italic ? 'italic' : 'normal',
    textDecoration: f.underline ? 'underline' : undefined,
    fontSize: f.size ? `${Math.round(f.size * 100)}%` : undefined,
    color: f.color,
  };
  if (!editing)
    return (
      <div className={`fmt-block ${className ?? ''}`} style={style}>
        {prefix}
        {value}
        {suffix}
      </div>
    );
  return (
    <div className={`fmt-block ${className ?? ''}`} style={style} onFocus={() => setFocus({ actId, key })}>
      {prefix}
      <span
        className="editable"
        contentEditable
        suppressContentEditableWarning
        spellCheck={false}
        onKeyDown={(e: KeyboardEvent) => e.stopPropagation()}
        onBlur={(e) => {
          const t = (e.currentTarget.textContent ?? '').trim();
          if (t && t !== value) edit(actId, { [field]: t });
          setFocus(null);
        }}
      >
        {value}
      </span>
      {suffix}
    </div>
  );
}

type Mode = 'move' | 'scale' | 'width';

/**
 * Element dat in de bewerk-modus versleept (✥), vergroot/verkleind (◢) en breder/smaller (↔) kan.
 * De positie wordt per pagina bewaard in config/show.json en geldt ook tijdens de show.
 */
export function Movable({ id, className, style, baseTransform, children }: { id: string; className?: string; style?: CSSProperties; /** Vaste transform van het element zelf (bv. centreren) die vóór de verschuiving komt. */ baseTransform?: string; children: ReactNode }) {
  const { editing, scope, actId, getLayout, setLayout } = useContext(EditCtx);
  const key = `${scope}.${id}`;
  const saved = getLayout(actId, key);
  const [live, setLive] = useState<Layout | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const cur = live ?? saved;
  const liveRef = useRef<Layout | null>(null);
  liveRef.current = live;
  const anchorLeft = useRef<number | null>(null); // linkerrand (schermpx) die tijdens ↔ op zijn plek moet blijven
  const kRef = useRef(1);
  const skip = useRef(false); // na een correctie niet nogmaals corrigeren (voorkomt een oneindige lus)

  // ↔ : de linkerrand blijft staan, ook als het element rechts of in het midden verankerd is
  useLayoutEffect(() => {
    const el = ref.current;
    if (anchorLeft.current === null || !el || !live) return;
    if (skip.current) {
      skip.current = false;
      return;
    }
    const delta = (anchorLeft.current - el.getBoundingClientRect().left) / kRef.current;
    if (Math.abs(delta) >= 1) {
      skip.current = true;
      setLive({ ...live, x: Math.round((live.x ?? 0) + delta) });
    }
  }, [live]);

  const css: CSSProperties = { ...style };
  const x = cur.x ?? 0;
  const y = cur.y ?? 0;
  const sc = cur.s ?? 1;
  if (x || y || sc !== 1) css.transform = `${baseTransform ? `${baseTransform} ` : ''}translate(${x}px, ${y}px) scale(${sc})`;
  else if (baseTransform) css.transform = baseTransform;
  const hidden = !!cur.hidden;
  if (hidden) css.opacity = 0.3;
  if (cur.w) css.width = cur.w;

  const start = (mode: Mode) => (e: PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    // schermpixels -> 1920x1080-pixels (stage-schaal en bewerk-schaal)
    const k = parent.getBoundingClientRect().width / (parent.offsetWidth || 1) || 1;
    kRef.current = k;
    anchorLeft.current = mode === 'width' ? el.getBoundingClientRect().left : null;
    skip.current = false;
    const sx = e.clientX;
    const sy = e.clientY;
    const base: Layout = { ...saved };
    const w0 = el.offsetWidth;
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    let last: Layout = base;
    const move = (ev: globalThis.PointerEvent) => {
      const dx = (ev.clientX - sx) / k;
      const dy = (ev.clientY - sy) / k;
      if (mode === 'move') last = { ...base, x: Math.round((base.x ?? 0) + dx), y: Math.round((base.y ?? 0) + dy) };
      else if (mode === 'scale') last = { ...base, s: Math.max(0.3, Math.min(3, Math.round(((base.s ?? 1) + (dx + dy) / 700) * 100) / 100)) };
      else last = { ...base, w: Math.max(120, Math.round((base.w ?? w0) + dx / (base.s ?? 1))) };
      setLive(last);
    };
    const up = () => {
      target.removeEventListener('pointermove', move as EventListener);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
      anchorLeft.current = null;
      setLayout(actId, key, liveRef.current ?? last);
      setLive(null);
    };
    target.addEventListener('pointermove', move as EventListener);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  };

  if (hidden && !editing) return null;
  return (
    <div ref={ref} className={`${className ?? ''} mv ${editing ? 'mv-edit' : ''}`} style={css}>
      {children}
      {editing && (
        <>
          <span
            className={`mv-handle mv-del ${hidden ? 'mv-restore' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setLayout(actId, key, { ...saved, hidden: hidden ? undefined : true });
            }}
            title={hidden ? 'Terugzetten' : 'Verwijderen'}
          >
            {hidden ? '↩' : '✕'}
          </span>
          <span className="mv-handle mv-move" onPointerDown={start('move')} title="Verslepen">✥</span>
          <span className="mv-handle mv-scale" onPointerDown={start('scale')} title="Groter / kleiner">◢</span>
          <span className="mv-handle mv-width" onPointerDown={start('width')} title="Breder / smaller">↔</span>
        </>
      )}
    </div>
  );
}
