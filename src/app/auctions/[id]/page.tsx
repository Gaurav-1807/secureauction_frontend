'use client';
import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PublicShell } from '@/components/layout/PublicShell';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Countdown } from '@/components/ui/Countdown';
import { Icon } from '@/components/ui/Icon';
import { NumberInput, FieldError, FormError, FormSuccess } from '@/components/ui/Form';
import { formatINR, toMinor } from '@/lib/money';
import { useCountdown } from '@/hooks/use-countdown';
import { useAuth } from '@/contexts/auth-context';
import { auctionsApi } from '@/lib/api';
import { getSocket } from '@/lib/socket';

interface Eligibility { canBid: boolean; reasons: string[]; availableMinor: number; blockedHereMinor: number; spendableMinor: number }
interface BidHistoryRow { id: string; amountMinor: number; isAuto: boolean; placedAt: string; status: string; bidder: string; mine: boolean }

export default function AuctionDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const router = useRouter();
  const { user } = useAuth();
  const { data: a, refetch } = useQuery({ queryKey: ['auction', id], queryFn: () => auctionsApi.detail(id) });
  const { data: elig, refetch: refetchElig } = useQuery<Eligibility>({ queryKey: ['bid-eligibility', id], queryFn: () => auctionsApi.eligibility(id), enabled: !!user });
  const { data: history, refetch: refetchHistory } = useQuery<{ items: BidHistoryRow[] }>({ queryKey: ['auction-bids', id], queryFn: () => auctionsApi.bids(id) });
  const c = useCountdown(a?.endAt);
  const [amount, setAmount] = useState('');
  const [bidErr, setBidErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, setBusy] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);

  useEffect(() => { if (a && amount === '') setAmount(String((a.minNextBidMinor ?? a.startPriceMinor) / 100)); }, [a, amount]);

  useEffect(() => {
    let active = true;
    getSocket().then((s) => {
      if (!s || !active) return;
      s.emit('subscribe', [id]);
      s.on('auction:bid', (p: { auctionId: string; priceMinor: number; bidCount: number; endAt: string }) => {
        if (p.auctionId !== id) return;
        qc.setQueryData(['auction', id], (old: Record<string, unknown> | undefined) => old ? { ...old, currentPriceMinor: p.priceMinor, bidCount: p.bidCount, endAt: p.endAt } : old);
        refetchElig();
        refetchHistory();
      });
      s.on('user:outbid', (p: { auctionId: string }) => {
        if (p.auctionId !== id) return;
        setMsg({ err: 'You have been outbid — your blocked funds were released. Bid higher to lead again.' });
        refetchElig();
      });
      s.on('auction:closed', () => { refetch(); refetchElig(); });
    });
    return () => { active = false; };
  }, [id, qc, refetch, refetchElig, refetchHistory]);

  if (!a) return <PublicShell><div className="p-16 text-muted-foreground">Loading…</div></PublicShell>;

  const spendable = (elig?.spendableMinor ?? 0) / 100;      // available + what you already blocked here
  const canAfford = (elig?.spendableMinor ?? 0) >= (a.minNextBidMinor ?? 0);
  // Buy Now is offered while bidding hasn't yet reached the buy-now price.
  const buyNowAvailable = (a.buyNowPriceMinor ?? 0) > 0 && (a.bidCount === 0 || a.currentPriceMinor < a.buyNowPriceMinor);

  const toggleWatch = async () => {
    if (!a) return;
    try { await (a.watching ? auctionsApi.unwatch(id) : auctionsApi.watch(id)); refetch(); }
    catch { /* ignore */ }
  };
  const buyNow = async () => {
    if (!a) return;
    if (!window.confirm(`Buy this item now for ${formatINR(a.buyNowPriceMinor)}? This ends the auction and the amount is taken from your wallet into escrow.`)) return;
    setBuyingNow(true); setMsg({});
    try {
      const r = await auctionsApi.buyNow(id, crypto.randomUUID());
      router.push(`/buyer/orders/${r.orderId}`);
    } catch (e) {
      setMsg({ err: (e as { detail?: string }).detail ?? 'Buy Now failed' });
      setBuyingNow(false);
    }
  };
  const placeBid = async () => {
    const minNext = (a?.minNextBidMinor ?? 0) / 100;
    if (!amount || Number(amount) <= 0) { setBidErr('Enter a bid amount'); return; }
    if (Number(amount) < minNext) { setBidErr(`Bid must be at least ${formatINR(a?.minNextBidMinor)}`); return; }
    if (Number(amount) > spendable) { setBidErr(`Bid exceeds your wallet balance (${formatINR(elig?.spendableMinor)}). Add money to your wallet.`); return; }
    setBidErr(null); setBusy(true); setMsg({});
    try { const r = await auctionsApi.bid(id, toMinor(Number(amount)), crypto.randomUUID()); setMsg({ ok: r.isLeading ? 'You are the highest bidder — your bid amount is blocked from your wallet.' : 'Bid placed but you were outbid by a proxy.' }); refetch(); refetchElig(); refetchHistory(); }
    catch (e) { setMsg({ err: (e as { detail?: string }).detail ?? 'Bid failed' }); }
    finally { setBusy(false); }
  };

  return (
    <PublicShell>
      <div className="grid grid-cols-1 gap-10 px-6 py-10 md:grid-cols-[1.45fr_1fr] md:px-16">
        <div className="flex flex-col gap-6">
          {a.imageUrl ? (
            <div className="flex flex-col gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.imageUrl} alt={a.title} className="h-[420px] w-full bg-surface-alt object-cover" />
              {Array.isArray(a.images) && a.images.length > 1 && (
                <div className="flex gap-2">
                  {(a.images as string[]).slice(0, 6).map((url) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={url} src={url} alt="" className="h-16 w-16 border border-border bg-surface-alt object-cover" />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-[420px] items-center justify-center bg-surface-alt text-muted-2"><Icon name="camera" size={48} /></div>
          )}
          <div>
            <div className="mb-2 flex gap-2">
              <Chip tone={a.status === 'LIVE' ? 'live' : 'scheduled'}>{a.status}</Chip>
              {a.isHighValue && <Chip tone="held">High value</Chip>}
            </div>
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-2xl font-bold leading-tight text-ink md:text-3xl">{a.title}</h1>
              {user && (
                <button onClick={toggleWatch} title={a.watching ? 'Remove from watchlist' : 'Add to watchlist'}
                  className={`flex shrink-0 items-center gap-1.5 border px-3 py-2 text-sm ${a.watching ? 'border-primary bg-primary-lighter text-primary-dark' : 'border-border text-muted-foreground hover:border-ink'}`}>
                  <Icon name="heart" size={16} /> {a.watching ? 'Watching' : 'Watch'}
                </button>
              )}
            </div>
            <p className="mt-3 leading-relaxed text-muted-foreground">{a.description}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-3">
              <div className="bg-surface-alt p-3"><div className="text-xs text-muted-foreground">Condition</div><div className="font-semibold text-ink">{a.condition}</div></div>
              <div className="bg-surface-alt p-3"><div className="text-xs text-muted-foreground">Bids</div><div className="font-semibold text-ink tnum">{a.bidCount}</div></div>
              <Link href={`/sellers/${a.sellerId}`} className="bg-surface-alt p-3 transition hover:bg-primary-lighter">
                <div className="text-xs text-muted-foreground">Seller</div>
                <div className="font-semibold text-ink">
                  {a.sellerRating?.count > 0 ? <span className="text-warning">★ <span className="tnum text-ink">{a.sellerRating.avg.toFixed(1)}</span> <span className="text-xs font-normal text-muted-foreground">({a.sellerRating.count})</span></span> : ((a.sellerBadges ?? [])[0] ?? 'View seller')}
                </div>
              </Link>
            </div>
          </div>
          {/* Bid history — anonymized, newest first, live-updating on new bids. */}
          <div className="border border-border">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-ink"><Icon name="gavel" size={15} /> Bid history</h2>
              <span className="tnum text-xs text-muted-foreground">{history?.items?.length ?? 0} of {a.bidCount} bids</span>
            </div>
            {(history?.items ?? []).length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">No bids yet — be the first to bid.</p>
            ) : (
              <ul className="divide-y divide-border">
                {(history?.items ?? []).map((b) => (
                  <li key={b.id} className={`flex items-center justify-between px-4 py-2.5 text-sm ${b.mine ? 'bg-primary-lighter' : ''}`}>
                    <span className="flex items-center gap-2">
                      <span className={`font-medium ${b.mine ? 'text-primary-dark' : 'text-ink'}`}>{b.bidder}</span>
                      {b.isAuto && <span className="bg-surface-alt px-1.5 py-0.5 text-[11px] text-muted-foreground" title="Placed automatically by a proxy (max) bid">auto</span>}
                      {b.status === 'LEADING' && <span className="text-[11px] font-medium text-primary">leading</span>}
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="tnum font-semibold text-ink">{formatINR(b.amountMinor)}</span>
                      <span className="tnum w-14 text-right text-xs text-muted-2">{new Date(b.placedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="border border-border p-6">
            <div className="text-sm text-muted-foreground">Current bid</div>
            <div className="tnum text-4xl font-bold text-ink">{formatINR(a.currentPriceMinor)}</div>
            <div className="mt-4 text-sm text-muted-foreground">{c.ended ? 'Auction ended' : 'Ends in'}</div>
            <div className="mt-2"><Countdown days={c.d} hours={c.h} minutes={c.m} seconds={c.s} size={56} /></div>
            <div className="mt-3 text-xs text-muted-foreground">Minimum next bid <strong className="text-ink">{formatINR(a.minNextBidMinor)}</strong></div>
            {a.status === 'LIVE' && !c.ended && (
              <div className="mt-5 flex flex-col gap-3">
                {buyNowAvailable && (
                  <>
                    <div className="flex flex-col gap-2 border border-primary bg-primary-lighter p-4">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-ink"><Icon name="box" size={15} /> Buy it now</span>
                        <span className="tnum text-xl font-bold text-primary-dark">{formatINR(a.buyNowPriceMinor)}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">Skip the bidding — purchase instantly and end the auction.</p>
                      {!user ? (
                        <Link href={`/signin?next=/auctions/${id}`}><Button variant="dark" className="h-11 w-full">Sign in to buy now</Button></Link>
                      ) : (
                        <Button variant="dark" className="h-11 w-full" onClick={buyNow} disabled={buyingNow}><Icon name="box" size={16} /> {buyingNow ? 'Purchasing…' : 'Buy it now'}</Button>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-muted-2"><span className="h-px flex-1 bg-border" /> or place a bid <span className="h-px flex-1 bg-border" /></div>
                  </>
                )}
                {!user ? (
                  <Link href={`/signin?next=/auctions/${id}`}><Button variant="primary" className="h-[52px] w-full">Sign in to bid</Button></Link>
                ) : (
                  <>
                    {/* Wallet strip — you can only bid what your wallet can back (Groww-style). */}
                    <div className="flex items-center justify-between border border-border bg-surface-alt px-3.5 py-2.5 text-sm">
                      <span className="flex items-center gap-1.5 text-muted-foreground"><Icon name="lock" size={14} /> Wallet available</span>
                      <span className="tnum font-semibold text-ink">{formatINR(elig?.availableMinor)}</span>
                    </div>
                    {(elig?.blockedHereMinor ?? 0) > 0 && (
                      <p className="-mt-1 text-xs text-primary-dark">{formatINR(elig?.blockedHereMinor)} of your wallet is blocked on this auction (you are leading).</p>
                    )}
                    {!canAfford ? (
                      <>
                        <p className="text-sm text-muted-foreground">Your wallet balance is below the minimum next bid of {formatINR(a.minNextBidMinor)}. Add money to bid.</p>
                        <Link href="/buyer/wallet"><Button variant="primary" className="h-[52px] w-full"><Icon name="lock" size={16} /> Add money to wallet</Button></Link>
                      </>
                    ) : (
                      <>
                        <div>
                          <NumberInput prefix="₹" value={amount} error={bidErr} className="h-[52px] text-lg font-bold" onChange={(e) => { setAmount(e.target.value); setBidErr(null); }} />
                          <FieldError error={bidErr} />
                          <p className="mt-1 text-xs text-muted-2">You can bid up to {formatINR(elig?.spendableMinor)}. The amount is blocked while you lead and deducted only if you win.</p>
                        </div>
                        <Button variant="primary" className="h-[52px] w-full" onClick={placeBid} disabled={busy}><Icon name="gavel" size={16} /> {busy ? 'Placing…' : 'Place bid'}</Button>
                      </>
                    )}
                  </>
                )}
                <FormSuccess message={msg.ok} />
                <FormError error={msg.err} />
              </div>
            )}
          </div>
          <div className="flex flex-col gap-3 bg-ink-surface p-6 text-ink-foreground">
            <div className="flex items-center gap-2 font-bold text-white"><Icon name="lock" size={18} strokeWidth={2} className="text-primary" /> Protected payment</div>
            <p className="text-sm text-ink-muted">If you win, your payment is held in escrow and released to the seller only after delivery and a 3-day inspection window with no dispute.</p>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
