import { cn } from '@/lib/cn';

/** Server-time-driven countdown cells (Days/Hours/Min/Sec). Values are pre-computed strings. */
export function Countdown({
  days, hours, minutes, seconds, dark = false, size = 54,
}: { days: string; hours: string; minutes: string; seconds: string; dark?: boolean; size?: number }) {
  const cells = [
    [days, 'Days'], [hours, 'Hours'], [minutes, 'Min'], [seconds, 'Sec'],
  ] as const;
  return (
    <div className="flex gap-2">
      {cells.map(([v, label]) => (
        <div key={label} className="flex flex-col items-center gap-1">
          <div
            className={cn('flex items-center justify-center font-bold tnum', dark ? 'bg-ink-surface-2 text-ink-foreground' : 'bg-surface-alt text-ink')}
            style={{ width: size, height: size, fontSize: Math.round(size * 0.37) }}
          >
            {v}
          </div>
          <div className={cn('text-[11px] uppercase tracking-wide', dark ? 'text-ink-muted' : 'text-muted-foreground')}>{label}</div>
        </div>
      ))}
    </div>
  );
}
