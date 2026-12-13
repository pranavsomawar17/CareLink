import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'AidBridge',
    template: '%s | AidBridge',
  },
  description:
    'Multi-organization community assistance, case management, and resource coordination platform.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-[100dvh] bg-[var(--bg)] text-[var(--fg)]">{children}</body>
    </html>
  );
}
