'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { FormField, NumberInput, FormError, FormSuccess } from '@/components/ui/Form';
import { StatCard, Panel, DataTable, EmptyState, type Column } from '@/components/ui/Dashboard';
import { Icon } from '@/components/ui/Icon';
import { formatINR, toMinor } from '@/lib/money';
import { cn } from '@/lib/cn';
import { useAuth } from '@/contexts/auth-context';
import { walletApi } from '@/lib/api';
import { openRazorpayCheckout } from '@/lib/razorpay';

const QUICK = [500, 1000, 2000, 5000];
interface Journal { kind: string; account: string; direction: string; amountMinor: number; at: string }

export default function WalletPage() {
  const { user } = useAuth();
  const { data, refetch } = useQuery({ queryKey: ['wallet'], queryFn: walletApi.get });
  const [mode, setMode] = useState<'add' | 'withdraw'>('add');
  const [amt, setAmt] = useState('1000');
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const availableMinor = data?.availableMinor ?? 0;

  const addFunds = async () => {
    const rupees = Number(amt);
    if (!rupees || rupees <= 0) { setErr('Enter an amount greater than 0'); return; }
    setErr(null); setOk(null); setBusy(true);
    try {
      const res = await walletApi.topup(toMinor(rupees), crypto.randomUUID());
      if (res.mode === 'INSTANT') { setOk(`₹${rupees.toLocaleString('en-IN')} added to your wallet.`); refetch(); return; }
      // Razorpay checkout
      const result = await openRazorpayCheckout({ keyId: res.keyId!, orderId: res.orderId!, amountMinor: res.amountMinor!, currency: res.currency ?? 'INR', email: user?.email });
      if (!result) { setErr('Payment was cancelled.'); return; }
      await walletApi.verifyTopup(result);
      setOk(`₹${rupees.toLocaleString('en-IN')} added to your wallet.`); refetch();
    } catch (e) {
      setErr((e as { detail?: string; message?: string }).detail ?? (e as { message?: string }).message ?? 'Top-up failed');
    } finally { setBusy(false); }
  };
  const withdraw = async () => {
    const rupees = Number(amt);
    if (!rupees || rupees <= 0) { setErr('Enter an amount greater than 0'); return; }
    if (toMinor(rupees) > availableMinor) { setErr('Amount exceeds your available balance'); return; }
    setErr(null); setOk(null); setBusy(true);
    try { await walletApi.withdraw(toMinor(rupees), crypto.randomUUID()); setOk(`₹${rupees.toLocaleString('en-IN')} withdrawal initiated to your bank.`); refetch(); }
    catch (e) { setErr((e as { detail?: string }).detail ?? 'Withdrawal failed'); }
    finally { setBusy(false); }
  };

  const journals: Journal[] = data?.journals ?? [];
  const columns: Column<Journal>[] = [
    { key: 'kind', header: 'Transaction', render: (j) => <span className="font-medium text-ink">{j.kind.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</span> },
    { key: 'account', header: 'Account', render: (j) => <span className="text-muted-foreground">{j.account === 'AVAILABLE' ? 'Available' : j.account === 'HELD' ? 'Blocked' : j.account}</span> },
    { key: 'dir', header: 'Type', render: (j) => (
      <span className={cn('inline-flex items-center gap-1 text-xs font-semibold', j.direction === 'CREDIT' ? 'text-primary-dark' : 'text-danger')}>
        {j.direction === 'CREDIT' ? '+ Credit' : '− Debit'}
      </span>
    ) },
    { key: 'amt', header: 'Amount', align: 'right', render: (j) => <span className={cn('tnum font-semibold', j.direction === 'CREDIT' ? 'text-primary-dark' : 'text-ink')}>{j.direction === 'CREDIT' ? '+' : '−'}{formatINR(j.amountMinor)}</span> },
    { key: 'at', header: 'Date', align: 'right', render: (j) => <span className="whitespace-nowrap text-xs text-muted-2">{new Date(j.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span> },
  ];

  return (
    <DashboardShell title="Wallet" subtitle="Add money, place bids, and track every transaction.">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard accent label="Available balance" value={formatINR(data?.availableMinor)} sub="Ready to bid & spend" icon="wallet" />
            <StatCard label="Blocked in bids" value={formatINR(data?.heldMinor)} sub="Held while you're leading" icon="lock" />
          </div>

          <Panel title="Transaction history" icon="clock" bodyClassName="p-0">
            <DataTable
              columns={columns} rows={journals} keyOf={(_, i) => String(i)}
              empty={<EmptyState icon="wallet" title="No transactions yet" description="Add money to your wallet to get started." />}
            />
          </Panel>
        </div>

        {/* Money actions */}
        <div>
          <Panel title="Money" icon="wallet">
            <div className="mb-4 grid grid-cols-2 border border-border">
              {(['add', 'withdraw'] as const).map((m) => (
                <button key={m} onClick={() => { setMode(m); setErr(null); setOk(null); }}
                  className={cn('py-2 text-sm font-semibold capitalize', mode === m ? 'bg-ink text-white' : 'bg-background text-muted-foreground hover:text-ink')}>
                  {m === 'add' ? 'Add money' : 'Withdraw'}
                </button>
              ))}
            </div>
            <FormField label={mode === 'add' ? 'Amount to add (₹)' : 'Amount to withdraw (₹)'} required error={err} hint={mode === 'withdraw' ? `Available: ${formatINR(availableMinor)}` : undefined}>
              <NumberInput prefix="₹" value={amt} error={err} onChange={(e) => { setAmt(e.target.value); setErr(null); }} />
            </FormField>
            <div className="mt-3 flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button key={q} type="button" onClick={() => { setAmt(String(q)); setErr(null); }}
                  className={cn('border px-3 py-1.5 text-sm transition-colors', Number(amt) === q ? 'border-primary bg-primary-lighter text-primary-dark' : 'border-border text-ink hover:border-ink')}>
                  ₹{q.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
            {mode === 'add' ? (
              <Button variant="primary" className="mt-5 h-12 w-full" onClick={addFunds} disabled={busy}>
                <Icon name="wallet" size={16} /> {busy ? 'Processing…' : 'Add money'}
              </Button>
            ) : (
              <Button variant="dark" className="mt-5 h-12 w-full" onClick={withdraw} disabled={busy}>
                <Icon name="logout" size={16} /> {busy ? 'Processing…' : 'Withdraw to bank'}
              </Button>
            )}
            <div className="mt-4"><FormSuccess message={ok} /></div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-2"><Icon name="lock" size={13} /> {mode === 'add' ? 'Payments are processed securely by Razorpay.' : 'Withdrawals settle to your registered bank account.'}</p>
          </Panel>
        </div>
      </div>
    </DashboardShell>
  );
}
