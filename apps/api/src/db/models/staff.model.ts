import { Schema, model, type InferSchemaType } from 'mongoose';
import { tenantScopePlugin } from '../plugins/tenant-scope.plugin';
import { dayScheduleSchema, timeRangeSchema } from '../schemas/common';

/**
 * A person who performs services. Separate from User: most salon staff never
 * log into the dashboard, and a User (owner) may or may not also take
 * bookings. `userId` links the two when both exist.
 */
const staffSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: '', trim: true },
    /** Optional link to a dashboard login. */
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    /** Services this staff member can perform. Empty = can perform all. */
    serviceIds: { type: [Schema.Types.ObjectId], ref: 'Service', default: [] },
    /** Working hours; intersected with salon hours by the availability engine. */
    schedule: { type: [dayScheduleSchema], default: [] },
    /** One-off unavailability (leave, festivals). */
    timeOff: {
      type: [
        new Schema(
          {
            date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // "2026-07-15"
            reason: { type: String, default: '' },
            /** Absent ⇒ whole day off; present ⇒ only these ranges blocked. */
            ranges: { type: [timeRangeSchema], default: undefined },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

staffSchema.plugin(tenantScopePlugin);
staffSchema.index({ salonId: 1, active: 1 });

export type StaffDoc = InferSchemaType<typeof staffSchema>;
export const Staff = model('Staff', staffSchema);
