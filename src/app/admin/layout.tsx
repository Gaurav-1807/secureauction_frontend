'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';

/**
 * Authorization gate for the whole /admin subtree. The backend already rejects
 * every /admin API call without the right permission; this stops the console UI
 * from rendering for anyone who isn't an admin (e.g. a normal user who types the
 * URL directly) and sends them back to the marketplace.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const isAdmin = (user?.permissions ?? []).includes('admin:dashboard');

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      const t = setTimeout(() => router.replace('/'), 1500);
      return () => clearTimeout(t);
    }
  }, [isLoading, isAdmin, router]);

  if (isLoading) {
    return <DashboardShell title="Admin console"><p className="text-muted-foreground">Loading…</p></DashboardShell>;
  }

  if (!isAdmin) {
    return (
      <DashboardShell title="Admin console">
        <div className="mx-auto mt-10 flex max-w-md flex-col items-center gap-4 border border-border bg-background p-10 text-center">
          <span className="flex h-14 w-14 items-center justify-center bg-danger-lighter text-danger"><Icon name="lock" size={26} /></span>
          <div>
            <h2 className="font-display text-xl text-ink">Access restricted</h2>
            <p className="mt-1 text-sm text-muted-foreground">The admin console is available to administrators only. Redirecting you to the marketplace…</p>
          </div>
          <Link href="/"><Button variant="primary">Back to marketplace</Button></Link>
        </div>
      </DashboardShell>
    );
  }

  return <>{children}</>;
}
