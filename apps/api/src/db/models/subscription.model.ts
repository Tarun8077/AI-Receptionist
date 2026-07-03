import { Schema, model, type InferSchemaType } from 'mongoose';
import { SUBSCRIPTION_STATUSES } from '@ai-receptionist/shared';
import { tenantScopePlugin } from '../plugins/tenant-scope.plugin';

/**
 * A salon's active plan + usage counters. One live subscription per salon;
 * history is kept as superseded rows rather than mutating in place, so
 * billing disputes can be reconstructed.
 */
const subscriptionSchema = new Schema(
  {
    planId: { type: Schema.Types.ObjectId, ref: 'Plan', required: true },
    status: { type: String, enum: SUBSCRIPTION_STATUSES, required: true, default: 'trialing' },

    currentPeriodStart: { type: Date, required: true },
    currentPeriodEnd: { type: Date, required: true },

    /**
     * Seconds of AI call time consumed this period (stored in seconds, not
     * minutes — calls don't end on minute boundaries). Incremented atomically
     * ($inc) when each call ends; reset on period rollover. Quota check:
     * usedSeconds / 60 vs plan.includedMinutes.
     */
    usedSeconds: { type: Number, default: 0, min: 0 },

    razorpaySubscriptionId: { type: String, default: '' },
    cancelAtPeriodEnd: { type: Boolean, default: false },
    trialEndsAt: { type: Date },
  },
  { timestamps: true },
);

subscriptionSchema.plugin(tenantScopePlugin);
// "The salon's current subscription" — the hottest billing query.
subscriptionSchema.index({ salonId: 1, status: 1 });
// Razorpay webhooks arrive with no tenant context; resolve by provider id.
subscriptionSchema.index({ razorpaySubscriptionId: 1 });

export type SubscriptionDoc = InferSchemaType<typeof subscriptionSchema>;
export const Subscription = model('Subscription', subscriptionSchema);
