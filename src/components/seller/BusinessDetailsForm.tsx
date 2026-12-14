'use client';
import { FormField, Input, Select } from '@/components/ui/Form';
import { cn } from '@/lib/cn';
import { validateFields, isEmail, type FieldErrors } from '@/lib/validation';
import type { BusinessDetails } from '@/lib/api';

export const BUSINESS_TYPES: { value: string; label: string }[] = [
  { value: 'INDIVIDUAL', label: 'Individual / Proprietor (no GST)' },
  { value: 'SOLE_PROPRIETOR', label: 'Sole proprietorship' },
  { value: 'PARTNERSHIP', label: 'Partnership firm' },
  { value: 'LLP', label: 'Limited liability partnership (LLP)' },
  { value: 'PRIVATE_LIMITED', label: 'Private limited company' },
  { value: 'PUBLIC_LIMITED', label: 'Public limited company' },
  { value: 'HUF', label: 'Hindu undivided family (HUF)' },
  { value: 'TRUST_SOCIETY', label: 'Trust / Society' },
];

export const emptyBusiness: BusinessDetails = {
  displayName: '', legalName: '', businessType: 'PRIVATE_LIMITED', gstin: '', pan: '',
  addressLine1: '', addressLine2: '', city: '', state: '', postalCode: '', country: 'IN',
  contactEmail: '', contactPhone: '',
};

const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const PIN_RE = /^[1-9][0-9]{5}$/;

/** Shared client-side validation for the business profile — used by register and onboarding. */
export function validateBusiness(b: BusinessDetails): FieldErrors<BusinessDetails> {
  const gstRequired = b.businessType !== 'INDIVIDUAL';
  return validateFields(b, [
    { key: 'displayName', label: 'Store name', required: true },
    { key: 'legalName', label: 'Legal name', required: true },
    { key: 'gstin', label: 'GSTIN', required: gstRequired, validate: (v) => (v && !GSTIN_RE.test(String(v)) ? 'Enter a valid 15-character GSTIN' : undefined) },
    { key: 'pan', label: 'PAN', required: true, validate: (v) => (!PAN_RE.test(String(v)) ? 'Enter a valid 10-character PAN' : undefined) },
    { key: 'addressLine1', label: 'Address line 1', required: true },
    { key: 'city', label: 'City', required: true },
    { key: 'state', label: 'State', required: true },
    { key: 'postalCode', label: 'PIN code', required: true, validate: (v) => (!PIN_RE.test(String(v)) ? 'Enter a valid 6-digit PIN code' : undefined) },
    { key: 'contactEmail', label: 'Contact email', required: true, validate: (v) => (!isEmail(v) ? 'Enter a valid email' : undefined) },
    { key: 'contactPhone', label: 'Contact phone', required: true },
  ]);
}

export function BusinessDetailsForm({
  value, onChange, disabled, errors = {}, columns = 1,
}: {
  value: BusinessDetails;
  onChange: (v: BusinessDetails) => void;
  disabled?: boolean;
  errors?: FieldErrors<BusinessDetails>;
  /** 2 lays the fields out in two columns on wide screens (e.g. the full-width onboarding page). */
  columns?: 1 | 2;
}) {
  const set = (patch: Partial<BusinessDetails>) => onChange({ ...value, ...patch });
  const gstRequired = value.businessType !== 'INDIVIDUAL';
  const two = columns === 2;
  const span = two ? 'lg:col-span-2' : '';
  return (
    <div className={cn('grid grid-cols-1 gap-5', two && 'lg:grid-cols-2')}>
      <div className={span}>
        <h3 className="font-display text-lg text-ink">Business identity</h3>
        <p className="text-sm text-muted-foreground">These details are verified before you can list items.</p>
      </div>
      <FormField label="Store / display name" required hint="Shown publicly on your listings." error={errors.displayName}>
        <Input value={value.displayName} disabled={disabled} error={errors.displayName} onChange={(e) => set({ displayName: e.target.value })} placeholder="e.g. Heritage Auctions Co." />
      </FormField>
      <FormField label="Registered legal name" required error={errors.legalName}>
        <Input value={value.legalName} disabled={disabled} error={errors.legalName} onChange={(e) => set({ legalName: e.target.value })} placeholder="Name on your GST / incorporation" />
      </FormField>
      <FormField label="Business type" required error={errors.businessType} className={span}>
        <Select value={value.businessType} disabled={disabled} error={errors.businessType} onChange={(e) => set({ businessType: e.target.value })} options={BUSINESS_TYPES} />
      </FormField>
      <div className={cn('grid grid-cols-1 gap-5 sm:grid-cols-2', span)}>
        <FormField label="GSTIN" required={gstRequired} hint="15-character GST number." error={errors.gstin}>
          <Input value={value.gstin ?? ''} disabled={disabled} error={errors.gstin} maxLength={15} onChange={(e) => set({ gstin: e.target.value.toUpperCase() })} placeholder="22ABCDE1234F1Z5" />
        </FormField>
        <FormField label="PAN" required hint="10-character PAN." error={errors.pan}>
          <Input value={value.pan} disabled={disabled} error={errors.pan} maxLength={10} onChange={(e) => set({ pan: e.target.value.toUpperCase() })} placeholder="ABCDE1234F" />
        </FormField>
      </div>

      <div className={cn('mt-2', span)}>
        <h3 className="font-display text-lg text-ink">Registered address</h3>
      </div>
      <FormField label="Address line 1" required error={errors.addressLine1} className={span}>
        <Input value={value.addressLine1} disabled={disabled} error={errors.addressLine1} onChange={(e) => set({ addressLine1: e.target.value })} />
      </FormField>
      <FormField label="Address line 2" error={errors.addressLine2} className={span}>
        <Input value={value.addressLine2 ?? ''} disabled={disabled} onChange={(e) => set({ addressLine2: e.target.value })} />
      </FormField>
      <div className={cn('grid grid-cols-1 gap-5 sm:grid-cols-3', span)}>
        <FormField label="City" required error={errors.city}><Input value={value.city} disabled={disabled} error={errors.city} onChange={(e) => set({ city: e.target.value })} /></FormField>
        <FormField label="State" required error={errors.state}><Input value={value.state} disabled={disabled} error={errors.state} onChange={(e) => set({ state: e.target.value })} /></FormField>
        <FormField label="PIN code" required error={errors.postalCode}><Input value={value.postalCode} disabled={disabled} error={errors.postalCode} maxLength={6} onChange={(e) => set({ postalCode: e.target.value })} /></FormField>
      </div>

      <div className={cn('mt-2', span)}>
        <h3 className="font-display text-lg text-ink">Business contact</h3>
      </div>
      <div className={cn('grid grid-cols-1 gap-5 sm:grid-cols-2', span)}>
        <FormField label="Contact email" required error={errors.contactEmail}><Input type="email" value={value.contactEmail} disabled={disabled} error={errors.contactEmail} onChange={(e) => set({ contactEmail: e.target.value })} /></FormField>
        <FormField label="Contact phone" required hint="With country code, e.g. +9198…" error={errors.contactPhone}><Input value={value.contactPhone} disabled={disabled} error={errors.contactPhone} onChange={(e) => set({ contactPhone: e.target.value })} /></FormField>
      </div>
    </div>
  );
}
