import { Schema, model, type InferSchemaType } from 'mongoose';
import { USER_ROLES } from '@ai-receptionist/shared';

/**
 * Dashboard login accounts (salon owners/staff and platform superadmins).
 * NOT tenant-scoped by the plugin: superadmins have no salonId, and login
 * happens before any tenant context exists. `salonId` is set manually for
 * tenant-level roles and enforced in auth middleware (Phase 4).
 */
const userSchema = new Schema(
  {
    salonId: {
      type: String,
      index: true,
      // Required exactly when the role is tenant-level.
      required: function (this: { role: string }) {
        return this.role !== 'superadmin';
      },
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    /** bcrypt hash — never the raw password. Excluded from queries by default. */
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, required: true, default: 'owner' },
    active: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof userSchema>;
export const User = model('User', userSchema);
