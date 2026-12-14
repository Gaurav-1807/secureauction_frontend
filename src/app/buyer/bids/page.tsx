'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Panel, DataTable, EmptyState, StatusBadge, type Column } from '@/components/ui/Dashboard';
import { formatINR } from '@/lib/money';
import { meApi } from '@/lib/api';

interface Bid { id: string; title: string; auctionStatus: string; status: string; currentPriceMinor: number; myMaxMinor: number; endAt: string }

export default function MyBidsPage() {
  const router = useRouter();
  const { data, refetch } = useQuery({ queryKey: ['my-bids'], queryFn: meApi.bids, refetchInterval: 15_000 });
  const bids: Bid[] = data?.bids ?? [];

  const columns: Column<Bid>[] = [
    { key: 'item', header: 'Item', render: (b) => <span className="font-medium text-ink">{b.title}</span> },
    { key: 'status', header: 'Your status', render: (b) => <StatusBadge status={b.status} /> },
    { key: 'current', header: 'Current bid', align: 'right', render: (b) => <span className="tnum text-ink">{formatINR(b.currentPriceMinor)}</span> },
    { key: 'mymax', header: 'Your max', align: 'right', render: (b) => <span className="tnum text-muted-foreground">{formatINR(b.myMaxMinor)}</span> },
    { key: 'auction', header: 'Auction', align: 'right', render: (b) => <span className="text-xs text-muted-2">{b.auctionStatus === 'LIVE' ? 'Live' : 'Ended'}</span> },
    { key: 'go', header: '', align: 'right', render: () => <Icon name="chevron-right" size={16} className="ml-auto text-muted-2" /> },
  ];

  return (
    <DashboardShell
      title="My bids"
      subtitle="Every auction you've bid on, with your live status."
      actions={<Button variant="outline" className="h-10" onClick={() => refetch()}><Icon name="clock" size={15} /> Refresh</Button>}
    >
      <Panel bodyClassName="p-0">
        <DataTable
          columns={columns} rows={bids} keyOf={(b) => b.id}
          onRowClick={(b) => router.push(`/auctions/${b.id}`)}
          empty={<EmptyState icon="gavel" title="No bids yet" description="Place a bid on a live auction and it will show up here." action={<Link href="/auctions"><Button variant="primary"><Icon name="gavel" size={16} /> Browse auctions</Button></Link>} />}
        />
      </Panel>
    </DashboardShell>
  );
}
