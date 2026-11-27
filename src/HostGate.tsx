import { useEffect, useState, type ReactNode } from 'react';

/** Het host-scherm (tv) is beveiligd met een wachtwoord; telefoons (?bied=1) komen hier niet langs. */
export default function HostGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'check' | 'login' | 'ok'>('check');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/auth', { cache: 'no-store' })
      .then((r) => r.json() as Promise<{ required: boolean; ok: boolean }>)
      .then((a) => setState(!a.required || a.ok ? 'ok' : 'login'))
      .catch(() => setState('ok')); // geen server bereikbaar: niet blokkeren
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: pw }) });
      if (r.ok) setState('ok');
      else setErr(r.status === 429 ? 'Te vaak geprobeerd, wacht even.' : 'Dat wachtwoord klopt niet.');
    } catch {
      setErr('Geen verbinding, probeer opnieuw.');
    }
    setBusy(false);
  };

  if (state === 'ok') return <>{children}</>;
  if (state === 'check') return <div style={{ minHeight: '100vh', background: '#1a0f3a' }} />;
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'linear-gradient(#2b1055,#1a0f3a)', fontFamily: 'Fredoka, system-ui, sans-serif', padding: 16 }}>
      <form onSubmit={submit} style={{ background: '#fff6e0', borderRadius: 24, padding: '32px 28px', width: 'min(92vw, 380px)', textAlign: 'center', boxShadow: '0 20px 50px rgba(0,0,0,.5)' }}>
        <div style={{ fontSize: 44 }}>🔒</div>
        <h1 style={{ margin: '4px 0 16px', color: '#2b1055', fontSize: 26 }}>Willems Surprise</h1>
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          placeholder="Wachtwoord"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          style={{ width: '100%', boxSizing: 'border-box', fontSize: 20, padding: '12px 14px', borderRadius: 14, border: '3px solid #2b1055', marginBottom: 12 }}
        />
        <button type="submit" disabled={busy || !pw} style={{ width: '100%', fontSize: 22, fontWeight: 700, padding: '12px', borderRadius: 14, border: 0, background: '#e63946', color: '#fff', cursor: 'pointer', opacity: busy || !pw ? 0.6 : 1 }}>
          Openen
        </button>
        {err && <p style={{ color: '#b00020', fontWeight: 600, margin: '12px 0 0' }}>{err}</p>}
      </form>
    </div>
  );
}
