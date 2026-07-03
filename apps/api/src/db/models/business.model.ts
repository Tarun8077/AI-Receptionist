import { Schema, model, type InferSchemaType } from 'mongoose';
import { BUSINESS_TYPES, SUPPORTED_LANGUAGES } from '@ai-receptionist/shared';
import { dayScheduleSchema } from '../schemas/common';

/**
 * The tenant root. Every other tenant-owned document points here via
 * `salonId` (kept as the field name platform-wide even though the model is
 * vertical-agnostic — renaming the key later is a migration, the model name
 * isn't). NOT tenant-scoped itself: it IS the tenant.
 */
const businessSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: BUSINESS_TYPES, default: 'salon' },

    // The dialled Twilio/Exotel number → this is how incoming calls resolve
    // their tenant. E.164 format ("+919876543210"). Sparse: unset until the
    // salon is assigned a number.
    phoneNumber: { type: String, unique: true, sparse: true, trim: true },

    // Owner's own mobile — target for transfer_to_owner and WhatsApp alerts.
    ownerPhone: { type: String, required: true, trim: true },

    email: { type: String, required: true, lowercase: true, trim: true },
    address: { type: String, default: '' },
    city: { type: String, default: '' },

    timezone: { type: String, default: 'Asia/Kolkata' },
    /** Languages the AI receptionist may speak for this salon. */
    languages: { type: [String], enum: SUPPORTED_LANGUAGES, default: ['en', 'hinglish'] },

    /** Weekly opening hours — outer bound for the availability engine. */
    hours: { type: [dayScheduleSchema], default: [] },

    /** Free-text notes injected into the AI system prompt (offers, parking info, UPI accepted…). */
    aiNotes: { type: String, default: '', maxlength: 2000 },

    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type BusinessDoc = InferSchemaType<typeof businessSchema>;
export const Business = model('Business', businessSchema);
