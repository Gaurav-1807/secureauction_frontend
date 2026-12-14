'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Panel, DataTable, EmptyState, StatusBadge, type Column } from '@/components/ui/Dashboard';
import { formatINR } from '@/lib/money';
import { ordersApi } from '@/lib/api';

interface Order { id: string; status: string; totalPayableMinor: number; itemPriceMinor: number; createdAt?: string }

export default function OrdersPage() {
  const router = useRouter();
  const { data } = useQuery({ queryKey: ['orders'], queryFn: ordersApi.list });
  const orders: Order[] = Array.isArray(data) ? data : (data?.orders ?? []);

  const columns: Column<Order>[] = [
    { key: 'id', header: 'Order', render: (o) => <span className="font-mono text-xs text-ink">{o.id.slice(0, 14)}…</span> },
    { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    { key: 'total', header: 'Total', align: 'right', render: (o) => <span className="tnum font-semibold text-ink">{formatINR(o.totalPayableMinor)}</span> },
    { key: 'date', header: 'Placed', align: 'right', render: (o) => <span className="whitespace-nowrap text-xs text-muted-2">{o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '—'}</span> },
    { key: 'go', header: '', align: 'right', render: () => <Icon name="chevron-right" size={16} className="ml-auto text-muted-2" /> },
  ];

  return (
    <DashboardShell title="My orders" subtitle="Track payments, shipments and releases for everything you've won.">
      <Panel bodyClassName="p-0">
        <DataTable
          columns={columns} rows={orders} keyOf={(o) => o.id}
          onRowClick={(o) => router.push(`/buyer/orders/${o.id}`)}
          empty={<EmptyState icon="box" title="No orders yet" description="Win an auction and your order will appear here." action={<Link href="/auctions"><Button variant="primary"><Icon name="gavel" size={16} /> Browse auctions</Button></Link>} />}
        />
      </Panel>
    </DashboardShell>
  );
}
