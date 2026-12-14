'use client';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { FormField, Input, FormError } from '@/components/ui/Form';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/contexts/auth-context';
import { validateFields, type FieldErrors } from '@/lib/validation';

type Values = { email: string; password: string };

function SignInForm() {
  const { login } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('next') ?? '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<FieldErrors<Values>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const clear = (k: keyof Values) => setErrors((e) => ({ ...e, [k]: undefined }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setFormError(null);
    const errs = validateFields({ email, password }, [
      { key: 'email', label: 'Email', required: true },
      { key: 'password', label: 'Password', required: true },
    ]);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try { await login(email, password); router.push(next); }
    catch (err) { setFormError((err as { detail?: string }).detail ?? 'Sign in failed'); }
    finally { setBusy(false); }
  };
  return (
    <div>
      <h1 className="font-display text-3xl text-ink">Welcome back</h1>
      <p className="mt-2 text-sm text-muted-foreground">Sign in to bid, track your orders and manage your account.</p>

      <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-5">
        <FormField label="Email address" required htmlFor="email" error={errors.email}>
          <Input id="email" icon="mail" value={email} error={errors.email} onChange={(e) => { setEmail(e.target.value); clear('email'); }} type="email" autoComplete="email" placeholder="you@example.com" />
        </FormField>
        <FormField label="Password" required htmlFor="password" error={errors.password}>
          <Input
            id="password" icon="lock" type={show ? 'text' : 'password'} value={password} error={errors.password}
            onChange={(e) => { setPassword(e.target.value); clear('password'); }} autoComplete="current-password" placeholder="Your password"
            trailing={
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}
                className="flex h-8 w-8 items-center justify-center text-muted-2 hover:text-ink">
                <Icon name={show ? 'eye-off' : 'eye'} size={18} />
              </button>
            }
          />
        </FormField>

        <div className="-mt-2 text-right">
          <Link href="/forgot-password" className="text-sm text-primary hover:text-primary-dark">Forgot password?</Link>
        </div>

        <FormError error={formError} />

        <Button type="submit" variant="primary" className="h-12 w-full text-[15px]" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        New to Secure Auction? <Link href="/register" className="font-semibold text-primary hover:text-primary-dark">Create an account</Link>
      </p>
    </div>
  );
}

export default function SignInPage() {
  return (
    <AuthLayout title={<>Welcome back to the <em className="italic text-primary">saleroom</em>.</>}>
      <Suspense><SignInForm /></Suspense>
    </AuthLayout>
  );
}
