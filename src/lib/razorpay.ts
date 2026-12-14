// Razorpay Checkout helper — loads the hosted script on demand and opens the modal.
// Docs: https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/

interface RazorpayResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface CheckoutParams {
  keyId: string;
  orderId: string;
  amountMinor: number;
  currency: string;
  name?: string;
  email?: string;
}

const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

function loadScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/** Opens Razorpay Checkout. Resolves with the signed result, or null if the user dismissed it. */
export async function openRazorpayCheckout(p: CheckoutParams): Promise<RazorpayResult | null> {
  const ok = await loadScript();
  if (!ok) throw new Error('Could not load the Razorpay checkout. Check your connection and try again.');
  return new Promise((resolve, reject) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const Rzp = (window as any).Razorpay;
      const rzp = new Rzp({
        key: p.keyId,
        order_id: p.orderId,
        amount: p.amountMinor,
        currency: p.currency,
        name: 'Secure Auction',
        description: 'Wallet top-up',
        theme: { color: '#0a9f7c' },
        prefill: p.email ? { email: p.email } : undefined,
        handler: (res: RazorpayResult) => resolve(res),
        modal: { ondismiss: () => resolve(null) },
      });
      rzp.on('payment.failed', (resp: { error?: { description?: string } }) => reject(new Error(resp?.error?.description ?? 'Payment failed')));
      rzp.open();
    } catch (e) {
      reject(e instanceof Error ? e : new Error('Checkout failed to open'));
    }
  });
}
