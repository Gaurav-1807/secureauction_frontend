'use client';
import { useState } from 'react';
import Link from 'next/link';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { FormField, Input, FormError } from '@/components/ui/Form';
import { Icon } from '@/components/ui/Icon';
import { BusinessDetailsForm, emptyBusiness, validateBusiness } from '@/components/seller/BusinessDetailsForm';
import { authApi, type BusinessDetails } from '@/lib/api';
import { validateFields, type FieldErrors } from '@/lib/validation';
import { cn } from '@/lib/cn';

type AccountType = 'INDIVIDUAL' | 'BUSINESS';
type Account = { email: string; password: string };

const TYPES: { t: AccountType; icon: string; title: string; sub: string }[] = [
  { t: 'INDIVIDUAL', icon: 'user', title: 'Personal', sub: 'Bid & buy in auctions' },
  { t: 'BUSINESS', icon: 'store', title: 'Business', sub: 'Sell items & bid' },
];

export default function RegisterPage() {
  const [accountType, setAccountType] = useState<AccountType>('INDIVIDUAL');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [displayName, setName] = useState('');
  const [business, setBusiness] = useState<BusinessDetails>(emptyBusiness);
  const [errors, setErrors] = useState<FieldErrors<Account>>({});
  const [bizErrors, setBizErrors] = useState<FieldErrors<BusinessDetails>>({});
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isBusiness = accountType === 'BUSINESS';
  const clear = (k: keyof Account) => setErrors((e) => ({ ...e, [k]: undefined }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null);
    const acctErrs = validateFields({ email, password }, [
      { key: 'email', label: 'Email', required: true },
      { key: 'password', label: 'Password', required: true, validate: (v) => (String(v).length < 12 ? 'Password must be at least 12 characters' : undefined) },
    ]);
    const bErrs = isBusiness ? validateBusiness(business) : {};
    setErrors(acctErrs); setBizErrors(bErrs);
    if (Object.keys(acctErrs).length || Object.keys(bErrs).length) return;

    setBusy(true);
    try {
      await authApi.register({
        email, password,
        displayName: isBusiness ? business.displayName : displayName,
        accountType,
        business: isBusiness ? { ...business, contactEmail: business.contactEmail || email } : undefined,
      });
      setDone(true);
    } catch (err) {
      const e2 = err as { detail?: string; errors?: { path?: string; message: string }[] };
      setError(e2.errors?.[0]?.message ?? e2.detail ?? 'Registration failed');
    } finally { setBusy(false); }
  };

  if (done) {
    return (
      <AuthLayout title={<>Almost there — just <em className="italic text-primary">confirm</em> your email.</>}>
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center border border-primary bg-primary-lighter text-primary-dark">
            <Icon name="mail" size={24} />
          </div>
          <h1 className="mt-5 font-display text-3xl text-ink">Check your email</h1>
          <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">
            We sent a verification link to <strong className="text-ink">{email}</strong>. In this demo the link is printed in the backend server logs; open it to verify, then sign in.
          </p>
          {isBusiness && (
            <div className="mx-auto mt-5 max-w-sm border-l-2 border-primary bg-primary-lighter px-4 py-3 text-left text-sm text-primary-dark">
              Your seller application has been started. After you sign in, finish it under <strong>Seller verification</strong> — upload your GST certificate and PAN, then submit for review.
            </div>
          )}
          <Link href="/signin"><Button variant="primary" className="mt-7 h-12 w-full">Go to sign in</Button></Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      wide={isBusiness}
      eyebrow={isBusiness ? 'Sell to serious bidders' : 'A marketplace you can trust'}
      title={isBusiness
        ? <>Turn your inventory into <em className="italic text-primary">winning</em> bids.</>
        : <>Join a marketplace built on <em className="italic text-primary">trust</em>.</>}
    >
      <h1 className="font-display text-3xl text-ink">Create your account</h1>
      <p className="mt-2 text-sm text-muted-foreground">Choose the account that fits you — you can always sell later.</p>

      {/* Two directions */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        {TYPES.map((o) => {
          const active = accountType === o.t;
          return (
            <button
              key={o.t} type="button" onClick={() => setAccountType(o.t)} aria-pressed={active}
              className={cn(
                'relative flex flex-col gap-2 border p-4 text-left transition',
                active ? 'border-primary bg-primary-lighter ring-2 ring-primary/15' : 'border-border hover:border-ink',
              )}
            >
              <span className={cn('flex h-9 w-9 items-center justify-center border', active ? 'border-primary bg-background text-primary-dark' : 'border-border text-muted-foreground')}>
                <Icon name={o.icon} size={18} />
              </span>
              <span className="flex items-center gap-1.5">
                <span className={cn('font-semibold', active ? 'text-primary-dark' : 'text-ink')}>{o.title}</span>
                {active && <Icon name="check" size={15} className="text-primary" />}
              </span>
              <span className="text-xs text-muted-foreground">{o.sub}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-5">
        {!isBusiness && (
          <FormField label="Full name" htmlFor="name">
            <Input id="name" icon="user" value={displayName} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" />
          </FormField>
        )}
        <div className={cn('grid grid-cols-1 gap-5', isBusiness && 'sm:grid-cols-2')}>
          <FormField label="Email address" required htmlFor="email" error={errors.email}>
            <Input id="email" icon="mail" value={email} error={errors.email} onChange={(e) => { setEmail(e.target.value); clear('email'); }} type="email" autoComplete="email" placeholder="you@example.com" />
          </FormField>
          <FormField label="Password" required hint="At least 12 characters." htmlFor="password" error={errors.password}>
            <Input
              id="password" icon="lock" type={show ? 'text' : 'password'} value={password} error={errors.password}
              onChange={(e) => { setPassword(e.target.value); clear('password'); }} minLength={12} autoComplete="new-password" placeholder="Create a password"
              trailing={
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}
                  className="flex h-8 w-8 items-center justify-center text-muted-2 hover:text-ink">
                  <Icon name={show ? 'eye-off' : 'eye'} size={18} />
                </button>
              }
            />
          </FormField>
        </div>

        {isBusiness && (
          <div className="mt-1 border-t border-border pt-6">
            <BusinessDetailsForm value={business} onChange={setBusiness} errors={bizErrors} />
          </div>
        )}

        <FormError error={error} />
        <Button type="submit" variant="primary" className="h-12 w-full text-[15px]" disabled={busy}>
          {busy ? 'Creating…' : isBusiness ? 'Create seller account' : 'Create account'}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account? <Link href="/signin" className="font-semibold text-primary hover:text-primary-dark">Sign in</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
