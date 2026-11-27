import { useState } from 'react';
import { initAudio } from '../sound';
import { PLAN } from '../show/plan';
import { DEFAULT_SETTINGS, sanitize, type LevelCfg, type Settings } from '../settings';

interface Props {
  target: number | null;
  settings: Settings;
  onSaveTarget: (ms: number | null) => void;
  onSaveSettings: (s: Settings) => void;
  onRestart: () => void;
  onGoto: (to: 'lobby' | 'kermis' | 'werkplaats' | 'gift') => void;
  onShowAct: (i: number) => void;
  editMode: boolean;
  onEditMode: () => void;
  onEditExit: () => void;
  onClose: () => void;
}

function toInputValue(ms: number | null): string {
  if (ms === null) return '19:30:00';
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function Field(props: { label: string; value: number; onChange: (n: number) => void; suffix?: string }) {
  return (
    <label className="fld">
      <span>{props.label}</span>
      <span className="fld-in">
        <input type="number" value={props.value} onChange={(e) => props.onChange(Number(e.target.value))} />
        {props.suffix && <em>{props.suffix}</em>}
      </span>
    </label>
  );
}

export default function SettingsMenu({ target, settings, onSaveTarget, onSaveSettings, onRestart, onGoto, onShowAct, editMode, onEditMode, onEditExit, onClose }: Props) {
  const [time, setTime] = useState(toInputValue(target));
  const [timeError, setTimeError] = useState('');
  const [d, setD] = useState<Settings>(settings);
  const [slogans, setSlogans] = useState(settings.slogans.join('\n'));
  const [saved, setSaved] = useState(false);

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => {
    setSaved(false);
    setD((prev) => ({ ...prev, [k]: v }));
  };

  const setLevel = (i: number, patch: Partial<LevelCfg>) => {
    setSaved(false);
    setD((prev) => ({ ...prev, levels: prev.levels.map((l, idx) => (idx === i ? { ...l, ...patch } : l)) }));
  };

  const saveTime = () => {
    initAudio();
    const [h, m, s] = time.split(':').map((x) => Number(x));
    if (Number.isNaN(h) || Number.isNaN(m)) {
      setTimeError('Vul een geldige tijd in.');
      return;
    }
    const dt = new Date();
    dt.setHours(h, m, s || 0, 0);
    if (dt.getTime() <= Date.now()) {
      setTimeError('Deze tijd is vandaag al geweest.');
      return;
    }
    onSaveTarget(dt.getTime());
  };

  const saveGame = () => {
    const next = sanitize({ ...d, slogans: slogans.split('\n') });
    setD(next);
    setSlogans(next.slogans.join('\n'));
    onSaveSettings(next);
    setSaved(true);
  };

  const last = d.levels.length - 1;

  return (
    <div className="settings-backdrop" onClick={onClose}>
      <div className="settings" onClick={(e) => e.stopPropagation()}>
        <div className="settings-top">
          <h2>🔧 Geheim menu</h2>
          <button className="sbtn" onClick={onClose}>Sluiten ✕</button>
        </div>

        <section className="edit-section">
          <h3>✏️ Bewerk-modus</h3>
          <p className="current">Pas teksten en instellingen van de pagina aan, zoals in een dia.</p>
          <div className="row">
            {editMode ? (
              <button className="sbtn primary" onClick={onEditExit}>✔ Bewerk-modus afsluiten</button>
            ) : (
              <>
                <button className="sbtn primary" onClick={onEditMode}>✏️ Bewerk-modus starten</button>
              </>
            )}
          </div>
        </section>

        <section>
          <h3>🎬 Grote opening</h3>
          <div className="row">
            <label className="fld">
              <span>Opening om</span>
              <input type="time" step="1" value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
            <button className="sbtn" onClick={saveTime}>Opslaan</button>
            <button className="sbtn" onClick={() => { initAudio(); onSaveTarget(Date.now() + 45_000); }}>Test (45 sec)</button>
            <button className="sbtn" onClick={() => { initAudio(); onSaveTarget(Date.now() + 5_000); }}>🛠 Dev: test (5 sec)</button>
            <button className="sbtn" onClick={() => onSaveTarget(null)}>Wis &amp; start direct</button>
          </div>
          {timeError && <p className="err">{timeError}</p>}
          <p className="current">Nu ingesteld: {target ? new Date(target).toLocaleTimeString('nl-NL') : 'geen (app start direct)'}</p>
        </section>

        <section>
          <h3>🛠 Dev: direct testen</h3>
          <div className="row">
            <button className="sbtn" onClick={() => { initAudio(); onGoto('lobby'); }}>👥 Lobby (wie doet mee)</button>
            <button className="sbtn" onClick={() => { initAudio(); onShowAct(0); }}>🎭 V2: start de show</button>
            {PLAN.map((a, i) => (
              <button key={a.id} className="sbtn" onClick={() => { initAudio(); onShowAct(i); }}>
                {a.emoji} {a.nr}. {a.title}
              </button>
            ))}
            <button className="sbtn" onClick={() => { initAudio(); onGoto('kermis'); }}>🎪 Kermis-pagina</button>
            <button className="sbtn" onClick={() => { initAudio(); onGoto('werkplaats'); }}>🔨 Werkplaats-pagina</button>
            <button className="sbtn" onClick={() => { initAudio(); onGoto('gift'); }}>🎁 Cadeau-overgang</button>
            <label className="fld">
              <span>Kermis-muziek (eigen mp3 in public/audio/)</span>
              <input
                type="checkbox"
                checked={d.kermisMusic}
                onChange={(e) => {
                  set('kermisMusic', e.target.checked);
                }}
              />
            </label>
          </div>
          <p className="current">Vergeet na het aanvinken niet op “Spel-instellingen opslaan” te klikken.</p>
        </section>

        <section>
          <h3>🎮 Spel</h3>
          <div className="grid2">
            <Field label="Duur per veiling" value={d.auctionSeconds} onChange={(n) => set('auctionSeconds', n)} suffix="sec" />
            <Field label="Nieuwe advertentie elke" value={d.adIntervalSeconds} onChange={(n) => set('adIntervalSeconds', n)} suffix="sec" />
            <Field label="Nieuwe uitspraak elke" value={d.sloganIntervalSeconds} onChange={(n) => set('sloganIntervalSeconds', n)} suffix="sec" />
            <Field label="Gedicht-knop actief na" value={d.poemReadSeconds} onChange={(n) => set('poemReadSeconds', n)} suffix="sec" />
            <Field label="Biedingen per persoon per advertentie" value={d.maxBidsPerUser} onChange={(n) => set('maxBidsPerUser', n)} suffix="keer" />
            <Field label="Gehouden advertentie verdwijnt na" value={d.keptRemoveSeconds} onChange={(n) => set('keptRemoveSeconds', n)} suffix="sec" />
            <Field label="Cadeau-dialoog: knop actief na (0 = uit)" value={d.giftSeconds} onChange={(n) => set('giftSeconds', n)} suffix="sec" />
            <Field label="Kans op gebeurtenis" value={d.eventChance} onChange={(n) => set('eventChance', n)} suffix="%" />
            <Field label="Max. verhoging per bod" value={d.stepPct} onChange={(n) => set('stepPct', n)} suffix="% van vraagprijs" />
            <Field label="Hoogste bod ooit" value={d.maxPricePct} onChange={(n) => set('maxPricePct', n)} suffix="% van vraagprijs" />
          </div>
        </section>

        <section>
          <h3>📜 Gedichtpagina&rsquo;s (levels)</h3>
          <p className="current">Pagina 1 (uitleg) gaat direct open. De laatste pagina eindigt altijd in de finale.</p>
          {d.levels.map((l, i) => (
            <div className="lvl" key={i}>
              <span>Pagina {i + 2} bij winst €</span>
              <input type="number" value={l.winst} onChange={(e) => setLevel(i, { winst: Number(e.target.value) })} />
              <select
                value={i === last ? 'finale' : l.interlude}
                disabled={i === last}
                onChange={(e) => setLevel(i, { interlude: e.target.value as LevelCfg['interlude'] })}
              >
                <option value="geen">Geen tussenscène</option>
                <option value="kermis">🎪 Kermis-Korting</option>
                <option value="werkplaats">🔨 Werkplaats</option>
                {i === last && <option value="finale">🎁 Finale</option>}
              </select>
            </div>
          ))}
          <div className="row">
            <button
              className="sbtn"
              disabled={d.levels.length >= 8}
              onClick={() => set('levels', [...d.levels, { winst: (d.levels[last]?.winst ?? 0) + 150, interlude: 'geen' }])}
            >
              ＋ Pagina toevoegen
            </button>
            <button className="sbtn" disabled={d.levels.length <= 1} onClick={() => set('levels', d.levels.slice(0, -1))}>
              － Laatste verwijderen
            </button>
          </div>
        </section>

        <section>
          <h3>💬 Uitspraken van Willem (één per regel)</h3>
          <textarea value={slogans} onChange={(e) => { setSaved(false); setSlogans(e.target.value); }} rows={7} />
        </section>

        <div className="row">
          <button
            className="sbtn"
            onClick={() => {
              setD(DEFAULT_SETTINGS);
              setSlogans(DEFAULT_SETTINGS.slogans.join('\n'));
            }}
          >
            ⚖️ Gebalanceerde standaard
          </button>
          <button className="sbtn primary" onClick={saveGame}>Spel-instellingen opslaan</button>
          <button className="sbtn" onClick={() => { onRestart(); }}>↺ Spel opnieuw starten</button>
          {saved && <span className="ok">✅ Opgeslagen</span>}
        </div>
        <small>Menu openen/sluiten met S. Geluid aan/uit met M.</small>
      </div>
    </div>
  );
}
