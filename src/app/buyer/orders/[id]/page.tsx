'use client';
import { use, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Panel, StatusBadge } from '@/components/ui/Dashboard';
import { FormError, FormSuccess, Textarea, Input, Select, FormField } from '@/components/ui/Form';
import { StatusBadge as Badge } from '@/components/ui/Dashboard';
import { cn } from '@/lib/cn';
import { formatINR } from '@/lib/money';
import { ordersApi, disputesApi } from '@/lib/api';

const DISPUTE_REASONS = [
  { value: 'NOT_RECEIVED', label: 'Item not received' },
  { value: 'DAMAGED', label: 'Arrived damaged' },
  { value: 'NOT_AS_DESCRIBED', label: 'Not as described' },
  { value: 'COUNTERFEIT', label: 'Counterfeit / fake' },
  { value: 'OTHER', label: 'Other' },
];

const STEP_ORDER = ['created', 'paid', 'shipped', 'delivered', 'released'];
const STEP_LABEL: Record<string, string> = { created: 'Order placed', paid: 'Paid (held in escrow)', shipped: 'Shipped by seller', delivered: 'Delivered', released: 'Completed & released' };

export default function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: o, refetch } = useQuery({ queryKey: ['order', id], queryFn: () => ordersApi.detail(id) });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [carrier, setCarrier] = useState('');
  const [tracking, setTracking] = useState('');
  const [showDispute, setShowDispute] = useState(false);
  const [dReason, setDReason] = useState('NOT_RECEIVED');
  const [dDesc, setDDesc] = useState('');
  const [dErr, setDErr] = useState<string | null>(null);
  const [reviewMsg, setReviewMsg] = useState<{ ok?: string; err?: string }>({});
  const act = async (fn: () => Promise<unknown>) => { setBusy(true); setErr(null); try { await fn(); refetch(); } catch (e) { setErr((e as { detail?: string }).detail ?? 'Action failed'); } finally { setBusy(false); } };
  const openDispute = async () => {
    if (dDesc.trim().length < 10) { setDErr('Please describe the problem (at least 10 characters)'); return; }
    setBusy(true); setDErr(null);
    try { await disputesApi.open(id, dReason, dDesc.trim()); setShowDispute(false); refetch(); }
    catch (e) { setDErr((e as { detail?: string }).detail ?? 'Could not open dispute'); }
    finally { setBusy(false); }
  };
  const submitReview = async () => {
    if (rating < 1) { setReviewMsg({ err: 'Pick a star rating' }); return; }
    setBusy(true); setReviewMsg({});
    try { await ordersApi.review(id, rating, comment); setReviewMsg({ ok: 'Thanks — your review was submitted.' }); refetch(); }
    catch (e) { setReviewMsg({ err: (e as { detail?: string }).detail ?? 'Could not submit review' }); }
    finally { setBusy(false); }
  };

  if (!o) return <DashboardShell title="Order"><p className="text-muted-foreground">Loading…</p></DashboardShell>;

  const events: { type: string; to_status?: string; created_at?: string }[] = o.events ?? [];
  const doneTypes = new Set(events.map((e) => e.type));

  return (
    <DashboardShell
      title="Order details"
      subtitle={o.id}
      actions={<Link href="/buyer/orders"><Button variant="outline" className="h-10"><Icon name="arrow-left" size={15} /> All orders</Button></Link>}
    >
      <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Left: summary + progress */}
        <div className="flex flex-col gap-6">
          <Panel>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Order total</div>
                <div className="tnum mt-1 font-display text-3xl text-ink">{formatINR(o.totalPayableMinor)}</div>
                <div className="mt-1 text-xs text-muted-2">Item {formatINR(o.itemPriceMinor)}</div>
              </div>
              <StatusBadge status={o.status} />
            </div>
            {/* Buyer actions */}
            {o.role === 'buyer' && (o.status === 'AWAITING_PAYMENT' || o.status === 'SHIPPED' || o.status === 'INSPECTION') && (
              <div className="mt-5 flex flex-wrap gap-3 border-t border-border pt-5">
                {o.status === 'AWAITING_PAYMENT' && <Button variant="primary" onClick={() => act(() => ordersApi.pay(id, crypto.randomUUID()))} disabled={busy}>Pay now</Button>}
                {o.status === 'SHIPPED' && <Button variant="primary" onClick={() => act(() => ordersApi.confirmDelivery(id))} disabled={busy}><Icon name="box" size={16} /> Confirm delivery</Button>}
                {o.status === 'INSPECTION' && <Button variant="primary" onClick={() => act(() => ordersApi.accept(id))} disabled={busy}><Icon name="check" size={16} /> Accept item & release</Button>}
              </div>
            )}
            {/* Seller ship action */}
            {o.role === 'seller' && o.status === 'PAID_HELD' && (
              <div className="mt-5 border-t border-border pt-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-medium text-ink"><Icon name="box" size={16} /> Ship this order</div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="Carrier (e.g. BlueDart)" />
                  <Input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Tracking number" />
                </div>
                <Button variant="primary" className="mt-3" disabled={busy || carrier.trim().length < 2 || tracking.trim().length < 3}
                  onClick={() => act(() => ordersApi.ship(id, carrier.trim(), tracking.trim()))}><Icon name="box" size={16} /> Mark as shipped</Button>
              </div>
            )}
            {o.role === 'seller' && ['SHIPPED', 'INSPECTION'].includes(o.status) && (
              <p className="mt-5 border-t border-border pt-5 text-sm text-muted-foreground">Shipped — waiting for the buyer to confirm delivery and release payment.</p>
            )}
            <div className="mt-4"><FormError error={err} /></div>
          </Panel>

          {/* Dispute banner / report-a-problem */}
          {o.disputeId ? (
            <div className="flex items-center justify-between gap-3 border-l-2 border-danger bg-danger-lighter px-4 py-3">
              <span className="flex items-center gap-2 text-sm text-danger"><Icon name="shield" size={16} /> A dispute is open on this order.</span>
              <div className="flex items-center gap-3"><Badge status={String(o.disputeStatus)} /><Link href={`/buyer/disputes/${o.disputeId}`} className="text-sm font-semibold text-danger underline">View</Link></div>
            </div>
          ) : o.canDispute && o.role === 'buyer' ? (
            <Panel title="Something wrong?" icon="shield">
              {!showDispute ? (
                <Button variant="outline" onClick={() => setShowDispute(true)}>Report a problem</Button>
              ) : (
                <div className="flex flex-col gap-3">
                  <FormField label="What's the issue?" required>
                    <Select value={dReason} onChange={(e) => setDReason(e.target.value)} options={DISPUTE_REASONS} />
                  </FormField>
                  <FormField label="Describe the problem" required>
                    <Textarea value={dDesc} onChange={(e) => { setDDesc(e.target.value); setDErr(null); }} placeholder="Tell us what went wrong…" />
                  </FormField>
                  <div className="flex gap-2">
                    <Button variant="danger" onClick={openDispute} disabled={busy}>Open dispute</Button>
                    <Button variant="outline" onClick={() => setShowDispute(false)}>Cancel</Button>
                  </div>
                  <FormError error={dErr} />
                </div>
              )}
            </Panel>
          ) : null}

          <Panel title="Progress" icon="clock">
            <ol className="flex flex-col">
              {STEP_ORDER.map((step, i) => {
                const done = doneTypes.has(step);
                const ev = events.find((e) => e.type === step);
                return (
                  <li key={step} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className={done ? 'flex h-7 w-7 items-center justify-center bg-primary text-primary-foreground' : 'flex h-7 w-7 items-center justify-center border border-border bg-background text-muted-2'}>
                        {done ? <Icon name="check" size={14} /> : <span className="text-xs">{i + 1}</span>}
                      </span>
                      {i < STEP_ORDER.length - 1 && <span className={done ? 'my-1 w-px flex-1 bg-primary' : 'my-1 w-px flex-1 bg-border'} style={{ minHeight: 18 }} />}
                    </div>
                    <div className="pb-4">
                      <div className={done ? 'text-sm font-medium text-ink' : 'text-sm text-muted-foreground'}>{STEP_LABEL[step]}</div>
                      {ev?.created_at && <div className="text-xs text-muted-2">{new Date(ev.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </Panel>

          {/* Review (buyers/sellers of a completed order) */}
          {o.canReview && (
            <Panel title="Rate this transaction" icon="check">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} onClick={() => setRating(n)} aria-label={`${n} star`}
                    className={cn('text-2xl leading-none transition-colors', (hover || rating) >= n ? 'text-warning' : 'text-muted-2 hover:text-warning')}>★</button>
                ))}
                <span className="ml-2 text-sm text-muted-foreground">{rating ? `${rating}/5` : 'Tap to rate'}</span>
              </div>
              <Textarea className="mt-4" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Share how the transaction went (optional)…" maxLength={1000} />
              <Button variant="primary" className="mt-4" onClick={submitReview} disabled={busy}>Submit review</Button>
              <div className="mt-3"><FormSuccess message={reviewMsg.ok} /><FormError error={reviewMsg.err} /></div>
            </Panel>
          )}
          {o.reviewed && !o.canReview && (
            <Panel><p className="flex items-center gap-2 text-sm text-primary-dark"><Icon name="check" size={16} /> You&apos;ve reviewed this transaction. Thanks!</p></Panel>
          )}
        </div>

        {/* Right: escrow explainer */}
        <div className="flex flex-col gap-4 self-start bg-ink-surface p-6 text-ink-foreground">
          <div className="flex items-center gap-2 font-bold text-white"><Icon name="lock" size={18} className="text-primary" /> Protected payment</div>
          <p className="text-sm leading-relaxed text-ink-muted">Your payment is held in escrow and released to the seller only after delivery and a 3-day inspection window with no dispute — so you only pay for what you actually receive.</p>
        </div>
      </div>
    </DashboardShell>
  );
}
