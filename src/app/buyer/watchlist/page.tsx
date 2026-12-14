'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { EmptyState } from '@/components/ui/Dashboard';
import { AuctionCard, type AuctionSummary } from '@/components/auction/AuctionCard';
import { meApi } from '@/lib/api';

export default function WatchlistPage() {
  const { data, isLoading } = useQuery({ queryKey: ['watchlist'], queryFn: meApi.watchlist, refetchInterval: 15_000 });
  const items: AuctionSummary[] = data?.items ?? [];

  return (
    <DashboardShell title="Watchlist" subtitle="Auctions you're keeping an eye on.">
      {isLoading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : items.length === 0 ? (
        <div className="border border-border">
          <EmptyState icon="heart" title="Nothing on your watchlist" description="Tap “Watch” on any auction to save it here." action={<Link href="/auctions"><Button variant="primary"><Icon name="gavel" size={16} /> Browse auctions</Button></Link>} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((a) => <AuctionCard key={a.id} a={a} />)}
        </div>
      )}
    </DashboardShell>
  );
}
