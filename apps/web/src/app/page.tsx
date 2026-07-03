import { APP_NAME } from '@ai-receptionist/shared';

/**
 * Temporary landing page. Verifies three things at once: Next.js renders,
 * Tailwind styles apply, and the shared workspace package imports correctly.
 * Replaced by the real marketing page + auth flow in Phase 6.
 */
export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <span className="rounded-full bg-brand-100 px-4 py-1 text-sm font-medium text-brand-700">
        Scaffold running
      </span>
      <h1 className="text-center text-4xl font-bold tracking-tight">{APP_NAME}</h1>
      <p className="max-w-md text-center text-gray-600">
        Your salon&apos;s calls, answered 24/7 — bookings, reschedules and FAQs handled by AI in
        English and Hindi.
      </p>
    </main>
  );
}
