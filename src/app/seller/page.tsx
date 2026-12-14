'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Panel, DataTable, EmptyState, StatCard, StatusBadge, type Column } from '@/components/ui/Dashboard';
import { formatINR } from '@/lib/money';
import { sellerApi, sellerOnboardingApi } from '@/lib/api';

interface Product { id: string; title: string; status: string; estimatedValueMinor: number }
interface Auction { id: string; title: string; status: string; currentPriceMinor: number; bidCount: number; endAt: string }
interface Sale { id: string; title: string; status: string; itemPriceMinor: number; sellerFeeMinor: number }

export default function SellerDashboard() {
  const router = useRouter();
  const { data: onboarding, isLoading } = useQuery({ queryKey: ['seller-onboarding'], queryFn: sellerOnboardingApi.get });
  const approved = onboarding?.status === 'APPROVED';
  const { data: products } = useQuery({ queryKey: ['seller-products'], queryFn: sellerApi.myProducts, enabled: approved });
  const { data: auctions } = useQuery({ queryKey: ['seller-auctions'], queryFn: sellerApi.myAuctions, enabled: approved });
  const { data: sales } = useQuery({ queryKey: ['seller-sales'], queryFn: sellerApi.mySales, enabled: approved });

  if (!isLoading && !approved) {
    const status = onboarding?.status ?? 'NONE';
    return (
      <DashboardShell title="Seller dashboard">
        <div className="mt-2 border border-border bg-background p-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center bg-primary-lighter text-primary-dark"><Icon name="store" size={26} /></div>
          <h2 className="font-display text-xl text-ink">Seller verification required</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{status === 'PENDING_REVIEW' ? 'Your application is under review. You can list once approved.' : 'Become a verified seller to list items and run auctions.'}</p>
          <Link href="/seller/onboarding"><Button variant="primary" className="mt-6">{status === 'PENDING_REVIEW' ? 'View application' : 'Start seller verification'}</Button></Link>
        </div>
      </DashboardShell>
    );
  }

  const productRows: Product[] = products?.products ?? [];
  const auctionRows: Auction[] = auctions?.auctions ?? [];
  const saleRows: Sale[] = sales?.orders ?? [];
  const activeAuctions = auctionRows.filter((a) => a.status === 'LIVE' || a.status === 'SCHEDULED').length;
  const earned = saleRows.filter((s) => s.status === 'COMPLETED').reduce((n, s) => n + (s.itemPriceMinor - s.sellerFeeMinor), 0);
  const needShip = saleRows.filter((s) => s.status === 'PAID_HELD').length;

  const auctionCols: Column<Auction>[] = [
    { key: 't', header: 'Item', render: (a) => <span className="font-medium text-ink">{a.title}</span> },
    { key: 's', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
    { key: 'p', header: 'Current bid', align: 'right', render: (a) => <span className="tnum text-ink">{formatINR(a.currentPriceMinor)}</span> },
    { key: 'b', header: 'Bids', align: 'right', render: (a) => <span className="tnum text-muted-foreground">{a.bidCount}</span> },
    { key: 'go', header: '', align: 'right', render: () => <Icon name="chevron-right" size={16} className="ml-auto text-muted-2" /> },
  ];
  const saleCols: Column<Sale>[] = [
    { key: 't', header: 'Item', render: (s) => <span className="font-medium text-ink">{s.title ?? '—'}</span> },
    { key: 's', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
    { key: 'net', header: 'You receive', align: 'right', render: (s) => <span className="tnum text-ink">{formatINR(s.itemPriceMinor - s.sellerFeeMinor)}</span> },
    { key: 'go', header: '', align: 'right', render: () => <Icon name="chevron-right" size={16} className="ml-auto text-muted-2" /> },
  ];
  const productCols: Column<Product>[] = [
    { key: 't', header: 'Title', render: (p) => <span className="font-medium text-ink">{p.title ?? '—'}</span> },
    { key: 's', header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    { key: 'v', header: 'Est. value', align: 'right', render: (p) => <span className="tnum text-muted-foreground">{formatINR(p.estimatedValueMinor)}</span> },
    { key: 'id', header: 'Product ID', align: 'right', render: (p) => <span className="font-mono text-xs text-muted-2">{p.id.slice(0, 12)}…</span> },
  ];

  return (
    <DashboardShell title="Seller dashboard" subtitle="Your listings, live auctions and sales." actions={<Link href="/seller/new"><Button variant="primary"><Icon name="tag" size={16} /> New listing</Button></Link>}>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Active auctions" value={activeAuctions} icon="gavel" />
        <StatCard label="Listings" value={productRows.length} icon="tag" />
        <StatCard label="To ship" value={needShip} icon="box" accent={needShip > 0} />
        <StatCard label="Net earned" value={formatINR(earned)} icon="trending-up" />
      </div>

      <div className="flex flex-col gap-6">
        {needShip > 0 && (
          <div className="flex items-center gap-3 border-l-2 border-warning bg-warning-lighter px-4 py-3 text-sm text-warning">
            <Icon name="box" size={17} /> You have {needShip} paid order{needShip > 1 ? 's' : ''} awaiting shipment. Open a sale below to add tracking.
          </div>
        )}
        <Panel title="My auctions" icon="gavel" bodyClassName="p-0">
          <DataTable columns={auctionCols} rows={auctionRows} keyOf={(a) => a.id} onRowClick={(a) => router.push(`/auctions/${a.id}`)}
            empty={<EmptyState icon="gavel" title="No auctions yet" description="Create a listing, get it approved, then run an auction." action={<Link href="/seller/new"><Button variant="primary">Create listing</Button></Link>} />} />
        </Panel>
        <Panel title="Sales" icon="box" bodyClassName="p-0">
          <DataTable columns={saleCols} rows={saleRows} keyOf={(s) => s.id} onRowClick={(s) => router.push(`/buyer/orders/${s.id}`)}
            empty={<EmptyState icon="box" title="No sales yet" description="Sales appear here when your auctions close with a winner." />} />
        </Panel>
        <Panel title="My listings" icon="tag" bodyClassName="p-0">
          <DataTable columns={productCols} rows={productRows} keyOf={(p) => p.id}
            empty={<EmptyState icon="tag" title="No listings yet" />} />
        </Panel>
      </div>
    </DashboardShell>
  );
}
