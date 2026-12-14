'use client';
import { useEffect, useState } from 'react';

export function useCountdown(endAt?: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (!endAt) return { d: '00', h: '00', m: '00', s: '00', ended: false };
  const ms = Math.max(0, new Date(endAt).getTime() - now);
  const p = (n: number) => String(n).padStart(2, '0');
  return {
    d: p(Math.floor(ms / 86400000)),
    h: p(Math.floor((ms / 3600000) % 24)),
    m: p(Math.floor((ms / 60000) % 60)),
    s: p(Math.floor((ms / 1000) % 60)),
    ended: ms <= 0,
  };
}
