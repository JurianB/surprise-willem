import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import PhoneApp from './phone/PhoneApp';
import HostGate from './HostGate';
import './styles.css';

class Boundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) {
    return { err };
  }
  render() {
    if (this.state.err) {
      return (
        <div style={{ padding: 40, color: '#fff', background: '#400', minHeight: '100vh', fontFamily: 'monospace' }}>
          <h1>Er ging iets mis 😬</h1>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{String(this.state.err.stack ?? this.state.err)}</pre>
          <button onClick={() => location.reload()} style={{ fontSize: 24, padding: 12 }}>Herladen</button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ?bied=1 is de pagina die telefoons openen na het scannen van de QR-code.
const isPhone = new URLSearchParams(window.location.search).has('bied');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Boundary>{isPhone ? <PhoneApp /> : <HostGate><App /></HostGate>}</Boundary>
  </StrictMode>,
);
