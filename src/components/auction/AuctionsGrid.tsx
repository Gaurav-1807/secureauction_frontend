'use client';
import { useQuery } from '@tanstack/react-query';
import { auctionsApi } from '@/lib/api';
import { AuctionCard, type AuctionSummary } from './AuctionCard';

export function AuctionsGrid({ status, category }: { status?: string; category?: string }) {
  const params: Record<string, string> = {};
  if (status) params.status = status;
  if (category) params.category = category;
  const { data, isLoading } = useQuery({ queryKey: ['auctions', status, category], queryFn: () => auctionsApi.list(Object.keys(params).length ? params : undefined), refetchInterval: 15_000 });
  const items: AuctionSummary[] = data?.items ?? [];
  if (isLoading) return <div className="py-16 text-center text-muted-foreground">Loading auctions…</div>;
  if (items.length === 0) return <div className="border border-border p-10 text-center text-muted-foreground">No auctions match this filter right now.</div>;
  return <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">{items.map((a) => <AuctionCard key={a.id} a={a} />)}</div>;
}
