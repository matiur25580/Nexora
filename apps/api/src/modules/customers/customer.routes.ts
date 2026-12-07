import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { Types } from 'mongoose';
import { requireAuth } from '../auth/auth.middleware.js';
import { Membership } from '../organizations/membership.model.js';
import { AuditEvent } from '../organizations/audit-event.model.js';
import { requireOrganization, requirePermission } from '../organizations/organization.middleware.js';
import { Customer } from './customer.model.js';
import { CustomerEvent } from './customer-event.model.js';
import { canTransitionCustomerStage } from './customer.lifecycle.js';
import { changeStageSchema, createCustomerSchema, createTimelineEventSchema, listCustomersSchema, updateCustomerSchema } from './customer.schemas.js';

export const customerRouter = Router();
customerRouter.use(requireAuth);

const readLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false });
const mutationLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false });
const actor = (req: import('express').Request) => new Types.ObjectId(req.authUser!.id);
const tenantId = (req: import('express').Request) => new Types.ObjectId(req.organizationContext!.id);
const audit = (req: import('express').Request, action: string, targetId: string, metadata: Record<string, unknown> = {}) =>
  AuditEvent.create({ organizationId: tenantId(req), actorUserId: actor(req), action, targetType: 'customer', targetId, metadata });
const notFound = (res: import('express').Response) => res.status(404).json({ error: { code: 'CUSTOMER_NOT_FOUND', message: 'The customer record is unavailable.' } });
const validateOwner = async (organizationId: Types.ObjectId, userId: string) =>
  Membership.exists({ organizationId, userId, status: 'active' });

