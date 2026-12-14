'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/contexts/auth-context';

const LINKS = [
  { href: '/profile', label: 'Profile & verification', icon: 'user' },
  { href: '/buyer/bids', label: 'My bids', icon: 'gavel' },
  { href: '/buyer/watchlist', label: 'Watchlist', icon: 'heart' },
  { href: '/buyer/orders', label: 'My orders', icon: 'box' },
  { href: '/buyer/wallet', label: 'Wallet', icon: 'wallet' },
  { href: '/seller', label: 'Sell an item', icon: 'tag' },
  { href: '/seller/onboarding', label: 'Seller verification', icon: 'shield' },
];

export function ProfileMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isAdmin = (user?.permissions ?? []).includes('admin:dashboard');
  const initial = (user?.email ?? '?').slice(0, 1).toUpperCase();

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  if (!user) return null;

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 border border-border py-1.5 pl-1.5 pr-2.5 hover:border-ink" aria-haspopup="menu" aria-expanded={open}>
        <span className="flex h-7 w-7 items-center justify-center bg-ink text-xs font-bold text-white">{initial}</span>
        <span className="hidden max-w-[160px] truncate text-sm text-ink sm:inline">{user.email}</span>
        <Icon name="chevron-right" size={14} className={cn('text-muted-2 transition-transform', open ? 'rotate-90' : 'rotate-90')} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-1 w-64 border border-border bg-background shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
          <div className="border-b border-border px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center bg-ink text-sm font-bold text-white">{initial}</span>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-ink">{user.email}</div>
                <div className="text-xs text-muted-foreground">
                  {user.emailVerified ? 'Email verified' : 'Email unverified'} · {user.phoneVerified ? 'Phone verified' : 'Phone unverified'}
                </div>
              </div>
            </div>
          </div>
          <nav className="py-1">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} role="menuitem"
                className="flex items-center gap-3 px-4 py-2 text-sm text-ink hover:bg-surface-alt">
                <Icon name={l.icon} size={16} className="text-muted-foreground" /> {l.label}
              </Link>
            ))}
            {isAdmin && (
              <Link href="/admin" onClick={() => setOpen(false)} role="menuitem" className="flex items-center gap-3 px-4 py-2 text-sm text-ink hover:bg-surface-alt">
                <Icon name="grid" size={16} className="text-muted-foreground" /> Admin console
              </Link>
            )}
          </nav>
          <button onClick={async () => { setOpen(false); await logout(); router.push('/'); }}
            className="flex w-full items-center gap-3 border-t border-border px-4 py-2.5 text-sm font-medium text-danger hover:bg-danger-lighter">
            <Icon name="logout" size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
