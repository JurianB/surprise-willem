import { useEffect, useState, type ReactNode } from 'react';
import { sparkleAt } from '../fx';

// Vast 1920x1080-canvas dat meeschaalt met het scherm (ideaal voor de tv).
export default function Stage({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(1);
  const [h, setH] = useState(1080);
  const [w, setW] = useState(1920);

  useEffect(() => {
    const fit = () => {
      const k = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
      setScale(k);
      // het podium blijft 1920 breed maar loopt door over de volle hoogte van het scherm (geen balken boven/onder)
      setH(Math.max(1080, Math.round(window.innerHeight / k)));
      // en op een breder scherm ook over de volle breedte (geen balken links/rechts)
      setW(Math.max(1920, Math.round(window.innerWidth / k)));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return (
    <div className="viewport" onPointerDown={(e) => sparkleAt(e.clientX / window.innerWidth, e.clientY / window.innerHeight)}>
      <div className="stage" style={{ transform: `translate(-50%, -50%) scale(${scale})`, ['--sh' as string]: `${h}px`, ['--sw' as string]: `${w}px` }}>
        {children}
      </div>
    </div>
  );
}
