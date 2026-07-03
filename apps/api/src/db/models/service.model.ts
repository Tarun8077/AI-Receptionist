import { Schema, model, type InferSchemaType } from 'mongoose';
import { tenantScopePlugin } from '../plugins/tenant-scope.plugin';

/**
 * A bookable service (haircut, facial, beard trim…). Read on every call to
 * build the AI system prompt, and by the availability engine for durations.
 */
const serviceSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    /** Minutes the service occupies on the calendar. */
    durationMinutes: { type: Number, required: true, min: 5, max: 8 * 60 },
    /** Stored in paise (₹499 = 49900) — integers only, no floating-point money. */
    pricePaise: { type: Number, required: true, min: 0 },
    /** Cleanup/turnaround time appended after the service before the next slot. */
    bufferMinutes: { type: Number, default: 0, min: 0, max: 120 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

serviceSchema.plugin(tenantScopePlugin);
// The AI prompt builder fetches active services per salon on every call.
serviceSchema.index({ salonId: 1, active: 1 });

export type ServiceDoc = InferSchemaType<typeof serviceSchema>;
export const Service = model('Service', serviceSchema);
