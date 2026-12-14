'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Countdown } from '@/components/ui/Countdown';
import { Icon } from '@/components/ui/Icon';
import { formatINR } from '@/lib/money';
import { useCountdown } from '@/hooks/use-countdown';

export interface AuctionSummary { id: string; title: string; currentPriceMinor: number; endAt?: string; status: string; isHighValue?: boolean; bidCount?: number; imageUrl?: string | null; }

export function AuctionCard({ a }: { a: AuctionSummary }) {
  const c = useCountdown(a.endAt);
  return (
    <Link href={`/auctions/${a.id}`} className="flex flex-col border border-border bg-background transition hover:border-ink">
      <div className="relative">
        {a.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={a.imageUrl} alt={a.title} className="h-[200px] w-full bg-surface-alt object-cover" />
        ) : (
          <div className="flex h-[200px] items-center justify-center bg-surface-alt text-muted-2"><Icon name="camera" size={30} /></div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <Chip tone={a.status === 'LIVE' ? 'live' : 'scheduled'}>{a.status === 'LIVE' ? 'Live' : 'Scheduled'}</Chip>
          {a.isHighValue ? <Chip tone="verified">High value</Chip> : null}
        </div>
      </div>
      <div className="flex flex-col gap-3 p-[18px] pb-5">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-muted-foreground">Current bid</span>
          <span className="tnum text-xl font-bold text-ink">{formatINR(a.currentPriceMinor)}</span>
        </div>
        <div className="line-clamp-2 min-h-[42px] text-base font-semibold leading-snug text-ink">{a.title}</div>
        <div className="text-xs text-muted-foreground">{c.ended ? 'Auction ended' : 'Auction ends in'}</div>
        <Countdown days={c.d} hours={c.h} minutes={c.m} seconds={c.s} />
        <Button variant="dark" className="w-full h-[46px]"><Icon name="gavel" size={16} /> View &amp; bid</Button>
      </div>
    </Link>
  );
}
