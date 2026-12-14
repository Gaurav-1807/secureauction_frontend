'use client';
import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Dashboard';
import { FormField, Input, FormError, FormSuccess } from '@/components/ui/Form';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/contexts/auth-context';
import { meApi } from '@/lib/api';

/* ------------------------------------------------------------------ *
 * Two-factor authentication
 * ------------------------------------------------------------------ */
function TwoFactorPanel() {
  const { user, refresh } = useAuth();
  const enabled = Boolean(user?.mfaEnabled);
  const [stage, setStage] = useState<'idle' | 'setup' | 'codes' | 'disable'>('idle');
  const [enroll, setEnroll] = useState<{ otpauthUri: string; secret: string } | null>(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [qr, setQr] = useState<string | null>(null);

  // Render the otpauth URI to a QR image locally — the secret never leaves the browser.
  useEffect(() => {
    if (!enroll) { setQr(null); return; }
    let alive = true;
    QRCode.toDataURL(enroll.otpauthUri, { margin: 1, width: 176 })
      .then((url) => { if (alive) setQr(url); })
      .catch(() => { if (alive) setQr(null); });
    return () => { alive = false; };
  }, [enroll]);

  const begin = async () => {
    setBusy(true); setMsg({});
    try { const r = await meApi.startMfa(); setEnroll(r); setStage('setup'); }
    catch (e) { setMsg({ err: (e as { detail?: string }).detail ?? 'Could not start setup' }); }
    finally { setBusy(false); }
  };
  const confirm = async () => {
    setBusy(true); setMsg({});
    try { const r = await meApi.confirmMfa(code.trim()); setCodes(r.recoveryCodes ?? []); setStage('codes'); setCode(''); refresh(); }
    catch (e) { setMsg({ err: (e as { detail?: string }).detail ?? 'Invalid code' }); }
    finally { setBusy(false); }
  };
  const disable = async () => {
    setBusy(true); setMsg({});
    try { await meApi.disableMfa(code.trim()); setStage('idle'); setCode(''); setMsg({ ok: 'Two-factor authentication turned off.' }); refresh(); }
    catch (e) { setMsg({ err: (e as { detail?: string }).detail ?? 'Invalid code' }); }
    finally { setBusy(false); }
  };

  return (
    <Panel title="Two-factor authentication" icon="shield" description="Add a second step at sign-in using an authenticator app." className="mb-6">
      {/* Current state banner */}
      <div className="flex items-center justify-between gap-3 border border-border bg-surface-alt px-4 py-3">
        <span className="flex items-center gap-2 text-sm">
          {enabled
            ? <><span className="inline-flex items-center gap-1 bg-primary-lighter px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary-dark"><Icon name="check" size={12} /> On</span> Your account is protected with an authenticator app.</>
            : <><span className="inline-flex items-center gap-1 bg-surface px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Off</span> Two-factor authentication is not set up.</>}
        </span>
        {stage === 'idle' && (enabled
          ? <Button variant="danger" onClick={() => { setStage('disable'); setMsg({}); }}>Turn off</Button>
          : <Button variant="primary" onClick={begin} disabled={busy}>{busy ? 'Starting…' : 'Set up'}</Button>)}
      </div>

      {/* Setup flow */}
      {stage === 'setup' && enroll && (
        <div className="mt-5 flex flex-col gap-4">
          <ol className="flex flex-col gap-3 text-sm text-ink">
            <li className="flex gap-2"><span className="font-bold text-primary">1.</span> Open your authenticator app (Google Authenticator, Authy, 1Password…).</li>
            <li className="flex flex-col gap-2">
              <span className="flex gap-2"><span className="font-bold text-primary">2.</span> Scan this QR code — or enter the setup key manually:</span>
              <div className="ml-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                {qr ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qr} alt="Two-factor QR code" width={176} height={176} className="shrink-0 border border-border bg-white p-1" />
                ) : (
                  <div className="flex h-[176px] w-[176px] shrink-0 items-center justify-center border border-border bg-surface-alt text-xs text-muted-2">Generating QR…</div>
                )}
                <div className="flex flex-col gap-2">
                  <span className="text-xs text-muted-foreground">Can&apos;t scan? Enter this setup key manually:</span>
                  <div className="flex items-center gap-2">
                    <code className="select-all break-all bg-ink px-3 py-2 font-mono text-sm tracking-wider text-white">{enroll.secret}</code>
                    <Button variant="outline" onClick={() => { navigator.clipboard?.writeText(enroll.secret); setMsg({ ok: 'Setup key copied.' }); }}>Copy</Button>
                  </div>
                  <span className="text-xs text-muted-foreground">Issuer: <strong className="text-ink">Secure Auction</strong> · Account: <strong className="text-ink">{user?.email}</strong></span>
                </div>
              </div>
            </li>
            <li className="flex flex-col gap-2">
              <span className="flex gap-2"><span className="font-bold text-primary">3.</span> Enter the 6-digit code your app shows:</span>
              <div className="ml-5 flex flex-col gap-3 sm:flex-row sm:items-end">
                <FormField label="Verification code" required className="w-full sm:w-56">
                  <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="123456" className="tracking-[0.4em]" />
                </FormField>
                <Button variant="primary" className="h-12" onClick={confirm} disabled={busy || code.length !== 6}>{busy ? 'Verifying…' : 'Verify & turn on'}</Button>
                <Button variant="ghost" className="h-12" onClick={() => { setStage('idle'); setCode(''); setEnroll(null); setMsg({}); }}>Cancel</Button>
              </div>
            </li>
          </ol>
        </div>
      )}

      {/* Recovery codes (shown once) */}
      {stage === 'codes' && (
        <div className="mt-5 flex flex-col gap-3">
          <div className="flex items-center gap-2 font-semibold text-ink"><Icon name="check" size={18} className="text-primary" /> Two-factor authentication is on.</div>
          <p className="text-sm text-muted-foreground">Save these one-time recovery codes somewhere safe. Each lets you sign in once if you lose your authenticator. They won&apos;t be shown again.</p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {codes.map((c) => <li key={c} className="select-all bg-surface-alt px-3 py-2 text-center font-mono text-sm tracking-wider text-ink">{c}</li>)}
          </ul>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => { navigator.clipboard?.writeText(codes.join('\n')); setMsg({ ok: 'Recovery codes copied.' }); }}>Copy all</Button>
            <Button variant="primary" onClick={() => { setStage('idle'); setCodes([]); }}>Done</Button>
          </div>
        </div>
      )}

      {/* Disable flow */}
      {stage === 'disable' && (
        <div className="mt-5 flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">Enter a current code from your authenticator app (or a recovery code) to turn two-factor off.</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <FormField label="Authenticator or recovery code" required className="w-full sm:w-72">
              <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\s/g, '').slice(0, 12))} placeholder="123456" />
            </FormField>
            <Button variant="danger" className="h-12" onClick={disable} disabled={busy || code.length < 6}>{busy ? 'Turning off…' : 'Turn off'}</Button>
            <Button variant="ghost" className="h-12" onClick={() => { setStage('idle'); setCode(''); setMsg({}); }}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="mt-3"><FormSuccess message={msg.ok} /><FormError error={msg.err} /></div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ *
 * Active sessions
 * ------------------------------------------------------------------ */
