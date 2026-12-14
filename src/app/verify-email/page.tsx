'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { authApi } from '@/lib/api';

function Verify() {
  const token = useSearchParams().get('token');
  const [state, setState] = useState<'pending' | 'ok' | 'error'>('pending');
  const ran = useRef(false); // guard React StrictMode's double-invoke (the token is single-use)

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (!token) { setState('error'); return; }
    authApi.verifyEmail(token).then(() => setState('ok')).catch(() => setState('error'));
  }, [token]);

  if (state === 'pending') {
    return (
      <div className="text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-border border-t-primary" />
        <p className="mt-4 text-muted-foreground">Verifying your email…</p>
      </div>
    );
  }
  if (state === 'ok') {
    return (
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center border border-primary bg-primary-lighter text-primary-dark"><Icon name="check" size={26} /></div>
        <h1 className="mt-5 font-display text-3xl text-ink">Email verified</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">Your email is confirmed. Sign in to add funds to your wallet and start bidding.</p>
        <Link href="/signin"><Button variant="primary" className="mt-7 h-12 w-full">Sign in</Button></Link>
      </div>
    );
  }
  return (
    <div className="text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center border border-danger bg-danger-lighter text-danger"><Icon name="shield" size={24} /></div>
      <h1 className="mt-5 font-display text-3xl text-ink">Link invalid or expired</h1>
      <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">This verification link is no longer valid. It may have already been used, or it has expired. Try signing in — if your email is already verified you can continue.</p>
      <div className="mt-7 flex flex-col gap-2">
        <Link href="/signin"><Button variant="primary" className="h-12 w-full">Go to sign in</Button></Link>
        <Link href="/register"><Button variant="outline" className="h-12 w-full">Create a new account</Button></Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <AuthLayout title={<>One tap and you&apos;re <em className="italic text-primary">in</em>.</>}>
      <Suspense><Verify /></Suspense>
    </AuthLayout>
  );
}
