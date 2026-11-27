import { useContext, useEffect, useRef, useState } from 'react';
import { EditCtx } from '../EditContext';
import Shop from '../../scenes/Shop';
import { ITEMS } from '../../data';
import type { HistPoint } from '../../types';
import { motion } from 'framer-motion';
import Ambient from '../../components/Ambient';
import { PietHost, pushAct, useSpaceNext } from '../ui';
import { Movable } from '../EditContext';
import AutoButton from '../AutoButton';
import type { ActProps } from './types';

/** Het veilinghuis uit v1 als onderdeel van de show: loopt tot alles verkocht (of gehouden) is. */
export default function HandelAct({ act, onDone, onProfit }: ActProps<'handel'> & { onProfit: (delta: number) => void }) {
  const [results, setResults] = useState<Record<string, number | null>>({});
  const [adsLive, setAdsLive] = useState(ITEMS.length);
  const { preview } = useContext(EditCtx);
  const [phase, setPhase] = useState<'intro' | 'shop'>(preview ? 'shop' : 'intro');
  useSpaceNext(() => setPhase('shop'), phase === 'intro' && !preview);
  useEffect(() => {
    if (phase === 'intro' && !preview) pushAct({ id: `${act.id}-intro`, kind: 'wait', title: 'Willems Warenhuis', text: '🛒 Zo gaat het spel: Willem verkoopt, jij stemt en biedt mee!' });
  }, [phase, act.id, preview]);
  const [closed, setClosed] = useState(0);
  const allSold = closed >= ITEMS.length && Object.keys(results).length >= ITEMS.length;
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };

  const onResult = (id: string, p: number | null, _h: HistPoint[]) => {
    setResults((r) => ({ ...r, [id]: p }));
    if (p !== null) onProfit(p);
  };

  const toggle = preview ? (
    <div className="handel-edit-toggle">
      <button className={phase === 'intro' ? 'on' : ''} onClick={() => setPhase('intro')}>📋 Uitleg-scherm</button>
      <button className={phase === 'shop' ? 'on' : ''} onClick={() => setPhase('shop')}>🛒 Winkel</button>
    </div>
  ) : null;

  if (phase === 'intro') {
    const steps = act.intro ?? [];
    return (
      <div className="scene show-scene handel-intro">
        {toggle}
        <Ambient />
        <div className="act-title">🛒 Willems Warenhuis</div>
        <div className="hi-card">
          <div className="hi-head">Zo werkt het handelsspel</div>
          {steps.map((t, i) => (
            <motion.div key={t} className="hi-step" initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 + i * 0.35 }}>
              <span className="hi-nr">{i + 1}</span>
              {t}
            </motion.div>
          ))}
        </div>
        <button className="big-btn pulse hi-btn" onClick={() => setPhase('shop')}>
          🛒 Open het warenhuis!
        </button>
        <PietHost piet={act.piet} line={act.line} />
      </div>
    );
  }

  return (
    <div className={`handel-wrap ${preview ? 'handel-preview' : ''} ${allSold ? 'handel-done' : ''}`}>
      {toggle}
      <Shop
        results={results}
        adsLive={adsLive}
        onAdUploaded={() => setAdsLive((n) => Math.min(ITEMS.length, n + 1))}
        onResult={onResult}
        onEventDelta={(d) => onProfit(d)}
        pitchSeconds={act.pitchSeconds ?? 30}
        onRoundClosed={() => setClosed((n) => n + 1)}
      />
      {allSold && !preview && (
        <Movable id="knop" className="show-next-wrap">
          <AutoButton seconds={5} onDone={finish}>➜ Verder</AutoButton>
        </Movable>
      )}
    </div>
  );
}