interface Session { id: string; device: string | null; ip: string | null; lastUsedAt: string | null; createdAt: string }
function SessionsPanel() {
  const { data, isLoading, refetch } = useQuery<{ sessions: Session[] }>({ queryKey: ['me-sessions'], queryFn: meApi.sessions });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const sessions = data?.sessions ?? [];

  const revoke = async (id: string) => {
    setBusyId(id); setMsg({});
    try { await meApi.revokeSession(id); setMsg({ ok: 'Session signed out.' }); refetch(); }
    catch (e) { setMsg({ err: (e as { detail?: string }).detail ?? 'Could not revoke session' }); }
    finally { setBusyId(null); }
  };
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

  return (
    <Panel title="Active sessions" icon="lock" description="Devices currently signed in to your account." className="mb-6">
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : sessions.length === 0 ? (
        <p className="text-sm text-muted-foreground">No active sessions.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <div className="font-medium text-ink">{s.device || 'Unknown device'}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  IP {s.ip || '—'} · Last active {fmt(s.lastUsedAt)} · Signed in {fmt(s.createdAt)}
                </div>
              </div>
              <Button variant="outline" onClick={() => revoke(s.id)} disabled={busyId === s.id}>{busyId === s.id ? 'Signing out…' : 'Sign out'}</Button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3"><FormSuccess message={msg.ok} /><FormError error={msg.err} /></div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ *
 * Notification preferences
 * ------------------------------------------------------------------ */
const CATEGORIES = [
  { key: 'BIDDING', label: 'Bids & outbids', hint: 'When you are outbid or your bid is confirmed' },
  { key: 'AUCTIONS', label: 'Auctions won & ending', hint: 'When you win, or a watched auction is ending' },
  { key: 'ORDERS', label: 'Orders & shipping', hint: 'Order status, shipping and delivery updates' },
  { key: 'DISPUTES', label: 'Disputes', hint: 'Updates on disputes you are part of' },
  { key: 'WALLET', label: 'Wallet & payouts', hint: 'Top-ups, holds, refunds and payouts' },
  { key: 'MARKETING', label: 'News & promotions', hint: 'Occasional product news — off by default' },
] as const;
const CHANNELS = [
  { key: 'IN_APP', label: 'In-app' },
  { key: 'EMAIL', label: 'Email' },
  { key: 'SMS', label: 'SMS' },
] as const;
// Marketing is opt-in; everything else is on unless the user turns it off.
const defaultOn = (category: string) => category !== 'MARKETING';

function Toggle({ on, disabled, onClick }: { on: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={onClick}
      className={`relative h-6 w-11 shrink-0 border transition ${on ? 'border-primary bg-primary' : 'border-border bg-surface-alt'} ${disabled ? 'opacity-50' : ''}`}>
      <span className={`absolute top-0.5 h-4 w-4 bg-white transition-all ${on ? 'left-[26px]' : 'left-0.5'}`} />
    </button>
  );
}

function NotificationsPanel() {
  const { data, refetch } = useQuery<{ preferences: { channel: string; category: string; enabled: boolean }[] }>({ queryKey: ['me-notif-prefs'], queryFn: meApi.notificationPreferences });
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});

  // Stored overrides keyed "CHANNEL:CATEGORY". Absent → use category default.
  const stored = useMemo(() => {
    const m = new Map<string, boolean>();
    (data?.preferences ?? []).forEach((p) => m.set(`${p.channel}:${p.category}`, p.enabled));
    return m;
  }, [data]);
  const isOn = (channel: string, category: string) => stored.get(`${channel}:${category}`) ?? defaultOn(category);

  const toggle = async (channel: string, category: string) => {
    const key = `${channel}:${category}`;
    const next = !isOn(channel, category);
    setBusy(key); setMsg({});
    try { await meApi.setNotificationPreference(channel, category, next); refetch(); }
    catch (e) { setMsg({ err: (e as { detail?: string }).detail ?? 'Could not save preference' }); }
    finally { setBusy(null); }
  };

  return (
    <Panel title="Notification preferences" icon="bell" description="Choose how you hear about activity on your account.">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="py-2 pr-4 font-semibold text-ink">Notify me about</th>
              {CHANNELS.map((c) => <th key={c.key} className="px-3 py-2 text-center font-semibold text-ink">{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {CATEGORIES.map((cat) => (
              <tr key={cat.key} className="border-b border-border last:border-0">
                <td className="py-3 pr-4">
                  <div className="font-medium text-ink">{cat.label}</div>
                  <div className="text-xs text-muted-foreground">{cat.hint}</div>
                </td>
                {CHANNELS.map((ch) => (
                  <td key={ch.key} className="px-3 py-3 text-center">
                    <div className="flex justify-center">
                      <Toggle on={isOn(ch.key, cat.key)} disabled={busy === `${ch.key}:${cat.key}`} onClick={() => toggle(ch.key, cat.key)} />
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3"><FormSuccess message={msg.ok} /><FormError error={msg.err} /></div>
    </Panel>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  if (!user) return <DashboardShell title="Security & notifications"><p className="text-muted-foreground">Loading…</p></DashboardShell>;
  return (
    <DashboardShell title="Security & notifications" subtitle="Protect your account and control how we reach you.">
      <div className="w-full">
        <TwoFactorPanel />
        <SessionsPanel />
        <NotificationsPanel />
      </div>
    </DashboardShell>
  );
}
