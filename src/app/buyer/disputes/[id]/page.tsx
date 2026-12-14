'use client';
import { use, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Panel, StatusBadge, EmptyState } from '@/components/ui/Dashboard';
import { Textarea, FormError } from '@/components/ui/Form';
import { cn } from '@/lib/cn';
import { disputesApi } from '@/lib/api';

const REASON_LABEL: Record<string, string> = {
  NOT_RECEIVED: 'Item not received', DAMAGED: 'Arrived damaged', NOT_AS_DESCRIBED: 'Not as described',
  COUNTERFEIT: 'Counterfeit / fake', PAYMENT_ISSUE: 'Payment issue', OTHER: 'Other',
};
interface Msg { body: string; createdAt: string; mine: boolean; system: boolean }

export default function DisputeDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: d, refetch } = useQuery({ queryKey: ['dispute', id], queryFn: () => disputesApi.get(id), refetchInterval: 20_000 });
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const send = async () => {
    if (!body.trim()) return;
    setBusy(true); setErr(null);
    try { await disputesApi.message(id, body.trim()); setBody(''); refetch(); }
    catch (e) { setErr((e as { detail?: string }).detail ?? 'Could not send message'); }
    finally { setBusy(false); }
  };

  if (!d) return <DashboardShell title="Dispute"><p className="text-muted-foreground">Loading…</p></DashboardShell>;
  const messages: Msg[] = d.messages ?? [];
  const resolved = ['RESOLVED', 'CLOSED'].includes(d.status);

  return (
    <DashboardShell
      title="Dispute"
      subtitle={id}
      actions={<Link href="/buyer/orders"><Button variant="outline" className="h-10"><Icon name="arrow-left" size={15} /> My orders</Button></Link>}
    >
      <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="Conversation" icon="shield" bodyClassName="p-0">
          <div className="flex max-h-[420px] flex-col gap-3 overflow-y-auto p-5">
            {messages.length === 0 ? <EmptyState icon="shield" title="No messages yet" description="Add a message to explain the issue." /> : messages.map((m, i) => (
              m.system ? (
                <div key={i} className="mx-auto bg-surface-alt px-3 py-1 text-center text-xs text-muted-foreground">{m.body}</div>
              ) : (
                <div key={i} className={cn('max-w-[80%] px-3.5 py-2 text-sm', m.mine ? 'ml-auto bg-primary text-primary-foreground' : 'mr-auto border border-border bg-background text-ink')}>
                  {m.body}
                  <div className={cn('mt-1 text-[11px]', m.mine ? 'text-primary-foreground/70' : 'text-muted-2')}>{new Date(m.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
                </div>
              )
            ))}
          </div>
          {!resolved && (
            <div className="border-t border-border p-4">
              <Textarea value={body} onChange={(e) => { setBody(e.target.value); setErr(null); }} placeholder="Write a message…" className="min-h-16" />
              <div className="mt-2 flex justify-end"><Button variant="primary" onClick={send} disabled={busy || !body.trim()}>Send</Button></div>
              <FormError error={err} />
            </div>
          )}
        </Panel>

        <div className="flex flex-col gap-4 self-start">
          <Panel title="Details" icon="clock">
            <dl className="flex flex-col gap-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Status</dt><dd><StatusBadge status={d.status} /></dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Reason</dt><dd className="font-medium text-ink">{REASON_LABEL[d.reason] ?? d.reason}</dd></div>
              {d.resolution && <div className="flex justify-between"><dt className="text-muted-foreground">Resolution</dt><dd className="font-medium text-ink">{String(d.resolution).replace(/_/g, ' ')}</dd></div>}
            </dl>
          </Panel>
          <div className="flex items-start gap-2 bg-ink-surface p-5 text-sm text-ink-muted">
            <Icon name="lock" size={16} className="mt-0.5 shrink-0 text-primary" />
            Your payment stays safely in escrow while this dispute is open. Our trust &amp; safety team reviews the conversation and evidence before deciding.
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
