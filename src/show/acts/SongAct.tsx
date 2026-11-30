import { useContext, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Ambient from '../../components/Ambient';
import { sfx } from '../../sound';
import { burst } from '../../fx';
import { OptionsDelayBar, useOptionsDelay, ActArt, PietHost, PlayerFace, pushAct, useActMessages, useCountdown } from '../ui';
import { EditCtx, Editable, Movable } from '../EditContext';
import AutoButton from '../AutoButton';
import PlayerStatus from '../PlayerStatus';
import MediaPlayer from '../MediaPlayer';
import { useTrack } from '../useTrack';
import type { ActProps } from './types';

type Ans = [number | null, number | null];

/** Liedje raden: iTunes-preview speelt af, telefoons raden titel én artiest. */
export default function SongAct({ act, players, onDone, addPoints, addCorrect }: ActProps<'song'>) {
  const { preview } = useContext(EditCtx);
  const [phase, setPhase] = useState<'ask' | 'reveal'>('ask');
  const [answers, setAnswers] = useState<Record<string, { name: string; a: Ans }>>({});
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const showOptsRef = useRef(true);
  const gated = !preview;
  const showOpts = useOptionsDelay(gated, (act.optDelay ?? 7) * 1000);
  const left = useCountdown(act.seconds, phase === 'ask' && !preview && showOpts, showOpts ? 1 : 0);
  const track = useTrack(act.query, act.title, act.audio);
  const [songOver, setSongOver] = useState(false);
  const [waitCap, setWaitCap] = useState(false);
  // geen liedje beschikbaar, of na 45s in de uitslag: niet blijven wachten
  const noSong = !track.loading && !track.src;
  useEffect(() => {
    if (phase !== 'reveal') return;
    const t = setTimeout(() => setWaitCap(true), 45000);
    return () => clearTimeout(t);
  }, [phase]);
  const groups = [
    { q: 'Hoe heet het liedje?', options: act.titleOptions, correct: act.titleCorrect },
    { q: 'Wie zingt het?', options: act.artistOptions, correct: act.artistCorrect },
  ];

  useEffect(() => {
    if (preview) return;
    pushAct({
      id: act.id,
      kind: 'song',
      title: act.title,
      questions: groups.map((g) => ({ q: g.q, options: gated ? [] : g.options })),
      endsIn: gated ? 0 : act.seconds * 1000,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act]);

  useEffect(() => {
    if (!gated || !showOpts) return;
    pushAct({ id: act.id, kind: 'song', title: act.title, questions: groups.map((g) => ({ q: g.q, options: g.options })), endsIn: act.seconds * 1000 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showOpts]);

  useActMessages(act.id, (name, payload) => {
    if (preview || phaseRef.current !== 'ask' || !showOptsRef.current) return;
    const p = payload as { g?: number; i?: number } | null;
    if (!p || typeof p.g !== 'number' || typeof p.i !== 'number') return;
    if (p.g !== 0 && p.g !== 1) return;
    if (!Number.isInteger(p.i) || p.i < 0 || p.i >= groups[p.g].options.length) return;
    const k = name.toLowerCase();
    setAnswers((s) => {
      const cur = s[k]?.a ?? [null, null];
      if (cur[p.g as 0 | 1] !== null) return s;
      const a: Ans = [...cur] as Ans;
      a[p.g as 0 | 1] = p.i as number;
      return { ...s, [k]: { name, a } };
    });
    sfx.pop();
  });

  const done = Object.values(answers).filter((x) => x.a[0] !== null && x.a[1] !== null).length;
  useEffect(() => {
    if (phase === 'ask' && (left === 0 || (players.length > 0 && done >= players.length))) setPhase('reveal');
  }, [left, done, players.length, phase]);

  useEffect(() => {
    if (phase !== 'reveal') return;
    pushAct({ id: act.id, kind: 'song', title: act.title, questions: groups.map((g) => ({ q: g.q, options: g.options })), corrects: groups.map((g) => g.correct), locked: true });
    let any = false;
    for (const { name, a } of Object.values(answers)) {
      const pts = (a[0] === act.titleCorrect ? 100 : 0) + (a[1] === act.artistCorrect ? 100 : 0);
      if (pts) {
        addCorrect(name, pts / 100);
        addPoints(name, pts);
        any = true;
      }
    }
    if (any) {
      sfx.fanfare();
      burst(0.5, 0.5);
    } else sfx.wrong();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const hasAnswered = (n: string) => {
    const a = answers[n.toLowerCase()]?.a;
    return !!a && a[0] !== null && a[1] !== null;
  };
  const answered = players.filter((p) => hasAnswered(p.name)).map((p) => p.name);
  const waiting = players.filter((p) => !hasAnswered(p.name)).map((p) => p.name);
  const perfect = new Set(
    Object.entries(answers)
      .filter(([, x]) => x.a[0] === act.titleCorrect && x.a[1] === act.artistCorrect)
      .map(([k]) => k),
  );
  showOptsRef.current = showOpts;
  const revealed = phase === 'reveal' || preview;
  const shownTitle = track.preview?.trackName ?? act.title;
  const shownArtist = track.preview?.artistName ?? act.artist;

  return (
    <div className="scene show-scene song">
      <Ambient />
      <ActArt kind={act.art} />
      <Movable id="titel" className="act-title">
        <Editable actId={act.id} field="title" value={act.title} prefix="🎶 " />
      </Movable>
      <Movable id="inhoud" className="song-main">
        <MediaPlayer
          src={track.src}
          title={shownTitle}
          artist={shownArtist}
          art={track.preview?.artworkUrl}
          hidden={!revealed}
          loading={track.loading}
          autoPlay={!preview}
          onEnded={() => setSongOver(true)}
        />
        <div className="song-cols">
          {groups.map((g, gi) => {
            const counts = g.options.map((_, i) => Object.values(answers).filter((x) => x.a[gi] === i).length);
            const max = Math.max(1, ...counts);
            return (
              <div key={g.q} className="song-col">
                <div className="song-q">{gi === 0 ? '🎵' : '🎤'} {g.q}</div>
                {showOpts && g.options.map((o, i) => (
                  <div key={o} className={`song-opt ${phase === 'reveal' ? (i === g.correct ? 'win' : 'lose') : ''}`}>
                    <span className="song-bar" style={{ transform: `scaleX(${counts[i] / max})` }} />
                    <span className="song-txt">
                      <b>{'ABCD'[i]}</b> {o}
                    </span>
                    <span className="song-n">{counts[i]}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        {showOpts && <PlayerStatus players={players} answered={new Set(answered.map((n) => n.toLowerCase()))} winners={perfect} reveal={phase === 'reveal'} />}
      </Movable>
      {phase === 'reveal' && !preview && (songOver || noSong || waitCap) && (
        <Movable id="knop" className="show-next-wrap">
          <AutoButton seconds={8} onDone={onDone}>➜ Verder</AutoButton>
        </Movable>
      )}
      {gated && <OptionsDelayBar ms={(act.optDelay ?? 7) * 1000} show={showOpts} />}
      <PietHost piet={act.piet} line={act.line} />
    </div>
  );
}
