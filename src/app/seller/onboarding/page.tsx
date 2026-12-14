'use client';
import { Fragment, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { FormError, FormSuccess, FileUploadButton } from '@/components/ui/Form';
import { BusinessDetailsForm, emptyBusiness, BUSINESS_TYPES, validateBusiness } from '@/components/seller/BusinessDetailsForm';
import { sellerOnboardingApi, type BusinessDetails } from '@/lib/api';
import { type FieldErrors } from '@/lib/validation';
import { cn } from '@/lib/cn';

const REQUIRED_DOCS = [
  { type: 'GST_CERTIFICATE', label: 'GST registration certificate', hint: 'The certificate issued on GST registration.' },
  { type: 'PAN_CARD', label: 'PAN card', hint: 'Business or proprietor PAN.' },
];
type StepState = 'done' | 'active' | 'todo';

export default function SellerOnboardingPage() {
  const { data, refetch, isLoading } = useQuery({ queryKey: ['seller-onboarding'], queryFn: sellerOnboardingApi.get });
  const status: string = data?.status ?? 'NONE';
  const hasProfile = status !== 'NONE';
  const editable = ['NONE', 'DRAFT', 'REJECTED', 'RESUBMIT_REQUESTED'].includes(status);

  const [editing, setEditing] = useState(false);
  const [business, setBusiness] = useState<BusinessDetails>(emptyBusiness);
  const [bizErrors, setBizErrors] = useState<FieldErrors<BusinessDetails>>({});
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, setBusy] = useState(false);

  const showForm = editable && (editing || !hasProfile);
  const uploadedTypes: string[] = (data?.documents ?? []).map((d: { docType: string }) => d.docType);
  const missingDocs = REQUIRED_DOCS.filter((d) => !uploadedTypes.includes(d.type));
  const detailsDone = hasProfile;
  const docsDone = hasProfile && missingDocs.length === 0;
  const reviewDone = status === 'PENDING_REVIEW' || status === 'APPROVED';

  const startEdit = () => {
    if (data && hasProfile) {
      setBusiness({
        displayName: data.displayName ?? '', legalName: data.legalName ?? '', businessType: data.businessType ?? 'PRIVATE_LIMITED',
        gstin: data.gstin ?? '', pan: '', addressLine1: data.addressLine1 ?? '', addressLine2: data.addressLine2 ?? '',
        city: data.city ?? '', state: data.state ?? '', postalCode: data.postalCode ?? '', country: data.country ?? 'IN',
        contactEmail: data.contactEmail ?? '', contactPhone: data.contactPhone ?? '',
      });
    }
    setEditing(true);
  };

  const saveDetails = async () => {
    setMsg({});
    const errs = validateBusiness(business);
    setBizErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await sellerOnboardingApi.save(business);
      setEditing(false); setMsg({ ok: 'Business details saved and GSTIN verified.' });
      refetch();
    } catch (e) {
      const e2 = e as { detail?: string; errors?: { message: string }[] };
      setMsg({ err: e2.errors?.[0]?.message ?? e2.detail ?? 'Could not save details' });
    } finally { setBusy(false); }
  };

  const uploadDoc = async (docType: string, file: File) => {
    setBusy(true); setMsg({});
    try { await sellerOnboardingApi.uploadDocument(docType, file); refetch(); }
    catch (e) { setMsg({ err: (e as { detail?: string }).detail ?? 'Upload failed' }); }
    finally { setBusy(false); }
  };

  const submit = async () => {
    setBusy(true); setMsg({});
    try { await sellerOnboardingApi.submit(); setMsg({ ok: 'Submitted for review.' }); refetch(); }
    catch (e) { setMsg({ err: (e as { detail?: string }).detail ?? 'Could not submit' }); }
    finally { setBusy(false); }
  };

  if (isLoading) return <DashboardShell title="Seller verification"><p className="text-muted-foreground">Loading…</p></DashboardShell>;

  const steps: { label: string; state: StepState }[] = [
    { label: 'Business details', state: detailsDone ? 'done' : 'active' },
    { label: 'Documents', state: !detailsDone ? 'todo' : docsDone ? 'done' : 'active' },
    { label: 'Review', state: !docsDone ? 'todo' : reviewDone ? 'done' : 'active' },
  ];

  return (
    <DashboardShell title="Seller verification" subtitle="Get verified to list items and run auctions — we check your GSTIN and documents to keep the marketplace trustworthy.">
      <div className="w-full">
        {/* Progress stepper */}
        <Stepper steps={steps} />

        {/* Rejected / resubmit banner */}
        {(status === 'REJECTED' || status === 'RESUBMIT_REQUESTED') && (
          <div className="mt-6 flex items-start gap-3 border-l-2 border-danger bg-danger-lighter px-4 py-3 text-sm text-danger">
            <Icon name="shield" size={17} className="mt-0.5 shrink-0" />
            <span><strong>{status === 'REJECTED' ? 'Application rejected.' : 'Changes requested.'}</strong> {data?.decisionReason} Update your details or documents and submit again.</span>
          </div>
        )}

        {/* APPROVED hero */}
        {status === 'APPROVED' && (
          <div className="mt-6 overflow-hidden border border-border bg-background">
            <div className="flex items-center gap-4 bg-ink-surface px-6 py-5 text-ink-foreground">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-primary text-primary-foreground"><Icon name="check" size={22} /></div>
              <div>
                <h2 className="font-display text-xl text-white">You&apos;re a verified seller</h2>
                <p className="text-sm text-ink-muted">{data?.gstLegalName ? <>Verified as <strong className="text-white">{data.gstLegalName}</strong>.</> : 'Your business is verified.'} You can now list items and run auctions.</p>
              </div>
              <Link href="/seller/new" className="ml-auto hidden sm:block"><Button variant="primary">Create a listing</Button></Link>
            </div>
            <div className="p-6"><SummaryCard data={data} /></div>
            <div className="border-t border-border p-4 sm:hidden"><Link href="/seller/new"><Button variant="primary" className="w-full">Create a listing</Button></Link></div>
          </div>
        )}

        {/* PENDING hero */}
        {status === 'PENDING_REVIEW' && (
          <div className="mt-6 border border-border bg-background">
            <div className="flex items-center gap-3 border-b border-border bg-surface-alt px-6 py-4">
              <Icon name="clock" size={20} className="text-muted-foreground" />
              <div>
                <div className="flex items-center gap-2"><h2 className="font-semibold text-ink">Under review</h2><Chip tone="scheduled">Pending</Chip></div>
                <p className="text-sm text-muted-foreground">Our trust &amp; safety team is reviewing your application. You&apos;ll be notified once a decision is made — you can still bid and buy meanwhile.</p>
              </div>
            </div>
            <div className="p-6"><SummaryCard data={data} /></div>
          </div>
        )}

        {/* Editable steps */}
        {editable && (
          <div className="mt-6 flex flex-col gap-4">
            {/* Step 1 — details */}
            <StepCard n={1} title="Business details" done={detailsDone && !showForm}>
              {!showForm && hasProfile ? (
                <>
                  <SummaryCard data={data} />
                  <Button variant="outline" className="mt-4 h-9" onClick={startEdit}>Edit details</Button>
                </>
              ) : (
                <>
                  <BusinessDetailsForm value={business} onChange={setBusiness} disabled={busy} errors={bizErrors} columns={2} />
                  <Button variant="primary" className="mt-5" onClick={saveDetails} disabled={busy}>{busy ? 'Verifying…' : 'Save & verify GSTIN'}</Button>
                </>
              )}
            </StepCard>

            {/* Step 2 — documents */}
            <StepCard n={2} title="Upload documents" done={docsDone} muted={!hasProfile}>
              <p className="mb-4 text-sm text-muted-foreground">Clear scans or photos — PDF, JPG or PNG, up to 20 MB each.</p>
              {!hasProfile ? (
                <p className="border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">Save your business details first to enable uploads.</p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {REQUIRED_DOCS.map((d) => {
                    const done = uploadedTypes.includes(d.type);
                    return (
                      <div key={d.type} className={cn('flex items-center justify-between gap-3 border px-4 py-3', done ? 'border-primary/40 bg-primary-lighter/40' : 'border-border')}>
                        <span className="flex items-center gap-3">
                          <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center', done ? 'bg-primary text-primary-foreground' : 'bg-surface-alt text-muted-foreground')}>
                            <Icon name={done ? 'check' : 'upload'} size={15} />
                          </span>
                          <span>
                            <span className="block text-sm font-medium text-ink">{d.label}</span>
                            <span className="block text-xs text-muted-2">{d.hint}</span>
                          </span>
                        </span>
                        <FileUploadButton accept="image/png,image/jpeg,application/pdf" disabled={busy} onFile={(f) => uploadDoc(d.type, f)}>
                          {done ? 'Replace' : 'Upload'}
                        </FileUploadButton>
                      </div>
                    );
                  })}
                </div>
              )}
            </StepCard>

            {/* Step 3 — submit */}
            <StepCard n={3} title="Submit for review" muted={!docsDone}>
              <p className="mb-4 text-sm text-muted-foreground">
                {missingDocs.length || !hasProfile
                  ? `Finish the steps above first${missingDocs.length ? ` — upload ${missingDocs.map((d) => d.label).join(' & ')}` : ''}.`
                  : 'Everything looks ready. Submit your application and our team will verify it shortly.'}
              </p>
              <Button variant="primary" onClick={submit} disabled={busy || !hasProfile || missingDocs.length > 0}>Submit application</Button>
            </StepCard>
          </div>
        )}

        <div className="mt-5"><FormSuccess message={msg.ok} /><FormError error={msg.err} /></div>
      </div>
    </DashboardShell>
  );
}

