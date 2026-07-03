export const APP_NAME = 'AI Receptionist';

/**
 * Business verticals the platform supports. Salons first; the tenant model is
 * vertical-agnostic so new types are additive, not architectural changes.
 */
export const BUSINESS_TYPES = ['salon', 'clinic', 'gym', 'cafe', 'restaurant'] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const USER_ROLES = ['owner', 'staff', 'superadmin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const SUPPORTED_LANGUAGES = ['en', 'hi', 'hinglish'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

/**
 * Appointment lifecycle. `pending` exists for flows that need owner approval;
 * AI bookings go straight to `confirmed` (that's the product promise).
 */
export const APPOINTMENT_STATUSES = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'no_show',
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

/** Where a booking came from — drives analytics ("how much is the AI booking for you?"). */
export const APPOINTMENT_SOURCES = ['ai_call', 'dashboard', 'walk_in'] as const;
export type AppointmentSource = (typeof APPOINTMENT_SOURCES)[number];

export const CALL_STATUSES = ['in_progress', 'completed', 'transferred', 'failed'] as const;
export type CallStatus = (typeof CALL_STATUSES)[number];

/** What the caller wanted — populated from AI tool usage, powers the analytics page. */
export const CALL_INTENTS = [
  'booking',
  'reschedule',
  'cancellation',
  'inquiry',
  'transfer',
  'other',
] as const;
export type CallIntent = (typeof CALL_INTENTS)[number];

/**
 * Subscription lifecycle, aligned with Razorpay's subscription states so
 * webhook handlers (Phase 9) map 1:1 without a translation layer.
 */
export const SUBSCRIPTION_STATUSES = [
  'trialing',
  'active',
  'past_due',
  'cancelled',
  'expired',
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

/** ISO day-of-week keys used for business hours and staff schedules (0 = Sunday). */
export const DAYS_OF_WEEK = [0, 1, 2, 3, 4, 5, 6] as const;
export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];
