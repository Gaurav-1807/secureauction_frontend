'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { FormField, Input, FormError, FormSuccess, FileUploadButton } from '@/components/ui/Form';
import { Panel, StatCard } from '@/components/ui/Dashboard';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/contexts/auth-context';
import { authApi, meApi, verificationApi } from '@/lib/api';

const TRUST_LABEL = ['New account', 'Email & phone verified', 'Identity verified', 'Payment verified', 'Enhanced seller'];

function VerifyRow({ label, description, verified, children }: { label: string; description: string; verified: boolean; children?: React.ReactNode }) {
  return (
    <div className="border border-border bg-background p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-semibold text-ink">{label}
            {verified && <span className="inline-flex items-center gap-1 bg-primary-lighter px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary-dark"><Icon name="check" size={12} /> Verified</span>}
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        </div>
        {verified && <Icon name="check" size={22} className="text-primary" />}
      </div>
      {!verified && children && <div className="mt-4 border-t border-border pt-4">{children}</div>}
    </div>
  );
}

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  const [phone, setPhone] = useState('+91');
  const [code, setCode] = useState('');
  const [stage, setStage] = useState<'idle' | 'sent'>('idle');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const { data: verif, refetch: refetchVerif } = useQuery({ queryKey: ['me-verification'], queryFn: meApi.verification });
  const [idBusy, setIdBusy] = useState(false);
  const [idMsg, setIdMsg] = useState<{ ok?: string; err?: string }>({});
  const [idUploaded, setIdUploaded] = useState(false);

  if (!user) return <DashboardShell title="Profile"><p className="text-muted-foreground">Loading…</p></DashboardShell>;

  const idReq = (verif?.requests ?? []).find((r: { type: string }) => r.type === 'IDENTITY') as { id: string; status: string; decision_reason?: string } | undefined;
  const idEditable = !idReq || ['DRAFT', 'REJECTED', 'RESUBMIT_REQUESTED'].includes(idReq.status);
  const idUnderReview = idReq && ['SUBMITTED', 'UNDER_REVIEW'].includes(idReq.status);

  const startIdentity = async () => {
    setIdBusy(true); setIdMsg({});
    try { await verificationApi.create('IDENTITY'); refetchVerif(); }
    catch (e) { setIdMsg({ err: (e as { detail?: string }).detail ?? 'Could not start verification' }); }
    finally { setIdBusy(false); }
  };
  const uploadId = async (file: File) => {
    if (!idReq) return;
    setIdBusy(true); setIdMsg({});
    try { await verificationApi.uploadDoc(idReq.id, 'IDENTITY', file); setIdUploaded(true); setIdMsg({ ok: 'Document uploaded.' }); }
    catch (e) { setIdMsg({ err: (e as { detail?: string }).detail ?? 'Upload failed' }); }
    finally { setIdBusy(false); }
  };
  const submitIdentity = async () => {
    if (!idReq) return;
    setIdBusy(true); setIdMsg({});
    try { await verificationApi.submit(idReq.id); setIdMsg({ ok: 'Submitted for review.' }); refetchVerif(); }
    catch (e) { setIdMsg({ err: (e as { detail?: string }).detail ?? 'Could not submit' }); }
    finally { setIdBusy(false); }
  };

  const canBid = user.trustLevel >= 1;

  const sendOtp = async () => {
    setMsg({}); setBusy(true);
    try { await authApi.requestPhoneOtp(phone.trim()); setStage('sent'); setMsg({ ok: `Code sent to ${phone}. In this demo it is printed in the backend server logs.` }); }
    catch (e) { setMsg({ err: (e as { errors?: { message: string }[]; detail?: string }).errors?.[0]?.message ?? (e as { detail?: string }).detail ?? 'Could not send code' }); }
    finally { setBusy(false); }
  };
  const verify = async () => {
    setMsg({}); setBusy(true);
    try { await authApi.verifyPhoneOtp(code.trim()); setMsg({ ok: 'Phone verified — you can now place bids.' }); refresh(); }
    catch (e) { setMsg({ err: (e as { detail?: string }).detail ?? 'Invalid or expired code' }); }
    finally { setBusy(false); }
  };

  return (
    <DashboardShell title="Profile" subtitle="Manage your account and verification.">
      <div className="w-full">
        {/* Status tiles */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Trust level" value={`L${user.trustLevel}`} sub={TRUST_LABEL[user.trustLevel] ?? '—'} icon="shield" />
          <StatCard label="Bidding" value={canBid ? 'Enabled' : 'Locked'} sub={canBid ? 'You can place bids' : 'Verify phone to bid'} icon="gavel" accent={canBid} />
          <StatCard label="Account" value={user.status === 'ACTIVE' ? 'Active' : user.status} sub={(user.roles ?? []).join(', ') || 'Buyer'} icon="user" />
        </div>

        <Panel title="Account" icon="user" className="mb-6">
          <dl className="grid grid-cols-1 gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
            <div className="flex justify-between border-b border-border py-2"><dt className="text-muted-foreground">Email</dt><dd className="font-medium text-ink">{user.email}</dd></div>
            <div className="flex justify-between border-b border-border py-2"><dt className="text-muted-foreground">Account ID</dt><dd className="font-mono text-xs text-ink">{user.id}</dd></div>
            <div className="flex justify-between border-b border-border py-2"><dt className="text-muted-foreground">Status</dt><dd className="font-medium text-ink">{user.status}</dd></div>
            <div className="flex justify-between border-b border-border py-2"><dt className="text-muted-foreground">Roles</dt><dd className="font-medium text-ink">{(user.roles ?? []).join(', ') || 'BUYER'}</dd></div>
          </dl>
        </Panel>

        <h2 className="mb-3 font-display text-lg text-ink">Verification</h2>
        <div className="flex flex-col gap-4">
          <VerifyRow label="Email address" description={user.email} verified={user.emailVerified} />

          <VerifyRow label="Phone number" description={user.phoneVerified ? 'Your phone is verified.' : 'Verify your phone to unlock bidding.'} verified={user.phoneVerified}>
            {stage === 'idle' ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <FormField label="Mobile number" required hint="Include country code, e.g. +9198…" className="flex-1">
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+919812345678" />
                </FormField>
                <Button variant="primary" className="h-12" onClick={sendOtp} disabled={busy}>{busy ? 'Sending…' : 'Send code'}</Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <FormField label="Enter the 6-digit code" required className="flex-1">
                  <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="123456" className="tracking-[0.4em]" />
                </FormField>
                <Button variant="primary" className="h-12" onClick={verify} disabled={busy || code.length !== 6}>{busy ? 'Verifying…' : 'Verify'}</Button>
                <Button variant="outline" className="h-12" onClick={() => { setStage('idle'); setCode(''); setMsg({}); }}>Change number</Button>
              </div>
            )}
            <div className="mt-3"><FormSuccess message={msg.ok} /><FormError error={msg.err} /></div>
          </VerifyRow>

          <VerifyRow label="Identity verification" description={user.trustLevel >= 2 ? 'Your identity is verified.' : 'Verify your identity to bid on high-value auctions.'} verified={user.trustLevel >= 2}>
            {idUnderReview ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><Icon name="clock" size={15} /> Your identity documents are under review. You&apos;ll be notified once verified.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {idReq?.status === 'REJECTED' && idReq.decision_reason && <p className="border-l-2 border-danger bg-danger-lighter px-3 py-2 text-sm text-danger">{idReq.decision_reason}</p>}
                {!idReq ? (
                  <Button variant="primary" onClick={startIdentity} disabled={idBusy}>{idBusy ? 'Starting…' : 'Start identity verification'}</Button>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">Upload a government photo ID (passport, driving licence or Aadhaar). PDF, JPG or PNG.</p>
                    <div className="flex flex-wrap items-center gap-3">
                      <FileUploadButton accept="image/png,image/jpeg,application/pdf" disabled={idBusy} onFile={uploadId}>{idUploaded ? 'Replace document' : 'Upload ID document'}</FileUploadButton>
                      {idUploaded && <span className="inline-flex items-center gap-1 text-sm text-primary-dark"><Icon name="check" size={15} /> Uploaded</span>}
                    </div>
                    <Button variant="primary" onClick={submitIdentity} disabled={idBusy || !idUploaded}>Submit for review</Button>
                  </>
                )}
                <div><FormSuccess message={idMsg.ok} /><FormError error={idMsg.err} /></div>
              </div>
            )}
          </VerifyRow>

          <VerifyRow label="Business (seller) verification" description={(user.roles ?? []).includes('SELLER') ? 'Your business is verified — you can list items.' : 'Verify your business to sell and run auctions.'} verified={(user.roles ?? []).includes('SELLER')}>
            <a href="/seller/onboarding"><Button variant="outline">Start seller verification</Button></a>
          </VerifyRow>
        </div>
      </div>
    </DashboardShell>
  );
}
