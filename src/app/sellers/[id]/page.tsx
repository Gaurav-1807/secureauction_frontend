'use client';
import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PublicShell } from '@/components/layout/PublicShell';
import { Icon } from '@/components/ui/Icon';
import { sellersApi } from '@/lib/api';

interface Review { rating: number; comment?: string; role: string; created_at: string }
interface Profile { id: string; memberSince: string; badges: string[]; avgRating: number; reviewCount?: number; completedOrders?: number; reviews?: Review[] }

function Stars({ n }: { n: number }) {
  return <span className="text-warning">{'★'.repeat(Math.round(n)).padEnd(5, '☆')}</span>;
}

export default function SellerProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isLoading } = useQuery<Profile>({ queryKey: ['seller-profile', id], queryFn: () => sellersApi.publicProfile(id) });

  return (
    <PublicShell>
      <div className="mx-auto max-w-3xl px-6 py-12 md:px-8">
        {isLoading || !data ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : (
          <>
            <div className="flex items-center gap-4 border border-border bg-background p-6">
              <div className="flex h-16 w-16 items-center justify-center bg-ink text-2xl font-bold text-white">{id.slice(0, 1).toUpperCase()}</div>
              <div>
                <h1 className="font-display text-2xl text-ink">Seller</h1>
                <div className="mt-1 flex items-center gap-2 text-sm">
                  <Stars n={data.avgRating} /> <span className="tnum font-semibold text-ink">{data.avgRating ? data.avgRating.toFixed(1) : '—'}</span>
                  <span className="text-muted-foreground">({data.reviewCount ?? 0} reviews · {data.completedOrders ?? 0} sales)</span>
                </div>
                <div className="mt-1 text-xs text-muted-2">Member since {new Date(data.memberSince).toLocaleDateString('en-IN', { year: 'numeric', month: 'long' })}</div>
              </div>
            </div>

            {(data.badges ?? []).length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {data.badges.map((b) => <span key={b} className="inline-flex items-center gap-1.5 bg-primary-lighter px-3 py-1.5 text-sm font-medium text-primary-dark"><Icon name="check" size={14} /> {b}</span>)}
              </div>
            )}

            <h2 className="mb-3 mt-8 font-display text-lg text-ink">Recent reviews</h2>
            <div className="flex flex-col gap-3">
              {(data.reviews ?? []).length === 0 ? (
                <p className="border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No reviews yet.</p>
              ) : (data.reviews ?? []).map((r, i) => (
                <div key={i} className="border border-border bg-background p-4">
                  <div className="flex items-center justify-between">
                    <Stars n={r.rating} />
                    <span className="text-xs text-muted-2">{new Date(r.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span>
                  </div>
                  {r.comment && <p className="mt-2 text-sm text-ink">{r.comment}</p>}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </PublicShell>
  );
}
