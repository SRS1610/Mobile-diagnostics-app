import type { Metadata } from 'next';

import { AppShell } from '../components/layout/app-shell';
import { QueryProvider } from '../components/providers/query-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Diagnostics Admin',
  description: 'Review queue, reports, and model management for the mobile diagnostics platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        <QueryProvider>
          <AppShell>{children}</AppShell>
        </QueryProvider>
      </body>
    </html>
  );
}
