'use client';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PublicShell } from '@/components/layout/PublicShell';
import { AuctionsGrid } from '@/components/auction/AuctionsGrid';
import { Filter } from '@/components/ui/Form';
import { auctionsApi } from '@/lib/api';

const STATUS_OPTIONS = [
  { value: '', label: 'Live & upcoming' },
  { value: 'LIVE', label: 'Live now' },
  { value: 'SCHEDULED', label: 'Upcoming' },
];

interface Category { id: number; parent_id: number | null; slug: string; name: string }

export default function AuctionsPage() {
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const { data: cats } = useQuery<{ categories: Category[] }>({ queryKey: ['categories'], queryFn: () => auctionsApi.categories(), staleTime: 5 * 60_000 });

  const categoryOptions = useMemo(() => {
    // Real top-level categories only: clean letter/hyphen slugs. Test runs leave
    // behind machine-generated categories (digit-laden slugs, single-letter names)
    // in the shared dev DB — filter them out so the browse dropdown stays usable.
    const list = (cats?.categories ?? []).filter((c) => c.parent_id === null && /^[a-z][a-z-]{2,}$/.test(c.slug) && c.slug !== 'test-cat');
    return [{ value: '', label: 'All categories' }, ...list.map((c) => ({ value: c.slug, label: c.name }))];
  }, [cats]);

  return (
    <PublicShell>
      <section className="flex flex-col gap-7 px-6 py-12 md:px-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight text-ink md:text-4xl">All <em className="font-display font-medium not-italic italic text-primary">auctions</em></h1>
          <div className="flex flex-wrap items-center gap-3">
            <Filter label="Category" value={category} onChange={setCategory} options={categoryOptions} />
            <Filter label="Show" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
          </div>
        </div>
        <AuctionsGrid status={status || undefined} category={category || undefined} />
      </section>
    </PublicShell>
  );
}
