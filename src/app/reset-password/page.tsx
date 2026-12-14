'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { FormField, Input, FormError } from '@/components/ui/Form';
import { Icon } from '@/components/ui/Icon';
import { authApi } from '@/lib/api';
import { validateFields, type FieldErrors } from '@/lib/validation';

function ResetForm() {
  const token = useSearchParams().get('token') ?? '';
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<FieldErrors<{ password: string }>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setFormError(null);
    const errs = validateFields({ password }, [{ key: 'password', label: 'Password', required: true, validate: (v) => (String(v).length < 12 ? 'Password must be at least 12 characters' : undefined) }]);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (!token) { setFormError('This reset link is invalid or expired.'); return; }
    setBusy(true);
    try { await authApi.resetPassword(token, password); setDone(true); }
    catch (err) { setFormError((err as { detail?: string }).detail ?? 'This reset link is invalid or expired.'); }
    finally { setBusy(false); }
  };

  if (done) {
    return (
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center border border-primary bg-primary-lighter text-primary-dark"><Icon name="check" size={26} /></div>
        <h1 className="mt-5 font-display text-3xl text-ink">Password updated</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">Your password has been changed. Sign in with your new password.</p>
        <Link href="/signin"><Button variant="primary" className="mt-7 h-12 w-full">Sign in</Button></Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-ink">Set a new password</h1>
      <p className="mt-2 text-sm text-muted-foreground">Choose a strong password you don&apos;t use elsewhere.</p>
      <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-5">
        <FormField label="New password" required hint="At least 12 characters." htmlFor="password" error={errors.password}>
          <Input id="password" icon="lock" type={show ? 'text' : 'password'} value={password} error={errors.password} onChange={(e) => { setPassword(e.target.value); setErrors({}); }} minLength={12} placeholder="New password"
            trailing={<button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="flex h-8 w-8 items-center justify-center text-muted-2 hover:text-ink"><Icon name={show ? 'eye-off' : 'eye'} size={18} /></button>} />
        </FormField>
        <FormError error={formError} />
        <Button type="submit" variant="primary" className="h-12 w-full" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</Button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return <AuthLayout title={<>A fresh <em className="italic text-primary">start</em>.</>}><Suspense><ResetForm /></Suspense></AuthLayout>;
}
