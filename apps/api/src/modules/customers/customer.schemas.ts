import { z } from 'zod';

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()).optional(),
  title: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  isPrimary: z.boolean().optional()
}).strict();

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2).max(160),
  website: z.string().trim().url().max(300).optional(),
  domain: z.string().trim().toLowerCase().min(3).max(253).regex(/^[a-z0-9.-]+\.[a-z]{2,}$/).optional(),
  industry: z.string().trim().max(100).optional(),
  segment: z.enum(['smb', 'mid_market', 'enterprise', 'strategic']).default('smb'),
  ownerUserId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  description: z.string().trim().max(2000).optional(),
  contacts: z.array(contactSchema).max(30).default([])
}).strict().superRefine((data, context) => {
  if (data.contacts.filter(contact => contact.isPrimary).length > 1) {
    context.addIssue({ code: 'custom', path: ['contacts'], message: 'Only one primary contact is allowed.' });
  }
});

export const updateCustomerSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  website: z.string().trim().url().max(300).nullable().optional(),
  domain: z.string().trim().toLowerCase().min(3).max(253).regex(/^[a-z0-9.-]+\.[a-z]{2,}$/).nullable().optional(),
  industry: z.string().trim().max(100).nullable().optional(),
  segment: z.enum(['smb', 'mid_market', 'enterprise', 'strategic']).optional(),
  ownerUserId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  contacts: z.array(contactSchema).max(30).optional()
}).strict().refine(data => Object.keys(data).length > 0, 'At least one field must be provided.')
.superRefine((data, context) => {
  if (data.contacts && data.contacts.filter(contact => contact.isPrimary).length > 1) {
    context.addIssue({ code: 'custom', path: ['contacts'], message: 'Only one primary contact is allowed.' });
  }
});

export const changeStageSchema = z.object({
  lifecycleStage: z.enum(['prospect', 'onboarding', 'customer', 'former']),
  reason: z.string().trim().min(3).max(500)
}).strict();

export const createTimelineEventSchema = z.object({
  type: z.enum(['note', 'meeting', 'email', 'milestone']),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(3000).optional(),
  occurredAt: z.coerce.date().optional()
}).strict();

export const listCustomersSchema = z.object({
  q: z.string().trim().max(120).optional(),
  stage: z.enum(['prospect', 'onboarding', 'customer', 'former']).optional(),
  segment: z.enum(['smb', 'mid_market', 'enterprise', 'strategic']).optional(),
  ownerUserId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});
