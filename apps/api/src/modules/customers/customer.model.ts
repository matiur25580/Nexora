import { Schema, model } from 'mongoose';

const contactSchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254, default: null },
  title: { type: String, trim: true, maxlength: 120, default: null },
  phone: { type: String, trim: true, maxlength: 40, default: null },
  isPrimary: { type: Boolean, default: false }
}, { _id: true, strict: 'throw' });

const customerSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, immutable: true },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
  normalizedName: { type: String, required: true, lowercase: true, trim: true, maxlength: 160 },
  website: { type: String, trim: true, maxlength: 300, default: null },
  domain: { type: String, trim: true, lowercase: true, maxlength: 253, default: null },
  industry: { type: String, trim: true, maxlength: 100, default: null },
  segment: { type: String, enum: ['smb', 'mid_market', 'enterprise', 'strategic'], default: 'smb', required: true },
  lifecycleStage: { type: String, enum: ['prospect', 'onboarding', 'customer', 'former'], default: 'prospect', required: true },
  ownerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, trim: true, maxlength: 2000, default: null },
  contacts: { type: [contactSchema], default: [] },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true, versionKey: true, strict: 'throw' });

customerSchema.index({ organizationId: 1, createdAt: -1, _id: -1 });
customerSchema.index({ organizationId: 1, lifecycleStage: 1, updatedAt: -1 });
customerSchema.index({ organizationId: 1, normalizedName: 1 });
customerSchema.index({ organizationId: 1, ownerUserId: 1, lifecycleStage: 1 });
customerSchema.index({ organizationId: 1, domain: 1 }, { partialFilterExpression: { domain: { $type: 'string' } } });

export const Customer = model('Customer', customerSchema);
