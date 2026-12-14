export function formatINR(minor: number | string | null | undefined): string {
  const n = Number(minor ?? 0) / 100;
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}
export function toMinor(rupees: number): number {
  return Math.round(rupees * 100);
}
