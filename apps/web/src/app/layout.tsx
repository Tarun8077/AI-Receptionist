import type { Metadata } from 'next';
import { APP_NAME } from '@ai-receptionist/shared';
import './globals.css';

export const metadata: Metadata = {
  title: APP_NAME,
  description: 'AI voice receptionist for salons — never miss a booking call again.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">{children}</body>
    </html>
  );
}
