'use client';
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Filter, Input, NumberInput, FormField, FormError, FormSuccess } from '@/components/ui/Form';
import { StatCard, Panel, EmptyState, StatusBadge } from '@/components/ui/Dashboard';
import { formatINR } from '@/lib/money';
import { adminApi } from '@/lib/api';

const SELLER_STATUS = [
  { value: 'PENDING_REVIEW', label: 'Pending review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

const TABS = [
  { key: 'queues', label: 'Review queues', icon: 'grid' },
  { key: 'users', label: 'Users', icon: 'user' },
  { key: 'fraud', label: 'Fraud flags', icon: 'shield' },
  { key: 'audit', label: 'Audit log', icon: 'clock' },
  { key: 'reports', label: 'Reports', icon: 'trending-up' },
  { key: 'settings', label: 'Settings', icon: 'wallet' },
  { key: 'flags', label: 'Feature flags', icon: 'filter' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

/* ------------------------------------------------------------------ Users */
interface AdminUser { id: string; email: string; status: string; trustLevel: number; riskScore: number; reputationScore: number; mfaEnabled: boolean; roles: string[]; lastLoginAt: string | null; createdAt: string }
const USER_STATUS = [
  { value: '', label: 'All statuses' }, { value: 'ACTIVE', label: 'Active' },
  { value: 'PENDING', label: 'Pending' }, { value: 'SUSPENDED', label: 'Suspended' },
];
function UsersTab() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const params = useMemo(() => { const p: Record<string, string> = {}; if (q.trim()) p.q = q.trim(); if (status) p.status = status; return p; }, [q, status]);
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery<{ users: AdminUser[]; nextCursor: string | null }>({
    queryKey: ['admin-users', params],
    queryFn: ({ pageParam }) => adminApi.users({ ...params, ...(pageParam ? { cursor: String(pageParam) } : {}) }),
    initialPageParam: '',
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  const act = useMutation({
    mutationFn: ({ id, action, reason }: { id: string; action: 'SUSPEND' | 'REINSTATE' | 'FORCE_LOGOUT'; reason: string }) => adminApi.manageUser(id, action, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });
  const users = data?.pages.flatMap((p) => p.users) ?? [];
  return (
    <Panel title="User directory" icon="user" bodyClassName="p-0"
      actions={<div className="flex items-center gap-2"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search email…" className="h-9 w-44" icon="search" /><Filter label="Status" value={status} onChange={setStatus} options={USER_STATUS} /></div>}>
      {isLoading ? <div className="p-6 text-sm text-muted-foreground">Loading…</div>
        : users.length === 0 ? <EmptyState icon="user" title="No users match" />
        : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th className="px-5 py-2.5 font-semibold">User</th><th className="px-3 py-2.5 font-semibold">Status</th>
              <th className="px-3 py-2.5 font-semibold">Trust</th><th className="px-3 py-2.5 font-semibold">Risk</th>
              <th className="px-3 py-2.5 font-semibold">Last login</th><th className="px-5 py-2.5 text-right font-semibold">Actions</th>
            </tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3">
                    <div className="font-medium text-ink">{u.email}</div>
                    <div className="mt-0.5 flex flex-wrap gap-1">{(u.roles ?? []).map((r) => <span key={r} className="bg-surface-alt px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{r}</span>)}{u.mfaEnabled && <span className="bg-primary-lighter px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary-dark">2FA</span>}</div>
                  </td>
                  <td className="px-3 py-3"><StatusBadge status={u.status} /></td>
                  <td className="px-3 py-3 tnum text-ink">L{u.trustLevel}</td>
                  <td className="px-3 py-3 tnum"><span className={u.riskScore >= 70 ? 'font-semibold text-danger' : 'text-muted-foreground'}>{u.riskScore ?? 0}</span></td>
                  <td className="px-3 py-3 text-xs text-muted-foreground">{fmtDate(u.lastLoginAt)}</td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-2">
                      {u.status === 'SUSPENDED'
                        ? <Button variant="primary" className="h-8" onClick={() => act.mutate({ id: u.id, action: 'REINSTATE', reason: 'Reinstated via admin console' })}>Reinstate</Button>
                        : <Button variant="danger" className="h-8" onClick={() => { const reason = window.prompt(`Suspend ${u.email}? Reason:`); if (reason && reason.trim().length >= 3) act.mutate({ id: u.id, action: 'SUSPEND', reason: reason.trim() }); }}>Suspend</Button>}
                      <Button variant="outline" className="h-8" onClick={() => act.mutate({ id: u.id, action: 'FORCE_LOGOUT', reason: 'Force logout via admin console' })}>Force logout</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {hasNextPage && (
            <div className="border-t border-border p-4 text-center">
              <Button variant="outline" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>{isFetchingNextPage ? 'Loading…' : 'Load more'}</Button>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ Fraud flags */
function FraudTab() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('OPEN');
  const { data } = useQuery<{ flags: Record<string, unknown>[] }>({ queryKey: ['admin-fraud', status], queryFn: () => adminApi.fraudFlags(status) });
  const review = useMutation({
    mutationFn: ({ id, decision, notes }: { id: string; decision: 'CONFIRMED' | 'DISMISSED'; notes: string }) => adminApi.reviewFraudFlag(id, decision, notes),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-fraud'] }),
  });
  const flags = data?.flags ?? [];
  return (
    <Panel title="Fraud & risk flags" icon="shield" bodyClassName="p-0"
      actions={<Filter label="Status" value={status} onChange={setStatus} options={[{ value: 'OPEN', label: 'Open' }, { value: 'CONFIRMED', label: 'Confirmed' }, { value: 'DISMISSED', label: 'Dismissed' }]} />}>
      {flags.length === 0 ? <EmptyState icon="shield" title="No flags in this status" /> : (
        <div className="divide-y divide-border">
          {flags.map((f) => (
            <div key={String(f.id)} className="flex flex-col gap-2 px-5 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2"><StatusBadge status={String(f.status)} /><span className="font-medium text-ink">{String(f.type ?? f.rule ?? 'Risk signal').replace(/_/g, ' ')}</span>{f.score != null && <span className="tnum text-xs text-muted-2">score {String(f.score)}</span>}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">{String(f.email ?? f.userId ?? '')}{f.reason ? ` · ${String(f.reason)}` : ''}</div>
              </div>
              {String(f.status) === 'OPEN' && (
                <div className="flex shrink-0 gap-2">
                  <Button variant="danger" className="h-9" onClick={() => { const notes = window.prompt('Notes (confirm fraud):') ?? ''; review.mutate({ id: String(f.id), decision: 'CONFIRMED', notes }); }}>Confirm</Button>
                  <Button variant="outline" className="h-9" onClick={() => { const notes = window.prompt('Notes (dismiss):') ?? ''; review.mutate({ id: String(f.id), decision: 'DISMISSED', notes }); }}>Dismiss</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ Audit log */
function AuditTab() {
  const [entityType, setEntityType] = useState('');
  const params = useMemo<Record<string, string>>(() => { const p: Record<string, string> = {}; if (entityType) p.entityType = entityType; return p; }, [entityType]);
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery<{ logs: Record<string, unknown>[]; nextCursor: string | null }>({
    queryKey: ['admin-audit', params],
    queryFn: ({ pageParam }) => adminApi.auditLogs({ ...params, ...(pageParam ? { cursor: String(pageParam) } : {}) }),
    initialPageParam: '',
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  const logs = data?.pages.flatMap((p) => p.logs) ?? [];
  return (
    <Panel title="Audit log" icon="clock" bodyClassName="p-0"
      actions={<Filter label="Entity" value={entityType} onChange={setEntityType} options={[{ value: '', label: 'All' }, { value: 'user', label: 'User' }, { value: 'order', label: 'Order' }, { value: 'dispute', label: 'Dispute' }, { value: 'auction', label: 'Auction' }, { value: 'feature_flag', label: 'Feature flag' }]} />}>
      {isLoading ? <div className="p-6 text-sm text-muted-foreground">Loading…</div>
        : logs.length === 0 ? <EmptyState icon="clock" title="No audit entries" />
        : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th className="px-5 py-2.5 font-semibold">When</th><th className="px-3 py-2.5 font-semibold">Action</th>
              <th className="px-3 py-2.5 font-semibold">Entity</th><th className="px-3 py-2.5 font-semibold">Actor</th><th className="px-5 py-2.5 font-semibold">Reason</th>
            </tr></thead>
            <tbody>
              {logs.map((l) => (
                <tr key={String(l.id)} className="border-b border-border last:border-0">
                  <td className="px-5 py-2.5 text-xs text-muted-foreground">{fmtDate(l.createdAt as string)}</td>
                  <td className="px-3 py-2.5"><span className="font-mono text-xs text-ink">{String(l.action)}</span></td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{String(l.entityType ?? '—')}{l.entityId != null ? ` #${String(l.entityId)}` : ''}</td>
                  <td className="px-3 py-2.5 text-xs text-muted-2">{l.actorEmail ? String(l.actorEmail) : (l.actorUserId != null ? `#${String(l.actorUserId)}` : 'system')}</td>
                  <td className="px-5 py-2.5 text-xs text-muted-foreground">{String(l.reason ?? '')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {hasNextPage && (
            <div className="border-t border-border p-4 text-center">
              <Button variant="outline" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>{isFetchingNextPage ? 'Loading…' : 'Load more'}</Button>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ Reports */
function ReportsTab() {
  const [busy, setBusy] = useState<string | null>(null);
  const reports = [
    { name: 'orders', label: 'Orders', hint: 'All orders with price, fee and status', icon: 'box' },
    { name: 'disputes', label: 'Disputes', hint: 'Disputes with reason, status and resolution', icon: 'shield' },
    { name: 'users', label: 'Users', hint: 'Users with trust, risk and reputation', icon: 'user' },
  ];
  const download = async (name: string) => { setBusy(name); try { await adminApi.downloadReport(name); } finally { setBusy(null); } };
  return (
    <Panel title="Export reports (CSV)" icon="trending-up">
      <p className="mb-4 text-sm text-muted-foreground">Download platform data as spreadsheet-safe CSV (formula-injection neutralised).</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {reports.map((r) => (
          <div key={r.name} className="flex flex-col gap-3 border border-border bg-background p-4">
            <span className="flex h-9 w-9 items-center justify-center bg-surface-alt text-muted-foreground"><Icon name={r.icon} size={18} /></span>
            <div><div className="font-semibold text-ink">{r.label}</div><div className="text-xs text-muted-foreground">{r.hint}</div></div>
            <Button variant="outline" onClick={() => download(r.name)} disabled={busy === r.name}><Icon name="upload" size={15} /> {busy === r.name ? 'Preparing…' : 'Download CSV'}</Button>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ Platform settings (fees & limits) */
type SettingsMap = Record<string, { value: unknown; description: string }>;
function PlatformSettingsTab() {
  const qc = useQueryClient();
  const { data } = useQuery<SettingsMap>({ queryKey: ['admin-settings'], queryFn: adminApi.settings });

  // Fees are stored in basis points; the UI edits whole percentages.
  const sellerBps = Number(data?.['fee.seller_bps']?.value ?? 0);
  const buyerBps = Number(data?.['fee.buyer_bps']?.value ?? 0);
  const thresholdMinor = Number(data?.['auction.high_value_threshold_minor']?.value ?? 0);
  const depositPct = Number(data?.['deposit.default_percent']?.value ?? 0);
  const deadlines = (data?.['order.deadlines']?.value ?? {}) as { paymentHours?: number; shippingDays?: number; inspectionDays?: number; sellerResponseDays?: number };

  const [sellerPct, setSellerPct] = useState('');
  const [buyerPct, setBuyerPct] = useState('');
  const [threshold, setThreshold] = useState('');   // in rupees
  const [deposit, setDeposit] = useState('');
  const [paymentHours, setPaymentHours] = useState('');
  const [shippingDays, setShippingDays] = useState('');
  const [inspectionDays, setInspectionDays] = useState('');
  const [sellerResponseDays, setSellerResponseDays] = useState('');
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setSellerPct(String(sellerBps / 100));
    setBuyerPct(String(buyerBps / 100));
    setThreshold(String(thresholdMinor / 100));
    setDeposit(String(depositPct));
    setPaymentHours(String(deadlines.paymentHours ?? 48));
    setShippingDays(String(deadlines.shippingDays ?? 5));
    setInspectionDays(String(deadlines.inspectionDays ?? 3));
    setSellerResponseDays(String(deadlines.sellerResponseDays ?? 3));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, sellerBps, buyerBps, thresholdMinor, depositPct]);

  const save = async (which: string, updates: { key: string; value: unknown }[], reason: string) => {
    setBusy(which); setMsg({});
    try {
      for (const u of updates) await adminApi.updateSetting(u.key, u.value, reason);
      await qc.invalidateQueries({ queryKey: ['admin-settings'] });
      setMsg({ ok: 'Saved.' });
    } catch (e) {
      setMsg({ err: (e as { detail?: string }).detail ?? 'Could not save' });
    } finally { setBusy(null); }
  };

  const sPct = Number(sellerPct); const bPct = Number(buyerPct);
  const feesValid = Number.isFinite(sPct) && Number.isFinite(bPct) && sPct >= 0 && sPct <= 100 && bPct >= 0 && bPct <= 100;
  // Live preview on a ₹10,000 sale.
  const sample = 10_000;
  const previewSellerFee = Math.round((sample * sPct) / 100);
  const previewBuyerFee = Math.round((sample * bPct) / 100);

  return (
    <div className="flex flex-col gap-6">
      <Panel title="Platform fees" icon="wallet" description="What the platform charges on each completed sale. Stored as basis points; shown as percentages.">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <FormField label="Seller fee" required hint="Taken from the seller's payout when the sale completes.">
            <NumberInput value={sellerPct} suffix="%" onChange={(e) => setSellerPct(e.target.value)} />
          </FormField>
          <FormField label="Buyer fee" required hint="Added on top of the winning price the buyer pays. 0 = no buyer premium.">
            <NumberInput value={buyerPct} suffix="%" onChange={(e) => setBuyerPct(e.target.value)} />
          </FormField>
        </div>
        {/* Worked preview */}
        <div className="mt-4 border border-border bg-surface-alt p-4 text-sm">
          <div className="mb-2 font-semibold text-ink">On a {formatINR(sample * 100)} sale</div>
          <div className="flex flex-wrap gap-x-8 gap-y-1 text-muted-foreground">
            <span>Buyer pays <strong className="tnum text-ink">{formatINR((sample + previewBuyerFee) * 100)}</strong></span>
            <span>Seller receives <strong className="tnum text-ink">{formatINR((sample - previewSellerFee) * 100)}</strong></span>
            <span>Platform keeps <strong className="tnum text-primary-dark">{formatINR((previewSellerFee + previewBuyerFee) * 100)}</strong></span>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <Button variant="primary" disabled={!feesValid || busy === 'fees'}
            onClick={() => save('fees', [
              { key: 'fee.seller_bps', value: Math.round(sPct * 100) },
              { key: 'fee.buyer_bps', value: Math.round(bPct * 100) },
            ], 'Updated platform fees via admin console')}>
            {busy === 'fees' ? 'Saving…' : 'Save fees'}
          </Button>
          {!feesValid && <span className="text-xs text-danger">Enter percentages between 0 and 100.</span>}
        </div>
      </Panel>

      <Panel title="Auction limits" icon="shield" description="Thresholds that gate high-value auctions and deposits.">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-3">
            <FormField label="High-value threshold" required hint="Auctions at or above this value require identity-verified (L2) bidders.">
              <NumberInput prefix="₹" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
            </FormField>
            <Button variant="outline" className="self-start" disabled={busy === 'threshold' || !(Number(threshold) >= 0)}
              onClick={() => save('threshold', [{ key: 'auction.high_value_threshold_minor', value: Math.round(Number(threshold) * 100) }], 'Updated high-value threshold via admin console')}>
              {busy === 'threshold' ? 'Saving…' : 'Save threshold'}
            </Button>
          </div>
          <div className="flex flex-col gap-3">
            <FormField label="Default deposit" required hint="Security-deposit percentage for high-value auctions.">
              <NumberInput value={deposit} suffix="%" onChange={(e) => setDeposit(e.target.value)} />
            </FormField>
            <Button variant="outline" className="self-start" disabled={busy === 'deposit' || !(Number(deposit) >= 0 && Number(deposit) <= 100)}
              onClick={() => save('deposit', [{ key: 'deposit.default_percent', value: Number(deposit) }], 'Updated default deposit via admin console')}>
              {busy === 'deposit' ? 'Saving…' : 'Save deposit'}
            </Button>
          </div>
        </div>
      </Panel>

      <Panel title="Order deadlines" icon="clock" description="How long each step of an order has before it auto-progresses.">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="Payment window" required hint="Hours to pay before an unpaid order defaults.">
            <NumberInput value={paymentHours} suffix="hrs" onChange={(e) => setPaymentHours(e.target.value)} />
          </FormField>
          <FormField label="Shipping window" required hint="Days for the seller to ship after payment.">
            <NumberInput value={shippingDays} suffix="days" onChange={(e) => setShippingDays(e.target.value)} />
          </FormField>
          <FormField label="Inspection window" required hint="Days the buyer has to inspect before funds auto-release.">
            <NumberInput value={inspectionDays} suffix="days" onChange={(e) => setInspectionDays(e.target.value)} />
          </FormField>
          <FormField label="Seller response" required hint="Days the seller has to respond to a dispute.">
            <NumberInput value={sellerResponseDays} suffix="days" onChange={(e) => setSellerResponseDays(e.target.value)} />
          </FormField>
        </div>
        <div className="mt-4">
          <Button variant="primary" disabled={busy === 'deadlines' || ![paymentHours, shippingDays, inspectionDays, sellerResponseDays].every((v) => Number(v) > 0)}
            onClick={() => save('deadlines', [{
              key: 'order.deadlines',
              value: { paymentHours: Number(paymentHours), shippingDays: Number(shippingDays), inspectionDays: Number(inspectionDays), sellerResponseDays: Number(sellerResponseDays) },
            }], 'Updated order deadlines via admin console')}>
            {busy === 'deadlines' ? 'Saving…' : 'Save deadlines'}
          </Button>
        </div>
      </Panel>

      <div><FormSuccess message={msg.ok} /><FormError error={msg.err} /></div>
    </div>
  );
}

/* ------------------------------------------------------------------ Feature flags */
function FeatureFlagsTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{ flags: { key: string; enabled: number | boolean; updated_at: string }[] }>({ queryKey: ['admin-flags'], queryFn: adminApi.featureFlags });
  const setFlag = useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) => adminApi.setFeatureFlag(key, enabled),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-flags'] }),
  });
  const flags = data?.flags ?? [];
  return (
    <Panel title="Feature flags" icon="filter" bodyClassName="p-0">
      {isLoading ? <div className="p-6 text-sm text-muted-foreground">Loading…</div>
        : flags.length === 0 ? <EmptyState icon="filter" title="No feature flags defined" />
        : (
        <ul className="divide-y divide-border">
          {flags.map((f) => {
            const on = Boolean(f.enabled);
            return (
              <li key={f.key} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div><div className="font-mono text-sm text-ink">{f.key}</div><div className="text-xs text-muted-foreground">Updated {fmtDate(f.updated_at)}</div></div>
                <button type="button" role="switch" aria-checked={on} onClick={() => setFlag.mutate({ key: f.key, enabled: !on })}
                  className={`relative h-6 w-11 shrink-0 border transition ${on ? 'border-primary bg-primary' : 'border-border bg-surface-alt'}`}>
                  <span className={`absolute top-0.5 h-4 w-4 bg-white transition-all ${on ? 'left-[26px]' : 'left-0.5'}`} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ Page */
export default function AdminPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<TabKey>('queues');
  const { data: d } = useQuery({ queryKey: ['admin-dash'], queryFn: adminApi.dashboard });
  const { data: recon } = useQuery({ queryKey: ['admin-recon'], queryFn: adminApi.reconciliation });
  const { data: listings } = useQuery({ queryKey: ['admin-listings'], queryFn: () => adminApi.listings() });
  const { data: auctions } = useQuery({ queryKey: ['admin-pending-auctions'], queryFn: adminApi.pendingAuctions });
  const [sellerStatus, setSellerStatus] = useState('PENDING_REVIEW');
  const { data: sellers } = useQuery({ queryKey: ['admin-sellers', sellerStatus], queryFn: () => adminApi.sellerApplications(sellerStatus) });
  const approveListing = useMutation({ mutationFn: (id: string) => adminApi.reviewListing(id, 'APPROVED', 'approved via admin console'), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-listings'] }) });
  const approveAuction = useMutation({ mutationFn: (id: string) => adminApi.approveAuction(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-pending-auctions'] }) });
  const reviewSeller = useMutation({
    mutationFn: ({ id, decision, reason }: { id: string; decision: string; reason: string }) => adminApi.reviewSellerApplication(id, decision, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-sellers'] }),
  });
  const { data: verifs } = useQuery({ queryKey: ['admin-verifs'], queryFn: () => adminApi.verifications('SUBMITTED') });
  const reviewVerif = useMutation({
    mutationFn: ({ id, decision, reason }: { id: string; decision: string; reason: string }) => adminApi.reviewVerification(id, decision, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-verifs'] }),
  });
  const { data: disputes } = useQuery({ queryKey: ['admin-disputes'], queryFn: () => adminApi.disputes() });
  const resolveDispute = useMutation({
    mutationFn: ({ id, resolution, reason }: { id: string; resolution: string; reason: string }) => adminApi.resolveDispute(id, resolution, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-disputes'] }),
  });

  const listingRows = listings?.listings ?? [];
  const auctionRows = auctions?.items ?? [];
  const sellerRows = sellers ?? [];

  return (
    <DashboardShell
      title="Admin console"
      subtitle="Platform health, review queues and ledger integrity."
      actions={<span className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${recon?.balanced ? 'bg-primary-lighter text-primary-dark' : 'bg-danger-lighter text-danger'}`}><Icon name={recon?.balanced ? 'check' : 'shield'} size={14} /> Ledger {recon?.balanced ? 'balanced Σ=0' : 'imbalance'}</span>}
    >
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Users" value={d?.users ?? '—'} icon="user" />
        <StatCard label="Active auctions" value={d?.activeAuctions ?? '—'} icon="gavel" />
        <StatCard label="Completed" value={d?.completedAuctions ?? '—'} icon="check" />
        <StatCard label="Open disputes" value={d?.openDisputes ?? '—'} icon="shield" />
        <StatCard label="Held funds" value={formatINR(d?.heldFundsMinor)} icon="lock" />
        <StatCard label="Platform fees" value={formatINR(d?.platformFeesMinor)} icon="trending-up" accent />
      </div>

      {/* Tab bar */}
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex shrink-0 items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition ${tab === t.key ? 'border-primary text-ink' : 'border-transparent text-muted-foreground hover:text-ink'}`}>
            <Icon name={t.icon} size={15} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'users' && <div className="mt-6"><UsersTab /></div>}
      {tab === 'fraud' && <div className="mt-6"><FraudTab /></div>}
      {tab === 'audit' && <div className="mt-6"><AuditTab /></div>}
      {tab === 'reports' && <div className="mt-6"><ReportsTab /></div>}
      {tab === 'settings' && <div className="mt-6"><PlatformSettingsTab /></div>}
      {tab === 'flags' && <div className="mt-6"><FeatureFlagsTab /></div>}

      {tab === 'queues' && (
        <>
          {/* Review queues */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Panel title="Listings awaiting review" icon="tag" bodyClassName="p-0">
              {listingRows.length === 0 ? <EmptyState icon="tag" title="No listings pending" /> : (
                <div className="divide-y divide-border">
                  {listingRows.map((l: Record<string, unknown>) => (
                    <div key={String(l.id)} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm">
                      <span className="min-w-0 truncate font-medium text-ink">{String(l.title)}</span>
                      <span className="tnum shrink-0 text-muted-foreground">{formatINR(l.estimatedValueMinor as number)}</span>
                      <Button variant="primary" className="h-9 shrink-0" onClick={() => approveListing.mutate(String(l.id))}>Approve</Button>
                    </div>
                  ))}
                </div>
              )}
            </Panel>

            <Panel title="Auctions awaiting approval" icon="gavel" bodyClassName="p-0">
              {auctionRows.length === 0 ? <EmptyState icon="gavel" title="No auctions pending" /> : (
                <div className="divide-y divide-border">
                  {auctionRows.map((a: Record<string, unknown>) => (
                    <div key={String(a.id)} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm">
                      <span className="min-w-0 truncate font-medium text-ink">{String(a.title)}</span>
                      <span className="tnum shrink-0 text-muted-foreground">{formatINR(a.currentPriceMinor as number)}</span>
                      <Button variant="primary" className="h-9 shrink-0" onClick={() => approveAuction.mutate(String(a.id))}>Approve</Button>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>

          {/* Identity verifications */}
          <div className="mt-6">
            <Panel title="Identity & document verifications" icon="user" bodyClassName="p-0">
              {(verifs?.requests ?? []).length === 0 ? <EmptyState icon="user" title="No verifications pending" /> : (verifs?.requests ?? []).map((v: Record<string, unknown>) => (
                <div key={String(v.id)} className="flex items-center justify-between gap-3 border-t border-border px-5 py-3.5 text-sm first:border-t-0">
                  <div>
                    <span className="font-medium text-ink">{String(v.email)}</span>
                    <span className="ml-2 bg-surface-alt px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{String(v.type)}</span>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button variant="primary" className="h-9" onClick={() => reviewVerif.mutate({ id: String(v.id), decision: 'APPROVED', reason: 'Identity documents verified' })}>Approve</Button>
                    <Button variant="danger" className="h-9" onClick={() => { const reason = window.prompt('Reason for rejection?'); if (reason && reason.trim().length >= 3) reviewVerif.mutate({ id: String(v.id), decision: 'REJECTED', reason: reason.trim() }); }}>Reject</Button>
                  </div>
                </div>
              ))}
            </Panel>
          </div>

          {/* Disputes */}
          <div className="mt-6">
            <Panel title="Disputes" icon="shield" bodyClassName="p-0">
              {(() => {
                const rows = (Array.isArray(disputes) ? disputes : disputes?.disputes ?? []) as Record<string, unknown>[];
                const open = rows.filter((dd) => !['RESOLVED', 'CLOSED'].includes(String(dd.status)));
                return open.length === 0 ? <EmptyState icon="shield" title="No open disputes" /> : open.map((dd) => (
                  <div key={String(dd.id)} className="flex flex-col gap-2 border-t border-border px-5 py-3.5 text-sm first:border-t-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2"><StatusBadge status={String(dd.status)} /><span className="font-medium text-ink">{String(dd.reason).replace(/_/g, ' ')}</span></div>
                      <div className="mt-0.5 font-mono text-xs text-muted-2">order {String(dd.orderId).slice(0, 14)}…</div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button variant="danger" className="h-9" onClick={() => { const reason = window.prompt('Reason for full refund to buyer?'); if (reason && reason.trim().length >= 3) resolveDispute.mutate({ id: String(dd.id), resolution: 'REFUND_FULL', reason: reason.trim() }); }}>Refund buyer</Button>
                      <Button variant="primary" className="h-9" onClick={() => { const reason = window.prompt('Reason for releasing to seller?'); if (reason && reason.trim().length >= 3) resolveDispute.mutate({ id: String(dd.id), resolution: 'RELEASE_SELLER', reason: reason.trim() }); }}>Release seller</Button>
                    </div>
                  </div>
                ));
              })()}
            </Panel>
          </div>

          {/* Seller applications */}
          <div className="mt-6">
            <Panel
              title="Seller applications" icon="shield" bodyClassName="p-0"
              actions={<Filter label="Status" value={sellerStatus} onChange={setSellerStatus} options={SELLER_STATUS} />}
            >
              {sellerRows.length === 0 ? <EmptyState icon="shield" title="No applications in this status" /> : (
                <div className="divide-y divide-border">
                  {sellerRows.map((s: Record<string, unknown>) => (
                    <div key={String(s.id)} className="flex flex-col gap-2 px-5 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink">{String(s.displayName)}</span>
                          <span className="bg-surface-alt px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{String(s.businessType).replace(/_/g, ' ')}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          {String(s.legalName)} · {String(s.email)}
                          {s.gstin ? <> · GSTIN {String(s.gstin)}{s.gstLegalName ? <> → <span className="text-ink">{String(s.gstLegalName)}</span></> : null}</> : ' · No GSTIN (individual)'}
                        </div>
                      </div>
                      {s.status === 'PENDING_REVIEW' ? (
                        <div className="flex shrink-0 gap-2">
                          <Button variant="primary" className="h-9" onClick={() => reviewSeller.mutate({ id: String(s.id), decision: 'APPROVED', reason: 'Business verified via admin console' })}>Approve</Button>
                          <Button variant="danger" className="h-9" onClick={() => { const reason = window.prompt('Reason for rejection?'); if (reason && reason.trim().length >= 3) reviewSeller.mutate({ id: String(s.id), decision: 'REJECTED', reason: reason.trim() }); }}>Reject</Button>
                        </div>
                      ) : <StatusBadge status={String(s.status)} />}
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        </>
      )}
    </DashboardShell>
  );
}
