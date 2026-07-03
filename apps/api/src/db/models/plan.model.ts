import { Schema, model, type InferSchemaType } from 'mongoose';

/**
 * Platform-level pricing catalog (Starter/Pro/Business…). NOT tenant-scoped —
 * plans belong to us, not to a salon. Managed by superadmins; mirrored to
 * Razorpay via `razorpayPlanId` (Phase 9).
 */
const planSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    /** Stable machine key ("starter", "pro") — survives display-name changes. */
    key: { type: String, required: true, unique: true, lowercase: true, trim: true },
    pricePaisePerMonth: { type: Number, required: true, min: 0 },
    /** AI call minutes included per month — the main cost lever (Realtime ≈ ₹8–20/min). */
    includedMinutes: { type: Number, required: true, min: 0 },
    maxStaff: { type: Number, required: true, min: 1 },
    /** Feature flags gating dashboard/API behaviour per plan. */
    features: {
      whatsappReminders: { type: Boolean, default: true },
      analytics: { type: Boolean, default: false },
      multiLanguage: { type: Boolean, default: false },
    },
    razorpayPlanId: { type: String, default: '' },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type PlanDoc = InferSchemaType<typeof planSchema>;
export const Plan = model('Plan', planSchema);
