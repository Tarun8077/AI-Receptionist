import { Schema, model, type InferSchemaType } from 'mongoose';
import { APPOINTMENT_SOURCES, APPOINTMENT_STATUSES } from '@ai-receptionist/shared';
import { tenantScopePlugin } from '../plugins/tenant-scope.plugin';

/**
 * The core booking record. `start`/`end` are concrete UTC instants (computed
 * from the salon's timezone at booking time) so overlap checks are plain
 * date comparisons regardless of tenant timezone.
 *
 * Double-booking prevention is TWO layers (D6 — this is the churn risk):
 *  1. availability engine never offers a taken slot (Phase 5),
 *  2. booking service re-checks for overlap inside a transaction before
 *     insert (guards the race where two callers pick the same slot).
 * The indexes below make that overlap check fast.
 */
const appointmentSchema = new Schema(
  {
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    /** Optional: "any available" bookings have no staff preference. */
    staffId: { type: Schema.Types.ObjectId, ref: 'Staff' },

    start: { type: Date, required: true },
    /** = start + service duration (+ buffer). Denormalized for range queries. */
    end: { type: Date, required: true },

    status: { type: String, enum: APPOINTMENT_STATUSES, default: 'confirmed' },
    source: { type: String, enum: APPOINTMENT_SOURCES, required: true },

    /** Price at booking time (paise) — service prices change, history shouldn't. */
    pricePaise: { type: Number, required: true, min: 0 },

    /** Set when booked/modified during an AI call — links to the transcript. */
    callLogId: { type: Schema.Types.ObjectId, ref: 'CallLog' },
    notes: { type: String, default: '', maxlength: 1000 },
    cancelledAt: { type: Date },
    cancellationReason: { type: String, default: '' },
  },
  { timestamps: true },
);

appointmentSchema.plugin(tenantScopePlugin);
// Calendar views + availability: "appointments for salon X in [day/week] range".
appointmentSchema.index({ salonId: 1, start: 1 });
// Per-staff overlap checks: "does staff Y have anything between start and end?"
appointmentSchema.index({ salonId: 1, staffId: 1, start: 1 });

export type AppointmentDoc = InferSchemaType<typeof appointmentSchema>;
export const Appointment = model('Appointment', appointmentSchema);
