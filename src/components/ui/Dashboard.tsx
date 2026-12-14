import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import type { ReactNode } from 'react';

/** Page header: title + optional subtitle on the left, actions on the right. */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl text-ink md:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

/** A surface card with an optional header row. */
export function Panel({
  title, description, actions, children, className, bodyClassName, icon,
}: { title?: string; description?: string; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string; icon?: string }) {
  return (
    <section className={cn('border border-border bg-background', className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            {icon && <span className="flex h-8 w-8 items-center justify-center bg-surface-alt text-muted-foreground"><Icon name={icon} size={16} /></span>}
            <div>
              <h2 className="font-semibold text-ink">{title}</h2>
              {description && <p className="text-xs text-muted-foreground">{description}</p>}
            </div>
          </div>
          {actions}
        </div>
      )}
      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

/** KPI / stat tile. */
export function StatCard({ label, value, sub, icon, accent }: { label: string; value: ReactNode; sub?: ReactNode; icon?: string; accent?: boolean }) {
  return (
    <div className={cn('border border-border p-4', accent ? 'bg-ink-surface text-ink-foreground' : 'bg-background')}>
      <div className="flex items-center justify-between">
        <span className={cn('text-xs font-medium', accent ? 'text-ink-muted' : 'text-muted-foreground')}>{label}</span>
        {icon && <Icon name={icon} size={16} className={accent ? 'text-primary' : 'text-muted-2'} />}
      </div>
      <div className={cn('mt-2 font-display text-2xl tnum', accent ? 'text-white' : 'text-ink')}>{value}</div>
      {sub && <div className={cn('mt-1 text-xs', accent ? 'text-ink-muted' : 'text-muted-2')}>{sub}</div>}
    </div>
  );
}

/** Empty state for lists/tables. */
export function EmptyState({ icon = 'box', title, description, action }: { icon?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center bg-surface-alt text-muted-2"><Icon name={icon} size={22} /></span>
      <p className="font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ---- Status badge: maps a status string to a consistent color + human label ----
type Tone = 'green' | 'amber' | 'red' | 'blue' | 'gray' | 'ink';
const TONE_CLS: Record<Tone, string> = {
  green: 'bg-primary-lighter text-primary-dark',
  amber: 'bg-warning-lighter text-warning',
  red: 'bg-danger-lighter text-danger',
  blue: 'bg-info-lighter text-info',
  gray: 'bg-surface-alt text-muted-foreground',
  ink: 'bg-ink text-white',
};
const STATUS_MAP: Record<string, Tone> = {
  LIVE: 'green', COMPLETED: 'green', APPROVED: 'green', PAID_HELD: 'green', RELEASED: 'green', ACTIVE: 'green', CAPTURED: 'green',
  WINNING: 'green', WON: 'green',
  SCHEDULED: 'blue', PENDING_REVIEW: 'blue', PENDING_APPROVAL: 'blue', INSPECTION: 'blue', SHIPPED: 'blue', UNDER_REVIEW: 'blue',
  AWAITING_PAYMENT: 'amber', DRAFT: 'amber', RESUBMIT_REQUESTED: 'amber', HELD: 'amber', OUTBID: 'amber',
  REJECTED: 'red', REFUNDED: 'red', DISPUTED: 'red', SUSPENDED: 'red', DEFAULT_REVIEW: 'red', CANCELLED: 'red',
  LOST: 'gray',
};
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = STATUS_MAP[status] ?? 'gray';
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider', TONE_CLS[tone], className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', tone === 'green' ? 'bg-primary' : tone === 'red' ? 'bg-danger' : tone === 'amber' ? 'bg-warning' : tone === 'blue' ? 'bg-info' : 'bg-muted-2')} />
      {status.replace(/_/g, ' ')}
    </span>
  );
}

// ---- Generic data table ----
export interface Column<T> { key: string; header: string; align?: 'left' | 'right'; className?: string; render: (row: T) => ReactNode }
export function DataTable<T>({ columns, rows, empty, onRowClick, keyOf }: {
  columns: Column<T>[]; rows: T[]; empty?: ReactNode; onRowClick?: (row: T) => void; keyOf: (row: T, i: number) => string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border bg-surface-alt">
            {columns.map((c) => (
              <th key={c.key} className={cn('px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground', c.align === 'right' ? 'text-right' : 'text-left', c.className)}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={columns.length}>{empty ?? <EmptyState title="Nothing here yet" />}</td></tr>
          ) : rows.map((row, i) => (
            <tr key={keyOf(row, i)} onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn('border-b border-border last:border-b-0', onRowClick && 'cursor-pointer hover:bg-surface-alt')}>
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-3 text-ink', c.align === 'right' ? 'text-right' : 'text-left', c.className)}>{c.render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
