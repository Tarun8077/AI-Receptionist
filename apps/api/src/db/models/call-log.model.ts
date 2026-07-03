import { Schema, model, type InferSchemaType } from 'mongoose';
import { CALL_INTENTS, CALL_STATUSES } from '@ai-receptionist/shared';
import { tenantScopePlugin } from '../plugins/tenant-scope.plugin';

/**
 * One record per incoming call. Created when the call starts, finalized when
 * it ends. Feeds three things: the owner's call history page, per-salon
 * analytics (Phase 10), and minute-quota billing (Phase 9).
 */
const callLogSchema = new Schema(
  {
    /** Twilio CallSid (later: Exotel/Plivo id) — idempotency key for webhooks. */
    providerCallId: { type: String, required: true, unique: true },
    callerPhone: { type: String, required: true },
    /** Linked once the caller is matched/created as a customer. */
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer' },

    status: { type: String, enum: CALL_STATUSES, default: 'in_progress' },
    intent: { type: String, enum: CALL_INTENTS, default: 'other' },

    startedAt: { type: Date, required: true },
    endedAt: { type: Date },
    /** Billable seconds — summed against the plan's minute quota. */
    durationSeconds: { type: Number, default: 0, min: 0 },

    transcript: {
      type: [
        new Schema(
          {
            role: { type: String, enum: ['assistant', 'caller', 'system'], required: true },
            text: { type: String, required: true },
            at: { type: Date, required: true },
          },
          { _id: false },
        ),
      ],
      default: [],
    },

    /** Appointments created/changed during this call. */
    appointmentIds: { type: [Schema.Types.ObjectId], ref: 'Appointment', default: [] },
    /** Provider cost snapshot (paise) for margin tracking. */
    costPaise: { type: Number, default: 0 },
  },
  { timestamps: true },
);

callLogSchema.plugin(tenantScopePlugin);
// Call history page: newest first per salon.
callLogSchema.index({ salonId: 1, startedAt: -1 });

export type CallLogDoc = InferSchemaType<typeof callLogSchema>;
export const CallLog = model('CallLog', callLogSchema);
