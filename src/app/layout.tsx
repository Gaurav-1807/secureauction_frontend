import type { Metadata } from 'next';
import { DM_Sans, Playfair_Display } from 'next/font/google';
import './globals.css';
import { Providers } from '@/lib/providers';

const dmSans = DM_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-dmsans' });
const playfair = Playfair_Display({ subsets: ['latin'], style: ['italic', 'normal'], weight: ['500', '600'], variable: '--font-playfair' });

export const metadata: Metadata = {
  title: 'Secure Auction — bid with confidence on verified items',
  description: 'A trust-first online auction marketplace: verified sellers, deposit-backed bids and protected payment.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${playfair.variable}`}>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
