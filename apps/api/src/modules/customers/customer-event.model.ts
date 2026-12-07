import { Schema, model } from 'mongoose';

const customerEventSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, immutable: true },
  actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  type: { type: String, enum: ['note', 'meeting', 'email', 'milestone', 'stage_change'], required: true, immutable: true },
  title: { type: String, required: true, trim: true, maxlength: 160, immutable: true },
  description: { type: String, trim: true, maxlength: 3000, default: null, immutable: true },
  occurredAt: { type: Date, required: true, immutable: true },
  metadata: { type: Schema.Types.Mixed, default: {}, immutable: true }
}, { timestamps: true, versionKey: false, strict: 'throw' });

customerEventSchema.index({ organizationId: 1, customerId: 1, occurredAt: -1, _id: -1 });
export const CustomerEvent = model('CustomerEvent', customerEventSchema);
