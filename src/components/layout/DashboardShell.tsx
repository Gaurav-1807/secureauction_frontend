'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/Dashboard';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { formatINR } from '@/lib/money';
import { useAuth } from '@/contexts/auth-context';
import { walletApi } from '@/lib/api';
import type { ReactNode } from 'react';

interface NavItem { href: string; label: string; icon: string }
const NAV: { section: string; items: NavItem[] }[] = [
  { section: 'Marketplace', items: [{ href: '/auctions', label: 'Browse auctions', icon: 'gavel' }] },
  { section: 'Buying', items: [{ href: '/buyer/bids', label: 'My bids', icon: 'gavel' }, { href: '/buyer/watchlist', label: 'Watchlist', icon: 'heart' }, { href: '/buyer/orders', label: 'My orders', icon: 'box' }, { href: '/buyer/wallet', label: 'Wallet', icon: 'wallet' }] },
  { section: 'Selling', items: [{ href: '/seller', label: 'Sell an item', icon: 'tag' }, { href: '/seller/onboarding', label: 'Verification', icon: 'shield' }] },
  { section: 'Account', items: [{ href: '/profile', label: 'Profile', icon: 'user' }, { href: '/settings', label: 'Security & notifications', icon: 'shield' }] },
];

export function DashboardShell({ title, subtitle, actions, children }: { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const isAdmin = (user?.permissions ?? []).includes('admin:dashboard');
  const { data: wallet } = useQuery({ queryKey: ['wallet'], queryFn: walletApi.get, enabled: !!user });
  const nav = isAdmin ? [...NAV, { section: 'Admin', items: [{ href: '/admin', label: 'Console', icon: 'grid' }] }] : NAV;
  const flat = nav.flatMap((g) => g.items);
  // Only the most specific (longest) matching nav item is active — so /seller/onboarding
  // highlights "Verification", not both "Sell an item" and "Verification".
  const activeHref = flat
    .filter((i) => pathname === i.href || pathname.startsWith(i.href + '/'))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const isActive = (href: string) => href === activeHref;

  return (
    <div className="min-h-screen bg-surface-alt">
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-border bg-background px-4 md:px-6">
        <Link href="/" className="font-display text-xl font-semibold text-ink">Secure<em className="not-italic italic text-primary">Auction</em></Link>
        <div className="ml-auto flex items-center gap-2.5">
          <Link href="/buyer/wallet" className="hidden items-center gap-2 border border-border px-3 py-1.5 text-sm hover:border-ink sm:flex">
            <Icon name="wallet" size={15} className="text-primary" />
            <span className="text-muted-foreground">Wallet</span>
            <span className="tnum font-semibold text-ink">{formatINR(wallet?.availableMinor)}</span>
          </Link>
          <NotificationBell />
          <ProfileMenu />
        </div>
      </header>

      <div className="flex w-full">
        {/* Sidebar (desktop) */}
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 overflow-y-auto border-r border-border bg-background px-3 py-6 lg:block">
          {nav.map((group) => (
            <div key={group.section} className="mb-6">
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-2">{group.section}</p>
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <Link key={item.href} href={item.href}
                    className={cn('flex items-center gap-3 border-l-2 px-3 py-2 text-sm transition-colors',
                      isActive(item.href) ? 'border-primary bg-primary-lighter font-semibold text-primary-dark' : 'border-transparent text-ink hover:bg-surface-alt')}>
                    <Icon name={item.icon} size={17} /> {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </aside>

        {/* Content */}
        <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
          {/* Mobile nav */}
          <div className="mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {flat.map((item) => (
              <Link key={item.href} href={item.href}
                className={cn('flex shrink-0 items-center gap-1.5 border px-3 py-1.5 text-sm',
                  isActive(item.href) ? 'border-primary bg-primary-lighter font-semibold text-primary-dark' : 'border-border text-ink')}>
                <Icon name={item.icon} size={15} /> {item.label}
              </Link>
            ))}
          </div>

          <PageHeader title={title} subtitle={subtitle} actions={actions} />
          {children}
        </main>
      </div>
    </div>
  );
}
