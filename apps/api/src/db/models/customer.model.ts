import { Schema, model, type InferSchemaType } from 'mongoose';
import { tenantScopePlugin } from '../plugins/tenant-scope.plugin';

/**
 * A salon's customer, keyed by phone number — that's all we reliably know
 * from a call. Upserted on first booking; recognized on repeat calls so the
 * AI can greet returning customers by name.
 */
const customerSchema = new Schema(
  {
    /** E.164 ("+919876543210") — normalized before save in the service layer. */
    phone: { type: String, required: true, trim: true },
    name: { type: String, default: '', trim: true },
    email: { type: String, default: '', lowercase: true, trim: true },
    notes: { type: String, default: '', maxlength: 1000 },
    /** Denormalized counters — cheap loyalty signal for the dashboard list. */
    totalBookings: { type: Number, default: 0 },
    lastVisitAt: { type: Date },
  },
  { timestamps: true },
);

customerSchema.plugin(tenantScopePlugin);
// Same person is a distinct customer per salon; lookup-by-caller must be instant.
customerSchema.index({ salonId: 1, phone: 1 }, { unique: true });

export type CustomerDoc = InferSchemaType<typeof customerSchema>;
export const Customer = model('Customer', customerSchema);
