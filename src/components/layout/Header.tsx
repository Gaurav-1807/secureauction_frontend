'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { useAuth } from '@/contexts/auth-context';

export function Header() {
  const { user } = useAuth();
  const router = useRouter();
  const isAdmin = (user?.permissions ?? []).includes('admin:dashboard');
  return (
    <>
      <div className="flex h-10 items-center gap-6 bg-ink px-6 text-[13px] text-ink-muted md:px-16">
        <span>Secure Auction · demo</span>
        <div className="ml-auto flex gap-6 text-[11px] font-semibold uppercase tracking-wider text-ink-foreground">
          <Link href="/#how">How to bid</Link><Link href="/seller">Sell an item</Link>
        </div>
      </div>
      <header className="flex h-[76px] items-center gap-6 border-b border-border px-6 md:gap-9 md:px-16">
        <Link href="/" className="font-display text-[26px] font-semibold text-ink">Secure<em className="text-primary not-italic font-display italic">Auction</em></Link>
        <nav className="hidden gap-6 text-sm font-semibold text-ink md:flex">
          <Link href="/auctions">Auctions</Link>
          {user && <Link href="/seller">Sell</Link>}
          {user && <Link href="/buyer/orders">My orders</Link>}
          {user && <Link href="/buyer/wallet">Wallet</Link>}
          {isAdmin && <Link href="/admin">Admin</Link>}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {user ? (
            <><NotificationBell /><ProfileMenu /></>
          ) : (
            <>
              <Button variant="outline" className="h-11" onClick={() => router.push('/signin')}>Sign in</Button>
              <Button variant="dark" className="h-11" onClick={() => router.push('/register')}><Icon name="user" size={16} /> Register</Button>
            </>
          )}
        </div>
      </header>
    </>
  );
}
