'use client';
import { useState } from 'react';
import Link from 'next/link';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { FormField, Input, FormError } from '@/components/ui/Form';
import { Icon } from '@/components/ui/Icon';
import { authApi } from '@/lib/api';
import { validateFields, type FieldErrors } from '@/lib/validation';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<FieldErrors<{ email: string }>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setFormError(null);
    const errs = validateFields({ email }, [{ key: 'email', label: 'Email', required: true }]);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { await authApi.forgotPassword(email); setDone(true); }
    catch { setDone(true); } // do not reveal whether the account exists
    finally { setBusy(false); }
  };

  if (done) {
    return (
      <AuthLayout title={<>Check your <em className="italic text-primary">inbox</em>.</>}>
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center border border-primary bg-primary-lighter text-primary-dark"><Icon name="mail" size={24} /></div>
          <h1 className="mt-5 font-display text-3xl text-ink">Reset link sent</h1>
          <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">If an account exists for <strong className="text-ink">{email}</strong>, we&apos;ve sent a password reset link. In this demo the link is printed in the backend server logs.</p>
          <Link href="/signin"><Button variant="primary" className="mt-7 h-12 w-full">Back to sign in</Button></Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={<>Forgot your <em className="italic text-primary">password</em>?</>}>
      <div>
        <h1 className="font-display text-3xl text-ink">Reset password</h1>
        <p className="mt-2 text-sm text-muted-foreground">Enter your email and we&apos;ll send you a reset link.</p>
        <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-5">
          <FormField label="Email address" required htmlFor="email" error={errors.email}>
            <Input id="email" icon="mail" value={email} error={errors.email} onChange={(e) => { setEmail(e.target.value); setErrors({}); }} type="email" placeholder="you@example.com" />
          </FormField>
          <FormError error={formError} />
          <Button type="submit" variant="primary" className="h-12 w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</Button>
          <p className="text-center text-sm text-muted-foreground">Remembered it? <Link href="/signin" className="font-semibold text-primary hover:text-primary-dark">Sign in</Link></p>
        </form>
      </div>
    </AuthLayout>
  );
}
