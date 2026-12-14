import Link from 'next/link';
import { PublicShell } from '@/components/layout/PublicShell';
import { AuctionsGrid } from '@/components/auction/AuctionsGrid';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';

function Tick({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-2 text-sm font-medium text-white"><span className="inline-flex h-5 w-5 items-center justify-center bg-primary text-white"><Icon name="check" size={12} strokeWidth={3} /></span>{children}</span>;
}
const STEPS = [
  ['01', 'Register and verify', 'Confirm your email and phone, then verify identity for high-value auctions.'],
  ['02', 'Place a security deposit', 'A small, refundable deposit makes your bids a real commitment.'],
  ['03', 'Bid live', 'Set a maximum bid or bid by hand. Late bids extend the clock so nobody is sniped.'],
  ['04', 'Pay, inspect, release', 'Your payment is held until the item arrives and you have inspected it.'],
];

export default function HomePage() {
  return (
    <PublicShell>
      <section className="grid grid-cols-1 items-center gap-14 bg-ink-surface px-6 py-[64px] text-ink-foreground md:grid-cols-[1.05fr_1fr] md:px-16 md:py-[72px]">
        <div className="flex flex-col gap-5">
          <div className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-widest text-primary"><Icon name="shield" size={16} strokeWidth={2} /> A marketplace you can trust</div>
          <h1 className="text-4xl font-bold leading-[1.06] tracking-tight text-white md:text-6xl">Bid with confidence on <em className="font-display font-medium not-italic italic text-primary">verified</em> items.</h1>
          <p className="max-w-xl text-[17px] leading-relaxed text-ink-muted">Every seller is identity-checked, every high-value bid is backed by a deposit, and your payment is held until you have inspected what you won.</p>
          <div className="flex flex-wrap gap-5"><Tick>Verified sellers</Tick><Tick>Protected payment</Tick><Tick>Deposit-backed bids</Tick></div>
          <div className="mt-1.5 flex gap-3">
            <Link href="/auctions"><Button variant="primary" className="h-[52px]"><Icon name="gavel" size={16} /> Browse auctions</Button></Link>
            <Link href="/register"><Button variant="outline-light" className="h-[52px]">Create account</Button></Link>
          </div>
        </div>
        <div className="hidden md:block"><div className="flex h-[380px] items-center justify-center bg-ink-surface-2 text-ink-muted"><Icon name="search" size={40} /></div></div>
      </section>
      <section className="flex flex-col gap-7 px-6 py-[64px] md:px-16 md:py-[72px]">
        <div><div className="text-xs font-bold uppercase tracking-widest text-primary">Live now</div><h2 className="mt-1.5 text-3xl font-bold tracking-tight text-ink md:text-4xl">Auctions <em className="font-display font-medium not-italic italic text-primary">ending soon</em></h2></div>
        <AuctionsGrid />
      </section>
      <section id="how" className="flex flex-col gap-7 bg-surface-alt px-6 py-[64px] md:px-16 md:py-[72px]">
        <div className="text-center"><div className="text-xs font-bold uppercase tracking-widest text-primary">How it works</div><h2 className="mt-1.5 text-3xl font-bold tracking-tight text-ink md:text-4xl">Four steps from sign-up to <em className="font-display font-medium not-italic italic text-primary">delivery</em></h2></div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([n, t, d]) => (
            <div key={n} className="flex flex-col gap-3.5 border border-border bg-background p-6">
              <div className="font-display text-4xl italic leading-none text-primary">{n}</div>
              <div className="text-lg font-bold text-ink">{t}</div>
              <div className="text-sm leading-relaxed text-muted-foreground">{d}</div>
            </div>
          ))}
        </div>
      </section>
      <footer className="flex items-center justify-between border-t border-border px-6 py-8 text-[13px] text-muted-foreground md:px-16">
        <span>© 2026 Secure Auction (demo)</span>
        <span className="inline-flex items-center gap-2"><Icon name="lock" size={14} strokeWidth={2} className="text-primary" /> Protected payment</span>
      </footer>
    </PublicShell>
  );
}
