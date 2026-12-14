'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { FormField, Input, Textarea, Select, NumberInput, DatePicker, FormError, FormSuccess, FileUploadButton } from '@/components/ui/Form';
import { Panel } from '@/components/ui/Dashboard';
import { toMinor } from '@/lib/money';
import { validateFields, type FieldErrors } from '@/lib/validation';
import { sellerApi, sellerOnboardingApi } from '@/lib/api';

const CONDITIONS = [
  { value: 'NEW', label: 'New' }, { value: 'LIKE_NEW', label: 'Like new' },
  { value: 'USED', label: 'Used' }, { value: 'REFURBISHED', label: 'Refurbished' },
];

type Listing = { title: string; description: string; value: string };
type Auction = { productId: string; start: string; startAt: string; endAt: string };

export default function SellerNew() {
  const { data: onboarding, isLoading: onbLoading } = useQuery({ queryKey: ['seller-onboarding'], queryFn: sellerOnboardingApi.get });
  const [productId, setProductId] = useState('');
  const [pMsg, setPMsg] = useState<string | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [condition, setCondition] = useState('USED');
  const [value, setValue] = useState('50000');
  const [lErr, setLErr] = useState<FieldErrors<Listing>>({});
  const [lFormErr, setLFormErr] = useState<string | null>(null);

  const createListing = async (e: React.FormEvent) => {
    e.preventDefault(); setPMsg(null); setLFormErr(null);
    const errs = validateFields({ title, description, value }, [
      { key: 'title', label: 'Title', required: true, validate: (v) => (String(v).trim().length < 3 ? 'Title must be at least 3 characters' : undefined) },
      { key: 'description', label: 'Description', required: true, validate: (v) => (String(v).trim().length < 10 ? 'Description must be at least 10 characters' : undefined) },
      { key: 'value', label: 'Estimated value', required: true, validate: (v) => (Number(v) <= 0 ? 'Enter a value greater than 0' : undefined) },
    ]);
    setLErr(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const p = await sellerApi.createProduct({ title, description, condition, estimatedValueMinor: toMinor(Number(value)), categoryId: 'cameras' });
      setProductId(p.id); setPMsg('Listing created. Add a few photos, then submit for review.');
    } catch (err) { setLFormErr((err as { detail?: string; errors?: { message: string }[] }).errors?.[0]?.message ?? (err as { detail?: string }).detail ?? 'Could not create listing'); }
    finally { setBusy(false); }
  };
  const uploadImage = async (file: File) => {
    setBusy(true); setLFormErr(null);
    try { const r = await sellerApi.uploadProductImage(productId, file); setImages((xs) => [...xs, r.url]); }
    catch (err) { setLFormErr((err as { detail?: string }).detail ?? 'Could not upload image'); }
    finally { setBusy(false); }
  };
  const submitListing = async () => {
    setBusy(true); setLFormErr(null);
    try { await sellerApi.submitProduct(productId); setSubmitted(true); setPMsg(`Listing ${productId} submitted for admin review.`); }
    catch (err) { setLFormErr((err as { detail?: string }).detail ?? 'Could not submit listing'); }
    finally { setBusy(false); }
  };

  const [start, setStart] = useState('4000');
  const [startAt, setStartAt] = useState(() => new Date(Date.now() + 120000).toISOString().slice(0, 16));
  const [endAt, setEndAt] = useState(() => new Date(Date.now() + 3600000).toISOString().slice(0, 16));
  const [aErr, setAErr] = useState<FieldErrors<Auction>>({});
  const [aMsg, setAMsg] = useState<{ id?: string; err?: string }>({});

  const createAuction = async (e: React.FormEvent) => {
    e.preventDefault(); setAMsg({});
    const errs = validateFields({ productId, start, startAt, endAt }, [
      { key: 'productId', label: 'Product ID', required: true },
      { key: 'start', label: 'Start price', required: true, validate: (v) => (Number(v) <= 0 ? 'Enter a start price greater than 0' : undefined) },
      { key: 'startAt', label: 'Start time', required: true },
      { key: 'endAt', label: 'End time', required: true, validate: (v, all) => (new Date(String(v)) <= new Date(all.startAt) ? 'End time must be after the start time' : undefined) },
    ]);
    setAErr(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const a = await sellerApi.createAuction({ productId, startPriceMinor: toMinor(Number(start)), startAt: new Date(startAt).toISOString(), endAt: new Date(endAt).toISOString() });
      await sellerApi.submitAuction(a.id);
      setAMsg({ id: a.id });
    } catch (err) { setAMsg({ err: (err as { detail?: string }).detail ?? 'Could not create auction (the product must be APPROVED first)' }); }
    finally { setBusy(false); }
  };

  // Only verified sellers may list. Gate the page and route others to onboarding.
  if (!onbLoading && onboarding?.status !== 'APPROVED') {
    const status = onboarding?.status ?? 'NONE';
    const copy = status === 'PENDING_REVIEW'
      ? 'Your seller application is under review. You can list items as soon as it is approved.'
      : 'Become a verified seller to list items. Add your business details, verify your GSTIN, and upload your documents.';
    return (
      <DashboardShell title="Sell an item">
        <div className="mt-2 border border-border bg-background p-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center bg-primary-lighter text-primary-dark"><Icon name="store" size={26} /></div>
          <h2 className="font-display text-xl text-ink">Seller verification required</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{copy}</p>
          <Link href="/seller/onboarding"><Button variant="primary" className="mt-6">{status === 'PENDING_REVIEW' ? 'View application' : 'Start seller verification'}</Button></Link>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Sell an item" subtitle="Create a listing, get it approved, then run an auction.">
      <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2">
        <Panel title="1 · Create a listing" icon="tag">
        {!productId ? (
          <form onSubmit={createListing} noValidate className="flex flex-col gap-4">
            <FormField label="Title" required error={lErr.title}>
              <Input value={title} error={lErr.title} onChange={(e) => { setTitle(e.target.value); setLErr((x) => ({ ...x, title: undefined })); }} placeholder="e.g. Leica M6 rangefinder camera" />
            </FormField>
            <FormField label="Description" required error={lErr.description}>
              <Textarea value={description} error={lErr.description} onChange={(e) => { setDescription(e.target.value); setLErr((x) => ({ ...x, description: undefined })); }} placeholder="Condition, provenance, what's included…" />
            </FormField>
            <FormField label="Condition" required>
              <Select value={condition} onChange={(e) => setCondition(e.target.value)} options={CONDITIONS} />
            </FormField>
            <FormField label="Estimated value (₹)" required error={lErr.value}>
              <NumberInput prefix="₹" value={value} error={lErr.value} onChange={(e) => { setValue(e.target.value); setLErr((x) => ({ ...x, value: undefined })); }} />
            </FormField>
            <Button type="submit" variant="primary" className="h-11" disabled={busy}>Create listing</Button>
            <FormError error={lFormErr} />
          </form>
        ) : (
          <div className="flex flex-col gap-4">
            <FormSuccess message={pMsg} />
            {!submitted && (
              <>
                <div>
                  <div className="mb-2 text-sm font-medium text-ink">Photos <span className="text-muted-2">({images.length}/8)</span></div>
                  <div className="grid grid-cols-3 gap-2">
                    {images.map((url) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={url} src={url} alt="" className="aspect-square w-full border border-border object-cover" />
                    ))}
                    {images.length < 8 && (
                      <FileUploadButton accept="image/png,image/jpeg,image/webp" disabled={busy} onFile={uploadImage}
                        className="flex aspect-square w-full flex-col items-center justify-center border border-dashed border-border !text-muted-foreground">
                        <Icon name="upload" size={18} /> <span className="text-xs">Add</span>
                      </FileUploadButton>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-muted-2">JPG, PNG or WebP, up to 8 MB each. The first image is the cover.</p>
                </div>
                <Button variant="primary" className="h-11" onClick={submitListing} disabled={busy}>Submit for review</Button>
                <FormError error={lFormErr} />
              </>
            )}
            {submitted && <p className="text-sm text-muted-foreground">Product ID <span className="font-mono text-ink">{productId}</span> — use it in step 2 once approved.</p>}
          </div>
        )}
        </Panel>

        <Panel title="2 · Create an auction" icon="gavel" description="The listing must be APPROVED by an admin first.">
        <form onSubmit={createAuction} noValidate className="flex flex-col gap-4">
          <FormField label="Product ID" required error={aErr.productId}>
            <Input className="font-mono text-xs" value={productId} error={aErr.productId} onChange={(e) => { setProductId(e.target.value); setAErr((x) => ({ ...x, productId: undefined })); }} placeholder="01J…" />
          </FormField>
          <FormField label="Start price (₹)" required error={aErr.start}>
            <NumberInput prefix="₹" value={start} error={aErr.start} onChange={(e) => { setStart(e.target.value); setAErr((x) => ({ ...x, start: undefined })); }} />
          </FormField>
          <FormField label="Starts" required error={aErr.startAt}>
            <DatePicker withTime value={startAt} error={aErr.startAt} onChange={(e) => { setStartAt(e.target.value); setAErr((x) => ({ ...x, startAt: undefined })); }} />
          </FormField>
          <FormField label="Ends" required error={aErr.endAt}>
            <DatePicker withTime value={endAt} error={aErr.endAt} onChange={(e) => { setEndAt(e.target.value); setAErr((x) => ({ ...x, endAt: undefined })); }} />
          </FormField>
          <Button type="submit" variant="dark" className="h-11" disabled={busy}>Create &amp; submit auction</Button>
          {aMsg.id && <FormSuccess message={`Auction ${aMsg.id} submitted (admin must approve).`} />}
          {aMsg.id && <Link href={`/auctions/${aMsg.id}`} className="text-sm text-primary underline">View auction</Link>}
          <FormError error={aMsg.err} />
        </form>
        </Panel>
      </div>
    </DashboardShell>
  );
}
