import { cn } from '@/lib/cn';

type Tone = 'live' | 'scheduled' | 'held' | 'disputed' | 'verified' | 'autobid';

const TONES: Record<Tone, string> = {
  live: 'bg-primary text-white',
  scheduled: 'bg-surface-alt text-muted-foreground',
  held: 'bg-warning-lighter text-warning',
  disputed: 'bg-danger-lighter text-danger',
  verified: 'bg-ink text-white',
  autobid: 'bg-info-lighter text-info',
};

export function Chip({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider', TONES[tone])}>
      {children}
    </span>
  );
}