function Stepper({ steps }: { steps: { label: string; state: StepState }[] }) {
  return (
    <div className="flex items-center">
      {steps.map((s, i) => (
        <Fragment key={s.label}>
          <div className="flex items-center gap-2.5">
            <span className={cn('flex h-8 w-8 items-center justify-center border text-sm font-semibold',
              s.state === 'done' ? 'border-primary bg-primary text-primary-foreground'
                : s.state === 'active' ? 'border-ink bg-background text-ink'
                : 'border-border bg-background text-muted-2')}>
              {s.state === 'done' ? <Icon name="check" size={16} /> : i + 1}
            </span>
            <span className={cn('text-sm font-medium', s.state === 'todo' ? 'text-muted-2' : 'text-ink')}>{s.label}</span>
          </div>
          {i < steps.length - 1 && <div className={cn('mx-3 h-px flex-1', steps[i + 1].state === 'todo' ? 'bg-border' : 'bg-primary')} />}
        </Fragment>
      ))}
    </div>
  );
}

function StepCard({ n, title, done, muted, children }: { n: number; title: string; done?: boolean; muted?: boolean; children: React.ReactNode }) {
  return (
    <div className={cn('border border-border bg-background p-6', muted && 'opacity-70')}>
      <div className="mb-4 flex items-center gap-3">
        <span className={cn('flex h-8 w-8 items-center justify-center border text-sm font-semibold', done ? 'border-primary bg-primary text-primary-foreground' : 'border-ink text-ink')}>
          {done ? <Icon name="check" size={16} /> : n}
        </span>
        <h2 className="font-display text-lg text-ink">{title}</h2>
        {done && <Chip tone="live" >Done</Chip>}
      </div>
      {children}
    </div>
  );
}

function SummaryCard({ data }: { data: Record<string, unknown> | undefined }) {
  if (!data) return null;
  const typeLabel = BUSINESS_TYPES.find((t) => t.value === data.businessType)?.label ?? String(data.businessType ?? '');
  const rows: [string, string][] = [
    ['Store name', String(data.displayName ?? '—')],
    ['Legal name', String(data.legalName ?? '—')],
    ['Business type', typeLabel],
    ['GSTIN', String(data.gstin ?? '—')],
    ['GST legal name', String(data.gstLegalName ?? '—')],
    ['PAN', String(data.panMasked ?? '—')],
  ];
  return (
    <div className="grid grid-cols-1 gap-x-8 gap-y-0 text-sm sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 border-b border-border py-2">
          <span className="text-muted-foreground">{k}</span><span className="text-right font-medium text-ink">{v}</span>
        </div>
      ))}
      {Boolean(data.gstVerified) && <div className="mt-3 flex items-center gap-1.5 text-sm text-primary-dark sm:col-span-2"><Icon name="check" size={15} /> GSTIN verified with the registry</div>}
    </div>
  );
}
