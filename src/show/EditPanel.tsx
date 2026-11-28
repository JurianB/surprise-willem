import { useState } from 'react';
import type { Act } from './plan';
import { PIETEN, DEFAULT_FLOW, type Flow } from './plan';

interface Props {
  act: Act;
  ver: number;
  testing: boolean;
  onEdit: (patch: Record<string, unknown>) => void;
  onReset: () => void;
  onResetLayout: () => void;
  flow: Partial<Flow>;
  onGlobalFlow: (f: Partial<Flow>) => void;
  view: 'cue' | 'play' | 'gift';
  onView: (v: 'cue' | 'play' | 'gift') => void;
  saveState: 'saving' | 'ok' | 'err' | 'idle';
  server: boolean;
  onTest: () => void;
  onClose: () => void;
  onDelete: () => void;
  canDelete: boolean;
  removed: Array<{ id: string; title: string }>;
  onRestore: (id: string) => void;
}

/** Instellingen over hoe de show naar de volgende pagina gaat; `inherit` = per pagina met (globaal) als keuze. */
function FlowEditor({ value, onChange, inherit, k }: { value: Partial<Flow>; onChange: (f: Partial<Flow>) => void; inherit: boolean; k: string }) {
  const set = <K extends keyof Flow>(key: K, v: Flow[K] | '') => {
    const n: Partial<Flow> = { ...value };
    if (v === '') delete n[key];
    else n[key] = v as Flow[K];
    onChange(n);
  };
  const sel = (label: string, key: 'cue' | 'result' | 'gift', opts: Array<[string, string]>) => (
    <label className="ep-fld">
      <span>{label}</span>
      <select key={k + key} value={value[key] ?? (inherit ? '' : DEFAULT_FLOW[key])} onChange={(e) => set(key, e.target.value as Flow[typeof key] | '')}>
        {inherit && <option value="">(globaal)</option>}
        {opts.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
  const secs = (label: string, key: 'cueSeconds' | 'giftSeconds') => (
    <label className="ep-fld">
      <span>{label}</span>
      <input key={k + key} type="number" min={1} defaultValue={value[key] ?? (inherit ? '' : DEFAULT_FLOW[key])} placeholder={inherit ? 'globaal' : ''} onBlur={(e) => set(key, e.target.value === '' ? '' : Math.max(1, parseInt(e.target.value, 10) || 1))} />
    </label>
  );
  return (
    <>
      {sel('Na het voorlezen', 'cue', [['hand', 'Handmatig (spatie / knop)'], ['auto', 'Automatisch na X seconden']])}
      {secs('…aantal seconden', 'cueSeconds')}
      {sel('Na het onderdeel (resultaat)', 'result', [['auto', 'Automatisch door'], ['hand', 'Wachten op "Verder"']])}
      {sel('Na het cadeau-moment', 'gift', [['hand', 'Handmatig (spatie / knop)'], ['auto', 'Automatisch na X seconden']])}
      {secs('…aantal seconden', 'giftSeconds')}
    </>
  );
}
const lines = (v: string): string[] => v.split('\n').map((x) => x.trim()).filter(Boolean);
const csv = (v: string): string[] => v.split(',').map((x) => x.trim()).filter(Boolean);

/** Zijpaneel: alle instellingen en teksten van het huidige onderdeel. */
export default function EditPanel({ act, ver, testing, onEdit, onReset, onResetLayout, flow, onGlobalFlow, view, onView, saveState, server, onTest, onClose, onDelete, canDelete, removed, onRestore }: Props) {
  const k = `${act.id}-${ver}`;
  const [confirmDel, setConfirmDel] = useState(false);
  const text = (label: string, field: string, value: string, area = false) => (
    <label className="ep-fld" key={field}>
      <span>{label}</span>
      {area ? (
        <textarea key={k} defaultValue={value} rows={3} onBlur={(e) => onEdit({ [field]: e.target.value })} />
      ) : (
        <input key={k} defaultValue={value} onBlur={(e) => onEdit({ [field]: e.target.value })} />
      )}
    </label>
  );
  const num = (label: string, field: string, value: number, step = 1) => (
    <label className="ep-fld" key={field}>
      <span>{label}</span>
      <input key={k} type="number" step={step} defaultValue={value} onBlur={(e) => !Number.isNaN(parseFloat(e.target.value)) && onEdit({ [field]: parseFloat(e.target.value) })} />
    </label>
  );
  const list = (label: string, field: string, value: string[]) => (
    <label className="ep-fld" key={field}>
      <span>{label} (één per regel)</span>
      <textarea key={k} defaultValue={value.join('\n')} rows={Math.max(3, value.length + 1)} onBlur={(e) => onEdit({ [field]: lines(e.target.value) })} />
    </label>
  );

  return (
    <div className="edit-panel" onKeyDown={(e) => e.stopPropagation()}>
      <div className="ep-head">
        <b>✏️ Bewerken: {act.nr}. {act.title}</b>
        <button onClick={onClose}>✕ Klaar</button>
      </div>
      <div className="ep-tabs">
        {!act.skipCue && <button className={view === 'cue' ? 'on' : ''} onClick={() => onView('cue')}>📜 Voorlezen</button>}
        {act.kind !== 'poem' && <button className={view === 'play' ? 'on' : ''} onClick={() => onView('play')}>🎬 Onderdeel</button>}
        {act.gift && <button className={view === 'gift' ? 'on' : ''} onClick={() => onView('gift')}>🎁 Cadeau</button>}
      </div>
      <div className="ep-actions">
        {act.kind !== 'poem' && <button onClick={onTest}>{testing ? '↻ Opnieuw testen' : '▶ Test dit onderdeel'}</button>}
        <button onClick={onReset}>↺ Teksten terug</button>
        <button onClick={onResetLayout}>↺ Posities terug</button>
        {canDelete &&
          (confirmDel ? (
            <button
              className="ep-danger"
              onClick={() => {
                setConfirmDel(false);
                onDelete();
              }}
              onBlur={() => setConfirmDel(false)}
            >
              ⚠️ Zeker weten? Verwijder
            </button>
          ) : (
            <button className="ep-danger" onClick={() => setConfirmDel(true)}>🗑 Verwijder pagina</button>
          ))}
      </div>
      {removed.length > 0 && (
        <details className="ep-flow">
          <summary>♻️ Verwijderde pagina’s ({removed.length})</summary>
          {removed.map((r) => (
            <div key={r.id} className="ep-restore">
              <span>{r.title}</span>
              <button onClick={() => onRestore(r.id)}>↩ Terugzetten</button>
            </div>
          ))}
        </details>
      )}
      <p className={`ep-save ${saveState}`}>
        {!server
          ? '⚠️ Config-server niet bereikbaar: wijzigingen worden NIET opgeslagen (draai npm run dev)'
          : saveState === 'saving'
            ? '💾 Opslaan…'
            : saveState === 'err'
              ? '⚠️ Opslaan mislukt (alleen vanaf de laptop zelf)'
              : '💾 Opgeslagen in config/show.json'}
      </p>
      <p className="ep-hint">Klik op titel of voorleesregel om te typen. Sleep elementen met ✥, schaal met ◢ en maak breder of smaller met ↔. Alles wordt automatisch opgeslagen in het project (config/show.json).</p>

      <details className="ep-flow">
        <summary>➡️ Doorgaan naar de volgende pagina</summary>
        <b className="ep-sub">Deze pagina</b>
        <FlowEditor value={act.flow ?? {}} onChange={(f) => onEdit({ flow: f })} inherit k={k} />
        <b className="ep-sub">Voor alle pagina’s (standaard)</b>
        <FlowEditor value={flow} onChange={onGlobalFlow} inherit={false} k={k} />
      </details>

      {text('Titel', 'title', act.title)}
      {text('Emoji', 'emoji', act.emoji)}
      {!['poem', 'qr', 'anim'].includes(act.kind) && num('Duur (seconden)', 'seconds', act.seconds)}
      {['quiz', 'vote', 'song'].includes(act.kind) && num('Antwoorden tonen na (seconden)', 'optDelay', act.optDelay ?? 7)}
      {act.kind === 'poem' && text('Kop (leeg = “Lees gedicht N voor”)', 'heading', act.heading ?? '')}
      {act.kind === 'poem' && text('Hint onder de kop', 'hint', act.hint ?? '')}
      {text('Voorleesregel (papier)', 'cue', act.cue, true)}
      {text('Wat de Piet zegt', 'line', act.line, true)}
      <label className="ep-fld">
        <span>Piet</span>
        <select key={k} defaultValue={Object.keys(PIETEN).find((p) => PIETEN[p as keyof typeof PIETEN].naam === act.piet.naam) ?? 'belasting'} onChange={(e) => onEdit({ piet: PIETEN[e.target.value as keyof typeof PIETEN] })}>
          {Object.entries(PIETEN).map(([id, p]) => (
            <option key={id} value={id}>
              {p.naam}
            </option>
          ))}
        </select>
      </label>
      <label className="ep-fld">
        <span>Cadeau (naam; leeg = geen cadeau-moment)</span>
        <input key={k} defaultValue={act.gift?.naam ?? ''} onBlur={(e) => onEdit({ gift: e.target.value.trim() ? { ...act.gift, naam: e.target.value.trim(), emoji: act.gift?.emoji ?? '🎁' } : null })} />
      </label>
      {act.gift && (
        <label className="ep-fld">
          <span>Cadeau-emoji</span>
          <input key={k} defaultValue={act.gift.emoji} onBlur={(e) => onEdit({ gift: { ...act.gift, naam: act.gift?.naam ?? '', emoji: e.target.value } })} />
        </label>
      )}

      {(act.kind === 'vote' || act.kind === 'quiz') && (
        <>
          {act.kind === 'quiz' && text('Korte introductie (leeg = geen)', 'intro', act.intro ?? '', true)}
          {text('Vraag', 'question', act.question, true)}
          {list('Antwoorden', 'options', act.options)}
        </>
      )}
      {act.kind === 'quiz' && (
        <>
          <label className="ep-fld">
            <span>Juiste antwoord (nummer, begint bij 1)</span>
            <input key={k} type="number" min={1} max={act.options.length} defaultValue={act.correct + 1} onBlur={(e) => !Number.isNaN(parseInt(e.target.value, 10)) && onEdit({ correct: Math.max(0, Math.min(act.options.length - 1, parseInt(e.target.value, 10) - 1)) })} />
          </label>
          {text('Uitleg na het antwoord', 'explain', act.explain, true)}
        </>
      )}
      {act.kind === 'vote' && text('Uitkomst-tekst', 'reveal', act.reveal, true)}
      {act.kind === 'tap' && (
        <>
          {text('Opdracht', 'prompt', act.prompt)}
          {text('Muziek: iTunes-zoekterm (leeg = geen)', 'song', act.song ?? '')}
          {text('Eigen mp3 (gaat voor iTunes), bv. ./audio/schuren.mp3', 'audio', act.audio ?? '')}
          <label className="ep-fld">
            <span>Teams (komma’s)</span>
            <input key={k} defaultValue={act.teams.join(', ')} onBlur={(e) => onEdit({ teams: csv(e.target.value) })} />
          </label>
          <label className="ep-fld">
            <span>Handicap per team (komma’s, 1 = geen)</span>
            <input key={k} defaultValue={(act.handicap ?? []).join(', ')} onBlur={(e) => onEdit({ handicap: csv(e.target.value).map(Number).filter((n) => !Number.isNaN(n)) })} />
          </label>
        </>
      )}
      {act.kind === 'squash' && (
        <>
          {text('Opdracht', 'prompt', act.prompt)}
          {num('Max. spinnen tegelijk (anders verlies)', 'maxSpiders', act.maxSpiders)}
        </>
      )}
      {act.kind === 'text' && (
        <>
          {text('Opdracht', 'prompt', act.prompt)}
          {num('Regels per persoon', 'maxLines', act.maxLines)}
          {list('Voorbeelden (wisselen om de paar seconden)', 'examples', act.examples ?? [])}
        </>
      )}
      {act.kind === 'qr' && (
        <>
          {text('Kop (woonkamer doet mee)', 'who', act.who)}
          {text('Stap 1', 'step1', act.step1)}
          {text('Stap 2', 'step2', act.step2)}
          {text('Stap 3', 'step3', act.step3)}
          {text('Tekst boven de QR', 'scan', act.scan)}
          {text('Tekst op de knop', 'button', act.button)}
        </>
      )}
      {act.kind === 'wanted' && (
        <>
          {text('Inleiding (boven de vraag)', 'intro', act.intro, true)}
          {text('Vraag', 'question', act.question, true)}
          {num('Antwoorden per persoon', 'maxLines', act.maxLines)}
          {text('Het antwoord (onthulling)', 'reveal', act.reveal)}
        </>
      )}
      {act.kind === 'anim' && (
        <label className="ep-fld">
          <span>Animatie</span>
          <select key={k} defaultValue={act.variant} onChange={(e) => onEdit({ variant: e.target.value })}>
            <option value="ghost">👻 Spooktocht</option>
            <option value="socks">🧦 Happy Socks in het ziekenhuis</option>
          </select>
        </label>
      )}
      {act.kind === 'song' && (
        <>
          {text('iTunes-zoekterm (titel + artiest)', 'query', act.query)}
          {text('Titel (juiste antwoord)', 'title', act.title)}
          {text('Artiest (juiste antwoord)', 'artist', act.artist)}
          {list('Titel-opties', 'titleOptions', act.titleOptions)}
          <label className="ep-fld">
            <span>Juiste titel (nummer, begint bij 1)</span>
            <input key={k} type="number" min={1} max={act.titleOptions.length} defaultValue={act.titleCorrect + 1} onBlur={(e) => !Number.isNaN(parseInt(e.target.value, 10)) && onEdit({ titleCorrect: Math.max(0, Math.min(act.titleOptions.length - 1, parseInt(e.target.value, 10) - 1)) })} />
          </label>
          {list('Artiest-opties', 'artistOptions', act.artistOptions)}
          <label className="ep-fld">
            <span>Juiste artiest (nummer, begint bij 1)</span>
            <input key={k} type="number" min={1} max={act.artistOptions.length} defaultValue={act.artistCorrect + 1} onBlur={(e) => !Number.isNaN(parseInt(e.target.value, 10)) && onEdit({ artistCorrect: Math.max(0, Math.min(act.artistOptions.length - 1, parseInt(e.target.value, 10) - 1)) })} />
          </label>
          {text('Eigen mp3 als iTunes niets vindt', 'audio', act.audio ?? '')}
        </>
      )}
      {act.kind === 'handel' && (
        <>
          {num('Verkooppraatje (seconden)', 'pitchSeconds', act.pitchSeconds ?? 30)}
          {list('Uitleg-scherm (stappen)', 'intro', act.intro ?? [])}
        </>
      )}
    </div>
  );
}