customerRouter.get('/:organizationId/customers', readLimiter, requireOrganization, requirePermission('customers:read'), async (req, res, next) => {
  try {
    const parsed = listCustomersSchema.safeParse(req.query);
    if (!parsed.success) { res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Customer filters are invalid.', details: parsed.error.flatten().fieldErrors } }); return; }
    const { q, stage, segment, ownerUserId, page, limit } = parsed.data;
    const filter: Record<string, unknown> = { organizationId: tenantId(req) };
    if (stage) filter.lifecycleStage = stage;
    if (segment) filter.segment = segment;
    if (ownerUserId) filter.ownerUserId = new Types.ObjectId(ownerUserId);
    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [{ name: { $regex: escaped, $options: 'i' } }, { domain: { $regex: escaped, $options: 'i' } }];
    }
    const [items, total] = await Promise.all([
      Customer.find(filter).populate('ownerUserId', 'displayName email').sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Customer.countDocuments(filter)
    ]);
    res.status(200).json({ data: { items, page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});

customerRouter.post('/:organizationId/customers', mutationLimiter, requireOrganization, requirePermission('customers:write'), async (req, res, next) => {
  const parsed = createCustomerSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Customer details are invalid.', details: parsed.error.flatten().fieldErrors } }); return; }
  try {
    const organizationId = tenantId(req);
    const ownerUserId = parsed.data.ownerUserId ?? String(actor(req));
    if (!await validateOwner(organizationId, ownerUserId)) { res.status(400).json({ error: { code: 'INVALID_CUSTOMER_OWNER', message: 'The account owner must be an active member of this organization.' } }); return; }
    const customer = await Customer.create({
      ...parsed.data,
      organizationId,
      ownerUserId: new Types.ObjectId(ownerUserId),
      normalizedName: parsed.data.name.toLowerCase(),
      createdBy: actor(req),
      updatedBy: actor(req)
    });
    await CustomerEvent.create({ organizationId, customerId: customer._id, actorUserId: actor(req), type: 'milestone', title: 'Customer record created', description: 'Initial account profile created.', occurredAt: new Date(), metadata: { lifecycleStage: customer.lifecycleStage } });
    await audit(req, 'customer.created', String(customer._id), { segment: customer.segment, lifecycleStage: customer.lifecycleStage });
    res.status(201).json({ data: customer });
  } catch (error) { next(error); }
});

customerRouter.get('/:organizationId/customers/:customerId', readLimiter, requireOrganization, requirePermission('customers:read'), async (req, res, next) => {
  try {
    const customerId = String(req.params.customerId ?? '');
    if (!Types.ObjectId.isValid(customerId)) { notFound(res); return; }
    const customer = await Customer.findOne({ _id: customerId, organizationId: tenantId(req) }).populate('ownerUserId', 'displayName email').lean();
    if (!customer) { notFound(res); return; }
    res.status(200).json({ data: customer });
  } catch (error) { next(error); }
});

customerRouter.patch('/:organizationId/customers/:customerId', mutationLimiter, requireOrganization, requirePermission('customers:write'), async (req, res, next) => {
  const parsed = updateCustomerSchema.safeParse(req.body);
  const customerId = String(req.params.customerId ?? '');
  if (!Types.ObjectId.isValid(customerId)) { notFound(res); return; }
  if (!parsed.success) { res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Customer update is invalid.', details: parsed.error.flatten().fieldErrors } }); return; }
  try {
    const organizationId = tenantId(req);
    if (parsed.data.ownerUserId && !await validateOwner(organizationId, parsed.data.ownerUserId)) {
      res.status(400).json({ error: { code: 'INVALID_CUSTOMER_OWNER', message: 'The account owner must be an active member of this organization.' } }); return;
    }
    const update: Record<string, unknown> = { ...parsed.data, updatedBy: actor(req) };
    if (parsed.data.name) update.normalizedName = parsed.data.name.toLowerCase();
    if (parsed.data.ownerUserId) update.ownerUserId = new Types.ObjectId(parsed.data.ownerUserId);
    delete update.ownerUserId && parsed.data.ownerUserId ? update.ownerUserId : undefined;
    const customer = await Customer.findOneAndUpdate(
      { _id: customerId, organizationId },
      { $set: update },
      { new: true, runValidators: true }
    ).populate('ownerUserId', 'displayName email');
    if (!customer) { notFound(res); return; }
    await audit(req, 'customer.updated', customerId, { changedFields: Object.keys(parsed.data) });
    res.status(200).json({ data: customer });
  } catch (error) { next(error); }
});

customerRouter.post('/:organizationId/customers/:customerId/stage', mutationLimiter, requireOrganization, requirePermission('customers:write'), async (req, res, next) => {
  const parsed = changeStageSchema.safeParse(req.body);
  const customerId = String(req.params.customerId ?? '');
  if (!Types.ObjectId.isValid(customerId)) { notFound(res); return; }
  if (!parsed.success) { res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'A valid lifecycle stage and transition reason are required.' } }); return; }
  try {
    const organizationId = tenantId(req);
    const current = await Customer.findOne({ _id: customerId, organizationId }).select('lifecycleStage').lean();
    if (!current) { notFound(res); return; }
    if (!canTransitionCustomerStage(current.lifecycleStage, parsed.data.lifecycleStage)) {
      res.status(409).json({ error: { code: 'INVALID_LIFECYCLE_TRANSITION', message: 'This customer lifecycle transition is not permitted.' } }); return;
    }
    const updated = await Customer.findOneAndUpdate(
      { _id: customerId, organizationId, lifecycleStage: current.lifecycleStage },
      { $set: { lifecycleStage: parsed.data.lifecycleStage, updatedBy: actor(req) } },
      { new: true, runValidators: true }
    );
    if (!updated) { res.status(409).json({ error: { code: 'LIFECYCLE_CONFLICT', message: 'The customer lifecycle changed concurrently. Refresh and retry.' } }); return; }
    await CustomerEvent.create({ organizationId, customerId: updated._id, actorUserId: actor(req), type: 'stage_change', title: 'Lifecycle stage changed', description: parsed.data.reason, occurredAt: new Date(), metadata: { from: current.lifecycleStage, to: parsed.data.lifecycleStage } });
    await audit(req, 'customer.lifecycle_changed', customerId, { from: current.lifecycleStage, to: parsed.data.lifecycleStage });
    res.status(200).json({ data: updated });
  } catch (error) { next(error); }
});

customerRouter.get('/:organizationId/customers/:customerId/timeline', readLimiter, requireOrganization, requirePermission('customers:read'), async (req, res, next) => {
  try {
    const customerId = String(req.params.customerId ?? '');
    if (!Types.ObjectId.isValid(customerId)) { notFound(res); return; }
    const customer = await Customer.exists({ _id: customerId, organizationId: tenantId(req) });
    if (!customer) { notFound(res); return; }
    const page = Math.max(1, Math.min(10000, Number(req.query.page) || 1));
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 20));
    const filter = { organizationId: tenantId(req), customerId: new Types.ObjectId(customerId) };
    const [items, total] = await Promise.all([
      CustomerEvent.find(filter).populate('actorUserId', 'displayName email').sort({ occurredAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      CustomerEvent.countDocuments(filter)
    ]);
    res.status(200).json({ data: { items, page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});

customerRouter.post('/:organizationId/customers/:customerId/timeline', mutationLimiter, requireOrganization, requirePermission('customers:write'), async (req, res, next) => {
  const parsed = createTimelineEventSchema.safeParse(req.body);
  const customerId = String(req.params.customerId ?? '');
  if (!Types.ObjectId.isValid(customerId)) { notFound(res); return; }
  if (!parsed.success) { res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Timeline event details are invalid.', details: parsed.error.flatten().fieldErrors } }); return; }
  try {
    const organizationId = tenantId(req);
    const customer = await Customer.exists({ _id: customerId, organizationId });
    if (!customer) { notFound(res); return; }
    const occurredAt = parsed.data.occurredAt ?? new Date();
    if (occurredAt.getTime() > Date.now() + 5 * 60 * 1000) {
      res.status(400).json({ error: { code: 'INVALID_EVENT_DATE', message: 'Timeline events cannot be dated in the future.' } }); return;
    }
    const event = await CustomerEvent.create({
      organizationId, customerId: new Types.ObjectId(customerId), actorUserId: actor(req),
      type: parsed.data.type, title: parsed.data.title, description: parsed.data.description ?? null, occurredAt
    });
    await audit(req, 'customer.timeline_event_created', customerId, { eventType: event.type, eventId: String(event._id) });
    res.status(201).json({ data: event });
  } catch (error) { next(error); }
});
