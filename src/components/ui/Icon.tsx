import type { SVGProps } from 'react';

const PATHS: Record<string, string> = {
  shield: 'M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z M9 12l2 2 4-4',
  check: 'M5 12l4 4L19 7',
  gavel: 'M14 4l6 6-3 3-6-6 3-3z M11 7l-8 8 3 3 8-8 M4 21h10',
  search: 'M11 11m-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0 M16 16l4.5 4.5',
  user: 'M12 8m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M4 21a8 8 0 0 1 16 0',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  lock: 'M5 11h14v10H5z M8 11V8a4 4 0 0 1 8 0v3',
  arrow: 'M7 17L17 7 M8 7h9v9',
  store: 'M4 9l1-5h14l1 5 M4 9v11h16V9 M4 9a2.5 2.5 0 0 0 5 0a2.5 2.5 0 0 0 5 0a2.5 2.5 0 0 0 5 0 M9 20v-6h6v6',
  upload: 'M12 15V4 M8 8l4-4 4 4 M5 20h14',
  clock: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M12 7v5l3 2',
  mail: 'M3 6h18v12H3z M3 7l9 6 9-6',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
  'eye-off': 'M3 3l18 18 M10.6 10.6a3 3 0 0 0 4.2 4.2 M9.9 5.1A9.4 9.4 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.8 M6.1 6.1A17 17 0 0 0 2 12s3.6 7 10 7a9.4 9.4 0 0 0 3.3-.6',
  'arrow-left': 'M20 12H4 M10 6l-6 6 6 6',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
  calendar: 'M4 5h16v16H4z M4 9h16 M8 3v4 M16 3v4',
  filter: 'M3 5h18 M6 12h12 M10 19h4',
  wallet: 'M4 7h16v11H4z M4 7V6a1 1 0 0 1 1-1h12 M16 12h3',
  box: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z M4 7.5l8 4.5 8-4.5 M12 12v9',
  grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
  tag: 'M4 4h7l9 9-7 7-9-9V4z',
  'chevron-right': 'M9 6l6 6-6 6',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9 M13.7 21a2 2 0 0 1-3.4 0',
  'trending-up': 'M3 17l6-6 4 4 8-8 M15 7h6v6',
  logout: 'M15 12H3 M11 8l-4 4 4 4 M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4',
};

export function Icon({ name, size = 18, ...rest }: { name: keyof typeof PATHS | string; size?: number } & SVGProps<SVGSVGElement>) {
  const d = PATHS[name] ?? '';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...rest}>
      {d.split(' M').map((seg, i) => (
        <path key={i} d={(i === 0 ? seg : `M${seg}`)} />
      ))}
    </svg>
  );
}
