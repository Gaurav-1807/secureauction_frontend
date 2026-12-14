import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import type { ReactNode } from 'react';

const DEFAULT_POINTS = [
  { icon: 'shield', title: 'Verified sellers', body: 'Every seller is identity- and GST-checked before they can list.' },
  { icon: 'lock', title: 'Protected payments', body: 'Your money is held in escrow until you have inspected what you won.' },
  { icon: 'gavel', title: 'Deposit-backed bids', body: 'Refundable deposits keep every high-value bid a real commitment.' },
];

function Wordmark({ className, onDark }: { className?: string; onDark?: boolean }) {
  return (
    <Link href="/" className={cn('font-display font-semibold', onDark ? 'text-white' : 'text-ink', className)}>
      Secure<em className="not-italic italic text-primary">Auction</em>
    </Link>
  );
}

export function AuthLayout({
  children,
  eyebrow = 'A marketplace you can trust',
  title,
  subtitle = 'Verified sellers, deposit-backed bids and payments held safely in escrow until you have what you paid for.',
  points = DEFAULT_POINTS,
  wide,
}: {
  children: ReactNode;
  eyebrow?: string;
  title?: ReactNode;
  subtitle?: string;
  points?: { icon: string; title: string; body: string }[];
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen w-full bg-background lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel — pinned full height while the form scrolls */}
      <aside className="relative hidden overflow-hidden bg-ink-surface px-12 py-12 text-ink-foreground lg:flex lg:h-screen lg:flex-col lg:sticky lg:top-0 lg:self-start xl:px-16">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(rgb(var(--ink-foreground)) 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
        <div aria-hidden className="pointer-events-none absolute -left-28 top-1/3 h-80 w-80 rounded-full bg-primary/25 blur-[110px]" />
        <div aria-hidden className="pointer-events-none absolute right-0 top-0 h-full w-px bg-ink-border" />

        <Wordmark onDark className="relative text-[26px]" />

        <div className="relative mt-auto">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">{eyebrow}</p>
          <h2 className="mt-5 max-w-md font-display text-4xl leading-[1.12] text-white xl:text-[46px]">
            {title ?? <>Bid with <em className="italic text-primary">confidence</em> on verified lots.</>}
          </h2>
          <p className="mt-4 max-w-sm leading-relaxed text-ink-muted">{subtitle}</p>

          <ul className="mt-9 flex flex-col gap-5">
            {points.map((p) => (
              <li key={p.title} className="flex gap-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border border-ink-border bg-ink-surface-2 text-primary">
                  <Icon name={p.icon} size={18} strokeWidth={1.9} />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-white">{p.title}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-ink-muted">{p.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-auto flex items-center gap-2 pt-10 text-xs text-ink-muted">
          <Icon name="lock" size={13} /> Bank-grade security · © 2026 Secure Auction (demo)
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between px-6 py-6 md:px-10">
          <Wordmark className="text-xl lg:invisible" />
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-ink">
            <Icon name="arrow-left" size={16} /> Back to marketplace
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-16 pt-2 md:px-10">
          <div className={cn('w-full', wide ? 'max-w-[620px]' : 'max-w-[420px]')}>{children}</div>
        </div>
      </main>
    </div>
  );
}
