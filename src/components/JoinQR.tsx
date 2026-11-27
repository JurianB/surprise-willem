import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { toDataURL } from 'qrcode';
import { getJoinUrl, onCount } from '../net';

export default function JoinQR({ size = 240 }: { size?: number }) {
  const [img, setImg] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  const [phones, setPhones] = useState(0);

  useEffect(() => {
    let alive = true;
    void getJoinUrl().then(async (u) => {
      if (!alive) return;
      setUrl(u);
      if (u) {
        const data = await toDataURL(u, { margin: 1, width: size * 2, color: { dark: '#1c2b5a', light: '#ffffff' } });
        if (alive) setImg(data);
      }
    });
    return () => {
      alive = false;
    };
  }, [size]);

  useEffect(() => onCount(setPhones), []);

  return (
    <div className="qr">
      {url === undefined && <div className="qr-msg">QR laden…</div>}
      {url === null && (
        <div className="qr-msg">Geen netwerk gevonden. Start met <b>npm run dev</b> op dezelfde wifi.</div>
      )}
      {img && (
        <motion.img
          src={img}
          width={size}
          height={size}
          alt="QR-code om mee te bieden"
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 120, damping: 12 }}
        />
      )}
      {url && <div className="qr-url">{url.replace('http://', '')}</div>}
      <div className="qr-count">📱 {phones} {phones === 1 ? 'speler' : 'spelers'} verbonden</div>
    </div>
  );
}
