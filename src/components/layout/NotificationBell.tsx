'use client';
import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/contexts/auth-context';
import { notificationsApi } from '@/lib/api';
import { getSocket } from '@/lib/socket';

interface Note { id: number; type: string; title: string; body: string; readAt: string | null; createdAt: string }

function timeAgo(iso: string): string {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function NotificationBell() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { data } = useQuery({ queryKey: ['notifications'], queryFn: notificationsApi.list, enabled: !!user, refetchInterval: 60_000 });

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    getSocket().then((s) => { if (s && active) s.on('notification:new', () => qc.invalidateQueries({ queryKey: ['notifications'] })); });
    return () => { active = false; };
  }, [user, qc]);

  if (!user) return null;
  const items: Note[] = data?.items ?? [];
  const unread = items.filter((n) => !n.readAt).length;

  const markAll = async () => { await notificationsApi.markAllRead(); qc.invalidateQueries({ queryKey: ['notifications'] }); };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} title="Notifications" aria-label="Notifications"
        className="relative flex h-9 w-9 items-center justify-center border border-border text-muted-foreground hover:border-ink hover:text-ink">
        <Icon name="bell" size={17} />
        {unread > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center bg-danger px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-30 mt-1 w-80 border border-border bg-background shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="font-semibold text-ink">Notifications</span>
            {unread > 0 && <button onClick={markAll} className="text-xs font-semibold text-primary hover:text-primary-dark">Mark all read</button>}
          </div>
          <div className="max-h-[360px] overflow-y-auto">
            {items.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-muted-foreground">No notifications yet.</div>
            ) : items.map((n) => (
              <div key={n.id} className={cn('border-b border-border px-4 py-3 last:border-b-0', !n.readAt && 'bg-primary-lighter/40')}>
                <div className="flex items-start gap-2">
                  {!n.readAt && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
                  <div className={cn('min-w-0', n.readAt && 'pl-3.5')}>
                    <div className="text-sm font-medium text-ink">{n.title}</div>
                    <div className="text-xs text-muted-foreground">{n.body}</div>
                    <div className="mt-0.5 text-[11px] text-muted-2">{timeAgo(n.createdAt)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
