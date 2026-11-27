import { useContext } from 'react';
import { EditCtx } from './EditContext';
import type { TextFmt } from './config';

const COLORS = ['#ffffff', '#ffd23f', '#ff6b35', '#e63946', '#4cc9f0', '#7be07b', '#2b2b2b'];

/** Zwevende opmaakbalk: verschijnt zodra je in de bewerk-modus in een tekstblok klikt. */
export default function FormatBar() {
  const { focus, getFmt, setFmt } = useContext(EditCtx);
  if (!focus) return null;
  const f = getFmt(focus.actId, focus.key);
  const apply = (p: TextFmt) => setFmt(focus.actId, focus.key, p);
  // vet/cursief/onderstreept: kijk naar wat het blok nu echt is (ook de standaard-opmaak van de pagina)
  const block = (document.activeElement as HTMLElement | null)?.closest('.fmt-block') as HTMLElement | null;
  const cs = block ? getComputedStyle(block) : null;
  const isBold = f.bold ?? (cs ? parseInt(cs.fontWeight, 10) >= 600 : false);
  const isItalic = f.italic ?? (cs ? cs.fontStyle === 'italic' : false);
  const size = f.size ?? 1;

  return (
    <div className="fmt-bar" onMouseDown={(e) => e.preventDefault()}>
      {(['left', 'center', 'right'] as const).map((a) => (
        <button key={a} className={f.align === a ? 'on' : ''} onClick={() => apply({ align: a })} title={`Uitlijnen: ${a}`}>
          {a === 'left' ? '⬅' : a === 'center' ? '⬌' : '➡'}
        </button>
      ))}
      <span className="fmt-sep" />
      <button className={isBold ? 'on' : ''} onClick={() => apply({ bold: !isBold })} title="Vet"><b>B</b></button>
      <button className={isItalic ? 'on' : ''} onClick={() => apply({ italic: !isItalic })} title="Cursief"><i>I</i></button>
      <button className={f.underline ? 'on' : ''} onClick={() => apply({ underline: !f.underline })} title="Onderstreept"><u>U</u></button>
      <span className="fmt-sep" />
      <button onClick={() => apply({ size: Math.max(0.4, Math.round((size - 0.1) * 10) / 10) })} title="Kleiner">A−</button>
      <span className="fmt-size">{Math.round(size * 100)}%</span>
      <button onClick={() => apply({ size: Math.min(3, Math.round((size + 0.1) * 10) / 10) })} title="Groter">A+</button>
      <span className="fmt-sep" />
      {COLORS.map((c) => (
        <button key={c} className={`fmt-color ${f.color === c ? 'on' : ''}`} style={{ background: c }} onClick={() => apply({ color: c })} title={c} />
      ))}
      <span className="fmt-sep" />
      <button onClick={() => setFmt(focus.actId, focus.key, null)} title="Opmaak wissen">↺</button>
    </div>
  );
}
