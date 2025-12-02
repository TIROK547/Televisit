import type { Metadata } from 'next';
import '../index.css';
import '../i18n/config';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'TeleVisit24 - Online Healthcare',
  description: 'Connect with healthcare professionals online',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
